"""Compton Gamma Ray Observatory (1991-2000). EGRET spark chamber, COMPTEL, OSSE, eight BATSE detectors; 17 tonnes, 9 m long, 21 m across the arrays."""
from hdkit import *
w = np.array([0, 0, 1.]); X = np.array([1., 0, 0]); Y = np.array([0, 1., 0]); L, W, Z0, Z1 = 7.6, 2.55, 0., 1.15
# --- platform: riveted aluminium frame with panels that open
part('Platform', 'Platform_Frame', (0, 0, 0))
for y in (-1, 1):
    for z in (Z0 + .06, Z1 - .06): bx((0, y * (W / 2 - .06), z), (L, .10, .10), 'Alodine', None, .006); bolt_at(np.array([(x, y * (W / 2 - .006), z) for x in np.linspace(-L / 2 + .1, L / 2 - .1, 46)]), (0, y, 0), .008)
for x in np.linspace(-L / 2 + .05, L / 2 - .05, 8):
    for z in (Z0 + .06, Z1 - .06): bx((x, 0, z), (.09, W - .1, .09), 'Alodine', None, .006)
    for y in (-W / 2 + .06, -.42, .42, W / 2 - .06): bx((x, y, .575), (.08, .06, 1.05), 'Alodine', None, .005)
    slab(rect(W - .25, .9), (x, 0, .575), Y, w, .006, 'Alodine', holes=[circle(.22, 28, (k - 1) * .78, 0) for k in range(3)]); [bx((x + .02, (k - 3) * .33, .575), (.03, .025, .88), 'Alodine', None, .003) for k in range(7)]
xs = np.linspace(-L / 2, L / 2, 5)
for s, nm in ((1, 'North'), (-1, 'South')):
    for k in range(4):
        part('Platform', f'Platform_Panel_{nm}_{k + 1}', (0, s * 1.75, 0)); c = np.array([(xs[k] + xs[k + 1]) / 2, s * (W / 2 + .012), .575]); u = -X * s * 1. if s > 0 else X; w_ = xs[k + 1] - xs[k]; slab(rect(w_ * .97, 1.02, r=.03), c, u, w, .025, 'Honeycomb', b=.003); n = np.array([0, s, 0.]); R = np.stack([u, w, n], 1)
        if k in (0, 3): blanket(flat(c + n * .016, u, w, w_ * .94, .98, 60, 46), 'Silver MLI', .014, .22, buttons=2)
        else: G = flat(c + n * .017, u, w, w_ * .90, .92, 2, 2); grid(G, 'OSR radiator'); bolt_rect(c + n * .014, u, w, w_ * .93, .97, 12, 8, .006)
        heat_pipes(c - n * .022, -u, w, w_ * .85, .8, 5); rail(c + n * .016 - u * .4 + w * .40, c + n * .016 + u * .4 + w * .40, n, h=.09, r=.016)
for z, nm, e in ((Z1 + .012, 'Top', 1.0), (Z0 - .012, 'Bottom', -1.9)):
    s = 1 if nm == 'Top' else -1; part('Platform', f'Platform_Panel_{nm}', (0, 0, e)); H = [circle(.70, 72, 2.35, 0), circle(.72, 72, 0, 0), rect(1.35, 1.6, -2.45, 0, .05)] if nm == 'Top' else [circle(.42, 40, x, y) for x in (-1.0, 1.0) for y in (-.62, .62)]; slab(rect(L * .995, W * .99, r=.05), (0, 0, z), X, Y, .028, 'Honeycomb', holes=H, b=.003); bolt_rect((0, 0, z + s * .014), X, Y * s, L * .975, W * .95, 60, 20, .007)
    for i in range(6):
        for j in (-1, 1): c = np.array([(i - 2.5) * L / 6, j * (W / 2 - .19), z + s * .018]); blanket(flat(c, X, Y * s, L / 6 * .97, .34, 56, 20), 'Gold MLI', .012, .2)
for x in (-3.3, 1.9): [(cy((x, y * (W / 2 + .02), .35), (x, y * (W / 2 + .30), .35), .075, 'Titanium', 32), lt((x, y * (W / 2 + .02), .35), (0, y, 0), [(.16, 0), (.16, .03), (.10, .06)], 'Aluminium', 40)) for y in (-1, 1)]; part('Platform', 'Platform_Frame')          # shuttle trunnions
lt((-1.25, W / 2 + .03, .60), Y, [(.20, 0), (.20, .02), (.14, .03), (.05, .03), (.03, .10), (.03, .24), (.045, .25), (.045, .27), (0, .27)], 'White paint', 48); [bx((-1.25 + .13 * math.cos(a), W / 2 + .06, .60 + .13 * math.sin(a)), (.05, .05, .02), 'Titanium') for a in (pi / 2, pi * 7 / 6, pi * 11 / 6)]
# --- EGRET: spark chambers under a dome, calorimeter below
part('EGRET', ex=(1.0, 0, 2.9)); c = np.array([2.35, 0, 1.18]); Re = .82
t = np.linspace(0, pi / 2, 24)
for nd, exx, A0, A1 in (('EGRET', (1.0, 0, 2.9), 20, 250), ('EGRET_Cover', (2.6, -1.9, 2.9), 250.3, 379.7)):
    part('EGRET', nd, exx); K = dict(a0=deg(A0), a1=deg(A1)); lt(c, w, [(Re, 0), (Re, 1.55)] + [(Re * math.cos(q), 1.57 + Re * .62 * math.sin(q)) for q in t], 'White paint', 96, **K); lt(c, w, [(Re - .02, 0), (Re - .02, 1.55)] + [(Re * .975 * math.cos(q), 1.57 + Re * .60 * math.sin(q)) for q in t], 'Black paint', 96, flip=True, **K)
    if nd != 'EGRET': [bolt_at(np.array([c + polar(Re + .001, deg(q), z) for z in np.linspace(.06, 1.5, 20)]), polar(1, deg(q)), .006) for q in (252, 378)]; rail(c + polar(Re, deg(315), .4), c + polar(Re, deg(315), 1.1), polar(1, deg(315)), h=.09, r=.016)
part('EGRET')
for z in (0, .52, 1.04, 1.56): lt(c + w * z, w, [(Re, -.025), (Re + .045, -.025), (Re + .045, .025), (Re, .025)], 'Aluminium', 128, closed=True); bolt_circle(c + w * (z + .025), w, Re + .024, 48, .007)
for k in range(28): z = .42 + k * .030; slab(rect(.88, .88, r=.02), c + w * z, X, Y, .012, 'Alodine', holes=[rect(.80, .80)], b=.001); grid(flat(c + w * (z + .001), X, Y, .80, .80, 2, 2), 'Copper' if k % 2 else 'Gold plate'); grid(flat(c + w * (z - .001), Y, X, .80, .80, 2, 2), 'Copper')
for k in range(5): slab(rect(.86, .86, r=.02), c + w * (1.30 + k * .055), X, Y, .014, 'Alodine', holes=[rect(.78, .78)], b=.001); grid(flat(c + w * (1.301 + k * .055), X, Y, .78, .78, 2, 2), 'Copper')
for x in (-1, 1): [strut(c + np.array([x * .47, y * .47, .05]), c + np.array([x * .47, y * .47, 1.60]), .022, 'Titanium') for y in (-1, 1)]
for i in range(4): [bx(c + np.array([(i - 1.5) * .20, (j - 1.5) * .20, 1.62]), (.19, .19, .025), 'Scintillator violet', None, .003) for j in range(4)]
for i in range(6):
    for j in range(6): bx(c + np.array([(i - 2.5) * .128, (j - 2.5) * .128, .13]), (.124, .124, .20), 'Scintillator', None, .004); lt(c + np.array([(i - 2.5) * .128, (j - 2.5) * .128, .02]), -w, [(.045, 0), (.045, .12), (.05, .125), (.05, .16), (0, .16)], 'Black anodised', 20)       # sodium iodide calorimeter
bx(c + w * .30, (.86, .86, .03), 'Aluminium'); lt(c + w * .06, w, [(.62, 0), (.70, 0), (.70, .06), (.62, .06)], 'Aluminium', 80, closed=True); tb([c + (.70, .2, .3), c + (.76, .3, .8), c + (.72, .3, 1.3), c + (.50, .1, 1.5)], .014, 'Steel', 12, 10); tank(c + np.array([-.62, .30, .55]), .12, .16, strap='Alodine'); wires([c + (-.5, -.3, .4), c + (-.66, -.38, .7), c + (-.60, -.35, 1.2)], .016, 7)
# --- COMPTEL: two detector planes 1.5 m apart
part('COMPTEL', ex=(0, 0, 2.9)); c = np.array([0, 0, 1.18]); Rc = .85
for z, h, fl in ((.05, .42, 0), (1.62, .46, 1)):
    for nd, exx, A0, A1 in (('COMPTEL', (0, 0, 2.9), -60, 200), (f'COMPTEL_Cover_{fl + 1}', (0, -1.7, 2.9), 200.3, 299.7)): part('COMPTEL', nd, exx); K = dict(a0=deg(A0), a1=deg(A1)); lt(c + w * z, w, [(Rc, 0), (Rc, h)], 'Silver Teflon', 128, **K); lt(c + w * z, w, [(Rc - .015, 0), (Rc - .015, h)], 'Black paint', 128, flip=True, **K); (grid(np.array([[c + polar(r, a, 2.10 + .02 * math.cos(r * 1.8)) for a in np.linspace(deg(A0), deg(A1), 60)] for r in np.linspace(.02, Rc, 24)]), 'Silver Teflon') if fl else None)
    part('COMPTEL'); [(lt(c + w * (z + q), w, [(Rc - .02, -.02), (Rc + .035, -.02), (Rc + .035, .02), (Rc - .02, .02)], 'Aluminium', 128, closed=True), bolt_circle(c + w * (z + q + .02), w, Rc + .015, 54, .006)) for q in (0, h)]
for k in range(8): a = k * pi / 4; strut(c + polar(.80, a, .50), c + polar(.80, a + (pi / 4 if k % 2 else -pi / 4) * 0, 1.60), .032, 'CFRP'); strut(c + polar(.80, a, .52), c + polar(.80, a + pi / 4, 1.58), .018, 'CFRP')
for (x, y) in [(0, 0)] + [(.52 * math.cos(a), .52 * math.sin(a)) for a in np.linspace(0, 2 * pi, 6, endpoint=False)]: p = c + np.array([x, y, 1.72]); lt(p, w, [(0, 0), (.14, 0), (.14, .085), (0, .085)], 'Scintillator', 48); lt(p - w * .005, w, [(.145, 0), (.155, 0), (.155, .10), (.145, .10)], 'Titanium', 48, closed=True); [lt(p + polar(.155, a, .045), polar(1, a), [(.030, 0), (.030, .07), (.036, .075), (.036, .10), (0, .10)], 'Black anodised', 20) for a in np.linspace(0, 2 * pi, 8, endpoint=False)]
for (x, y) in [(0, 0)] + [(.30 * math.cos(a), .30 * math.sin(a)) for a in np.linspace(.3, 2 * pi + .3, 5, endpoint=False)] + [(.60 * math.cos(a), .60 * math.sin(a)) for a in np.linspace(0, 2 * pi, 8, endpoint=False)]: p = c + np.array([x, y, .26]); lt(p, w, [(0, 0), (.125, 0), (.125, .075), (0, .075)], 'Scintillator violet', 48); lt(p - w * .005, w, [(.128, 0), (.137, 0), (.137, .088), (.128, .088)], 'Titanium', 48, closed=True); [lt(p + polar(.075, a, -.005), -w, [(.028, 0), (.028, .08), (.034, .085), (.034, .12), (0, .12)], 'Black anodised', 18) for a in np.linspace(0, 2 * pi, 7, endpoint=False)]
slab(circle(.82, 96), c + w * 1.68, X, Y, .025, 'Honeycomb', b=.002); slab(circle(.82, 96), c + w * .22, X, Y, .025, 'Honeycomb', b=.002); slab(circle(Rc + .01, 96), c + w * 2.10, X, Y, .012, 'Black paint') if False else None
[ebox(c + polar(.98, a, .75), (.30, .22, .34), m, rotz(a - pi / 2), 3) for a, m in ((deg(225), 'Box black'), (deg(258), 'Box alodine'), (deg(290), 'Box grey'))]; wires([c + polar(.86, deg(230), 1.7), c + polar(.95, deg(235), 1.3), c + polar(.92, deg(230), .95)], .016, 7)
# --- OSSE: four collimated phoswich detectors on tilting frames
part('OSSE', ex=(-1.0, 0, 2.9)); c = np.array([-2.45, 0, 1.18])
for y in (-1, 1): bx(c + np.array([0, y * .84, .62]), (1.55, .07, 1.05), 'Alodine', None, .008); [bx(c + np.array([(k - 3) * .24, y * .885, .62]), (.03, .03, 1.0), 'Alodine', None, .003) for k in range(7)]; bolt_rect(c + np.array([0, y * .876, .62]), X * -y, w, 1.48, .98, 14, 10, .007) if y else None
for x in (-1, 1): bx(c + np.array([x * .74, 0, .25]), (.07, 1.62, .32), 'Alodine', None, .008)
for i in range(2):
    for j in range(2):
        p = c + np.array([(i - .5) * .74, (j - .5) * .80, .72]); d = unit((math.sin(deg((-1) ** i * 7 + 4 * j)), 0, math.cos(deg((-1) ** i * 7 + 4 * j)))); lt(p, d, [(0, -.58), (.22, -.58), (.25, -.55), (.25, -.18), (.285, -.15), (.285, .46), (.27, .48), (.245, .48)], 'Silver Teflon', 64); [lt(p, d, [(r, z - .015), (r + .02, z - .015), (r + .02, z + .015), (r, z + .015)], 'Aluminium', 64, closed=True) for r, z in ((.25, -.45), (.25, -.20), (.285, -.05), (.285, .20), (.285, .44))]; bolt_circle(p + d * .455, d, .295, 24, .005)
        B = basis(d); hx = .052; cells = [(a_ * hx * 1.5, (b_ + a_ / 2) * hx * 1.732) for a_ in range(-4, 5) for b_ in range(-6, 7) if math.hypot(a_ * hx * 1.5, (b_ + a_ / 2) * hx * 1.732) < .205]; slab(circle(.245, 60), p + d * .40, B[:, 0], B[:, 1], .14, 'Titanium', holes=[ngon(hx * .92 * .87, 6, pi / 6 * 0) and [(x + q * .92, y + r_ * .92) for q, r_ in ngon(hx * .866, 6, 0)] for x, y in cells])      # tungsten slat collimator
        lt(p + d * .30, d, [(.24, 0), (0, .002)], 'Scintillator', 48); cy(p - B[:, 1] * .30, p - B[:, 1] * .42, .07, 'Titanium', 32); cy(p + B[:, 1] * .30, p + B[:, 1] * .42, .07, 'Black anodised', 32); [lt(p - d * .58 + B @ polar(.12, k * 2 * pi / 7), -d, [(.045, 0), (.045, .10), (.03, .11), (0, .11)], 'Black anodised', 20) for k in range(7)]; wires([p - d * .66, p - d * .74 + X * .1, p - d * .62 + X * .30], .012, 6)
# --- BATSE: a detector on every corner
for i in range(8):
    sx, sy, sz = (1 if i & 1 else -1), (1 if i & 2 else -1), (1 if i & 4 else -1); d = unit((sx, sy, sz * .9)); part('BATSE', f'BATSE_Module_{i + 1}', (sx * 1.25, sy * .95, sz * .75 - .1)); p = np.array([sx * (L / 2 + .16), sy * (W / 2 + .06), .575 + sz * .52]); lt(p, d, [(.255, 0), (.262, .004), (.262, .030), (.255, .034), (0, .034)], 'Scintillator', 72); lt(p, d, [(.264, -.03), (.285, -.03), (.285, .040), (.264, .040)], 'Aluminium', 72, closed=True); bolt_circle(p + d * .04, d, .275, 24, .004); lt(p, d, [(.10, -.30), (.13, -.30), (.262, -.03), (.25, -.01), (.09, -.26)], 'White paint', 72, closed=True); lt(p - d * .29, -d, [(.13, 0), (.13, .16), (.10, .18), (0, .18)], 'Black anodised', 40)
    B = basis(d); q = p + B[:, 0] * .36 - d * .06; lt(q, d, [(0, 0), (.066, 0), (.066, .075), (0, .075)], 'Scintillator violet', 36); lt(q, d, [(.068, -.005), (.076, -.005), (.076, .06), (.068, .06)], 'Titanium', 36, closed=True); lt(q, -d, [(.06, 0), (.06, .15), (.045, .16), (0, .16)], 'Black anodised', 28); bx(q - B[:, 0] * .08 - d * .08, (.05, .05, .14), 'Alodine', B); [strut(p - d * .33 + B @ polar(.11, k * 2.1), np.array([sx * (L / 2 - .02), sy * (W / 2 - .10), .575 + sz * .45]) + B @ polar(.10, k * 2.1) * .6, .020, 'Titanium') for k in range(3)]; wires([p - d * .45, p - d * .56 + (0, 0, -.05 * sz), np.array([sx * (L / 2 - .1), sy * (W / 2 - .2), .575 + sz * .3])], .012, 6)
# --- inside of the platform
def at(card, node, ex): part(card, node, ex)
for i, (x, y) in enumerate(((-1.35, .78), (-1.35, -.78), (1.25, .78), (1.25, -.78))): part('Reaction_Wheels', f'Reaction_Wheel_{i + 1}', (0, (1 if y > 0 else -1) * 1.35, -.95)); wheel((x, y, .60), unit((.45 if x > 0 else -.45, .55 if y > 0 else -.55, .7)), .30)
part('Computer_and_Power', 'Flight_Computer', (0, .85, -.95)); computer((-.45, .80, .55), (.62, .42, .46), rotz(pi), 9); part('Computer_and_Power', 'Power_Unit', (0, -.85, -.95)); power_unit((-.45, -.80, .52), (.62, .42, .42), None); part('Computer_and_Power', 'Battery_Pack', (.0, 1.35, -.95)); battery((.42, .80, .50), (.66, .44, .36), rotz(pi), 10, 6); part('Computer_and_Power', 'Battery_Pack_2', (.0, -1.35, -.95)); battery((.42, -.80, .50), (.66, .44, .36), None, 10, 6)
for i, y in enumerate((-1, 1)): part('Star_Trackers', f'Star_Tracker_{i + 1}', (.35, y * 1.1, .95)); tracker((1.22, y * .95, 1.32), unit((.10, y * .45, .9)), .50, .11)
part('Propellant_Tanks', ex=(0, 0, -2.35))
for x in (-1, 1):
    for y in (-1, 1): p = np.array([x * 1.0, y * .62, .10]); tank(p, .46, .34, strap='Alodine'); [strut(p + np.array([sx * .33, sy * .33, .1]), p + np.array([sx * .44, sy * .44, .60]), .018, 'Titanium') for sx in (-1, 1) for sy in (-1, 1)]
    tb([(x * 1.0, .62, -.55), (x * .9, .4, -.62), (x * .9, -.4, -.62), (x * 1.0, -.62, -.55)], .012, 'Steel', 10, 8); tb([(x * .9, 0, -.62), (x * .3, 0, -.60), (0, 0, -.52)], .012, 'Steel', 10, 8)
bx((0, 0, -.50), (.34, .30, .14), 'Alodine'); [cy(((k - 1.5) * .07, .10, -.57), ((k - 1.5) * .07, .10, -.66), .022, 'Steel', 18) for k in range(4)]
for x in (-1, 1): [nozzle((x * 3.3, y * .9, -.05), (x * .25, y * .15, -1), .34) for y in (-1, 1)]; part('Propellant_Tanks'); 
# --- accordion arrays and antenna boom
for s, nm in ((1, 'North'), (-1, 'South')):
    part('Solar_Arrays', f'Solar_Array_{nm}', (0, s * 2.7, 0)); u = Y * s; n = unit((.42, 0, .91)); v = np.cross(n, u); zc = .55; y0 = 2.35; q0 = np.array([.55, 0, zc]); D = 1.24
    for k in range(6): tl = deg(2.2) * (-1) ** k; uu = u * math.cos(tl) + n * math.sin(tl); nn = np.cross(uu, v); nn = nn if nn @ n > 0 else -nn; panel(q0 + u * (y0 + D / 2 + k * D), uu, np.cross(nn, uu), D * .985, 3.1, 'Silicon cells', 'Aluminium', .024); [hinge(q0 + u * (y0 + k * D) + v * x * 1.05 + n * (.05 if k % 2 else -.05), v, n, .16) for x in (-1, 0, 1)]
    for x in (-1, 1): strut(q0 + u * (y0 - .02) + v * x * 1.45 - n * .10, q0 + u * (y0 + 6 * D) + v * x * 1.45 - n * .10, .030, 'Aluminium')
    a = q0 + u * (W / 2 + .03); lt(a, u, [(0, 0), (.24, 0), (.24, .08), (.16, .12), (.16, .36), (.10, .40), (0, .40)], 'Alodine', 48); bolt_circle(a + u * .08, u, .20, 16, .008); [strut(a + u * .38, q0 + u * (y0 - .02) + v * x * 1.40, .045, 'Aluminium') for x in (-1, 1)]; strut(q0 + u * (y0 - .05) - v * 1.5, q0 + u * (y0 - .05) + v * 1.5, .040, 'Aluminium'); wires([a + u * .3 + n * .15, a + u * .7 + n * .2, q0 + u * (y0 + .1) - n * .06], .020, 7)
part('High_Gain_Antenna', ex=(0, 0, -3.0)); a = np.array([-1.9, 0, -.05]); lt(a, -w, [(0, 0), (.16, 0), (.16, .06), (.10, .10), (.10, .22), (0, .22)], 'Alodine', 40); e = np.array([-3.1, 0, -2.75]); strut(a - w * .2, e, .055, 'CFRP', 'Titanium', 24); [strut(a + (y * 0 - .35, y * .5, .02), a + (e - a) * .35, .022, 'CFRP') for y in (-1, 1)]; cy(e - Y * .16, e + Y * .16, .10, 'Black anodised', 40); dish(e - w * .20, unit((-.25, 0, -1)), 1.52, .36, 'White paint', 'CFRP', 16); t = np.linspace(.08, .95, 10); tb([a + (e - a) * x + np.array([0, .06, 0]) for x in t], .012, 'Copper', 8)
save(size_of('cgro') * .62)
