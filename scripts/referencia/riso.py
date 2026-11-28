"""Riso duotone halftone: recorte (PNG con alfa) -> tinta azul sobre rojo."""
import sys
import numpy as np
from PIL import Image, ImageFilter, ImageOps

src, out = sys.argv[1], sys.argv[2]
cell = float(sys.argv[3]) if len(sys.argv) > 3 else 6.0      # tamaño de la trama en px
INK = np.array([0x1D, 0x1E, 0x5E], float)
GROUND = np.array([0xE6, 0x3A, 0x2E], float)

im = Image.open(src).convert('RGBA')
im = im.crop(im.getchannel('A').getbbox())
W = 1100
im = im.resize((W, round(im.height * W / im.width)), Image.LANCZOS)
alpha = np.asarray(im.getchannel('A'), float) / 255

# 1. luminancia con contraste local y niveles automáticos
g = ImageOps.grayscale(im.convert('RGB'))
g = ImageOps.equalize(g).filter(ImageFilter.UnsharpMask(radius=4, percent=120, threshold=2))
lum = np.asarray(g, float) / 255
lo, hi = np.percentile(lum[alpha > .5], [3, 97])
lum = np.clip((lum - lo) / (hi - lo), 0, 1) ** 1.15
dark = 1 - lum

# 2. grano de riso
rng = np.random.default_rng(7)
dark = np.clip(dark + rng.normal(0, 0.06, dark.shape), 0, 1)

# 3. trama de puntos a 45°
h, w = dark.shape
y, x = np.mgrid[0:h, 0:w].astype(float)
a = np.deg2rad(45)
u = (x * np.cos(a) + y * np.sin(a)) / cell
v = (-x * np.sin(a) + y * np.cos(a)) / cell
spot = 0.5 - 0.25 * (np.cos(2 * np.pi * u) + np.cos(2 * np.pi * v))
ink = (dark > spot).astype(float)

# 4. borde del recorte un poco "comido", como tinta que no cubre bien
edge = np.asarray(Image.fromarray((alpha * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.2)), float) / 255
mask = (edge + rng.normal(0, 0.08, edge.shape)) > 0.5
ink *= mask

# 5. componer sobre el rojo, con un fondo de margen
pad = 60
H2, W2 = h + 2 * pad, w + 2 * pad
canvas = np.ones((H2, W2, 3)) * GROUND
region = canvas[pad:pad + h, pad:pad + w]
region[:] = region * (1 - ink[..., None]) + INK * ink[..., None]
Image.fromarray(canvas.astype(np.uint8)).save(out)
# también en PNG transparente para el editor
rgba = np.zeros((h, w, 4), np.uint8)
rgba[..., :3] = INK.astype(np.uint8)
rgba[..., 3] = (ink * 255).astype(np.uint8)
Image.fromarray(rgba).save(out.replace('.png', '-tinta.png'))
