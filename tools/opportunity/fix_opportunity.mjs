import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { textureCompress, prune } from '@gltf-transform/functions';
import sharp from 'sharp';
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const doc = await io.read(process.argv[2]);
// physically plausible PBR: only foil and bare metal stay metallic
const set = { tex_panels_n:[.75,.24], tex_panels2_n:[.75,.24], tex_instruments:[.15,.55], tex_body_n:[.35,.5],
  tex_suspension_n:[.6,.45], Silver:[1,.3], tex_mast:[.05,.7], foil_silver:[1,.32], tex_arm:[.15,.55] };
for (const m of doc.getRoot().listMaterials()) {
  const v = set[m.getName()]; if (!v) continue;
  m.setMetallicFactor(v[0]); m.setRoughnessFactor(v[1]); m.setDoubleSided(true);
}
await doc.transform(textureCompress({ encoder: sharp, targetFormat: 'jpeg', quality: 90 }), prune());
await io.write(process.argv[3], doc);
console.log('ok');
