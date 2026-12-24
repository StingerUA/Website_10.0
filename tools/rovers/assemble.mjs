// node assemble.mjs <slug> <original.glb> <internals.glb> <out.glb>
// Adds the generated internals to a model and, for the Voyagers, cuts the merged mesh into named parts
// (whole connected pieces, sorted by position). Originals: git show 99c250e:assets/models/<slug>.glb
import {NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {mergeDocuments, prune, dedup, getBounds, unpartition} from '@gltf-transform/functions';
import draco from 'draco3dgltf';
import {MeshoptDecoder} from 'meshoptimizer';
const [slug, base, internals, out] = process.argv.slice(2);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'draco3d.decoder': await draco.createDecoderModule(), 'draco3d.encoder': await draco.createEncoderModule(), 'meshopt.decoder': MeshoptDecoder});
// (centre, size, node name, material name) -> part
const RULES = {
  voyager1: ([x, y, z], [sx, sy, sz], n, m) => n === '_root' ? null : n.startsWith('tex_02') || (y > .62 && Math.hypot(x, z) < .95 && z > -.9) ? 'High_Gain_Antenna' : m === 'Material_2' ? 'Radio_Antennas'
    : sy > 6 || (y > .3 && z > 1.05) ? 'Magnetometer_Boom' : z > 1.05 ? 'Nuclear_Generators' : z < -2.95 ? 'Cameras_and_Spectrometers' : z < -1.02 ? 'Science_Boom'
    : x > .92 && x < .97 && Math.abs(y) < .05 && sy < .5 ? 'Golden_Record' : 'Spacecraft_Bus',
  voyager2: ([x, y, z], [sx, sy, sz], n) => n === 'Object_8' ? 'Magnetometer_Boom' : n === 'Object_9' ? 'Golden_Record' : n === 'Object_12' && sz > .5 ? 'Radio_Antennas'
    : n === 'Object_2' || (x < .75 && y > 1.3) ? 'High_Gain_Antenna' : y > 2.02 ? 'Cameras_and_Spectrometers' : y > 1.62 && x > 1.15 ? 'Science_Boom' : y < .78 ? 'Nuclear_Generators' : 'Spacecraft_Bus',
};
const doc = await io.read(base), root = doc.getRoot(), scene = root.listScenes()[0], buf = root.listBuffers()[0];
if (RULES[slug]) {
  const parts = new Map(), xf = (M, v, w) => [0, 1, 2].map(k => M[k] * v[0] + M[4 + k] * v[1] + M[8 + k] * v[2] + w * M[12 + k]);
  for (const node of root.listNodes()) { const mesh = node.getMesh(); if (!mesh) continue; const M = node.getWorldMatrix();
    for (const p of mesh.listPrimitives()) {
      const P = p.getAttribute('POSITION'), N = p.getAttribute('NORMAL'), I = p.getIndices(), n = P.getCount(), cnt = I ? I.getCount() : n, at = t => I ? I.getScalar(t) : t;
      const W = [], key = new Map(), par = [], id = [];
      for (let i = 0; i < n; i++) { const w = xf(M, P.getElement(i, []), 1); W.push(w); const k = w.map(v => Math.round(v * 2000)).join(); if (!key.has(k)) { key.set(k, par.length); par.push(par.length); } id.push(key.get(k)); }
      const f = x => { while (par[x] !== x) x = par[x] = par[par[x]]; return x; };
      for (let t = 0; t < cnt; t += 3) { const a = f(id[at(t)]); for (const k of [1, 2]) { const b = f(id[at(t + k)]); if (a !== b) par[b] = a; } }
      const box = new Map(), of = t => f(id[at(t)]);
      for (let t = 0; t < cnt; t++) { const r = f(id[at(t)]), b = box.get(r) || {lo: [1e9, 1e9, 1e9], hi: [-1e9, -1e9, -1e9]}; W[at(t)].forEach((v, k) => { b.lo[k] = Math.min(b.lo[k], v); b.hi[k] = Math.max(b.hi[k], v); }); box.set(r, b); }
      const name = new Map([...box].map(([r, b]) => [r, RULES[slug](b.lo.map((v, k) => (v + b.hi[k]) / 2), b.lo.map((v, k) => b.hi[k] - v), node.getName(), p.getMaterial()?.getName())]));
      if (process.env.DBG) for (const [r, b] of box) if (b.hi[0] > .92 || b.hi[1] > .5) console.log('comp', name.get(r), b.lo.map(v => v.toFixed(2)).join(), b.hi.map(v => v.toFixed(2)).join());
      const tris = new Map(); for (let t = 0; t < cnt; t += 3) { const nm = name.get(of(t)); if (nm) { if (!tris.has(nm)) tris.set(nm, []); tris.get(nm).push(at(t), at(t + 1), at(t + 2)); } }
      for (const [nm, list] of tris) { const map = new Map(), idx = list.map(i => { if (!map.has(i)) map.set(i, map.size); return map.get(i); }), src = [...map.keys()];
        const q = doc.createPrimitive().setMaterial(p.getMaterial()).setIndices(doc.createAccessor().setType('SCALAR').setArray(new Uint32Array(idx)).setBuffer(buf));
        for (const sem of p.listSemantics()) { const A = p.getAttribute(sem), pos = sem === 'POSITION', nor = sem === 'NORMAL'; if (sem === 'TANGENT') continue;
          const data = []; src.forEach(i => { if (pos) data.push(...W[i]); else if (nor) { const v = xf(M, N.getElement(i, []), 0), l = Math.hypot(...v) || 1; data.push(...v.map(c => c / l)); } else data.push(...A.getElement(i, [])); });
          q.setAttribute(sem, doc.createAccessor().setType(A.getType()).setArray(new Float32Array(data)).setBuffer(buf)); }
        if (!parts.has(nm)) parts.set(nm, doc.createMesh(nm)); parts.get(nm).addPrimitive(q); }
    } }
  scene.listChildren().forEach(c => c.dispose()); root.listNodes().forEach(n => n.dispose());
  for (const [nm, mesh] of parts) scene.addChild(doc.createNode(nm).setMesh(mesh));
}
// flat list of mesh nodes: every part can move on its own
if (!RULES[slug]) {
  root.listAnimations().forEach(a => { a.listChannels().forEach(c => c.dispose()); a.listSamplers().forEach(c => c.dispose()); a.dispose(); });
  const keep = root.listNodes().filter(n => n.getMesh()).map(n => [n, n.getWorldMatrix()]);
  keep.forEach(([n]) => { const p = n.getParentNode(); if (p) p.removeChild(n); });
  keep.forEach(([n]) => n.listChildren().forEach(c => n.removeChild(c)));
  scene.listChildren().forEach(c => scene.removeChild(c));
  keep.forEach(([n, m]) => { n.setMatrix(m); scene.addChild(n); });
}
if (slug === 'voyager2') scene.listChildren().filter(n => n.getName() === 'Golden_Record').forEach(n => n.getMesh().listPrimitives().forEach(p => p.setMaterial(doc.createMaterial('Golden Record').setBaseColorFactor([.78, .48, .10, 1]).setMetallicFactor(1).setRoughnessFactor(.5))));
const add = await io.read(internals), map = mergeDocuments(doc, add), s2 = map.get(add.getRoot().listScenes()[0]);
const kit = s2.listChildren()[0];                                     // ROOT of the kit; its children are the part groups
for (const g of kit.listChildren()) { const m = g.getWorldMatrix(); kit.removeChild(g); g.setMatrix(m); scene.addChild(g); }
s2.dispose();
await doc.transform(dedup(), prune({keepLeaves: true}), unpartition());
await io.write(out, doc);
scene.listChildren().forEach(n => { const b = getBounds(n); console.log(n.getName(), b.min.map(v => +v.toFixed(2)).join(','), b.max.map(v => +v.toFixed(2)).join(',')); });
