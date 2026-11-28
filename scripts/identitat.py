"""Segona part de scripts/identitat.mjs: redueix la imatge per a compartir i munta el favicon.

- public/og-image.png     1200×630, a partir de captures/og-2x.png
- public/favicon.ico      16, 32 i 48 px, amb el símbol G (guia d'estil v2)
- public/favicon-32.png, public/apple-touch-icon.png (180), public/icona-192.png, public/icona-512.png
"""
import shutil
from PIL import Image

Image.open('captures/og-2x.png').convert('RGB').resize((1200, 630), Image.LANCZOS).save('public/og-image.png', optimize=True)
Image.open('captures/og-guia-2x.png').convert('RGB').resize((1200, 630), Image.LANCZOS).save('public/og-guia.png', optimize=True)

ico = [Image.open(f'captures/icona-g-{m}.png').convert('RGBA') for m in (16, 32, 48)]
ico[2].save('public/favicon.ico', sizes=[(16, 16), (32, 32), (48, 48)], append_images=ico[:2])
shutil.copy('captures/icona-g-32.png', 'public/favicon-32.png')
Image.open('captures/apple-touch-icon.png').convert('RGB').save('public/apple-touch-icon.png')
for f in ('icona-192.png', 'icona-512.png'):
    shutil.copy(f'captures/{f}', f'public/{f}')
print('fet')
