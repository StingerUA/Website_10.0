# Uzay Atlası (/atlas.html)

`atlas.html` is generated. To add an object, change a fact or move something to another section, edit `data.json` and run

    python3 tools/atlas-page/build.py

- `data.json`: sections, groups, objects (name, year, one-line fact, optional `href`, `pic`, `free`).
- `template.html`: page frame, hero map, live band.
- Pictures: transparent WebP in `assets/images/atlas/<id>.webp`. `images.py` converts a folder of cut-out PNGs.
- Styles: `assets/css/atlas-worlds.css`. Script: `assets/js/atlas-worlds.js`. Bump `V` in `build.py` after changing either.
- Object pages, cart ids and prices are the same as before the redesign.
