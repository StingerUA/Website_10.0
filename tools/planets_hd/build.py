"""python3 build.py <folder with maps from textures.py> <out folder> [planets]   -> <planet>_raw.glb + .json (cards -> nodes and their ways)
Two half shells per layer with real relief (heights exaggerated), all cuts share one picture of the cross-section. Extras "rim" on a material = glow of the air, drawn by alba-viewer.js."""
import sys, os, json, struct, math, numpy as np
T, OUT = sys.argv[1], sys.argv[2]; pi = math.pi; CREDIT = 'AlbaSpace. Maps: Solar System Scope (CC BY 4.0), NASA Blue Marble, GEBCO, NASA/GSFC MOLA, NASA/USGS Magellan'
class Glb:
    def __init__(s, name): s.b = bytearray(); s.v, s.a, s.img, s.tex, s.mat, s.mesh, s.node, s.mi, s.ti = [], [], [], [], [], [], [{'name': name, 'children': []}], {}, {}
    def view(s, raw, target=None): s.b += b'\0' * (-len(s.b) % 4); s.v.append({'buffer': 0, 'byteOffset': len(s.b), 'byteLength': len(raw), **({'target': target} if target else {})}); s.b += raw; return len(s.v) - 1
    def acc(s, a, idx=False): a = np.asarray(a, np.uint32 if idx else np.float32); f = {'bufferView': s.view(a.tobytes(), 34963 if idx else 34962), 'componentType': 5125 if idx else 5126, 'count': len(a), 'type': 'SCALAR' if a.ndim == 1 else f'VEC{a.shape[1]}'}; f.update({} if idx else {'min': a.min(0).tolist(), 'max': a.max(0).tolist()}); s.a.append(f); return len(s.a) - 1
    def t(s, name, wrap=10497):
        if (name, wrap) not in s.ti:
            if name not in s.mi: s.mi[name] = len(s.img); s.img.append({'name': name, 'mimeType': 'image/png', 'bufferView': s.view(open(f'{T}/{name}.png', 'rb').read())})
            s.ti[name, wrap] = len(s.tex); s.tex.append({'source': s.mi[name], 'sampler': 0 if wrap == 10497 else 1})
        return {'index': s.ti[name, wrap]}
    def material(s, name, tex=None, nrm=None, mr=None, metal=0., rough=.9, glow=0., nk=1., alpha=None, color=None, extras=None, ext=None, double=False):
        p = {'metallicFactor': metal, 'roughnessFactor': rough}; m = {'name': name, 'pbrMetallicRoughness': p}
        if color: p['baseColorFactor'] = color
        if tex: p['baseColorTexture'] = s.t(tex)
        if mr: p['metallicRoughnessTexture'] = s.t(mr)
        if nrm: m['normalTexture'] = {**s.t(nrm), 'scale': nk}
        if glow: m['emissiveTexture'] = s.t(tex); m['emissiveFactor'] = [glow] * 3
        if alpha: m['alphaMode'] = alpha
        if double: m['doubleSided'] = True
        if extras: m['extras'] = extras
        if ext: m['extensions'] = ext
        s.mat.append(m); return len(s.mat) - 1
    def add(s, name, prims): s.mesh.append({'name': name, 'primitives': [{'attributes': {'POSITION': s.acc(p), 'NORMAL': s.acc(n), 'TEXCOORD_0': s.acc(uv)}, 'indices': s.acc(ix.ravel(), True), 'material': m} for p, n, uv, ix, m in prims]}); s.node.append({'name': name, 'mesh': len(s.mesh) - 1}); s.node[0]['children'].append(len(s.node) - 1)
    def save(s, f):
        s.b += b'\0' * (-len(s.b) % 4); used = sorted({e for m in s.mat for e in m.get('extensions', {})}); j = {'asset': {'version': '2.0', 'generator': 'AlbaSpace planets_hd', 'copyright': CREDIT}, 'scene': 0, 'scenes': [{'nodes': [0]}], 'nodes': s.node, 'meshes': s.mesh, 'materials': s.mat, 'textures': s.tex, 'images': s.img, 'samplers': [{'magFilter': 9729, 'minFilter': 9987, 'wrapS': 10497, 'wrapT': 33071}, {'magFilter': 9729, 'minFilter': 9987, 'wrapS': 33071, 'wrapT': 10497}], 'accessors': s.a, 'bufferViews': s.v, 'buffers': [{'byteLength': len(s.b)}], **({'extensionsUsed': used} if used else {})}
        h = json.dumps(j, separators=(',', ':')).encode(); h += b' ' * (-len(h) % 4); open(f, 'wb').write(struct.pack('<III', 0x46546c67, 2, 28 + len(h) + len(s.b)) + struct.pack('<II', len(h), 0x4e4f534a) + h + struct.pack('<II', len(s.b), 0x4e4942) + bytes(s.b))
def quads(nu, nv, flip=False): i, j = np.meshgrid(np.arange(nu), np.arange(nv)); a = (j * (nu + 1) + i).ravel(); c = a + nu + 1; q = np.concatenate([np.stack([a, c, a + 1], 1), np.stack([a + 1, c, c + 1], 1)]); return q[:, ::-1] if flip else q
class Planet:
    """lon0 = longitude of the +X direction (the cut runs along lon0 +- 90 degrees); squash = polar / equatorial radius"""
    def __init__(s, slug, R, lon0=0., squash=1.): s.g = Glb(slug + '_interior'); s.slug, s.R, s.lon0, s.sq, s.cards = slug, R, lon0, squash, {}
    def dirs(s, sign, nu, nv): u = np.linspace(-.25, .25, nu + 1) + (0 if sign > 0 else .5); v = np.linspace(0, 1, nv + 1); u, v = np.meshgrid(u, v); a, t = u * 2 * pi, v * pi; d = np.stack([np.sin(t) * np.cos(a), np.cos(t), -np.sin(t) * np.sin(a)], -1); d[:, 0, 0] = d[:, -1, 0] = 0; return d, np.stack([u + .5 + s.lon0 / 360, v], -1)
    def dome(s, sign, r, mat, nu=192, nv=192, relief=None, k=0., inside=False):
        d, uv = s.dirs(sign, nu, nv); q = np.full(d.shape[:2], r)
        if relief is not None: q = q + k * s.sample(relief, uv)
        S = np.array([1, s.sq, 1]); n = d / S; n /= np.linalg.norm(n, axis=-1, keepdims=True); uv = uv.copy(); uv[..., 0] -= np.floor(uv[..., 0].min()); return ((d * q[..., None] * S * s.R).reshape(-1, 3), (n * (-1 if inside else 1)).reshape(-1, 3), uv.reshape(-1, 2), quads(nu, nv, inside), mat)
    def sample(s, h, uv): H, W = h.shape; x = (uv[..., 0] % 1) * W - .5; y = np.clip(uv[..., 1] * H - .5, 0, H - 1.001); x0 = np.floor(x).astype(int); y0 = y.astype(int); fx, fy = x - x0, y - y0; g = lambda j, i: h[j, i % W]; return (g(y0, x0) * (1 - fx) + g(y0, x0 + 1) * fx) * (1 - fy) + (g(y0 + 1, x0) * (1 - fx) + g(y0 + 1, x0 + 1) * fx) * fy
    def face(s, sign, r1, r2, mat, relief=None, k=0., n=512):
        """flat cut between two radii, looks towards the other half"""
        a = np.linspace(0, 2 * pi, n + 1); m = 10; z, y = np.sin(a), np.cos(a); top = np.full(n + 1, r1)
        if relief is not None: u = np.where(z < 0, .25, .75) + s.lon0 / 360; top = top + k * s.sample(relief, np.stack([u, np.arccos(np.clip(y, -1, 1)) / pi], -1))          # z < 0 is longitude +90
        w = np.linspace(0, 1, m + 1)[:, None]; r = r2 + (top - r2) * w; Z, Y = r * z, r * y; P = np.stack([0 * Z, Y * s.sq, Z], -1) * s.R; N = np.zeros_like(P); N[..., 0] = -sign; uv = np.stack([.5 + Z / 2.1, .5 - Y / 2.1], -1); return P.reshape(-1, 3), N.reshape(-1, 3), uv.reshape(-1, 2), quads(n, m, sign > 0), mat
    def pair(s, card, dist, prims):
        s.cards[card] = {}
        for sg, c in ((-1, 'A'), (1, 'B')): s.g.add(f'{card}_{c}', prims(sg)); s.cards[card][f'{card}_{c}'] = [round(sg * dist * s.R, 4), 0, 0]
    def rim(s, r, rgb, power=1., soft=3., base=.10): return s.g.material('Air glow', color=[*rgb, .06], rough=1., alpha='BLEND', extras={'rim': {'c': rgb, 'k': round(math.sqrt(1 - 1 / r ** 2), 4), 's': power, 'p': soft, 'b': base}})
    def done(s, extra=None):
        f = f'{OUT}/{s.slug}_raw.glb'; s.g.save(f); json.dump({'nodes': s.cards, **(extra or {})}, open(f + '.json', 'w')); print(s.slug, sum(s.g.a[p['indices']]['count'] // 3 for m in s.g.mesh for p in m['primitives']), 'triangles', round(os.path.getsize(f) / 1048576), 'MB raw')
def ways(radii):                                             # distances worked out from the inside, so the halves open like nesting dolls (same as the simple planets)
    d, out = 0, [0] * len(radii)
    for i in range(len(radii) - 2, -1, -1): d += (.1 if i == len(radii) - 2 else 0) + radii[i + 1] * .66 + .09; out[i] = d
    return out
NU = 320
def make(slug, R, lon0, squash, layers, air=None, clouds=None, rings=None):
    """layers: (card, r, sphere map, dict(rough, metal, glow, cut glow, relief))"""
    P = Planet(slug, R, lon0, squash); g = P.g; radii = [l[1] for l in layers]; full = ([1.035] if clouds else []) + radii; w = ways(full); w = w[1:] if clouds else w; cutn = f'{slug} cut'
    if clouds:                                               # cloud sheet and the glow of the air belong to the card of the atmosphere
        c = g.material('Clouds', clouds, clouds + ' normal', rough=.95, alpha='BLEND', nk=1., extras={'air': 1}); a = P.rim(1.035, *air); P.pair(layers[0][0] if False else 'Atmosphere', ways(full)[0], lambda s: [P.dome(s, 1.013, c, 144, 144), P.dome(s, 1.035, a, 96, 96)])
    for i, (card, r, tex, o) in enumerate(layers):
        inner = radii[i + 1] if i + 1 < len(layers) else 0; h = np.load(f'{T}/{o["relief"][0]}.npy') if 'relief' in o else None; k = o['relief'][1] if 'relief' in o else 0.; r0 = r - k * (float(np.median(h)) if h is not None else 0); nu = NU if h is not None else 144
        m = g.material(card, tex, tex + ' normal', o.get('mr'), o.get('metal', 0.), o.get('rough', .9) if not o.get('mr') else 1., o.get('glow', 0.), o.get('nk', 1.))
        if not inner:                                        # the ball in the middle stays whole
            a, b = P.dome(-1, r, m), P.dome(1, r, m); g.add(card, [a, b]); P.cards[card] = {card: [0, 0, 0]}; continue
        f = g.material(card + ' cut', cutn, cutn + ' normal', None, o.get('cmetal', 0.), o.get('crough', .85), o.get('cglow', 0.), 1.); under = g.material(card + ' inside', layers[i + 1][2], None, None, 0., .95, o.get('cglow', 0.) * .6); glow = P.rim(1.022, *air) if air and not clouds and i == 0 else None
        P.pair(card, w[i], lambda s: [P.dome(s, r0, m, nu, nu, h, k), P.face(s, r0, inner, f, h, k), P.dome(s, inner + .001, under, 72, 72, inside=True)] + ([P.dome(s, 1.022, glow, 96, 96)] if glow is not None else []))
    if rings: rings(P)
    P.done()
def saturn_rings(P):
    r1, r2, n, rep = 1.1234, 2.3046, 720, 16; a = np.linspace(0, 2 * pi, n + 1); w = np.linspace(0, 1, 5)[:, None]; r = r1 + (r2 - r1) * w; X, Z = r * np.cos(a), r * np.sin(a); pos = np.stack([X, 0 * X, Z], -1) * P.R; uv = np.stack([np.broadcast_to(w, X.shape), np.broadcast_to(a / 2 / pi * rep, X.shape)], -1); P.cards = {'Rings': {}, **P.cards}
    m = P.g.material('Rings', None, rough=.75, alpha='BLEND'); P.g.mat[m]['pbrMetallicRoughness']['baseColorTexture'] = P.g.t('saturn rings', 33071); P.g.mat[m].update(emissiveTexture=P.g.t('saturn rings', 33071), emissiveFactor=[.42, .42, .42])
    for nm, sg in (('RingsTop', 1), ('RingsBottom', -1)): nrm = np.zeros_like(pos); nrm[..., 1] = sg; p = pos + np.array([0, sg * .0006 * P.R, 0]); P.g.add(nm, [(p.reshape(-1, 3), nrm.reshape(-1, 3), uv.reshape(-1, 2), quads(n, 4, sg < 0), m)]); P.cards['Rings'][nm] = [0, round(1.55 * P.R, 3), 0]
HOT = dict(rough=.8, glow=.42, cglow=.45); LIQ = dict(rough=.38, metal=.35, glow=.62, cglow=.62, cmetal=.15, crough=.5); IRON = dict(rough=.36, metal=.55, glow=.55); GAS = dict(rough=.9, glow=.10, cglow=.12); MET = dict(rough=.26, metal=.80, glow=.10, cmetal=.55, crough=.34, cglow=.14); FUZ = dict(rough=.8, glow=.50); ICE = dict(rough=.34, metal=.05, glow=.22, crough=.42, cglow=.24)
ALL = dict(
    earth=lambda: make('earth', 500, 87, 1., [('Crust', 1, 'earth', dict(mr='earth mr', relief=('earth', .0085), cglow=.04)), ('Mantle', .955, 'earth mantle', HOT), ('Outer_Core', .546, 'earth outer', LIQ), ('Inner_Core', .24, 'earth inner', IRON)], air=([.26, .52, 1.], .85, 3.4, .03), clouds='earth clouds'),
    mars=lambda: make('mars', 500, -20, 1., [('Crust', 1, 'mars', dict(rough=.96, relief=('mars', .030), cglow=.04)), ('Mantle', .95, 'mars mantle', HOT), ('Outer_Core', .53, 'mars outer', LIQ), ('Inner_Core', .22, 'mars inner', IRON)], air=([.95, .62, .42], .42, 4., .02)),
    mercury=lambda: make('mercury', 500, 40, 1., [('Crust', 1, 'mercury', dict(rough=.95, relief=('mercury', .012), cglow=.04)), ('Mantle', .95, 'mercury mantle', HOT), ('Outer_Core', .83, 'mercury outer', LIQ), ('Inner_Core', .42, 'mercury inner', IRON)]),
    venus=lambda: make('venus', 500, 60, 1., [('Clouds', 1, 'venus', dict(rough=.92, cglow=.10)), ('Crust', .95, 'venus surface', dict(rough=.9, relief=('venus', .022), cglow=.06)), ('Mantle', .90, 'venus mantle', HOT), ('Core', .52, 'venus core', LIQ)], air=([1., .82, .52], .34, 3.6, .0)),
    jupiter=lambda: make('jupiter', 1, 30, .935, [('Clouds', 1, 'jupiter', dict(rough=.88, cglow=.08)), ('Molecular_Hydrogen', .965, 'jupiter molecular', GAS), ('Metallic_Hydrogen', .82, 'jupiter metallic', MET), ('Dilute_Core', .45, 'jupiter dilute', FUZ)], air=([1., .74, .50], .24, 4., .0)),
    saturn=lambda: make('saturn', 500, 0, .902, [('Clouds', 1, 'saturn', dict(rough=.88, cglow=.08)), ('Molecular_Hydrogen', .96, 'saturn molecular', GAS), ('Metallic_Hydrogen', .72, 'saturn metallic', MET), ('Dilute_Core', .56, 'saturn dilute', FUZ)], air=([1., .82, .54], .20, 4., .0), rings=saturn_rings),
    uranus=lambda: make('uranus', 500, 0, .977, [('Clouds', 1, 'uranus', dict(rough=.80, cglow=.10)), ('Gas_Envelope', .955, 'uranus gas', GAS), ('Ice_Mantle', .76, 'uranus ice', ICE), ('Rocky_Core', .24, 'uranus core', FUZ)], air=([.55, .92, 1.], .32, 3.6, .0)),
    neptune=lambda: make('neptune', 500, 100, .983, [('Clouds', 1, 'neptune', dict(rough=.80, cglow=.10)), ('Gas_Envelope', .955, 'neptune gas', GAS), ('Ice_Mantle', .82, 'neptune ice', ICE), ('Rocky_Core', .30, 'neptune core', FUZ)], air=([.36, .62, 1.], .42, 3.6, .0)))
for k in sys.argv[3:] or ALL: ALL[k]()
