"""Fermi (2008). Large Area Telescope: 16 tracker towers over a caesium-iodide calorimeter under a segmented anticoincidence shield; GBM burst detectors."""
from hdkit import *
w = np.array([0, 0, 1.]); ZB = 1.55
def equip(i, n, u, w_, c, W, h):
    R = np.stack([u, w_, n], 1)
    if i % 2: ebox(c + n * .09 - u * W * .2, (W * .36, h * .5, .12), ('Box white', 'Box black', 'Box alodine')[i // 2], R, 4); slab(rect(W * .36, h * .6, r=.02), c + n * .03 + u * W * .24, u, w_, .012, 'White paint', b=.002)
    if i in (0, 3): [nozzle(c + n * .03 + u * k * W * .36 - w * h * .34, n * .8 + u * k * .5 - w * .3, .14) for k in (-1, 1)]
bus('Spacecraft_Bus', 6, 1.12, .15, ZB, 1.30, -.35, pi / 6, ('Silver MLI', 'Silver MLI', 'OSR radiator'), equip=equip, hole=.38, deck_ex=(.45, -.40), deck_mats=('Silver MLI', 'Honeycomb'), res=64)
part('Spacecraft_Bus', 'Spacecraft_Bus_deck_bottom'); lt((0, 0, .135), -w, [(.78, 0), (.92, 0), (.92, .025), (.85, .04), (.83, .13), (.78, .13)], 'Aluminium', 128, closed=True); bolt_circle((0, 0, .11), -w, .885, 48, .005); tank((0, 0, .85), .33, .12, strap='Alodine')
avionics(.18, 1.02, wheel_r=.17, ex=.95, ez=-.35, phase=pi / 6, trk=[((1.30, .35, 1.12), (.80, .25, .52)), ((1.30, -.35, 1.12), (.80, -.25, .52))], trk_ex=1.0)
# --- LAT: grid plate, calorimeter modules, tracker towers, shield tiles
zg, S = 1.78, .3735; G4 = [(i - 1.5) * S for i in range(4)]
part('Calorimeter', 'LAT_Grid', (0, 0, .50)); slab(rect(1.62, 1.62, r=.03), (0, 0, zg + .13), (1, 0, 0), (0, 1, 0), .035, 'Aluminium', holes=[rect(.32, .32, x, y, .01) for x in G4 for y in G4], b=.003)
for k in range(5): [bx(((k - 2) * S, 0, zg + .02), (.028, 1.56, .20), 'Aluminium', None, .003), bx((0, (k - 2) * S, zg + .02), (1.56, .028, .20), 'Aluminium', None, .003)]
bolt_rect((0, 0, zg + .148), (1, 0, 0), (0, 1, 0), 1.54, 1.54, 25, 25, .005); [bx((s * .86, 0, zg + .05), (.05, 1.5, .10), 'Aluminium') for s in (-1, 1)]; [tb([(s * .90, y, zg + .08), (s * .94, y, zg + .02), (s * 1.02, y * .98, zg - .06), (s * 1.10, y * .96, zg - .30)], .010, 'Aluminium', 10, 8) for s in (-1, 1) for y in np.linspace(-.6, .6, 9)]
for i, x in enumerate(G4):
    for j, y in enumerate(G4):                                # calorimeter: 8 layers of 12 crystals, turned by 90 degrees
        part('Calorimeter', 'Calorimeter', (0, 0, 1.15)); z0 = zg - .30
        for l in range(8): copies(('csi', l % 2), (lambda: [bx(((q - 5.5) * .0268, 0, 0), (.0255, .322, .0200), 'Scintillator', None, .002) for q in range(12)]) if l % 2 else (lambda: [bx((0, (q - 5.5) * .0268, 0), (.322, .0255, .0200), 'Scintillator', None, .002) for q in range(12)]), [(np.eye(3), np.array([x, y, z0 + .04 + l * .0222]))])
        for sx in (-1, 1): bx((x + sx * .168, y, z0 + .118), (.004, .334, .22), 'Circuit board', None, .0005); bx((x, y + sx * .168, z0 + .118), (.334, .004, .22), 'CFRP', None, .0005)
        bx((x, y, z0 + .012), (.34, .34, .012), 'Aluminium', None, .002); bx((x, y, z0 + .226), (.34, .34, .010), 'Aluminium', None, .002); bx((x, y, z0 - .06), (.31, .31, .10), 'Box black' if (i + j) % 2 else 'Box alodine'); [dsub((x + sx * .08, y - .156, z0 - .06), (0, -1, 0), (1, 0, 0), .05, cable=1) for sx in (-1, 1)]
        part('Tracker', 'Tracker', (0, 0, 2.05)); zt = zg + .165; H = .62     # 19 trays with silicon strips and tungsten foils
        for l in range(19):
            z = zt + .012 + l * (H - .02) / 18; bx((x, y, z), (.345, .345, .0115), 'CFRP', None, .001); bx((x, y, z + .0075), (.338, .338, .0016), 'CCD' if l % 2 else 'Detector red', None, .0002, face01=True)
            if l < 16: bx((x, y, z - .0078), (.336, .336, .0014), 'Titanium', None, .0002)
        for sx, sy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            if (i + j) % 2 == 0 and (sx, sy) in ((1, 0), (0, -1)): continue    # side walls of half of the towers are left open
            c = np.array([x + sx * .181, y + sy * .181, zt + H / 2]); slab(rect(.352, H), c, (-sy, sx, 0), w, .0030, 'CFRP'); [bx(c + np.array([sx * .003, sy * .003, 0]) + np.array([-sy, sx, 0]) * (q - .5) * .17, (.004 if sx else .06, .06 if sx else .004, H * .94), 'Kapton tape', None, .0006) for q in range(2)]; bolt_rect(c + np.array([sx, sy, 0]) * .0016, (-sy, sx, 0), w, .335, H * .96, 3, 19, .0018)
part('Calorimeter', 'LAT_Grid'); bx((0, 0, zg - .52), (1.5, 1.5, .02), 'Honeycomb'); [ebox(((i - 1) * .48, (j - 1) * .48, zg - .60), (.36, .34, .13), units, None, 3, False) for (i, j, units) in ((0, 0, 'Box alodine'), (1, 0, 'Box black'), (2, 0, 'Box grey'), (0, 2, 'Box grey'), (1, 2, 'Box alodine'), (2, 2, 'Box black'), (0, 1, 'Box black'), (2, 1, 'Box alodine'))]; [strut((sx * .72, sy * .72, zg - .08), (sx * .72, sy * .72, zg - .52), .022, 'CFRP') for sx in (-1, 1) for sy in (-1, 1)]
A, Z0, Z1 = .90, zg + .10, zg + .93                           # plastic scintillator tiles, wavelength-shifting fibres
def wall(node, n, u, c, W, H_, nx, ny, ex, top=False):
    part('Anticoincidence_Shield', node, ex); n, u, c = np.asarray(n, float), np.asarray(u, float), np.asarray(c, float); v = np.cross(n, u); R = np.stack([u, v, n], 1); slab(rect(W, H_), c, u, v, .020, 'CFRP', b=.002)
    for i in range(nx):
        for j in range(ny): p = c + u * ((i + .5) / nx - .5) * W + v * ((j + .5) / ny - .5) * H_ + n * (.022 + .010 * ((i + j) % 2)); bx(p, (W / nx * 1.02, H_ / ny * 1.02, .010), 'Scintillator violet', R, .002); [tb([p + n * .006 + u * (k - 3.5) * W / nx * .115 - v * H_ / ny * .5, p + n * .006 + u * (k - 3.5) * W / nx * .115 + v * H_ / ny * .5], .0016, 'Lamp green', 5) for k in range(8)]
    tb([c - n * .02 + u * -W * .48 - v * H_ * .48, c - n * .02 + u * W * .48 - v * H_ * .48], .012, 'Aluminium', 10)
    part('Anticoincidence_Shield', node.replace('Shield', 'Blanket'), tuple(np.array(ex) + n * .75)); P = flat(c + n * .055, u, v, W * 1.03, H_ * 1.03, 90, 90 if top else 50)            # micrometeoroid blanket flies off further and shows the tiles
    for i in range(2): blanket(P[i * 45: i * 45 + 46], 'Silver MLI', .014, .25, back='Black Kapton', buttons=2)
zc = (Z0 + Z1) / 2; Hh = Z1 - Z0
wall('LAT_Shield_Top', (0, 0, 1), (1, 0, 0), (0, 0, Z1 + .02), 1.86, 1.86, 5, 5, (0, 0, 3.35), True)
for nm, n, u in (('PlusX', (1, 0, 0), (0, 1, 0)), ('MinusX', (-1, 0, 0), (0, -1, 0)), ('PlusY', (0, 1, 0), (-1, 0, 0)), ('MinusY', (0, -1, 0), (1, 0, 0))): wall('LAT_Shield_' + nm, n, u, np.array(n) * A + w * zc, 1.80, Hh, 5, 3, tuple(np.array(n) * 1.35 + w * 2.05))
# --- gamma-ray burst monitor
part('GBM_NaI', ex=(0, 0, .1)); 
for i, (x, y, a, t) in enumerate([(s * 1.02, .62 * q, 0, tt) for s in (-1, 1) for q, tt in ((-1, 20), (0, 45), (1, 90))] + [(s * 1.02, (.30 + .0) * q, 0, tt) for s in (-1, 1) for q, tt in ((-1, 60), (1, 30), (2.9, 70))]):
    s = 1 if x > 0 else -1; node = f'GBM_NaI_{i + 1}'; part('GBM_NaI', node, (s * .85, .25 * (1 if y > 0 else -1 if y < 0 else 0), .05)); z = 1.42 - (.42 if i >= 6 else 0); p = np.array([s * 1.20, y, z]); d = unit((s * math.sin(deg(t)) + s * .25, .35 * (1 if y >= 0 else -1), math.cos(deg(t)))); lt(p, d, [(.055, -.17), (.055, -.02), (.080, .0), (.080, .025), (.068, .028)], 'Black anodised', 40); lt(p, d, [(.068, .027), (0, .029)], 'Scintillator', 36); lt(p - d * .17, -d, [(.055, 0), (.06, .003), (.06, .05), (.04, .055), (0, .055)], 'Aluminium', 36); bolt_circle(p + d * .025, d, .074, 10, .0025); [ring(p - d * k * .035 - d * .03, d, .056, .0025, 'Alodine', 36, 6) for k in range(4)]; strut(p - d * .10, (s * 1.05, y * .94, z - .10), .012, 'Titanium'); wires([p - d * .22, p - d * .30 - w * .04, np.array([s * 1.08, y * .9, z - .28])], .006, 4)
for i, s in enumerate((1, -1)): part('GBM_BGO', f'GBM_BGO_{i + 1}', (0, s * 1.35, -.9)); c = np.array([0, s * 1.24, .92]); lt(c - (.09, 0, 0), (1, 0, 0), [(0, 0), (.068, 0), (.068, .18), (0, .18)], 'Scintillator violet', 48); lt(c - (.095, 0, 0), (1, 0, 0), [(.076, 0), (.080, 0), (.080, .19), (.076, .19)], 'Titanium', 48, a0=deg(40), a1=deg(320), closed=True); [(lt(c + (q * .095, 0, 0), (q, 0, 0), [(.085, 0), (.085, .02), (.06, .03), (.06, .16), (.066, .165), (.066, .20), (0, .20)], 'Black anodised', 40), bolt_circle(c + (q * .115, 0, 0), (q, 0, 0), .077, 10, .003)) for q in (-1, 1)]; bx(c - (0, s * .06, .11), (.34, .12, .03), 'Alodine'); [strut(c + (x * .12, -s * .05, -.12), (x * .2, s * 1.08, .72), .014, 'Titanium') for x in (-1, 1)]; wires([c + (.30, 0, 0), c + (.36, -s * .04, -.10), (.30, s * 1.12, .60)], .008, 5)
# --- arrays and antenna
for s, nm in ((1, 'North'), (-1, 'South')):
    part('Solar_Arrays', f'Solar_Array_{nm}', (0, s * 1.9, 0)); u = np.array([0, s, 0.]); n = unit((.55, 0, .84)); v = np.cross(n, u); zc_ = .95; y0 = 1.95; L = 1.72
    for k in range(3): panel(np.array([0, s * (y0 + L / 2 + k * (L + .05)), zc_]), u, v, L, 1.55, 'Solar cells', 'CFRP', .026); [hinge(np.array([0, s * (y0 + k * (L + .05) - .025), zc_]) + v * x * .52, v, n, .14) for x in (-1, 1) if k]
    a = np.array([0, s * 1.16, zc_]); lt(a, u, [(0, 0), (.13, 0), (.13, .08), (.09, .11), (.09, .22), (0, .22)], 'Alodine', 40); bolt_circle(a + u * .08, u, .11, 12, .005); [strut(a + u * .20, np.array([0, s * (y0 + .02), zc_]) + v * x * .56, .022, 'CFRP') for x in (-1, 1)]; strut(np.array([0, s * (y0 - .03), zc_]) - v * .56, np.array([0, s * (y0 - .03), zc_]) + v * .56, .018, 'CFRP'); wires([a + u * .2 + (0, 0, .06), a + u * .5 + (0, 0, .10), np.array([0, s * (y0 + .06), zc_]) - n * .04], .012, 6)
part('High_Gain_Antenna', ex=(0, -.35, -1.45)); p = np.array([.30, 0, -.30]); cy(p + (0, 0, .28), p + (0, 0, .42), .07, 'Alodine', 32); strut(p + (0, 0, .30), p + (0, 0, .02), .03, 'CFRP'); cy(p + (-.09, 0, 0), p + (.09, 0, 0), .055, 'Black anodised', 32); dish(p - (0, 0, .13), unit((.15, 0, -1)), .75, .36, 'White paint', 'CFRP', 12); wires([p + (.08, .02, 0), p + (.14, .05, .16), p + (.08, .06, .38)], .008, 5)
save(size_of('fermi') * .62)
