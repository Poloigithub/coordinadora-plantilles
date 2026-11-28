// Pàgina de prova de la «Foto en riso»: carrega una foto, la processa i la col·loca en un cartell de prova.
import { carregaFonts } from './core/fonts.js';
import { renderitza } from './core/render.js';
import { avisosDeRender } from './core/analisi.js';
import { FORMATS, ORDRE_FORMATS } from './formats.js';
import { llegixEstat, escriuEstat } from './editor/estat.js';
import { muntaSelectorTema } from './editor/selector-tema.js';
import { muntaCampFoto, gestosFoto } from './editor/camp-foto.js';
import { FotoRiso, CarregaAnullada } from './foto/index.js';
import prova from './plantilles/prova.js';

const $ = (id) => document.getElementById(id);

let estat = { ...llegixEstat(), format: llegixEstat().format ?? 'post' };
const foto = new FotoRiso();
let fitxer = null;
let carregada = false;
let ultim = null; // últim render (per als gestos)
let enCurs = false;
let pendent = false;

const dades = () => ({ ...prova.exemple, caixes: prova.exemple.caixes.slice(0, 1), foto: true });

/** Densitat de píxels de la previsualització: com l'exportació en xarxes, ×2 en impresos. */
const densitatPrevi = (f) => (FORMATS[f].tipus === 'impres' || FORMATS[f].layoutDe ? 2 : 1);
/** Densitat de l'exportació: píxels d'exportació per unitat del layout (A4 300 ppp → 2480/794). */
export const densitatExport = (f, layout) => FORMATS[f].exporta.png[0] / layout.w;

async function capaPer(r, k) {
  const zona = r.zonesFoto[0];
  if (!carregada || !zona) return null;
  return foto.png(zona, { params: camp.params, col: camp.col, k, color: r.tema.photoInk });
}

async function refresca() {
  if (enCurs) {
    pendent = true;
    return;
  }
  enCurs = true;
  try {
    do {
      pendent = false;
      escriuEstat({ tema: estat.tema, paper: estat.paper, bn: estat.bn, format: estat.format });
      const opcions = { tema: estat.tema, paper: estat.paper, bn: estat.bn };
      const r0 = renderitza(prova, dades(), estat.format, opcions);
      const capa = await capaPer(r0, densitatPrevi(estat.format));
      const r = capa ? renderitza(prova, dades(), estat.format, { ...opcions, fotos: { principal: capa } }) : r0;
      ultim = { ...r, capa };
      $('previ').innerHTML = r.svg;
      const avisos = [...r.avisos, ...(await avisosDeRender(r))];
      $('avisos').innerHTML = avisos.map((a) => `<span class="avis" role="alert">${a.tipus === 'massa-roig' ? `Massa roig: ${Math.round(a.proporcio * 100)}% (màxim 25%)` : a.tipus}</span>`).join(' ');
    } while (pendent);
  } finally {
    enCurs = false;
  }
  window.__riso.llest = true;
}

async function carrega(f, mantenirFons) {
  fitxer = f;
  carregada = false;
  window.__riso.processada = false;
  try {
    const t0 = performance.now();
    await foto.carrega(f, { mantenirFons, onProgres: (p) => camp.progres(p) });
    carregada = true;
    camp.mostraControls();
    await refresca();
    camp.progres({});
    window.__riso.processada = true;
    window.__riso.temps = performance.now() - t0;
  } catch (e) {
    if (e instanceof CarregaAnullada) return; // n'ha arribat una altra: ja s'encarrega ella
    console.error(e);
    camp.progres({ fase: 'error', fet: `No s'ha pogut processar la foto: ${e.message}` });
    window.__riso.error = e.message;
  }
}

const camp = muntaCampFoto($('camp-foto'), {
  fitxer: (f, mantenir) => carrega(f, mantenir),
  fons: (mantenir) => fitxer && carrega(fitxer, mantenir),
  params: () => refresca(),
  col: () => refresca(),
});

function pintaFormats() {
  $('formats').innerHTML = ORDRE_FORMATS.map(
    (id) => `<button type="button" class="boto" data-format="${id}" aria-pressed="${estat.format === id}">${FORMATS[id].nom.va}</button>`,
  ).join('');
}

async function inici() {
  window.__riso = { llest: false };
  await carregaFonts();
  $('estat').textContent = 'Fonts carregades';
  muntaSelectorTema($('selector-tema'), estat, (nou) => {
    estat = { ...estat, ...nou };
    refresca();
  });
  pintaFormats();
  $('formats').addEventListener('click', (e) => {
    const b = e.target.closest('[data-format]');
    if (!b) return;
    estat.format = b.dataset.format;
    pintaFormats();
    refresca();
  });
  gestosFoto($('previ'), {
    svg: () => $('previ').querySelector('svg'),
    zona: () => (carregada ? ultim?.zonesFoto[0] : null),
    col: () => camp.col,
    onCol: (c) => {
      camp.posaCol(c);
      refresca();
    },
  });
  Object.assign(window.__riso, {
    /** Per a les proves: carrega uns bytes com si foren un fitxer pujat. */
    carregaBytes: (bytes, nom, mantenirFons) => carrega(new File([new Uint8Array(bytes)], nom, { type: 'image/jpeg' }), mantenirFons),
    /** Capa de la foto a la resolució d'exportació del format actual (la trama es recalcula). */
    exporta: async (formatId = estat.format) => {
      const opcions = { tema: estat.tema, paper: estat.paper, bn: estat.bn };
      const r = renderitza(prova, dades(), formatId, opcions);
      const k = densitatExport(formatId, r.layout);
      const c = await foto.capa(r.zonesFoto[0], { params: camp.params, col: camp.col, k, color: r.tema.photoInk });
      return { w: c.w, h: c.h, cela: c.cela, k, zona: r.zonesFoto[0], tinta: cobertura(c.rgba) };
    },
    capaActual: () => ultim?.capa,
    /** Per a la prova de paritat: el PNG retallat tal com ix del model. */
    retallPng: async () => (foto.retallat ? aBase64(new Uint8Array(await foto.retallat.arrayBuffer())) : null),
    /** Processa un PNG ja retallat (sense passar pel model) i torna la tinta a resolució de treball, sense transformar. */
    tintaDirecta: async (b64, { fonsBlanc = false } = {}) => {
      await foto.carrega(new File([deBase64(b64)], 'retall.png', { type: 'image/png' }), { mantenirFons: true, fonsBlanc });
      await foto.ajusta({});
      const { w, h } = foto.mida;
      const c = await foto.crida('trama', { zona: { x: 0, y: 0, w, h }, opcions: { k: 1, ajust: 'contain', celaBase: 6, ampleRef: w, angle: 45 } });
      return { w: c.w, h: c.h, rgba: aBase64(new Uint8Array(c.rgba)) };
    },
    posa: async (canvis) => {
      if (canvis.col) camp.posaCol(canvis.col);
      if (canvis.format) estat.format = canvis.format;
      await refresca();
    },
  });
  // getter de veritat (Object.assign copiaria només el valor del moment)
  Object.defineProperty(window.__riso, 'estat', { get: () => ({ ...estat, params: camp.params, col: camp.col }) });
  Object.defineProperty(window.__riso, 'foto', { get: () => ({ nom: foto.original?.name, mida: foto.mida, ajust: foto.ajust }) });
  await refresca();
}

function aBase64(bytes) {
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}
function deBase64(b64) {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function cobertura(rgba) {
  let n = 0;
  for (let i = 3; i < rgba.length; i += 4) n += rgba[i] > 127;
  return n / (rgba.length / 4);
}

inici().catch((e) => {
  $('estat').textContent = `Error: ${e.message}`;
  console.error(e);
});
