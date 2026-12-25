// node iss_merge.mjs <iss.glb> <iss_add_raw.glb> <textures dir> <out.glb>   the station: NASA model with sharper maps, new parts of iss.py instead of the old simple ones
import {NodeIO} from '@gltf-transform/core'; import {ALL_EXTENSIONS} from '@gltf-transform/extensions'; import {mergeDocuments, unpartition, dedup, prune, weld, draco} from '@gltf-transform/functions'; import d3 from 'draco3dgltf'; import sharp from 'sharp'; import fs from 'fs';
const [base, add, tex, out] = process.argv.slice(2), io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'draco3d.decoder': await d3.createDecoderModule(), 'draco3d.encoder': await d3.createEncoderModule()});
const doc = await io.read(base), root = doc.getRoot(), scene = root.listScenes()[0];
const kill = n => { n.listChildren().forEach(kill); n.dispose(); };
for (const n of root.listNodes().filter(n => n.getName() === 'ISS_2026_Update' || /_[PS][46]_Truss_0[12]$/.test(n.getName()))) kill(n);
const buf = root.listBuffers()[0], textures = root.listTextures(), rel = new Map();
textures.forEach((t, i) => { const f = `${tex}/tex${i}.png`; if (fs.existsSync(f)) { t.setImage(new Uint8Array(fs.readFileSync(f))).setMimeType('image/png'); const n = doc.createTexture(`relief ${i} normal`).setImage(new Uint8Array(fs.readFileSync(`${tex}/tex${i}_n.png`))).setMimeType('image/png'); rel.set(t, n); } });
const hull3 = root.listMaterials().find(m => m.getName() === 'ISS_03_dull').getBaseColorTexture(); for (const m of root.listMaterials()) if (/^ISS_03_dull_00/.test(m.getName())) m.setBaseColorTexture(hull3);        // the same picture came three times
for (const m of root.listMaterials()) { const t = m.getBaseColorTexture(); if (rel.has(t) && !m.getNormalTexture()) m.setNormalTexture(rel.get(t)).setNormalScale(/AO/.test(m.getName()) ? .6 : 1); }
const extra = await io.read(add), had = new Set(scene.listChildren()); mergeDocuments(doc, extra);
const all = root.listScenes(), s2 = all[all.length - 1]; for (const n of s2.listChildren()) { s2.removeChild(n); if (n.getName() === 'Model') { n.setName('ISS_HD_Parts').setScale([1 / 36.3, 1 / 36.3, 1 / 36.3]).setTranslation([0, 0, 0]); } scene.addChild(n); } s2.dispose(); root.setDefaultScene(scene);
const big = n => /relief/.test(n) ? 1024 : / mr/.test(n) ? 512 : /normal/.test(n) && /paint|anodised|Aluminium|Titanium|white|gold|Copper|Honeycomb/i.test(n) ? 512 : /cells|Flag/.test(n) || !n ? 2048 : 1024;
for (const t of root.listTextures()) { const n = t.getName() || '', [w] = t.getSize(); t.setImage(new Uint8Array(await sharp(t.getImage()).resize(Math.min(w, big(n))).webp({quality: 88, smartSubsample: true}).toBuffer())).setMimeType('image/webp'); }
doc.createExtension(ALL_EXTENSIONS.find(e => e.EXTENSION_NAME === 'EXT_texture_webp')).setRequired(true);
await doc.transform(unpartition(), weld(), dedup(), prune({keepExtras: true}), draco({method: 'edgebreaker', quantizePosition: 16, quantizeNormal: 10, quantizeTexcoord: 13, quantizeColor: 8, encodeSpeed: 3, decodeSpeed: 5}));
const bin = await io.writeBinary(doc); fs.writeFileSync(out, bin);
console.log(out.split('/').pop(), Math.round(root.listMeshes().flatMap(m => m.listPrimitives()).reduce((s, p) => s + p.getIndices().getCount() / 3, 0)), 'tris', root.listMeshes().flatMap(m => m.listPrimitives()).length, 'prims', root.listTextures().length, 'tex', (bin.length / 1048576).toFixed(1), 'MB');
