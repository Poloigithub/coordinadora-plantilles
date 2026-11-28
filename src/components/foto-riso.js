// Component SVG: capa de tinta de la foto en riso dins de la seua zona (retallada a la zona).
// La capa ja porta la col·locació (moure, escalar, girar) i la trama calculades per a esta zona.
import { el, g } from '../core/svg.js';

let comptador = 0;

/**
 * @param zona  { x, y, w, h } en unitats del cartell
 * @param capa  { href } data URL PNG de FotoRiso.png(); si falta, no es dibuixa res
 */
export function fotoRiso(zona, capa, { id = `foto-${++comptador}` } = {}) {
  if (!capa?.href) return '';
  return [
    el('defs', {}, el('clipPath', { id: `${id}-zona` }, el('rect', { x: zona.x, y: zona.y, width: zona.w, height: zona.h }))),
    g({ 'clip-path': `url(#${id}-zona)`, 'data-foto': id }, [
      el('image', {
        x: zona.x,
        y: zona.y,
        width: zona.w,
        height: zona.h,
        href: capa.href,
        preserveAspectRatio: 'none',
        style: 'image-rendering:pixelated',
      }),
    ]),
  ].join('');
}
