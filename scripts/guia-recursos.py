"""Recursos de la web de la guia (guia.html):
- public/logos/logotips-coordinadora-llibertaria.zip: tots els SVG oficials + un LLEGIU-ME
- public/galeria/silueta/bandada.png: la bandada en silueta (tinta plana, tancament de 3 px),
  com demana la guia per a bandades; tinta blava sobre transparent (la web la recoloreja amb màscares)
"""
import os, zipfile
import numpy as np
from PIL import Image, ImageFilter

os.makedirs('public/galeria/silueta', exist_ok=True)
logos = sorted(f for f in os.listdir('public/logos') if f.endswith('.svg'))
llegiu = """LOGOTIPS · COORDINADORA LLIBERTÀRIA DE CASTELLÓ (guia d'estil v2)

D · logotip principal (logo-principal-*): capçalera de cartell, pancarta, post. Mínim 50 mm (190 px).
B · variant horitzontal (logo-horitzontal-*): peu de cartell, web, document. Mínim 70 mm.
G · icona (icona-*): perfil de xarxes, favicon, segell. Per davall de 50 mm.

«-sobre-roig/-blau/-blanc»: amb el fons inclòs. «-blau/-crema/-blanc/-negre»: només la tinta, fons transparent.
L'àrea de respecte (l'alçada de la «C») ja és dins del viewBox: no hi poseu res.
Tipografia: Archivo (OFL), 900 · 800 · 600. Colors: roig #E63A2E, blau marí #1D1E5E, crema #F1ECE2, blanc #FFFFFF.
"""
with zipfile.ZipFile('public/logos/logotips-coordinadora-llibertaria.zip', 'w', zipfile.ZIP_DEFLATED) as z:
    for f in logos:
        z.write(f'public/logos/{f}', f'logotips-coordinadora-llibertaria/{f}')
    z.writestr('logotips-coordinadora-llibertaria/LLEGIU-ME.txt', llegiu)
print('zip', len(logos), 'svg')

g = np.asarray(Image.open('public/galeria/bandada.jpg').convert('L'), float) / 255
tinta = Image.fromarray(((g < 0.5) * 255).astype(np.uint8))
tinta = tinta.filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.MinFilter(3))  # tancament de 3 px
alfa = tinta.resize((tinta.width * 2, tinta.height * 2), Image.LANCZOS)
capa = Image.new('RGBA', alfa.size, (0x1D, 0x1E, 0x5E, 0))
capa.putalpha(alfa)
capa.save('public/galeria/silueta/bandada.png', optimize=True)
print('silueta', capa.size)
