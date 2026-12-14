"""ISS exterior 2026 update: builds the modules missing from assets/models/iss.glb.

The existing station model (Sketchfab / NASA, about the 2015-2019 configuration) is kept
byte-for-byte; this script only produces the *additions* and the relocation matrices.
merge_exterior.mjs then grafts them into the original GLB.

Added (representative educational geometry, not an engineering survey):
  Nauka (MLM, 2021) with ERA robotic arm and solar wings  - Zvezda nadir (replaces Pirs)
  Prichal (UM, 2021)                                       - Nauka nadir
  BEAM (2016)                                               - Tranquility aft
  Bishop airlock (2020)                                     - Tranquility port end
  IDA-2 (2016) on PMA-2, IDA-3 (2019) on PMA-3
  6 iROSA roll-out arrays (2021-2023)                       - P6 x2, S4 x2, P4, S6
Relocated: Leonardo PMM (Unity nadir -> Tranquility forward, 2016),
           PMA-3 (Tranquility port -> Harmony zenith, 2017).
Removed by the merge step: Pirs (undocked 2021), RapidScat, CATS (retired).

Run: blender -b --factory-startup --python build_exterior_2026.py -- --src iss.glb --out DIR
"""
import bpy, bmesh, math, json, sys, argparse, re
from pathlib import Path
from mathutils import Vector, Matrix
import numpy as np

P = argparse.ArgumentParser()
P.add_argument('--src', required=True)
P.add_argument('--out', required=True)
P.add_argument('--preview', action='store_true')
A = P.parse_args(sys.argv[sys.argv.index('--') + 1:])
OUT = Path(A.out); OUT.mkdir(parents=True, exist_ok=True)

S = 0.029            # scene units per metre (Harmony 4.4 m = 0.128 units)
def m(v): return v * S

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=A.src)
ORIGINAL = set(bpy.data.objects)

def named(o): return bool(re.match(r'^_\d', o.name)) or o.name in ('CATS', 'OCO3', 'ECOStress', 'Meshes')
def own_meshes(o):
    out = []
    for c in o.children:
        if named(c): continue
        if c.type == 'MESH': out.append(c)
        out += own_meshes(c)
    if o.type == 'MESH': out.append(o)
    return out
def find(prefix):
    for o in bpy.data.objects:
        if o.name.startswith(prefix): return o
    raise KeyError(prefix)
def bounds(o):
    pts = [mm.matrix_world @ Vector(c) for mm in own_meshes(o) for c in mm.bound_box]
    return Vector([min(p[i] for p in pts) for i in range(3)]), Vector([max(p[i] for p in pts) for i in range(3)])
def verts_world(o):
    pts = []
    for mm in own_meshes(o):
        mw = mm.matrix_world
        pts += [mw @ v.co for v in mm.data.vertices]
    return np.array(pts)

# ---------------------------------------------------------------- reference frame
zv_min, zv_max = bounds(find('_5_Zvezda'))
pirs_min, pirs_max = bounds(find('_3_Pirs'))
poisk_min, poisk_max = bounds(find('_4_Poisk'))
tq_min, tq_max = bounds(find('_7_Tranquility'))
hm_min, hm_max = bounds(find('_6_Harmony'))
pma2_min, pma2_max = bounds(find('_4__PMA__Pressurized_Mating_Adapter_2'))
pma3_min, pma3_max = bounds(find('_7__PMA__Pressurized_Mating_Adapter_3'))
leo_min, leo_max = bounds(find('_0_Leonardo'))
cup_min, cup_max = bounds(find('_8_Cupola'))

zv_axis_z = (pirs_max.z + poisk_min.z) / 2              # Zvezda transfer compartment centreline
NAUKA_X = (pirs_min.x + pirs_max.x) / 2
NAUKA_Y = (pirs_min.y + pirs_max.y) / 2
NAUKA_TOP = pirs_max.z                                  # Zvezda nadir port interface
TQ_R = (tq_max.z - tq_min.z) / 2
TQ_PORT_X = (cup_min.x + cup_max.x) / 2                 # radial port station on Tranquility
HM_C = (hm_min + hm_max) / 2

# ---------------------------------------------------------------- materials
MAT = {}
def mat(name, color, metal=0.0, rough=0.6, emit=None):
    mt = bpy.data.materials.new('ISS2026 ' + name); mt.use_nodes = True
    p = mt.node_tree.nodes.get('Principled BSDF')
    p.inputs['Base Color'].default_value = (*color, 1)
    p.inputs['Metallic'].default_value = metal
    p.inputs['Roughness'].default_value = rough
    MAT[name] = mt; return mt

def cell_texture(name, size=512, cols=8, rows=24, base=(0.02, 0.05, 0.13), line=(0.55, 0.57, 0.6)):
    """Photovoltaic blanket: dark cells, silver bus lines, slight per-cell tint."""
    rng = np.random.default_rng(7)
    img = np.zeros((size, size, 4), np.float32); img[..., 3] = 1
    img[..., :3] = base
    cw, ch = size / cols, size / rows
    for r in range(rows):
        for c in range(cols):
            t = rng.normal(0, 0.008)
            y0, y1 = int(r * ch) + 1, int((r + 1) * ch) - 1
            x0, x1 = int(c * cw) + 1, int((c + 1) * cw) - 1
            img[y0:y1, x0:x1, :3] = np.clip(np.array(base) + t, 0, 1)
    for c in range(cols + 1):
        x = min(size - 1, int(c * cw)); img[:, max(0, x - 1):x + 1, :3] = line
    for r in range(rows + 1):
        y = min(size - 1, int(r * ch)); img[max(0, y - 1):y + 1, :, :3] = np.array(line) * 0.7
    im = bpy.data.images.new(name, size, size, alpha=False)
    im.pixels.foreach_set(img.ravel()); im.pack(); return im

def textured(name, image, metal=0.35, rough=0.28):
    mt = mat(name, (1, 1, 1), metal, rough)
    t = mt.node_tree.nodes.new('ShaderNodeTexImage'); t.image = image
    mt.node_tree.links.new(t.outputs['Color'], mt.node_tree.nodes.get('Principled BSDF').inputs['Base Color'])
    return mt

def quilt_texture(name, size=256, base=(0.80, 0.79, 0.74)):
    """Beta-cloth MLI blanket: quilting stitch grid and soft pillowing."""
    yy, xx = np.mgrid[:size, :size]
    g = 32
    pillow = 0.06 * (np.sin((xx % g) / g * math.pi) * np.sin((yy % g) / g * math.pi))
    stitch = ((xx % g < 1) | (yy % g < 1)) * -0.10
    rng = np.random.default_rng(3).normal(0, 0.01, (size, size))
    v = np.clip(1 + pillow + stitch + rng - 0.03, 0, 1.2)
    img = np.ones((size, size, 4), np.float32)
    img[..., :3] = np.clip(np.array(base)[None, None, :] * v[..., None], 0, 1)
    im = bpy.data.images.new(name, size, size, alpha=False)
    im.pixels.foreach_set(img.ravel()); im.pack(); return im

mat('Hull white', (0.78, 0.78, 0.75), 0.0, 0.62)
textured('MLI quilt', quilt_texture('ISS2026 MLI quilt'), 0.0, 0.85)
mat('Russian green-grey', (0.42, 0.45, 0.40), 0.1, 0.7)
mat('Aluminium', (0.62, 0.63, 0.64), 0.9, 0.35)
mat('Dark metal', (0.10, 0.10, 0.11), 0.7, 0.45)
mat('Gold foil', (0.80, 0.56, 0.20), 1.0, 0.25)
mat('Docking ring', (0.55, 0.56, 0.56), 0.85, 0.3)
mat('Handrail yellow', (0.85, 0.62, 0.08), 0.1, 0.45)
mat('Beta cloth', (0.86, 0.84, 0.77), 0.0, 0.92)
mat('Black', (0.02, 0.02, 0.022), 0.0, 0.55)
mat('Window', (0.02, 0.05, 0.08), 0.5, 0.08)
mat('Radiator', (0.86, 0.87, 0.88), 0.0, 0.4)
textured('iROSA cells', cell_texture('ISS2026 iROSA cells', cols=6, rows=30), 0.35, 0.25)
textured('MLM cells', cell_texture('ISS2026 MLM cells', cols=4, rows=10, base=(0.03, 0.06, 0.16)), 0.35, 0.3)

# ---------------------------------------------------------------- geometry helpers
GROUPS = {}
def group(name):
    g = bpy.data.objects.new(name, None); bpy.context.collection.objects.link(g); GROUPS[name] = g; return g
CUR = None

def _obj(name, me, material, smooth=True):
    me.materials.append(MAT[material])
    uv = me.uv_layers.new(name='UVMap') if not me.uv_layers else me.uv_layers[0]
    ob = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(ob); ob.parent = CUR
    for p in me.polygons: p.use_smooth = smooth
    return ob

def frame(direction, up=Vector((0, 0, 1))):
    z = Vector(direction).normalized()
    if abs(z.dot(up)) > 0.99: up = Vector((1, 0, 0))
    x = up.cross(z).normalized(); y = z.cross(x)
    return Matrix((x, y, z)).transposed()

def lathe(name, origin, direction, profile, material, n=40, cap=True, uv_scale=1.0):
    """Revolve [(radius, distance-along-axis)] about the direction axis."""
    R = frame(direction); o = Vector(origin)
    vs, fs, uvs = [], [], []
    for j, (r, t) in enumerate(profile):
        for i in range(n + 1):
            a = i / n * 2 * math.pi
            vs.append(o + R @ Vector((r * math.cos(a), r * math.sin(a), t)))
    for j in range(len(profile) - 1):
        for i in range(n):
            a = j * (n + 1) + i; b = a + n + 1
            fs.append((a, a + 1, b + 1, b))
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(v) for v in vs], [], fs)
    me.update()
    uv = me.uv_layers.new(name='UVMap')
    lengths = [0]
    for j in range(1, len(profile)):
        lengths.append(lengths[-1] + math.hypot(profile[j][0] - profile[j - 1][0], profile[j][1] - profile[j - 1][1]))
    for poly in me.polygons:
        for li in poly.loop_indices:
            vi = me.loops[li].vertex_index; j, i = divmod(vi, n + 1)
            uv.data[li].uv = (i / n * 2 * math.pi * max(profile[j][0], 1e-3) / S * uv_scale / 4, lengths[j] / S * uv_scale / 4)
    ob = _obj(name, me, material)
    if cap:
        bm = bmesh.new(); bm.from_mesh(me)
        bm.verts.ensure_lookup_table()
        for j in (0, len(profile) - 1):
            if profile[j][0] > 1e-6:
                ring = [bm.verts[j * (n + 1) + i] for i in range(n)]
                try: bmesh.ops.contextual_create(bm, geom=ring)
                except Exception: pass
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-7)
        bm.to_mesh(me); bm.free()
    return ob

def cyl(name, a, b, r, material, n=16):
    a, b = Vector(a), Vector(b); d = b - a
    return lathe(name, a, d, [(r, 0), (r, d.length)], material, n)

def box(name, center, size, material, rot=None, bevel=0.0):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts: v.co = Vector((v.co.x * size[0], v.co.y * size[1], v.co.z * size[2]))
    if bevel: bmesh.ops.bevel(bm, geom=list(bm.edges), offset=bevel, segments=1, affect='EDGES')
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    uv = me.uv_layers.new(name='UVMap')
    for poly in me.polygons:
        ax = max(range(3), key=lambda i: abs(poly.normal[i])); o = [i for i in range(3) if i != ax]
        for li in poly.loop_indices:
            v = me.vertices[me.loops[li].vertex_index].co; uv.data[li].uv = (v[o[0]] / S / 2, v[o[1]] / S / 2)
    ob = _obj(name, me, material, smooth=False)
    M = Matrix.Translation(Vector(center))
    if rot is not None: M = M @ rot.to_4x4()
    ob.matrix_world = M
    return ob

def torus_ring(name, center, direction, R, r, material, n=40, k=8):
    F = frame(direction); c = Vector(center); vs = []; fs = []
    for i in range(n):
        a = i / n * 2 * math.pi
        for j in range(k):
            b = j / k * 2 * math.pi
            rr = R + r * math.cos(b)
            vs.append(c + F @ Vector((rr * math.cos(a), rr * math.sin(a), r * math.sin(b))))
    for i in range(n):
        for j in range(k):
            fs.append((i * k + j, i * k + (j + 1) % k, ((i + 1) % n) * k + (j + 1) % k, ((i + 1) % n) * k + j))
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(v) for v in vs], [], fs); me.update()
    me.uv_layers.new(name='UVMap')
    return _obj(name, me, material)

def handrail(a, b, material='Handrail yellow'):
    a, b = Vector(a), Vector(b); d = (b - a)
    up = d.orthogonal().normalized() * m(0.12)
    cyl('Handrail', a + up, b + up, m(0.025), material, 6)
    for p in (a, b): cyl('Handrail stanchion', p, p + up, m(0.02), material, 6)

def plate(name, center, u, v, w, h, material, thick=0.0):
    c = Vector(center); u = Vector(u).normalized(); v = Vector(v).normalized()
    pts = [c - u * w / 2 - v * h / 2, c + u * w / 2 - v * h / 2, c + u * w / 2 + v * h / 2, c - u * w / 2 + v * h / 2]
    me = bpy.data.meshes.new(name)
    if thick:
        nrm = u.cross(v).normalized() * thick / 2
        vs = [p - nrm for p in pts] + [p + nrm for p in pts]
        fs = [(0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)]
    else:
        vs = pts; fs = [(0, 1, 2, 3)]
    me.from_pydata([tuple(p) for p in vs], [], fs); me.update()
    uv = me.uv_layers.new(name='UVMap')
    for poly in me.polygons:
        for k, li in enumerate(poly.loop_indices):
            vi = me.loops[li].vertex_index % 4
            uv.data[li].uv = [(0, 0), (1, 0), (1, 1), (0, 1)][vi]
    return _obj(name, me, material, smooth=False)

def docking_port(name, origin, direction, hybrid=True):
    """Russian probe/drogue or hybrid docking unit: collar, ring, guide petals, latches."""
    d = Vector(direction).normalized(); o = Vector(origin); F = frame(d)
    lathe(name + ' collar', o, d, [(m(0.95), 0), (m(0.95), m(0.25)), (m(0.80), m(0.45)), (m(0.80), m(0.6))], 'Aluminium', 32)
    torus_ring(name + ' docking ring', o + d * m(0.6), d, m(0.72), m(0.05), 'Docking ring', 32, 6)
    for i in range(8):
        a = i / 8 * 2 * math.pi
        p = o + d * m(0.5) + F @ Vector((m(0.86) * math.cos(a), m(0.86) * math.sin(a), 0))
        box(name + ' hook', p, (m(0.12), m(0.12), m(0.18)), 'Dark metal', F)
    if hybrid:
        for i in range(3):
            a = i / 3 * 2 * math.pi
            p = o + d * m(0.72) + F @ Vector((m(0.55) * math.cos(a), m(0.55) * math.sin(a), 0))
            box(name + ' guide petal', p, (m(0.28), m(0.06), m(0.32)), 'Aluminium', F @ Matrix.Rotation(a, 3, 'Z'))

# ================================================================ NAUKA (MLM) + ERA + PRICHAL
CUR = group('_N_Nauka__MLM__Multipurpose_Laboratory_Module')
down = Vector((0, 0, -1)); top = Vector((NAUKA_X, NAUKA_Y, NAUKA_TOP))
# metres along the module from the Zvezda interface
prof_m = [(0.70, 0.0), (0.70, 0.35), (1.10, 0.55), (1.45, 1.10), (1.45, 4.10), (1.48, 4.20), (1.48, 5.10),
          (2.05, 5.90), (2.10, 6.00), (2.10, 11.20), (1.90, 11.80), (1.20, 12.35), (0.75, 12.55), (0.75, 12.80)]
lathe('Nauka pressure hull (MLI)', top, down, [(m(r), m(t)) for r, t in prof_m], 'MLI quilt', 48)
L = 12.8
# micrometeoroid shield panels: slightly proud bands with dark seams
for t0, t1, r in [(1.25, 2.4, 1.50), (2.5, 3.9, 1.50), (6.15, 7.8, 2.15), (7.9, 9.5, 2.15), (9.6, 11.1, 2.15)]:
    lathe('Nauka debris shield', top, down, [(m(r), m(t0)), (m(r), m(t1))], 'Hull white', 48, cap=False)
    torus_ring('Shield seam', top + down * m(t0), down, m(r), m(0.025), 'Black', 48, 4)
for t in [4.15, 5.95, 11.2]:
    torus_ring('Nauka frame ring', top + down * m(t), down, m(2.12 if t > 5 else 1.5), m(0.05), 'Aluminium', 48, 6)
docking_port('Nauka forward docking unit', top + down * m(0.0), Vector((0, 0, 1)))
# portholes, thruster clusters, antennas, handrails
for i, (t, a) in enumerate([(2.0, 0.3), (2.0, 2.2), (8.5, 4.1)]):
    r = 1.5 if t < 5 else 2.15
    n = Vector((math.cos(a), math.sin(a), 0))
    c = top + down * m(t) + n * m(r)
    cyl('Nauka porthole frame', c - n * m(0.02), c + n * m(0.06), m(0.22), 'Aluminium', 20)
    cyl('Nauka porthole glass', c + n * m(0.06), c + n * m(0.07), m(0.16), 'Window', 20)
for k in range(4):
    a = k * math.pi / 2 + math.pi / 4
    n = Vector((math.cos(a), math.sin(a), 0))
    c = top + down * m(11.6) + n * m(1.95)
    box('Nauka attitude thruster block', c, (m(0.45), m(0.45), m(0.55)), 'Dark metal', frame(n))
    for j in range(3):
        cyl('Thruster nozzle', c + n * m(0.25) + down * m((j - 1) * 0.14), c + n * m(0.42) + down * m((j - 1) * 0.14), m(0.05), 'Dark metal', 10)
for t0, t1, a in [(6.3, 10.9, 0.0), (6.3, 10.9, math.pi), (1.3, 3.8, math.pi / 2), (6.3, 10.9, math.pi / 2)]:
    n = Vector((math.cos(a), math.sin(a), 0)); r = 1.5 if t1 < 5 else 2.15
    handrail(top + down * m(t0) + n * m(r), top + down * m(t1) + n * m(r))
for a, h in [(1.0, 1.6), (3.6, 1.1)]:
    n = Vector((math.cos(a), math.sin(a), 0)); base = top + down * m(10.6) + n * m(2.1)
    cyl('Kurs antenna mast', base, base + n * m(h), m(0.035), 'Aluminium', 8)
    lathe('Kurs antenna dish', base + n * m(h), n, [(m(0.05), 0), (m(0.35), m(0.12)), (m(0.36), m(0.13))], 'Hull white', 16)
# radiator panels (Nauka carries a body-mounted radiator array)
for a in [math.pi * 0.75, math.pi * 1.25]:
    n = Vector((math.cos(a), math.sin(a), 0)); u = Vector((0, 0, 1)); v = n.cross(u)
    plate('Nauka radiator', top + down * m(8.55) + n * m(2.2), v, u, m(1.7), m(4.4), 'Radiator', m(0.04))
# MLM solar wings (two, 4 panels each)
for side in (1, -1):
    root = top + down * m(10.2) + Vector((side, 0, 0)) * m(2.1)
    cyl('Nauka solar wing yoke', root, root + Vector((side, 0, 0)) * m(0.9), m(0.06), 'Aluminium', 8)
    for k in range(4):
        c = root + Vector((side, 0, 0)) * m(1.75 + k * 1.95)
        plate('Nauka solar panel', c, Vector((side, 0, 0)), Vector((0, 1, 0)), m(1.85), m(3.4), 'MLM cells', m(0.03))
    cyl('Nauka solar wing spar', root + Vector((side, 0, 0)) * m(0.8), root + Vector((side, 0, 0)) * m(8.7), m(0.03), 'Aluminium', 6)
# aft (nadir) docking unit where Prichal is berthed
aft = top + down * m(L)
docking_port('Nauka nadir docking unit', aft, down)

# --- ERA (European Robotic Arm), stowed along the +Y side of the large section
CUR = group('_N_ERA__European_Robotic_Arm')
side_n = Vector((0, 1, 0)); surf = top + side_n * m(2.1)
base1 = surf + down * m(6.4); base2 = surf + down * m(11.0)
for b in (base1, base2):
    cyl('ERA base point', b, b + side_n * m(0.35), m(0.32), 'Aluminium', 20)
    cyl('ERA end effector', b + side_n * m(0.35), b + side_n * m(0.95), m(0.22), 'Hull white', 20)
    box('ERA wrist', b + side_n * m(1.15), (m(0.5), m(0.5), m(0.5)), 'Dark metal')
elbow = (base1 + base2) / 2 + side_n * m(1.45)
for b in (base1, base2):
    s = b + side_n * m(1.15)
    cyl('ERA limb (MLI)', s, elbow, m(0.2), 'Beta cloth', 20)
    for f in (0.3, 0.7):
        p = s.lerp(elbow, f); torus_ring('ERA limb clamp', p, elbow - s, m(0.21), m(0.02), 'Aluminium', 20, 4)
cyl('ERA elbow joint', elbow + Vector((-1, 0, 0)) * m(0.35), elbow + Vector((1, 0, 0)) * m(0.35), m(0.28), 'Hull white', 20)
box('ERA camera and light unit', elbow + side_n * m(0.35), (m(0.3), m(0.3), m(0.25)), 'Dark metal')

# --- PRICHAL (UM): 3.3 m sphere with six hybrid docking units
CUR = group('_N_Prichal__UM__Node_Module')
pc = aft + down * m(0.6 + 1.65)
R = m(1.65)
lathe('Prichal spherical hull (MLI)', pc + Vector((0, 0, -R)), Vector((0, 0, 1)),
      [(R * math.sin(t), R - R * math.cos(t)) for t in np.linspace(0.0001, math.pi - 0.0001, 24)], 'MLI quilt', 48)
for k, dvec in enumerate([(0, 0, 1), (0, 0, -1), (1, 0, 0), (-1, 0, 0), (0, 1, 0), (0, -1, 0)]):
    dvec = Vector(dvec)
    if k == 0:
        lathe('Prichal upper adapter', pc + dvec * R * 0.92, dvec, [(m(0.9), 0), (m(0.8), m(0.35))], 'Aluminium', 24)
        continue
    lathe('Prichal port neck', pc + dvec * R * 0.9, dvec, [(m(1.0), 0), (m(0.95), m(0.25))], 'Hull white', 32)
    docking_port('Prichal port %d' % k, pc + dvec * (R * 0.9 + m(0.25)), dvec)
for a in range(4):
    n = Vector((math.cos(a * math.pi / 2 + math.pi / 4), math.sin(a * math.pi / 2 + math.pi / 4), 0))
    handrail(pc + n * R * 1.01 + Vector((0, 0, R * 0.5)), pc + n * R * 1.01 - Vector((0, 0, R * 0.5)))

# ================================================================ BEAM (Tranquility aft)
CUR = group('_N_BEAM__Bigelow_Expandable_Activity_Module')
aft_dir = Vector((0, 1, 0))
bo = Vector((TQ_PORT_X, tq_max.y, 0.0)) + Vector((0, 0, (tq_min.z + tq_max.z) / 2))
lathe('BEAM CBM adapter', bo, aft_dir, [(m(1.0), 0), (m(1.0), m(0.35)), (m(0.9), m(0.45))], 'Aluminium', 32)
beam_prof = [(0.9, 0.45), (1.35, 0.55), (1.6, 0.85), (1.6, 3.65), (1.35, 3.95), (0.75, 4.15), (0.0, 4.2)]
lathe('BEAM inflated softgoods shell', bo, aft_dir, [(m(r), m(t)) for r, t in beam_prof], 'Beta cloth', 48)
for t in np.linspace(1.0, 3.5, 6):
    torus_ring('BEAM restraint strap', bo + aft_dir * m(t), aft_dir, m(1.61), m(0.025), 'MLI quilt', 48, 4)
for k in range(8):
    a = k / 8 * 2 * math.pi; n = Vector((math.cos(a), 0, math.sin(a)))
    cyl('BEAM longitudinal strap', bo + aft_dir * m(0.9) + n * m(1.61), bo + aft_dir * m(3.6) + n * m(1.61), m(0.02), 'MLI quilt', 6)

# ================================================================ BISHOP (Tranquility port end)
CUR = group('_N_Bishop__NanoRacks_Airlock_Module')
port_dir = Vector((1, 0, 0)); bo2 = Vector((tq_max.x, 0, (tq_min.z + tq_max.z) / 2))
lathe('Bishop CBM ring', bo2, port_dir, [(m(1.0), 0), (m(1.0), m(0.3))], 'Aluminium', 32)
bell = [(1.0, 0.3), (1.05, 0.45), (1.05, 1.0), (0.95, 1.45), (0.7, 1.85), (0.0, 1.98)]
lathe('Bishop pressure bell', bo2, port_dir, [(m(r), m(t)) for r, t in bell], 'Hull white', 40)
lathe('Bishop MLI skirt', bo2, port_dir, [(m(1.07), m(0.5)), (m(1.07), m(0.98))], 'MLI quilt', 40, cap=False)
for k in range(4):
    a = k / 4 * 2 * math.pi + math.pi / 4; n = Vector((0, math.cos(a), math.sin(a)))
    box('Bishop grapple / payload fixture', bo2 + port_dir * m(1.4) + n * m(0.95), (m(0.35), m(0.25), m(0.25)), 'Dark metal')
cyl('Bishop grapple fixture', bo2 + port_dir * m(1.98), bo2 + port_dir * m(2.18), m(0.18), 'Dark metal', 16)
handrail(bo2 + port_dir * m(0.6) + Vector((0, 0, m(1.08))), bo2 + port_dir * m(1.3) + Vector((0, 0, m(1.08))))

# ================================================================ IDA-2 / IDA-3
def ida(name, base, direction):
    global CUR
    CUR = group(name); d = Vector(direction).normalized(); F = frame(d)
    lathe(name + ' body', base, d, [(m(1.2), 0), (m(1.2), m(0.55)), (m(0.95), m(0.75)), (m(0.95), m(1.05))], 'Aluminium', 36)
    lathe(name + ' MLI', base, d, [(m(1.22), m(0.05)), (m(1.22), m(0.5))], 'MLI quilt', 36, cap=False)
    torus_ring(name + ' soft-capture ring', base + d * m(1.1), d, m(0.82), m(0.05), 'Docking ring', 36, 6)
    for i in range(3):
        a = i / 3 * 2 * math.pi
        p = base + d * m(1.2) + F @ Vector((m(0.62) * math.cos(a), m(0.62) * math.sin(a), 0))
        box(name + ' guide petal', p, (m(0.32), m(0.05), m(0.3)), 'Aluminium', F @ Matrix.Rotation(a + math.pi / 2, 3, 'Z'))
    for i in range(12):
        a = i / 12 * 2 * math.pi
        p = base + d * m(0.6) + F @ Vector((m(1.15) * math.cos(a), m(1.15) * math.sin(a), 0))
        box(name + ' hook housing', p, (m(0.14), m(0.14), m(0.16)), 'Dark metal', F)
    plate(name + ' reflector target', base + d * m(0.3) + F @ Vector((0, m(1.23), 0)), F @ Vector((1, 0, 0)), d, m(0.3), m(0.3), 'Black', m(0.01))

ida('_N_IDA_2__International_Docking_Adapter', Vector(((pma2_min.x + pma2_max.x) / 2, pma2_min.y, (pma2_min.z + pma2_max.z) / 2)), (0, -1, 0))
# PMA-3 is relocated to Harmony zenith; IDA-3 goes on its outer end
pma3_len = pma3_max.x - tq_max.x
pma3_attach_src = Vector((tq_max.x, (pma3_min.y + pma3_max.y) / 2, (pma3_min.z + pma3_max.z) / 2))
pma3_attach_dst = Vector((HM_C.x, HM_C.y, hm_max.z))
ida('_N_IDA_3__International_Docking_Adapter', pma3_attach_dst + Vector((0, 0, pma3_len)), (0, 0, 1))

# ================================================================ iROSA
CUR = group('_N_iROSA__ISS_Roll_Out_Solar_Arrays')
truss_z = 0.144
IROSA = {'_8_P6_Truss_01': '2B', '_8_P6_Truss_02': '4B', '_3_S4_Truss_01': '1A', '_3_S4_Truss_02': '3A',
         '_0_P4_Truss_02': '4A', '_2_S6_Truss_01': '1B'}
for wing, channel in IROSA.items():
    pts = verts_world(find(wing)); c = pts.mean(axis=0); u, s, vt = np.linalg.svd(pts - c, full_matrices=False)
    ax_len, ax_w, ax_n = [Vector(vt[i]) for i in range(3)]
    proj = (pts - c) @ vt[0]
    lo, hi = proj.min(), proj.max()
    base = Vector(c) + ax_len * (lo if abs((Vector(c) + ax_len * lo).z - truss_z) < abs((Vector(c) + ax_len * hi).z - truss_z) else hi)
    out = (Vector(c) - base).normalized()
    if ax_n.dot(Vector((0, 0, 1)) if abs(ax_n.z) > 0.3 else Vector((0, 1, 0))) < 0: ax_n = -ax_n
    wlen, wwid = m(18.3), m(6.0)
    tl = math.radians(10)          # iROSA is canted ~10 deg away from the legacy blanket
    o2 = (out * math.cos(tl) + ax_n * math.sin(tl)).normalized()
    start = base + out * m(1.6) + ax_n * m(0.9)
    centre = start + o2 * wlen / 2
    plate('iROSA %s blanket' % channel, centre, ax_w, o2, wwid, wlen, 'iROSA cells', m(0.02))
    for e in (-1, 1):  # roll-out booms on both long edges
        cyl('iROSA %s roll-out boom' % channel, start + ax_w * e * wwid / 2, start + ax_w * e * wwid / 2 + o2 * wlen, m(0.09), 'Aluminium', 8)
    cyl('iROSA %s spool / tip mandrel' % channel, start + o2 * wlen - ax_w * wwid / 2, start + o2 * wlen + ax_w * wwid / 2, m(0.14), 'Dark metal', 10)
    cyl('iROSA %s root mandrel' % channel, start - ax_w * wwid / 2, start + ax_w * wwid / 2, m(0.2), 'Hull white', 12)
    for e in (-1, 1):  # mod-kit mast struts down to the mast canister
        cyl('iROSA %s mounting strut' % channel, base + ax_w * e * m(1.2), start + ax_w * e * m(2.4), m(0.07), 'Aluminium', 8)
        cyl('iROSA %s mounting strut' % channel, base + ax_w * e * m(1.2) + out * m(1.0), start + ax_w * e * m(2.4) + o2 * m(3.0), m(0.06), 'Aluminium', 8)

# ================================================================ relocation of existing modules
def rot_about(R3, pivot_src, pivot_dst):
    return Matrix.Translation(pivot_dst) @ R3.to_4x4() @ Matrix.Translation(-pivot_src)
leo_src = Vector(((leo_min.x + leo_max.x) / 2, (leo_min.y + leo_max.y) / 2, leo_max.z))
leo_dst = Vector((TQ_PORT_X, tq_min.y, (tq_min.z + tq_max.z) / 2))
D_leo = rot_about(Matrix.Rotation(math.radians(-90), 3, 'X'), leo_src, leo_dst)
D_pma3 = rot_about(Matrix.Rotation(math.radians(-90), 3, 'Y'), pma3_attach_src, pma3_attach_dst)
C = Matrix(((1, 0, 0, 0), (0, 0, 1, 0), (0, -1, 0, 0), (0, 0, 0, 1)))   # Blender Z-up -> glTF Y-up
def to_gltf(Mb):
    Mg = C @ Mb @ C.inverted()
    return [Mg[r][c] for c in range(4) for r in range(4)]          # column-major like glTF
moves = {'_0_Leonardo_Raffaello_Perm_Multi_Purpose_Logistics_Module__PMM_': to_gltf(D_leo),
         '_7__PMA__Pressurized_Mating_Adapter_3': to_gltf(D_pma3)}

def gl(v): return [round(v.x, 4), round(v.z, 4), round(-v.y, 4)]
def centre_of(objs):
    pts = []
    for o in objs:
        for mm in [o] + list(o.children_recursive):
            if mm.type == 'MESH': pts += [mm.matrix_world @ Vector(cn) for cn in mm.bound_box]
    return (Vector([min(p[i] for p in pts) for i in range(3)]) + Vector([max(p[i] for p in pts) for i in range(3)])) / 2
pins = {
    'nauka': gl(centre_of([GROUPS['_N_Nauka__MLM__Multipurpose_Laboratory_Module']])),
    'prichal': gl(centre_of([GROUPS['_N_Prichal__UM__Node_Module']])),
    'beam': gl(centre_of([GROUPS['_N_BEAM__Bigelow_Expandable_Activity_Module']])),
    'bishop': gl(centre_of([GROUPS['_N_Bishop__NanoRacks_Airlock_Module']])),
    'leonardo': gl(D_leo @ ((leo_min + leo_max) / 2)),
}
(OUT / 'exterior-2026.json').write_text(json.dumps({'moves': moves, 'remove': [
    '_3_Pirs_Docking_Compartment__DC__and_Airlock', '_5_RapidScat', 'CATS'], 'pins_threejs': pins,
    'units_per_metre': S}, indent=1))

if A.preview:
    for name, Mb in [('_0_Leonardo', D_leo), ('_7__PMA__Pressurized_Mating_Adapter_3', D_pma3)]:
        o = find(name); o.matrix_world = Mb @ o.matrix_world
    for name in ['_3_Pirs', '_5_RapidScat', 'CATS']:
        o = find(name)
        for c in [o] + list(o.children_recursive): c.hide_render = True; c.hide_viewport = True
    bpy.ops.wm.save_as_mainfile(filepath=str(OUT / 'iss_2026_preview.blend'))

# export additions only (world coordinates, Y-up)
bpy.ops.object.select_all(action='DESELECT')
new = [o for o in bpy.data.objects if o not in ORIGINAL]
for o in new: o.select_set(True)
bpy.ops.export_scene.gltf(filepath=str(OUT / 'iss_2026_additions.glb'), export_format='GLB', use_selection=True,
                          export_yup=True, export_apply=True, export_cameras=False, export_lights=False)
tris = sum(len(o.data.loop_triangles) if (o.data.calc_loop_triangles() or True) else 0 for o in new if o.type == 'MESH')
print('ADDITIONS', len(new), 'objects', tris, 'triangles', flush=True)
