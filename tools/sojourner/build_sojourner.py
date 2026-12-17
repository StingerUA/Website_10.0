"""Sojourner (Mars Pathfinder microrover, NASA/JPL 1997) — detailed procedural model.

Published dimensions: 65 cm long, 48 cm wide, 30 cm high; 13 cm diameter x 7.9 cm wide aluminium
wheels with serrated stainless-steel cleats; rocker-bogie suspension (no springs); 0.22 m2 GaAs/Ge
solar panel on top; front stereo cameras and laser stripers; rear colour camera and APXS on its
deployment mechanism; UHF antenna. Units metres (real size), glTF Y-up, front = +X.
Representative educational model, not engineering CAD.

blender -b --factory-startup --python build_sojourner.py -- --out sojourner.glb
"""
import math
from pathlib import Path
MODEL_NAME = 'Sojourner'
MODEL_SOURCE = 'AlbaSpace procedural reconstruction, 2026-12; references: NASA/JPL Mars Pathfinder rover data and photos'
KIT = Path(__file__).resolve().parents[1] / 'satellites' / 'satkit.py'
exec(compile(KIT.read_text(), str(KIT), 'exec'))

principled('Gold anodised (WEB)', (.86, .62, .26), 1.0, .32)
principled('Wheel aluminium (dark)', (.08, .08, .09), .6, .5)
principled('Sojourner GaAs cells', (1, 1, 1), .55, .22, tex=MAT['Solar cells'].node_tree.nodes['Image Texture'].image)
principled('Stainless cleat', (.75, .76, .78), 1.0, .3)
principled('Panel frame white', (.9, .9, .88), 0, .5)
principled('Camera black', (.03, .03, .035), .2, .4)
principled('Laser window red', (.5, .03, .02), .2, .15)

WR, WW = .065, .079            # wheel radius / width (13 cm x 7.9 cm)
TRACK = .48 / 2 - WW / 2       # wheel centre y so the outer width is 48 cm
XF, XM, XR = .255, .035, -.255  # front / middle / rear wheel x (65 cm overall)

# ---------------------------------------------------------------- wheels
def wheel(name, x, side, steer=False):
    global GROUP
    GROUP = group(name)
    c = Vector((x, side * TRACK, WR)); a = Vector((0, 1, 0))
    lathe('Wheel rim', c - a * WW / 2, a, [(WR - .006, 0), (WR - .004, .004), (WR - .004, WW - .004), (WR - .006, WW)], 'Wheel aluminium (dark)', 48)
    for s in (-1, 1):
        lathe('Wheel side disc', c + a * s * (WW / 2 - .002), a * s, [(WR - .006, 0), (.03, .006), (.018, .01)], 'Wheel aluminium (dark)', 48)
        cyl('Hub cap', c + a * s * (WW / 2 + .004), c + a * s * (WW / 2 + .012), .016, 'Anodised aluminium', 24)
        for k in range(6):  # lightening holes on the side disc
            ang = k * math.pi / 3
            p = c + a * s * (WW / 2 + .0035) + Vector((math.cos(ang) * .04, 0, math.sin(ang) * .04))
            cyl('Lightening hole', p, p + a * s * .001, .008, 'Camera black', 12)
    for k in range(32):  # serrated stainless cleats
        ang = k * 2 * math.pi / 32
        p = c + Vector((math.cos(ang) * (WR - .001), 0, math.sin(ang) * (WR - .001)))
        box('Cleat', p, (.003, WW - .01, .0035), 'Stainless cleat', rot=Matrix.Rotation(-ang, 3, 'Y') @ Matrix.Rotation(math.radians(8), 3, 'X'))
    cyl('Drive motor housing', c - a * side * (WW / 2 + .002), c - a * side * (WW / 2 + .035), .022, 'Anodised aluminium', 24)
    if steer:
        cyl('Steering actuator', c - a * side * .03 + Vector((0, 0, WR + .005)), c - a * side * .03 + Vector((0, 0, WR + .05)), .018, 'Anodised aluminium', 24)
for x, lbl, st in ((XF, 'front', True), (XM, 'middle', False), (XR, 'rear', True)):
    for side, sl in ((1, 'L'), (-1, 'R')):
        wheel('Wheel_%s_%s' % (lbl, sl), x, side, st)

# ---------------------------------------------------------------- rocker-bogie suspension (flat bars)
def bar(name, a, b, w=.018, t=.007, material='Anodised aluminium'):
    """Flat aluminium bar from a to b (in the XZ plane), thickness t along Y."""
    a, b = Vector(a), Vector(b); d = b - a
    ob = box(name, (0, 0, 0), (d.length, t, w), material, bevel=.002)
    ang = math.atan2(d.z, d.x)
    ob.data.transform(Matrix.Translation((a + b) / 2) @ Matrix.Rotation(-ang, 4, 'Y'))
    return ob
for side, sl in ((1, 'L'), (-1, 'R')):
    GROUP = group('Rocker_Bogie_' + sl)
    y = side * (TRACK - WW / 2 - .03)
    pivot = Vector((-.02, y, .165)); bogie = Vector((.14, y, .135))
    rear_top = Vector((XR, y, WR + .085)); front_top = Vector((XF, y, WR + .07)); mid_top = Vector((XM, y, WR + .07))
    bar('Rocker (rear leg)', pivot, rear_top)
    bar('Rocker (front leg)', pivot, bogie)
    bar('Bogie (front leg)', bogie, front_top)
    bar('Bogie (middle leg)', bogie, mid_top)
    for p, q in ((rear_top, Vector((XR, y, WR))), (front_top, Vector((XF, y, WR))), (mid_top, Vector((XM, y, WR)))):
        bar('Wheel strut', p, q + Vector((0, 0, .02)), w=.016)
        cyl('Axle', q + Vector((0, 0, 0)), q + Vector((0, side * .03, 0)), .009, 'Titanium', 12)
    for p in (pivot, bogie):
        cyl('Pivot bearing', p - Vector((0, side * .012, 0)), p + Vector((0, side * .012, 0)), .014, 'Titanium', 20)
    # differential link to the body
    cyl('Differential link', pivot + Vector((0, -side * .012, 0)), pivot + Vector((0, -side * .03, 0)), .008, 'Titanium', 12)

# ---------------------------------------------------------------- warm electronics box (WEB)
GROUP = group('Warm_Electronics_Box')
bx0, bx1, by, bz0, bz1 = -.19, .19, .125, .13, .245
bm = bmesh.new()
prof = [(bx0, bz0), (bx1 - .05, bz0), (bx1, bz0 + .05), (bx1, bz1), (bx0, bz1)]   # sloped lower front
vs_l = [bm.verts.new((x, -by, z)) for x, z in prof]; vs_r = [bm.verts.new((x, by, z)) for x, z in prof]
bm.faces.new(vs_l[::-1]); bm.faces.new(vs_r)
for i in range(len(prof)):
    j = (i + 1) % len(prof); bm.faces.new((vs_l[i], vs_l[j], vs_r[j], vs_r[i]))
bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
finish('WEB body (gold)', bm, 'Gold anodised (WEB)')
for side in (-1, 1):
    for k in range(5):
        box('WEB panel seam', (bx0 + .04 + k * .075, side * (by + .001), (bz0 + bz1) / 2), (.002, .002, bz1 - bz0 - .01), 'Titanium')
    for k in range(8):
        cyl('WEB fastener', (bx0 + .02 + k * .048, side * by, bz1 - .008), (bx0 + .02 + k * .048, side * (by + .003), bz1 - .008), .003, 'Titanium', 8)

# ---------------------------------------------------------------- inside the WEB
principled('Aerogel blue', (.42, .58, .9), 0, .35)
_ag = MAT['Aerogel blue']; _ag.node_tree.nodes.get('Principled BSDF').inputs['Alpha'].default_value = .45
try: _ag.surface_render_method = 'BLENDED'
except Exception: _ag.blend_method = 'BLEND'
principled('PCB green', (.05, .35, .12), 0, .5)
principled('Battery cell grey', (.35, .36, .38), .4, .4)
GROUP = group('WEB_Insulation')
box('Silica aerogel insulation', (0, 0, .14), (.33, .22, .012), 'Aerogel blue', bevel=.003)
for s in (-1, 1):
    box('Aerogel side layer', (0, s * .108, .19), (.33, .008, .09), 'Aerogel blue')
GROUP = group('WEB_Computer')
box('Electronics card cage', (.07, 0, .19), (.13, .18, .08), 'Avionics box (alodine)', bevel=.003)
for k in range(5):
    box('Circuit board', (.025 + k * .022, 0, .19), (.003, .16, .07), 'PCB green')
box('Intel 80C85 CPU board label', (.07, -.091, .2), (.08, .001, .02), 'White paint')
box('UHF radio modem', (-.04, .05, .18), (.07, .07, .05), 'Avionics box (grey)', bevel=.003)
box('Motor control electronics', (-.04, -.05, .18), (.07, .07, .05), 'Avionics box (black)', bevel=.003)
GROUP = group('WEB_Batteries_and_Heaters')
for i in range(3):
    for j in range(3):
        cyl('LiSOCl2 battery cell', (-.15 + i * .028, -.04 + j * .04, .15), (-.15 + i * .028, -.04 + j * .04, .21), .013, 'Battery cell grey', 16)
for k in range(3):
    cyl('Radioisotope heater unit', (.15, -.06 + k * .06, .17), (.15, -.06 + k * .06, .202), .013, 'Titanium', 16)

# ---------------------------------------------------------------- solar panel on standoffs
GROUP = group('Solar_Panel')
pz = .272
for sx in (-1, 1):
    for sy in (-1, 1):
        cyl('Panel standoff', (sx * .17, sy * .11, bz1), (sx * .17, sy * .11, pz - .004), .006, 'Titanium', 10)
plate('Solar panel substrate', (.03, 0, pz), (1, 0, 0), (0, 1, 0), .56, .42, 'Panel frame white', .008)
for i in range(2):
    for j in range(3):
        plate('GaAs cell module', (.03 - .135 + i * .27, -.135 + j * .135, pz + .006), (1, 0, 0), (0, 1, 0), .26, .125, 'Sojourner GaAs cells', .002, uv01=True)
for sx in (-1, 1):
    cyl('Panel tie-down', (.03 + sx * .27, 0, pz + .004), (.03 + sx * .27, 0, pz + .012), .007, 'Titanium', 10)

# ---------------------------------------------------------------- front: stereo cameras + laser stripers
GROUP = group('Front_Cameras_and_Lasers')
fx = bx1
for s in (-1, 1):
    box('Navigation camera body', (fx + .012, s * .05, bz1 - .03), (.025, .03, .025), 'Camera black', bevel=.002)
    cyl('Camera lens', (fx + .024, s * .05, bz1 - .03), (fx + .034, s * .05, bz1 - .03), .007, 'Lens glass', 16)
for k in range(5):
    y = -.08 + k * .04
    box('Laser striper', (fx + .006, y, bz0 + .065), (.012, .018, .012), 'Camera black', bevel=.002)
    cyl('Laser window', (fx + .012, y, bz0 + .065), (fx + .014, y, bz0 + .065), .004, 'Laser window red', 10)
box('Front bumper / hazard sensor bar', (fx + .02, 0, bz0 + .02), (.012, .2, .012), 'Anodised aluminium', bevel=.003)

# ---------------------------------------------------------------- rear: APXS deployment mechanism + colour camera
GROUP = group('APXS_and_Rear_Camera')
rx = bx0
box('APXS deployment mechanism base', (rx - .015, 0, bz0 + .05), (.03, .07, .05), 'Anodised aluminium', bevel=.003)
bar('APXS arm', (rx - .02, 0, bz0 + .06), (rx - .075, 0, bz0 + .0), w=.014)
cyl('APXS sensor head', (rx - .07, 0, bz0 - .005), (rx - .07, 0, bz0 - .05), .025, 'Anodised aluminium', 32)
torus('APXS contact ring', (rx - .07, 0, bz0 - .05), (0, 0, 1), .024, .003, 'Titanium', 32, 6)
box('Rear colour camera', (rx - .012, .07, bz1 - .03), (.022, .028, .022), 'Camera black', bevel=.002)
cyl('Rear camera lens', (rx - .024, .07, bz1 - .03), (rx - .032, .07, bz1 - .03), .006, 'Lens glass', 16)

# ---------------------------------------------------------------- UHF antenna (rear right)
GROUP = group('UHF_Antenna')
ab = Vector((rx + .03, -.1, pz + .004))
cyl('Antenna base', ab, ab + Vector((0, 0, .025)), .012, 'Anodised aluminium', 16)
tube('UHF whip antenna', [ab + Vector((0, 0, .025)), ab + Vector((0, 0, .26)), ab + Vector((.005, 0, .33))], .0025, 'Titanium', 8)
cyl('Antenna tip', ab + Vector((.005, 0, .33)), ab + Vector((.006, 0, .337)), .004, 'White paint', 8)

# ---------------------------------------------------------------- harness and misc
GROUP = group('Harness')
for side in (-1, 1):
    tube('Motor harness', [(-.02, side * .126, .16), (.06, side * .14, .15), (.14, side * (TRACK - WW / 2 - .03), .135)], .003, 'Copper harness', 6)
    tube('Motor harness', [(-.02, side * .126, .16), (-.12, side * .14, .15), (XR, side * (TRACK - WW / 2 - .03), WR + .085)], .003, 'Copper harness', 6)

export()
