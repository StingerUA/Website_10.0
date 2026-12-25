// node finish.mjs <raw.glb> <out.glb> [--planet]   WebP textures, Draco geometry; --planet keeps the size of the maps and gives finer steps to big smooth spheres
import {NodeIO} from '@gltf-transform/core'; import {ALL_EXTENSIONS} from '@gltf-transform/extensions'; import {dedup, prune, weld, draco} from '@gltf-transform/functions';
import d3 from 'draco3dgltf'; import sharp from 'sharp'; import fs from 'fs';
const [src, out] = process.argv.slice(2), planet = process.argv.includes('--planet'), io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'draco3d.decoder': await d3.createDecoderModule(), 'draco3d.encoder': await d3.createEncoderModule()});
const doc = await io.read(src), root = doc.getRoot();
// graphics memory of a phone: full size only where it is seen
const big = n => planet ? 8192 : / mr/.test(n) ? (/MLI|cells|Teflon/.test(n) ? 1024 : 512) : /normal/.test(n) && /paint|anodised|Aluminium|Titanium|Alodine|SiC|Beryllium|Copper|Gold plate|Honeycomb/.test(n) ? 512 : 2048;
for (const t of root.listTextures()) { const n = t.getName() || '', data = /normal| mr/.test(n), [w] = t.getSize(); t.setImage(new Uint8Array(await sharp(t.getImage()).resize(Math.min(w, big(n))).webp({quality: planet && w > 4096 ? 86 : 90, smartSubsample: true}).toBuffer())).setMimeType('image/webp'); }
doc.createExtension(ALL_EXTENSIONS.find(e => e.EXTENSION_NAME === 'EXT_texture_webp')).setRequired(true);
await doc.transform(weld(), dedup(), prune({keepExtras: true, keepLeaves: true}), draco({method: 'edgebreaker', quantizePosition: planet ? 16 : 14, quantizeNormal: planet ? 12 : 10, quantizeTexcoord: planet ? 15 : 13, quantizeColor: 8, encodeSpeed: 3, decodeSpeed: 5}));
const bin = await io.writeBinary(doc); fs.writeFileSync(out, bin);
const tris = root.listMeshes().flatMap(m => m.listPrimitives()).reduce((s, p) => s + p.getIndices().getCount() / 3, 0);
console.log(out.split('/').pop(), Math.round(tris), 'tris', root.listMeshes().flatMap(m => m.listPrimitives()).length, 'prims', root.listTextures().length, 'tex', (bin.length / 1048576).toFixed(1), 'MB');
