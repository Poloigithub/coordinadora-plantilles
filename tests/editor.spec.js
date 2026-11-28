// Editor complet: plantilles × formats, textos, idiomes, descàrregues reals (mides exactes, PDF amb Archivo),
// enllaç compartit, desat automàtic i mòbil.
import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { revisaLimits, revisaContrast } from './ajudes.js';
import { FORMATS, ORDRE_FORMATS, formatDeLayout } from '../src/formats.js';

const PLANTILLES = {
  xerrada: 'Xerrada / acte',
  mobilitzacio: 'Mobilització',
  convocatoria: 'Convocatòria amb foto',
  concert: 'Concert / festa / fira',
  agenda: 'Agenda de la setmana',
  comunicat: 'Comunicat',
  cita: 'Cita o lema',
  dada: 'La dada',
};
const nomFormat = (id) => FORMATS[id].nom.va;

async function obri(page, hash = '') {
  await page.goto(`./${hash}`);
  await page.evaluate(() => {
    try {
      localStorage.clear();
    } catch {
      /* res */
    }
  });
  await page.goto(`./${hash}`);
  await page.waitForFunction(() => window.__editor?.llest === true);
}
const espera = (page) => page.evaluate(() => window.__editor.espera());
async function tria(page, grup, nom) {
  await page.getByRole('group', { name: grup, exact: true }).getByRole('button', { name: nom }).first().click();
  await espera(page);
}

/** Mides d'un PNG o JPG a partir dels bytes. */
function midaImatge(buf) {
  if (buf[0] === 0x89 && buf[1] === 0x50) return { tipus: 'png', w: buf.readUInt32BE(16), h: buf.readUInt32BE(20) };
  if (buf[0] === 0xff && buf[1] === 0xd8) {
    let i = 2;
    while (i < buf.length) {
      const m = buf[i + 1];
      const len = buf.readUInt16BE(i + 2);
      if (m >= 0xc0 && m <= 0xc3) return { tipus: 'jpg', h: buf.readUInt16BE(i + 5), w: buf.readUInt16BE(i + 7) };
      i += 2 + len;
    }
  }
  return null;
}

async function baixa(page, boto = /^Descarrega/) {
  const [d] = await Promise.all([page.waitForEvent('download', { timeout: 120_000 }), page.getByRole('button', { name: boto }).click()]);
  return { nom: d.suggestedFilename(), buf: readFileSync(await d.path()) };
}

test.describe('plantilles en tots els formats', () => {
  for (const [id, nom] of Object.entries(PLANTILLES)) {
    test(`${id}: cap text es talla ni ix, contrast, sense buits grans`, async ({ page }) => {
      await obri(page);
      await tria(page, 'Plantilla', nom);
      for (const f of ORDRE_FORMATS) {
        await tria(page, 'Format', nomFormat(f));
        const r = await page.evaluate(() => {
          const u = window.__editor.ultim();
          return { avisos: u.avisos, format: u.format.id };
        });
        expect(r.format).toBe(f);
        expect(r.avisos, `${id} ${f}`).toEqual([]);
        expect(await page.locator('#avisos .avis').count(), `${id} ${f}: avisos visibles`).toBe(0);
        const fora = await revisaLimits(page, f, '#previ svg');
        expect(fora, `${id} ${f}: fora de l'àrea`).toEqual([]);
        const { errors } = await revisaContrast(page, formatDeLayout(f).w, '#previ svg');
        expect(errors, `${id} ${f}: contrast`).toEqual([]);
        // sense buits grans: el contingut ocupa des de dalt fins a la signatura
        const buit = await page.evaluate(() => {
          const svg = document.querySelector('#previ svg');
          const r = svg.getBoundingClientRect();
          const k = svg.viewBox.baseVal.height / r.height;
          const ys = [...svg.querySelectorAll('text:not([data-decoratiu]), polygon, image, [data-il]')]
            .map((n) => n.getBoundingClientRect())
            .filter((b) => b.height)
            .map((b) => [(b.top - r.top) * k, (b.bottom - r.top) * k])
            .sort((a, b) => a[0] - b[0]);
          let max = 0;
          for (let i = 1; i < ys.length; i++) max = Math.max(max, ys[i][0] - Math.max(...ys.slice(0, i).map((y) => y[1])));
          return max / svg.viewBox.baseVal.height;
        });
        expect(buit, `${id} ${f}: buit vertical més gran`).toBeLessThan(0.12);
        // banderes senceres (dins de l'àrea): ja ho comprova revisaLimits sobre els polígons
        await page.locator('#previ svg').screenshot({ path: `captures/editor/${id}-${f}.png` });
      }
    });
  }
});

test('escriure canvia la peça i el titular *destacat* va a la banda', async ({ page }) => {
  await obri(page);
  await page.getByLabel('Titular').fill('Prou *desnonaments*');
  await espera(page);
  await page.waitForTimeout(150);
  const textos = await page.locator('#previ svg text').allTextContents();
  expect(textos).toContain('PROU');
  expect(textos).toContain('DESNONAMENTS');
});

test('castellà, i les dues llengües fan dues peces', async ({ page }) => {
  await obri(page);
  await tria(page, 'Idioma de la peça', 'Castellano');
  expect(await page.locator('#previ svg text').allTextContents()).toContain('CHARLA + DEBATE A CARGO DE');
  await tria(page, 'Idioma de la peça', 'Les dues');
  await expect(page.getByRole('group', { name: 'Idioma que estàs escrivint' })).toBeVisible();
  const arxius = await page.evaluate(() => window.__editor.arxius('post', 'png'));
  expect(arxius.map((a) => a.nom)).toEqual([expect.stringMatching(/-post-\d{4}-\d\d-\d\d\.png$/), expect.stringMatching(/-post-\d{4}-\d\d-\d\d-es\.png$/)]);
});

test('descàrregues: mides exactes i PDF vectorial amb Archivo', async ({ page }) => {
  test.setTimeout(240_000);
  await obri(page);
  // A4 PNG a 300 ppp
  let d = await baixa(page);
  expect(d.nom).toMatch(/^coordinadora-xerrada-a4-\d{4}-\d\d-\d\d\.png$/);
  expect(midaImatge(d.buf)).toEqual({ tipus: 'png', w: 2480, h: 3508 });
  // A3 PNG a 300 ppp
  await tria(page, 'Format', 'A3 vertical');
  d = await baixa(page);
  expect(midaImatge(d.buf)).toEqual({ tipus: 'png', w: 3508, h: 4961 });
  // Post JPG
  await tria(page, 'Format', 'Post 4:5');
  await page.getByRole('group', { name: "Tipus d'arxiu" }).getByRole('button', { name: 'JPG' }).click();
  d = await baixa(page);
  expect(midaImatge(d.buf)).toEqual({ tipus: 'jpg', w: 1080, h: 1350 });
  // Story PNG
  await tria(page, 'Format', 'Story / Reel');
  await page.getByRole('group', { name: "Tipus d'arxiu" }).getByRole('button', { name: 'PNG' }).click();
  d = await baixa(page);
  expect(midaImatge(d.buf)).toEqual({ tipus: 'png', w: 1080, h: 1920 });
  // A4 PDF: mida de pàgina real i font incrustada
  await tria(page, 'Format', 'A4 vertical');
  await page.getByRole('group', { name: "Tipus d'arxiu" }).getByRole('button', { name: 'PDF' }).click();
  d = await baixa(page);
  expect(d.nom).toMatch(/\.pdf$/);
  const pdf = d.buf.toString('latin1');
  const caixa = pdf.match(/\/MediaBox \[0 0 ([\d.]+) ([\d.]+)\]/);
  expect(+caixa[1]).toBeCloseTo(595.28, 1);
  expect(+caixa[2]).toBeCloseTo(841.89, 1);
  expect(pdf).toMatch(/\/FontFile2/);
  expect(pdf).toMatch(/\/BaseFont \/[A-Za-z0-9+]*Archivo/);
  // el text és vectorial (font incrustada); l'única imatge és la capa de riso de la foto de la galeria
  // (un PNG amb transparència entra com a imatge + la seua màscara alfa, /SMask)
  expect(pdf.match(/\/Subtype \/Image/g) ?? []).toHaveLength(2);
  expect(pdf).toMatch(/\/SMask/);
  expect(pdf).toMatch(/\/Font\b/);
  // A3 PDF
  await tria(page, 'Format', 'A3 vertical');
  d = await baixa(page);
  const c3 = d.buf.toString('latin1').match(/\/MediaBox \[0 0 ([\d.]+) ([\d.]+)\]/);
  expect(+c3[1]).toBeCloseTo(841.89, 1);
  expect(+c3[2]).toBeCloseTo(1190.55, 1);
});

test('tots els formats en un .zip', async ({ page }) => {
  test.setTimeout(240_000);
  await obri(page);
  await tria(page, 'Plantilla', 'Mobilització');
  const d = await baixa(page, /Tots els formats/);
  expect(d.nom).toMatch(/^coordinadora-mobilitzacio-tots-.*\.zip$/);
  const JSZip = (await import('jszip')).default;
  const z = await JSZip.loadAsync(d.buf);
  const noms = Object.keys(z.files).sort();
  expect(noms.filter((n) => n.endsWith('.png'))).toHaveLength(5);
  expect(noms.filter((n) => n.endsWith('.pdf'))).toHaveLength(2);
  for (const n of noms.filter((x) => x.endsWith('.png'))) {
    const f = n.match(/-(a4|a3|post|quadrat|story)-/)[1];
    const mida = midaImatge(Buffer.from(await z.file(n).async('uint8array')));
    expect([mida.w, mida.h], n).toEqual(FORMATS[f].exporta.png);
  }
});

test('un enllaç copiat amb textos reprodueix el mateix disseny', async ({ page, context }) => {
  await obri(page);
  await tria(page, 'Plantilla', 'Mobilització');
  await tria(page, 'Format', 'Quadrat');
  await page.getByRole('group', { name: 'Tema' }).getByRole('radio', { name: 'Blanc' }).check();
  await espera(page);
  await page.getByLabel('Titular').fill('Bloc *combatiu*');
  await page.getByLabel('Data o número', { exact: true }).fill('1M');
  await page.waitForTimeout(200);
  await espera(page);
  await page.getByLabel('Inclou els textos que has escrit').check();
  await page.getByRole('button', { name: "Copia l'enllaç" }).click();
  const url = await page.locator('#caixa-enllac').textContent();
  const svgA = await page.locator('#previ svg').innerHTML();
  const nova = await context.newPage();
  await nova.goto(url);
  await nova.waitForFunction(() => window.__editor?.llest === true);
  expect(await nova.locator('#previ svg').innerHTML()).toBe(svgA);
});

test('es desa sol i «Comença de zero» torna a l’exemple', async ({ page }) => {
  await obri(page);
  await page.getByLabel('A càrrec de (nom)').fill('Maria Pérez');
  await page.waitForTimeout(250);
  await page.reload();
  await page.waitForFunction(() => window.__editor?.llest === true);
  await expect(page.getByLabel('A càrrec de (nom)')).toHaveValue('Maria Pérez');
  page.once('dialog', (d) => d.accept());
  await page.getByRole('button', { name: 'Comença de zero' }).click();
  await espera(page);
  await expect(page.getByLabel('A càrrec de (nom)')).toHaveValue('Raúl Beltrán');
});

test('mòbil: sense scroll horitzontal, previsualització plegable i descàrrega', async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2, acceptDownloads: true });
  const page = await ctx.newPage();
  await obri(page);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  await page.screenshot({ path: 'captures/editor/mobil-inici.png' });
  // la previsualització es queda dalt quan es baixa al formulari
  await page.getByLabel('Lloc').scrollIntoViewIfNeeded();
  const dalt = await page.locator('.previ-enganxat').boundingBox();
  expect(dalt.y).toBeLessThanOrEqual(1);
  await page.screenshot({ path: 'captures/editor/mobil-formulari.png' });
  await page.getByRole('button', { name: 'Amaga la previsualització' }).click();
  await expect(page.locator('#escenari')).toBeHidden();
  await page.getByRole('button', { name: 'Mostra la previsualització' }).click();
  await expect(page.locator('#escenari')).toBeVisible();
  await tria(page, 'Format', 'Post 4:5');
  const d = await baixa(page);
  expect(midaImatge(d.buf)).toEqual({ tipus: 'png', w: 1080, h: 1350 });
  await ctx.close();
});

test('les sis plantilles en tots els temes: contrast, roig ≤ 25% en Blanc i res fora', async ({ page }) => {
  test.setTimeout(300_000);
  await obri(page);
  const temes = [
    ['Roig', null, false],
    ['Invertit', 'Crema', false],
    ['Invertit', 'Blanc', false],
    ['Blanc', null, false],
    ['Roig', null, true],
  ];
  for (const [id, nom] of Object.entries(PLANTILLES)) {
    await tria(page, 'Plantilla', nom);
    for (const [tema, paper, bn] of temes) {
      await page.getByRole('group', { name: 'Tema' }).getByRole('radio', { name: tema }).check();
      if (paper) await page.getByRole('group', { name: 'Paper' }).getByRole('radio', { name: paper }).check();
      const bnCaixa = page.getByLabel('Versió B/N per fotocopiar');
      if (bn) await bnCaixa.check();
      else await bnCaixa.uncheck();
      await espera(page);
      for (const f of ['a4', 'post', 'story']) {
        await tria(page, 'Format', nomFormat(f));
        const etiqueta = `${id} ${tema}${paper ? `-${paper}` : ''}${bn ? ' B/N' : ''} ${f}`;
        expect(await page.locator('#avisos .avis').allTextContents(), etiqueta).toEqual([]);
        const { errors } = await revisaContrast(page, formatDeLayout(f).w, '#previ svg');
        expect(errors, `${etiqueta}: contrast`).toEqual([]);
        expect(await revisaLimits(page, f, '#previ svg'), `${etiqueta}: fora`).toEqual([]);
        if (f === 'post') await page.locator('#previ svg').screenshot({ path: `captures/editor-temes/${id}-${tema.toLowerCase()}${paper ? `-${paper.toLowerCase()}` : ''}${bn ? '-bn' : ''}.png` });
      }
    }
    await page.getByLabel('Versió B/N per fotocopiar').uncheck();
    await page.getByRole('group', { name: 'Tema' }).getByRole('radio', { name: 'Roig' }).check();
  }
});

test('mobilització: es pot llevar el 3D i la imatge ocupa tot l’ample', async ({ page }) => {
  await obri(page);
  await tria(page, 'Plantilla', 'Mobilització');
  const ampleImatge = () =>
    page.evaluate(() => {
      const svg = document.querySelector('#previ svg');
      const r = svg.getBoundingClientRect();
      const k = svg.viewBox.baseVal.width / r.width;
      const im = svg.querySelector('[data-foto] image').getBoundingClientRect();
      return { x: (im.left - r.left) * k, w: im.width * k };
    });
  for (const f of ['a4', 'post', 'story']) {
    await tria(page, 'Format', nomFormat(f));
    const area = (await import('../src/formats.js')).areaUtil((await import('../src/formats.js')).formatDeLayout(f));
    const im = await ampleImatge();
    expect(im.x, f).toBeCloseTo(area.x, 0);
    expect(im.w, f).toBeCloseTo(area.w, 0);
  }
  await tria(page, 'Format', 'A4 vertical');
  expect(await page.locator('#previ svg [data-il="data3d"]').count()).toBe(1);
  await page.getByLabel('Data o número en 3D (11N, 1M…)').uncheck();
  await espera(page);
  expect(await page.locator('#previ svg [data-il="data3d"]').count()).toBe(0);
  await expect(page.getByLabel('Data o número', { exact: true })).toHaveCount(0);
  const textos = await page.locator('#previ svg text').allTextContents();
  expect(textos).toContain('VAGA GENERAL');
  expect(await page.locator('#avisos .avis').count()).toBe(0);
  await page.locator('#previ svg').screenshot({ path: 'captures/editor/mobilitzacio-sense-3d-a4.png' });
  // sense imatge i sense 3D també queda bé
  await tria(page, 'Il·lustració', 'Sense imatge');
  expect(await page.locator('#avisos .avis').count()).toBe(0);
});

// ---------- Caixa de la imatge redimensionable ----------

const zonaImatge = (page) =>
  page.evaluate(() => {
    const z = window.__editor.ultim().zonesFoto[0];
    return { ...z };
  });
const centreImatge = (page) =>
  page.evaluate(() => {
    const b = document.querySelector('#previ svg [data-foto] image, #previ svg [data-il="espera-foto"]').getBoundingClientRect();
    return { x: b.left + b.width / 2, y: b.top + b.height / 2 };
  });
const centreTirador = (page, t) =>
  page.evaluate((t) => {
    const b = document.querySelector(`.marc-imatge .t-${t}`).getBoundingClientRect();
    return { x: b.left + b.width / 2, y: b.top + b.height / 2 };
  }, t);

async function arrossega(page, de, dx, dy) {
  await page.mouse.move(de.x, de.y);
  await page.mouse.down();
  await page.mouse.move(de.x + dx / 2, de.y + dy / 2, { steps: 4 });
  await page.mouse.move(de.x + dx, de.y + dy, { steps: 4 });
  await page.mouse.up();
  await espera(page);
}

test('caixa de la imatge: es selecciona, s’agranda, s’estreta, s’alinea i torna a la mida automàtica', async ({ page }) => {
  await obri(page);
  await tria(page, 'Plantilla', 'Mobilització');
  await expect(page.locator('.marc-imatge')).toBeHidden();
  const c = await centreImatge(page);
  await page.mouse.click(c.x, c.y);
  await expect(page.locator('.marc-imatge')).toBeVisible();
  await expect(page.locator('.marc-imatge .tirador')).toHaveCount(8);
  const abans = await zonaImatge(page);

  // més alta: tirador de baix cap avall
  await arrossega(page, await centreTirador(page, 's'), 0, 40);
  const alta = await zonaImatge(page);
  expect(alta.h).toBeGreaterThan(abans.h + 20);
  expect(await page.locator('#avisos .avis').count()).toBe(0);

  // no pot créixer tant que el text no càpiga: s'atura en una mida vàlida
  await arrossega(page, await centreTirador(page, 's'), 0, 900);
  expect(await page.locator('#avisos .avis').count()).toBe(0);
  expect(await revisaLimits(page, 'a4', '#previ svg')).toEqual([]);
  const maxima = await zonaImatge(page);
  expect(maxima.h).toBeGreaterThanOrEqual(alta.h);

  // més estreta: tirador de la dreta cap a l'esquerra; apareixen els botons d'alinear
  await arrossega(page, await centreTirador(page, 'e'), -120, 0);
  const estreta = await zonaImatge(page);
  expect(estreta.w).toBeLessThan(abans.w * 0.85);
  await expect(page.getByRole('button', { name: 'Caixa al centre' })).toBeVisible();
  await page.getByRole('button', { name: 'Caixa al centre' }).click();
  await espera(page);
  const centrada = await zonaImatge(page);
  const area = (await import('../src/formats.js')).areaUtil((await import('../src/formats.js')).FORMATS.a4);
  expect(centrada.x + centrada.w / 2).toBeCloseTo(area.x + area.w / 2, 0);
  await page.screenshot({ path: 'captures/editor/caixa-seleccionada.png' });

  // el marc no ix en el fitxer
  const svg = await page.locator('#previ svg').innerHTML();
  expect(svg).not.toContain('marc-imatge');

  // la mida es guarda per format: en post continua sent automàtica
  await tria(page, 'Format', 'Post 4:5');
  expect((await page.evaluate(() => window.__editor.estat.opcions.mobilitzacio.caixa)).post).toBeUndefined();
  await tria(page, 'Format', 'A4 vertical');

  // «Mida automàtica»
  await page.mouse.click((await centreImatge(page)).x, (await centreImatge(page)).y);
  await page.getByRole('button', { name: 'Mida automàtica' }).click();
  await espera(page);
  const auto = await zonaImatge(page);
  expect(auto.w).toBeCloseTo(abans.w, 0);
  expect(auto.h).toBeCloseTo(abans.h, 0);

  // tocar fora la desselecciona
  await page.mouse.click(5, 5);
  await expect(page.locator('.marc-imatge')).toBeHidden();
});

test('caixa de la imatge al mòbil, amb el dit', async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  const page = await ctx.newPage();
  await obri(page);
  await tria(page, 'Plantilla', 'Xerrada / acte');
  const cdp = await ctx.newCDPSession(page);
  const toc = (type, punts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: punts.map(([x, y], id) => ({ x, y, id })) });
  const c = await centreImatge(page);
  await toc('touchStart', [[c.x, c.y]]);
  await toc('touchEnd', []);
  await expect(page.locator('.marc-imatge')).toBeVisible();
  const abans = await zonaImatge(page);
  const t = await centreTirador(page, 's');
  await toc('touchStart', [[t.x, t.y]]);
  for (let i = 1; i <= 6; i++) await toc('touchMove', [[t.x, t.y + i * 5]]);
  await toc('touchEnd', []);
  await espera(page);
  const despres = await zonaImatge(page);
  expect(despres.h).toBeGreaterThan(abans.h + 10);
  expect(await page.locator('#avisos .avis').count()).toBe(0);
  await page.screenshot({ path: 'captures/editor/caixa-mobil.png' });
  await ctx.close();
});


// ---------- Codi QR ----------

/** Llig el QR d'una imatge exportada (base64) amb jsQR dins del navegador. */
async function lligQr(page, b64) {
  await page.addScriptTag({ path: 'node_modules/jsqr/dist/jsQR.js' });
  return page.evaluate(async (b64) => {
    const img = new Image();
    img.src = `data:image/png;base64,${b64}`;
    await img.decode();
    const c = document.createElement('canvas');
    c.width = img.width;
    c.height = img.height;
    const x = c.getContext('2d');
    x.drawImage(img, 0, 0);
    const d = x.getImageData(0, 0, c.width, c.height);
    return window.jsQR(d.data, d.width, d.height)?.data ?? null;
  }, b64);
}

test('codi QR: es llig bé des del fitxer exportat, en tots els temes', async ({ page }) => {
  test.setTimeout(180_000);
  await obri(page);
  await page.getByRole('checkbox', { name: /Codi QR/ }).check();
  await espera(page);
  const url = 'https://exemple.org/inscripcio?acte=xerrada';
  await page.getByLabel('Enllaç', { exact: true }).fill(url);
  await page.getByLabel('Text al costat (opcional)').fill('Inscriu-te ací');
  await espera(page);
  expect(await page.locator('#previ svg [data-qr]').count()).toBe(1);
  expect(await page.locator('#avisos .avis').count()).toBe(0);
  for (const [tema, bn] of [['Roig', false], ['Invertit', false], ['Blanc', false], ['Roig', true]]) {
    await page.getByRole('group', { name: 'Tema' }).getByRole('radio', { name: tema }).check();
    const caixa = page.getByLabel('Versió B/N per fotocopiar');
    if (bn) await caixa.check();
    else await caixa.uncheck();
    await espera(page);
    for (const f of ['post', 'a4']) {
      const [a] = await page.evaluate((f) => window.__editor.arxius(f, 'png'), f);
      expect(await lligQr(page, a.b64), `${tema}${bn ? ' B/N' : ''} ${f}`).toBe(url);
    }
  }
  await page.locator('#previ svg').screenshot({ path: 'captures/editor/qr-bn.png' });
});

// ---------- Carrusel ----------

test('carrusel: diapositives, comptador, descàrrega en .zip i PDF de diverses pàgines, enllaç', async ({ page, context }) => {
  test.setTimeout(240_000);
  await obri(page);
  await tria(page, 'Format', 'Post 4:5');
  expect(await page.locator('#previ svg [data-comptador]').count()).toBe(0);
  await page.getByRole('button', { name: '+ Diapositiva' }).click();
  await espera(page);
  await tria(page, 'Plantilla', 'Cita o lema');
  await page.getByLabel('Frase o lema').fill('Ens volem *vives*');
  await espera(page);
  // comptador en la segona (l'última: sense «llisca»)
  expect(await page.locator('#previ svg [data-comptador]').textContent()).toBe('2/2');
  await page.getByRole('button', { name: '1 · Xerrada / acte' }).click();
  await espera(page);
  expect(await page.locator('#previ svg [data-comptador]').textContent()).toBe('1/2 · LLISCA →');
  // els textos de cada diapositiva són seus
  await expect(page.getByLabel('Titular')).toHaveValue(/Aturem-ho tot/);
  await page.getByRole('button', { name: '2 · Cita o lema' }).click();
  await espera(page);
  await expect(page.getByLabel('Frase o lema')).toHaveValue('Ens volem *vives*');
  await page.screenshot({ path: 'captures/editor/carrusel.png' });
  // en A4 no hi ha comptador
  await tria(page, 'Format', 'A4 vertical');
  expect(await page.locator('#previ svg [data-comptador]').count()).toBe(0);
  await tria(page, 'Format', 'Post 4:5');
  // descàrrega: un .zip amb les dues
  const d = await baixa(page);
  expect(d.nom).toMatch(/^coordinadora-carrusel-post-.*\.zip$/);
  const JSZip = (await import('jszip')).default;
  const noms = Object.keys((await JSZip.loadAsync(d.buf)).files).sort();
  expect(noms).toEqual([expect.stringMatching(/-post-.*-01\.png$/), expect.stringMatching(/-post-.*-02\.png$/)]);
  // PDF: una pàgina per diapositiva
  await page.getByRole('group', { name: "Tipus d'arxiu" }).getByRole('button', { name: 'PDF' }).click();
  const p = await baixa(page);
  expect(p.buf.toString('latin1').match(/\/Type \/Page\b/g)).toHaveLength(2);
  // l'enllaç amb textos porta les dues diapositives
  await page.getByLabel('Inclou els textos que has escrit').check();
  await page.getByRole('button', { name: "Copia l'enllaç" }).click();
  const url = await page.locator('#caixa-enllac').textContent();
  const nova = await context.newPage();
  await nova.goto(url);
  await nova.waitForFunction(() => window.__editor?.llest === true);
  await expect(nova.getByRole('button', { name: '1 · Xerrada / acte' })).toBeVisible();
  await expect(nova.getByRole('button', { name: '2 · Cita o lema' })).toBeVisible();
  // esborrar torna a una sola peça
  await page.getByRole('button', { name: 'Esborra la diapositiva' }).click();
  await espera(page);
  await expect(page.locator('#diapos .diapo[data-diapo]')).toHaveCount(1);
  expect(await page.locator('#previ svg [data-comptador]').count()).toBe(0);
});

// ---------- Logo i silueta (guia d'estil v2) ----------

test('logo: B al peu per defecte, D a la capçalera si es tria, mai tots dos', async ({ page }) => {
  await obri(page);
  for (const id of Object.keys(PLANTILLES)) {
    await tria(page, 'Plantilla', PLANTILLES[id]);
    expect(await page.locator('#previ svg [data-logo="B"]').count(), id).toBe(1);
    expect(await page.locator('#previ svg [data-logo="D"]').count(), id).toBe(0);
  }
  // la firma de text ja no hi és
  expect(await page.locator('#previ svg text').allTextContents()).not.toContain('COORDINADORA LLIBERTÀRIA DE CASTELLÓ');
  await tria(page, 'Plantilla', 'Convocatòria amb foto');
  await tria(page, 'Posició del logo', 'A la capçalera');
  for (const f of ['a4', 'post', 'story']) {
    await tria(page, 'Format', nomFormat(f));
    expect(await page.locator('#previ svg [data-logo="D"]').count(), f).toBe(1);
    expect(await page.locator('#previ svg [data-logo="B"]').count(), f).toBe(0);
    expect(await page.locator('#avisos .avis').count(), f).toBe(0);
    expect(await revisaLimits(page, f, '#previ svg'), f).toEqual([]);
    // el logo pren la tinta del tema
    expect(await page.locator('#previ svg [data-logo="D"]').getAttribute('fill')).toBe('#1D1E5E');
  }
  await expect(page).toHaveURL(/logo=capcalera/);
  await page.getByRole('group', { name: 'Tema' }).getByRole('radio', { name: 'Invertit' }).check();
  await espera(page);
  expect(await page.locator('#previ svg [data-logo="D"]').getAttribute('fill')).toBe('#F1ECE2');
  await page.locator('#previ svg').screenshot({ path: 'captures/editor/logo-D-invertit.png' });
});

test('silueta: la bandada de la galeria ix en tinta plana, sense trama', async ({ page }) => {
  await obri(page);
  await tria(page, 'Plantilla', 'Mobilització');
  await page.getByRole('group', { name: 'Imatges de la galeria' }).getByRole('button', { name: 'Bandada' }).click();
  await espera(page);
  // en silueta no hi ha punts de trama: la tinta forma taques contínues (poques transicions per fila)
  const transicions = await page.evaluate(async () => {
    const capa = window.__editor.ultim().capa;
    const img = new Image();
    img.src = capa.href;
    await img.decode();
    const c = document.createElement('canvas');
    c.width = img.width;
    c.height = img.height;
    const x = c.getContext('2d');
    x.drawImage(img, 0, 0);
    const d = x.getImageData(0, 0, c.width, c.height).data;
    let t = 0;
    let tinta = 0;
    for (let y = 0; y < c.height; y += 3) {
      for (let xx = 1; xx < c.width; xx++) {
        const a = d[(xx + y * c.width) * 4 + 3] > 127;
        const b = d[(xx - 1 + y * c.width) * 4 + 3] > 127;
        if (a !== b) t++;
        if (a) tinta++;
      }
    }
    return { perTinta: t / Math.max(1, tinta) };
  });
  // amb trama, cada punt fa 2 transicions per a molt pocs píxels de tinta; en silueta, la ràtio és molt més baixa
  expect(transicions.perTinta).toBeLessThan(0.2);
  await page.locator('#previ svg').screenshot({ path: 'captures/editor/silueta-bandada.png' });
});
