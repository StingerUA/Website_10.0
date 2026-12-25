// The new models were made with USDZ_TRIS=400000 SV_MB=7 (Earth and Saturn SV_MB=9)
// node telescopes.mjs <assets/models dir> <out dir> <work dir> [names]
// Detailed models for AR, from the maximum-detail models (assets/models/hd):
//   <work>/<name>/   meshes + textures, about 600 000 triangles -> telescopes_usdz.py makes <name>.usdz for iPhone
//   <out>/<name>-sv.glb   for Google Scene Viewer: plain glTF below 15 MB
// Quick Look reads no vertex colours, so the baked shadows go another way: all parts of one plain colour share a single
// material with a small palette picture (row = paint, column = shadow); foils, solar cells, boxes keep their own pictures
// and get the shadow through a second set of texture coordinates (st1, iOS 16+).
import {NodeIO, Document, getBounds} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {MeshoptDecoder, MeshoptSimplifier, MeshoptEncoder} from 'meshoptimizer';
import draco from 'draco3dgltf'; import sharp from 'sharp'; import fs from 'fs';
const [src, out, work, only] = process.argv.slice(2);
const PLANETS = 'mercury venus earth mars jupiter saturn uranus neptune'.split(' ');
const NAMES = ('hubble jameswebb kepler chandra spitzer tess euclid gaia roman herschel cgro fermi ' +
  'turksat-1b turksat-2a turksat-3a turksat-4a turksat-5a turksat-5b turksat-6a rasat gokturk-1 gokturk-2 imece lagari sputnik voyager1 marsodyssey marsreconnaissance exomars ' +
  'curiosity perseverance opportunity sojourner zhurong ingenuity toyota ' + PLANETS.join(' ')).split(' ').filter(n => !only || only.split(',').includes(n));
const SIZE = 1;                                  // metres, longest side when it is put in the room
const USDZ_TRIS = +process.env.USDZ_TRIS || 600000, SV_MB = +process.env.SV_MB || 13.6;
/* size in the room, as in alba-ar-anchor.js: models made in real size (0.4-5 m) keep it, the others are 1 m */
const TELE = /^(hubble|jameswebb|kepler|chandra|spitzer|tess|euclid|gaia|roman|herschel|cgro|fermi)$/;
async function roomSize(name) {
  const f = `${src}/${name}.glb`; if (TELE.test(name) || !fs.existsSync(f)) return 1;
  const b = getBounds((await io.read(f)).getRoot().listScenes()[0]), big = Math.max(...b.max.map((v, i) => v - b.min[i])); return big >= .4 && big <= 5 ? big : 1;
}
const KEEP = /MLI|Kapton$|Teflon|Sunshield|CFRP|Honeycomb|Solar|Silicon|cells|gold$|Circuit|^Box|OSR|CCD|etector|Flag|record|plate$|label|badge|Tyre|Instruments|screen|Seat|Leather|Carpet|Wheel|skin/;   // always with their own pictures
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'draco3d.decoder': await draco.createDecoderModule(), 'meshopt.decoder': MeshoptDecoder});
await MeshoptSimplifier.ready; await MeshoptEncoder.ready;
const srgb = v => Math.round(255 * (v <= .0031308 ? 12.92 * v : 1.055 * Math.max(0, v) ** (1 / 2.4) - .055)), linear = b => { b /= 255; return b <= .04045 ? b / 12.92 : ((b + .055) / 1.055) ** 2.4; };

/* all triangles of one material in one list, in room coordinates */
function collect(root) {
  const mats = new Map();
  for (const n of root.listNodes()) { const mesh = n.getMesh(); if (!mesh) continue; const w = n.getWorldMatrix();
    const [a, b, c, d, e, f, g, h, i] = [w[0], w[4], w[8], w[1], w[5], w[9], w[2], w[6], w[10]], det = a * (e * i - f * h) - b * (d * i - f * g) + c * (d * h - e * g);
    const C = [e * i - f * h, f * g - d * i, d * h - e * g, c * h - b * i, a * i - c * g, b * g - a * h, b * f - c * e, c * d - a * f, a * e - b * d].map(x => x * Math.sign(det));   // for normals
    for (const p of mesh.listPrimitives()) { const m = p.getMaterial(), o = mats.get(m) || mats.set(m, {P: [], N: [], T: [], A: [], I: [], n: 0}).get(m);
      const pos = p.getAttribute('POSITION'), nor = p.getAttribute('NORMAL'), uv = p.getAttribute('TEXCOORD_0'), col = p.getAttribute('COLOR_0'), k = pos.getCount(), v = [];
      const P = new Float32Array(k * 3), N = new Float32Array(k * 3), T = new Float32Array(k * 2), A = new Float32Array(k);
      for (let q = 0; q < k; q++) {
        pos.getElement(q, v); for (let r = 0; r < 3; r++) P[q * 3 + r] = w[r] * v[0] + w[4 + r] * v[1] + w[8 + r] * v[2] + w[12 + r];
        nor.getElement(q, v); const x = C[0] * v[0] + C[1] * v[1] + C[2] * v[2], y = C[3] * v[0] + C[4] * v[1] + C[5] * v[2], z = C[6] * v[0] + C[7] * v[1] + C[8] * v[2], l = Math.hypot(x, y, z) || 1; N.set([x / l, y / l, z / l], q * 3);
        if (uv) { uv.getElement(q, v); T[q * 2] = v[0]; T[q * 2 + 1] = v[1]; }
        A[q] = col ? col.getElement(q, v)[0] : 1; }
      const I = Uint32Array.from(p.getIndices().getArray(), x => x + o.n); if (det < 0) for (let q = 0; q < I.length; q += 3) { const t = I[q]; I[q] = I[q + 1]; I[q + 1] = t; }
      o.P.push(P); o.N.push(N); o.T.push(T); o.A.push(A); o.I.push(I); o.n += k; } }
  const cat = (l, F) => { const r = new F(l.reduce((s, x) => s + x.length, 0)); let q = 0; for (const x of l) { r.set(x, q); q += x.length; } return r; };
  let lo = [9e9, 9e9, 9e9], hi = [-9e9, -9e9, -9e9];
  for (const o of mats.values()) { o.P = cat(o.P, Float32Array); o.N = cat(o.N, Float32Array); o.T = cat(o.T, Float32Array); o.A = cat(o.A, Float32Array); o.I = cat(o.I, Uint32Array); for (let q = 0; q < o.P.length; q++) { lo[q % 3] = Math.min(lo[q % 3], o.P[q]); hi[q % 3] = Math.max(hi[q % 3], o.P[q]); } }
  const k = SIZE / Math.max(...hi.map((v, q) => v - lo[q])), mid = [(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2];
  for (const o of mats.values()) for (let q = 0; q < o.P.length; q++) o.P[q] = (o.P[q] - mid[q % 3]) * k;
  return mats;
}
/* same vertices once; `keys` = numbers of a vertex, already rounded */
function weld(o, uv) {
  const n = o.P.length / 3, cols = uv ? 9 : 7, K = new Int32Array(n * cols);
  for (let i = 0; i < n; i++) { const j = i * cols; for (let q = 0; q < 3; q++) { K[j + q] = Math.round(o.P[i * 3 + q] * 2e6); K[j + 3 + q] = Math.round(o.N[i * 3 + q] * 200); } K[j + 6] = Math.round(o.A[i] * 40); if (uv) { K[j + 7] = Math.round(o.T[i * 2] * 8192); K[j + 8] = Math.round(o.T[i * 2 + 1] * 8192); } }
  let size = 1; while (size < n * 2) size *= 2; const table = new Int32Array(size).fill(-1), map = new Uint32Array(n), first = []; let count = 0;
  for (let i = 0; i < n; i++) { let h = 2166136261; const j = i * cols; for (let q = 0; q < cols; q++) h = Math.imul(h ^ K[j + q], 16777619) ^ (h >>> 13); h = (h ^ (h >>> 15)) & (size - 1);
    for (;;) { const t = table[h]; if (t < 0) { table[h] = i; map[i] = count++; first.push(i); break; } let same = true; for (let q = 0; q < cols; q++) if (K[t * cols + q] !== K[j + q]) { same = false; break; } if (same) { map[i] = map[t]; break; } h = (h + 1) & (size - 1); } }
  const pick = (S, w) => { const r = new Float32Array(count * w); for (let i = 0; i < count; i++) for (let q = 0; q < w; q++) r[i * w + q] = S[first[i] * w + q]; return r; };
  const I = []; for (let i = 0; i < o.I.length; i += 3) { const a = map[o.I[i]], b = map[o.I[i + 1]], c = map[o.I[i + 2]]; if (a !== b && b !== c && a !== c) I.push(a, b, c); }
  return {P: pick(o.P, 3), N: pick(o.N, 3), T: pick(o.T, 2), A: pick(o.A, 1), I: Uint32Array.from(I)};
}
const WN = +process.env.WN || .0012, WA = .0006, WT = .0004;
function reduced(o, err, uv) {
  const n = o.P.length / 3, w = uv ? 6 : 4, X = new Float32Array(n * w);
  for (let i = 0; i < n; i++) { X[i * w] = o.N[i * 3]; X[i * w + 1] = o.N[i * 3 + 1]; X[i * w + 2] = o.N[i * 3 + 2]; X[i * w + 3] = o.A[i]; if (uv) { X[i * w + 4] = o.T[i * 2]; X[i * w + 5] = o.T[i * 2 + 1]; } }
  // attribute weights are relative to the size of the list, the error is absolute (metres): keep both in metres
  const ext = MeshoptSimplifier.getScale(o.P, 3), W = [WN, WN, WN, WA, ...(uv ? [WT, WT] : [])].map(x => x / ext);
  return MeshoptSimplifier.simplifyWithAttributes(o.I, o.P, 3, X, w, W, null, 0, err, ['ErrorAbsolute', 'Prune', 'Permissive'])[0];
}
function compact(o, I) {
  const J = new Uint32Array(I), [map, count] = MeshoptEncoder.reorderMesh(J, true, true);
  const pick = (S, w) => { const r = new Float32Array(count * w); for (let i = 0; i < map.length; i++) if (map[i] !== 0xffffffff) for (let q = 0; q < w; q++) r[map[i] * w + q] = S[i * w + q]; return r; };
  return {P: pick(o.P, 3), N: pick(o.N, 3), T: pick(o.T, 2), A: pick(o.A, 1), I: J};
}
const area = o => { let s = 0; for (let i = 0; i < o.I.length; i += 3) { const [a, b, c] = [0, 1, 2].map(q => o.I[i + q] * 3), P = o.P, u = [0, 1, 2].map(q => P[b + q] - P[a + q]), v = [0, 1, 2].map(q => P[c + q] - P[a + q]); s += Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) / 2; } return s; };
const mean = async t => { const {data, info} = await sharp(t.getImage()).removeAlpha().raw().toBuffer({resolveWithObject: true}); const s = [0, 0, 0], c = info.channels; for (let i = 0; i < data.length; i += c) for (let q = 0; q < 3; q++) s[q] += data[i + Math.min(q, c - 1)]; return {raw: s.map(x => x * c / data.length / 255), lin: await (async () => { const L = [0, 0, 0]; for (let i = 0; i < data.length; i += c) for (let q = 0; q < 3; q++) L[q] += linear(data[i + Math.min(q, c - 1)]); return L.map(x => x * c / data.length); })()}; };
async function paint(m) {   // one flat colour, roughness and metalness of a material
  const f = m.getBaseColorFactor(), b = m.getBaseColorTexture(), r = m.getMetallicRoughnessTexture(), B = b ? (await mean(b)).lin : [1, 1, 1], R = r ? (await mean(r)).raw : [1, 1, 1];
  return {color: B.map((x, q) => x * f[q]), rough: R[1] * m.getRoughnessFactor(), metal: R[2] * m.getMetallicFactor()};
}
const jpg = (img, max, q, sub) => sharp(img).resize(max, max, {fit: 'inside', withoutEnlargement: true}).flatten({background: '#fff'}).jpeg({quality: q, mozjpeg: true, chromaSubsampling: sub}).toBuffer();
/* how strong a relief picture is, in steps of 0..255: a weak one needs finer JPEG, or its blocks show in the reflections */
const relief = async img => Math.max(...(await sharp(img).stats()).channels.slice(0, 2).map(c => c.stdev));
async function pictures(m, big, fine = big) {
  const f = m.getBaseColorFactor(), t = {}, blend = m.getAlphaMode() === 'BLEND', glow = !!m.getEmissiveTexture(), b = m.getBaseColorTexture(), n = m.getNormalTexture(), r = m.getMetallicRoughnessTexture();
  if (blend && b) t.alpha = await sharp(b.getImage()).ensureAlpha().extractChannel(3).resize(Math.min(big, 4096), Math.min(big, 4096), {fit: 'inside', withoutEnlargement: true}).jpeg({quality: 90, mozjpeg: true}).toBuffer();
  if (b) { let im = b.getImage(); if (f.slice(0, 3).some(x => x < .995)) { const {data, info} = await sharp(im).removeAlpha().raw().toBuffer({resolveWithObject: true}); for (let i = 0; i < data.length; i++) data[i] = srgb(linear(data[i]) * f[i % 3]); im = await sharp(data, {raw: info}).png().toBuffer(); } t.color = await jpg(im, big, 88, '4:4:4'); }
  if (n) { const s = await relief(n.getImage()); if (s > 1.2) { t.normal = await jpg(n.getImage(), fine, s < 6 ? 97 : 90, '4:4:4'); t.fine = s < 6; } }
  if (r) { let im = r.getImage(); const {data, info} = await sharp(im).removeAlpha().raw().toBuffer({resolveWithObject: true}); for (let i = 0; i < data.length; i += info.channels) { data[i] = 255; data[i + 1] = Math.round(data[i + 1] * m.getRoughnessFactor()); data[i + 2] = Math.round(data[i + 2] * m.getMetallicFactor()); } t.mr = await jpg(await sharp(data, {raw: info}).png().toBuffer(), 512, 88, '4:4:4'); }
  return {t, color: f.slice(0, 3), rough: m.getRoughnessFactor(), metal: m.getMetallicFactor(), emissive: m.getEmissiveFactor(), glow, opacity: blend ? f[3] : 1, coat: m.getExtension('KHR_materials_clearcoat') ? 1 : 0};
}
/* colour + opacity in one PNG for glTF */
async function cutout(color, alpha, big) { const {data, info} = await sharp(color).resize(big, big, {fit: 'inside', withoutEnlargement: true}).removeAlpha().raw().toBuffer({resolveWithObject: true});
  return sharp(data, {raw: info}).joinChannel(await sharp(alpha).resize(info.width, info.height, {fit: 'fill'}).extractChannel(0).raw().toBuffer(), {raw: {width: info.width, height: info.height, channels: 1}}).png({compressionLevel: 9}).toBuffer(); }
const COLS = 32, ROW = 16;
async function palette(rows) {
  let H = 32; while (H < rows.length * ROW) H *= 2;
  const C = Buffer.alloc(COLS * H * 3), M = Buffer.alloc(COLS * H * 3, 255);
  for (let y = 0; y < H; y++) { const r = rows[Math.min(rows.length - 1, y / ROW | 0)]; for (let x = 0; x < COLS; x++) { const i = (y * COLS + x) * 3; for (let q = 0; q < 3; q++) C[i + q] = srgb(r.color[q] * x / (COLS - 1)); M[i + 1] = Math.round(255 * r.rough); M[i + 2] = Math.round(255 * r.metal); } }
  const png = b => sharp(b, {raw: {width: COLS, height: H, channels: 3}}).png({compressionLevel: 9}).toBuffer();
  return {H, color: await png(C), mr: await png(M), shade: await sharp(Buffer.from(Array.from({length: COLS * 16 * 3}, (_, i) => Math.round(255 * ((i / 3 | 0) % COLS) / (COLS - 1)))), {raw: {width: COLS, height: 16, channels: 3}}).png().toBuffer()};
}
const shadeU = a => (.5 + Math.min(1, Math.max(0, a)) * (COLS - 1)) / COLS;

/* parts of the model at a given fineness: [{name, mat | null (palette), P N T A I}] */
function assemble(list, err) {
  const parts = [], plain = {P: [], N: [], T: [], I: [], n: 0}; let tris = 0;
  for (const o of list) { const c = compact(o.g, o.name === 'Rings' ? o.g.I : reduced(o.g, err, o.own)); if (!c.I.length) continue; tris += c.I.length / 3;
    if (o.own) { parts.push({name: o.name, mat: o, ...c}); continue; }
    const k = c.P.length / 3, T = new Float32Array(k * 2); for (let i = 0; i < k; i++) { T[i * 2] = shadeU(c.A[i]); T[i * 2 + 1] = o.row; }
    plain.P.push(c.P); plain.N.push(c.N); plain.T.push(T); plain.I.push(c.I.map(x => x + plain.n)); plain.n += k; }
  const cat = (l, F) => { const r = new F(l.reduce((s, x) => s + x.length, 0)); let q = 0; for (const x of l) { r.set(x, q); q += x.length; } return r; };
  if (plain.n) parts.unshift({name: 'Parts', mat: null, P: cat(plain.P, Float32Array), N: cat(plain.N, Float32Array), T: cat(plain.T, Float32Array), I: cat(plain.I, Uint32Array)});
  return {parts, tris};
}
const verts = parts => parts.reduce((s, p) => s + p.P.length / 3, 0);
function fit(list, ok, label) {   // finest version that fits
  let lo = 1e-4, hi = 2e-3, best = null;         // finer than 0.1 mm on a 1 m model only adds weight
  const t = assemble(list, lo); if (ok(t)) return {...t, err: lo};
  for (let k = 0; k < 9; k++) { const e = Math.sqrt(lo * hi), r = assemble(list, e); if (ok(r)) { best = {...r, err: e}; hi = e; } else lo = e; }
  return best;
}

for (const name of NAMES) {
  const t0 = Date.now(), planet = PLANETS.includes(name), room = await roomSize(name), doc = await io.read(`${src}/hd/${name}.glb`);
  // a planet stands closed in the room: no faces of the cut; Quick Look and Scene Viewer have no glowing air
  for (const mesh of doc.getRoot().listMeshes()) for (const p of mesh.listPrimitives()) { const m = p.getMaterial(); if (m.getExtras().rim || planet && / (cut|inside)$/.test(m.getName())) p.dispose(); }
  const mats = collect(doc.getRoot()), list = [], rows = []; let total = 0, before = 0;
  for (const o of mats.values()) { o.area = area(o); total += o.area; before += o.I.length / 3; }
  for (const [m, o] of mats) { const outer = planet && [...mats.values()].slice(0, 2).some(x => x === o && x.area > .15 * total) , own = planet || m.getAlphaMode() === 'BLEND' || /^Pearl/.test(m.getName()) || !!m.getBaseColorTexture() && (KEEP.test(m.getName()) || o.area > .05 * total) || m.getEmissiveFactor().some(x => x > 0);
    const e = {name: m.getName(), own, g: weld(o, own), share: o.area / total}; if (own) Object.assign(e, planet ? await pictures(m, outer ? 6144 : 2048, outer ? 4096 : 2048) : await pictures(m, 2048), {outer}); else { e.row = rows.length; rows.push(await paint(m)); } list.push(e); }
  if (!rows.length) rows.push({color: [1, 1, 1], rough: 1, metal: 0});
  const pal = await palette(rows); for (const e of list) if (!e.own) e.row = (e.row * ROW + ROW / 2) / pal.H;
  /* iPhone */
  const A = fit(list, r => r.tris <= USDZ_TRIS), dir = `${work}/${name}`; fs.rmSync(dir, {recursive: true, force: true}); fs.mkdirSync(dir, {recursive: true});
  const save = (f, a) => fs.writeFileSync(`${dir}/${f}`, Buffer.from(a.buffer, a.byteOffset, a.byteLength));
  fs.writeFileSync(`${dir}/palette.png`, pal.color); fs.writeFileSync(`${dir}/palette_mr.png`, pal.mr); fs.writeFileSync(`${dir}/shade.png`, pal.shade);
  fs.writeFileSync(`${dir}/model.json`, JSON.stringify({name, parts: A.parts.map((p, i) => {
    save(`${i}.p`, p.P.map(x => x * room)); save(`${i}.n`, p.N); save(`${i}.t`, p.T); save(`${i}.i`, p.I); if (!p.mat) return {name: p.name};
    save(`${i}.s`, Float32Array.from(p.A, shadeU)); const id = p.name.replace(/\W+/g, '_'), f = {}; for (const [k, b] of Object.entries(p.mat.t)) if (k !== 'fine') { f[k] = `${id}_${k}.jpg`; fs.writeFileSync(`${dir}/${f[k]}`, b); }
    return {name: p.name, tex: f, color: p.mat.color, rough: p.mat.rough, metal: p.mat.metal, emissive: p.mat.emissive, glow: p.mat.glow, opacity: p.mat.opacity, coat: p.mat.coat}; })}));
  /* Google Scene Viewer */
  const small = {}; let texBytes = 60000; for (const e of list) if (e.own) { small[e.name] = {}; if (e.t.alpha) texBytes += (small[e.name].color = await cutout(e.t.color, e.t.alpha, e.outer ? 2048 : 1024)).length;
    for (const [k, b] of Object.entries(e.t)) if (k !== 'fine' && k !== 'alpha' && !(k === 'color' && e.t.alpha)) texBytes += (small[e.name][k] = await jpg(b, k === 'mr' ? 512 : e.outer ? k === 'color' ? 4096 : 2048 : 1024, k !== 'normal' ? 86 : e.t.fine ? 97 : 88, k === 'normal' && e.t.fine ? '4:4:4' : '4:2:0')).length; }
  const G = fit(list, r => (verts(r.parts) * 32 + r.tris * 12 + texBytes) / 1048576 <= SV_MB), d = new Document(), buf = d.createBuffer(), acc = (type, a, norm) => d.createAccessor().setType(type).setArray(a).setBuffer(buf).setNormalized(!!norm);
  const tex = (n, b) => d.createTexture(n).setImage(new Uint8Array(b)).setMimeType(b[0] === 0x89 ? 'image/png' : 'image/jpeg'), mesh = d.createMesh(name);
  for (const p of G.parts) {
    const pr = d.createPrimitive().setIndices(acc('SCALAR', p.I)).setAttribute('POSITION', acc('VEC3', p.P.map(x => x * room))).setAttribute('NORMAL', acc('VEC3', p.N)), M = d.createMaterial(p.name);
    if (!p.mat) { pr.setAttribute('TEXCOORD_0', acc('VEC2', Uint16Array.from(p.T, x => Math.round(x * 65535)), true)); M.setBaseColorTexture(tex('palette', pal.color)).setMetallicRoughnessTexture(tex('palette mr', pal.mr)).setMetallicFactor(1).setRoughnessFactor(1); for (const i of [M.getBaseColorTextureInfo(), M.getMetallicRoughnessTextureInfo()]) i.setWrapS(33071).setWrapT(33071); }
    else { const s = small[p.name]; pr.setAttribute('TEXCOORD_0', acc('VEC2', p.T)); const c = new Uint8Array(p.A.length * 4); p.A.forEach((a, i) => { const v = Math.round(255 * Math.min(1, a)); c.set([v, v, v, 255], i * 4); }); pr.setAttribute('COLOR_0', acc('VEC4', c, true));
      if (s.color) M.setBaseColorTexture(tex(p.name + ' colour', s.color)); else M.setBaseColorFactor([...p.mat.color, p.mat.opacity]); if (p.mat.opacity < 1 || p.mat.t.alpha) M.setAlphaMode('BLEND'); if (p.mat.glow) M.setEmissiveTexture(M.getBaseColorTexture()); if (s.normal) M.setNormalTexture(tex(p.name + ' normal', s.normal));
      if (s.mr) M.setMetallicRoughnessTexture(tex(p.name + ' mr', s.mr)).setMetallicFactor(1).setRoughnessFactor(1); else M.setMetallicFactor(p.mat.metal).setRoughnessFactor(p.mat.rough); M.setEmissiveFactor(p.mat.emissive); }
    mesh.addPrimitive(pr.setMaterial(M)); }
  const scene = d.createScene(name).addChild(d.createNode(name).setMesh(mesh)); d.getRoot().setDefaultScene(scene);
  const bin = await new NodeIO().writeBinary(d); fs.writeFileSync(`${out}/${name}-sv.glb`, bin);
  console.log(name, room.toFixed(2) + ' m', Math.round(before), '| iPhone', Math.round(A.tris), 'tris', verts(A.parts), 'verts', A.parts.length, 'materials, error', (A.err * 1e3).toFixed(3), 'mm | Google', Math.round(G.tris), 'tris', (G.err * 1e3).toFixed(3), 'mm', (bin.length / 1048576).toFixed(1), 'MB, pictures', (texBytes / 1048576).toFixed(1), 'MB |', ((Date.now() - t0) / 1000 | 0) + ' s', '| own:', list.filter(e => e.own).map(e => e.name).join(', '));
}
