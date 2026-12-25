"""Göktürk-1 (2016): Proteus platform below, gold payload module with the HiRI telescope above, two wings of three panels."""
from satkit import *
G = lambda x, y, z: (x, -z, y)                                # ways as in the light model (glTF axes)
A, Hp, Hm = .50, .98, 1.18; Z1 = Hp + .06; ZT = Z1 + Hm
# --- Proteus platform: aluminium frame, four panels with silver tiles, launch ring below
part('Proteus_Platform', 'Platform_Frame', G(0, -1.3, 0))
for x in (-1, 1):
    for y in (-1, 1):
        c = A3(x * (A - .025), y * (A - .025), 0); bx(c + (0, 0, Hp / 2), (.05, .05, Hp), 'Alodine', None, .003); [bolt_at([c + (x * .025, k * .012, z) for z in np.linspace(.05, Hp - .05, 12) for k in (-1, 1)], (x, 0, 0), .0032)]; [bolt_at([c + (k * .012, y * .025, z) for z in np.linspace(.05, Hp - .05, 12) for k in (-1, 1)], (0, y, 0), .0032)]
deck(0, A * 2, A * 2, -1, 'Silver MLI', hole=.36); deck(Hp, A * 2, A * 2, 1, None); adapter(-.01, .47)
for a in np.linspace(0, 2 * pi, 8, endpoint=False) + .39: strut(polar(.42, a, .02), polar(.40, a, Hp * .45), .012, 'CFRP', 'Titanium', 14, False)
lt((0, 0, -.02), -ez_, [(0, 0), (.33, 0), (.34, .02), (.28, .10), (.12, .15), (0, .155)], 'Silver Teflon', 72)
for k in range(4): a = k * pi / 2 + pi / 4; nozzle(polar(.60, a, -.02), (math.cos(a) * .25, math.sin(a) * .25, -1), .09); bx(polar(.60, a, -.012), (.10, .10, .014), 'Aluminium', rotz(a))
for i, (n, nm) in enumerate((((1, 0, 0), 'PX'), ((-1, 0, 0), 'MX'), ((0, 1, 0), 'PY'), ((0, -1, 0), 'MY'))):
    n = A3(*n); part('Proteus_Platform', f'Platform_Panel_{nm}', tuple(n * .75 + A3(0, 0, -1.3))); c = n * (A + .012) + A3(0, 0, Hp / 2); wall(c, n, A * 2 - .06, Hp - .04, 'OSR radiator', osr=(.80, .78), border='Silver MLI', pipes=4); u = np.cross(ez_, n)
    if nm == 'PX':
        for k in range(3): p = c + n * .03 + u * .40 + ez_ * (k - 1) * .26; nozzle(p, unit(n + u * .3), .10); bx(p - n * .01, (.09, .09, .02) if True else 0, 'Aluminium')
    [sun_sensor(c + n * .012 + u * s * .42 + ez_ * .43, n) for s in (-1, 1)]; [dsub(c + n * .010 + u * (k - 2) * .07 - ez_ * .45, n, u, .05) for k in range(5)]
part('Platform_Internals', 'Hydrazine_Tank', G(0, -.15, 0)); tank((0, 0, Hp * .50), .265, .02, strap='Alodine'); [strut(polar(.30, k * pi / 2 + .785, Hp * .5), polar(.46, k * pi / 2 + .785, Hp * .5 - .22), .012, 'CFRP', 'Titanium', 14) for k in range(4)]; tb([(0, 0, Hp * .5 - .30), (.06, .03, .12), (.22, .10, .07), (.40, .32, .05)], .006, 'Steel', 8, 8); [tb([(.22, .10, .07), polar(.35, a, .06), polar(.55, a, .02)], .004, 'Steel', 8, 8) for a in (pi / 4, 3 * pi / 4, 5 * pi / 4, 7 * pi / 4)]
for k in range(4): a = k * pi / 2; e = polar(1, a); part('Platform_Internals', f'Wheel_{k + 1}', tuple(e * .55 + A3(0, 0, -.55))); d = unit(e * .7 + ez_ * .7); c = e * .335 + ez_ * .20; wheel(c, d, .105, up=np.cross(d, ez_)); [strut(c + basis(d, np.cross(d, ez_)) @ polar(.11, q * 2.09 + .4) - d * .05, A3(c[0] + .07 * math.cos(q * 2.09), c[1] + .07 * math.sin(q * 2.09), .02), .008, 'Titanium', 'Titanium', 12, False) for q in range(3)]
part('Platform_Internals', 'Battery', G(.45, .15, -.35)); battery((.20, .33, Hp - .16), (.34, .20, .17), rotz(pi), 10, 4)
part('Platform_Internals', 'Flight_Computer', G(-.45, .15, -.35)); computer((-.22, .33, Hp - .19), (.30, .20, .24), rotz(pi))
part('Platform_Internals', 'Power_Unit', G(.45, .15, .35)); power_unit((.21, -.33, Hp - .17), (.32, .20, .18))
part('Platform_Internals', 'S_Band_Transmitter', G(-.45, .15, .35)); ebox((-.22, -.33, Hp - .18), (.26, .18, .16), 'Box white', None, 4, fins=True); gyro((-.22, -.33, Hp - .02), .10); [rod((-.40, 0, .50 + s * .10), (0, 1, 0), .5, .012) for s in (-1, 1)]
# --- payload module
for i, (n, nm) in enumerate((((1, 0, 0), 'PX'), ((-1, 0, 0), 'MX'), ((0, 1, 0), 'PY'), ((0, -1, 0), 'MY'))):
    n = A3(*n); B_ = A + .04; part('Payload_Module_HiRI', f'Payload_Panel_{nm}', tuple(n * 1.05 + A3(0, 0, .35))); c = n * B_ + A3(0, 0, Z1 + Hm / 2); wall(c, n, B_ * 2 - .02, Hm, 'Gold MLI', pipes=0); u = np.cross(ez_, n); R = np.stack([u, ez_, n], 1)
    if nm == 'MY':
        for x, z, w, h in ((0, .27, .80, .46), (-.21, -.28, .36, .44), (.21, -.28, .36, .44)): bx(c + n * .018 + u * x + ez_ * z, (w, h, .012), 'Aluminium', R); grid(flat(c + n * .0252 + u * x + ez_ * z, u, ez_, w - .02, h - .02, 2, 2), 'OSR radiator'); bolt_rect(c + n * .024 + u * x + ez_ * z, u, ez_, w - .01, h - .01, 7, 5, .0026)
        bx(c + n * .020 - ez_ * .545, (.30, .012, .06), 'Aluminium', None)
    if nm == 'PY': decal(c + n * .0225 + ez_ * .25, n, ez_, .42, .28); bx(c + n * .016 + ez_ * .25, (.45, .31, .010), 'Aluminium', R)
    [rail(c + n * .012 + u * s * .42 - ez_ * .3, c + n * .012 + u * s * .42 + ez_ * .2, n) for s in (-1, 1)] if nm in ('PX', 'MX') else None
part('Payload_Module_HiRI', 'Payload_Frame', G(0, .35, 0)); deck(Z1, A * 2 + .06, A * 2 + .06, 1, None, hole=.20)
for x in (-1, 1):
    for y in (-1, 1): c = A3(x * (A + .005), y * (A + .005), 0); tb([c + (0, 0, Z1), c + (0, 0, ZT - .02)], .017, 'CFRP', 12); [bx(c + (0, 0, z), (.06, .06, .04), 'Alodine', None, .002) for z in (Z1 + .03, Z1 + Hm / 2, ZT - .04)]; strut(c + A3(-x * .02, -y * .02, .06 + Z1), A3(x * .30, y * .30, Z1 + .02), .010, 'CFRP', 'Titanium', 12, False)
for k, (x, y) in enumerate(((.34, .34), (-.34, .34), (-.34, -.34), (.34, -.34))): ebox((x, y, Z1 + .12), (.20, .20, .17), ('Box alodine', 'Box black', 'Box grey', 'Box white')[k], rotz(k * pi / 2 + pi / 4), 3, False)
# --- telescope: silicon-carbide mirrors in a carbon barrel, sunshade on top
part('HiRI_Telescope', ex=G(0, 1.1, 0)); placed(lambda: cassegrain(.325, 1.02, .20, 'CFRP', 'Black Kapton', 7, (deg(-60), deg(230))), (0, 0, Z1 + .24)); [strut(polar(.36, a, Z1 + .20), polar(.44, a + .3 * s, Z1 + .02), .010, 'CFRP', 'Titanium', 14) for a in np.linspace(0, 2 * pi, 3, endpoint=False) + .5 for s in (-1, 1)]
part('HiRI_Telescope', 'HiRI_Sunshade', G(0, 1.75, 0)); blanket(around([(.465, ZT - .02), (.465, ZT + .22)], 0, 2 * pi - .001, 140, 24), 'Amber MLI', .008, .12, buttons=8); lt((0, 0, ZT - .02), ez_, [(.440, 0), (.480, 0), (.480, .016), (.440, .016)], 'Aluminium', 128, closed=True); lt((0, 0, ZT + .22), ez_, [(.438, -.01), (.486, -.01), (.490, .012), (.480, .026), (.448, .026), (.438, .012)], 'White paint', 128, closed=True); grid(around([(.455, ZT), (.455, ZT + .215)], 0, 2 * pi, 128, 6), 'Black paint', flip=True)
for k in range(5): lt((0, 0, ZT + .03 + k * .042), ez_, [(.455, 0), (.415, .018), (.455, .002)], 'Black paint', 128)
bolt_circle((0, 0, ZT - .004), ez_, .473, 36, .003); deck(ZT - .035, A * 2 + .06, A * 2 + .06, 1, 'Gold MLI', hole=.44)
part('HiRI_Telescope', 'HiRI_Focal_Plane', G(0, .72, 0)); mosaic((0, 0, Z1 + .075), ex_, ey_, 5, 1, .045, .020, .003, 'CCD', 'SiC', .014); bx((0, 0, Z1 + .035), (.30, .14, .04), 'Box black'); [tb([(x, .06, Z1 + .05), (x * 1.2, .16, Z1 + .07), (x * 1.4, .26, Z1 + .05)], .006, 'Copper', 10, 8) for x in (-.08, 0, .08)]; bx((0, .29, Z1 + .05), (.30, .06, .06), 'Copper'); wires([(-.12, -.06, Z1 + .05), (-.18, -.14, Z1 + .08), (-.26, -.22, Z1 + .10)], .008, 6)
# --- star trackers on the front edge
part('Star_Trackers', ex=G(0, .8, .9))
for x in (-1, 1): c = A3(x * .36, -A - .16, ZT - .10); d = unit(A3(x * .55, -.62, .62)); tracker(c, d, .34, .068, base='Black anodised'); strut(c - d * .09, A3(x * .30, -A - .06, ZT - .24), .012, 'CFRP', 'Titanium', 12); strut(c - d * .09, A3(x * .44, -A - .06, ZT - .10), .012, 'CFRP', 'Titanium', 12); wires([c - d * .05, c + A3(0, -.05, -.16), A3(x * .28, -A - .07, ZT - .34)], .006, 4)
# --- solar wings
for s, nm in ((1, 'Solar_Array_+X'), (-1, 'Solar_Array_-X')):
    part(nm, nm, (s * 1.0, 0, 0)); n = unit(A3(-s * .30, -.42, .80)); d = unit(A3(s, 0, .0) - n * (A3(s, 0, 0) @ n)); n = unit(n - d * (n @ d)); wing(A3(s * (A + .055), 0, ZT - .30), d, n, 3, .40, .92, .018, 'Navy cells', 'CFRP', yoke=.22, arm=.20, th=.018)
# --- X-band antenna on its gimbal, below
part('X_Band_Gimbal_Antenna', ex=G(.5, -1.8, .5)); q = A3(.34, -.40, -.03); lt(q, -ez_, [(0, 0), (.075, 0), (.075, .010), (.05, .014), (.05, .07), (0, .07)], 'Aluminium', 40); bolt_circle(q - ez_ * .010, -ez_, .062, 8, .0028); d = unit(A3(.35, -.45, -.8)); p = q - ez_ * .10; bx(p, (.07, .06, .06), 'Alodine'); cy(p - ex_ * .055, p + ex_ * .055, .024, 'Black anodised', 24); horn(p + d * .20, d, .055, .14, 'White paint', 10, False); lt(p + d * .03, d, [(0, 0), (.022, 0), (.022, .04), (0, .04)], 'Steel', 20); tb([p + A3(.03, .03, .02), p + A3(.07, .05, .04), q + A3(.06, .03, 0)], .006, 'Copper', 10, 8)
# --- magnetometers and S-band antennas on masts
part('Magnetometers', ex=G(0, -1.6, -.7))
for x in (-1, 1): q = A3(x * .30, .36, -.03); cy(q, q - A3(0, -.06, .26), .010, 'CFRP', 16); bx(q - A3(0, -.065, .285), (.07, .05, .05), 'White paint'); lt(q, -ez_, [(0, 0), (.035, 0), (.035, .008), (.014, .012), (0, .012)], 'Aluminium', 28); wires([q - A3(-.012, 0, .02), q - A3(-.016, -.03, .13), q - A3(-.02, -.06, .26)], .004, 3)
patch_antenna((0, .42, -.028), (0, 0, -1), .09, ey_)
# --- cables and small fittings
part('Harness_and_Details', ex=G(0, 0, -1.0)); y = A + .075
for x in (-1, 1): wires([(x * .30, y - .03, .15), (x * .33, y + .004, .5), (x * .32, y, Hp), (x * .36, y + .03, Z1 + .4), (x * .30, y + .012, ZT - .15)], .013, 8, ties=.07); [bx((x * .33, y - .02, z), (.05, .012, .02), 'Aluminium') for z in (.3, .7, Z1 + .15, Z1 + .6)]
wires([(-.28, y, Hp - .1), (0, y + .02, Hp - .03), (.28, y, Hp - .1)], .010, 6); [tc_horn((x, A + .10, ZT - .12), (0, .5, .85), .03, .08, .10) for x in (-.44, .44)]
save(size_of('gokturk-1'))
