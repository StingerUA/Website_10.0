"""Draws the sunlit-side textures of the station's solar arrays: dark blue cells with thin copper / silver lines.
  legacy-cells.png  one blanket bay (top half) and the end bay with its gold strip (bottom half)
  irosa-cells.png   the roll-out blanket, same colour family, slightly deeper
Usage: python3 make_solar_cells.py <folder>"""
import sys
from pathlib import Path
import numpy as np
from PIL import Image

out = Path(sys.argv[1])
rng = np.random.default_rng(7)

def save(img, name):
    Image.fromarray(np.clip(img, 0, 255).astype(np.uint8)).quantize(96).save(out / name)

# legacy wing: 5 panels across, 3 x 8 cells in each
W, H = 1024, 256
img = np.zeros((H, W, 3), np.float32); img[:] = (23, 34, 78)
def bay(y0, y1):
    edge = 26
    pw = (W - 2 * edge) / 5
    for p in range(5):
        for r in range(3):
            for c in range(8):
                xa, xb = int(edge + pw * (p + c / 8)), int(edge + pw * (p + (c + 1) / 8))
                ya, yb = int(y0 + (y1 - y0) * r / 3), int(y0 + (y1 - y0) * (r + 1) / 3)
                img[ya:yb, xa:xb] += rng.normal(0, 3) * np.array([.8, 1, 1.5])
                img[ya:yb, xa:xa + 1] = (42, 54, 100)
            img[ya:ya + 2, int(edge + pw * p):int(edge + pw * (p + 1))] = (48, 58, 100)
    for p in range(6):
        x = int(edge + pw * p); img[y0:y1, x - 2:x + 2] = (122, 92, 64)
    img[y0:y1, :edge - 2] = (132, 98, 62); img[y0:y1, W - edge + 2:] = (132, 98, 62)
    img[y0:y0 + 3] = (96, 78, 70)
bay(0, 125); bay(126, H)
img[212:246, 28:W - 28] = (168, 134, 66); img[246:] = (70, 52, 44)
save(img, 'legacy-cells.png')

# iROSA
W, H, COLS, ROWS = 512, 1024, 8, 40
img = np.zeros((H, W, 3), np.float32); img[:] = (18, 27, 68)
for r in range(ROWS):
    for c in range(COLS):
        img[r * H // ROWS:(r + 1) * H // ROWS, c * W // COLS:(c + 1) * W // COLS] += rng.normal(0, 2.4) * np.array([.8, 1, 1.5])
for r in range(ROWS + 1):
    y = min(H - 1, r * H // ROWS); img[max(0, y - 1):y + 1] = (46, 55, 98)
for c in range(COLS + 1):
    x = min(W - 1, c * W // COLS); img[:, max(0, x - 1):x + 2] = (98, 104, 134)
save(img, 'irosa-cells.png')
