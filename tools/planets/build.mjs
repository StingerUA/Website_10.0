// Planet interiors. node build.mjs <folder with the original planet GLBs> <textures folder> <out folder> <planets.json>
// The visible surface is the original mesh and texture, cut into two halves; the layers inside are generated.
// Originals: git show 99c250e:assets/models/<planet>.glb
import fs from 'fs';
import {NodeIO, Document} from '@gltf-transform/core';
import {ALL_EXTENSIONS, EXTTextureWebP} from '@gltf-transform/extensions';
import {getBounds, metalRough, prune, unpartition} from '@gltf-transform/functions';
import draco from 'draco3dgltf';
import sharp from 'sharp';
import {MeshoptDecoder} from 'meshoptimizer';
const [SRC, TEX, OUT, CFG] = process.argv.slice(2), cfg = JSON.parse(fs.readFileSync(CFG));
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'draco3d.decoder': await draco.createDecoderModule(), 'draco3d.encoder': await draco.createEncoderModule(), 'meshopt.decoder': MeshoptDecoder});
const xf = (m, p, w) => [0, 1, 2].map(i => m[i] * p[0] + m[4 + i] * p[1] + m[8 + i] * p[2] + w * m[12 + i]);
const unit = v => { const l = Math.hypot(...v) || 1; return v.map(x => x / l); };

for (const P of cfg) {
  const doc = await io.read(`${SRC}/${P.slug}.glb`);
  await doc.transform(metalRough());
  const root = doc.getRoot(), scene = root.listScenes()[0], buf = root.listBuffers()[0];
  doc.createExtension(EXTTextureWebP).setRequired(true);
  const tex = {}, T = n => tex[n] ||= doc.createTexture(n).setImage(fs.readFileSync(`${TEX}/${n}.webp`)).setMimeType('image/webp');
  const planet = root.listNodes().filter(n => n.getMesh() && !/ring/i.test(n.getName()))[0];
  const b = getBounds(planet), C = b.min.map((v, i) => (v + b.max[i]) / 2), Rv = b.min.map((v, i) => (b.max[i] - v) / 2), R = Rv[0];
  const top = doc.createNode(P.slug + '_interior'); scene.addChild(top);
  const acc = (a, t) => doc.createAccessor().setType(t).setArray(a).setBuffer(buf);
  const mk = (name, prims) => { const mesh = doc.createMesh(name); prims.forEach(p => { if (!p.pos.length) return;
    mesh.addPrimitive(doc.createPrimitive().setMaterial(p.mat).setAttribute('POSITION', acc(new Float32Array(p.pos), 'VEC3')).setAttribute('NORMAL', acc(new Float32Array(p.nor), 'VEC3')).setAttribute('TEXCOORD_0', acc(new Float32Array(p.uv), 'VEC2')).setIndices(acc(new Uint32Array(p.idx), 'SCALAR'))); });
    const n = doc.createNode(name).setMesh(mesh); top.addChild(n); return n; };
  const material = l => { const m = doc.createMaterial(l.id).setBaseColorTexture(T(l.tex)).setMetallicFactor(l.metal || 0).setRoughnessFactor(l.rough ?? .85);
    if (l.glow) m.setEmissiveTexture(T(l.tex)).setEmissiveFactor([l.glow, l.glow, l.glow]); return m; };

  // --- generated half shell: sign -1 = left half, +1 = right half, 0 = full ball. r1 outer, r2 inner radius (units of R)
  const NU = 48, NV = 48;
  const shell = (sign, r1, r2, mat, skipOuter) => {
    const pos = [], nor = [], uv = [], idx = [];
    const surf = (r, flip) => { const o = pos.length / 3, u0 = sign ? (sign > 0 ? -.25 : .25) : 0, span = sign ? .5 : 1, n = sign ? NU : NU * 2;
      for (let j = 0; j <= NV; j++) for (let i = 0; i <= n; i++) { const u = u0 + span * i / n, v = j / NV, a = u * 2 * Math.PI, t = v * Math.PI;
        const d = [Math.sin(t) * Math.cos(a), Math.cos(t), -Math.sin(t) * Math.sin(a)];
        pos.push(...d.map((x, k) => C[k] + x * r * Rv[k])); nor.push(...d.map(x => flip ? -x : x)); uv.push(u + .5, v); }
      for (let j = 0; j < NV; j++) for (let i = 0; i < n; i++) { const a = o + j * (n + 1) + i, c = a + n + 1; flip ? idx.push(a, a + 1, c, a + 1, c + 1, c) : idx.push(a, c, a + 1, a + 1, c, c + 1); } };
    if (!skipOuter) surf(r1, false);
    if (r2 > 0 && sign) surf(r2, true);
    if (sign) { const o = pos.length / 3, n = 128, rings = 6;               // the flat cut face
      for (let k = 0; k <= rings; k++) for (let i = 0; i <= n; i++) { const a = i / n * 2 * Math.PI, r = r2 + (r1 - r2) * k / rings, y = Math.cos(a) * r, z = Math.sin(a) * r;
        pos.push(C[0], C[1] + y * Rv[1], C[2] + z * Rv[2]); nor.push(-sign, 0, 0); uv.push(.5 + z * .22, .5 + y * .44); }
      for (let k = 0; k < rings; k++) for (let i = 0; i < n; i++) { const a = o + k * (n + 1) + i, c = a + n + 1; sign < 0 ? idx.push(a, a + 1, c, a + 1, c + 1, c) : idx.push(a, c, a + 1, a + 1, c, c + 1); } }
    return {pos, nor, uv, idx, mat};
  };
  // --- original surface: world space, clipped at x = centre
  const m4 = planet.getWorldMatrix();
  const clip = sign => planet.getMesh().listPrimitives().map(p => {
    const g = n => p.getAttribute(n), Pn = g('POSITION'), N = g('NORMAL'), U = g('TEXCOORD_0'), I = p.getIndices(), cnt = I ? I.getCount() : Pn.getCount();
    const V = i => ({p: xf(m4, Pn.getElement(i, []), 1), n: N ? unit(xf(m4, N.getElement(i, []), 0)) : [0, 1, 0], u: U ? U.getElement(i, []) : [0, 0]});
    const o = {pos: [], nor: [], uv: [], idx: [], mat: p.getMaterial()}, sd = v => sign * (v.p[0] - C[0]);
    const mix = (a, c) => { const t = sd(a) / (sd(a) - sd(c)), L = (x, y) => x.map((v, i) => v + (y[i] - v) * t); return {p: L(a.p, c.p), n: unit(L(a.n, c.n)), u: L(a.u, c.u)}; };
    for (let t = 0; t < cnt; t += 3) { const v = [0, 1, 2].map(k => V(I ? I.getScalar(t + k) : t + k)), q = [];
      for (let k = 0; k < 3; k++) { const a = v[k], c = v[(k + 1) % 3]; if (sd(a) >= 0) q.push(a); if ((sd(a) >= 0) !== (sd(c) >= 0)) q.push(mix(a, c)); }
      const s = o.pos.length / 3; q.forEach(w => { o.pos.push(...w.p); o.nor.push(...w.n); o.uv.push(...w.u); }); for (let k = 1; k + 1 < q.length; k++) o.idx.push(s, s + k, s + k + 1); }
    return o; });

  // --- layers, outermost first; distances are worked out from the inside so the halves open like nesting dolls
  const L = P.layers, dist = []; let d = 0;
  for (let i = L.length - 1; i >= 0; i--) { if (i < L.length - 1) d += (i === L.length - 2 ? .1 : 0) + L[i + 1].r * .66 + .09; dist[i] = i === L.length - 1 ? 0 : d; }
  const nodes = {};
  L.forEach((l, i) => {
    const inner = i + 1 < L.length ? L[i + 1].r : 0;
    if (!inner) { mk(l.id, [shell(0, l.r, 0, material(l))]); nodes[l.id] = {[l.id]: [0, 0, 0]}; return; }
    nodes[l.id] = {};
    for (const [s, k] of [[-1, 'A'], [1, 'B']]) {
      const prims = l.air ? [Object.assign(shell(s, l.r, 0, l._m ||= doc.createMaterial(l.id).setBaseColorFactor([...l.air, l.alpha]).setEmissiveFactor([.03, .16, .42]).setAlphaMode('BLEND').setRoughnessFactor(1).setMetallicFactor(0)), {})]
        : l.surface ? [...clip(s), shell(s, .985, inner, l._m ||= material(l), true)] : [shell(s, l.r, inner, l._m ||= material(l))];
      if (l.air) { const q = prims[0], n = (NU + 1) * (NV + 1); q.pos.length = q.nor.length = n * 3; q.uv.length = n * 2; q.idx.length = NU * NV * 6; }   // only the thin dome
      mk(l.id + '_' + k, prims); nodes[l.id][l.id + '_' + k] = [+(s * dist[i] * R).toFixed(4), 0, 0];
    }
  });
  const rings = root.listNodes().filter(n => n.getMesh() && /ring/i.test(n.getName()));
  if (rings.length) nodes.Rings = Object.fromEntries(rings.map(n => [n.getName(), [0, +(1.55 * R).toFixed(3), 0]]));
  planet.dispose();
  for (const t of root.listTextures()) if (t.getMimeType() !== 'image/webp') t.setImage(await sharp(t.getImage()).webp({quality: 90}).toBuffer()).setMimeType('image/webp');
  await doc.transform(prune(), unpartition());
  await io.write(`${OUT}/${P.slug}.glb`, doc);
  fs.writeFileSync(`${TEX}/${P.slug}.nodes.json`, JSON.stringify(nodes));
  console.log(P.slug, (fs.statSync(`${OUT}/${P.slug}.glb`).size / 1024 | 0) + ' KB', 'R', R, dist.map(x => +x.toFixed(2)).join(' '), JSON.stringify(getBounds(scene).max.map(v => +v.toFixed(1))));
}
