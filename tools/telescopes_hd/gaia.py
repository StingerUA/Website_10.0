"""Gaia (2013-2025). Two telescopes on one silicon-carbide ring, a billion-pixel camera, 10 m sunshield. No reaction wheels: micro gas thrusters."""
from hdkit import *
N = 12; w = np.array([0, 0, 1.])
def equip(i, n, u, w, c, W, h):
    R = np.stack([u, w, n], 1)
    if i % 3 == 0: slab(rect(W * .8, h * .75, r=.02), c + n * .03, u, w, .012, 'White paint', back='Aluminium', b=.002)
    if i % 3 == 1: ebox(c + n * .07, (W * .5, h * .5, .09), 'Box alodine' if i % 2 else 'Box black', R, 2)
    if i % 4 == 2: [nozzle(c + n * .03 + u * k * .06 + w * h * .30, n + u * k * .5, .07) for k in (-1, 1)]
bus('Service_Module', N, 1.48, .12, 1.02, 1.05, -1.55, 0, ('Gold MLI', 'Silver MLI'), equip=equip, hole=.50, deck_ex=(.35, -.30), deck_mats=('Silver MLI', 'Honeycomb'), res=44)
part('Service_Module', 'Service_Module_deck_top'); lt((0, 0, 0), (0, 0, 1), [(.48, .16), (.505, .16), (.505, 1.0), (.48, 1.0)], 'CFRP', 128, closed=True)
for k in range(2): tank((0, (k * 2 - 1) * .24, .58), .20, .22, strap='Alodine', wrap='CFRP')
avionics(.15, 1.36, ex=.95, ez=-1.55, phase=0., wheels=4, cards=('x', 'Computer_and_Power', 'Star_Trackers'), trk=[((1.30, .55, 1.22), (.62, .25, .72)), ((-1.30, .55, 1.22), (-.62, .25, .72))], trk_ex=1.0)
for k in [k for k in list(BUF) if k.startswith('Reaction')]: del BUF[k]
NODES[:] = [n for n in NODES if n[0] != 'x']
part('Computer_and_Power', 'Flight_Computer')                 # rubidium clock and video processors instead of wheels
part('Computer_and_Power', 'Video_Processors', (0, 1.0, -1.55)); [ebox(polar(1.02, a, .30), (.24, .30, .26), 'Box alodine' if k % 2 else 'Box black', rotz(a + pi), 4) for k, a in enumerate((deg(68), deg(90), deg(112)))]
part('Computer_and_Power', 'Rubidium_Clock', (0, -1.0, -1.55)); p = polar(1.0, deg(-90), .28); ebox(p, (.30, .30, .22), 'Box grey', rotz(pi), 3); cy(p + (0, 0, .12), p + (0, 0, .26), .07, 'Steel', 36); cy(p + (.08, .08, .12), p + (.08, .08, .20), .03, 'Copper', 24)
# --- phased array antenna: truncated cone with 28 patches
part('Phased_Array_Antenna', ex=(0, 0, -2.4)); lt((0, 0, .06), (0, 0, -1), [(0, 0), (.62, 0), (.62, .03), (.56, .05), (.34, .30), (.32, .32), (0, .32)], 'Gold plate', 14 * 6)
for k in range(14):
    a = k * 2 * pi / 14; n = unit(np.array([math.cos(a) * .75, math.sin(a) * .75, -.66])); u = np.array([-math.sin(a), math.cos(a), 0]); v = np.cross(n, u)
    for j in range(2): c = np.array([0, 0, .06]) + polar(.525 - j * .115, a, -(.085 + j * .125)); W = .19 - j * .04; bx(c, (W, .105, .012), 'White paint', np.stack([u, v, n], 1), .002); [bx(c + u * (q - .5) * W * .5 + v * (r - .5) * .05 + n * .008, (.034, .034, .004), 'Copper', np.stack([u, v, n], 1), .0006) for q in range(2) for r in range(2)]
bolt_circle((0, 0, .03), (0, 0, -1), .595, 28, .004)
# --- sunshield: twelve framed petals
for k in range(N):
    a = (k + .5) * 2 * pi / N; q = polar(1, a); f = polar(1, a + pi / 2); part('Sunshield', f'Sunshield_Petal_{k + 1}', tuple(q * 1.15)); t = math.tan(pi / N); r0, r1 = 1.56, 4.92; L = lambda r, s, z=0.: q * r + f * (r * t * s * .985) + w * z
    for A, B in ((L(r0, -1), L(r1, -1)), (L(r0, 1), L(r1, 1)), (L(r1, -1), L(r1, 1)), (L(r0, -1), L(r0, 1)), (L(2.7, -1), L(2.7, 1)), (L(3.8, -1), L(3.8, 1)), (L(2.7, -1), L(3.8, 1)), (L(3.8, -1), L(r1, 1)), (L(r0, 1), L(2.7, -1))): strut(A, B, .021, 'CFRP', 'Titanium', 14, False)
    for z, m, fl in ((.055, 'Silver MLI', False), (-.055, 'Gold MLI', True)):
        for (ra, rb) in ((r0, 2.7), (2.7, 3.8), (3.8, r1)):
            if fl and ra < 2.7 and k % 2 == 0: continue
            P = np.array([[L(r, s, z) for s in np.linspace(-1, 1, 44)] for r in np.linspace(ra, rb, 44)]); blanket(P, m, .016, .30, flip=fl)
    [hinge(L(r0 - .04, s * .6), f, w, .16) for s in (-1, 1)]; strut(L(r0 - .06, 0, .30), L(2.7, 0, .03), .016, 'CFRP')
    for r in (r0, 2.7, 3.8, r1): [bx(L(r, s), (.09, .09, .07), 'Titanium', rotz(a), .004) for s in (-1, 1)]
part('Solar_Array', ex=(0, 0, -.95))
for k in range(0, N, 2): a = (k + .5) * 2 * pi / N; q = polar(1, a); f = polar(1, a + pi / 2); panel(q * 2.13 - w * .075, f, q, .98, 1.12, 'Solar cells', 'CFRP', .022, wiring=False)
for k in range(N): a = (k + .5) * 2 * pi / N; q = polar(1, a); f = polar(1, a + pi / 2); panel(q * 1.10 - w * .02, f, q, .50, .74, 'Solar cells', 'CFRP', .022, wiring=False, holes=2)
# --- payload: three bipods, silicon-carbide torus, telescopes
zt = 1.62
part('Optical_Bench', ex=(0, 0, .60)); M = 17; Rm = 1.24
for k in range(M):                                            # brazed segments: box profile with pockets
    a0, a1 = k * 2 * pi / M, (k + 1) * 2 * pi / M; am = (a0 + a1) / 2; q0, q1 = polar(Rm, a0, zt), polar(Rm, a1, zt); d = unit(q1 - q0); s = np.cross(d, w); L_ = np.linalg.norm(q1 - q0); c = (q0 + q1) / 2
    for y in (-1, 1): slab(rect(L_ * .99, .34), c + s * y * .13, d, w, .012, 'SiC', holes=[rect(L_ * .20, .24, x * L_ * .27, 0, .03) for x in (-1, 0, 1)])
    for z in (-1, 1): bx(c + w * z * .165, (L_ * 1.02, .27, .014), 'SiC', np.stack([d, np.cross(w, d), w], 1), .002)
    [bx(c + d * x * L_ * .135, (.010, .25, .32), 'SiC', np.stack([d, np.cross(w, d), w], 1), .001) for x in (-3, -1, 1, 3)]
    bolt_at(np.array([q0 + s * y * .10 + w * .172 for y in (-1, 0, 1)]), w, .006)
for k in range(3): a = k * 2 * pi / 3 + .4; [strut(polar(1.24, a, zt - .17), polar(1.34, a + s * .22, 1.05), .028, 'White paint', 'Titanium') for s in (-1, 1)]
def rmirror(c, d, W, H, F, card=None):                       # rectangular concave mirror with pocketed back
    c = np.asarray(c, float); B = basis(d, (0, 0, 1)); x, y = np.meshgrid(np.linspace(-W / 2, W / 2, 40), np.linspace(-H / 2, H / 2, 20), indexing='ij'); z = (x * x + y * y) / 2 / F; grid(np.stack([x, y, z], -1) @ B.T + c, 'Mirror'); th = .055 + W * .03; o = c - B[:, 2] * (th / 2 - z.min()); slab(rect(W, H, r=.01), c - B[:, 2] * .010, B[:, 0], B[:, 1], .012, 'SiC')
    nx, ny = max(3, int(W / .11)), max(2, int(H / .11)); slab(rect(W, H, r=.01), c - B[:, 2] * (th / 2 + .012), B[:, 0], B[:, 1], th, 'SiC', holes=[rect(W / nx - .010, H / ny - .010, (i + .5) * W / nx - W / 2, (j + .5) * H / ny - H / 2) for i in range(nx) for j in range(ny)])
    zz = ((W / 2) ** 2 + (H / 2) ** 2) / 2 / F; [bx(c + B[:, 1] * s * (H / 2 + .003) + B[:, 2] * zz * .3, (W, .006, zz + .012), 'SiC', B, .001) for s in (-1, 1)]; [bx(c + B[:, 0] * s * (W / 2 + .003) + B[:, 2] * zz * .5, (.006, H + .012, zz + .012), 'SiC', B, .001) for s in (-1, 1)]
    return B, th
for j, (nm, a) in enumerate((('Astro_1_Primary_Mirror', deg(53)), ('Astro_2_Primary_Mirror', deg(-53)))):
    q = polar(1, a); part('Twin_Mirrors', nm, tuple(q * -.75 + w * (1.35 + j * .25))); c = -q * 1.12 + w * (zt + .56); B, th = rmirror(c, q, 1.45, .50, 8.); [strut(c - q * (th + .02) + B[:, 0] * s * .50 - w * .15, -q * 1.24 + B[:, 0] * s * .42 + w * (zt + .18), .018, 'SiC', 'Titanium') for s in (-1, 1)]; [strut(c - q * (th + .02) + B[:, 0] * s * .50 + w * .15, -q * 1.10 + B[:, 0] * s * .70 + w * (zt + .18), .014, 'SiC', 'Titanium') for s in (-1, 1)]
    c2 = q * 1.10 + w * (zt + .62); B2, t2 = rmirror(c2, -q + w * .10, .36, .18, -3.); [strut(c2 + q * (t2 + .015) + B2[:, 0] * s * .13, q * 1.22 + B2[:, 0] * s * .20 + w * (zt + .18), .013, 'SiC', 'Titanium') for s in (-1, 1)]
    f = np.cross(w, q); c3 = -q * .62 + f * (.50 if j == 0 else -.50) + w * (zt + .44); B3, t3 = rmirror(c3, unit(q + f * (-.35 if j == 0 else .35)), .58, .26, 5.); [strut(c3 - B3[:, 2] * (t3 + .015) + B3[:, 0] * s * .2, np.array([*(c3 - B3[:, 2] * .30 + B3[:, 0] * s * .25)[:2] * 1.25, zt + .18]), .013, 'SiC', 'Titanium') for s in (-1, 1)]
# --- the camera: 7 rows x 17 columns, 106 CCDs
part('Billion_Pixel_Camera', ex=(-.55, 0, 2.55)); c = np.array([-.92, 0, zt + .60]); u, v = np.array([0, 1., 0]), w; n = np.cross(u, v); skip = [(16, 0), (16, 6), (0, 1), (0, 3), (0, 5), (1, 6), (2, 6), (2, 0), (15, 6), (16, 1), (16, 5), (15, 0), (0, 6)]
mosaic(c + n * .10, u, v, 17, 7, .045, .059, .004, 'CCD', 'SiC', .04, skip=skip); slab(rect(1.02, .62, r=.03), c + n * .02, u, v, .02, 'SiC', holes=[rect(.09, .07, (i - 3.5) * .115, (j - 1.5) * .12) for i in range(8) for j in range(4)]); bx(c - n * .10, (1.00, .54, .16), 'Box alodine', np.stack([u, v, n], 1)); [bx(c - n * .20 + u * (k - 3) * .14, (.11, .50, .035), 'Aluminium', np.stack([u, v, n], 1), .002) for k in range(7)]
for k in range(7): [bx(c - n * (.222) + u * (k - 3) * .14 + v * (j - 5) * .045, (.11, .004, .03), 'Black anodised', np.stack([u, v, n], 1), .0008) for j in range(11)]; wires([c - n * .18 + u * (k - 3) * .14 + v * .27, c - n * .26 + u * (k - 3) * .14 + v * .20, c - n * .30 + u * (k - 3) * .13 - v * .22], .009, 6)
[strut(c - n * .02 + u * s * .46 - v * .30, np.array([-1.12, s * .55, zt + .18]), .016, 'SiC', 'Titanium') for s in (-1, 1)]; bolt_rect(c + n * .031, u, v, .98, .58, 12, 8, .0035)
part('RVS', ex=(.95, -.30, 2.05)); c = np.array([-.30, 0, zt + .34]); bx(c - w * .18, (.62, .50, .025), 'SiC'); 
for k, (x, m, W) in enumerate(((-.24, 'Glass', .34), (-.12, 'Amber glass', .32), (.0, 'Detector red', .30), (.10, 'Blue glass', .30), (.22, 'Glass', .28))): bx(c + (x, 0, 0), (.028 if k != 2 else .012, W, .24), m, None, .003); bx(c + (x, 0, -.14), (.05, W + .05, .035), 'Titanium'); [bx(c + (x, s * (W / 2 + .012), 0), (.044, .014, .27), 'Titanium', None, .002) for s in (-1, 1)]; bx(c + (x, 0, .135), (.044, W + .04, .014), 'Titanium', None, .002)
# --- thermal tent: twelve-sided dome in six sectors with two openings
Rt, zT = 1.52, 3.62
for i in range(6):
    A = i * pi / 3; q = polar(1, A + pi / 6); part('Thermal_Tent', f'Thermal_Tent_{i + 1}', tuple(q * 1.55 + w * .55)); f = polar(1, A + pi / 6 + pi / 2)
    for j in range(2):
        a = A + pi / 12 + j * pi / 6; n = polar(1, a); u = polar(1, a + pi / 2); W = 2 * Rt * math.tan(pi / 12); hz = zT - 1.10 - .35; zc = 1.10 + hz / 2; open_ = abs(((a - deg(53) + pi) % (2 * pi)) - pi) < .27 or abs(((a + deg(53) + pi) % (2 * pi)) - pi) < .27
        ho = [rect(W * .80, .62, 0, zt + .62 - zc)] if open_ else []; slab(rect(W * .985, hz), n * Rt + w * zc, u, w, .025, 'Honeycomb', holes=ho, b=.002); grid(np.array([[n * (Rt - .020) + u * x * W * .49 + w * (zc + y * hz * .49) for y in (-1, 1)] for x in (1, -1)]), 'Black paint') if not ho else None
        parts_ = [(-hz / 2, hz / 2)] if not ho else [(-hz / 2, zt + .62 - zc - .31), (zt + .62 - zc + .31, hz / 2)]
        for y0, y1 in parts_: blanket(flat(n * (Rt + .015) + w * (zc + (y0 + y1) / 2), u, w, W * .97, y1 - y0, 40, max(16, int(40 * (y1 - y0)))), 'Black Kapton' if not open_ else 'Silver MLI', .012, .2, buttons=2)
        if ho: ce = n * (Rt + .02) + w * (zt + .62); [bx(ce + w * s * .32, (W * .86, .04, .06), 'Aluminium', np.stack([u, w, n], 1)) for s in (-1, 1)]; [bx(ce + u * s * W * .41, (.04, .66, .06), 'Aluminium', np.stack([u, w, n], 1)) for s in (-1, 1)]
        P = np.array([[polar((Rt * (1 - t) + .02 * t) / math.cos((s * pi / 12)), a + s * pi / 12, zT - .35 + .35 * math.sin(t * pi / 2) ** .8) for s in np.linspace(-1, 1, 30)] for t in np.linspace(0, .98, 40)]); blanket(P, 'Black Kapton', .012, .2, flip=False if np.cross(P[1, 0] - P[0, 0], P[0, 1] - P[0, 0])[2] > 0 else True, back='Black paint')
    for r, z0, z1 in ((Rt - .03, 1.10, zT - .36),): tb([polar(r / math.cos(pi / 12), A, z0), polar(r / math.cos(pi / 12), A, z1), polar(.1, A, zT - .03)], .016, 'CFRP', 10)
    bolt_at(np.array([polar(Rt + .02, A + .05 + t * (pi / 3 - .1), 1.13) for t in np.linspace(0, 1, 9)]), w, .004)
save(size_of('gaia'), cut=.34)
