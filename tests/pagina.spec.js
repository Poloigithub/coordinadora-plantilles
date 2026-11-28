// La pàgina carrega, les fonts arriben i no hi ha scroll horitzontal (390 px inclosos).
import { test, expect } from '@playwright/test';
import { esperaLlest } from './ajudes.js';

test('carrega sense errors ni scroll horitzontal', async ({ page }, info) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await esperaLlest(page);
  await expect(page.locator('#estat')).toHaveText('Fonts carregades');
  expect(errors).toEqual([]);
  const scroll = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(scroll).toBeLessThanOrEqual(0);
  const fonts = await page.evaluate(() => [600, 800, 900].map((p) => document.fonts.check(`${p} 20px Archivo`)));
  expect(fonts).toEqual([true, true, true]);
  await page.screenshot({ path: `captures/fase0/pagina-${info.project.name}.png`, fullPage: true });
});
