// node prepare_glb.mjs <src.glb> <out.glb> '{"scale":1,"center":null,"drop":["Node"]}'
// Drops unused materials/textures and listed nodes; optionally fits the model to the size and centre
// of the model it replaces (the book scanner places models at a fixed scale). Node names stay as they are.
import {NodeIO} from '@gltf-transform/core';
import {prune, getBounds} from '@gltf-transform/functions';
const [src, out, optS] = process.argv.slice(2), opt = JSON.parse(optS || '{}');
const doc = await new NodeIO().read(src), root = doc.getRoot(), scene = root.listScenes()[0];
for (const n of root.listNodes()) if ((opt.drop || []).some(d => n.getName().startsWith(d))) n.dispose();
await doc.transform(prune({keepLeaves: true, keepAttributes: true}));
const top = scene.listChildren()[0];
if (opt.fit) {                                   // {max: largest dimension, center: [x, y, z]}
  const b = getBounds(scene), k = opt.fit.max / Math.max(...b.max.map((v, i) => v - b.min[i]));
  top.setScale(top.getScale().map(v => v * k));
  top.setTranslation(top.getTranslation().map((v, i) => v * k + opt.fit.center[i] - (b.min[i] + b.max[i]) / 2 * k));
}
await new NodeIO().write(out, doc);
const b = getBounds(scene), centers = {};
root.listNodes().forEach(n => { const q = getBounds(n); centers[n.getName()] = q.min.map((v, i) => (v + q.max[i]) / 2); });
console.log(JSON.stringify({scale: top.getScale()[0], origin: top.getTranslation(), bounds: b, centers,
  meshes: root.listNodes().filter(n => n.getMesh()).map(n => n.getName()),
  parents: Object.fromEntries(root.listNodes().filter(n => n.getParentNode()).map(n => [n.getName(), n.getParentNode().getName()]))}));
