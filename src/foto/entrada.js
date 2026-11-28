// Prepara la imatge d'entrada com riso.py: retalla a la caixa de l'alfa i redimensiona a l'ample de treball.
// Funciona al fil principal i al worker (OffscreenCanvas).

const MAX_LLEGIR = 3000; // evitem llegir fotos de 48 Mpx senceres

function llenç(w, h) {
  if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(w, h);
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/** Caixa dels píxels amb alfa > 0 (Image.getbbox de Pillow). */
function caixaAlfa(d, w, h) {
  let x0 = w;
  let y0 = h;
  let x1 = -1;
  let y1 = -1;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (d[(x + y * w) * 4 + 3]) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
    }
  }
  return x1 < 0 ? { x: 0, y: 0, w, h } : { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
}

/**
 * @param font ImageBitmap (orientació EXIF ja aplicada)
 * @returns { rgba: Uint8ClampedArray, w, h }
 */
export function aTreball(font, ample = 1100) {
  const k = Math.min(1, MAX_LLEGIR / Math.max(font.width, font.height));
  const lw = Math.round(font.width * k);
  const lh = Math.round(font.height * k);
  const c1 = llenç(lw, lh);
  const x1 = c1.getContext('2d', { willReadFrequently: true });
  x1.drawImage(font, 0, 0, lw, lh);
  const caixa = caixaAlfa(x1.getImageData(0, 0, lw, lh).data, lw, lh);
  const h = Math.max(1, Math.round((caixa.h * ample) / caixa.w));
  const c2 = llenç(ample, h);
  const x2 = c2.getContext('2d', { willReadFrequently: true });
  x2.imageSmoothingEnabled = true;
  x2.imageSmoothingQuality = 'high';
  x2.drawImage(c1, caixa.x, caixa.y, caixa.w, caixa.h, 0, 0, ample, h);
  return { rgba: x2.getImageData(0, 0, ample, h).data, w: ample, h };
}
