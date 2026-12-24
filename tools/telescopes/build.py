#!/usr/bin/env python3
"""Space telescopes: source GLB pack -> assets/models/*.glb + assets/models/details/*.json
usage: build.py <folder with the source GLBs> <folder that has node_modules/@gltf-transform>"""
import json, math, os, shutil, subprocess, sys
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(HERE + '/../..')
sys.path.insert(0, HERE)
import cards_a, cards_b, cards_c
PACK, NM = sys.argv[1:3]
# models printed in the book: keep the size and centre of the GLB they replace
FIT = {'hubble': {'max': 4.22, 'center': [.035, -.04, -.44]}, 'jameswebb': {'max': 33.32, 'center': [0, 3.915, -.16]}, 'kepler': {'max': 1.0, 'center': [0, .255, 0]}}
# Gaia has no reaction wheels (cold-gas micro-propulsion only; Gaia mission paper, arXiv:1609.04153, sect. 3.2.1)
DROP = {'gaia': ['Reaction_Wheel_Assembly']}
tool = os.path.join(NM, '_prepare_glb.mjs'); shutil.copy(HERE + '/prepare_glb.mjs', tool)
total = 0
for m in cards_a.MODELS + cards_b.MODELS + cards_c.MODELS:
    slug = m['slug']; opt = {'drop': DROP.get(slug, [])}
    if slug in FIT: opt['fit'] = FIT[slug]
    out = f'{ROOT}/assets/models/{slug}.glb'
    info = json.loads(subprocess.run(['node', tool, f"{PACK}/{m['src']}.glb", out, json.dumps(opt)], capture_output=True, text=True, check=True).stdout.strip().splitlines()[-1])
    k, names, cen = info['scale'], list(info['centers']), info['centers']; ox, _, oz = info['origin']
    seen, parts = set(), []
    for c in m['cards']:
        nodes = {}
        for pat, w in c['nodes'].items():
            hit = [n for n in names if (n.startswith(pat[:-1]) if pat.endswith('*') else n == pat)]
            assert hit, (slug, c['id'], pat)
            for n in hit:
                assert n not in seen, (slug, n); seen.add(n)
                if w[0] == 'r':
                    x, z = cen[n][0] - ox, cen[n][2] - oz; r = math.hypot(x, z) or 1
                    v = (x / r * w[1], w[2], z / r * w[1])
                else: v = w
                nodes[n] = [round(a * k, 4) + 0 for a in v]
        for i in range(3): assert len(c['desc'][i]) > 90, (slug, c['id'])
        parts.append({'id': c['id'], 'nodes': nodes, 'name': dict(zip(('tr', 'en', 'ru'), c['name'])), 'desc': dict(zip(('tr', 'en', 'ru'), c['desc']))})
    # every mesh belongs to exactly one card
    def owned(n):
        while n:
            if n in seen: return True
            n = info['parents'].get(n)
    miss = [n for n in info['meshes'] if not owned(n)]
    assert not miss, (slug, 'no card for', miss)
    t = m['title']; d = {'title': {'tr': t[0] + ' — parçalar', 'en': t[1] + ' — parts', 'ru': t[2] + ' — детали'}, 'orbit': m['orbit'], 'parts': parts}
    json.dump(d, open(f'{ROOT}/assets/models/details/{slug}.json', 'w'), ensure_ascii=False, indent=1)
    total += len(parts); b = info['bounds']
    print(f"{slug:10} cards {len(parts):2}  nodes {len(seen):2}  {os.path.getsize(out)//1024} KB  scale {k:.3f}  {[round(x,2) for x in b['min']]} {[round(x,2) for x in b['max']]}")
os.remove(tool); print('cards', total)
