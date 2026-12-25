"""Hubble Space Telescope (1990, state after servicing mission 4). 2.4 m Ritchey-Chretien telescope. 13.2 m long, 4.3 m wide."""
from hdkit import *
w = np.array([0, 0, 1.]); Ra, Rf = 2.14, 1.55; ZA, ZE, ZF, ZL = 3.45, 5.05, 9.05, 13.05
def skin(card, node, R, z0, z1, a0, a1, ex, nseg=(3, 3), mat='Silver Teflon', rails=(), rings=(), vanes=(), th=.05, inner='Black paint', doors=None):
    part(card, node, ex); lt((0, 0, 0), w, [(R, z0), (R, z1), (R - th, z1), (R - th, z0)], 'Honeycomb', 160, a0 + .002, a1 - .002, closed=True); grid(around([(R - th - .008, z0 + .01), (R - th - .008, z1 - .01)], a0 + .003, a1 - .003, 48, 24), inner, flip=True)
    for i in range(nseg[0]):
        for j in range(nseg[1]):
            b0, b1 = a0 + (a1 - a0) * i / nseg[0], a0 + (a1 - a0) * (i + 1) / nseg[0]; y0, y1 = z0 + (z1 - z0) * j / nseg[1], z0 + (z1 - z0) * (j + 1) / nseg[1]; blanket(around([(R + .003, y0 + .006), (R + .003, y1 - .006)], b0 + .004, b1 - .004, 46, 40), mat, .009, .30, tape='Aluminium')
    for z in rings: lt((0, 0, z), w, [(R - th, -.04), (R - th, .04), (R - th - .008, .04), (R - th - .008, .004), (R - th - .10, .004), (R - th - .10, .03), (R - th - .108, .03), (R - th - .108, -.03), (R - th - .10, -.03), (R - th - .10, -.004), (R - th - .008, -.004), (R - th - .008, -.04)][::-1], 'Black anodised' if 'Black' in inner else 'Alodine', 160, a0 + .003, a1 - .003, closed=True)
    for z, d in vanes: lt((0, 0, z), w, [(R - th, -.004), (R - th, .006), (R - th - d, d * .5 + .002), (R - th - d, d * .5), (R - th - .01, -.004)][::-1], inner, 160, a0 + .003, a1 - .003, closed=True)
    for z in (z0 + .02, z1 - .02): lt((0, 0, z), w, [(R - .01, -.03), (R + .025, -.03), (R + .025, .03), (R - .01, .03)], 'Aluminium', 160, a0 + .002, a1 - .002, closed=True); k = np.linspace(a0, a1, 26)[1:-1]; bolt_at(np.stack([(R + .025) * np.cos(k), (R + .025) * np.sin(k), 0 * k + z], 1), np.stack([np.cos(k), np.sin(k), 0 * k], 1), .006)
    for a, y0, y1 in rails: q = polar(R + .012, a); rail(q + w * y0, q + w * y1, polar(1, a), h=.09, r=.016)
def hrail(R, z, a0, a1): a = np.linspace(a0, a1, 14); P = np.stack([(R + .10) * np.cos(a), (R + .10) * np.sin(a), 0 * a + z], 1); q0, q1 = polar(R + .012, a0, z), polar(R + .012, a1, z); tb(np.vstack([q0, P, q1]), .016, 'Yellow paint', 12); [bx(q + polar(.004, b), (.012, .07, .07), 'Aluminium', rotz(b), .002) for q, b in ((q0, a0), (q1, a1))]
Q = pi / 2
for i in range(4):
    a0, a1 = i * Q, (i + 1) * Q; m = (a0 + a1) / 2; q = polar(1, m)
    skin('Light_Shield', f'Forward_Shell_{i + 1}', Rf, ZE + .02, ZF, a0, a1, tuple(q * 2.3 + w * .9), (3, 3), rails=[(a0 + .15, 5.5, 6.6), (a0 + .15, 7.4, 8.5), (a1 - .3, 5.6, 6.8)], rings=(5.6, 6.5, 7.4, 8.3)); hrail(Rf, 7.0, m - .25, m + .25)
    skin('Light_Shield', f'Light_Shield_{i + 1}', Rf, ZF, ZL, a0, a1, tuple(q * 2.3 + w * 4.6), (3, 3), rails=[(a1 - .15, 9.6, 10.7), (a1 - .15, 11.4, 12.5)], rings=(9.5, 10.6, 11.7, 12.6), vanes=[(z, .20) for z in np.arange(9.75, 12.95, .34)]); hrail(Rf, 12.5, m - .3, m + .3); hrail(Rf, 9.5, m - .22, m + .22)
    skin('Aft_Shroud', f'Aft_Shroud_{i + 1}', Ra, .02, ZA, a0, a1, tuple(q * 3.0 + w * -4.2), (3, 3), rails=[(a0 + .10, .4, 1.4), (a0 + .10, 2.0, 3.0), (m, .5, 1.5)], rings=(.6, 1.4, 2.2, 3.0), inner='Grey paint')
    hrail(Ra, .28, m - .3, m + .3); hrail(Ra, 1.75, a0 + .25, m - .12)
    # instrument access doors: raised frames with latches, hinges and vents
    for s in (-1, 1):
        b = m + s * .38; n = polar(1, b); u = polar(1, b + Q); c = n * (Ra + .035) + w * 1.72; W = .30
        P = [[polar(Ra + .03, b + x, z) for z in (.55, 2.9)] for x in np.linspace(-W, W, 14)]; tb(np.vstack([[polar(Ra + .028, b + x, .55) for x in np.linspace(-W, W, 12)], [polar(Ra + .028, b + x, 2.9) for x in np.linspace(W, -W, 12)]]), .016, 'Aluminium', 8, closed=True)
        for z in np.linspace(.75, 2.7, 5): p = polar(Ra + .05, b + s * W, z); bx(p, (.05, .10, .12), 'Titanium', rotz(b + s * W), .004); bolt_at(p + polar(.026, b + s * W), polar(1, b + s * W), .012)
    for k in range(6): p = polar(Ra + .03, m + (k - 2.5) * .035, 3.2); bx(p, (.03, .05, .14), 'Black anodised', rotz(m), .003)
# --- aft bulkhead
part('Aft_Shroud', 'Aft_Bulkhead', (0, 0, -5.6)); slab(circle(Ra - .01, 160), (0, 0, 0), (1, 0, 0), (0, 1, 0), .06, 'Honeycomb', b=.004); 
for k in range(8): a0, a1 = k * pi / 4, (k + 1) * pi / 4; blanket(np.array([[polar(r, a, -.035) for a in np.linspace(a0 + .004, a1 - .004, 50)] for r in np.linspace(.42, Ra - .06, 60)]), 'Silver Teflon', .010, .3, tape='Aluminium', flip=False if False else True)
for a in (deg(30), deg(150), deg(270)): p = polar(1.55, a, -.03); lt(p, -w, [(.10, 0), (.10, .03), (.05, .05), (.045, .22), (.07, .25), (0, .26)], 'Titanium', 32); bolt_circle(p - w * .03, -w, .08, 8, .008)
lt((0, 0, -.03), -w, [(0, 0), (.36, 0), (.36, .04), (.30, .07), (.12, .08), (.12, .20), (.05, .24), (0, .24)], 'White paint', 72); bx((.75, .2, -.08), (.5, .34, .08), 'Black anodised'); [dsub((.60 + (k % 3) * .15, .12 + (k // 3) * .16, -.12), -w, (1, 0, 0), .09) for k in range(6)]; [rail(polar(1.1, a, -.03), polar(1.9, a, -.03), -w, h=.09, r=.016) for a in (deg(75), deg(195), deg(315), deg(100))]
# --- equipment section: twelve bays with opened doors and their units
units = ['Box alodine', 'Box black', 'Box grey', 'Box white']
for i in range(12):
    n, u, _, c, W = face_frame(i, 12, 2.10); part('Equipment_Section', f'Equipment_Bay_{i + 1}', tuple(n * 2.6)); c = c + w * (ZA + ZE) / 2; h = ZE - ZA; slab(rect(W * .95, h * .94, r=.03), c - n * .02, u, w, .035, 'Honeycomb', b=.003); blanket(flat(c + n * .002, u, w, W * .90, h * .89, 36, 44), 'Silver Teflon', .009, .28, tape='Aluminium'); bolt_rect(c + n * .002, u, w, W * .925, h * .915, 7, 8, .008)
    R = np.stack([u, w, n], 1); [bx(c + u * s * W * .44 + w * z * h * .3 + n * .02, (.06, .12, .04), 'Titanium', R, .004) for s in (-1, 1) for z in (-1, 1)]; rail(c + u * -W * .2 + w * h * .36 + n * .01, c + u * W * .2 + w * h * .36 + n * .01, n, h=.09, r=.016)
    if i not in (0, 3, 6, 9): [ebox(c - n * (.17 + .04 * (k % 2)) + w * (k - .5) * h * .44 + u * (.05 if k else -.06), (W * (.66 - .1 * (k % 2)), h * .36, .24), units[(i + k) % 4], R @ rotx(pi) if False else np.stack([u, w, n], 1), 4) for k in range(2)]
    wires([c - n * .05 - u * W * .36 - w * h * .4, c - n * .10 - u * W * .36, c - n * .06 - u * W * .34 + w * h * .4], .016, 7)
    part('Equipment_Section', 'Equipment_Ring', (0, 0, 0)); a = (i + .5) * pi / 6; q = polar(1, a); bx(q * 1.88 + w * (ZA + ZE) / 2, (.50, .02, h * .96), 'Alodine', rotz(a), .002); [bolt_at(np.array([q * (1.70 + .09 * k) + polar(.012, a + Q) + w * z for k in range(5)]), polar(1, a + Q), .006) for z in (ZA + .1, ZE - .1)]
for z in (ZA + .02, ZE - .02): lt((0, 0, z), w, [(1.62, -.02), (2.16, -.02), (2.16, .02), (1.62, .02)], 'Alodine', 160, closed=True); bolt_circle((0, 0, z + .02), w, 2.11, 96, .008); bolt_circle((0, 0, z + .02), w, 1.68, 72, .008)
lt((0, 0, 0), w, [(1.60, ZA + .02), (1.63, ZA + .02), (1.63, ZE - .02), (1.60, ZE - .02)], 'Alodine', 160, closed=True)
# --- aperture door
part('Aperture_Door', ex=(1.75, 0, 7.0)); h0 = np.array([Rf + .06, 0, ZL + .04]); d = unit((math.cos(deg(62)), 0, math.sin(deg(62)))); nn = np.array([-d[2], 0, d[0]]); c = h0 + d * 1.60; R = np.stack([d, (0, 1., 0), np.cross(d, (0, 1., 0))], 1); no = np.cross(d, (0, 1., 0))
slab(circle(1.56, 128), c, d, (0, 1, 0), .06, 'Honeycomb', b=.004); lt(c - no * .04, no, [(1.55, 0), (1.60, 0), (1.60, .08), (1.55, .08)], 'Aluminium', 160, closed=True)
for k in range(6): a0, a1 = k * pi / 3, (k + 1) * pi / 3; P = np.array([[c + d * r * math.cos(a) + np.array([0, 1., 0]) * r * math.sin(a) for a in np.linspace(a0 + .004, a1 - .004, 50)] for r in np.linspace(.05, 1.53, 50)]); blanket(P + no * .033, 'Silver Teflon', .009, .3, tape='Aluminium'); grid(P - no * .036, 'Black paint', flip=True)
[hinge(h0 + np.array([0, y, 0]), (0, 1, 0), nn, .30) for y in (-.5, .5)]; cy(h0 + np.array([.02, -.25, -.02]), h0 + np.array([.02, .25, -.02]), .055, 'Black anodised', 32); rail(c + d * 1.1 + no * .035 - np.array([0, .3, 0]), c + d * 1.1 + no * .035 + np.array([0, .3, 0]), no, h=.09, r=.016)
# --- optics
zp = 4.72; F = 11.04; sg = lambda r: r * r / 2 / F
part('Primary_Mirror', ex=(0, 0, 1.75)); ribbed_mirror((0, 0, zp), w, 1.20, .30, F, .305, 'Mirror', 'Glass', .16, web=.007, n=192)
lt((0, 0, zp), w, [(1.24, -.30), (1.50, -.30), (1.50, -.02), (1.44, .0), (1.30, .0), (1.24, -.02)], 'Titanium', 160, closed=True); bolt_circle((0, 0, zp), w, 1.42, 72, .010); [bx(polar(1.51, k * pi / 12, zp - .16), (.03, .05, .22), 'Titanium', rotz(k * pi / 12), .003) for k in range(24)]
for k in range(3): a = k * 2 * pi / 3; [strut(polar(1.21, a + s * .06, zp - .18), polar(1.36, a + s * .20, zp - .28), .018, 'Titanium', 'Titanium', 12, False) for s in (-1, 1)]
for k in range(24): a = k * pi / 12; r = .55 if k % 2 else .95; cy(polar(r, a, zp - .30), polar(r, a, zp - .40), .028, 'Alodine', 16)
lt((0, 0, 0), w, [(.30, zp - .05), (.29, zp + .5), (.16, zp + 3.05), (.155, zp + 3.05), (.28, zp + .5), (.29, zp - .05)], 'Black anodised', 96, closed=True)
for k in range(26): t = k / 25; r = .29 - .13 * t; lt((0, 0, zp + .12 + t * 2.85), w, [(r, 0), (r + .022, .001), (r + .022, .007), (r, .008)], 'Black anodised', 72)
part('Secondary_Mirror', ex=(0, 0, 5.4)); zs = zp + 4.906; secondary((0, 0, zs), .155, 1.358); lt((0, 0, zs - .32), w, [(.20, 0), (.17, .30), (.17, .42), (.166, .42), (.166, .30), (.196, 0)], 'Black anodised', 80, closed=True)
lt((0, 0, zs + .16), w, [(.18, 0), (.21, 0), (.21, .10), (.18, .10)], 'CFRP', 80, closed=True)
for k in range(4): a = k * Q + pi / 4; q = polar(1, a); lineup(q * .20 + w * (zs + .20), q * 1.36 + w * (zs + .20), .012, .13, 'CFRP'); bx(q * 1.36 + w * (zs + .20), (.03, .12, .18), 'Titanium', rotz(a))
part('Metering_Truss', ex=(0, 0, 3.4)); lv = [zp + .02, zp + 1.66, zp + 3.32, zs + .22]; Rt = 1.38
for j, z in enumerate(lv): lt((0, 0, z), w, [(Rt - .06, -.05), (Rt + .03, -.05), (Rt + .03, .05), (Rt - .06, .05)], 'CFRP', 160, closed=True); [bx(polar(Rt - .01, k * pi / 8, z), (.13, .16, .13), 'Titanium', rotz(k * pi / 8), .006) for k in range(16)]; bolt_circle((0, 0, z + .05), w, Rt - .015, 48, .008)
for j in range(3):
    for k in range(16): a = k * pi / 8; b = a + (pi / 8 if (k + j) % 2 else -pi / 8); strut(polar(Rt - .01, a, lv[j] + .07), polar(Rt - .01, b, lv[j + 1] - .07), .031, 'CFRP', 'Titanium', 16, False)
# --- focal plane structure and instruments
part('Aft_Shroud', 'Focal_Plane_Structure', (0, 0, -2.5)); zt = 3.42
for sx in (-1, 1):
    for sy in (-1, 1): strut((sx * 1.0, sy * 1.0, zt), (sx * 1.0, sy * 1.0, .35), .05, 'CFRP'); strut((sx * .12, sy * .12, 2.55), (sx * .12, sy * .12, .35), .035, 'CFRP')
for z in (.35, 2.6, zt):
    P = [(-1.0, -1.0, z), (1.0, -1.0, z), (1.0, 1.0, z), (-1.0, 1.0, z)]; [strut(P[k], P[(k + 1) % 4], .045, 'CFRP') for k in range(4)]; strut((-1.0, 0, z), (1.0, 0, z), .035, 'CFRP'); strut((0, -1.0, z), (0, 1.0, z), .035, 'CFRP')
for k in range(4): a = k * Q; p, q = [np.array([math.cos(a + s * pi / 4) * 1.414, math.sin(a + s * pi / 4) * 1.414, z]) for s, z in ((-1, .4), (1, 2.55))]; strut(p, q, .035, 'CFRP')
def axial(card, sx, sy, mat, trim, ex, extra):              # telephone-booth sized instruments
    part(card, ex=ex); c = np.array([sx * .56, sy * .56, 1.45]); s = np.array([.88, .88, 2.10]); h = s / 2
    slab(rect(s[1], s[2]), c + np.array([sx * h[0], 0, 0]), (0, sx, 0), w, .02, mat, back='Black paint'); slab(rect(s[0], s[2]), c + np.array([0, sy * h[1], 0]), (-sy, 0, 0), w, .02, mat, back='Black paint')
    slab(rect(s[1], s[2]), c - np.array([sx * h[0], 0, 0]), (0, -sx, 0), w, .02, mat, back='Black paint', holes=[rect(.66, .84, 0, z, .05) for z in (-.48, .48)]); slab(rect(s[0], s[2]), c - np.array([0, sy * h[1], 0]), (sy, 0, 0), w, .02, mat, back='Black paint', holes=[rect(.66, .84, 0, z, .05) for z in (-.48, .48)])
    [slab(rect(s[0], s[1]), c + w * z * h[2], (1, 0, 0), (0, z, 0), .02, mat, back='Black paint') for z in (-1, 1)]; [bolt_rect(c - np.array([sx * (h[0] + .011), 0, -z]), (0, -sx, 0), w, .74, .92, 9, 11, .005) for z in (-.48, .48)]; [bolt_rect(c - np.array([0, sy * (h[1] + .011), -z]), (sy, 0, 0), w, .74, .92, 9, 11, .005) for z in (-.48, .48)]
    # seen through the service openings: optical bench, mirrors, wheel with filters or gratings, detector
    I = lambda x, y, z: c + np.array([x * sx, y * sy, z]); slab(rect(.80, 2.02, r=.02), I(.26, 0, 0), (0, 1, 0), w, .03, 'CFRP', holes=[circle(.05, 20, (i - 1) * .24, (j - 3) * .27) for i in range(3) for j in range(7)], b=.002)
    for k, (y, z, r, tz) in enumerate(((-.18, .78, .10, -.5), (.20, .42, .085, .35), (-.20, .10, .11, .25), (.18, -.30, .09, -.3), (-.16, -.66, .10, .4))): d = unit((-sx * .8, (-1 if y > 0 else 1) * sy * .5, tz)); q = I(.08, y, z); lt(q, d, [(r, r * .06), (r * .5, r * .015), (0, 0)], 'Mirror', 40); lt(q, d, [(0, -r * .35), (r * .8, -r * .35), (r * 1.06, -r * .12), (r * 1.06, r * .06), (r, r * .06)], 'Aluminium', 40); bx(I(.17, y, z), (.12, .10, .08), 'Titanium', None, .004); bolt_at(np.array([I(.243, y + a_ * .07, z + b_ * .06) for a_ in (-1, 1) for b_ in (-1, 1)]), (-sx, 0, 0), .005)
    q = I(-.04, .02, -.02); lt(q, w, [(.05, -.015), (.24, -.015), (.24, .015), (.05, .015)], 'Titanium', 72, closed=True); [lt(q + polar(.17, a_, .016), w, [(.055, 0), (.055, .006), (.048, .007), (0, .007)], ('Amber glass', 'Blue glass', 'Glass', 'Mirror')[k % 4], 32) for k, a_ in enumerate(np.linspace(0, 2 * pi, 8, endpoint=False))]; cy(q - w * .06, q + w * .06, .05, 'Black anodised', 32); cy(I(.10, .02, -.02), I(.22, .02, -.02), .03, 'Alodine', 24)
    q = I(-.10, -.08, -.86); lt(q, w, [(0, -.12), (.15, -.12), (.15, .06), (.11, .10), (.11, .16), (.09, .16), (.09, .12)], 'Gold plate', 56); mosaic(q + w * .125, (1, 0, 0), (0, 1, 0), 2, 1, .05, .10, .004, 'CCD' if card != 'NICMOS' else 'IR detector', 'Black anodised', .02, False); wires([q + (.12 * -sx, 0, 0), q + np.array([-sx * .16, sy * .14, .10]), I(-.20, .28, -.5), I(.05, .36, -.2)], .014, 7); tb([q + (0, .14 * sy, 0), I(-.10, .20, -.80), I(.10, .33, -.6), I(.22, .36, .2)], .012, 'Copper', 12, 8)
    [bx(I(.0, .30, z), (.34, .14, .16), m) for z, m in ((.75, 'Box alodine'), (-.10, 'Box black'), (.50, 'Box grey'))]
    for z in np.linspace(-.95, .95, 7): [bx(c + np.array([sx * .445, 0, z]), (.02, .86, .035), trim, None, .004), bx(c + np.array([0, sy * .445, z]), (.86, .02, .035), trim, None, .004)]
    for t in np.linspace(-.38, .38, 5): bx(c + np.array([sx * .447, t, 0]), (.016, .03, 2.0), trim, None, .003); bx(c + np.array([t, sy * .447, 0]), (.03, .016, 2.0), trim, None, .003)
    bolt_rect(c + np.array([sx * .452, 0, 0]), (0, 1, 0) if sx > 0 else (0, -1, 0), w, .80, 1.98, 9, 19, .006); bolt_rect(c + np.array([0, sy * .452, 0]), (-1, 0, 0) if sy > 0 else (1, 0, 0), w, .80, 1.98, 9, 19, .006)
    rail(c + np.array([sx * .455, -sy * .2, -.75]), c + np.array([sx * .455, -sy * .2, .15]), (sx, 0, 0), h=.08, r=.014); rail(c + np.array([sx * .2, sy * .455, -.75]), c + np.array([sx * .2, sy * .455, .15]), (0, sy, 0), h=.08, r=.014)
    top = c + w * 1.05; bx(top + w * .006, (.84, .84, .012), 'Black anodised'); lt(top + np.array([-sx * .28, -sy * .28, .012]), w, [(.10, 0), (.10, .05), (.08, .055), (.075, .02), (0, .02)], 'Black anodised', 48); lt(top + np.array([-sx * .28, -sy * .28, .034]), w, [(.074, 0), (0, .004)], 'Blue glass', 40); [lt(top + np.array([x, y, .012]), w, [(.05, 0), (.03, .05), (.03, .08), (0, .08)], 'Titanium', 28) for x, y in ((sx * .3, sy * .3), (sx * .3, -sy * .3))]
    bx(c + np.array([sx * .30, sy * .30, -1.10]), (.5, .5, .10), 'Black anodised'); [dsub(c + np.array([sx * (.12 + k * .11), sy * .30 + (j - .5) * .2, -1.15]), -w, (1, 0, 0), .07, cable=1) for k in range(4) for j in range(2)]; wires([c + np.array([sx * .3, sy * .3, -1.18]), c + np.array([sx * .5, sy * .35, -1.30]), c + np.array([sx * .62, sy * .2, -1.1])], .020, 7)
    extra(c, sx, sy)
def acs(c, sx, sy): p = c + np.array([sx * .46, sy * .15, .6]); [bx(p + w * (k * .04 - .2), (.10, .34, .008), 'White paint', None, .001) for k in range(11)]; mosaic(c + np.array([sx * .0, 0, 1.075]), (1, 0, 0), (0, 1, 0), 2, 1, .12, .24, .01, 'CCD', 'Copper', .02, False)
def cos_(c, sx, sy): lt(c + np.array([0, 0, 1.07]), w, [(0, 0), (.16, 0), (.16, .03), (.12, .05), (0, .05)], 'Alodine', 48); bx(c + np.array([sx * .47, 0, .35]), (.05, .5, .4), 'Box black')
def stis(c, sx, sy): [bx(c + np.array([sx * .47, (k - 1) * .22, .45]), (.05, .18, .5), 'Box grey') for k in range(3)]; lt(c + np.array([.05, 0, 1.07]), w, [(0, 0), (.09, 0), (.09, .06), (0, .06)], 'Gold plate', 40)
def nic(c, sx, sy): lt(c + np.array([sx * .10, sy * .10, 1.06]), w, [(0, 0), (.24, 0), (.24, .05), (.16, .12), (0, .13)], 'Aluminium', 64); [tb([c + np.array([sx * .455, (k - 1.5) * .07, .9]), c + np.array([sx * .50, (k - 1.5) * .07, .7]), c + np.array([sx * .50, (k - 1.5) * .07, -.4]), c + np.array([sx * .455, (k - 1.5) * .07, -.6])], .014, 'Copper', 10, 6) for k in range(4)]; bx(c + np.array([0, sy * .47, .5]), (.55, .06, .6), 'Box white')
axial('ACS', -1, 1, 'Blue paint' if False else 'Aluminium', 'Alodine', (-1.7, 1.7, -4.4), acs); axial('COS', 1, 1, 'Black anodised', 'Aluminium', (1.7, 1.7, -4.4), cos_); axial('STIS', -1, -1, 'Aluminium', 'Black anodised', (-1.7, -1.7, -4.4), stis); axial('NICMOS', 1, -1, 'Alodine', 'Aluminium', (1.7, -1.7, -4.4), nic)
def radial(card, node, a, ex, wf):                           # wedge drawers under the main ring
    part(card, node, ex); n = polar(1, a); u = polar(1, a + Q); z = 3.02; P = [(-.20, .42), (.20, .42), (.62, 1.45), (.62, 1.95), (-.62, 1.95), (-.62, 1.45)]; out = [(x, y) for x, y in P]; slab(out, w * z, u, n, .56, 'Black anodised' if not wf else 'Aluminium', b=.01) if (np.cross(u, n) @ w) > 0 else slab([(-x, y) for x, y in out][::-1], w * z, -u, n, .56, 'Black anodised' if not wf else 'Aluminium', b=.01)
    s = np.stack([u, w, n], 1); bx(n * 1.96 + w * z, (1.26, .60, .03), 'Aluminium' if not wf else 'White paint', s, .006); bolt_rect(n * 1.977 + w * z, u, w, 1.18, .52, 12, 6, .008); [bx(n * (.75 + k * .17) + w * (z + .285), (.36 + k * .15, .02, .012), 'Alodine', np.stack([u, n, w], 1), .002) for k in range(6)]
    if wf: slab(rect(1.75, .84, r=.04), n * 2.20 + w * z, u, w, .03, 'White paint', back='Aluminium', b=.003); heat_pipes(n * 2.17 + w * z, -u, w, 1.55, .7, 6); [strut(n * 2.18 + w * z + u * x * .5 + w * y * .2, n * 1.98 + w * z + u * x * .4 + w * y * .15, .018, 'Titanium') for x in (-1, 1) for y in (-1, 1)]; rail(n * 2.22 + w * (z + .30) - u * .4, n * 2.22 + w * (z + .30) + u * .4, n, h=.08, r=.014); mosaic(n * .95 + w * (z + .295), u, n, 2, 1, .075, .15, .006, 'CCD', 'Copper', .02, False); lt(n * .50 + w * (z + .28), w, [(.09, 0), (.09, .06), (.07, .06), (.07, .01), (0, .01)], 'Black anodised', 40)
    else: rail(n * 1.98 + w * z - u * .35, n * 1.98 + w * z + u * .35, n, h=.09, r=.016); [lt(n * (.70 + k * .28) + w * (z + .28) + u * (-1) ** k * .12, w, [(.11 - k * .015, 0), (.11 - k * .015, .05), (.09 - k * .015, .06), (.085 - k * .015, .02), (0, .02)], 'Aluminium', 40) for k in range(4)]; [lt(n * (.70 + k * .28) + w * (z + .305) + u * (-1) ** k * .12, w, [(.08 - k * .015, 0), (0, .003)], 'Blue glass' if k % 2 else 'Mirror', 36) for k in range(4)]
    [lt(n * 1.70 + u * s_ * .45 + w * (z - .30), -w, [(.05, 0), (.05, .03), (.02, .05), (.02, .10), (0, .10)], 'Titanium', 24) for s_ in (-1, 1)]
radial('WFC3', None, 0., (3.4, 0, -1.5), True)
for i, a in enumerate((Q, pi, -Q)): radial('Fine_Guidance_Sensors', f'Fine_Guidance_Sensor_{i + 1}', a, tuple(polar(3.4, a, -1.5)), False)
# --- wheels, computer, batteries in the bays; gyros and trackers behind the mirror
for i, b in enumerate((6, 6, 9, 9)): n, u, _, c, W = face_frame(b, 12, 1.86); part('Reaction_Wheels', f'Reaction_Wheel_{i + 1}', tuple(n * 1.75)); z = (ZA + ZE) / 2 + (.38 if i % 2 else -.38); wheel(c + w * z, unit(n + w * (.35 if i % 2 else -.35)), .30, up=u)
for j, (b, nm) in enumerate(((0, 'Flight_Computer'), (3, 'Battery_Pack'))):
    n, u, _, c, W = face_frame(b, 12, 1.84); part('Computer_and_Power', nm, tuple(n * 1.75)); R = np.stack([-u, n, w], 1); R = np.stack([u, -n, w], 1) if np.linalg.det(np.stack([u, -n, w], 1)) > 0 else np.stack([-u, -n, w], 1)
    if j == 0: computer(c + w * 4.62, (.72, .40, .52), R, 9); part('Computer_and_Power', 'Power_Unit', tuple(n * 1.75 - w * .5)); power_unit(c + w * 3.92, (.72, .40, .44), R)
    else: battery(c + w * 4.62, (.80, .42, .42), R, 9, 4); battery(c + w * 3.90, (.80, .42, .42), R, 9, 4)
for i in range(3):
    a = deg(90 + 120 * i + 30); part('Star_Trackers_Gyros', f'Rate_Gyro_{i + 1}', tuple(polar(.9, a, -2.2))); q = polar(1.15, a, 3.75); gyro(q, .26, rotz(a)); part('Star_Trackers_Gyros', f'Star_Tracker_{i + 1}', tuple(polar(1.25, a + .5, -2.0))); tracker(polar(1.32, a + .5, 3.72), polar(.55, a + .5, .84), .60, .13)
# --- solar arrays: two wings of four panel pairs
for s, nm in ((1, 'North'), (-1, 'South')):
    part('Solar_Arrays', f'Solar_Array_{nm}', (0, s * 3.4, .6)); zc = 6.95; u = np.array([0, s, 0.]); n = np.array([1., 0, 0]); v = np.cross(n, u); y0 = 2.55; W = 2.45
    for k in range(4): z = (k - 1.5) * 1.76; panel(np.array([0, s * (y0 + W / 2), zc + z]), u, v, W, 1.70, 'Solar cells', 'Gold plate', .032); [hinge(np.array([0, s * (y0 + W / 2 + x * W * .33), zc + (k - 1) * 1.76]), u, n, .20) for x in (-1, 1) if k < 3]
    for z in (-1, 1): strut((-.05, s * y0, zc + z * 3.4), (-.05, s * y0, zc), .035, 'Aluminium'); strut((-.05, s * (y0 + W), zc + z * 3.4), (-.05, s * (y0 + W), zc), .025, 'Aluminium')
    strut((-.05, s * y0, zc), (-.05, s * (y0 + W), zc), .045, 'Aluminium'); a = np.array([0, s * (Rf + .02), zc]); lt(a, u, [(0, 0), (.24, 0), (.24, .06), (.15, .10), (.15, .30), (.19, .32), (.19, .46), (.09, .50), (0, .50)], 'Alodine', 48); bolt_circle(a + u * .06, u, .20, 16, .009); strut(a + u * .5, np.array([-.03, s * (y0 + .03), zc]), .055, 'Aluminium'); wires([a + u * .3 + (0, 0, .2), a + u * .6 + (.05, 0, .28), np.array([-.07, s * (y0 + .1), zc + .2])], .020, 7)
# --- high-gain antennas on their booms
for s, nm in ((1, 1), (-1, 2)):
    part('High_Gain_Antennas', f'High_Gain_Antenna_{nm}', (s * 3.2, 0, .5)); p0 = np.array([s * (Rf + .05), 0, 5.45]); p1 = np.array([s * 4.65, 0, 6.2]); bx(p0 + (s * .03, 0, 0), (.14, .34, .40), 'Alodine'); cy(p0 + (s * .12, -.20, 0), p0 + (s * .12, .20, 0), .07, 'Black anodised', 32); strut(p0 + (s * .14, 0, .0), p1, .05, 'CFRP'); [strut(p0 + (s * .10, y * .16, .0), p0 + (p1 - p0) * .35, .02, 'Titanium') for y in (-1, 1)]
    cy(p1 + (0, -.14, 0), p1 + (0, .14, 0), .085, 'Black anodised', 32); cy(p1 + (0, 0, -.05), p1 + (0, 0, .24), .07, 'Alodine', 32); dish(p1 + (0, 0, .36), w, 1.30, .40, 'White paint', 'CFRP', 16); t = np.linspace(.04, .96, 14); tb([p0 + (p1 - p0) * x + np.array([0, .055, .03]) for x in t], .012, 'Copper', 8); [lt(p0 + (p1 - p0) * x, p1 - p0, [(.052, 0), (.062, 0), (.062, .03), (.052, .03)], 'Aluminium', 24, closed=True) for x in t]
save(size_of('hubble'))
