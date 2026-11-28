// Dibuixa totes les plantilles en tots els formats i idiomes com a SVG (per a revisar-les ràpidament).
// Ús: node scripts/render-plantilles.mjs [carpeta]
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
const arrel = decodeURIComponent(new URL('..', import.meta.url).pathname).replace(/\/$/, '');
const opentype = (await import('opentype.js')).default;
const { registraFonts, estableixLlengua } = await import(arrel + '/src/core/text.js');
const { renderitza } = await import(arrel + '/src/core/render.js');
const { PLANTILLES } = await import(arrel + '/src/plantilles/index.js');
const { ORDRE_FORMATS } = await import(arrel + '/src/formats.js');
const f = (p) => opentype.parse(readFileSync(`${arrel}/public/fonts/archivo-${p}.ttf`).buffer);
registraFonts({ 600: f(600), 800: f(800), 900: f(900) });
const out = process.argv[2] ?? 'captures/svg'; mkdirSync(out, { recursive: true });
for (const [id, p] of Object.entries(PLANTILLES)) for (const fmt of ORDRE_FORMATS) for (const ll of ['va','es']) {
  estableixLlengua(ll);
  const d = { ...p.opcions, ...p.exemple[ll] };
  const r = renderitza(p, d, fmt, { idioma: ll });
  writeFileSync(`${out}/${id}-${fmt}-${ll}.svg`, r.svg);
  if (r.avisos.length) console.log(id, fmt, ll, JSON.stringify(r.avisos));
}
console.log('fet');
