"""Euclid (2023). 1.2 m silicon-carbide telescope, 600-megapixel VIS camera, NISP infrared instrument, sunshield with solar cells. 4.7 m tall."""
from hdkit import *
def equip(i, n, u, w, c, W, h):
    R = np.stack([u, w, n], 1)
    if i % 2 and i != 1: slab(rect(W * .75, h * .7, r=.02), c + n * .03, u, w, .012, 'White paint', back='Aluminium', b=.002); bolt_rect(c + n * .037, u, w, W * .70, h * .64, 6, 6, .003)
    if i in (2, 6): [nozzle(c + n * .03 + u * k * W * .33 - w * h * .33, n * .8 + u * k * .5 - w * .2, .11) for k in (-1, 1)]
    if i == 3: bx(c + n * .05 - w * h * .28, (.24, .10, .04), 'Black anodised', R); [dsub(c + n * .07 - w * h * .28 + u * (k - 1) * .07, n, w, .05) for k in range(3)]
bus('Service_Module', 8, 1.18, 0, .95, .95, -.75, pi / 8, ('Gold MLI', 'Silver MLI'), equip=equip, hole=.42, deck_ex=(.28, -.30), deck_mats=('Silver MLI', 'Honeycomb'))
part('Service_Module', 'Service_Module_deck_bottom'); lt((0, 0, -.015), (0, 0, -1), [(.82, 0), (.95, 0), (.95, .02), (.88, .04), (.86, .10), (.82, .10)], 'Aluminium', 128, closed=True); bolt_circle((0, 0, -.035), (0, 0, -1), .92, 60, .0045)
shell_in = [(.42, -.42)]; part('Service_Module', 'Service_Module_deck_top'); lt((0, 0, 0), (0, 0, 1), [(.40, .05), (.42, .05), (.42, .93), (.40, .93)], 'CFRP', 96, closed=True)
avionics(.03, 1.12, wheel_r=.15, ex=.85, ez=-.75, phase=pi / 4, trk=[((-.95, .62, 1.14), (-.45, .55, .70)), ((-.95, -.62, 1.14), (-.45, -.55, .70))], trk_ex=.80)
part('Cold_Gas_Tank', ex=(0, 0, -1.75))
for k in range(4): a = k * pi / 2 + pi / 4; tank(polar(.20, a, .32), .135, .28, strap='Alodine', wrap='CFRP'); tb([polar(.20, a, .08), polar(.14, a, .02), polar(.02, a, .0)], .005, 'Steel', 8, 8)
lt((0, 0, .02), (0, 0, -1), [(0, 0), (.05, 0), (.05, .05), (.03, .06), (.03, .11), (0, .11)], 'Steel', 28); tank((0, 0, .72), .16, 0, strap='Alodine')
# --- optical bench of silicon carbide: telescope above, instruments below
zb = 1.78
part('Primary_Mirror', ex=(0, 0, 1.05)); ribbed_mirror((0, 0, zb + .22), (0, 0, 1), .60, .10, 2.8, .10, 'Mirror', 'SiC', .11, web=.005)
for k in range(3): a = k * 2 * pi / 3 + .3; [strut(polar(.40, a, zb + .13), polar(.46, a + s * .22, zb + .03), .011, 'Titanium', 'Titanium', 12) for s in (-1, 1)]
lt((0, 0, zb + .22), (0, 0, 1), [(.10, -.02), (.095, .10), (.070, .42), (.066, .42), (.091, .10), (.096, -.02)], 'Black anodised', 72, closed=True)
H = [[(r1 * math.cos(a), r1 * math.sin(a)) for a in np.linspace(a0, a1, 7)] + [(r0 * math.cos(a), r0 * math.sin(a)) for a in np.linspace(a1, a0, 7)] for r0, r1, n in ((.16, .34, 6), (.38, .60, 9), (.64, .82, 12)) for k in range(n) for a0, a1 in ((k * 2 * pi / n + .05, (k + 1) * 2 * pi / n - .05),)]
part('Primary_Mirror', 'Optical_Bench', (0, 0, .62)); slab(circle(.88, 96), (0, 0, zb), (1, 0, 0), (0, 1, 0), .012, 'SiC', holes=[circle(.11, 40)]); slab(circle(.88, 96), (0, 0, zb - .045), (1, 0, 0), (0, 1, 0), .09, 'SiC', holes=H + [circle(.12, 40)]); bolt_circle((0, 0, zb + .006), (0, 0, 1), .85, 48, .0035)
for k in range(6): a = k * pi / 3; [strut(polar(.80, a, zb - .10), polar(.98, a + s * .26, 1.0), .020, 'CFRP') for s in (-1, 1)]
part('Secondary_Mirror', ex=(0, 0, 2.05)); zs = zb + 1.72; zt = secondary((0, 0, zs), .175, 1.2)
for k in range(3): a = k * 2 * pi / 3 + .9; q = polar(1, a); lineup(q * .20 + np.array([0, 0, zs + .16]), q * .66 + np.array([0, 0, zs - .12]), .010, .07, 'SiC'); strut(q * .67 + np.array([0, 0, zs - .12]), q * .71 + np.array([0, 0, zb + .02]), .020, 'SiC', 'Titanium'); bx(q * .71 + np.array([0, 0, zb + .015]), (.10, .12, .02), 'Titanium', rotz(a))
# --- VIS: 36 CCDs, shutter, read-out electronics
part('VIS', ex=(1.05, .95, .30)); c = np.array([.40, .34, 1.45]); u, w = unit((-.65, .76, 0)), np.array([0, 0, 1.]); n = np.cross(u, w); R = np.stack([u, w, n], 1)
mosaic(c + n * .13, u, w, 6, 6, .050, .052, .0045, 'CCD', 'SiC', .035); 
for k in range(6): bx(c - n * (.03) + u * (k - 2.5) * .056, (.044, .30, .15), 'Box alodine' if k % 2 else 'Box black', R); [dsub(c - n * .105 + u * (k - 2.5) * .056 + w * (j - 1) * .10, -n, w, .035, cable=1) for j in range(3)]
for y in (-1, 1): bx(c + w * y * .19 + n * .02, (.42, .014, .30), 'SiC', R)
for x in (-1, 1): bx(c + u * x * .205 + n * .02, (.014, .38, .30), 'SiC', R); wires([c + u * x * .15 - n * .12, c + u * x * .22 - n * .20, c + u * x * .30 - n * .15 - w * .2], .010, 7)
part('NISP', ex=(-1.15, -.85, .30)); c = np.array([-.40, -.30, 1.44]); u, w = unit((.60, -.80, 0)), np.array([0, 0, 1.]); n = -np.cross(u, w); n = unit(np.cross(u, w)); R = np.stack([u, w, n], 1)
bx(c - w * .19, (.62, .03, .34), 'SiC', R); mosaic(c + n * .16 + u * .16, u, w, 4, 4, .040, .040, .004, 'IR detector', 'SiC', .03); bx(c + u * .16 + n * .05, (.24, .26, .10), 'Black anodised', R)
for k, x in enumerate((-.06, -.19)):                         # filter and grism wheels
    p = c + u * x; lt(p, u, [(.05, -.012), (.15, -.012), (.15, .012), (.05, .012)], 'Titanium', 64, closed=True)
    for j in range(5): q = basis(u) @ polar(.10, j * 2 * pi / 5); lt(p + q + u * .013, u, [(.040, 0), (.040, .004), (0, .004)], ('Amber glass', 'Blue glass', 'Glass')[(j + k) % 3], 28)
    cy(p - u * .035, p + u * .035, .045, 'Black anodised', 32)
for k, r in enumerate((.075, .065, .055, .06)): lt(c - u * (.24 + k * .035), u, [(0, 0), (r, 0), (r + .008, .006), (r + .008, .016), (r, .020), (0, .024)], 'Blue glass' if k % 2 else 'Black anodised', 40)
for x in (-1, 1): [strut(c + u * x * .25 - w * .175 + n * y * .12, c + u * x * .30 + w * .22 + n * y * .13, .008, 'Titanium') for y in (-1, 1)]
wires([c + n * .2 + u * .2, c + n * .28 + u * .3, c + n * .2 + u * .38 - w * .2], .010, 6)
for i, (p, a) in enumerate((((.45, -.35, 1.60), .7), ((-.42, .40, 1.60), 2.4), ((.05, .55, 1.58), 1.2))): part('Primary_Mirror', 'Optical_Bench'); d = unit((-p[0], -p[1], .25)); lt(p, d, [(0, .004), (.10, .004), (.10, 0)][::1], 'Mirror', 40, flip=True); lt(p, d, [(0, -.03), (.09, -.03), (.105, -.01), (.105, .002), (.10, .004)], 'SiC', 40); strut(np.array(p) - d * .03, np.array(p) + (0, 0, .13), .012, 'Titanium')       # folding mirrors
# --- baffle around the telescope
shell('Baffle', [(.93, 1.32), (.93, 1.95), (.82, 2.15), (.80, 4.10)], 'Black Kapton', 1.10, .55, 4, 0, (2, 4), 'Black paint', rings=(1.6, 2.4, 3.0, 3.6), vanes=[(z, .07) for z in np.arange(2.45, 4.05, .16)], amp=.012)
part('Baffle', 'Baffle_1'); 
for i in range(4): part('Baffle', f'Baffle_{i + 1}'); a0 = i * pi / 2; [blanket(around([(.835, 3.55), (.835, 4.08)], a0 + j * pi / 4 + .01, a0 + (j + 1) * pi / 4 - .01, 40, 40), 'Silver MLI', .010, .18) for j in range(2)]
# --- sunshield wall with three solar panels
part('Sunshield_Solar', ex=(2.0, 0, .15)); w = np.array([0, 0, 1.])
for k in (-1, 0, 1):
    a = deg(27) * k; n = polar(1, a); u = polar(1, a + pi / 2); W = 1.05 if k == 0 else .98; c0 = np.array([1.45, 0, 0]) + (0 if k == 0 else 1) * (np.array([0, k * .525, 0]) + u * k * W / 2) if k else np.array([1.45, 0, 0]); panel(c0 + w * 1.55, u, w, W * .97, 2.30, 'Solar cells', 'CFRP', .03); slab(rect(W * .97, 1.85), c0 + w * 3.68, u, w, .03, 'Honeycomb', side='CFRP', back='CFRP', b=.003); G = flat(c0 + w * 3.68 + n * .0165, u, w, W * .93, 1.79, 2, 2); grid(G, 'OSR radiator'); bolt_rect(c0 + w * 3.68 + n * .016, u, w, W * .95, 1.82, 8, 13, .0035)
    blanket(np.flip(flat(c0 + w * 2.5 - n * .055, u, w, W * .95, 4.1, 50, 150), 0), 'Black Kapton', .010, .2)
for y in (-1, 1):
    for z0, z1, x1 in ((.55, .30, 1.20), (1.55, .9, 1.16), (2.6, 1.0, 1.1), (3.6, 2.2, 1.12), (4.3, 3.0, 1.12)): strut((1.40, y * .42, z0), (x1, y * .30, z1), .022, 'CFRP')
part('High_Gain_Antenna', ex=(-1.45, 0, -.75)); dish((-1.62, 0, .30), unit((-1, 0, -.35)), .72, .36, 'White paint', 'CFRP', 12); g = np.array([-1.50, 0, .36]); cy(g + (0, -.10, 0), g + (0, .10, 0), .055, 'Black anodised', 32); cy(g + (.06, 0, -.05), g + (.06, 0, .12), .05, 'Alodine', 32); [strut(g + (.08, y * .05, .05), (-1.20, y * .24, .36 + z * .22), .014, 'CFRP') for y in (-1, 1) for z in (-1, 1)]; wires([g + (.02, .08, .05), g + (.14, .12, .10), (-1.19, .10, .55)], .008, 5)
save(size_of('euclid'))
