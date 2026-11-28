// Proves sense navegador: temes, contrast, mesura de text i paritat del port riso amb riso.py.
import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import opentype from 'opentype.js';
import { contrast, PALETA, TEMES, tema, midaMinimaText } from '../src/tokens.js';
import { registraFonts, amplada, autofit } from '../src/core/text.js';
import { FORMATS } from '../src/formats.js';
import { referencia, portJs, coincidencia, comparaCobertura } from './riso-referencia.js';

test.beforeAll(() => {
  const f = (p) => opentype.parse(readFileSync(new URL(`../public/fonts/archivo-${p}.ttf`, import.meta.url)).buffer);
  registraFonts({ 600: f(600), 800: f(800), 900: f(900) });
});

const ROLS = ['ground', 'ink', 'paper', 'bandBg', 'bandFg', 'box1Bg', 'box1Fg', 'box2Bg', 'box2Fg', 'box2Border', 'bars', 'accent', 'accentFg', 'photoInk', 'flagRed', 'halftone'];
const VARIANTS = [
  { tema: 'roig' },
  { tema: 'invertit', paper: 'crema' },
  { tema: 'invertit', paper: 'blanc' },
  { tema: 'blanc' },
];

test('paleta tancada: només quatre colors i cap color fora d’ella en cap tema', () => {
  expect(Object.values(PALETA).sort()).toEqual(['#1D1E5E', '#E63A2E', '#F1ECE2', '#FFFFFF'].sort());
  for (const v of VARIANTS) {
    const t = tema(v);
    for (const r of ROLS) expect(Object.values(PALETA), `${v.tema}.${r}`).toContain(t[r]);
  }
  expect(TEMES.map((t) => t.id)).toEqual(['roig', 'invertit', 'blanc']);
});

test('crema i blanc no es combinen en la mateixa peça; el tema Blanc no usa crema', () => {
  for (const v of VARIANTS) {
    const colors = new Set(ROLS.map((r) => tema(v)[r]));
    expect(colors.has(PALETA.crema) && colors.has(PALETA.blanc), JSON.stringify(v)).toBe(false);
  }
  expect(new Set(ROLS.map((r) => tema({ tema: 'blanc' })[r])).has(PALETA.crema)).toBe(false);
});

test('B/N: tintes a negre, fons i paper a blanc, teles roges a ratlles', () => {
  for (const v of VARIANTS) {
    const t = tema({ ...v, bn: true });
    expect(t.ground).toBe('#FFFFFF');
    expect(t.ink).toBe('#000000');
    expect(t.flagRed).toBe('url(#ratlles-bn)');
    for (const r of ROLS.filter((x) => x !== 'flagRed')) expect(['#000000', '#FFFFFF']).toContain(t[r]);
  }
});

test('contrast de les parelles de text de cada tema (3:1 gran, i 4,5:1 si el component permet text xicotet)', () => {
  const parelles = [
    ['ink', 'ground'],
    ['bandFg', 'bandBg'],
    ['box1Fg', 'box1Bg'],
    ['box2Fg', 'box2Bg'],
    ['accentFg', 'accent'],
  ];
  for (const v of [...VARIANTS, ...VARIANTS.map((x) => ({ ...x, bn: true }))]) {
    const t = tema(v);
    for (const [fg, bg] of parelles) {
      const r = contrast(t[fg], t[bg]);
      expect(r, `${JSON.stringify(v)} ${fg}/${bg}`).toBeGreaterThanOrEqual(3);
      // si no arriba a 4,5:1, el component obliga a text gran (≥ 3% de l'ample)
      const minim = midaMinimaText(t[fg], t[bg], FORMATS.a4);
      if (r < 4.5) expect(minim).toBeGreaterThanOrEqual(Math.ceil(794 * 0.03));
    }
  }
  expect(contrast(PALETA.roig, PALETA.blau)).toBeCloseTo(3.58, 1);
  expect(contrast(PALETA.blanc, PALETA.roig)).toBeCloseTo(4.2, 1);
});

test('amplada lineal i auto-fit', () => {
  const a = amplada('COLUMNA', { mida: 100, espaiat: -0.04 });
  const b = amplada('COLUMNA', { mida: 200, espaiat: -0.04 });
  expect(b / a).toBeCloseTo(2, 5);
  const { mida, cap } = autofit('COLUMNA', { ampleMax: 600, max: 400, min: 40 });
  expect(cap).toBe(true);
  expect(amplada('COLUMNA', { mida, espaiat: -0.04 })).toBeLessThanOrEqual(600);
  expect(autofit('PARAULAMOLTLLARGAQUENOCAP', { ampleMax: 200, max: 400, min: 40 }).cap).toBe(false);
});

test.describe('paritat amb scripts/referencia/riso.py (mateixa entrada)', () => {
  test('part determinista (sense soroll): coincidència píxel a píxel ≥ 99,5%', () => {
    const r = referencia('tests/fixtures/carrer.jpg', { senseSoroll: true });
    const js = portJs(r.entrada, r.w, r.h, { gra: 0, vora: { soroll: 0 } });
    expect(coincidencia(r.tinta, js)).toBeGreaterThanOrEqual(0.995);
  });
  test('amb gra: la cobertura de tinta per blocs es correspon', () => {
    const r = referencia('tests/fixtures/carrer.jpg');
    const c = comparaCobertura(r.tinta, portJs(r.entrada, r.w, r.h), r.w, r.h);
    expect(c.correlacio).toBeGreaterThanOrEqual(0.98);
    expect(c.difGlobal).toBeLessThanOrEqual(0.02);
  });
});

test('banda: els accents de les majúscules queden dins del rectangle', async () => {
  const { banda } = await import('../src/components/base.js');
  const { tema } = await import('../src/tokens.js');
  const { FORMATS, areaUtil } = await import('../src/formats.js');
  const f = FORMATS.a4;
  const b = banda(f, areaUtil(f), tema({ tema: 'roig' }), 'Llibertària', { max: 80 });
  const svg = b.dibuixa(100);
  const rect = svg.match(/<rect x="([\d.]+)" y="([\d.]+)" width="[\d.]+" height="([\d.]+)"/);
  const text = svg.match(/<text x="[\d.]+" y="([\d.]+)"[^>]*font-size="([\d.]+)"/);
  const yRect = +rect[2];
  const base = +text[1];
  const mida = +text[2];
  // l'accent arriba a ≈ 0,9 em per damunt de la línia base
  expect(base - mida * 0.9).toBeGreaterThanOrEqual(yRect);
});

test('logo: la banda conserva el gir de −2° dels SVG oficials', async () => {
  const { LOGO_B, LOGO_D } = await import('../src/logos.js');
  const { logo } = await import('../src/components/logo.js');
  const { tema } = await import('../src/tokens.js');
  const { FORMATS, areaUtil } = await import('../src/formats.js');
  for (const L of [LOGO_B, LOGO_D]) expect(L.camins.some((c) => /rotate\(-2 /.test(c.transform ?? ''))).toBe(true);
  for (const t of ['B', 'D']) {
    const svg = logo(FORMATS.a4, areaUtil(FORMATS.a4), tema(), t).dibuixa(0);
    expect(svg, t).toMatch(/<path[^>]*transform="rotate\(-2 /);
  }
});
