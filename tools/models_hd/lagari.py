"""LAGARİ (STM): 60 kg microsatellite, a box with a blue telescope looking out of the front (+X), cells on the top and the back."""
from satkit import *
A, H = .33, .60; B_ = .31                                       # half depth (X), height, half width (Y)
part('Satellite_Body', 'Body_Frame')
for x in (-1, 1):
    for y in (-1, 1): c = A3(x * (A - .014), y * (B_ - .014), 0); bx(c + (0, 0, H / 2), (.028, .028, H), 'Black anodised', None, .002); bolt_at([c + (0, y * .014, z) for z in np.linspace(.03, H - .03, 10)], (0, y, 0), .0026); wires([c - A3(x * .035, y * .035, -.04), c - A3(x * .04, y * .035, -H * .5), c - A3(x * .035, y * .035, -H + .05)], .008, 6)
for z in (.012, .30, H - .012): [bx((0, s * (B_ - .010), z), (A * 2 - .06, .018, .022), 'Aluminium', None, .001) for s in (-1, 1)]; [bx((s * (A - .010), 0, z), (.018, B_ * 2 - .06, .022), 'Aluminium', None, .001) for s in ((-1, 1) if z != .30 else (-1,))]
slab(rect(A * 2 - .05, B_ * 2 - .05), (0, 0, .155), ex_, ey_, .014, 'Honeycomb', b=.001); bolt_rect((0, 0, .162), ex_, ey_, A * 1.8, B_ * 1.8, 7, 7, .0026)
deck(-.006, A * 2, B_ * 2, -1, 'Bronze Kapton', .014, amp=.006); lt((0, 0, -.013), -ez_, [(.12, 0), (.155, 0), (.155, .008), (.145, .030), (.150, .036), (.12, .036)], 'Aluminium', 72, closed=True); bolt_circle((0, 0, -.021), -ez_, .148, 18, .003)
for nm, n, W, e in (('Left', (0, 1, 0), A * 2, 1.0), ('Right', (0, -1, 0), A * 2, 1.0)):
    n = A3(*n); part('Satellite_Body', f'Body_Panel_{nm}', tuple(n * .85)); c = n * (B_ + .008) + ez_ * H / 2; wall(c, n, W - .01, H - .01, 'Bronze Kapton', th=.014, amp=.007, pipes=3); u = np.cross(ez_, n); R = np.stack([u, ez_, n], 1); bx(c + n * .016 + ez_ * .10, (.26, .20, .006), 'Aluminium', R); grid(flat(c + n * .0195 + ez_ * .10, u, ez_, .245, .185, 2, 2), 'OSR radiator'); [dsub(c + n * .014 + u * (k - 1) * .06 - ez_ * .20, n, u, .04) for k in range(3)]
    if nm == 'Left': pass
    decal(c + n * .0205 - ez_ * .06 + u * .16, n, ez_, .12, .08); bx(c + n * .0165 - ez_ * .06 + u * .16, (.13, .09, .005), 'Aluminium', R)
part('Satellite_Body', 'Body_Front_Panel', (.62, 0, 0)); zc, R0 = .355, .165; wall((A + .008, 0, H / 2), (1, 0, 0), B_ * 2 - .01, H - .01, None, th=.014, holes=[(R0 + .012, 0, 0, zc - H / 2)]); u = ey_
F = lambda y, z, k=0.: A3(A + .012 + k, y, z)
for y0, y1, z0, z1 in ((-.295, .295, .012, .168), (-.295, -.185, .175, .588), (.185, .295, .175, .588)): blanket(flat(F((y0 + y1) / 2, (z0 + z1) / 2), ey_, ez_, y1 - y0, z1 - z0, 40, 40), 'Bronze Kapton', .006, .12, buttons=2)
lt((A + .010, 0, zc), ex_, [(R0 + .010, 0), (R0 + .035, 0), (R0 + .035, .008), (R0 + .012, .014)], 'Aluminium', 96, closed=False); bolt_circle((A + .018, 0, zc), ex_, R0 + .026, 24, .0028)
# --- telescope: blue anodised sunshade, mirrors behind it
part('Telescope', ex=(1.25, 0, 0)); placed(lambda: cassegrain(.135, .40, .21, 'CFRP', None, 6, (deg(20), deg(340)), spider=3, wall_=.006), (-.13, 0, zc), ex_)
lt((A - .055, 0, zc), ex_, [(R0 - .003, 0), (R0, 0), (R0, .24), (R0 + .006, .245), (R0 + .006, .262), (R0 - .008, .262), (R0 - .008, .010)], 'Blue paint', 128, closed=True); [ring((A + z, 0, zc), ex_, R0 + .001, .0028, 'Blue paint', 128, 8) for z in (.05, .12)]; [lt((A - .02 + k * .036, 0, zc), ex_, [(R0 - .008, 0), (R0 - .026, .012), (R0 - .008, .0015)], 'Black paint', 96) for k in range(6)]
[strut(A3(-.10, 0, zc) + A3(0, .15 * math.cos(a), .15 * math.sin(a)), A3(.06, 0, zc) + A3(0, .19 * math.cos(a + s * .5), .19 * math.sin(a + s * .5)), .007, 'CFRP', 'Titanium', 12) for a in np.linspace(0, 2 * pi, 3, endpoint=False) + pi / 2 for s in (-1, 1)]
part('Detector', ex=(.78, 0, .0)); x = -.215; mosaic((x + .022, 0, zc), ey_, ez_, 1, 5, .062, .0075, .0025, 'CCD', 'SiC', .008); bx((x - .010, 0, zc), (.03, .10, .10), 'Box black'); bx((x - .036, 0, zc), (.006, .13, .13), 'Circuit board'); [cy((x - .03, sy * .05, zc + sz * .05), (x - .055, sy * .05, zc + sz * .05), .004, 'Brass', 10) for sy in (-1, 1) for sz in (-1, 1)]; bx((x - .058, 0, zc), (.006, .13, .13), 'Circuit board'); wires([(x - .05, .06, zc - .03), (x - .05, .11, zc - .08), (x - .02, .14, zc - .14)], .005, 5)
# --- cells: top and lower back
def cells(c, u, v, w, h, nx, ny):
    n = np.cross(u, v); R = np.stack([u, v, n], 1); slab(rect(w, h, r=.006), c, u, v, .012, 'CFRP', b=.001); grid(flat(c + n * .0075, u, v, w - .03, h - .03, 2, 2), 'Navy cells', np.array([[[0, 0], [0, ny * .08]], [[nx * .04, 0], [nx * .04, ny * .08]]])); bolt_rect(c + n * .006, u, v, w - .012, h - .012, 8, 8, .0022); [bx(c + n * .0082 + v * t * h * .17, (w - .03, .006, .002), 'Kapton tape', R, .0004) for t in (-1, 1)]; wires([c - n * .012 - u * w * .3, c - n * .016, c - n * .012 + u * w * .3 + v * h * .2], .006, 5)
part('Solar_Panels', 'Solar_Panel_Top', (0, 0, .85)); cells(A3(0, 0, H + .008), ex_, ey_, A * 2 + .01, B_ * 2 + .01, 14, 7)
part('Solar_Panels', 'Solar_Panel_Back', (-.95, 0, 0)); wall((-A - .008, 0, H / 2), (-1, 0, 0), B_ * 2 - .01, H - .01, 'Bronze Kapton', th=.014, amp=.006); cells(A3(-A - .030, 0, .15), -ey_, ez_, B_ * 2 - .03, .26, 14, 3); cells(A3(-A - .030, 0, .44), -ey_, ez_, B_ * 2 - .03, .26, 14, 3)
# --- small antennas and sensors
part('Patch_Antennas', 'Patch_Antennas_Front', (.95, 0, .0)); [patch_antenna(F(y, z, .012), ex_, .062) for y, z in ((-.24, .075), (.24, .075), (-.24, .545), (.24, .545))]
part('Patch_Antennas', 'Patch_Antennas_Below', (0, 0, -.55)); [patch_antenna((x, y, -.022), -ez_, .060, ey_) for x, y in ((.25, .22), (-.25, -.22))]
part('Position_Sensors', ex=(1.05, 0, -.28))
for y, z in ((-.045, .105), (.045, .105), (-.045, .045), (.045, .045)): lt(F(y, z, .0), ex_, [(0, 0), (.026, 0), (.026, .006), (.020, .008), (.020, .045), (.027, .050), (.027, .085), (.021, .085), (.017, .05), (0, .045)], 'White paint', 40); lt(F(y, z, .046), ex_, [(.017, 0), (.010, .006), (0, .008)], 'Blue glass', 30); bolt_circle(F(y, z, .006), ex_, .023, 6, .0018)
[sun_sensor(F(s * .15, .08, .010), ex_, .034) for s in (-1, 1)]
part('Whip_Antenna', ex=(.55, -.30, -.45)); p = A3(A - .03, -B_ + .03, -.016); lt(p, -ez_, [(.016, 0), (.016, .008), (.008, .012), (.008, .03), (0, .03)], 'Black anodised', 24); tb([p - ez_ * .025, p + A3(.02, -.01, -.07), p + A3(.055, -.02, -.12), p + A3(.05, -.03, -.19), p + A3(.0, -.03, -.24)], .0022, 'Steel', 8, 10)
# --- inside: electronics below and behind the telescope
part('Computers', 'Flight_Computer', (-.35, .95, .25)); computer((-.17, .19, .255), (.24, .17, .17), rotz(pi)); part('Computers', 'Radio_and_Power', (.25, .95, -.18)); ebox((.14, .20, .235), (.18, .15, .12), 'Box white', rotz(pi), 3, False); ebox((-.16, -.02, .070), (.22, .20, .09), 'Box alodine', None, 4, False); ebox((.13, .10, .070), (.20, .16, .09), 'Box grey', None, 3, False); gyro((.13, -.12, .055), .085)
part('Batteries', ex=(-.05, -.95, .20)); battery((-.10, -.20, .245), (.30, .16, .13), None, 9, 4)
for k in range(4): x, y = ((-.20, .20), (.20, .20), (.20, -.20), (-.20, -.20))[k]; part('Reaction_Wheels', f'Reaction_Wheel_{k + 1}', (x * 2.4, y * 3.4, -.55)); d = unit(A3(x * 2.5, y * 2.5, .75)); wheel(A3(x, y, .075), d, .050, up=np.cross(d, ez_), bracket=False); cy(A3(x, y, .075) - d * .03, (x, y, .003), .007, 'Titanium', 12)
part('Reaction_Wheels', 'Torque_Rods', (0, 0, -.42)); rod((0, -.27, .030), ex_, .30, .008); rod((-.29, 0, .030), ey_, .30, .008)
save(size_of('lagari'))
