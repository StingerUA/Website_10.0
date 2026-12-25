"""Kepler (2009-2018). Photometer 0.95 m Schmidt telescope, 1.4 m mirror, 42 CCDs; hexagonal bus. Height 4.7 m, width 2.7 m."""
from hdkit import *
ZB, ZT, ZS = .82, 3.45, 4.70                               # bus top, tube top, sunshade tip
# --- hexagonal bus
def equip(i, n, u, w, c, W, h):
    R = np.stack([u, w, n], 1)
    if i in (0, 3): ebox(c + n * .07 + u * W * .22, (.24, .30, .10), 'Box white', R, 2, True); wires([c + n * .05 + u * W * .10, c + n * .04 - u * W * .05 - w * .1, c + n * .03 - u * W * .25 - w * h * .35], .008, 4)
    if i in (1, 4): bx(c + n * .03, (.16, .12, .03), 'Black anodised', R); [dsub(c + n * .045 + u * (k - 1) * .05, n, w, .05) for k in range(3)]
    for k in (-1, 1):                                       # reaction control thrusters
        if i % 2 == 0: p = c + u * k * W * .40 - w * h * .38 + n * .035; bx(p, (.07, .07, .05), 'Alodine', R); nozzle(p + n * .025, n * .6 + u * k * .5 - w * .5, .10)
bus('Spacecraft_Bus', 6, .98, .10, ZB, .85, -.35, 0, ('Gold MLI', 'OSR radiator', 'Gold MLI'), equip=equip, hole=.0, deck_ex=(.18, -.35))
part('Spacecraft_Bus', 'Spacecraft_Bus_deck_bottom'); lt((0, 0, .02), (0, 0, 1), [(.50, -.02), (.62, -.02), (.62, .0), (.56, .02), (.54, .07), (.50, .07)], 'Aluminium', 96, closed=True); bolt_circle((0, 0, 0), (0, 0, -1), .59, 36, .004)
avionics(.125, .92, wheel_r=.15, ex=.62, ez=-.35, phase=pi / 6, trk=[((1.02, .52, .62), (.72, .42, .55)), ((1.02, -.52, .62), (.72, -.42, .55))], trk_ex=.45)
# --- high gain antenna under the bus
part('High_Gain_Antenna', ex=(0, 0, -1.05)); dish((-.25, 0, -.12), (0, 0, -1), .80, .36, 'White paint', 'CFRP', 12); lt((.42, .30, .02), (0, 0, -1), [(.05, 0), (.05, .07), (.035, .09), (.035, .16), (0, .17)], 'White paint', 24); lt((.42, -.30, .02), (0, 0, -1), [(.05, 0), (.05, .07), (.035, .09), (.035, .16), (0, .17)], 'White paint', 24); strut((-.25, 0, -.13), (-.25, 0, .05), .04, 'Aluminium', 'Titanium')
# --- telescope tube: four opening quarters
shell('Photometer_Tube', [(.86, ZB + .10), (.86, 1.55), (.70, 1.95), (.66, ZT)], 'Gold MLI', .75, .25, 4, 0, (2, 4), 'Black paint', rings=(1.15, 1.75, 2.35, 2.95), vanes=[(z, .07) for z in np.arange(2.05, 3.42, .17)], amp=.013)
R_ = lambda a: np.stack([np.array([-math.sin(a), math.cos(a), 0]), np.array([0, 0, 1.]), np.array([math.cos(a), math.sin(a), 0])], 1)
part('Photometer_Tube', 'Photometer_Tube_2'); 
for a, z, hh in ((deg(135), 2.60, 1.05),):                  # white radiator that cools the detectors, with its heat pipes
    n = polar(1, a); u = polar(1, a + pi / 2); c = n * .80 + np.array([0, 0, z]); slab(rect(.78, hh, r=.03), c, u, (0, 0, 1), .022, 'White paint', back='Aluminium', b=.002); heat_pipes(c - n * .022, -u, (0, 0, 1), .66, hh * .8, 6); bolt_rect(c + n * .011, u, (0, 0, 1), .72, hh * .94, 7, 9, .0035)
    for x in (-1, 1):
        for y in (-1, 1): strut(c + u * x * .3 + np.array([0, 0, y * hh * .38]) - n * .01, n * .66 + u * x * .2 + np.array([0, 0, z + y * hh * .34]), .010, 'Titanium', 'Titanium', 10)
part('Primary_Mirror', ex=(0, 0, .0)); ribbed_mirror((0, 0, 1.12), (0, 0, 1), .70, .02, 2.8, .14, 'Mirror', 'Beryllium', .13, web=.007)
for k in range(3):                                           # three-point mount on the base plate
    a = k * 2 * pi / 3; p = polar(.46, a, 0)
    for s in (-1, 1): strut(p + (0, 0, 1.00), polar(.56, a + s * .22, .95), .012, 'Titanium', 'Titanium', 12)
slab(ngon(.80, 48), (0, 0, .935), (1, 0, 0), (0, 1, 0), .03, 'CFRP', b=.003); bolt_circle((0, 0, .95), (0, 0, 1), .75, 36, .004)
# --- focal plane: 21 modules of two CCDs in the middle of the tube, on a spider
part('CCD_Array', ex=(0, 0, .95)); zc = 2.46; c = np.array([0, 0, zc])
lt(c + (0, 0, .02), (0, 0, 1), [(.205, 0), (.235, .0), (.24, .02), (.24, .16), (.20, .20), (0, .205)], 'Black anodised', 72); lt(c + (0, 0, .02), (0, 0, 1), [(0, .005), (.205, .005), (.205, 0)], 'SiC', 72, flip=True)
for i in range(5):
    for j in range(5):
        if (i in (0, 4)) and (j in (0, 4)): continue
        x, y = (i - 2) * .072, (j - 2) * .072; r2 = x * x + y * y; z = zc + .015 + r2 * .28; q = unit(np.array([x * .55, y * .55, -1])); B = basis(q); bx((x, y, z), (.064, .064, .014), 'Gold plate', B, .001)
        for s in (-1, 1): bx(np.array([x, y, z]) + B @ np.array([0, s * .0155, .009]), (.060, .029, .003), 'CCD', B, .0003)
for k in range(4):
    a = k * pi / 2 + pi / 4; bx(polar(.42, a, zc + .11), (.37, .010, .10), 'Black anodised', rotz(a), .003); tb([polar(.23, a, zc + .15), polar(.42, a, zc + .165), polar(.60, a, zc + .165)], .008, 'Copper', 10); wires([polar(.22, a + .1, zc + .14), polar(.42, a + .03, zc + .05), polar(.60, a + .02, zc + .05)], .006, 5)
    strut(polar(.23, a, zc + .02), polar(.60, a, zc - .14), .009, 'CFRP')
bolt_circle(c + (0, 0, .18), (0, 0, 1), .215, 24, .003); ring(c + (0, 0, .225), (0, 0, 1), .11, .01, 'Copper', 64)
ebox(c + (0, 0, .26), (.22, .22, .08), 'Box black', None, 3, False)
# --- corrector plate
part('Corrector_Plate', ex=(0, 0, 1.65)); X = np.linspace(0, .475, 30); s = lambda r: .010 + .004 * np.cos(r / .475 * pi * 1.5); lt((0, 0, 3.30), (0, 0, 1), [(0, -.012)] + [(r, -.012) for r in X[1:]] + [(r, s(r)) for r in X[::-1]], 'Glass', 96)
lt((0, 0, 3.30), (0, 0, 1), [(.475, -.03), (.56, -.03), (.56, .02), (.545, .035), (.475, .035)], 'Black anodised', 96, closed=True); bolt_circle((0, 0, 3.335), (0, 0, 1), .515, 36, .0035); lt((0, 0, 3.30), (0, 0, 1), [(.56, -.02), (.62, -.02), (.62, .0), (.56, .0)], 'Titanium', 96, closed=True)
for k in range(6): a = k * pi / 3; strut(polar(.585, a, 3.28), polar(.605, a + .16, 3.12), .010, 'Titanium', 'Titanium', 12)
# --- sunshade with the slanted rim
part('Sunshade', ex=(0, 0, 2.45)); n = 160; a = np.linspace(0, 2 * pi, n); top = ZT + .55 + .62 * (1 + np.cos(a)) / 2 * 1.12; G = np.stack([np.stack([(.70 + .06 * t) * np.cos(a), (.70 + .06 * t) * np.sin(a), ZT + .03 + (top - ZT - .03) * t], -1) for t in np.linspace(0, 1, 46)], 1); N = normals(G)
for k in range(8): j = slice(k * 20, min(n, k * 20 + 21)); blanket(G[j], 'Gold MLI', .012, .2, buttons=2)
grid(G - N * .03, 'Black paint', flip=True); grid(np.stack([G[:, -1], (G - N * .03)[:, -1]], 1), 'Black anodised'); grid(np.stack([(G - N * .03)[:, 0], G[:, 0]], 1), 'Aluminium'); tb(G[:-1, -1] - N[:-1, -1] * .015, .017, 'Black anodised', 10, closed=True)
for t in (.12, .25, .38, .51, .64, .78): g = G[:, int(t * 45)] - N[:, int(t * 45)] * .031; h = g.copy(); h[:, :2] *= .90; h[:, 2] += .02; grid(np.stack([g, h, h + (0, 0, .003), g + (0, 0, .004)], 1), 'Black paint', closev=True, flip=True)
bolt_circle((0, 0, ZT + .035), (0, 0, 1), .705, 40, .0035)
# --- solar array: four fixed panels around the sunny side
W, H = .84, 2.72
for i in range(4):
    a = deg(-49.5 + 33 * i); nn = polar(1, a); u = polar(1, a + pi / 2); part('Solar_Panels', f'Solar_Panel_{i + 1}', tuple(nn * 1.15 + np.array([0, 0, .1]))); c = nn * 1.30 + np.array([0, 0, 2.32]); panel(c, u, (0, 0, 1), W * .86, H, 'Solar cells', 'CFRP', .026)
    for z in (-.95, 0, .95):
        for x in (-1, 1): strut(c + u * x * .26 + np.array([0, 0, z]) - nn * .02, polar(.72 if z > -.5 else .88, a + x * .20, 2.32 + z * .92), .013, 'CFRP')
    if i < 3: [hinge(c + u * W * .435 + nn * .01 + np.array([0, 0, z]), (0, 0, 1), polar(1, a + deg(16.5)), .10) for z in (-1.1, 0, 1.1)]
save(1.0)
