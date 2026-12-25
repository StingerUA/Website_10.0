"""Spitzer (2003-2020). 85 cm beryllium telescope cooled by 360 l of superfluid helium, solar shield, octagonal bus. 4.45 m tall."""
from hdkit import *
def equip(i, n, u, w, c, W, h):
    R = np.stack([u, w, n], 1)
    if i % 2: ebox(c + n * .07 + w * .05, (W * .55, h * .5, .10), ('Box black', 'Box white', 'Box alodine', 'Box grey')[i // 2], R, 3); wires([c + n * .05 - w * h * .22, c + n * .04 - w * h * .33 + u * .06, c + n * .03 - w * h * .42 + u * .15], .008, 5)
    if i in (2, 6): [nozzle(c + n * .03 + u * k * W * .3 - w * h * .3, n * .8 + u * k * .5, .09) for k in (-1, 1)]
bus('Spacecraft_Bus', 8, .88, 0, .72, .72, -.55, pi / 8, ('Silver MLI', 'OSR radiator'), equip=equip, hole=.24, deck_ex=(.20, -.25), deck_mats=('Silver MLI', 'Honeycomb'))
avionics(.03, .84, wheel_r=.13, ex=.60, ez=-.55, phase=pi / 4, trk=[((-.55, .62, .88), (-.55, .62, .62)), ((-.55, -.62, .88), (-.55, -.62, .62))], trk_ex=.55)
part('Star_Trackers', 'Star_Tracker_1'); 
part('Spacecraft_Bus', 'Spacecraft_Bus_deck_bottom'); lt((0, 0, -.015), (0, 0, -1), [(.62, 0), (.74, 0), (.74, .02), (.68, .035), (.66, .08), (.62, .08)], 'Aluminium', 128, closed=True); bolt_circle((0, 0, -.035), (0, 0, -1), .715, 48, .004)
tank((.30, .0, .30), .17, 0, strap='Alodine'); 
part('High_Gain_Antenna', ex=(0, 0, -1.55)); dish((0, 0, -.16), (0, 0, -1), 1.45, .34, 'White paint', 'CFRP', 16); [strut(polar(.30, k * pi / 3, -.18), polar(.52, k * pi / 3 + .35, -.02), .014, 'CFRP') for k in range(6)]
for x in (-1, 1): lt((x * .62, .45, -.02), (0, 0, -1), [(.045, 0), (.045, .06), (.03, .08), (.03, .16), (0, .165)], 'White paint', 28)
# --- struts that keep the warm bus away from the cold telescope
part('Helium_Tank', ex=(0, 0, .22))
zt = 1.42; tank((0, 0, zt), .40, .10, mat='Aluminium', strap='Titanium')
lt((0, 0, zt), (0, 0, 1), [(.44, -.42), (.47, -.40), (.47, .40), (.44, .42)], 'Aluminium', 96, a0=deg(-60), a1=deg(200), closed=True)                    # vapour-cooled shield, cut open
for z in np.linspace(-.36, .36, 9): a = np.linspace(deg(-58), deg(198), 80); tb(np.stack([.478 * np.cos(a), .478 * np.sin(a), 0 * a + zt + z], 1), .006, 'Copper', 8)
for k in range(6): a = k * pi / 3; [strut(polar(.41, a, zt - .1), polar(.60, a + s * .3, .82), .012, 'White paint', 'Titanium') for s in (-1, 1)]
tb([(0, 0, zt + .46), (.05, .02, zt + .56), (.20, .08, zt + .58), (.42, .15, zt + .45), (.50, .18, zt + .1), (.52, .19, zt - .3)], .012, 'Steel', 12, 10); lt((.42, .15, zt + .45), (0, 0, 1), [(0, -.03), (.03, -.03), (.03, .03), (.018, .04), (.018, .07), (0, .07)], 'Alodine', 24); lt((-.12, 0, zt + .46), (0, 0, 1), [(.03, 0), (.03, .05), (.045, .05), (.045, .06), (0, .06)], 'Steel', 24)
wires([(-.1, -.1, zt + .46), (-.3, -.2, zt + .5), (-.49, -.3, zt + .2), (-.50, -.3, zt - .35)], .009, 6)
# --- instrument chamber: base plate with the three cold boxes under an opened dome
zi = 2.02
part('IRAC', ex=(1.15, .60, .55)); slab(circle(.44, 72), (0, 0, zi - .03), (1, 0, 0), (0, 1, 0), .02, 'Gold plate') if False else None
def coldbox(c, a, s, dets, card):
    R = rotz(a); P = lambda x, y, z: np.array(c) + R @ np.array([x, y, z]); w, d, h = s; bx(c, s, 'Black anodised', R, .008); bx(P(0, 0, h / 2 + .004), (w * .9, d * .9, .008), 'Gold plate', R); bolt_rect(P(0, 0, h / 2 + .008), R[:, 0], R[:, 1], w * .82, d * .82, 6, 4, .0024)
    for k in range(6): bx(P((k / 5 - .5) * w * .8, d / 2 + .004, 0), (.005, .008, h * .85), 'Black anodised', R)
    for i, (x, z, m) in enumerate(dets): lt(P(x, -d / 2, z), -R[:, 1], [(.038, 0), (.038, .02), (.028, .024), (.028, .05), (.022, .054), (0, .054)], 'Gold plate', 32); mosaic(P(x, -d / 2 - .058, z), R[:, 0], np.array([0, 0, 1.]) * 1., 1, 1, .026, .026, 0, m, 'Copper', .006, False); tb([P(x + .03, -d / 2 - .03, z), P(x + .07, -d / 2 - .02, z - .06), P(x + .05, 0, -h / 2 - .02)], .005, 'Copper', 8, 8)
    wires([P(w * .3, d / 2 + .01, h * .2), P(w * .45, d / 2 + .06, -h * .2), P(w * .3, d * .3, -h * .7)], .006, 4)
coldbox((.20, .13, zi + .08), deg(33) + pi / 2, (.30, .20, .15), [(-.08, .035, 'IR detector'), (.0, .035, 'Detector red'), (-.08, -.035, 'IR detector'), (.0, -.035, 'Detector red')], 'IRAC')
part('IRS', ex=(-1.15, .60, .55)); coldbox((-.20, .13, zi + .08), deg(147) + pi / 2, (.28, .19, .15), [(-.07, 0, 'IR detector'), (.07, 0, 'Detector red')], 'IRS')
for k in range(3): lt((-.26 + k * .06, .06, zi + .165), (0, 0, 1), [(.018, 0), (.018, .03), (.012, .035), (0, .035)], 'Gold plate', 20)
part('MIPS', ex=(0, -1.25, .55)); coldbox((0, -.23, zi + .08), pi, (.34, .19, .15), [(-.10, 0, 'Detector red'), (.0, 0, 'IR detector'), (.10, 0, 'Detector red')], 'MIPS'); cy((.05, -.23, zi + .165), (.05, -.23, zi + .20), .05, 'Steel', 32); cy((.05, -.23, zi + .20), (.05, -.23, zi + .215), .02, 'Copper', 20)
part('Helium_Tank', 'Helium_Tank'); slab(circle(.44, 96), (0, 0, zi - .02), (1, 0, 0), (0, 1, 0), .025, 'Aluminium', b=.003); bolt_circle((0, 0, zi - .007), (0, 0, 1), .415, 40, .003); [strut(polar(.36, k * pi / 3 + .2, zi - .035), polar(.36, k * pi / 3 + .5, zt + .22), .011, 'Titanium') for k in range(6)]
# --- telescope
zm = 2.42
part('Primary_Mirror', ex=(0, 0, 1.55)); ribbed_mirror((0, 0, zm), (0, 0, 1), .425, .055, 2.04, .07, 'Mirror', 'Beryllium', .085, web=.004); lt((0, 0, zm - .11), (0, 0, 1), [(.07, 0), (.44, 0), (.44, .018), (.07, .018)], 'Beryllium', 96, closed=True); bolt_circle((0, 0, zm - .092), (0, 0, 1), .425, 36, .0028)
for k in range(3): a = k * 2 * pi / 3; [strut(polar(.26, a, zm - .06), polar(.30, a + s * .2, zm - .095), .008, 'Titanium', 'Titanium', 10, False) for s in (-1, 1)]
lt((0, 0, zm), (0, 0, 1), [(.055, -.01), (.050, .10), (.040, .30), (.037, .30), (.047, .10), (.052, -.01)], 'Black anodised', 64, closed=True)
for k in range(8): lt((0, 0, zm + .04 + k * .03), (0, 0, 1), [(.044, 0), (.036, .001), (.044, .002)], 'Black anodised', 48)
part('Secondary_Mirror', ex=(0, 0, 2.35)); zs = zm + .86; lt((0, 0, zs), (0, 0, -1), [(.06, 0), (.045, .003), (.03, .006), (.015, .0075), (0, .008)][::-1], 'Mirror', 48); lt((0, 0, zs), (0, 0, 1), [(.062, -.004), (.062, .03), (.05, .045), (.05, .085), (.035, .10), (0, .10)], 'Beryllium', 48); bolt_circle((0, 0, zs + .045), (0, 0, 1), .056, 9, .0022)
for k in range(6): a = k * pi / 3; cy(polar(.045, a, zs + .05), polar(.052, a + .4, zs + .11), .006, 'Steel', 12)
lt((0, 0, zs + .11), (0, 0, 1), [(.03, 0), (.075, 0), (.075, .012), (.03, .012)], 'Beryllium', 48, closed=True)
for k in range(3): a = k * 2 * pi / 3; q = polar(1, a); f = polar(1, a + pi / 2); P0, P1 = q * .43 + (0, 0, zm - .06), q * .43 + (0, 0, zs + .04); G = lambda A, B, w, h: grid(np.stack([np.stack([p + f * w + (0, 0, h), p - f * w + (0, 0, h), p - f * w - (0, 0, h), p + f * w - (0, 0, h)]) for p in np.linspace(A, B, 6)], 0), 'Beryllium', closev=True); G(q * .07 + np.array([0, 0, zs + .11]), q * .44 + np.array([0, 0, zs + .02]), .004, .022)
lt((0, 0, 0), (0, 0, 1), [(.432, zm - .11), (.445, zm - .11), (.445, zs + .06), (.432, zs + .06)], 'Beryllium', 96, closed=True) if False else None
for k in range(3): a = k * 2 * pi / 3; q = polar(1, a); f = polar(1, a + pi / 2); bx(q * .44 + np.array([0, 0, (zm + zs) / 2 - .02]), (.012, .05, zs - zm + .10), 'Beryllium', rotz(a), .003); bolt_at(np.array([q * .446 + f * s * .015 + np.array([0, 0, z]) for s in (-1, 1) for z in np.linspace(zm, zs, 8)]), q, .0024)
# --- outer shell: shining on the sunny side, black towards space
pr = [(.90, 1.02), (.90, 1.95), (.60, 2.35), (.60, 4.02)]
for i in range(4):
    a0 = -pi / 4 + i * pi / 2; sunny = i == 0
shell('Outer_Shell', pr, 'Silver Teflon', .95, .45, 4, -pi / 4, (2, 4), 'Black paint', rings=(1.25, 1.75, 2.6, 3.1, 3.6), vanes=[(z, .05) for z in np.arange(3.35, 3.98, .10)], amp=.005, size=.35)
lazy('Black paint')
for i in range(1, 4):                                         # the three sides away from the Sun are painted black
    L = BUF[f'Outer_Shell_{i + 1}']; L.setdefault('Black Kapton', []); lazy('Black Kapton'); t = np.array([TILE['Silver Teflon'] / TILE['Black Kapton']]); L['Black Kapton'] += [(v, f, uv * t) for v, f, uv in L.pop('Silver Teflon')]
# --- solar panel and shield
part('Solar_Shield', ex=(1.75, 0, .1)); u, w, n = np.array([0, 1., 0]), np.array([0, 0, 1.]), np.array([1., 0, 0])
panel((1.13, 0, 1.55), u, w, 1.30, 1.62, 'Solar cells', 'CFRP', .03); slab([(-.65, -.82), (.65, -.82), (.65, .20), (.50, .82), (-.50, .82), (-.65, .20)], (1.13, 0, 3.22), u, w, .03, 'White paint', side='Aluminium', back='Aluminium', b=.003); G = flat((1.148, 0, 3.05), u, w, 1.18, 1.1, 2, 2); grid(G, 'OSR radiator'); bolt_rect((1.146, 0, 2.94), u, w, 1.24, 1.0, 9, 8, .0035)
for s in (-1, 1):
    a = deg(33) * s; uu = np.array([-math.sin(a) * 1., math.cos(a), 0]); nn = polar(1, a); c = np.array([1.13, s * .67, 1.55]) + uu * s * .19; panel(c, uu, w, .34, 1.62, 'Solar cells', 'CFRP', .025, holes=2); slab(rect(.34, 1.3), np.array([1.13, s * .67, 3.05]) + uu * s * .19, uu, w, .02, 'Silver Teflon', side='Aluminium', b=.002)
for z in (.95, 1.55, 2.2, 2.9, 3.6):
    for y in (-1, 1): strut((1.10, y * .42, z), (.90 if z < 2 else .62, y * .24, z * .985 + .02), .016, 'CFRP')
blanket(np.flip(flat((1.105, 0, 2.3), u, w, 1.22, 3.1, 60, 120), 0), 'Silver MLI', .010, .2)
save(size_of('spitzer'))
