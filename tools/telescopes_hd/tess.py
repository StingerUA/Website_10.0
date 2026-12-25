"""TESS (2018). Four 10 cm f/1.4 wide-angle cameras under a flared sunshade, hexagonal LEOStar-2 bus, two wings, Ka-band dish."""
from hdkit import *
AP, Z1 = .52, .92
def equip(i, n, u, w, c, W, h):
    R = np.stack([u, w, n], 1)
    if i in (1, 2, 4, 5): slab(rect(W * .30, h * .30, r=.01), c + n * .024 - u * W * .22 + w * h * .22, u, w, .008, 'White paint', b=.001); bolt_rect(c + n * .028 - u * W * .22 + w * h * .22, u, w, W * .27, h * .27, 4, 4, .0024)
    if i == 4: bx(c + n * .03 + u * .12 - w * .15, (.18, .10, .03), 'Black anodised', R); [dsub(c + n * .045 + u * (.07 + k * .05) - w * .15, n, w, .05) for k in range(3)]
    if i in (2, 5): ebox(c + n * .06 + u * .10 - w * .08, (.17, .24, .08), 'Box white', R, 2)
    if i in (1, 4): lt(c + n * .02 + w * h * .32 + u * .12, n, [(.03, 0), (.03, .05), (.02, .06), (.02, .12), (0, .125)], 'White paint', 24)        # S-band antenna
bus('Spacecraft_Bus', 6, AP, 0, Z1, .62, 0, 0, ('Silver MLI', 'Silver MLI', 'OSR radiator'), equip=equip, hole=.20, deck_ex=(.42, -.42), deck_mats=('Silver MLI', 'Honeycomb'))
part('Spacecraft_Bus', 'Spacecraft_Bus_deck_bottom'); lt((0, 0, -.015), (0, 0, -1), [(.40, 0), (.48, 0), (.48, .02), (.44, .03), (.43, .07), (.40, .07)], 'Aluminium', 96, closed=True); bolt_circle((0, 0, -.035), (0, 0, -1), .465, 36, .0036)
for k in range(4): a = k * pi / 2 + pi / 4; nozzle(polar(.34, a, -.03), (math.cos(a) * .25, math.sin(a) * .25, -1), .09)
avionics(.03, .50, wheel_r=.105, ex=.50, phase=pi / 6, trk=[((AP + .11, .17, .74), (.85, .32, .42)), ((AP + .11, -.17, .74), (.85, -.32, .42))], trk_ex=.75)
# propellant tank in the middle with its plumbing
part('Propellant_Tank', ex=(0, 0, -.95)); tank((0, 0, .42), .185, .06, strap='Alodine')
for k in range(4): a = k * pi / 2 + pi / 4; strut(polar(.215, a, .42), polar(.30, a, .06), .010, 'CFRP'); tb([polar(.02, a, .16), polar(.10, a, .10), polar(.24, a, .06), polar(.33, a, -.01)], .0045, 'Steel', 8, 8)
lt((0, 0, .17), (0, 0, -1), [(.022, 0), (.03, .01), (.03, .06), (.018, .07), (.012, .10), (0, .10)], 'Steel', 24); bx((.07, 0, .10), (.05, .04, .06), 'Aluminium'); bx((-.07, 0, .10), (.04, .04, .05), 'Alodine')
# --- camera plate on a six-leg mount
part('Camera_Plate', ex=(0, 0, .78)); zp = 1.02; slab(circle(.44, 72), (0, 0, zp), (1, 0, 0), (0, 1, 0), .035, 'CFRP', holes=[circle(.095, 40, x, y) for x in (-.165, .165) for y in (-.165, .165)], b=.003); bolt_circle((0, 0, zp + .018), (0, 0, 1), .41, 30, .003)
for k in range(6): a = k * pi / 3 + (.16 if k % 2 else -.16); strut(polar(.36, a, zp - .02), polar(.42, k * pi / 3, Z1 + .02), .009, 'Titanium', 'Titanium', 12)
for x in (-1, 1): ebox((x * .33, 0, zp + .05), (.10, .20, .06), 'Box alodine', None if x > 0 else rotz(pi), 2)
# --- cameras: square hood, seven-lens barrel, detector housing with four CCDs
cam = [(-.165, -.165, -36), (.165, -.165, -12), (-.165, .165, 12), (.165, .165, 36)]
for i, (x, y, t) in enumerate(cam):
    part('Cameras', f'Camera_{i + 1}', (x * 1.7, y * 1.7, 1.28)); d = unit(np.array([math.sin(deg(t)) * .35, (1 if y > 0 else -1) * .10, 1])); B = basis(d, (0, 1, 0)); c = np.array([x, y, zp + .02]); P = lambda p: c + B @ np.array(p, float)
    lt(P((0, 0, -.115)), d, [(0, 0), (.078, 0), (.082, .006), (.082, .060), (.070, .072), (.070, .10), (.092, .104), (.092, .118), (.084, .122), (.084, .19), (.092, .194), (.092, .206), (.080, .212), (.080, .262), (.074, .266)], 'Black anodised', 64); lt(P((0, 0, .145)), d, [(.074, .006), (.066, .0), (0, .012)], 'Blue glass', 48)
    for z, r in ((.0, .082), (.085, .085), (.095, .085)): ring(P((0, 0, z)), d, r, .002, 'Alodine', 64, 6)
    bolt_circle(P((0, 0, .003)), d, .087, 12, .0022); bolt_circle(P((0, 0, .091)), d, .087, 12, .0022)
    for k in range(9): lt(P((0, 0, -.108 + k * .0065)), d, [(.082, 0), (.096, .0005), (.096, .0018), (.082, .0023)], 'Black anodised', 48)
    ra, rb, h0, h1 = .088, .135, .16, .36                    # hood: four walls with inner knife edges
    for q in range(4):
        e = polar(1, q * pi / 2); f = polar(1, q * pi / 2 + pi / 2); w = lambda r, z, s: P(e * r + f * r * s + np.array([0, 0, z])); G = np.array([[w(ra + (rb - ra) * v, h0 + (h1 - h0) * v, s) for v in np.linspace(0, 1, 6)] for s in np.linspace(-1, 1, 8)]); grid(G, 'Black Kapton', flip=False); grid(G - (B @ e) * .004, 'Black paint', flip=True)
        for v in (.2, .4, .6, .8, 1.): r, z = ra + (rb - ra) * v, h0 + (h1 - h0) * v; grid(np.array([[w(r, z, -1), w(r - .012, z - .002, -(r - .012) / r * 1.0), ], [w(r, z, 1), w(r - .012, z - .002, (r - .012) / r * 1.0)]]), 'Black paint'); grid(np.array([[w(r, z - .002, -1), w(r - .012, z - .002, -(r - .012) / r)], [w(r, z - .002, 1), w(r - .012, z - .002, (r - .012) / r)]]), 'Black paint', flip=True)
        tb([w(rb, h1, -1), w(rb, h1, 1)], .004, 'Black anodised', 8); strut(P(e * .092 + np.array([0, 0, -.02])), P(e * .125 + np.array([0, 0, .0])) - np.array([0, 0, .012]), .006, 'Titanium', 'Titanium', 10, False)
    mosaic(P((0, 0, -.119)), B[:, 0], B[:, 1], 2, 2, .030, .030, .002, 'CCD', 'Copper', .006, False); bx(P((0, 0, -.150)), (.11, .11, .040), 'Box black', B); tb([P((.05, 0, -.13)), P((.12, 0, -.12)), P((.16, .02, -.04))], .006, 'Copper', 10, 8); wires([P((-.05, .02, -.16)), P((-.10, .04, -.17)), P((-.15, .05, -.10))], .006, 4)
# --- sunshade: flared cone in two halves
part('Sunshade', ex=(0, 0, 1.95)); pr = [(.500, Z1 + .02), (.455, 1.08), (.52, 1.22), (.80, 1.56)]
for k in range(8): a = k * pi / 4; blanket(around(pr, a, a + pi / 4, 50, 50), 'Amber MLI', .010, .16, buttons=3)
P = around([(r - .012, z) for r, z in pr], 0, 2 * pi, 128, 30); grid(P, 'Black Kapton', flip=True); lt((0, 0, 0), (0, 0, 1), [(.782, 1.555), (.806, 1.555), (.808, 1.565), (.784, 1.567)], 'Aluminium', 160, closed=True); lt((0, 0, 0), (0, 0, 1), [(.485, Z1 + .012), (.512, Z1 + .012), (.512, Z1 + .03), (.485, Z1 + .03)], 'Aluminium', 128, closed=True); bolt_circle((0, 0, Z1 + .03), (0, 0, 1), .503, 40, .0028)
for k in range(16): a = k * pi / 8; q = [polar(r - .014, a, z) for r, z in pr]; tb(q, .005, 'CFRP', 8, 6)
# --- solar wings, two panels each
for s, nm in ((1, 'North'), (-1, 'South')):
    part('Solar_Arrays', f'Solar_Array_{nm}', (0, s * 1.05, 0)); W, H = .92, .74; y0 = AP + .22; u, v = np.array([1., 0, 0]), np.array([0, 0, 1.])
    Rq = rotz(0); tilt = deg(35); n = np.array([math.cos(tilt) * 0 + 0, 0, 1.]); u = np.array([0, 1., 0]) * s; v = np.cross(np.array([0, 0, 1.]), u) * 1.; zc = .46
    n = unit(np.array([.75, 0, .66])); v = np.cross(n, u)
    for k in range(2): c = np.array([0, s * (y0 + H / 2 + k * (H + .025)), zc]); panel(c, u, v, H, W, 'Solar cells', 'CFRP', .02); 
    [hinge(np.array([0, s * (y0 + H + .012), zc]) + v * x * W * .34, v, n, .09) for x in (-1, 1)]
    a = np.array([0, s * (AP + .03), zc]); lt(a, (0, s, 0), [(0, 0), (.055, 0), (.055, .05), (.04, .06), (.04, .10), (0, .10)], 'Alodine', 32); [strut(a + (0, s * .09, 0), np.array([0, s * (y0 + .01), zc]) + v * x * W * .34, .012, 'CFRP') for x in (-1, 1)]; wires([a + (0, s * .08, .03), a + (0, s * .16, .06), np.array([0, s * (y0 + .04), zc]) - n * .03], .007, 4)
# --- Ka-band dish on the side
part('High_Gain_Antenna', ex=(-1.0, 0, 0)); dish((-AP - .16, 0, .46), (-1, 0, 0), .70, .36, 'White paint', 'CFRP', 12); [strut((-AP - .17, y * .06, .46 + z * .06), (-AP - .02, y * .17, .46 + z * .2), .010, 'CFRP') for y in (-1, 1) for z in (-1, 1)]; tb([(-AP - .15, .02, .43), (-AP - .08, .08, .34), (-AP - .02, .10, .28)], .008, 'Copper', 10, 8)
save(size_of('tess') * .7)
