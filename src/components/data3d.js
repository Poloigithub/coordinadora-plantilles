// Data o número en 3D («11N», «1M»): cara en color de fons amb contorn de tinta de 5 px,
// damunt de 15 capes de tinta desplaçades 2 px en diagonal avall i a la dreta. Tot girat −9°.
import { g, rotacio } from '../core/svg.js';
import { text, amplada, majuscules, metriques } from '../core/text.js';
import { TIPO } from '../tokens.js';

const rad = (graus) => (graus * Math.PI) / 180;

/** Mida de la caixa girada per a un text a la mida donada. */
function caixa(t, mida, k) {
  const { capes, pas, contorn } = TIPO.extrusio;
  const ext = capes * pas * k;
  const w = amplada(t, { mida, espaiat: -0.03 }) + ext + 2 * contorn * k;
  const h = mida * metriques(900).majuscula + ext + 2 * contorn * k;
  const a = rad(Math.abs(TIPO.rotacio.data3d));
  return { w0: w, h0: h, w: w * Math.cos(a) + h * Math.sin(a), h: w * Math.sin(a) + h * Math.cos(a) };
}

/** La mida més gran (≤ max) amb què la data girada cap en ample × alt. */
export function midaData3d(contingut, ample, alt, { max, k = 1 }) {
  const t = majuscules(contingut);
  let lo = 10;
  let hi = max;
  if (!t) return 0;
  for (let i = 0; i < 24; i++) {
    const m = (lo + hi) / 2;
    const c = caixa(t, m, k);
    if (c.w <= ample && c.h <= alt) lo = m;
    else hi = m;
  }
  return Math.floor(lo);
}

/**
 * Dibuixa la data 3D centrada en (cx, cy).
 * @returns { svg, w, h }
 */
export function data3d(contingut, cx, cy, t, { mida, k = 1 }) {
  const tx = majuscules(contingut);
  const { capes, pas, contorn } = TIPO.extrusio;
  const c = caixa(tx, mida, k);
  const capH = mida * metriques(900).majuscula;
  // origen del text perquè el conjunt (cara + extrusió) quede centrat
  const x0 = cx - c.w0 / 2 + contorn * k;
  const y0 = cy - c.h0 / 2 + contorn * k + capH;
  const comuns = { mida, espaiat: -0.03 };
  const parts = [];
  for (let i = capes; i >= 1; i--) {
    parts.push(
      text(x0 + i * pas * k, y0 + i * pas * k, tx, {
        ...comuns,
        color: t.ink,
        extra: { stroke: t.ink, 'stroke-width': 2 * contorn * k, 'stroke-linejoin': 'round', 'data-decoratiu': 1, 'aria-hidden': 'true' },
      }),
    );
  }
  // contorn de 5 px: traç de 10 px darrere de la cara
  parts.push(
    text(x0, y0, tx, {
      ...comuns,
      color: t.ink,
      extra: { stroke: t.ink, 'stroke-width': 2 * contorn * k, 'stroke-linejoin': 'round', 'data-decoratiu': 1, 'aria-hidden': 'true' },
    }),
  );
  parts.push(text(x0, y0, tx, { ...comuns, color: t.ground, sobre: t.ink }));
  return { svg: g({ transform: rotacio(TIPO.rotacio.data3d, cx, cy), 'data-il': 'data3d' }, parts), w: c.w, h: c.h };
}
