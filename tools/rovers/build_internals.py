"""Insides of closed-shell models: Curiosity, Perseverance, Ingenuity, Voyager 1 and 2 (procedural).
MODEL=<slug> blender -b --factory-startup --python build_internals.py -- --out <slug>_internals.glb
Coordinates below are glTF (x right, y up, z towards the front) in the frame of the site's model; G() converts to Blender."""
import math, os
from pathlib import Path
SLUG = os.environ['MODEL']; MODEL_NAME = SLUG + '_internals'
KIT = Path(__file__).resolve().parents[1] / 'satellites' / 'satkit.py'
exec(compile(KIT.read_text(), str(KIT), 'exec'))
EXPORT_SRC = EXPORT_SRC.replace('ROOT.location = -(mn + mx) / 2', 'pass')
principled('PCB green', (.05, .35, .12), 0, .5)
principled('Cell sleeve blue', (.07, .16, .42), .1, .35)
principled('Gold plated', (.95, .72, .26), 1, .25)
principled('Steel tube', (.72, .73, .75), 1, .3)
principled('Warm pipe', (.75, .35, .16), 1, .35)
principled('Magnetic tape brown', (.16, .09, .05), .1, .4)


def G(x, y, z): return Vector((x, -z, y))
def B(name, c, s, m, bevel=.004): return box(name, G(*c), (s[0], s[2], s[1]), m, bevel=bevel)
def Y(name, a, b, r, m, n=24): return cyl(name, G(*a), G(*b), r, m, n)
def TB(name, pts, r, m): return tube(name, [G(*p) for p in pts], r, m, 8)


def rover_common(kind):
    global GROUP
    y0 = .80                                             # floor of the warm body
    GROUP = group('Rover_Computers')
    for sx in (-1, 1):                                   # two identical computers
        B('Rover compute element', (sx * .2, y0 + .10, -.32), (.24, .19, .28), 'Avionics box (alodine)', .006)
        for k in range(6): B('Circuit card', (sx * .2 - .09 + k * .036, y0 + .2, -.32), (.006, .014, .24), 'PCB green', 0)
        B('Connector block', (sx * .2, y0 + .1, -.17), (.18, .05, .02), 'Avionics box (black)', .002)
    B('Motor controller', (0, y0 + .07, -.02), (.34, .13, .16), 'Avionics box (grey)', .005)
    for k in range(5): B('Motor drive connector', (-.13 + k * .065, y0 + .07, .066), (.045, .04, .015), 'Avionics box (black)', .002)
    B('Radio electronics', (.42, y0 + .08, -.35), (.13, .15, .24), 'Avionics box (black)', .005)
    TB('Main harness', [(-.2, y0 + .2, -.17), (-.1, y0 + .26, -.1), (.1, y0 + .26, -.1), (.2, y0 + .2, -.17)], .011, 'White paint')
    TB('Main harness', [(.2, y0 + .15, -.17), (.36, y0 + .2, -.2), (.42, y0 + .16, -.3)], .009, 'Copper harness')
    GROUP = group('Batteries')
    for sx in (-1, 1):
        cx = sx * .13
        B('Battery tray', (cx, y0 + .015, -.68), (.22, .03, .26), 'Anodised aluminium', .003)
        for i in range(2):
            for j in range(4): B('Lithium-ion cell', (cx - .05 + i * .1, y0 + .1, -.77 + j * .06), (.085, .14, .05), 'Cell sleeve blue', .006)
        B('Battery cover rail', (cx, y0 + .175, -.68), (.22, .01, .03), 'Anodised aluminium', .002)
        for j in range(4): Y('Cell terminal', (cx - .05, y0 + .17, -.77 + j * .06), (cx - .05, y0 + .185, -.77 + j * .06), .008, 'Gold plated', 10)
    GROUP = group('Heat_Loop')                            # fluid loop carrying RTG heat around the body
    x, z1, z0 = .52, .62, -.92
    for h in (y0 - .02, y0 + .3):
        TB('Heat loop pipe', [(-.2, h, z0), (-x, h, z0 + .05), (-x, h, z1), (x, h, z1), (x, h, z0 + .05), (.2, h, z0)], .010, 'Warm pipe')
    for sx in (-1, 1):
        TB('Riser', [(sx * .2, y0 - .02, z0), (sx * .2, y0 + .3, z0)], .010, 'Warm pipe')
        for k in range(4): Y('Clamp', (sx * x, y0 - .035, -.6 + k * .33), (sx * x, y0 - .005, -.6 + k * .33), .017, 'Steel tube', 12)
    Y('Coolant pump', (-.42, y0 + .02, -.78), (-.42, y0 + .15, -.78), .055, 'Steel tube', 28)
    Y('Pump motor', (-.42, y0 + .15, -.78), (-.42, y0 + .2, -.78), .035, 'Avionics box (black)', 24)


if SLUG == 'curiosity':
    rover_common('curiosity'); y0 = .80
    GROUP = group('SAM_Laboratory')                       # chemistry lab, the largest instrument
    B('SAM frame', (-.17, y0 + .015, .4), (.42, .03, .40), 'Anodised aluminium', .004)
    Y('Mass spectrometer', (-.32, y0 + .03, .3), (-.32, y0 + .26, .3), .055, 'Steel tube', 32)
    Y('Mass spectrometer flange', (-.32, y0 + .15, .3), (-.32, y0 + .165, .3), .068, 'Titanium', 32)
    B('Laser spectrometer', (-.14, y0 + .10, .27), (.2, .12, .1), 'Avionics box (alodine)', .005)
    lathe('Sample carousel', G(-.17, y0 + .05, .47), G(0, 1, 0), [(0, 0), (.125, 0), (.125, .05), (.03, .05), (.03, .08), (0, .08)], 'Anodised aluminium', 48)
    for k in range(24):
        a = k * math.pi / 12; Y('Sample cup', (-.17 + .105 * math.cos(a), y0 + .1, .47 + .105 * math.sin(a)), (-.17 + .105 * math.cos(a), y0 + .125, .47 + .105 * math.sin(a)), .010, 'Gold plated', 12)
    for sx in (-.05, .02): Y('Sample oven', (sx, y0 + .03, .57), (sx, y0 + .19, .57), .027, 'Warm pipe', 20)
    Y('Helium tank', (-.36, y0 + .07, .5), (-.36, y0 + .16, .5), .04, 'Titanium', 24)
    for k in range(5): TB('Gas line', [(-.32, y0 + .26, .3), (-.25 + k * .03, y0 + .28, .36), (-.2 + k * .03, y0 + .16, .44)], .004, 'Steel tube')
    GROUP = group('CheMin_Laboratory')
    B('CheMin housing', (.2, y0 + .11, .42), (.24, .22, .24), 'Avionics box (grey)', .006)
    lathe('Sample wheel', G(.2, y0 + .16, .545), G(0, 0, 1), [(0, 0), (.075, 0), (.075, .018), (0, .018)], 'Anodised aluminium', 40)
    for k in range(16):
        a = k * math.pi / 8; Y('Sample cell', (.2 + .06 * math.cos(a), y0 + .16 + .06 * math.sin(a), .56), (.2 + .06 * math.cos(a), y0 + .16 + .06 * math.sin(a), .57), .008, 'Lens glass', 12)
    Y('X-ray tube', (.34, y0 + .12, .42), (.45, y0 + .12, .42), .03, 'Warm pipe', 20)

if SLUG == 'perseverance':
    rover_common('perseverance'); y0 = .80
    GROUP = group('MOXIE')                                # oxygen from the Martian air
    B('MOXIE gold box', (.28, y0 + .13, .28), (.24, .25, .24), 'Gold plated', .008)
    Y('Air intake filter', (.28, y0 + .255, .3), (.28, y0 + .285, .3), .06, 'Titanium', 28)
    Y('Scroll compressor', (.28, y0 + .08, .4), (.28, y0 + .08, .47), .06, 'Steel tube', 28)
    TB('Oxygen line', [(.2, y0 + .2, .4), (.14, y0 + .23, .43), (.12, y0 + .12, .42)], .007, 'Warm pipe')
    GROUP = group('Sample_Tubes')                         # tube storage in the belly
    B('Tube rack', (-.2, y0 + .02, .4), (.44, .03, .36), 'Anodised aluminium', .003)
    for i in range(7):
        for j in range(6):
            x, z = -.38 + i * .06, .26 + j * .056
            Y('Sample tube', (x, y0 + .035, z), (x, y0 + .18, z), .0135, 'White paint' if (i + j) % 5 else 'Gold plated', 14)
            Y('Tube seal', (x, y0 + .18, z), (x, y0 + .19, z), .011, 'Titanium', 12)

if SLUG == 'ingenuity':                                   # fuselage cube: centre (0, -.64, .28), .18 x .14 x .20
    cx, cy, cz = 0, -.64, .28
    GROUP = group('Battery_Pack')
    for i in range(3):
        for j in range(2): Y('Lithium-ion cell', (cx - .035 + i * .035, cy - .055, cz - .022 + j * .044), (cx - .035 + i * .035, cy + .012, cz - .022 + j * .044), .0145, 'Cell sleeve blue', 24)
    for i in range(3):
        for j in range(2): Y('Cell cap', (cx - .035 + i * .035, cy + .012, cz - .022 + j * .044), (cx - .035 + i * .035, cy + .015, cz - .022 + j * .044), .008, 'Gold plated', 16)
    B('Heater film', (cx, cy - .02, cz), (.112, .03, .002), 'Kapton tape amber', 0)
    GROUP = group('Flight_Electronics')
    for sx in (-1, 1):
        B('Circuit board', (cx + sx * .07, cy, cz), (.003, .10, .15), 'PCB green', 0)
        for k in range(4): B('Chip', (cx + sx * .0745, cy - .03 + (k % 2) * .05, cz - .045 + k * .028), (.005, .02, .02), 'Avionics box (black)', .001)
    for sz in (-1, 1):
        B('Circuit board', (cx, cy, cz + sz * .075), (.12, .10, .003), 'PCB green', 0)
        B('Processor', (cx + .02, cy + .01, cz + sz * .079), (.03, .03, .005), 'Avionics box (black)', .001)
        B('Gold connector', (cx - .035, cy - .03, cz + sz * .079), (.03, .01, .006), 'Gold plated', 0)

    GROUP = group('Navigation_Camera')                    # looks down through the floor of the fuselage
    for sx, r in ((-.018, .008), (.02, .011)):
        B('Camera body', (cx + sx, cy - .052, cz - .062), (r * 2.6, .022, r * 2.6), 'Avionics box (black)', .002)
        Y('Lens barrel', (cx + sx, cy - .063, cz - .062), (cx + sx, cy - .072, cz - .062), r, 'Avionics box (black)', 28)
        Y('Lens', (cx + sx, cy - .072, cz - .062), (cx + sx, cy - .0735, cz - .062), r * .75, 'Lens glass', 28)
    B('Camera board', (cx, cy - .04, cz - .062), (.075, .003, .032), 'PCB green', 0)


def voyager():                                            # native frame: bus centre 0,0,0; dish towards +y; bus radius ~.93, height ~.58
    global GROUP
    GROUP = group('Propellant_Tank')
    lathe('Hydrazine tank', G(0, -.355, 0), G(0, 1, 0), [(.355 * math.sin(t * math.pi / 20), .355 - .355 * math.cos(t * math.pi / 20)) for t in range(21)], 'Titanium', 56)
    torus('Tank belt', G(0, 0, 0), G(0, 1, 0), .358, .012, 'Anodised aluminium', 64, 8)
    for k in range(4):
        a = math.radians(45 + 90 * k); TB('Tank strut', [(.36 * math.cos(a), 0, .36 * math.sin(a)), (.56 * math.cos(a), -.2, .56 * math.sin(a))], .014, 'Steel tube')
    names = [('Computers', ['Computer command system', 'Flight data system', 'Attitude computer'], (0, 1, 2)), ('Tape_Recorder', ['Tape recorder'], (4,)), ('Radio_Transmitters', ['S-band transmitter', 'X-band transmitter', 'Receiver'], (6, 7, 8))]
    for gname, units, bays in names:
        GROUP = group(gname)
        for u, b in zip(units, bays):
            a = math.radians(36 * b + 18); c, s = math.cos(a), math.sin(a); R = Matrix.Rotation(-a, 3, 'Z')
            def P(r, t, y): return G(r * c - t * s, y, r * s + t * c)
            mat = {'Computers': 'Avionics box (alodine)', 'Tape_Recorder': 'Avionics box (black)', 'Radio_Transmitters': 'Avionics box (grey)'}[gname]
            box(u, P(.70, 0, 0), (.20, .42, .40), mat, rot=R, bevel=.008)
            for k in range(6): box('Circuit card', P(.70, -.17 + k * .068, .205), (.17, .008, .02), 'PCB green', rot=R)
            for k in (-1, 1): box('Connector', P(.59, k * .1, .08), (.02, .1, .05), 'Avionics box (black)', rot=R, bevel=.003)
            if gname == 'Tape_Recorder':
                for k in (-1, 1): cyl('Tape reel', P(.70, k * .1, .20), P(.70, k * .1, .235), .085, 'Magnetic tape brown', 36); cyl('Reel hub', P(.70, k * .1, .235), P(.70, k * .1, .245), .03, 'Gold plated', 24)


if SLUG == 'voyager1': voyager()
if SLUG == 'voyager2':                                    # the model is tilted: its dish axis points to (-x, +y); scale from the dish size
    voyager()
    import mathutils
    ax = Vector((-.853, 0, .522)).normalized()            # Blender frame (glTF -.853, .522, 0)
    q = Vector((0, 0, 1)).rotation_difference(ax)
    ROOT.matrix_world = mathutils.Matrix.Translation(G(1.21, 1.25, 0)) @ q.to_matrix().to_4x4() @ mathutils.Matrix.Scale(.40, 4)
    bpy.context.view_layer.update()
export()
