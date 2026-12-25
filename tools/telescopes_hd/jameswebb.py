"""James Webb Space Telescope (2021). 6.5 m segmented beryllium mirror, five-layer sunshield 21 x 14 m. Here +X = where the telescope looks, +Z = cold side."""
from hdkit import *
w = np.array([0, 0, 1.]); X = np.array([1., 0, 0]); Y = np.array([0, 1., 0])
# --- sunshield: five membranes, every one a little smaller and flatter
corners = np.array([(10.4, 1.9), (10.4, -1.9), (3.6, -6.2), (-.6, -7.1), (-5.8, -5.2), (-10.6, -1.7), (-10.6, 1.7), (-5.8, 5.2), (-.6, 7.1), (3.6, 6.2)])[::-1]
def outline(k, m=26):
    s = 1 - .028 * k; C = corners * s; P = []
    for i in range(len(C)):
        a, b = C[i], C[(i + 1) % len(C)]; t = np.linspace(0, 1, m, endpoint=False)[:, None]; q = a * (1 - t) + b * t; q = q - unit(q.mean(0)) * (np.sin(pi * t) * np.linalg.norm(b - a) * .055); P.append(q)       # scalloped edges
    return np.vstack(P)
lay = [('Sunshield_Layer_1', -1.10, 'Sunshield membrane', 'Sunshield violet'), ('Sunshield_Layer_2', -.80, 'Sunshield membrane', 'Sunshield violet'), ('Sunshield_Layer_3', -.52, 'Sunshield membrane', 'Sunshield membrane'), ('Sunshield_Layer_4', -.26, 'Sunshield membrane', 'Sunshield membrane'), ('Sunshield_Layer_5', 0., 'Sunshield membrane', 'Sunshield membrane')]
def height(p, k): r = np.abs(p[..., 1]) / 7.1; x = np.abs(p[..., 0]) / 10.6; return -(.10 + .13 * (4 - k)) * (r ** 1.4) * 1.6 - .35 * x ** 2 * (.4 + .15 * (4 - k)) + .30 * np.exp(-((p[..., 0] / 2.2) ** 2 + (p[..., 1] / 2.2) ** 2))
for k, (nm, z, top, bot) in enumerate(lay):
    part('Sunshield', nm, (0, 0, -.75 * (4 - k) - (0 if k == 4 else .2))); O = outline(k); t = np.concatenate([np.linspace(.10, .9, 26), np.linspace(.92, 1, 8)]); Pxy = O[:, None] * t[None, :, None]; A = np.arctan2(O[:, 1], O[:, 0]); wr = .010 * np.sin(A * 46)[:, None] * t[None] ** 2 + .007 * np.sin(A * 101 + 2)[:, None] * t[None] ** 3
    Z = z + height(Pxy, k) + wr + .030 * n3(np.dstack([Pxy * .9, 0 * Pxy[..., :1] + k * 3.3])); P = np.dstack([Pxy, Z]); P = np.concatenate([P, P[:1]]); UV = np.dstack([P[..., 0], P[..., 1]]); f = np.cross(P[1, 0] - P[0, 0], P[0, 1] - P[0, 0])[2] < 0
    lazy(top); lazy(bot); grid(P, top, UV, flip=f); grid(P - w * .004, bot, UV, flip=not f)
    tb(P[:-1, -1], .016, 'Kapton tape', 8, closed=True); tb(P[:-1, 0], .020, 'Kapton tape', 8, closed=True)
    for c in corners * (1 - .028 * k): q = np.array([*c, 0]); q[2] = z + height(c[None], k)[0]; d = unit(np.array([*c, 0])); slab([(-.10, -.16), (.16, -.05), (.16, .05), (-.10, .16)], q + w * .004, d, np.cross(w, d), .010, 'Titanium'); tb([q + d * .15, q + d * .45 - w * .02], .006, 'Steel', 8); cy(q + d * .40, q + d * .48, .025, 'Alodine', 16)
# --- booms and pallets
part('Booms_and_Trim_Flap', 'Sunshield_Booms', (0, 0, -4.6)); zb = -1.42
for s in (-1, 1):                                            # fore and aft pallet frames
    pts = [(1.75 * s, -1.35), (10.75 * s, -1.75), (10.75 * s, 1.75), (1.75 * s, 1.35)]; P = [np.array([x, y, zb - .012 * abs(x)]) for x, y in pts]
    for i in range(4): strut(P[i], P[(i + 1) % 4], .085, 'CFRP', 'Titanium', 24)
    n = 6; L = lambda t, i: P[0 if i else 3] * (1 - t) + P[1 if i else 2] * t
    for k in range(n): t0, t1 = k / n, (k + 1) / n; strut(L(t0, k % 2), L(t1, 1 - k % 2), .045, 'CFRP'); strut(L(t1, 0), L(t1, 1), .040, 'CFRP')
    for k in range(5): q = P[1] * (1 - k / 4) + P[2] * k / 4; bx(q + (0, 0, .10), (.18, .22, .16), 'Alodine'); cy(q + (0, 0, .16), q + (0, 0, .95 - .1 * abs(k - 2)), .022, 'CFRP', 14)
    [bx((s * 1.75, y, zb), (.22, .30, .26), 'Titanium', None, .01) for y in (-1.35, 1.35)]
    q = np.array([0, s * .95, zb + .05]); cy(q, q + Y * s * .8, .16, 'Black anodised', 40)                # telescoping mid-booms
    for k in range(5): y0, y1 = 1.6 + k * 1.10, 1.6 + (k + 1) * 1.10 + .04; lt((0, s * y0, zb + .05), (0, s, 0), [(.135 - k * .014, 0), (.135 - k * .014, y1 - y0)], 'CFRP', 40); lt((0, s * y0, zb + .05), (0, s, 0), [(.12 - k * .014, -.03), (.155 - k * .014, -.03), (.155 - k * .014, .05), (.12 - k * .014, .05)], 'Aluminium', 40, closed=True)
    e = np.array([0, s * 7.15, zb + .05]); bx(e, (3.4, .14, .14), 'CFRP'); [cy(e + X * (k - 2) * .72 + w * .05, e + X * (k - 2) * .72 + w * (1.25 - k * .02), .020, 'CFRP', 14) for k in range(5)]; [bx(e + X * (k - 2) * .72, (.16, .20, .18), 'Alodine') for k in range(5)]
part('Booms_and_Trim_Flap', 'Aft_Momentum_Flap', (-2.0, 0, -3.2)); c = np.array([-11.75, 0, -2.05]); d = unit((-.82, 0, -.57)); n = np.cross(d, Y); blanket(flat(c, d, Y, 2.0, 2.3, 60, 60) if n[2] > 0 else flat(c, Y, d, 2.3, 2.0, 60, 60), 'Sunshield membrane', .015, .4, back='Sunshield violet'); [strut(c - d * 1.0 + Y * y, c + d * 1.0 + Y * y, .028, 'CFRP') for y in (-1.1, 0, 1.1)]; [strut(c + d * x - Y * 1.12, c + d * x + Y * 1.12, .022, 'CFRP') for x in (-.98, .98)]; [hinge(c - d * 1.02 + Y * y, Y, w, .3) for y in (-.8, .8)]
# --- 18 mirror segments
C0 = np.array([.55, 0, 5.05]); RC = 15.88; pitch = 1.325; ax = [(q, r) for q in range(-2, 3) for r in range(-2, 3) if 0 < max(abs(q), abs(r), abs(q + r)) <= 2]; ax.sort(key=lambda a: (max(abs(a[0]), abs(a[1]), abs(a[0] + a[1])), math.atan2(a[1] * 1.732 / 2, a[0] + a[1] / 2)))
hexp = [(.754 * math.cos(a), .754 * math.sin(a)) for a in np.linspace(0, 2 * pi, 6, endpoint=False)]
for i, (q, r) in enumerate(ax):
    y, z = pitch * r * .8660254, pitch * (q + r / 2); y, z = z * 0 + pitch * .8660254 * r, pitch * (q + r / 2); rr = math.hypot(y, z); c = C0 + np.array([rr * rr / 2 / RC, y, z]); n = unit(np.array([1., -y / RC, -z / RC])); u = unit(np.cross(w, n)); v = np.cross(n, u)          # u horizontal, v up, n to the front
    part('Primary_Mirror', f'Mirror_Segment_{i + 1:02d}', (2.55 + .10 * (i % 3), y * .42, z * .42)); g = np.linspace(0, 1, 15); 
    for s in range(6):                                       # polished gold face, slightly concave
        a, b = np.array(hexp[s]), np.array(hexp[(s + 1) % 6]); G = np.array([[(a * (1 - t) + b * t) * m for t in np.linspace(0, 1, 11)] for m in g]); K = (G ** 2).sum(-1) / 2 / RC; P = c + G[..., :1] * u + G[..., 1:] * v + K[..., None] * n + n * .001; f_ = np.cross(P[1, 0] - P[0, 0], P[1, 1] - P[1, 0]) @ n < 0; grid(P, 'Gold mirror', flip=f_)
    slab(hexp, c - n * .018, u, v, .012, 'Gold plate', side='Gold plate', back='Beryllium', b=.002); H = []; e = .118
    for (o, sg) in [(np.array([(a_ + b_ / 2) * e, b_ * e * .866]), sg) for a_ in range(-9, 10) for b_ in range(-9, 10) for sg in (0, 1)]:
        tri_ = [o + np.array(p) * e for p in ([(0, 0), (1, 0), (.5, .866)] if not sg else [(1, 0), (1.5, .866), (.5, .866)])]; cc = np.mean(tri_, 0); tri_ = [cc + (p - cc) * .90 for p in tri_]
        if all(max(abs(p[1]), abs(p[1] * .5 + p[0] * .866), abs(p[1] * .5 - p[0] * .866)) < .640 for p in tri_): H.append([tuple(p) for p in tri_])
    slab(hexp, c - n * .044, u, v, .040, 'Beryllium', holes=H)
    grid(np.stack([np.array([c + u * a_ + v * b_ - n * .012 for a_, b_ in hexp]), np.array([c + u * a_ + v * b_ + n * (.001 + .754 ** 2 / 2 / RC) for a_, b_ in hexp])], 1), 'Gold plate', closeu=True)
    for k in range(3):                                       # whiffles, six actuators, centre actuator
        a = k * 2 * pi / 3 + pi / 6; p = c - n * .075 + u * .36 * math.cos(a) + v * .36 * math.sin(a); slab([(-.16, -.09), (.16, -.09), (.0, .19)], p, u * math.sin(a) - v * math.cos(a), u * math.cos(a) + v * math.sin(a), .022, 'Beryllium', b=.003) if (np.cross(u * math.sin(a) - v * math.cos(a), u * math.cos(a) + v * math.sin(a)) @ n) > 0 else slab([(-.16, -.09), (.16, -.09), (.0, .19)], p, -u * math.sin(a) + v * math.cos(a), u * math.cos(a) + v * math.sin(a), .022, 'Beryllium', b=.003)
        for s in (-1, 1): A = p - n * .015 + (u * -math.sin(a) + v * math.cos(a)) * s * .09; B_ = c - n * .33 + u * .30 * math.cos(a + s * .62) + v * .30 * math.sin(a + s * .62); cy(A, A + (B_ - A) * .55, .022, 'Titanium', 16); cy(A + (B_ - A) * .5, B_, .032, 'Alodine', 18); wires([B_, B_ - n * .05 + u * .04, B_ - n * .06 - u * .08], .005, 3, plug=False)
        strut(c - n * .06, c - n * .062 + u * .60 * math.cos(a + pi / 6) + v * .60 * math.sin(a + pi / 6), .012, 'Beryllium', 'Titanium', 10, False); strut(c - n * .06, c - n * .062 + u * .60 * math.cos(a + pi / 6 + pi / 3) + v * .60 * math.sin(a + pi / 6 + pi / 3), .012, 'Beryllium', 'Titanium', 10, False)
    lt(c - n * .055, -n, [(.05, 0), (.05, .05), (.03, .06), (.03, .12), (0, .12)], 'Alodine', 28); slab(ngon(.36, 6), c - n * .345, u, v, .020, 'CFRP', b=.002)
# --- backplane: carbon-fibre truss with two folding wings, deployable tower
part('Backplane', 'Backplane', (0, 0, .35)); xb = C0[0] - .42; B = lambda y, z, d=0.: np.array([xb - d, y, z + C0[2]])
Yg = [-2.85, -1.75, -.58, .58, 1.75, 2.85]; Zg = [-2.45, -1.25, 0, 1.25, 2.45]; ok = lambda y, z: abs(y) * .866 + abs(z) * .5 < 3.0 and abs(z) < 2.6
for d in (0., .85):
    for i, y in enumerate(Yg):
        for j, z in enumerate(Zg):
            if not ok(y, z): continue
            if j < 4 and ok(y, Zg[j + 1]): strut(B(y, z, d), B(y, Zg[j + 1], d), .040, 'CFRP', 'Titanium', 16, False)
            if i < 5 and ok(Yg[i + 1], z): strut(B(y, z, d), B(Yg[i + 1], z, d), .040, 'CFRP', 'Titanium', 16, False)
            if i < 5 and j < 4 and ok(Yg[i + 1], Zg[j + 1]): strut(B(y, z, d), B(Yg[i + 1], Zg[j + 1], d), .028, 'CFRP', 'Titanium', 14, False) if (i + j) % 2 else (strut(B(y, Zg[j + 1], d), B(Yg[i + 1], z, d), .028, 'CFRP', 'Titanium', 14, False) if ok(y, Zg[j + 1]) and ok(Yg[i + 1], z) else None)
            bx(B(y, z, d), (.14, .16, .16), 'Titanium', None, .008)
            if d == 0: strut(B(y, z, 0), B(y, z, .85), .034, 'CFRP', 'Titanium', 14, False); (strut(B(y, z, 0), B(y, Zg[j + 1], .85), .024, 'CFRP', 'Titanium', 12, False) if j < 4 and ok(y, Zg[j + 1]) else None)
for s in (-1, 1):
    for z in (-1.2, 0, 1.2): hinge(B(s * 1.16, z, .02), w, X * -1, .34)
for i in range(5): z0, z1 = -.05 + i * .42, -.05 + (i + 1) * .42 + .04; lt((-.35, 0, z0), w, [(.52 - i * .03, 0), (.52 - i * .03, z1 - z0)], 'CFRP', 64); lt((-.35, 0, z0), w, [(.48 - i * .03, -.03), (.56 - i * .03, -.03), (.56 - i * .03, .04), (.48 - i * .03, .04)], 'Aluminium', 64, closed=True); bolt_circle((-.35, 0, z0 + .04), w, .535 - i * .03, 24, .006)
for k in range(4): a = k * pi / 2 + pi / 4; strut((-.35 + .42 * math.cos(a), .42 * math.sin(a), 2.05), B((1 if math.sin(a) > 0 else -1) * .58, -2.45, .0 if math.cos(a) > 0 else .85), .045, 'CFRP')
# --- secondary mirror and tripod
xs = C0[0] + 7.17; part('Secondary_Mirror', ex=(5.6, 0, .35)); cS = np.array([xs, 0, C0[2]]); lt(cS, -X, [(r, -r * r / 2 / 1.78) for r in np.linspace(0, .37, 24)][::-1], 'Gold mirror', 96); zr = .37 ** 2 / 2 / 1.78; lt(cS, X, [(.37, zr), (.376, zr + .004), (.376, zr + .06), (.30, zr + .09), (0, zr + .09)], 'Beryllium', 96)
for k in range(6): a = k * pi / 3; cy(cS + X * (zr + .08) + np.array([0, .26 * math.cos(a), .26 * math.sin(a)]), cS + X * (zr + .30) + np.array([0, .30 * math.cos(a + .35), .30 * math.sin(a + .35)]), .024, 'Alodine', 18)
lt(cS + X * (zr + .30), X, [(0, 0), (.40, 0), (.42, .02), (.42, .10), (.30, .20), (0, .20)], 'CFRP', 72); bolt_circle(cS + X * (zr + .20 + .30), X, .27, 18, .006)
part('Mirror_Tripod', ex=(3.9, 0, .30)); top_ = cS + X * (zr + .38)
for (y0, z0) in ((0, 3.15), (-1.95, -2.35), (1.95, -2.35)):
    f = C0 + np.array([.12, y0, z0]); a = unit(np.array([0, y0, z0])); e = top_ + a * .40; m = f * .52 + e * .48; strut(f, m, .058, 'CFRP', 'Titanium', 24); strut(m, e, .050, 'CFRP', 'Titanium', 24); bx(m, (.24, .16, .16), 'Titanium', basis(e - f), .008); bx(f, (.20, .26, .26), 'Titanium', None, .01); [strut(f + np.cross(X, a) * s * .22 - X * .1, f + (m - f) * .10, .020, 'Titanium', 'Titanium', 12, False) for s in (-1, 1)]; wires([f + a * .07, m + a * .10, e + a * .05], .012, 5, k=10, ties=.35)
# --- aft optics: black nose with tertiary and steering mirror
part('Aft_Optics', ex=(3.4, 0, .15)); lt(C0 - X * .05, X, [(.56, 0), (.52, .25), (.30, 1.50), (.285, 1.50), (.50, .25), (.54, 0)], 'Black Kapton', 96, closed=True); [lt(C0 + X * (.1 + k * .16), X, [(.52 - k * .028, 0), (.40 - k * .024, .02), (.52 - k * .028, .006)], 'Black anodised', 72) for k in range(8)]; lt(C0 - X * .10, X, [(.30, 0), (.72, 0), (.72, .06), (.30, .06)], 'Beryllium', 96, closed=True); bolt_circle(C0 - X * .04, X, .66, 30, .007)
lt(C0 - X * .75 + w * .10, X, [(.36, .03), (.18, .008), (0, 0)], 'Gold mirror', 64); lt(C0 - X * .75 + w * .10, X, [(0, -.08), (.34, -.08), (.37, -.04), (.37, .03), (.36, .03)], 'Beryllium', 64); q = C0 + X * .55 - w * .02; lt(q, -X, [(.085, .002), (0, 0)], 'Gold mirror', 40); lt(q, X, [(.085, 0), (.09, .02), (.05, .07), (.05, .14), (0, .14)], 'Beryllium', 40); [lineup(q + X * .08 + np.array([0, .05 * math.cos(a), .05 * math.sin(a)]), q + X * .08 + np.array([0, .40 * math.cos(a), .40 * math.sin(a)]), .010, .05, 'Beryllium', X) for a in (pi / 2, pi * 7 / 6, pi * 11 / 6)]
# --- instrument module
xi = xb - 1.0; Hx = (1.95, 2.55, 2.35); cI = np.array([xi - Hx[0] / 2, 0, C0[2] + .05])
def ipanel(node, n, u, W, H_, ex, mat): n, u = np.array(n, float), np.array(u, float); v = np.cross(n, u); part('ISIM_Enclosure', node, ex); c = cI + n * (np.abs(n) @ np.array(Hx)) / 2; slab(rect(W * .98, H_ * .98, r=.04), c, u, v, .035, 'Honeycomb', b=.003); blanket(flat(c + n * .02, u, v, W * .95, H_ * .95, 70, 70), mat, .014, .25, buttons=2); [bx(c - n * .04 + u * (k - 2) * W * .2, (.05, H_ * .92, .05), 'CFRP', np.stack([u, v, n], 1)) for k in range(5)]
ipanel('ISIM_Panel_North', (0, 1, 0), (-1, 0, 0), Hx[0], Hx[2], (-2.7, 2.35, .4), 'Black Kapton'); ipanel('ISIM_Panel_South', (0, -1, 0), (1, 0, 0), Hx[0], Hx[2], (-2.7, -2.35, .4), 'Black Kapton'); ipanel('ISIM_Panel_Aft', (-1, 0, 0), (0, -1, 0), Hx[1], Hx[2], (-6.4, 0, .4), 'Black Kapton'); ipanel('ISIM_Panel_Top', (0, 0, 1), (0, 1, 0), Hx[1], Hx[0], (-2.7, 0, 2.6), 'Silver MLI')
part('ISIM_Enclosure', 'ISIM_Frame', (-2.7, 0, .4)); P = {(a, b, c): cI + np.array([a, b, c]) * np.array(Hx) * .47 for a in (-1, 1) for b in (-1, 1) for c in (-1, 1)}
for p in P:
    for k in range(3):
        if p[k] < 0: q = list(p); q[k] = 1; strut(P[p], P[tuple(q)], .040, 'CFRP', 'Titanium', 16)
[strut(P[(a, b, -1)], P[(-a, b, 1)], .028, 'CFRP') for a in (-1,) for b in (-1, 1)]
def bench(card, off, ex, build): part(card, ex=ex); c = cI + np.array(off); build(c, lambda x, y, z: c + np.array([x, y, z]))
def optic(p, d, r, m='Gold mirror', body='Beryllium'): d = unit(d); lt(p, d, [(r, r * .06), (r * .5, r * .015), (0, 0)], m, 40); lt(p, d, [(0, -r * .35), (r * .8, -r * .35), (r * 1.05, -r * .12), (r * 1.05, r * .06), (r, r * .06)], body, 40)
def nircam(c, P):
    for s in (-1, 1):                                        # two mirror-image modules back to back
        slab(rect(1.35, .74, r=.05), P(0, 0, s * .035), X, Y * 1., .040, 'Beryllium', holes=[rect(.18, .16, (i - 2.5) * .21, (j - 1) * .21, .02) for i in range(6) for j in range(3)], b=.002)
        for x, y, r, a in ((-.5, .22, .09, 30), (-.2, -.2, .075, 150), (.12, .2, .07, -60), (.42, -.18, .08, 110)): optic(P(x, y, s * .15), (math.cos(deg(a)), math.sin(deg(a)), 0), r); bx(P(x, y, s * .075), (.08, .08, .06), 'Titanium')
        for k in range(4): lt(P(.0 + k * .065, -.02, s * .15), X, [(.0, -.015), (.075, -.015), (.082, -.01), (.082, .01), (.075, .015), (0, .015)], ('Blue glass', 'Amber glass', 'Glass', 'Blue glass')[k], 40)
        lt(P(-.30, .02, s * .16), X, [(.05, -.012), (.15, -.012), (.15, .012), (.05, .012)], 'Titanium', 56, closed=True); [lt(P(-.285, .10 * math.cos(a), s * .16 + .10 * math.sin(a)), X, [(.034, 0), (0, .003)], ('Amber glass', 'Blue glass')[k % 2], 24) for k, a in enumerate(np.linspace(0, 2 * pi, 8, endpoint=False))]
        bx(P(.52, .20, s * .15), (.16, .17, .17), 'Black anodised'); mosaic(P(.43, .20, s * .15), -Y, w, 2, 2, .042, .042, .003, 'IR detector', 'Copper', .010, False); mosaic(P(.10, -.30, s * .17), X, w * 1., 1, 1, .042, .042, 0, 'Detector red', 'Copper', .010, False); wires([P(.60, .22, s * .15), P(.70, .28, s * .2), P(.60, .34, s * .05)], .010, 5)
def nirspec(c, P):
    slab(rect(1.45, .82, r=.06), P(0, 0, -.24), X, Y, .05, 'SiC', holes=[circle(.055, 20, (i - 3) * .19, (j - 1) * .22) for i in range(7) for j in range(3)], b=.003)
    for x, y, r, a in ((-.55, .25, .11, 20), (-.25, -.24, .10, 140), (.05, .27, .12, -50), (.32, -.25, .11, 120), (.55, .20, .09, 200)): optic(P(x, y, -.05), (math.cos(deg(a)), math.sin(deg(a)), 0), r, 'Gold mirror', 'SiC'); [bx(P(x + s * .05, y, -.17), (.03, .08, .12), 'SiC') for s in (-1, 1)]
    q = P(-.02, -.02, .02); slab(rect(.30, .30, r=.02), q, Y, w, .03, 'Titanium', holes=[rect(.10, .095, x, z) for x in (-.06, .06) for z in (-.06, .06)]); [bx(q + np.array([.010, x, z]), (.004, .098, .093), 'IR detector', None, .0004) for x in (-.06, .06) for z in (-.06, .06)]     # microshutter array
    lt(P(.18, 0, .02), X, [(.04, -.015), (.17, -.015), (.17, .015), (.04, .015)], 'Titanium', 64, closed=True); [lt(P(.197, .115 * math.cos(a), .02 + .115 * math.sin(a)), X, [(.042, 0), (0, .003)], ('Amber glass', 'Blue glass', 'Gold mirror')[k % 3], 28) for k, a in enumerate(np.linspace(0, 2 * pi, 8, endpoint=False))]
    bx(P(.62, -.10, .0), (.14, .22, .20), 'Black anodised'); mosaic(P(.545, -.10, .0), -Y, w, 2, 1, .042, .084, .004, 'IR detector', 'Copper', .010, False); wires([P(.69, -.1, 0), P(.80, -.05, .08), P(.74, .1, -.2)], .010, 6)
def miri(c, P):
    slab(ngon(.44, 6), P(0, 0, -.10), X, Y, .05, 'Aluminium', b=.004); bolt_circle(P(0, 0, -.074), w, .36, 18, .005)
    for a in np.linspace(0, 2 * pi, 4, endpoint=False): bx(P(.23 * math.cos(a), .23 * math.sin(a), .02), (.24, .17, .17), 'Alodine', rotz(a), .006); bolt_rect(P(.23 * math.cos(a), .23 * math.sin(a), .106), (math.cos(a), math.sin(a), 0), (-math.sin(a), math.cos(a), 0), .20, .13, 4, 3, .003); optic(P(.40 * math.cos(a), .40 * math.sin(a), .02), (math.cos(a), math.sin(a), 0), .05)
    lt(P(0, 0, .02), w, [(.11, 0), (.11, .16), (.07, .20), (.07, .28), (.04, .28), (.04, .22)], 'Black anodised', 48); [strut(P(.36 * math.cos(a), .36 * math.sin(a), -.12), P(.42 * math.cos(a + .25), .42 * math.sin(a + .25), -.40), .014, 'CFRP') for a in np.linspace(0, 2 * pi, 6, endpoint=False)]
    for k, (x, y) in enumerate(((.12, -.30), (-.18, -.26), (-.30, .12))): bx(P(x, y, .16), (.10, .10, .10), 'Copper'); mosaic(P(x, y, .225), X, Y, 1, 1, .045, .045, 0, 'Detector red', 'Copper', .010, False)
    lt(P(0, 0, -.22), w, [(0, -.12), (.10, -.12), (.10, .06), (.06, .09), (0, .09)], 'Steel', 40); tb([P(.05, 0, -.3), P(.2, .1, -.36), P(.38, .2, -.30), P(.5, .3, -.05)], .014, 'Copper', 12, 8); tb([P(-.05, 0, -.3), P(-.2, .1, -.38), P(-.38, .24, -.30), P(-.48, .34, -.05)], .010, 'Steel', 12, 8)
def fgs(c, P):
    slab(rect(1.05, .70, r=.05), P(0, 0, 0), X, Y, .06, 'Aluminium', b=.003); bolt_rect(P(0, 0, .03), X, Y, .97, .62, 9, 6, .005)
    for s, m in ((1, 'Gold mirror'), (-1, 'Mirror')):
        for x, y, r, a in ((-.36, .18, .08, 30), (-.05, -.18, .07, 150), (.22, .18, .07, -60)): optic(P(x, y, s * .12), (math.cos(deg(a)), math.sin(deg(a)), 0), r, 'Gold mirror', 'Aluminium'); bx(P(x, y, s * .05), (.06, .07, .05), 'Titanium')
        lt(P(.05, .03, s * .13), X, [(.03, -.012), (.12, -.012), (.12, .012), (.03, .012)], 'Titanium', 56, closed=True); [lt(P(.066, .03 + .08 * math.cos(a), s * .13 + .08 * math.sin(a)), X, [(.028, 0), (0, .002)], ('Blue glass', 'Amber glass')[k % 2], 24) for k, a in enumerate(np.linspace(0, 2 * pi, 9, endpoint=False))]
        bx(P(.42, -.14, s * .12), (.12, .15, .13), 'Black anodised'); mosaic(P(.355, -.14, s * .12), -Y, w, 1 if s < 0 else 2, 1, .042, .042, .003, 'IR detector', 'Copper', .010, False); wires([P(.48, -.14, s * .12), P(.58, -.10, s * .16), P(.54, .1, s * .03)], .009, 5)
bench('NIRCam', (0, .60, .58), (-2.7, 1.05, 1.5), nircam); bench('NIRSpec', (0, .58, -.52), (-2.7, 1.05, -.55), nirspec); bench('MIRI', (.1, -.62, .55), (-2.7, -1.05, 1.5), miri); bench('FGS_NIRISS', (0, -.62, -.55), (-2.7, -1.05, -.55), fgs)
part('ISIM_Radiators', ex=(-7.3, 0, .5)); cr = cI - X * (Hx[0] / 2 + .30)
for (y, z, W, H_) in ((-.95, .75, 1.7, 1.3), (.95, .75, 1.7, 1.3), (-.95, -.75, 1.7, 1.3), (.95, -.75, 1.7, 1.3), (0, 2.05, 2.6, 1.0)): c = cr + np.array([0, y, z]); slab(rect(W, H_, r=.05), c, -Y, w, .03, 'Black paint', back='Aluminium', b=.003); bolt_rect(c - X * .016, -Y, w, W * .94, H_ * .92, 13, 9, .005); heat_pipes(c + X * .03, Y, w, W * .9, H_ * .85, 6); [bx(c - X * .035 + w * (k - 5) * H_ * .088, (.045, W * .94, .008), 'Black paint', None, .001) for k in range(11)]; [strut(c + X * .02 + Y * s * W * .3, c + X * .28 + np.array([0, -y * .12 + s * W * .22, -z * .12]), .020, 'CFRP') for s in (-1, 1)]
part('ISIM_Enclosure', 'ISIM_Frame'); ebox((cI[0] - .1, 0, C0[2] - 1.85), (.9, 1.2, .75), 'Box white', None, 5); [bx((cI[0] - .1, s * .68, C0[2] - 1.85), (.86, .03, .70), 'OSR radiator') for s in (-1, 1)]          # warm instrument electronics compartment
# --- spacecraft bus on the sunny side
Zb = (-3.25, -1.62); part('Spacecraft_Bus')
def equip(i, n, u, w_, c, W, h):
    R = np.stack([u, w_, n], 1); ebox(c + n * .10 - u * W * .22 + w_ * .12, (W * .34, h * .52, .16), ('Box white', 'Box black', 'Box alodine', 'Box grey')[i], R, 5); slab(rect(W * .36, h * .74, r=.03), c + n * .03 + u * W * .22, u, w_, .014, 'White paint', back='Aluminium', b=.002); bolt_rect(c + n * .037 + u * W * .22, u, w_, W * .33, h * .69, 7, 9, .005)
    [nozzle(c + n * .04 + u * k * W * .44 - w_ * h * .36, n * .7 + u * k * .5 - w_ * .4, .20) for k in (-1, 1)]
bus('Spacecraft_Bus', 4, 1.32, *Zb, 1.75, -5.9, 0, ('Silver MLI', 'Gold MLI'), equip=equip, hole=.55, deck_ex=(.55, -.45), deck_mats=('Silver MLI', 'Honeycomb'), res=72, amp=.016)
if 'Spacecraft_Bus' in BUF and not BUF['Spacecraft_Bus']: del BUF['Spacecraft_Bus']; NODES[:] = [n for n in NODES if n[1] != 'Spacecraft_Bus']
part('Spacecraft_Bus', 'Spacecraft_Bus_deck_bottom'); lt((0, 0, Zb[0] - .015), -w, [(1.02, 0), (1.22, 0), (1.22, .03), (1.10, .05), (1.07, .20), (1.02, .20)], 'Aluminium', 160, closed=True); bolt_circle((0, 0, Zb[0] - .045), -w, 1.17, 72, .007); nozzle((0, 0, Zb[0] - .02), -w, .42)
lt((0, 0, 0), w, [(.53, Zb[0] + .05), (.56, Zb[0] + .05), (.56, Zb[1] - .04), (.53, Zb[1] - .04)], 'CFRP', 96, closed=True)
avionics(Zb[0] + .03, 1.38, wheel_r=.20, ex=1.35, ez=-5.9, phase=pi / 4, trk=[((1.10, .85, Zb[0] - .16), (.55, .30, -.78)), ((1.10, -.85, Zb[0] - .16), (.55, -.30, -.78))], trk_ex=1.2)
NODES[:] = [(a, b, (c[0], c[1], c[2] - 5.9) if a == 'Star_Trackers' else c) for a, b, c in NODES]
part('Propellant_Tanks', 'Hydrazine_Tank', (.55, .55, -8.3)); tank((0, 0, Zb[0] + .52), .40, .10, strap='Alodine'); tb([(0, 0, Zb[0] + .08), (.12, .05, Zb[0] + .05), (.35, .2, Zb[0] + .06), (.5, .3, Zb[0] + .10)], .010, 'Steel', 10, 8)
part('Propellant_Tanks', 'Oxidizer_Tank', (-.55, -.55, -8.3)); tank((0, 0, Zb[0] + 1.22), .30, 0, strap='Alodine'); [strut(polar(.31, k * pi / 2, Zb[0] + 1.22), polar(.52, k * pi / 2 + .4, Zb[0] + 1.02), .012, 'Titanium') for k in range(4)]; tank((.0, .0, Zb[0] + 1.22) + np.array([.0, .0, 0]), .29, 0, strap=None)
part('Solar_Array', ex=(0, -2.6, -5.9)); d = unit((0, -.94, -.34)); n = np.cross(X, d); n = n if n[2] < 0 else -n; u = X if np.cross(X, d) @ n > 0 else -X; p0 = np.array([0, -1.40, Zb[0] + .55])
for k in range(5): panel(p0 + d * (.75 + k * 1.12), u, d, 2.10, 1.08, 'Solar cells', 'CFRP', .030); [hinge(p0 + d * (.75 + k * 1.12 - .56) + X * x * .7, X, n, .18) for x in (-1, 1)]
strut(p0 + X * .7, p0 + d * .2 + X * .7, .03, 'CFRP'); strut(p0 - X * .7, p0 + d * .2 - X * .7, .03, 'CFRP'); [strut(p0 + X * x * .7 + w * .5, p0 + d * .24 + X * x * .72, .022, 'Titanium') for x in (-1, 1)]; wires([p0 + (0, 0, .1), p0 + d * .1 - n * .1, p0 + d * .30 - n * .05], .014, 7)
part('High_Gain_Antenna', ex=(1.05, .8, -7.3)); q = np.array([.55, .75, Zb[0] - .15]); cy(q, q - w * .22, .10, 'Alodine', 36); strut(q - w * .2, q - w * .62, .05, 'CFRP'); cy(q - w * .66 - X * .13, q - w * .66 + X * .13, .08, 'Black anodised', 36); dish(q - w * .82, unit((.10, 0, -1)), .62, .38, 'White paint', 'CFRP', 12); dish(q - w * .74 + np.array([.45, .10, 0]), unit((.10, 0, -1)), .24, .38, 'White paint', 'CFRP', 8); strut(q - w * .66 + X * .1, q - w * .70 + np.array([.42, .10, .0]), .025, 'CFRP'); wires([q + (.1, 0, -.1), q + (.2, .1, -.4), q + (.08, .1, -.62)], .010, 5)
save(size_of('jameswebb') * .62, cut=.55)
