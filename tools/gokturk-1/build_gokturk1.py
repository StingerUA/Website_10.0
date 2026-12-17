"""Göktürk-1 (Göktürk-1A) satellite — detailed procedural model for albaspace.com.tr.

Replaces the earlier single-mesh scan-like model with a component-accurate reconstruction built
from public references (eoPortal, Spaceflight101, Telespazio/Thales Alenia Space renders, factory
photos at TAS Cannes):

  * Proteus platform (TAS/CNES), ~1 m cube: honeycomb panels, OSR radiators, launcher interface
    ring, hydrazine thruster bank (4 x 1 N on +X), S-band feedhorns, coarse sun sensors (8),
    magnetometers (2), X-band downlink antenna on a 2-axis gimbal.
  * Payload module with the HiRI telescope (Pleiades heritage, 65 cm aperture, Korsch TMA):
    gold MLI, white radiators, sun-shade baffle ring, open aperture cover, M2 support cylinder,
    primary mirror, star tracker optical heads (2) on the instrument structure.
  * Two solar arrays of three panels each, rigidly fixed in a V on the upper corners.
  * Overall envelope 4.2 x 2.5 x 1.6 m (published).

Units are metres, glTF Y-up. Representative educational model, not engineering CAD.

blender -b --factory-startup --python build_gokturk1.py -- --out gokturk-1.glb [--preview DIR]
"""
import bpy, bmesh, math, sys, argparse
from mathutils import Vector, Matrix
import numpy as np

P = argparse.ArgumentParser()
P.add_argument('--out', required=True)
P.add_argument('--preview')
P.add_argument('--tex', type=int, default=1024)
A = P.parse_args(sys.argv[sys.argv.index('--') + 1:])
TEX = A.tex
rng = np.random.default_rng(1)

bpy.ops.wm.read_factory_settings(use_empty=True)

# ============================================================== procedural textures
def img(name, arr, non_color=False):
    h, w = arr.shape[:2]
    rgba = np.ones((h, w, 4), np.float32)
    rgba[..., :3] = np.clip(arr, 0, 1)
    im = bpy.data.images.new(name, w, h, alpha=False)
    im.pixels.foreach_set(rgba.ravel())
    if non_color: im.colorspace_settings.name = 'Non-Color'
    im.pack()
    return im

def smooth_noise(n, octaves=5, base=8, seed=0):
    r = np.random.default_rng(seed); out = np.zeros((n, n), np.float32); amp = 1.0
    for o in range(octaves):
        g = base * 2 ** o
        grid = r.random((g + 1, g + 1)).astype(np.float32)
        xs = np.linspace(0, g, n, endpoint=False)
        i = xs.astype(int); f = xs - i; f = f * f * (3 - 2 * f)
        a = grid[i][:, i]; b = grid[i][:, i + 1]; c = grid[i + 1][:, i]; d = grid[i + 1][:, i + 1]
        fx = f[None, :]; fy = f[:, None]
        out += amp * ((a * (1 - fx) + b * fx) * (1 - fy) + (c * (1 - fx) + d * fx) * fy)
        amp *= .5
    out -= out.min(); out /= out.max(); return out

def height_to_normal(hgt, strength):
    gy, gx = np.gradient(hgt)
    n = np.dstack([-gx * strength, -gy * strength, np.ones_like(hgt)])
    n /= np.linalg.norm(n, axis=2, keepdims=True)
    return n * .5 + .5

def crinkle(n, seed):
    """Facetted crinkle of MLI foil: ridged noise + random creases."""
    h = smooth_noise(n, 6, 6, seed)
    h = 1 - np.abs(h * 2 - 1)                     # ridges
    yy, xx = np.mgrid[:n, :n] / n
    r = np.random.default_rng(seed)
    for _ in range(26):                           # long straight creases
        a = r.random() * math.pi; c = r.random(); w = .002 + r.random() * .004
        d = np.abs(np.cos(a) * xx + np.sin(a) * yy - c)
        h += np.exp(-(d / w) ** 2) * (r.random() * .6 - .3)
    h -= h.min(); h /= h.max(); return h

def tex_gold_mli():
    n = TEX; h = crinkle(n, 3)
    tone = smooth_noise(n, 3, 3, 9)
    base = np.array([.86, .56, .10]); dark = np.array([.42, .22, .02])
    fine = crinkle(n, 7)
    h = .6 * h + .4 * fine
    col = base[None, None] * (.62 + .5 * h[..., None]) * (1 - .2 * tone[..., None]) + dark * .25 * (1 - h[..., None])
    rough = .18 + .35 * (1 - h)
    return img('Gold MLI_color', col), img('Gold MLI_normal', height_to_normal(h, 14), True), rough

def tex_silver_mli():
    n = TEX // 2; h = crinkle(n, 11)
    col = np.array([.78, .78, .80])[None, None] * (.75 + .35 * h[..., None])
    return img('Silver MLI_color', col), img('Silver MLI_normal', height_to_normal(h, 7), True)

def tex_black_kapton():
    n = TEX // 2; h = crinkle(n, 21)
    col = np.full((n, n, 3), .03) + .04 * h[..., None]
    return img('Black kapton_color', col), img('Black kapton_normal', height_to_normal(h, 6), True)

def tex_osr():
    """Optical solar reflector radiator: 4x4 cm quartz mirror tiles on white."""
    n = TEX // 2; c = np.full((n, n, 3), .86)
    t = n // 16
    for i in range(16):
        for j in range(16):
            v = .80 + rng.random() * .1
            c[i * t + 1:(i + 1) * t - 1, j * t + 1:(j + 1) * t - 1] = (v, v, v + .02)
    c[::t, :] = .55; c[:, ::t] = .55
    return img('OSR radiator_color', c)

def tex_cells():
    """Triple-junction GaAs cells: 6 x 10 strings with silver bus bars and cover-glass sheen."""
    n = TEX; c = np.zeros((n, n, 3)); cols, rows = 6, 10
    cw, ch = n / cols, n / rows
    for i in range(rows):
        for j in range(cols):
            y0, y1, x0, x1 = int(i * ch) + 3, int((i + 1) * ch) - 3, int(j * cw) + 3, int((j + 1) * cw) - 3
            t = rng.normal(0, .01)
            c[y0:y1, x0:x1] = (.035 + t, .06 + t, .19 + 2 * t)
            for k in range(1, 12):  # grid fingers
                yy = y0 + int((y1 - y0) * k / 12); c[yy, x0:x1] = (.12, .14, .22)
            c[y0:y1, x0 + 2:x0 + 4] = (.65, .66, .68)            # bus bar
            c[y1 - 8:y1 - 3, x1 - 10:x1 - 4] = (.6, .45, .2)     # interconnect tab
    c[np.all(c == 0, axis=2)] = (.6, .6, .62)
    return img('Solar cells_color', c)

def tex_honeycomb():
    n = TEX // 2; c = np.full((n, n, 3), .70)
    tone = smooth_noise(n, 3, 4, 5)
    c *= (.94 + .08 * tone)[..., None]
    step = n // 8
    for k in range(0, n, step): c[k:k + 2, :] = .5; c[:, k:k + 2] = .5
    for y in range(step // 2, n, step):
        for x in range(step // 2, n, step):
            for dy in (-step // 3, step // 3):
                for dx in (-step // 3, step // 3):
                    c[y + dy - 2:y + dy + 2, x + dx - 2:x + dx + 2] = .35   # inserts / fasteners
    return img('Honeycomb panel_color', c)

def tex_cfrp():
    n = TEX // 4; yy, xx = np.mgrid[:n, :n]
    weave = ((xx // 4 + yy // 4) % 2) * .03
    c = np.full((n, n, 3), .09) + weave[..., None]
    return img('CFRP_color', c)

# ============================================================== materials
MAT = {}
def principled(name, color=(1, 1, 1), metal=0., rough=.5, tex=None, normal=None, rough_map=None, emit=None, uv_scale=1.0):
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; p = nt.nodes.get('Principled BSDF')
    p.inputs['Base Color'].default_value = (*color, 1)
    p.inputs['Metallic'].default_value = metal
    p.inputs['Roughness'].default_value = rough
    if tex is not None:
        t = nt.nodes.new('ShaderNodeTexImage'); t.image = tex
        nt.links.new(t.outputs['Color'], p.inputs['Base Color'])
    if normal is not None:
        t = nt.nodes.new('ShaderNodeTexImage'); t.image = normal
        nm = nt.nodes.new('ShaderNodeNormalMap'); nm.inputs['Strength'].default_value = 1.0
        nt.links.new(t.outputs['Color'], nm.inputs['Color']); nt.links.new(nm.outputs['Normal'], p.inputs['Normal'])
    if emit:
        p.inputs['Emission Color'].default_value = (*emit, 1); p.inputs['Emission Strength'].default_value = 1.0
    MAT[name] = m; return m

def tex_brushed(base, seed=3, streak=.06):
    """Brushed / machined aluminium: fine directional streaks + soft tone variation."""
    n = TEX // 2
    r = np.random.default_rng(seed)
    lines = r.random((n, 1)).astype(np.float32)
    lines = np.repeat(lines, n, axis=1)
    lines = (lines + np.roll(lines, 1, 0) + np.roll(lines, -1, 0)) / 3
    tone = smooth_noise(n, 3, 3, seed + 7)
    v = 1 - streak + streak * lines * 2 * (.6 + .4 * tone)
    c = np.array(base, np.float32)[None, None, :] * v[..., None]
    return img('Brushed_%d_color' % seed, c)

def tex_avionics(base, seed=11, label=(.9, .9, .86)):
    """Avionics box face (tile ~15 cm): finish tone, recessed panel seams, screw heads,
    a printed label and a connector cut-out."""
    n = TEX // 2
    tone = smooth_noise(n, 4, 4, seed)
    c = np.array(base, np.float32)[None, None, :] * (.9 + .16 * tone)[..., None]
    h = np.zeros((n, n), np.float32)
    m = n // 16
    for a in (m, n - m):                                   # panel seam frame
        c[a - 2:a + 2, m:n - m] *= .55; c[m:n - m, a - 2:a + 2] *= .55
        h[a - 2:a + 2, m:n - m] = -1; h[m:n - m, a - 2:a + 2] = -1
    yy, xx = np.mgrid[:n, :n]
    for (y, x) in ((m * 2, m * 2), (m * 2, n - m * 2), (n - m * 2, m * 2), (n - m * 2, n - m * 2),
                   (n // 2, m * 2), (n // 2, n - m * 2)):
        d = np.hypot(yy - y, xx - x)
        c[d < m * .55] = (.55, .55, .56); h[d < m * .55] = .8         # screw head
        c[(np.abs(yy - y) < 1.5) & (d < m * .45)] = (.25, .25, .26)    # slot
    c[n // 5:n // 5 + n // 9, n // 4:n // 4 + n // 3] = label          # label plate
    for k in range(4):
        y0 = n // 5 + 6 + k * (n // 9 - 8) // 4
        c[y0:y0 + 2, n // 4 + 6:n // 4 + n // 3 - 6 - k * 9] = (.25, .25, .27)
    y0, x0 = int(n * .62), int(n * .3)                                 # D-sub cut-out
    c[y0:y0 + n // 10, x0:x0 + n // 3] = (.08, .08, .09)
    for k in range(9):
        c[y0 + n // 30:y0 + n // 30 + 3, x0 + 8 + k * (n // 3 - 16) // 9:x0 + 11 + k * (n // 3 - 16) // 9] = (.7, .6, .3)
    h[y0:y0 + n // 10, x0:x0 + n // 3] = -.6
    return img('Avionics_%d_color' % seed, c), img('Avionics_%d_normal' % seed, height_to_normal(h, 3.0), True)

g_col, g_nrm, _ = tex_gold_mli()
s_col, s_nrm = tex_silver_mli()
k_col, k_nrm = tex_black_kapton()
principled('Gold MLI (aluminised Kapton)', metal=1.0, rough=.46, tex=g_col, normal=g_nrm)
principled('Silver MLI', metal=1.0, rough=.42, tex=s_col, normal=s_nrm)
principled('Black Kapton MLI', metal=.3, rough=.55, tex=k_col, normal=k_nrm)
principled('OSR radiator', metal=.15, rough=.12, tex=tex_osr())
principled('Honeycomb panel', metal=.85, rough=.42, tex=tex_honeycomb())
principled('Solar cells', metal=.25, rough=.45, tex=tex_cells())
principled('CFRP substrate', metal=.2, rough=.5, tex=tex_cfrp())
principled('White paint', (.86, .86, .84), 0, .55)
principled('Black paint', (.02, .02, .022), 0, .6)
principled('Anodised aluminium', (.62, .63, .65), .7, .45, tex=tex_brushed((.48, .49, .52)))
_ac, _an = tex_avionics((.58, .46, .17), 11)
principled('Avionics box (alodine)', metal=.35, rough=.48, tex=_ac)
_bc, _bn = tex_avionics((.07, .07, .08), 12, label=(.8, .78, .7))
principled('Avionics box (black)', metal=.25, rough=.5, tex=_bc)
_gc, _gn = tex_avionics((.30, .32, .35), 13)
principled('Avionics box (grey)', metal=.3, rough=.5, tex=_gc)
principled('Titanium', (.48, .47, .45), 1, .38)
principled('Mirror (SiC, silvered)', (.92, .93, .95), 1, .03)
principled('Lens glass', (.02, .04, .06), .6, .04)
principled('Radome white', (.93, .93, .9), 0, .45)
principled('Copper harness', (.72, .38, .2), 1, .35)
principled('Kapton tape amber', (.65, .35, .05), .2, .35)
principled('Red MLI', (.32, .04, .03), .5, .4)

# ============================================================== geometry helpers
ROOT = bpy.data.objects.new('Gokturk-1A', None); bpy.context.collection.objects.link(ROOT)
GROUP = ROOT
def group(name, parent=None):
    g = bpy.data.objects.new(name, None); bpy.context.collection.objects.link(g); g.parent = parent or ROOT
    return g

def box_uv(me, scale=1.0):
    uv = me.uv_layers.new(name='UVMap')
    for poly in me.polygons:
        ax = max(range(3), key=lambda i: abs(poly.normal[i])); o = [i for i in range(3) if i != ax]
        for li in poly.loop_indices:
            v = me.vertices[me.loops[li].vertex_index].co
            uv.data[li].uv = (v[o[0]] * scale, v[o[1]] * scale)

def finish(name, bm, material, smooth=False, uv_scale=1.0, world=None):
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    if not me.uv_layers: box_uv(me, uv_scale)
    me.materials.append(MAT[material])
    for p in me.polygons: p.use_smooth = smooth
    ob = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(ob); ob.parent = GROUP
    if world is not None: ob.matrix_world = world
    return ob

def box(name, c, s, material, rot=None, bevel=0.0, uv_scale=1.0, crinkle_mm=0.0, subdiv=0):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts: v.co = Vector((v.co.x * s[0], v.co.y * s[1], v.co.z * s[2]))
    if subdiv:
        bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=subdiv, use_grid_fill=True)
    if crinkle_mm:
        bm.normal_update()
        for v in bm.verts:
            edge = sum(abs(v.co[i]) > s[i] / 2 - 1e-4 for i in range(3)) >= 2
            if edge: continue
            q = v.co * 9.0 + Vector((c[0], c[1], c[2])) * 3.1
            n_ = (math.sin(q.x * 1.7 + math.sin(q.y * 2.3)) * math.sin(q.y * 1.3 + math.sin(q.z * 2.9)) * math.sin(q.z * 1.9 + math.sin(q.x * 3.1))
                  + .5 * math.sin(q.x * 4.1 + q.y * 3.7 + q.z * 2.3))
            v.co += v.normal * n_ * crinkle_mm / 1000
    if bevel: bmesh.ops.bevel(bm, geom=list(bm.edges), offset=bevel, segments=2, affect='EDGES')
    if material.startswith('Avionics box'):          # one decal tile per face
        bm.normal_update(); uvl = bm.loops.layers.uv.new('UVMap')
        for f in bm.faces:
            ax = max(range(3), key=lambda i: abs(f.normal[i])); o = [i for i in range(3) if i != ax]
            for l in f.loops:
                l[uvl].uv = (l.vert.co[o[0]] / s[o[0]] + .5, l.vert.co[o[1]] / s[o[1]] + .5)
    M = Matrix.Translation(Vector(c)) @ (rot.to_4x4() if rot is not None else Matrix())
    bm.transform(M)
    return finish(name, bm, material, smooth=bool(crinkle_mm), uv_scale=uv_scale)

def frame(d, up=Vector((0, 0, 1))):
    z = Vector(d).normalized()
    if abs(z.dot(up)) > .99: up = Vector((1, 0, 0))
    x = up.cross(z).normalized(); y = z.cross(x)
    return Matrix((x, y, z)).transposed()

def lathe(name, origin, d, profile, material, n=48, smooth=True, cap=True):
    R = frame(d); o = Vector(origin)
    bm = bmesh.new(); rings = []
    for r, t in profile:
        rings.append([bm.verts.new(o + R @ Vector((r * math.cos(a), r * math.sin(a), t)))
                      for a in [i * 2 * math.pi / n for i in range(n)]])
    for a, b in zip(rings, rings[1:]):
        for i in range(n):
            try: bm.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]))
            except ValueError: pass
    if cap:
        for ring, rv in ((rings[0], profile[0][0]), (rings[-1], profile[-1][0])):
            if rv > 1e-5:
                try: bm.faces.new(ring)
                except ValueError: pass
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me_name = name
    ob = finish(me_name, bm, material, smooth=smooth)
    # cylindrical UVs read better on round parts
    me = ob.data; uv = me.uv_layers[0]
    for poly in me.polygons:
        for li in poly.loop_indices:
            v = R.transposed() @ (me.vertices[me.loops[li].vertex_index].co - o)
            uv.data[li].uv = ((math.atan2(v.y, v.x) / (2 * math.pi) + .5) * 2.5, v.z * 1.5)
    return ob

def cyl(name, a, b, r, material, n=24, cap=True):
    a, b = Vector(a), Vector(b)
    return lathe(name, a, b - a, [(r, 0), (r, (b - a).length)], material, n, cap=cap)

def tube(name, pts, r, material, n=10):
    """Swept tube through points (harness, struts, pipes)."""
    pts = [Vector(p) for p in pts]; bm = bmesh.new(); rings = []
    for i, p in enumerate(pts):
        t = (pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized()
        F = frame(t)
        rings.append([bm.verts.new(p + F @ Vector((r * math.cos(a), r * math.sin(a), 0))) for a in [k * 2 * math.pi / n for k in range(n)]])
    for a, b in zip(rings, rings[1:]):
        for k in range(n): bm.faces.new((a[k], a[(k + 1) % n], b[(k + 1) % n], b[k]))
    return finish(name, bm, material, smooth=True)

def torus(name, c, d, R, r, material, n=48, k=12):
    F = frame(d); c = Vector(c); bm = bmesh.new(); vs = []
    for i in range(n):
        a = i * 2 * math.pi / n
        vs.append([bm.verts.new(c + F @ Vector(((R + r * math.cos(b)) * math.cos(a), (R + r * math.cos(b)) * math.sin(a), r * math.sin(b))))
                   for b in [j * 2 * math.pi / k for j in range(k)]])
    for i in range(n):
        for j in range(k):
            bm.faces.new((vs[i][j], vs[i][(j + 1) % k], vs[(i + 1) % n][(j + 1) % k], vs[(i + 1) % n][j]))
    return finish(name, bm, material, smooth=True)

def plate(name, c, u, v, w, h, material, thick=.0, uv01=False):
    c, u, v = Vector(c), Vector(u).normalized(), Vector(v).normalized()
    nrm = u.cross(v).normalized()
    bm = bmesh.new()
    corners = [c - u * w / 2 - v * h / 2, c + u * w / 2 - v * h / 2, c + u * w / 2 + v * h / 2, c - u * w / 2 + v * h / 2]
    if thick:
        top = [bm.verts.new(p + nrm * thick / 2) for p in corners]; bot = [bm.verts.new(p - nrm * thick / 2) for p in corners]
        bm.faces.new(top); bm.faces.new(bot[::-1])
        for i in range(4): bm.faces.new((bot[i], bot[(i + 1) % 4], top[(i + 1) % 4], top[i]))
    else:
        bm.faces.new([bm.verts.new(p) for p in corners])
    ob = finish(name, bm, material)
    if uv01:
        me = ob.data; uvl = me.uv_layers[0]
        for poly in me.polygons:
            for li in poly.loop_indices:
                p = me.vertices[me.loops[li].vertex_index].co - c
                uvl.data[li].uv = (p.dot(u) / w + .5, p.dot(v) / h + .5)
    return ob

def bolts(c, u, v, w, h, nu, nv, r=.006, material='Titanium', normal=None):
    c, u, v = Vector(c), Vector(u).normalized(), Vector(v).normalized(); n = normal or u.cross(v)
    for i in range(nu):
        for j in range(nv):
            p = c + u * (-w / 2 + w * i / max(nu - 1, 1)) + v * (-h / 2 + h * j / max(nv - 1, 1))
            cyl('Fastener', p, p + Vector(n) * .006, r, material, 8)

# ============================================================== layout (metres, Blender Z-up)
BW = 1.04            # Proteus platform width (X, Y)
PH = 1.0             # platform height
PM_W = 1.12          # payload module width
PM_Z0, PM_Z1 = PH, 2.22
TEL_R = .47          # telescope sun-shade baffle radius (65 cm aperture inside)

# ---------------------------------------------------------------- Proteus platform
GROUP = group('Proteus_Platform')
box('Platform structure', (0, 0, PH / 2), (BW, BW, PH), 'Honeycomb panel', bevel=.008, uv_scale=1.0)
for sx in (-1, 1):  # ±Y faces: big OSR radiators with silver MLI margins
    plate('Platform OSR radiator', (0, sx * (BW / 2 + .004), .55), (1, 0, 0), (0, 0, 1), .78, .62, 'OSR radiator', .004)
    plate('Radiator frame', (0, sx * (BW / 2 + .002), .55), (1, 0, 0), (0, 0, 1), .86, .70, 'Anodised aluminium', .002)
    bolts((0, sx * (BW / 2 + .006), .55), (1, 0, 0), (0, 0, 1), .82, .66, 9, 7, .005, normal=(0, sx, 0))
for sx in (-1, 1):  # ±X faces: MLI blankets with tape seams
    box('Platform MLI blanket', (sx * (BW / 2 + .012), 0, .52), (.024, BW - .06, PH - .14), 'Gold MLI (aluminised Kapton)', subdiv=10, crinkle_mm=5, uv_scale=1.4)
    for z in (.18, .52, .86):
        box('MLI tape seam', (sx * (BW / 2 + .025), 0, z), (.004, BW - .08, .03), 'Kapton tape amber')
# launcher interface: Proteus bottom with clamp-band ring (Vega adapter)
box('Platform base MLI', (0, 0, -.012), (BW - .03, BW - .03, .016), 'Red MLI', subdiv=8, crinkle_mm=1.5)
lathe('Launcher interface ring', (0, 0, -.026), (0, 0, -1), [(.47, 0), (.47, .05), (.50, .06), (.50, .085), (.44, .09), (.44, 0)], 'Anodised aluminium', 96)
for k in range(24):
    a = k * 2 * math.pi / 24
    box('Separation clamp shoe', (.485 * math.cos(a), .485 * math.sin(a), -.08), (.035, .02, .03), 'Titanium',
        rot=Matrix.Rotation(a, 3, 'Z'))
for k in range(4):
    a = k * math.pi / 2 + math.pi / 4
    cyl('Separation spring', (.38 * math.cos(a), .38 * math.sin(a), -.024), (.38 * math.cos(a), .38 * math.sin(a), -.09), .02, 'Titanium', 12)
# hydrazine tank dome visible through the bottom cut-out
lathe('Hydrazine tank dome (MLI)', (0, 0, -.028), (0, 0, -1), [(.30 * math.sin(t), .06 * math.cos(t)) for t in np.linspace(.02, math.pi / 2, 24)], 'Black Kapton MLI', 64, cap=False)

# thruster bank: 4 x 1 N hydrazine thrusters on +X
for k, (y, z) in enumerate([(-.3, .12), (.3, .12), (-.3, .3), (.3, .3)]):
    base = Vector((BW / 2 + .02, y, z))
    box('Thruster bracket', base + Vector((.02, 0, 0)), (.05, .09, .09), 'Titanium', bevel=.004)
    cyl('Thruster valve', base + Vector((.045, 0, 0)), base + Vector((.1, 0, 0)), .018, 'Anodised aluminium', 16)
    lathe('1 N thruster nozzle', base + Vector((.1, 0, 0)), (1, -.15 * (1 if y > 0 else -1), -.25),
          [(.012, 0), (.012, .03), (.028, .07), (.026, .07)], 'Titanium', 24, cap=False)
    lathe('Thruster heat shield', base + Vector((.07, 0, 0)), (1, 0, 0), [(.04, 0), (.035, .03)], 'Gold MLI (aluminised Kapton)', 20)
    tube('Propellant line', [base + Vector((0, 0, 0)), base + Vector((.01, -y * .3, .05)), Vector((BW / 2 + .01, 0, .21))], .005, 'Titanium', 8)

# coarse sun sensors x8 (corners of both modules)
def sun_sensor(p, d):
    p, d = Vector(p), Vector(d).normalized()
    box('Coarse sun sensor housing', p + d * .02, (.06, .06, .06), 'Anodised aluminium', rot=frame(d), bevel=.004)
    cyl('Sun sensor cell', p + d * .05, p + d * .056, .018, 'Lens glass', 16)
for sx in (-1, 1):
    for sy in (-1, 1):
        sun_sensor((sx * BW / 2, sy * BW / 2, .08), (sx, sy, -.6))
        sun_sensor((sx * PM_W / 2, sy * PM_W / 2, PM_Z1 - .05), (sx, sy, .8))

# S-band feedhorns (TT&C), one Earth-side, one anti-Earth side
def s_horn(p, d):
    p, d = Vector(p), Vector(d).normalized()
    cyl('S-band horn mount', p, p + d * .05, .05, 'Anodised aluminium', 24)
    lathe('S-band feedhorn', p + d * .05, d, [(.045, 0), (.05, .02), (.085, .12), (.088, .12)], 'White paint', 32, cap=False)
    lathe('S-band radome', p + d * .17, d, [(.088, 0), (.06, .02), (0, .03)], 'Radome white', 32)
    tube('S-band coax', [p, p - d * .04 + Vector((0, .08, 0)), p - d * .02 + Vector((0, .16, 0))], .006, 'Copper harness')
s_horn((-.34, .3, -.02), (0, 0, -1))
s_horn((-PM_W / 2 - .02, -.34, PM_Z1 - .14), (-1, 0, .3))

# X-band payload data downlink: 64-degree isoflux antenna on a 2-axis gimbal, Earth side
GROUP = group('X_Band_Gimbal_Antenna')
xb = Vector((.4, -.4, -.02))
cyl('Gimbal base', xb, xb + Vector((0, 0, -.03)), .07, 'Anodised aluminium', 32)
cyl('Azimuth actuator', xb + Vector((0, 0, -.03)), xb + Vector((0, 0, -.09)), .05, 'Black paint', 32)
box('Elevation yoke', xb + Vector((0, 0, -.105)), (.15, .035, .03), 'Anodised aluminium', bevel=.005)
for s_ in (-1, 1):
    box('Yoke arm', xb + Vector((s_ * .065, 0, -.15)), (.02, .04, .09), 'Anodised aluminium', bevel=.004)
cyl('Elevation actuator', xb + Vector((-.09, 0, -.17)), xb + Vector((.09, 0, -.17)), .028, 'Black paint', 24)
xd = Vector((.35, -.35, -1)).normalized()
lathe('X-band isoflux horn', xb + Vector((0, 0, -.17)), xd, [(.035, -.03), (.045, 0), (.06, .03), (.085, .08), (.09, .09)], 'Anodised aluminium', 40, cap=False)
lathe('X-band radome', xb + Vector((0, 0, -.17)) + xd * .09, xd, [(.09, 0), (.07, .02), (.04, .035), (0, .04)], 'Radome white', 40)
tube('Flexible waveguide', [xb + Vector((-.05, .05, 0)), xb + Vector((-.08, .06, -.08)), xb + Vector((-.03, .02, -.16))], .01, 'Copper harness')

# magnetometers on short booms
GROUP = group('Magnetometers')
for s in (-1, 1):
    base = Vector((s * .3, BW / 2, .15))
    cyl('Magnetometer boom', base, base + Vector((0, .32, -.08)), .012, 'CFRP substrate', 12)
    box('Three-axis magnetometer', base + Vector((0, .36, -.09)), (.06, .06, .05), 'White paint', bevel=.006)

# ---------------------------------------------------------------- payload module + HiRI
# ---------------------------------------------------------------- inside the Proteus platform
GROUP = group('Platform_Internals')
lathe('Hydrazine propellant tank', (0, 0, .25), (0, 0, 1), [(0, 0), (.2, .02), (.27, .14), (.27, .26), (.2, .38), (0, .4)], 'Titanium', 48)
for k in range(4):
    a = k * math.pi / 2 + math.pi / 4
    c = Vector((math.cos(a) * .34, math.sin(a) * .34, .2))
    cyl('Reaction wheel', c, c + Vector((0, 0, .09)), .11, 'Anodised aluminium', 32)
    cyl('Reaction wheel cap', c + Vector((0, 0, .09)), c + Vector((0, 0, .1)), .05, 'Black paint', 24)
    cyl('Propellant latch valve', (math.cos(a) * .2, math.sin(a) * .2, .1), (math.cos(a) * .2, math.sin(a) * .2, .16), .018, 'Titanium', 16)
for (x, y, w, d, h, name, m) in ((-.3, 0, .2, .3, .22, 'Li-ion battery', 'Avionics box (black)'),
                                  (.3, 0, .2, .3, .2, 'Power conditioning & distribution unit', 'Avionics box (alodine)'),
                                  (0, .32, .3, .16, .16, 'On-board computer', 'Avionics box (alodine)'),
                                  (0, -.32, .3, .16, .16, 'S-band transponder', 'Avionics box (grey)'),
                                  (.28, .28, .12, .12, .1, 'Gyroscope unit', 'Avionics box (black)'),
                                  (-.28, -.28, .12, .12, .1, 'GPS receiver', 'Avionics box (grey)')):
    box(name, (x, y, .78), (w, d, h), m, bevel=.008)
tube('Propellant line', [(0, 0, .65), (.1, .1, .72), (.3, .3, .72), (.44, .44, .5), (.44, .44, .03)], .006, 'Titanium', 8)

GROUP = group('Payload_Module_HiRI')
PM_H = PM_Z1 - PM_Z0
box('Payload structure', (0, 0, (PM_Z0 + PM_Z1) / 2), (PM_W - .02, PM_W - .02, PM_H), 'Honeycomb panel', bevel=.006)
# gold MLI blankets on 3 faces, OSR radiators on -Y face
for (cx, cy, sx, sy) in [(PM_W / 2 + .015, 0, .03, PM_W - .04), (-PM_W / 2 - .015, 0, .03, PM_W - .04), (0, PM_W / 2 + .015, PM_W - .04, .03), (0, -PM_W / 2 - .015, PM_W - .04, .03)]:
    box('Payload gold MLI blanket', (cx, cy, (PM_Z0 + PM_Z1) / 2 + .02), (sx, sy, PM_H - .06), 'Gold MLI (aluminised Kapton)', subdiv=18, crinkle_mm=9, uv_scale=1.1)
for z in np.linspace(PM_Z0 + .12, PM_Z1 - .14, 4):
    box('MLI velcro / tape seam', (PM_W / 2 + .032, 0, z), (.004, PM_W - .06, .025), 'Kapton tape amber')
    box('MLI velcro / tape seam', (-PM_W / 2 - .032, 0, z), (.004, PM_W - .06, .025), 'Kapton tape amber')
for k, (x, z, w, h) in enumerate([(-.27, PM_Z0 + .32, .42, .46), (.27, PM_Z0 + .32, .42, .46), (0, PM_Z0 + .86, .96, .4)]):
    plate('Payload OSR radiator', (x, -PM_W / 2 - .036, z), (1, 0, 0), (0, 0, 1), w, h, 'OSR radiator', .004)
    bolts((x, -PM_W / 2 - .039, z), (1, 0, 0), (0, 0, 1), w - .03, h - .03, 6, 5, .004, normal=(0, -1, 0))
# platform/payload interface: 4 bolted feet (published: four bolt interfaces)
for sx in (-1, 1):
    for sy in (-1, 1):
        box('Payload interface foot', (sx * .42, sy * .42, PM_Z0 + .01), (.12, .12, .05), 'Titanium', bevel=.006)
box('Interface MLI skirt', (0, 0, PM_Z0 + .03), (PM_W + .01, PM_W + .01, .04), 'Black Kapton MLI', subdiv=8, crinkle_mm=3)

# telescope: sun-shade baffle, aperture, spider and secondary support cylinder, primary mirror
for (cx, cy, w, d) in [(0, (PM_W / 2 + TEL_R) / 2 + .01, PM_W - .02, PM_W / 2 - TEL_R - .02), (0, -(PM_W / 2 + TEL_R) / 2 - .01, PM_W - .02, PM_W / 2 - TEL_R - .02),
                       ((PM_W / 2 + TEL_R) / 2 + .01, 0, PM_W / 2 - TEL_R - .02, 2 * TEL_R), (-(PM_W / 2 + TEL_R) / 2 - .01, 0, PM_W / 2 - TEL_R - .02, 2 * TEL_R)]:
    box('Top deck gold MLI', (cx, cy, PM_Z1 + .012), (w, d, .024), 'Gold MLI (aluminised Kapton)', subdiv=6, crinkle_mm=4)
GROUP = group('HiRI_Telescope')
tz = PM_Z1
lathe('Telescope barrel (MLI)', (0, 0, tz - .12), (0, 0, 1), [(TEL_R, 0), (TEL_R, .32)], 'Gold MLI (aluminised Kapton)', 96, cap=False)
lathe('Baffle inner wall', (0, 0, tz - .1), (0, 0, 1), [(TEL_R - .025, 0), (TEL_R - .025, .29)], 'Black paint', 96, cap=False)
for k in range(5):
    torus('Baffle vane', (0, 0, tz - .05 + k * .055), (0, 0, 1), TEL_R - .04, .006, 'Black paint', 96, 6)
torus('Sun-shade lip ring', (0, 0, tz + .2), (0, 0, 1), TEL_R + .005, .03, 'White paint', 128, 16)
torus('Lip ring outer bead', (0, 0, tz + .2), (0, 0, 1), TEL_R + .04, .012, 'Anodised aluminium', 128, 8)
lathe('Primary mirror M1 (SiC)', (0, 0, tz - .1), (0, 0, 1), [(.325, .0), (.2, .012), (.08, .02), (.07, .02)], 'Mirror (SiC, silvered)', 96)
lathe('M1 central hole baffle', (0, 0, tz - .1), (0, 0, 1), [(.07, 0), (.07, .12), (.055, .14)], 'Black paint', 32, cap=False)
# secondary mirror cylinder held on a three-legged spider
cyl('M2 support cylinder', (0, 0, tz + .03), (0, 0, tz + .17), .1, 'Black paint', 48)
lathe('Secondary mirror M2', (0, 0, tz + .03), (0, 0, -1), [(.09, 0), (.06, .008), (0, .012)], 'Mirror (SiC, silvered)', 48)
for k in range(3):
    a = k * 2 * math.pi / 3 + math.pi / 2
    box('Spider vane', (math.cos(a) * .29, math.sin(a) * .29, tz + .12), (.36, .008, .05), 'Black paint', rot=Matrix.Rotation(a, 3, 'Z'))
# (the external aperture cover is open in orbit and folded away; not modelled)

# star tracker optical heads on the instrument structure, with sun-shade baffles
GROUP = group('Star_Trackers')
for s in (-1, 1):
    base = Vector((s * .3, -PM_W / 2 - .06, PM_Z1 - .08))
    d = Vector((s * .45, -.55, .7)).normalized()
    box('Star tracker bracket', base, (.14, .08, .12), 'Titanium', bevel=.006)
    cyl('Star tracker optical head', base + d * .04, base + d * .17, .05, 'Black paint', 32)
    lathe('Star tracker baffle', base + d * .17, d, [(.06, 0), (.065, .02), (.11, .22), (.105, .22)], 'Black paint', 40, cap=False)
    for k in range(4):
        lathe('Baffle vane ring', base + d * (.2 + k * .05), d, [(.065 + k * .011, 0), (.04 + k * .01, .002)], 'Black paint', 40, cap=False)
    cyl('Star tracker lens', base + d * .171, base + d * .174, .04, 'Lens glass', 32)
    tube('Star tracker harness', [base, base + Vector((0, .02, -.12)), base + Vector((-s * .1, .03, -.3))], .009, 'Black Kapton MLI', 8)

# harness bundles and grounding straps running down the payload module
GROUP = group('Harness_and_Details')
for x in (-.4, .4):
    tube('Harness bundle', [(x, PM_W / 2 + .04, PM_Z1 - .05), (x * 1.02, PM_W / 2 + .05, PM_Z0 + .5), (x, PM_W / 2 + .03, PM_Z0 + .02), (x * .9, BW / 2 + .02, PM_Z0 - .15)], .014, 'Black Kapton MLI', 10)
for k in range(6):
    z = .12 + k * .15
    box('Grounding strap', (-BW / 2 - .003, -.45, z), (.004, .02, .06), 'Copper harness')
for s in (-1, 1):
    box('Lifting / handling point', (s * (BW / 2 + .02), 0, PH - .06), (.04, .12, .06), 'Titanium', bevel=.006)
    cyl('Fill and drain valve', (s * .2, -BW / 2, .1), (s * .2, -BW / 2 - .05, .1), .015, 'Anodised aluminium', 12)
    cyl('Valve cap', (s * .2, -BW / 2 - .05, .1), (s * .2, -BW / 2 - .065, .1), .02, 'Red MLI', 12)
for k in range(5):
    box('Test connector', (BW / 2 + .006, -.42 + k * .05, .78), (.01, .035, .025), 'Black paint')

# ---------------------------------------------------------------- solar arrays (2 wings x 3 panels)
PANEL_W, PANEL_L, GAP = .45, 1.50, .02
TILT = math.radians(-12)   # slight droop keeps the published 4.2 x 2.5 x 1.6 m envelope
for side, label in ((1, '+X'), (-1, '-X')):
    GROUP = group('Solar_Array_' + label)
    root = Vector((side * (PM_W / 2 + .02), 0, PM_Z1 - .18))
    out = Vector((side * math.cos(TILT), 0, math.sin(TILT)))
    yax = Vector((0, 1, 0)); nrm = out.cross(yax) * side       # cells face up/outward
    if nrm.z < 0: nrm = -nrm
    for k in (-1, 1):  # yoke: two struts from the body hinge to the first panel
        tube('Array yoke strut', [root + yax * .32 * k, root + out * .2 + yax * .55 * k], .014, 'CFRP substrate', 10)
        cyl('Root hinge', root + yax * (.32 * k - .04), root + yax * (.32 * k + .04), .03, 'Titanium', 16)
    start = root + out * .2
    for i in range(3):
        c = start + out * (PANEL_W / 2 + i * (PANEL_W + GAP))
        plate('Solar panel %d cells' % (i + 1), c + nrm * .014, out, yax, PANEL_W - .02, PANEL_L - .02, 'Solar cells', .002, uv01=True)
        plate('Solar panel %d substrate' % (i + 1), c, out, yax, PANEL_W, PANEL_L, 'CFRP substrate', .024)
        plate('Panel edge frame', c + nrm * .001, out, yax, PANEL_W + .006, PANEL_L + .006, 'Anodised aluminium', .02)
        if i < 2:
            hp = c + out * (PANEL_W / 2 + GAP / 2)
            for k in (-1, 1):
                cyl('Panel hinge (deployed, latched)', hp + yax * (k * .55 - .05), hp + yax * (k * .55 + .05), .013, 'Titanium', 12)
        for k in (-1, 1):  # hold-down points used at launch
            cyl('Hold-down cup', c - nrm * .012 + yax * k * .62, c - nrm * .03 + yax * k * .62, .022, 'Titanium', 12)
    tube('Array power harness', [root + yax * .05, root + out * .15 + yax * .1 - nrm * .02, start + out * .1 - nrm * .02], .01, 'Copper harness', 8)

# ============================================================== orientation & export
# Blender Z-up model with the telescope pointing +Z. glTF export converts to Y-up; centre the envelope.
pts = [o.matrix_world @ Vector(c) for o in bpy.data.objects if o.type == 'MESH' for c in o.bound_box]
mn = Vector([min(p[i] for p in pts) for i in range(3)]); mx = Vector([max(p[i] for p in pts) for i in range(3)])
ROOT.location = -(mn + mx) / 2
ROOT['envelope_m'] = [round(v, 3) for v in (mx - mn)]
ROOT['source'] = 'AlbaSpace procedural reconstruction, 2026-12; references: eoPortal, Telespazio/TAS imagery'
print('ENVELOPE_M', [round(v, 3) for v in (mx - mn)], flush=True)
bpy.context.view_layer.update()

tris = 0
for o in bpy.data.objects:
    if o.type == 'MESH':
        o.data.calc_loop_triangles(); tris += len(o.data.loop_triangles)
print('TRIANGLES', tris, 'OBJECTS', sum(o.type == 'MESH' for o in bpy.data.objects), flush=True)

if A.preview:
    bpy.ops.wm.save_as_mainfile(filepath=A.preview.rstrip('/') + '/gokturk1.blend')

bpy.ops.object.select_all(action='SELECT')
kw = dict(filepath=A.out, export_format='GLB', export_yup=True, export_apply=True, export_extras=True,
          export_cameras=False, export_lights=False, export_image_format='JPEG')
try:
    bpy.ops.export_scene.gltf(**kw, export_jpeg_quality=88)
except TypeError:
    bpy.ops.export_scene.gltf(**kw)
print('WROTE', A.out, flush=True)
