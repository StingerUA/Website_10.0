# maps of every planet (runs inside textures.py)
MANTLE = [(0, (44, 33, 26)), (.18, (78, 46, 30)), (.38, (138, 62, 26)), (.58, (196, 84, 26)), (.76, (234, 124, 40)), (.90, (252, 176, 78)), (1, (255, 222, 150))]
MANTLE_COOL = [(0, (40, 31, 27)), (.25, (74, 45, 33)), (.5, (116, 58, 34)), (.75, (172, 82, 36)), (1, (226, 134, 62))]
CRUST = [(0, (122, 104, 82)), (.12, (150, 128, 100)), (.28, (128, 112, 98)), (.45, (108, 98, 92)), (.62, (72, 68, 68)), (.85, (52, 48, 48)), (1, (74, 46, 32))]
CRUST_RED = [(0, (150, 88, 54)), (.15, (172, 104, 66)), (.35, (128, 78, 56)), (.6, (84, 62, 54)), (.88, (58, 48, 46)), (1, (72, 44, 32))]
CRUST_GREY = [(0, (128, 124, 118)), (.2, (108, 104, 100)), (.5, (84, 80, 78)), (.85, (58, 54, 52)), (1, (70, 46, 34))]
CRUST_VENUS = [(0, (176, 104, 46)), (.2, (142, 86, 46)), (.5, (92, 66, 50)), (.85, (62, 50, 44)), (1, (86, 46, 26))]
LIQUID = [(0, (120, 34, 6)), (.25, (188, 70, 12)), (.5, (236, 122, 26)), (.72, (255, 178, 62)), (.88, (255, 214, 118)), (1, (255, 240, 190))]
IRON = [(0, (142, 98, 58)), (.3, (196, 148, 92)), (.55, (232, 196, 138)), (.8, (252, 232, 190)), (1, (255, 250, 232))]
H_TAN = [(0, (232, 214, 184)), (.25, (206, 180, 146)), (.5, (170, 142, 116)), (.75, (128, 112, 108)), (1, (100, 98, 112))]
H_BLUE = [(0, (206, 238, 242)), (.25, (152, 208, 220)), (.5, (98, 168, 194)), (.75, (56, 122, 164)), (1, (34, 88, 138))]
METAL = [(0, (52, 60, 84)), (.25, (86, 98, 130)), (.5, (130, 144, 176)), (.72, (178, 190, 212)), (.9, (218, 224, 234)), (1, (246, 244, 240))]
FUZZY = [(0, (104, 104, 124)), (.2, (120, 92, 84)), (.42, (154, 88, 52)), (.65, (204, 116, 46)), (.85, (244, 172, 84)), (1, (255, 220, 150))]
ICE = [(0, (30, 96, 150)), (.25, (38, 124, 176)), (.5, (70, 164, 206)), (.72, (128, 204, 226)), (.9, (190, 234, 240)), (1, (236, 252, 252))]
ROCK_HOT = [(0, (64, 36, 26)), (.25, (120, 54, 26)), (.5, (186, 84, 30)), (.75, (238, 142, 56)), (1, (255, 212, 134))]
CLOUD_VENUS = [(0, (240, 224, 184)), (.3, (222, 192, 138)), (.65, (190, 138, 82)), (1, (150, 86, 44))]

def cavity(c, h, k, s): d = h - cv2.GaussianBlur(h, (0, 0), s, borderType=cv2.BORDER_REPLICATE); return c * (1 + np.clip(d * k, -.30, .24))[..., None]
def deband(h, a=1.1, b=4.5, lim=.004):                       # 8-bit height steps melt on plains, mountains stay sharp
    s, l = cv2.GaussianBlur(h, (0, 0), a), cv2.GaussianBlur(h, (0, 0), b); g = np.hypot(gradx(s, True), np.gradient(s, axis=0)); return mix(l, s, sm(lim * .5, lim * 2, cv2.GaussianBlur(g, (0, 0), 2)))
def height(name, h): np.save(f'{OUT}/{name}.npy', cv2.resize(h, (2048, 1024), interpolation=cv2.INTER_AREA).astype(np.float32))
def rows(w, f, k=16):                                        # big maps strip by strip, to spare memory
    h = w // 2; a = ((np.arange(w, dtype=np.float32) + .5) / w - .5) * 2 * pi; R = []
    for s in np.array_split(np.arange(h, dtype=np.float32), k): A, T = np.meshgrid(a, (s + .5) / h * pi); R.append(f(np.stack([np.sin(T) * np.cos(A), np.cos(T), -np.sin(T) * np.sin(A)], -1).astype(np.float32)))
    return [np.concatenate(x) for x in zip(*R)] if isinstance(R[0], tuple) else np.concatenate(R)
def swirl(img, w, amp, f, seed, shear=2.2, grain=.05, far=0.):
    """small eddies for the maps of the gas giants: the picture is stirred by a turbulent field, fine filaments follow it"""
    A = np.array([1, shear, 1], np.float32); a, b, c = rows(w, lambda P: (fbm(P * A, f, 5, seed), fbm(P * A, f * 1.2, 5, seed + 9), fbm(warp(P * A * np.array([1, 2.2, 1], np.float32), .02, f, seed + 20), f * 1.5, 6, seed + 31, 1))); y, x = np.mgrid[:w // 2, :w].astype(np.float32); s = np.maximum(np.sin((y + .5) / (w // 2) * pi), .15); im = cv2.resize(img, (w, w // 2), interpolation=cv2.INTER_CUBIC); p = 64; im = cv2.copyMakeBorder(im, 0, 0, p, p, cv2.BORDER_WRAP)
    r = cv2.remap(im, x + p + a * amp * 1.6 / s, y + b * amp, cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE); return r * (1 + grain * (c - c.mean()) / c.std())[..., None], c
def tint(c, m): return c * np.array(m, np.float32)

def earth():
    w = 8192; land = load('8k_earth_daymap.jpg'); sea = load('bathy21k.jpg', w); water = load('8k_earth_specular_map.tif', None, 1); water = cv2.GaussianBlur(water, (0, 0), .8); g = load('gebco21k.jpg', None, 1); h = deband(g) * sm(.12, .95, cv2.GaussianBlur(1 - water, (0, 0), 3.5))
    ice = sm(.62, .80, lum(land)) * (1 - water); land = tint(sat(land, .92), (1.02, 1., .96)); land = cavity(land ** 1.06, h, 5.5, 7); sea = np.clip(sea, 0, 1); sea = tint(sea ** .92, (.80, 1.02, 1.14)) + np.array([.004, .012, .024], np.float32); c = mix(land, sea, water); put('earth', c)
    n = normal(h, 28.); put('earth normal', shrink(n, 4096)); ro = mix(np.full_like(h, .92), np.full_like(h, .34), water) - .22 * ice; put('earth mr', shrink(mr(ro), 2048)); height('earth', g)
    cl = load('8k_earth_clouds.jpg', 4096, 1); al = np.clip(cl * 1.10 - .035, 0, 1) ** .88; put('earth clouds', np.dstack([np.ones_like(al)] * 3 + [al])); put('earth clouds normal', shrink(normal(cv2.GaussianBlur(cl, (0, 0), 1.4), 7.), 2048))
    hot_rock('earth mantle', MANTLE, 11); liquid_metal('earth outer', LIQUID, 12); crystal('earth inner', IRON, 13)
    cut('earth', [(1, .955, 'rock', CRUST), (.955, .546, 'mantle', MANTLE, dict(plumes=5, steps=[(.09, .012, .05), (.20, .012, .06), (.93, .03, .04)])), (.546, .24, 'liquid', LIQUID), (.24, 0, 'crystal', IRON)], 1)
def mars():
    w = 8192; c = load('8k_mars.jpg'); z = np.fromfile(S + '/mars-mola-16ppd.i16', '<i2').reshape(2880, 5760).astype(np.float32); h = (z + 8177) / 29348; h4 = cv2.resize(h, (4096, 2048), interpolation=cv2.INTER_AREA); h8 = cv2.resize(h, (w, w // 2), interpolation=cv2.INTER_CUBIC); l = lum(c)
    c = tint(sat(c, .60), (.98, 1.00, .92)); c = cavity(c * 1.10, h8, 9., 14); put('mars', c); d = cv2.resize(l - cv2.GaussianBlur(l, (0, 0), 5), (4096, 2048), interpolation=cv2.INTER_AREA); put('mars normal', normal(h4 + .010 * d, 34.)); height('mars', h)
    hot_rock('mars mantle', MANTLE_COOL, 21); liquid_metal('mars outer', LIQUID, 22); crystal('mars inner', IRON, 23)
    cut('mars', [(1, .95, 'rock', CRUST_RED), (.95, .53, 'mantle', MANTLE_COOL, dict(plumes=3.4, steps=[(.45, .03, .06)])), (.53, .22, 'liquid', LIQUID, dict(a=.22)), (.22, 0, 'crystal', IRON)], 2)
def mercury():
    c = load('8k_mercury.jpg'); l = lum(c); m = cv2.GaussianBlur(l, (0, 0), 60); d = l - m; c = tint(np.clip(.40 + (l - .5) * 1.25, 0, 1)[..., None] * np.ones(3, np.float32), (1.05, 1., .93)); put('mercury', c); h = cv2.GaussianBlur(l, (0, 0), 1.2) - cv2.GaussianBlur(l, (0, 0), 16); put('mercury normal', shrink(normal(h, 7.), 4096)); height('mercury', np.clip(.5 + cv2.GaussianBlur(l, (0, 0), 4) - cv2.GaussianBlur(l, (0, 0), 40), 0, 1))
    hot_rock('mercury mantle', MANTLE_COOL, 31); liquid_metal('mercury outer', LIQUID, 32); crystal('mercury inner', IRON, 33)
    cut('mercury', [(1, .95, 'rock', CRUST_GREY), (.95, .83, 'mantle', MANTLE_COOL, dict(plumes=9)), (.83, .42, 'liquid', LIQUID), (.42, 0, 'crystal', IRON)], 3)
def venus():
    c = load('4k_venus_atmosphere.jpg'); l = lum(c); f = cv2.GaussianBlur(l, (0, 0), 90); c2, _ = swirl(c, 4096, 3., 9, 41, 2.6, .012); k = lum(c2); d = np.clip(.5 + (k - cv2.GaussianBlur(k, (0, 0), 160)) * 1.9, 0, 1); put('venus', ramp(d, [(0, (118, 82, 44)), (.28, (162, 124, 74)), (.52, (192, 156, 104)), (.78, (214, 186, 138)), (1, (232, 212, 174))])); put('venus normal', shrink(normal(cv2.GaussianBlur(k, (0, 0), 2), 8.), 2048))
    z = np.fromfile(S + '/venus-magellan-topography-8192.i16', '<i2').reshape(4096, 8192).astype(np.float32); h = cv2.GaussianBlur((z + 2951) / 14638, (0, 0), 1.2); s = load('8k_venus_surface.jpg'); ls = lum(s); s = tint(sat(s, .74), (.92, .94, .96)); put('venus surface', cavity(s, h, 8., 18)); d = ls - cv2.GaussianBlur(ls, (0, 0), 7); put('venus surface normal', shrink(normal(h + .012 * cv2.GaussianBlur(d, (0, 0), .8), 42.), 4096)); height('venus', h)
    hot_rock('venus mantle', MANTLE, 42); liquid_metal('venus core', LIQUID, 43)
    cut('venus', [(1, .95, 'gas', CLOUD_VENUS), (.95, .90, 'rock', CRUST_VENUS), (.90, .52, 'mantle', MANTLE, dict(plumes=4.2, steps=[(.12, .015, .05), (.28, .02, .05)])), (.52, 0, 'liquid', LIQUID, dict(a=.26, b=.50))], 4)
def jupiter():
    c = load('8k_jupiter.jpg'); c, f = swirl(c, 8192, 5.5, 17, 51, 2.4, .040); l = lum(c); c = sat(np.clip(c, 0, 1) ** 1.45, 1.10); put('jupiter', tint(c, (.98, .92, .84))); put('jupiter normal', shrink(normal(cv2.GaussianBlur(l, (0, 0), 2.5) + .03 * f, 7.), 4096))
    gas('jupiter molecular', H_TAN, 52); liquid_metal('jupiter metallic', METAL, 53, bands=1.6); P = ball(2048); fz('jupiter dilute', FUZZY, 54)
    cut('jupiter', [(1, .965, 'gas', [(0, (238, 214, 180)), (.5, (206, 160, 118)), (1, (176, 132, 100))]), (.965, .82, 'gas', H_TAN), (.82, .45, 'metal', METAL, dict(rain=.0)), (.45, 0, 'fuzzy', FUZZY)], 5)
def fz(name, cols, seed, w=2048):
    P = ball(w); Q = warp(P, .25, 2.6, seed); f = fbm(Q, 2.8, 7, seed + 1); a, b, i = cells(warp(P, .06, 6, seed + 2), 11, seed + 3); t = np.clip(.34 + .62 * f + .26 * (1 - sm(.15, .5, a)) * (i > .4), 0, 1); put(name, ramp(t, cols)); put(name + ' normal', normal(.6 * f + .25 * (1 - sm(.15, .5, a)) * (i > .4), w * .007))
def saturn():
    c = load('8k_saturn.jpg'); c, f = swirl(c, 4096, 3.5, 15, 61, 5.0, .012); P = ball(4096); co = np.degrees(np.arccos(np.clip(P[..., 1], -1, 1))); az = np.degrees(np.arctan2(P[..., 2], P[..., 0])) % 60 - 30; hexr = 13.2 * math.cos(pi / 6) / np.cos(np.radians(az)); q = co / hexr                       # q = 1 on the jet stream that runs in a hexagon round the north pole
    polar = ramp(np.clip(q, 0, 1.6) / 1.6, [(0, (70, 62, 50)), (.05, (120, 106, 78)), (.18, (166, 146, 100)), (.40, (186, 164, 112)), (.56, (158, 142, 104)), (.625, (206, 188, 140)), (.70, (176, 160, 118)), (1, (190, 172, 126))]); polar = polar * (1 + .05 * fbm(P * np.array([1, .5, 1], np.float32), 30, 5, 64) + .03 * np.sin(q * 60))[..., None]; c = mix(polar, c, sm(1.15, 1.9, q)); put('saturn', tint(sat(np.clip(c, 0, 1) ** 1.5, 1.05), (.88, .84, .76))); l = lum(c); put('saturn normal', shrink(normal(cv2.GaussianBlur(l, (0, 0), 2), 4.), 2048))
    r = cv2.imread(S + '/8k_saturn_ring_alpha.png', cv2.IMREAD_UNCHANGED)[250].astype(np.float32)[:, [2, 1, 0, 3]] / 255; n = 512; rng = np.random.default_rng(6); st = cv2.GaussianBlur(rng.normal(size=(n, 8192)).astype(np.float32), (0, 0), sigmaX=1.2, sigmaY=40, borderType=cv2.BORDER_WRAP if False else cv2.BORDER_REFLECT_101); st = (st + st[::-1]) / 2; st /= st.std(); fine = cv2.GaussianBlur(rng.normal(size=(1, 8192)).astype(np.float32), (0, 0), 1.3); fine /= fine.std()
    bright = .34 + .62 * np.clip(r[None, :, 3], 0, 1) ** .8; al = np.clip(np.clip(r[None, :, 3] * 1.25, 0, 1) ** .72 * (1 + .10 * fine * sm(.02, .2, r[None, :, 3]) + .05 * st), 0, 1); col = np.clip(bright[..., None] * np.array([.93, .845, .72], np.float32) * (1 + .05 * st + .05 * fine)[..., None], 0, 1); put('saturn rings', np.dstack([np.broadcast_to(col, (n, 8192, 3)), al])[:, ::2])
    gas('saturn molecular', H_TAN, 62); liquid_metal('saturn metallic', METAL, 63, bands=1.6); fz('saturn dilute', FUZZY, 65)
    cut('saturn', [(1, .96, 'gas', [(0, (242, 224, 178)), (.5, (214, 184, 132)), (1, (182, 150, 112))]), (.96, .72, 'gas', H_TAN, dict(rain=.10)), (.72, .56, 'metal', METAL, dict(rain=.8)), (.56, 0, 'fuzzy', FUZZY)], 6)
def pale(name, base, stops, seed, spots, spotk):
    """Uranus and Neptune: quiet haze with weak belts and a few methane clouds"""
    w = 4096; P = ball(w); lat = np.degrees(np.arcsin(np.clip(P[..., 1], -1, 1))); f = fbm(warp(P * np.array([1, 7, 1], np.float32), .25, 2, seed), 2.0, 6, seed + 1); g = fbm(warp(P * np.array([1, 3.5, 1], np.float32), .10, 6, seed + 3), 10, 6, seed + 4); s = load(base, w); l = lum(s); l = l - l.mean(); t = np.interp(lat, [-90, -65, -45, -20, 0, 20, 45, 65, 90], spots[0]).astype(np.float32) + .05 * f + .018 * g + spotk * l
    c = ramp(np.clip(t, 0, 1), stops); st = fbm(warp(P * np.array([1, 9, 1], np.float32), .30, 3, seed + 5), 5, 6, seed + 6, 1); band = sum(np.exp(-((lat - a) / b) ** 2) for a, b in spots[1]); al = np.clip(sm(.66, .92, st) * band * sm(.05, .35, fbm(P, 2.2, 3, seed + 8)), 0, 1) * spots[2]; c = mix(c, np.array([.95, .98, 1.], np.float32), al); put(name, c); put(name + ' normal', shrink(normal(cv2.GaussianBlur(.4 * f + .5 * al, (0, 0), 2), 3.), 2048))
def uranus():
    pale('uranus', '2k_uranus.jpg', [(0, (66, 116, 132)), (.35, (92, 152, 164)), (.62, (122, 180, 188)), (.85, (160, 206, 208)), (1, (196, 226, 224))], 71, ([.40, .46, .60, .44, .34, .42, .60, .82, .94], [(35, 4), (-38, 3)], .55), .25)
    gas('uranus gas', H_BLUE, 72); ice_ball('uranus ice', ICE, 73); hot_rock('uranus core', ROCK_HOT, 74)
    cut('uranus', [(1, .955, 'gas', [(0, (208, 238, 238)), (1, (142, 204, 214))]), (.955, .76, 'gas', H_BLUE), (.76, .24, 'ice', ICE), (.24, 0, 'fuzzy', ROCK_HOT)], 7)
def ice_ball(name, cols, seed, w=2048):
    P = ball(w); Q = warp(P, .22, 2.4, seed); f = fbm(Q, 3, 7, seed + 1); a, b, i = cells(warp(P, .08, 5, seed + 2), 7, seed + 3); e = 1 - sm(0, .08, b - a); r = fbm(Q, 6, 5, seed + 4, 1); put(name, np.clip(ramp(np.clip(.42 + .50 * f + .22 * (i - .5) + .25 * (r - .5), 0, 1), cols) + .10 * e[..., None], 0, 1)); put(name + ' normal', normal(.5 * f + .3 * i + .2 * r - .2 * e, w * .006))
def neptune():
    pale('neptune', '2k_neptune.jpg', [(0, (16, 34, 92)), (.3, (30, 66, 146)), (.55, (52, 104, 182)), (.8, (92, 148, 210)), (1, (190, 218, 240))], 81, ([.30, .36, .42, .50, .56, .52, .42, .36, .32], [(-28, 5), (-45, 4), (24, 5), (-70, 3)], .9), 1.7)
    gas('neptune gas', H_BLUE, 82); ice_ball('neptune ice', ICE, 83); hot_rock('neptune core', ROCK_HOT, 84)
    cut('neptune', [(1, .955, 'gas', [(0, (150, 194, 236)), (1, (96, 160, 210))]), (.955, .82, 'gas', H_BLUE), (.82, .30, 'ice', ICE), (.30, 0, 'fuzzy', ROCK_HOT)], 8)
PLANETS = dict(earth=earth, mars=mars, mercury=mercury, venus=venus, jupiter=jupiter, saturn=saturn, uranus=uranus, neptune=neptune)
