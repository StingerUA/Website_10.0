"""python3 textures.py <folder with source maps> <out folder> [planets]
Maps for the detailed planets: surface, relief, clouds, spheres of the layers inside and the cross-section of the whole planet.
Sources: Solar System Scope (CC BY 4.0, solarsystemscope.com/textures), NASA Blue Marble and GEBCO relief, NASA MOLA (Mars) and Magellan (Venus) altimetry."""
import sys, os, ctypes, math, numpy as np, cv2
S, OUT = sys.argv[1], sys.argv[2]; os.makedirs(OUT, exist_ok=True); lib = ctypes.CDLL(S + '/noise.so'); F = np.ctypeslib.ndpointer(np.float32, flags='C'); pi = math.pi; ONLY = sys.argv[3:]
lib.fbm.argtypes = [F, ctypes.c_long, ctypes.c_float, ctypes.c_int, ctypes.c_float, ctypes.c_float, ctypes.c_uint32, ctypes.c_int, F]; lib.cells.argtypes = [F, ctypes.c_long, ctypes.c_float, ctypes.c_uint32, F, F, F]
def fbm(P, f, o=6, seed=1, mode=0, gain=.5, lac=2.03): P = np.ascontiguousarray(P, np.float32); r = np.empty(P.shape[:-1], np.float32); lib.fbm(P.reshape(-1, 3), r.size, f, o, lac, gain, seed, mode, r); return r
def cells(P, f, seed=1): P = np.ascontiguousarray(P, np.float32); a, b, c = (np.empty(P.shape[:-1], np.float32) for _ in range(3)); lib.cells(P.reshape(-1, 3), a.size, f, seed, a, b, c); return a, b, c
def warp(P, k, f, seed=50, o=3): return P + k * np.stack([fbm(P, f, o, seed + 10 * i) for i in range(3)], -1)
def ball(w): h = w // 2; a = ((np.arange(w, dtype=np.float32) + .5) / w - .5) * 2 * pi; t = (np.arange(h, dtype=np.float32) + .5) / h * pi; a, t = np.meshgrid(a, t); return np.stack([np.sin(t) * np.cos(a), np.cos(t), -np.sin(t) * np.sin(a)], -1).astype(np.float32)
def disc(n): z, y = np.meshgrid((np.arange(n, dtype=np.float32) + .5) / n * 2.1 - 1.05, 1.05 - (np.arange(n, dtype=np.float32) + .5) / n * 2.1); return z, y, np.hypot(z, y), np.arctan2(z, y)      # picture of the cut: r = 1.05 at the edge
def ramp(v, stops): x = [s[0] for s in stops]; c = np.array([s[1] for s in stops], np.float32) / 255; return np.stack([np.interp(v, x, c[:, k]).astype(np.float32) for k in range(3)], -1)
def sm(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def mix(a, b, t): return a + (b - a) * (t[..., None] if np.ndim(t) == 2 and np.ndim(a) == 3 or np.ndim(t) == 2 and np.ndim(b) == 3 else t)
def load(f, w=None, ch=3): a = cv2.imread(f'{S}/{f}', cv2.IMREAD_COLOR if ch == 3 else cv2.IMREAD_GRAYSCALE); a = cv2.resize(a, (w, w // 2), interpolation=cv2.INTER_AREA if a.shape[1] >= w else cv2.INTER_LANCZOS4) if w else a; return (a[..., ::-1] if ch == 3 else a).astype(np.float32) / 255
def put(name, a, q=None): a = np.clip(a, 0, 1); a = (a * 255 + .5).astype(np.uint8); cv2.imwrite(f'{OUT}/{name}.png', a if a.ndim == 2 else a[..., ::-1] if a.shape[2] == 3 else a[..., [2, 1, 0, 3]], [cv2.IMWRITE_PNG_COMPRESSION, 1]); print(' ', name, a.shape[1], a.shape[0])
def lum(c): return c @ np.array([.3, .59, .11], np.float32)
def sat(c, k): l = lum(c)[..., None]; return l + (c - l) * k
def gradx(h, wrap): return (np.roll(h, -1, 1) - np.roll(h, 1, 1)) / 2 if wrap else np.gradient(h, axis=1)
def normal(h, k, sphere=True):
    """tangent-space relief; k = height of 1.0 in map pixels; on a sphere the steps along a parallel get shorter towards the poles"""
    dx, dy = gradx(h, sphere) * k, np.gradient(h, axis=0) * k
    if sphere: dx = dx / np.maximum(np.sin((np.arange(h.shape[0], dtype=np.float32) + .5) / h.shape[0] * pi), .08)[:, None]
    n = np.stack([-dx, dy, np.ones_like(h)], -1); return n / np.linalg.norm(n, axis=-1, keepdims=True) * .5 + .5
def shrink(a, w): return cv2.resize(a, (w, a.shape[0] * w // a.shape[1]), interpolation=cv2.INTER_AREA)
def mr(ro, me=0.): z = np.zeros_like(ro); return np.stack([z, ro, z + me], -1)

# ================================================================ spheres of the layers
def hot_rock(name, hot, seed, w=2048):
    """top of the mantle: dark plates of rock parted by glowing seams, fine grain"""
    P = ball(w); Q = warp(P, .16, 2.2, seed); a, b, i = cells(warp(Q, .10, 5, seed + 60, 5), 3.6, seed); a2, b2, i2 = cells(warp(P, .06, 7, seed + 3, 5), 13, seed + 1); seam = (1 - sm(.0, .13, b - a)) * sm(-.45, .35, fbm(P, 2.6, 4, seed + 66)); seam2 = 1 - sm(.0, .12, b2 - a2); g = fbm(P, 9, 7, seed + 5); flow = fbm(Q, 2.4, 5, seed + 7); fine = fbm(P, 60, 4, seed + 8)
    t = np.clip(.40 + .72 * flow + .26 * g + .42 * seam ** 2 + .20 * seam2 ** 2 * sm(-.05, .35, flow) + .09 * fine + .08 * (i - .5), 0, 1); c = ramp(t, hot); h = .5 * g + .12 * fine + .30 * flow - .30 * seam - .12 * seam2; put(name, c); put(name + ' normal', normal(h, w * .0055)); return h
def liquid_metal(name, cols, seed, w=2048, bands=1.):
    """liquid outer core or metallic hydrogen: eddies drawn out along the turning of the planet"""
    P = ball(w); A = P * np.array([1, 1 + bands, 1], np.float32); Q = warp(warp(A, .30, 1.8, seed), .10, 6, seed + 40); f = fbm(Q, 3.2, 7, seed + 2); r = fbm(Q, 5, 5, seed + 9, 1); t = np.clip(.5 + .62 * f + .30 * (r - .55), 0, 1); put(name, ramp(t, cols)); put(name + ' normal', normal(.6 * f + .3 * r, w * .008))
def crystal(name, cols, seed, w=2048):
    """solid inner core: giant crystals of iron with different sheen"""
    P = ball(w); Q = warp(P, .06, 5, seed); a, b, i = cells(Q, 5.5, seed); a2, b2, i2 = cells(Q, 17, seed + 2); e, e2 = 1 - sm(0, .06, b - a), 1 - sm(0, .06, b2 - a2); g = fbm(P, 24, 5, seed + 4); t = np.clip(.52 + .30 * (i - .5) + .20 * (i2 - .5) + .30 * g + .10 * e + .05 * e2, 0, 1); put(name, ramp(t, cols)); put(name + ' normal', normal(.30 * i + .14 * i2 + .12 * g + .05 * e, w * .0035))
def gas(name, cols, seed, w=2048, shear=5.):
    """deep gas: soft banks of cloud drawn out along the parallels"""
    P = ball(w); A = P * np.array([1, shear, 1], np.float32); Q = warp(warp(A, .45, .9, seed), .12, 4, seed + 30); f = fbm(Q, 1.7, 7, seed + 1); g = fbm(P * np.array([1, 9, 1], np.float32), 1.3, 4, seed + 2); put(name, ramp(np.clip(.5 + .55 * f + .35 * g, 0, 1), cols)); put(name + ' normal', normal(.5 * f, w * .004))

# ================================================================ cross-sections: one picture for all layers of a planet, z to the right, north up
N = 4096
def cut(name, layers, seed, n=N):
    """layers from the outside in: (r1, r2, kind, colours, extra)"""
    z, y, r, th = disc(n); P = np.stack([z, y, np.full_like(z, seed * .37)], -1); C = np.zeros((n, n, 3), np.float32); H = np.zeros((n, n), np.float32); P1 = warp(P, .05, 4, seed); fine = fbm(P, 90, 5, seed + 1, 0, .62); mid = fbm(warp(P1, .03, 16, seed + 3), 11, 8, seed + 2, 0, .60)
    for r1, r2, kind, cols, *ex in layers:
        ex = ex[0] if ex else {}; m = (r <= r1 + .004) & (r >= r2 - .004); iy, ix = np.where(m); y0, y1, x0, x1 = iy.min(), iy.max() + 1, ix.min(), ix.max() + 1; s = np.s_[y0:y1, x0:x1]; p, p1, rr, tt = P[s], P1[s], r[s], th[s]; u = np.clip((r1 - rr) / (r1 - r2), 0, 1); fi, md = fine[s], mid[s]; cyl = lambda k, kr, sd: np.stack([np.cos(tt) * k, np.sin(tt) * k, rr * kr + sd], -1).astype(np.float32)     # noise drawn out along the radius when kr is small
        if kind == 'rock':                                   # bedded crust: sediments, granite, basalt, sharp foot
            wob = .10 * fbm(cyl(9, 2, seed), 1, 5, seed + 11); v = u + wob; bed = np.sin((v * 34 + 5 * fbm(cyl(20, 6, 1.), 1, 4, seed + 12)) * 2) * .5 + .5; a, b, i = cells(p * np.array([1, 1, 1], np.float32), 95, seed + 4); t = v + .05 * md; c = ramp(np.clip(t, 0, 1), cols) * (1 + .22 * (bed - .5) * (1 - sm(.35, .8, v)) + .30 * fi + .16 * (i - .5) * sm(.2, .6, v))[..., None]; h = .30 * bed * (1 - sm(.35, .8, v)) + .5 * fi + .3 * i + .3 * md
        elif kind == 'mantle':                               # slow convection: hot plumes rise from the core, cold slabs sink from the crust
            k = ex.get('plumes', 5); q = warp(cyl(1.0, .55, seed), .35, 1.6, seed + 20, 4); hot = fbm(q, k * .42, 5, seed + 21, 1, .45); cold = fbm(warp(cyl(1.0, .45, seed + 5), .30, 1.9, seed + 25, 4), k * .5, 5, seed + 26, 1, .45); roll = fbm(warp(p, .22, 2.4, seed + 28), 3.0, 6, seed + 29)
            t = u * .64 + .13 + .32 * sm(.50, .95, hot) * (.40 + .60 * u) - .30 * sm(.60, .95, cold) * (1.05 - u) + .24 * roll + .16 * md + .05 * fi
            for d, w_, k_ in ex.get('steps', ()): t = t + k_ * sm(d - w_, d + w_, u + .012 * roll)
            c = ramp(np.clip(t, 0, 1), cols); a, b, i = cells(p1[...], 42, seed + 30); c = c * (1 + .16 * fi + .12 * (i - .5) * (1 - u))[..., None]; h = .45 * md + .3 * fi + .20 * i * (1 - u) + .3 * roll
        elif kind == 'liquid':                               # turning columns and eddies of liquid metal
            q = warp(warp(p * np.array([1.0, .42, 1], np.float32), .20, 3.2, seed + 31, 4), .06, 11, seed + 33); f = fbm(q, 5.2, 7, seed + 34); g = fbm(q, 9, 5, seed + 35, 1); t = ex.get('a', .30) + ex.get('b', .45) * u + .50 * f + .26 * (g - .55); c = ramp(np.clip(t, 0, 1), cols); h = .5 * f + .35 * g
        elif kind == 'crystal':
            q = warp(p, .02, 9, seed + 41); a, b, i = cells(q * np.array([1.5, .8, 1], np.float32), 15, seed + 42); a2, b2, i2 = cells(q, 46, seed + 43); e = 1 - sm(0, .07, b - a); str_ = np.sin((p[..., 0] * np.cos(i * 6.28) + p[..., 1] * np.sin(i * 6.28)) * 420 + i * 40) * .5 + .5; t = .34 + .46 * u + .26 * (i - .5) + .12 * (i2 - .5) + .05 * e + .05 * str_ + .14 * md; c = ramp(np.clip(t, 0, 1), cols); h = .40 * i + .16 * i2 + .05 * str_ + .2 * md
        elif kind == 'gas':                                  # pressure grows: cloud banks on top, then smooth thick fluid
            f = fbm(np.stack([np.cos(tt) * 1.2, np.sin(tt) * 1.2, rr * 14], -1).astype(np.float32) + .5 * np.stack([fbm(p, 4, 4, seed + 44)] * 3, -1), 2.2, 6, seed + 45); rain = fbm(cyl(26, 1.6, seed), 1, 4, seed + 46); t = u * .80 + .10 + .22 * f * (1 - .5 * u) + ex.get('rain', 0) * sm(.1, .5, rain) * u + .03 * fi; c = ramp(np.clip(t, 0, 1), cols); h = .5 * f * (1 - .6 * u)
        elif kind == 'metal':                                # metallic hydrogen
            q = warp(warp(p * np.array([1, .5, 1], np.float32), .20, 2.6, seed + 51, 4), .05, 12, seed + 52); f = fbm(q, 4.2, 7, seed + 53); g = fbm(q, 8, 5, seed + 54, 1); drop = cells(p * np.array([1, .45, 1], np.float32), 60, seed + 55)[0]; t = .18 + .42 * u + .46 * f + .24 * (g - .55); c = ramp(np.clip(t, 0, 1), cols); d = ex.get('rain', 0) * (1 - sm(.10, .20, drop)) * (1 - u); c = mix(c, np.array([1., .93, .74], np.float32), d); h = .5 * f + .3 * g + .4 * d
        elif kind == 'fuzzy':                                # diluted core: rock and ice dissolved in hydrogen
            f = fbm(warp(p, .16, 3.4, seed + 61, 4), 5, 7, seed + 62); a, b, i = cells(warp(p, .03, 9, seed + 63), 26, seed + 64); lump = (1 - sm(.18, .5, a)) * (i > .45); t = .06 + .72 * u + .40 * f + .22 * lump * (.3 + u); c = ramp(np.clip(t, 0, 1), cols) * (1 + .10 * fi)[..., None]; h = .4 * f + .45 * lump + .2 * fi
        elif kind == 'ice':                                  # hot dense "ices": water, ammonia and methane; needles of superionic ice deeper
            q = warp(p, .12, 3, seed + 71, 4); f = fbm(q, 4.5, 6, seed + 72); a, b, i = cells(warp(cyl(5.0, 9, seed), .10, 3, seed + 73), 2.4, seed + 74); e = 1 - sm(0, .10, b - a); rd = fbm(p, 7, 5, seed + 75, 1); t = .10 + .60 * u + .36 * f + .20 * (i - .5) * sm(.15, .5, u) + .22 * (rd - .5); c = ramp(np.clip(t, 0, 1), cols); c = c + (.10 * e * sm(.15, .5, u))[..., None]; h = .4 * f + .35 * i * sm(.15, .5, u) - .3 * e * sm(.15, .5, u) + .25 * rd
        a_ = np.clip((np.minimum(r1 - rr, rr - r2) + .0006) / .0006, 0, 1) if r2 > 0 else np.clip((r1 - rr + .0006) / .0006, 0, 1); C[s] = np.where(m[s][..., None], C[s] * (1 - a_[..., None]) + c * a_[..., None], C[s]); H[s] = np.where(m[s], h, H[s])
    put(name + ' cut', C); put(name + ' cut normal', shrink(normal(cv2.GaussianBlur(H, (0, 0), 1.), n * .0035, False).astype(np.float32), n // 2))
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'recipes.py')).read())
for k, f in PLANETS.items():
    if not ONLY or k in ONLY: print(k); f()
