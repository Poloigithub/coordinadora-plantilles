// Ajudes compartides per a les proves al navegador.
import { FORMATS, formatDeLayout, areaUtil } from '../src/formats.js';

export async function esperaLlest(page) {
  await page.goto('./proves.html');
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

/** Contrast de cada <text> contra el color que té davall (data-sobre), amb la regla gran/xicotet. */
export async function revisaContrast(page, ampleFormat, selector = '#peca svg') {
  return page.evaluate(({ ample, selector }) => {
    const lum = (hex) => {
      const n = parseInt(hex.slice(1), 16);
      const c = (v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
      return 0.2126 * c((n >> 16) & 255) + 0.7152 * c((n >> 8) & 255) + 0.0722 * c(n & 255);
    };
    const ratio = (a, b) => {
      const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
      return (x + 0.05) / (y + 0.05);
    };
    const errors = [];
    const textos = [...document.querySelectorAll(`${selector} text:not([data-decoratiu])`)];
    for (const t of textos) {
      const fg = t.getAttribute('fill');
      const bg = t.getAttribute('data-sobre');
      const mida = +t.getAttribute('font-size');
      const pes = +t.getAttribute('font-weight');
      if (!bg) {
        errors.push({ text: t.textContent, motiu: 'sense data-sobre' });
        continue;
      }
      const gran = pes >= 800 && mida >= ample * 0.03;
      const minim = gran ? 3 : 4.5;
      const r = ratio(fg, bg);
      if (r < minim) errors.push({ text: t.textContent, fg, bg, mida, r: +r.toFixed(2), minim });
    }
    return { errors, n: textos.length };
  }, { ample: ampleFormat, selector });
}


export { FORMATS };
