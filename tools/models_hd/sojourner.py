"""Sojourner (1997): 65 x 48 x 30 cm, forward is +X, the left side is +Y."""
from roverkit import *
hdkit.SMALL = .4; hdkit.BOLT = .75; G = lambda x, y, z: (x, -z, y); R, W = .065, .060; Zt = .245
# --- gold warm box
part('Warm_Electronics_Box', ex=G(0, -.1, 0)); warm_box(-.195, .175, -.115, .115, .105, .205, 'Gold anodised', .004, ribs=False); 
for n, c, w in ((ey_, A3(-.01, .1155, .155), .37), (-ey_, A3(-.01, -.1155, .155), .37), (-ex_, A3(-.1955, 0, .155), .23)): u = np.cross(ez_, n); blanket(flat(c + n * .001, u, ez_, w * .985, .098, 80, 26), 'Zhurong gold', .0022, .035, tape=None); bolt_rect(c + n * .006, u, ez_, w * .95, .085, 9, 3, .0012); [bx(c + n * .0055 + u * (k - 3) * w / 7, (.0025, .003, .096), 'Kapton tape', rotz(math.atan2(n[1], n[0]) - pi / 2), .0004) for k in range(7)]
for s in (-1, 1): lt((-.0, s * .118, .158), (0, s, 0), [(0, 0), (.016, 0), (.016, .006), (.011, .009), (.011, .022), (0, .022)], 'Aluminium', 32); bolt_circle((0, s * .124, .158), (0, s, 0), .0135, 6, .0009)
wires([(-.19, .118, .19), (-.05, .121, .196), (.15, .118, .188)], .0028, 5, ties=.03); wires([(-.19, -.118, .19), (-.05, -.121, .196), (.15, -.118, .188)], .0028, 5, ties=.03)
part('WEB_Insulation', ex=G(0, .06, 0))
for n, c, w in ((ey_, A3(-.01, .100, .152), .34), (-ey_, A3(-.01, -.100, .152), .34), (ex_, A3(.158, 0, .152), .19), (-ex_, A3(-.178, 0, .152), .19)): R_ = np.stack([np.cross(ez_, n), ez_, n], 1); bx(c, (w, .080, .016), 'Aerogel', R_, .002); bx(c - n * .009, (w, .082, .0010), 'Gold plate', R_, .0002)
bx((-.01, 0, .1155), (.34, .19, .010), 'Aerogel', None, .002)
part('WEB_Computer', ex=G(.05, .18, 0)); computer((.055, .025, .158), (.15, .095, .062), rotz(pi), 6); ebox((.05, -.055, .150), (.12, .050, .045), 'Box white', None, 2, False); wires([(.0, -.02, .15), (.02, -.03, .165), (.05, -.028, .16)], .0025, 4, ties=.02)
part('WEB_Batteries_and_Heaters', ex=G(-.05, .3, 0))
for i in range(3):
    for j in range(3): c = A3(-.150 + i * .030, -.045 + j * .034, .1225); lt(c, ez_, [(0, 0), (.0135, 0), (.0135, .052), (.0125, .054), (.004, .054), (.004, .057), (0, .057)], 'Teal paint', 26); lt(c + ez_ * .012, ez_, [(.01365, 0), (.01375, .001), (.01375, .026), (.01365, .027)], 'White paint', 26)
bx((-.12, -.011, .1205), (.10, .115, .004), 'Alodine'); [bx((-.12 , -.045 + j * .034, .1802), (.066, .006, .0008), 'Gold plate', None, .0002) for j in range(3)]
[lt((-.055, -.05 + k * .03, .121), ez_, [(0, 0), (.011, 0), (.011, .026), (.008, .030), (0, .030)], 'Kapton tape', 24) for k in range(3)]; wires([(-.105, .045, .17), (-.08, .06, .165), (-.05, .055, .15)], .0024, 3, ties=.02)
# --- solar panel: 13 strings of cells
part('Solar_Panel', ex=G(0, .5, 0)); slab(rect(.560, .420, r=.006), (0, 0, Zt), ex_, ey_, .008, 'Honeycomb', side='White paint', back='CFRP', b=.001); slab(rect(.556, .416, r=.005), (0, 0, Zt + .0045), ex_, ey_, .0012, 'White paint', b=.0002)
for i in range(2):
    for j in range(3):
        cx, cy0 = (i - .5) * .272, (j - 1) * .134; grid(flat((cx, cy0, Zt + .0058), ex_, ey_, .256, .122, 2, 2), 'Navy cells', np.array([[[0, 0], [0, .24]], [[.24, 0], [.24, .24]]])); [bx((cx + s * .1295, cy0, Zt + .0058), (.0022, .118, .0008), 'Copper', None, .0002) for s in (-1, 1)]
bolt_rect((0, 0, Zt + .005), ex_, ey_, .548, .408, 9, 7, .0011); [strut((x, y, Zt - .005), (x * .72, y * .62, .206), .0030, 'Titanium', 'Titanium', 10, False) for x in (-.21, .19) for y in (-.16, .16)]; wires([(-.2, -.12, Zt - .008), (-.05, -.1, Zt - .012), (.12, -.13, Zt - .008)], .003, 4, ties=.03); wires([(-.2, .12, Zt - .008), (0, .1, Zt - .012), (.12, .13, Zt - .008)], .003, 4, ties=.03)
lt((.20, .0, Zt + .005), ez_, [(.010, 0), (.010, .003), (.006, .004), (.006, .012), (0, .014)], 'Black anodised', 24); bx((.02, .195, Zt + .012), (.03, .012, .012), 'Aluminium', None, .001)
part('UHF_Antenna', ex=G(-.05, .68, 0)); q = A3(-.205, -.135, Zt + .005); lt(q, ez_, [(0, 0), (.013, 0), (.013, .004), (.007, .007), (.007, .020), (.0045, .024), (.0045, .034), (0, .034)], 'Aluminium', 26); bolt_circle(q + ez_ * .004, ez_, .0105, 5, .0008); tb([q + ez_ * z + A3(-.012 * (z / .3) ** 2, 0, 0) for z in np.linspace(.03, .305, 24)], .0014, 'White paint', 10); sph(q + A3(-.0125, 0, .307), .0028, 'White paint', 16)
# --- front: cameras and five lasers
part('Front_Cameras_and_Lasers', ex=G(.3, 0, 0)); bx((.1775, 0, .155), (.005, .226, .096), 'Gold anodised', None, .001); bolt_rect((.180, 0, .155), ey_, ez_, .212, .084, 7, 4, .0011)
[camera(A3(.190, s * .062, .176), unit(A3(1, 0, -.35)), (.026, .024, .024), .0078, .016, 'Black anodised', 'Blue glass') for s in (-1, 1)]; [bx((.188, s * .062, .192), (.034, .034, .002), 'Aluminium', roty(.2), .0004) for s in (-1, 1)]
for k in range(5): y = (k - 2) * .040; e = unit(A3(1, (k - 2) * .12, -.5)); lt((.180, y, .134), e, [(0, 0), (.0062, 0), (.0062, .012), (.0044, .013), (.0040, .010), (0, .010)], 'Aluminium', 24); lt(A3(.180, y, .134) + e * .0102, e, [(.0038, 0), (0, .0008)], 'Lamp red', 18)
bx((.183, 0, .134), (.006, .19, .016), 'Aluminium', None, .001); wires([(.182, .09, .15), (.190, .05, .150), (.182, .0, .152)], .0022, 4, ties=.02); bx((.205, 0, .112), (.05, .20, .0022), 'Aluminium', roty(.5), .0004)
# --- rear: APXS on its spring arm, colour camera
part('APXS_and_Rear_Camera', ex=G(-.3, -.05, 0)); a = A3(-.198, .045, .150); joint(a, ey_, .012, .030, 'Aluminium'); b_ = a + A3(-.050, 0, -.045); [limb(a + ey_ * s * .010, b_ + ey_ * s * .010, .0032, 'Titanium', 0) for s in (-1, 1)]; joint(b_, ey_, .010, .028, 'Aluminium'); lt(b_ + A3(-.010, 0, 0), -ex_, [(0, 0), (.024, 0), (.024, .030), (.020, .034), (.020, .046), (.016, .048), (.014, .036), (0, .036)], 'Gold anodised', 48); [lt(b_ + A3(-.046, .008 * math.cos(g), .008 * math.sin(g)), -ex_, [(.0022, 0), (.0022, .002), (0, .002)], 'Copper', 10) for g in np.linspace(0, 2 * pi, 6, endpoint=False)]; ring(b_ + A3(-.058, 0, 0), ex_, .0165, .0014, 'Steel', 40, 6); a_ = np.linspace(0, 10 * pi, 120); tb(np.stack([.007 * np.cos(a_), (a_ / a_[-1] - .5) * .02, .007 * np.sin(a_)], 1) + a, .0010, 'Steel', 5); wires([b_ + A3(-.02, .022, .012), b_ + A3(.02, .03, .03), A3(-.198, .08, .17)], .0022, 4, ties=.02)
camera(A3(-.205, -.045, .165), unit(A3(-1, 0, -.35)), (.028, .026, .026), .0085, .016, 'Black anodised', 'Blue glass')
# --- suspension
XF, XM, XR = .235, .02, -.235; YW = .205; AL = 'Aluminium'
for s, L in ((1, 'L'), (-1, 'R')):
    part(f'Rocker_Bogie_{L}', ex=G(0, -.05, -s * .25)); P = A3(0, s * .148, .158); B_ = A3(.110, s * .150, .128); joint(P, ey_, .013, .024, AL); joint(B_, ey_, .012, .022, AL); rr = A3(XR, s * .160, .165); limb(P, rr + A3(.02, 0, .0), .0062, AL, 1); limb(P, B_, .0062, AL, 0); ff = A3(XF, s * .160, .165); limb(B_, ff - A3(.02, 0, 0), .0058, AL, 1); mm = A3(XM, s * .160, .105); limb(B_, mm, .0058, AL, 0)
    for x, st in ((XF, 1), (XM, 0), (XR, 1)):
        q = A3(x, s * .160, .150)
        if st: motor(q, ez_, .0115, .036, 'Rover grey'); tb([q, q - ez_ * .03, A3(x, s * .162, R)], .0060, AL, 14, 5)
        else: tb([mm, A3(x, s * .162, R)], .0060, AL, 14)
        motor(A3(x, s * .172, R), (0, -s, 0), .0095, .026, 'Rover grey')
    wires([P + ez_ * .012, (P + rr) / 2 + ez_ * .012, rr + ez_ * .02], .0020, 3, ties=.03, plug=False); wires([P + ez_ * .012, B_ + ez_ * .014, ff + ez_ * .02], .0020, 3, ties=.03, plug=False)
    for x, wn in ((XF, 'front'), (XM, 'middle'), (XR, 'rear')): part(f'Wheel_{wn}_{L}', ex=G({'front': .06, 'middle': 0, 'rear': -.06}[wn], -.05, -s * .42)); placed(lambda: rover_wheel('soj', R, W), (x, s * YW, R), (0, s, 0), ez_)
save(size_of('sojourner'))
