// Foto en riso al navegador: carrer sense retall, paloma amb retall (model real), paritat amb riso.py,
// trama recalculada a 300 ppp, color segons el tema i mòbil de 390 px.
import { test, expect } from '@playwright/test';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { referencia, coincidencia, comparaCobertura } from './riso-referencia.js';

test.describe.configure({ mode: 'serial', timeout: 300_000 });

const bytes = (f) => [...readFileSync(`tests/fixtures/${f}`)];

/** Puja la foto amb el control real del formulari. */
async function puja(page, fitxer, { mantenirFons }) {
  const caixa = page.getByLabel(/Mantindre el fons/);
  if (mantenirFons) await caixa.check();
  else await caixa.uncheck();
  await page.evaluate(() => (window.__riso.processada = false));
  await page.locator('#foto-fitxer').setInputFiles(`tests/fixtures/${fitxer}`);
  await page.waitForFunction(() => window.__riso.processada || window.__riso.error, null, { timeout: 280_000 });
  expect(await page.evaluate(() => window.__riso.error ?? null)).toBeNull();
}

const coberturaCapa = (page) =>
  page.evaluate(async () => {
    const capa = window.__riso.capaActual();
    const img = new Image();
    img.src = capa.href;
    await img.decode();
    const c = document.createElement('canvas');
    c.width = img.width;
    c.height = img.height;
    const x = c.getContext('2d');
    x.drawImage(img, 0, 0);
    const d = x.getImageData(0, 0, c.width, c.height).data;
    let tinta = 0;
    const colors = new Set();
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] > 127) {
        tinta++;
        colors.add(`#${[d[i], d[i + 1], d[i + 2]].map((v) => v.toString(16).padStart(2, '0')).join('').toUpperCase()}`);
      }
    }
    return { tinta: tinta / (d.length / 4), colors: [...colors], w: c.width, h: c.height };
  });

let page;
let mobil;
test.beforeAll(async ({ browser }, info) => {
  mobil = info.project.name === 'mobil';
  page = await browser.newPage(info.project.use);
  page.on('pageerror', (e) => console.log('pageerror', e.message));
  await page.goto('./prova-riso.html');
  await page.waitForFunction(() => window.__riso?.llest);
});
test.afterAll(() => page?.close());

test('sense scroll horitzontal i controls accessibles', async () => {
  const scroll = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  expect(scroll).toBeLessThanOrEqual(0);
  await expect(page.getByLabel(/Mantindre el fons/)).toBeVisible();
  await expect(page.getByText('Puja una foto')).toBeVisible();
});

test('carrer sense retall (mantindre el fons)', async () => {
  await puja(page, 'carrer.jpg', { mantenirFons: true });
  const c = await coberturaCapa(page);
  expect(c.tinta).toBeGreaterThan(0.2);
  expect(c.tinta).toBeLessThan(0.8);
  expect(c.colors).toEqual(['#1D1E5E']); // una sola tinta: la del tema Roig
  // amb el fons mantingut la foto omple la zona: no hi ha files ni columnes buides a les vores
  await page.screenshot({ path: `captures/riso/carrer-${mobil ? 'mobil' : 'escriptori'}.png`, fullPage: true });
});

test('els controls canvien el resultat i es pot moure, escalar i girar', async () => {
  const abans = (await coberturaCapa(page)).tinta;
  await page.getByLabel('Intensitat').fill('2');
  await page.waitForFunction(() => !document.querySelector('#foto-progres:not([hidden])'));
  await page.waitForTimeout(400);
  const despres = (await coberturaCapa(page)).tinta;
  expect(despres, 'més gamma → més tinta en els clars').toBeGreaterThan(abans + 0.03);
  await page.getByLabel('Intensitat').fill('1.15');

  // gest: arrossegar dins de la zona de la foto (al mòbil, amb tocs reals)
  await page.locator('#previ').scrollIntoViewIfNeeded();
  const zona = await page.evaluate(() => document.querySelector('#previ [data-foto] image').getBoundingClientRect().toJSON());
  const cx = zona.x + zona.width / 2;
  const cy = zona.y + zona.height / 2;
  if (mobil) {
    const cdp = await page.context().newCDPSession(page);
    const toc = (type, punts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: punts.map(([x, y], id) => ({ x, y, id })) });
    // un dit: moure
    await toc('touchStart', [[cx, cy]]);
    for (let i = 1; i <= 5; i++) await toc('touchMove', [[cx + i * 12, cy + i * 2]]);
    await toc('touchEnd', []);
    await page.waitForTimeout(300);
    expect((await page.evaluate(() => window.__riso.estat)).col.x).toBeGreaterThan(0.05);
    // dos dits: separar i girar → escala i gir
    const a0 = [cx - 40, cy];
    const b0 = [cx + 40, cy];
    await toc('touchStart', [a0, b0]);
    for (let i = 1; i <= 6; i++) {
      const r = 40 + i * 8;
      const ang = (-i * 3 * Math.PI) / 180;
      await toc('touchMove', [
        [cx - r * Math.cos(ang), cy - r * Math.sin(ang)],
        [cx + r * Math.cos(ang), cy + r * Math.sin(ang)],
      ]);
    }
    await toc('touchEnd', []);
    await page.waitForTimeout(300);
    const col = (await page.evaluate(() => window.__riso.estat)).col;
    expect(col.escala).toBeGreaterThan(1.5);
    expect(col.gir).toBeLessThan(-10);
  } else {
    await page.mouse.move(cx, cy);
    await page.mouse.down();
    await page.mouse.move(cx + zona.width * 0.15, cy + 10, { steps: 5 });
    await page.mouse.up();
    await page.waitForTimeout(300);
    expect((await page.evaluate(() => window.__riso.estat)).col.x).toBeGreaterThan(0.05);
  }
  await page.getByLabel('Escala').fill('1.4');
  await page.getByLabel('Gir').fill('-12');
  await page.waitForTimeout(400);
  await page.screenshot({ path: `captures/riso/carrer-mogut-${mobil ? 'mobil' : 'escriptori'}.png`, fullPage: true });
  await page.getByRole('button', { name: 'Centrar' }).click();
  expect((await page.evaluate(() => window.__riso.estat)).col).toEqual({ x: 0, y: 0, escala: 1, gir: 0 });
});

test('exportació a 300 ppp: la trama es recalcula amb la cel·la escalada', async () => {
  for (const f of ['a4', 'a3']) {
    await page.evaluate((f) => window.__riso.posa({ format: f }), f);
    const previ = await page.evaluate(() => window.__riso.capaActual());
    const exp = await page.evaluate((f) => window.__riso.exporta(f), f);
    const ampleExport = { a4: 2480, a3: 3508 }[f];
    expect(exp.k).toBeCloseTo(ampleExport / 794, 5);
    expect(exp.w).toBe(Math.round(exp.zona.w * exp.k));
    // la cel·la creix amb la densitat (no s'amplia la imatge de pantalla: es torna a tramar)
    expect(exp.cela).toBeCloseTo(((6 * exp.zona.w) / 1100) * exp.k, 5);
    expect(exp.w).toBeGreaterThan(previ.w * 1.4);
    expect(exp.tinta).toBeGreaterThan(0.2);
  }
  await page.evaluate(() => window.__riso.posa({ format: 'post' }));
});

test('la tinta de la foto segueix el tema (invertit → crema, B/N → negre)', async () => {
  await page.getByRole('group', { name: 'Tema' }).getByRole('radio', { name: 'Invertit' }).check();
  await page.waitForTimeout(400);
  expect((await coberturaCapa(page)).colors).toEqual(['#F1ECE2']);
  await page.getByLabel('Versió B/N per fotocopiar').check();
  await page.waitForTimeout(400);
  expect((await coberturaCapa(page)).colors).toEqual(['#000000']);
  await page.screenshot({ path: `captures/riso/carrer-bn-${mobil ? 'mobil' : 'escriptori'}.png`, fullPage: true });
  await page.getByLabel('Versió B/N per fotocopiar').uncheck();
  await page.getByRole('group', { name: 'Tema' }).getByRole('radio', { name: 'Roig' }).check();
});

test('paloma amb retall de fons (model al navegador)', async () => {
  await puja(page, 'paloma-londres.jpg', { mantenirFons: false });
  // és la paloma (no un retall del carrer anterior) i s'ha ajustat sencera a la zona
  const f = await page.evaluate(() => window.__riso.foto);
  expect(f.nom).toBe('paloma-londres.jpg');
  expect(f.ajust).toBe('contain');
  const c = await coberturaCapa(page);
  expect(c.tinta).toBeGreaterThan(0.05);
  expect(c.colors).toEqual(['#1D1E5E']);
  await page.screenshot({ path: `captures/riso/paloma-${mobil ? 'mobil' : 'escriptori'}.png`, fullPage: true });
});

test('paritat amb riso.py sobre el mateix retall', async () => {
  test.skip(mobil, 'la paritat es comprova una vegada, a l’escriptori');
  const png = await page.evaluate(() => window.__riso.retallPng());
  const dir = join(tmpdir(), `riso-paritat-${Date.now()}`);
  mkdirSync(dir, { recursive: true });
  const fitxer = join(dir, 'retall.png');
  writeFileSync(fitxer, Buffer.from(png, 'base64'));
  const js = await page.evaluate((b) => window.__riso.tintaDirecta(b), png);
  const r = referencia(fitxer);
  expect([js.w, js.h]).toEqual([r.w, r.h]);
  const a = new Uint8ClampedArray(Buffer.from(js.rgba, 'base64'));
  const c = comparaCobertura(r.tinta, a, r.w, r.h);
  console.log('paritat paloma', { coincidencia: coincidencia(r.tinta, a), ...c });
  expect(c.correlacio).toBeGreaterThanOrEqual(0.97);
  expect(c.difGlobal).toBeLessThanOrEqual(0.02);
  // imatge de comparació: riso.py a l'esquerra, JS a la dreta
  await page.evaluate(
    async ({ py, js, w, h }) => {
      const c = document.createElement('canvas');
      c.width = w * 2 + 20;
      c.height = h;
      const x = c.getContext('2d');
      x.fillStyle = '#E63A2E';
      x.fillRect(0, 0, c.width, h);
      x.fillStyle = '#fff';
      x.fillRect(w, 0, 20, h);
      for (const [i, px] of [py, js].entries()) {
        const bin = atob(px);
        const arr = new Uint8ClampedArray(bin.length);
        for (let j = 0; j < bin.length; j++) arr[j] = bin.charCodeAt(j);
        const t = document.createElement('canvas');
        t.width = w;
        t.height = h;
        t.getContext('2d').putImageData(new ImageData(arr, w, h), 0, 0);
        x.drawImage(t, i * (w + 20), 0);
      }
      document.body.innerHTML = '';
      document.body.append(c);
      c.id = 'comparacio';
    },
    { py: Buffer.from(r.tinta).toString('base64'), js: js.rgba, w: r.w, h: r.h },
  );
  await page.locator('#comparacio').screenshot({ path: 'captures/riso/paritat-paloma-riso.py-vs-js.png' });
});
