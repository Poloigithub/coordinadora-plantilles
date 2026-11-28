"""Coloms de la web de la guia ja pintats en cada tinta (public/galeria/web/):
imatges normals, sense dependre de màscares CSS (que alguns navegadors o configuracions no pinten)."""
import os
from PIL import Image

BLAU, CREMA, ROIG = (0x1D, 0x1E, 0x5E), (0xF1, 0xEC, 0xE2), (0xE6, 0x3A, 0x2E)
os.makedirs('public/galeria/web', exist_ok=True)
FEINA = [
    ('galeria/silueta/bandada.png', 'bandada-blau', BLAU),
    ('galeria/silueta/bandada.png', 'bandada-crema', CREMA),
    ('galeria/riso/colom-volant.png', 'colom-volant-blau', BLAU),
    ('galeria/riso/colom-volant.png', 'colom-volant-roig', ROIG),
    ('galeria/riso/colom-posat.png', 'colom-posat-blau', BLAU),
    ('galeria/riso/coloms-neu.png', 'coloms-neu-blau', BLAU),
    ('galeria/riso/colom-cable.png', 'colom-cable-blau', BLAU),
]
for src, nom, color in FEINA:
    a = Image.open(f'public/{src}').convert('RGBA').getchannel('A')
    im = Image.new('RGBA', a.size, color + (0,))
    im.putalpha(a)
    im.save(f'public/galeria/web/{nom}.png', optimize=True)
    print(nom, im.size)
