"""Write per-module AR models (metres, centred, Y-up) for the modules added in 2026.

blender -b --factory-startup --python split_new_modules.py -- build/iss_2026_additions.glb build/exterior-2026.json ../../assets/models
Matches the 'AlbaSpace ISS Module Splitter' files already in assets/models (zvezda.glb, quest.glb, ...).
"""
import bpy, sys, json
from pathlib import Path
from mathutils import Vector, Matrix

src, plan, out = sys.argv[sys.argv.index('--') + 1:][:3]
S = json.loads(Path(plan).read_text())['units_per_metre']
GROUPS = {
    'nauka': ['_N_Nauka__MLM__Multipurpose_Laboratory_Module', '_N_ERA__European_Robotic_Arm'],
    'prichal': ['_N_Prichal__UM__Node_Module'],
    'beam': ['_N_BEAM__Bigelow_Expandable_Activity_Module'],
    'bishop': ['_N_Bishop__NanoRacks_Airlock_Module'],
}
for key, names in GROUPS.items():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=src)
    keep = set()
    for n in names:
        g = bpy.data.objects[n]; keep |= {g, *g.children_recursive}
    for o in list(bpy.data.objects):
        if o not in keep: bpy.data.objects.remove(o, do_unlink=True)
    meshes = [o for o in keep if o.type == 'MESH']
    pts = [o.matrix_world @ Vector(c) for o in meshes for c in o.bound_box]
    centre = (Vector([min(p[i] for p in pts) for i in range(3)]) + Vector([max(p[i] for p in pts) for i in range(3)])) / 2
    T = Matrix.Scale(1 / S, 4) @ Matrix.Translation(-centre)
    for n in names:
        g = bpy.data.objects[n]; g.matrix_world = T @ g.matrix_world
        g['generator'] = 'AlbaSpace ISS Module Splitter (2026 additions)'
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.export_scene.gltf(filepath=str(Path(out) / f'{key}.glb'), export_format='GLB', use_selection=True,
                              export_yup=True, export_apply=True, export_extras=True)
    print('WROTE', key, flush=True)
