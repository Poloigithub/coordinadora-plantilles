// Trama de mig to (fons parcial i espera de la foto). Les il·lustracions de banderes i casa s'han llevat:
// ara les imatges són fotos de la galeria (coloms i bandades) passades a riso.
import { el } from '../core/svg.js';

// ---------- Trama de mig to ----------

/** Definició de la trama de punts (≈2 px cada 8 px a A4). */
export function defsMigTo(t, k = 1, id = 'mig-to') {
  const pas = 8 * k;
  return el(
    'defs',
    {},
    el('pattern', { id, patternUnits: 'userSpaceOnUse', width: pas, height: pas, patternTransform: 'rotate(45)' }, [
      el('circle', { cx: pas / 2, cy: pas / 2, r: 1.1 * k, fill: t.halftone }),
    ]),
  );
}
