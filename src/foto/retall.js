// Retall del fons al navegador amb @imgly/background-removal (llicència AGPL-3.0).
// La foto no ix del dispositiu: només es descarrega el model, la primera vegada, i queda en caché.
// La llibreria es carrega a part (import dinàmic) perquè no pese en la càrrega inicial.

export const esMobil = () =>
  (navigator.deviceMemory && navigator.deviceMemory <= 4) || matchMedia('(pointer: coarse) and (max-width: 820px)').matches;

/**
 * Neteja el vel d'alfa quasi transparent que deixa el model per tota la foto: sense això,
 * la caixa del retall (alfa > 0, com riso.py) agafa quasi tota la imatge i el subjecte queda menut.
 */
export async function netejaAlfa(blob, llindar = 12) {
  const bmp = await createImageBitmap(blob, { premultiplyAlpha: 'none' });
  const c = new OffscreenCanvas(bmp.width, bmp.height);
  const x = c.getContext('2d', { willReadFrequently: true });
  x.drawImage(bmp, 0, 0);
  bmp.close();
  const img = x.getImageData(0, 0, c.width, c.height);
  const d = img.data;
  for (let i = 3; i < d.length; i += 4) if (d[i] < llindar) d[i] = 0;
  x.putImageData(img, 0, 0);
  return c.convertToBlob({ type: 'image/png' });
}

/**
 * @param blob       foto original
 * @param onProgres  ({ fase: 'model' | 'retall', fet: 0–1 }) => void
 * @returns Blob PNG amb transparència
 */
export async function retallaFons(blob, { onProgres, model } = {}) {
  const { removeBackground } = await import('@imgly/background-removal');
  const descarregues = new Map();
  const retall = await removeBackground(blob, {
    model: model ?? (esMobil() ? 'isnet_quint8' : 'isnet_fp16'),
    output: { format: 'image/png' },
    progress: (clau, actual, total) => {
      if (clau.startsWith('fetch')) {
        descarregues.set(clau, [actual, total]);
        let a = 0;
        let t = 0;
        for (const [x, y] of descarregues.values()) {
          a += x;
          t += y;
        }
        onProgres?.({ fase: 'model', fet: t ? a / t : 0 });
      } else if (clau.startsWith('compute')) {
        onProgres?.({ fase: 'retall', fet: total ? actual / total : 0 });
      }
    },
  });
  return netejaAlfa(retall);
}
