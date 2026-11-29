// Web de la guia d'estil: carrega sense errors, sense scroll horitzontal, peces vives, descàrregues i moviment reduït.
import { test, expect } from '@playwright/test';

test('la guia carrega, dibuixa les peces i no té scroll horitzontal', async ({ page }, info) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await page.goto('./guia.html');
  await page.waitForFunction(() => window.__guia?.llesta === true);
  expect(errors).toEqual([]);
  expect(await page.evaluate(() => window.__guia.error ?? null)).toBeNull();
  // 4 temes + 2 usos + 4 components, totes dibuixades amb el motor
  expect(await page.locator('#temes-peces .peca svg').count()).toBe(4);
  expect(await page.locator('#us-xerrada svg, #us-convocatoria svg').count()).toBe(2);
  expect(await page.locator('.comp-peca svg').count()).toBe(4);
  // exemple «Pel dret a l'habitatge» en els quatre modes, amb la foto de l'edifici
  expect(await page.locator('#exemple-habitatge .peca svg').count()).toBe(4);
  expect(await page.locator('#exemple-habitatge .peca svg [data-foto]').count()).toBe(4);
  // la pancarta ja no hi és
  expect(await page.locator('.pancarta').count()).toBe(0);
  // totes les fotos de coloms són imatges normals i s'han carregat (cap no queda buida)
  const ocells = page.locator('img.ocell');
  expect(await ocells.count()).toBe(9);
  // (no són «lazy»: es carreguen totes encara que no es vegen; no cal fer scroll fins a elles)
  await expect
    .poll(() => ocells.evaluateAll((is) => is.filter((i) => !(i.complete && i.naturalWidth > 0)).map((i) => i.getAttribute('src'))))
    .toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  await page.screenshot({ path: `captures/guia/inici-${info.project.name}.png` });
});

test('descàrregues: el PDF i el ZIP dels logotips existeixen', async ({ page, request }) => {
  await page.goto('./guia.html');
  for (const href of await page.locator('a.desc[download]').evaluateAll((as) => as.map((a) => a.getAttribute('href')))) {
    const r = await request.get(new URL(href, page.url()).href);
    expect(r.status(), href).toBe(200);
    const cos = await r.body();
    if (href.endsWith('.pdf')) expect(cos.subarray(0, 5).toString()).toBe('%PDF-');
    if (href.endsWith('.zip')) expect(cos.readUInt32LE(0)).toBe(0x04034b50);
  }
  await expect(page.getByRole('link', { name: /Fes un cartell/ })).toHaveAttribute('href', './');
});

test('copiar un color i provar un titular', async ({ page, context, browserName }) => {
  // el permís del porta-retalls només existeix en Chromium; en els altres, el missatge mostra el codi igualment
  if (browserName === 'chromium') await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('./guia.html');
  await page.waitForFunction(() => window.__guia?.llesta === true);
  await page.getByRole('button', { name: /Blau marí/ }).click();
  await expect(page.locator('#toast')).toHaveText(/#1D1E5E$/);
  await page.getByLabel(/Prova-ho/).fill('Prou *desnonaments*');
  await expect(page.locator('#prova-sortida .banda-g')).toHaveText('desnonaments');
});

test('amb moviment reduït, tot és visible i quiet', async ({ browser }) => {
  const ctx = await browser.newContext({ reducedMotion: 'reduce', viewport: { width: 1280, height: 800 } });
  const page = await ctx.newPage();
  await page.goto('./guia.html');
  await page.waitForFunction(() => window.__guia?.llesta === true);
  await page.evaluate(() => document.getElementById('descarregues').scrollIntoView());
  await page.waitForTimeout(300);
  const opacitat = await page.locator('.revela').first().evaluate((e) => getComputedStyle(e).opacity);
  expect(opacitat).toBe('1');
  const vol = await page.locator('.colom-vol').evaluate((e) => getComputedStyle(e).animationName);
  expect(vol).toBe('none');
  await ctx.close();
});

test("l'editor enllaça la guia", async ({ page }) => {
  await page.goto('./');
  await expect(page.getByRole('link', { name: "Guia d'estil →" })).toHaveAttribute('href', './guia.html');
});
