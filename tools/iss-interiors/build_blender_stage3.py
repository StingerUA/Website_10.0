"""ISS Stage 3: a further, module-specific detailing pass for all 18 interiors.

Stage 3 runs the complete Stage 2 builder (same shells, racks, PBR materials, AO bake, export)
and adds on top of it, for every module:
  * common outfitting: crew safety kits (extinguisher + breathing apparatus), IMV ventilation
    diffusers and flex ducts, smoke detectors, deck foot restraints, photoluminescent egress
    markers, hatch windows and pressure-equalisation valves, tethered checklists, tablets and tape;
  * signature equipment per module: EMU spacesuits (Quest), Orlan suits (Poisk), WHC toilet,
    WRS/OGS fronts (Tranquility), Russian toilet, BD-2 treadmill, VB-3 cycle and portholes
    (Zvezda, Nauka), CEVIS and the nadir science window (Destiny), JEMRMS robotics station and
    end-cone windows (Kibo), galley table (Unity), dense logistics stowage (Leonardo, Kibo ELM,
    Zarya, Rassvet), BEAM structural bulkheads and impact sensors, Bishop CubeSat deployers,
    Prichal docking control panel, Cupola hand controllers and a tethered camera.

Representative educational reconstruction informed by public NASA/ESA/JAXA/Roscosmos photos;
not an as-flown survey. Blender 4.5 LTS:
  blender -b --factory-startup -t 2 --python build_blender_stage3.py -- --out DIR --modules all
"""
import math
from pathlib import Path

_SRC = Path(__file__).with_name('build_blender_stage2.py').read_text()
_LOOP = "for key in (list(SPECS) if A.modules=='all' else A.modules.split(',')):build(key)"
assert _LOOP in _SRC, 'Stage 2 builder changed; update build_blender_stage3.py'
_SRC = _SRC.replace(_LOOP, '')
for a, b in [("_stage2.blend", "_stage3.blend"), ("_stage2_web.blend", "_stage3_web.blend"),
             ("_stage2.png", "_stage3.png"), ("_stage2.glb", "_stage3.glb"), ("'stage':2", "'stage':3")]:
    assert a in _SRC, a
    _SRC = _SRC.replace(a, b)
exec(compile(_SRC, 'build_blender_stage2.py', 'exec'), globals())

from mathutils import Vector

RU = ['cargo_ru', 'service', 'rulab', 'airlock_ru']
_stage2_refine = refine_module
_stage2_materials = materials


def materials():
    _stage2_materials()
    mat('Suit fabric', (.86, .85, .80), rough=.92, fabric=True)
    mat('Visor gold', (.83, .58, .18), 1.0, .12)
    mat('Extinguisher red', (.55, .03, .02), .2, .35)
    mat('Egress green', (.55, .85, .45), rough=.5, emission=.35)
    mat('Rubber black', (.015, .015, .016), rough=.9)


# ---------------------------------------------------------------- small geometry helpers
def sphere(name, c, r, ma, nu=24, nv=12, t0=0.0, t1=math.pi, axis=(0, 0, 1)):
    ax = Vector(axis).normalized()
    u = ax.orthogonal().normalized(); v = ax.cross(u)
    vs = []; fs = []
    for j in range(nv + 1):
        t = t0 + (t1 - t0) * j / nv
        for i in range(nu):
            a = i * 2 * math.pi / nu
            p = Vector(c) + r * (math.sin(t) * (math.cos(a) * u + math.sin(a) * v) + math.cos(t) * ax)
            vs.append(tuple(p))
    for j in range(nv):
        for i in range(nu):
            fs.append((j * nu + i, j * nu + (i + 1) % nu, (j + 1) * nu + (i + 1) % nu, (j + 1) * nu + i))
    ob = mesh(name, vs, fs, ma)
    for p in ob.data.polygons: p.use_smooth = True
    return ob


def ring_xz(name, c, r, thick, ma, axis='y', n=32):
    """Closed tube loop around an axis."""
    c = Vector(c); pts = []
    for i in range(n + 1):
        a = i * 2 * math.pi / n
        if axis == 'y': pts.append(c + Vector((r * math.cos(a), 0, r * math.sin(a))))
        elif axis == 'x': pts.append(c + Vector((0, r * math.cos(a), r * math.sin(a))))
        else: pts.append(c + Vector((r * math.cos(a), r * math.sin(a), 0)))
    return _base_cable(name, pts, thick, ma)


def lathe(name, c, profile, ma, axis='z', n=24):
    c = Vector(c); vs = []; fs = []
    for r, h in profile:
        for i in range(n):
            a = i * 2 * math.pi / n
            if axis == 'z': vs.append(tuple(c + Vector((r * math.cos(a), r * math.sin(a), h))))
            elif axis == 'x': vs.append(tuple(c + Vector((h, r * math.cos(a), r * math.sin(a)))))
            else: vs.append(tuple(c + Vector((r * math.cos(a), h, r * math.sin(a)))))
    for j in range(len(profile) - 1):
        for i in range(n): fs.append((j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i))
    ob = mesh(name, vs, fs, ma)
    for p in ob.data.polygons: p.use_smooth = True
    return ob


def bay_ys(L, n):
    step = (L - .8) / n
    return [-L / 2 + .4 + (i + .5) * step for i in range(n)], step


# ---------------------------------------------------------------- common outfitting
def safety_kit(x, y, z, sg, ru=False):
    """Portable fire extinguisher and breathing apparatus on a bulkhead (sg = which end)."""
    yy = y - sg * .16
    cyl('Portable fire extinguisher', (x, yy, z - .22), (x, yy, z + .20), .062, 'Extinguisher red', 20)
    sphere('Extinguisher dome', (x, yy, z + .20), .062, 'Extinguisher red', 16, 6, 0, math.pi / 2)
    cyl('Extinguisher valve', (x, yy, z + .25), (x, yy, z + .31), .02, 'Silver', 12)
    _base_cable('Extinguisher nozzle hose', [(x, yy, z + .29), (x + .05, yy - sg * .03, z + .33), (x + .09, yy - sg * .05, z + .22)], .012, 'Rubber black')
    for zz in [z - .12, z + .1]: ring_xz('Extinguisher strap', (x, yy, zz), .066, .008, 'Silver', 'z', 20)
    box('Extinguisher bracket', (x, y - sg * .085, z), (.16, .03, .5), 'Silver', .006)
    px = x - math.copysign(.32, x)
    box('Breathing apparatus pouch', (px, yy, z), (.24, .16, .34), 'Green' if ru else 'Blue', .04)
    box('Breathing apparatus label', (px, yy - sg * .083, z + .08), (.15, .003, .05), 'Paper', .001)
    text('OU-1' if ru else 'PFE', (x, yy - sg * .066, z - .02), .03, 'Paper', (math.pi / 2 if sg == 1 else -math.pi / 2, 0, 0))
    text('IPK' if ru else 'PBA', (px, yy - sg * .085, z + .08), .022, 'Dark', (math.pi / 2 if sg == 1 else -math.pi / 2, 0, 0))
    box('Emergency placard', (x * .5 + px * .5, y - sg * .075, z + .36), (.48, .004, .07), 'Red', .001)
    text('FIRE / ATMOS', (x * .5 + px * .5, y - sg * .078, z + .36), .026, 'Paper', (math.pi / 2 if sg == 1 else -math.pi / 2, 0, 0))


def hatch_extras(L, sg, ru):
    y = sg * (L / 2) - sg * .11
    if ru:
        c = (0, y - sg * .05, .25)
    else:
        c = (0, y - sg * .02, .26)
    cyl('Hatch viewing window frame', c, (c[0], c[1] - sg * .012, c[2]), .085, 'Silver', 24)
    cyl('Hatch viewing window', (c[0], c[1] - sg * .012, c[2]), (c[0], c[1] - sg * .016, c[2]), .062, 'Glass', 24)
    v = (.30, y - sg * .02, -.26)
    cyl('Pressure equalisation valve', v, (v[0], v[1] - sg * .06, v[2]), .035, 'Silver', 16)
    cyl('MPEV cap', (v[0], v[1] - sg * .06, v[2]), (v[0], v[1] - sg * .075, v[2]), .028, 'Red', 16)
    text('MPEV', (v[0], v[1] - sg * .02, v[2] + .07), .02, 'Dark', (math.pi / 2 if sg == 1 else -math.pi / 2, 0, 0))
    for k in range(2):
        box('Hatch actuator gearbox', (-.32 + k * .64, y - sg * .03, .05), (.09, .06, .12), 'Silver', .008)


def ventilation(L, n, ru):
    ys, step = bay_ys(L, n)
    for j, y in enumerate(ys):
        side = 1 if j % 2 else -1
        x = side * .55
        box('IMV diffuser housing', (x, y, 1.21), (.34, .24, .035), 'Off white', .006)
        for k in range(7): box('Diffuser louvre', (x, y - .09 + k * .03, 1.19), (.30, .008, .012), 'Dark', 0)
        if j % 2 == 0:
            cyl('Smoke detector', (0, y + step * .3, 1.232), (0, y + step * .3, 1.205), .048, 'Ivory', 20)
            cyl('Smoke detector grille', (0, y + step * .3, 1.204), (0, y + step * .3, 1.2), .032, 'Dark', 16)
            box('Smoke detector LED', (.03, y + step * .3, 1.199), (.008, .008, .004), 'LED', 0)
    # flexible duct between two diffusers along one upper corner
    _base_cable('IMV flex duct', [(.92, -L / 2 + .45, .98), (.98, -L * .2, 1.0), (.95, L * .1, .97), (.99, L / 2 - .45, 1.0)], .055, 'Hose grey')
    for t in [-L * .3, 0, L * .3]: ring_xz('Duct hose clamp', (.97, t, .99), .058, .009, 'Silver', 'x', 16)


def deck_outfitting(L, n, ru, gym=False):
    ys, step = bay_ys(L, n)
    for j, y in enumerate(ys):
        # Node 3's deck is taken by ARED and T2; restraints there belong to the machines.
        for x in ([] if gym else [-.35, .35]):
            _base_cable('Foot restraint loop', [(x - .13, y, -1.225), (x - .1, y, -1.14), (x + .1, y, -1.14), (x + .13, y, -1.225)], .016, 'Blue' if not ru else 'Green')
        for x in [-1.0, 1.0]:
            box('Photoluminescent egress marker', (x * .985, y, -1.205), (.03, .16, .02), 'Egress green', .002)
        if j % 2 and not gym:  # (a patch buried inside the T2 treadmill crashed the AO bake)
            box('Velcro patch', (-.62, y + step * .25, -1.228), (.18, .12, .004), 'Velcro', 0)


def tethered_items(L, n, key):
    ys, step = bay_ys(L, n)
    for j, y in enumerate(ys[::2]):
        side = -1 if j % 2 else 1
        x = side * 1.0
        box('Clipped procedure checklist', (x, y + .12, .55), (.01, .21, .29), 'Paper', .001)
        for k in range(6): box('Checklist line', (x - side * .007, y + .05 + (k % 2) * .03, .63 - k * .035), (.002, .12 - (k % 3) * .02, .006), 'Dark', 0)
        box('Checklist clip', (x - side * .01, y + .12, .70), (.015, .06, .02), 'Silver', .002)
        if j % 2 == 0:
            box('Crew tablet', (x, y - .2, .15), (.012, .19, .26), 'Dark', .01)
            box('Tablet screen', (x - side * .007, y - .2, .15), (.002, .165, .225), 'Display', 0)
            for k in range(4): box('Tablet UI tile', (x - side * .009, y - .25 + (k % 2) * .09, .21 - (k // 2) * .1), (.001, .07, .07), 'Pixels', 0)
        else:
            ring_xz('Grey tape roll', (x - side * .02, y - .18, .2), .045, .02, 'Hose grey', 'x', 20)
            _base_cable('Tether cord', [(x - side * .02, y - .18, .25), (x - side * .08, y - .1, .4), (x, y - .02, .62)], .003, 'Orange cable')
    # a camcorder on a wall bracket looking down the module
    box('Camcorder bracket', (-1.02, -L / 2 + .9, .95), (.04, .06, .14), 'Silver', .004)
    box('Camcorder body', (-.96, -L / 2 + .95, .98), (.10, .18, .09), 'Dark', .012)
    cyl('Camcorder lens', (-.96, -L / 2 + 1.04, .98), (-.96, -L / 2 + 1.12, .98), .03, 'Dark', 16)
    cyl('Camcorder lens glass', (-.96, -L / 2 + 1.12, .98), (-.96, -L / 2 + 1.123, .98), .024, 'Glass', 16)


# ---------------------------------------------------------------- signature equipment
def emu(cx, cy, side, ma='Suit fabric', commander=False):
    """EMU on its don/doff stand: PLSS, hard upper torso, helmet with EVVA, arms, legs, DCM."""
    back = side  # towards the wall
    box('EMU don/doff frame', (cx + back * .30, cy, -.15), (.04, .55, 2.0), 'Silver', .006)
    for z in [-.95, .75]: box('EMU stand crossbar', (cx + back * .27, cy, z), (.06, .62, .04), 'Silver', .004)
    box('PLSS backpack', (cx + back * .17, cy, .38), (.22, .58, .72), 'White', .05)
    for k in range(3): box('PLSS cover seam', (cx + back * .055, cy - .2 + k * .2, .38), (.004, .006, .66), 'Pale panel', 0)
    lathe('Hard upper torso', (cx, cy, .05), [(.16, 0), (.25, .08), (.27, .35), (.25, .55), (.17, .64)], ma, 'z', 24)
    box('Display and control module', (cx - back * .29, cy, .37), (.12, .30, .17), 'White', .03)
    for k in range(4): cyl('DCM control knob', (cx - back * .35, cy - .1 + k * .065, .41), (cx - back * .38, cy - .1 + k * .065, .41), .016, 'Dark' if k % 2 else 'Silver', 12)
    box('DCM display', (cx - back * .351, cy + .06, .33), (.003, .1, .045), 'Display', 0)
    ring_xz('Helmet neck ring', (cx, cy, .68), .14, .022, 'Silver', 'z')
    sphere('Pressure bubble helmet', (cx, cy, .80), .16, 'Clear glazing', 24, 12)
    sphere('EVVA shell', (cx + back * .015, cy, .81), .178, 'White', 24, 10, 0, math.pi * .62, (0, 0, 1))
    sphere('EVVA gold sun visor', (cx - back * .03, cy, .80), .172, 'Visor gold', 24, 8, math.pi * .38, math.pi * .78, (-back, 0, 0))
    for k in [-1, 1]:
        cyl('EVVA helmet light', (cx - back * .02, cy + k * .19, .82), (cx - back * .12, cy + k * .19, .82), .035, 'Dark', 12)
    for s in [-1, 1]:
        sh = Vector((cx, cy + s * .29, .52)); el = Vector((cx - back * .06, cy + s * .36, .18)); wr = Vector((cx - back * .14, cy + s * .34, -.12))
        sphere('Shoulder bearing', sh, .1, ma, 16, 8)
        cyl('Upper arm', sh, el, .078, ma, 16); cyl('Lower arm', el, wr, .07, ma, 16)
        ring_xz('Arm bearing', tuple(sh * .5 + el * .5), .081, .012, 'Silver', 'z', 20)
        ring_xz('Wrist disconnect', tuple(wr), .07, .016, 'Anodized blue' if s < 0 else 'Red', 'z', 20)
        box('EVA glove', tuple(wr + Vector((-back * .02, 0, -.11))), (.06, .1, .17), 'Pale panel', .03)
        for f in range(4): box('Glove fingertip', tuple(wr + Vector((-back * .02, -.035 + f * .023, -.21))), (.03, .018, .05), 'Rubber black', .008)
        hip = Vector((cx, cy + s * .12, .02)); knee = Vector((cx - back * .03, cy + s * .14, -.48)); ank = Vector((cx, cy + s * .14, -.92))
        cyl('Lower torso / leg', hip, knee, .1, ma, 16); cyl('Leg', knee, ank, .088, ma, 16)
        ring_xz('Knee joint', tuple(knee), .1, .01, 'Silver', 'z', 20)
        if commander:
            for z in [-.3, -.6]: ring_xz('Commander red stripe', (knee.x, knee.y, z), .093, .012, 'Red', 'z', 20)
        box('EVA boot', tuple(ank + Vector((-back * .05, 0, -.08))), (.26, .12, .12), 'Pale panel', .03)
    box('Body seal closure', (cx, cy, .04), (.52, .52, .05), 'Silver', .01)
    _base_cable('Service and cooling umbilical', [(cx - back * .3, cy - .1, .3), (cx - back * .34, cy - .3, .05), (cx - back * .1, cy - .42, -.45), (cx + back * .3, cy - .45, -.9)], .025, 'Hose grey')


def orlan(cx, cy, side, stripe='Red'):
    back = side
    box('Orlan backpack door', (cx + back * .2, cy, .25), (.22, .58, .95), 'White', .06)
    cyl('Door lever', (cx + back * .32, cy - .25, .25), (cx + back * .32, cy + .25, .25), .018, 'Silver', 12)
    lathe('Orlan rigid torso', (cx, cy, -.12), [(.2, 0), (.28, .12), (.3, .6), (.27, .9), (.18, 1.0)], 'Suit fabric', 'z', 24)
    sphere('Orlan helmet dome', (cx, cy, .82), .2, 'Suit fabric', 24, 10, 0, math.pi / 2)
    sphere('Orlan main visor', (cx - back * .05, cy, .78), .19, 'Glass', 20, 8, math.pi * .3, math.pi * .62, (-back, 0, 0))
    sphere('Orlan sun filter', (cx - back * .06, cy, .86), .195, 'Visor gold', 20, 6, math.pi * .12, math.pi * .3, (-back, 0, 0))
    box('Orlan control panel', (cx - back * .3, cy, .3), (.10, .34, .2), 'White', .03)
    for k in range(3): cyl('Panel knob', (cx - back * .35, cy - .09 + k * .09, .33), (cx - back * .38, cy - .09 + k * .09, .33), .02, 'Red' if k == 1 else 'Dark', 12)
    for s in [-1, 1]:
        sh = Vector((cx, cy + s * .32, .55)); wr = Vector((cx - back * .14, cy + s * .38, -.12))
        cyl('Orlan arm', sh, wr, .08, 'Suit fabric', 16)
        ring_xz('Orlan sleeve stripe', tuple(sh * .45 + wr * .55), .083, .014, stripe, 'z', 20)
        box('Orlan glove', tuple(wr + Vector((0, 0, -.12))), (.07, .1, .17), 'Pale panel', .03)
        hip = Vector((cx, cy + s * .13, -.1)); ank = Vector((cx, cy + s * .14, -.95))
        cyl('Orlan leg', hip, ank, .095, 'Suit fabric', 16)
        box('Orlan boot', tuple(ank + Vector((-back * .05, 0, -.07))), (.26, .12, .12), 'Pale panel', .03)
    box('Orlan restraint bracket', (cx + back * .36, cy, -.1), (.05, .5, 1.8), 'Silver', .006)


def porthole(c, normal, r=.2, ma_frame='Silver'):
    c = Vector(c); n = Vector(normal).normalized()
    cyl('Porthole frame', c, c + n * .04, r + .07, ma_frame, 32)
    cyl('Porthole glass', c + n * .041, c + n * .043, r, 'Glass', 32)
    for k in range(10):
        a = k * math.pi / 5; u = n.orthogonal().normalized(); v = n.cross(u)
        p = c + n * .045 + (r + .035) * (math.cos(a) * u + math.sin(a) * v)
        cyl('Porthole bolt', p, p + n * .01, .01, 'Dark', 8)
    # hinged protective cover, swung open
    u = n.orthogonal().normalized()
    hinge = c + n * .05 + u * (r + .08)
    cyl('Porthole cover hinge', hinge - n.cross(u) * .06, hinge + n.cross(u) * .06, .018, 'Silver', 10)
    cyl('Porthole cover (open)', hinge + n * .01, hinge + n * (2 * r + .12), r * .5, 'Off white', 24)


def toilet(side, y, ru=False):
    x = side * .92
    for oy in [-.42, .42]: box('Hygiene compartment wall', (x, y + oy, 0), (.40, .03, 2.1), 'Nomex' if ru else 'Off white', .01)
    box('Privacy curtain', (side * .73, y - .2, .15), (.02, .45, 1.8), 'Blue' if not ru else 'Green', .02)
    for k in range(6): box('Curtain fold', (side * .72, y - .38 + k * .07, .15), (.03, .012, 1.78), 'Blue' if not ru else 'Green', .004)
    lathe('Commode seat', (side * .98, y + .15, -.75), [(.17, 0), (.2, .04), (.12, .07), (.1, .02)], 'Ivory', 'x', 28)
    cyl('Commode body', (side * 1.12, y + .15, -.75), (side * 1.0, y + .15, -.75), .22, 'Silver', 28)
    for k in [-1, 1]: _base_cable('Thigh bar', [(side * .9, y + .15 + k * .25, -.5), (side * .8, y + .15 + k * .25, -.62), (side * .9, y + .15 + k * .25, -.82)], .018, 'Yellow')
    _base_cable('Urine hose', [(side * 1.08, y - .1, -.2), (side * .9, y - .05, -.3), (side * .78, y + .05, .05), (side * .82, y, .3)], .028, 'Hose grey')
    lathe('Urine funnel', (side * .82, y, .3), [(.028, 0), (.05, .08), (.075, .14)], 'Yellow', 'z', 20)
    box('Toilet control panel', (side * 1.08, y - .25, .45), (.04, .22, .3), 'Dark', .01)
    for k in range(4): box('Toilet panel indicator', (side * 1.058, y - .3 + k * .035, .52), (.004, .02, .02), 'LED' if k % 2 else 'Amber indicator', 0)
    box('Hygiene wipes pack', (side * 1.05, y + .32, .35), (.06, .14, .1), 'Paper', .02)
    face_label(side, y - .25, .67, 'ASU' if ru else 'WHC', .2, .05, 1.06)


def treadmill_bd2(y):
    box('BD-2 treadmill deck', (0, y, -1.17), (.72, 1.45, .12), 'Dark', .02)
    box('BD-2 belt', (0, y, -1.105), (.56, 1.3, .012), 'Rubber black', .004)
    box('BD-2 console', (0, y + .78, -.72), (.46, .07, .3), 'Dark', .01)
    box('BD-2 display', (0, y + .745, -.68), (.3, .002, .12), 'Display', 0)
    for s in [-1, 1]:
        _base_cable('BD-2 harness bungee', [(s * .34, y - .5, -1.1), (s * .45, y - .1, -.3), (s * .2, y, .25)], .014, 'Cream webbing')
        cyl('BD-2 console strut', (s * .2, y + .78, -1.1), (s * .2, y + .78, -.86), .02, 'Silver', 12)


def cycle_ergometer(y, ru=False, name='VB-3'):
    box(name + ' frame', (0, y, -1.1), (.5, .7, .18), 'Silver' if not ru else 'Pale panel', .02)
    cyl(name + ' flywheel housing', (-.12, y, -.85), (.12, y, -.85), .2, 'White' if not ru else 'Green', 32)
    for s in [-1, 1]:
        cyl(name + ' crank', (s * .14, y, -.85), (s * .14, y + .14, -.7), .015, 'Silver', 8)
        box(name + ' pedal', (s * .19, y + .14, -.7), (.11, .06, .025), 'Dark', .006)
    box(name + ' display', (0, y - .35, -.6), (.2, .03, .14), 'Dark', .01)
    box(name + ' readout', (0, y - .367, -.6), (.15, .002, .07), 'Display', 0)
    cyl(name + ' display post', (0, y - .33, -1.0), (0, y - .33, -.66), .02, 'Silver', 12)


def science_window(y):
    """Destiny's 20-inch nadir science window with WORF-style surround and hinged cover."""
    box('Window rack surround', (0, y, -1.215), (.86, .86, .03), 'Pale panel', .01)
    cyl('Science window bezel', (0, y, -1.2), (0, y, -1.185), .29, 'Silver', 48)
    cyl('Science window pane', (0, y, -1.21), (0, y, -1.205), .255, 'Glass', 48)
    for k in range(12):
        a = k * math.pi / 6; cyl('Window bolt', (.272 * math.cos(a), y + .272 * math.sin(a), -1.185), (.272 * math.cos(a), y + .272 * math.sin(a), -1.178), .011, 'Dark', 8)
    box('Hinged window shutter (open)', (.0, y + .33, -.98), (.56, .02, .5), 'Off white', .01)
    box('Camera bracket', (.2, y - .2, -1.05), (.06, .06, .25), 'Silver', .004)
    box('Earth observation camera', (.2, y - .2, -.9), (.16, .1, .1), 'Dark', .015)
    cyl('Telephoto lens', (.2, y - .2, -.95), (.2, y - .2, -1.15), .05, 'Dark', 20)


def galley_table(y):
    meal_table(y)
    for k in range(4):
        x = -.45 + k * .3
        box('Food container', (x, y + .45, -.56), (.22, .16, .1), 'Off white', .02)
        box('Food container label', (x, y + .37, -.56), (.12, .003, .05), 'Paper', 0)
    for k in range(3): cyl('Condiment bottle', (-.4 + k * .1, y - .2, -.6), (-.4 + k * .1, y - .2, -.48), .022, ['Red', 'Yellow', 'Green'][k], 12)
    box('Scissors on velcro', (.3, y - .2, -.595), (.14, .04, .006), 'Silver', .002)
    box('Galley food warmer', (1.0, y, -.2), (.25, .5, .3), 'Silver', .02)
    box('Food warmer door', (.87, y, -.2), (.01, .45, .25), 'Dark', .004)


def robotics_station(side, y):
    for k, z in enumerate([.45, .05]): screen(side, y - .18 + k * .36, z, .44)
    for k, yy in enumerate([y - .35, y + .35]):
        box('Hand controller base', (side * .98, yy, -.42), (.18, .16, .08), 'Dark', .02)
        cyl('Hand controller grip', (side * .98, yy, -.38), (side * .98, yy, -.2), .028, 'Rubber black', 12)
        box('Trigger', (side * .95, yy, -.24), (.02, .03, .03), 'Red' if k else 'Yellow', .004)
    face_label(side, y, .78, 'JEMRMS CONSOLE', .4, .07, 1.05)


def cubesat_deployer(x, y, z, k):
    box('CubeSat deployer', (x, y, z), (.12, .42, .12), 'Silver', .008)
    box('Deployer door', (x, y + .215, z), (.11, .01, .11), 'Anodized blue', .004)
    for j in range(4): box('Deployer rail', (x + (j % 2 - .5) * .1, y, z + (j // 2 - .5) * .1), (.008, .42, .008), 'Dark', 0)
    face_label(1, y, z + .07, 'NRCSD ' + str(k), .18, .03, x + .061)


def dslr(c, side):
    c = Vector(c)
    box('Camera body', tuple(c), (.13, .09, .1), 'Dark', .015)
    cyl('Long lens', tuple(c + Vector((-side * .05, 0, 0))), tuple(c + Vector((-side * .32, 0, 0))), .045, 'Dark', 24)
    cyl('Lens hood', tuple(c + Vector((-side * .32, 0, 0))), tuple(c + Vector((-side * .38, 0, 0))), .055, 'Rubber black', 24)
    _base_cable('Camera tether', [tuple(c + Vector((0, .05, .03))), tuple(c + Vector((side * .2, .25, .2))), tuple(c + Vector((side * .3, .5, .1)))], .004, 'Orange cable')


def beam_structure(L):
    for yy in [-L * .35, L * .35]:
        ring_xz('BEAM bulkhead ring', (0, yy, 0), 1.33, .05, 'Silver', 'y', 48)
    for k in range(4):
        a = k * math.pi / 2 + math.pi / 4
        _base_cable('BEAM central strut', [(1.3 * math.cos(a), -L * .45, 1.3 * math.sin(a)), (1.3 * math.cos(a), L * .45, 1.3 * math.sin(a))], .03, 'Silver')
    for k in range(6):
        a = k * math.pi / 3; y = (-1 + k % 3) * L * .22
        box('Impact detection sensor', (1.33 * math.cos(a), y, 1.33 * math.sin(a)), (.1, .1, .06), 'Dark', .01)
        _base_cable('Sensor lead', [(1.33 * math.cos(a), y, 1.33 * math.sin(a)), (1.3 * math.cos(a + .1), y + .3, 1.3 * math.sin(a + .1))], .006, 'Orange cable')
    box('Radiation monitor', (0, L * .3, -1.0), (.2, .14, .1), 'Yellow', .02)
    box('Temperature logger', (.4, -L * .3, -1.05), (.12, .08, .06), 'Dark', .01)


def prichal_panel():
    box('Docking control panel', (1.2, .0, -.2), (.12, .5, .4), 'Green', .02)
    for k in range(6): box('Panel switch', (1.135, -.18 + k * .07, -.12), (.02, .03, .05), 'Ivory', .004)
    box('Panel display', (1.135, 0, -.3), (.004, .3, .1), 'Display', 0)
    for j in range(4):
        a = j * math.pi / 2 + math.pi / 4
        bag(1.0 * math.cos(a), 1.0 * math.sin(a) * .2, -.9, .45, 1 if math.cos(a) > 0 else -1)


# ---------------------------------------------------------------- module dispatch
def refine_module(key, L, n, kind):
    _stage2_refine(key, L, n, kind)
    ROOT.name = key.upper() + '_DETAIL_STAGE3'
    ROOT['quality'] = 'Detailed / Stage 3'
    ROOT['revision'] = '2026-12-14'
    ru = kind in RU
    if kind not in ['cupola', 'sphere', 'fabric', 'bell']:
        ventilation(L, n, ru)
        deck_outfitting(L, n, ru, kind == 'gym')
        tethered_items(L, n, key)
        for sg in [-1, 1]: hatch_extras(L, sg, ru)
        safety_kit(.85, L / 2 - .07, -.45, 1, ru)
        if L > 4.5: safety_kit(-.85, -L / 2 + .07, -.45, -1, ru)
    ys, step = bay_ys(L, n)
    if key == 'destiny':
        science_window(ys[2] if n > 3 else 0)
        cycle_ergometer(ys[-2], False, 'CEVIS')
    elif key == 'quest':
        emu(.58, -L * .08, 1, commander=True); emu(-.58, -L * .08, -1)
        box('Battery charger', (.95, L * .35, -.7), (.2, .3, .25), 'Off white', .02)
    elif key == 'poisk':
        orlan(.55, 0, 1, 'Red'); orlan(-.55, 0, -1, 'Anodized blue')
        porthole((0, 0, 1.2), (0, 0, -1), .12)
    elif key == 'tranquility':
        toilet(-1, ys[0])
        face_label(-1, ys[1], .3, 'OXYGEN GENERATION SYSTEM', .5, .06, 1.03)
    elif key in ('zvezda', 'nauka'):
        toilet(1, ys[-1], True)
        if key == 'zvezda':
            treadmill_bd2(ys[1])
            cycle_ergometer(ys[3], True, 'VB-3')
            porthole((-.55, ys[2], -1.21), (0, 0, 1), .14)
            porthole((.55, ys[4], -1.21), (0, 0, 1), .14)
        else:
            porthole((0, ys[1], -1.21), (0, 0, 1), .2)
            box('ERA control laptop', (-1.0, ys[2], .3), (.06, .4, .28), 'Dark', .01)
            box('ERA laptop screen', (-.97, ys[2], .3), (.003, .35, .22), 'Display', 0)
            face_label(-1, ys[2], .52, 'ERA', .2, .05, 1.0)
    elif key == 'kibo':
        robotics_station(1, ys[-1])
        for x in [-.4, .4]: porthole((x, L / 2 - .2, .55), (0, -1, 0), .13)
    elif key == 'unity':
        galley_table(ys[0] if n < 3 else ys[2])
    elif key == 'harmony':
        for side in [-1, 1]:
            for i in range(2):
                y = ys[i]
                _base_cable('Crew quarters fan duct', [(side * 1.0, y - .3, 1.05), (side * 1.05, y, 1.0), (side * 1.0, y + .3, 1.05)], .045, 'Hose grey')
                box('Family photo', (side * 1.075, y + .25, .45), (.004, .1, .14), 'Pixels', .001)
                box('Crew laptop in quarters', (side * 1.06, y - .15, .2), (.05, .3, .22), 'Dark', .01)
    elif key in ('leonardo', 'kibo_elm', 'zarya', 'rassvet', 'columbus'):
        if key != 'columbus':
            for i, y in enumerate(ys):
                for z in [-1.0, .98]:
                    bag((-.35 + .7 * (i % 2)), y, z, min(step - .15, .7), 1)
        else:
            dslr((-.95, ys[1], .8), -1)
            face_label(1, ys[-1], -.1, 'EUROPEAN DRAWER RACK', .45, .06, 1.03)
    elif key == 'beam':
        beam_structure(L)
    elif key == 'bishop':
        for k in range(3): cubesat_deployer(-.3 + k * .3, .3, -.32, k + 1)
        box('Payload interface plate', (0, -.3, -.55), (1.0, .5, .03), 'Anodized blue', .006)
    elif key == 'prichal':
        prichal_panel()
    elif key == 'cupola':
        dslr((.45, -.2, .25), 1)
        for x in [-.6, .6]:
            box('Hand controller cradle', (x, .45, -.38), (.16, .16, .1), 'Dark', .02)
            cyl('Rotational hand controller', (x, .45, -.33), (x, .45, -.12), .032, 'Rubber black', 16)
        box('Cupola laptop', (0, .25, -.33), (.35, .25, .02), 'Dark', .006)
        box('Cupola laptop screen', (0, .38, -.2), (.33, .01, .22), 'Display', .002)


for key in (list(SPECS) if A.modules == 'all' else A.modules.split(',')): build(key)
