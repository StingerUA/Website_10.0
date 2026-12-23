#!/usr/bin/env python3
"""Makes light WebP copies of the site's pictures and points the pages at them.

    python3 tools/optimize_images.py

Safe to run again after adding new pictures: only new or changed ones are converted.
Originals stay in place (social previews, saved carts and old links still use them).
Needs Pillow:  pip install Pillow
"""
import io, os, re, subprocess, urllib.parse
from concurrent.futures import ProcessPoolExecutor
from PIL import Image, ImageCms, ImageOps

Image.MAX_IMAGE_PIXELS = None
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(ROOT)

# Pages and scripts that need the original files (3D textures, AR targets, build tools, wallet passes)
SKIP_SOURCES = ('docs/', 'scripts/', 'eng/scripts/', 'tools/', 'cloudflare-worker/', 'cloudflare-site/', 'vr-spike/',
                'vemdor/', 'olympus-climb/', 'scanner/', 'assets/models/', 'assets/vendor/', 'assets/js/tryon/',
                'business/', 'ar-shop-demo/', 'ar-restaurant/', 'rus/ar-restaurant/', 'games/monster-puzzle/',
                'node_modules/', 'eng/.trash/', 'manifest.json', 'package')
SKIP_IMAGES = ('assets/models/', 'assets/vendor/', 'eng/.trash/', 'favicon')
QUALITY = 84


def max_side(p):
    if p.startswith('assets/icons/'): return 192
    if os.path.basename(p).lower() == 'albalogo.png': return 384
    if 'albamenai' in p: return 640
    if '/authors/' in p or '/team-' in p: return 900
    if p.startswith('assets/models-pictures/'): return 1000
    if p.startswith('games/'): return 1280
    if 'orbital-atlas/' in p: return 2560
    return 1600


def tracked():
    out = subprocess.run(['git', 'ls-files', '-z', '--cached', '--others', '--exclude-standard'],
                         capture_output=True, text=True).stdout
    return [f for f in out.split('\0') if f and os.path.isfile(f)]


def to_srgb(im):
    im = ImageOps.exif_transpose(im)
    icc = im.info.get('icc_profile')
    alpha = im.mode in ('RGBA', 'LA', 'PA') or 'transparency' in im.info
    im = im.convert('RGBA' if alpha else 'RGB')
    if icc:
        try:
            src = ImageCms.ImageCmsProfile(io.BytesIO(icc))
            a = im.getchannel('A') if alpha else None
            im = ImageCms.profileToProfile(im.convert('RGB'), src, ImageCms.createProfile('sRGB'), outputMode='RGB')
            if a: im.putalpha(a)
        except Exception:
            pass
    return im


def convert(job):
    src, dst = job
    try:
        im = to_srgb(Image.open(src))
        side = max_side(src)
        if max(im.size) > side: im.thumbnail((side, side), Image.LANCZOS)
        buf = io.BytesIO()
        im.save(buf, 'WEBP', quality=QUALITY, method=5)
        if buf.tell() > os.path.getsize(src) * .85: return src, None   # already light
        with open(dst, 'wb') as f: f.write(buf.getvalue())
        return src, dst
    except Exception as e:
        print('skip', src, e)
        return src, None


REF = re.compile(r'''(?P<q>["'`(])(?P<u>[^"'`()<>\n]*?\.(?:png|jpe?g))(?=[?#"'`)])''', re.I)
# social previews, favicons and structured data keep the original format
KEEP = re.compile(r'<meta\b[^>]*>|<link\b(?![^>]*rel="?preload)[^>]*>|<script[^>]*application/ld\+json[^>]*>.*?</script>', re.I | re.S)


def resolve(u, f, files):
    u = urllib.parse.unquote(u.strip())
    if re.match(r'[a-z][a-z0-9+.-]*:|//', u, re.I): return None
    p = u.lstrip('/') if u.startswith('/') else os.path.normpath(os.path.join(os.path.dirname(f), u))
    return p if p in files and not p.startswith(SKIP_IMAGES) else None


def main():
    files = set(tracked())
    sources = [f for f in files if re.search(r'\.(html|css|js|mjs|json)$', f)
               and not f.startswith(SKIP_SOURCES) and '.min.' not in f and '/vendor/' not in f]
    text, used = {}, set()
    for f in sources:
        with open(f, encoding='utf-8', errors='surrogateescape', newline='') as h: s = h.read()
        text[f] = s
        for m in REF.finditer(s):
            p = resolve(m['u'], f, files)
            if p: used.add(p)
    target = {}
    for p in sorted(used):
        base, ext = os.path.splitext(p)
        twin = any(base + e in files and base + e != p for e in ('.png', '.jpg', '.jpeg', '.PNG', '.JPG'))
        d = base + ('-' + ext[1:].lower() if twin else '') + '.webp'
        target[p] = d
    jobs, ready = [], {}
    for p, d in target.items():
        if os.path.exists(d):
            # a WebP that was already there before (made by hand) is only reused when it is ours
            if os.path.getmtime(d) >= os.path.getmtime(p): ready[p] = d; continue
        jobs.append((p, d))
    with ProcessPoolExecutor() as ex:
        for p, d in ex.map(convert, jobs, chunksize=2):
            if d: ready[p] = d
    before = sum(os.path.getsize(p) for p in ready); after = sum(os.path.getsize(d) for d in ready.values())
    changed = 0
    for f, s in text.items():
        keep = [m.span() for m in KEEP.finditer(s)] if f.endswith('.html') else []

        def sub(m):
            if any(a <= m.start() < b for a, b in keep): return m[0]
            p = resolve(m['u'], f, files)
            if p not in ready: return m[0]
            old = os.path.basename(p); new = os.path.basename(ready[p]); u = m['u']
            if u.endswith(old): return m['q'] + u[:-len(old)] + new
            q = urllib.parse.quote(old)
            return m['q'] + u[:u.rfind('/') + 1] + urllib.parse.quote(new) if '%' in u and urllib.parse.unquote(u).endswith(old) else m[0]
        n = REF.sub(sub, s)
        if n != s:
            with open(f, 'w', encoding='utf-8', errors='surrogateescape', newline='') as h: h.write(n)
            changed += 1
    print(f'{len(ready)} pictures: {before/1e6:.1f} MB -> {after/1e6:.1f} MB, {changed} files updated')


if __name__ == '__main__':
    main()
