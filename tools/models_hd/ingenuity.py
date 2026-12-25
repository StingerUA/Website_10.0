"""Ingenuity (2021): 1.21 m counter-rotating rotors, tissue-box body, four carbon legs, solar panel on top of the mast."""
from roverkit import *
G = lambda x, y, z: (x, -z, y); ZB = .175; S = (.136, .195, .125); ZT = ZB + S[2]
hdkit.SMALL = .22; hdkit.BOLT = .42
hdkit.LIB.update({'Blade carbon': lambda n: hdkit._cfrp(n), 'Beige skin': hdkit._paint((.70, .68, .56), 41, .55, 0., .3)})
# --- skin box
part('Fuselage', ex=G(0, -.24, 0)); warm_box(-S[0] / 2, S[0] / 2, -S[1] / 2, S[1] / 2, ZB, ZT, 'Beige skin', .0022, ribs=False)
for n, c, w in ((ex_, A3(S[0] / 2, 0, ZB + S[2] / 2), S[1]), (-ex_, A3(-S[0] / 2, 0, ZB + S[2] / 2), S[1]), (ey_, A3(0, S[1] / 2, ZB + S[2] / 2), S[0]), (-ey_, A3(0, -S[1] / 2, ZB + S[2] / 2), S[0])): u = np.cross(ez_, n); [bx(c + n * .0004 + ez_ * z, (w * .98, .006, .0010) , 'Kapton tape', np.stack([u, np.cross(n, u), n], 1), .0002) for z in (-S[2] / 2 + .005, S[2] / 2 - .005)]; [bx(c + n * .0004 + u * s * (w / 2 - .004), (.007, S[2] * .96, .0010), 'Kapton tape', np.stack([u, ez_, n], 1), .0002) for s in (-1, 1)]; [lt(c + n * .0008 + u * s * w * .28 + ez_ * .02, n, [(.006, 0), (.006, .001), (.0035, .0014), (.0035, .0004), (0, .0004)], 'Aluminium', 20) for s in (-1, 1)]
part('Fuselage', 'Fuselage_Lid', G(0, .02, 0)); slab(rect(S[0], S[1], r=.004), (0, 0, ZT + .0025), ex_, ey_, .005, 'CFRP', holes=[circle(.018, 40)], b=.0006); bolt_rect((0, 0, ZT + .005), ex_, ey_, S[0] * .92, S[1] * .94, 5, 6, .0011); bx((.045, 0, ZT + .008), (.030, .060, .006), 'Aluminium', None, .001)
# --- battery and boards
part('Battery_Pack', ex=(0, 0, 0)); [lt((x, y, ZB + .030), ez_, [(0, 0), (.0105, 0), (.0105, .064), (.0098, .0655), (.004, .0655), (.004, .067), (0, .067)], 'Blue paint', 28) for x in (-.012, .012) for y in (-.026, 0, .026)]; [bx((0, y, ZB + .0978), (.032, .008, .0006), 'Gold plate', None, .0001) for y in (-.026, 0, .026)]; [bx((0, 0, ZB + z), (.052, .080, .0025), 'Kapton tape', None, .0004) for z in (.027, .062, .100)]; wires([(.02, .03, ZB + .10), (.032, .036, ZB + .08), (.035, .02, ZB + .05)], .0018, 3, ('Wire red', 'Wire black'), ties=.02)
part('Flight_Electronics', ex=G(.32, 0, 0)); rng = np.random.default_rng(8)
for n, c, w in ((ex_, A3(.046, 0, ZB + .064), .128), (-ex_, A3(-.046, 0, ZB + .064), .128), (ey_, A3(0, .064, ZB + .064), .088), (-ey_, A3(0, -.064, ZB + .064), .088)):
    u = np.cross(ez_, n); R_ = np.stack([u, ez_, n], 1); bx(c, (w, .096, .0016), 'Circuit board', R_, .0002); [cy(c + u * s * (w / 2 - .004) + ez_ * t * .042 - n * .001, c + u * s * (w / 2 - .004) + ez_ * t * .042 + n * .004, .0016, 'Brass', 10) for s in (-1, 1) for t in (-1, 1)]
    for _ in range(20): a, b_ = rng.uniform(.004, .014, 2); bx(c + u * rng.uniform(-.42, .42) * w + ez_ * rng.uniform(-.038, .038) + n * .002, (a, b_, .0026), 'Black anodised' if rng.random() < .75 else 'Gold plate', R_, .0003)
    bx(c + n * .003 + ez_ * .010, (.026, .026, .003), 'Black anodised', R_, .0004); dsub(c + n * .001 - ez_ * .040, n, u, .018)
wires([(.05, .05, ZB + .11), (0, .068, ZB + .115), (-.05, .05, ZB + .11)], .0018, 5, ties=.02)
part('Camera', ex=G(0, -.42, -.05)); lt((0, .045, ZB - .001), -ez_, [(0, 0), (.0085, 0), (.0085, .008), (.0070, .009), (.0065, .003), (0, .003)], 'Black anodised', 30); lt((0, .045, ZB - .0045), -ez_, [(.0062, 0), (0, .0014)], 'Blue glass', 24); bx((0, .045, ZB + .010), (.020, .020, .018), 'Black anodised'); lt((0, .075, ZB - .001), unit(A3(0, .38, -.92)), [(0, 0), (.0080, 0), (.0080, .009), (.0066, .010), (.0060, .003), (0, .003)], 'Black anodised', 30); lt((0, .077, ZB - .0055), unit(A3(0, .38, -.92)), [(.0058, 0), (0, .0014)], 'Blue glass', 24); bx((0, .010, ZB - .002), (.016, .012, .004), 'Black anodised'); [lt((s * .004, .010, ZB - .004), -ez_, [(.0018, 0), (0, .0006)], 'Amber glass', 12) for s in (-1, 1)]; bx((0, .045, ZB + .021), (.034, .030, .0016), 'Circuit board', None, .0002)
# --- hub and mast
ZA, Zb = ZT + .085, ZT + .185
part('Rotor_Hub', 'Lower_Hub', G(0, .10, 0)); lt((0, 0, ZT + .005), ez_, [(0, 0), (.030, 0), (.030, .004), (.018, .008), (.016, .040), (.024, .044), (.024, .058), (.013, .062), (0, .062)], 'Aluminium', 52); bolt_circle((0, 0, ZT + .009), ez_, .026, 8, .0011)
def hub(z, a0):
    lt((0, 0, z - .024), ez_, [(.0105, 0), (.0300, .002), (.0315, .007), (.0300, .012), (.0105, .013)], 'Titanium', 60); lt((0, 0, z - .012), ez_, [(.0105, 0), (.0225, .001), (.0225, .010), (.0105, .011)], 'Black anodised', 52); lt((0, 0, z), ez_, [(.0075, -.010), (.0165, -.010), (.0165, .012), (.0075, .012)], 'Aluminium', 48, closed=True)
    for k in range(3): a = k * 2.094 + .4 + a0; motor(polar(.024, a, z - .050), ez_, .0068, .022, 'Black anodised', conn=False); cy(polar(.0265, a, z - .030), polar(.0280, a, z - .018), .0016, 'Steel', 10)
    for s in (0, 1): a = a0 + s * pi; e = polar(1, a); lt(A3(0, 0, z) + e * .012, e, [(0, 0), (.0100, 0), (.0100, .024), (.0085, .026), (.0085, .048), (0, .048)], 'Titanium', 32); [bolt_at([A3(0, 0, z) + e * x + ez_ * .0085], ez_, .0022) for x in (.046, .054)]; cy(A3(0, 0, z) + e * .026 + np.cross(ez_, e) * .010, A3(0, 0, z - .016) + e * .020 + np.cross(ez_, e) * .022, .0014, 'Steel', 10)
hub(ZA, .35); part('Rotor_Hub', 'Upper_Hub', G(0, .20, 0)); lt((0, 0, ZA + .012), ez_, [(.0070, 0), (.0070, Zb - ZA + .050), (0, Zb - ZA + .050)], 'CFRP', 36); hub(Zb, .35 + 1.25)
wires([(.006, .006, ZA + .02), (.012, .010, ZA + .05), (.008, .008, Zb - .05)], .0014, 4, ties=.02)
# --- blades: twisted, tapered carbon skins with a leading-edge strip
def blade(sgn):
    r_ = np.linspace(.052, .605, 46); u = (r_ - r_[0]) / (r_[-1] - r_[0]); ch = np.interp(u, [0, .10, .24, .38, .75, .95, 1], [.020, .040, .088, .092, .062, .040, .016]); tw = np.radians(np.interp(u, [0, .2, .5, 1], [26, 22, 13, 6])); sw = np.interp(u, [0, .3, 1], [0, .004, .010]); t = np.linspace(0, 2 * pi, 30); x = .5 * (1 + np.cos(t)); yt = .06 * (1.4845 * np.sqrt(np.clip(x, 0, 1)) * 2 - .63 * x * 2 - 1.758 * x ** 2 * 2 + 1.4215 * x ** 3 * 2 - .5075 * x ** 4 * 2) * .5 * np.sign(np.sin(t) + 1e-9) + .045 * np.sin(pi * x)
    G_ = np.zeros((46, 30, 3))
    for i in range(46): X = (x - .32) * ch[i] + sw[i]; Zc = yt * ch[i]; c, s = math.cos(tw[i]), math.sin(tw[i]); G_[i, :, 0] = r_[i]; G_[i, :, 1] = sgn * (X * c + Zc * s); G_[i, :, 2] = -X * s + Zc * c
    grid(G_, 'Blade carbon', closev=True, flip=sgn < 0); poly(G_[-1] if sgn > 0 else G_[-1][::-1], 'Blade carbon'); poly(G_[0][::-1] if sgn > 0 else G_[0], 'Blade carbon'); L = G_[:, 13:18]; n_ = A3(0, -sgn, 0); grid(L + n_ * .0004, 'Kapton tape', flip=sgn < 0); [bx(G_[k].mean(0) + ez_ * .004, (.004, ch[k] * .6, .0008), 'White paint', rotx(-tw[k] * sgn), .0001) for k in (6,)]
for z, a0, sg, nm in ((ZA, .35, 1, 'Lower'), (Zb, .35 + 1.25, -1, 'Upper')): part('Rotor_Blades', f'Rotor_{nm}', G(0, .22 if nm == 'Lower' else .33, 0)); [placed(lambda: blade(sg), (0, 0, z), R=rotz(a0 + k * pi)) for k in (0, 1)]
# --- solar panel and antenna
zp = Zb + .070; part('Solar_Panel', ex=G(0, .50, 0)); slab(rect(.165, .425, r=.004), (0, 0, zp), ex_, ey_, .0042, 'CFRP', holes=[circle(.012, 30)], b=.0006)
for j in range(12):
    for i in range(2):
        y = (j - 5.5) * .0345; 
        if abs(y) < .018: continue
        bx(((i - .5) * .078, y, zp + .0026), (.0755, .0320, .0008), 'Navy cells', None, .0001, face01=False); bx(((i - .5) * .078, y, zp + .0031), (.0755, .0010, .0002), 'Steel', None, .00005)
bx((0, 0, zp + .0028), (.006, .40, .0008), 'Kapton tape', None, .0001); lt((0, 0, zp + .002), ez_, [(.0, 0), (.020, 0), (.020, .003), (.010, .005), (.010, .010), (0, .011)], 'Gold anodised', 40); bolt_circle((0, 0, zp + .005), ez_, .016, 6, .0010); lt((0, 0, zp - .002), -ez_, [(.0072, 0), (.018, 0), (.016, .004), (.0095, .010), (.0095, .024), (.0072, .024)], 'Aluminium', 40); wires([(.03, .1, zp - .004), (.015, .05, zp - .007), (.008, .01, zp - .02)], .0014, 3, ties=.02)
part('Antenna', ex=G(0, .66, 0)); lt((0, 0, zp + .012), ez_, [(0, 0), (.0062, 0), (.0062, .010), (.0040, .013), (.0040, .018), (0, .018)], 'Black anodised', 24); cy((0, 0, zp + .028), (0, 0, zp + .155), .0010, 'Steel', 10); sph((0, 0, zp + .156), .0022, 'White paint', 14)
# --- legs
for k, (x, y) in enumerate(((1, 1), (1, -1), (-1, -1), (-1, 1))):
    part('Landing_Legs', f'Leg_{k + 1}', G(x * .12, -.24, -y * .12)); a = A3(x * .058, y * .085, ZT + .004); d = unit(A3(x * .62, y * .62, -.80)); e = a + d * ((a[2] - .006) / .80 / 1.0 * np.linalg.norm([.62, .62, .80])); joint(a + ez_ * .002, unit(A3(-y, x, 0)), .009, .018, 'Titanium'); lt(a, unit(e - a), [(0, .006), (.0058, .008), (.0058, .05), (.0042, .055), (.0036, np.linalg.norm(e - a) - .03), (.0050, np.linalg.norm(e - a) - .028), (.0050, np.linalg.norm(e - a) - .004), (0, np.linalg.norm(e - a))], 'CFRP', 22); bx(a + A3(-x * .004, -y * .004, .004), (.022, .022, .006), 'Titanium', rotz(math.atan2(y, x)), .001); sph(e, .0066, 'Titanium', 20); h_ = unit(A3(x, y, 0)); t = np.cross(ez_, h_); slab([(-.014, -.006), (.026, -.010), (.034, 0), (.026, .010), (-.014, .006)], e - ez_ * .0045, h_, t, .0032, 'CFRP', b=.0006); a_ = np.linspace(0, 6 * pi, 70); tb(np.stack([.0060 * np.cos(a_), .0060 * np.sin(a_), .014 + a_ / a_[-1] * .024], 1) @ basis(unit(e - a)).T + a, .0007, 'Steel', 5)
save(size_of('ingenuity') * 1.09)
