# ISS exterior — 2026 configuration update

`assets/models/iss.glb` was a ~2015–2019 configuration of the station. This folder brings it to the
configuration flown in 2026 without re-exporting or re-compressing the original meshes and textures:
the original GLB is kept node-for-node and only edited where the station really changed.

| Change | Year | How |
|---|---|---|
| Nauka (MLM) with ERA arm, solar wings, radiators, portholes | 2021 | new geometry, Zvezda nadir |
| Prichal node, 5 docking units | 2021 | new geometry, Nauka nadir |
| BEAM expandable module | 2016 | new geometry, Tranquility aft |
| Bishop airlock | 2020 | new geometry, Tranquility port end |
| IDA-2 on PMA-2, IDA-3 on PMA-3 | 2016 / 2019 | new geometry |
| 6 iROSA roll-out arrays (2B, 4B, 1A, 3A, 4A, 1B) | 2021–2023 | new geometry over the legacy wings |
| Leonardo PMM: Unity nadir → Tranquility forward | 2016 | node transform |
| PMA-3: Tranquility port → Harmony zenith | 2017 | node transform |
| Pirs, RapidScat, CATS | removed 2021 / retired | nodes removed |

All new parts are representative educational geometry built from public reference photos and
published dimensions (≈0.029 scene units per metre), not engineering CAD.

## Rebuild

```bash
blender -b --factory-startup --python tools/iss-exterior/build_exterior_2026.py -- \
  --src <original iss.glb> --out build            # additions GLB + exterior-2026.json (moves, removals, pin positions)
npm i @gltf-transform/core@4 @gltf-transform/extensions@4 @gltf-transform/functions@4 gl-matrix
node tools/iss-exterior/merge_exterior.mjs <original iss.glb> build/iss_2026_additions.glb build/exterior-2026.json assets/models/iss.glb
blender -b --factory-startup --python tools/iss-exterior/split_new_modules.py -- \
  build/iss_2026_additions.glb build/exterior-2026.json assets/models   # nauka/prichal/beam/bishop.glb for AR
```

Run the builder against the **original** (pre-2026) GLB — it measures the old Pirs, Tranquility,
PMA and solar-wing geometry to place the new parts. The original is in git history before this change.
`review-2026.jpg` shows Cycles checks of the merged file. Pin positions for the explorer are in
`exterior-2026.json` → `pins_threejs`.

## December 2026: solar arrays

The last two iROSA arrays were installed in autumn 2026 (2A on 29 October, 3B on 5 November), so all 8 wings carry one.
`update_solar_arrays_2026.mjs` adds them to the shipped `iss.glb` and gives the sunlit side of the legacy wings dark blue
cells, so both generations read as one colour. Textures come from `make_solar_cells.py`.

    python3 tools/iss-exterior/make_solar_cells.py <folder>
    node tools/iss-exterior/update_solar_arrays_2026.mjs <in iss.glb> <folder> <out iss.glb>
