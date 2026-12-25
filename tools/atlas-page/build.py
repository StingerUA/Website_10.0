"""Builds the Space Atlas in four languages: /atlas.html, /eng/atlas.html, /rus/atlas.html, /ar/atlas.html.
data.json holds the structure and the Turkish texts, i18n/<lang>.json the interface and the other languages. After an edit run:
     python3 tools/atlas-page/build.py
Pictures are /assets/images/atlas/<pic or id>.webp, styles /assets/css/atlas-worlds.css, script /assets/js/atlas-worlds.js."""
import json
from html import escape
from pathlib import Path
from PIL import Image

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
D = json.loads((HERE / 'data.json').read_text(encoding='utf-8'))
T = {l: json.loads((HERE / f'i18n/{l}.json').read_text(encoding='utf-8')) for l in ('tr', 'en', 'ru', 'ar')}
V = '20261225b'
SITE = 'https://albaspace.com.tr'
# folder of the page and of the object pages; Arabic has no object pages of its own (except the ISS) and opens the English ones
LANGS = {
    'tr': dict(out='', objects='', orbital='/tr/orbital-atlas.html', font='unbounded-tr-base'),
    'en': dict(out='/eng', objects='/eng', orbital='/eng/orbital-atlas.html', font='unbounded-tr-base'),
    'ru': dict(out='/rus', objects='/rus', orbital='/orbital-atlas.html', font='unbounded-cyrillic'),
    'ar': dict(out='/ar', objects='/eng', orbital='/ar/orbital-atlas.html', font='cairo-arabic', own={'iss': '/ar/iss/'}),
}
# pictures the shopping cart shows (unchanged from the previous atlas)
CART_PIC = {'imece': 'Imece2', 'hubble': 'hubble1'}
CART_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 7h12l1 13H5L6 7Z"/><path d="M9 9V6a3 3 0 0 1 6 0v3"/></svg>'
STAR_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 2.6 2.9 6 6.5.9-4.7 4.6 1.1 6.5-5.8-3.1-5.8 3.1 1.1-6.5L2.6 9.5l6.5-.9z"/></svg>'

def pic(name, alt, lazy=True, cls=''):
    w, h = Image.open(ROOT / f'assets/images/atlas/{name}.webp').size
    return (f'<img{f" class={chr(34)}{cls}{chr(34)}" if cls else ""} src="/assets/images/atlas/{name}.webp?v={V}" alt="{escape(alt)}" width="{w}" height="{h}"'
            f'{" loading=" + chr(34) + "lazy" + chr(34) if lazy else ""} decoding="async">')

def plural(lang, n, forms):
    """forms: one string, [one, many], Russian [one, few, many] or Arabic [3-10, 11+]."""
    if isinstance(forms, str): return forms
    if lang == 'en': return forms[n != 1]
    if lang == 'ar': return forms[not 3 <= n % 100 <= 10]
    if n % 10 == 1 and n % 100 != 11: return forms[0]
    return forms[1] if n % 10 in (2, 3, 4) and n % 100 not in (12, 13, 14) else forms[2]

def worlds(lang):
    """data.json with the texts of one language."""
    if lang == 'tr': return D['worlds'], D['bands']
    t, out = T[lang], []
    for w in D['worlds']:
        tw = t['worlds'][w['id']]
        groups = []
        for n, g in enumerate(w['groups']):
            g = dict(g, items=[dict({k: v for k, v in o.items() if k not in ('full', 'alt')}, latin=o['name'], group_keys=tw.get('keys', ''), **t['items'][o['id']]) for o in g['items']])
            if 'title' in g: g['title'] = tw['groups'][n]
            groups.append(g)
        out.append(dict(w, **{k: v for k, v in tw.items() if k not in ('groups', 'keys')}, groups=groups))
    return out, t['bands']

def item(lang, o, kind, bands):
    ui, L, oid = T[lang]['ui'], LANGS[lang], o['id']
    href = L.get('own', {}).get(oid) or L['objects'] + (o.get('href') or f'/atlas/atlas-{oid}/')
    assert (ROOT / href.strip('/') / 'index.html').exists(), href
    full = o.get('full', o['name'])
    year = f'<span class="aw-year">{o["year"]}</span>' if 'year' in o else ''
    band = f'<span class="aw-band aw-band--{o["band"]}">{bands[o["band"]]}</span>' if 'band' in o else ''
    free = f'<span class="aw-free">{ui["free"]}</span>' if o.get('free') else ''
    sub = f'<span class="aw-full">{escape(o["full"])}</span>' if 'full' in o and kind != 'scopes' else ''
    style = f' style="--size:{o["size"]}"' if 'size' in o else ''
    # other languages can also be searched by the English and the Turkish name
    names = [o['name'], full] + ([T['en']['items'][oid]['name'], o['latin'], o.get('keys', ''), o['group_keys']] if lang != 'tr' else [])
    search = ' '.join(x for x in dict.fromkeys(names + [str(o.get('year', '')), bands.get(o.get('band'), '')]) if x) if lang != 'tr' else \
        ' '.join([o['name'], full, str(o.get('year', '')), bands.get(o.get('band'), '')]).strip()
    paid = not o.get('free') and oid not in ('albamen', 'neil-armstrong')
    cart = ''
    if paid:
        cname = 'Atlas ' + ' '.join(p[:1].upper() + p[1:] for p in oid.split('-'))
        cart = (f'<button type="button" class="aw-cart" data-id="atlas-{oid}" data-name="{escape(cname)}" data-img="/assets/models-pictures/{CART_PIC.get(oid, oid)}.webp" data-price="50"'
                f' title="{ui["cartTitle"]}" aria-label="{escape(ui["cartLabel"].format(name=o["name"]))}">{CART_SVG}</button>')
    return (f'            <li class="aw-item" data-id="{oid}"{" data-free" if o.get("free") else ""} data-search="{escape(search)}"{style}>\n'
            f'              <a class="aw-link" href="{href}"><span class="aw-pic">{pic(o.get("pic", oid), o.get("alt", full))}</span>'
            f'<span class="aw-text">{band}<span class="aw-name">{escape(o["name"])}{year}</span>{sub}<span class="aw-fact">{escape(o["fact"])}</span>{free}</span></a>{cart}\n'
            f'            </li>')

def count(w): return sum(len(g['items']) for g in w['groups'])

def build(lang):
    L, ui = LANGS[lang], T[lang]['ui']
    W, bands = worlds(lang)
    total = sum(count(w) for w in W)
    anchor = lambda w: w.get('anchor', w['id'])
    stops = '\n'.join(
        f'          <a class="aw-stop aw-stop--{i + 1}" href="#{anchor(w)}">{pic(w["icon"], "", lazy=False)}<span class="aw-stop-text"><b>{escape(w["short"])}</b><small>{count(w)} {plural(lang, count(w), w["count"])}</small></span></a>'
        for i, w in enumerate(W))
    tabs = '\n'.join(
        f'        <a class="aw-tab" href="#{anchor(w)}">{pic(w["icon"], "", lazy=False)}<span>{escape(w["short"])}</span></a>' for w in W)
    sections = []
    for w in W:
        a = anchor(w)
        out = [f'    <section class="aw-world aw-world--{w["id"]}" id="{a}" data-reveal-skip="true" aria-labelledby="{a}-h">',
               '      <div class="aw-wrap">',
               f'        <h2 id="{a}-h">{escape(w["title"])}</h2>',
               f'        <p class="aw-intro">{escape(w["intro"])}</p>']
        if w['id'] == 'teleskoplar':
            out.append('        <div class="aw-spectrum" aria-hidden="true"><i></i>' + ''.join(f'<span>{b}</span>' for b in bands.values()) + '</div>')
        out.append('      </div>')
        for g in w['groups']:
            out.append(f'      <div class="aw-group aw-group--{g["kind"]}">')
            if 'title' in g: out.append(f'        <h3 class="aw-wrap">{escape(g["title"])}</h3>')
            out.append(f'        <div class="aw-scroll"><ul class="aw-list" data-count="{len(g["items"])}">')
            out += [item(lang, o, g['kind'], bands) for o in g['items']]
            out.append('        </ul></div>\n      </div>')
        out.append('    </section>')
        sections.append('\n'.join(out))

    page = (HERE / 'template.html').read_text(encoding='utf-8')
    amount = f'{total} {plural(lang, total, ui["total"])}' if 'total' in ui else str(total)
    fill = {'V': V, 'LANG': lang, 'DIR': ' dir="rtl"' if lang == 'ar' else '', 'BASE': L['objects'], 'ORBITAL': L['orbital'], 'FONT': L['font'],
            'EXTRA_CSS': '  <link rel="stylesheet" href="/assets/css/rtl.css">\n' if lang == 'ar' else '',
            'ALTERNATE': '\n'.join(f'  <link rel="alternate" hreflang="{l}" href="{SITE}{x["out"]}/atlas.html">' for l, x in LANGS.items()),
            'STOPS': stops, 'TABS': tabs, 'SECTIONS': '\n\n'.join(sections), 'TOTAL': str(total), 'STAR': STAR_SVG,
            'ALBAMEN': pic('albamen', W[0]['groups'][0]['items'][0]['name'], lazy=False, cls='aw-guide')}
    for k, v in ui.items():
        if k in ('lead',): v = v.replace('{n}', amount)
        elif k == 'desc': v = v.replace('{n}', str(total))
        if isinstance(v, str): fill['t.' + k] = v.replace('"', '&quot;')
    for k, v in fill.items(): page = page.replace('{{' + k + '}}', v)
    assert '{{' not in page, page[page.index('{{'):][:60]
    (ROOT / (L['out'].strip('/') or '.') / 'atlas.html').write_text(page, encoding='utf-8')
    print(f'{L["out"]}/atlas.html:', total, 'objects')

for lang in LANGS: build(lang)
