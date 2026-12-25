# Detailed planets

1. `gcc -O3 -march=native -ffast-math -fopenmp -shared -fPIC noise.c -o <maps>/noise.so -lm`
2. `python3 textures.py <maps> <tex> [planets]` makes surfaces, relief, layer spheres and one cross-section per planet (`recipes.py` holds the colours).
   `<maps>`: 8k maps of solarsystemscope.com (CC BY 4.0), `bathy21k.jpg` (NASA Blue Marble with ocean floor), `gebco21k.jpg` (land heights), `mars-mola-16ppd.i16`, `venus-magellan-topography-8192.i16`.
3. `python3 build.py <tex> <out> [planets]` writes the halves of every layer with real, exaggerated relief.
4. `node ../telescopes_hd/finish.mjs <planet>_raw.glb <planet>.glb --planet`, then `python3 ../models_hd/publish.py <out> <planet>`.

Material extras `rim` = glow of the air, `air` = cloud sheet that does not block taps; both are handled in `assets/js/alba-viewer.js`.
