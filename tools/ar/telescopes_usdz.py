# python3 telescopes_usdz.py <work dir> <out dir> [names]   <name>.usdz for AR Quick Look (pip install usd-core numpy)
# Input: the folders written by telescopes.mjs. Second texture set `st1` carries the baked shadow (occlusion), iOS 16+.
import sys, os, json, tempfile, shutil
import numpy as np
from pxr import Usd, UsdGeom, UsdShade, Sdf, Vt, Gf, Kind
work, out = sys.argv[1:3]
names = sys.argv[3].split(',') if len(sys.argv) > 3 else sorted(d for d in os.listdir(work) if os.path.exists(f'{work}/{d}/model.json'))
F2, F3, TK = Sdf.ValueTypeNames.Float2, Sdf.ValueTypeNames.Float3, Sdf.ValueTypeNames.Token

def material(st, path, p):
    mat = UsdShade.Material.Define(st, path); s = UsdShade.Shader.Define(st, f'{path}/Surface'); s.CreateIdAttr('UsdPreviewSurface')
    s.CreateInput('useSpecularWorkflow', Sdf.ValueTypeNames.Int).Set(0); s.CreateInput('ior', Sdf.ValueTypeNames.Float).Set(1.5)
    mat.CreateSurfaceOutput().ConnectToSource(s.ConnectableAPI(), 'surface')
    def reader(var):
        r = UsdShade.Shader.Define(st, f'{path}/{var}'); r.CreateIdAttr('UsdPrimvarReader_float2'); r.CreateInput('varname', Sdf.ValueTypeNames.String).Set(var); r.CreateOutput('result', F2); return r
    readers = {}
    def tex(name, file, var, space, wrap, normal=False, scale=None):
        r = readers.get(var) or readers.setdefault(var, reader(var))
        t = UsdShade.Shader.Define(st, f'{path}/{name}'); t.CreateIdAttr('UsdUVTexture'); t.CreateInput('file', Sdf.ValueTypeNames.Asset).Set(Sdf.AssetPath('textures/' + file))
        t.CreateInput('st', F2).ConnectToSource(r.ConnectableAPI(), 'result'); t.CreateInput('sourceColorSpace', TK).Set(space)
        t.CreateInput('wrapS', TK).Set(wrap); t.CreateInput('wrapT', TK).Set(wrap)
        if scale: t.CreateInput('scale', Sdf.ValueTypeNames.Float4).Set(Gf.Vec4f(*scale, 1))
        if normal: t.CreateInput('scale', Sdf.ValueTypeNames.Float4).Set(Gf.Vec4f(2, 2, 2, 1)); t.CreateInput('bias', Sdf.ValueTypeNames.Float4).Set(Gf.Vec4f(-1, -1, -1, 0))
        return t
    def link(inp, typ, t, chan, ctyp): t.CreateOutput(chan, ctyp); s.CreateInput(inp, typ).ConnectToSource(t.ConnectableAPI(), chan)
    C, F = Sdf.ValueTypeNames.Color3f, Sdf.ValueTypeNames.Float
    f = p.get('tex'); palette = f is None
    if palette: f = {'color': 'palette.png', 'mr': 'palette_mr.png'}
    wrap = 'clamp' if palette else 'repeat'
    if 'color' in f: link('diffuseColor', C, tex('Color', f['color'], 'st', 'sRGB', wrap), 'rgb', F3)
    else: s.CreateInput('diffuseColor', C).Set(Gf.Vec3f(*p['color']))
    if 'mr' in f: t = tex('MetalRough', f['mr'], 'st', 'raw', wrap); link('roughness', F, t, 'g', F); link('metallic', F, t, 'b', F)
    else: s.CreateInput('roughness', F).Set(p['rough']); s.CreateInput('metallic', F).Set(p['metal'])
    if 'normal' in f: link('normal', Sdf.ValueTypeNames.Normal3f, tex('Normal', f['normal'], 'st', 'raw', wrap, True), 'rgb', F3)
    if not palette:
        link('occlusion', F, tex('Shade', 'shade.png', 'st1', 'raw', 'clamp'), 'r', F)
        if any(x > 0 for x in p['emissive']):
            if p.get('glow') and 'color' in f: link('emissiveColor', C, tex('Glow', f['color'], 'st', 'sRGB', wrap, scale=p['emissive']), 'rgb', F3)
            else: s.CreateInput('emissiveColor', C).Set(Gf.Vec3f(*p['emissive']))
        if 'alpha' in f: link('opacity', F, tex('Alpha', f['alpha'], 'st', 'raw', wrap), 'r', F)
        elif p.get('opacity', 1) < 1: s.CreateInput('opacity', F).Set(p['opacity'])
        if p.get('coat'): s.CreateInput('clearcoat', F).Set(1.0); s.CreateInput('clearcoatRoughness', F).Set(.05)
    return mat

for name in names:
    src = f'{work}/{name}'; m = json.load(open(f'{src}/model.json')); tmp = tempfile.mkdtemp()
    st = Usd.Stage.CreateNew(f'{tmp}/{name}.usdc'); UsdGeom.SetStageUpAxis(st, UsdGeom.Tokens.y); UsdGeom.SetStageMetersPerUnit(st, 1)
    top = name.replace('-', '_'); root = UsdGeom.Xform.Define(st, f'/{top}'); st.SetDefaultPrim(root.GetPrim()); Usd.ModelAPI(root).SetKind(Kind.Tokens.component); UsdGeom.Scope.Define(st, f'/{top}/Materials'); tris = 0
    for i, p in enumerate(m['parts']):
        rd = lambda e, t, w: np.fromfile(f'{src}/{i}.{e}', t).reshape(-1, w)
        P, N, T, I = rd('p', np.float32, 3), rd('n', np.float32, 3), rd('t', np.float32, 2).copy(), np.fromfile(f'{src}/{i}.i', np.uint32).astype(np.int32)
        T[:, 1] = 1 - T[:, 1]; T = np.round(T * 16384) / 16384; tris += len(I) // 3
        key = f'm{i:02d}_' + ''.join(c if c.isalnum() else '_' for c in p['name']); mesh = UsdGeom.Mesh.Define(st, f'/{top}/{key}')
        mesh.CreatePointsAttr(Vt.Vec3fArray.FromNumpy(P)); mesh.CreateNormalsAttr(Vt.Vec3fArray.FromNumpy(N)); mesh.SetNormalsInterpolation('vertex')
        mesh.CreateFaceVertexCountsAttr(Vt.IntArray.FromNumpy(np.full(len(I) // 3, 3, np.int32))); mesh.CreateFaceVertexIndicesAttr(Vt.IntArray.FromNumpy(I))
        mesh.CreateSubdivisionSchemeAttr('none'); mesh.CreateDoubleSidedAttr(False); mesh.CreateExtentAttr(Vt.Vec3fArray([Gf.Vec3f(*map(float, P.min(0))), Gf.Vec3f(*map(float, P.max(0)))]))
        pv = UsdGeom.PrimvarsAPI(mesh); pv.CreatePrimvar('st', Sdf.ValueTypeNames.TexCoord2fArray, 'vertex').Set(Vt.Vec2fArray.FromNumpy(T.astype(np.float32)))
        if 'tex' in p:
            S = np.fromfile(f'{src}/{i}.s', np.float32); pv.CreatePrimvar('st1', Sdf.ValueTypeNames.TexCoord2fArray, 'vertex').Set(Vt.Vec2fArray.FromNumpy(np.stack([S, np.full_like(S, .5)], 1)))
        UsdShade.MaterialBindingAPI.Apply(mesh.GetPrim()).Bind(material(st, f'/{top}/Materials/{key}', p))
    st.GetRootLayer().Save(); res = os.path.abspath(f'{out}/{name}.usdz')
    # usdz = zip without compression, every file aligned to 64 bytes (the writer does it), the scene first
    pics = sorted(f for f in os.listdir(src) if f.endswith(('.png', '.jpg')))
    with Sdf.ZipFileWriter.CreateNew(res) as z:
        z.AddFile(f'{tmp}/{name}.usdc', f'{name}.usdc')
        for f in pics: z.AddFile(f'{src}/{f}', f'textures/{f}')
    # open the finished file again: every picture must be found inside, the numbers must match
    chk = Usd.Stage.Open(res); found = sum(len(UsdGeom.Mesh(q).GetFaceVertexCountsAttr().Get()) for q in chk.Traverse() if q.IsA(UsdGeom.Mesh)); lost = []
    for q in chk.Traverse():
        i = UsdShade.Shader(q).GetInput('file') if q.IsA(UsdShade.Shader) else None
        if i and not i.Get().resolvedPath: lost.append(i.Get().path)
    assert found == tris and not lost, (found, tris, lost)
    print(name, tris, 'triangles', len(m['parts']), 'meshes', round(os.path.getsize(res) / 1048576, 1), 'MB, geometry', round(os.path.getsize(f'{tmp}/{name}.usdc') / 1048576, 1), 'MB'); shutil.rmtree(tmp)
