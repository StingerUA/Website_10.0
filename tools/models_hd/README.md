# Detailed versions of satellites, probes and rovers

`<builder>.py out.glb` builds one model with Blender as a Python module (`bpy`), `--fast` skips the baked shading.
`satkit.py` and `roverkit.py` hold the shared parts, `../telescopes_hd/hdkit.py` the materials, meshes and export.

1. `python3 comsat.py out_raw.glb --sat sb2000` (also sb3000, sb4000, ds2000, e3000a, e3000b, t6a), `python3 msl.py out_raw.glb --rover cur|per`, others take only the output name.
2. `node ../telescopes_hd/finish.mjs out_raw.glb out.glb` (WebP textures, Draco geometry), copy `out_raw.glb.json` to `out.glb.json`.
3. `python3 publish.py <folder> [builds]` checks the cards and writes `assets/models/hd/`. One file can serve several pages (`file` in `index.json`): Türksat 1A/1B/1C, 3A/3B, Voyager 1/2, Opportunity/Spirit.

## Toyota and the station

- `node plain.mjs ../../assets/models/toyota.glb cut.glb`, then `python3 toyota.py out_raw.glb --body cut.glb`: bodywork from the simple model, the rest is built.
- Station: `node plain.mjs ../../assets/models/iss.glb iss_plain.glb`; `python3 iss_textures.py iss_plain.glb tex`; `python3 iss.py iss_add_raw.glb --base iss_plain.glb` (needs `trimesh embreex`); `node iss_merge.mjs ../../assets/models/iss.glb iss_add_raw.glb tex iss.glb`; `python3 publish.py <folder> iss`.
  The ISS explorer page loads the same file on strong devices (`iss-orbital-explorer.js`).
