// Genera la imatge per a compartir l'enllaç (public/og-image.png, 1200×630) amb el colom volant en riso
// i les fonts i colors de l'editor. Es dibuixa a 2× i després es redueix (amb Python/Pillow) perquè
// els punts de la trama queden nets.
// Ús: node scripts/identitat.mjs   (després: python3 scripts/identitat.py)
import { chromium } from '@playwright/test';
import { readFileSync, mkdirSync } from 'node:fs';
import { PALETA } from '../src/tokens.js';
import { LOGO_B, LOGO_D } from '../src/logos.js';

const arrel = decodeURIComponent(new URL('..', import.meta.url).pathname);
const b64 = (f) => readFileSync(`${arrel}${f}`).toString('base64');
const fonts = [800, 900]
  .map((p) => `@font-face{font-family:Archivo;font-weight:${p};src:url(data:font/woff2;base64,${b64(`public/fonts/archivo-${p}.woff2`)})}`)
  .join('');
const colom = b64('public/galeria/riso/colom-volant.png'); // 1100×615, tinta blava sobre transparent

/** Logo B (horitzontal) centrat en x, amb el dibuix de `ample` px i la línia de dalt en y. */
function logoB(cx, y, ample) {
  const [vx, vy, vw] = LOGO_B.viewBox;
  const s = ample / (vw + 2 * vx);
  return `<g transform="translate(${cx - ample / 2} ${y}) scale(${s})" fill="${PALETA.blau}">${LOGO_B.camins.map((c) => `<path d="${c.d}"${c.regla ? ` fill-rule="${c.regla}"` : ''}${c.transform ? ` transform="${c.transform}"` : ''}/>`).join('')}</g>`;
}

const W = 2400;
const H = 1260;
const { roig, blau } = PALETA;
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <style>${fonts} text{font-family:Archivo}</style>
  <rect width="${W}" height="${H}" fill="${roig}"/>
  <rect width="52" height="${H}" fill="${blau}"/>
  <rect x="${W - 52}" width="52" height="${H}" fill="${blau}"/>
  <image href="data:image/png;base64,${colom}" x="1480" y="360" width="860" height="481" preserveAspectRatio="xMidYMid meet"/>
  <text x="150" y="250" font-weight="800" font-size="56" letter-spacing="3" fill="${blau}">EDITOR DE CARTELLS I XARXES</text>
  <text x="140" y="520" font-weight="900" font-size="250" letter-spacing="-10" fill="${blau}">PLANTILLES</text>
  <g transform="rotate(-2 600 690)">
    <rect x="150" y="600" width="1180" height="170" fill="${blau}"/>
    <text x="190" y="730" font-weight="900" font-size="128" letter-spacing="-5" fill="${roig}">LLIBERTÀRIES</text>
  </g>
  <text x="150" y="1000" font-weight="800" font-size="58" letter-spacing="1" fill="${blau}">Tria la plantilla, posa-hi la informació</text>
  <text x="150" y="1075" font-weight="800" font-size="58" letter-spacing="1" fill="${blau}">i descarrega el cartell.</text>
  ${logoB(W / 2, 1130, 1100)}
</svg>`;

mkdirSync(`${arrel}captures`, { recursive: true });
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: W, height: H } });
await p.setContent(`<style>html,body{margin:0}</style>${svg}`);
await p.evaluate(() => document.fonts.ready);
await p.waitForTimeout(300);
await p.locator('svg').screenshot({ path: `${arrel}captures/og-2x.png` });

// Imatge per a compartir la guia d'estil (public/og-guia.png): com la portada de la guia, la bandada
// en silueta i el logotip principal (D) gran, amb la banda «GUIA D'ESTIL».
const bandada = b64('public/galeria/web/bandada-blau.png'); // 2800×976
const [dx, dy, dw, dh] = LOGO_D.viewBox;
const dAmple = 1500;
const dS = dAmple / (dw + 2 * dx);
const logoD = `<g transform="translate(150 ${700 - dy * dS}) scale(${dS})" fill="${blau}">${LOGO_D.camins
  .map((c) => `<path d="${c.d}"${c.regla ? ` fill-rule="${c.regla}"` : ''}${c.transform ? ` transform="${c.transform}"` : ''}/>`)
  .join('')}</g>`;
const svgGuia = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <style>${fonts} text{font-family:Archivo}</style>
  <rect width="${W}" height="${H}" fill="${roig}"/>
  <rect width="52" height="${H}" fill="${blau}"/>
  <rect x="${W - 52}" width="52" height="${H}" fill="${blau}"/>
  <image href="data:image/png;base64,${bandada}" x="600" y="10" width="1760" height="613" preserveAspectRatio="xMidYMid meet"/>
  <text x="150" y="150" font-weight="900" font-size="48" letter-spacing="4" fill="${blau}">PROPOSTA · NOVEMBRE 2026</text>
  ${logoD}
  <g transform="rotate(-2 520 1140)">
    <rect x="150" y="1080" width="770" height="118" fill="${blau}"/>
    <text x="186" y="1172" font-weight="900" font-size="92" letter-spacing="-3" fill="${roig}" textLength="700" lengthAdjust="spacingAndGlyphs">GUIA D'ESTIL</text>
  </g>
  <text x="970" y="1170" font-weight="900" font-size="58" letter-spacing="1" fill="${blau}">IDENTITAT GRÀFICA · V2</text>
</svg>`;
await p.setContent(`<style>html,body{margin:0}</style>${svgGuia}`);
await p.evaluate(() => document.fonts.ready);
await p.waitForTimeout(300);
await p.locator('svg').screenshot({ path: `${arrel}captures/og-guia-2x.png` });

// icones: símbol G (guia v2). Favicon: el quadrat sencer; perfil/mòbil: G al 60% sobre roig.
for (const [fitxer, mida, svgFont] of [
  ['icona-g-48.png', 48, 'public/logos/icona-color.svg'],
  ['icona-g-32.png', 32, 'public/logos/icona-color.svg'],
  ['icona-g-16.png', 16, 'public/logos/icona-color.svg'],
  ['apple-touch-icon.png', 180, 'public/logos/icona-perfil-sobre-roig.svg'],
  ['icona-192.png', 192, 'public/logos/icona-perfil-sobre-roig.svg'],
  ['icona-512.png', 512, 'public/logos/icona-perfil-sobre-roig.svg'],
]) {
  await p.setViewportSize({ width: mida, height: mida });
  const svgIcona = readFileSync(`${arrel}${svgFont}`, 'utf8').replace('<svg ', `<svg width="${mida}" height="${mida}" `);
  await p.setContent(`<style>html,body{margin:0}</style>${svgIcona}`);
  await p.locator('svg').screenshot({ path: `${arrel}captures/${fitxer}`, omitBackground: false });
}
await b.close();
console.log('fet: captures/og-2x.png');
