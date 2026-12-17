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
ax = Vector((1, 0, 0))
principled('Relay red', (.7, .08, .05), 0, .45)
principled('Relay blue', (.06, .22, .7), 0, .45)
principled('Bakelite brown', (.28, .12, .05), 0, .55)
def hemisphere(name, s, radius, mat):
    prof = [(radius * math.sin(t), s * (.004 + radius * math.cos(t))) for t in np.linspace(0.0005, math.pi / 2, 48)]
    lathe(name, (0, 0, 0), ax, prof, mat, 128)

# outer front shell (heat shield, 1 mm)
GROUP = group('Front_Shell')
hemisphere('Front hemisphere (heat shield)', 1, R, 'Polished aluminium (AMG6)')
lathe('Front flange ring', (0, 0, 0), ax, [(R - .01, 0), (R + .012, 0), (R + .012, .006), (R - .01, .006)], 'Polished aluminium (AMG6)', 128)

# inner hermetic front hemisphere (2 mm AMG6, pressurised with nitrogen)
GROUP = group('Inner_Pressure_Shell')
hemisphere('Inner hermetic hemisphere', 1, R - .012, 'Anodised aluminium')
for k in range(12):
    a = k * 2 * math.pi / 12
    box('Shell stiffener', (.12, (R - .05) * math.cos(a) * .85, (R - .05) * math.sin(a) * .85), (.12, .012, .012), 'Anodised aluminium')

# rear hemisphere with flange bolts and the nitrogen fill valve
GROUP = group('Rear_Hemisphere')
hemisphere('Rear hemisphere', -1, R, 'Polished aluminium (AMG6)')
lathe('Rear flange ring', (-.006, 0, 0), ax, [(R - .01, 0), (R + .012, 0), (R + .012, .006), (R - .01, .006)], 'Polished aluminium (AMG6)', 128)
for k in range(36):
    a = k * 2 * math.pi / 36
    for sgn in (-1, 1):
        p = Vector((sgn * .006, (R + .005) * math.cos(a), (R + .005) * math.sin(a)))
        cyl('Flange bolt' if sgn > 0 else 'Flange nut', p, p + Vector((sgn * .007, 0, 0)), .0055, 'Titanium', 6)
cyl('Fill valve boss', (-R - .002, 0, 0), (-R - .018, 0, 0), .018, 'Polished aluminium (AMG6)', 24)
cyl('Fill valve cap', (-R - .018, 0, 0), (-R - .028, 0, 0), .011, 'Titanium', 16)

# silver-zinc batteries: about 51 kg of the 83.6 kg satellite
GROUP = group('Batteries')
lathe('Instrument container ring', (-.06, 0, 0), ax, [(.2, 0), (.215, 0), (.215, .012), (.2, .012)], 'Anodised aluminium', 64)
for k in range(3):
    a = k * 2 * math.pi / 3 + math.pi / 6
    c = Vector((-.14, math.cos(a) * .105, math.sin(a) * .105))
    box('Silver-zinc battery block', c, (.15, .1, .1), 'Black paint', bevel=.006)
    for j in range(3):
        cyl('Battery terminal', c + Vector((.075, -.03 + j * .03, .02)), c + Vector((.088, -.03 + j * .03, .02)), .006, 'Copper harness', 8)
    box('Battery strap', c, (.155, .104, .014), 'Kapton tape amber')

# D-200 radio transmitter: two channels, 20.005 and 40.002 MHz, 1 W each
GROUP = group('Radio_Transmitter')
box('D-200 transmitter chassis', (.04, 0, .05), (.12, .16, .09), 'Avionics box (grey)', bevel=.005)
for j in range(4):
    x, y = .02 + (j % 2) * .04, -.04 + (j // 2) * .08
    cyl('Vacuum tube', (x, y, .095), (x, y, .14), .011, 'Lens glass', 16)
    cyl('Tube socket', (x, y, .094), (x, y, .1), .014, 'Bakelite brown', 16)
box('Telemetry switching unit', (.04, 0, -.05), (.1, .12, .06), 'Avionics box (black)', bevel=.004)
for k in range(4):
    a = math.pi / 4 + k * math.pi / 2
    tube('Antenna feed cable', [(.1, 0, .05), (.15, math.cos(a) * .08, .05 + math.sin(a) * .05), (.2, math.cos(a) * .15, math.sin(a) * .15)], .003, 'Copper harness', 6)

# thermal control: fan, thermal switch and pressure switch
GROUP = group('Thermal_Control')
cyl('Ventilation fan housing', (.13, 0, -.12), (.17, 0, -.12), .045, 'Black paint', 32)
for k in range(6):
    a = k * math.pi / 3
    box('Fan blade', (.172, math.cos(a) * .022, -.12 + math.sin(a) * .022), (.004, .03, .01), 'Anodised aluminium')
box('Thermal switch', (.13, .1, -.07), (.05, .04, .04), 'Relay red', bevel=.004)
box('Pressure switch', (.13, -.1, -.07), (.05, .04, .04), 'Relay blue', bevel=.004)

# four swept-back whip antennas, two pairs: 2.4 m and 2.9 m
for k, length in enumerate((2.4, 2.9, 2.4, 2.9)):
    GROUP = group('Antenna_%d' % (k + 1))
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
