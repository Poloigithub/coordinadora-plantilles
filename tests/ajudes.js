// Ajudes compartides per a les proves al navegador.
import { FORMATS, formatDeLayout, areaUtil } from '../src/formats.js';

export async function esperaLlest(page) {
  await page.goto('./');
  await page.waitForFunction(() => window.__coordinadora?.llest === true);
}

/**
 * Comprova que tots els elements de contingut (no el fons) queden dins de l'àrea útil.
 * Treballa en coordenades del viewBox: no depén de la mida a què es mostra.
 */
export async function revisaLimits(page, formatId, selector) {
  const f = formatDeLayout(formatId);
  const util = areaUtil(f);
  // Horitzontal: dins de l'àrea útil (franges + marges).
  // Vertical: dins del format i de la zona segura (la caixa de <text> inclou ascendents i descendents).
  const area = { x: util.x, w: util.w, y: f.segura.dalt, h: f.h - f.segura.dalt - f.segura.baix };
  return page.evaluate(
    ({ selector, area, tol }) => {
      const svg = document.querySelector(selector);
      const vb = svg.viewBox.baseVal;
      const r = svg.getBoundingClientRect();
      const k = vb.width / r.width;
      const fora = [];
      for (const n of svg.querySelectorAll('text, rect:not([data-fons]), path, image, circle, polygon')) {
        const b = n.getBoundingClientRect();
        if (!b.width && !b.height) continue;
        const caixa = {
          x0: (b.left - r.left) * k,
          y0: (b.top - r.top) * k,
          x1: (b.right - r.left) * k,
          y1: (b.bottom - r.top) * k,
        };
        if (
          caixa.x0 < area.x - tol ||
          caixa.x1 > area.x + area.w + tol ||
          caixa.y0 < area.y - tol ||
          caixa.y1 > area.y + area.h + tol
        ) {
          fora.push({ el: n.tagName, text: n.textContent?.slice(0, 30), caixa });
        }
      }
      return fora;
    },
    { selector, area, tol: 2 },
  );
}

export { FORMATS };
