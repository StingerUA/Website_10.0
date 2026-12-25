"""ExoMars Trace Gas Orbiter (2016): 3.2 x 2 x 2 m body, 17.5 m wings along X, 2.2 m dish on top, main engine at the front (-Y)."""
from satkit import *
G = lambda x, y, z: (x * 17.5, -z * 17.5, y * 17.5); W, D, H = 2.0, 3.0, 2.0; X1, Y1 = W / 2, D / 2
part('Spacecraft_Body', 'Body_Core'); 
def core(): tube(.02, D - .06, .60, a0=deg(20), a1=deg(340), ribs=6)
placed(core, (0, -Y1 + .02, H / 2), ey_, ex_)
for x in (-1, 1):
    for z in (0, 1): c = A3(x * (X1 - .04), 0, .04 if z == 0 else H - .04); tb([c - ey_ * (Y1 - .02), c + ey_ * (Y1 - .02)], .020, 'CFRP', 14); [bx(c + ey_ * y, (.06, .05, .06), 'Alodine', None, .003) for y in np.linspace(-Y1 + .05, Y1 - .05, 7)]
for y in (-.75, .75): slab(rect(W - .10, H - .10), (0, y, H / 2), ex_, ez_, .026, 'Honeycomb', holes=[circle(.62, 72)], b=.002); bolt_rect((0, y - .013, H / 2), ex_, ez_, W * .92, H * .90, 10, 10, .0034)
wires([(.70, -Y1 + .1, .3), (.74, -.5, .34), (.72, .5, .32), (.70, Y1 - .1, .4)], .015, 9); wires([(-.70, -Y1 + .1, 1.6), (-.74, -.4, 1.62), (-.72, .5, 1.6), (-.70, Y1 - .1, 1.5)], .015, 9)
def side(nm, n, c, w, h, e, up=ez_, skin='Beige MLI', **k): part('Spacecraft_Body', f'Body_Wall_{nm}', e); wall(c, n, w - .02, h - .02, skin, up, amp=.016, **k)
hdkit.LIB['Beige MLI'] = hdkit._foilmat((.70, .58, .36), 91, 1.1, (.24, .26), metal=.9)
for s, nm in ((1, 'Right'), (-1, 'Left')):
    side(nm, (s, 0, 0), A3(s * X1, 0, H / 2), D, H, (s * 1.6, 0, 0), pipes=4); n = ex_ * s; f = A3(s * (X1 + .036), 0, H / 2); u = np.cross(ez_, n); R = np.stack([u, ez_, n], 1)
    for y in (-.95, .95): bx(f + ey_ * y - ez_ * .15, (.80, 1.30, .012), 'Aluminium', R); grid(flat(f + ey_ * y - ez_ * .15 + n * .0072, u, ez_, .77, 1.27, 2, 2), 'White paint'); bolt_rect(f + ey_ * y - ez_ * .15 + n * .006, u, ez_, .785, 1.285, 8, 12, .003)
    [sun_sensor(f + ey_ * y + ez_ * .86 - n * .015, n) for y in (-1.3, 1.3)]
side('Base', (0, 0, -1), A3(0, 0, 0), W, D, (0, 0, -1.5), ey_); [patch_antenna((x, y, -.022), -ez_, .10, ey_) for x, y in ((.6, 1.1), (-.6, 1.1))]; adapter(-.02, .60)
side('Rear', (0, 1, 0), A3(0, Y1, H / 2), W, H, (0, 1.6, 0)); [dsub((-.5 + k * .1, Y1 + .02, .4), (0, 1, 0), ex_, .06) for k in range(6)]
side('Top', (0, 0, 1), A3(0, 0, H), W, D, (0, 0, 1.55), ey_, 'Black Kapton')
# --- main engine side
part('Main_Engine', ex=G(0, -.03, .17)); n = -ey_; c = A3(0, -Y1, H / 2); wall(c, n, W - .02, H - .02, 'Black Kapton', amp=.014); apogee(c + n * .10, n, .62); lt(c + n * .035, n, [(.16, 0), (.50, .0), (.56, .10), (.55, .11), (.48, .012), (.16, .012)], 'Gold MLI', 96, closed=True); [strut(c + n * .04 + A3(.46 * math.cos(a), 0, .46 * math.sin(a)), c + n * .22 + A3(.10 * math.cos(a), 0, .10 * math.sin(a)), .012, 'Titanium', 'Titanium', 14) for a in np.linspace(0, 2 * pi, 6, endpoint=False)]
for x in (-1, 1):
    for z in (-1, 1): p = c + n * .05 + A3(x * (X1 - .16), 0, z * (H / 2 - .16)); bx(p, (.22, .06, .18), 'Alodine'); [nozzle(p + n * .03 + A3(x * j * .05, 0, 0), unit(n + A3(x * .3 * (j + 1), 0, z * .2)), .12) for j in (-1, 1)]
tb([c + A3(.30, .06, 0), c + A3(.40, -.05, .2), c + A3(.7, -.05, .6), c + A3(X1 - .18, -.04, H / 2 - .2)], .006, 'Steel', 8, 8); tb([c + A3(-.30, .06, 0), c + A3(-.40, -.05, -.2), c + A3(-.7, -.05, -.6), c + A3(-X1 + .18, -.04, -H / 2 + .2)], .006, 'Steel', 8, 8)
# --- wings: 2 panels each, 17.5 m from tip to tip
for s, nm in ((1, 'Left'), (-1, 'Right')): part('Solar_Wings', f'Solar_Wing_{nm}', G(s * .14, 0, 0)); d = ex_ * s; n = unit(A3(0, -.55, .84)); wing((s * (X1 + .05), .10, H * .60), d, n, 3, 2.02, 1.95, .05, 'Navy cells', 'CFRP', .95, .42, .028)
# --- dish on its two-axis mechanism
part('High_Gain_Antenna', ex=G(0, .19, -.02)); b = A3(0, .55, H + .03); lt(b, ez_, [(0, 0), (.20, 0), (.20, .014), (.12, .03), (.10, .30), (0, .30)], 'White paint', 44); bolt_circle(b + ez_ * .014, ez_, .175, 12, .0036); t = b + ez_ * .38; cy(t - ex_ * .17, t + ex_ * .17, .075, 'Black anodised', 36); e = unit(A3(.10, -.28, .95)); bx(t + e * .09, (.22, .20, .18), 'Alodine', basis(e)); dish(t + e * .26, e, 2.2, .34, 'White paint', 'CFRP', 16, 'cassegrain'); rectube([t + A3(.08, .08, .10), t + A3(.16, .14, 0), b + A3(.16, .12, .15), b + A3(.20, .20, .01)], .030, .015, 'Copper', ex_); wires([t + A3(-.08, .08, .08), t + A3(-.16, .14, 0), b + A3(-.18, .15, .01)], .010, 6)
part('Low_Gain_Antennas', ex=G(0, .06, -.15)); [tc_horn((x, y, z), d, .055, .14, .30) for x, y, z, d in ((-.70, Y1 - .15, H + .02, (0, .3, 1)), (.70, Y1 - .15, H + .02, (0, .3, 1)))]; tc_horn((.0, Y1 + .02, H * .3), (0, 1, 0), .055, .14, .30); [helix((x, Y1 - .45, H + .02), (0, 0, 1), .030, .34, 5) for x in (-.35, .35)]
# --- instruments on the top deck
part('Instruments', ex=G(0, .08, .05)); zt = H + .02
c = A3(-.55, -.55, zt); bx(c + ez_ * .16, (.52, .66, .30), 'Black Kapton', None, .014); [lt(c + A3(x, -.33, .18), unit(A3(x * .4, -1, .25)), [(.055, -.02), (.055, .10), (.047, .10), (.045, .0), (0, .0)], 'Black anodised', 40) for x in (-.15, .0, .15)]; bx(c + A3(0, .10, .34), (.46, .36, .06), 'Aluminium'); [bx(c + A3(0, -.04 + k * .045, .39), (.44, .004, .05), 'Aluminium', None, .001) for k in range(7)]             # NOMAD
c = A3(.55, -.62, zt); bx(c + ez_ * .14, (.46, .50, .26), 'White paint', None, .012); [bx(c + A3(0, 0, .14 + z), (.48, .52, .008), 'Alodine') for z in (-.08, .06)]; [lt(c + A3(x, -.25, .15), unit(A3(0, -1, .15)), [(.045, -.02), (.045, .12), (.038, .12), (.036, .0), (0, .0)], 'Black anodised', 36) for x in (-.12, .02, .15)]; [cy(c + A3(.05 + k * .10, .05, .27), c + A3(.05 + k * .10, .05, .40), .038, 'Copper', 28) for k in (-1, 1)]     # ACS
c = A3(.60, .10, zt); lt(c, ez_, [(0, 0), (.19, 0), (.19, .03), (.12, .05), (.12, .12), (0, .12)], 'Aluminium', 56); bolt_circle(c + ez_ * .03, ez_, .165, 12, .003); bx(c + ez_ * .22, (.24, .34, .18), 'Black anodised', None, .008); d = unit(A3(.0, -.98, .17)); placed(lambda: cassegrain(.095, .38, .24, 'CFRP', None, 6, spider=3, wall_=.005), c + ez_ * .26 - ey_ * .02, d); [strut(c + A3(s * .10, .10, .14), c + A3(s * .09, -.18, .24), .009, 'Titanium', 'Titanium', 12, False) for s in (-1, 1)]     # CaSSIS on its turntable
c = A3(-.62, .28, zt); bx(c + ez_ * .13, (.34, .30, .24), 'Box white', None, .010); [lt(c + A3(x, y, .25), ez_, [(.055, 0), (.055, .07), (.045, .08), (0, .08)], 'Aluminium', 40) for x in (-.08, .08) for y in (-.07, .07)]; wires([c + A3(.17, 0, .1), c + A3(.3, .05, .04), c + A3(.45, .1, .03)], .008, 5)      # FREND
[tracker((s * .82, .95, zt + .18), (s * .55, .55, .63), .34, .070) for s in (-1, 1)]
# --- inside
part('Propellant_Tanks', 'Main_Tanks', (0, 0, .35)); [tank((0, y, H / 2), .54, .06, ey_) for y in (-.62, .62)]; tb([(0, -1.2, H / 2), (.10, -1.28, H / 2 - .10), (.25, -1.36, H / 2 - .05), (.28, -1.44, H / 2)], .010, 'Steel', 10, 8)
for k, (x, z) in enumerate(((.78, .28), (-.78, .28))): part('Propellant_Tanks', f'Helium_Tank_{"AB"[k]}', (x * 1.3, 0, -.75)); tank((x * 1.0, .15, z), .15, .62, ey_, mat='Xenon CFRP')
part('Computers', 'Computer_A', G(.055, .02, .09)); computer((.76, -.42, 1.62), (.30, .32, .26), rotz(pi / 2) @ rotz(pi)); part('Computers', 'Computer_B', G(-.055, .02, .09)); computer((-.76, -.42, 1.62), (.30, .32, .26), rotz(-pi / 2) @ rotz(pi)); part('Computers', 'Radio_Units', G(0, .035, .11)); ebox((.45, -1.10, 1.76), (.42, .30, .18), 'Box white', None, 4, fins=True); ebox((-.45, -1.10, 1.76), (.42, .30, .18), 'Box alodine', None, 4, fins=True)
part('Batteries', 'Battery_A', G(.055, -.03, -.09)); battery((.76, .40, 1.62), (.44, .28, .20), rotz(-pi / 2), 10, 5); part('Batteries', 'Battery_B', G(-.055, -.03, -.09)); battery((-.76, .40, 1.62), (.44, .28, .20), rotz(pi / 2), 10, 5); part('Batteries', 'Power_Unit', G(0, .02, -.12)); power_unit((.0, 1.12, 1.74), (.46, .28, .22), rotz(pi))
for k in range(4): x, y = ((-1, -1), (1, -1), (1, 1), (-1, 1))[k]; part('Reaction_Wheels', f'Reaction_Wheel_{k + 1}', (x * .95, y * .75, -.35)); d = unit(A3(x * .6, y * .35, .72)); c = A3(x * .74, y * 1.12, .62); wheel(c, d, .15, up=np.cross(d, ez_)); [strut(c + basis(d, np.cross(d, ez_)) @ polar(.155, j * 2.09 + .4) - d * .07, A3(c[0] + .09 * math.cos(j * 2.09), c[1] + .09 * math.sin(j * 2.09), .36), .010, 'Titanium', 'Titanium', 12, False) for j in range(3)]; lt((c[0], c[1], .36), -ez_, [(0, 0), (.17, 0), (.17, .012), (0, .012)], 'Honeycomb', 44)
save(size_of('exomars'))
