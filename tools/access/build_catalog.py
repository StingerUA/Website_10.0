#!/usr/bin/env python3
"""Catalogue of everything the site can lock: model pages, games, apps and book versions.

Models come from the Space Atlas data (tools/atlas-page), the rest from the lists below.
Output: cloudflare-worker/access-catalog.js  (the API Worker and the admin section read it).
Run:    python3 tools/access/build_catalog.py

`mode` is only the starting value; the administrator changes it on /admin/ (table access_items):
  open  - for everybody, login - for signed-in visitors, grant - only for accounts that were given access.
"""
import json, re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
ATLAS = ROOT / 'tools/atlas-page'
data = json.loads((ATLAS / 'data.json').read_text('utf8'))
names = {l: json.loads((ATLAS / f'i18n/{l}.json').read_text('utf8'))['items'] for l in ('en', 'ru')}
FOLDER = {'tr': '', 'en': '/eng', 'ru': '/rus'}
NO_LOCK = {'albamen', 'neil-armstrong'}            # not for sale: always open, no 3D placeholder on the page
QR_PAGE = {'voyager1': 'voyager-1', 'voyager2': 'voyager-2'}


def model_file(oid):
    """The same file the book's QR page shows (its address never changes)."""
    page = ROOT / QR_PAGE.get(oid, oid) / 'index.html'
    if page.exists():
        m = re.search(r'/assets/models/([\w.-]+\.glb)', page.read_text('utf8'))
        if m and 'zaglushka' not in m[1] and (ROOT / 'assets/models' / m[1]).exists():
            return '/assets/models/' + m[1]
    assert (ROOT / f'assets/models/{oid}.glb').exists(), oid
    return f'/assets/models/{oid}.glb'


def picture(oid):
    for p in (f'assets/models-pictures/{oid}.webp', f'assets/images/atlas/{oid}.webp', f'assets/models-pictures/{oid}.png'):
        if (ROOT / p).exists():
            return '/' + p
    return '/assets/icons/AlbaLogo.png'


items = []
for w in data['worlds']:
    for g in w['groups']:
        for o in g['items']:
            oid = o['id']
            if oid in NO_LOCK:
                continue
            code = 'atlas-' + oid
            url = {l: f'{b}/atlas/{code}/' for l, b in FOLDER.items()}
            for u in url.values():
                assert (ROOT / u.strip('/') / 'index.html').exists(), u
            items.append(dict(code=code, kind='model', group=w['id'], mode='open' if o.get('free') else 'grant',
                              title={'tr': o['name'], 'en': names['en'][oid]['name'], 'ru': names['ru'][oid]['name']},
                              url=url, img=picture(oid), model=model_file(oid)))
items.append(dict(code='atlas-toyota', kind='model', group='diger', mode='open',
                  title={'tr': 'Toyota C-HR', 'en': 'Toyota C-HR', 'ru': 'Toyota C-HR'},
                  url={'tr': '/toyota/', 'en': '/eng/atlas/toyota/', 'ru': '/rus/atlas/atlas-toyota/'}, img=picture('toyota'), model='/assets/models/toyota.glb'))

BOOK = {'tr': 'Albamen ve Lara Uzayda', 'en': 'Albaman and Lara in Space', 'ru': 'Альбамэн и Лара в космосе'}
LANG = {'tr': {'tr': 'Türkçe', 'en': 'Turkish', 'ru': 'турецкий'}, 'en': {'tr': 'İngilizce', 'en': 'English', 'ru': 'английский'},
        'ru': {'tr': 'Rusça', 'en': 'Russian', 'ru': 'русский'}}
for l, url in (('tr', '/tr/book-albamen/'), ('en', '/en/book-albamen/'), ('ru', '/ru/book-albamen/')):
    assert (ROOT / url.strip('/') / 'index.html').exists(), url
    items.append(dict(code='book-' + l, kind='book', mode='grant', title={k: f'{BOOK[k]} ({LANG[l][k]})' for k in BOOK},
                      url={k: url for k in BOOK}, img='/assets/images/albamenvelara-jpg.webp'))

def same(u): return {'tr': u, 'en': u, 'ru': u}
def tri(t, e, r): return {'tr': t, 'en': e, 'ru': r}
# For games `mode` is about the part after the free beginning.
GAMES = [
    ('game-cosmos', 'game', 'login', tri('Albamen Cosmos', 'Albaman Cosmos', 'Альбамэн Cosmos'), tri('/games/albamen-cosmos/tr/', '/games/albamen-cosmos/en/', '/games/albamen-cosmos/ru/')),
    ('game-monster-puzzle', 'game', 'login', same('Monster Puzzle 3D'), same('/games/monster-puzzle/index.html')),
    ('game-moon', 'game', 'login', tri("Ay'da Meditasyon VR", 'Moon Meditation VR', 'Медитация на Луне VR'), same('/games/moon-meditation/')),
    ('game-orbi', 'game', 'login', same('ORBI AR'), same('/games/hide-and-seek/tr/')),
    ('game-academy', 'game', 'login', same('ALBA Space Academy'), tri('/game/AlbaSpace/tr/index.html', '/game/AlbaSpace/en/index.html', '/game/AlbaSpace/ru/index.html')),
    ('game-labirint', 'game', 'login', tri('AR Labirent', 'AR Maze', 'AR-лабиринт'), tri('/games/labirint/tr/game.html', '/games/labirint/en/game.html', '/games/labirint/ru/game.html')),
    ('app-restaurant', 'app', 'login', tri('AR Restoran Menüsü', 'AR Restaurant Menu', 'AR-меню ресторана'), tri('/ar-restaurant/', '/ar-restaurant/?lang=en', '/rus/ar-restaurant/')),
    ('app-face-tryon', 'app', 'login', tri('AR Yüz Denemesi', 'AR Face Try-On', 'AR-примерка очков и кепок'), tri('/ar-shop-demo/', '/eng/games/ar-try-on/', '/rus/games/ar-try-on/')),
    ('app-ring-tryon', 'app', 'login', tri('AR Yüzük Denemesi', 'AR Ring Try-On', 'AR-примерка колец'), tri('/games/ring-try-on/tr/', '/eng/games/ring-try-on/', '/rus/games/ring-try-on/')),
    ('app-robot-dog', 'app', 'grant', tri('Robot Köpek Kontrolü', 'Robot Dog Control', 'Управление роботом-собакой'), tri('/apps/robot-dog/', '/apps/robot-dog/?lang=en', '/apps/robot-dog/?lang=ru')),
]
for code, kind, mode, title, url in GAMES:
    items.append(dict(code=code, kind=kind, mode=mode, title=title, url=url, img=''))

assert len({i['code'] for i in items}) == len(items)
out = ROOT / 'cloudflare-worker/access-catalog.js'
out.write_text('// Generated by tools/access/build_catalog.py - do not edit by hand.\nexport const CATALOG = [\n'
               + ',\n'.join('  ' + json.dumps(i, ensure_ascii=False) for i in items) + '\n];\n', 'utf8')
print(len(items), 'items ->', out.relative_to(ROOT))
for k in ('model', 'book', 'game', 'app'):
    print(' ', k, sum(i['kind'] == k for i in items))
for i in items:
    for u in i['url'].values():
        p = ROOT / u.split('?')[0].strip('/')
        if not (p.exists()):
            print('  page is missing:', i['code'], u)
