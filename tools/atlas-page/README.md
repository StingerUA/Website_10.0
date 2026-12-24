# Uzay Atlası (/atlas.html, /eng/atlas.html, /rus/atlas.html, /ar/atlas.html)

The four pages are generated together. To add an object, change a fact or move something to another section, edit the files below and run

    python3 tools/atlas-page/build.py

- `data.json`: sections, groups, objects (name, year, one-line fact, optional `href`, `pic`, `free`) and the Turkish texts.
- `i18n/en.json`, `ru.json`, `ar.json`: the same objects in the other languages (`keys` are extra search words). `i18n/tr.json` holds the Turkish interface. A new object needs an entry in all three.
- Arabic cards open the English object pages (only the ISS has its own Arabic page).
- `template.html`: page frame, hero map, live band.
- Pictures: transparent WebP in `assets/images/atlas/<id>.webp`. `images.py` converts a folder of cut-out PNGs.
- Styles: `assets/css/atlas-worlds.css`. Script: `assets/js/atlas-worlds.js`. Bump `V` in `build.py` after changing either.
- Object pages, cart ids and prices are the same as before the redesign.
