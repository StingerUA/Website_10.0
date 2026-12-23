#!/usr/bin/env node
/* Makes 3D models lighter without removing a single visible polygon or renaming a part.
 *
 *   npm i --no-save @gltf-transform/core @gltf-transform/extensions @gltf-transform/functions draco3dgltf sharp
 *   node tools/compress_models.mjs assets/models/imece.glb [more files...]
 *
 * Geometry is packed with Draco at high precision, textures become WebP at full resolution.
 * File names stay the same, so the QR codes in the book keep working. Already packed models are skipped.
 */
import { NodeIO, PropertyType } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTTextureWebP, KHRDracoMeshCompression } from '@gltf-transform/extensions';
import { cloneDocument, dedup, draco, listTextureSlots } from '@gltf-transform/functions';
import draco3d from 'draco3dgltf';
import sharp from 'sharp';
import fs from 'node:fs';

const outDir = process.env.OUT || '';
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
  'draco3d.decoder': await draco3d.createDecoderModule(),
  'draco3d.encoder': await draco3d.createEncoderModule()
});
const count = doc => doc.getRoot().listMeshes().reduce((n, m) => n + m.listPrimitives().reduce((k, p) =>
  k + (p.getIndices() ? p.getIndices().getCount() : p.getAttribute('POSITION').getCount()) / 3, 0), 0);
// triangles with two corners on one point, at the precision used for packing
function zeroArea(doc) {
  let n = 0;
  for (const m of doc.getRoot().listMeshes()) {
    let lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
    for (const p of m.listPrimitives()) { const a = p.getAttribute('POSITION'), l = a.getMinNormalized([]), h = a.getMaxNormalized([]); for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], l[i]); hi[i] = Math.max(hi[i], h[i]); } }
    const step = Math.max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) / 65535 || 1;
    for (const p of m.listPrimitives()) {
      const pos = p.getAttribute('POSITION'), idx = p.getIndices(), c = idx ? idx.getCount() : pos.getCount(), v = [[], [], []];
      const same = (a, b) => Math.round((a[0] - lo[0]) / step) === Math.round((b[0] - lo[0]) / step) && Math.round((a[1] - lo[1]) / step) === Math.round((b[1] - lo[1]) / step) && Math.round((a[2] - lo[2]) / step) === Math.round((b[2] - lo[2]) / step);
      for (let i = 0; i < c; i += 3) {
        for (let k = 0; k < 3; k++) pos.getElement(idx ? idx.getScalar(i + k) : i + k, v[k]);
        if (same(v[0], v[1]) || same(v[1], v[2]) || same(v[0], v[2])) n++;
      }
    }
  }
  return n;
}
const names = doc => doc.getRoot().listNodes().map(n => n.getName()).join('|');

for (const file of process.argv.slice(2)) {
  try {
    const before = fs.statSync(file).size;
    const doc = await io.read(file);
    if (doc.getRoot().listExtensionsUsed().some(e => e.extensionName === KHRDracoMeshCompression.EXTENSION_NAME)) { console.log('already packed', file); continue; }
    const tris = count(doc), parts = names(doc);
    await doc.transform(dedup({ propertyTypes: [PropertyType.ACCESSOR, PropertyType.TEXTURE] }));
    let webp = false;
    for (const t of doc.getRoot().listTextures()) {
      const img = t.getImage(); if (!img || t.getMimeType() === 'image/webp') continue;
      const normal = listTextureSlots(t).some(s => /normal/i.test(s));
      const out = await sharp(Buffer.from(img), { limitInputPixels: false }).webp({ quality: normal ? 95 : 91, alphaQuality: 100, effort: 5, smartSubsample: true }).toBuffer();
      if (out.length < img.length * .85) { t.setImage(new Uint8Array(out)).setMimeType('image/webp'); webp = true; }
    }
    if (webp) doc.createExtension(EXTTextureWebP).setRequired(true);
    // "edgebreaker" is the smallest; it leaves out triangles whose corners fall on the same point (they have no area and
    // are never drawn). Accept that, and only that: otherwise use "sequential", which keeps everything.
    const flat = zeroArea(doc);
    let bin = null;
    for (const method of ['edgebreaker', 'sequential']) {
      const copy = cloneDocument(doc);
      await copy.transform(draco({ method, encodeSpeed: 3, decodeSpeed: 5, quantizePosition: 16, quantizeNormal: 12, quantizeTexcoord: 16, quantizeColor: 10, quantizeGeneric: 14, quantizationVolume: 'mesh' }));
      const out = await io.writeBinary(copy);
      const check = await io.readBinary(out);
      const lost = Math.round(tris) - Math.round(count(check));
      if (lost >= 0 && lost <= flat && names(check) === parts) { bin = out; break; }
    }
    if (!bin) { console.log('KEPT (check failed)', file); continue; }
    if (bin.length > before * .8) { console.log('kept, little to win', file, (before / 1e6).toFixed(1)); continue; }
    fs.writeFileSync(outDir ? outDir + '/' + file.split('/').pop() : file, bin);
    console.log(`${(before / 1e6).toFixed(1)} -> ${(bin.length / 1e6).toFixed(1)} MB  ${file}  ${Math.round(tris)} tris, ${flat} without area`);
  } catch (e) { console.log('ERROR', file, e.message); }
}
