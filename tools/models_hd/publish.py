"""python3 publish.py <dir with built files> [builds]  -> assets/models/hd/*.glb and index.json.
One file may serve several pages: the first page of the list gives the file its name, the others point to it with "file"."""
import sys, os, json, hashlib, shutil
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'assets', 'models'); D = sys.argv[1]; F = R + '/hd/index.json'; idx = json.load(open(F))
PAGES = dict(sb2000=['turksat-1b', 'turksat-1a', 'turksat-1c'], sb3000=['turksat-2a'], sb4000=['turksat-3a', 'turksat-3b'], ds2000=['turksat-4a'], e3000a=['turksat-5a'], e3000b=['turksat-5b'], t6a=['turksat-6a'],
             rasat=['rasat'], gk1=['gokturk-1'], gk2=['gokturk-2'], imece=['imece'], lagari=['lagari'], sputnik=['sputnik'], voyager=['voyager1', 'voyager2'], odyssey=['marsodyssey'], mro=['marsreconnaissance'], tgo=['exomars'],
             cur=['curiosity'], per=['perseverance'], mer=['opportunity', 'spirit'], sojourner=['sojourner'], zhurong=['zhurong'], ingenuity=['ingenuity'], toyota=['toyota'], **{p: [p] for p in ('earth', 'mars', 'mercury', 'venus', 'jupiter', 'saturn', 'uranus', 'neptune')})
CARDS = {'turksat-1a': {'Dish_Antennas': 'Dish_Antenna', 'Feed_Antennas': 'Small_Antennas', 'Main_Engine': 'Satellite_Body'}}      # pages with a shorter list of cards
ORBIT = json.load(open(os.path.dirname(os.path.abspath(__file__)) + '/orbits.json'))                                                  # first look, where the detailed model needs its own
for b in sys.argv[2:] or PAGES:
    f = f'{D}/{b}.glb'
    if b == 'iss': continue
    if not os.path.exists(f): print('-', b, 'not built'); continue
    raw = open(f, 'rb').read(); c0 = json.load(open(f + '.json')); name = PAGES[b][0]
    for s in PAGES[b]:
        c = json.loads(json.dumps(c0)); m = CARDS.get(s, {}); nodes = {}
        for k, v in c['nodes'].items(): nodes.setdefault(m.get(k, k), {}).update(v)
        c['nodes'] = nodes; cards = [p['id'] for p in json.load(open(f'{R}/details/{s}.json'))['parts']]; p, q = set(cards) - set(nodes), set(nodes) - set(cards) - {e['id'] for e in c.get('parts', [])}
        if p or q: print('!!', s, 'cards without nodes', p, 'nodes without cards', q); continue
        if s in ORBIT: c['orbit'] = ORBIT[s]
        idx[s] = dict(v=hashlib.md5(raw).hexdigest()[:8], size=len(raw), **({'file': name} if s != name else {}), cfg=c); shutil.copy(f, f'{R}/hd/{name}.glb'); print('ok', s, '<-', name, round(len(raw) / 1048576, 1), 'MB', sum(map(len, nodes.values())), 'nodes')
if 'iss' in sys.argv[2:]:                                                      # the station has no cards; on its page the same viewer also shows single modules, so name the file it stands for
    raw = open(f'{D}/iss.glb', 'rb').read(); shutil.copy(f'{D}/iss.glb', f'{R}/hd/iss.glb'); idx['iss'] = dict(v=hashlib.md5(raw).hexdigest()[:8], size=len(raw), only='/iss.glb'); print('ok iss', round(len(raw) / 1048576, 1), 'MB')
json.dump(idx, open(F, 'w'), separators=(',', ':'))
