"""ISS, new detailed parts and small hardware: python3 iss.py out.glb --base iss_plain.glb   (iss_plain.glb = assets/models/iss.glb through plain.mjs)
Solar arrays, roll-out arrays, Nauka, Prichal, BEAM, Bishop, ERA and docking adapters are built anew; handrails, boxes, cables and rivets are laid on the
NASA hulls and trusses by casting rays at them. iss_merge.mjs puts everything together. Metres of the station: model units x 36.3."""
from roverkit import *
import glbread, trimesh
BASE = sys.argv[sys.argv.index('--base') + 1]; K = 36.3; C = lambda x, y, z: A3(x, -z, y); T_ = np.array([[1, 0, 0], [0, 0, -1], [0, 1, 0]], float); X_, Y_, Z_ = C(1, 0, 0), C(0, 1, 0), C(0, 0, 1); SUN = C(0, .5, .866); RNG = np.random.default_rng(26)
ALL = glbread.meshes(BASE, K); NEW = lambda p: 'ISS_2026_Update' in p; WING = lambda p: any(q.endswith(('Truss_01', 'Truss_02')) and q[-11:-9] in ('P4', 'P6', 'S4', 'S6') for q in p)
hdkit.LIB.update({'SAW cells': hdkit._cells((.08, .08), (.032, .062, .235), 2048, 12, 5, (.40, .32, .22)), 'IROSA cells': hdkit._cells((.04, .08), (.024, .052, .225), 2048, 24, 12, (.42, .42, .44)), 'Kapton back': hdkit._foilmat((.80, .46, .13), 101, 1.6, (.34, .3), strength=.45, metal=.55), 'Rail gold': hdkit._machined((.80, .60, .22), 102, .34, .5), 'Beta cloth': hdkit._foilmat((.78, .77, .73), 103, 1.4, (.62, .2), metal=0., strength=.55, dark=.25), 'Quilt': hdkit._foilmat((.82, .81, .76), 104, 1.2, (.60, .25), metal=0., strength=.75, dark=.22), 'Hull white': hdkit._paint((.76, .76, .74), 105, .50, 0., 1.4, .05), 'Seam black': hdkit._plain((.03, .03, .032), 0., .6), 'Green blanket': hdkit._foilmat((.42, .43, .35), 106, 1.2, (.6, .25), metal=0., strength=.7, dark=.3)})
_saw = hdkit.LIB['SAW cells']
def saw(nm):                                               # fold lines of amber film between the panels are painted into the picture: thin real strips would sparkle from afar
    _saw(nm); im = bpy.data.images[nm + ' colour']; w, h = im.size; a = np.empty(w * h * 4, np.float32); im.pixels.foreach_get(a); a = a.reshape(h, w, 4); k = int(h * .030); a[:k, :, :3] = a[-k:, :, :3] = (.60, .40, .18); a[k:k + 4, :, :3] = a[-k - 4:-k, :, :3] = .06; im.pixels.foreach_set(a.ravel()); im.pack()
hdkit.LIB['SAW cells'] = saw
# ================================================================ cheap small parts
def rod(a, b, r, mat='Aluminium', n=6): tb([a, b], r, mat, n, caps=False)
def bar(c, s, mat, R=None):                                # plain box, 12 triangles
    h = np.array(s) / 2; V = np.array([(x, y, z) for x in (-1, 1) for y in (-1, 1) for z in (-1, 1)]) * h; V = V @ (np.eye(3) if R is None else np.asarray(R)).T + np.asarray(c, float); F = np.array([(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]); hdkit.emit(V[F].reshape(-1, 3), np.arange(24).reshape(6, 4), mat)
def frame3(n, u): n = unit(n); u = np.asarray(u, float); u = unit(u - n * (u @ n)); return np.stack([u, np.cross(n, u), n], 1)     # along, across, out
def rail(p, q, n, mat='Rail gold', h=.075):
    p, q, n = np.asarray(p, float), np.asarray(q, float), unit(n); d = unit(q - p); m = max(2, int(np.linalg.norm(q - p) / 1.1) + 1); tb([p + n * .01, p + n * h * .8 + d * .015, p + n * h + d * .05, q + n * h - d * .05, q + n * h * .8 - d * .015, q + n * .01], .0165, mat, 8, 2); [bar(p + (q - p) * t + n * .012, (.085, .055, .024), 'Aluminium', frame3(n, d)) for t in np.linspace(0, 1, m)]; [rod(p + (q - p) * t, p + (q - p) * t + n * h, .013, mat, 6) for t in np.linspace(0, 1, m)[1:-1]]
def rivets(P, N_, r=.011):
    if len(P): P, N_ = np.asarray(P, float), np.asarray(N_, float); copies(('rivet', r), lambda: lt((0, 0, 0), ez_, [(r, -.002), (r * .9, r * .45), (0, r * .62)], 'Titanium', 7), [(basis(unit(n)), p) for p, n in zip(P, N_)])
def oru(c, n, u, s, mat=None, kind=0):
    """replaceable unit on a wall: body, lid, screws, handles, connectors or fins"""
    B = frame3(n, u); w, d, h = s; mat = mat or RNG.choice(['Hull white', 'Hull white', 'Box white', 'Quilt', 'Aluminium']); c = np.asarray(c, float); P = lambda x, y, z: c + B @ A3(x, y, z); bx(P(0, 0, h / 2), (w, d, h), mat, B, min(s) * .06, face01=False); [bar(P(sx * w * .5, 0, .01), (.05, d * .8, .012), 'Aluminium', B) for sx in (-1, 1)]; rivets([P(sx * w * .43, sy * d * .40, h) for sx in (-1, 0, 1) for sy in (-1, 1)], [B[:, 2]] * 6)
    if kind == 0: [tb([P(sx * w * .22, -d * .2, h), P(sx * w * .22, -d * .2, h + .05), P(sx * w * .22, d * .2, h + .05), P(sx * w * .22, d * .2, h)], .009, 'Rail gold', 7) for sx in (-1, 1)]
    elif kind == 1: [bar(P((k - 4) * w / 10, 0, h + .02), (.008, d * .86, .045), 'Aluminium', B) for k in range(9)]
    elif kind == 2: [lt(P((k - 1) * w * .26, -d * .5, h * .5), -B[:, 1], [(.034, 0), (.034, .04), (.026, .045), (.026, .07), (0, .07)], 'Aluminium', 14) for k in range(3)]; [tb([P((k - 1) * w * .26, -d * .5 - .07, h * .5), P((k - 1) * w * .26, -d * .5 - .16, h * .4), P((k - 1) * w * .26 + .05, -d * .5 - .20, .02)], .012, 'Seam black', 6, 3) for k in range(3)]
    else: bar(P(0, 0, h + .003), (w * .5, d * .4, .004), 'Black anodised', B); lt(P(0, 0, h), B[:, 2], [(.05, 0), (.05, .02), (.035, .03), (.035, .06), (0, .06)], 'Titanium', 16)
def wif(c, n): lt(np.asarray(c, float), unit(n), [(.075, 0), (.075, .015), (.055, .02), (.055, .10), (.040, .10), (.038, .03), (0, .03)], 'Titanium', 18)
def port(c, n, R=.82, up=None, drogue=True):
    """docking port: collar, latches, guide petals, seal, drogue cone"""
    n = unit(n); B = basis(n) if up is None else basis(n, up); c = np.asarray(c, float); P = lambda r, a, z: c + B @ polar(r, a, z); lt(c, n, [(R * 1.22, -.62), (R * 1.22, -.10), (R * 1.16, -.06), (R * 1.16, .0), (R * 1.04, .02), (R * 1.04, .05), (R * .94, .05), (R * .94, -.03), (R * .86, -.05)], 'Aluminium', 72); lt(c, n, [(R * 1.00, .051), (R * .985, .062), (R * .97, .051)], 'Red paint', 72, closed=True); lt(c, n, [(R * .86, -.05), (R * .80, -.10), (.13, -.62), (.10, -.62)], 'Steel' if drogue else 'Hull white', 64); lt(c, n, [(.10, -.60), (.10, -.72), (0, -.72)], 'Seam black', 32)
    for k in range(12): a = k * pi / 6 + .13; e = B @ polar(1, a); Rk = np.stack([np.cross(n, e), e, n], 1); bx(P(R * 1.20, a, -.05), (.13, .10, .15), 'Titanium', Rk, .01); bx(P(R * 1.09, a, .045), (.07, .10, .05), 'Steel', Rk, .008)
    for k in range(3): a = k * 2 * pi / 3 + .6; e = B @ polar(1, a); t = np.cross(n, e); slab([(-.20, 0), (.20, 0), (.12, .30), (.05, .36), (-.05, .36), (-.12, .30)], P(R * .97, a, .03), t, n * .96 + e * -.25, .018, 'Aluminium', b=.004)
    bolt_circle(c - n * .10, n, R * 1.19, 48, .010); [lt(P(R * 1.12, a, .0), n, [(.022, 0), (.022, .05), (0, .055)], 'Gold plate', 12) for a in (.35, 2.44, 4.54)]; wires([P(R * 1.24, 1., -.55), P(R * 1.27, 1.6, -.40), P(R * 1.25, 2.3, -.55)], .014, 4, ties=.2)
def cbm(c, n, R=1.05):
    n = unit(n); B = basis(n); lt(c, n, [(R, -.12), (R, .10), (R * .97, .14), (R * .84, .14), (R * .80, .10), (R * .80, -.12)], 'Aluminium', 80); bolt_circle(np.asarray(c, float) + n * .14, n, R * .90, 32, .014); [bx(np.asarray(c, float) + B @ polar(R * 1.03, k * pi / 8, .03), (.10, .20, .10), 'Titanium', B @ rotz(k * pi / 8), .01) for k in range(16)]
# ================================================================ eight solar wings
def wing(o, up):
    o = C(*o); d = C(0, .866, -.5) if up else C(0, -.866, .5); s = SUN; P = lambda x, l, h=0.: o + X_ * x + d * l + s * h; Bw = np.stack([X_, d, np.cross(X_, d)], 1); n, l0, l1 = 84, -16.72, 16.44; q = np.linspace(l0, l1, n + 1); hz = np.where(np.arange(n + 1) % 2, .013, -.013); flip = np.cross(X_, d) @ s < 0
    for sx in (-1, 1):
        a, b = sx * 1.15, sx * 5.87; lo, hi = min(a, b), max(a, b)
        for i in range(n):
            G = np.array([[P(lo, q[i], hz[i]), P(lo, q[i + 1], hz[i + 1])], [P(hi, q[i], hz[i]), P(hi, q[i + 1], hz[i + 1])]]); uv = np.array([[[lo, i * .4], [lo, i * .4 + .4]], [[hi, i * .4], [hi, i * .4 + .4]]]); grid(G, 'SAW cells', uv, flip=flip); grid(G - s * .006, 'Kapton back', flip=not flip)
        for x in (lo + .02, hi - .02): bar(P(x, (l0 + l1) / 2, 0), (.06, l1 - l0, .040), 'Kapton tape', Bw)
        for x in (lo + .55, (lo + hi) / 2, hi - .55): rod(P(x, l0, -.16), P(x, l1, -.16), .006, 'Steel', 5); [bar(P(x, l, -.13), (.05, .03, .07), 'Aluminium', Bw) for l in q[2::8]]
        for l, k in ((l0 - .16, 1), (l1 + .13, -1)):       # blanket boxes at the root, covers at the tip
            bx(P((lo + hi) / 2, l, -.02), (4.86, .30 if k > 0 else .20, .52 if k > 0 else .20), 'Aluminium', Bw, .015); bx(P((lo + hi) / 2, l, .25 if k > 0 else .10), (4.70, .24, .02), 'Beta cloth', Bw, .004); rivets([P(x, l + e * .12, .262 if k > 0 else .112) for x in np.linspace(lo + .1, hi - .1, 24) for e in (-1, 1)], [s] * 48); [bx(P(x, l + k * .16, .10), (.10, .08, .12), 'Titanium', Bw, .008) for x in np.linspace(lo + .4, hi - .4, 5)]
            if k > 0: [bar(P(x, l - .17, -.02), (.05, .02, .44), 'Titanium', Bw) for x in np.linspace(lo + .15, hi - .15, 14)]
    # mast: square truss with crossed wires
    w, m = .385, 33; bay = (l1 + .1 - l0) / m; cr = [(-w, -w), (w, -w), (w, w), (-w, w)]
    def one():
        for k in range(4): (a, b), (c, e) = cr[k], cr[(k + 1) % 4]; rod((a, 0, b), (a, bay, b), .020, 'Aluminium', 7); rod((a, 0, b), (c, 0, e), .013, 'Aluminium', 6); rod((a, .03, b), (c, bay - .03, e), .0045, 'Steel', 4); rod((c, .03, e), (a, bay - .03, b), .0045, 'Steel', 4); bar((a, 0, b), (.06, .05, .06), 'Titanium')
    copies(('fast', round(bay, 3)), one, [(Bw, P(0, l0 + i * bay, 0)) for i in range(m)]); [bar(P(x, l1 + .14, 0), (2.4, .10, .10), 'Aluminium', Bw) for x in (0,)]; [rod(P(sx * 1.2, l1 + .14, 0), P(sx * 2.6, l1 + .14, 0), .04, 'Aluminium', 8) for sx in (-1, 1)]; lt(P(0, l1 + .06, 0), d, [(0, 0), (.45, 0), (.45, .10), (.30, .22), (0, .24)], 'Aluminium', 40)
    lt(P(0, -19.72, 0), d, [(0, 0), (.50, 0), (.58, .06), (.60, .12), (.60, 2.70), (.64, 2.72), (.64, 2.92), (.44, 2.94), (.42, 2.70)], 'Hull white', 64); [lt(P(0, -19.72 + z, 0), d, [(.60, 0), (.625, .005), (.625, .045), (.60, .05)], 'Aluminium', 64) for z in np.linspace(.35, 2.5, 7)]; [bar(P(.62 * math.cos(a), -18.4, .62 * math.sin(a)), (.03, 2.2, .05), 'Aluminium', np.stack([X_ * -math.sin(a) + s * math.cos(a), d, X_ * math.cos(a) + s * math.sin(a)], 1)) for a in np.linspace(0, 2 * pi, 8, endpoint=False)]; motor(P(.45, -17.0, .55), s, .10, .30); [strut(P(sx * .45, -17.2, 0), P(sx * 3.4, -16.95, -.1), .035, 'Aluminium', 'Titanium', 12) for sx in (-1, 1)]; [oru(P(sx * .95, -18.6, .10), s, d, (.75, .50, .28), 'Hull white', 1) for sx in (-1, 1)]; wires([P(.5, -19.3, .35), P(.9, -18.9, .30), P(1.6, -17.4, .22), P(3.0, -17.05, .28)], .022, 5, ties=.3)
part('ISS', 'HD_Solar_Arrays')
for ox in (33.58, 48.58): wing((ox, -13.5, 14.48), False); wing((ox, 23.89, -5.57), True); wing((-ox, -13.5, 16.01), False); wing((-ox, 22.56, -6.34), True)
part('ISS', 'HD_Roll_Out_Arrays'); IR = {}
for p, V, F, m in ALL:
    if 'iROSA' in p[-1]: IR.setdefault(p[-1][6:8], []).append((p[-1], V @ T_.T))
for nm, L in IR.items():
    g = lambda k: [v for n, v in L if k in n]; mid = lambda v: (v.min(0) + v.max(0)) / 2; r0, r1 = mid(g('root mandrel')[0]), mid(g('tip mandrel')[0]); d = unit(r1 - r0); L_ = np.linalg.norm(r1 - r0); s = np.cross(X_, d); s = s * np.sign(s @ SUN); Bw = np.stack([X_, d, np.cross(X_, d)], 1); flip = np.cross(X_, d) @ s < 0; P = lambda x, l, h=0.: r0 + X_ * x + d * l + s * h; l = np.linspace(.30, L_ - .25, 41); x = np.linspace(-2.95, 2.95, 13); sag = lambda x_, l_: -.05 * np.sin((l_ - .3) / (L_ - .55) * pi) * (1 - (x_ / 3.0) ** 2); Gd = np.array([[P(a, b, sag(a, b)) for b in l] for a in x]); uv = np.array([[[a, b] for b in l] for a in x]); grid(Gd, 'IROSA cells', uv, flip=flip); grid(Gd - s * .008, 'Beta cloth', flip=not flip); [grid(np.array([[P(a_, b + e, sag(a_, b) + .018) for e in (-.017, .017)] for a_ in x]), 'Copper', flip=flip) for b in l[1:-1:2]]
    for sx in (-1, 1): a = np.linspace(.35, 2 * pi - .35, 22); rb = np.stack([[P(sx * 3.13 + .085 * math.cos(g_ + (0 if sx > 0 else pi)) , b, .085 * math.sin(g_ + (0 if sx > 0 else pi))) for g_ in a] for b in np.linspace(.0, L_, 24)]); grid(rb, 'CFRP'); grid(rb[:, ::-1], 'CFRP'); [ring(P(sx * 3.13, b, 0), d, .092, .008, 'Kapton tape', 20, 5) for b in np.linspace(.8, L_ - .8, 12)]; lt(P(sx * 3.13, -.05, 0), d, [(0, -.20), (.13, -.20), (.15, -.15), (.15, .18), (.10, .24), (0, .24)], 'Titanium', 28); lt(P(sx * 3.13, L_, 0), d, [(0, -.10), (.11, -.10), (.12, 0), (.09, .06), (0, .07)], 'Titanium', 28)
    cy(P(-3.1, 0, 0), P(3.1, 0, 0), .16, 'Hull white', 36); [ring(P(x_, 0, 0), X_, .165, .010, 'Titanium', 36, 6) for x_ in np.linspace(-2.8, 2.8, 9)]; cy(P(-3.2, L_, 0), P(3.2, L_, 0), .13, 'Hull white', 32); bx(P(0, .18, .0), (5.8, .10, .06), 'Aluminium', Bw, .008); [oru(P(x_, -.10, -.14), -s, X_, (.45, .22, .14), 'Hull white', 2) for x_ in (-1.8, 1.8)]
    for v in g('mounting strut'): c_ = v.mean(0); vt = np.linalg.svd(v - c_, full_matrices=False)[2][0]; q = (v - c_) @ vt; strut(c_ + vt * q.min(), c_ + vt * q.max(), .045, 'Aluminium', 'Titanium', 14)
# ================================================================ quilted hulls
def quilt(prof, axis_c, th0=0., cols=8, mat='Quilt', cut=lambda y, a: False, nv=16, nu=16):
    """rows of blankets round a vertical body; prof = [(radius, height), ...] from top to bottom"""
    for (r0, y0), (r1, y1) in zip(prof[:-1], prof[1:]):
        for k in range(cols):
            a0, a1 = th0 + k * 2 * pi / cols + .012, th0 + (k + 1) * 2 * pi / cols - .012
            if cut((y0 + y1) / 2, (a0 + a1) / 2): continue
            t = np.linspace(.012, .988, nv); a = np.linspace(a0, a1, nu); G = np.array([[axis_c + C((r0 + (r1 - r0) * t_) * math.cos(a_), y0 + (y1 - y0) * t_, (r0 + (r1 - r0) * t_) * math.sin(a_)) for t_ in t] for a_ in a]); blanket(G, mat, .030, .42, tape='Beta cloth', buttons=3, flip=np.cross(G[1, 0] - G[0, 0], G[0, 1] - G[0, 0]) @ (G[0, 0] - axis_c - Y_ * ((G[0, 0] - axis_c) @ Y_)) < 0)
part('ISS', 'HD_Nauka'); nc = C(-.363, 0, -19.44); Np = lambda r, a, y: nc + C(r * math.cos(a), y, r * math.sin(a)); Nn = lambda a: C(math.cos(a), 0, math.sin(a))
quilt([(1.00, .08), (1.52, -1.10), (1.55, -2.45), (1.55, -4.20)], nc, .2, 8); quilt([(1.60, -4.32), (2.18, -6.05)], nc, .2, 10); quilt([(2.20, -6.22), (2.20, -8.0), (2.20, -9.85), (2.20, -11.62)], nc, .2, 12, cut=lambda y, a: False); quilt([(2.18, -11.75), (1.75, -12.7), (1.04, -13.34)], nc, .2, 10)
for r, y in ((1.05, .06), (1.58, -1.12), (1.58, -4.26), (2.23, -6.13), (2.23, -11.68), (1.10, -13.34)): lt(nc + Y_ * y, Y_, [(r - .06, -.05), (r + .02, -.05), (r + .035, -.03), (r + .035, .03), (r + .02, .05), (r - .06, .05)], 'Aluminium', 96); bolt_circle(nc + Y_ * (y + .05), Y_, r - .01, 48, .010)
port(nc + Y_ * .74, Y_); port(nc - Y_ * 13.99, -Y_)
for a, y, R_ in ((.35, -2.0, 1.55), (-1.9, -2.0, 1.55), (2.2, -8.85, 2.20), (1.2, -3.3, 1.55), (-.9, -7.2, 2.2)): e = Nn(a); c = Np(R_ + .02, a, y); lt(c, e, [(.30, 0), (.30, .05), (.25, .08), (.21, .08), (.20, .03)], 'Aluminium', 44); lt(c + e * .035, e, [(.20, 0), (0, .012)], 'Blue glass', 36); bolt_circle(c + e * .065, e, .265, 16, .010)
for a in np.arange(8) * pi / 4 + .39: rail(Np(1.60, a, -1.4), Np(1.60, a, -2.6), Nn(a)); rail(Np(1.60, a, -2.9), Np(1.60, a, -4.0), Nn(a))
for a in np.arange(10) * pi / 5 + .1: [rail(Np(2.245, a, y0), Np(2.245, a, y0 - 1.35), Nn(a)) for y0 in (-6.45, -8.15, -9.98)]
for y in (-7.95, -9.80): [tb([Np(2.33, a + t * .24, y) for t in np.linspace(0, 1, 8)], .0165, 'Rail gold', 8) for a in np.arange(16) * pi / 8]; [rod(Np(2.2, a, y), Np(2.33, a, y), .013, 'Rail gold') for a in np.arange(32) * pi / 16]
for a0 in (2.55, -2.55):                                   # curved radiators with coolant tubes
    a = np.linspace(a0 - .42, a0 + .42, 18); G = np.array([[Np(2.36, a_, y) for y in np.linspace(-6.6, -11.2, 8)] for a_ in a]); fl = np.cross(G[1, 0] - G[0, 0], G[0, 1] - G[0, 0]) @ Nn(a0) < 0; grid(G, 'OSR radiator', flip=fl); grid(G * 1. - np.array([[Nn(a_) * .03] * 8 for a_ in a]), 'Aluminium', flip=not fl); [tb([Np(2.372, a_, y) for y in (-6.62, -11.18)], .010, 'Aluminium', 6) for a_ in a[1::2]]; [tb([Np(2.375, a_, y) for a_ in a], .016, 'Aluminium', 8) for y in (-6.60, -11.2)]; [rod(Np(2.2, a_, y), Np(2.36, a_, y), .02, 'Titanium') for a_ in a[::4] for y in (-6.8, -9., -11.)]
for sx in (1, -1):                                         # two wings, four panels each
    h = nc + X_ * sx * 2.20 - Y_ * 10.625; motor(h, X_ * sx, .11, .35, 'Hull white'); limb(h + X_ * sx * .35, h + X_ * sx * .95, .055, 'Aluminium', 2); rod(h + X_ * sx * .9, h + X_ * sx * 8.4, .035, 'Aluminium', 10)
    for k in range(4):
        c = h + X_ * sx * (1.86 + k * 2.05); slab(rect(1.95, 3.58, r=.02), c + Y_ * .05, X_, -Z_, .028, 'Honeycomb', side='Aluminium', back='White paint', b=.003); grid(np.array([[c + Y_ * .084 + X_ * x - Z_ * z for z in (-1.76, 1.76)] for x in (-.95, .95)]), 'Navy cells', np.array([[[x, z] for z in (-1.76, 1.76)] for x in (-.95, .95)])); [bar(c + Y_ * .088 + X_ * x, (.018, 3.52, .006), 'Copper', np.stack([X_, -Z_, Y_], 1)) for x in (-.48, 0, .48)]; [bar(c + Y_ * .020 - Z_ * z, (1.9, .05, .04), 'Aluminium', np.stack([X_, -Z_, Y_], 1)) for z in (-1.2, 0, 1.2)]; [hinge(c + X_ * sx * -1.02 + Y_ * .05 - Z_ * z, -Z_, Y_, .16) for z in (-1.3, 1.3)]; bolt_rect(c + Y_ * .080, X_, -Z_, 1.90, 3.52, 6, 9, .008)
for a in (-.79, -2.35, 2.35, .79):                         # attitude thrusters
    e = Nn(a); c = Np(1.98, a, -12.15); B = np.stack([np.cross(Y_, e), Y_, e], 1); bx(c, (.62, .52, .34), 'Black anodised', B, .02); [lt(c + B @ A3(x_, y_, .17), e, [(.030, 0), (.030, .03), (.022, .05), (.050, .16), (.062, .20), (.056, .20), (.018, .05), (0, .05)], 'Niobium', 24) for x_ in (-.18, 0, .18) for y_ in (-.13, .13)]; [lt(c + B @ A3(s_ * .31, y_, .05), B[:, 0] * s_, [(.028, 0), (.020, .04), (.055, .17), (.049, .17), (0, .05)], 'Niobium', 22) for s_ in (-1, 1) for y_ in (-.13, .13)]; wires([c + B @ A3(.1, .26, 0), Np(2.05, a + .1, -11.9), Np(2.26, a + .15, -11.4)], .018, 4, ties=.15)
for a, y in ((-1.0, -11.05), (2.55 - 5.9, -11.05), (1.4, -11.05)): e = Nn(a); q = Np(2.2, a, y); limb(q, q + e * 1.30, .035, 'Aluminium', 2); dish(q + e * 1.36, unit(e + Y_ * -.2), .36, .4, 'White paint', 'White paint', 8, 'front'); limb(q + e * .15, q + e * .85 - Y_ * .45, .020, 'Aluminium', 0)
wires([Np(2.27, .75, -6.3), Np(2.29, .78, -8.5), Np(2.27, .72, -11.4)], .035, 6, ties=.35); wires([Np(1.60, -.45, -1.3), Np(1.62, -.40, -2.6), Np(1.62, -.48, -4.1), Np(2.26, -.45, -6.3)], .030, 5, ties=.3); [oru(Np(R_ + .03, a, y), Nn(a), Y_, s_, None, k) for a, y, R_, s_, k in ((-.2, -2.0, 1.55, (.5, .4, .22), 0), (.9, -8.9, 2.2, (.6, .45, .25), 1), (1.75, -7.2, 2.2, (.45, .45, .2), 2), (1.75, -10.6, 2.2, (.7, .4, .22), 0), (-.2, -10.6, 2.2, (.5, .5, .2), 3), (-1.7, -9.0, 2.2, (.55, .4, .24), 2), (.1, -7.1, 2.2, (.4, .4, .2), 0))]
part('ISS', 'HD_ERA'); eb = [C(-.36, -6.62, -21.85), C(-.36, -11.46, -21.85)]; el = C(-.36, -9.04, -23.18)
for q, y in ((eb[0], -6.62), (eb[1], -11.46)): lt(q, -Z_, [(.36, -.2), (.36, .02), (.30, .06), (.24, .06), (.24, .16), (.20, .20), (.20, .34), (0, .34)], 'Aluminium', 44); w0 = C(-.36, y, -22.45); joint(w0, X_, .21, .42, 'Hull white'); w1 = C(-.36, y, -22.86); joint(w1, Y_, .20, .40, 'Hull white'); bx((w0 + w1) / 2, (.24, .30, .30), 'Black anodised', None, .02); a, b = w1 + unit(el - w1) * .22, el - unit(el - w1) * .30; limb(a, b, .125, 'Beta cloth', 5, 'Aluminium'); arm_cable([a + X_ * .14, (a + b) / 2 + X_ * .16, b + X_ * .14], .016, 'White paint'); camera(w1 + X_ * .30, unit(C(0, -1 if y > -9 else 1, -.2)), (.13, .13, .2), .045, .09)
joint(el, X_, .30, .66, 'Hull white'); bx(el - Z_ * .28, (.34, .30, .26), 'Black anodised', None, .02)
# ---------------------------------------------------------------- Prichal
part('ISS', 'HD_Prichal'); pc = C(-.363, -15.73, -19.44); D5 = [-Y_, X_, -X_, Z_, -Z_]; free = lambda v: all(v @ d < .80 for d in D5 + [Y_])
for i in range(8):
    for k in range(12):
        t0, t1, a0, a1 = i * pi / 8 + .01, (i + 1) * pi / 8 - .01, k * pi / 6 + .01, (k + 1) * pi / 6 - .01; tm, am = (t0 + t1) / 2, (a0 + a1) / 2; f = lambda t, a: C(math.sin(t) * math.cos(a), math.cos(t), math.sin(t) * math.sin(a))
        if all(f(t, a) @ d < .84 for d in D5 + [Y_] for t in (t0, tm, t1) for a in (a0, am, a1)): G = np.array([[pc + f(t, a) * 1.72 for t in np.linspace(t0, t1, 14)] for a in np.linspace(a0, a1, 14)]); blanket(G, 'Quilt', .026, .36, tape='Beta cloth', buttons=2, flip=np.cross(G[1, 0] - G[0, 0], G[0, 1] - G[0, 0]) @ (G[0, 0] - pc) < 0)
sph(pc, 1.665, 'Hull white', 72)
for d in D5: lt(pc, d, [(1.06, 1.30), (1.12, 1.42), (1.12, 1.62), (1.05, 1.66), (1.05, 1.80)], 'Aluminium', 80); port(pc + d * 2.42, d); bolt_circle(pc + d * 1.62, d, 1.085, 40, .010)
lt(pc, Y_, [(1.06, 1.30), (1.10, 1.42), (1.02, 1.62), (.98, 1.98)], 'Aluminium', 80)
for sx in (-1, 1):
    for sz in (-1, 1): e = unit(X_ * sx + Z_ * sz); rail(pc + e * 1.78 + Y_ * .60, pc + e * 1.78 - Y_ * .60, e); [oru(pc + unit(e + Y_ * k_) * 1.74, unit(e + Y_ * k_), Y_, (.42, .36, .18), None, kk) for k_, kk in ((1.0, 0), (-1.0, 2))]
# ---------------------------------------------------------------- BEAM (axis along -z) and Bishop (axis along +x)
part('ISS', 'HD_BEAM'); bc = C(6.92, 0, 0); a = np.linspace(0, 2 * pi, 193); zb = np.linspace(-2.80, -6.74, 60); u = (zb - zb[0]) / (zb[-1] - zb[0]); r = 1.68 * np.clip(np.minimum(u / .10, (1 - u) / .10), 0, 1) ** .42 * .32 + 1.68 * .68 * np.clip(np.minimum((u + .03) / .05, (1.03 - u) / .05), 0, 1); r = np.minimum(r, 1.68); r[0] = 1.02; r[-1] = .62; fold = lambda a_, i: 1 + (.034 * np.abs(np.sin(a_ * 8)) ** .6 - .034 - .020 * np.exp(-((u[i] * 7) % 1 - .5) ** 2 * 60)) * np.clip(np.minimum(u[i], 1 - u[i]) * 8, 0, 1)
G = np.array([[bc + C(r[i] * fold(a_, i) * math.cos(a_), r[i] * fold(a_, i) * math.sin(a_), zb[i]) for i in range(60)] for a_ in a]); grid(G, 'Beta cloth', flip=np.cross(G[1, 30] - G[0, 30], G[0, 31] - G[0, 30]) @ (G[0, 30] - bc - Z_ * ((G[0, 30] - bc) @ Z_)) < 0); lt(bc + C(0, 0, -6.74), -Z_, [(.62, 0), (.60, .06), (.40, .10), (0, .11)], 'Aluminium', 48)
for z in np.linspace(-3.4, -6.1, 8): grid(np.array([[bc + C(1.692 * math.cos(a_), 1.692 * math.sin(a_), z + e) for e in (-.028, .028)] for a_ in a]), 'White paint', flip=False); grid(np.array([[bc + C(1.692 * math.cos(a_), 1.692 * math.sin(a_), z + e) for e in (.028, -.028)] for a_ in a]), 'White paint', flip=False)
for k in range(16): a_ = k * pi / 8; e = C(math.cos(a_), math.sin(a_), 0); tb([bc + e * 1.698 - Z_ * z for z in (3.25, 6.2)], .012, 'Hull white', 6)
cbm(bc + C(0, 0, -2.42), Z_ * -1.); lt(bc + C(0, 0, -2.32), -Z_, [(1.05, 0), (1.05, .40), (1.02, .50)], 'Aluminium', 72)
for k in range(6): a_ = k * pi / 3 + .3; e = C(math.cos(a_), math.sin(a_), 0); rail(bc + e * 1.70 - Z_ * 3.5, bc + e * 1.70 - Z_ * 4.4, e); wif(bc + e * 1.69 - Z_ * 5.4, e)
wires([bc + C(.9, .6, -2.4), bc + C(1.3, 1.05, -3.0), bc + C(1.25, 1.16, -4.4)], .022, 4, ties=.25)
part('ISS', 'HD_Bishop'); cbm(C(9.38, 0, 0), X_); lt(C(9.50, 0, 0), X_, [(1.08, 0), (1.11, .06), (1.11, 1.20), (1.06, 1.45), (.92, 1.66), (.60, 1.80), (0, 1.84)], 'Hull white', 88)
for k in range(8): a_ = k * pi / 4; G = np.array([[C(x, 1.13 * math.cos(b), 1.13 * math.sin(b)) for x in np.linspace(9.80, 10.62, 12)] for b in np.linspace(a_ + .02, a_ + pi / 4 - .02, 14)]); blanket(G, 'Silver Teflon', .022, .30, buttons=2, flip=np.cross(G[1, 0] - G[0, 0], G[0, 1] - G[0, 0]) @ C(0, math.cos(a_ + .4), math.sin(a_ + .4)) < 0)
for k in range(4): a_ = k * pi / 2 + pi / 4; e = C(0, math.cos(a_), math.sin(a_)); bx(C(10.75, 0, 0) + e * 1.22, (.42, .34, .24), 'Titanium', np.stack([X_, np.cross(e, X_), e], 1), .02); lt(C(10.75, 0, 0) + e * 1.34, e, [(.09, 0), (.09, .05), (.05, .07), (.05, .14), (0, .14)], 'Steel', 24); a2 = k * pi / 2; e2 = C(0, math.cos(a2), math.sin(a2)); rail(C(9.9, 0, 0) + e2 * 1.15, C(10.75, 0, 0) + e2 * 1.15, e2)
gf = C(11.34, 0, 0); lt(gf, X_, [(.26, 0), (.26, .03), (.06, .04), (.05, .12), (.012, .13), (.012, .34), (.022, .36), (0, .38)], 'Aluminium', 44); [slab([(.07, 0), (.24, 0), (.20, .07), (.07, .10)], gf + X_ * .035, C(0, math.cos(a_), math.sin(a_)), X_, .016, 'Aluminium') for a_ in (0, 2.09, 4.19)]; decal(gf + X_ * .045 + Y_ * .18, X_, Y_, .07, .07, 'Seam black'); wires([C(9.6, 1.0, .5), C(10.2, 1.12, .45), C(11.0, .95, .35)], .018, 4, ties=.2)
# ---------------------------------------------------------------- docking adapters for the ships
part('ISS', 'HD_Docking_Adapters')
for c, n in ((C(0, -.095, 20.43), Z_), (C(0, 4.60, 14.605), Y_)):
    B = basis(n); lt(c, n, [(1.26, 0), (1.26, .06), (1.18, .10), (1.18, .52), (1.10, .62), (1.04, .98), (1.00, 1.04), (.80, 1.04), (.80, .1)], 'Aluminium', 88); lt(c + n * .1, n, [(.80, -.1), (.80, .94)], 'Hull white', 72, flip=True)
    for k in range(10): a0 = k * pi / 5; G = np.array([[c + B @ polar(1.20, b, z) for z in np.linspace(.10, .52, 8)] for b in np.linspace(a0 + .02, a0 + pi / 5 - .02, 12)]); blanket(G, 'White MLI', .016, .24, buttons=1, flip=np.cross(G[1, 0] - G[0, 0], G[0, 1] - G[0, 0]) @ (G[0, 0] - c - n * ((G[0, 0] - c) @ n)) < 0)
    for k in range(12): a0 = k * pi / 6; e = B @ polar(1, a0); bx(c + e * 1.13 + n * .72, (.15, .13, .20), 'Titanium', np.stack([np.cross(n, e), e, n], 1), .012); bx(c + e * .98 + n * 1.06, (.07, .12, .05), 'Steel', np.stack([np.cross(n, e), e, n], 1), .006)
    ring(c + n * 1.17, n, .78, .055, 'Titanium', 80, 12); [strut(c + B @ polar(.74, k * pi / 3 + s_ * .30, 1.12), c + B @ polar(.70, k * pi / 3 + s_ * .02 + .52 * 0, .72), .020, 'Steel', 'Titanium', 10) for k in range(6) for s_ in (-1, 1)]
    for k in range(3): a0 = k * 2 * pi / 3 + .3; e = B @ polar(1, a0); slab([(-.24, 0), (.24, 0), (.13, .26), (.04, .31), (-.04, .31), (-.13, .26)], c + e * .76 + n * 1.19, np.cross(n, e), n * .95 - e * .30, .020, 'Aluminium', b=.004)
    bolt_circle(c + n * 1.04, n, .92, 40, .010); [lt(c + B @ polar(1.16, a0, .92), n, [(.045, 0), (.045, .10), (.03, .12), (0, .12)], 'Gold plate', 16) for a0 in (.7, 1.7, 2.8, 3.9, 5.2)]; decal(c + B @ polar(1.225, .9, .30), B @ polar(1, .9), n, .30, .30, 'Seam black'); wires([c + B @ polar(1.22, 2., .05), c + B @ polar(1.24, 2.5, .3), c + B @ polar(1.12, 3., .66)], .018, 4, ties=.15)
# ================================================================ radiators: tubes, frames and hinges on the NASA panels
part('ISS', 'HD_Radiators')
for p, V, F, m in ALL:
    if p[-1] in ('s0_ani_000_prim3_2', 's0_ani_000_prim3_4'):
        W, f = hdkit.weld(V @ T_.T, F, 1e-3); t, lo, hi = hdkit.shells(W, f)
        for k in range(len(lo)):
            q = W[np.unique(f[t == k])]; c = (q.min(0) + q.max(0)) / 2; c = q.mean(0); U = np.linalg.svd(q - c, full_matrices=False)[2]; L_ = [np.ptp((q - c) @ e) for e in U]
            if min(L_[0], L_[1]) < .8 or L_[2] > .4: continue
            u, v, n = U; c = c + sum(U[i] * ((q - c) @ U[i]).min() / 2 + U[i] * ((q - c) @ U[i]).max() / 2 for i in range(3)); a, b, h = L_[0] / 2, L_[1] / 2, L_[2] / 2
            for s_ in (-1, 1): R = np.stack([u, v, np.cross(u, v)], 1); [bar(c + n * s_ * (h + .004) + v * y, (a * 1.92, .022, .010), 'White paint', R) for y in np.linspace(-b * .84, b * .84, 11)]; [bar(c + n * s_ * (h + .006) + u * x, (.05, b * 1.96, .016), 'Aluminium', R) for x in (-a * .965, a * .965)]; [bar(c + n * s_ * (h + .006) + v * y, (a * 1.96, .05, .016), 'Aluminium', R) for y in (-b * .955, b * .955)]; rivets([c + n * s_ * (h + .014) + u * x * a * .965 + v * y for x in (-1, 1) for y in np.linspace(-b * .9, b * .9, 9)], [n * s_] * 18)
            for y in (-1, 1): lt(c + v * y * b * 1.0 + u * a - v * .10, v, [(0, 0), (.05, 0), (.05, .20), (0, .20)], 'Titanium', 14); tb([c + v * y * b * .8 + u * a * .97 + n * .08, c + v * y * b * .8 + u * a * 1.06 + n * .14, c + v * y * b * .8 + u * a * 1.16 + n * .08], .018, 'Steel', 8, 4)
# ================================================================ small hardware on the NASA hulls and trusses
KEEP = [(V, F) for p, V, F, m in ALL if not NEW(p) and not WING(p)]; tri = trimesh.Trimesh(np.concatenate([v[f].reshape(-1, 3) for v, f in KEEP]), np.arange(3 * sum(len(f) for v, f in KEEP)).reshape(-1, 3), process=False); caster = trimesh.ray.ray_pyembree.RayMeshIntersector(tri) if hasattr(trimesh.ray, 'ray_pyembree') else tri.ray
def survey(O, D):
    """rays from the grid of points O along D: hits, outward normals, mask of flat places"""
    sh = O.shape[:2]; o, d = O.reshape(-1, 3), D.reshape(-1, 3); P = np.full(o.shape, np.nan); Nn_ = np.zeros(o.shape); loc, ir, it = caster.intersects_location(o, d, multiple_hits=False); P[ir] = loc; n = tri.face_normals[it]; Nn_[ir] = n * -np.sign((n * d[ir]).sum(1))[:, None]; h = ((P - o) * d).sum(1).reshape(sh); P, Nn_ = P.reshape(*sh, 3), Nn_.reshape(*sh, 3); face = -(Nn_ * D).sum(-1); ok = np.isfinite(h) & (face > .93)
    for ax in (0, 1):
        for s_ in (-1, 1): ok &= np.abs(np.roll(h, s_, ax) - h) < .035
    return P @ T_.T, Nn_ @ T_.T, np.nan_to_num(ok).astype(bool), h
def dress(P, N_, ok, step, amount=1., rails='Rail gold', seams=0, boxes=(.55, .42, .22), seed=0):
    """steps along the second index are `step` metres; fills free flat places"""
    r = np.random.default_rng(seed); I, J = ok.shape; used = ~ok; fits = lambda i, j, a, b: i + a <= I and j + b <= J and not used[i:i + a, j:j + b].any()
    if seams:                                              # rows of rivets along the panel joints
        q = [(i, j) for i in range(I) for j in range(0, J, seams) if ok[i, j]] + [(i, j) for i in range(0, I, seams) for j in range(J) if ok[i, j]]; rivets([P[i, j] for i, j in q], [N_[i, j] for i, j in q], .013)
    n = int(ok.sum() * .020 * amount); m = max(3, int(round(1.05 / step)))
    for _ in range(n * 14):
        i, j = r.integers(0, I), r.integers(0, J); k = r.random()
        if k < .42 and fits(i, j, 2, m + 1): L_ = P[i, j + m] - P[i, j]; rail(P[i, j], P[i, j + m], N_[i, j + m // 2], rails); used[max(0, i - 1):i + 2, max(0, j - 1):j + m + 2] = True; n -= 1
        elif k < .52 and fits(i, j, 2, 2): wif(P[i, j], N_[i, j]); used[max(0, i - 1):i + 3, max(0, j - 1):j + 3] = True; n -= 1
        elif k < .86:
            w = int(math.ceil(boxes[0] / step)) + 1; dd = 3
            if fits(i, j, dd, w): c = P[i + dd // 2, j + w // 2]; s_ = np.array(boxes) * r.uniform(.6, 1., 3); wid = np.linalg.norm(P[i + dd - 1, j] - P[i, j]); s_[1] = min(s_[1], max(.16, wid * .85)); oru(c, N_[i + dd // 2, j + w // 2], P[i, j + 1] - P[i, j], s_, None, int(r.integers(0, 4))); used[max(0, i - 1):i + dd + 1, max(0, j - 1):j + w + 1] = True; n -= 1
        else:                                              # cable run
            e = j
            while e + 1 < J and not used[i, e + 1] and e - j < 40: e += 1
            if e - j > 6: Q = [P[i, q] + N_[i, q] * .022 for q in range(j, e + 1, 2)]; [tb([p_ + unit(np.cross(N_[i, j], P[i, j + 1] - P[i, j])) * o_ for p_ in Q], .013, c_, 6) for o_, c_ in ((-.030, 'White paint'), (0, 'Beta cloth'), (.030, 'Wire amber'))]; [bar(P[i, q] + N_[i, q] * .024, (.03, .11, .045), 'Aluminium', frame3(N_[i, q], P[i, j + 1] - P[i, j])) for q in range(j, e + 1, 5)]; used[i, j:e + 1] = True; n -= 1
        if n <= 0: break
part('ISS', 'HD_Module_Details')
# name: axis, centre, ends along the axis, outer radius of the rays, amount, colour of the rails
MOD = dict(unity=('z', (0, 0), (-3.3, 2.1), 4., 1.), destiny=('z', (0, 0), (2.5, 10.7), 4., 1.), harmony=('z', (0, 0), (11.4, 17.7), 4., 1.), leonardo=('z', (7.0, 0), (2.8, 8.4), 3.4, 1.), zarya=('z', (0, .73), (-17.8, -5.8), 4., .8), zvezda=('z', (0, .71), (-31.8, -18.4), 4.2, .8), columbus=('x', (0, 15.77), (-8.4, -2.4), 4., 1.), kibo=('x', (0, 15.77), (2.4, 12.4), 4., 1.), tranquility=('x', (0, 0), (2.4, 8.8), 3.6, 1.), quest=('x', (0, 0), (-7.6, -2.4), 3.6, .8), kibo_store=('y', (10.0, 15.77), (2.5, 5.7), 4., 1.), rassvet=('y', (.0, -6.8), (-6.1, -.8), 3., .8), poisk=('y', (0, -19.4), (2.2, 5.7), 3., .8))
for q, (nm, (ax, c, (l0, l1), R_, am)) in enumerate(MOD.items()):
    st = .125; l = np.arange(l0 + .1, l1 - .1, st); a = np.linspace(0, 2 * pi, 96, endpoint=False); A_, L_ = np.meshgrid(a, l, indexing='ij'); u, v = np.cos(A_), np.sin(A_); O = {'z': np.stack([c[0] + R_ * u, c[1] + R_ * v, L_], -1), 'x': np.stack([L_, c[0] + R_ * u, c[1] + R_ * v], -1), 'y': np.stack([c[0] + R_ * u, L_, c[1] + R_ * v], -1)}[ax]; D = {'z': np.stack([-u, -v, 0 * u], -1), 'x': np.stack([0 * u, -u, -v], -1), 'y': np.stack([-u, 0 * u, -v], -1)}[ax]
    P, N_, ok, h = survey(O, D); ok &= h < R_ - .9; ru = nm in ('zarya', 'zvezda', 'rassvet', 'poisk'); print(nm, 'flat', round(ok.mean(), 2), 'radius', round(float(np.nanmedian(R_ - h)), 2)); dress(P, N_, ok, st, am, 'Rail gold' if not ru else 'Yellow paint', 12, (.50, .40, .20), q)
part('ISS', 'HD_Truss_Details')
for q, (x0, x1) in enumerate(((-26.2, -6.8), (-6.8, 6.8), (6.8, 26.2), (27.4, 47.5), (-47.5, -27.4))):
    st = .15; x = np.arange(x0, x1, st)
    for k in range(12):                                    # the truss has six sides: look at it from every 30 degrees
        g = k * pi / 6; d = np.array([0, -math.cos(g), -math.sin(g)]); t = np.array([0, -math.sin(g), math.cos(g)]); Lg, Xg = np.meshgrid(np.arange(-2.7, 2.7, st), x, indexing='ij'); O = np.array([0, 4.87, 4.55]) - d * 4.6 + Lg[..., None] * t + Xg[..., None] * np.array([1., 0, 0]); P, N_, ok, h = survey(O, np.broadcast_to(d, O.shape)); ok &= h < 4.4; dress(P, N_, ok, st, 1.0, 'Rail gold', 8, (.60, .45, .24), 100 + q * 12 + k)
save(100., ao=16, cut=4.)
