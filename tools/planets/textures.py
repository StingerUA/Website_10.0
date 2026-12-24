#!/usr/bin/env python3
"""Seamless equirectangular textures for the planet interiors. usage: textures.py <out folder>"""
import sys, os
import numpy as np
from PIL import Image
W, H = 1024, 512
out = sys.argv[1]; os.makedirs(out, exist_ok=True)
lon, lat = np.meshgrid((np.arange(W) + .5) / W * 2 * np.pi, (np.arange(H) + .5) / H * np.pi)
P = np.stack([np.sin(lat) * np.cos(lon), np.cos(lat), np.sin(lat) * np.sin(lon)], -1).astype(np.float32)


def noise(p, freq, seed, waves=26):
    """smooth noise on the sphere: sum of random plane waves (no seams, no pole pinching)"""
    r = np.random.default_rng(seed); d = r.normal(size=(waves, 3)); d /= np.linalg.norm(d, axis=1, keepdims=True)
    v = np.zeros(p.shape[:2], np.float32)
    for k in range(waves): v += np.sin(p @ (d[k] * freq * r.uniform(.7, 1.3)).astype(np.float32) + r.uniform(0, 6.28))
    return v / np.sqrt(waves / 2)


def fbm(p, freq, seed, octs=5, gain=.55):
    v = 0; a = 1; s = 0
    for o in range(octs): v = v + a * noise(p, freq * 2 ** o, seed + o); s += a * a; a *= gain
    return v / np.sqrt(s)


def warp(p, k, seed, f=3):
    return p + k * np.stack([noise(p, f, seed + i, 14) for i in range(3)], -1)


def ramp(v, stops):
    v = np.clip(v, 0, 1); xs = [s[0] for s in stops]
    return np.stack([np.interp(v, xs, [s[1][c] for s in stops]) for c in range(3)], -1)


def norm(v): lo, hi = np.percentile(v, [1, 99]); return np.clip((v - lo) / (hi - lo), 0, 1)
def save(n, c): Image.fromarray((np.clip(c, 0, 1) * 255).astype(np.uint8)).save(f'{out}/{n}.webp', quality=88, method=6); print(n)


# hot rock: convection cells, dark plumes, bright seams
v = fbm(warp(P, .28, 11), 5, 21); ridge = 1 - np.abs(noise(warp(P, .35, 31), 7, 41)); m = norm(v) * .62 + norm(ridge) ** 3 * .38
save('mantle', ramp(m, [(0, (.23, .05, .02)), (.35, (.55, .14, .04)), (.65, (.86, .32, .07)), (1, (1, .66, .24))]))
save('mantle_dark', ramp(m, [(0, (.14, .07, .05)), (.4, (.36, .17, .09)), (.75, (.62, .30, .13)), (1, (.88, .52, .24))]))
# liquid iron: long swirls
v = norm(fbm(warp(P * [1, 2.2, 1], .5, 51, 2.5), 4, 61, 4))
save('outer_core', ramp(v, [(0, (.72, .20, .02)), (.4, (.97, .46, .06)), (.75, (1, .72, .22)), (1, (1, .93, .62))]))
# solid iron
v = norm(fbm(P, 9, 71, 5) + .6 * (1 - np.abs(noise(P, 14, 77))))
save('inner_core', ramp(v, [(0, (.86, .60, .26)), (.5, (1, .86, .52)), (1, (1, .98, .86))]))
# rock crust seen from below / volcanic surface
v = norm(fbm(warp(P, .15, 81), 7, 91, 6))
save('crust', ramp(v, [(0, (.17, .12, .09)), (.5, (.36, .27, .20)), (1, (.60, .48, .37))]))
cr = norm(1 - np.abs(noise(warp(P, .2, 95), 9, 97))) ** 9
save('venus_surface', ramp(v, [(0, (.24, .10, .04)), (.45, (.55, .27, .10)), (.8, (.80, .47, .19)), (1, (.95, .70, .36))]) + cr[..., None] * np.array([.35, .16, .03]))
# giant planets
band = np.sin(P[..., 1] * 17 + 1.6 * noise(warp(P, .2, 101), 3, 103)); v = norm(band * .6 + fbm(warp(P * [1, 3, 1], .3, 105), 4, 107))
save('molecular_h', ramp(v, [(0, (.44, .33, .25)), (.5, (.70, .57, .44)), (1, (.92, .83, .69))]))
save('molecular_h_cool', ramp(v, [(0, (.27, .47, .58)), (.5, (.47, .68, .77)), (1, (.78, .91, .94))]))
v = norm(fbm(warp(P * [1, 2.6, 1], .55, 111, 2.2), 3.5, 113, 5))
save('metallic_h', ramp(v, [(0, (.23, .28, .40)), (.45, (.48, .56, .70)), (.8, (.74, .81, .90)), (1, (.96, .98, 1))]))
v = norm(fbm(warp(P, .4, 121), 4, 123, 5) + .5 * noise(P, 22, 127))
save('ice_mantle', ramp(v, [(0, (.03, .16, .31)), (.45, (.08, .38, .56)), (.8, (.31, .66, .78)), (1, (.76, .94, .97))]))
v = norm(fbm(warp(P, .3, 131), 4, 133, 5))
save('dilute_core', ramp(v, [(0, (.30, .15, .10)), (.45, (.60, .33, .17)), (.8, (.86, .60, .33)), (1, (.98, .85, .62))]))
c = norm(1 - np.abs(noise(warp(P, .25, 141), 6, 143))) ** 7; v = norm(fbm(P, 8, 145, 5))
save('rock_core', ramp(v, [(0, (.11, .08, .07)), (1, (.38, .28, .22))]) + c[..., None] * np.array([1, .45, .08]))
