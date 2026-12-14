"""Package Stage 3 web GLBs and review renders; write catalog-stage3.json.

python tools/iss-interiors/package_stage3.py DOWNLOADED_ARTIFACTS_DIR
Stage 1 (light) and Stage 2 files stay in place as fallbacks; the explorer reads catalog-stage3.json.
"""
import json, shutil, sys, zipfile
from pathlib import Path
from PIL import Image
sys.path.insert(0, str(Path(__file__).resolve().parent))
from calibrate_stage2 import calibrate

source = Path(sys.argv[1])
root = Path(__file__).resolve().parents[2]
models = root / 'assets/models/interior'
web = models / 'stage3'
images = root / 'assets/images/iss-interiors/stage3'
web.mkdir(parents=True, exist_ok=True)
images.mkdir(parents=True, exist_ok=True)
catalog = json.loads((models / 'catalog-stage2.json').read_text())
assert len(catalog) == 18
for m in catalog:
    key = m['id']
    meta = json.loads((source / f'{key}.json').read_text())
    glb = source / 'web' / f'{key}.glb'
    assert glb.stat().st_size > 100000, glb
    target = web / glb.name
    shutil.copy2(glb, target)
    calibrate(target)                      # same 0.25 AO strength as Stage 2
    Image.open(source / 'renders' / f'{key}_stage3.png').convert('RGB').save(images / f'{key}.jpg', quality=90, optimize=True)
    m['stage2Detailed'] = m.get('detailed')
    m['stage2Render'] = m.get('render')
    m['render'] = f'/assets/images/iss-interiors/stage3/{key}.jpg'
    m['detailed'] = f'/assets/models/interior/stage3/{key}.glb?v=20261214'
    m['stage'] = 3
    m['detailBytes'] = target.stat().st_size
    m['detailTriangles'] = meta['triangles']
    m['detailMaterials'] = meta['materials']
    m['detailTextures'] = meta['textures']
    m['aoResolution'] = meta['aoResolution']
    m['occlusionStrength'] = .25
    m['detailNote'] = 'Stage 3 detailing pass (module-specific outfitting); representative reconstruction, not a surveyed replica.'
    m.pop('detailSourcePack', None)
(models / 'catalog-stage3.json').write_text(json.dumps(catalog, ensure_ascii=False, indent=2) + '\n')
with zipfile.ZipFile(web / 'ISS_Stage3_GLB.zip', 'w', zipfile.ZIP_DEFLATED, compresslevel=5) as z:
    for m in catalog:
        z.write(web / f"{m['id']}.glb", f"{m['id']}.glb")
    z.write(models / 'catalog-stage3.json', 'catalog-stage3.json')
# review sheet: 18 renders on one image
thumbs = [Image.open(images / f"{m['id']}.jpg").resize((400, 267)) for m in catalog]
sheet = Image.new('RGB', (400 * 3, 267 * 6), (8, 14, 24))
for i, t in enumerate(thumbs): sheet.paste(t, ((i % 3) * 400, (i // 3) * 267))
sheet.save(images / 'ISS_Stage3_Review.jpg', quality=85)
print(json.dumps({'modules': len(catalog), 'webBytes': sum(m['detailBytes'] for m in catalog),
                  'triangles': sum(m['detailTriangles'] for m in catalog)}, indent=2))
