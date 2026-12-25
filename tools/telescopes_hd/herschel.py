"""Herschel (2009-2013). 3.5 m silicon-carbide mirror, superfluid-helium cryostat with HIFI, PACS and SPIRE, sunshield. 7.5 m tall."""
from hdkit import *
w = np.array([0, 0, 1.])
def equip(i, n, u, w, c, W, h):
    R = np.stack([u, w, n], 1)
    if i in (1, 3, 5, 7): slab(rect(W * .72, h * .68, r=.02), c + n * .03, u, w, .012, 'White paint', back='Aluminium', b=.002); bolt_rect(c + n * .037, u, w, W * .67, h * .62, 7, 6, .0034)
    if i in (2, 4, 6): ebox(c + n * .08 + u * W * .1, (W * .5, h * .45, .11), ('Box black', 'Box white', 'Box alodine')[i // 2 - 1], R, 4); [nozzle(c + n * .03 + u * k * W * .36 - w * h * .36, n * .7 + u * k * .5 - w * .4, .13) for k in (-1, 1)]
bus('Service_Module', 8, 1.42, 0, .95, 1.20, -1.10, 0, ('Silver MLI', 'Gold MLI'), equip=equip, hole=.60, deck_ex=(.40, -.35), deck_mats=('Silver MLI', 'Honeycomb'), res=64)
part('Service_Module', 'Service_Module_deck_bottom'); lt((0, 0, -.015), (0, 0, -1), [(1.15, 0), (1.32, 0), (1.32, .03), (1.22, .05), (1.20, .14), (1.15, .14)], 'Aluminium', 160, closed=True); bolt_circle((0, 0, -.045), (0, 0, -1), 1.28, 72, .006)
part('Service_Module', 'Service_Module_deck_top'); lt((0, 0, 0), (0, 0, 1), [(.58, .05), (.61, .05), (.61, .92), (.58, .92)], 'CFRP', 128, closed=True)
for k in range(2): part('Service_Module', 'Service_Module_deck_bottom'); tank((0, (k * 2 - 1) * .27, .50), .25, .10, strap='Alodine')
avionics(.03, 1.36, wheel_r=.17, ex=1.0, ez=-1.1, phase=pi / 4, trk=[((-1.05, .55, 1.12), (-.45, .45, .77)), ((-1.05, -.55, 1.12), (-.45, -.45, .77))], trk_ex=.95)
# --- cryostat
zc = 2.62; Rv = 1.06
shell('Cryostat_Vessel', [(.80, 1.30), (Rv, 1.55), (Rv, 3.62), (.86, 3.86)], 'Silver MLI', 1.35, 0, 4, 0, (2, 3), 'Aluminium', rings=(1.75, 2.35, 2.95, 3.5), amp=.012, th=.03, stringers=5, skip=lambda a, z: math.cos(a) < -.2)
for i in range(1, 3):                                        # side away from the Sun: black radiator with ribs
    part('Cryostat_Vessel', f'Cryostat_Vessel_{i + 1}'); a0, a1 = i * pi / 2 + .01, (i + 1) * pi / 2 - .01; grid(around([(Rv + .004, 1.60), (Rv + .004, 3.60)], a0, a1, 60, 30), 'Black paint')
    for a in np.linspace(a0 + .06, a1 - .06, 22): q = polar(1, a); bx(q * (Rv + .03) + w * zc, (.055, .006, 1.92), 'Black paint', rotz(a), .001)
part('Cryostat_Vessel', 'Cryostat_Vessel_2'); p = polar(Rv + .20, deg(150), 2.9); ebox(p, (.42, .34, .30), 'Box black', rotz(deg(150) - pi / 2), 4, side=1); [strut(p + polar(-.05, deg(150)) + polar(1, deg(150) + pi / 2) * s * .15, polar(Rv, deg(150) + s * .12, 2.6), .012, 'Titanium') for s in (-1, 1)]     # local oscillator unit
for k in range(7): tb([p + polar(-.17, deg(150)) + polar(1, deg(150) + pi / 2) * (k - 3) * .045, polar(Rv + .015, deg(150) + (k - 3) * .04, 2.92)], .010, 'Gold plate', 8)
part('Helium_Tank', ex=(0, 0, 0)); tank((0, 0, 2.38), .74, .22, mat='Aluminium', strap='Titanium')
for zz in np.linspace(1.75, 3.02, 12): rr = math.sqrt(max(.01, .74 ** 2 - max(0, abs(zz - 2.38) - .11) ** 2)) + .012; ring((0, 0, zz), (0, 0, 1), rr, .008, 'Copper', 96, 8)
lt((0, 0, 0), (0, 0, 1), [(.84, 1.78), (.86, 1.78), (.86, 3.05), (.84, 3.05)], 'Aluminium', 128, a0=deg(-110), a1=deg(160), closed=True); lt((0, 0, 0), (0, 0, 1), [(.92, 1.72), (.932, 1.72), (.932, 3.12), (.92, 3.12)], 'Aluminium', 128, a0=deg(-80), a1=deg(130), closed=True)
for z in np.linspace(1.85, 2.98, 10): a = np.linspace(deg(-108), deg(158), 90); tb(np.stack([.872 * np.cos(a), .872 * np.sin(a), 0 * a + z], 1), .009, 'Copper', 8)
for k in range(8): a = k * pi / 4 + .2; strut(polar(.76, a, 2.75), polar(.99, a + .22, 3.35), .010, 'Kapton tape', 'Titanium'); strut(polar(.76, a, 2.0), polar(.99, a - .22, 1.65), .010, 'Kapton tape', 'Titanium')
tb([(0, 0, 3.24), (.10, .05, 3.30), (.35, .20, 3.28), (.60, .35, 3.05), (.80, .45, 2.5), (.95, .52, 2.0)], .016, 'Steel', 12, 10); lt((.35, .20, 3.28), (0, 0, 1), [(0, -.04), (.045, -.04), (.045, .03), (.03, .045), (.03, .09), (0, .09)], 'Alodine', 28); lt((-.2, 0, 3.18), (0, 0, 1), [(.05, 0), (.05, .06), (.07, .06), (.07, .08), (0, .08)], 'Steel', 32); wires([(-.2, 0, 3.26), (-.4, -.1, 3.30), (-.7, -.2, 3.1), (-.82, -.24, 2.6)], .014, 7)
# --- cold instruments on the optical bench
zi = 3.33
part('Helium_Tank', 'Helium_Tank'); slab(circle(.80, 96), (0, 0, zi - .05), (1, 0, 0), (0, 1, 0), .035, 'Aluminium', holes=[circle(.03, 16, .72 * math.cos(a), .72 * math.sin(a)) for a in np.linspace(0, 2 * pi, 18, endpoint=False)], b=.003); bolt_circle((0, 0, zi - .032), (0, 0, 1), .77, 48, .004)
def inst(card, a, s, mat, lens, det, ex):
    part(card, ex=ex); R = rotz(a - pi / 2); c = polar(.42, a, zi + s[2] / 2); P = lambda x, y, z: c + R @ np.array([x, y, z]); W, D, H = s; out = [(-W / 2, -D * .5), (W / 2, -D * .5), (W * .5, D * .2), (W * .28, D * .5), (-W * .28, D * .5), (-W * .5, D * .2)]; slab(out, P(0, 0, 0), R[:, 0], R[:, 1], H, mat, b=.006); lid = [(x * .95, y * .95) for x, y in out]; slab(lid, P(0, 0, H / 2 + .006), R[:, 0], R[:, 1], .012, 'Gold plate', b=.001)
    L = np.array(lid); [bolt_at(np.array([P(*(L[k] * (1 - t) + L[(k + 1) % 6] * t) * .96, H / 2 + .012) for t in np.linspace(.05, .95, 7)]), w, .003) for k in range(6)]
    for i, (x, y, m) in enumerate(lens): lt(P(x, y, H / 2 + .012), w, [(.055, 0), (.055, .04), (.045, .045), (.040, .045), (.040, .02)], 'Gold plate', 40); lt(P(x, y, H / 2 + .032), w, [(.040, 0), (0, .006)], m, 32)
    for i, (x, m) in enumerate(det): q = P(x, -D * .5, 0); n = -R[:, 1]; bx(q + n * .035, (.10, .07, .10), 'Copper', R, .004); mosaic(q + n * .085, R[:, 0], w, 2, 1, .034, .052, .004, m, 'Copper', .008, False); tb([q + n * .04 + R[:, 0] * .05, q + n * .05 + R[:, 0] * .10 - w * .06, q + R[:, 0] * .11 - w * H * .5], .007, 'Copper', 10, 8)
    for x in (-1, 1): [strut(P(x * W * .32, y * D * .30, -H / 2), P(x * W * .36, y * D * .34, -H / 2 - .045), .010, 'Titanium', 'Titanium', 10, False) for y in (-1, 1)]; wires([P(x * W * .4, D * .25, H * .2), P(x * W * .62, D * .2, 0), P(x * W * .6, D * .1, -H * .55)], .010, 6)
    for k in range(8): bx(P((k / 7 - .5) * W * .8, -D * .5 - .006, H * .33), (.005, .014, H * .22), mat, R, .001)
inst('PACS', deg(50), (.56, .50, .34), 'Black anodised', [(.08, .02, 'Blue glass'), (-.12, .10, 'Amber glass')], [(-.14, 'Detector red'), (.12, 'IR detector')], (1.15, .95, 1.15))
inst('SPIRE', deg(170), (.54, .48, .36), 'Aluminium', [(0, 0, 'Amber glass')], [(-.15, 'IR detector'), (.0, 'Detector red'), (.15, 'IR detector')], (-1.45, .35, 1.15))
inst('HIFI', deg(290), (.52, .46, .40), 'Alodine', [(.05, .05, 'Blue glass')], [(-.1, 'Detector red')], (.35, -1.45, 1.15)); [cy(polar(.60, deg(290) + (k - 3) * .07, zi + .25), polar(.70, deg(290) + (k - 3) * .07, zi + .25), .014, 'Gold plate', 16) for k in range(7)]
# --- telescope
zm = 4.36; F = 3.5; R = 1.75; sag = lambda r: r * r / 2 / F
part('Primary_Mirror', ex=(0, 0, 1.95)); ribbed_mirror((0, 0, zm), (0, 0, 1), R, .28, F, .11, 'Mirror', 'SiC', .21, web=.005, n=192)
for k in range(12): a = k * pi / 6 + .13; P = np.stack([polar(r, a, zm + sag(r) + .0008) for r in np.linspace(.29, R - .004, 30)]); tb(P, .0014, 'Titanium', 6)                 # brazed joints of the 12 petals
lt((0, 0, 0), (0, 0, 1), [(.27, zm - .13), (.28, zm + .02), (.20, zm + .34), (.195, zm + .34), (.265, zm + .02), (.255, zm - .13)], 'Aluminium', 96, closed=True)
for k in range(3): a = k * 2 * pi / 3; [strut(polar(.62, a, zm + sag(.62) - .11), polar(.80, a + s * .30, 3.92), .020, 'Titanium', 'Titanium', 16) for s in (-1, 1)]
lt((0, 0, 0), (0, 0, 1), [(.72, 3.88), (.88, 3.88), (.88, 3.93), (.72, 3.93)], 'CFRP', 128, closed=True); bolt_circle((0, 0, 3.93), (0, 0, 1), .84, 48, .005)
part('Secondary_Mirror', ex=(0, 0, 3.05)); zs = zm + 1.588; secondary((0, 0, zs), .154, .345)
lt((0, 0, zs - .02), (0, 0, 1), [(.165, 0), (.20, .03), (.20, .035), (.165, .02)], 'Aluminium', 72, closed=True)
for k in range(3): a = k * 2 * pi / 3 + pi / 3; q = polar(1, a); [strut(q * .17 + polar(1, a + pi / 2) * s * .05 + w * (zs + .14), q * 1.66 + polar(1, a + pi / 2) * s * .05 + w * (zm + sag(1.66) + .02), .016, 'SiC', 'Titanium', 16) for s in (-1, 1)]; [bx(q * (.17 + t * 1.49) + w * (zs + .14 + t * (zm + sag(1.66) + .02 - zs - .14)), (.02, .10, .02), 'SiC', rotz(a), .002) for t in np.linspace(.1, .9, 8)]; bx(q * 1.67 + w * (zm + sag(1.66) + .01), (.09, .20, .02), 'Titanium', rotz(a))
# --- sunshield and solar array
part('Solar_Sunshield', ex=(2.35, 0, .15))
for k in range(-2, 3):
    a = deg(24) * k; n = polar(1, a); u = polar(1, a + pi / 2); Rs = 1.98; c = n * Rs; W = 2 * Rs * math.tan(deg(12)) * .985; panel(c + w * 1.95, u, w, W * .98, 2.95, 'Solar cells', 'CFRP', .032); slab(rect(W * .98, 3.75), c + w * 5.35, u, w, .03, 'Honeycomb', side='CFRP', back='CFRP', b=.003)
    G = flat(c + w * 5.35 + n * .0165, u, w, W * .95, 3.70, 2, 2); grid(G, 'OSR radiator'); bolt_rect(c + w * 5.35 + n * .016, u, w, W * .965, 3.72, 7, 24, .0042)
    for z0, h in ((2.0, 2.9), (5.35, 3.7)): blanket(np.flip(flat(c + w * z0 - n * .06, u, w, W * .95, h, 40, int(26 * h)), 0), 'Silver MLI', .014, .25)
    if k < 2: b = a + deg(12); [hinge(polar(Rs / math.cos(deg(12)) + .005, b, z), w, polar(1, b), .14) for z in (.8, 2.6, 4.2, 6.4)]
for y in (-1, 1):
    for z0, r1, z1 in ((.9, 1.40, .55), (1.9, 1.10, 1.7), (3.3, 1.10, 3.0), (4.3, 1.08, 3.5)): strut((1.90, y * .62, z0), polar(r1, y * .42, z1), .026, 'CFRP'); strut((1.90, y * .62, z0), polar(r1, y * .10, z1), .026, 'CFRP')
save(size_of('herschel'))
