// Brings the station's solar arrays to the December 2026 state. Works on the shipped iss.glb, no Blender needed.
//   1. Adds the last two iROSA arrays: 2A (29 Oct 2026) and 3B (5 Nov 2026), so all 8 wings have one.
//   2. Gives the sunlit side of the 8 legacy wings dark blue cells (the NASA mesh texture reads as brown from afar)
//      and paints the iROSA blankets in the same colour family. The copper Kapton back side stays as it was.
// Usage: node update_solar_arrays_2026.mjs <in iss.glb> <folder with legacy-cells.png, irosa-cells.png> <out iss.glb>
// Needs: @gltf-transform/core @gltf-transform/extensions draco3dgltf gl-matrix
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import draco3d from 'draco3dgltf';
import { vec3 } from 'gl-matrix';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const [src, tex, out] = process.argv.slice(2);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
  'draco3d.decoder': await draco3d.createDecoderModule(), 'draco3d.encoder': await draco3d.createEncoderModule() });
const doc = await io.read(src);
const root = doc.getRoot();
const byName = name => root.listNodes().find(n => n.getName().trim() === name);
const update = byName('ISS_2026_Update');
if (update.getExtras().arrays === '2026-12') throw new Error('this file already has the December 2026 arrays');
const png = name => new Uint8Array(readFileSync(join(tex, name)));

// 1. The two arrays installed in autumn 2026 repeat their neighbour on the same side of the truss.
const group = byName('_N_iROSA__ISS_Roll_Out_Solar_Arrays');
for (const [channel, from, wingFrom, wingTo] of [['2A', '2B', '_8_P6_Truss_01', '_0_P4_Truss_01'], ['3B', '3A', '_3_S4_Truss_02', '_2_S6_Truss_02']]) {
  const d = vec3.sub(vec3.create(), byName(wingTo).getWorldTranslation(), byName(wingFrom).getWorldTranslation());
  for (const part of group.listChildren().filter(n => n.getName().startsWith(`iROSA ${from} `))) {
    const t = part.getTranslation();
    group.addChild(doc.createNode(part.getName().replace(from, channel)).setMesh(part.getMesh())
      .setTranslation([t[0] + d[0], t[1] + d[1], t[2] + d[2]]).setRotation(part.getRotation()).setScale(part.getScale()));
  }
  console.log('added iROSA', channel, 'offset', [...d].map(v => +v.toFixed(3)).join(' '));
}

// 2a. Legacy wings: own material and texture for the sunlit blankets, UVs moved from the shared atlas strip to 0..1.
const cells = doc.createMaterial('ISS2026 legacy cells').setMetallicFactor(0.15).setRoughnessFactor(0.4)
  .setBaseColorTexture(doc.createTexture('ISS2026 legacy cells').setMimeType('image/png').setImage(png('legacy-cells.png')));
const U0 = 0.3019, U1 = 0.6434, V0 = 0.5416, V1 = 0.6032;
let wings = 0;
for (const name of ['_3_S4_Truss_01', '_3_S4_Truss_02', '_2_S6_Truss_01', '_2_S6_Truss_02',
  '_8_P6_Truss_01', '_8_P6_Truss_02', '_0_P4_Truss_01', '_0_P4_Truss_02'])
  for (const node of byName(name).listChildren()) for (const prim of node.getMesh()?.listPrimitives() ?? []) {
    if (prim.getMaterial()?.getName() !== 'shiny_panel') continue;
    const uv = prim.getAttribute('TEXCOORD_0').clone(), arr = new Float32Array(uv.getCount() * 2);
    for (let i = 0; i < uv.getCount(); i++) {
      const [u, v] = uv.getElement(i, []);
      if (u < U0 - .002 || u > U1 + .002 || v < V0 - .002 || v > V1 + .002) throw new Error('unexpected UV on ' + name);
      arr[i * 2] = (u - U0) / (U1 - U0); arr[i * 2 + 1] = (v - V0) / (V1 - V0);
    }
    prim.setAttribute('TEXCOORD_0', uv.setArray(arr)); prim.setMaterial(cells); wings++;
  }
if (wings !== 8) throw new Error('expected 8 wings, got ' + wings);

// 2b. iROSA blankets.
const irosa = root.listMaterials().find(m => m.getName() === 'ISS2026 iROSA cells');
irosa.getBaseColorTexture().setImage(png('irosa-cells.png')).setMimeType('image/png');
irosa.setMetallicFactor(0.15).setRoughnessFactor(0.4);

update.setExtras({ ...update.getExtras(), arrays: '2026-12',
  note: 'Nauka+ERA, Prichal, BEAM, Bishop, IDA-2/3, 8 iROSA added; Pirs, RapidScat, CATS removed; Leonardo and PMA-3 relocated. Representative educational geometry.' });
await io.write(out, doc);
console.log('written', out);
