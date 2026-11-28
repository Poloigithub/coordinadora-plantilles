import { carregaFonts } from './core/fonts.js';
import { renderitza } from './core/render.js';
import { avisosDeRender, proporcioColor } from './core/analisi.js';
import { ORDRE_FORMATS } from './formats.js';
import { llegixEstat, escriuEstat } from './editor/estat.js';
import { muntaSelectorTema } from './editor/selector-tema.js';
import prova from './plantilles/prova.js';

const $ = (id) => document.getElementById(id);

const TEXT_AVIS = {
  desborda: 'No cap tot en vertical',
  'no-cap': 'Un text no cap ni a la mida mínima',
  'massa-roig': (a) => `Massa roig: ${Math.round(a.proporcio * 100)}% (màxim ${Math.round(a.limit * 100)}%)`,
};
const textAvis = (a) => (typeof TEXT_AVIS[a.tipus] === 'function' ? TEXT_AVIS[a.tipus](a) : TEXT_AVIS[a.tipus] ?? a.tipus);

let estat = llegixEstat();
let torn = 0;

async function pinta() {
  const meu = ++torn;
  escriuEstat({ tema: estat.tema, paper: estat.paper, bn: estat.bn });
  const resultats = {};
  $('previsualitzacions').innerHTML = ORDRE_FORMATS.map((id) => {
    const r = renderitza(prova, prova.exemple, id, estat);
    resultats[id] = r;
    return `<figure data-format="${id}">${r.svg}<figcaption>${r.format.nom.va} · ${r.format.w}×${r.format.h}<span class="avisos" data-avisos="${id}"></span></figcaption></figure>`;
  }).join('');
  for (const id of ORDRE_FORMATS) {
    const r = resultats[id];
    r.avisos = [...r.avisos, ...(await avisosDeRender(r))];
    if (meu !== torn) return;
    const lloc = document.querySelector(`[data-avisos="${id}"]`);
    if (lloc && r.avisos.length) lloc.innerHTML = r.avisos.map((a) => ` <span class="avis" role="alert">${textAvis(a)}</span>`).join('');
  }
  window.__coordinadora = { ...window.__coordinadora, resultats, estat, llest: true };
}

async function inici() {
  await carregaFonts();
  $('estat').textContent = 'Fonts carregades';
  muntaSelectorTema($('selector-tema'), estat, (nou) => {
    estat = { ...estat, ...nou };
    pinta();
  });
  window.__coordinadora = {
    renderitza: (formatId, opcions, dades = prova.exemple) => renderitza(prova, dades, formatId, opcions),
    proporcioColor,
  };
  addEventListener('hashchange', () => {
    estat = llegixEstat();
    pinta();
  });
  await pinta();
}

inici().catch((e) => {
  $('estat').textContent = `Error: ${e.message}`;
  console.error(e);
});
