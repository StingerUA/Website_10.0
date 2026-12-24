"""Insides for the models that came as one merged mesh, and the whole Mars Reconnaissance Orbiter (procedural).
MODEL=<slug> python3 <blender runner> build_internals.py out.glb
Everything is built in metres inside a box W x H x D (glTF axes: x right, y up, z front) and then moved, turned and
scaled into the frame of the site's model by PLACE."""
import math, os
from pathlib import Path
SLUG = os.environ['MODEL']; MODEL_NAME = SLUG + '_internals'
KIT = Path(__file__).resolve().parents[1] / 'satellites' / 'satkit.py'
exec(compile(KIT.read_text(), str(KIT), 'exec'))
EXPORT_SRC = EXPORT_SRC.replace('ROOT.location = -(mn + mx) / 2', 'pass')
principled('PCB green', (.05, .35, .12), 0, .5)
principled('Cell sleeve blue', (.07, .16, .42), .1, .35)
principled('Gold plated', (.95, .72, .26), 1, .25)
principled('Steel', (.72, .73, .75), 1, .3)
principled('CFRP tank', (.045, .045, .05), .1, .35)
principled('Hot exhaust', (.45, .32, .24), 1, .35)
principled('Engine paint', (.10, .11, .13), .3, .5)
principled('Orange cable', (.9, .32, .03), 0, .45)

def G(x, y, z): return Vector((x, -z, y))
def B(name, c, s, m, bevel=.006, rot=None): return box(name, G(*c), (s[0], s[2], s[1]), m, rot=rot, bevel=bevel)
def Y(name, a, b, r, m, n=24): return cyl(name, G(*a), G(*b), r, m, n)
def TB(name, pts, r, m, n=8): return tube(name, [G(*p) for p in pts], r, m, n)
def L(name, o, d, prof, m, n=40): return lathe(name, G(*o), G(*d), prof, m, n)
def ball(name, c, r, m, k=1.0):                              # sphere, or a capsule stretched along y by k
    return L(name, (c[0], c[1] - r * k, c[2]), (0, 1, 0), [(r * math.sin(t * math.pi / 20), r * k - r * k * math.cos(t * math.pi / 20)) for t in range(21)], m, 44)
def grp(n):
    global GROUP
    GROUP = group(n)

def tank(c, r, k=1.0, mat='Titanium'):
    ball('Tank', c, r, mat, k); torus('Tank belt', G(*c), G(0, 1, 0), r * 1.005, r * .035, 'Anodised aluminium', 56, 8)
    Y('Tank port', (c[0], c[1] + r * k, c[2]), (c[0], c[1] + r * k + r * .16, c[2]), r * .07, 'Steel', 14)
def computers(c, s=1.0, n=2):
    for i in range(n):
        x = c[0] + (i - (n - 1) / 2) * .34 * s
        B('Computer', (x, c[1], c[2]), (.30 * s, .24 * s, .26 * s), 'Avionics box (alodine)', .008 * s)
        for k in range(6): B('Circuit card', (x - .11 * s + k * .044 * s, c[1] + .125 * s, c[2]), (.008 * s, .02 * s, .22 * s), 'PCB green', 0)
        B('Connector row', (x, c[1], c[2] + .135 * s), (.22 * s, .06 * s, .02 * s), 'Avionics box (black)', .002)
    TB('Harness', [(c[0] - .17 * s, c[1] + .1 * s, c[2] + .15 * s), (c[0], c[1] + .19 * s, c[2] + .18 * s), (c[0] + .17 * s, c[1] + .1 * s, c[2] + .15 * s)], .012 * s, 'Copper harness')
def batteries(c, s=1.0, nx=4, nz=2):
    B('Battery tray', (c[0], c[1] - .11 * s, c[2]), (nx * .1 * s + .04 * s, .02 * s, nz * .15 * s + .04 * s), 'Anodised aluminium', .003)
    for i in range(nx):
        for j in range(nz):
            x, z = c[0] + (i - (nx - 1) / 2) * .1 * s, c[2] + (j - (nz - 1) / 2) * .15 * s
            B('Battery cell', (x, c[1], z), (.085 * s, .20 * s, .13 * s), 'Cell sleeve blue', .008 * s)
            for q in (-1, 1): Y('Terminal', (x, c[1] + .1 * s, z + q * .04 * s), (x, c[1] + .118 * s, z + q * .04 * s), .010 * s, 'Gold plated', 10)
def wheel(c, d, r):
    d = Vector(d).normalized(); c = Vector(c); a = c - d * r * .28
    L('Reaction wheel', tuple(a), tuple(d), [(0, 0), (r * .92, 0), (r, r * .08), (r, r * .48), (r * .92, r * .56), (r * .3, r * .62), (0, r * .62)], 'Anodised aluminium', 44)
    e = c + d * r * .34; Y('Wheel motor', tuple(e), tuple(e + d * r * .14), r * .24, 'Avionics box (black)', 24)
def wheels(c, r, gap):
    for sx in (-1, 1):
        for sz in (-1, 1): wheel((c[0] + sx * gap, c[1], c[2] + sz * gap), (sx * .6, .7, sz * .6), r)

def comsat(W, H, D, electric=False):
    grp('Propellant_Tanks'); m = min(W, D)
    if electric:
        for sx in (-1, 1): tank((sx * m * .19, 0, 0), m * .165, 1.7, 'CFRP tank')
        Y('Feed line', (-m * .19, H * .30, 0), (m * .19, H * .30, 0), .014, 'Steel', 12)
    else:
        for sy in (-1, 1): tank((0, sy * H * .2, 0), min(m * .27, H * .19), 1.0)
        for sx in (-1, 1): tank((sx * m * .36, 0, 0), m * .085, 1.0, 'CFRP tank')
        TB('Feed line', [(m * .05, -H * .02, m * .05), (m * .12, 0, m * .1), (m * .05, H * .02, m * .05)], .014, 'Steel')
    grp('Transponders'); z = -D * .42
    B('Equipment panel', (0, 0, z), (W * .88, H * .86, .03), 'Honeycomb panel', .002)
    n = 8
    for i in range(n):
        y = (i - (n - 1) / 2) * H * .1
        for sx in (-1, 1):
            Y('Amplifier tube', (sx * W * .08, y, z + .07), (sx * W * .30, y, z + .07), H * .022, 'Gold plated' if i % 2 else 'Copper harness', 20)
            B('Amplifier supply', (sx * W * .37, y, z + .07), (W * .09, H * .07, .11), 'Avionics box (grey)', .004)
        TB('Waveguide', [(-W * .07, y, z + .07), (0, y + H * .03, z + .12), (W * .07, y, z + .07)], .011, 'Steel')
    grp('Computers'); computers((0, H * .1, D * .33), min(W, H) * .42)
    grp('Batteries'); batteries((0, -H * .27, D * .32), min(W, H) * .42, 6, 2)
    grp('Reaction_Wheels'); wheels((0, H * .40, 0), m * .115, m * .3)

def orbiter(W, H, D, wheels_=True):
    m = min(W, H, D)
    grp('Propellant_Tanks'); tank((0, 0, 0), m * .27)
    for sx in (-1, 1): tank((sx * W * .33, -H * .2, 0), m * .11, 1.0, 'CFRP tank')
    TB('Feed line', [(m * .2, -H * .2, m * .1), (W * .25, -H * .28, 0), (W * .33, -H * .3, 0)], m * .012, 'Steel')
    grp('Computers'); computers((0, H * .05, D * .37), m * .5)
    grp('Batteries'); batteries((0, -H * .3, -D * .33), m * .5, 5, 2)
    if wheels_: grp('Reaction_Wheels'); wheels((0, H * .37, 0), m * .11, m * .26)

def imager(W, H, D, electric):
    m = min(W, H, D)
    grp('Detector')                                          # focal plane with its electronics
    B('Sensor plate', (0, H * .36, 0), (m * .42, .03, m * .3), 'Anodised aluminium', .004)
    for k in range(4): B('Line sensor', (0, H * .36 + .022, (k - 1.5) * m * .06), (m * .34, .012, m * .028), 'Lens glass', .001)
    B('Sensor electronics', (0, H * .36 - .07, 0), (m * .34, .09, m * .24), 'Avionics box (black)', .005)
    for k in (-1, 1): TB('Flat cable', [(k * m * .15, H * .36 - .1, 0), (k * m * .2, H * .28, m * .05), (k * m * .16, H * .2, m * .14)], .010, 'Kapton tape amber')
    grp('Computers'); computers((0, H * .06, D * .22), m * .55)
    grp('Batteries'); batteries((0, -H * .16, -D * .2), m * .5, 5, 2)
    grp('Reaction_Wheels'); wheels((0, H * .2, -D * .16), m * .10, m * .17)
    if electric:
        grp('Electric_Propulsion'); tank((0, -H * .20, m * .16), m * .15, 1.2, 'CFRP tank')
        L('Hall thruster', (0, -H * .40, 0), (0, -1, 0), [(0, 0), (m * .13, 0), (m * .15, m * .03), (m * .15, m * .12), (m * .115, m * .12), (m * .11, m * .05), (m * .055, m * .05), (m * .05, m * .12), (0, m * .12)], 'Anodised aluminium', 48)
        Y('Cathode', (m * .18, -H * .40, 0), (m * .15, -H * .40 - m * .12, 0), m * .02, 'Steel', 16)
        TB('Xenon line', [(0, -H * .31, m * .16), (m * .06, -H * .36, m * .12), (0, -H * .40, 0)], .010, 'Steel')

def place(o, k, M=None):                                      # local metres -> model units: M (columns = local axes, glTF), scale, offset
    import mathutils
    M = mathutils.Matrix(M) if M else mathutils.Matrix.Identity(3); C = mathutils.Matrix(((1, 0, 0), (0, 0, -1), (0, 1, 0)))
    ROOT.matrix_world = mathutils.Matrix.Translation(G(*o)) @ (C @ M @ C.transposed()).to_4x4() @ mathutils.Matrix.Scale(k, 4)
    bpy.context.view_layer.update()

if SLUG == 'zhurong':                                         # body box x -.27...10, y -.25...-.10, z +-.135 ; 1 unit = 5 m here
    grp('Heat_Store')
    for x in (-.80, .0):
        Y('Heat store can', (x, .02, 0), (x, .30, 0), .33, 'Anodised aluminium', 56); Y('Black absorber', (x, .30, 0), (x, .315, 0), .31, 'Black paint', 56)
        for k in range(10):
            a = k * math.pi / 5; Y('Undecane tube', (x + .24 * math.cos(a), .0, .24 * math.sin(a)), (x + .24 * math.cos(a), .27, .24 * math.sin(a)), .045, 'Copper harness', 16)
    grp('Computers'); computers((-.10, -.2, -.32), .95)
    grp('Batteries'); batteries((-.45, -.2, .34), 1.0, 6, 2)
    place((-.045, -.175, 0), .2)
if SLUG == 'exomars': orbiter(1.8, 1.9, 3.4); place((0, -.035, 0), .045)
if SLUG == 'marsodyssey': orbiter(2.0, 1.7, 2.2, True); place((-.15, 0, -.10), .098, ((.91, 0, .41), (0, 1, 0), (-.41, 0, .91)))
if SLUG == 'imece': imager(1.5, 2.0, 1.5, True); place((-.02, .20, 0), .13)
if SLUG == 'lagari':                                          # the camera looks along +x
    imager(1.2, 1.6, 1.4, False); place((-.12, .02, -.06), .42, ((0, 1, 0), (-1, 0, 0), (0, 0, 1)))
if SLUG == 'turksat-1a': comsat(1.8, 2.4, 1.6); place((.035, -.035, 1.13), .125, ((.945, 0, .327), (0, 1, 0), (-.327, 0, .945)))
if SLUG == 'turksat-1b': comsat(1.8, 2.7, 1.8); place((0, .142, 0), .055)
if SLUG == 'turksat-4a': comsat(1.7, 2.0, 1.9); place((-.022, -.012, 0), .045)
if SLUG == 'turksat-5a': comsat(1.6, 1.6, 3.2, True); place((0, -.005, .05), .046)

if SLUG == 'toyota':                                          # hybrid drive, metres of the car (front +z)
    grp('Hybrid_Engine')
    B('Engine block', (.18, .52, 1.42), (.46, .36, .40), 'Engine paint', .02); B('Cylinder head', (.18, .75, 1.42), (.44, .12, .34), 'Anodised aluminium', .012)
    B('Engine cover', (.18, .84, 1.42), (.40, .06, .30), 'Black paint', .02)
    for k in range(4):
        TB('Intake pipe', [(.02 + k * .105, .74, 1.60), (.02 + k * .105, .80, 1.72), (.02 + k * .105, .68, 1.78)], .028, 'Black paint', 14)
        TB('Exhaust pipe', [(.02 + k * .105, .72, 1.24), (.02 + k * .105, .66, 1.14), (.18, .48, 1.10)], .022, 'Hot exhaust', 12)
    L('Motor housing', (-.06, .46, 1.42), (-1, 0, 0), [(0, 0), (.21, 0), (.23, .04), (.23, .30), (.18, .38), (0, .38)], 'Anodised aluminium', 44)
    for k in range(10):
        a = k * math.pi / 5; Y('Housing bolt', (-.07, .46 + .215 * math.cos(a), 1.42 + .215 * math.sin(a)), (-.11, .46 + .215 * math.cos(a), 1.42 + .215 * math.sin(a)), .012, 'Steel', 8)
    B('Power inverter', (-.30, .80, 1.42), (.32, .14, .28), 'Avionics box (grey)', .012)
    for k in range(3): TB('High-voltage cable', [(-.36 + k * .05, .74, 1.36), (-.38 + k * .05, .68, 1.30), (-.30 + k * .04, .60, 1.32)], .014, 'Orange cable')
    for sx in (-1, 1): Y('Drive shaft', (sx * .40, .38, 1.36), (sx * .66, .345, 1.25), .024, 'Steel', 16)
    B('Radiator', (0, .56, 1.86), (.92, .40, .04), 'Anodised aluminium', .004)
    for k in range(22): B('Radiator rib', (-.44 + k * .042, .56, 1.885), (.006, .38, .012), 'Black paint', 0)
    grp('Hybrid_Battery'); B('Battery case', (0, .34, -.75), (.98, .05, .34), 'Avionics box (black)', .01)
    for i in range(14): B('Battery module', (-.42 + i * .0645, .45, -.75), (.054, .17, .28), 'Cell sleeve blue', .006)
    B('Battery controller', (.0, .56, -.75), (.40, .05, .2), 'Avionics box (grey)', .006)
    TB('High-voltage cable', [(-.3, .36, -.58), (-.3, .24, -.3), (-.3, .22, .7), (-.3, .4, 1.2)], .018, 'Orange cable')
    grp('Fuel_and_Exhaust'); B('Fuel tank', (.0, .29, -1.15), (.95, .17, .34), 'Black paint', .05)
    TB('Exhaust line', [(.18, .46, 1.12), (.14, .26, .85), (.12, .22, .2), (.12, .22, -.7), (.36, .22, -1.4), (.5, .24, -1.7)], .03, 'Hot exhaust', 16)
    Y('Catalyst', (.14, .24, .55), (.12, .22, .2), .07, 'Steel', 24); Y('Silencer', (.12, .24, -1.68), (.62, .24, -1.68), .10, 'Steel', 32)

if SLUG == 'marsreconnaissance':                              # built whole; metres, dish up, cameras down
    W, H, D = 1.9, 2.3, 1.7
    grp('Spacecraft_Bus')
    for a, c, s in (('front', (0, 0, D / 2), (W, H, .03)), ('back', (0, 0, -D / 2), (W, H, .03)), ('left', (-W / 2, 0, 0), (.03, H, D)), ('right', (W / 2, 0, 0), (.03, H, D)), ('top', (0, H / 2, 0), (W, .03, D)), ('floor', (0, -H / 2, 0), (W + .1, .05, D + .1))):
        box('Blanket ' + a, G(*c), (s[0], s[2], s[1]), 'Honeycomb panel' if a == 'floor' else 'Gold MLI (aluminised Kapton)', bevel=.004, crinkle_mm=0 if a == 'floor' else 14, subdiv=0 if a == 'floor' else 5)
    for sx in (-1, 1):
        for sz in (-1, 1): Y('Corner strut', (sx * W * .5, -H * .5, sz * D * .5), (sx * W * .5, H * .5, sz * D * .5), .035, 'CFRP substrate', 14)
        B('Radiator', (sx * (W / 2 + .02), -.25, .1), (.02, 1.1, 1.0), 'OSR radiator', .002)
        Y('Star tracker', (sx * .6, H / 2, -.6), (sx * .75, H / 2 + .32, -.75), .08, 'Black paint', 24)
    grp('High_Gain_Antenna'); o = (0, 2.55, .55); d = Vector((0, .5, .87)).normalized(); O = Vector(o)
    prof = [(1.5 * t / 14, .42 * (t / 14) ** 2) for t in range(15)]; L('Dish', o, tuple(d), prof + [(1.5, .45)] + [(r, z - .03) for r, z in reversed(prof)], 'White paint', 72)
    torus('Dish rim', G(*(O + d * .43)), G(*d), 1.5, .022, 'White paint', 72, 8)
    f = O + d * 1.15; u = Vector((1, 0, 0)); v = d.cross(u)
    for k in range(3):
        a = math.radians(90 + 120 * k); p = O + d * .17 + (u * math.cos(a) + v * math.sin(a)) * .95; TB('Feed strut', [tuple(p), tuple(f)], .02, 'CFRP substrate')
    L('Subreflector', tuple(f), tuple(-d), [(0, 0), (.2, .02), (.22, .05), (0, .09)], 'White paint', 36); L('Feed horn', tuple(O), tuple(d), [(.05, 0), (.05, .3), (.12, .5), (.10, .5), (.04, .3)], 'Gold plated', 32)
    B('Radio amplifiers', tuple(O - d * .28), (.7, .35, .3), 'Gold MLI (aluminised Kapton)', .02)
    TB('Antenna mast', [(0, H / 2, -.1), (0, 1.9, -.05), tuple(O - d * .2)], .07, 'CFRP substrate', 16); Y('Gimbal', (-.18, 1.95, -.02), (.18, 1.95, -.02), .13, 'Anodised aluminium', 28)
    for sx, nm in ((-1, 'Solar_Wing_Left'), (1, 'Solar_Wing_Right')):
        grp(nm); a = math.radians(18); ux = Vector((sx * math.cos(a), math.sin(a), 0)); h = Vector((sx * W / 2, .75, 0)); c = h + ux * (.75 + 2.67)
        Y('Wing arm', tuple(h), tuple(h + ux * .8), .06, 'CFRP substrate', 16); Y('Wing gimbal', tuple(h + ux * .02), tuple(h + ux * .28), .14, 'Anodised aluminium', 28)
        for q in (-1, 1):
            pc = c + ux * (q * 1.345); n = Vector((0, 0, 1))
            plate('Cells', G(*pc) , G(*ux), G(0, 0, 1).cross(G(*ux)) if False else G(*(Vector((0, 0, 1)).cross(ux))), 2.6, 2.5, 'Solar cells', thick=.03)
            plate('Panel back', G(*(pc - n * .035)), G(*ux), G(*(Vector((0, 0, 1)).cross(ux))), 2.62, 2.52, 'CFRP substrate', thick=.03)
    grp('HiRISE'); x, z = -.35, .25; y0 = -H / 2 - .02
    L('Telescope barrel', (x, y0, z), (0, -1, 0), [(0, 0), (.36, 0), (.36, 1.35), (.33, 1.37), (.31, 1.35), (.31, .12), (0, .12)], 'Black Kapton MLI', 64)
    L('Main mirror', (x, y0 - .13, z), (0, -1, 0), [(.06, .0), (.25, .03), (.25, .0), (.06, -.02)], 'Mirror (SiC, silvered)', 56); L('Second mirror', (x, y0 - 1.15, z), (0, -1, 0), [(0, 0), (.07, 0), (.07, .05), (0, .05)], 'Anodised aluminium', 32)
    for k in range(3):
        a = math.radians(120 * k + 30); TB('Spider', [(x + .07 * math.cos(a), y0 - 1.17, z + .07 * math.sin(a)), (x + .31 * math.cos(a), y0 - 1.17, z + .31 * math.sin(a))], .012, 'CFRP substrate')
    torus('Barrel ring', G(x, y0 - .55, z), G(0, 1, 0), .365, .018, 'Anodised aluminium', 56, 8); B('Camera electronics', (x, y0 - .12, z - .42), (.5, .2, .12), 'Avionics box (alodine)', .008)
    grp('Weather_and_Context_Cameras'); Y('Context camera', (.42, y0, .52), (.42, y0 - .42, .52), .12, 'Black Kapton MLI', 36); Y('Context camera glass', (.42, y0 - .42, .52), (.42, y0 - .425, .52), .095, 'Lens glass', 32)
    B('MARCI', (.72, y0 - .08, .55), (.12, .14, .14), 'Avionics box (grey)', .006); Y('MARCI fish-eye', (.72, y0 - .15, .55), (.72, y0 - .18, .55), .045, 'Lens glass', 24)
    Y('Climate sounder post', (.72, y0, -.45), (.72, y0 - .16, -.45), .06, 'Anodised aluminium', 24); B('Climate sounder', (.72, y0 - .27, -.45), (.34, .22, .2), 'White paint', .012)
    for q in (-1, 1): Y('Climate sounder telescope', (.72 + q * .09, y0 - .27, -.35), (.72 + q * .09, y0 - .27, -.26), .055, 'Black paint', 24)
    grp('CRISM'); Y('CRISM gimbal', (.38, y0, .02), (.38, y0 - .12, .02), .19, 'Anodised aluminium', 40); B('CRISM body', (.38, y0 - .28, .02), (.34, .32, .34), 'Silver MLI', .02)
    L('CRISM baffle', (.38, y0 - .44, .02), (0, -1, 0), [(.08, 0), (.15, .24), (.135, .24), (.07, 0)], 'Black paint', 36); L('CRISM cooler', (.55, y0 - .28, .02), (1, 0, 0), [(.05, 0), (.20, .16), (.19, .17), (.03, .02)], 'Gold plated', 36)
    grp('SHARAD_Radar'); B('Radar box', (-.5, -H / 2 - .16, -.62), (.8, .24, .24), 'Silver MLI', .01)
    for q in (-1, 1): TB('Radar antenna', [(-.5 + q * .35, y0 - .14, -.62), (-.5 + q * .35, y0 - .14, -.62 - .4), (-.5 + q * 4.6, y0 - .35, -1.4)], .022, 'Kapton tape amber', 10)
    grp('Main_Engines')
    for k in range(6):
        a = k * math.pi / 3; c = (.42 * math.cos(a), .42 * math.sin(a), -D / 2)
        L('Engine nozzle', c, (0, 0, -1), [(.05, 0), (.045, .10), (.03, .16), (.10, .40), (.092, .40), (.02, .16)], 'Titanium', 36)
    for sx in (-1, 1):
        for sy in (-1, 1):
            B('Thruster block', (sx * .82, sy * .95, -D / 2 - .06), (.14, .14, .1), 'Anodised aluminium', .006); L('Small nozzle', (sx * .82, sy * .95, -D / 2 - .11), (0, 0, -1), [(.015, 0), (.045, .11), (.04, .11), (.01, 0)], 'Titanium', 24)
    orbiter(W * .95, H * .95, D * .95)
    place((0, 0, 0), 1 / 14.2)
export()
