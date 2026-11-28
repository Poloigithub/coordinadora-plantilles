import { carregaFonts } from './core/fonts.js';
import { renderitza } from './core/render.js';
import { ORDRE_FORMATS } from './formats.js';
import { combinacions, PALETA } from './tokens.js';
import prova from './plantilles/prova.js';

const $ = (id) => document.getElementById(id);
const hex = (llista, id) => llista.find((c) => c.id === id).hex;

async function inici() {
  await carregaFonts();
  $('estat').textContent = 'Fonts carregades';

  const resultats = {};
  $('previsualitzacions').innerHTML = ORDRE_FORMATS.map((id) => {
    const r = renderitza(prova, prova.exemple, id);
    resultats[id] = r;
    const avis = r.avisos.length ? ` · <span class="avis">${r.avisos.length} avís</span>` : '';
    return `<figure data-format="${id}">${r.svg}<figcaption>${r.format.nom.va} · ${r.format.w}×${r.format.h}${avis}</figcaption></figure>`;
  }).join('');

  $('paleta').innerHTML = combinacions()
    .map(
      (p) => `<li style="background:${hex(PALETA.ground, p.ground)};color:${hex(PALETA.ink, p.ink)}">
        ${p.ground} + ${p.ink}<small>${p.ratio.toFixed(2)}:1 · ${p.xicotet ? 'tot el text' : 'només text gran'}</small></li>`,
    )
    .join('');

  window.__coordinadora = { resultats, llest: true };
}

inici().catch((e) => {
  $('estat').textContent = `Error: ${e.message}`;
  console.error(e);
});
