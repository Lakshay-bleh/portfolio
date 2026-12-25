"""Bake the site's original textures (wood, label atlas, floor light). Run by tools/build-assets.sh."""
import sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

out = Path(sys.argv[1]); out.mkdir(parents=True, exist_ok=True)
FONTS = Path(__file__).resolve().parent.parent / 'node_modules/@fontsource/jetbrains-mono/files'
mono = lambda s, w=700: ImageFont.truetype(str(FONTS / f'jetbrains-mono-latin-{w}-normal.woff'), s)
rng = np.random.default_rng(7)

def noise(size, cells_x, cells_y):
    small = Image.fromarray((rng.random((cells_y, cells_x)) * 255).astype(np.uint8))
    return np.asarray(small.resize((size, size), Image.BICUBIC), dtype=np.float32) / 255

# walnut: warped growth rings running vertically
n = 1024
x = np.linspace(0, 1, n)[None, :].repeat(n, 0)
warp = noise(n, 6, 3) * 0.22 + noise(n, 24, 6) * 0.04
rings = np.abs(np.sin((x + warp) * 42)) ** 0.35
fibre = noise(n, 512, 24) * 0.6 + noise(n, 256, 8) * 0.4
t = np.clip(rings * 0.55 + fibre * 0.55 + noise(n, 5, 5) * 0.25 - 0.2, 0, 1)[..., None]
dark, light = np.array([52, 27, 16]), np.array([132, 79, 44])
Image.fromarray((dark + (light - dark) * t).astype(np.uint8)).save(out / 'wood.png')

# label atlas, 1024 square
INK, CREAM, RED = (33, 28, 24), (240, 230, 208), (226, 71, 31)
atlas = Image.new('RGB', (1024, 1024), CREAM)
d = ImageDraw.Draw(atlas)
def text(xy, s, font, fill=INK):
    d.text(xy, s, font=font, fill=fill, anchor='mm')
LINES = ['ECHOSOUL', 'CHESS', 'VISION-T', 'FLASHCARDS', 'PHOENIX', 'ESCANOR', 'NEURONERP', 'ALAZIA', 'CLICKITES', 'SPECTRIV', 'HARKESW.', 'OPERATOR']
for i, name in enumerate(LINES):
    cx, cy = (i % 4) * 256, (i // 4) * 64
    d.rectangle([cx + 5, cy + 5, cx + 250, cy + 58], outline=INK, width=3)
    text((cx + 128, cy + 33), name, mono(34), RED if name == 'OPERATOR' else INK)
text((384, 232), 'THE · EXCHANGE', mono(66))
text((384, 272), 'L. JAIN — OPERATOR — NEW DELHI', mono(23, 400), RED)
# meter face
for i in range(11):
    a = np.radians(-145 + i * 11)
    cx, cy = 896, 372
    d.line([(cx + np.cos(a) * 128, cy + np.sin(a) * 128), (cx + np.cos(a) * (152 if i % 5 == 0 else 142), cy + np.sin(a) * (152 if i % 5 == 0 else 142))], fill=RED if i > 7 else INK, width=4)
text((896, 318), 'TRAFFIC', mono(26))
# dial face: the numbers sit under the finger holes
for i in range(10):
    a = np.radians(30 - i * 30)
    text((256 + np.cos(a) * 172, 640 - np.sin(a) * 172), str((i + 1) % 10), mono(46))
text((256, 640), 'DIAL', mono(30), RED)
# punch ticket
d.rectangle([520, 392, 1016, 632], outline=INK, width=4)
text((768, 424), 'CALL TICKET', mono(34), RED)
for r in range(5):
    for c in range(18):
        px, py = 544 + c * 26, 462 + r * 32
        if rng.random() < 0.3:
            d.rectangle([px, py, px + 12, py + 20], fill=INK)
        else:
            text((px + 6, py + 10), str(c % 10), mono(15, 400), (150, 135, 115))
atlas.save(out / 'labels.png')

# floor: late-afternoon light through window blinds, stored as shadow density
n = 512
yy, xx = np.mgrid[0:n, 0:n] / n
bars = (np.sin((xx * 0.6 + yy) * 34) > 0.15).astype(np.float32)
bars = np.asarray(Image.fromarray((bars * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(7)), dtype=np.float32) / 255
fade = np.clip(1 - np.hypot((xx - 0.5) * 2, (yy - 0.5) * 2), 0, 1) ** 1.4
contact = np.exp(-(((xx - 0.5) / 0.17) ** 2 + ((yy - 0.5) / 0.09) ** 2))
dens = np.clip(bars * fade * 0.45 + contact * 0.8, 0, 1)
Image.fromarray((dens * 255).astype(np.uint8)).convert('RGB').save(out / 'floor.png')
