"""Segona part de scripts/identitat.mjs: redueix la imatge per a compartir i fa el favicon.

- public/og-image.png        1200×630, a partir de captures/og-2x.png
- public/favicon.ico         16, 32 i 48 px
- public/favicon-32.png, public/icona-192.png, public/icona-512.png, public/apple-touch-icon.png (180)

El favicon és la silueta plena del colom volant (de public/galeria/colom-volant.png) en blau sobre roig:
a mida d'icona, la trama de punts no es veuria.
"""
from PIL import Image, ImageFilter

ROIG = (0xE6, 0x3A, 0x2E, 255)
BLAU = (0x1D, 0x1E, 0x5E, 255)

og = Image.open('captures/og-2x.png').convert('RGB').resize((1200, 630), Image.LANCZOS)
og.save('public/og-image.png', optimize=True)

colom = Image.open('public/galeria/colom-volant.png').convert('RGBA')
alfa = colom.getchannel('A').point(lambda a: 255 if a > 110 else 0)
alfa = alfa.crop(alfa.getbbox())


def icona(mida, alt=0.62):
    """El colom omple `alt` de l'alçada; les puntes de les ales poden eixir pels costats.
    Es centra en el cos (el centre de masses de la silueta), no en la caixa."""
    import numpy as np
    S = mida * 8  # es dibuixa gran i es redueix: vores netes
    fons = Image.new('RGBA', (S, S), ROIG)
    h = int(S * alt)
    m = alfa.resize((round(alfa.width * h / alfa.height), h), Image.LANCZOS)
    if mida <= 48:  # a mida menuda, la silueta un poc més grossa perquè no es trenquen les ales
        m = m.filter(ImageFilter.MaxFilter(11))
    a = np.asarray(m, float)
    ys, xs = np.nonzero(a > 128)
    cx, cy = xs.mean(), ys.mean()
    forma = Image.new('RGBA', m.size, BLAU)
    fons.paste(forma, (round(S / 2 - cx), round(S / 2 - cy)), m)
    return fons.resize((mida, mida), Image.LANCZOS)


icona(32).save('public/favicon-32.png')
icona(180, 0.5).convert('RGB').save('public/apple-touch-icon.png')
icona(192, 0.5).save('public/icona-192.png')
icona(512, 0.5).save('public/icona-512.png')
icona(48).save('public/favicon.ico', sizes=[(16, 16), (32, 32), (48, 48)])
print('fet')
