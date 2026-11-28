// Regenera les versions en riso de la galeria (public/galeria/riso/*.png, tinta blava sobre transparent)
// i les miniatures del selector (public/galeria/mini/*.jpg, sobre roig), amb el procés de l'editor.
// Cal el servidor de previsualització en marxa: npm run build && npm run preview
// Ús: node scripts/galeria-riso.mjs
import { chromium } from '@playwright/test';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { GALERIA } from '../src/galeria.js';

const arrel = decodeURIComponent(new URL('..', import.meta.url).pathname);
mkdirSync(`${arrel}public/galeria/riso`, { recursive: true });
mkdirSync(`${arrel}public/galeria/mini`, { recursive: true });

const b = await chromium.launch();
const p = await b.newPage();
await p.goto('http://localhost:4173/prova-riso.html');
await p.waitForFunction(() => window.__riso?.llest);
for (const g of GALERIA) {
  const b64 = readFileSync(`${arrel}public/galeria/${g.fitxer}`).toString('base64');
  const js = await p.evaluate(([b, fonsBlanc]) => window.__riso.tintaDirecta(b, { fonsBlanc }), [b64, g.fonsBlanc]);
  const [riso, mini] = await p.evaluate(({ w, h, rgba }) => {
    const bin = atob(rgba);
    const a = new Uint8ClampedArray(bin.length);
    for (let i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i);
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    c.getContext('2d').putImageData(new ImageData(a, w, h), 0, 0);
    const m = document.createElement('canvas');
    const k = 360 / Math.max(w, h);
    m.width = Math.round(w * k);
    m.height = Math.round(h * k);
    const x = m.getContext('2d');
    x.fillStyle = '#E63A2E';
    x.fillRect(0, 0, m.width, m.height);
    x.imageSmoothingQuality = 'high';
    x.drawImage(c, 0, 0, m.width, m.height);
    return [c.toDataURL('image/png').split(',')[1], m.toDataURL('image/jpeg', 0.85).split(',')[1]];
  }, js);
  writeFileSync(`${arrel}public/galeria/riso/${g.id}.png`, Buffer.from(riso, 'base64'));
  writeFileSync(`${arrel}public/galeria/mini/${g.id}.jpg`, Buffer.from(mini, 'base64'));
  console.log(g.id, `${js.w}×${js.h}`);
}
await b.close();
