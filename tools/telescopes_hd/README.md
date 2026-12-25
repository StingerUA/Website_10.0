# Maximum-detail telescopes

The 12 telescopes have two versions. `assets/models/<name>.glb` is the usual light one; `assets/models/hd/<name>.glb` is the
maximum-detail one (0.6-1.8 million triangles, 5-10 MB with Draco and WebP). `assets/js/alba-viewer.js` opens the heavy version first
on strong phones and computers with good internet (`assets/js/alba-device.js`) and takes the light one by itself when the device is
weaker, the file comes too slowly, the page crashed last time or the picture is not smooth. `?hd=1` / `?hd=0` in the address forces one of them.

- `hdkit.py` – modelling kit (textures, foil blankets, trusses, mirrors, wheels, boxes, cables, arrays …), Blender as a Python module
- `<name>.py` – one telescope, real size in metres; `part(card, node, way)` starts a movable node of the card `card`
- `sizes.json` – largest side of the light version (the heavy one gets the same size)
- `finish.mjs` – WebP + Draco (needs @gltf-transform/core, /extensions, /functions, draco3dgltf, sharp)
- `publish.py` – copies to `assets/models/hd/`, writes `index.json`, checks that every card of `assets/models/details/<name>.json` has its nodes

    pip install bpy scipy
    python3 hubble.py /tmp/hd/hubble_raw.glb            # --fast = without baked shading
    node finish.mjs /tmp/hd/hubble_raw.glb /tmp/hd/hubble.glb && cp /tmp/hd/hubble_raw.glb.json /tmp/hd/hubble.glb.json
    python3 publish.py /tmp/hd hubble

Card texts are shared by both versions. The models are our own reconstructions from public descriptions and pictures, not surveyed replicas.

## AR copies (after publish.py)

    node tools/ar/telescopes.mjs assets/models assets/models/ar <work> [names]      # <name>-sv.glb for Google Scene Viewer (< 15 MB)
    python3 tools/ar/telescopes_usdz.py <work> assets/models/ar [names]             # <name>.usdz for iPhone (pip install usd-core numpy)

`assets/models/ar/map.json` -> `_full` lists them; `alba-ar-launch.js` gives them to strong phones with good internet, others get the light copies.
