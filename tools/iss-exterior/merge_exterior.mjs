// Grafts the 2026 additions into the original station GLB without touching its existing meshes or textures.
// Usage (from a folder with @gltf-transform/core, /functions and gl-matrix installed):
//   node merge_exterior.mjs ../../assets/models/iss.glb build/iss_2026_additions.glb build/exterior-2026.json out.glb
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { mergeDocuments, prune, unpartition } from '@gltf-transform/functions';
import { mat4 } from 'gl-matrix';
import { readFileSync } from 'node:fs';

const [src, additions, plan, out] = process.argv.slice(2);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const doc = await io.read(src);
const add = await io.read(additions);
const cfg = JSON.parse(readFileSync(plan, 'utf8'));
const root = doc.getRoot();
const byName = name => root.listNodes().find(n => n.getName() === name);
const parentOf = node => node.getParentNode();

// 1. Remove modules that are no longer on the station.
for (const name of cfg.remove) {
  const n = byName(name);
  if (!n) throw new Error('missing node ' + name);
  const stack = [n];
  while (stack.length) { const x = stack.pop(); stack.push(...x.listChildren()); x.dispose(); }
  console.log('removed', name);
}

// 2. Relocate Leonardo and PMA-3: newWorld = D * oldWorld ; local = inverse(parentWorld) * newWorld.
for (const [name, D] of Object.entries(cfg.moves)) {
  const n = byName(name);
  if (!n) throw new Error('missing node ' + name);
  const oldWorld = n.getWorldMatrix();
  const p = parentOf(n);
  const pw = p ? p.getWorldMatrix() : mat4.create();
  const newWorld = mat4.multiply(mat4.create(), D, oldWorld);
  const local = mat4.multiply(mat4.create(), mat4.invert(mat4.create(), pw), newWorld);
  n.setMatrix(local);
  console.log('moved', name);
}

// 3. Merge the new modules; they were exported in world space, so they go at the scene root.
mergeDocuments(doc, add);
const scenes = root.listScenes();
const main = scenes[0];
const group = doc.createNode('ISS_2026_Update');
group.setExtras({ note: 'Nauka+ERA, Prichal, BEAM, Bishop, IDA-2/3, 6 iROSA added; Pirs, RapidScat, CATS removed; Leonardo and PMA-3 relocated. Representative educational geometry.', revision: '2026-12-14' });
main.addChild(group);
for (const s of scenes.slice(1)) {
  for (const child of s.listChildren()) { s.removeChild(child); group.addChild(child); }
  s.dispose();
}
root.setDefaultScene(main);
await doc.transform(prune(), unpartition());
await io.write(out, doc);
const tris = root.listMeshes().flatMap(m => m.listPrimitives()).reduce((t, p) => t + (p.getIndices() ? p.getIndices().getCount() : p.getAttribute('POSITION').getCount()) / 3, 0);
console.log('written', out, 'nodes', root.listNodes().length, 'triangles', Math.round(tris));
