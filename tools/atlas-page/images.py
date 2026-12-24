"""Exports the transparent atlas pictures. Usage: python3 images.py <folder with cut-out PNGs> (writes assets/images/atlas)."""
import sys
from pathlib import Path
from PIL import Image
src, out = Path(sys.argv[1]), Path(__file__).resolve().parents[2] / 'assets/images/atlas'
out.mkdir(parents=True, exist_ok=True); total = 0
for f in sorted(src.glob('*.png')):
    im = Image.open(f).convert('RGBA'); im.thumbnail((560, 560) if f.stem != 'albamen' else (620, 620), Image.LANCZOS)
    im.save(out / f'{f.stem}.webp', quality=82, alpha_quality=88, method=6); total += (out / f'{f.stem}.webp').stat().st_size
print(len(list(out.glob('*.webp'))), 'pictures', total // 1024, 'KB')
