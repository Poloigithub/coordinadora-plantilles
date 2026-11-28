"""Ajuda per a les proves: bolca imatges a RGBA cru perquè Node les puga llegir sense descodificador PNG.

  entrada <foto> <eixida.rgba>   fa el mateix retall i redimensionat que riso.py (línies 11-14)
  cru     <png>  <eixida.rgba>   bolca un PNG tal qual (p. ex. el -tinta.png de riso.py)

Imprimeix «ample alt» per stdout.
"""
import sys
from PIL import Image

mode, src, out = sys.argv[1], sys.argv[2], sys.argv[3]
im = Image.open(src).convert('RGBA')
if mode == 'entrada':
    im = im.crop(im.getchannel('A').getbbox())
    W = 1100
    im = im.resize((W, round(im.height * W / im.width)), Image.LANCZOS)
with open(out, 'wb') as f:
    f.write(im.tobytes())
print(im.width, im.height)
