"""Parts shared by the rover builders: wheels with real treads, motors, suspension arms, joints, cameras, warm bodies. Blender axes, metres, +Z up."""
from satkit import *
hdkit.LIB.update({'Rover white': hdkit._paint((.80, .80, .78), 31, .50, 0., .9, .045), 'Rover grey': hdkit._paint((.20, .205, .215), 32, .46, .25, .7), 'Wheel black': hdkit._machined((.30, .295, .29), 33, .44, .6), 'Wheel aluminium': hdkit._machined((.60, .60, .60), 34, .42, .6), 'Aerogel': hdkit._plain((.62, .74, .88), 0., .20, coat=.4), 'Orange foam': hdkit._paint((.78, .36, .10), 35, .85), 'Gold anodised': hdkit._machined((.72, .52, .22), 36, .38, .5), 'Dusty gold': hdkit._foilmat((.70, .52, .28), 37, 1.0, (.34, .30), strength=.7, metal=.85), 'Zhurong gold': hdkit._foilmat((.92, .60, .16), 38, 1.0, (.26, .28), strength=.8)})
def strip(P, side, up, w, h, mat, taper=.7):
    """bar with a trapezoid section along points P: side and up are vectors per point"""
    P, s, u = np.asarray(P, float), np.asarray(side, float), np.asarray(up, float); G = np.stack([P + s * w / 2, P + s * w / 2 * taper + u * h, P - s * w / 2 * taper + u * h, P - s * w / 2], 1); grid(G, mat, closev=True, flip=False); poly(G[0][::-1], mat); poly(G[-1], mat)
def rover_wheel(kind, R, W):
    """axis along +Z (outwards), centre of the tread at the origin"""
    hs = np.linspace(-W / 2, W / 2, 25); crown = lambda z: R - .022 * R * (2 * z / W) ** 2 * (2.4 if kind in ('msl', 'm2020') else 1.); t = max(.0025, R * .014)
    skin = {'msl': 'Wheel black', 'm2020': 'Wheel black', 'mer': 'Wheel black', 'soj': 'Wheel aluminium', 'zhu': 'Wheel aluminium'}[kind]
    lt((0, 0, 0), ez_, [(crown(z), z) for z in hs], skin, 180); lt((0, 0, 0), ez_, [(crown(z) - t, z) for z in hs], skin, 180, flip=True)
    for s in (-1, 1): lt((0, 0, 0), ez_, [(crown(W / 2) - R * .075, s * W * .5), (crown(W / 2) + .001, s * W * .5), (crown(W / 2) + .001, s * (W * .5 - .006)), (crown(W / 2) - R * .075, s * (W * .5 - .006))][::s], skin, 180, closed=True)
    n, hh, ww = {'msl': (24, .0075, .0050), 'm2020': (48, .0068, .0042), 'mer': (50, .0050, .0030), 'soj': (34, .0100, .0016), 'zhu': (20, .0080, .0050)}[kind]
    def tread(z):
        q = z / W
        return {'msl': .155 * (abs(((q + .5) * 3) % 2 - 1) - .5) * 2 * .55, 'm2020': .075 * math.sin(q * pi * 1.0), 'mer': 0., 'soj': .0, 'zhu': .20 * abs(q) * 2 - .1}[kind]
    m = 37 if kind == 'msl' else 25; z = np.linspace(-W / 2 * .995, W / 2 * .995, m); a = np.array([tread(q) for q in z]); r = np.array([crown(q) for q in z]) - .0006; P = np.stack([r * np.cos(a), r * np.sin(a), z], 1); T = np.gradient(P, axis=0); U = np.stack([np.cos(a), np.sin(a), 0 * a], 1); S = np.cross(T, U); S /= np.linalg.norm(S, axis=1, keepdims=True)
    copies(('tread', kind, R), lambda: strip(P, S, U, ww * 1.4, hh, 'Steel' if kind == 'soj' else skin, .55), [(rotz(k * 2 * pi / n), (0, 0, 0)) for k in range(n)])
    if kind in ('msl', 'm2020'):
        lt((0, 0, 0), ez_, [(crown(0) - .034, W * .06), (crown(0) - t, W * .06), (crown(0) - t, W * .085), (crown(0) - .030, W * .085)][::-1], skin, 180, closed=True)
        if kind == 'msl':                                    # odometry marks: J P L in Morse code
            for i, (dz, long) in enumerate(((-.12, 0), (-.03, 1), (.05, 1), (.13, 1), (-.12, 0), (-.03, 1), (.07, 1), (.15, 0), (-.12, 0), (-.03, 1), (.07, 0), (.15, 0))): g = 1.30 + (i // 4) * .075; q = A3(math.cos(g), math.sin(g), 0) * (crown(dz) + .0005) + ez_ * dz * W * 2.2; bx(q, (.004, .012, W * (.115 if long else .05)), 'Black paint', rotz(g), .001)
        k = 10 if kind == 'msl' else 9; rr = np.linspace(R * .27, R - .016, 26); u = (rr - rr[0]) / (rr[-1] - rr[0]); g = .52 * np.sin(u * pi * 1.0) * (1 - .35 * u) + .10 * u; C = np.stack([rr * np.cos(g), rr * np.sin(g), np.full(26, W * .072) + .012 * np.sin(u * pi)], 1); T = np.gradient(C, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True); Nn = np.cross(T, ez_)
        def spoke():
            h, th = W * .055, .0045; G = np.stack([C + Nn * th / 2 + ez_ * h, C - Nn * th / 2 + ez_ * h, C - Nn * th / 2 - ez_ * h, C + Nn * th / 2 - ez_ * h], 1); grid(G, 'Titanium', closev=True, flip=False); poly(G[0], 'Titanium'); poly(G[-1][::-1], 'Titanium'); bx(C[-1] + A3(.004, 0, 0), (.010, .035, W * .13), 'Titanium', rotz(g[-1]), .001); bolt_at([C[-1] - A3(math.cos(g[-1]), math.sin(g[-1]), 0) * .002 + ez_ * s * W * .045 for s in (-1, 1)], -A3(math.cos(g[-1]), math.sin(g[-1]), 0), .0026)
        copies(('spoke', kind), spoke, [(rotz(i * 2 * pi / k), (0, 0, 0)) for i in range(k)])
        lt((0, 0, 0), ez_, [(0, W * .16), (R * .13, W * .16), (R * .15, W * .15), (R * .15, W * .12), (R * .30, W * .115), (R * .30, W * .02), (R * .28, 0), (0, 0)][::-1], 'Titanium', 64); bolt_circle((0, 0, W * .115), ez_, R * .23, 10, .0030); bolt_circle((0, 0, W * .16), ez_, R * .10, 6, .0024)
        lt((0, 0, 0), -ez_, [(R * .30, 0), (R * .30, W * .10), (R * .26, W * .12), (R * .26, W * .30), (R * .29, W * .31), (R * .29, W * .36), (R * .20, W * .38), (R * .20, W * .72), (R * .17, W * .74), (0, W * .74)], 'Rover grey', 64); bolt_circle((0, 0, -W * .335), -ez_, R * .245, 12, .0026); wires([(R * .20, 0, -W * .70), (R * .24, 0, -W * .82), (R * .10, .02, -W * .95)], .006, 4, plug=False)
    elif kind == 'mer':
        lt((0, 0, 0), ez_, [(0, W * .20), (R * .24, W * .20), (R * .30, W * .16), (R * .30, W * .05)][::-1], 'Aluminium', 56); lt((0, 0, 0), ez_, [(R * .30, W * .08), (R * .93, W * .30)], 'Orange foam', 96, flip=True); lt((0, 0, 0), ez_, [(R * .30, W * .06), (R * .93, W * .27)], 'Wheel black', 96)
        def arc():
            u = np.linspace(0, 1, 24); rr = R * (.30 + .64 * u); g = 1.35 * u ** .8; C = np.stack([rr * np.cos(g), rr * np.sin(g), W * (.085 + .225 * u)], 1); T = np.gradient(C, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True); N_ = np.cross(T, ez_); G = np.stack([C + N_ * .0055 + ez_ * .010, C - N_ * .0055 + ez_ * .010, C - N_ * .0055 - ez_ * .004, C + N_ * .0055 - ez_ * .004], 1); grid(G, 'Wheel black', closev=True, flip=False)
        copies(('merarc',), arc, [(rotz(i * 2 * pi / 9), (0, 0, 0)) for i in range(9)]); bolt_circle((0, 0, W * .20), ez_, R * .18, 8, .0020); lt((0, 0, W * .20), ez_, [(R * .10, 0), (R * .10, .006), (0, .008)], 'Steel', 28); lt((0, 0, 0), -ez_, [(R * .92, W * .10), (R * .30, W * .02), (0, W * .02)], 'Wheel black', 96, flip=True); lt((0, 0, 0), -ez_, [(R * .30, 0), (R * .30, W * .22), (R * .24, W * .26), (R * .24, W * .75), (0, W * .76)], 'Rover grey', 48)
    elif kind == 'soj':
        lt((0, 0, 0), ez_, [(0, W * .30), (R * .22, W * .30), (R * .24, W * .22), (R * .90, W * .34), (R * .95, W * .40)][::-1], 'Wheel aluminium', 96); lt((0, 0, 0), ez_, [(R * .95, W * .37), (R * .90, W * .31), (R * .24, W * .19), (0, W * .19)][::-1], 'Wheel aluminium', 96, flip=True)
        for i in range(8): g = i * pi / 4; lt(polar(R * .58, g, W * .284), unit(A3(-.0 * math.cos(g), 0, 1)), [(R * .115, 0), (R * .115, .0012), (0, .0012)], 'Black paint', 28); ring(polar(R * .58, g, W * .288), ez_, R * .118, .0011, 'Aluminium', 28, 6)
        bolt_circle((0, 0, W * .30), ez_, R * .15, 6, .0012); lt((0, 0, 0), -ez_, [(R * .28, -W * .19), (R * .28, W * .30), (R * .22, W * .34), (R * .22, W * .72), (0, W * .73)], 'Rover grey', 40)
        for q in (-W * .2, 0, W * .2): ring((0, 0, q), ez_, crown(q) + .0003, .0006, 'Steel', 120, 5)
    else:                                                    # Zhurong: open mesh cage with a machined hub
        for i in range(60):
            g = i * pi / 30; tb([polar(crown(z_) - .0045, g + s * z_ / W * .8, z_) for z_ in np.linspace(-W / 2, W / 2, 13)] if (s := (1 if i % 2 else -1)) else 0, .0009, 'Steel', 5)
        for i in range(8): g = i * pi / 4; e = polar(1, g); G = [polar(R * u, g + .35 * math.sin(u * pi), W * (.10 + .10 * math.sin(u * pi))) for u in np.linspace(.26, .97, 14)]; tb(G, .0052, 'Wheel aluminium', 10); tb([p - ez_ * W * .30 for p in G], .0040, 'Wheel aluminium', 8)
        lt((0, 0, 0), ez_, [(0, W * .24), (R * .20, W * .24), (R * .28, W * .16), (R * .28, -W * .24), (0, -W * .24)][::-1], 'Wheel aluminium', 56); bolt_circle((0, 0, W * .24), ez_, R * .14, 8, .0022); lt((0, 0, 0), -ez_, [(R * .24, W * .20), (R * .24, W * .85), (0, W * .86)], 'Aluminium', 44)
def motor(c, d, r, L, mat='Rover grey', cap='Aluminium', conn=True):
    """gear motor: stepped housing with flanges, screws, cooling grooves, connector"""
    c, d = np.asarray(c, float), unit(d); lt(c, d, [(0, 0), (r * 1.05, 0), (r * 1.12, L * .02), (r * 1.12, L * .10), (r, L * .11), (r, L * .42), (r * 1.10, L * .43), (r * 1.10, L * .50), (r * .86, L * .51), (r * .86, L * .90), (r * .78, L * .93), (r * .78, L), (0, L)], mat, 48)
    for z in (.10, .50): bolt_circle(c + d * L * z, d, r * 1.02, 10, max(.0016, r * .045))
    for k in range(6): lt(c + d * L * (.56 + k * .05), d, [(r * .86, 0), (r * .93, .0004), (r * .93, L * .016), (r * .86, L * .02)], mat, 44)
    lt(c + d * L, d, [(r * .40, -.001), (r * .40, L * .03), (0, L * .035)], cap, 28)
    if conn: B = basis(d); p = c + d * L * .75 + B[:, 0] * r * .9; lt(p, B[:, 0], [(0, 0), (r * .26, 0), (r * .26, r * .4), (r * .32, r * .42), (r * .32, r * .7), (0, r * .72)], cap, 20)
def joint(c, d, r, w, mat='Rover grey'):
    """arm joint: drum between two flanges, axis d"""
    c, d = np.asarray(c, float), unit(d); lt(c - d * w / 2, d, [(0, 0), (r * .8, 0), (r, w * .06), (r, w * .22), (r * .90, w * .24), (r * .90, w * .76), (r, w * .78), (r, w * .94), (r * .8, w), (0, w)], mat, 56); [bolt_circle(c + d * s * w / 2, d * s, r * .62, 8, max(.0018, r * .05)) for s in (-1, 1)]; [lt(c + d * s * w / 2, d * s, [(r * .30, 0), (r * .30, w * .06), (0, w * .07)], 'Aluminium', 28) for s in (-1, 1)]
def limb(a, b, r, mat='Rover grey', collars=3, end='Titanium', r2=None):
    """thick tube with machined sockets and clamp collars (suspension arms, robot arms)"""
    a, b = np.asarray(a, float), np.asarray(b, float); d = unit(b - a); L = np.linalg.norm(b - a); r2 = r2 or r; lt(a, d, [(r * .9, 0), (r * 1.25, r * .2), (r * 1.25, r * 1.6), (r, r * 2.0), (r2, L - r2 * 2.0), (r2 * 1.25, L - r2 * 1.6), (r2 * 1.25, L - r2 * .2), (r2 * .9, L)], mat, 36); [bolt_circle(p + q * r * .9, u_, r * 1.28, 1, .003) for p, q, u_ in ()]
    for t in np.linspace(.2, .8, collars): rr = r + (r2 - r) * t; lt(a + d * L * t, d, [(rr, -.010), (rr * 1.10, -.009), (rr * 1.10, .009), (rr, .010)], end, 36); B = basis(d); bx(a + d * L * t + B[:, 0] * rr * 1.14, (.012, .022, .018), end, B, .001); bolt_at([a + d * L * t + B[:, 0] * rr * 1.14 + B[:, 1] * .011], B[:, 1], .0022)
def arm_cable(pts, r=.008, mat='Kapton tape', n=0):
    P = spline(pts, 10); tb(P, r, mat, 10)
    s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]); T = np.gradient(P, axis=0)
    for t in np.arange(.06, s[-1], .10): j = np.searchsorted(s, t); lt(P[j], T[j], [(r, -.004), (r * 1.35, -.003), (r * 1.35, .003), (r, .004)], 'White paint', 14)
def camera(c, d, s=(.05, .05, .08), r=.018, L=.05, mat='Black anodised', lens='Blue glass', up=ez_):
    """camera head: box, stepped lens tube, glass, screws"""
    c, d = np.asarray(c, float), unit(d); B = basis(d, up); bx(c, s, mat, B, .003); bolt_rect(c + d * s[2] / 2, B[:, 0], B[:, 1], s[0] * .8, s[1] * .8, 2, 2, .0016); o = c + d * s[2] / 2; lt(o, d, [(r * 1.25, 0), (r * 1.25, L * .25), (r * 1.05, L * .28), (r * 1.05, L * .75), (r * 1.2, L * .78), (r * 1.2, L), (r * 1.0, L), (r * .92, L * .55)], mat, 40); lt(o + d * L * .55, d, [(r * .92, 0), (r * .5, L * .12), (0, L * .16)], lens, 36); dsub(c - d * s[2] / 2, -d, B[:, 0], min(.03, s[0] * .6), cable=1)
def warm_box(x0, x1, y0, y1, z0, z1, mat='Rover white', th=.022, skip=(), ribs=True):
    """open-topped chassis tray: walls with pockets and stringers, floor; returns nothing"""
    W, D, H = x1 - x0, y1 - y0, z1 - z0; cx, cy_, cz = (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2; slab(rect(W, D, r=.02), (cx, cy_, z0 + th / 2), ex_, ey_, th, mat, back='Aluminium' if False else mat, b=.003); bolt_rect((cx, cy_, z0), ex_, -ey_, W * .94, D * .94, 9, 12, .0034)
    for n, c, w in ((ex_, (x1, cy_, cz), D), (-ex_, (x0, cy_, cz), D), (ey_, (cx, y1, cz), W), (-ey_, (cx, y0, cz), W)):
        if tuple(n) in skip: continue
        n = A3(*n); c = A3(*c); u = np.cross(ez_, n); slab(rect(w - .002, H, r=.004), c - n * th / 2, u, ez_, th, mat, b=.002); bolt_rect(c, u, ez_, w * .97, H * .88, max(6, int(w / .10)), 4, .0032)
        if ribs: [bx(c - n * (th + .010) + u * (k - 3.5) * w / 8, (.020, .010, H * .92), 'Aluminium', rotz(math.atan2(n[1], n[0])), .001) for k in range(8)]; [bx(c - n * (th + .008) + ez_ * z, (.016, w * .95, .012), 'Aluminium', rotz(math.atan2(n[1], n[0])), .001) for z in (-H * .3, 0, H * .3)]
