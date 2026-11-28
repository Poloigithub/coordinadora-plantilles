// Proves sense navegador: contrast i mesura de text amb les fonts reals.
import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import opentype from 'opentype.js';
import { contrast, combinacions, PALETA } from '../src/tokens.js';
import { registraFonts, amplada, autofit } from '../src/core/text.js';

const hex = (l, id) => PALETA[l].find((c) => c.id === id).hex;

test.beforeAll(() => {
  const f = (p) => opentype.parse(readFileSync(new URL(`../public/fonts/archivo-${p}.ttf`, import.meta.url)).buffer);
  registraFonts({ 600: f(600), 800: f(800), 900: f(900) });
});

test('contrastos de la paleta', () => {
  expect(contrast(hex('ground', 'roig'), hex('ink', 'blau'))).toBeCloseTo(3.58, 1);
  expect(contrast(hex('ground', 'groc'), hex('ink', 'blau'))).toBeGreaterThan(8);
  expect(contrast(PALETA.paper.hex, hex('ink', 'blau'))).toBeGreaterThan(12);
  const combos = combinacions();
  expect(combos.every((c) => c.ratio >= 3)).toBe(true);
  // roig + blau només per a text gran; taronja i groc per a tot
  expect(combos.find((c) => c.ground === 'roig' && c.ink === 'blau').xicotet).toBe(false);
  expect(combos.find((c) => c.ground === 'taronja' && c.ink === 'blau').xicotet).toBe(true);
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
