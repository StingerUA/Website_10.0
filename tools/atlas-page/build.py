"""Builds /atlas.html from data.json. Edit data.json (add an object, change a fact), then run:
     python3 tools/atlas-page/build.py
Pictures are /assets/images/atlas/<pic or id>.webp, styles /assets/css/atlas-worlds.css, script /assets/js/atlas-worlds.js."""
import json
from html import escape
from pathlib import Path
from PIL import Image

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
D = json.loads((HERE / 'data.json').read_text(encoding='utf-8'))
V = '20261224'
# pictures the shopping cart shows (unchanged from the previous atlas)
CART_PIC = {'imece': 'Imece2', 'hubble': 'hubble1'}
CART_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 7h12l1 13H5L6 7Z"/><path d="M9 9V6a3 3 0 0 1 6 0v3"/></svg>'
STAR_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 2.6 2.9 6 6.5.9-4.7 4.6 1.1 6.5-5.8-3.1-5.8 3.1 1.1-6.5L2.6 9.5l6.5-.9z"/></svg>'

def pic(name, alt, lazy=True, cls=''):
    w, h = Image.open(ROOT / f'assets/images/atlas/{name}.webp').size
    return (f'<img{f" class={chr(34)}{cls}{chr(34)}" if cls else ""} src="/assets/images/atlas/{name}.webp?v={V}" alt="{escape(alt)}" width="{w}" height="{h}"'
            f'{" loading=" + chr(34) + "lazy" + chr(34) if lazy else ""} decoding="async">')

def item(o, kind, bands):
    oid = o['id']
    href = o.get('href') or f'/atlas/atlas-{oid}/'
    full = o.get('full', o['name'])
    year = f'<span class="aw-year">{o["year"]}</span>' if 'year' in o else ''
    band = f'<span class="aw-band aw-band--{o["band"]}">{bands[o["band"]]}</span>' if 'band' in o else ''
    free = '<span class="aw-free">Ücretsiz</span>' if o.get('free') else ''
    sub = f'<span class="aw-full">{escape(o["full"])}</span>' if 'full' in o and kind != 'scopes' else ''
    style = f' style="--size:{o["size"]}"' if 'size' in o else ''
    search = ' '.join([o['name'], full, str(o.get('year', '')), bands.get(o.get('band'), '')]).strip()
    paid = not o.get('free') and oid not in ('albamen', 'neil-armstrong')
    cart = ''
    if paid:
        cname = 'Atlas ' + ' '.join(p[:1].upper() + p[1:] for p in oid.split('-'))
        cart = (f'<button type="button" class="aw-cart" data-id="atlas-{oid}" data-name="{escape(cname)}" data-img="/assets/models-pictures/{CART_PIC.get(oid, oid)}.webp" data-price="50"'
                f' title="Sepete ekle" aria-label="{escape(o["name"])}: sepete ekle">{CART_SVG}</button>')
    return (f'            <li class="aw-item" data-id="{oid}"{" data-free" if o.get("free") else ""} data-search="{escape(search)}"{style}>\n'
            f'              <a class="aw-link" href="{href}"><span class="aw-pic">{pic(o.get("pic", oid), o.get("alt", full))}</span>'
            f'<span class="aw-text">{band}<span class="aw-name">{escape(o["name"])}{year}</span>{sub}<span class="aw-fact">{escape(o["fact"])}</span>{free}</span></a>{cart}\n'
            f'            </li>')

def count(w): return sum(len(g['items']) for g in w['groups'])
total = sum(count(w) for w in D['worlds'])

stops = '\n'.join(
    f'          <a class="aw-stop aw-stop--{i + 1}" href="#{w["id"]}">{pic(w["icon"], "", lazy=False)}<span class="aw-stop-text"><b>{escape(w["short"])}</b><small>{count(w)} {w["count"]}</small></span></a>'
    for i, w in enumerate(D['worlds']))
tabs = '\n'.join(
    f'        <a class="aw-tab" href="#{w["id"]}">{pic(w["icon"], "", lazy=False)}<span>{escape(w["short"])}</span></a>' for w in D['worlds'])

sections = []
for w in D['worlds']:
    out = [f'    <section class="aw-world aw-world--{w["id"]}" id="{w["id"]}" data-reveal-skip="true" aria-labelledby="{w["id"]}-h">',
           '      <div class="aw-wrap">',
           f'        <h2 id="{w["id"]}-h">{escape(w["title"])}</h2>',
           f'        <p class="aw-intro">{escape(w["intro"])}</p>']
    if w['id'] == 'teleskoplar':
        out.append('        <div class="aw-spectrum" aria-hidden="true"><i></i>' + ''.join(f'<span>{b}</span>' for b in D['bands'].values()) + '</div>')
    out.append('      </div>')
    for g in w['groups']:
        out.append(f'      <div class="aw-group aw-group--{g["kind"]}">')
        if 'title' in g: out.append(f'        <h3 class="aw-wrap">{escape(g["title"])}</h3>')
        out.append(f'        <div class="aw-scroll"><ul class="aw-list" data-count="{len(g["items"])}">')
        out += [item(o, g['kind'], D['bands']) for o in g['items']]
        out.append('        </ul></div>\n      </div>')
    out.append('    </section>')
    sections.append('\n'.join(out))

page = (HERE / 'template.html').read_text(encoding='utf-8')
for k, v in {'V': V, 'STOPS': stops, 'TABS': tabs, 'SECTIONS': '\n\n'.join(sections), 'TOTAL': str(total), 'STAR': STAR_SVG,
             'ALBAMEN': pic('albamen', 'Albamen', lazy=False, cls='aw-guide')}.items():
    page = page.replace('{{' + k + '}}', v)
(ROOT / 'atlas.html').write_text(page, encoding='utf-8')
print('atlas.html:', total, 'objects')
