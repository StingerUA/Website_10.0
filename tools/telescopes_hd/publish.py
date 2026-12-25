"""python3 publish.py <dir with slug.glb + slug.glb.json> [slugs]  -> assets/models/hd/*.glb and index.json (list for alba-viewer.js); checks that every card has its nodes"""
import sys, os, json, hashlib, shutil
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'assets', 'models'); D = sys.argv[1]; os.makedirs(R + '/hd', exist_ok=True); F = R + '/hd/index.json'
idx = json.load(open(F)) if os.path.exists(F) else {}
for s in sys.argv[2:] or json.load(open(os.path.dirname(os.path.abspath(__file__)) + '/sizes.json')):
    f = f'{D}/{s}.glb'
    if not os.path.exists(f): print('-', s, 'not built'); continue
    c = json.load(open(f + '.json')); cards = [p['id'] for p in json.load(open(f'{R}/details/{s}.json'))['parts']]; a, b = set(cards) - set(c['nodes']), set(c['nodes']) - set(cards)
    if a or b: print('!!', s, 'cards without nodes', a, 'nodes without cards', b); continue
    shutil.copy(f, f'{R}/hd/{s}.glb'); raw = open(f, 'rb').read(); idx[s] = dict(v=hashlib.md5(raw).hexdigest()[:8], size=len(raw), cfg=c); print('ok', s, round(len(raw) / 1048576, 1), 'MB', sum(map(len, c['nodes'].values())), 'nodes')
json.dump(idx, open(F, 'w'), separators=(',', ':'))
