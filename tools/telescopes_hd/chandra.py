"""Chandra X-ray Observatory (1999). Four nested pairs of grazing-incidence mirrors, 10 m focal length, gratings, ACIS and HRC cameras. 13.8 m long, 19.5 m across the arrays."""
from hdkit import *
# z: 0 = back of the instrument module, 10 = mirrors, 11.8 = front of the bus
Z0, ZM = 9.6, 11.9
def equip(i, n, u, w, c, W, h):
    R = np.stack([u, w, n], 1); k = i % 4
    if k == 0: ebox(c + n * .09 + w * .45, (W * .5, .55, .13), 'Box white', R, 3); bx(c + n * .04 - w * .5, (W * .5, .35, .04), 'Black anodised', R)
    if k == 1: slab(rect(W * .7, h * .30, r=.02), c + n * .03 - w * .55, u, w, .014, 'White paint', b=.002); bolt_rect(c + n * .037 - w * .55, u, w, W * .64, h * .27, 6, 6, .004)
    if k == 2: [lt(c + n * .02 + w * (.2 + .4 * s), n, [(.10, 0), (.10, .03), (.06, .05), (.06, .14), (.09, .17), (0, .17)], 'Aluminium', 32) for s in (0, 1)]
    if k == 3: [nozzle(c + n * .05 - w * h * .36 + u * s * W * .28, n * .75 - w * .5 + u * s * .3, .16) for s in (-1, 1)]
bus('HRMA_Housing', 8, 1.28, Z0, ZM, 1.55, .9, pi / 8, ('Gold MLI', 'Gold MLI', 'OSR radiator', 'Gold MLI'), equip=equip, hole=.78, deck_ex=(.55, -.35), res=64)
avionics(Z0 + .03, 1.24, wheel_r=.17, ex=.80, ez=.9, phase=pi / 4, trk=[((.55, 1.36, ZM - .3), (.10, .35, .93)), ((-.55, 1.36, ZM - .3), (-.10, .35, .93))], trk_ex=1.7)
# --- mirrors: paraboloid in front, hyperboloid behind, on a middle plate
radii = [(.615, .600, .565), (.495, .483, .455), (.435, .425, .400), (.325, .317, .298)]; zc = 10.75; L = .84
for i, (rf, rm, rb) in enumerate(radii):
    part('XRay_Mirrors', f'Mirror_Shell_{i + 1}', (0, 0, 2.1 + i * 1.15)); t = .022 - i * .0015
    for (z0, r0, z1, r1) in ((zc + .03, rm, zc + .03 + L, rf), (zc - .03 - L, rb, zc - .03, rm - .002)):
        z = np.linspace(0, 1, 10); r = r0 + (r1 - r0) * z ** .92; zz = z0 + (z1 - z0) * z; lt((0, 0, 0), (0, 0, 1), list(zip(r, zz)), 'Iridium mirror', 160, flip=True); lt((0, 0, 0), (0, 0, 1), list(zip(r + t, zz)), 'Glass' if False else 'SiC', 160); lt((0, 0, 0), (0, 0, 1), [(r1, z1), (r1 + t, z1)], 'Aluminium', 160, flip=True); lt((0, 0, 0), (0, 0, 1), [(r0, z0), (r0 + t, z0)], 'Aluminium', 160)
        for q in (.35, .65): k = np.interp(q, z, r) + t; lt((0, 0, z0 + (z1 - z0) * q), (0, 0, 1), [(k, -.012), (k + .008, -.012), (k + .008, .012), (k, .012)], 'Titanium', 128, closed=True)
        for k in range(12): a = k * pi / 6; q = polar(np.interp(.5, z, r) + t + .008, a, z0 + (z1 - z0) * .5); bx(q, (.022, .05, .10), 'Titanium', rotz(a), .003); tb([q + (0, 0, .05), polar(rm + t + .010, a, zc + (.02 if z0 > zc else -.02))], .006, 'Titanium', 8)
part('XRay_Mirrors', 'Mirror_Shell_1')
O = circle(.76, 96); slot = lambda r0, r1, a0, a1: [(r1 * math.cos(a), r1 * math.sin(a)) for a in np.linspace(a0, a1, 10)] + [(r0 * math.cos(a), r0 * math.sin(a)) for a in np.linspace(a1, a0, 10)]
H = [slot(rm - .040, rm - .004, k * pi / 6 + .04, (k + 1) * pi / 6 - .04) for _, rm, _ in radii for k in range(12)]; slab(O, (0, 0, zc), (1, 0, 0), (0, 1, 0), .045, 'Aluminium', holes=H); bolt_circle((0, 0, zc + .023), (0, 0, 1), .73, 48, .005)
lt((0, 0, 0), (0, 0, 1), [(.74, zc - .98), (.765, zc - .98), (.765, zc + .98), (.74, zc + .98)], 'CFRP', 128, a0=deg(-20), a1=deg(250), closed=True); [lt((0, 0, zc + z), (0, 0, 1), [(.765, -.02), (.80, -.02), (.80, .02), (.765, .02)], 'Titanium', 128, a0=deg(-20), a1=deg(250), closed=True) for z in (-.95, 0, .95)]
for z, s in ((zc + 1.02, 1), (zc - 1.02, -1)): H = [slot(max(r - .045, .1), r + .0, k * pi / 12 + .02, (k + 1) * pi / 12 - .02) for r in (.615, .495, .435, .325) for k in range(24)]; part('XRay_Mirrors', 'Mirror_Shell_1' if s < 0 else 'Mirror_Shell_4'); slab(O, (0, 0, z), (1, 0, 0), (0, 1, 0), .02, 'Aluminium', holes=H)   # thermal collimators
# --- gratings: two swing-in rings with hundreds of facets
part('Gratings', ex=(0, 0, .55)); zg = Z0 - .30
for s, m, cnt in ((1, 'Gold plate', (.60, .48, .42, .31)), (-1, 'Copper', (.60, .48, .42, .31))):
    c = np.array([s * .62, 0, zg - (0 if s > 0 else .12)]); H = []
    for r in cnt: n = int(2 * pi * r / .058); H += [rect(.040, .040, 0, 0) and [(r * math.cos(a) + x * math.cos(a) - y * math.sin(a), r * math.sin(a) + x * math.sin(a) + y * math.cos(a)) for x, y in rect(.040, .040)] for a in np.linspace(0, 2 * pi, n, endpoint=False)]
    slab(circle(.655, 128), c, (1, 0, 0), (0, 1, 0), .022, 'Aluminium', holes=H + [circle(.255, 48)], b=.002)
    for r in cnt:
        n = int(2 * pi * r / .058); M = [(rotz(a) @ roty(.10), c + polar(r, a, .008)) for a in np.linspace(0, 2 * pi, n, endpoint=False)]; copies(('facet', m), lambda m=m: (bx((0, 0, 0), (.040, .040, .002), m, None, .0003), bx((0, 0, .002), (.044, .005, .004), 'Alodine'), bx((0, .019, .002), (.044, .004, .004), 'Alodine'), bx((0, -.019, .002), (.044, .004, .004), 'Alodine')), M)
    p = c + np.array([s * .70, 0, 0]); lt(p - (0, 0, .05), (0, 0, 1), [(0, 0), (.06, 0), (.06, .10), (0, .10)], 'Titanium', 32); bx((c + p) / 2 + np.array([s * .30, 0, 0]), (.20, .12, .03), 'Aluminium'); cy(p + (0, 0, .05), p + (0, 0, .16), .035, 'Black anodised', 28)
# --- telescope tube
shell('Optical_Bench_Tube', [(.86, 1.85), (1.02, 6.0), (1.20, 9.35)], 'Germanium Kapton', 1.75, .15, 4, 0, (2, 6), 'Black paint', rings=np.linspace(2.4, 8.9, 9), vanes=[(z, .12) for z in (3.1, 4.7, 6.3, 7.9)], amp=.018, size=.4, stringers=5, buttons=3)
# --- instrument module
def sim(i, n, u, w, c, W, h):
    R = np.stack([u, w, n], 1)
    if i in (0, 4): slab(rect(W * .8, h * .75, r=.03), c + n * .10, u, w, .02, 'White paint', back='Aluminium', b=.002); heat_pipes(c + n * .08, -u, w, W * .7, h * .6, 5); [strut(c + n * .09 + u * x * W * .3 + w * y * h * .28, c + n * .01 + u * x * W * .25 + w * y * h * .2, .012, 'Titanium') for x in (-1, 1) for y in (-1, 1)]
    if i in (2, 6): ebox(c + n * .08, (W * .5, h * .42, .12), 'Box white', R, 3)
bus('SIM_Enclosure', 8, .82, .12, 1.55, 1.25, -1.2, pi / 8, ('Silver MLI',), equip=sim, hole=.40, deck_ex=(.45, -.6), deck_mats=('Silver MLI', 'Honeycomb'))
part('ACIS', ex=(1.45, 0, -1.2)); zf = .95; c = np.array([.22, 0, zf]); bx(c - (0, 0, .20), (.34, .40, .22), 'Gold plate'); bolt_rect(c - (0, 0, .088), (1, 0, 0), (0, 1, 0), .30, .36, 7, 7, .003); bx(c - (0, 0, .35), (.26, .30, .08), 'Black anodised')
mosaic(c + (.055, 0, -.055), (1, 0, 0), (0, 1, 0), 2, 2, .05, .05, .003, 'CCD', 'Aluminium', .02); mosaic(c + (-.045, 0, -.055), (1, 0, 0), (0, 1, 0), 1, 6, .05, .05, .003, 'CCD', 'Aluminium', .02)
lt(c - (0, 0, .09), (0, 0, 1), [(.19, 0), (.21, 0), (.20, .20), (.18, .32), (.165, .32), (.185, .20)], 'Black anodised', 64, a0=deg(40), a1=deg(330), closed=True); ebox(c - (0, 0, .52), (.36, .42, .16), 'Box grey', None, 5); tb([c + (.17, .1, -.2), c + (.30, .14, -.22), c + (.38, .16, .1), c + (.42, .18, .3)], .012, 'Copper', 12, 8); wires([c + (-.17, .1, -.2), c + (-.26, .16, -.3), c + (-.18, .2, -.5)], .010, 6)
part('HRC', ex=(-1.45, 0, -1.2)); c = np.array([-.32, 0, zf]); lt(c - (0, 0, .26), (0, 0, 1), [(0, 0), (.20, 0), (.22, .02), (.22, .16), (.24, .17), (.24, .19), (.17, .19)], 'Aluminium', 72); bolt_circle(c - (0, 0, .07), (0, 0, 1), .228, 24, .0034); mosaic(c + (.06, 0, -.055), (1, 0, 0), (0, 1, 0), 1, 1, .09, .09, 0, 'IR detector', 'Black anodised', .02, False); mosaic(c + (-.07, 0, -.055), (1, 0, 0), (0, 1, 0), 1, 3, .02, .10, .004, 'IR detector', 'Black anodised', .02, False); ebox(c - (0, 0, .40), (.34, .40, .22), 'Box alodine', None, 4); wires([c + (.05, .22, -.2), c + (.12, .34, -.25), c + (.05, .28, -.42)], .010, 6); bx(c + (.0, -.27, -.17), (.10, .06, .12), 'Box black')
part('SIM_Enclosure', 'SIM_Enclosure_deck_bottom')
for y in (-1, 1): bx((-.05, y * .30, .42), (1.05, .05, .05), 'Steel'); [bx((x, y * .30, .37), (.10, .09, .05), 'Titanium') for x in (-.45, -.05, .35)]
tb([(-.55, 0, .42), (.45, 0, .42)], .014, 'Steel', 14); cy((.45, 0, .42), (.62, 0, .42), .05, 'Black anodised', 28)
# --- sunshade door, opened
part('Sunshade_Door', ex=(1.1, 0, 5.3)); h = np.array([1.18, 0, ZM + .10]); d = unit(np.array([math.cos(deg(48)), 0, math.sin(deg(48))])); nn = np.array([-d[2], 0, d[0]]); c = h + d * 1.22
slab(circle(1.18, 96), c, d, (0, 1, 0), .05, 'Honeycomb', b=.004); 
for k in range(6): a0, a1 = k * pi / 3, (k + 1) * pi / 3; a, r = np.meshgrid(np.linspace(a0, a1, 50), np.linspace(.04, 1.15, 50), indexing='ij'); P = c + (np.cos(a) * r)[..., None] * d + (np.sin(a) * r)[..., None] * np.array([0, 1., 0]); q = np.cross(d, (0, 1, 0)); blanket(P + q * .028, 'Silver MLI', .012, .25, flip=True); grid(P - q * .027, 'Black paint', flip=False)
[hinge(h + np.array([0, y, 0]), (0, 1, 0), nn, .22) for y in (-.45, .45)]; [strut(h + np.array([-.02, y, -.02]), h + np.array([-.10, y, -.18]), .025, 'Titanium') for y in (-.45, .45)]
part('XRay_Mirrors', 'Mirror_Shell_4')
# --- arrays: three panels on each side
for s, nm in ((1, 'North'), (-1, 'South')):
    part('Solar_Arrays', f'Solar_Array_{nm}', (0, s * 2.2, .3)); u = np.array([0, s, 0.]); n = unit(np.array([.8, 0, .6])); v = np.cross(n, u); zc = 10.6; y0 = 2.75
    for k in range(3): panel(np.array([0, s * (y0 + 1.05 + k * 2.16), zc]), u, v, 2.10, 1.65, 'Silicon cells', 'CFRP', .03); [hinge(np.array([0, s * (y0 + k * 2.16 - .02), zc]) + v * x * .55, v, n, .16) for x in (-1, 1) if k]
    a = np.array([0, s * 1.36, zc]); lt(a, u, [(0, 0), (.14, 0), (.14, .12), (.10, .15), (.10, .24), (0, .24)], 'Alodine', 40); bolt_circle(a + u * .0, u, .12, 12, .005); [strut(a + u * .22, np.array([0, s * (y0 + .02), zc]) + v * x * .60, .026, 'CFRP') for x in (-1, 1)]; strut(np.array([0, s * (y0 - .05), zc]) - v * .60, np.array([0, s * (y0 - .05), zc]) + v * .60, .022, 'CFRP'); wires([a + u * .24 + (0, 0, .05), a + u * .7 + (0, 0, .10), np.array([0, s * (y0 + .06), zc]) - n * .05], .014, 6)
# --- propulsion: engines, tanks
part('Propulsion', ex=(0, 0, -1.75)); 
for k in range(4):
    a = pi / 4 + k * pi / 2; p = polar(1.30, a, Z0 - .02); nozzle(p, (math.cos(a) * .12, math.sin(a) * .12, -1), .50); lt(p + (0, 0, .02), (0, 0, 1), [(.16, 0), (.16, .02), (.12, .03), (.12, .16), (0, .16)], 'Aluminium', 32); tb([p + (0, 0, .14), polar(1.12, a + .2, Z0 - .04), polar(1.02, a + .5, Z0 - .10), polar(1.05, a + .78, Z0 - .12)], .010, 'Steel', 10, 10)
for k in range(4): a = k * pi / 2; tank(polar(1.36, a, Z0 - .42), .20, .12, strap='Alodine'); [strut(polar(1.36, a + s * .17, Z0 - .30), polar(1.25, a + s * .24, Z0 - .02), .014, 'Titanium') for s in (-1, 1)]
save(size_of('chandra'))
