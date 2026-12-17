"""RASAT (TÜBİTAK UZAY, 2011) — detailed procedural model for albaspace.com.tr.

Built from the published TÜBİTAK UZAY drawings (eoPortal figures 1, 2, 4) and parameters:
  * box body 700 x 700 x 554 mm, BILSAT-heritage tray stack, orange anodised frame and corner rails;
  * body-mounted solar cells on +X, -X and +Y; the -Y panel has an elliptical cut-out for the
    star tracker window (published);
  * space-facing facet: white radiator tiles, X-shaped launcher separation bracket on posts,
    two GPS patch antennas, fine sun sensor heads, two conical S-band/UHF-VHF antennas with
    helical whips on the corners, two monopole rods;
  * Earth-facing facet: OIS camera (Satrec Initiative, 100 mm aperture) baffle, two long VHF
    monopoles, corner cones, separation feet;
  * inside the open tray gaps: reaction wheels, magnetometers (blue/red), star tracker (green
    baffle), harness.
Units metres, glTF Y-up. Representative educational model, not engineering CAD.

blender -b --factory-startup --python build_rasat.py -- --out rasat.glb
"""
import math, sys
from pathlib import Path
MODEL_NAME = 'RASAT'
MODEL_SOURCE = 'AlbaSpace procedural reconstruction, 2026-12; references: eoPortal / TÜBİTAK UZAY drawings'
KIT = Path(__file__).resolve().parents[1] / 'satellites' / 'satkit.py'
exec(compile(KIT.read_text(), str(KIT), 'exec'))

# ---------------------------------------------------------------- RASAT-specific textures & materials
def tex_rasat_cells():
    """Black Si cells (BILSAT heritage look): 2 x 4 cm cells, grey gaps, silver interconnects."""
    n = TEX; c = np.full((n, n, 3), .30)
    cols, rows = 14, 24
    cw, ch = n / cols, n / rows
    for i in range(rows):
        for j in range(cols):
            y0, y1, x0, x1 = int(i * ch) + 2, int((i + 1) * ch) - 2, int(j * cw) + 2, int((j + 1) * cw) - 2
            t = rng.normal(0, .006)
            c[y0:y1, x0:x1] = (.025 + t, .028 + t, .04 + t)
            c[y0 + 3:y1 - 3, x0 + (x1 - x0) // 2] = (.12, .12, .14)
            c[y0:y0 + 2, x0 + 4:x1 - 4] = (.55, .56, .58)
    return img('RASAT cells_color', c)

def tex_tiles():
    n = TEX // 2; c = np.full((n, n, 3), .9)
    t = n // 6
    for i in range(6):
        for j in range(6):
            v = .86 + rng.random() * .06
            c[i * t + 2:(i + 1) * t - 2, j * t + 2:(j + 1) * t - 2] = v
    return img('RASAT radiator tiles_color', c)

def tex_orange():
    n = TEX // 4; tone = smooth_noise(n, 3, 4, 33)
    c = np.array([.93, .42, .05])[None, None] * (.92 + .1 * tone[..., None])
    return img('RASAT orange anodise_color', c)

principled('RASAT solar cells', metal=.35, rough=.3, tex=tex_rasat_cells())
principled('Radiator tiles (white)', metal=0, rough=.35, tex=tex_tiles())
principled('Orange anodised frame', metal=.55, rough=.38, tex=tex_orange())
principled('Magnetometer blue', (.05, .25, .75), 0, .45)
principled('Magnetometer red', (.75, .06, .05), 0, .45)
principled('Star tracker green', (.25, .55, .12), .3, .45)
principled('GPS patch brown', (.35, .2, .14), .1, .5)
principled('Cone grey', (.72, .72, .74), .7, .3)

# ---------------------------------------------------------------- dimensions
W, H = .70, .554            # published envelope 700 x 700 x 554 mm
hw = W / 2
FR = .028                   # orange frame rail width

# ---------------------------------------------------------------- structure: frame, trays, faces
GROUP = group('Structure_Frame')
for sx in (-1, 1):
    for sy in (-1, 1):
        box('Corner rail (orange)', (sx * (hw - FR / 2), sy * (hw - FR / 2), H / 2), (FR, FR, H), 'Orange anodised frame', bevel=.003)
        for k in range(9):  # rivet rows along the corner rails
            z = .04 + k * (H - .08) / 8
            for nx, ny in ((sx, 0), (0, sy)):
                p = Vector((sx * (hw - FR / 2), sy * (hw - FR / 2), z)) + Vector((nx, ny, 0)) * (FR / 2)
                cyl('Rivet', p, p + Vector((nx, ny, 0)) * .003, .0035, 'Titanium', 8)
for z in (FR / 2, H - FR / 2):
    for sx in (-1, 1):
        box('Facet edge rail (orange)', (sx * (hw - FR / 2), 0, z), (FR, W - 2 * FR, FR), 'Orange anodised frame', bevel=.003)
        box('Facet edge rail (orange)', (0, sx * (hw - FR / 2), z), (W - 2 * FR, FR, FR), 'Orange anodised frame', bevel=.003)
# side panels: orange substrate + cells; elliptical cut-out on -Y for the star tracker window
def cell_panel(face, cutout=False):
    n = {'+X': Vector((1, 0, 0)), '-X': Vector((-1, 0, 0)), '+Y': Vector((0, 1, 0)), '-Y': Vector((0, -1, 0))}[face]
    u = Vector((-n.y, n.x, 0)); v = Vector((0, 0, 1))
    c = n * (hw - .004) + Vector((0, 0, H / 2))
    plate('Side panel substrate (orange)', c, u, v, W - 2 * FR, H - 2 * FR, 'Orange anodised frame', .008)
    # cells in strings with a stepped outline (as in the TÜBİTAK drawing)
    strings = [(-.25, .12, .40), (-.13, .12, .44), (-.01, .12, .44), (.11, .12, .44), (.22, .09, .40)]
    for k, (cu, sw, sh) in enumerate(strings):
        if cutout and cu > .05:
            # leave room for the star tracker window: shorter strings on that side
            plate('Solar cell string', c + n * .006 + u * cu + v * (-.08), u, v, sw, sh - .2, 'RASAT solar cells', .003, uv01=True)
        else:
            plate('Solar cell string', c + n * .006 + u * cu + v * (-.01 if k % 2 else .0), u, v, sw, sh, 'RASAT solar cells', .003, uv01=True)
    for k in range(6):
        cyl('Panel fastener', c + n * .004 + u * (-.30 + k * .12) + v * .24, c + n * .008 + u * (-.30 + k * .12) + v * .24, .004, 'Titanium', 8)
        cyl('Panel fastener', c + n * .004 + u * (-.30 + k * .12) - v * .24, c + n * .008 + u * (-.30 + k * .12) - v * .24, .004, 'Titanium', 8)
    if cutout:
        wc = c + u * .2 + v * .12
        lathe('Star tracker window bezel', wc + n * .004, n, [(.075, 0), (.075, .012), (.06, .014)], 'Anodised aluminium', 48, cap=False)
        lathe('Star tracker window (open)', wc - n * .03, n, [(.06, 0), (.06, .036)], 'Black paint', 48, cap=False)
    # thermal / connector labels
    box('Panel label', c + n * .007 + u * (-.29) + v * .2, (.001 + abs(u.x) * .04, .001 + abs(u.y) * .04, .02), 'White paint')
for f, gid in (('+X', 'Solar_Panel_PX'), ('-X', 'Solar_Panel_MX'), ('+Y', 'Solar_Panel_PY')):
    GROUP = group(gid); cell_panel(f)
GROUP = group('Solar_Panel_MY'); cell_panel('-Y', cutout=True)

# ---------------------------------------------------------------- space-facing facet (+Z)
GROUP = group('Space_Facing_Facet')
zt = H
plate('Top facet (radiator tiles)', (0, 0, zt - .004), (1, 0, 0), (0, 1, 0), W - 2 * FR, W - 2 * FR, 'Radiator tiles (white)', .008, uv01=True)
for k in range(5):  # tile seams
    t = -hw + FR + (k + 1) * (W - 2 * FR) / 6
    box('Tile seam', (t, 0, zt + .0005), (.002, W - 2 * FR, .001), 'Anodised aluminium')
    box('Tile seam', (0, t, zt + .0005), (W - 2 * FR, .002, .001), 'Anodised aluminium')
# X-shaped launcher separation bracket on four posts, with central adapter
for k in range(4):
    a = math.pi / 4 + k * math.pi / 2
    p = Vector((math.cos(a) * .17, math.sin(a) * .17, zt))
    cyl('Bracket post', p, p + Vector((0, 0, .07)), .011, 'Titanium', 12)
    box('Separation bracket arm', (math.cos(a) * .1, math.sin(a) * .1, zt + .075), (.24, .06, .012), 'Anodised aluminium', rot=Matrix.Rotation(a, 3, 'Z'), bevel=.004)
    cyl('Arm end bolt', p + Vector((0, 0, .081)), p + Vector((0, 0, .088)), .012, 'Titanium', 12)
cyl('Central adapter boss', (0, 0, zt + .07), (0, 0, zt + .1), .06, 'Anodised aluminium', 40)
torus('Adapter ring', (0, 0, zt + .1), (0, 0, 1), .052, .008, 'Titanium', 40, 8)
cyl('Separation switch', (.04, -.08, zt + .07), (.04, -.08, zt + .1), .012, 'Black paint', 12)
box('Bracket interface shim', (0, 0, zt + .002), (.36, .36, .003), 'Silver MLI')
# GPS patch antennas (2), fine sun sensor heads, round sun sensor
for (x, y) in ((-.16, .25), (.17, -.25)):
    cyl('GPS antenna housing', (x, y, zt), (x, y, zt + .016), .045, 'Anodised aluminium', 32)
    cyl('GPS patch radome', (x, y, zt + .016), (x, y, zt + .022), .038, 'GPS patch brown', 32)
cyl('Fine sun sensor (top)', (.2, .17, zt), (.2, .17, zt + .03), .055, 'Anodised aluminium', 40)
cyl('Sun sensor aperture', (.2, .17, zt + .03), (.2, .17, zt + .032), .045, 'Black paint', 40)
for (x, y) in ((-.05, .27), (.27, .05)):
    cyl('Monopole base', (x, y, zt), (x, y, zt + .02), .012, 'Black paint', 12)
    cyl('Monopole rod', (x, y, zt + .02), (x, y, zt + .28), .0035, 'Anodised aluminium', 8)
# corner cones with helical whip antennas (two diagonal corners)
def cone_helix(corner, up):
    c = Vector(corner); d = Vector((0, 0, up))
    lathe('Antenna cone', c, d, [(.06, 0), (.058, .01), (.02, .11), (.012, .12)], 'Cone grey', 40)
    base = c + d * .12
    pts = [base + d * (t * .22) + Vector((math.cos(t * 30) * .012, math.sin(t * 30) * .012, 0)) for t in np.linspace(0, 1, 120)]
    tube('Helical whip antenna', pts, .0035, 'Black paint', 6)
    cyl('Whip tip', base + d * .22, base + d * .235, .005, 'White paint', 8)
cone_helix((-hw + .07, hw - .07, zt), 1)
cone_helix((hw - .07, -hw + .07, zt), 1)
# ---------------------------------------------------------------- Earth-facing facet (-Z) + camera
GROUP = group('Earth_Facing_Facet')
plate('Bottom facet plate', (0, 0, .004), (1, 0, 0), (0, 1, 0), W - 2 * FR, W - 2 * FR, 'Anodised aluminium', .008)
for (x, y) in ((-.22, -.22), (.22, .22)):
    cyl('VHF monopole base', (x, y, 0), (x, y, -.02), .012, 'Black paint', 12)
    cyl('VHF monopole', (x, y, -.02), (x, y, -.42), .0035, 'Anodised aluminium', 8)
cone_helix((-hw + .07, -hw + .07, 0), -1)
cone_helix((hw - .07, hw - .07, 0), -1)
for sx in (-1, 1):  # separation feet / kick-off spring housings
    for sy in (-1, 1):
        box('Separation foot', (sx * (hw - .05), sy * (hw - .17), -.018), (.07, .09, .035), 'Black paint', bevel=.006)
cyl('X-band antenna (T-REKS)', (-.18, .2, 0), (-.18, .2, -.035), .035, 'Anodised aluminium', 24)
lathe('X-band antenna radome', (-.18, .2, -.035), (0, 0, -1), [(.035, 0), (.025, .015), (0, .02)], 'Radome white', 24)
cyl('S-band patch antenna', (.2, -.12, 0), (.2, -.12, -.012), .04, 'GPS patch brown', 24)

# ---------------------------------------------------------------- internal tray stack (BILSAT heritage), camera
def tray(gid, z, label):
    global GROUP
    GROUP = group(gid)
    plate(label + ' tray plate', (0, 0, z), (1, 0, 0), (0, 1, 0), .6, .6, 'Anodised aluminium', .008)
    for sx in (-1, 1):
        for sy in (-1, 1):
            cyl('Tray stack bolt', (sx * .27, sy * .27, z), (sx * .27, sy * .27, z + .09), .006, 'Titanium', 8)
    return z + .004

def module(name, c, s, color='Anodised aluminium', connectors=2, label_mat='White paint'):
    box(name, c, s, color, bevel=.004)
    for k in range(connectors):
        box('D-sub connector', (c[0] + s[0] / 2 + .004, c[1] - s[1] / 4 + k * s[1] / 2, c[2] + s[2] * .2), (.008, .04, .014), 'Black paint')
    box('Module label', (c[0], c[1] - s[1] / 2 - .001, c[2] + s[2] * .25), (s[0] * .5, .001, .015), label_mat)
    for k in range(4):
        sx, sy = (-1, 1)[k % 2], (-1, 1)[k // 2]
        cyl('Module screw', (c[0] + sx * (s[0] / 2 - .01), c[1] + sy * (s[1] / 2 - .01), c[2] + s[2] / 2), (c[0] + sx * (s[0] / 2 - .01), c[1] + sy * (s[1] / 2 - .01), c[2] + s[2] / 2 + .003), .004, 'Titanium', 8)

# power: NiCd battery pack, ALP Li-ion battery, power conditioning
z = tray('Tray_Power', .05, 'Power')
for i in range(2):
    for j in range(5):
        cyl('NiCd cell', (-.2 + i * .06, -.16 + j * .05, z), (-.2 + i * .06, -.16 + j * .05, z + .075), .022, 'Magnetometer blue' if False else 'Black paint', 20)
box('NiCd battery strap', (-.17, -.06, z + .045), (.13, .26, .012), 'Kapton tape amber')
module('ALP Li-ion battery (TÜBİTAK UZAY)', (.02, .1, z + .04), (.17, .14, .08), 'Avionics box (black)')
module('Power conditioning & distribution unit', (.18, -.12, z + .035), (.16, .2, .07), 'Avionics box (alodine)', 3)

# communications: S-band transceiver, UHF/VHF, T-REKS X-band transmitter
z = tray('Tray_Comms', .15, 'Comms')
module('T-REKS X-band transmitter (100 Mbit/s)', (-.05, -.12, z + .04), (.31, .09, .08), 'Avionics box (alodine)', 2)
module('S-band transceiver', (-.12, .12, z + .03), (.16, .14, .06), 'Avionics box (grey)', 2)
module('UHF/VHF transceiver', (.15, .12, z + .03), (.14, .14, .06), 'Avionics box (grey)', 2)
tube('Coax to X-band antenna', [(-.2, -.12, z + .06), (-.24, -.05, z + .02), (-.18, .2, z - .08)], .004, 'Copper harness', 6)

# data handling: BİLGE on-board computer, legacy OBC, SSDR, GEZGİN-2 image processor
z = tray('Tray_Data', .25, 'Data')
module('BİLGE on-board computer', (-.12, -.12, z + .035), (.18, .18, .07), 'Avionics box (alodine)', 3)
module('Legacy 386 OBC (BILSAT heritage)', (.12, -.12, z + .03), (.16, .16, .06), 'Avionics box (grey)', 2)
module('Solid-state data recorder', (.12, .13, z + .03), (.16, .14, .06), 'Avionics box (black)', 2)
module('GEZGİN-2 image compression & encryption', (-.12, .13, z + .025), (.18, .14, .05), 'Avionics box (alodine)', 2)

# attitude: 4 reaction wheels, 3 magnetorquers, MEMS gyro, magnetometers, star tracker, GPS receiver
z = tray('Tray_ADCS', .36, 'ADCS')
for k in range(4):
    a = k * math.pi / 2 + math.pi / 4
    c = Vector((math.cos(a) * .19, math.sin(a) * .19, z + .05))
    d = Vector((math.cos(a), math.sin(a), 1.2)).normalized()
    cyl('Reaction wheel housing', c - d * .03, c + d * .03, .055, 'Anodised aluminium', 32)
    cyl('Reaction wheel motor cap', c + d * .03, c + d * .045, .03, 'Black paint', 24)
for k, (a, b) in enumerate((((-.25, -.02, z + .02), (-.25, .2, z + .02)), ((.02, -.25, z + .02), (.22, -.25, z + .02)), ((0, 0, z + .01), (0, 0, z + .14)))):
    cyl('Magnetorquer rod', a, b, .012, 'Copper harness', 16)
box('MEMS gyro unit', (.0, .1, z + .025), (.08, .08, .05), 'Black paint', bevel=.004)
for (x, y, m) in ((-.12, -.08, 'Magnetometer blue'), (.1, .2, 'Magnetometer red')):
    box('Fluxgate magnetometer', (x, y, z + .02), (.07, .05, .04), m, bevel=.004)
cyl('Star tracker baffle', (.2, -.24, .43), (.2, -.33, .43), .045, 'Star tracker green', 32)
box('Star tracker electronics', (.2, -.18, .43), (.09, .09, .07), 'Avionics box (black)', bevel=.004)
module('GPS receiver', (-.05, .22, z + .02), (.12, .08, .04), 'Avionics box (grey)', 1)

# OIS camera (Satrec Initiative): telescope tube with 100 mm aperture + focal plane + processing unit
GROUP = group('OIS_Camera')
lathe('OIS telescope tube', (0, .05, .0), (0, 0, 1), [(.07, 0), (.07, .2), (.08, .22), (.08, .25)], 'Black paint', 40)
lathe('OIS camera baffle', (0, .05, .004), (0, 0, -1), [(.085, 0), (.085, .05), (.075, .05)], 'Black paint', 48, cap=False)
lathe('Camera baffle flange', (0, .05, 0), (0, 0, -1), [(.11, 0), (.11, .008), (.085, .008)], 'Anodised aluminium', 48)
cyl('Camera front lens', (0, .05, -.02), (0, .05, -.022), .05, 'Lens glass', 40)
for k in range(3): torus('Baffle vane', (0, .05, -.01 - k * .012), (0, 0, 1), .078, .003, 'Black paint', 40, 6)
box('Focal plane assembly', (0, .05, .27), (.12, .12, .05), 'Avionics box (alodine)', bevel=.004)
box('Camera processing & control unit', (.0, -.1, .3), (.16, .1, .06), 'Avionics box (black)', bevel=.004)
tube('Camera data harness', [(0, .05, .29), (.05, -.02, .31), (0, -.1, .33)], .006, 'Black Kapton MLI', 8)

export()
