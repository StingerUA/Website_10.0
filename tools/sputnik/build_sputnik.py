"""Sputnik 1 (PS-1, USSR 1957) — detailed procedural model.

Published data: polished aluminium-alloy sphere 58 cm in diameter made of two hemispheres joined by
36 bolts at an equatorial flange; four whip antennas in two pairs (2.4 m and 2.9 m) mounted on the
front hemisphere and swept back; spring-loaded antenna hinges; pressurised with nitrogen (fill
valve). Units metres (real size), glTF Y-up, flight direction +X.
Representative educational model, not engineering CAD.

blender -b --factory-startup --python build_sputnik.py -- --out sputnik.glb
"""
import math
from pathlib import Path
MODEL_NAME = 'Sputnik-1'
MODEL_SOURCE = 'AlbaSpace procedural reconstruction, 2026-12; references: published PS-1 dimensions and museum replicas'
KIT = Path(__file__).resolve().parents[1] / 'satellites' / 'satkit.py'
exec(compile(KIT.read_text(), str(KIT), 'exec'))

def tex_brushed():
    n = TEX; r = np.random.default_rng(5)
    streak = np.repeat(r.normal(0, 1, (n, 1)), n, axis=1).astype(np.float32)
    streak = (streak - streak.min()) / (np.ptp(streak) + 1e-6)
    tone = smooth_noise(n, 3, 3, 8)
    v = .86 + .06 * streak + .04 * tone
    return img('Polished AMG6 color', np.dstack([v, v, v * 1.01]))
principled('Polished aluminium (AMG6)', metal=1.0, rough=.07, tex=tex_brushed())
principled('Antenna steel', (.78, .78, .8), 1.0, .2)

R = .29
GROUP = group('Sphere')
ax = Vector((1, 0, 0))
# two hemispheres, slightly separated by the flange
for s, name in ((1, 'Front hemisphere (heat shield)'), (-1, 'Rear hemisphere')):
    prof = [(r, s * (.004 + R * math.cos(t))) for r, t in zip([R * math.sin(t) for t in np.linspace(0.0005, math.pi / 2, 48)], np.linspace(0.0005, math.pi / 2, 48))]
    lathe(name, (0, 0, 0), ax, prof, 'Polished aluminium (AMG6)', 128)
lathe('Equatorial flange', (-.006, 0, 0), ax, [(R - .01, 0), (R + .012, 0), (R + .012, .012), (R - .01, .012)], 'Polished aluminium (AMG6)', 128)
for k in range(36):
    a = k * 2 * math.pi / 36
    for sgn in (-1, 1):
        p = Vector((sgn * .006, (R + .005) * math.cos(a), (R + .005) * math.sin(a)))
        cyl('Flange bolt' if sgn > 0 else 'Flange nut', p, p + Vector((sgn * .007, 0, 0)), .0055, 'Titanium', 6)
# nitrogen fill valve on the rear pole
cyl('Fill valve boss', (-R - .002, 0, 0), (-R - .018, 0, 0), .018, 'Polished aluminium (AMG6)', 24)
cyl('Fill valve cap', (-R - .018, 0, 0), (-R - .028, 0, 0), .011, 'Titanium', 16)

# four swept-back whip antennas, two pairs: 2.4 m and 2.9 m
GROUP = group('Antennas')
for k, length in enumerate((2.4, 2.9, 2.4, 2.9)):
    az = math.pi / 4 + k * math.pi / 2
    polar = math.radians(52)  # base position on the front hemisphere
    n = Vector((math.cos(polar), math.sin(polar) * math.cos(az), math.sin(polar) * math.sin(az)))
    base = n * R
    sweep = math.radians(35)  # antennas sweep back at ~35 deg to the flight axis
    d = Vector((-math.cos(sweep), math.sin(sweep) * math.cos(az), math.sin(sweep) * math.sin(az))).normalized()
    lathe('Antenna socket', base - n * .004, n, [(.022, 0), (.022, .02), (.016, .03), (.012, .045)], 'Polished aluminium (AMG6)', 32)
    hinge = base + n * .045
    cyl('Hinge pin', hinge - d.cross(n).normalized() * .016, hinge + d.cross(n).normalized() * .016, .007, 'Titanium', 12)
    tube('Hinge spring', [hinge + n * .004 + Vector((0, math.cos(t * 9) * .01, math.sin(t * 9) * .01)) + d * (t * .03) for t in np.linspace(0, 1, 40)], .002, 'Antenna steel', 6)
    # tapered rod in segments (8 mm -> 3 mm)
    segs = 12
    for i in range(segs):
        a = hinge + d * (length * i / segs); b = hinge + d * (length * (i + 1) / segs)
        r = .004 - .0025 * i / segs
        cyl('Whip antenna %.1f m' % length, a, b, r, 'Antenna steel', 10, cap=(i == segs - 1))
    lathe('Antenna tip', hinge + d * length, d, [(.0016, 0), (.0035, .006), (0, .012)], 'Antenna steel', 12)

export()
