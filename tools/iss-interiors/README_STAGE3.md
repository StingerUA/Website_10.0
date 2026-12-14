# ISS interior detailing, Stage 3

Stage 3 executes the full Stage 2 builder (`build_blender_stage2.py`: shells, racks, PBR materials,
AO bake on a second UV set, glTF export) and adds a module-specific outfitting pass for all 18 modules.

Common to every cylindrical module: IMV ventilation diffusers and flex duct, smoke detectors, deck foot
restraints, photoluminescent egress markers, hatch viewing windows and MPEV valves, crew safety kits
(extinguisher + breathing apparatus) on the bulkheads, clipped checklists, tablets, tape and a wall camcorder.

Per module: EMU spacesuits on don/doff stands (Quest), Orlan suits (Poisk), WHC toilet (Tranquility),
Russian toilet, BD-2 treadmill, VB-3 cycle and portholes (Zvezda), toilet, large porthole and ERA laptop
(Nauka), CEVIS and the nadir science window (Destiny), JEMRMS robotics station and end-cone windows (Kibo),
galley table (Unity), crew-quarter ducts and personal items (Harmony), dense CTB stowage (Leonardo, Kibo ELM,
Zarya, Rassvet), camera and EDR label (Columbus), structural bulkheads and impact sensors (BEAM), CubeSat
deployers (Bishop), docking control panel (Prichal), hand controllers, laptop and a tethered camera (Cupola).

Representative reconstruction from public photos; not a surveyed replica and not operational guidance.

## Rebuild

`blender -b --factory-startup -t 8 --python tools/iss-interiors/build_blender_stage3.py -- --out /abs/out --modules destiny --samples 48 --width 1200`

CI: `.github/workflows/build-iss-stage3.yml` builds all 18 modules in parallel on the review branch,
compresses them (Draco + WebP), validates, and commits `assets/models/interior/stage3/*.glb`,
`catalog-stage3.json` and renders in `assets/images/iss-interiors/stage3/`. The explorer loads
`catalog-stage3.json` and falls back to `catalog-stage2.json` if it is missing.
