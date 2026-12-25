// node plain.mjs in.glb out.glb   unpacks a site model (no Draco, WebP or quantization), for toyota.py
import {NodeIO} from '@gltf-transform/core'; import {ALL_EXTENSIONS} from '@gltf-transform/extensions'; import {dequantize, unpartition} from '@gltf-transform/functions'; import d3 from 'draco3dgltf'; import sharp from 'sharp'; import {MeshoptDecoder} from 'meshoptimizer';
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'draco3d.decoder': await d3.createDecoderModule(), 'meshopt.decoder': MeshoptDecoder});
const doc = await io.read(process.argv[2]); for (const e of doc.getRoot().listExtensionsUsed()) if (/draco|meshopt|quantiz/i.test(e.extensionName)) e.dispose();
await doc.transform(dequantize()); for (const t of doc.getRoot().listTextures()) t.setImage(new Uint8Array(await sharp(t.getImage()).png().toBuffer())).setMimeType('image/png');
for (const e of doc.getRoot().listExtensionsUsed()) if (/webp/i.test(e.extensionName)) e.dispose(); await io.write(process.argv[3], doc);
