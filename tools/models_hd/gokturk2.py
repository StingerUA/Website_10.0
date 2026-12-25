"""Göktürk-2 (2012): 409 kg, hexagonal prism, EOS-C telescope looking down, three fixed panels opened from the upper edge."""
from satkit import *
G = lambda x, y, z: (x, -z, y); AP, H = .52, 1.20; C = AP / math.cos(pi / 6); PH = 0.
part('Body_Structure')
for i in range(6):
    a = PH + (i + .5) * pi / 3; q = polar(1, a); p = q * (C - .035); bx(p + A3(0, 0, H / 2), (.045, .055, H - .02), 'Alodine', rotz(a), .003); bolt_at([p + q * .023 + A3(0, 0, z) for z in np.linspace(.05, H - .05, 12)], q, .0032)
    n, u, w, c, W = face_frame(i, 6, AP - .02, PH)
    for z in (.02, H * .52, H - .02): bx(c - n * .012 + A3(0, 0, z), (.024, W - .07, .034), 'Alodine', rotz(PH + i * pi / 3), .002)
    strut(c - n * .02 - u * W * .42 + ez_ * .06, c - n * .02 + u * W * .42 + ez_ * (H * .50), .009, 'CFRP', 'Titanium', 12, False); wires([p - q * .05 + A3(0, 0, .06), p - q * .06 + A3(0, 0, H * .4), p - q * .05 + A3(0, 0, H - .08)], .011, 7)
O = ngon((C - .02), 6, PH + pi / 6)
slab(O, (0, 0, .0), ex_, ey_, .030, 'Honeycomb', holes=[circle(.31, 72)], b=.002); slab(ngon(C - .06, 6, PH + pi / 6), (0, 0, H * .52), ex_, ey_, .026, 'Honeycomb', holes=[circle(.13, 40)], b=.002)
for r in (.35, .42, .49): bolt_circle((0, 0, -.015), -ez_, r, 30, .0032); bolt_circle((0, 0, H * .52 + .013), ez_, r, 24, .003)
lt((0, 0, -.015), -ez_, [(.31, 0), (.335, 0), (.335, .010), (.325, .016), (.31, .016)], 'Aluminium', 96, closed=True)
names = {3: ('Side_Panels_Radiators', G(-.87, 0, .5)), 4: ('Side_Panels_Radiators', G(-.87, 0, .5)), 1: ('Side_Panels_Access', G(0, 0, -1.)), 2: ('Side_Panels_Access', G(0, 0, -1.)), 0: ('Side_Panels_Flag', G(.87, 0, .5)), 5: ('Side_Panels_Flag', G(.87, 0, .5))}
for i in range(6):
    n, u, w, c, W = face_frame(i, 6, AP, PH); c = c + ez_ * H / 2; card, e = names[i]; part(card, f'Side_Panel_{i + 1}', e); wall(c + n * .004, n, W - .03, H - .02, 'Copper MLI' if i in (3, 4) else 'Amber MLI' if i in (0, 5) else 'Bronze Kapton', pipes=3 if i in (3, 4) else 0); R = np.stack([u, ez_, n], 1); f = c + n * .027
    if i in (3, 4, 1): bx(f + ez_ * .28, (.30, .34, .010), 'Aluminium', R); grid(flat(f + ez_ * .28 + n * .0062, u, ez_, .285, .325, 2, 2), 'OSR radiator'); bolt_rect(f + ez_ * .28 + n * .005, u, ez_, .293, .333, 6, 6, .0024)
    if i == 2: bx(f + ez_ * .1, (.20, .24, .010), 'Aluminium', R); lt(f + ez_ * .1 + n * .005, n, [(.055, 0), (.055, .03), (.050, .034), (.047, .012), (0, .012)], 'Alodine', 44); [cy(f + ez_ * .1 + n * .016 + R @ polar(r, a), f + ez_ * .1 + n * .028 + R @ polar(r, a), .0022, 'Gold plate', 8) for r, k in ((.014, 6), (.028, 12), (.040, 18)) for a in np.linspace(0, 2 * pi, k, endpoint=False)]; bolt_circle(f + ez_ * .1 + n * .005, n, .072, 10, .0028); [dsub(f - ez_ * .2 + u * (k - 1) * .08, n, u, .05) for k in range(3)]
    if i == 5: bx(f + ez_ * .06, (.36, .25, .006), 'Aluminium', R); decal(f + ez_ * .06 + n * .0045, n, ez_, .33, .22); bolt_rect(f + ez_ * .06 + n * .003, u, ez_, .345, .235, 5, 4, .0022)
    if i in (0, 5): sun_sensor(f - ez_ * .40 + u * .14, n, .045)
    if i == 0: bx(f + ez_ * .30, (.26, .30, .010), 'Aluminium', R); grid(flat(f + ez_ * .30 + n * .0062, u, ez_, .245, .285, 2, 2), 'White paint'); patch_antenna(f - ez_ * .12, n, .07)
    tb([f - u * .16 - ez_ * .57 + n * .002, f - u * .16 + ez_ * .57 + n * .002], .006, 'Kapton tape', 6)
# --- solar panels: fixed, hinged at the upper edge
for k, (i, e) in enumerate(((3, G(-1.5, .25, 0)), (5, G(.75, .25, 1.3)), (1, G(.75, .25, -1.3)))):
    part(f'Solar_Array_{k + 1}', f'Solar_Array_{k + 1}', e); n, u, w, c, W = face_frame(i, 6, AP, PH); t = deg(22); d = unit(n * math.cos(t) + ez_ * math.sin(t)); m = unit(np.cross(d, u) * -1) if False else unit(ez_ * math.cos(t) - n * math.sin(t)); v = np.cross(m, d); h0 = n * (AP + .035) + ez_ * (H - .02); L, Wd = 1.02, W - .02; q = h0 + d * (.05 + L / 2); panel(q, d, v, L, Wd, 'Navy cells', 'CFRP', .020)
    for s in (-1, 1): hinge(h0 + d * .02 + v * s * Wd * .33, v, -m, .10); bx(h0 - n * .015 + v * s * Wd * .33 - ez_ * .02, (.03, .10, .05), 'Aluminium', rotz(math.atan2(n[1], n[0]))); tb([h0 - ez_ * .20 + v * s * Wd * .22 - n * .005, h0 + d * .30 + v * s * Wd * .22 - m * .02], .006, 'CFRP', 10); lt(h0 + d * .30 + v * s * Wd * .22 - m * .022, -m, [(.016, 0), (.016, .01), (0, .012)], 'Titanium', 18)
    bx(q + m * .0165, (.012, Wd * .96, .003), 'Kapton tape', np.stack([d, v, m], 1), .0005); bx(q + m * .0165, (L * .96, .012, .003), 'Kapton tape', np.stack([d, v, m], 1), .0005); wires([h0 + v * .08, h0 + d * .08 + v * .08 - m * .03, q - m * .02 + v * .1], .007, 5)
# --- top deck with the launch ring and separation springs
part('Top_Deck_and_Adapter', ex=G(0, .75, 0)); slab(ngon(C + .005, 6, PH + pi / 6), (0, 0, H + .006), ex_, ey_, .026, 'Honeycomb', b=.002)
for i in range(6): n, u, w, c, W = face_frame(i, 6, AP * .985, PH); rr = np.linspace(.32 / AP, 1, 30); t2 = np.linspace(-1, 1, 34); blanket(np.stack([c * r + u * (W / 2 * .985 * r * t2[:, None]) for r in rr], 0) + A3(0, 0, H + .021), 'Bronze Kapton', .008, .16)
lt((0, 0, H + .019), ez_, [(.25, 0), (.305, 0), (.305, .014), (.285, .020), (.282, .070), (.300, .082), (.300, .098), (.262, .098), (.262, .020), (.25, .014)], 'Aluminium', 128, closed=True); bolt_circle((0, 0, H + .033), ez_, .295, 36, .0036)
for k in range(4): a = k * pi / 2 + .5; cy(polar(.225, a, H + .02), polar(.225, a, H + .10), .016, 'Steel', 22); lt(polar(.225, a, H + .10), ez_, [(.022, 0), (.022, .006), (0, .008)], 'Aluminium', 22); [ring(polar(.225, a, H + .03 + j * .011), ez_, .019, .0022, 'Steel', 22, 6) for j in range(6)]
[lt(polar(.42, a, H + .02), ez_, [(.03, 0), (.03, .010), (.026, .014), (0, .015)], 'Beige paint', 32) for a in (.52, 3.66)]
# --- telescope, looks down through the lower deck; detectors above it
part('EOS_C_Telescope', ex=G(0, -1.25, 0)); placed(lambda: cassegrain(.235, .66, .20, 'CFRP', 'Silver MLI', 8, (deg(-40), deg(250)), spider=3), (0, 0, H * .52 - .10), (0, 0, -1)); lt((0, 0, .0), -ez_, [(.262, -.02), (.272, -.02), (.272, .07), (.262, .07)], 'Black anodised', 96, closed=True)
for k in range(3): a = k * 2 * pi / 3 + .2; [strut(polar(.27, a, H * .32), polar(.42, a + s * .32, H * .52 - .02), .010, 'CFRP', 'Titanium', 14) for s in (-1, 1)]
part('Focal_Plane_PAN_MS', ex=G(0, .4, 0)); zf = H * .52 + .05; mosaic((0, 0, zf + .03), ex_, -ey_, 1, 5, .16, .012, .004, 'CCD', 'SiC', .012); bx((0, 0, zf + .072), (.22, .16, .05), 'Box black'); ebox((0, .0, zf + .15), (.26, .18, .09), 'Box alodine', None, 4, fins=True); [tb([(x, -.08, zf + .06), (x * 1.3, -.16, zf + .08), (x * 1.6, -.22, zf + .01)], .006, 'Copper', 10, 8) for x in (-.07, 0, .07)]; [strut(polar(.12, a, zf + .04), polar(.17, a, H * .52 + .016), .007, 'Titanium', 'Titanium', 10, False) for a in np.linspace(0, 2 * pi, 6, endpoint=False)]
part('Kuzgun_SWIR_Camera', ex=G(.56, -.5, -.2)); c = A3(.40, .06, .05)
def swir():
    lt((0, 0, 0), ez_, [(0, -.16), (.05, -.16), (.05, -.05), (.042, -.045), (.042, 0), (.052, .004), (.052, .04), (.040, .046), (.040, .10), (.050, .104), (.050, .16), (.046, .16), (.044, .11), (0, .10)], 'Black anodised', 64); lt((0, 0, .11), ez_, [(.044, 0), (.02, .010), (0, .012)], 'Amber glass', 48); [ring((0, 0, z), ez_, .052, .002, 'Alodine', 56, 6) for z in (.02, .13)]; [lt((0, 0, -.15 + k * .012), ez_, [(.05, 0), (.062, .001), (.062, .003), (.05, .004)], 'Aluminium', 48) for k in range(8)]; bx((0, 0, -.20), (.11, .09, .07), 'Box alodine'); dsub((.055, 0, -.20), (1, 0, 0), (0, 1, 0), .04, cable=1); bolt_circle((0, 0, .04), ez_, .047, 8, .002)
placed(swir, c + ez_ * .06, (0, 0, -1)); lt((c[0], c[1], -.016), -ez_, [(.055, 0), (.07, 0), (.07, .02), (.055, .02)], 'Aluminium', 48, closed=True)
part('Star_Trackers', ex=G(0, -.7, 0))
for s in (-1, 1): c = A3(-.28, s * .30, .06); d = unit(A3(-.30, s * .45, -.84)); tracker(c + ez_ * .02, d, .22, .045)
part('S_Band_Antennas', ex=G(0, -.45, 0))
for k in range(3): a = k * 2 * pi / 3 + pi / 6; p = polar(C - .03, a, -.015); lt(p, -ez_, [(.03, 0), (.03, .006), (.016, .010), (.022, .06), (.030, .10), (.028, .10), (.014, .02), (0, .02)], 'Aluminium', 36); bolt_circle(p - ez_ * .006, -ez_, .024, 5, .0022); tb([p + A3(0, 0, .02), p * A3(.92, .92, 1) + A3(0, 0, .06), p * A3(.85, .85, 1) + A3(0, 0, .12)], .004, 'Copper', 8, 8)
part('X_Band_Antenna', ex=G(.3, -.9, .18)); p = A3(.10, -.40, -.015); lt(p, -ez_, [(.05, 0), (.05, .008), (.032, .012), (.032, .035), (.055, .055), (.075, .10), (.072, .10), (.048, .055), (.02, .04), (0, .05)], 'Alodine', 56); bolt_circle(p - ez_ * .008, -ez_, .042, 8, .0024); rectube([p + ez_ * .02, p + ez_ * .06, p + A3(0, .06, .09), p + A3(0, .12, .10)], .020, .011, 'Aluminium', ex_)
# --- electronics on the shelf and the lower deck
part('Flight_Computer_and_Data', 'Flight_Computer', G(-.39, 0, .23)); computer((-.24, -.22, H * .52 + .16), (.26, .20, .22), rotz(deg(210) - pi / 2) @ rotz(pi)); part('Flight_Computer_and_Data', 'Image_Memory', G(-.55, .12, .33)); ebox((-.36, .02, H * .52 + .12), (.22, .16, .15), 'Box alodine', rotz(pi / 2), 3, fins=True); ebox((-.24, -.22, H * .52 + .34), (.22, .16, .08), 'Box white', rotz(deg(120)), 3, False); wires([(-.12, -.20, H * .52 + .05), (0, -.24, H * .52 + .04), (.12, -.22, H * .52 + .05)], .010, 7)
part('Power_System', 'Battery', G(.39, -.05, .23)); battery((.24, -.22, H * .52 + .13), (.30, .19, .17), rotz(deg(-30) - pi / 2) @ rotz(pi), 9, 5); part('Power_System', 'Power_Distribution', G(.55, .10, .33)); power_unit((.37, .02, H * .52 + .12), (.24, .16, .16), rotz(-pi / 2) @ rotz(pi)); wires([(.30, -.10, H * .52 + .10), (.24, .06, H * .52 + .06), (.10, .16, H * .52 + .05)], .010, 6, ('Wire red', 'Wire black'))
part('Attitude_Control', ex=G(0, .25, -.5))
for k in range(4): x, y = ((-.20, .24), (.0, .36), (.20, .24), (0, .20))[k]; d = unit(A3((-.5, 0, .5, 0)[k], (.0, .5, .0, -.5)[k], .8)); c = A3(x, y, H * .52 + .13); wheel(c, d, .072, up=np.cross(d, ez_), bracket=False); cy(c - d * .04, A3(x, y, H * .52 + .013), .009, 'Titanium', 14); lt((x, y, H * .52 + .013), ez_, [(0, 0), (.05, 0), (.05, .005), (0, .005)], 'Aluminium', 28)
rod((-.30, .33, H * .52 + .05), unit(A3(1, .577, 0)), .30, .010); rod((.32, .33, H * .52 + .05), unit(A3(-1, .577, 0)), .30, .010); rod((.0, .28, H * .52 + .32), (1, 0, 0), .24, .010); gyro((.0, .28, H * .52 + .24), .10)
save(size_of('gokturk-2'))
