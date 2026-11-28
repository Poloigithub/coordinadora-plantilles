// Captures a mida real de cada format i comprovació que res no se n'ix de l'àrea útil.
import { test, expect } from '@playwright/test';
import { esperaLlest, revisaLimits, FORMATS } from './ajudes.js';
import { ORDRE_FORMATS } from '../src/formats.js';

for (const id of ORDRE_FORMATS) {
  test(`prova · ${id}`, async ({ page }) => {
    await esperaLlest(page);
    const avisos = await page.evaluate((id) => window.__coordinadora.resultats[id].avisos, id);
    expect(avisos, 'avisos del render').toEqual([]);

    const fora = await revisaLimits(page, id, `figure[data-format="${id}"] svg`);
    expect(fora, 'elements fora de l’àrea útil').toEqual([]);

    // Captura a mida exacta: l'SVG sol, sense escalar.
    const { w, h } = FORMATS[id];
    await page.setViewportSize({ width: w, height: h });
    await page.evaluate((id) => {
      const svg = document.querySelector(`figure[data-format="${id}"] svg`).cloneNode(true);
      document.body.replaceChildren(svg);
      document.body.style.margin = '0';
      svg.style.display = 'block';
    }, id);
    const caixa = await page.locator('svg').boundingBox();
    expect(Math.round(caixa.width)).toBe(w);
    expect(Math.round(caixa.height)).toBe(h);
    await page.locator('svg').screenshot({ path: `captures/fase0/prova-${id}.png` });
  });
}
