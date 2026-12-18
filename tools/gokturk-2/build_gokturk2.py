"""Göktürk-2 (TÜBİTAK UZAY + TUSAŞ, launched 18 Dec 2012) — detailed procedural model.

Reconstruction from public references: eoPortal mission page, TÜBİTAK UZAY 12th-year poster render,
TUSAŞ scale model at IDEF 2015 (Wikimedia Commons, TaiIDEF2015 photos).

  * Hexagonal minisatellite body (~1.1 m across flats, ~1.2 m tall), amber aluminised-Kapton MLI,
    launch adapter ring on the zenith deck, telescope aperture on the nadir deck.
  * Three deployable-but-fixed GaAs solar panels (SpaceTech GmbH Immenstaad) on three alternate
    faces; each panel = 4 arrays x 3 strings x 20 Azur 3G28 triple-junction cells.
  * EOS-C pushbroom telescope: 492 mm aperture, 985 mm long; Cassegrain-type layout with spider-held
    secondary mirror, PAN (2.5 m) / MS (10 m) focal plane.
  * Kuzgun experimental SWIR camera (800-1700 nm), 2 star trackers, X-band downlink antenna
    (>100 Mbit/s), 3 S-band TT&C antennas.
  * Inside: 34.8 Ah Li-ion battery block, 3 battery charge regulator modules, PCDM, pyro driver and
    separation switch modules, flight computer, 8 + 32 GB mass memory, image compression unit, X-band
    transmitter, S-band transceivers, 4 reaction wheels, 3 magnetorquers, gyro unit.

Units metres, Blender Z-up (nadir = -Z), glTF Y-up after export. Educational model, not CAD.

blender -b --factory-startup --python build_gokturk2.py -- --out gokturk-2.glb
"""
import math
from pathlib import Path
MODEL_NAME = 'Gokturk-2'
MODEL_SOURCE = ('AlbaSpace procedural reconstruction, 2026-12; references: eoPortal Gokturk-2, '
                'TÜBİTAK UZAY imagery, TUSAŞ IDEF 2015 model')
KIT = Path(__file__).resolve().parents[1] / 'satellites' / 'satkit.py'
exec(compile(KIT.read_text(), str(KIT), 'exec'))


# ============================================================== extra textures / materials
def tex_amber_mli():
    """Amber aluminised Kapton: copper-orange foil with folds and a slightly brown cast."""
    n = TEX; h = .6 * crinkle(n, 31) + .4 * crinkle(n, 37)
    tone = smooth_noise(n, 3, 3, 41)
    base = np.array([.74, .40, .07]); hi = np.array([.92, .60, .20]); dark = np.array([.30, .13, .02])
    k = h[..., None]
    col = base * (.55 + .5 * k) * (1 - .18 * tone[..., None]) + hi * .22 * k ** 4 + dark * .3 * (1 - k)
    return img('Amber MLI_color', col), img('Amber MLI_normal', height_to_normal(h, 12), True)


def tex_flag():
    """Turkish flag (proportions per Türk Bayrağı Kanunu: G = width)."""
    w, hgt = 768, 512
    yy, xx = np.mgrid[:hgt, :w].astype(np.float32)
    G = float(hgt)
    c = np.zeros((hgt, w, 3), np.float32); c[:] = (.80, .04, .09)
    cy = G / 2
    # outer crescent circle: centre G/2 from hoist, diameter G/2; inner: offset 1/16 G, diameter .4 G
    d1 = np.hypot(xx - G / 2, yy - cy) < G / 4
    d2 = np.hypot(xx - (G / 2 + G / 16), yy - cy) < G * .2
    c[d1 & ~d2] = (1, 1, 1)
    # star: circumscribed circle .25 G diameter, centre at .82 G from the hoist, one point toward the hoist
    sx, R1 = G * .8208, G * .125
    R2 = R1 * math.sin(math.radians(18)) / math.sin(math.radians(126))
    th = (np.arctan2(yy - cy, xx - sx) - math.pi) % math.radians(72)
    th = np.minimum(th, math.radians(72) - th)                 # 0 at a tip, 36 deg at a notch
    x2, y2 = R2 * math.cos(math.radians(36)), R2 * math.sin(math.radians(36))
    rb = (R1 * y2) / (y2 * np.cos(th) - (x2 - R1) * np.sin(th))
    c[np.hypot(xx - sx, yy - cy) < rb] = (1, 1, 1)
    return img('Turkish flag', c)


def tex_cells_g2():
    """6 x 10 Azur 3G28 cells per tile (one array), dark blue with silver interconnects."""
    n = TEX; c = np.zeros((n, n, 3)); cols, rows = 6, 10
    cw, ch = n / cols, n / rows
    r = np.random.default_rng(5)
    for i in range(rows):
        for j in range(cols):
            y0, y1, x0, x1 = int(i * ch) + 4, int((i + 1) * ch) - 4, int(j * cw) + 3, int((j + 1) * cw) - 3
            t = r.normal(0, .008)
            c[y0:y1, x0:x1] = (.04 + t, .055 + t, .16 + 2 * t)
            for k in range(1, 18):
                yy = y0 + int((y1 - y0) * k / 18); c[yy, x0:x1] = (.10, .12, .20)
            c[y0:y0 + 3, x0:x1] = (.62, .63, .66)                 # front bus bar
            c[y1 - 9:y1 - 4, x0 + 6:x0 + 14] = (.70, .55, .25)     # interconnects
            c[y1 - 9:y1 - 4, x1 - 14:x1 - 6] = (.70, .55, .25)
            # cropped cell corners (cover glass)
            for (yy, xx) in ((y0, x0), (y0, x1 - 7), (y1 - 7, x0), (y1 - 7, x1 - 7)):
                c[yy:yy + 7, xx:xx + 7] = (.55, .55, .57)
    c[np.all(c == 0, axis=2)] = (.55, .2, .12)                  # Kapton substrate between cells
    return img('G2 cells_color', c)


def tex_mt_coil():
    """Magnetorquer winding: tight copper turns."""
    n = TEX // 4; yy, xx = np.mgrid[:n, :n]
    v = .75 + .25 * np.sin(xx * 1.6) ** 2
    c = np.array([.72, .36, .16])[None, None] * v[..., None]
    return img('Coil_color', c)


_am, _an = tex_amber_mli()
principled('Amber MLI (aluminised Kapton)', metal=1.0, rough=.44, tex=_am, normal=_an)
principled('Turkish flag', metal=0, rough=.6, tex=tex_flag())
principled('GaAs cells (Azur 3G28)', metal=.5, rough=.22, tex=tex_cells_g2())
principled('Panel edge Kapton (red)', (.42, .07, .04), .35, .45)
principled('Panel back (black CFRP)', (.035, .035, .04), .25, .55, tex=MAT['CFRP substrate'].node_tree.nodes['Image Texture'].image)
principled('Machined aluminium', (.80, .81, .83), 1.0, .28, tex=tex_brushed((.80, .81, .83), 21, .05))
principled('Baffle black (Z306)', (.012, .012, .014), 0, .85)
principled('Copper coil', metal=1, rough=.35, tex=tex_mt_coil())
principled('Li-ion cell (blue sleeve)', (.07, .16, .42), .1, .35)
principled('Nylon button', (.9, .89, .84), 0, .55)
principled('Sun sensor glass', (.05, .08, .12), .8, .05)
principled('Kapton heater amber', (.75, .40, .06), .2, .35)
principled('Silver tape', (.82, .83, .85), 1.0, .25)

A_FL = .55                       # apothem (half of 1.10 m across flats)
R_C = A_FL / math.cos(math.radians(30))   # corner radius
H = 1.20                         # body height (bottom deck z=0 .. top deck z=H)
Z_SHELF = .56
PHI = [k * 60 for k in range(6)]          # face normal angles (deg); corners at 30 + 60k


def nvec(deg): return Vector((math.cos(math.radians(deg)), math.sin(math.radians(deg)), 0))
def tvec(deg): return Vector((-math.sin(math.radians(deg)), math.cos(math.radians(deg)), 0))
def rz(deg): return Matrix.Rotation(math.radians(deg), 3, 'Z')
Z = Vector((0, 0, 1))


def hexplate(name, z0, z1, a, r_in, material, n=48, uv_scale=1.0):
    """Hexagonal plate (apothem a) from z0 to z1 with optional central round hole r_in."""
    bm = bmesh.new()
    def ring(rfun, z):
        out = []
        for i in range(n):
            th = 2 * math.pi * i / n
            out.append(bm.verts.new((rfun(th) * math.cos(th), rfun(th) * math.sin(th), z)))
        return out
    def hexr(th):
        d = math.degrees(th); ph = round(d / 60) * 60
        return a / math.cos(math.radians(d - ph))
    o0, o1 = ring(hexr, z0), ring(hexr, z1)
    for i in range(n):
        j = (i + 1) % n
        bm.faces.new((o0[i], o0[j], o1[j], o1[i]))
    if r_in > 0:
        i0, i1 = ring(lambda t: r_in, z0), ring(lambda t: r_in, z1)
        for i in range(n):
            j = (i + 1) % n
            bm.faces.new((o1[i], o1[j], i1[j], i1[i]))
            bm.faces.new((i0[i], i0[j], o0[j], o0[i]))
            bm.faces.new((i1[i], i1[j], i0[j], i0[i]))
    else:
        bm.faces.new(o1); bm.faces.new(o0[::-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return finish(name, bm, material, uv_scale=uv_scale)


def avionics(name, c, s, deg, material='Avionics box (alodine)', conns=2, feet=True):
    """Equipment box on the inner face of wall `deg`: c is (radial distance of box back, tangential, z)."""
    r_back, u, z = c
    n_, t_ = nvec(deg), tvec(deg)
    centre = n_ * (r_back - s[0] / 2) + t_ * u + Z * z
    ob = box(name, centre, s, material, rot=rz(deg), bevel=.004)
    # front face (towards the axis): connectors and a ground stud
    front = centre - n_ * (s[0] / 2)
    for i in range(conns):
        p = front + t_ * (-s[1] / 3 + i * (2 * s[1] / 3) / max(conns - 1, 1)) + Z * (s[2] * .18)
        box('Connector', p - n_ * .012, (.024, .05, .02), 'Avionics box (black)', rot=rz(deg), bevel=.002)
        cyl('Connector backshell', p - n_ * .024, p - n_ * .05, .009, 'Machined aluminium', 12)
    if feet:   # mounting feet with bolts against the wall
        for sgn in (-1, 1):
            f = centre + n_ * (s[0] / 2 - .006) + t_ * sgn * (s[1] / 2 + .012)
            box('Mounting foot', f + Z * (-s[2] / 2 + .01), (.012, .024, .02), 'Machined aluminium', rot=rz(deg))
            cyl('Bolt head', f + Z * (-s[2] / 2 + .02), f + Z * (-s[2] / 2 + .026), .005, 'Titanium', 8)
    return centre


def harness(pts, r=.007):
    tube('Harness bundle', pts, r, 'White paint', 8)


# ============================================================== structure (stays put)
GROUP = group('Body_Structure')
hexplate('Bottom deck (honeycomb)', -.02, 0, A_FL - .004, .30, 'Honeycomb panel', 48, 2)
hexplate('Equipment shelf (honeycomb)', Z_SHELF - .012, Z_SHELF + .012, A_FL - .03, .31, 'Honeycomb panel', 48, 2)
for k in range(6):
    d = 30 + 60 * k; p = nvec(d) * (R_C - .028)
    box('Corner longeron', p + Z * (H / 2), (.03, .03, H + .02), 'Machined aluminium', rot=rz(d), bevel=.003)
    tube('Corner MLI tape', [nvec(d) * (R_C - .006) + Z * z for z in (-.02, H * .5, H + .02)], .011, 'Amber MLI (aluminised Kapton)', 10)
    for z in (.12, Z_SHELF, H - .12):        # shelf / deck brackets
        box('Gusset', p - nvec(d) * .03 + Z * z, (.05, .05, .006), 'Machined aluminium', rot=rz(d))
# nadir-deck MLI (black, with the telescope opening)
hexplate('Nadir deck MLI', -.034, -.022, A_FL + .012, .305, 'Black Kapton MLI', 48, 2)
# internal harness trunks along the corners, branching to the shelf
for k in range(6):
    d = 30 + 60 * k; b = nvec(d) * (R_C - .06)
    harness([b + Z * .03, b + Z * .3, b + Z * (Z_SHELF - .03), b * .92 + Z * (Z_SHELF + .03), b * .92 + Z * (H - .1)], .008)
    tube('Harness branch', [b + Z * (Z_SHELF - .03), b * .8 + Z * (Z_SHELF - .02), b * .7 + Z * (Z_SHELF - .02)], .005, 'Copper harness', 8)
# MLI corner fasteners on the nadir deck
for k in range(24):
    th = k * 15; r = .42
    cyl('Nylon button', Vector((r * math.cos(math.radians(th)), r * math.sin(math.radians(th)), -.034)),
        Vector((r * math.cos(math.radians(th)), r * math.sin(math.radians(th)), -.039)), .009, 'Nylon button', 10)


# ============================================================== side panels (three pairs)
def wall(deg, extras):
    n_, t_ = nvec(deg), tvec(deg)
    side = R_C
    box('Side panel (honeycomb)', n_ * (A_FL - .011) + Z * (H / 2), (.02, side - .04, H - .01), 'Honeycomb panel', rot=rz(deg))
    box('Side panel inner skin', n_ * (A_FL - .022) + Z * (H / 2), (.002, side - .05, H - .03), 'Honeycomb panel', rot=rz(deg))
    box('MLI blanket', n_ * (A_FL + .010) + Z * (H / 2), (.012, side - .012, H + .03), 'Amber MLI (aluminised Kapton)',
            rot=rz(deg), crinkle_mm=4.5, subdiv=22)
    # edge tapes top / bottom and the blanket seam
    for z in (-.008, H + .008):
        box('MLI edge tape', n_ * (A_FL + .018) + Z * z, (.004, side - .02, .03), 'Silver tape', rot=rz(deg))
    box('MLI seam tape', n_ * (A_FL + .019) + t_ * (side * .18) + Z * (H / 2), (.004, .024, H - .02), 'Kapton tape amber', rot=rz(deg))
    # nylon tie buttons
    for i in (-1, 0, 1):
        for zz in (.15, H / 2, H - .15):
            p = n_ * (A_FL + .02) + t_ * (i * side * .36) + Z * zz
            cyl('Nylon button', p, p + n_ * .006, .010, 'Nylon button', 10)
    for e in extras: e(deg, n_, t_)


def osr(w, h, z, u=0.):
    def f(deg, n_, t_):
        c = n_ * (A_FL + .026) + t_ * u + Z * z
        plate('OSR radiator', c, t_, Z, w, h, 'OSR radiator', thick=.006, uv01=True)
        box('Radiator frame', c - n_ * .001, (.008, w + .02, .012), 'Silver tape', rot=rz(deg)).location += Z * (h / 2 + .006)
        box('Radiator frame', c - n_ * .001, (.008, w + .02, .012), 'Silver tape', rot=rz(deg)).location -= Z * (h / 2 + .006)
    return f


def sun_sensor(z, u):
    def f(deg, n_, t_):
        c = n_ * (A_FL + .035) + t_ * u + Z * z
        box('Coarse sun sensor', c, (.03, .06, .06), 'Machined aluminium', rot=rz(deg), bevel=.003)
        plate('Sun sensor window', c + n_ * .0155, t_, Z, .034, .034, 'Sun sensor glass')
    return f


def flag(z, u):
    def f(deg, n_, t_):
        c = n_ * (A_FL + .029) + t_ * u + Z * z
        box('Flag placard', c - n_ * .004, (.006, .26, .18), 'White paint', rot=rz(deg), bevel=.002)
        plate('Turkish flag', c, t_, Z, .24, .16, 'Turkish flag', uv01=True)
    return f


def umbilical(z, u):
    def f(deg, n_, t_):
        c = n_ * (A_FL + .03) + t_ * u + Z * z
        box('Umbilical bracket', c, (.03, .14, .09), 'Machined aluminium', rot=rz(deg), bevel=.003)
        for i in (-1, 1):
            p = c + n_ * .016 + t_ * (i * .035)
            cyl('Umbilical connector', p, p + n_ * .03, .018, 'Avionics box (black)', 20)
            cyl('Connector cap', p + n_ * .03, p + n_ * .036, .02, 'Red MLI', 20)
        box('Test port cover', c + Z * .12, (.012, .1, .06), 'Machined aluminium', rot=rz(deg), bevel=.002)
    return f


GROUP = group('Side_Panels_Radiators')          # faces 0 and 60 (avionics bay)
wall(0, [osr(.34, .30, .82), osr(.30, .20, .30, -.05)])
wall(60, [osr(.40, .34, .80), sun_sensor(.42, .2)])
GROUP = group('Side_Panels_Flag')               # faces 120 and 180 (power bay) — front-right after the 180 deg turn
wall(120, [flag(.62, -.02), sun_sensor(.28, .2)])
wall(180, [osr(.30, .26, .78), sun_sensor(.36, -.22)])
GROUP = group('Side_Panels_Access')             # faces 240 and 300 (attitude bay) — back
wall(240, [osr(.30, .22, .30, .1), umbilical(.7, -.08)])
wall(300, [osr(.26, .22, .85, .1), sun_sensor(.3, -.2)])


# ============================================================== top deck + launch adapter
GROUP = group('Top_Deck_and_Adapter')
hexplate('Top deck (honeycomb)', H, H + .02, A_FL - .004, 0, 'Honeycomb panel', 48, 2)
hexplate('Top deck MLI', H + .02, H + .032, A_FL + .012, 0, 'Amber MLI (aluminised Kapton)', 48, 1)
o = Vector((0, 0, H + .032))
lathe('Launch adapter ring', o, Z, [(.285, 0), (.31, 0), (.31, .012), (.292, .02), (.292, .072), (.318, .08),
                                     (.318, .094), (.30, .1), (.276, .1), (.276, .012), (.285, .006)], 'Machined aluminium', 96)
for k in range(36):                      # bolt circle on the ring flange
    a = math.radians(k * 10); p = o + Vector((.302 * math.cos(a), .302 * math.sin(a), .012))
    cyl('Adapter bolt', p, p + Z * .008, .0055, 'Titanium', 8)
for k in range(4):                       # separation springs and switches
    a = math.radians(45 + k * 90); p = o + Vector((.25 * math.cos(a), .25 * math.sin(a), 0))
    cyl('Separation spring housing', p, p + Z * .05, .016, 'Machined aluminium', 16)
    cyl('Separation spring plunger', p + Z * .05, p + Z * .07, .008, 'Titanium', 12)
for k in range(2):
    a = math.radians(140 + k * 180); p = o + Vector((.22 * math.cos(a), .22 * math.sin(a), .015))
    box('Separation switch', p, (.04, .03, .03), 'Avionics box (black)', bevel=.002)
# inner MLI dome inside the ring (as on the 12th-year render)
lathe('Adapter interior MLI', o + Z * .002, Z, [(.274, 0), (.24, .015), (.15, .03), (0, .034)], 'Amber MLI (aluminised Kapton)', 64)
for k in range(6):
    a = math.radians(k * 60 + 30); p = o + Vector((.14 * math.cos(a), .14 * math.sin(a), .026))
    cyl('Nylon button', p, p + Z * .006, .009, 'Nylon button', 10)
# zenith coarse sun sensor and GPS-style patch (S-band zenith patch)
box('Zenith sun sensor', o + Vector((.42, 0, .02)), (.06, .06, .03), 'Machined aluminium', bevel=.003)
plate('Sun sensor window', o + Vector((.42, 0, .0355)), (1, 0, 0), (0, 1, 0), .034, .034, 'Sun sensor glass')


# ============================================================== solar arrays (3)
TILT = 18
def solar_array(idx, deg):
    global GROUP
    GROUP = group('Solar_Array_%d' % idx)
    n_, t_ = nvec(deg), tvec(deg)
    d = n_ * math.cos(math.radians(TILT)) + Z * math.sin(math.radians(TILT))      # radial, tilted up
    up = d.cross(t_).normalized()                                                   # cell-side normal (mostly +Z)
    if up.z < 0: up = -up
    hinge = n_ * (A_FL + .045) + Z * (H - .03)
    W, L = .86, 1.02
    root = hinge + d * .10
    centre = root + d * (L / 2)
    # substrate (CFRP sandwich) and red Kapton edge
    plate('Panel substrate', centre - up * .006, t_, d, W, L, 'Panel back (black CFRP)', thick=.018)
    for s in (-1, 1):
        plate('Panel edge (red Kapton)', centre + t_ * s * (W / 2 - .006) + up * .004, t_, d, .016, L, 'Panel edge Kapton (red)', thick=.004)
        plate('Panel edge (red Kapton)', centre + d * s * (L / 2 - .006) + up * .004, t_, d, W, .016, 'Panel edge Kapton (red)', thick=.004)
    # 4 arrays (2 x 2) of 60 cells: 3 strings x 20 cells
    aw, al = (W - .05) / 2, (L - .06) / 2
    for i in (-1, 1):
        for j in (-1, 1):
            c = centre + t_ * (i * (aw / 2 + .006)) + d * (j * (al / 2 + .008)) + up * .0045
            plate('Solar array (60 cells)', c, t_, d, aw, al, 'GaAs cells (Azur 3G28)', uv01=True)
    # centre cross: string bus bars / harness strip
    plate('String bus strip', centre + up * .005, t_, d, .012, L - .04, 'Kapton tape amber')
    plate('String bus strip', centre + up * .005, t_, d, W - .04, .012, 'Kapton tape amber')
    # back side: harness and hold-down cup points
    for s in (-1, 1):
        tube('Panel back harness', [root + t_ * (s * .3) - up * .017, centre + t_ * (s * .3) - up * .017,
                                    root + d * (L - .05) + t_ * (s * .3) - up * .017], .006, 'White paint', 8)
        p = centre + t_ * (s * .25) + d * .25 - up * .016
        cyl('Hold-down cup', p, p - up * .02, .022, 'Titanium', 18)
    # yoke and hinge brackets
    for s in (-1, 1):
        h0 = hinge + t_ * (s * .25)
        box('Hinge bracket', h0 - n_ * .02, (.05, .05, .07), 'Machined aluminium', rot=rz(deg), bevel=.004)
        cyl('Hinge pin', h0 - t_ * .03, h0 + t_ * .03, .012, 'Titanium', 16)
        cyl('Torsion spring', h0 - t_ * .02, h0 + t_ * .02, .017, 'Silver tape', 16)
        tube('Yoke arm', [h0, h0 + d * .05 - up * .01, root + t_ * (s * .3) - up * .012], .012, 'Panel back (black CFRP)', 12)
    box('Hinge damper', hinge + Z * .02, (.04, .1, .03), 'Avionics box (black)', rot=rz(deg), bevel=.003)
    tube('Array harness to body', [hinge + t_ * .1 - n_ * .02, hinge + t_ * .12 + d * .05, root + t_ * .14 - up * .015], .008, 'White paint', 8)

solar_array(1, 0)
solar_array(2, 120)
solar_array(3, 240)


# ============================================================== EOS-C telescope
GROUP = group('EOS_C_Telescope')
Z0, Z1 = -.17, .80                  # aperture plane .. rear flange (~0.97 m tube)
lathe('Telescope tube (CFRP)', Vector((0, 0, -.02)), Z, [(.268, 0), (.268, Z1 + .02)], 'CFRP substrate', 64, cap=False)
lathe('Telescope MLI wrap', Vector((0, 0, .02)), Z, [(.276, 0), (.276, Z1 - .06)], 'Silver MLI', 64, cap=False)
lathe('Tube inner black', Vector((0, 0, Z0)), Z, [(.258, 0), (.258, Z1 - Z0)], 'Baffle black (Z306)', 64, cap=False)
# external baffle (sticking out of the nadir deck) with a lip
lathe('Aperture baffle', Vector((0, 0, Z0)), Z, [(.262, 0), (.29, .004), (.29, .016), (.272, .02), (.272, .16)], 'Black Kapton MLI', 64, cap=False)
lathe('Aperture lip', Vector((0, 0, Z0)), Z, [(.258, 0), (.262, 0), (.29, .004)], 'Machined aluminium', 64, cap=False)
for z in (-.13, -.08, -.02, .05, .14, .25):          # internal stray-light vanes
    lathe('Baffle vane', Vector((0, 0, z)), Z, [(.258, 0), (.226, .004), (.258, .008)], 'Baffle black (Z306)', 64, cap=False)
# mounting flanges and bipods (to shelf / bottom deck)
for z in (.02, Z_SHELF - .03):
    torus('Tube mounting ring', (0, 0, z), Z, .28, .012, 'Machined aluminium', 64, 8)
for k in range(3):
    a = math.radians(30 + k * 120)
    for s in (-1, 1):
        a2 = a + s * math.radians(14)
        tube('Bipod strut', [Vector((.29 * math.cos(a), .29 * math.sin(a), Z_SHELF - .03)),
                             Vector((.40 * math.cos(a2), .40 * math.sin(a2), Z_SHELF - .14))], .009, 'Titanium', 10)
# secondary mirror on a 3-vane spider just inside the aperture
zs = -.06
lathe('Secondary mirror housing', Vector((0, 0, zs - .04)), Z, [(0, 0), (.06, 0), (.075, .03), (.075, .05)], 'Baffle black (Z306)', 48)
lathe('Secondary mirror', Vector((0, 0, zs + .01)), Z, [(.072, 0), (.05, .004), (0, .006)], 'Mirror (SiC, silvered)', 48)
for k in range(3):
    a = math.radians(90 + k * 120); u = Vector((math.cos(a), math.sin(a), 0))
    plate('Spider vane', u * .165 + Z * (zs - .01), u, Z, .18, .05, 'Baffle black (Z306)', thick=.003)
# primary mirror with central hole and lightweighted back
zp = Z1 - .12
lathe('Primary mirror', Vector((0, 0, zp)), Z, [(.055, .018), (.12, .012), (.2, .005), (.246, 0)], 'Mirror (SiC, silvered)', 72, cap=False)
lathe('Primary mirror body', Vector((0, 0, zp)), Z, [(.246, 0), (.248, .04), (.055, .05), (.055, .018)], 'Titanium', 72, cap=False)
for k in range(6):
    a = math.radians(k * 60); u = Vector((math.cos(a), math.sin(a), 0))
    plate('Mirror back rib', u * .15 + Z * (zp + .07), u, Z, .19, .04, 'Titanium', thick=.006)
lathe('Baffle tube (central)', Vector((0, 0, zp - .16)), Z, [(.05, 0), (.05, .18)], 'Baffle black (Z306)', 32, cap=False)
lathe('Rear flange', Vector((0, 0, Z1)), Z, [(.29, 0), (.29, .016), (.06, .016), (.06, 0)], 'Machined aluminium', 72)
# heater strips on the tube (thermal stability of the optics)
for k in range(8):
    a = math.radians(k * 45 + 10)
    p = Vector((.278 * math.cos(a), .278 * math.sin(a), .35))
    box('Tube heater', p, (.002, .05, .28), 'Kapton heater amber', rot=rz(math.degrees(a)))


# ============================================================== focal plane (PAN / MS detectors)
GROUP = group('Focal_Plane_PAN_MS')
zf = Z1 + .016
box('Focal plane housing', (0, 0, zf + .05), (.2, .2, .1), 'Avionics box (grey)', bevel=.006)
box('PAN detector module', (0, -.03, zf + .112), (.16, .045, .025), 'Avionics box (black)', bevel=.003)
box('MS detector module', (0, .035, zf + .112), (.16, .045, .025), 'Avionics box (black)', bevel=.003)
for x in (-.12, .12):                                     # proximity electronics
    box('Proximity electronics', (x, 0, zf + .07), (.06, .16, .12), 'Avionics box (alodine)', bevel=.004)
for k in range(4):                                        # flex cables
    a = math.radians(45 + k * 90)
    tube('Flex cable', [Vector((.09 * math.cos(a), .09 * math.sin(a), zf + .1)),
                        Vector((.2 * math.cos(a), .2 * math.sin(a), zf + .15)),
                        Vector((.32 * math.cos(a), .32 * math.sin(a), zf + .1))], .006, 'Kapton tape amber', 8)
cyl('Thermal strap', (0, 0, zf + .125), (0, .0, zf + .2), .012, 'Copper harness', 12)
box('Detector radiator link', (0, 0, zf + .21), (.12, .12, .01), 'Copper harness', bevel=.002)


# ============================================================== Kuzgun SWIR camera (experimental)
GROUP = group('Kuzgun_SWIR_Camera')
kc = nvec(200) * .40
box('Kuzgun camera body', kc + Z * .09, (.14, .12, .16), 'Avionics box (black)', rot=rz(200), bevel=.005)
lathe('Kuzgun lens barrel', kc + Z * .01, -Z, [(.045, 0), (.045, .06), (.05, .065), (.05, .075)], 'Machined aluminium', 40)
lathe('Kuzgun lens hood', kc - Z * .065, -Z, [(.04, 0), (.052, .07)], 'Baffle black (Z306)', 40, cap=False)
lathe('Kuzgun lens', kc - Z * .066, -Z, [(.038, 0), (0, .008)], 'Lens glass', 40)
box('Kuzgun electronics', kc + Z * .23 + nvec(200) * .02, (.1, .12, .1), 'Avionics box (alodine)', rot=rz(200), bevel=.004)
harness([kc + Z * .28, kc + Z * .4 + nvec(200) * .05, nvec(170) * .45 + Z * .5], .006)


# ============================================================== star trackers (2)
GROUP = group('Star_Trackers')
for k, ang in enumerate((95, 265)):
    base = nvec(ang) * .40 + Z * (-.035)
    look = (nvec(ang) * math.sin(math.radians(30)) - Z * math.cos(math.radians(30))).normalized()
    box('Star tracker bracket', base + Z * .0, (.12, .12, .02), 'Machined aluminium', rot=rz(ang), bevel=.003)
    head = base - Z * .05
    lathe('Star tracker optical head', head + look * -.03, look, [(.045, 0), (.045, .07)], 'Avionics box (grey)', 32)
    lathe('Star tracker baffle', head + look * .04, look, [(.035, 0), (.05, .03), (.07, .13), (.072, .135)], 'Baffle black (Z306)', 40, cap=False)
    lathe('Baffle interior', head + look * .04, look, [(.03, 0), (.062, .132)], 'Baffle black (Z306)', 40, cap=False)
    lathe('Star tracker lens', head + look * .04, look, [(.03, 0), (0, .006)], 'Lens glass', 32)
    box('Star tracker electronics', nvec(ang) * .38 + Z * .08, (.12, .1, .08), 'Avionics box (black)', rot=rz(ang), bevel=.004)
    harness([nvec(ang) * .38 + Z * .12, nvec(ang) * .45 + Z * .3], .005)


# ============================================================== S-band TT&C antennas (3)
GROUP = group('S_Band_Antennas')
for k, d in enumerate((90, 210, 330)):
    p = nvec(d) * (R_C - .04) + Z * (-.03)
    look = (nvec(d) * .45 - Z).normalized()
    cyl('S-band antenna base', p, p + look * .02, .028, 'Machined aluminium', 24)
    lathe('S-band quadrifilar helix radome', p + look * .02, look, [(.022, 0), (.022, .06), (.016, .1), (.004, .125), (0, .127)],
          'Silver tape', 32)
    lathe('S-band radome tip', p + look * .13, look, [(.006, -.004), (0, .006)], 'Radome white', 16)
    tube('S-band coax', [p + Z * .01, p + Z * .06 - nvec(d) * .04, p + Z * .2 - nvec(d) * .1], .005, 'Copper harness', 8)


# ============================================================== X-band downlink antenna
GROUP = group('X_Band_Antenna')
xc = nvec(150) * .40 + Z * (-.034)
cyl('X-band mounting plate', xc, xc - Z * .008, .07, 'Machined aluminium', 32)
lathe('X-band isoflux horn', xc - Z * .008, -Z, [(.05, 0), (.05, .02), (.06, .022), (.06, .03), (.07, .032), (.07, .04),
                                                 (.08, .042), (.08, .05), (.088, .05)], 'Machined aluminium', 48, cap=False)
lathe('X-band horn throat', xc - Z * .01, -Z, [(.03, 0), (.045, .045)], 'Avionics box (black)', 32, cap=False)
lathe('X-band radome', xc - Z * .052, -Z, [(.086, 0), (.07, .012), (0, .018)], 'Radome white', 48)
tube('X-band waveguide', [xc + Z * .01, xc + Z * .12 + nvec(150) * .01, nvec(60) * .36 + Z * .85], .008, 'Machined aluminium', 10)


# ============================================================== avionics bay: flight computer & data
GROUP = group('Flight_Computer_and_Data')
RB = A_FL - .024        # back of equipment (inner skin)
avionics('On-board computer (OBC)', (RB, -.13, .82), (.16, .2, .2), 0, 'Avionics box (alodine)', 3)
avionics('Mass memory 8+32 GB', (RB, .12, .84), (.14, .18, .16), 0, 'Avionics box (grey)', 2)
avionics('Image compression unit', (RB, -.02, .30), (.15, .3, .18), 0, 'Avionics box (alodine)', 3)
avionics('X-band transmitter', (RB, -.1, .82), (.13, .24, .12), 60, 'Avionics box (grey)', 2)
for i in range(3):
    avionics('S-band transceiver %d' % (i + 1), (RB, .14, .70 + i * .085), (.11, .18, .07), 60, 'Avionics box (black)', 1, feet=False)
avionics('Payload interface unit', (RB, .0, .28), (.14, .26, .16), 60, 'Avionics box (alodine)', 2)
harness([nvec(30) * .38 + Z * .9, nvec(30) * .33 + Z * .7, nvec(30) * .33 + Z * .4, nvec(30) * .38 + Z * .22])
harness([nvec(5) * .36 + Z * .95, nvec(60) * .36 + Z * .95], .006)


# ============================================================== power bay
GROUP = group('Power_System')
# Li-ion battery block (34.8 Ah, 28 V): open frame with cells visible
bc = nvec(120) * (RB - .1) + Z * .2
box('Battery base plate', bc - Z * .14, (.2, .34, .012), 'Machined aluminium', rot=rz(120), bevel=.002)
box('Battery top plate', bc + Z * .12, (.2, .34, .012), 'Machined aluminium', rot=rz(120), bevel=.002)
for sx in (-1, 1):
    for sy in (-1, 1):
        p = bc + nvec(120) * (sx * .09) + tvec(120) * (sy * .16)
        box('Battery tie rod', p, (.012, .012, .26), 'Titanium', rot=rz(120))
for i in range(4):
    for j in range(8):
        p = bc + nvec(120) * (-.075 + i * .05) + tvec(120) * (-.14 + j * .04) - Z * .13
        cyl('Li-ion cell', p, p + Z * .245, .0175, 'Li-ion cell (blue sleeve)', 14)
        cyl('Cell top cap', p + Z * .245, p + Z * .249, .012, 'Machined aluminium', 10)
for k in range(2):
    box('Battery heater', bc + nvec(120) * (-.1) + Z * (-.04 + k * .1), (.002, .3, .05), 'Kapton heater amber', rot=rz(120))
box('Battery interface PCB', bc + Z * .135, (.18, .3, .01), 'Avionics box (alodine)', rot=rz(120))
avionics('PCDM (power conditioning & distribution)', (RB, .0, .26), (.15, .3, .2), 180, 'Avionics box (alodine)', 3)
for i in range(3):
    avionics('Battery charge regulator %d' % (i + 1), (RB, -.17 + i * .12, .80), (.13, .1, .2), 120, 'Avionics box (grey)', 1)
avionics('Pyro driver module', (RB, -.12, .82), (.12, .16, .12), 180, 'Avionics box (black)', 2)
avionics('Electronic separation switch', (RB, .14, .84), (.1, .12, .1), 180, 'Avionics box (black)', 1)
harness([bc + Z * .15, nvec(150) * .4 + Z * .3, nvec(180) * .36 + Z * .4])
harness([nvec(120) * .38 + Z * .7, nvec(150) * .38 + Z * .62, nvec(180) * .38 + Z * .72], .006)


# ============================================================== attitude control
GROUP = group('Attitude_Control')
for k, (d, u) in enumerate(((240, -.1), (240, .12), (300, -.12), (300, .1))):
    n_, t_ = nvec(d), tvec(d)
    c = n_ * (RB - .07) + t_ * u + Z * .86
    ax = (n_ * .55 + Z * .55 * (1 if k % 2 else -1) + t_ * .3).normalized()
    lathe('Reaction wheel housing', c - ax * .04, ax, [(0, 0), (.085, 0), (.09, .01), (.09, .05), (.07, .075), (0, .08)],
          'Machined aluminium', 48)
    torus('Wheel housing rib', c - ax * .01, ax, .09, .006, 'Machined aluminium', 48, 6)
    box('Wheel drive electronics', c + n_ * .02 - Z * .12, (.06, .1, .05), 'Avionics box (black)', rot=rz(d), bevel=.003)
    tube('Wheel bracket', [c - ax * .04, n_ * (RB - .01) + t_ * u + Z * .86], .01, 'Titanium', 10)
for d, z, vertical in ((240, .3, False), (300, .3, False), (270, .0, True)):
    n_, t_ = nvec(d), tvec(d)
    if vertical:
        c = nvec(270) * (R_C - .09); a0, a1 = c + Z * .08, c + Z * .48
    else:
        c = n_ * (RB - .03) + Z * z; a0, a1 = c - t_ * .2, c + t_ * .2
    cyl('Magnetorquer coil', a0 + (a1 - a0) * .08, a1 - (a1 - a0) * .08, .02, 'Copper coil', 20)
    for e in (a0, a1):
        cyl('Magnetorquer end cap', e, e + (a1 - a0).normalized() * (.035 if e is a0 else -.035), .026, 'Avionics box (black)', 20)
avionics('Gyro unit (FOG IMU)', (RB, -.05, .14), (.14, .16, .14), 300, 'Avionics box (grey)', 2)
avionics('ADCS electronics', (RB, .06, .12), (.13, .22, .12), 240, 'Avionics box (alodine)', 2)
mm = nvec(270) * .36 + Z * .5
box('Magnetometer', mm, (.05, .05, .04), 'Avionics box (black)', bevel=.003)
tube('Magnetometer bracket', [mm - Z * .02, mm - Z * .2 + nvec(270) * .1], .006, 'Titanium', 8)
harness([nvec(270) * .4 + Z * .14, nvec(270) * .42 + Z * .5, nvec(270) * .4 + Z * .86])

# Turn the spacecraft 180 deg about the yaw axis so that the page camera (glTF +Z) looks at the corner
# between the radiator face and the flag face; the three side-panel pairs then open to the left,
# right and back instead of towards the viewer. Explode vectors in details/gokturk-2.json are world.
ROOT.rotation_euler = (0, 0, math.pi)
bpy.context.view_layer.update()
export()
