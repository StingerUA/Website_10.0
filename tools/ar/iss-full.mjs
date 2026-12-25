// node iss-full.mjs <assets/models dir> <out dir>
// The station for AR with the module interiors inside: enlarge it in the room and step into a module.
//   iss-full.glb  every detail (Draco + WebP), for our own AR in Android browsers
//   iss-mid.glb   ~650k triangles, plain textures: source of iss.usdz for iPhone (see iss-usdz.py)
//   iss.glb       light copy for Google Scene Viewer (plain glTF, below 15 MB)
import {NodeIO, Document, getBounds} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {mergeDocuments, unpartition, dedup, prune, weld, simplify, flatten, join, draco, dequantize, transformMesh, cloneDocument} from '@gltf-transform/functions';
import {MeshoptDecoder, MeshoptSimplifier} from 'meshoptimizer';
import d3 from 'draco3dgltf'; import sharp from 'sharp'; import fs from 'fs';
const [src, out] = process.argv.slice(2);
await MeshoptSimplifier.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'draco3d.decoder': await d3.createDecoderModule(), 'draco3d.encoder': await d3.createEncoderModule(), 'meshopt.decoder': MeshoptDecoder});
const quiet = {debug() {}, info() {}, warn() {}, error: console.error};
// module: [file, axis of its long side in the station, centre in the station, scale across, scale along]
// measured on iss.glb (hull radius and length); 1/36.3 is the true scale of the exterior model
const M = {
  zvezda: ['z', [0, .0195, -.715], .0176, .0183], zarya: ['z', [0, .0200, -.366], .0176, .0183], unity: ['z', [0, 0, -.017], .0262, .0230], destiny: ['z', [0, 0, .1875], .0262, .0234],
  harmony: ['z', [0, 0, .402], .0262, .0225], columbus: ['x', [-.142, 0, .4345], .0262, .0188], kibo: ['x', [.2035, 0, .4345], .0255, .0217], kibo_elm: ['y', [.276, .112, .4345], .0235, .0152],
  tranquility: ['x', [.157, 0, 0], .0262, .0210], quest: ['x', [-.0985, 0, 0], .0170, .0083], leonardo: ['z', [.193, 0, .151], .0262, .0199], beam: ['z', [.1907, 0, -.1275], .0207],
  bishop: ['x', [.2815, 0, 0], .0180], poisk: ['y', [0, .1115, -.535], .0130], nauka: ['y', [-.010, -.215, -.5355], .0186, .0195], prichal: ['y', [-.010, -.422, -.5355], .0255],
  rassvet: ['y', [0, -.095, -.188], .0138], cupola: ['-y', [.1895, -.0775, 0], .0215]
};
const S = Math.SQRT1_2, ROT = {z: [0, 0, 0, 1], x: [0, S, 0, S], y: [-S, 0, 0, S], '-y': [1, 0, 0, 0]};   // cupola: its dome looks to the Earth (down)
const tris = r => r.listMeshes().flatMap(m => m.listPrimitives()).reduce((s, p) => s + (p.getIndices() || p.getAttribute('POSITION')).getCount() / 3, 0);
const OK_ATTR = /^(POSITION|NORMAL|TEXCOORD_0|COLOR_0)$/;

/* drop details smaller than `min` metres (screws, clips): connected pieces by welded position */
function dropSmall(doc, min) {
  for (const mesh of doc.getRoot().listMeshes()) for (const p of mesh.listPrimitives()) {
    const pos = p.getAttribute('POSITION'), ix = p.getIndices(); if (!ix) continue;
    const n = pos.getCount(), par = new Int32Array(n).map((_, i) => i), find = i => { while (par[i] !== i) i = par[i] = par[par[i]]; return i; }, key = new Map(), v = [];
    for (let i = 0; i < n; i++) { pos.getElement(i, v); const k = v.map(x => Math.round(x * 2e4)).join(); if (key.has(k)) par[i] = find(key.get(k)); else key.set(k, i); }
    const I = ix.getArray(); for (let i = 0; i < I.length; i += 3) { const a = find(I[i]); par[find(I[i + 1])] = a; par[find(I[i + 2])] = a; }
    const box = new Map(); for (let i = 0; i < n; i++) { const r = find(i), b = box.get(r) || box.set(r, [9e9, 9e9, 9e9, -9e9, -9e9, -9e9]).get(r); pos.getElement(i, v); for (let k = 0; k < 3; k++) { b[k] = Math.min(b[k], v[k]); b[k + 3] = Math.max(b[k + 3], v[k]); } }
    const keep = []; for (let i = 0; i < I.length; i += 3) { const b = box.get(find(I[i])); if (Math.hypot(b[3] - b[0], b[4] - b[1], b[5] - b[2]) >= min) keep.push(I[i], I[i + 1], I[i + 2]); }
    if (keep.length) p.setIndices(ix.clone().setArray(new Uint32Array(keep))); else p.dispose();
  }
}
function sealBox(doc, name, b) {   // dark hull behind the panels, seen only from inside
  const lo = b.min.map((v, i) => v - (b.max[i] - v) * .012 / 1), hi = b.max.map((v, i) => v + (v - b.min[i]) * .012), P = [], N = [], I = [];
  for (let a = 0; a < 3; a++) for (const s of [0, 1]) { const u = (a + 1) % 3, w = (a + 2) % 3, k = P.length / 3;
    for (const [x, y] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { const q = [0, 0, 0]; q[a] = s ? hi[a] : lo[a]; q[u] = x ? hi[u] : lo[u]; q[w] = y ? hi[w] : lo[w]; P.push(...q); const nn = [0, 0, 0]; nn[a] = s ? -1 : 1; N.push(...nn); }
    I.push(...(s ? [k, k + 2, k + 1, k, k + 3, k + 2] : [k, k + 1, k + 2, k, k + 2, k + 3])); }
  const buf = doc.getRoot().listBuffers()[0] || doc.createBuffer(), acc = (t, arr) => doc.createAccessor().setType(t).setArray(arr).setBuffer(buf);
  const mat = doc.createMaterial('Hull seal').setBaseColorFactor([.02, .03, .05, 1]).setMetallicFactor(.1).setRoughnessFactor(.9);
  return doc.createNode(name).setMesh(doc.createMesh(name).addPrimitive(doc.createPrimitive().setAttribute('POSITION', acc('VEC3', new Float32Array(P))).setAttribute('NORMAL', acc('VEC3', new Float32Array(N))).setIndices(acc('SCALAR', new Uint16Array(I))).setMaterial(mat)));
}
async function reduce(doc, target, startErr) { const r = doc.getRoot(); for (let k = 0, e = startErr; tris(r) > target && k < 7; k++, e *= 2) await doc.transform(simplify({simplifier: MeshoptSimplifier, ratio: target / tris(r) * .97, error: e, lockBorder: false})); }
async function load(file) {
  const doc = await io.read(file), r = doc.getRoot(); doc.setLogger(quiet);
  r.listAnimations().forEach(a => a.dispose()); r.listCameras().forEach(c => c.dispose());
  await doc.transform(dequantize());
  r.listMeshes().flatMap(m => m.listPrimitives()).forEach(p => p.listSemantics().filter(s => !OK_ATTR.test(s)).forEach(s => p.setAttribute(s, null)));
  for (const m of r.listMaterials()) { const t = m.getOcclusionTextureInfo(); if (t && t.getTexCoord()) m.setOcclusionTexture(null); }
  return doc;
}
const interiors = {}, simple = {};
for (const [set, path] of [[interiors, id => `stage2/${id}`], [simple, id => `${id}_optimized`]]) for (const id of Object.keys(M)) {
  const doc = await load(`${src}/interior/${path(id)}.glb`), r = doc.getRoot();
  for (const n of r.listNodes()) if (/presentation|earth/i.test(n.getName()) && !/detailed/.test(n.getName())) { n.traverse(c => c.setMesh(null)); n.dispose(); }
  await doc.transform(prune(), flatten(), join({keepNamed: false, keepMeshes: false}), weld());
  set[id] = doc;
}
const outer = await load(`${src}/iss.glb`);
await outer.transform(flatten(), join({keepNamed: false}), weld());

/* the outer model has domes and rings that reach into the rooms: cut whatever lies inside a room */
function clearRooms(doc) {
  const inv = Object.entries(M).map(([id, [axis, at, k, along]]) => { const b = getBounds(interiors[id].getRoot().listScenes()[0]); return {id, axis, at, k, al: along || k, h: b.max.map((v, i) => (v - b.min[i]) / 2)}; });
  const inRoom = (p, r) => { const d = [p[0] - r.at[0], p[1] - r.at[1], p[2] - r.at[2]];   // undo the rotation of the room
    const l = r.axis === 'z' ? d : r.axis === 'x' ? [-d[2], d[1], d[0]] : r.axis === 'y' ? [d[0], -d[2], d[1]] : [d[0], -d[1], -d[2]];
    if (r.id === 'prichal') return Math.hypot(...l) < r.h[0] * r.k * .97;   // a ball
    const m = r.id === 'cupola' ? 1.16 : .985; return Math.abs(l[0]) < r.h[0] * r.k * m && Math.abs(l[1]) < r.h[1] * r.k * m && Math.abs(l[2]) < r.h[2] * r.al * m; };
  let cut = 0;
  for (const n of doc.getRoot().listNodes()) { const mesh = n.getMesh(); if (!mesh) continue; const w = n.getWorldMatrix();
    for (const p of mesh.listPrimitives()) { const pos = p.getAttribute('POSITION'), ix = p.getIndices(), I = ix.getArray(), keep = [], v = [], at = i => { pos.getElement(i, v); return [0, 1, 2].map(k => w[k] * v[0] + w[4 + k] * v[1] + w[8 + k] * v[2] + w[12 + k]); };
      for (let i = 0; i < I.length; i += 3) { const a = at(I[i]), b = at(I[i + 1]), c = at(I[i + 2]), g = [0, 1, 2].map(k => (a[k] + b[k] + c[k]) / 3); if (inv.some(r => inRoom(g, r) || (r.id !== 'cupola' && (inRoom(a, r) || inRoom(b, r) || inRoom(c, r))))) cut++; else keep.push(I[i], I[i + 1], I[i + 2]); }
      p.setIndices(ix.clone().setArray(new Uint32Array(keep))); } }
  console.log('cut from the outer model:', cut, 'triangles');
}
clearRooms(outer);

async function build({name, outerTris, innerTris, small, tex, compress, rooms = interiors}) {
  const doc = cloneDocument(outer); doc.setLogger(quiet);
  if (outerTris) await reduce(doc, outerTris, .0006);
  const root = doc.getRoot(), scene = root.getDefaultScene() || root.listScenes()[0]; root.setDefaultScene(scene);
  const top = doc.createNode('ISS').setExtras({dive: true}), ext = doc.createNode('exterior'); scene.listChildren().forEach(c => ext.addChild(c)); top.addChild(ext); scene.addChild(top);
  for (const [id, [axis, at, k, along]] of Object.entries(M)) {
    const part = cloneDocument(rooms[id]); part.setLogger(quiet);
    const b0 = getBounds(part.getRoot().listScenes()[0]);
    if (small) dropSmall(part, small);
    if (innerTris) await reduce(part, Math.max(innerTris * tris(part.getRoot()) / 90000, innerTris * .45), .002);
    part.getRoot().listMaterials().forEach(m => m.setDoubleSided(true));
    const mp = mergeDocuments(doc, part), ps = mp.get(part.getRoot().listScenes()[0]);
    const holder = doc.createNode('interior_' + id).setScale([k, k, along || k]).setRotation(ROT[axis]);
    const inner = doc.createNode('room_' + id).setTranslation(b0.min.map((v, i) => -(v + b0.max[i]) / 2));
    ps.listChildren().forEach(c => inner.addChild(c)); ps.dispose();
    if (id !== 'cupola') inner.addChild(sealBox(doc, 'seal_' + id, b0));
    holder.addChild(inner); holder.setTranslation(at); top.addChild(holder);
  }
  await doc.transform(unpartition(), dedup(), prune());
  for (const t of root.listTextures()) {
    const w = (t.getSize() || [0])[0], max = w >= 2048 ? tex : Math.min(tex, w), alpha = t.listParents().some(p => p.getBaseColorTexture && p.getBaseColorTexture() === t && p.getAlphaMode() !== 'OPAQUE');
    const im = sharp(t.getImage()).resize(max, max, {fit: 'inside', withoutEnlargement: true});
    if (compress) t.setImage(new Uint8Array(await im.webp({quality: 88}).toBuffer())).setMimeType('image/webp');
    else if (alpha) t.setImage(new Uint8Array(await im.png({compressionLevel: 9}).toBuffer())).setMimeType('image/png');
    else t.setImage(new Uint8Array(await im.flatten({background: '#fff'}).jpeg({quality: 82, mozjpeg: true}).toBuffer())).setMimeType('image/jpeg');
    if (t.getURI()) t.setURI('');
  }
  if (!compress) for (const m of root.listMaterials()) for (const e of m.listExtensions()) if (e.extensionName !== 'KHR_materials_unlit') m.setExtension(e.extensionName, null);
  if (!compress) { // stand on the floor, middle over the anchor
    const b = getBounds(scene); top.setTranslation([-(b.min[0] + b.max[0]) / 2, -b.min[1], -(b.min[2] + b.max[2]) / 2]);
    // attributes a material does not need only cost weight
    for (const p of root.listMeshes().flatMap(m => m.listPrimitives())) { const m = p.getMaterial(); if (m && !['getBaseColorTexture', 'getNormalTexture', 'getMetallicRoughnessTexture', 'getEmissiveTexture', 'getOcclusionTexture'].some(k => m[k]())) p.setAttribute('TEXCOORD_0', null);
      const uv = p.getAttribute('TEXCOORD_0'); if (uv && uv.getMinNormalized([]).every(v => v >= 0) && uv.getMaxNormalized([]).every(v => v <= 1)) p.setAttribute('TEXCOORD_0', doc.createAccessor().setType('VEC2').setBuffer(uv.getBuffer()).setNormalized(true).setArray(new Uint16Array(Array.from(uv.getArray(), v => Math.round(v * 65535))))); }
  }
  await doc.transform(weld(), dedup(), prune(), unpartition());
  root.listExtensionsUsed().forEach(e => { if (!compress && e.extensionName !== 'KHR_materials_unlit') e.dispose(); });
  if (compress) await doc.transform(draco({method: 'edgebreaker', quantizePosition: 14, quantizeNormal: 10, quantizeTexcoord: 12}));
  const bin = await io.writeBinary(doc); fs.writeFileSync(`${out}/${name}`, bin);
  console.log(name, Math.round(tris(root)), 'tris', root.listMeshes().flatMap(m => m.listPrimitives()).length, 'prims', root.listTextures().length, 'tex', (bin.length / 1048576).toFixed(1) + ' MB', root.listExtensionsUsed().map(e => e.extensionName).join());
}
const only = process.argv[4];
const JOBS = [{name: 'iss-full.glb', tex: 1024, compress: true}, {name: 'iss-mid.glb', outerTris: 160000, innerTris: 13000, small: .05, tex: 1024}, {name: 'iss.glb', outerTris: 70000, innerTris: 6000, small: .3, tex: 512, rooms: simple}];
for (const j of JOBS) if (!only || only === j.name) await build(j);
