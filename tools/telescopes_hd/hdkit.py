"""AlbaSpace high-detail spacecraft kit. Builders are written in metres, Blender axes (+Z = where the telescope looks).
Geometry is collected as numpy arrays per movable node and material, so tens of thousands of bolts stay cheap; Blender makes the
normals, bakes the ambient shadow into vertex colours and writes the GLB. Usage inside a builder:
    from hdkit import *;  part('Card_Id', 'Node_name', (dx, dy, dz));  bx(...); lt(...); ...;  save(target_max, target_centre)"""
import bpy, math, sys, json, os, zlib
import numpy as np
from mathutils import Vector, Matrix
from mathutils.geometry import tessellate_polygon
from scipy.spatial import cKDTree
from scipy.ndimage import gaussian_filter
pi = math.pi
OUT = sys.argv[1] if len(sys.argv) > 1 else 'out.glb'
FAST = '--fast' in sys.argv
bpy.ops.wm.read_factory_settings(use_empty=True)
R0 = np.random.default_rng(7)

# ================================================================ textures
def image(name, a, data=False):
    a = np.asarray(a, np.float32)
    if a.ndim == 2: a = np.repeat(a[..., None], 3, 2)
    h, w = a.shape[:2]; px = np.ones((h, w, 4), np.float32); px[..., :3] = np.clip(a, 0, 1)
    im = bpy.data.images.new(name, w, h, alpha=False)
    if data: im.colorspace_settings.name = 'Non-Color'
    im.pixels.foreach_set(px.ravel()); im.pack(); return im
def noise(n, base=6, octs=5, seed=0, fall=.5):            # tiling value noise 0..1
    r = np.random.default_rng(seed); out = np.zeros((n, n), np.float32); amp = 1.
    for o in range(octs):
        g = base * 2 ** o
        if g > n: break
        t = r.random((g, g)).astype(np.float32); x = np.linspace(0, g, n, endpoint=False); i = x.astype(int); f = (x - i).astype(np.float32); f = f * f * (3 - 2 * f); j = (i + 1) % g
        out += amp * ((t[i][:, i] * (1 - f) + t[i][:, j] * f) * (1 - f[:, None]) + (t[j][:, i] * (1 - f) + t[j][:, j] * f) * f[:, None]); amp *= fall
    return (out - out.min()) / (np.ptp(out) + 1e-9)
def facets(n, cells, seed, tilt):                         # crumpled foil: every Voronoi cell is a small flat facet
    r = np.random.default_rng(seed); p = r.random((cells, 2)); P = np.concatenate([p + (i, j) for i in (-1, 0, 1) for j in (-1, 0, 1)]); T = np.tile(r.normal(0, tilt, (cells, 2)), (9, 1))
    w = noise(n, 5, 4, seed + 5) * .05; y, x = np.mgrid[:n, :n] / n
    d, i = cKDTree(P).query(np.stack([x + w, y + w.T], -1).reshape(-1, 2), k=2)
    return T[i[:, 0]].reshape(n, n, 2).astype(np.float32), (d[:, 1] - d[:, 0]).reshape(n, n).astype(np.float32)
def foil(n, seed, strength=1.):
    g = np.zeros((n, n, 2), np.float32); edge = np.ones((n, n), np.float32)
    for c, t in ((60, .10), (300, .13), (1500, .12), (7000, .07)):
        a, e = facets(n, c, seed + c, t); g += a; edge = np.minimum(edge, np.clip(e * math.sqrt(c) * 9, 0, 1)) if c in (300, 1500) else edge
    g = np.stack([gaussian_filter(g[..., k], 1.6 * n / 1024, mode='wrap') for k in (0, 1)], -1) * strength
    nm = np.dstack([-g[..., 0], -g[..., 1], np.ones((n, n))]); nm /= np.linalg.norm(nm, axis=2, keepdims=True)
    return nm * .5 + .5, gaussian_filter(edge, .8, mode='wrap')
def hnormal(h, s):
    gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * s; gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * s
    m = np.dstack([-gx, -gy, np.ones_like(h)]); return m / np.linalg.norm(m, axis=2, keepdims=True) * .5 + .5
def mr(rough, metal):                                     # glTF packs roughness in green, metalness in blue
    rough = np.asarray(rough, np.float32); return np.dstack([np.ones_like(rough), rough, np.full_like(rough, metal) if np.isscalar(metal) else metal])

MAT, TILE = {}, {}                                         # TILE = metres covered by one texture tile
SEE = set()                                               # see-through materials cast no baked shade
SMALL, BOLT = 1., 1.                                      # small vehicles: finer grain of the textures, smaller screws
def material(name, color=(1, 1, 1), metal=0., rough=.5, tex=None, nrm=None, mrt=None, emit=None, tile=1., double=False, coat=0., alpha=None):
    m = bpy.data.materials.new(name); m.use_nodes = True; m.use_backface_culling = not double
    nt = m.node_tree; p = nt.nodes['Principled BSDF']; L = nt.links.new
    p.inputs['Base Color'].default_value = (*color, 1); p.inputs['Metallic'].default_value = metal; p.inputs['Roughness'].default_value = rough
    if coat: p.inputs['Coat Weight'].default_value = coat; p.inputs['Coat Roughness'].default_value = .03
    def T(im): t = nt.nodes.new('ShaderNodeTexImage'); t.image = im; return t.outputs['Color']
    if tex: L(T(tex), p.inputs['Base Color'])
    if nrm: k = nt.nodes.new('ShaderNodeNormalMap'); L(T(nrm), k.inputs['Color']); L(k.outputs['Normal'], p.inputs['Normal'])
    if mrt: s = nt.nodes.new('ShaderNodeSeparateColor'); L(T(mrt), s.inputs['Color']); L(s.outputs['Green'], p.inputs['Roughness']); L(s.outputs['Blue'], p.inputs['Metallic'])
    if alpha is not None: SEE.add(name); p.inputs['Alpha'].default_value = alpha; m.surface_render_method = 'BLENDED'
    if emit: p.inputs['Emission Color'].default_value = (*emit, 1); p.inputs['Emission Strength'].default_value = 1
    MAT[name] = m; TILE[name] = tile if isinstance(tile, tuple) else tile * SMALL; return m
def lazy(name):                                            # heavy textures are made only for the materials a builder really uses
    if name in MAT: return MAT[name]
    LIB[name](name); return MAT[name]
def rgb(*c): return np.array(c, np.float32)[None, None]
def _foilmat(col, seed, tile, rough=(.20, .30), n=2048, strength=1., metal=1., dark=.35):
    def make(name):
        nm, e = foil(n, seed, strength); t = noise(n, 3, 4, seed + 2)[..., None]; e3 = e[..., None]
        c = rgb(*col) * (.92 + .12 * t) * (1 - dark * (1 - e3) * .22)
        ro = rough[0] + rough[1] * noise(n, 8, 5, seed + 4) + .12 * (1 - e) * min(1, strength * 2 if strength < .2 else 1) * (strength > .1)
        material(name, metal=metal, tex=image(name + ' colour', c), nrm=image(name + ' normal', nm, True) if strength > .05 else None, mrt=image(name + ' mr', mr(ro, metal)), tile=tile)   # a weaker relief than one step of an 8-bit picture shows as blocks
    return make
def _paint(col, seed, rough=.55, metal=0., tile=1.2, grain=.05, n=1024):
    def make(name):
        t = noise(n, 4, 6, seed); s = noise(n, 60, 3, seed + 1); c = rgb(*col) * (1 - grain + grain * 2 * t[..., None]) * (.985 + .03 * s[..., None])
        material(name, metal=metal, tex=image(name + ' colour', c), nrm=image(name + ' normal', hnormal(s * .5 + t, .8), True), mrt=image(name + ' mr', mr(rough - .08 + .16 * t, metal)), tile=tile)
    return make
def _machined(col, seed, rough=.32, tile=.5, n=1024):
    def make(name):
        r = np.random.default_rng(seed); l = gaussian_filter(r.random((n, n)).astype(np.float32), (.6, 60), mode='wrap'); l = (l - l.min()) / np.ptp(l); t = noise(n, 4, 5, seed)
        c = rgb(*col) * (.90 + .12 * l[..., None]) * (.95 + .08 * t[..., None])
        material(name, metal=1., tex=image(name + ' colour', c), nrm=image(name + ' normal', hnormal(l, .9), True), mrt=image(name + ' mr', mr(rough - .07 + .2 * l * t, 1.)), tile=tile)
    return make
def _cells(cell=(.04, .08), base=(.016, .030, .125), tilepx=2048, nx=12, ny=6, back=(.20, .20, .22)):   # cover-glassed GaAs cells, one tile = nx * ny cells
    def make(name):
        n = tilepx; c = np.ones((n, n, 3), np.float32) * rgb(*back); ro = np.full((n, n), .5, np.float32); me = np.full((n, n), .2, np.float32); h = np.zeros((n, n), np.float32); r = np.random.default_rng(3)
        cw, ch = n / nx, n / ny; g = max(2, int(n * .0013)); k = int(cw * .16)
        for j in range(ny):
            for i in range(nx):
                x0, x1, y0, y1 = int(i * cw) + g, int((i + 1) * cw) - g, int(j * ch) + g, int((j + 1) * ch) - g; t = r.normal(0, .10)
                q = np.ones((y1 - y0, x1 - x0, 3), np.float32) * rgb(*base) * (1 + t); yy = np.linspace(0, 1, y1 - y0)[:, None]
                q *= (1 + .35 * yy)[..., None]                                  # faint blue sheen
                fing = max(5, (x1 - x0) // 34); q[:, ::fing] += rgb(.03, .035, .06)[0]    # grid fingers
                q[:max(3, g), :] = (.50, .51, .54); q[-2:, :] = (.3, .3, .32)               # bus bar
                for b in (.25, .5, .75): xx = int((x1 - x0) * b); q[:g * 2, xx - 6:xx + 6] = (.75, .7, .55)   # interconnects
                mask = np.ones((y1 - y0, x1 - x0), bool); a, b_ = np.mgrid[:y1 - y0, :x1 - x0]
                for (sy, sx) in ((0, 0), (0, 1)):                              # cropped corners
                    mask &= (np.abs(a - sy * (y1 - y0)) + np.abs(b_ - sx * (x1 - x0))) > k
                c[y0:y1, x0:x1][mask] = q[mask]; ro[y0:y1, x0:x1][mask] = .13; me[y0:y1, x0:x1][mask] = .35; h[y0:y1, x0:x1][mask] = 1
        ro += .05 * noise(n, 6, 4, 8)
        material(name, metal=1., rough=1., tex=image(name + ' colour', c), nrm=image(name + ' normal', hnormal(gaussian_filter(h, 1), 1.2), True), mrt=image(name + ' mr', mr(ro, me)), tile=(cell[0] * nx, cell[1] * ny))
    return make
def _osr(name, n=1024, k=20):                              # quartz mirror tiles
    r = np.random.default_rng(4); c = np.full((n, n, 3), .45, np.float32); t = n / k; nm = np.full((n, n, 3), .5, np.float32); nm[..., 2] = 1; ro = np.full((n, n), .6, np.float32)
    for i in range(k):
        for j in range(k):
            s = np.s_[int(i * t) + 2:int((i + 1) * t) - 1, int(j * t) + 2:int((j + 1) * t) - 1]; v = .80 + r.random() * .12; c[s] = (v, v, v + .015); nm[s] = (.5 + r.normal(0, .006), .5 + r.normal(0, .006), 1); ro[s] = .07
    material(name, metal=1., tex=image(name + ' colour', c), nrm=image(name + ' normal', nm, True), mrt=image(name + ' mr', mr(ro, .85)), tile=.8)
def _cfrp(name, n=512):
    y, x = np.mgrid[:n, :n]; p = n // 32; w = ((x // p + y // p) % 2).astype(np.float32); st = np.where(w > 0, np.sin(x * 2 * pi / p * 3), np.sin(y * 2 * pi / p * 3)); bump = np.where(w > 0, np.sin((y % p) / p * pi), np.sin((x % p) / p * pi))
    c = rgb(.030, .031, .034) * (1 + .55 * w[..., None] + .15 * st[..., None]); material(name, metal=.1, tex=image(name + ' colour', c), nrm=image(name + ' normal', hnormal(bump.astype(np.float32), 1.1), True), mrt=image(name + ' mr', mr(.34 + .1 * w, .1)), tile=.32)
def _honey(name, n=1024):                                  # aluminium face sheet with inserts
    t = noise(n, 4, 6, 5); c = rgb(.60, .61, .63) * (.93 + .1 * t[..., None]); h = np.zeros((n, n), np.float32); s = n // 8; y, x = np.mgrid[:n, :n]
    d = np.hypot((x % s) - s / 2, (y % s) - s / 2); r = n * .008; ins = d < r; c[ins] = (.42, .42, .44); c[d < r * .5] = (.08, .08, .09); h[ins] = -.6
    material(name, metal=1., tex=image(name + ' colour', c), nrm=image(name + ' normal', hnormal(gaussian_filter(h, 1, mode='wrap'), 2.), True), mrt=image(name + ' mr', mr(.34 + .15 * t, .9)), tile=1.)
def _avio(col, seed, metal=.6, rough=.42, label=(.86, .86, .82)):       # one tile = one face of an electronics box
    def make(name, n=1024):
        t = noise(n, 5, 6, seed); c = rgb(*col) * (.9 + .16 * t[..., None]); h = np.zeros((n, n), np.float32); ro = rough + .12 * t; y, x = np.mgrid[:n, :n]; m = n // 18
        fr = (np.minimum(np.minimum(x, n - x), np.minimum(y, n - y)) - m); seam = np.abs(fr) < 3; c[seam] *= .4; h[seam] = -1
        for i in range(6):
            for (yy, xx) in ((m * 1.7, m * 1.7 + i * (n - 3.4 * m) / 5), (n - m * 1.7, m * 1.7 + i * (n - 3.4 * m) / 5), (m * 1.7 + i * (n - 3.4 * m) / 5, m * 1.7), (m * 1.7 + i * (n - 3.4 * m) / 5, n - m * 1.7)):
                d = np.hypot(y - yy, x - xx); s = d < n * .011; c[s] = (.50, .49, .47); h[s] = .7; k = d < n * .0055; c[k] = (.05, .05, .05); h[k] = -.4
        y0, x0 = int(n * .60), int(n * .16); c[y0:y0 + n // 7, x0:x0 + n // 3] = label; r = np.random.default_rng(seed)
        for k in range(5):
            yy = y0 + 14 + k * n // 38; xx = x0 + 14
            while xx < x0 + n // 3 - 40: w = int(r.integers(6, 26)); c[yy:yy + 9, xx:xx + w] = (.12, .12, .14); xx += w + 7
        for k in range(26): c[y0 + n // 7 - 26:y0 + n // 7 - 8, x0 + n // 5 + k * 5:x0 + n // 5 + k * 5 + int(r.integers(1, 4))] = (.05, .05, .06)   # bar code
        material(name, metal=metal, tex=image(name + ' colour', c), nrm=image(name + ' normal', hnormal(gaussian_filter(h, 1.), 1.6), True), mrt=image(name + ' mr', mr(ro, metal)), tile=0)
    return make
def _pcb(name, n=1024):
    r = np.random.default_rng(6); c = np.ones((n, n, 3), np.float32) * rgb(.02, .16, .07) * (.9 + .2 * noise(n, 5, 4, 1)[..., None]); h = np.zeros((n, n), np.float32); ro = np.full((n, n), .45, np.float32)
    for _ in range(420):
        x, y = r.integers(0, n, 2); l = int(r.integers(30, 220)); w = 3
        if r.random() < .5: c[y:y + w, x:x + l] = (.05, .30, .14)
        else: c[y:y + l, x:x + w] = (.05, .30, .14)
    for _ in range(150):
        w, l = r.integers(12, 80, 2); x, y = int(r.integers(0, n - 90)), int(r.integers(0, n - 90)); c[y - 4:y + l + 4, x:x + w] = (.66, .65, .60); c[y:y + l, x - 1:x + w + 1] = (.025, .025, .028) if r.random() < .8 else (.55, .45, .30); h[y:y + l, x:x + w] = 1
    material(name, metal=.1, tex=image(name + ' colour', c), nrm=image(name + ' normal', hnormal(gaussian_filter(h, 1.), 2.), True), mrt=image(name + ' mr', mr(ro, .1)), tile=.25)
def _ccd(col):
    def make(name, n=512):
        y, x = np.mgrid[:n, :n] / n; c = rgb(*col) * (.8 + .5 * (y * .6 + x * .4))[..., None]; m = np.minimum(np.minimum(x, 1 - x), np.minimum(y, 1 - y)); c[m < .018] = (.55, .48, .25); c[np.abs(y - .5) < .003] = (.1, .1, .12)
        material(name, metal=1., tex=image(name + ' colour', c), mrt=image(name + ' mr', mr(np.where(m < .018, .4, .10), .8)), tile=0)
    return make
def _plain(col, metal, rough, **k):
    return lambda name: material(name, col, metal, rough, **k)
LIB = {
    'Gold MLI': _foilmat((.96, .67, .27), 3, 1.0, (.17, .28)), 'Amber MLI': _foilmat((.86, .50, .15), 31, 1.0, (.2, .3)), 'Silver MLI': _foilmat((.86, .86, .87), 11, 1.1, (.16, .28)),
    'Silver Teflon': _foilmat((.80, .81, .82), 17, 2.4, (.20, .22), strength=.34, dark=.15), 'Black Kapton': _foilmat((.035, .034, .036), 21, 1.1, (.30, .3), metal=.35, n=1024), 'Sunshield membrane': _foilmat((.86, .80, .82), 41, 5., (.13, .10), strength=.035, dark=0.),
    'Sunshield violet': _foilmat((.62, .50, .60), 42, 5., (.14, .10), strength=.035, dark=0.), 'White MLI': _foilmat((.80, .80, .78), 51, 1.2, (.5, .25), metal=0., strength=.7, dark=.25), 'Germanium Kapton': _foilmat((.10, .095, .10), 61, 1.4, (.22, .2), metal=.8, strength=.6),
    'White paint': _paint((.82, .82, .80), 1), 'Grey paint': _paint((.34, .35, .37), 2), 'Black paint': _paint((.016, .016, .018), 3, .72), 'Blue paint': _paint((.05, .10, .28), 4), 'Yellow paint': _paint((.75, .46, .03), 5, .45), 'Red paint': _paint((.45, .03, .02), 6, .5), 'Teal paint': _paint((.03, .20, .22), 7, .5),
    'Aluminium': _machined((.74, .75, .77), 1), 'Titanium': _machined((.50, .48, .46), 2, .38), 'Alodine': _machined((.70, .56, .26), 3, .42), 'Black anodised': _paint((.030, .030, .034), 8, .42, .5, .5), 'Steel': _plain((.62, .61, .59), 1., .28), 'Beryllium': _machined((.52, .53, .55), 4, .40), 'Copper': _machined((.80, .42, .26), 5, .30), 'Gold plate': _machined((1., .74, .32), 6, .22),
    'SiC': _paint((.085, .085, .092), 9, .40, .3, .8), 'Mirror': _plain((.93, .94, .95), 1., .025), 'Gold mirror': _plain((1., .72, .29), 1., .035), 'Iridium mirror': _plain((.78, .77, .74), 1., .05), 'Glass': _plain((.012, .016, .022), .2, .03, coat=1.), 'Blue glass': _plain((.012, .03, .085), .5, .03, coat=1.), 'Amber glass': _plain((.18, .07, .02), .6, .04, coat=1.),
    'Solar cells': _cells(), 'Silicon cells': _cells((.02, .04), (.016, .030, .105), nx=20, ny=10), 'OSR radiator': _osr, 'CFRP': _cfrp, 'Honeycomb': _honey,
    'Box alodine': _avio((.62, .50, .22), 11, .8), 'Box black': _avio((.045, .045, .05), 12, .4), 'Box grey': _avio((.42, .44, .47), 13, .8), 'Box white': _avio((.78, .78, .76), 14, .0, .5), 'Circuit board': _pcb,
    'CCD': _ccd((.10, .16, .30)), 'IR detector': _ccd((.10, .30, .22)), 'Detector red': _ccd((.32, .08, .16)),
    'Wire white': _plain((.72, .71, .68), 0., .45), 'Wire black': _plain((.02, .02, .022), 0., .45), 'Wire teal': _plain((.03, .22, .24), 0., .45), 'Wire amber': _plain((.55, .25, .03), .2, .32), 'Wire red': _plain((.40, .03, .02), 0., .45), 'Kapton tape': _plain((.62, .33, .05), .35, .28),
    'Scintillator': _plain((.72, .80, .78), 0., .12, coat=1.), 'Scintillator violet': _plain((.30, .24, .55), 0., .10, coat=1.), 'Lamp green': _plain((.02, .3, .08), 0., .4, emit=(.05, .9, .25)), 'Rubber': _plain((.03, .03, .03), 0., .8),
}

# ================================================================ geometry store
BUF, NODES, CUR = {}, [], None
def part(card, node=None, ex=(0, 0, 0)):
    """everything built after this call belongs to the movable node `node` of the card `card`; ex = its way when the model opens, metres"""
    global CUR
    CUR = node or card
    if CUR not in BUF: BUF[CUR] = {}; NODES.append((card, CUR, tuple(ex)))
def emit(v, f, mat, uv=None):
    """v (n,3), f list/array of polygons (quads or tris as int arrays of the same length), uv per polygon corner or None = metres by the main axis"""
    v = np.asarray(v, np.float64); f = np.asarray(f, np.int64); lazy(mat); t = TILE[mat]
    if uv is None:
        p = v[f]; n = np.abs(np.cross(p[:, 1] - p[:, 0], p[:, 2] - p[:, 0])); a = n.argmax(1); o = np.array([[1, 2], [0, 2], [0, 1]])[a]
        uv = np.stack([np.take_along_axis(p, np.repeat(o[:, k][:, None, None], p.shape[1], 1), 2)[..., 0] for k in (0, 1)], -1)
    if np.isscalar(t): t = (t or 1., t or 1.)
    BUF[CUR].setdefault(mat, []).append((v, f, np.asarray(uv, np.float64) / np.array(t)))
def unit(v): v = np.asarray(v, float); return v / np.linalg.norm(v)
def basis(d, up=(0, 0, 1)):
    z = unit(d); up = np.asarray(up, float)
    if abs(z @ up) / np.linalg.norm(up) > .98: up = np.array([0, 1., 0]) if abs(z[1]) < .9 else np.array([1., 0, 0])
    x = unit(np.cross(up, z)); return np.stack([x, np.cross(z, x), z], 1)      # columns
def rotz(a): c, s = math.cos(a), math.sin(a); return np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]])
def rotx(a): c, s = math.cos(a), math.sin(a); return np.array([[1, 0, 0], [0, c, -s], [0, s, c]])
def roty(a): c, s = math.cos(a), math.sin(a); return np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]])
def deg(a): return a * pi / 180
def polar(r, a, z=0): return np.array([r * math.cos(a), r * math.sin(a), z])

# ---------------------------------------------------------------- primitives
def bx(c, s, mat, rot=None, b=None, face01=None):
    """box with chamfered edges; face01 = one texture tile on every face"""
    s = np.asarray(s, float); h = s / 2; b = min(h) * .12 if b is None else min(b, min(h) * .49); b = min(b, .012)
    V, F, U = [], [], []; idx = {}
    for sx in (-1, 1):
        for sy in (-1, 1):
            for sz in (-1, 1):
                g = np.array([sx, sy, sz])
                for a in range(3): p = h - b; p = p.copy(); p[a] = h[a]; idx[(sx, sy, sz, a)] = len(V); V.append(g * p)
    q = []
    for a in range(3):
        u, w = (a + 1) % 3, (a + 2) % 3
        for sg in (-1, 1):
            k = []
            for (x, y) in ((-1, -1), (1, -1), (1, 1), (-1, 1)): t = [0, 0, 0]; t[a] = sg; t[u] = x; t[w] = y; k.append(idx[(*t, a)])
            q.append(k if sg > 0 else k[::-1])
        for x in (-1, 1):
            for y in (-1, 1):                               # edge strips along axis a
                t0 = [0, 0, 0]; t0[u] = x; t0[w] = y; A = t0.copy(); B = t0.copy(); A[a] = -1; B[a] = 1
                k = [idx[(*A, u)], idx[(*B, u)], idx[(*B, w)], idx[(*A, w)]]; q.append(k if x * y < 0 else k[::-1])
    tri = []
    for sx in (-1, 1):
        for sy in (-1, 1):
            for sz in (-1, 1): k = [idx[(sx, sy, sz, a)] for a in range(3)]; tri.append(k if sx * sy * sz > 0 else k[::-1])
    V = np.array(V); W = V @ np.asarray(rot).T if rot is not None else V; W = W + np.asarray(c, float)
    lazy(mat); f1 = TILE[mat] == 0 if face01 is None else face01
    for f in (np.array(q), np.array(tri)):
        if f1:
            p = V[f]; n = np.abs(np.cross(p[:, 1] - p[:, 0], p[:, 2] - p[:, 0])); a = n.argmax(1); o = np.array([[1, 2], [0, 2], [0, 1]])[a]
            uv = np.stack([(np.take_along_axis(p, np.repeat(o[:, k][:, None, None], p.shape[1], 1), 2)[..., 0] / s[o[:, k]][:, None] + .5) for k in (0, 1)], -1); emit(W, f, mat, uv)
        else:
            p = V[f]; n = np.abs(np.cross(p[:, 1] - p[:, 0], p[:, 2] - p[:, 0])); a = n.argmax(1); o = np.array([[1, 2], [0, 2], [0, 1]])[a]
            emit(W, f, mat, np.stack([np.take_along_axis(p, np.repeat(o[:, k][:, None, None], p.shape[1], 1), 2)[..., 0] for k in (0, 1)], -1))
def grid(P, mat, uv=None, flip=False, closeu=False, closev=False):
    """surface through a (nu, nv, 3) array of points"""
    P = np.asarray(P, float); nu, nv = P.shape[:2]; i, j = np.meshgrid(np.arange(nu - (not closeu)), np.arange(nv - (not closev)), indexing='ij'); i2, j2 = (i + 1) % nu, (j + 1) % nv
    f = np.stack([i * nv + j, i2 * nv + j, i2 * nv + j2, i * nv + j2], -1).reshape(-1, 4)
    if uv is None:
        du = np.linalg.norm(np.diff(P, axis=0, append=P[:1]), axis=2).mean(1); dv = np.linalg.norm(np.diff(P, axis=1, append=P[:, :1]), axis=2).mean(0); U = np.concatenate([[0], np.cumsum(du)]); W = np.concatenate([[0], np.cumsum(dv)])
        uv = np.stack([np.stack([U[i], W[j]], -1), np.stack([U[i + 1], W[j]], -1), np.stack([U[i + 1], W[j + 1]], -1), np.stack([U[i], W[j + 1]], -1)], 2).reshape(-1, 4, 2)
    else:
        uv = np.asarray(uv, float).reshape(-1, 2)[f]
    if flip: f = f[:, ::-1]; uv = uv[:, ::-1]
    emit(P.reshape(-1, 3), f, mat, uv)
def lt(o, d, prof, mat, n=64, a0=0., a1=2 * pi, up=(0, 0, 1), closed=False, flip=False, ends=True):
    """turned part: profile [(radius, height)...] around axis d; profile going up on the outside = outward normals. a0..a1 = part of a turn"""
    prof = np.array(list(prof) + ([prof[0]] if closed else []), float); full = abs(a1 - a0) > 2 * pi - 1e-6; k = n if full else max(3, int(n * abs(a1 - a0) / 2 / pi) + 1)
    a = np.linspace(a0, a1, k, endpoint=not full); B = basis(d, up); P = np.stack([np.outer(np.cos(a), prof[:, 0]), np.outer(np.sin(a), prof[:, 0]), np.tile(prof[:, 1], (k, 1))], -1) @ B.T + np.asarray(o, float)
    s = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(prof, axis=0).T))]); rr = max(prof[:, 0].max(), 1e-6); A = np.linspace(a0, a1, k + 1 if full else k) * rr
    K = np.append(np.arange(k), 0) if full else np.arange(k); Q = P[K]; uv = np.stack(np.meshgrid(A, s, indexing='ij'), -1)
    nv = len(prof); i, j = np.meshgrid(np.arange(len(K) - 1), np.arange(nv - 1), indexing='ij'); f = np.stack([K[i] * nv + j, K[i + 1] * nv + j, K[i + 1] * nv + j + 1, K[i] * nv + j + 1], -1).reshape(-1, 4)
    w = np.stack([uv[i, j], uv[i + 1, j], uv[i + 1, j + 1], uv[i, j + 1]], 2).reshape(-1, 4, 2)
    if flip: f, w = f[:, ::-1], w[:, ::-1]
    V = P.reshape(-1, 3); p = V[f]; ok = np.linalg.norm(np.cross(p[:, 2] - p[:, 0], p[:, 3] - p[:, 1]), axis=1) > 1e-14
    emit(V, f[ok], mat, w[ok])
    if not full and closed and ends:
        for e, fl in ((0, True), (k - 1, False)): poly(P[e, :-1], mat, flip=fl)
def poly(pts, mat, holes=(), flip=False, uv=None):
    """flat polygon (any outline) with holes"""
    loops = [[Vector(p) for p in pts]] + [[Vector(p) for p in h] for h in holes]; V = np.array([list(p) for l in loops for p in l]); t = np.array(tessellate_polygon(loops))
    if not len(t): return
    n = np.cross(V[t[:, 1]] - V[t[:, 0]], V[t[:, 2]] - V[t[:, 0]]).sum(0); want = np.zeros(3); L = V[:len(pts)]
    for i in range(len(L)): want += np.cross(L[i], L[(i + 1) % len(L)])
    if (n @ want < 0) != flip: t = t[:, ::-1]
    emit(V, t, mat, None if uv is None else np.asarray(uv, float)[t])
def slab(outline, o, u, v, th, mat, holes=(), side=None, back=None, b=0.):
    """plate of any outline [(x, y)...] counter-clockwise in the plane u, v; front looks along u x v"""
    o, u, v = np.asarray(o, float), unit(u), unit(v); n = np.cross(u, v); X = lambda q, h: np.array([o + u * x + v * y + n * h for x, y in q])
    def shrink(q, d):
        q = np.array(q, float); e1 = np.roll(q, -1, 0) - q; e1 /= np.linalg.norm(e1, axis=1, keepdims=True) + 1e-12; e0 = np.roll(e1, 1, 0); m = np.stack([-(e0 + e1)[:, 1], (e0 + e1)[:, 0]], 1); m /= np.linalg.norm(m, axis=1, keepdims=True) + 1e-12; c = np.clip((m * np.stack([-e1[:, 1], e1[:, 0]], 1)).sum(1), .35, 1); return q + m * (d / c)[:, None]
    f = shrink(outline, b) if b else outline
    poly(X(f, th / 2), mat, [X(h[::-1], th / 2) for h in holes]); poly(X(f, -th / 2)[::-1], back or mat, [X(h, -th / 2) for h in holes])
    s = side or mat
    lev = [(f, -th / 2), (outline, -th / 2 + b), (outline, th / 2 - b), (f, th / 2)] if b else [(outline, -th / 2), (outline, th / 2)]
    grid(np.stack([X(q, h) for q, h in lev], 1), s, closeu=True)
    for h in holes: grid(np.stack([X(h, th / 2), X(h, -th / 2)], 1), s, closeu=True)
def rect(w, h, cx=0, cy=0, r=0, k=5):
    if not r: return [(cx - w / 2, cy - h / 2), (cx + w / 2, cy - h / 2), (cx + w / 2, cy + h / 2), (cx - w / 2, cy + h / 2)]
    return [(cx + sx * (w / 2 - r) + r * math.cos(a), cy + sy * (h / 2 - r) + r * math.sin(a)) for sx, sy, s in ((1, -1, -90), (1, 1, 0), (-1, 1, 90), (-1, -1, 180)) for a in np.radians(np.linspace(s, s + 90, k))]
def circle(r, n=32, cx=0, cy=0): return [(cx + r * math.cos(a), cy + r * math.sin(a)) for a in np.linspace(0, 2 * pi, n, endpoint=False)]
def ngon(r, n, rot=0): return [(r * math.cos(a + rot), r * math.sin(a + rot)) for a in np.linspace(0, 2 * pi, n, endpoint=False)]
def cy(a, b, r, mat, n=20, r2=None, ch=None):
    """solid rod from a to b with chamfered ends"""
    a, b = np.asarray(a, float), np.asarray(b, float); L = np.linalg.norm(b - a); r2 = r if r2 is None else r2; ch = min(r, r2, L / 2) * .15 if ch is None else ch
    lt(a, b - a, [(0, 0), (r - ch, 0), (r, ch), (r2, L - ch), (r2 - ch, L), (0, L)], mat, n)
def spline(pts, k=8, closed=False):
    P = np.asarray(pts, float)
    if len(P) < 3: return np.linspace(P[0], P[-1], 2)
    Q = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]]); out = []; t = np.linspace(0, 1, k, endpoint=False)[:, None]
    for i in range(1, len(Q) - 2):
        a, b, c, d = Q[i - 1:i + 3]; out.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t ** 2 + (3 * b - a - 3 * c + d) * t ** 3))
    return np.vstack(out + [P[-1:]])
def tb(pts, r, mat, n=8, k=0, caps=True, closed=False):
    """pipe / wire along points; k = smooth it with k steps between points"""
    P = spline(pts, k) if k else np.asarray(pts, float); T = np.gradient(P, axis=0) if not closed else np.roll(P, -1, 0) - np.roll(P, 1, 0); T /= np.linalg.norm(T, axis=1, keepdims=True) + 1e-12
    x = basis(T[0])[:, 0]; X = []
    for t in T: x = x - t * (x @ t); x /= np.linalg.norm(x) + 1e-12; X.append(x)
    X = np.array(X); Y = np.cross(T, X); a = np.linspace(0, 2 * pi, n, endpoint=False); rr = np.broadcast_to(np.asarray(r, float), (len(P),))[:, None, None]
    G = P[:, None] + rr * (np.cos(a)[None, :, None] * X[:, None] + np.sin(a)[None, :, None] * Y[:, None]); grid(G, mat, closev=True, closeu=closed, flip=True)
    if caps and not closed: poly(G[0][::-1], mat); poly(G[-1], mat)
def ring(c, d, R, r, mat, n=64, k=10):
    a = np.linspace(0, 2 * pi, n, endpoint=False); tb(np.stack([R * np.cos(a), R * np.sin(a), 0 * a], 1) @ basis(d).T + np.asarray(c, float), r, mat, k, closed=True)
def sph(c, r, mat, n=32, squash=1., d=(0, 0, 1), t0=0., t1=pi):
    t = np.linspace(t0, t1, max(4, n // 2)); lt(c, d, [(r * math.sin(x), -r * squash * math.cos(x)) for x in t], mat, n)
_inst = {}
def copies(key, make, M):
    """many copies of a small part: make() builds it once around the origin, M = list of (3x3, position)"""
    global CUR
    if key not in _inst:
        old = CUR; tmp = '__tmp' + str(len(_inst)) + old[-60:]; CUR = tmp; BUF[CUR] = {}; make(); _inst[key] = {m: [(v.copy(), f, uv) for v, f, uv in L] for m, L in BUF.pop(tmp).items()}; CUR = old
    R = np.array([m[0] for m in M], float); T = np.array([m[1] for m in M], float); n = len(M)
    for mat, L in _inst[key].items():
        for v, f, uv in L:
            W = np.einsum('nij,vj->nvi', R, v) + T[:, None]; F = f[None] + (np.arange(n) * len(v))[:, None, None]
            BUF[CUR].setdefault(mat, []).append((W.reshape(-1, 3), F.reshape(-1, f.shape[1]), np.tile(uv, (n, 1, 1))))

# ---------------------------------------------------------------- fasteners
def _bolt(r, mat):
    def make():
        lt((0, 0, 0), (0, 0, 1), [(r * 1.75, 0), (r * 1.75, r * .3), (r * 1.2, r * .3)], mat, 14); lt((0, 0, 0), (0, 0, 1), [(r * 1.12, r * .3), (r * 1.12, r * 1.1), (r * .95, r * 1.35), (r * .55, r * 1.35), (r * .5, r * .8), (0, r * .8)], mat, 6)
    return make
def bolt_at(P, N, r=.004, mat='Titanium'):
    r *= BOLT; P = np.atleast_2d(P); N = np.broadcast_to(np.asarray(N, float), P.shape); copies(('bolt', r, mat), _bolt(r, mat), [(basis(n), p) for p, n in zip(P, N)])
def bolt_circle(c, d, R, n, r=.004, mat='Titanium', a0=0.):
    a = a0 + np.linspace(0, 2 * pi, n, endpoint=False); bolt_at(np.stack([R * np.cos(a), R * np.sin(a), 0 * a], 1) @ basis(d).T + np.asarray(c, float), unit(d), r, mat)
def bolt_rect(c, u, v, w, h, nu, nv, r=.004, mat='Titanium', edge=True):
    c, u, v = np.asarray(c, float), unit(u), unit(v); P = [c + u * w * (i / (nu - 1) - .5) + v * h * (j / (nv - 1) - .5) for i in range(nu) for j in range(nv) if not edge or i in (0, nu - 1) or j in (0, nv - 1)]; bolt_at(np.array(P), np.cross(u, v), r, mat)

# ---------------------------------------------------------------- blankets
_perm = np.random.default_rng(5).random((64, 64, 64)).astype(np.float32)
def n3(p):                                                 # smooth 3D noise -1..1
    i = np.floor(p).astype(int); f = p - i; f = f * f * (3 - 2 * f); g = lambda a, b, c: _perm[(i[..., 0] + a) & 63, (i[..., 1] + b) & 63, (i[..., 2] + c) & 63]; x, y, z = f[..., 0], f[..., 1], f[..., 2]
    return 2 * (((g(0, 0, 0) * (1 - x) + g(1, 0, 0) * x) * (1 - y) + (g(0, 1, 0) * (1 - x) + g(1, 1, 0) * x) * y) * (1 - z) + ((g(0, 0, 1) * (1 - x) + g(1, 0, 1) * x) * (1 - y) + (g(0, 1, 1) * (1 - x) + g(1, 1, 1) * x) * y) * z) - 1
def crumple(P, N, amp=.008, size=.18, edge=None):
    """push a (nu, nv, 3) surface in and out like a loosely fixed blanket; edge = 0..1 mask (0 = taped down)"""
    q = P / size; h = np.clip(np.abs(n3(q + 7)) * -1.1 + .5 * n3(q * 2.3 + 3) + .28 * (1 - 2 * np.abs(n3(q * 4.7))) + .85, .05, 2); return P + N * (h * amp * (1 if edge is None else edge))[..., None]
def normals(P):
    a = np.gradient(P, axis=0); b = np.gradient(P, axis=1); n = np.cross(a, b); return n / (np.linalg.norm(n, axis=2, keepdims=True) + 1e-12)
def _mask(nu, nv, k=.10):
    f = lambda n: np.clip(np.minimum(np.linspace(0, 1, n), np.linspace(1, 0, n)) / k, 0, 1) ** .7; return f(nu)[:, None] * f(nv)[None]
def blanket(P, mat, amp=.008, size=.18, tape='Kapton tape', back=None, buttons=0, flip=False, mask=.08):
    """MLI blanket over a (nu, nv, 3) surface (normals by du x dv): crumpled foil, taped edges, press buttons"""
    P = np.asarray(P, float); N = normals(P) * (-1 if flip else 1); m = _mask(*P.shape[:2], mask); Q = crumple(P + N * .004, N, amp, size, m); grid(Q, mat, flip=flip)
    if back: grid(P - N * .002, back, flip=not flip)
    if tape:
        w = .012
        for line, nn in ((P[0], N[0]), (P[-1], N[-1]), (P[:, 0], N[:, 0]), (P[:, -1], N[:, -1])):
            t = np.gradient(line, axis=0); t /= np.linalg.norm(t, axis=1, keepdims=True) + 1e-12; s = np.cross(nn, t); g = np.stack([line + s * w + nn * .010, line - s * w + nn * .010], 1); a = np.cross(g[1, 0] - g[0, 0], g[0, 1] - g[0, 0]) @ nn[0]; grid(g, tape, flip=a < 0)
    if buttons:
        nu, nv = P.shape[:2]; I = np.linspace(0, nu - 1, buttons + 2)[1:-1].astype(int); J = np.linspace(0, nv - 1, max(2, int(buttons * nv / nu)) + 2)[1:-1].astype(int); pts = [(Q[i, j], N[i, j]) for i in I for j in J]
        copies(('button', mat), lambda: lt((0, 0, 0), (0, 0, 1), [(.009, 0), (.008, .002), (.005, .003), (.004, .005), (0, .005)], 'Aluminium', 12), [(basis(n), p) for p, n in pts])
def flat(c, u, v, w, h, nu=40, nv=40):                     # helper: rectangle as a surface; looks along u x v
    c, u, v = np.asarray(c, float), unit(u), unit(v); a, b = np.meshgrid(np.linspace(-w / 2, w / 2, nu), np.linspace(-h / 2, h / 2, nv), indexing='ij'); return c + a[..., None] * u + b[..., None] * v
def around(prof, a0=0., a1=2 * pi, n=120, m=40, o=(0, 0, 0), d=(0, 0, 1), sides=0, up=(0, 0, 1)):
    """surface of revolution (or of an n-sided prism, sides > 2) through the profile [(radius, height)...]; looks outwards"""
    prof = np.asarray(prof, float); s = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(prof, axis=0).T))]); t = np.unique(np.round(np.concatenate([np.linspace(0, s[-1], m), s[1:-1]]), 6)); r = np.interp(t, s, prof[:, 0]); z = np.interp(t, s, prof[:, 1]); a = np.linspace(a0, a1, n)
    k = np.ones(n) if not sides else math.cos(pi / sides) / np.cos((a % (2 * pi / sides)) - pi / sides)
    return np.stack([np.outer(np.cos(a) * k, r), np.outer(np.sin(a) * k, r), np.tile(z, (n, 1))], -1) @ basis(d, up).T + np.asarray(o, float)

# ---------------------------------------------------------------- assemblies
def strut(a, b, r, mat='CFRP', end='Titanium', n=20, pin=True):
    """truss member with glued metal end fittings and clevis pins"""
    a, b = np.asarray(a, float), np.asarray(b, float); d = unit(b - a); L = np.linalg.norm(b - a); e = min(r * 5, L * .16)
    lt(a, d, [(0, e * .7), (r, e * .7), (r, L - e * .7), (0, L - e * .7)], mat, n)
    for p, q in ((a, d), (b, -d)):
        lt(p, q, [(0, e * .22), (r * .45, e * .25), (r * .55, e * .4), (r * 1.12, e * .75), (r * 1.12, e * 1.15), (r, e * 1.2)], end, n)
        B = basis(q); bx(p + q * e * .16, (r * .8, r * 1.5, e * .42), end, B); 
        if pin: cy(p - B[:, 0] * r * .75, p + B[:, 0] * r * .75, r * .35, 'Steel', 10)
def wires(pts, r=.006, n=5, colors=('Wire white', 'Wire black', 'Wire teal', 'Wire amber', 'Wire red'), k=8, ties=.09, plug=True, wr=None):
    """cable bundle: twisted single wires, lacing every `ties` metres, round connectors at both ends"""
    P = spline(pts, k); T = np.gradient(P, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True) + 1e-12; s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]); x = basis(T[0])[:, 0]; X = []
    for t in T: x = x - t * (x @ t); x /= np.linalg.norm(x) + 1e-12; X.append(x)
    X = np.array(X); Y = np.cross(T, X); wr = wr or r * (.62 if n > 3 else .8) * (3 / max(n, 3)) ** .5
    for i in range(n):
        a = 2 * pi * i / n + s * 7; q = (r - wr * .6) if n > 1 else 0; tb(P + q * (np.cos(a)[:, None] * X + np.sin(a)[:, None] * Y), wr, colors[i % len(colors)], 6)
    for t in np.arange(ties, s[-1] - ties * .5, ties): j = min(np.searchsorted(s, t), len(P) - 1); lt(P[j] - T[j] * .003, T[j], [(r * 1.25, 0), (r * 1.4, .002), (r * 1.4, .005), (r * 1.25, .007)], 'Wire white', 10)
    if plug:
        for p, t in ((P[0], T[0]), (P[-1], -T[-1])): lt(p, t, [(0, 0), (r * 1.9, 0), (r * 1.9, r * 1.6), (r * 2.3, r * 1.6), (r * 2.3, r * 2.6), (r * 1.7, r * 2.8), (r * 1.3, r * 5), (r * .9, r * 5.2)], 'Aluminium', 16)
def dsub(c, n, u, w=.05, mat='Aluminium', cable=None):
    """D-connector with screws on a box face (n = outwards, u = along)"""
    c, n, u = np.asarray(c, float), unit(n), unit(u); R = np.stack([u, np.cross(n, u), n], 1); h = w * .3; bx(c + n * .003, (w * 1.35, h * 1.2, .006), mat, R, .001); bx(c + n * .012, (w, h * .8, .016), 'Black anodised', R, .003); bolt_at([c + u * w * .6 + n * .006, c - u * w * .6 + n * .006], n, .0028, 'Steel')
    if cable is not None: bx(c + n * .030, (w * 1.02, h * .95, .024), mat, R, .004)
def ebox(c, s, mat='Box alodine', rot=None, conns=3, feet=True, fins=False, side=1):
    """electronics unit: lid, feet with bolts, connectors, optional cooling fins; +Z of rot = top"""
    c, s = np.asarray(c, float), np.asarray(s, float); R = np.eye(3) if rot is None else np.asarray(rot, float); X, Y, Z = R.T; w, d, h = s; bx(c, s, mat, R, min(s) * .03); met = 'Alodine' if 'alod' in mat else 'Black anodised' if 'black' in mat else 'Aluminium'
    bx(c + Z * (h / 2 + .002), (w * .97, d * .97, .006), met, R, .0015); bolt_rect(c + Z * (h / 2 + .005), X, Y, w * .92, d * .92, 5, 5, .0024)
    if feet:
        for sx in (-1, 1):
            for t in (-.36, 0, .36): p = c + X * sx * (w / 2 + .012) + Y * t * d - Z * (h / 2 - .004); bx(p, (.028, .030, .008), met, R, .0015); bolt_at(p + Z * .004 + X * sx * .003, Z, .0034)
    if fins:
        k = max(4, int(w / .014)); 
        for i in range(k): bx(c + X * (i / (k - 1) - .5) * w * .9 + Z * (h / 2 + .014), (.003, d * .9, .022), met, R, .0006)
    for i in range(conns): dsub(c + Y * side * d / 2 + X * ((i + .5) / conns - .5) * w * .92 + Z * h * (.12 if i % 2 else -.12), Y * side, X, min(.05, w / conns * .5), cable=1)
    return c + Y * side * (d / 2 + .04)
def wheel(c, d, R=.15, up=(0, 0, 1), bracket=True):
    """reaction wheel: evacuated housing cut open over a quarter so that the flywheel, spokes, bearing and motor are visible"""
    c = np.asarray(c, float); B = basis(d, up); d = unit(d); H = R * .42; a0, a1 = deg(35), deg(305); L = lambda pr, m, **k: lt(c, d, pr, m, 72, up=up, **k)
    L([(R * .30, -H * .95), (R * .80, -H * .80), (R * .97, -H * .42), (R, -.004), (R * .985, -.004), (R * .955, -H * .40), (R * .79, -H * .76), (R * .30, -H * .90)], 'Aluminium', a0=a0, a1=a1, closed=True)
    L([(R, .004), (R * .97, H * .42), (R * .80, H * .80), (R * .30, H * .95), (R * .30, H * .90), (R * .79, H * .76), (R * .955, H * .40), (R * .985, .004)], 'Aluminium', a0=a0, a1=a1, closed=True)
    L([(R * .98, -.009), (R * 1.09, -.009), (R * 1.09, .009), (R * .98, .009)], 'Alodine', closed=True); bolt_circle(c + d * .009, d, R * 1.045, 30, .0026); bolt_circle(c - d * .009, -d, R * 1.045, 30, .0026)
    for i in range(10):                                    # stiffening ribs
        a = a0 + (i + .5) * (a1 - a0) / 10; q = B @ polar(1, a)
        for s in (1, -1): tb([c + q * R * .985 + d * s * H * .08, c + q * R * .955 + d * s * H * .47, c + q * R * .80 + d * s * H * .83, c + q * R * .34 + d * s * H * .97], .0045, 'Aluminium', 6)
    L([(R * .66, -H * .30), (R * .90, -H * .30), (R * .90, H * .30), (R * .66, H * .30)], 'Steel', closed=True); L([(R * .20, -H * .10), (R * .66, -H * .05), (R * .66, H * .05), (R * .20, H * .10)], 'Titanium', closed=True)
    for i in range(6): q = B @ polar(1, i * pi / 3); lt(c + q * R * .43 + d * H * .06, d, [(R * .10, 0), (R * .10, .002), (0, .002)], 'Black anodised', 20)
    L([(0, -H * .92), (R * .17, -H * .92), (R * .17, H * .92), (0, H * .92)], 'Steel'); L([(R * .20, -H * .55), (R * .30, -H * .55), (R * .30, -H * .15), (R * .20, -H * .15)], 'Copper', closed=True)
    for s in (1, -1): lt(c + d * s * H * .93, d * s, [(R * .32, 0), (R * .32, .008), (R * .20, .014), (R * .10, .014), (R * .09, .024), (0, .024)], 'Aluminium', 36, up=up); bolt_circle(c + d * s * (H * .93 + .008), d * s, R * .27, 8, .0024)
    if bracket:
        for i in range(3): q = B @ polar(1, a0 + deg(20) + i * 2 * pi / 3 * .95); cy(c + q * R * 1.06 - d * .012, c + q * R * 1.06 - d * (H + .035), .010, 'Titanium', 12); bx(c + q * R * 1.06 - d * (H + .036), (.045, .045, .008), 'Titanium', B)
        lt(c - d * (H + .044), d, [(R * .55, 0), (R * 1.2, 0), (R * 1.2, .006), (R * .55, .006)], 'Honeycomb', 48, closed=True, up=up)
    e = B @ np.array([-R * 1.12, 0, 0]); ebox(c - d * H * .2 + B @ np.array([0, -R * 1.18, 0]), (R * .9, R * .35, H * .9), 'Box black', B, 2, False, side=-1)
def battery(c, s=(.36, .24, .17), rot=None, nx=8, ny=5):
    """lithium-ion battery: rows of round cells in a frame, nickel straps, balance board, terminals"""
    c = np.asarray(c, float); R = np.eye(3) if rot is None else np.asarray(rot, float); w, d, h = s; P = lambda x, y, z: c + R @ np.array([x, y, z]); r = min(w / nx, d / ny) * .44; Z = R[:, 2]
    bx(P(0, 0, -h * .42), (w * 1.06, d * 1.08, h * .10), 'Alodine', R); bx(P(0, 0, h * .30), (w * 1.02, d * 1.02, h * .05), 'Black anodised', R)
    M = [(R, P((i + .5) / nx * w - w / 2, (j + .5) / ny * d - d / 2, -h * .38)) for i in range(nx) for j in range(ny)]
    def cell(): lt((0, 0, 0), (0, 0, 1), [(r, 0), (r, h * .74), (r * .9, h * .765), (r * .42, h * .765)], 'Teal paint', 20); lt((0, 0, 0), (0, 0, 1), [(r * .42, h * .765), (r * .42, h * .80), (0, h * .80)], 'Steel', 14)
    copies(('cell', r, h), cell, M)
    for j in range(ny):
        for i in range(0, nx, 2): bx(P((i + 1) / nx * w - w / 2, (j + .5) / ny * d - d / 2, h * .425), (w / nx * 1.6, r * .8, .0018), 'Gold plate', R, .0005)
    for x in (-1, 1):
        for y in (-1, 1): cy(P(x * w * .5, y * d * .51, -h * .45), P(x * w * .5, y * d * .51, h * .47), .006, 'Titanium', 10); bolt_at(P(x * w * .5, y * d * .51, h * .47), Z, .005)
        bx(P(x * w * .52, 0, -.01), (.006, d * .9, h * .55), 'Alodine', R)
    bx(P(0, d * .56, 0), (w * .8, .014, h * .6), 'Circuit board', R)
    for i in range(4): dsub(P((i - 1.5) * w * .2, d * .58, h * .12), R[:, 1], R[:, 0], .035, cable=1)
    for k, m in ((-1, 'Wire red'), (1, 'Wire black')): lt(P(k * w * .3, -d * .4, h * .44), Z, [(.016, 0), (.016, .012), (.009, .014), (.009, .03), (0, .03)], 'Copper', 18); tb([P(k * w * .3, -d * .4, h * .55), P(k * w * .32, -d * .62, h * .62), P(k * w * .2, -d * .75, h * .1), P(k * w * .1, -d * .7, -h * .4)], .008, m, 10, 8)
def computer(c, s=(.34, .26, .24), rot=None, boards=7):
    """flight computer with one side open: circuit boards in card guides, back plane, front connectors"""
    c = np.asarray(c, float); R = np.eye(3) if rot is None else np.asarray(rot, float); w, d, h = s; P = lambda x, y, z: c + R @ np.array([x, y, z]); t = .006
    bx(P(0, 0, -h / 2), (w, d, t), 'Alodine', R); bx(P(0, 0, h / 2), (w, d, t), 'Box alodine', R); bolt_rect(P(0, 0, h / 2 + t / 2), R[:, 0], R[:, 1], w * .93, d * .93, 6, 5, .0024)
    for x in (-1, 1): bx(P(x * w / 2, 0, 0), (t, d, h), 'Box alodine', R)
    bx(P(0, d / 2, 0), (w, t, h), 'Alodine', R)
    for i in range(boards):
        x = ((i + .5) / boards - .5) * w * .92; bx(P(x, -.004, 0), (.0024, d * .90, h * .90), 'Circuit board', R, .0004)
        for z in (-1, 1): bx(P(x, 0, z * h * .465), (.010, d * .9, .012), 'Black anodised', R, .001)
        for k in range(5): bx(P(x + .006, (k - 2) * d * .16, ((k * 7) % 3 - 1) * h * .22), (.007, d * .10, h * .14), 'Black anodised' if k % 2 else 'Gold plate', R, .0012)
        bx(P(x, -d * .47, h * .40), (.012, .012, h * .10), 'Aluminium', R, .001); bx(P(x, -d * .47, -h * .40), (.012, .012, h * .10), 'Aluminium', R, .001)
    for i in range(4):
        for j in range(2): dsub(P((i - 1.5) * w * .23, d / 2 + .003, (j - .5) * h * .45), R[:, 1], R[:, 0], .045, cable=1)
    for x in (-1, 1):
        for y in (-.35, .35): bx(P(x * (w / 2 + .014), y * d, -h / 2), (.03, .036, .008), 'Alodine', R); bolt_at(P(x * (w / 2 + .016), y * d, -h / 2 + .004), R[:, 2], .0036)
def power_unit(c, s=(.34, .24, .20), rot=None):
    c = np.asarray(c, float); R = np.eye(3) if rot is None else np.asarray(rot, float); w, d, h = s; ebox(c, s, 'Box black', R, 5, fins=True); P = lambda x, y, z: c + R @ np.array([x, y, z])
    for i in range(5): lt(P((i - 2) * w * .16, -d / 2, h * .1), -R[:, 1], [(.013, 0), (.013, .010), (.017, .010), (.017, .022), (.012, .024), (0, .024)], 'Steel', 18)
    bx(P(0, -d / 2 - .006, -h * .28), (w * .8, .010, .022), 'Copper', R, .001); bolt_at(np.array([P((i - 2.5) * w * .13, -d / 2 - .011, -h * .28) for i in range(6)]), -R[:, 1], .0035)
def tracker(c, d, L=.36, r=.075, up=(0, 0, 1), base='Alodine'):
    """star tracker: stepped light baffle with knife-edge vanes, lens, optical head, electronics, blanket collar"""
    c, d = np.asarray(c, float), unit(d); B = basis(d, up); lt(c + d * L * .30, d, [(r * .62, 0), (r * .66, L * .16), (r * .92, L * .40), (r * 1.18, L * .70), (r * 1.21, L * .70), (r * 1.21, L * .705)], 'White paint', 48); lt(c + d * L * .30, d, [(r * 1.17, L * .70), (r * .90, L * .40), (r * .60, L * .02), (0, L * .02)], 'Black paint', 48)
    for t, q in ((.12, .56), (.24, .62), (.36, .74), (.48, .84), (.60, .94)): lt(c + d * L * (.30 + t), d, [(r * q * 1.10, 0), (r * q * .82, .0012), (r * q * 1.10, .0024)], 'Black anodised', 40)
    lt(c + d * L * .33, d, [(r * .52, 0), (r * .40, r * .16), (r * .2, r * .23), (0, r * .25)], 'Blue glass', 32); lt(c, d, [(0, 0), (r * .85, 0), (r * .85, L * .10), (r * .70, L * .13), (r * .70, L * .29), (r * .80, L * .30), (r * .80, L * .335), (r * .6, L * .335)], base, 40)
    for k in range(5): lt(c + d * L * (.145 + k * .028), d, [(r * .70, 0), (r * .80, .001), (r * .80, .004), (r * .70, .005)], base, 40)
    bolt_circle(c + d * L * .10, d, r * .78, 10, .0026); bx(c - d * .022, (r * 2.2, r * 2.0, .044), 'Box black', B); bolt_rect(c + d * .001, B[:, 0], B[:, 1], r * 2.0, r * 1.8, 3, 3, .0032); dsub(c - d * .022 + B[:, 0] * r * 1.1, B[:, 0], B[:, 1], .04, cable=1)
    for sx in (-1, 1):
        for sy in (-1, 1): cy(c - d * .044 + B @ np.array([sx * r * .8, sy * r * .75, 0]), c - d * .085 + B @ np.array([sx * r * 1.0, sy * r * .9, 0]), .007, 'Titanium', 10)
    bx(c - d * .09, (r * 2.5, r * 2.3, .010), 'Honeycomb', B)
def gyro(c, s=.16, rot=None):
    c = np.asarray(c, float); R = np.eye(3) if rot is None else np.asarray(rot, float); bx(c, (s, s, s * .55), 'Box grey', R)
    for i, (x, y) in enumerate(((-.24, -.24), (.24, -.24), (-.24, .24), (.24, .24))): q = unit(R @ np.array([x, y, 1.1])); p = c + R @ np.array([x * s, y * s, s * .28]); lt(p, q, [(s * .20, 0), (s * .20, s * .22), (s * .16, s * .27), (s * .05, s * .27), (s * .05, s * .30), (0, s * .30)], 'Black anodised', 28); bolt_circle(p + q * s * .27, q, s * .12, 6, .002)
    dsub(c + R[:, 1] * s / 2, R[:, 1], R[:, 0], .04, cable=1); bx(c - R[:, 2] * s * .30, (s * 1.25, s * 1.05, .008), 'Alodine', R)
def tank(c, r, L=0., d=(0, 0, 1), mat='Titanium', strap='Alodine', ports=True, wrap=None):
    """pressure tank: two domes and a drum, weld beads, bosses, mounting ring with lugs, pipes"""
    c, d = np.asarray(c, float), unit(d); t = np.linspace(-pi / 2, pi / 2, 26); pr = [(r * math.cos(x), r * math.sin(x) + (L / 2 if x > 0 else -L / 2)) for x in t]; pr = [(max(a, 0), b) for a, b in pr]; lt(c, d, pr, wrap or mat, 72)
    for z in {L / 2, -L / 2}: ring(c + d * z, d, r + .001, .0035, mat, 72, 8)
    for s in (1, -1): lt(c + d * s * (r + L / 2 - .004), d * s, [(r * .16, 0), (r * .15, .014), (.018, .020), (.018, .045), (.012, .05), (0, .05)], mat, 28)
    if strap:
        lt(c, d, [(r, -.018), (r + .010, -.018), (r + .010, .018), (r, .018)], strap, 72); B = basis(d)
        for i in range(8): q = B @ polar(1, i * pi / 4 + .2); bx(c + q * (r + .024), (.034, .046, .030), strap, np.stack([q, np.cross(d, q), d], 1)); bolt_at(c + q * (r + .030) + d * .015, d, .005)
def nozzle(p, d, L=.12, mat='Titanium', valve=True):
    """small thruster: bell, chamber with heat shield, valves, flange and pipe"""
    p, d = np.asarray(p, float), unit(d); r = L * .32; pr = [(r * (.22 + .78 * math.sqrt(x)), L * (.42 + .58 * x)) for x in np.linspace(0, 1, 14)]; lt(p, d, pr + [(a - .0016, b) for a, b in pr[::-1]], mat, 36); lt(p, d, [(0, L * .06), (r * .52, L * .06), (r * .56, L * .12), (r * .56, L * .30), (r * .40, L * .37), (r * .22, L * .42)], mat, 28)
    lt(p, d, [(0, 0), (r * 1.25, 0), (r * 1.25, L * .05), (0, L * .05)], 'Alodine', 32); bolt_circle(p + d * L * .05, d, r * 1.05, 6, .0024)
    for k in range(4): ring(p + d * L * (.13 + k * .045), d, r * .575, .0015, 'Copper', 28, 6)
    if valve: B = basis(d); [cy(p + B[:, 0] * s * r * .5, p + B[:, 0] * s * r * .5 - d * L * .45, r * .32, 'Steel', 16) for s in (-1, 1)]; tb([p + B[:, 0] * r * .5 - d * L * .45, p - d * L * .7, p - B[:, 1] * L * .3 - d * L * .8], .0032, 'Steel', 8, 8)
def dish(c, d, D, F=.35, mat='White paint', back='CFRP', ribs=12, feed='cassegrain', up=(0, 0, 1), boom=True):
    """parabolic antenna, c = back of the vertex, F = focal length / diameter"""
    c, d = np.asarray(c, float), unit(d); B = basis(d, up); f = F * D; X = np.linspace(.03, 1, 28) * D / 2; z = X ** 2 / 4 / f; t = max(.004, D * .008)
    lt(c, d, list(zip(X[::-1], z[::-1] + t)), mat, 96, up=up); lt(c, d, list(zip(X, z)) + [(D / 2 + t * .6, z[-1] + t * .5), (D / 2, z[-1] + t)], back, 96, up=up)
    for i in range(ribs): q = B @ polar(1, i * 2 * pi / ribs); P = np.stack([c + q * x + d * (x * x / 4 / f) for x in X[2:]]); P2 = P - d * np.linspace(D * .05, D * .012, len(P))[:, None]; s = np.cross(d, q) * t * .35; grid(np.stack([P + s, P2 + s, P2 - s, P - s], 1), back, closev=True)
    ring(c + d * (D * .3) ** 2 / 4 / f - d * D * .012, d, D * .3, t * .5, back, 72)
    if feed:
        h = f * .72 if feed == 'cassegrain' else f * .96
        for i in range(4 if feed == 'cassegrain' else 3): a = i * 2 * pi / (4 if feed == 'cassegrain' else 3) + pi / 4; strut(c + B @ polar(D * .36, a) + d * ((D * .36) ** 2 / 4 / f + t), c + d * h + B @ polar(D * .055, a), D * .008 + .0015, 'CFRP', 'Aluminium', 10, False)
        if feed == 'cassegrain': lt(c + d * h, d, [(0, -D * .022), (D * .03, -D * .017), (D * .07, 0), (D * .072, D * .006), (D * .05, D * .02), (0, D * .025)], 'White paint', 40); lt(c, d, [(D * .035, 0), (D * .03, D * .06), (D * .034, D * .13), (D * .024, D * .13), (D * .010, D * .08), (0, D * .08)], 'Aluminium', 32)
        else: lt(c + d * h, d, [(0, -D * .03), (D * .02, -D * .03), (D * .05, -D * .05), (D * .052, -D * .045), (D * .03, 0), (D * .028, D * .05), (0, D * .05)], 'Aluminium', 32); 
    lt(c - d * D * .06, d, [(0, 0), (D * .07, 0), (D * .09, D * .055), (D * .03, D * .065)], 'Aluminium', 36); bolt_circle(c - d * D * .058, -d, D * .055, 8, .003)
def panel(c, u, v, w, h, cells='Solar cells', back='CFRP', th=.022, margin=.02, wiring=True, holes=4):
    """solar panel: sandwich plate, cells in front (u x v), wiring, diode boards and hold-down cups behind"""
    c, u, v = np.asarray(c, float), unit(u), unit(v); n = np.cross(u, v); slab(rect(w, h, r=.012), c, u, v, th, back, b=.002); lazy(cells); tw, thh = TILE[cells]; cw, ch = tw / 12, thh / 6
    W, H = w - 2 * margin, h - 2 * margin; G = flat(c + n * (th / 2 + .005), u, v, W, H, 2, 2); kx, ky = max(1, round(W / cw)), max(1, round(H / ch)); uv = np.array([[[0, 0], [0, ky * ch]], [[kx * cw, 0], [kx * cw, ky * ch]]]); grid(G, cells, uv)
    if wiring:
        for i in range(max(2, int(w / .35))): x = (i + .5) / max(2, int(w / .35)) * w - w / 2; wires([c + u * x - n * (th / 2 + .006) + v * (-h * .46), c + u * (x + .01) - n * (th / 2 + .006), c + u * x - n * (th / 2 + .006) + v * h * .46], .005, 3, k=6, ties=.16, plug=False)
        bx(c - n * (th / 2 + .010), (w * .5, .07, .018), 'Circuit board', np.stack([u, v, n], 1)); bx(c - n * (th / 2 + .006) + v * h * .40, (w * .92, .024, .010), 'Kapton tape', np.stack([u, v, n], 1), .002); bx(c - n * (th / 2 + .006) - v * h * .40, (w * .92, .024, .010), 'Kapton tape', np.stack([u, v, n], 1), .002)
    if holes:
        for x in (-1, 1):
            for y in ((-1, 1) if holes > 2 else (0,)): p = c + u * x * w * .32 + v * y * h * .32; lt(p + n * (th / 2 + .004), n, [(.034, 0), (.034, .004), (.022, .006), (.018, .001), (0, .001)], 'Titanium', 28); lt(p - n * th / 2, -n, [(.036, 0), (.030, .02), (.018, .022), (.018, .035), (0, .035)], 'Titanium', 28)
def hinge(p, axis, n, w=.12, mat='Titanium'):
    p, axis, n = np.asarray(p, float), unit(axis), unit(n); t = np.cross(axis, n); cy(p - axis * w / 2, p + axis * w / 2, .012, 'Steel', 16)
    for k in range(5): q = p + axis * (k - 2) * w / 5; cy(q - axis * w * .085, q + axis * w * .085, .019, mat, 18); s = 1 if k % 2 else -1; bx(q + t * s * .035, (.06, w * .17, .010), mat, np.stack([t, axis, n], 1)); bolt_at([q + t * s * .040 + n * .005, q + t * s * .056 + n * .005], n, .003)
    tb([p + axis * (w * .5 + .01 * math.cos(a) * 0 + a * .0012) + .017 * (math.cos(a) * n + math.sin(a) * t) for a in np.linspace(0, 8 * pi, 90)], .002, 'Steel', 6)
def ribbed_mirror(c, d, R, hole, F, thick, mat='Mirror', body='Beryllium', cell=.12, up=(0, 0, 1), web=.006, dark=None, n=128):
    """concave mirror (F = radius of curvature) on a light-weighted body: real triangular pockets on the back"""
    c, d = np.asarray(c, float), unit(d); B = basis(d, up); s = lambda r: r * r / 2 / F; X = np.linspace(hole, R, 40); lt(c, d, [(x, s(x)) for x in X[::-1]], mat, n, up=up)
    lt(c, d, [(R, s(R)), (R + .002, s(R) - .003), (R + .002, s(R) - thick), (R - web * 1.5, s(R) - thick), (R - web * 1.5, s(R) - .012)], body, n, up=up, flip=True); lt(c, d, [(x, s(x) - .010) for x in X], body, n, up=up)
    if hole > .01: lt(c, d, [(hole, s(hole)), (hole, s(hole) - thick), (hole + web * 1.5, s(hole) - thick), (hole + web * 1.5, s(hole) - .012)], body, 72, up=up)
    lines = []; k = int(R / cell / .866) + 2
    for a in (0, pi / 3, 2 * pi / 3):
        e = polar(1, a); f = polar(1, a + pi / 2)
        for i in range(-k, k + 1):
            q = i * cell * .866
            if abs(q) >= R - .01: continue
            L = math.sqrt((R - web) ** 2 - q * q); l = math.sqrt(hole ** 2 - q * q) if abs(q) < hole else 0
            lines += [(e, f, q, l, L), (-e, f, q, l, L)] if l else [(e, f, q, -L, L)]
    for e, f, q, l0, l1 in lines:
        t = np.linspace(l0, l1, max(2, int((l1 - l0) / .12) + 2)); P = np.stack([e * x + f * q for x in t]); r = np.hypot(P[:, 0], P[:, 1]); top = P + np.array([0, 0, 1]) * (s(r) - .009)[:, None]; bot = P + np.array([0, 0, 1]) * (s(r) - thick + .001)[:, None]; w = f * web / 2
        grid(np.stack([top + w, bot + w, bot - w, top - w], 1) @ B.T + c, body)
def mosaic(c, u, v, nx, ny, w, h, gap, mat='CCD', frame_mat='SiC', base=.03, pins=True, skip=()):
    """detector array: sensitive tiles on their packages, base plate, flex cables behind; looks along u x v"""
    c, u, v = np.asarray(c, float), unit(u), unit(v); n = np.cross(u, v); R = np.stack([u, v, n], 1); W, H = nx * w + (nx - 1) * gap, ny * h + (ny - 1) * gap; bx(c - n * (base / 2 + .008), (W + gap * 4, H + gap * 4, base), frame_mat, R)
    for i in range(nx):
        for j in range(ny):
            if (i, j) in skip: continue
            p = c + u * ((i + .5) * w + i * gap - W / 2) + v * ((j + .5) * h + j * gap - H / 2); bx(p - n * .004, (w * 1.02, h * 1.02, .007), 'Gold plate', R, .0006); bx(p + n * .0008, (w, h, .0022), mat, R, .0003)
            if pins: bx(p - n * (base + .020), (w * .7, .004, .03), 'Kapton tape', R, .001)
    bolt_rect(c - n * .008, u, v, W + gap * 3, H + gap * 3, 6, 6, .0026)
def rail(a, b, n, mat='Yellow paint', h=.05, r=.012):
    a, b, n = np.asarray(a, float), np.asarray(b, float), unit(n); d = unit(b - a); tb([a, a + n * h * .8, a + n * h + d * h * .3, b + n * h - d * h * .3, b + n * h * .8, b], r, mat, 12)
    for p in (a, b): bx(p + n * .004, (.05, .05, .008), 'Aluminium', np.stack([d, np.cross(n, d), n], 1)); bolt_at([p + d * .016 + n * .008, p - d * .016 + n * .008], n, .003)
def heat_pipes(c, u, v, w, h, k=5, mat='Aluminium'):
    c, u, v = np.asarray(c, float), unit(u), unit(v); n = np.cross(u, v)
    for i in range(k): y = ((i + .5) / k - .5) * h; tb([c + u * -w / 2 + v * y, c + u * w * .5 + v * y], .008, mat, 10); bx(c + v * y - n * .004, (w, .030, .004), mat, np.stack([u, v, n], 1), .0008)
def _sub(prof, t0, t1, m):                              # piece of a profile, its corners kept
    prof = np.asarray(prof, float); s = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(prof, axis=0).T))]); t = np.linspace(t0, t1, m) * s[-1]; t = np.unique(np.round(np.concatenate([t, s[(s > t[0] + 1e-6) & (s < t[-1] - 1e-6)]]), 6)); return np.stack([np.interp(t, s, prof[:, 0]), np.interp(t, s, prof[:, 1])], 1)
def shell(card, prof, mat='Gold MLI', ex=.5, ez=0., n=4, a0=pi / 4, seg=(2, 3), inner='Black paint', rings=(), vanes=(), amp=.010, size=.2, th=.035, stringers=4, up=None, names=None, buttons=2, res=44, skip=None, o=(0, 0, 0), flange=True):
    """round hull made of n opening sectors: honeycomb wall, crumpled blankets outside, ring frames, stringers and light baffles inside.
    prof = outer profile [(radius, z)...] from bottom to top; skip(angle, z) -> True leaves the blanket out there"""
    prof = np.asarray(prof, float); o = np.asarray(o, float); g = .004 / prof[:, 0].max()
    for i in range(n):
        A, B = a0 + i * 2 * pi / n + g, a0 + (i + 1) * 2 * pi / n - g; mid = (A + B) / 2; part(card, (names[i] if names else f'{card}_{i + 1}'), (ex * math.cos(mid), ex * math.sin(mid), ez))
        out = _sub(prof, 0, 1, max(2, len(prof) * 3)); inn = out - np.array([th, 0]); lt(o, (0, 0, 1), list(map(tuple, out)) + list(map(tuple, inn[::-1])), 'Honeycomb', 128, A, B, up=(0, 1, 0) if up is None else up, closed=True)
        grid(around(inn - np.array([.006, 0]), A, B, max(8, int(96 / n)), 30, o=o), inner, flip=True)
        for j in range(seg[0]):
            for k in range(seg[1]):
                a, b = A + (B - A) * j / seg[0], A + (B - A) * (j + 1) / seg[0]; t0, t1 = k / seg[1], (k + 1) / seg[1]; pr = _sub(prof, t0, t1, 24)
                if skip and skip((a + b) / 2, pr[:, 1].mean()): continue
                blanket(around(pr, a + g, b - g, res, res, o=o), mat, amp, size, buttons=buttons)
        for z in rings:
            r = np.interp(z, prof[:, 1], prof[:, 0]) - th; lt(o + (0, 0, z), (0, 0, 1), [(r, -.022), (r, .022), (r - .004, .022), (r - .004, .003), (r - .040, .003), (r - .040, .012), (r - .044, .012), (r - .044, -.012), (r - .040, -.012), (r - .040, -.003), (r - .004, -.003), (r - .004, -.022)][::-1], 'Black anodised' if 'Black' in inner else 'Alodine', 128, A, B, closed=True)
            k = np.linspace(A, B, 14)[1:-1]; bolt_at(np.stack([(r - .022) * np.cos(k), (r - .022) * np.sin(k), 0 * k + z + .003], 1) + o, (0, 0, 1), .003)
        for z, dep in vanes:
            r = np.interp(z, prof[:, 1], prof[:, 0]) - th; lt(o + (0, 0, z), (0, 0, 1), [(r, -.003), (r, .004), (r - dep, dep * .45 + .001), (r - dep, dep * .45), (r - .01, -.003)][::-1], inner, 128, A, B, closed=True)
        for k in range(stringers):
            t = A + (B - A) * (k + .5) / stringers; pr = _sub(prof, .02, .98, 12); R_ = pr[:, 0] - th - .012; P = np.stack([R_ * math.cos(t), R_ * math.sin(t), pr[:, 1]], 1) + o; s = np.array([-math.sin(t), math.cos(t), 0]) * .012; q = np.array([math.cos(t), math.sin(t), 0]) * .011; grid(np.stack([P + s + q, P + s - q, P - s - q, P - s + q], 1), 'Black anodised' if 'Black' in inner else 'Alodine', closev=True)
        if flange:
            for z, r in ((prof[0, 1], prof[0, 0]), (prof[-1, 1], prof[-1, 0])): lt(o + (0, 0, z), (0, 0, 1), [(r - th - .01, -.010), (r + .016, -.010), (r + .016, .010), (r - th - .01, .010)], 'Aluminium', 128, A, B, closed=True); k = np.linspace(A, B, 16)[1:-1]; bolt_at(np.stack([(r + .006) * np.cos(k), (r + .006) * np.sin(k), 0 * k + z + .010], 1) + o, (0, 0, 1), .0036)
def face_frame(i, sides, ap, phase=0.):
    """outward normal, horizontal and vertical direction and centre of side i of a prism (ap = distance axis - side)"""
    a = phase + i * 2 * pi / sides; n = np.array([math.cos(a), math.sin(a), 0]); return n, np.array([-math.sin(a), math.cos(a), 0]), np.array([0, 0, 1.]), n * ap, 2 * ap * math.tan(pi / sides)
def bus(card, sides, ap, z0, z1, ex=.6, ez=0., phase=0., skins=('Gold MLI',), decks=True, th=.028, equip=None, names=None, amp=.012, th_deck=.03, hole=0., post='Alodine', pipes=True, deck_mats=('Gold MLI', 'Honeycomb'), deck_ex=(.0, .0), res=56):
    """spacecraft body: honeycomb side panels that open one by one (skins: outside of every side - blanket, 'OSR radiator' or paint), corner posts, decks.
    equip(i, n, u, w, centre, width, height) adds things to side i"""
    h = z1 - z0; zc = (z0 + z1) / 2; circ = ap / math.cos(pi / sides)
    for i in range(sides):
        n, u, w, c, W = face_frame(i, sides, ap, phase); c = c + np.array([0, 0, zc]); part(card, names[i] if names else f'{card}_{i + 1}', tuple(n * ex + np.array([0, 0, ez]))); skin = skins[i % len(skins)]
        slab(rect(W * .985, h * .985), c - n * th / 2, u, w, th, 'Honeycomb', b=.002); bolt_rect(c + n * .001, u, w, W * .95, h * .95, max(4, int(W / .14)), max(4, int(h / .14)), .0038)
        if skin == 'OSR radiator':
            blanket(flat(c + n * .002, u, w, W * .97, h * .97, res, res), next((q for q in skins if q != 'OSR radiator'), 'Gold MLI'), amp * .6, .16); bx(c + n * .016, (W * .72, h * .70, .010), 'Aluminium', np.stack([u, w, n], 1)); G = flat(c + n * .0225, u, w, W * .70, h * .68, 2, 2); grid(G, 'OSR radiator'); bolt_rect(c + n * .021, u, w, W * .71, h * .69, 8, 6, .003)
        elif 'MLI' in skin or 'Kapton' in skin or 'Teflon' in skin: blanket(flat(c + n * .003, u, w, W * .97, h * .97, res, res), skin, amp, .2, buttons=2)
        else: grid(flat(c + n * .001, u, w, W * .96, h * .96, 2, 2), skin)
        if pipes: heat_pipes(c - n * (th + .010), -u, w, W * .8, h * .75, 4)
        k = [-W * .42, -W * .30, W * .10, W * .40]; wires([c - n * (th + .030) + u * k[0] - w * h * .4, c - n * (th + .034) + u * k[1] - w * h * .05, c - n * (th + .034) + u * k[2] + w * h * .02, c - n * (th + .030) + u * k[3] + w * h * .38], .009, 6)
        a = phase + (i + .5) * 2 * pi / sides; q = np.array([math.cos(a), math.sin(a), 0]); p = q * (circ - .035); tb([p + (0, 0, z0 + .01), p + (0, 0, z1 - .01)], .016, post, 10)
        for z in np.linspace(z0 + .08, z1 - .08, 5): bx(p - q * .01 + (0, 0, z), (.05, .06, .03), post, rotz(a), .002)
        if equip: equip(i, n, u, w, c, W, h)
    if decks:
        O = ngon(circ * .985, sides, phase + pi / sides); H = [circle(hole, 40)] if hole else []
        for nm, z, s, e in (('top', z1, 1, deck_ex[0]), ('bottom', z0, -1, deck_ex[1])):
            part(card, f'{card}_deck_{nm}', (0, 0, ez + e)); slab(O, (0, 0, z), (1, 0, 0), (0, 1, 0), th_deck, 'Honeycomb', holes=H, b=.002)
            t = np.linspace(.12, .93, 5) if not hole else np.linspace(hole / ap + .12, .93, 4)
            for r in t: bolt_circle((0, 0, z + s * th_deck / 2), (0, 0, s), ap * r, int(10 + 30 * r), .0034)
            if deck_mats[0]:
                for i in range(sides):                                # wedge-shaped blankets outside
                    n, u, w, c, W = face_frame(i, sides, ap * .97, phase); r0 = (hole + .03 if hole else .05) / ap; rr = np.linspace(r0, 1, 40); t2 = np.linspace(-1, 1, 40); P = np.stack([c * r + u * (W / 2 * .985 * r * t2[:, None]) for r in rr], 0) + np.array([0, 0, z + s * (th_deck / 2 + .002)]); blanket(P, deck_mats[0], amp * .8, .2, flip=s < 0)
def avionics(z, r, mats=('Box alodine',), wheel_r=.15, ex=.45, ez=0., phase=0., cards=('Reaction_Wheels', 'Computer_and_Power', 'Star_Trackers'), trk=None, trk_ex=.7, wheels=4, up=0., deck=True, boxes=True):
    """inside of a bus: tilted reaction wheels, flight computer, power unit, battery with cable bundles between them. z = floor, r = radius of the equipment ring"""
    ends = []
    for i in range(wheels):
        a = phase + i * 2 * pi / wheels; q = np.array([math.cos(a), math.sin(a), 0]); d = unit(q * .75 + np.array([0, 0, .66])); part(cards[0], f'Reaction_Wheel_{i + 1}', tuple(q * ex * .9 + np.array([0, 0, ez]))); c = q * r * .56 + np.array([0, 0, z + wheel_r * 1.35]); wheel(c, d, wheel_r, up=np.cross(d, (0, 0, 1))); ends.append(c)
        lt((*(q * r * .56)[:2], z + .004), (0, 0, 1), [(0, 0), (wheel_r * 1.25, 0), (wheel_r * 1.25, .006), (0, .006)], 'Honeycomb', 40)
        for k in range(3): p = c + basis(d, np.cross(d, (0, 0, 1))) @ polar(wheel_r * 1.05, k * 2.09 + .4) - d * wheel_r * .5; strut(p, np.array([p[0] * 1.04, p[1] * 1.04, z + .010]), .011, 'Titanium', 'Titanium', 12, False)
        wires([c - q * wheel_r * .9 - d * .05, c * .55 + np.array([0, 0, z * .45 + .02]), np.array([*(q * r * .16)[:2], z + .03])], .007, 4)
    if cards[1]:
        for j, (nm, off) in enumerate((('Flight_Computer', .5), ('Power_Unit', 1.5), ('Battery_Pack', 2.5))):
            a = phase + off * 2 * pi / wheels; q = np.array([math.cos(a), math.sin(a), 0]); part(cards[1], nm, tuple(q * ex + np.array([0, 0, ez]))); Rz = rotz(a - pi / 2); k = min(1.25, r * .9); c = q * r * .66 + np.array([0, 0, z + .14 * k])
            if j == 0: computer(c, (.34 * k, .26 * k, .24 * k), Rz @ rotz(pi))
            elif j == 1: power_unit(c, (.34 * k, .25 * k, .21 * k), Rz @ rotz(pi))
            else: battery(c, (.38 * k, .25 * k, .18 * k), Rz)
            wires([c - q * .16 * k, q * r * .36 + np.array([0, 0, z + .05]), polar(r * .15, a + .3, z + .035), polar(r * .2, a + 1.2, z + .03)], .010, 6)
        a = phase + 3.5 * 2 * pi / wheels; q = np.array([math.cos(a), math.sin(a), 0]); part(cards[1], 'Power_Unit'); ebox(q * r * .66 + np.array([0, 0, z + .07]), (.26, .19, .11), 'Box grey', rotz(a - pi / 2) @ rotz(pi), 3, False); ebox(q * r * .66 + np.array([0, 0, z + .20]), (.22, .17, .09), 'Box alodine', rotz(a - pi / 2) @ rotz(pi), 2, False)
    if trk:
        for i, (c, d) in enumerate(trk): part(cards[2], f'Star_Tracker_{i + 1}', tuple(unit(np.array(d, float)) * trk_ex)); tracker(c, d)

def size_of(slug): return json.load(open(os.path.dirname(os.path.abspath(__file__)) + '/sizes.json'))[slug]
def lineup(P0, P1, w, h, mat, up=(0, 0, 1)):
    """flat blade between two points (spider vane), w thick, h wide along the direction up"""
    P0, P1, up = np.asarray(P0, float), np.asarray(P1, float), unit(up); t = unit(P1 - P0); s = np.cross(up, t); s = unit(s); e = np.cross(t, s); G = np.stack([np.stack([p + s * w / 2 + e * h / 2, p - s * w / 2 + e * h / 2, p - s * w / 2 - e * h / 2, p + s * w / 2 - e * h / 2]) for p in np.linspace(P0, P1, 5)]); grid(G, mat, closev=True); poly(G[0], mat); poly(G[-1][::-1], mat)
def secondary(c, r, F, mat='Mirror', body='SiC', act=True):
    """convex secondary mirror looking down, on six actuators"""
    c = np.asarray(c, float); X = np.linspace(0, r, 20); lt(c, (0, 0, -1), [(x, -x * x / 2 / F) for x in X[::-1]], mat, 72); zr = r * r / 2 / F; lt(c, (0, 0, 1), [(r, zr), (r + .004, zr + .004), (r + .004, zr + r * .22), (r * .8, zr + r * .30), (r * .3, zr + r * .34), (0, zr + r * .34)], body, 72)
    for k in range(9): a = k * 2 * pi / 9; bx(c + polar(r * .6, a, zr + r * .33), (r * .7, .004, r * .10), body, rotz(a), .001)
    if act:
        z0, z1 = zr + r * .30, zr + r * .85
        for k in range(3):
            for s in (-1, 1): a = k * 2 * pi / 3; p, q = c + polar(r * .78, a + s * .10, z0), c + polar(r * .95, a + s * .75, z1); cy(p, p + (q - p) * .55, r * .055, 'Titanium', 18); cy(p + (q - p) * .5, q, r * .035, 'Steel', 14); ring(p + (q - p) * .55, q - p, r * .055, r * .008, 'Alodine', 24)
        lt(c + (0, 0, z1), (0, 0, 1), [(r * .45, 0), (r * 1.12, 0), (r * 1.12, r * .06), (r * .45, r * .06)], body, 72, closed=True); bolt_circle(c + (0, 0, z1 + r * .06), (0, 0, 1), r * 1.02, 18, .0034)
        ebox(c + np.array([0, 0, z1 + r * .22]), (r * .8, r * .6, r * .28), 'Box black', None, 2, False)
    return c[2] + zr + r * .85

# ================================================================ import of NASA meshes
def nasa(path, keep=None):
    """returns [(name, material, V, F)] of a GLB in Blender axes"""
    bpy.ops.import_scene.gltf(filepath=path); out = []
    for o in list(bpy.data.objects):
        if o.type == 'MESH':
            me = o.data; me.calc_loop_triangles(); V = np.empty(len(me.vertices) * 3); me.vertices.foreach_get('co', V); V = V.reshape(-1, 3); M = np.array(o.matrix_world); V = V @ M[:3, :3].T + M[:3, 3]; F = np.empty(len(me.loop_triangles) * 3, np.int64); me.loop_triangles.foreach_get('vertices', F); F = F.reshape(-1, 3); mi = np.empty(len(F), np.int64); me.loop_triangles.foreach_get('material_index', mi)
            if np.linalg.det(M[:3, :3]) < 0: F = F[:, ::-1]
            for k in np.unique(mi): out.append((o.name, me.materials[k].name if me.materials and me.materials[k] else '', V, F[mi == k]))
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)
    return out
def weld(V, F, tol=1e-5):
    q = np.round(V / tol).astype(np.int64); _, i, inv = np.unique(q, axis=0, return_index=True, return_inverse=True); F = inv.reshape(-1)[F]; ok = (F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 0] != F[:, 2]); return V[i], F[ok]
def shells(V, F):
    """connected pieces: label per triangle, and boxes per label"""
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
    n = len(V); e = np.concatenate([F[:, [0, 1]], F[:, [1, 2]]]); _, l = connected_components(coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (n, n)), False); t = l[F[:, 0]]; u, t = np.unique(t, return_inverse=True); C = V[F]; lo = np.full((len(u), 3), 9e9); hi = -lo; np.minimum.at(lo, t, C.min(1)); np.maximum.at(hi, t, C.max(1)); return t, lo, hi
def put(V, F, mat):
    if len(F): u, i = np.unique(F, return_inverse=True); emit(V[u], i.reshape(F.shape), mat)

CUSTOM = {}                                                # (node, material, number of the piece) -> normals per polygon corner of imported bodywork
def emit_n(v, f, n, mat, uv=None): emit(v, f, mat, uv); CUSTOM[CUR, mat, len(BUF[CUR][mat]) - 1] = np.asarray(n, np.float32)
# ================================================================ finish
def _mesh(name, L, parent):
    V, loops, counts, uvs, mi, nn = [], [], [], [], [], []; base = 0; mats = list(L)
    for k, m in enumerate(mats):
        for q, (v, f, uv) in enumerate(L[m]): nn.append(CUSTOM.get((name, m, q), np.zeros((f.size, 3), np.float32)).reshape(-1, 3)); V.append(v); loops.append((f + base).ravel()); counts.append(np.full(len(f), f.shape[1])); uvs.append(uv.reshape(-1, 2)); mi.append(np.full(len(f), k)); base += len(v)
    V, loops, counts, uvs, mi = map(np.concatenate, (V, loops, counts, uvs, mi)); me = bpy.data.meshes.new(name); me.vertices.add(len(V)); me.vertices.foreach_set('co', V.ravel()); me.loops.add(len(loops)); me.loops.foreach_set('vertex_index', loops.astype(np.int32)); me.polygons.add(len(counts)); me.polygons.foreach_set('loop_start', np.concatenate([[0], np.cumsum(counts)[:-1]]).astype(np.int32)); me.polygons.foreach_set('material_index', mi.astype(np.int32))
    for m in mats: me.materials.append(MAT[m])
    me.uv_layers.new(name='UVMap').data.foreach_set('uv', uvs.astype(np.float32).ravel()); me.validate(); me.update(calc_edges=True); me.polygons.foreach_set('use_smooth', np.ones(len(me.polygons), bool)); me.set_sharp_from_angle(angle=deg(33))
    nn = np.concatenate(nn); own = nn.any()
    if own and len(nn) == len(me.loops): me.normals_split_custom_set(nn.tolist())
    elif own: print('!! normals lost', name, len(nn), len(me.loops))
    o = bpy.data.objects.new(name, me); o['own'] = int(own); bpy.context.collection.objects.link(o); o.parent = parent; return o
def _split_long(o, L):
    import bmesh
    bm = bmesh.new(); bm.from_mesh(o.data)
    for _ in range(5):
        e = [x for x in bm.edges if x.calc_length() > L]
        if not e: break
        bmesh.ops.subdivide_edges(bm, edges=e, cuts=1, use_grid_fill=True)
    bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 4]); bm.to_mesh(o.data); bm.free()
def save(size, orbit=None, extra=(), ao=24, cut=None):
    """size = largest side of the finished model (as in the light version). Writes OUT and OUT.json (cards -> nodes and their ways)"""
    root = bpy.data.objects.new('Model', None); bpy.context.collection.objects.link(root); obs = []
    for card, node, ex in NODES:
        if BUF.get(node): obs.append(_mesh(node, BUF[node], root))
    lo = np.min([np.min([v.min(0) for L in BUF[n].values() for v, _, _ in L], 0) for _, n, _ in NODES if BUF.get(n)], 0); hi = np.max([np.max([v.max(0) for L in BUF[n].values() for v, _, _ in L], 0) for _, n, _ in NODES if BUF.get(n)], 0); big = max(hi - lo); k = size / big
    print('real size, m', np.round(hi - lo, 2), 'scale', round(k, 4)); L = cut or big / 26
    for o in obs:
        if not o['own']: _split_long(o, L)
        del o['own']
    tris = 0
    for o in obs: o.data.calc_loop_triangles(); tris += len(o.data.loop_triangles)
    print('triangles', tris, 'nodes', len(obs), 'materials', len({m for n in BUF.values() for m in n}))
    if ao and not FAST:
        sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = ao; w = bpy.data.worlds.new('w'); sc.world = w; w.light_settings.distance = big * .12
        sc.render.bake.target = 'VERTEX_COLORS'
        D = []                                             # one joined copy is baked twice: assembled, and with the nodes far apart (own shadows only)
        for o in obs:
            me = o.data; V = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', V); L_ = np.empty(len(me.loops), np.int32); me.loops.foreach_get('vertex_index', L_); S_ = np.empty(len(me.polygons), np.int32); me.polygons.foreach_get('loop_start', S_)
            if SEE:                                        # lamps and windows: only what is behind the glass gets shade, from solid parts
                mi = np.empty(len(me.polygons), np.int32); me.polygons.foreach_get('material_index', mi); keep = ~np.isin(mi, [i for i, m in enumerate(me.materials) if m.name in SEE]); cnt = np.diff(np.append(S_, len(L_))); L_ = L_[np.repeat(keep, cnt)]; S_ = np.concatenate([[0], np.cumsum(cnt[keep])[:-1]]).astype(np.int32) if keep.any() else S_[:0]
            D.append((V.reshape(-1, 3), L_, S_))
        def bake(offset):
            nv = np.cumsum([0] + [len(d[0]) for d in D]); nl = np.cumsum([0] + [len(d[1]) for d in D]); V = np.concatenate([d[0] + offset(i) for i, d in enumerate(D)]); L_ = np.concatenate([d[1] + nv[i] for i, d in enumerate(D)]); S_ = np.concatenate([d[2] + nl[i] for i, d in enumerate(D)])
            me = bpy.data.meshes.new('all'); me.vertices.add(len(V)); me.vertices.foreach_set('co', V.astype(np.float32).ravel()); me.loops.add(len(L_)); me.loops.foreach_set('vertex_index', L_.astype(np.int32)); me.polygons.add(len(S_)); me.polygons.foreach_set('loop_start', S_.astype(np.int32)); me.update(calc_edges=True); me.materials.append(bpy.data.materials.new('m')); me.color_attributes.new('AO', 'FLOAT_COLOR', 'POINT'); me.color_attributes.active_color_index = 0
            t = bpy.data.objects.new('all', me); bpy.context.collection.objects.link(t); [setattr(q, 'hide_render', q is not t) for q in bpy.data.objects]; bpy.ops.object.select_all(action='DESELECT'); t.select_set(True); bpy.context.view_layer.objects.active = t; bpy.ops.object.bake(type='AO'); r = np.empty(len(V) * 4, np.float32); me.color_attributes['AO'].data.foreach_get('color', r); bpy.data.objects.remove(t); r = r.reshape(-1, 4)[:, 0]; return [r[nv[i]:nv[i + 1]] for i in range(len(D))]
        G_ = int(math.ceil(len(D) ** (1 / 3))); far = big * 1.4; OWN = bake(lambda i: np.array([i % G_, i // G_ % G_, i // G_ // G_]) * far); FULL = bake(lambda i: np.zeros(3))
        def calm(o, a):                                    # no black specks under bolts, soft transitions
            e = np.empty(len(o.data.edges) * 2, np.int32); o.data.edges.foreach_get('vertices', e); e = e.reshape(-1, 2); n = np.zeros(len(a)); np.add.at(n, e.ravel(), 1); n = np.maximum(n, 1)
            for k in range(4): m = np.zeros(len(a)); np.add.at(m, e[:, 0], a[e[:, 1]]); np.add.at(m, e[:, 1], a[e[:, 0]]); m /= n; a = np.maximum(a, m * .92) if k < 2 else a * .5 + m * .5
            return np.clip(a, 0, 1)
        for o, own, full, d in zip(obs, OWN, FULL, D):
            if SEE: free = np.ones(len(own), bool); free[d[1]] = False; own[free] = full[free] = 1.
            v = calm(o, own * .6 + full * .4) * .8 + .2; c = np.ones((len(v), 4), np.float32); c[:, :3] = v[:, None]; o.data.color_attributes.new('AO', 'BYTE_COLOR', 'POINT'); o.data.color_attributes.active_color_index = 0; o.data.color_attributes['AO'].data.foreach_set('color', c.ravel())
    c = (lo + hi) / 2; root.scale = (k, k, k); root.location = Vector(-c * k); bpy.context.view_layer.update(); G = lambda e: [round(e[0] * k, 4), round(e[2] * k, 4), round(-e[1] * k, 4)]
    for o in bpy.data.objects: o.hide_render = False
    kw = dict(filepath=os.path.abspath(OUT), export_format='GLB', export_yup=True, export_apply=False, export_image_format='JPEG', export_jpeg_quality=95, export_vertex_color='ACTIVE' if ao and not FAST else 'NONE', export_all_vertex_colors=False, export_active_vertex_color_when_no_material=True)
    bpy.ops.export_scene.gltf(**kw)
    nodes = {}
    for card, node, ex in NODES: nodes.setdefault(card, {})[node] = G(ex)
    json.dump({k2: v for k2, v in dict(orbit=orbit, nodes=nodes, parts=list(extra)).items() if v}, open(OUT + '.json', 'w'), ensure_ascii=False); print('wrote', OUT, round(os.path.getsize(OUT) / 1048576, 1), 'MB')
