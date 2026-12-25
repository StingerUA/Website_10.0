"""İMECE (2023): six-sided body, telescope on a carbon truss above it, two wings, Hall-effect engine HALE, launch ring below."""
from satkit import *
AP, H = .60, 1.42; C = AP / math.cos(pi / 6); PH = pi / 6
part('Satellite_Body', 'Body_Frame')
for i in range(6):
    a = PH + (i + .5) * pi / 3; q = polar(1, a); p = q * (C - .035); bx(p + A3(0, 0, H / 2), (.045, .055, H - .02), 'Alodine', rotz(a), .003); bolt_at([p + q * .023 + A3(0, 0, z) for z in np.linspace(.05, H - .05, 13)], q, .0034); wires([p - q * .05 + A3(0, 0, .06), p - q * .06 + A3(0, 0, H * .4), p - q * .05 + A3(0, 0, H - .08)], .012, 7)
    n, u, w, c, W = face_frame(i, 6, AP - .02, PH); [bx(c - n * .012 + A3(0, 0, z), (.024, W - .07, .036), 'Alodine', rotz(PH + i * pi / 3), .002) for z in (.02, H * .50, H - .02)]
for z, h in ((.0, .26), (H * .50, .16)): slab(ngon(C - .03, 6, PH + pi / 6), (0, 0, z), ex_, ey_, .028, 'Honeycomb', holes=[circle(h, 60)], b=.002); [bolt_circle((0, 0, z + .014), ez_, r, 30, .0032) for r in (.32, .44, .55)]
tube(.02, H * .48, .30, 'CFRP', .010, a0=deg(30), a1=deg(330), ribs=4)
for i in range(6):
    n, u, w, c, W = face_frame(i, 6, AP, PH); c = c + ez_ * H / 2; part('Satellite_Body', f'Body_Panel_{i + 1}', tuple(n * .95)); R = np.stack([u, ez_, n], 1); f = c + n * .027
    if i in (0, 2, 4):                                      # body cells
        wall(c, n, W - .03, H - .02, None, pipes=0); slab(rect(W - .08, H - .10, r=.01), c + n * .012, u, ez_, .012, 'CFRP', b=.002); nx, ny = 14, 16; grid(flat(c + n * .0195, u, ez_, W - .11, H - .14, 2, 2), 'Navy cells', np.array([[[0, 0], [0, ny * .08]], [[nx * .04, 0], [nx * .04, ny * .08]]])); [bx(c + n * .0205 + u * x * (W / 2 - .048), (.010, H - .14, .003), 'Kapton tape', R, .0005) for x in (-1, 1)]
    else:
        wall(c, n, W - .03, H - .02, 'Black Kapton', pipes=4)
        for z, s in ((.34, .34), (-.36, .30)): bx(f + n * .002 + ez_ * z, (s * 1.12, s * 1.12, .012), 'Alodine', R); grid(flat(f + n * .0092 + ez_ * z, u, ez_, s, s, 2, 2), 'OSR radiator'); bolt_rect(f + n * .008 + ez_ * z, u, ez_, s * 1.06, s * 1.06, 6, 6, .0026)
        [sun_sensor(f - n * .010 + u * s * .24 + ez_ * .62, n) for s in (-1, 1)]; [dsub(f - n * .012 + u * (k - 1) * .09 - ez_ * .62, n, u, .05) for k in range(3)]
    if i == 4: bx(f + ez_ * .10, (.34, .235, .006), 'Aluminium', R); decal(f + ez_ * .10 + n * .0045, n, ez_, .315, .21)
part('Satellite_Body', 'Body_Top_Deck', (0, 0, .75)); slab(ngon(C + .004, 6, PH + pi / 6), (0, 0, H + .006), ex_, ey_, .028, 'Honeycomb', holes=[circle(.31, 72)], b=.002)
for i in range(6): n, u, w, c, W = face_frame(i, 6, AP * .985, PH); rr = np.linspace(.36 / AP, 1, 30); t2 = np.linspace(-1, 1, 34); blanket(np.stack([c * r + u * (W / 2 * .985 * r * t2[:, None]) for r in rr], 0) + A3(0, 0, H + .022), 'Black Kapton', .008, .16)
lt((0, 0, H + .02), ez_, [(.31, 0), (.35, 0), (.35, .012), (.33, .018), (.31, .018)], 'Alodine', 96, closed=True); bolt_circle((0, 0, H + .032), ez_, .338, 30, .003)
# --- telescope
T0 = H + .30; part('Telescope', 'Telescope_Mirrors', (0, 0, 2.05)); placed(lambda: cassegrain(.245, .92, .20, spider=3, barrel=False), (0, 0, T0)); [cy(polar(.262, a, T0 + .03), polar(.262, a, T0 + .86), .006, 'CFRP', 14) for a in (.39, .39 + 2.094, .39 + 4.189)]; ring((0, 0, T0 + .86), ez_, .262, .006, 'Titanium', 96); ring((0, 0, T0 + .03), ez_, .262, .006, 'Titanium', 96)
part('Telescope', 'Telescope_Barrel', (0, 0, 3.25)); placed(lambda: cassegrain(.245, .92, .20, 'CFRP', None, 8, optics=False), (0, 0, T0)); [blanket(around([(.300, T0 + .02), (.300, T0 + .62)], a, a + 2 * pi / 3 - .02, 60, 60), 'Silver Teflon', .006, .14, buttons=2) for a in (0, 2 * pi / 3, 4 * pi / 3)]
lt((0, 0, T0 + .90), ez_, [(.268, 0), (.300, 0), (.300, .05), (.285, .06), (.268, .05)], 'Black anodised', 96, closed=True)
# --- truss
part('Telescope_Frame', ex=(0, 0, 1.45)); zt = T0 + .78; slab(circle(.47, 96), (0, 0, zt), ex_, ey_, .034, 'CFRP', holes=[circle(.312, 72)], side='Alodine', b=.003); bolt_circle((0, 0, zt + .017), ez_, .44, 36, .0032); bolt_circle((0, 0, zt + .017), ez_, .335, 24, .003)
for k in range(6): a = k * pi / 3 + PH; [strut(polar(.60, a + s * .16, H + .024), polar(.43, a + s * .42, zt - .018), .017, 'CFRP', 'Titanium', 20) for s in (-1, 1)]; bx(polar(.60, a, H + .026), (.10, .26, .012), 'Titanium', rotz(a)); bolt_at([polar(.60, a + s, H + .032) for s in (-.17, -.05, .05, .17)], ez_, .0036)
for k in range(3): a = k * 2 * pi / 3; strut(polar(.33, a + .2, T0 - .02), polar(.33, a + .8, H + .03), .011, 'CFRP', 'Titanium', 14); strut(polar(.33, a + .8, T0 - .02), polar(.33, a + .2, H + .03), .011, 'CFRP', 'Titanium', 14); bx(polar(.305, a + .5, zt), (.03, .07, .05), 'Titanium', rotz(a + .5))
part('Detector', ex=(0, 0, 1.05)); zd = H + .115; mosaic((0, 0, zd + .06), ex_, ey_, 5, 1, .034, .016, .003, 'CCD', 'SiC', .012); bx((0, 0, zd + .018), (.24, .15, .04), 'Box black'); ebox((0, 0, zd - .045), (.26, .20, .07), 'Box alodine', None, 4, fins=False); [tb([(x, .06, zd + .02), (x * 1.3, .14, zd + .03), (x * 1.7, .22, zd - .06)], .006, 'Copper', 10, 8) for x in (-.07, 0, .07)]; [strut(polar(.14, a, zd + .04), polar(.27, a, zd + .11), .007, 'Titanium', 'Titanium', 10, False) for a in np.linspace(0, 2 * pi, 3, endpoint=False) + .5]
# --- wings, opened from the lower edge
for s, nm in ((1, 'North'), (-1, 'South')):
    part('Solar_Wings', f'Solar_Wing_{nm}', (0, -s * 1.35, .25)); n = A3(0, -s, 0); d = unit(n + ez_ * .10); u = ex_; m = unit(np.cross(d, np.cross(ez_, d))); v = np.cross(m, d); h0 = n * (AP + .05) + ez_ * .10; L, Wd = .72, .78
    for k in range(2):
        q = h0 + d * (.05 + L / 2 + k * (L + .03)); panel(q, d, v, L, Wd, 'Navy cells', 'CFRP', .022); [hinge(h0 + d * (.03 + k * (L + .03)) + v * t * Wd * .34, v, -m, .10) for t in (-1, 1)]; bx(q + m * .0175, (.012, Wd * .95, .003), 'Kapton tape', np.stack([d, v, m], 1), .0005)
    [strut(h0 + n * .0 + v * t * .20 + ez_ * .55, h0 + d * .55 + v * t * .20 + m * .02, .010, 'CFRP', 'Titanium', 14) for t in (-1, 1)]; wires([h0 + v * .06, h0 + d * .10 + v * .08 - m * .03, h0 + d * .5 + v * .06 - m * .02], .008, 5)
# --- antennas and star trackers on the ring
part('Antennas_and_Trackers', ex=(0, 0, 4.2)); z = zt + .018
for a, k in ((.35, 0), (2.45, 1), (4.55, 2)):
    p = polar(.40, a, z); lt(p, ez_, [(0, 0), (.045, 0), (.045, .006), (.018, .010), (.018, .09), (0, .09)], 'Aluminium', 30); bolt_circle(p + ez_ * .006, ez_, .035, 6, .0022); cy(p + A3(-.03, 0, .10), p + A3(.03, 0, .10), .018, 'Black anodised', 20); d = unit(polar(.35, a, 1)); horn(p + ez_ * .10 + d * .17, d, .050, .13, 'White paint', 9, False); tb([p + A3(.02, .02, .01), p + A3(.03, .02, .08), p + ez_ * .11 + d * .02], .005, 'Copper', 8, 8)
for a in (1.4, 5.6): p = polar(.40, a, z); d = unit(polar(.75, a, .8)); tracker(p + ez_ * .12 + d * .03, d, .24, .050); strut(p + ez_ * .10 - d * .05, p, .012, 'Titanium', 'Titanium', 12, False)
tc_horn(polar(.40, 3.5, z), ez_, .03, .08, .12); whip(polar(.42, 2.95, z), ez_, .26)
# --- HALE: Hall-effect engine with its xenon feed on the side
part('Electric_Propulsion', ex=(1.55, 0, -.15)); n, u, w, c, W = face_frame(1, 6, AP, PH); n = polar(1, PH + 0 * pi / 3); n = A3(1, 0, 0) if False else polar(1, PH + 5 * pi / 3); c = n * (AP + .02) + ez_ * .62; ion(c + n * .16, n, .075); lt(c, n, [(0, 0), (.13, 0), (.13, .012), (.10, .02), (.10, .07), (0, .07)], 'Alodine', 40); bolt_circle(c + n * .012, n, .118, 10, .003); NODES[-1] = ('Electric_Propulsion', 'Electric_Propulsion', tuple(n * 1.5))
part('Electric_Propulsion', 'Xenon_Tank', (0, 0, -.95)); tank((0, 0, .36), .185, .10, mat='Xenon CFRP'); tb([(0, 0, .13), (.05, .03, .09), (.18, .08, .08), (.36, .05, .10)], .005, 'Steel', 8, 8); bx((.0, .0, .085), (.10, .10, .05), 'Box grey'); [cy((sx * .03, .06, .085), (sx * .03, .12, .085), .012, 'Steel', 16) for sx in (-1, 1)]
# --- electronics around the tube, shelf at half height
zs = H * .50 + .014
part('Computers', 'Flight_Computer', (-1.35, -.5, .45)); computer((-.36, -.14, zs + .17), (.32, .22, .26), rotz(deg(200) - pi / 2) @ rotz(pi)); part('Computers', 'Image_Processor', (-1.05, .85, .45)); ebox((-.22, .33, zs + .13), (.30, .20, .20), 'Box alodine', rotz(deg(124) - pi / 2) @ rotz(pi), 4, fins=True); wires([(-.30, .05, zs + .05), (-.22, .1, zs + .04), (-.15, .2, zs + .06)], .010, 6)
part('Batteries', ex=(1.05, .95, .35)); battery((.24, .33, zs + .13), (.36, .22, .19), rotz(deg(54) - pi / 2) @ rotz(pi), 10, 5); part('Computers', 'Power_Unit', (1.35, -.45, .45)); power_unit((.37, -.14, zs + .14), (.32, .20, .20), rotz(deg(-20) - pi / 2) @ rotz(pi))
for k in range(4): a = deg(45) + k * pi / 2; e = polar(1, a); part('Reaction_Wheels', f'Reaction_Wheel_{k + 1}', tuple(e * 1.0 + A3(0, 0, -.45))); d = unit(e * .7 + ez_ * .72); q = e * .44 + ez_ * .20; wheel(q, d, .100, up=np.cross(d, ez_)); [strut(q + basis(d, np.cross(d, ez_)) @ polar(.105, j * 2.09 + .4) - d * .05, A3(q[0] + .06 * math.cos(j * 2.09), q[1] + .06 * math.sin(j * 2.09), .016), .008, 'Titanium', 'Titanium', 12, False) for j in range(3)]
part('Launch_Ring', ex=(0, 0, -1.75)); adapter(-.014, .42); slab(ngon(C - .01, 6, PH + pi / 6), (0, 0, -.020), ex_, ey_, .010, 'Aluminium', holes=[circle(.24, 48)], b=.001); [nozzle(polar(.52, k * pi / 3 + PH, -.026), (0, 0, -1), .07) for k in range(6)]; [lt(polar(.33, k * pi / 2, -.025), -ez_, [(.02, 0), (.02, .05), (.012, .055), (0, .055)], 'Steel', 20) for k in range(4)]
save(size_of('imece') * 1.12)
