// Descàrregues en tots els motors (Chrome, Safari d'iPhone, Firefox): el PNG porta text i foto,
// i el PDF porta la capa de riso. Safari fallava amb les fonts i les data URL grans dins de l'SVG.
import { test, expect } from '@playwright/test';

test.setTimeout(180_000);

async function obri(page) {
  await page.goto('./#p=convocatoria&f=a4');
  await page.evaluate(() => {
    try {
      localStorage.clear();
    } catch {}
  });
  await page.goto('./#p=convocatoria&f=a4');
  await page.waitForFunction(() => window.__editor?.llest === true, null, { timeout: 60_000 });
  await page.evaluate(() => window.__editor.espera());
}

/** Proporció de píxels «tinta blava» en franges horitzontals del PNG (fraccions de l'alt). */
async function tintaPerFranges(page, b64, franges) {
  return page.evaluate(
    async ({ b64, franges }) => {
      const img = new Image();
      img.src = `data:image/png;base64,${b64}`;
      await img.decode();
      const w = 300;
      const h = Math.round((img.height / img.width) * w);
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      const x = c.getContext('2d');
      x.drawImage(img, 0, 0, w, h);
      const px = x.getImageData(0, 0, w, h).data;
      return franges.map(([a, b]) => {
        let n = 0;
        let t = 0;
        // sense les franges laterals (3 % a cada costat)
        for (let y = Math.round(a * h); y < Math.round(b * h); y++)
          for (let i = Math.round(w * 0.05); i < Math.round(w * 0.95); i++) {
            const k = (y * w + i) * 4;
            t++;
            if (px[k + 2] > px[k] + 20) n++; // blau marí (#1D1E5E): més blau que roig
          }
        return n / t;
      });
    },
    { b64, franges },
  );
}

test('PNG amb titular, foto i data', async ({ page }) => {
  await obri(page);
  const [a] = await page.evaluate(() => window.__editor.arxius('a4', 'png'));
  // titular (dalt), foto (mig), data a la caixa (baix: el text crema dins de la caixa blava fa baixar la proporció)
  const [titular, foto, peu] = await tintaPerFranges(page, a.b64, [
    [0.04, 0.11],
    [0.3, 0.6],
    [0.93, 0.97],
  ]);
  expect(titular, 'el titular s’ha de veure').toBeGreaterThan(0.15);
  expect(foto, 'la foto en riso s’ha de veure').toBeGreaterThan(0.1);
  expect(peu, 'el logotip del peu s’ha de veure').toBeGreaterThan(0.03);
});

test('PDF amb la capa de riso i sense errors', async ({ page }) => {
  const errors = [];
  page.on('console', (m) => m.type() === 'error' && !/cancel/i.test(m.text()) && errors.push(m.text()));
  await obri(page);
  const [a] = await page.evaluate(() => window.__editor.arxius('a4', 'pdf'));
  const pdf = Buffer.from(a.b64, 'base64').toString('latin1');
  expect(pdf.match(/\/Subtype \/Image/g) ?? []).toHaveLength(2);
  expect(pdf).toMatch(/\/BaseFont \/[A-Za-z0-9+]*Archivo/);
  expect(errors).toEqual([]);
});
