"""Opportunity (MER-B) — internals of the Warm Electronics Box, procedural.

NASA's public Opportunity model is a closed shell, so the inside of the rover body is built here
and merged into assets/models/opportunity.glb by merge_internals.mjs.
Blender Z-up, metres, already in the NASA model's frame (no centring):
glTF (x, y, z) = Blender (x, z, -y); the rover front (robotic arm) is glTF +Z = Blender -Y.
WEB interior roughly x ±0.40, height 0.33–0.62 m, glTF z −0.30…+0.45.

Contents (MER public descriptions): Rover Electronics Module with the RAD6000 flight computer
and motor controllers, two lithium-ion battery packs, X-band small deep-space transponder (SDST)
and solid-state power amplifier, UHF relay radio, inertial measurement unit, radioisotope heater
units, Mini-TES spectrometer under the mast, silica-aerogel insulation.

blender -b --factory-startup --python build_opportunity_internals.py -- --out internals.glb
"""
import math
from pathlib import Path
MODEL_NAME = 'Opportunity_Internals'
KIT = Path(__file__).resolve().parents[1] / 'satellites' / 'satkit.py'
exec(compile(KIT.read_text(), str(KIT), 'exec'))

principled('Aerogel blue', (.42, .58, .9), 0, .35)
_ag = MAT['Aerogel blue']; _ag.node_tree.nodes.get('Principled BSDF').inputs['Alpha'].default_value = .4
try: _ag.surface_render_method = 'BLENDED'
except Exception: _ag.blend_method = 'BLEND'
principled('PCB green', (.05, .35, .12), 0, .5)
principled('Battery cell grey', (.35, .36, .38), .4, .4)

Z0 = .345   # top of the WEB floor

# ---------------------------------------------------------------- aerogel liner
GROUP = group('WEB_Insulation')
box('Aerogel floor liner', (0, -.075, Z0 - .008), (.8, .74, .012), 'Aerogel blue', bevel=.003)
for sx in (-1, 1):
    box('Aerogel side liner', (sx * .395, -.075, .47), (.012, .74, .24), 'Aerogel blue')
for sy in (-1, 1):
    box('Aerogel end liner', (0, -.075 + sy * .365, .47), (.78, .012, .24), 'Aerogel blue')

# ---------------------------------------------------------------- Rover Electronics Module
GROUP = group('Rover_Electronics_Module')
box('REM chassis (RAD6000 computer)', (0, -.05, Z0 + .08), (.30, .22, .16), 'Avionics box (alodine)', bevel=.006)
for k in range(7):
    box('Circuit card edge', (-.12 + k * .04, -.05, Z0 + .165), (.006, .2, .012), 'PCB green')
for k in range(3):
    box('Motor controller board', (-.1 + k * .1, -.05 - .125, Z0 + .06), (.08, .03, .1), 'Avionics box (black)', bevel=.003)
for sx in (-1, 1):
    box('Backplane connector row', (sx * .158, -.05, Z0 + .08), (.012, .18, .03), 'Black paint')
tube('Main harness', [(-.15, -.05, Z0 + .14), (-.24, -.05, Z0 + .2), (-.33, -.05, Z0 + .22)], .01, 'Black Kapton MLI', 8)
tube('Main harness', [(.15, -.05, Z0 + .14), (.24, -.05, Z0 + .2), (.33, -.05, Z0 + .22)], .01, 'Black Kapton MLI', 8)

# ---------------------------------------------------------------- two Li-ion battery packs
GROUP = group('Li_Ion_Batteries')
for sx in (-1, 1):
    cx = sx * .29
    box('Battery pack frame', (cx, -.05, Z0 + .06), (.15, .24, .12), 'Avionics box (black)', bevel=.005)
    for i in range(2):
        for j in range(4):
            cyl('Li-ion cell top', (cx - .035 + i * .07, -.14 + j * .06, Z0 + .12), (cx - .035 + i * .07, -.14 + j * .06, Z0 + .135), .022, 'Battery cell grey', 16)
    box('Battery heater strip', (cx, -.05, Z0 + .002), (.13, .22, .004), 'Kapton tape amber')

# ---------------------------------------------------------------- telecom (rear of the WEB)
GROUP = group('Telecom_Radios')
box('X-band transponder (SDST)', (-.22, .2, Z0 + .05), (.16, .12, .1), 'Avionics box (grey)', bevel=.004)
box('X-band power amplifier (SSPA)', (-.03, .2, Z0 + .045), (.14, .12, .09), 'Avionics box (alodine)', bevel=.004)
for k in range(6):
    box('Amplifier cooling fin', (-.03 - .055 + k * .022, .2, Z0 + .1), (.004, .11, .02), 'Anodised aluminium')
box('UHF relay radio', (.18, .2, Z0 + .045), (.14, .12, .09), 'Avionics box (grey)', bevel=.004)
for x in (-.22, -.03, .18):
    tube('Antenna coax', [(x, .2, Z0 + .1), (x, .24, Z0 + .2), (x * .6, .26, Z0 + .29)], .005, 'Copper harness', 6)

# ---------------------------------------------------------------- IMU + radioisotope heaters
GROUP = group('IMU_and_Heaters')
box('Inertial measurement unit', (.2, -.3, Z0 + .05), (.1, .1, .1), 'Avionics box (black)', bevel=.006)
for k in range(8):
    a = k * math.pi / 4
    p = Vector((.0, -.05, Z0 + .03)) + Vector((math.cos(a) * .2, math.sin(a) * .17, 0))
    if k in (0, 4):
        p = Vector((math.cos(a) * .36, -.05 + .28, Z0 + .03))
    cyl('Radioisotope heater unit', p, p + Vector((0, 0, .032)), .013, 'Titanium', 16)

# ---------------------------------------------------------------- Mini-TES under the mast
GROUP = group('Mini_TES')
box('Mini-TES spectrometer', (-.08, -.3, Z0 + .07), (.2, .12, .14), 'Avionics box (alodine)', bevel=.006)
cyl('Mini-TES telescope barrel', (-.08, -.3, Z0 + .14), (-.08, -.3, Z0 + .26), .035, 'Black paint', 24)
cyl('Periscope to the mast mirror', (-.08, -.3, Z0 + .26), (-.071, -.366, .66), .018, 'Anodised aluminium', 16)
box('Mini-TES electronics card', (-.08, -.225, Z0 + .05), (.18, .02, .09), 'PCB green')

EXPORT_SRC = EXPORT_SRC.replace('ROOT.location = -(mn + mx) / 2', 'pass')
export()
