"""Parts shared by the satellite builders (on top of tools/telescopes_hd/hdkit.py): body walls, travelling-wave tubes, waveguides,
filters, feed horns, offset reflectors, solar wings, apogee and ion engines, flags. Metres, Blender axes, +Z up."""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'telescopes_hd'))
from hdkit import *
import hdkit
A3 = lambda *p: np.array(p, float)
ex_, ey_, ez_ = A3(1, 0, 0), A3(0, 1, 0), A3(0, 0, 1)

# ---------------------------------------------------------------- more materials
def _flag(name, n=1024):                                     # Turkish flag, proportions of the flag law (1 : 1.5)
    h, w = n * 2 // 3, n; y, x = np.mgrid[:h, :w].astype(np.float32) / h; y = 1 - y; c = np.ones((h, w, 3), np.float32) * rgb(.62, .012, .016)
    moon = (np.hypot(x - .5, y - .5) < .25) & (np.hypot(x - .5625, y - .5) > .2); s2 = np.zeros_like(moon); px, py = x - .8208, y - .5
    for i in range(5): b = pi + i * 2 * pi / 5; u = px * math.cos(b) + py * math.sin(b); v = np.abs(-px * math.sin(b) + py * math.cos(b)); s2 |= (u > -.035) & (v < (.125 - u) * math.tan(pi / 10))       # star = five long triangles
    c[moon | s2] = (.86, .86, .85); material(name, metal=0., rough=.42, tex=image(name + ' colour', c[::-1]), tile=0)
def _label(name, n=1024):
    c = np.ones((n // 4, n, 3), np.float32) * rgb(.82, .82, .80); material(name, tex=image(name + ' colour', c), rough=.5, tile=0)
hdkit.LIB.update({'Flag': _flag, 'White cells': hdkit._cells((.04, .08), (.020, .026, .070)), 'Blue cells': hdkit._cells((.04, .06), (.012, .045, .21)), 'Navy cells': hdkit._cells((.04, .08), (.014, .036, .165)), 'Dark cells': hdkit._cells((.04, .08), (.013, .014, .040)), 'Bronze Kapton': hdkit._foilmat((.42, .22, .09), 71, 1.1, (.22, .26), metal=.9), 'Copper MLI': hdkit._foilmat((.78, .36, .16), 81, 1.0, (.2, .28)),
    'Tungsten': hdkit._plain((.16, .15, .15), 1., .42), 'Niobium': hdkit._plain((.20, .19, .21), .9, .38), 'Ceramic': hdkit._plain((.80, .78, .72), 0., .5), 'Orange paint': hdkit._paint((.88, .37, .06), 15, .5), 'Beige paint': hdkit._paint((.62, .52, .36), 16, .6), 'Green anodised': hdkit._paint((.05, .22, .12), 17, .4, .4, .5), 'Xenon CFRP': hdkit._plain((.022, .022, .025), .2, .22, coat=.6), 'Brass': hdkit._plain((.72, .52, .22), 1., .28), 'Lamp red': hdkit._plain((.4, .02, .01), 0., .4, emit=(.9, .05, .02))})

def frame(n, up=ez_): n = unit(n); u = np.cross(up, n); u = unit(u) if np.linalg.norm(u) > 1e-6 else ex_; return n, u, np.cross(n, u)      # normal, horizontal, vertical
def decal(c, n, up, w, h, mat='Flag'):
    n, u, v = frame(n, up); G = flat(np.asarray(c, float), u, v, w, h, 2, 2); grid(G, mat, np.array([[[0, 0], [0, 1.]], [[1., 0], [1., 1.]]]))
def wall(c, n, W, H, skin='Gold MLI', up=ez_, th=.028, amp=.012, res=56, pipes=0, harness=True, osr=(.72, .70), inserts=True, back='Honeycomb', buttons=2, holes=(), border='Gold MLI'):
    """honeycomb panel looking along n: skin outside (blanket, 'OSR radiator' = quartz mirrors on a foil border, or a paint), bolts, heat pipes and harness inside"""
    c = np.asarray(c, float); n, u, w = frame(n, up); R = np.stack([u, w, n], 1); slab(rect(W, H), c - n * th / 2, u, w, th, back, b=.002, holes=[rect(a, b, x, y) if b else circle(a, 40, x, y) for a, b, x, y in holes])
    if inserts: bolt_rect(c + n * .001, u, w, W * .97, H * .97, max(4, int(W / .13)), max(4, int(H / .13)), .0036)
    if skin == 'OSR radiator':
        blanket(flat(c + n * .002, u, w, W * .97, H * .97, res, res), border, amp * .5, .16); bx(c + n * .015, (W * osr[0], H * osr[1], .010), 'Aluminium', R); grid(flat(c + n * .0215, u, w, W * osr[0] * .985, H * osr[1] * .985, 2, 2), 'OSR radiator'); bolt_rect(c + n * .020, u, w, W * osr[0] * .995, H * osr[1] * .995, 10, 8, .0026)
    elif skin and any(k in skin for k in ('MLI', 'Kapton', 'Teflon')): blanket(flat(c + n * .003, u, w, W * .975, H * .975, max(20, int(W / .03)), max(20, int(H / .03))), skin, amp, .2, buttons=buttons)
    elif skin: grid(flat(c + n * .001, u, w, W * .97, H * .97, 2, 2), skin)
    if pipes: heat_pipes(c - n * (th + .010), -u, w, W * .86, H * .84, pipes)
    if harness:
        k = [-W * .42, -W * .28, W * .10, W * .40]; wires([c - n * (th + .030) + u * k[0] - w * H * .42, c - n * (th + .034) + u * k[1] - w * H * .05, c - n * (th + .034) + u * k[2] + w * H * .02, c - n * (th + .030) + u * k[3] + w * H * .40], .009, 6)
def deck(z, W, D, s=1, skin='Black Kapton', th=.028, hole=0., amp=.010, holes=()):
    """horizontal plate at height z, looking up (s = 1) or down"""
    H = ([circle(hole, 48)] if hole else []) + [rect(a, b, x, y) for a, b, x, y in holes]; slab(rect(W, D), (0, 0, z), ex_, ey_, th, 'Honeycomb', holes=H, b=.002)
    for t in (.97, .55): bolt_rect((0, 0, z + s * th / 2), ex_, ey_ * s, W * t, D * t, max(5, int(W * t / .14)), max(5, int(D * t / .14)), .0034)
    if skin:
        if not hole: blanket(flat((0, 0, z + s * (th / 2 + .003)), ex_, ey_ * s, W * .975, D * .975, max(20, int(W / .03)), max(20, int(D / .03))), skin, amp, .2, buttons=3)
        else:
            for sx, sy, w, d in ((0, 1, W, (D - 2 * hole) / 2 - .02), (0, -1, W, (D - 2 * hole) / 2 - .02), (1, 0, (W - 2 * hole) / 2 - .02, 2 * hole + .01), (-1, 0, (W - 2 * hole) / 2 - .02, 2 * hole + .01)):
                blanket(flat((sx * (W - w) / 2 * .99, sy * (D - d) / 2 * .99, z + s * (th / 2 + .003)), ex_, ey_ * s, w * .97, d * .97, max(16, int(w / .03)), max(12, int(d / .03))), skin, amp, .2, buttons=2)
def rectube(pts, w, h, mat='Aluminium', up=ez_, k=6, flanges=True):
    """waveguide: rectangular pipe along points (bends smoothed), flanges with screws at both ends"""
    P = spline(pts, k) if k and len(pts) > 2 else np.asarray(pts, float); T = np.gradient(P, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True) + 1e-12; x = basis(T[0], up)[:, 0]; X = []
    for t in T: x = x - t * (x @ t); x /= np.linalg.norm(x) + 1e-12; X.append(x)
    X = np.array(X); Y = np.cross(T, X); G = np.stack([P + X * sx * w / 2 + Y * sy * h / 2 for sx, sy in ((1, 1), (-1, 1), (-1, -1), (1, -1))], 1); grid(G, mat, closev=True, flip=True)
    if flanges:
        for p, t, x, y in ((P[0], T[0], X[0], Y[0]), (P[-1], -T[-1], X[-1], Y[-1])): R = np.stack([x, np.cross(t, x), t], 1); bx(p + t * .003, (w * 1.7, h * 2.1, .006), mat, R, .001); bolt_at([p + t * .006 + x * sx * w * .68 + np.cross(t, x) * sy * h * .8 for sx in (-1, 1) for sy in (-1, 1)], t, .0020)
def twt(c, d, n, L=.34, mat='Copper'):
    """travelling-wave tube: electron gun, helix body with magnets, finned collector, base plate, high-voltage cable, output flange"""
    c, d, n = np.asarray(c, float), unit(d), unit(n); s = np.cross(n, d); R = np.stack([d, s, n], 1); r = L * .062; a = c - d * L / 2 + n * r * 1.6
    bx(c + n * .003, (L * 1.06, r * 3.4, .006), 'Alodine', R, .001); bolt_at([c + d * x * L * .49 + s * y * r * 1.4 + n * .006 for x in (-1, -.35, .35, 1) for y in (-1, 1)], n, .0024)
    lt(a, d, [(0, 0), (r * .9, 0), (r, r * .2), (r, L * .20), (r * .6, L * .22), (r * .6, L * .68)], 'Steel', 28); lt(a + d * L * .68, d, [(r * .6, 0), (r * 1.15, .004), (r * 1.15, L * .30), (r * .8, L * .32), (0, L * .32)], mat, 28)
    for k in range(11): lt(a + d * L * (.235 + k * .040), d, [(r * .6, 0), (r * .98, .0006), (r * .98, L * .026), (r * .6, L * .027)], 'Tungsten' if k % 2 else 'Aluminium', 24)
    for k in range(8): lt(a + d * L * (.70 + k * .034), d, [(r * 1.15, 0), (r * 1.55, .0004), (r * 1.55, .0026), (r * 1.15, .003)], mat, 28)
    for x in (.12, .84): bx(a + d * L * x - n * r * .7, (L * .05, r * 2.6, r * 1.9), 'Alodine', R, .001)
    rectube([a + d * L * .66 + n * r * .5, a + d * L * .66 + n * r * 2.6], .022, .012, 'Aluminium', d, 0); wires([a - d * .002, a - d * L * .08, a - d * L * .12 - n * r + s * r * 2, c - d * L * .3 + s * r * 3.2 + n * .012], .0045, 1, ('Wire red',), 6, .5, False)
def filterbank(c, d, n, k=8, r=.020, h=.07, mat='Aluminium', gap=2.5):
    """output multiplexer: round resonator cans with tuning screws on both sides of a common waveguide"""
    c, d, n = np.asarray(c, float), unit(d), unit(n); s = np.cross(n, d); L = k * r * gap; rectube([c - d * (L / 2 + .03) + n * .02, c + d * (L / 2 + .03) + n * .02], .024, .013, mat, n, 0); bx(c + n * .004, (L + .05, r * 8.6, .006), 'Alodine', np.stack([d, s, n], 1), .001)
    M = [(np.stack([d, s * q, n * 1.], 1) if q > 0 else np.stack([-d, -s, n], 1), c + d * ((i + .5) * r * gap - L / 2) + s * q * r * 2.4 + n * .008) for i in range(k) for q in (-1, 1)]
    def can():
        lt((0, 0, 0), (0, 0, 1), [(r * 1.12, 0), (r * 1.12, .004), (r, .005), (r, h * .48), (r * 1.1, h * .48), (r * 1.1, h * .54), (r, h * .54), (r, h), (r * 1.12, h), (r * 1.12, h + .004), (0, h + .004)], mat, 28); bolt_circle((0, 0, h + .004), (0, 0, 1), r * .98, 8, .0014)
        for a in (.6, 2.2, 3.9): cy(polar(r, a, h * .25), polar(r * 1.35, a, h * .25), .0022, 'Brass', 8); cy(polar(r, a, h * .75), polar(r * 1.35, a, h * .75), .0022, 'Brass', 8)
        lt((0, 0, h + .004), (0, 0, 1), [(.003, 0), (.003, .008), (0, .008)], 'Brass', 8)
    copies(('can', r, h, mat), can, M)
def horn(c, d, r, L, mat='Alodine', corr=14, omt=True, throat=.22, n=56):
    """corrugated feed horn, c = mouth centre, looks along d; polariser, junction and two waveguide ports behind"""
    c, d = np.asarray(c, float), unit(d); o = c - d * L; f = lambda t: r * (throat + (1 - throat) * t ** 1.25); T = np.linspace(0, 1, 26); lt(o, d, [(f(t) + .0035, L * t) for t in T] + [(r * 1.10, L * .985), (r * 1.10, L), (r, L)], mat, n)
    pr = []
    for k in range(corr): t0, t1 = 1 - k / corr * .82, 1 - (k + .55) / corr * .82; pr += [(f(t0), L * t0), (f(t0) * .86, L * t0 - .0005), (f(t0) * .86, L * t1), (f(t1), L * t1)]
    lt(o, d, pr + [(f(.12) * .8, L * .12), (0, L * .10)], mat, n); bolt_circle(o + d * L, d, r * 1.05, 14, .0018)
    if omt:
        q = f(0) + .003; lt(o, -d, [(q * 1.7, 0), (q * 1.7, .006), (q, .007), (q, L * .30), (q * 1.5, L * .31), (q * 1.5, L * .34), (q, L * .35), (q, L * .55), (0, L * .55)], mat, 28); bolt_circle(o - d * .006, -d, q * 1.45, 6, .0018); B = basis(d)
        rectube([o - d * L * .45 + B[:, 0] * q, o - d * L * .45 + B[:, 0] * (q + .035), o - d * L * .62 + B[:, 0] * (q + .06), o - d * L * .95 + B[:, 0] * (q + .06)], .020, .011, 'Aluminium', B[:, 1]); rectube([o - d * L * .28 + B[:, 1] * q, o - d * L * .30 + B[:, 1] * (q + .035), o - d * L * .60 + B[:, 1] * (q + .06), o - d * L * .95 + B[:, 1] * (q + .06)], .020, .011, 'Aluminium', B[:, 0])
def offset_dish(F, side, f, x0, a, mat='White paint', back='CFRP', ax=ez_, shaped=.0, ribs=True, squash=1., hinge_at=None, arm='CFRP', seed=1):
    """offset paraboloid with its focus F and axis `ax`; side = direction in which it stands beside the axis; x0 = distance of the aperture centre from the axis, a = aperture radius.
    hinge_at = point on the body for the deployment arm"""
    F, ax, s = np.asarray(F, float), unit(ax), unit(side); s = unit(s - ax * (s @ ax)); t = np.cross(ax, s); rng = np.random.default_rng(seed); ph = rng.random(6) * 6
    def S(x, y, off=0.):
        r2 = x * x + y * y; z = r2 / 4 / f; n = np.stack([-x / 2 / f, -y / 2 / f, np.ones_like(x)], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True); w = shaped * (np.sin(x / a * 3.1 + ph[0]) * np.cos(y / a * 3.7 + ph[1]) + .5 * np.sin(x / a * 6 + y / a * 5 + ph[2])); P = np.stack([x, y, z + w], -1) + n * off; return F - ax * f + P[..., 0:1] * s + P[..., 1:2] * t + P[..., 2:3] * ax
    rho, th = np.linspace(0, 1, 30), np.linspace(0, 2 * pi, 120, endpoint=False); Q, H = np.meshgrid(rho, th, indexing='ij'); X, Y = x0 + a * Q * np.cos(H), a * squash * Q * np.sin(H); tk = max(.010, a * .014); grid(S(X, Y), mat, closev=True); grid(S(X, Y, -tk), back, closev=True, flip=True)
    rim = np.stack([S(x0 + a * k * np.cos(th), a * squash * k * np.sin(th), o) for k, o in ((1, 0), (1.006, -.002), (1.006, -tk + .002), (1, -tk))], 0); grid(rim, back, closev=True)
    if ribs:                                                 # back structure: ring and cross beams
        h = a * .07
        for k in (.34, .72): P0 = S(x0 + a * k * np.cos(th), a * squash * k * np.sin(th), -tk); P1 = S(x0 + a * k * np.cos(th), a * squash * k * np.sin(th), -tk - h); P2 = S(x0 + a * (k - .022) * np.cos(th), a * squash * (k - .022) * np.sin(th), -tk - h); P3 = S(x0 + a * (k - .022) * np.cos(th), a * squash * (k - .022) * np.sin(th), -tk); grid(np.stack([P0, P1, P2, P3], 1), back, closev=False, closeu=True)
        for i in range(8):
            q = i * pi / 4 + pi / 8; l = np.linspace(.0, .97, 16); hh = h * np.interp(l, [0, .6, 1], [1, 1, .35]); e = np.array([-math.sin(q), math.cos(q)]) * a * .010; c_ = lambda sg, o: S(x0 + a * l * math.cos(q) + sg * e[0], a * squash * l * math.sin(q) + sg * e[1], o); G = np.stack([c_(1, -tk), S(x0 + a * l * math.cos(q) + e[0], a * squash * l * math.sin(q) + e[1], -tk) - ax * hh[:, None], S(x0 + a * l * math.cos(q) - e[0], a * squash * l * math.sin(q) - e[1], -tk) - ax * hh[:, None], c_(-1, -tk)], 1); grid(G, back, closev=True)
        for q in np.linspace(0, 2 * pi, 6, endpoint=False) + .3: p = S(np.array(x0 + a * .72 * math.cos(q)), np.array(a * squash * .72 * math.sin(q)), -tk - h); lt(p, -ax, [(.030, 0), (.030, .006), (.016, .008), (.016, .035), (0, .035)], 'Titanium', 20)
        for q in np.linspace(0, 2 * pi, 40, endpoint=False): pass
    if hinge_at is not None:
        H0 = np.asarray(hinge_at, float); E = [S(np.array(x0 - a * .34), np.array(k * a * squash * .30), -tk - a * .07) for k in (-1, 1)]; hinge(H0 + s * .02, t, ax, .20); lt(H0, s, [(0, -.03), (.075, -.03), (.075, .012), (.055, .02), (0, .02)], 'Alodine', 32); bolt_circle(H0 + s * .012, s, .064, 8, .003)
        for e in E: strut(H0 + s * .05 + t * (.05 if (e - H0) @ t > 0 else -.05), e, .018, arm, 'Titanium', 18)
        strut(H0 + s * .05 - ax * .02, S(np.array(x0 - a * .02), np.array(0.), -tk - a * .07), .016, arm, 'Titanium', 18); wires([H0 + s * .03, H0 + s * .12 - ax * .04, (E[0] + E[1]) / 2 - ax * .02], .006, 3)
    return S(np.array(x0), np.array(0.))
def wing(root, d, n, k, pw, ph, gap=.03, cells='Solar cells', back='CFRP', yoke=.9, arm=.35, th=.022, bend=0., drive=True, ypts=.36):
    """solar wing: drive with slip ring, CFRP yoke, k panels joined by hinges with synchronising cables. root = point on the body, d = along the wing, n = to the sun, pw = panel size along the wing, ph = across"""
    root, d, n = np.asarray(root, float), unit(d), unit(n); v = np.cross(n, d); R = np.stack([d, v, n], 1)
    if drive:
        lt(root, d, [(0, -.05), (.10, -.05), (.10, .012), (.085, .020), (.085, .055), (.060, .060), (.060, .11), (.045, .115), (.045, .16), (0, .16)], 'Alodine', 40); bolt_circle(root + d * .012, d, .092, 12, .0032); bolt_circle(root + d * .06, d, .073, 8, .0028)
    a = root + d * .15; p1 = root + d * arm; hub = p1; cy(a, hub, .030, 'CFRP', 24); lt(hub - d * .03, d, [(.030, 0), (.044, .004), (.044, .05), (.030, .054)], 'Titanium', 28); q = root + d * (arm + yoke)
    for s in (-1, 1): strut(hub + v * s * .02, q + v * s * ph * ypts, .020, 'CFRP', 'Titanium', 20)
    cy(q - v * ph * (ypts + .08), q + v * ph * (ypts + .08), .020, 'CFRP', 20); strut(hub + d * yoke * .5 - v * ph * ypts * .5, hub + d * yoke * .5 + v * ph * ypts * .5, .014, 'CFRP', 'Titanium', 16, False); wires([a + n * .035, hub + n * .05, hub + d * yoke * .5 + v * ph * ypts * .42 + n * .03, q + v * ph * ypts * .8 + n * .03, q + d * .06 + v * ph * ypts * .8 - n * .02], .010, 6)
    for i in range(k):
        c = q + d * (gap + pw / 2 + i * (pw + gap)); panel(c, d, v, pw, ph, cells, back, th)
        for s in (-1, 1): hinge(q + d * (i * (pw + gap) + gap * .5) + v * s * ph * ypts, v, -n, .11); 
        tb([q + d * (i * (pw + gap)) + v * ph * .1 - n * .04, q + d * (i * (pw + gap) + gap + .08) + v * ph * .1 - n * .035], .003, 'Steel', 6)
        for s in (-1, 1): lt(c + d * pw * .40 * s + v * ph * .44 + n * (th / 2 + .001), n, [(.016, 0), (.016, .010), (0, .012)], 'Black anodised', 16)
def apogee(p, d, L=.55, mat='Niobium'):
    """400 N apogee engine: radiation-cooled bell, chamber, injector, valves, heat-shield plate"""
    p, d = np.asarray(p, float), unit(d); r = L * .30; B = basis(d); pr = [(r * (.16 + .84 * math.sin(x * pi / 2) ** .92), L * (.36 + .64 * x)) for x in np.linspace(0, 1, 30)]; lt(p, d, [(r * .30, L * .10), (r * .34, L * .14), (r * .34, L * .26), (r * .16, L * .36)] + pr + [(r * 1.02, L), (r * 1.02, L * .985)] + [(a - .003, b) for a, b in pr[::-1]] + [(r * .14, L * .36), (r * .3, L * .24), (0, L * .14)], mat, 72)
    for k in (.52, .68, .84): i = int((k - .36) / .64 * 29); ring(p + d * pr[i][1], d, pr[i][0] + .001, .0022, mat, 72, 6)
    lt(p, d, [(0, 0), (r * .62, 0), (r * .62, L * .03), (r * .42, L * .04), (r * .42, L * .10), (0, L * .10)], 'Titanium', 40); bolt_circle(p + d * L * .03, d, r * .54, 12, .0030)
    for s in (-1, 1): q = p + B[:, 0] * s * r * .30; lt(q, -d, [(.020, 0), (.020, .03), (.026, .032), (.026, .085), (.016, .09), (.010, .12), (0, .12)], 'Steel', 24); tb([q - d * .12, q - d * .16, q - d * .18 + B[:, 0] * s * .10, q - d * .10 + B[:, 0] * s * .26], .0055, 'Steel', 10, 8); wires([q - d * .06 + B[:, 1] * .026, q - d * .05 + B[:, 1] * .08, q + B[:, 1] * .16], .004, 2, k=6)
    for k in range(3): a = k * 2 * pi / 3 + .5; strut(p + B @ polar(r * .5, a), p + B @ polar(r * 1.25, a, -L * .12), .010, 'Titanium', 'Titanium', 14, False)
def ion(p, d, R=.10, up=ez_):
    """Hall-effect thruster: magnet poles, ceramic channel with a faint glow ring, hollow cathodes, gimbal plate"""
    p, d = np.asarray(p, float), unit(d); B = basis(d, up); L = R * 1.0; lt(p, d, [(0, -L), (R, -L), (R, -L * .85), (R * .80, -L * .82), (R * .80, -L * .2), (R, -L * .16), (R, 0), (R * .74, 0)], 'Steel', 56); lt(p, d, [(R * .74, 0), (R * .74, -.004), (R * .72, -L * .5), (R * .46, -L * .5), (R * .44, -.004), (R * .44, 0)], 'Ceramic', 56); lt(p, d, [(R * .44, 0), (R * .10, 0), (R * .08, -.01), (0, -.01)], 'Steel', 40); lt(p - d * L * .5, d, [(R * .72, .001), (R * .46, .001)], 'Copper', 56)
    for k in range(4): a = k * pi / 2 + pi / 4; cy(p + B @ polar(R * .90, a, -L * .84), p + B @ polar(R * .90, a, -L * .16), R * .13, 'Copper', 20)
    bolt_circle(p, d, R * .88, 8, .003)
    for s in (-1, 1): c = p + B @ A3(s * R * .32, R * 1.18, -L * .25); e = unit(d - B[:, 1] * .55); lt(c, e, [(0, -R * .4), (R * .10, -R * .4), (R * .10, R * .34), (R * .03, R * .36), (0, R * .34)], 'Steel', 20); bx(c - d * R * .3 - B[:, 1] * R * .12, (R * .18, R * .22, R * .12), 'Alodine', B, .001)
    slab(rect(R * 2.9, R * 2.9, r=R * .3), p - d * (L + .008), B[:, 0], B[:, 1], .012, 'Aluminium', b=.001); bolt_rect(p - d * (L + .002), B[:, 0], B[:, 1], R * 2.5, R * 2.5, 4, 4, .003); wires([p - d * L * .9 + B[:, 0] * R * .9, p - d * (L + .05) + B[:, 0] * R * 1.5, p - d * (L + .15) + B[:, 0] * R * .6], .008, 4)
def tc_horn(c, d, r=.045, L=.12, mast=.35):
    """command and telemetry antenna on a mast"""
    c, d = np.asarray(c, float), unit(d); cy(c, c + d * mast, .012, 'CFRP', 16); lt(c, d, [(0, 0), (.04, 0), (.04, .008), (.018, .012), (.014, .03)], 'Aluminium', 28); bolt_circle(c + d * .008, d, .031, 6, .0026); o = c + d * mast; lt(o, d, [(0, 0), (.022, .002), (.022, .03), (r, L), (r * 1.1, L), (r * 1.1, L + .004), (r * .96, L + .004), (.017, .04), (0, .04)], 'White paint', 36); tb([c + A3(.03, 0, 0), c + d * .04 + A3(.02, 0, 0), c + d * mast * .9 + A3(.016, 0, 0)], .004, 'Copper', 8, 8)
def sun_sensor(c, n, s=.05):
    n, u, w = frame(n, ez_ if abs(np.asarray(n, float)[2]) < .9 else ey_); R = np.stack([u, w, n], 1); bx(np.asarray(c, float) + n * s * .3, (s * 1.4, s, s * .6), 'Black anodised', R); bx(np.asarray(c, float) + n * s * .62, (s * 1.1, s * .7, .003), 'Blue glass', R, .0005); bolt_at([np.asarray(c, float) + u * x * s * .8 + n * .003 for x in (-1, 1)], n, .0022); bx(np.asarray(c, float) + n * .002, (s * 2, s * .6, .004), 'Aluminium', R, .001)
def tube(z0, z1, r, mat='CFRP', th=.012, windows=0, a0=0., a1=2 * pi, ribs=5):
    """central load-carrying cylinder with ring frames; a0..a1 leaves it open so that the tanks can be seen"""
    lt((0, 0, 0), ez_, [(r, z0), (r, z1), (r - th, z1), (r - th, z0)], mat, 144, a0, a1, closed=True)
    for z in np.linspace(z0 + .012, z1 - .012, ribs): lt((0, 0, z), ez_, [(r, -.012), (r + .030, -.012), (r + .030, -.007), (r + .005, -.004), (r + .005, .004), (r + .030, .007), (r + .030, .012), (r, .012)], 'Alodine', 144, a0, a1, closed=True); k = np.linspace(a0, a1, 36)[1:-1]; bolt_at(np.stack([(r + .020) * np.cos(k), (r + .020) * np.sin(k), 0 * k + z + .012], 1), ez_, .0034)
def adapter(z, r, d=-1):
    """launch adapter ring with clamp-band profile"""
    lt((0, 0, z), (0, 0, d), [(r - .05, 0), (r, 0), (r + .004, .03), (r - .004, .07), (r + .022, .10), (r + .022, .115), (r - .02, .118), (r - .035, .06), (r - .05, .02)], 'Alodine', 144, closed=True); bolt_circle((0, 0, z + d * .004), (0, 0, d), r - .025, 48, .004)
    for k in range(3): a = k * 2.094 + .3; cy(polar(r - .10, a, z), polar(r - .10, a, z + d * .09), .016, 'Steel', 18); bx(polar(r - .10, a, z + d * .004), (.07, .07, .008), 'Aluminium', rotz(a))
_once = [0]
def placed(fn, c, d=None, up=ez_, R=None):
    """build something along +Z around the origin and put it at c looking along d (or turned by R)"""
    _once[0] += 1; copies(('once', _once[0]), fn, [(np.eye(3) if d is None and R is None else basis(d, up) if R is None else np.asarray(R, float), np.asarray(c, float))])
def cassegrain(R, L, hole=.22, shell='CFRP', wrap=None, vanes=7, tubes=(0., 2 * pi), body='SiC', spider=4, sec=.24, baffle=True, front='Black paint', cell=None, lip=True, wall_=.008, barrel=True, optics=True):
    """mirror telescope along +Z, primary mirror vertex at z = 0: barrel with ring frames and light baffles, light-weighted primary, secondary on a spider, inner baffle tube"""
    a0, a1 = tubes; r0 = R * 1.12; F = L * 2.9
    if barrel:
        lt((0, 0, 0), ez_, [(r0, -R * .30), (r0, L), (r0 - wall_, L), (r0 - wall_, -R * .30)], shell, 128, a0, a1, closed=True); grid(around([(r0 - wall_ - .001, -R * .28), (r0 - wall_ - .001, L - .004)], a0, a1, 128, 8), 'Black paint', flip=True)
        for z in np.linspace(-R * .28, L - .008, 5): lt((0, 0, z), ez_, [(r0, -.008), (r0 + .014, -.008), (r0 + .014, .008), (r0, .008)], 'Black anodised' if shell == 'CFRP' else 'Aluminium', 128, a0, a1, closed=True); k = np.linspace(a0, a1, 26)[:-1]; bolt_at(np.stack([(r0 + .007) * np.cos(k), (r0 + .007) * np.sin(k), 0 * k + z + .008], 1), ez_, .0022)
        if wrap:
            n = max(3, int((a1 - a0) / .8))
            for k in range(n): a, b = a0 + (a1 - a0) * k / n, a0 + (a1 - a0) * (k + 1) / n; blanket(around([(r0 + .016, -R * .27), (r0 + .016, L * .97)], a + .01, b - .01, 50, 60), wrap, .008, .14, buttons=2)
        for z in np.linspace(.18 * L, .95 * L, vanes): lt((0, 0, z), ez_, [(r0 - wall_, -.0015), (r0 - wall_, .002), (R * 1.015, R * .035), (R * 1.015, R * .034), (r0 - wall_ - .004, -.0015)][::-1], 'Black paint', 128, a0, a1, closed=True)

    if optics:
        ribbed_mirror((0, 0, 0), ez_, R, R * hole, F, R * .20, 'Mirror', body, cell or R * .22)
        for k in range(3): a = k * 2 * pi / 3 + .4; c = polar(R * 1.03, a, -R * .11); bx(c, (.022, R * .16, R * .12), 'Titanium', rotz(a), .001); [cy(c + rotz(a) @ A3(0, s * R * .06, -R * .05), c + rotz(a) @ A3(-R * .06, s * R * .02, -R * .22), .004, 'Titanium', 10) for s in (-1, 1)]
        zs = L * .84; secondary((0, 0, zs), R * sec, F * .42, 'Mirror', body); r1 = R * sec * 1.12; zz = zs + R * sec * .9
        for k in range(spider): a = k * 2 * pi / spider + .39; lineup(polar(r1, a, zz), polar(r0 - wall_, a, zz + .004), .0025, R * sec * .7, 'Black anodised')
        if baffle: lt((0, 0, 0), ez_, [(R * hole * .92, 0), (R * hole * .92, L * .05), (R * hole * .62, L * .42), (R * hole * .60, L * .42), (R * hole * .88, L * .05), (R * hole * .88, 0)], 'Black anodised', 64, closed=True); [lt((0, 0, L * (.06 + k * .045)), ez_, [(R * hole * (.90 - k * .035), 0), (R * hole * (.98 - k * .035), .001), (R * hole * (.90 - k * .035), .002)], 'Black anodised', 48) for k in range(8)]
        slab(circle(r0, 96), (0, 0, -R * .30), ex_, ey_, .016, 'Honeycomb', holes=[circle(R * hole * .9, 40)], b=.002); bolt_circle((0, 0, -R * .30 - .008), -ez_, r0 * .93, 30, .003)
    if lip and barrel: lt((0, 0, L), ez_, [(r0 - wall_, 0), (r0 + .010, 0), (r0 + .010, .008), (r0 - wall_, .012)], 'Aluminium' if front != 'Black paint' else 'Black anodised', 128, closed=True)
def tray(c, w, d, h, boards=2, seed=1, mat='Alodine', conns=6, side=-1):
    """milled electronics tray: floor, walls with pockets, circuit boards with parts, connectors, lifting ears"""
    c = np.asarray(c, float); t = .006; rng = np.random.default_rng(seed); bx(c + (0, 0, t / 2), (w, d, t), mat); 
    for s in (-1, 1): bx(c + (s * (w / 2 - t / 2), 0, h / 2), (t, d, h), mat); bx(c + (0, s * (d / 2 - t / 2), h / 2), (w - 2 * t, t, h), mat); [bx(c + (s * (w / 2 + .002), (k - 1.5) * d * .23, h / 2), (.004, d * .17, h * .62), 'Aluminium', None, .001) for k in range(4)]
    for x in (-1, 0, 1): [cy(c + (x * w * .46, y * d * .46, .006), c + (x * w * .46, y * d * .46, h + .003), .009, 'Aluminium', 16) for y in (-1, 1)]
    bolt_at([c + (x * w * .46, y * d * .46, h + .003) for x in (-1, 0, 1) for y in (-1, 1)], ez_, .0034)
    for i in range(conns): dsub(c + (((i + .5) / conns - .5) * w * .86, side * d / 2, h * .55), (0, side, 0), ex_, min(.045, w / conns * .55), cable=1 if i % 2 else None)
    for b in range(boards):
        bw = w * .88 / boards; x = ((b + .5) / boards - .5) * w * .90; z = .026; bx(c + (x, 0, z), (bw * .95, d * .86, .0024), 'Circuit board', None, .0004); [cy(c + (x + sx * bw * .43, sy * d * .39, .005), c + (x + sx * bw * .43, sy * d * .39, z + .006), .004, 'Brass', 10) for sx in (-1, 1) for sy in (-1, 1)]
        for _ in range(26): a, e = rng.uniform(.010, .036, 2); p = c + (x + rng.uniform(-.38, .38) * bw, rng.uniform(-.36, .36) * d, z + .004); q = rng.random(); bx(p, (a, e, .006), 'Black anodised' if q < .7 else 'Gold plate' if q < .85 else 'Aluminium', None, .0006)
        for _ in range(9): p = c + (x + rng.uniform(-.4, .4) * bw, rng.uniform(-.38, .38) * d, z); lt(p, ez_, [(.005, 0), (.005, .013), (.0045, .014), (0, .014)], 'Blue paint' if rng.random() < .5 else 'Kapton tape', 14)
        bx(c + (x, d * .30, z + .010), (bw * .5, d * .12, .018), 'Aluminium', None, .001)
def rod(c, d, L=.30, r=.008):
    """magnetic torque rod with end mounts"""
    c, d = np.asarray(c, float), unit(d); lt(c - d * L / 2, d, [(0, 0), (r, .001), (r, L - .001), (0, L)], 'Kapton tape', 20); [lt(c + d * s * L * .40, d, [(r, -.008), (r * 1.6, -.008), (r * 1.6, .008), (r, .008)], 'Aluminium', 20) for s in (-1, 1)]
    for s in (-1, 1): p = c + d * s * L * .40; bx(p - ez_ * r * 1.6, (r * 3.4, r * 3.4, r * 1.6), 'Aluminium', basis(ez_, d) if abs(d[2]) < .9 else None, .001)
def helix(c, d, r=.016, L=.20, turns=6, cone=True, wire='Copper'):
    """helical antenna on a cone or cup"""
    c, d = np.asarray(c, float), unit(d); B = basis(d); z0 = .0
    if cone: lt(c, d, [(.05, 0), (.052, .004), (.018, .105), (.012, .110), (0, .110)], 'Aluminium', 40); bolt_circle(c + d * .002, d, .058, 6, .0024); lt(c, d, [(.045, -.002), (.066, -.002), (.066, .003), (.045, .003)], 'Aluminium', 40, closed=True); z0 = .108
    cy(c + d * z0, c + d * (z0 + L), .0045, 'Black anodised', 14); a = np.linspace(0, turns * 2 * pi, turns * 26); tb(np.stack([r * np.cos(a), r * np.sin(a), z0 + .008 + a / a[-1] * (L - .016)], 1) @ B.T + c, .0016, wire, 7); lt(c + d * (z0 + L), d, [(0, -.004), (.007, -.004), (.007, .008), (0, .010)], 'White paint', 18)
    for k in range(5): z = z0 + .02 + k * (L - .04) / 4; cy(c + d * z - B[:, 0] * r, c + d * z + B[:, 0] * r, .0012, 'White paint', 6)
def whip(c, d, L=.35, r=.0022):
    c, d = np.asarray(c, float), unit(d); lt(c, d, [(.018, 0), (.018, .006), (.010, .010), (.010, .028), (.006, .034), (0, .034)], 'Black anodised', 24); cy(c + d * .03, c + d * L, r, 'Steel', 10); sph(c + d * L, r * 2, 'Steel', 12)
def patch_antenna(c, n, s=.08, up=ez_, mat='White paint'):
    n, u, w = frame(n, up); R = np.stack([u, w, n], 1); c = np.asarray(c, float); bx(c + n * .004, (s * 1.25, s * 1.25, .008), 'Aluminium', R); bx(c + n * .011, (s, s, .008), mat, R, .001); bx(c + n * .0155, (s * .62, s * .62, .0014), 'Gold plate', R, .0003); lt(c + n * .016, n, [(.004, 0), (.004, .002), (0, .003)], 'Steel', 12); bolt_at([c + u * x * s * .56 + w * y * s * .56 + n * .008 for x in (-1, 1) for y in (-1, 1)], n, .0024)
