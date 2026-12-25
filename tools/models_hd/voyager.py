"""Voyager 1 and 2 (1977): twins. +Z = the dish looks to the Earth, nuclear generators on -Y, science boom on +Y, golden record on +X."""
from satkit import *
G = lambda x, y, z: (x, -z, y); AP, H = .89, .47; C = AP / math.cos(pi / 10); PH = 0.
def _record(name, n=1024):                                   # engraved cover: our own simplified drawing of what is on it
    from PIL import Image, ImageDraw
    im = Image.new('L', (n, n), 0); d = ImageDraw.Draw(im); L = lambda *p, w=4: d.line([(x * n, (1 - y) * n) for x, y in p], fill=255, width=w); Ci = lambda x, y, r, w=4: d.ellipse([(x - r) * n, (1 - y - r) * n, (x + r) * n, (1 - y + r) * n], outline=255, width=w)
    Ci(.5, .5, .485, 6); Ci(.5, .5, .455, 3); Ci(.30, .72, .115); Ci(.30, .72, .035); Ci(.30, .72, .10, 2); L((.30, .84), (.30, .86), w=3); L((.20, .56), (.42, .56)); [L((.20 + k * .22 / 9, .55), (.20 + k * .22 / 9, .57), w=2) for k in range(10)]
    L((.56, .80), (.78, .80)); L((.56, .72), (.78, .72)); d.rectangle([.57 * n, .30 * n, .77 * n, .42 * n], outline=255, width=3); [L((.58 + k * .02, .59), (.58 + k * .02, .69), w=2) for k in range(10)]; Ci(.67, .50, .05, 3)
    r = np.random.default_rng(1977)
    for k in range(14):
        a = k * 2 * pi / 14 + r.uniform(-.15, .15); l = r.uniform(.10, .19); L((.33, .30), (.33 + l * math.cos(a), .30 + l * math.sin(a)), w=3); [L((.33 + l * t * math.cos(a) - .008 * math.sin(a), .30 + l * t * math.sin(a) + .008 * math.cos(a)), (.33 + l * t * math.cos(a) + .008 * math.sin(a), .30 + l * t * math.sin(a) - .008 * math.cos(a)), w=2) for t in np.linspace(.55, .95, 5) if r.random() < .7]
    L((.33, .30), (.60, .30), w=2); Ci(.66, .20, .035); Ci(.78, .20, .035); L((.695, .20), (.745, .20), w=3); L((.66, .20), (.66, .235), w=3); L((.78, .20), (.78, .165), w=3)
    m = gaussian_filter(np.asarray(im, np.float32)[::-1] / 255, .8); c = rgb(1., .76, .33) * (1 - .62 * m[..., None]) * (.95 + .08 * noise(n, 5, 4, 3)[..., None]); material(name, metal=1., tex=image(name + ' colour', c), nrm=image(name + ' normal', hnormal(-m, 1.6), True), mrt=image(name + ' mr', mr(.18 + .4 * m, 1.)), tile=0)
hdkit.LIB['Golden record'] = _record
# --- ten-sided body: bays with electronics, louvres, black blankets
part('Spacecraft_Bus', 'Bus_Frame', G(0, -1.5, 0))
for z in (.012, H - .012): lt((0, 0, z), ez_, [(AP - .06, -.012), (AP + .01, -.012), (AP + .01, .012), (AP - .06, .012)], 'Alodine', 10, closed=True, up=polar(1, pi / 10 + pi / 2)); 
for i in range(10):
    a = (i + .5) * pi / 5; q = polar(1, a); bx(q * (C - .03) + ez_ * H / 2, (.05, .05, H), 'Alodine', rotz(a), .003); bolt_at([q * (C - .005) + ez_ * z for z in np.linspace(.04, H - .04, 6)], q, .0036)
    n, u, w, c, W = face_frame(i, 10, AP, PH); c = c + ez_ * H / 2; R = np.stack([u, ez_, n], 1)
    for j in range(4): bx(c - n * .10 + u * (j - 1.5) * W * .235, (W * .20, H * .80, .19), ('Box alodine', 'Box grey', 'Box black', 'Box alodine')[(i + j) % 4], R, .004); dsub(c - n * .10 + u * (j - 1.5) * W * .235 + ez_ * H * .40, ez_, u, .045, cable=1)
    part('Spacecraft_Bus', f'Bus_Bay_{i + 1}', tuple(n * .62 + A3(0, 0, -1.5)))
    if i % 2 == 1:                                           # thermal louvres
        bx(c + n * .006, (W - .06, H - .04, .012), 'Aluminium', R); [bx(c + n * .030 + ez_ * (k - 6.5) * (H - .10) / 14, (W - .12, .022, .003), 'Mirror', R @ rotx(deg(38)), .0005) for k in range(14)]; [bx(c + n * .028 + u * s * (W / 2 - .05), (.020, H - .06, .036), 'Alodine', R, .002) for s in (-1, 0, 1)]; bolt_rect(c + n * .012, u, ez_, W - .08, H - .06, 5, 5, .0028)
    else: wall(c, n, W - .05, H - .02, 'Black Kapton', th=.012, amp=.010, harness=False)
    wires([c + n * .03 - u * W * .3 - ez_ * (H * .5 + .02), c + n * .02 - ez_ * (H * .5 + .04), c + n * .03 + u * W * .3 - ez_ * (H * .5 + .02)], .010, 7); part('Spacecraft_Bus', 'Bus_Frame')
for z, s in ((H + .004, 1), (-.004, -1)):
    for i in range(10): n, u, w, c, W = face_frame(i, 10, AP, PH); rr = np.linspace(.50, .985, 22); t2 = np.linspace(-1, 1, 26); blanket(np.stack([c * r + u * (W / 2 * .97 * r * t2[:, None]) for r in rr], 0) + ez_ * z, 'Black Kapton', .010, .16, flip=s < 0)
for i in range(10): a = (i + .5) * pi / 5; e = polar(C - .06, a, -.01); m = polar(.62, a + (pi / 10 if i % 2 else -pi / 10), -.78); strut(e, m, .014, 'Titanium', 'Aluminium', 14); 
ring((0, 0, -.78), ez_, .62, .016, 'Aluminium', 96); part('Spacecraft_Bus', 'Bus_Radiator', G(0, -2.3, .2)); slab(rect(.62, .46, r=.03), (0, -.18, -.52), ex_, ey_, .03, 'White paint', b=.003); [strut((x * .22, -.18 + y * .16, -.50), (x * .30, -.18 + y * .4, -.02), .008, 'Aluminium', 'Aluminium', 10, False) for x in (-1, 1) for y in (-1, 1)]
for k in range(4): a = k * pi / 2 + .62; part('Spacecraft_Bus', 'Bus_Frame'); p = polar(C + .05, a, .03); bx(p, (.07, .10, .07), 'Alodine', rotz(a)); [nozzle(p + rotz(a) @ A3(.03, s * .03, 0), unit(rotz(a) @ A3(.3, s, 0)), .06) for s in (-1, 1)]
# --- golden record
part('Golden_Record', ex=G(1.7, -1.1, 0)); n = ex_; c = A3(AP + .055, 0, H * .52); lt(c - n * .025, n, [(0, 0), (.165, 0), (.170, .004), (.170, .020), (.165, .024)], 'Aluminium', 96); g = [(0, 0), *[(.1645, 0)] * 0]; th = np.linspace(0, 2 * pi, 97); r = np.linspace(.0, .1650, 6); P = np.stack([c + ey_ * a * np.cos(th) [:, None] * 1. + ez_ * a * np.sin(th)[:, None] for a in r], 0); uv = np.stack([np.stack([.5 + a / .165 * .5 * np.cos(th), .5 + a / .165 * .5 * np.sin(th)], -1) for a in r], 0); grid(P, 'Golden record', uv)
[lt(c - n * .05 + ey_ * .19 * math.cos(a) + ez_ * .19 * math.sin(a), n, [(0, 0), (.012, 0), (.012, .05), (.018, .052), (.018, .058), (0, .06)], 'Titanium', 18) for a in (.6, 2.2, 3.9, 5.4)]; lt(c - n * .05, n, [(.10, 0), (.20, 0), (.20, .006), (.10, .006)], 'Alodine', 72, closed=True); lt(c, n, [(.010, 0), (.010, .003), (0, .004)], 'Steel', 20)
# --- dish: 3.7 m, on its truss; cassegrain sub-reflector and feeds
part('High_Gain_Antenna', ex=G(0, 2.6, 0)); D = 3.66; zd = H + .42; dish((0, 0, zd), ez_, D, .338, 'White paint', 'CFRP', 0, feed=None); f = .338 * D
for k in range(3): a = k * 2 * pi / 3 + pi / 2; P = [polar(D * .335, a + s * .10, zd + (D * .335) ** 2 / 4 / f + .01) for s in (-1, 1)]; T = polar(.17, a, zd + 1.02); [strut(p, T + polar(.03, a + s * pi / 2), .013, 'White paint', 'White paint', 12, False) for p, s in zip(P, (-1, 1))]
lt((0, 0, zd + 1.02), ez_, [(0, -.03), (.10, -.024), (.20, .0), (.215, .012), (.19, .02), (.19, .05), (.12, .07), (0, .07)], 'White paint', 72); lt((0, 0, zd + 1.09), ez_, [(.05, 0), (.05, .16), (.10, .24), (.095, .24), (.045, .17), (0, .165)], 'White paint', 48); lt((0, 0, zd), ez_, [(.16, .0), (.15, .10), (.115, .30), (.085, .42), (.080, .42), (.07, .30), (0, .28)], 'White paint', 56); ring((0, 0, zd + .30), ez_, .118, .006, 'Aluminium', 56)
for k in range(10): a = (k + .5) * pi / 5; strut(polar(C - .05, a, H + .02), polar(.84, a + (.16 if k % 2 else -.16), zd + .84 ** 2 / 4 / f - .035), .012, 'Aluminium', 'Titanium', 14)
lt((0, 0, zd), ez_, [(.80, .10), (.86, .10), (.86, .135), (.80, .135)], 'Aluminium', 128, closed=True); rectube([(.05, 0, zd - .02), (.08, .02, zd - .10), (.12, .10, H + .15), (.14, .20, H + .02)], .034, .018, 'Copper', ey_); wires([(-.10, .05, zd - .03), (-.16, .12, zd - .15), (-.20, .2, H + .03)], .010, 6); lt((0, 0, zd - .02), -ez_, [(.0, 0), (.20, 0), (.20, .02), (0, .03)], 'Aluminium', 48)
P0 = polar(D * .37, 1.0, zd + (D * .37) ** 2 / 4 / f + .004); bx(P0 + ez_ * .02, (.10, .10, .04), 'White paint'); lt(P0 + ez_ * .04, ez_, [(.034, 0), (.034, .05), (.026, .056), (0, .056)], 'Black anodised', 28)       # Sun sensor looks through the dish
# --- nuclear generators
part('Nuclear_Generators', ex=G(0, 0, 1.8)); y0 = -AP - .05; b = [(s * .16, y0, z) for s in (-1, 1) for z in (.10, .36)]; Y1 = y0 - .75
for s in (-1, 1): strut((s * .30, y0 + .03, .40), (0, Y1, .26), .016, 'Titanium', 'Titanium', 16); strut((s * .30, y0 + .03, .05), (0, Y1, .20), .016, 'Titanium', 'Titanium', 16)
for k in range(3):
    c = A3(0, Y1 - .05 - k * .56, .23); lt(c, -ey_, [(0, 0), (.06, 0), (.06, .02), (.085, .03), (.085, .49), (.06, .50), (.06, .52), (0, .52)], 'Beryllium', 56)
    for j in range(6): a = j * pi / 3 + .2; e = A3(math.cos(a), 0, math.sin(a)); m = np.cross(e, ey_); R_ = np.stack([e, -ey_, m], 1); slab([(.080, .035), (.205, .035), (.205, .485), (.080, .485)], c, e, -ey_, .0045, 'Black anodised', b=.001); [bolt_at([c + e * r - ey_ * y] , m, .0028) for r in (.1, .19) for y in (.05, .26, .47)]
    for y in (.03, .26, .49): ring(c - ey_ * y, ey_, .0865, .004, 'Titanium', 56, 8)
    bolt_circle(c - ey_ * .02, -ey_, .072, 12, .003); [cy(c - ey_ * .52 + A3(.045 * math.cos(a), 0, .045 * math.sin(a)), c - ey_ * .57 + A3(.045 * math.cos(a), 0, .045 * math.sin(a)), .008, 'Titanium', 12) for a in (0, pi / 2, pi, 3 * pi / 2)]; wires([c + A3(.10, -.05, .10), c + A3(.12, -.25, .11), c + A3(.10, -.50, .10)], .009, 5)
wires([(.10, Y1 - .05, .33), (.12, y0 - .4, .36), (.10, y0 + .02, .40)], .011, 7)
# --- science boom: carbon truss, particle instruments along it
part('Science_Boom', ex=G(0, 0, -1.3)); ya, yb = AP + .02, AP + 2.05; sec = lambda y: [A3(math.cos(a) * .15, y, .30 + math.sin(a) * .15) for a in (pi / 2, pi / 2 + 2.094, pi / 2 + 4.189)]
N = 8; ys = np.linspace(ya, yb, N + 1); [cy(sec(ya)[k], sec(yb)[k], .010, 'CFRP', 14) for k in range(3)]
for i in range(N + 1): s0 = sec(ys[i]); [cy(s0[k], s0[(k + 1) % 3], .006, 'CFRP', 10) for k in range(3)]; [sph(s0[k], .016, 'Titanium', 16) for k in range(3)]; [cy(s0[k], sec(ys[i + 1])[(k + 1) % 3], .005, 'CFRP', 10) for k in range(3)] if i < N else None
c = A3(.0, ya + .55, .30 + .28); bx(c, (.24, .26, .18), 'Black Kapton', None, .01); lt(c + ez_ * .09, ez_, [(.07, 0), (.07, .04), (.055, .045), (0, .045)], 'Aluminium', 36); [lt(c + A3(.12, y, .02), ex_, [(.03, 0), (.045, .06), (.042, .06), (0, .01)], 'Gold plate', 28) for y in (-.06, .06)]            # plasma detector
c = A3(0, ya + 1.12, .30 - .22); bx(c, (.22, .24, .16), 'White paint', None, .008); [lt(c + A3(x, y, -.08), -ez_, [(.028, 0), (.028, .06), (.024, .06), (.02, .0)], 'Black anodised', 24) for x in (-.06, .06) for y in (-.06, .06)]; [lt(c + A3(s * .11, 0, 0), (s, 0, .3), [(.04, 0), (.04, .07), (.034, .07), (0, .02)], 'Alodine', 28) for s in (-1, 1)]          # cosmic rays
c = A3(-.24, ya + 1.55, .30); bx(c, (.18, .20, .20), 'Black Kapton', None, .008); cy(c + A3(0, 0, .10), c + A3(0, 0, .20), .055, 'Aluminium', 36); [lt(c + A3(0, 0, .16) + polar(.05, a), polar(1, a), [(.022, 0), (.022, .05), (.018, .05), (0, .01)], 'Gold plate', 20) for a in np.linspace(0, 2 * pi, 6, endpoint=False)]; wires([(.05, ya, .20), (.10, ya + .5, .20), (.09, ya + 1.2, .22), (.06, yb, .24)], .011, 7)
# --- scan platform with the cameras
part('Cameras_and_Spectrometers', ex=G(0, 0, -2.3)); o = A3(0, yb + .10, .30); lt(o - ey_ * .10, ey_, [(0, 0), (.16, 0), (.16, .02), (.09, .04), (.09, .16), (.12, .17), (.12, .20), (0, .20)], 'Aluminium', 44); bolt_circle(o - ey_ * .08, ey_, .14, 12, .003); cy(o + A3(-.30, .16, 0), o + A3(.30, .16, 0), .06, 'Aluminium', 36); p = o + ey_ * .20
bx(p + A3(0, .08, -.05), (.60, .10, .34), 'Black Kapton', None, .01); d = -ez_ if False else unit(A3(.10, .55, -.75)); B = basis(d, ex_)
def cam(c, L, r, hood=True): lt(c - d * L * .35, d, [(0, 0), (r * .9, 0), (r * .95, L * .10), (r, L * .12), (r, L * .88), (r * 1.05, L * .90), (r * 1.05, L), (r * .92, L), (r * .90, L * .7)], 'White paint', 56); lt(c + d * L * .30, d, [(r * .92, L * .30), (r * .9, 0), (0, 0)], 'Black paint', 48); lt(c + d * L * .33, d, [(r * .8, 0), (r * .3, .01), (0, .012)], 'Blue glass', 40); [ring(c - d * L * .35 + d * L * t, d, r + .002, .004, 'Aluminium', 56, 8) for t in (.2, .5, .8)]; bx(c - d * (L * .35 + r * .7), (r * 1.7, r * 1.7, r * 1.4), 'Box black', B)
cam(p + A3(-.20, .20, -.02), 1.00, .105); cam(p + A3(-.20, .24, .22), .56, .055)
c = p + A3(.18, .22, -.02); dish(c, d, .52, .42, 'Gold mirror', 'Aluminium', 8, feed='cassegrain'); bx(c - d * .12, (.26, .26, .16), 'Black Kapton', B, .01)                         # infrared
c = p + A3(.40, .18, .05); bx(c, (.10, .12, .42), 'White paint', B, .006); lt(c + d * .21, d, [(.045, 0), (.045, .05), (.038, .05), (.03, 0)], 'Black anodised', 28); c = p + A3(-.40, .18, -.05); lt(c - d * .15, d, [(0, 0), (.06, 0), (.06, .30), (.052, .30), (.05, .05), (0, .05)], 'Aluminium', 40); wires([o + A3(.10, -.05, .10), o + A3(.18, .1, .12), p + A3(.12, .05, .12)], .012, 8)
# --- magnetometer boom: 13 m lattice out of a canister
part('Magnetometer_Boom', ex=G(0, 1.4, 2.6)); e = unit(A3(0, -.80, .60)); s0 = A3(-.02, -AP - .10, H * .7); B = basis(e, ex_); lt(s0 - e * .05, e, [(0, 0), (.15, 0), (.15, .02), (.135, .03), (.135, .62), (.15, .63), (.15, .66), (.12, .66), (.12, .05), (0, .05)], 'Aluminium', 72); [ring(s0 + e * z, e, .137, .004, 'Alodine', 72, 8) for z in (.1, .25, .4)]
L, r = 12.4, .105; n = 88; S = lambda i, k: s0 + e * (.58 + (L - .58) * i / n) + B @ polar(r, k * 2 * pi / 3 + i * .055)
for k in range(3): tb([S(i, k) for i in range(n + 1)], .0036, 'White paint', 7)
def bat(): pass
for i in range(0, n + 1):
    for k in range(3):
        cy(S(i, k), S(i, (k + 1) % 3), .0022, 'White paint', 6)
        if i < n: tb([S(i, k), S(i + 1, (k + 1) % 3)], .0009, 'Steel', 5); tb([S(i, (k + 1) % 3), S(i + 1, k)], .0009, 'Steel', 5)
for z in (.52, 1.0): c = s0 + e * (.58 + (L - .58) * z); bx(c, (.13, .13, .13), 'Black Kapton' if z < 1 else 'White paint', B, .008); lt(c, e, [(.12, -.012), (.12, .012), (0, .012)], 'Aluminium', 48); lt(c, e, [(0, -.012), (.12, -.012)], 'Aluminium', 48)
wires([s0 + e * .3 + B @ A3(.15, 0, 0), s0 + e * .0 + B @ A3(.18, 0, 0), (.12, -AP + .02, H * .6)], .010, 6)
# --- radio and plasma-wave antennas
part('Radio_Antennas', ex=G(0, -1.6, 1.4)); q = A3(0, -AP - .16, -.05); bx(q, (.20, .16, .16), 'Black Kapton', None, .01); [strut(q + A3(s * .08, .04, .04), (s * .24, -AP + .03, .05), .012, 'Titanium', 'Titanium', 12, False) for s in (-1, 1)]
for s in (-1, 1): d = unit(A3(s * .72, -.52, -.46)); lt(q + d * .10, d, [(0, 0), (.032, 0), (.032, .10), (.022, .12), (.022, .20), (0, .20)], 'Aluminium', 28); cy(q + d * .28, q + d * 6.2, .0065, 'Copper', 12); sph(q + d * 6.2, .012, 'Copper', 14)
# --- inside: tank in the middle, computers, tape recorder, transmitters
part('Propellant_Tank', ex=(0, 0, 0)); tank((0, 0, H * .52), .355, 0., strap='Alodine'); [strut(polar(.39, a, H * .52), polar(.66, a + .25 * s, .06 if s > 0 else H - .06), .010, 'Titanium', 'Titanium', 12, False) for a in np.linspace(0, 2 * pi, 5, endpoint=False) for s in (-1, 1)]; tb([(0, 0, H * .52 - .40), (.05, .04, -.04), (.30, .20, -.02), (.55, .35, .04)], .006, 'Steel', 8, 8)
part('Computers', ex=G(1.35, .05, 1.15)); [computer(polar(.58, a, H * .5) , (.26, .17, .30), rotz(a - pi / 2) @ rotz(pi), 6) for a in (deg(-62), deg(-28))]; ebox(polar(.56, deg(5), H * .5), (.26, .16, .28), 'Box alodine', rotz(deg(5) - pi / 2) @ rotz(pi), 3, False)
part('Tape_Recorder', ex=G(-1.45, .05, .35)); c = A3(-.57, -.10, H * .5); R = np.array([[0, 1, 0], [0, 0, 1], [1, 0, 0.]]).T; bx(c + ex_ * .055, (.05, .36, .28), 'Aluminium', None, .006); 
for s in (-1, 1): q = c + A3(.02, s * .085, .02); lt(q, -ex_, [(0, 0), (.078, 0), (.078, .003), (.030, .004), (.030, .020), (.078, .021), (.078, .024), (0, .024)], 'Aluminium', 72); lt(q - ex_ * .004, -ex_, [(.030, 0), (.066 if s < 0 else .048, 0), (.066 if s < 0 else .048, .016), (.030, .016)], 'Bronze Kapton', 72, closed=True); [lt(q - ex_ * .024 + A3(0, .052 * math.cos(a), .052 * math.sin(a)), -ex_, [(.014, 0), (.014, .0008), (0, .0008)], 'Black anodised', 20) for a in np.linspace(0, 2 * pi, 5, endpoint=False)]; lt(q - ex_ * .024, -ex_, [(.012, 0), (.012, .008), (0, .010)], 'Steel', 20)
[lt(c + A3(.03, y, z), -ex_, [(0, 0), (r, 0), (r, .022), (0, .022)], 'Steel', 24) for y, z, r in ((-.16, -.09, .012), (-.05, -.105, .010), (.05, -.105, .010), (.16, -.09, .012), (0, -.075, .020))]; tb([c + A3(.012, *p) for p in ((-.15, .02), (-.172, -.09), (-.05, -.117), (0, -.096), (.05, -.117), (.172, -.09), (.15, .02))], .0016, 'Bronze Kapton', 6, 4); bx(c + A3(.012, 0, -.052), (.02, .05, .018), 'Black anodised'); bx(c + A3(-.030, 0, .13), (.03, .30, .02), 'Circuit board'); dsub(c + A3(.08, .12, .1), (1, 0, 0), (0, 1, 0), .05, cable=1)
part('Radio_Transmitters', ex=G(.0, .05, -1.35)); c = A3(0, .57, H * .5); R = np.stack([ex_, ez_, -ey_], 1); bx(c + ey_ * .06, (.50, .02, .34), 'Honeycomb', None, .002); [twt(c + A3(0, .05, z), ex_ * s, -ey_, .34) for z, s in ((.10, 1), (.0, -1), (-.10, 1))]; [ebox(c + A3(x, .0, .13), (.10, .10, .07), 'Box grey', None, 1, False) for x in (-.19, .19)]; rectube([c + A3(.20, .0, .0), c + A3(.22, -.05, .06), c + A3(.18, -.06, .16), c + A3(.12, -.10, .20)], .028, .014, 'Aluminium', ex_)
save(size_of('voyager1'), orbit=None)
