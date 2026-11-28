// Utilitats mínimes per a construir SVG com a cadenes (idèntic en previsualització i exportació).

export function esc(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

const num = (v) => (typeof v === 'number' ? +v.toFixed(2) : v);

/** el('rect', {x:0, y:0}) o el('g', {...}, [fills]) */
export function el(tag, attrs = {}, fills) {
  const a = Object.entries(attrs)
    .filter(([, v]) => v !== undefined && v !== null && v !== false)
    .map(([k, v]) => ` ${k}="${esc(num(v))}"`)
    .join('');
  if (fills === undefined) return `<${tag}${a}/>`;
  const contingut = Array.isArray(fills) ? fills.flat(Infinity).filter(Boolean).join('') : fills;
  return `<${tag}${a}>${contingut}</${tag}>`;
}

export const g = (attrs, fills) => el('g', attrs, fills);

export function rotacio(graus, cx, cy) {
  return `rotate(${num(graus)} ${num(cx)} ${num(cy)})`;
}

/**
 * Document SVG complet.
 * @param {{w:number,h:number}} vista  coordenades de dibuix (viewBox)
 * @param {{w:number,h:number}} mida   mida de sortida (width/height)
 */
export function documentSvg(vista, mida, contingut, { estil = '', titol = '' } = {}) {
  return el(
    'svg',
    {
      xmlns: 'http://www.w3.org/2000/svg',
      'xmlns:xlink': 'http://www.w3.org/1999/xlink',
      width: mida.w,
      height: mida.h,
      viewBox: `0 0 ${vista.w} ${vista.h}`,
      role: 'img',
      'aria-label': titol || undefined,
    },
    [estil ? `<style>${estil}</style>` : '', titol ? el('title', {}, esc(titol)) : '', contingut],
  );
}
