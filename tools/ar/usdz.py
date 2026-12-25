# python3 usdz.py in.glb out.usdz   ready-made file for AR Quick Look on iPhone (Blender as a module: pip install bpy)
import bpy, sys, os
src, out = sys.argv[1:3]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=os.path.abspath(src))
for o in list(bpy.data.objects):
    if o.type not in ('MESH', 'EMPTY'): bpy.data.objects.remove(o)
print(len(bpy.data.objects), 'objects', sum(len(o.data.polygons) for o in bpy.data.objects if o.type == 'MESH'), 'faces')
props = bpy.ops.wm.usd_export.get_rna_type().properties.keys()
want = dict(export_materials=True, generate_preview_surface=True, generate_materialx_network=False, export_uvmaps=True, export_normals=True, export_animation=False, export_textures_mode='NEW',
            overwrite_textures=True, relative_paths=True, convert_orientation=True, export_global_forward_selection='NEGATIVE_Z', export_global_up_selection='Y', triangulate_meshes=False,
            export_custom_properties=False, author_blender_name=False, root_prim_path='/root', export_lights=False, export_cameras=False, convert_world_material=False, export_mesh_colors=False,
            convert_scene_units='METERS', usdz_downscale_size='KEEP')
print('unknown options:', [k for k in want if k not in props])
bpy.ops.wm.usd_export(filepath=os.path.abspath(out), **{k: v for k, v in want.items() if k in props})
print(out, round(os.path.getsize(out) / 1048576, 1), 'MB')
