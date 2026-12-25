// node fix_labels.mjs <dir with stage2 *.glb>   The words on the far (+Z) hatch wall were made upside down: turn every line in its place.
import {NodeIO} from '@gltf-transform/core'; import {ALL_EXTENSIONS} from '@gltf-transform/extensions'; import {draco} from '@gltf-transform/functions'; import d3 from 'draco3dgltf'; import fs from 'fs';
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'draco3d.decoder': await d3.createDecoderModule(), 'draco3d.encoder': await d3.createEncoderModule()});
const LINES = [1.05, .81, .32, -.35], dir = process.argv[2];
for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.glb') && !/cupola|prichal/.test(f))) {
  const doc = await io.read(`${dir}/${f}`), root = doc.getRoot(); if (root.getAsset().extras?.labelsFixed) { console.log(f, 'already done'); continue; }
  let zmax = -9; const prims = root.listNodes().filter(n => n.getMesh()).flatMap(n => n.getMesh().listPrimitives().map(p => [n, p])); for (const [n, p] of prims) zmax = Math.max(zmax, p.getAttribute('POSITION').getMaxNormalized([])[2] + n.getTranslation()[2]);
  let moved = 0; const done = new Set();
  for (const [node, p] of prims) {
    const a = p.getAttribute('POSITION'); if (done.has(a)) continue; done.add(a); const P = a.getArray(), N = p.getAttribute('NORMAL')?.getArray(), I = p.getIndices().getArray(), n = P.length / 3; if (a.getComponentType() !== 5126 || node.getScale().some(v => v !== 1) || Math.abs(node.getRotation()[3]) < .9999) throw new Error('unexpected mesh');
    const T = node.getTranslation(); for (let i = 0; i < n * 3; i++) P[i] += T[i % 3];
    const par = new Int32Array(n).map((_, i) => i), find = i => { while (par[i] !== i) i = par[i] = par[par[i]]; return i; }, key = new Map();
    for (let i = 0; i < n; i++) { if (P[i * 3 + 2] < zmax - .7) continue; const k = `${Math.round(P[i * 3] * 5e3)},${Math.round(P[i * 3 + 1] * 5e3)},${Math.round(P[i * 3 + 2] * 5e3)}`; if (key.has(k)) par[i] = find(key.get(k)); else key.set(k, i); }
    for (let i = 0; i < I.length; i += 3) { const r = find(I[i]); par[find(I[i + 1])] = r; par[find(I[i + 2])] = r; }
    const box = new Map(); for (let i = 0; i < n; i++) { const r = find(i), b = box.get(r) || box.set(r, [9, 9, 9, -9, -9, -9]).get(r); for (let k = 0; k < 3; k++) { b[k] = Math.min(b[k], P[i * 3 + k]); b[k + 3] = Math.max(b[k + 3], P[i * 3 + k]); } }
    for (let i = 0; i < n; i++) { const b = box.get(find(i)); if (b[2] < zmax - .7 || b[5] - b[2] > .03 || b[4] - b[1] > .13 || b[3] - b[0] > .16) continue; const h = LINES.find(h => b[1] > h - .075 && b[4] < h + .075 && b[0] > -.62 && b[3] < .62); if (h === undefined) continue;
      P[i * 3] *= -1; P[i * 3 + 1] = 2 * h - P[i * 3 + 1]; if (N) { N[i * 3] *= -1; N[i * 3 + 1] *= -1; } moved++; }
    for (let i = 0; i < n * 3; i++) P[i] -= T[i % 3];
    a.setArray(P);
  }
  root.getAsset().extras = {...(root.getAsset().extras || {}), labelsFixed: true};
  await doc.transform(draco({method: 'edgebreaker', quantizePosition: 14, quantizeNormal: 10, quantizeTexcoord: 12})); const b0 = fs.statSync(`${dir}/${f}`).size, bin = await io.writeBinary(doc); fs.writeFileSync(`${dir}/${f}`, bin); console.log(f, 'moved', moved, 'vertices', b0, '->', bin.length);
}
