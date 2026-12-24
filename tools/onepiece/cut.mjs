// node cut.mjs <slug> <original.glb> <internals.glb> <out.glb>
// Cuts a model that came as one merged mesh into named parts and adds the generated internals.
// RULES[slug](centre of the triangle, connected piece {lo, hi, c, node}, texture colour there) -> part name. Originals: git show 99c250e:assets/models/<slug>.glb
import {NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS, KHRDracoMeshCompression} from '@gltf-transform/extensions';
import {mergeDocuments, prune, dedup, unpartition} from '@gltf-transform/functions';
import draco from 'draco3dgltf';
import {MeshoptDecoder} from 'meshoptimizer';
import sharp from 'sharp';
const [slug, base, internals, out] = process.argv.slice(2), {abs, hypot} = Math;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'draco3d.decoder': await draco.createDecoderModule(), 'draco3d.encoder': await draco.createEncoderModule(), 'meshopt.decoder': MeshoptDecoder});
const side = (v, n, a = 'Left', b = 'Right') => n + '_' + (v > 0 ? a : b);
const RULES = {
  zhurong: ([x, y, z], _, [R, G, B]) => {
    const gold = R > 1.45 * B;
    if (x < -.30 && abs(z) < .075 && y > -.11) return 'High_Gain_Antenna';
    if (y > -.1 && y < -.045 && (abs(z) > .236 || (x < -.2 && abs(z) > .05 && hypot(x + .045, z) > .243))) return x > -.24 && abs(z) > .236 ? side(z, 'Solar_Wing_Front') : side(z, 'Solar_Wing_Rear');
    if (y > .245) return 'Navigation_Cameras';
    if (x > .07 && abs(z) < .07 && y > -.052) return 'Mast';
    if (x > .14 && abs(z) >= .05 && y > -.055) return 'Deck_Instruments';
    if (x > .13 && z < -.055 && z > -.135 && y > -.165 && y < -.092) return 'MarSCoDe';
    if (abs(z) > .172 && abs(z) < .198 && y > -.17 && y < -.145 && (x > .2 || x < -.345)) return 'Radar_Antennas';
    if (y < -.186 && abs(z) > .134) return side(z, 'Wheels');
    if (y < -.135 && abs(z) > .143 && !(gold && abs(z) < .165)) return 'Suspension';
    if (y > -.088 && (hypot(x + .152, z) < .080 || hypot(x - .012, z) < .078)) return 'Heat_Windows';
    return y > -.094 ? 'Deck' : 'Rover_Body';
  },
  exomars: ([x, y, z]) => abs(x) > .067 ? side(x, 'Solar_Wing') : y > .083 || (y > .047 && z > -.075) ? 'High_Gain_Antenna' : z < -.098 && y > .004 ? 'Low_Gain_Antennas' : z > .0985 ? 'Main_Engine' : y > .012 || (y > -.005 && z > .035 && abs(x) < .06) ? 'Instruments' : 'Spacecraft_Body',
  marsodyssey: ([x, y, z], _, [R, G, B]) => {
    const foil = R > 60 && G < .64 * R;                                   // orange blanket = body
    const p = [x + .2715, y - .0166, z - .0344], d = p[0] * -.7401 + p[1] * -.4265 + p[2] * -.52, u = p[0] * .4976 + p[1] * .1728 + p[2] * -.85;
    if (abs(d) < .021 && abs(u) < .128 && !foil) return 'Solar_Array';
    if (y > .112) return 'High_Gain_Antenna';
    if (x > .325) return 'Gamma_Ray_Spectrometer';
    if (x > .002) return 'Science_Boom';
    if (y < -.107 && !(foil && y > -.125)) return 'THEMIS_Camera';
    return 'Spacecraft_Body';
  },
  imece: ([x, y, z]) => abs(z) > .152 && y < .25 ? side(z, 'Solar_Wing') : y > .543 && hypot(x + .012, z) > .072 ? 'Antennas_and_Trackers' : y > .3645 && hypot(x + .012, z) < .076 ? 'Telescope' : y > .3645 ? 'Telescope_Frame' : y < .0475 ? 'Launch_Ring' : 'Satellite_Body',
  lagari: ([x, y, z], _, [R, G, B]) => x > .27 && hypot(y - .125, z - .09) < .18 ? 'Telescope' : x > .285 && y > .34 && B > 110 ? 'Patch_Antennas' : x > .29 && y < -.13 && z < -.2 && B > 90 ? 'Position_Sensors' : x > .285 && y < -.3 && z > .325 ? 'Whip_Antenna' : y > .345 ? 'Solar_Panel_Top' : z < -.43 && y < -.1 ? 'Solar_Panel_Side' : 'Satellite_Body',
  'turksat-1a': ([x, y, z]) => { const a = x * .945 - (z - 1.13) * .327;
    return a > .235 || a < -.165 ? side(-a, 'Solar_Wing') : z < 1.012 && y > -.035 && x < .11 && (z < .985 || y > .15) ? 'Dish_Antenna' : z > 1.273 && a > -.13 ? 'Small_Antennas' : 'Satellite_Body'; },
  'turksat-1b': ([x, y, z]) => abs(z) > .069 && abs(x) < .058 && y > .095 && y < .15 ? side(z, 'Solar_Wing') : abs(x) > .069 && y > .172 && y < .197 ? side(x, 'Dish_Antenna') : y < .052 ? 'Feed_Antennas' : y > .2365 && abs(x) < .034 && abs(z) < .034 ? 'Main_Engine' : 'Satellite_Body',
  'turksat-4a': ([x, y, z]) => abs(z) > .068 ? side(z, 'Solar_Wing') : y > .0435 ? 'Dish_Antenna_Top' : x > .0275 ? 'Small_Antennas' : y < -.0685 ? side(z, 'Dish_Antenna_Bottom') : 'Satellite_Body',
  'turksat-5a': ([x, y, z]) => abs(x) > .0435 && abs(y) < .0435 && z > .012 && z < .078 ? side(x, 'Solar_Wing') : z > .088 && y > .0125 ? 'Dish_Antennas_Front' : y > .044 && z < .0 ? 'Dish_Antennas_Top' : y < -.0585 && z < .096 && z > .005 ? 'Dish_Antennas_Bottom' : z < -.042 ? 'Rear_Boom' : 'Satellite_Body',
  toyota: (p, {lo, hi, c, node}) => {
    if (hi[0] > .93) return 'Front_Door';
    if (/BD\.00[2-5]$/.test(node) && !/Paint/.test(node)) return 'Seats';
    if (hi[1] < .7 && (lo[0] > .6 || hi[0] < -.6) && hi[2] - lo[2] < .75 && ((lo[2] > .87 && hi[2] < 1.63) || (lo[2] > -1.75 && hi[2] < -.99))) return 'Wheel_' + (c[2] > 0 ? 'Front' : 'Rear') + side(c[0], '');
    const pair = lo[0] > .2 || hi[0] < -.2;
    if (pair && lo[2] > 1.15 && lo[1] > .7 && hi[1] < 1.02) return 'Headlights';
    if (pair && hi[2] < -1.55 && lo[1] > .88 && hi[1] < 1.2) return 'Tail_Lights';
    if (lo[1] > .82 && lo[2] > .9 && hi[2] - lo[2] > .9 && hi[0] - lo[0] > 1.2) return 'Hood';
    if (lo[1] > 1.36 && hi[1] - lo[1] < .16 && hi[0] - lo[0] > .9) return 'Roof';
    if (hi[2] < -1.2 && lo[1] > .68 && lo[0] > -.66 && hi[0] < .66) return 'Tailgate';
    if (lo[2] > 1.5) return 'Front_Bumper';
    if (hi[2] < -1.45) return 'Rear_Bumper';
    if (lo[2] > .0 && hi[2] < 1.05 && lo[0] > -.72 && hi[0] < .72 && lo[1] > .45 && hi[1] < 1.25) return 'Dashboard';
    return 'Car_Body';
  },
};
const doc = await io.read(base), root = doc.getRoot(), scene = root.listScenes()[0], buf = root.listBuffers()[0], stats = new Map();
let final;
if (slug === 'marsreconnaissance') final = await io.read(internals);       // built whole: the old model was a different spacecraft
else {
  const parts = new Map(), xf = (M, v, w) => [0, 1, 2].map(k => M[k] * v[0] + M[4 + k] * v[1] + M[8 + k] * v[2] + w * M[12 + k]);
  for (const node of root.listNodes()) { const mesh = node.getMesh(); if (!mesh) continue; const M = node.getWorldMatrix(), flip = M[0] * (M[5] * M[10] - M[6] * M[9]) - M[4] * (M[1] * M[10] - M[2] * M[9]) + M[8] * (M[1] * M[6] - M[2] * M[5]) < 0;
    for (const p of mesh.listPrimitives()) {
      const P = p.getAttribute('POSITION'), I = p.getIndices(), n = P.getCount(), cnt = I ? I.getCount() : n, ia = I ? I.getArray() : null, W = new Float32Array(n * 3), e = [];
      for (let i = 0; i < n; i++) { P.getElement(i, e); W.set(xf(M, e, 1), i * 3); }
      const T = p.getAttribute('TEXCOORD_0'), tx = p.getMaterial()?.getBaseColorTexture(); let img = null;
      if (T && tx) img = await sharp(tx.getImage()).removeAlpha().raw().toBuffer({resolveWithObject: true});
      const wrap = v => v - Math.floor(v), col = (a, b, c) => { if (!img) return [128, 128, 128]; let u = 0, v = 0; for (const i of [a, b, c]) { T.getElement(i, e); u += e[0] / 3; v += e[1] / 3; } const {width: w, height: h, channels: n} = img.info, o = (Math.min(h - 1, wrap(v) * h | 0) * w + Math.min(w - 1, wrap(u) * w | 0)) * n; return [img.data[o], img.data[o + 1], img.data[o + 2]]; };
      const at = t => ia ? ia[t] : t; let box = null, f = null;
      if (slug === 'toyota') { const key = new Map(), par = [], id = new Uint32Array(n); for (let i = 0; i < n; i++) { const k = Math.round(W[i * 3] * 2e3) + ',' + Math.round(W[i * 3 + 1] * 2e3) + ',' + Math.round(W[i * 3 + 2] * 2e3); if (!key.has(k)) { key.set(k, par.length); par.push(par.length); } id[i] = key.get(k); }
        const g = x => { while (par[x] !== x) x = par[x] = par[par[x]]; return x; }; for (let t = 0; t < cnt; t += 3) for (const k of [1, 2]) { const a = g(id[at(t)]), b = g(id[at(t + k)]); if (a !== b) par[b] = a; }
        box = new Map(); f = i => g(id[i]); for (let t = 0; t < cnt; t++) { const i = at(t), r = f(i), b = box.get(r) || {lo: [1e9, 1e9, 1e9], hi: [-1e9, -1e9, -1e9], node: node.getName()}; for (let k = 0; k < 3; k++) { b.lo[k] = Math.min(b.lo[k], W[i * 3 + k]); b.hi[k] = Math.max(b.hi[k], W[i * 3 + k]); } box.set(r, b); }
        box.forEach(b => b.c = b.lo.map((v, k) => (v + b.hi[k]) / 2)); }
      const tris = new Map();
      for (let t = 0; t < cnt; t += 3) { const a = at(t), b = at(t + 1), c = at(t + 2), q = [0, 1, 2].map(k => (W[a * 3 + k] + W[b * 3 + k] + W[c * 3 + k]) / 3), nm = RULES[slug](q, box && box.get(f(a)), col(a, b, c)); if (!tris.has(nm)) tris.set(nm, []); tris.get(nm).push(a, flip ? c : b, flip ? b : c); }
      for (const [nm, list] of tris) { const map = new Int32Array(n).fill(-1), src = [], idx = new Uint32Array(list.length); list.forEach((i, k) => { if (map[i] < 0) { map[i] = src.length; src.push(i); } idx[k] = map[i]; });
        const q = doc.createPrimitive().setMaterial(p.getMaterial()).setIndices(doc.createAccessor().setType('SCALAR').setArray(idx).setBuffer(buf));
        for (const sem of p.listSemantics()) { if (sem === 'TANGENT') continue; const A = p.getAttribute(sem), z = A.getElementSize(), data = new Float32Array(src.length * z);
          src.forEach((i, k) => { let v; if (sem === 'POSITION') v = [W[i * 3], W[i * 3 + 1], W[i * 3 + 2]]; else { A.getElement(i, e); v = e; if (sem === 'NORMAL') { v = xf(M, e, 0); const l = hypot(...v) || 1; v = v.map(c => c / l); } } for (let j = 0; j < z; j++) data[k * z + j] = v[j]; });
          q.setAttribute(sem, doc.createAccessor().setType(A.getType()).setArray(data).setBuffer(buf)); }
        if (!parts.has(nm)) parts.set(nm, doc.createMesh(nm)); parts.get(nm).addPrimitive(q); stats.set(nm, (stats.get(nm) || 0) + list.length / 3); }
    } }
  scene.listChildren().forEach(c => c.dispose()); root.listNodes().forEach(n => n.dispose());
  for (const [nm, mesh] of parts) scene.addChild(doc.createNode(nm).setMesh(mesh));
  // matt spacecraft skin: these files carried no metalness value, which glTF reads as solid metal and draws almost black
  if (['exomars', 'lagari', 'zhurong'].includes(slug)) root.listMaterials().forEach(m => m.setMetallicFactor(.25).setRoughnessFactor(.6));
  final = doc;
}
const target = final === doc ? scene : final.getRoot().listScenes()[0];
let kitRoot;
if (final === doc) { const add = await io.read(internals), map = mergeDocuments(doc, add), s2 = map.get(add.getRoot().listScenes()[0]); kitRoot = s2.listChildren()[0]; for (const g of kitRoot.listChildren()) { const m = g.getWorldMatrix(); kitRoot.removeChild(g); g.setMatrix(m); target.addChild(g); } s2.dispose(); }
else { kitRoot = target.listChildren()[0]; for (const g of kitRoot.listChildren()) { const m = g.getWorldMatrix(); kitRoot.removeChild(g); g.setMatrix(m); target.addChild(g); } kitRoot.dispose(); }
await final.transform(dedup(), prune({keepLeaves: false}), unpartition());
final.createExtension(KHRDracoMeshCompression).setRequired(true).setEncoderOptions({method: KHRDracoMeshCompression.EncoderMethod.EDGEBREAKER, encodeSpeed: 3, decodeSpeed: 5, quantizationBits: {POSITION: 15, NORMAL: 10, TEX_COORD: 13, COLOR: 8, GENERIC: 12}, quantizationVolume: 'scene'});
await io.write(out, final);
target.listChildren().forEach(n => console.log('NODE\t' + n.getName() + '\t' + (stats.get(n.getName()) || 'internal')));
