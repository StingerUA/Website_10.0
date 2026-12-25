"""Nancy Grace Roman Space Telescope. 2.4 m mirror, 300-megapixel WFI camera (18 detectors), coronagraph, 12.7 m tall."""
from hdkit import *
w = np.array([0, 0, 1.])
def equip(i, n, u, w, c, W, h):
    R = np.stack([u, w, n], 1)
    if i in (1, 2, 4, 5): ebox(c + n * .10 - u * W * .20 + w * .25, (W * .32, .55, .14), ('Box white', 'Box alodine', 'Box black', 'Box grey', 'Box white')[i - 1], R, 4); slab(rect(W * .36, h * .34, r=.03), c + n * .03 + u * W * .22 + w * .3, u, w, .014, 'White paint', b=.002); bolt_rect(c + n * .037 + u * W * .22 + w * .3, u, w, W * .33, h * .31, 6, 5, .005)
    if i % 2: [nozzle(c + n * .04 + u * k * W * .36 - w * h * .38, n * .7 + u * k * .5 - w * .4, .20) for k in (-1, 1)]
    if i == 3: bx(c + n * .05 - w * .6, (.6, .3, .05), 'Black anodised', R); [dsub(c + n * .075 - w * .6 + u * (k - 2) * .11, n, w, .08) for k in range(5)]
bus('Spacecraft_Bus', 6, 1.95, 0, 1.75, 1.75, -1.85, 0, ('OSR radiator', 'Silver MLI', 'Silver MLI', 'Silver MLI', 'Silver MLI', 'Silver MLI'), equip=equip, hole=.80, deck_ex=(.5, -.45), deck_mats=('Silver MLI', 'Honeycomb'), res=80, amp=.018)
part('Spacecraft_Bus', 'Spacecraft_Bus_deck_bottom'); lt((0, 0, -.015), (0, 0, -1), [(1.55, 0), (1.78, 0), (1.78, .04), (1.65, .07), (1.62, .20), (1.55, .20)], 'Aluminium', 160, closed=True); bolt_circle((0, 0, -.055), (0, 0, -1), 1.72, 80, .008)
for k in range(3): a = k * 2 * pi / 3 + .5; tank(polar(.40, a, .85), .34, .30, strap='Alodine'); tb([polar(.40, a, .32), polar(.30, a, .16), polar(.05, a, .10)], .009, 'Steel', 10, 8)
avionics(.03, 1.80, wheel_r=.22, ex=1.45, ez=-1.85, phase=pi / 6, trk=[((-1.75, .95, 2.02), (-.55, .45, .70)), ((-1.75, -.95, 2.02), (-.55, -.45, .70))], trk_ex=1.4)
part('High_Gain_Antenna', ex=(-2.2, 0, -1.85)); dish((-2.55, 0, .55), unit((-1, 0, -.45)), 1.70, .36, 'White paint', 'CFRP', 18); g = np.array([-2.42, 0, .66]); cy(g + (0, -.18, 0), g + (0, .18, 0), .10, 'Black anodised', 40); cy(g + (.10, 0, -.08), g + (.10, 0, .22), .09, 'Alodine', 40); [strut(g + (.12, y * .08, .1), (-1.96, y * .5, .9 + z * .4), .024, 'CFRP') for y in (-1, 1) for z in (-1, 1)]; wires([g + (.02, .14, .1), g + (.24, .22, .2), (-1.98, .2, 1.2)], .014, 7)
# --- instrument carrier: big truss between bus and telescope
zp = 4.25
part('Primary_Mirror', 'Instrument_Carrier', (0, 0, .35))
B0 = [polar(1.62, k * pi / 3 + pi / 6, 1.80) for k in range(6)]; T0 = [polar(1.42, k * pi / 3, 3.62) for k in range(6)]
for k in range(6): strut(B0[k], T0[k], .045, 'CFRP'); strut(B0[k], T0[(k + 1) % 6], .045, 'CFRP'); strut(T0[k], T0[(k + 1) % 6], .040, 'CFRP'); strut(T0[k], T0[(k + 1) % 6] * (1, 1, 1) * 0 + polar(.45, k * pi / 3 + .5, 3.62), .030, 'CFRP'); [bx(p, (.18, .18, .14), 'Titanium', rotz(k * pi / 3), .008) for p in (B0[k], T0[k])]; bolt_circle(T0[k] + (0, 0, .07), w, .06, 6, .007)
lt((0, 0, 3.62), (0, 0, 1), [(.42, -.04), (.50, -.04), (.50, .04), (.42, .04)], 'CFRP', 96, closed=True); slab(ngon(1.50, 48), (0, 0, 3.80), (1, 0, 0), (0, 1, 0), .06, 'CFRP', holes=[circle(.40, 48)], b=.004); bolt_circle((0, 0, 3.83), w, 1.43, 60, .006)
# --- telescope
part('Primary_Mirror', 'Primary_Mirror', (0, 0, 1.55)); ribbed_mirror((0, 0, zp), (0, 0, 1), 1.18, .30, 5.6, .17, 'Mirror', 'Glass', .17, web=.006, n=192)
lt((0, 0, 0), (0, 0, 1), [(1.20, zp - .02), (1.34, zp - .02), (1.34, zp + .04), (1.20, zp + .04)], 'CFRP', 160, closed=True)
for k in range(3): a = k * 2 * pi / 3; [strut(polar(.80, a, zp - .14), polar(1.02, a + s * .24, 3.84), .022, 'Titanium') for s in (-1, 1)]
lt((0, 0, 0), (0, 0, 1), [(.30, zp - .05), (.29, zp + .3), (.17, zp + 1.25), (.165, zp + 1.25), (.28, zp + .3), (.29, zp - .05)], 'Black anodised', 96, closed=True); [lt((0, 0, zp + .25 + k * .12), w, [(.285 - k * .0135, 0), (.24 - k * .0135, .002), (.285 - k * .0135, .004)], 'Black anodised', 72) for k in range(8)]
part('Secondary_Mirror', ex=(0, 0, 3.55)); zs = zp + 2.55; secondary((0, 0, zs), .20, 1.5)
for k in range(3): a = k * 2 * pi / 3 + .5; q = polar(1, a); [strut(q * .20 + polar(1, a + pi / 2) * s * .06 + w * (zs + .18), q * 1.27 + polar(1, a + pi / 2) * s * .22 + w * (zp + .06), .026, 'CFRP') for s in (-1, 1)]; bx(q * 1.28 + w * (zp + .05), (.12, .52, .04), 'Titanium', rotz(a))
# --- WFI: focal plane, element wheel, radiators
part('WFI', ex=(2.3, .75, .55)); c = np.array([.78, .10, 2.72]); u, v = np.array([0, 1., 0]), w; n = np.cross(u, v); R = np.stack([u, v, n], 1); bx(c - w * .42, (1.35, .95, .06), 'CFRP', np.stack([u, n, w], 1)); 
for i in range(6):                                           # 18 detectors in three curved rows
    for j in range(3): x = (i - 2.5) * .098; y = (j - 1) * .105 - .035 * abs(i - 2.5) + .05; p = c - n * .10 + u * x + v * y; bx(p, (.092, .092, .014), 'Gold plate', R, .001); bx(p + n * .009, (.084, .084, .004), 'IR detector', R, .0004); bx(p - n * .05, (.05, .06, .08), 'Black anodised', R, .002); bx(p - n * .11, (.07, .012, .05), 'Kapton tape', R, .001)
slab(rect(.72, .50, r=.04), c - n * .145, u, v, .04, 'SiC', b=.003); bolt_rect(c - n * .122, u, v, .66, .45, 9, 6, .005)
lt(c + n * .10, n, [(.20, 0), (.44, 0), (.44, .05), (.20, .05)], 'Titanium', 96, closed=True); 
for k in range(8): q = basis(n) @ polar(.32, k * pi / 4); lt(c + n * .15 + q, n, [(.105, 0), (.105, .012), (.095, .014), (.092, .008), (0, .010)], ('Amber glass', 'Blue glass', 'Glass', 'Detector red')[k % 4], 40); bolt_circle(c + n * .152 + q, n, .112, 8, .003)
cy(c + n * .05, c + n * .28, .10, 'Black anodised', 40); lt(c - n * .10, n, [(.40, 0), (.46, 0), (.40, .36), (.35, .36)], 'Black Kapton', 96, a0=deg(30), a1=deg(200), closed=True)
[bx(c - n * .36 + u * (k - 1) * .30, (.26, .55, .22), 'Box alodine' if k % 2 else 'Box black', R) for k in range(3)]; [dsub(c - n * .36 + u * (k - 1) * .30 + v * .277 + n * (.05 - j * .10), v, u, .06, cable=1) for k in range(3) for j in range(2)]; [wires([c - n * .3 + u * (k - 1) * .30 + v * .33, c - n * .15 + u * (k - 1) * .32 + v * .42, c + u * (k - 1) * .28 + v * .30], .014, 7) for k in range(3)]
for s in (-1, 1): slab(rect(.9, 1.1, r=.04), c + u * s * .80 - v * .05, n, v, .02, 'White paint', back='Aluminium', b=.002); heat_pipes(c + u * s * .775 - v * .05, n, v, .8, .95, 7); [strut(c + u * s * .77 + n * x * .3 - v * .3, c + u * s * .5 + n * x * .25 - v * .40, .014, 'Titanium') for x in (-1, 1)]; tb([c - n * .1 + u * s * .35, c - n * .15 + u * s * .55 + v * .1, c + u * s * .77], .012, 'Copper', 10, 8)
# --- coronagraph: optical bench with masks, deformable mirrors, camera
part('CGI', ex=(-2.3, -.75, .55)); c = np.array([-.80, -.05, 2.55]); slab(rect(1.45, .95, r=.05), c, (0, 1, 0), (-1, 0, 0), .07, 'CFRP', b=.004); 
P = lambda x, y, z: c + np.array([-y, x, .035 + z])
for x, y, r, m, a in ((-.55, .30, .06, 'Mirror', 40), (-.30, -.30, .07, 'Mirror', -20), (.0, .32, .05, 'Mirror', 70), (.28, -.28, .06, 'Mirror', 10), (.52, .22, .055, 'Mirror', -60), (.15, .02, .04, 'Amber glass', 30), (-.12, -.02, .04, 'Blue glass', 90)): d = np.array([math.cos(deg(a)), math.sin(deg(a)), 0]); q = P(x, y, .14); lt(q, d, [(0, .012), (r, .012), (r + .01, .008), (r + .01, -.02), (0, -.02)][::-1], 'Black anodised', 40); lt(q + d * .013, d, [(r, 0), (0, 0)], m, 40); bx(P(x, y, .045) , (.05, .10, .09), 'Aluminium', rotz(deg(a)), .003); bx(P(x, y, .005), (.10, .13, .012), 'Alodine', rotz(deg(a)))
for x, y in ((-.45, -.05), (.42, -.02)):                    # deformable mirrors 48 x 48 with their flex cables
    bx(P(x, y, .13), (.12, .05, .12), 'Black anodised', None, .004); bx(P(x, y, .13) + np.array([.0, .028, 0]), (.085, .006, .085), 'Gold mirror', None, .001); [bx(P(x, y, .13) + np.array([.0, -.05 - k * .012, (k - 3) * .014]), (.10, .06, .002), 'Kapton tape', None, .0005) for k in range(7)]
for x in (-.62, .60): lt(P(x, -.30, .12), (0, 0, 1), [(.075, -.05), (.075, .02), (.02, .02)], 'Titanium', 40); [lt(P(x, -.30, .14) + polar(.048, k * pi / 3), w, [(.018, 0), (.018, .004), (0, .004)], 'Glass', 20) for k in range(6)]; cy(P(x, -.30, .02), P(x, -.30, .18), .02, 'Steel', 20)
ebox(P(.62, .05, .12), (.20, .22, .18), 'Box black', rotz(pi / 2), 3); ebox(P(-.70, .02, .12), (.16, .24, .16), 'Box alodine', rotz(-pi / 2), 3); [strut(P(x * .6, y * .38, -.07), P(x * .66, y * .42, -.34), .016, 'Titanium') for x in (-1, 1) for y in (-1, 1)]; [ebox(P(k * .45, 0, -.24), (.36, .30, .20), ('Box grey', 'Box alodine', 'Box black')[k + 1], rotz(pi / 2), 4) for k in (-1, 0, 1)]
# --- outer barrel with slanted rim, door ring
shell('Outer_Barrel', [(1.60, 3.55), (1.60, 4.6), (1.62, 9.0)], 'Silver MLI', 1.95, 1.2, 4, 0, (3, 6), 'Black paint', rings=np.linspace(4.0, 8.7, 8), vanes=[(z, .14) for z in np.arange(5.2, 8.95, .42)], amp=.020, size=.35, th=.05, stringers=6)
part('Outer_Barrel', 'Outer_Barrel_1'); a = np.linspace(0, 2 * pi, 200)
for i in range(4):
    part('Outer_Barrel', f'Outer_Barrel_{i + 1}'); aa = np.linspace(i * pi / 2 + .004, (i + 1) * pi / 2 - .004, 60); top = 9.03 + .95 * (1 + np.cos(aa)) / 2; G = np.stack([np.stack([1.62 * np.cos(aa), 1.62 * np.sin(aa), 9.03 + (top - 9.03) * t], -1) for t in np.linspace(0, 1, 26)], 1); ok = (top - 9.03) > .02; G = G[ok]; N = normals(G); blanket(G, 'Silver MLI', .016, .3); grid(G - N * .05, 'Black paint', flip=True); grid(np.stack([G[:, -1], (G - N * .05)[:, -1]], 1), 'Black anodised')
# --- deployable aperture cover
part('Aperture_Cover', ex=(1.6, 0, 5.1)); h0 = np.array([1.66, 0, 9.90]); d = unit((.55, 0, .84)); nn = np.array([-d[2], 0, d[0]]); a = np.linspace(0, 2 * pi, 97); W, H = 1.75, 1.85; out = [(W * math.sin(t) * 1.0, H * (1 - math.cos(t)) / 2 * 1.9) for t in np.linspace(0, 2 * pi, 72, endpoint=False)]
g, r = np.meshgrid(np.linspace(0, 2 * pi, 180), np.linspace(.02, 1, 50), indexing='ij'); cc = h0 + d * H * .95
Pp = cc + (np.sin(g) * r * W)[..., None] * np.array([0, 1., 0]) - (np.cos(g) * r * H * .95)[..., None] * d; Nn = np.cross(Pp[1, 1] - Pp[0, 1], Pp[0, 1] - Pp[0, 0]); sgn = 1 if Nn @ nn > 0 else -1
for k in range(6): s_ = slice(k * 30, k * 30 + 31 if k < 5 else 180); blanket(Pp[s_] + nn * .03, 'Black Kapton', .016, .3, flip=sgn < 0); blanket(Pp[s_] - nn * .03, 'Gold MLI', .016, .3, flip=sgn > 0)
tb(Pp[:-1, -1], .035, 'CFRP', 14, closed=True); [strut(h0 + np.array([0, y, 0]), cc + d * H * .8 + np.array([0, y * .6, 0]), .028, 'CFRP') for y in (-.9, 0, .9)]; [hinge(h0 + np.array([0, y, 0]), (0, 1, 0), nn, .24) for y in (-.9, .9)]
# --- solar array and sunshield: four fixed panels and two side wings
for k in range(3):
    part('Solar_Sunshield', f'Solar_Sunshield_{k + 1}', (2.55, (k - 1) * .75, .2)); s = k - 1; ang = deg(20) * s; n = polar(1, ang); u = polar(1, ang + pi / 2); W = 1.72; c = np.array([2.32, 0, 0]) + (np.array([0, s * .88, 0]) + u * s * W / 2 if s else 0)
    for z, h in ((3.05, 2.6), (5.75, 2.65), (8.25, 2.2)): panel(c + w * z, u, w, W * .97, h, 'Solar cells', 'CFRP', .035)
    blanket(np.flip(flat(c + w * 5.6 - n * .07, u, w, W * .95, 7.6, 50, 190), 0), 'Silver MLI', .020, .35)
    if s: [hinge(np.array([2.33, s * .88, z]), w, polar(1, ang / 2), .22) for z in (2.4, 4.6, 6.9, 8.9)]
    else: [strut((2.27, y * .6, z), polar(1.66 if z > 4 else 1.98, y * .28, z * .96 + (.1 if z > 4 else -.6)), .036, 'CFRP') for y in (-1, 1) for z in (2.3, 4.6, 6.4, 8.4)]
save(size_of('roman'))
