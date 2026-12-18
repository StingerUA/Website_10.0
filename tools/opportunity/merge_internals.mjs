// Merge the procedural WEB internals (build_opportunity_internals.py) into opportunity.glb.
// Idempotent: internal groups already present in the base file are removed first.
// usage: node merge_internals.mjs <opportunity.glb> <internals.glb> <out.glb>
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { mergeDocuments, prune, dedup } from '@gltf-transform/functions';

const GROUPS = ['WEB_Insulation', 'Rover_Electronics_Module', 'Li_Ion_Batteries', 'Telecom_Radios', 'IMU_and_Heaters', 'Mini_TES'];
const [, , basePath, intPath, outPath] = process.argv;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const doc = await io.read(basePath);
const add = await io.read(intPath);

const root = doc.getRoot();
for (const n of root.listNodes()) if (GROUPS.includes(n.getName())) n.dispose();
const rover = root.listNodes().find((n) => n.getName() === 'Opportunity');

const map = mergeDocuments(doc, add);
const addedScene = map.get(add.getRoot().getDefaultScene() || add.getRoot().listScenes()[0]);
const groups = [];
addedScene.traverse((n) => { if (GROUPS.includes(n.getName())) groups.push(n); });
for (const g of groups) {
  const m = g.getWorldMatrix();           // internals root sits at the origin; keep world placement
  const parent = g.getParentNode();
  if (parent) parent.removeChild(g);
  g.setMatrix(m);
  rover.addChild(g);
}
addedScene.dispose();
const buf = root.listBuffers()[0];
for (const a of root.listAccessors()) a.setBuffer(buf);
for (const b of root.listBuffers()) if (b !== buf) b.dispose();
await doc.transform(dedup(), prune());
await io.write(outPath, doc);
console.log('merged', groups.map((g) => g.getName()).join(', '));
