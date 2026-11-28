// Temes: captures de les dues peces d'exemple en els tres temes i en B/N, contrast de tot el text,
// límit de roig en el tema Blanc i estat del tema a la URL.
import { test, expect } from '@playwright/test';
import { esperaLlest, revisaLimits } from './ajudes.js';
import { FORMATS, ORDRE_FORMATS } from '../src/formats.js';

const PECES = {
  mobilitzacio: {
    titular: 'Columna',
    banda: 'Llibertària',
    context: 'Fins a la manifestació',
    caixes: [
      { hora: '17h', etiqueta: 'Trobada de la columna', lloc: 'Plaça Cronista Muntaner' },
      { hora: '18h', etiqueta: 'Manifestació', lloc: 'Plaça Maria Agustina' },
    ],
  },
  xerrada: {
    titular: 'Aturem-ho tot',
    banda: 'Ens va la vida!',
    context: "Vaga general per l'habitatge",
    adhesiu: { titol: '+ Sopar!', frase: 'Vine amb gana: el que menges finança la vaga' },
    caixes: [{ hora: '19h', etiqueta: 'Dijous 5 de novembre · Xerrada + debat', lloc: 'ECA La Verduleria' }],
  },
};

const TEMES = [
  { nom: 'roig', opcions: { tema: 'roig' } },
  { nom: 'invertit-crema', opcions: { tema: 'invertit', paper: 'crema' } },
  { nom: 'invertit-blanc', opcions: { tema: 'invertit', paper: 'blanc' } },
  { nom: 'blanc', opcions: { tema: 'blanc' } },
  { nom: 'bn', opcions: { tema: 'roig', bn: true } },
  { nom: 'bn-blanc', opcions: { tema: 'blanc', bn: true } },
];

/** Contrast de cada <text> contra el color que té davall (data-sobre), amb la regla gran/xicotet. */
async function revisaContrast(page, ampleFormat) {
  return page.evaluate((ample) => {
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
    const textos = [...document.querySelectorAll('#peca svg text')];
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
  }, ampleFormat);
}

/** Colors usats en l'SVG (fills i strokes). */
const colorsUsats = (page) =>
  page.evaluate(() => {
    const s = new Set();
    for (const n of document.querySelectorAll('#peca svg *')) {
      for (const a of ['fill', 'stroke']) {
        const v = n.getAttribute(a);
        if (v && v !== 'none') s.add(v.toUpperCase());
      }
    }
    return [...s];
  });

for (const [peca, dades] of Object.entries(PECES)) {
  for (const { nom, opcions } of TEMES) {
    test(`${peca} · ${nom}`, async ({ page }) => {
      await esperaLlest(page);
      for (const id of ORDRE_FORMATS) {
        const r = await page.evaluate(
          async ({ id, opcions, dades }) => {
            const api = window.__coordinadora;
            const r = api.renderitza(id, opcions, dades);
            document.body.innerHTML = `<div id="peca">${r.svg}</div>`;
            document.body.style.margin = '0';
            const roig = await api.proporcioColor(r.svg, '#E63A2E');
            return { avisos: r.avisos, roig, limit: r.tema.limitRoig ?? null };
          },
          { id, opcions, dades },
        );
        expect(r.avisos, `${id}: avisos`).toEqual([]);
        if (r.limit) expect(r.roig, `${id}: proporció de roig`).toBeLessThanOrEqual(r.limit);

        const { errors, n } = await revisaContrast(page, FORMATS[id].layoutDe ? FORMATS[FORMATS[id].layoutDe].w : FORMATS[id].w);
        expect(n).toBeGreaterThan(3);
        expect(errors, `${id}: contrast`).toEqual([]);

        const colors = await colorsUsats(page);
        const permesos = opcions.bn ? ['#000000', '#FFFFFF', 'URL(#RATLLES-BN)'] : ['#E63A2E', '#1D1E5E', '#FFFFFF', '#F1ECE2'];
        for (const c of colors) expect(permesos, `${id}: color ${c}`).toContain(c);

        const fora = await revisaLimits(page, id, '#peca svg');
        expect(fora, `${id}: fora de l'àrea útil`).toEqual([]);

        const { w, h } = FORMATS[id];
        await page.setViewportSize({ width: w, height: h });
        await page.locator('#peca svg').screenshot({ path: `captures/temes/${peca}-${nom}-${id}.png` });
      }
    });
  }
}

test('el tema es guarda en la URL i es recupera en una pestanya nova', async ({ page, context }) => {
  await esperaLlest(page);
  await page.getByRole('group', { name: 'Tema' }).getByRole('radio', { name: 'Invertit' }).check();
  await page.getByRole('group', { name: 'Paper' }).getByRole('radio', { name: 'Blanc' }).check();
  await page.getByLabel('Versió B/N per fotocopiar').check();
  await expect(page).toHaveURL(/tema=invertit/);
  await expect(page).toHaveURL(/paper=blanc/);
  await expect(page).toHaveURL(/bn=1/);
  const svgA = await page.locator('figure[data-format="post"] svg').innerHTML();
  const nova = await context.newPage();
  await nova.goto(page.url());
  await nova.waitForFunction(() => window.__coordinadora?.llest === true);
  expect(await nova.locator('figure[data-format="post"] svg').innerHTML()).toBe(svgA);
});
