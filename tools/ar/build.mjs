// node build.mjs <assets/models dir> <out dir> [only,names]
// Light copies of the models for Google Scene Viewer (Android) and AR Quick Look (iPhone): these read plain
// glTF only, so no Draco, no WebP, no merged extras. JPEG/PNG textures up to 1024 px, about 60 000 triangles,
// real-world size (as in alba-ar-anchor.js: 0.4-5 m kept, everything else 0.8 m), standing on the floor.
import {NodeIO, getBounds} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {weld, simplify, flatten, join, prune, dedup, unpartition, dequantize} from '@gltf-transform/functions';
import {MeshoptDecoder, MeshoptSimplifier} from 'meshoptimizer';
import draco from 'draco3dgltf'; import sharp from 'sharp'; import fs from 'fs'; import crypto from 'crypto';
const [src, out, only] = process.argv.slice(2);
const SKIP = /^(iss|zaglushka|maze1|structure_truss_panels|marsrover|byd)$/;
// iss: see iss-full.mjs (it has the module interiors inside)
const LIMIT = {'neil-armstrong-plss': 80000};
const OK_EXT = new Set(['KHR_materials_unlit', 'KHR_texture_transform']);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'draco3d.decoder': await draco.createDecoderModule(), 'meshopt.decoder': MeshoptDecoder});
await MeshoptSimplifier.ready; fs.mkdirSync(out, {recursive: true});
const quiet = {debug() {}, info() {}, warn() {}, error: console.error};
const mapFile = `${out}/map.json`, map = only && fs.existsSync(mapFile) ? JSON.parse(fs.readFileSync(mapFile)) : {}, seen = new Map();
const tris = r => r.listMeshes().flatMap(m => m.listPrimitives()).reduce((s, p) => s + (p.getIndices() || p.getAttribute('POSITION')).getCount() / 3, 0);
for (const f of fs.readdirSync(src).filter(f => f.endsWith('.glb')).sort()) {
  const name = f.slice(0, -4); if (SKIP.test(name) || (only && !only.split(',').includes(name))) continue;
  const raw = fs.readFileSync(`${src}/${f}`), h = crypto.createHash('md5').update(raw).digest('hex');
  if (seen.has(h)) { map[name] = seen.get(h); console.log(name, '=', seen.get(h)); continue; }
  const doc = await io.readBinary(raw), root = doc.getRoot(); doc.setLogger(quiet);
  root.listAnimations().forEach(a => a.dispose()); root.listSkins().forEach(s => s.dispose());
  // old specular-glossiness materials: keep the colour, plain matt surface (the automatic conversion came out black)
  for (const m of root.listMaterials()) { const sg = m.getExtension('KHR_materials_pbrSpecularGlossiness'); if (sg) { if (!m.getBaseColorTexture()) m.setBaseColorTexture(sg.getDiffuseTexture()).setBaseColorFactor(sg.getDiffuseFactor()); m.setMetallicRoughnessTexture(null).setMetallicFactor(.1).setRoughnessFactor(.6).setExtension('KHR_materials_pbrSpecularGlossiness', null); } }
  await doc.transform(dequantize());
  for (const m of root.listMaterials()) for (const e of m.listExtensions()) if (!OK_EXT.has(e.extensionName)) m.setExtension(e.extensionName, null);
  root.listMeshes().flatMap(m => m.listPrimitives()).forEach(p => p.listSemantics().filter(s => !/^(POSITION|NORMAL|TEXCOORD_0|COLOR_0)$/.test(s)).forEach(s => p.setAttribute(s, null)));
  await doc.transform(flatten(), join({keepNamed: false}), weld());
  const before = tris(root), limit = LIMIT[name] || 60000;
  for (let k = 0, err = .0008; tris(root) > limit && k < 6; k++, err *= 2.2) await doc.transform(simplify({simplifier: MeshoptSimplifier, ratio: limit / tris(root) * .98, error: err, lockBorder: false}));
  for (const t of root.listTextures()) { const used = t.listParents().some(p => p.getBaseColorTexture && p.getBaseColorTexture() === t && p.getAlphaMode() !== 'OPAQUE');
    const im = sharp(t.getImage()).resize(1024, 1024, {fit: 'inside', withoutEnlargement: true});
    if (used) t.setImage(new Uint8Array(await im.png({compressionLevel: 9}).toBuffer())).setMimeType('image/png');
    else t.setImage(new Uint8Array(await im.flatten({background: '#fff'}).jpeg({quality: 84, mozjpeg: true}).toBuffer())).setMimeType('image/jpeg');
    if (t.getURI()) t.setURI(''); }
  const scene = root.getDefaultScene() || root.listScenes()[0]; root.setDefaultScene(scene);
  const b = getBounds(scene), size = b.max.map((v, i) => v - b.min[i]), big = Math.max(...size), k = big >= .4 && big <= 5 ? 1 : .8 / big;
  const top = doc.createNode(name).setScale([k, k, k]).setTranslation([-(b.min[0] + b.max[0]) / 2 * k, -b.min[1] * k, -(b.min[2] + b.max[2]) / 2 * k]);
  scene.listChildren().forEach(c => top.addChild(c)); scene.addChild(top);
  await doc.transform(dedup(), prune(), unpartition());
  root.listExtensionsUsed().forEach(e => { if (!OK_EXT.has(e.extensionName)) e.dispose(); });
  const bin = await io.writeBinary(doc); fs.writeFileSync(`${out}/${f}`, bin); seen.set(h, name); map[name] = name;
  console.log(name, Math.round(before), '->', Math.round(tris(root)), (bin.length / 1048576).toFixed(2) + ' MB', 'size', size.map(v => (v * k).toFixed(2)).join('x'), root.listExtensionsUsed().map(e => e.extensionName).join());
}
const old = fs.existsSync(mapFile) ? JSON.parse(fs.readFileSync(mapFile)) : {};
fs.writeFileSync(mapFile, JSON.stringify({...map, iss: 'iss', ...(old._full ? {_full: old._full} : {})}));
