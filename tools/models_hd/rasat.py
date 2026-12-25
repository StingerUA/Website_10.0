"""RASAT (2011): 93 kg, box 70 x 70 x 55 cm built of stacked trays, body-mounted cells, 7.5 m camera."""
from satkit import *
W, H = .700, .550; h = W / 2; ex = lambda x, y, z: (x, -z, y)          # the light model's ways (glTF axes)
part('Structure_Frame'); orange = 'Orange paint'
for x in (-1, 1):
    for y in (-1, 1):
        c = A3(x * (h - .016), y * (h - .016), 0); bx(c + (0, 0, H / 2), (.032, .032, H), orange, None, .002); bolt_at([c + (x * .016, 0, z) for z in np.linspace(.04, H - .04, 9)], (x, 0, 0), .0030); bolt_at([c + (0, y * .016, z) for z in np.linspace(.04, H - .04, 9)], (0, y, 0), .0030); cy(c - A3(x * .05, y * .05, -.01), c - A3(x * .05, y * .05, -H + .01), .005, 'Steel', 12)
for z in (.012, H - .012):
    for s in (-1, 1): bx((0, s * (h - .012), z), (W - .064, .024, .024), orange, None, .002); bx((s * (h - .012), 0, z), (.024, W - .064, .024), orange, None, .002)
for z in (.145, .265, .385):
    for s in (-1, 1): bx((s * (h - .030), 0, z), (.012, W - .08, .020), 'Aluminium', None, .001); bx((0, s * (h - .030), z), (W - .08, .012, .020), 'Aluminium', None, .001)
wires([(h - .05, h - .07, .03), (h - .045, h - .075, .2), (h - .05, h - .07, .4), (h - .06, h - .06, .52)], .011, 8); wires([(-h + .05, -h + .07, .03), (-h + .045, -h + .075, .25), (-h + .05, -h + .07, .5)], .011, 8); wires([(h - .06, -h + .06, .04), (h - .05, -h + .06, .3), (h - .06, -h + .07, .5)], .009, 6)
def side(nm, n, e, kind):
    part(nm, nm, ex(*e)); n = unit(n); u = np.cross(ez_, n); c = n * h + A3(0, 0, H / 2); R = np.stack([u, ez_, n], 1); win = kind == 'window'; hs = [[(.185 + .062 * math.cos(a), .135 + .062 * math.sin(a)) for a in np.linspace(0, 2 * pi, 48, endpoint=False)]] if win else []
    slab(rect(W - .006, H - .006, r=.004), c + n * .003, u, ez_, .006, orange, holes=hs, back='Aluminium', b=.0012); bolt_rect(c + n * .006, u, ez_, W - .032, H - .030, 9, 7, .0030)
    lazy('Silicon cells'); cells = []
    if win: cells = [(-.13, .0, .36, H - .10), (.185, -.115, .20, .22)]
    else: cells = [(-.115, 0, .39, H - .10), (.205, 0, .20, H - .10)]
    for x, z, w, d in cells:
        slab(rect(w + .012, d + .012, r=.004), c + n * .0085 + u * x + ez_ * z, u, ez_, .004, 'Black anodised', b=.0008); nx, ny = max(1, round(w / .02)), max(1, round(d / .04)); grid(flat(c + n * .0112 + u * x + ez_ * z, u, ez_, w, d, 2, 2), 'Silicon cells', np.array([[[0, 0], [0, ny * .04]], [[nx * .02, 0], [nx * .02, ny * .04]]])); [bx(c + n * .011 + u * (x + s * (w / 2 + .010)) + ez_ * (z + k * d * .3), (.008, .05, .003), 'Kapton tape', R, .0008) for s in (-1, 1) for k in (-1, 1)]
    wires([c - n * .012 - u * .26 - ez_ * .2, c - n * .016 - u * .1, c - n * .014 + u * .12 + ez_ * (-.08 if win else .05), c - n * .012 + u * .26 + ez_ * (-.12 if win else .19)], .007, 5); bx(c - n * .010 + ez_ * .1, (.10, .06, .014), 'Circuit board', R, .001)
    for x in (-1, 1): lt(c + n * .006 + u * x * (W * .5 - .055) + ez_ * (H * .5 - .035), n, [(.012, 0), (.012, .006), (.008, .008), (0, .008)], 'Glass', 20)
    if win:                                                  # oval window with the star tracker behind it
        q = c + u * .185 + ez_ * .135; lt(q + n * .006, n, [(.063, 0), (.078, 0), (.078, .004), (.070, .010), (.063, .010)], 'Aluminium', 64, closed=True); bolt_circle(q + n * .006, n, .071, 12, .0022); tracker(q - n * .175, n, .18, .050); lt(q - n * .001, n, [(.063, 0), (.063, -.05), (.060, -.05), (.060, 0)], 'Black paint', 48, closed=True)
    bx(c + n * .010 - u * .28 + ez_ * .215, (.055, .014, .002), 'Aluminium', R, .0005)
side('Solar_Panel_PX', (1, 0, 0), (.7, 0, 0), ''); side('Solar_Panel_MX', (-1, 0, 0), (-.7, 0, 0), ''); side('Solar_Panel_PY', (0, 1, 0), (0, 0, -.7), ''); side('Solar_Panel_MY', (0, -1, 0), (0, 0, .7), 'window')
# --- top: white radiator tiles, launch bracket, GPS, sun sensors, antennas
part('Space_Facing_Facet', ex=ex(0, .6, 0)); slab(rect(W - .008, W - .008), (0, 0, H + .005), ex_, ey_, .010, 'Aluminium', b=.002); bolt_rect((0, 0, H + .010), ex_, ey_, W - .03, W - .03, 9, 9, .0030)
for i in range(10):
    for j in range(10):
        x, y = (i - 4.5) * .064, (j - 4.5) * .064
        if max(abs(x), abs(y)) < .13 or (abs(x) > .24 and abs(y) > .24): continue
        bx((x, y, H + .012), (.0615, .0615, .003), 'White paint', None, .0006)
lt((0, 0, H + .010), ez_, [(.055, 0), (.10, 0), (.10, .008), (.075, .012), (.075, .055), (.088, .058), (.088, .068), (.055, .068)], 'Aluminium', 72, closed=True); bolt_circle((0, 0, H + .018), ez_, .088, 12, .0034)
for k in range(4):
    a = k * pi / 2 + pi / 4; e = polar(1, a); R = rotz(a); bx(e * .155 + A3(0, 0, H + .050), (.20, .036, .014), 'Aluminium', R, .002); [bx(e * .155 + R @ A3(0, s * .015, .010) + A3(0, 0, H + .050), (.18, .004, .012), 'Aluminium', R, .001) for s in (-1, 1)]; cy(e * .245 + A3(0, 0, H + .010), e * .245 + A3(0, 0, H + .060), .014, 'Aluminium', 24); bolt_at([e * .245 + A3(0, 0, H + .060)], ez_, .0055); lt(e * .245 + A3(0, 0, H + .010), ez_, [(.014, 0), (.026, 0), (.026, .004), (.014, .008)], 'Aluminium', 28)
for x, y in ((.27, .08), (-.27, -.08)): lt((x, y, H + .012), ez_, [(.036, 0), (.036, .010), (.032, .014), (0, .015)], 'Beige paint', 40); bolt_circle((x, y, H + .012), ez_, .041, 6, .0022)
for x, y in ((-.27, .10), (.27, -.10)): sun_sensor((x, y, H + .012), (0, 0, 1), .040)
helix((-.285, -.285, H + .010), (0, 0, 1), .014, .26, 8); helix((.285, -.27, H + .010), (0, 0, 1), .014, .24, 8); whip((-.27, .27, H + .010), (0, 0, 1), .29); whip((.285, .285, H + .010), (0, 0, 1), .33); wires([(-.2, .2, H + .018), (-.1, .24, H + .022), (.1, .25, H + .020), (.2, .22, H + .018)], .005, 4)
# --- bottom: camera window, X-band and S-band antennas, separation feet
part('Earth_Facing_Facet', ex=ex(0, -.65, 0)); slab(rect(W - .008, W - .008), (0, 0, -.005), ex_, ey_, .010, 'Black anodised', holes=[circle(.072, 56, .02, -.03)], b=.002); bolt_rect((0, 0, -.010), ex_, -ey_, W - .03, W - .03, 9, 9, .0030); lt((.02, -.03, -.010), -ez_, [(.072, 0), (.092, 0), (.092, .006), (.080, .016), (.072, .016)], 'Aluminium', 72, closed=True); bolt_circle((.02, -.03, -.016), -ez_, .086, 12, .0026)
for x, y in ((.26, .20), (-.26, -.18), (.24, -.27), (-.22, .27)): bx((x, y, -.024), (.075, .055, .028), 'Black anodised'); bolt_rect((x, y, -.038), ex_, -ey_, .060, .042, 2, 2, .003)
lt((.10, .22, -.010), -ez_, [(.045, 0), (.045, .012), (.034, .020), (.030, .050), (.026, .054), (0, .054)], 'White paint', 44); bolt_circle((.10, .22, -.022), -ez_, .040, 8, .0022); patch_antenna((-.12, .23, -.010), (0, 0, -1), .070, ey_); patch_antenna((-.24, .04, -.010), (0, 0, -1), .070, ey_); lt((.24, .02, -.010), -ez_, [(.036, 0), (.036, .010), (.030, .014), (0, .015)], 'Copper', 40)
helix((-.285, -.285, -.010), (0, 0, -1), .014, .24, 8); helix((.285, .285, -.010), (0, 0, -1), .010, .12, 5, cone=False); whip((-.285, .20, -.010), (0, 0, -1), .34); whip((.285, -.17, -.010), (0, 0, -1), .20); wires([(-.20, .16, -.016), (-.05, .15, -.020), (.06, .18, -.018)], .005, 4)
# --- trays, bottom to top: power, radio, data, pointing; each with its own equipment
w = W - .11
part('Tray_Power', ex=ex(-.35, -.25, .35)); tray((0, 0, .150), w, w, .085, 1, 1, 'Alodine'); battery((-.15, .15, .215), (.24, .20, .11), None, 6, 5); battery((-.15, -.12, .215), (.24, .20, .11), None, 6, 5); power_unit((.15, .02, .225), (.20, .30, .12), rotz(pi / 2) @ rotz(0)); wires([(.02, .15, .25), (.06, .10, .27), (.10, -.14, .25), (0, -.2, .23)], .009, 6)
part('Tray_Comms', ex=ex(.35, -.08, .35)); tray((0, 0, .270), w, w, .070, 2, 2)
for k in range(3): ebox((-.18 + k * .17, .14, .322), (.13, .16, .055), ('Box alodine', 'Box grey', 'Box black')[k], None, 2, False, k == 2)
ebox((.12, -.13, .325), (.26, .18, .060), 'Box white', None, 4, False); filterbank((-.15, -.14, .300), (1, 0, 0), ez_, 4, .015, .045); rectube([(-.06, -.15, .32), (0, -.12, .335), (.03, -.05, .335), (.02, .06, .33)], .018, .010, 'Aluminium')
part('Tray_Data', ex=ex(.35, .1, -.35)); tray((0, 0, .388), w, w, .062, 2, 3); computer((-.15, .13, .450), (.24, .20, .10), None, 6); computer((.14, .13, .450), (.24, .20, .10), None, 6); ebox((-.15, -.14, .440), (.24, .18, .075), 'Box alodine', None, 3, False); ebox((.15, -.14, .440), (.22, .18, .075), 'Box black', None, 3, False, True); wires([(-.02, .05, .46), (.0, -.02, .47), (.02, -.14, .45)], .008, 6)
part('Tray_ADCS', ex=ex(-.35, .28, -.35)); slab(rect(w, w, r=.01), (0, 0, .478), ex_, ey_, .012, 'Honeycomb', b=.001); bolt_rect((0, 0, .484), ex_, ey_, w * .95, w * .95, 8, 8, .003)
for k in range(4): a = k * pi / 2 + pi / 4; c = polar(.225, a, .512); d = unit(A3(math.cos(a) * .5, math.sin(a) * .5, .75)); wheel(c, d, .052, up=np.cross(d, ez_), bracket=False); cy(c - d * .03, A3(c[0] * .95, c[1] * .95, .484), .008, 'Titanium', 12)
rod((0, .27, .500), (1, 0, 0), .30, .009); rod((.27, 0, .500), (0, 1, 0), .30, .009); rod((-.06, -.05, .505), (0, 0, 1), .05, .009); gyro((.03, -.10, .505), .070); gyro((-.03, .10, .505), .070); ebox((0, 0, .505), (.14, .09, .045), 'Box grey', None, 3, False)
for y in (.02, -.02): ebox((-.25, y * 5, .500), (.05, .07, .03), 'Box white', rotz(pi / 2), 1, False)
# --- the camera: lens telescope of 100 mm, looks down
part('OIS_Camera', ex=ex(0, -.35, 0)); o = A3(.02, -.03, .015)
lt(o, ez_, [(.058, -.020), (.066, -.020), (.066, .020), (.070, .022), (.070, .030), (.062, .034), (.062, .075), (.072, .078), (.072, .088), (.056, .092), (.056, .112), (.040, .118), (0, .118)], 'Black anodised', 96); lt(o, ez_, [(.058, -.020), (.054, .010), (.050, .012)], 'Black paint', 96, flip=True); lt(o + ez_ * .012, -ez_, [(.050, 0), (.034, .006), (.018, .009), (0, .010)], 'Blue glass', 64)
for k in range(4): lt(o - ez_ * (.016 - k * .007), ez_, [(.058, 0), (.0535, .001), (.058, .002)], 'Black paint', 72)
for z in (.026, .083): bolt_circle(o + ez_ * z, ez_, .066, 12, .0022)
for k in range(8): lt(o + ez_ * (.036 + k * .0045), ez_, [(.062, 0), (.068, .0006), (.068, .0022), (.062, .003)], 'Black anodised', 64)
bx(o + A3(.095, 0, .060), (.05, .13, .075), 'Box black'); ebox(o + A3(-.10, .02, .050), (.075, .14, .070), 'Box alodine', rotz(-pi / 2), 2, False); mosaic(o + ez_ * .119, ex_, -ey_, 3, 1, .020, .010, .002, 'CCD', 'Copper', .005, False); [strut(o + polar(.072, a, .026), o + polar(.10, a + .3, -.012), .005, 'Titanium', 'Titanium', 10, False) for a in np.linspace(0, 2 * pi, 6, endpoint=False)]
save(size_of('rasat'))
