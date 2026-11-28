// Editor de plantilles de la Coordinadora: tria plantilla i format, posa-hi els textos i descarrega.
import { carregaFonts } from '../core/fonts.js';
import { renderitza } from '../core/render.js';
import { avisosDeRender } from '../core/analisi.js';
import { estableixLlengua } from '../core/text.js';
import { FORMATS, ORDRE_FORMATS } from '../formats.js';
import { PLANTILLES, ORDRE_PLANTILLES } from '../plantilles/index.js';
import { llegixEstat, escriuEstat } from './estat.js';
import { muntaSelectorTema } from './selector-tema.js';
import { muntaCampFoto, gestosFoto } from './camp-foto.js';
import { FotoRiso, CarregaAnullada } from '../foto/index.js';
import { svgAImatge, svgsAPdf, zip, nomFitxer, descarrega, midaImatge } from '../export/exporta.js';

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const CLAU_DESAT = 'coordinadora-editor-v1';

const NOMS_IL = { casa: 'Casa', banderes: 'Banderes', foto: 'Foto en riso', cap: 'Sense imatge' };
const TEXT_AVIS = {
  desborda: 'No cap tot: escurça algun text o tria un format més alt.',
  'no-cap': 'Algun text no cap ni a la mida mínima: escurça’l.',
  'massa-roig': (a) => `Massa roig: ${Math.round(a.proporcio * 100)}% de la superfície (màxim ${Math.round(a.limit * 100)}%).`,
};

// ---------- Estat ----------

const INICIAL = {
  plantilla: 'xerrada',
  format: 'a4',
  idioma: 'va',
  edita: 'va',
  tema: 'roig',
  paper: 'crema',
  bn: false,
  sortida: 'png',
  textos: { va: {}, es: {} },
  opcions: {},
};

function llegixDesat() {
  try {
    return JSON.parse(localStorage.getItem(CLAU_DESAT)) ?? null;
  } catch {
    return null;
  }
}
function desa() {
  try {
    localStorage.setItem(CLAU_DESAT, JSON.stringify(S));
  } catch {
    /* sense emmagatzematge (navegació privada): no passa res */
  }
}

/** Estat inicial: URL > últim treball desat > valors per defecte. */
function estatInicial() {
  const desat = llegixDesat();
  const url = llegixEstat();
  const s = structuredClone({ ...INICIAL, ...(desat ?? {}) });
  if (location.hash.length > 1) {
    Object.assign(s, { tema: url.tema, paper: url.paper, bn: url.bn });
    if (PLANTILLES[url.p]) s.plantilla = url.p;
    if (FORMATS[url.f]) s.format = url.f;
    if (['va', 'es', 'both'].includes(url.lang)) s.idioma = url.lang;
    if (url.d) {
      try {
        const d = JSON.parse(url.d);
        if (d.textos) s.textos = { va: d.textos.va ?? {}, es: d.textos.es ?? {} };
        if (d.opcions) s.opcions = d.opcions;
      } catch {
        /* enllaç trencat: ignorem els textos */
      }
    }
  }
  s.edita = s.idioma === 'es' ? 'es' : s.idioma === 'va' ? 'va' : s.edita ?? 'va';
  return s;
}

let S = estatInicial();
const P = () => PLANTILLES[S.plantilla];
const opcionsP = () => ({ ...P().opcions, ...(S.opcions[S.plantilla] ?? {}) });
const dades = (ll) => ({ ...opcionsP(), ...P().exemple[ll], ...S.textos[ll] });
const llengues = () => (S.idioma === 'both' ? ['va', 'es'] : [S.idioma]);
const opcionsTema = (ll) => ({ tema: S.tema, paper: S.paper, bn: S.bn, idioma: ll });

function escriuUrl() {
  escriuEstat({ tema: S.tema, paper: S.paper, bn: S.bn, p: S.plantilla, f: S.format, lang: S.idioma });
}

// ---------- Foto ----------

const foto = new FotoRiso();
let fotoCarregada = false;
let campFoto = null;
const densitatPrevi = (formatId) => (FORMATS[formatId].tipus === 'impres' || FORMATS[formatId].layoutDe ? 2 : 1);
const densitatExport = (formatId, layout) => midaImatge(formatId).w / layout.w;

async function capaFoto(r, k) {
  const zona = r.zonesFoto[0];
  if (!fotoCarregada || !zona || !campFoto) return null;
  return foto.png(zona, { params: campFoto.params, col: campFoto.col, k, color: r.tema.photoInk });
}

/** Dibuixa una peça; si porta foto, hi calcula la capa de riso a la densitat demanada. */
async function dibuixa(ll, formatId, k) {
  estableixLlengua(ll);
  const p = P();
  const d = dades(ll);
  const r0 = renderitza(p, d, formatId, opcionsTema(ll));
  if (!r0.zonesFoto.length) return { ...r0, capa: null };
  const capa = await capaFoto(r0, k ?? densitatPrevi(formatId));
  if (!capa) return { ...r0, capa: null };
  return { ...renderitza(p, d, formatId, { ...opcionsTema(ll), fotos: { principal: capa } }), capa };
}

// ---------- Previsualització ----------

let ultim = null;
let enCurs = false;
let pendent = false;

async function refresca() {
  if (enCurs) {
    pendent = true;
    return;
  }
  enCurs = true;
  try {
    do {
      pendent = false;
      escriuUrl();
      desa();
      const r = await dibuixa(S.edita, S.format);
      ultim = r;
      $('previ').innerHTML = r.svg;
      const avisos = [...r.avisos, ...(await avisosDeRender(r))];
      if (d_il() === 'foto' && !fotoCarregada) avisos.push({ tipus: 'sense-foto' });
      $('avisos').innerHTML = avisos
        .map((a) => {
          if (a.tipus === 'sense-foto') return '<p class="avis-suau">Puja una foto en el pas 2.</p>';
          const t = TEXT_AVIS[a.tipus];
          return `<p class="avis" role="alert">${esc(typeof t === 'function' ? t(a) : t ?? a.tipus)}</p>`;
        })
        .join('');
    } while (pendent);
  } finally {
    enCurs = false;
  }
  window.__editor.llest = true;
}
const d_il = () => opcionsP().ilustracio;

let rafPendent = false;
function programa() {
  if (rafPendent) return;
  rafPendent = true;
  requestAnimationFrame(() => {
    rafPendent = false;
    refresca();
  });
}

// ---------- Interfície ----------

function marcaSeg(contenidor, atribut, valor) {
  for (const b of contenidor.querySelectorAll(`[data-${atribut}]`)) b.setAttribute('aria-pressed', String(b.dataset[atribut] === valor));
}

function pintaPlantilles() {
  $('plantilles').innerHTML = ORDRE_PLANTILLES.map((id) => {
    const p = PLANTILLES[id];
    return `<button type="button" data-plantilla="${id}"><span class="nom">${esc(p.nom.va)}</span><small>${esc(p.descripcio.va)}</small></button>`;
  }).join('');
  marcaSeg($('plantilles'), 'plantilla', S.plantilla);
}

function pintaFormats() {
  $('formats').innerHTML = ORDRE_FORMATS.map((id) => {
    const f = FORMATS[id];
    const [w, h] = f.exporta.png;
    return `<button type="button" data-format="${id}"><span class="nom">${esc(f.nom.va)}</span><small>${w}×${h}</small></button>`;
  }).join('');
  marcaSeg($('formats'), 'format', S.format);
  const m = midaImatge(S.format);
  $('format-ajuda').textContent =
    FORMATS[S.format].tipus === 'impres'
      ? `Per a imprimir. El PDF és vectorial i ix a mida real${m.limitat ? `; en este mòbil el PNG ix a ${m.w}×${m.h} px` : ''}.`
      : S.format === 'story'
        ? 'Deixa lliures 250 px a dalt i a baix: Instagram hi posa els seus botons.'
        : '';
}

function pintaIlustracions() {
  const llista = P().il_lustracions;
  $('ilustracions').innerHTML = llista.map((id) => `<button type="button" data-il="${id}">${NOMS_IL[id]}</button>`).join('');
  marcaSeg($('ilustracions'), 'il', d_il());
  $('camp-foto').hidden = d_il() !== 'foto';
  if (d_il() === 'foto' && !campFoto) {
    campFoto = muntaCampFoto($('camp-foto'), {
      fitxer: (f, mantenir) => carregaFoto(f, mantenir),
      fons: (mantenir) => foto.original && carregaFoto(foto.original, mantenir),
      params: programa,
      col: programa,
    });
  }
}

async function carregaFoto(f, mantenirFons) {
  fotoCarregada = false;
  window.__editor.fotoProcessada = false;
  try {
    await foto.carrega(f, { mantenirFons, onProgres: (p) => campFoto.progres(p) });
    fotoCarregada = true;
    campFoto.mostraControls();
    await refresca();
    campFoto.progres({});
    window.__editor.fotoProcessada = true;
  } catch (e) {
    if (e instanceof CarregaAnullada) return;
    console.error(e);
    campFoto.progres({ fase: 'error', fet: `No s'ha pogut processar la foto: ${e.message}` });
    window.__editor.error = e.message;
  }
}

function campHtml(c, d) {
  const id = `camp-${c.clau}`;
  const valor = d[c.clau] ?? '';
  if (c.tipus === 'interruptor') {
    return `<label class="interruptor"><input type="checkbox" id="${id}" data-opcio="${c.clau}" ${d[c.clau] ? 'checked' : ''}> ${esc(c.etiqueta)}</label>`;
  }
  const comuns = `id="${id}" data-clau="${c.clau}" maxlength="${c.max ?? 200}"`;
  const control =
    c.tipus === 'area'
      ? `<textarea ${comuns} rows="${valor.length > 60 || valor.includes('\n') ? 3 : 2}">${esc(valor)}</textarea>`
      : `<input type="text" ${comuns} value="${esc(valor)}">`;
  return `<div class="camp"><label for="${id}">${esc(c.etiqueta)}</label>${control}${c.ajuda ? `<p class="ajuda">${esc(c.ajuda)}</p>` : ''}</div>`;
}

function pintaCamps() {
  const d = dades(S.edita);
  $('camps').innerHTML = P()
    .camps.map((c) => {
      if (c.grup) {
        if (c.si && !c.si(d)) return '';
        return `<fieldset class="grup"><legend>${esc(c.grup)}</legend><div class="grup-camps">${c.claus.map((x) => campHtml(x, d)).join('')}</div></fieldset>`;
      }
      return campHtml(c, d);
    })
    .join('');
  $('camps').lang = S.edita === 'es' ? 'es' : 'ca';
}

function pintaIdiomes() {
  marcaSeg($('idiomes'), 'idioma', S.idioma);
  $('edita-caixa').hidden = S.idioma !== 'both';
  marcaSeg($('edita'), 'edita', S.edita);
}

function pintaSortida() {
  marcaSeg($('sortida'), 'sortida', S.sortida);
  const dues = S.idioma === 'both';
  $('sortida-ajuda').textContent = {
    png: `PNG manté millor el text.${dues ? ' Es baixa un .zip amb les dues peces.' : ''}`,
    jpg: `JPG pesa menys.${dues ? ' Es baixa un .zip amb les dues peces.' : ''}`,
    pdf: `PDF vectorial, amb la font incrustada: ideal per a imprimir.${dues ? ' Una pàgina per idioma.' : ''}`,
  }[S.sortida];
  $('baixa').textContent = `Descarrega ${FORMATS[S.format].nom.va} en ${S.sortida.toUpperCase()}`;
}

function pintaTot() {
  pintaPlantilles();
  pintaFormats();
  pintaIlustracions();
  pintaIdiomes();
  pintaCamps();
  pintaSortida();
}

// ---------- Descàrregues ----------

let ocupat = false;
function toast(msg) {
  const t = $('toast');
  t.textContent = msg;
  t.classList.add('visible');
  clearTimeout(toast.t);
  toast.t = setTimeout(() => t.classList.remove('visible'), 2600);
}

async function arxiusDe(formatId, sortida) {
  const out = [];
  if (sortida === 'pdf') {
    const svgs = [];
    for (const ll of llengues()) {
      const r = await dibuixa(ll, formatId, densitatExport(formatId, FORMATS[formatId].layoutDe ? FORMATS[FORMATS[formatId].layoutDe] : FORMATS[formatId]));
      svgs.push(r.svg);
    }
    out.push({ nom: nomFitxer(S.plantilla, formatId, 'pdf'), blob: await svgsAPdf(svgs, formatId) });
    return out;
  }
  const m = midaImatge(formatId);
  for (const ll of llengues()) {
    const layout = FORMATS[formatId].layoutDe ? FORMATS[FORMATS[formatId].layoutDe] : FORMATS[formatId];
    const r = await dibuixa(ll, formatId, m.w / layout.w);
    const blob = await svgAImatge(r.svg, { w: m.w, h: m.h, tipus: sortida });
    out.push({ nom: nomFitxer(S.plantilla, formatId, sortida, { idioma: llengues().length > 1 ? ll : undefined }), blob });
  }
  return out;
}

async function ambOcupat(fn) {
  if (ocupat) return;
  ocupat = true;
  for (const b of [$('baixa'), $('baixa-tots')]) b.disabled = true;
  toast('Preparant l’arxiu…');
  try {
    await fn();
    toast('Fet!');
  } catch (e) {
    console.error(e);
    toast(`No s'ha pogut fer l'arxiu: ${e.message}`);
  } finally {
    ocupat = false;
    for (const b of [$('baixa'), $('baixa-tots')]) b.disabled = false;
    estableixLlengua(S.edita);
  }
}

const baixa = () =>
  ambOcupat(async () => {
    const fitxers = await arxiusDe(S.format, S.sortida);
    if (fitxers.length === 1) descarrega(fitxers[0].blob, fitxers[0].nom);
    else descarrega(await zip(fitxers), nomFitxer(S.plantilla, S.format, 'zip'));
  });

const baixaTots = () =>
  ambOcupat(async () => {
    const fitxers = [];
    for (const f of ORDRE_FORMATS) {
      fitxers.push(...(await arxiusDe(f, 'png')));
      if (FORMATS[f].tipus === 'impres' || FORMATS[f].layoutDe) fitxers.push(...(await arxiusDe(f, 'pdf')));
    }
    descarrega(await zip(fitxers), nomFitxer(S.plantilla, 'tots', 'zip'));
  });

// ---------- Enllaç ----------

function enllac() {
  const u = new URL(location.href);
  const p = new URLSearchParams();
  p.set('p', S.plantilla);
  p.set('f', S.format);
  p.set('tema', S.tema);
  if (S.tema === 'invertit') p.set('paper', S.paper);
  if (S.bn) p.set('bn', '1');
  if (S.idioma !== 'va') p.set('lang', S.idioma);
  if ($('enllac-textos').checked) p.set('d', JSON.stringify({ textos: S.textos, opcions: S.opcions }));
  u.hash = p.toString();
  return u.toString();
}

// ---------- Esdeveniments ----------

function enllaça() {
  $('plantilles').addEventListener('click', (e) => {
    const b = e.target.closest('[data-plantilla]');
    if (!b) return;
    S.plantilla = b.dataset.plantilla;
    pintaTot();
    programa();
  });
  $('formats').addEventListener('click', (e) => {
    const b = e.target.closest('[data-format]');
    if (!b) return;
    S.format = b.dataset.format;
    pintaFormats();
    pintaSortida();
    programa();
  });
  $('ilustracions').addEventListener('click', (e) => {
    const b = e.target.closest('[data-il]');
    if (!b) return;
    S.opcions[S.plantilla] = { ...(S.opcions[S.plantilla] ?? {}), ilustracio: b.dataset.il };
    pintaIlustracions();
    programa();
  });
  $('idiomes').addEventListener('click', (e) => {
    const b = e.target.closest('[data-idioma]');
    if (!b) return;
    S.idioma = b.dataset.idioma;
    if (S.idioma !== 'both') S.edita = S.idioma;
    pintaIdiomes();
    pintaCamps();
    pintaSortida();
    programa();
  });
  $('edita').addEventListener('click', (e) => {
    const b = e.target.closest('[data-edita]');
    if (!b) return;
    S.edita = b.dataset.edita;
    pintaIdiomes();
    pintaCamps();
    programa();
  });
  $('camps').addEventListener('input', (e) => {
    const { clau, opcio } = e.target.dataset;
    if (clau) {
      S.textos[S.edita] = { ...S.textos[S.edita], [clau]: e.target.value };
      programa();
    }
    if (opcio) {
      S.opcions[S.plantilla] = { ...(S.opcions[S.plantilla] ?? {}), [opcio]: e.target.checked };
      const focus = e.target.id;
      pintaCamps();
      $(focus)?.focus();
      programa();
    }
  });
  $('sortida').addEventListener('click', (e) => {
    const b = e.target.closest('[data-sortida]');
    if (!b) return;
    S.sortida = b.dataset.sortida;
    pintaSortida();
    desa();
  });
  $('baixa').addEventListener('click', baixa);
  $('baixa-tots').addEventListener('click', baixaTots);
  $('copia-enllac').addEventListener('click', async () => {
    const u = enllac();
    $('caixa-enllac').textContent = u;
    try {
      await navigator.clipboard.writeText(u);
      toast('Enllaç copiat');
    } catch {
      toast('Copia l’enllaç de davall');
    }
  });
  $('de-zero').addEventListener('click', () => {
    if (!confirm('Vols esborrar els textos i tornar als de l’exemple?')) return;
    S = structuredClone({ ...INICIAL, plantilla: S.plantilla, format: S.format });
    try {
      localStorage.removeItem(CLAU_DESAT);
    } catch {
      /* res */
    }
    muntaTema();
    pintaTot();
    programa();
  });
  $('plega').addEventListener('click', (e) => {
    const obert = e.currentTarget.getAttribute('aria-expanded') === 'true';
    e.currentTarget.setAttribute('aria-expanded', String(!obert));
    e.currentTarget.textContent = obert ? 'Mostra la previsualització' : 'Amaga la previsualització';
    $('escenari').hidden = obert;
  });
  gestosFoto($('previ'), {
    svg: () => $('previ').querySelector('svg'),
    zona: () => (fotoCarregada ? ultim?.zonesFoto[0] : null),
    col: () => campFoto.col,
    onCol: (c) => {
      campFoto.posaCol(c);
      programa();
    },
  });
}

function muntaTema() {
  muntaSelectorTema($('selector-tema'), { tema: S.tema, paper: S.paper, bn: S.bn }, (nou) => {
    Object.assign(S, nou);
    programa();
  });
}

async function inici() {
  window.__editor = { llest: false };
  await carregaFonts();
  $('estat').textContent = '';
  muntaTema();
  pintaTot();
  enllaça();
  Object.defineProperty(window.__editor, 'estat', { get: () => structuredClone(S) });
  Object.assign(window.__editor, {
    ultim: () => ultim,
    /** Per a les proves: el que es baixaria, sense baixar-ho. */
    arxius: async (formatId = S.format, sortida = S.sortida) =>
      Promise.all(
        (await arxiusDe(formatId, sortida)).map(async (f) => ({ nom: f.nom, mida: f.blob.size, tipus: f.blob.type, b64: await aBase64(f.blob) })),
      ),
  });
  await refresca();
}

async function aBase64(blob) {
  const b = new Uint8Array(await blob.arrayBuffer());
  let s = '';
  for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000));
  return btoa(s);
}

inici().catch((e) => {
  $('estat').textContent = `Error: ${e.message}`;
  console.error(e);
});
