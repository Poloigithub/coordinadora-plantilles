// Editor de plantilles de la Coordinadora: tria plantilla i format, posa-hi els textos i descarrega.
import { carregaFonts } from '../core/fonts.js';
import { renderitza } from '../core/render.js';
import { avisosDeRender } from '../core/analisi.js';
import { estableixLlengua } from '../core/text.js';
import { FORMATS, ORDRE_FORMATS, areaUtil, formatDeLayout } from '../formats.js';
import { muntaCaixaImatge } from './caixa-imatge.js';
import { PLANTILLES, ORDRE_PLANTILLES } from '../plantilles/index.js';
import { llegixEstat, escriuEstat } from './estat.js';
import { muntaSelectorTema } from './selector-tema.js';
import { muntaCampFoto, gestosFoto } from './camp-foto.js';
import { FotoRiso, CarregaAnullada } from '../foto/index.js';
import { svgAImatge, svgsAPdf, zip, nomFitxer, descarrega, midaImatge } from '../export/exporta.js';
import { GALERIA, imatgeGaleria } from '../galeria.js';

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const CLAU_DESAT = 'coordinadora-editor-v1';

const NOMS_IL = { galeria: 'Galeria', foto: 'Puja una foto', cap: 'Sense imatge' };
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
  logo: 'peu',
  textos: { va: {}, es: {} },
  opcions: {},
  // carrusel: la diapositiva actual és la còpia de treball (plantilla, textos, opcions); la resta, ací
  diapos: null,
  actual: 0,
  idDiapo: null,
};

const nouId = () => Math.random().toString(36).slice(2, 9);

function llegixDesat() {
  try {
    return JSON.parse(localStorage.getItem(CLAU_DESAT)) ?? null;
  } catch {
    return null;
  }
}
function desa() {
  try {
    sincronitza();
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
    if (['peu', 'capcalera'].includes(url.logo)) s.logo = url.logo;
    if (url.d) {
      try {
        const d = JSON.parse(url.d);
        if (d.textos) s.textos = { va: d.textos.va ?? {}, es: d.textos.es ?? {} };
        if (d.opcions) s.opcions = d.opcions;
        if (Array.isArray(d.diapos) && d.diapos.length) {
          s.diapos = d.diapos.map((x) => ({ id: nouId(), plantilla: PLANTILLES[x.plantilla] ? x.plantilla : 'xerrada', textos: { va: x.textos?.va ?? {}, es: x.textos?.es ?? {} }, opcions: x.opcions ?? {}, col: x.col }));
          s.actual = Math.min(s.diapos.length - 1, Math.max(0, d.actual ?? 0));
          Object.assign(s, { plantilla: s.diapos[s.actual].plantilla, textos: s.diapos[s.actual].textos, opcions: s.diapos[s.actual].opcions });
        }
      } catch {
        /* enllaç trencat: ignorem els textos */
      }
    }
  }
  s.edita = s.idioma === 'es' ? 'es' : s.idioma === 'va' ? 'va' : s.edita ?? 'va';
  if (!Array.isArray(s.diapos) || !s.diapos.length) {
    s.diapos = [{ id: nouId(), plantilla: s.plantilla, textos: s.textos, opcions: s.opcions }];
    s.actual = 0;
  }
  s.idDiapo = s.diapos[s.actual].id ?? (s.diapos[s.actual].id = nouId());
  return s;
}

// ---------- Diapositives (carrusel) ----------

/** Copia la còpia de treball a la llista de diapositives. */
function sincronitza() {
  S.diapos[S.actual] = { id: S.idDiapo, plantilla: S.plantilla, textos: S.textos, opcions: S.opcions, col: campFoto?.col ?? S.diapos[S.actual]?.col };
}
/** Fa que la diapositiva `i` siga la de treball (sense repintar la interfície). */
function activa(i) {
  sincronitza();
  S.actual = i;
  const d = S.diapos[i];
  Object.assign(S, { plantilla: d.plantilla, textos: d.textos, opcions: d.opcions, idDiapo: d.id });
  if (campFoto) campFoto.posaCol(d.col ?? { x: 0, y: 0, escala: 1, gir: 0 });
}
const nDiapos = () => S.diapos.length;
const esCarrusel = () => S.diapos.length > 1;

let S = estatInicial();
const P = () => PLANTILLES[S.plantilla];
const opcionsP = () => ({ ...P().opcions, ...(S.opcions[S.plantilla] ?? {}) });
const dades = (ll) => ({ ...opcionsP(), ...P().exemple[ll], ...S.textos[ll] });
/** Mida de la caixa d'imatge triada per a este format (l'A3 comparteix la de l'A4). */
const caixaDe = (formatId) => opcionsP().caixa?.[formatDeLayout(formatId).id];
const dadesFormat = (ll, formatId) => ({ ...dades(ll), caixaImatge: caixaDe(formatId) });
const llengues = () => (S.idioma === 'both' ? ['va', 'es'] : [S.idioma]);
const opcionsTema = (ll) => ({
  tema: S.tema,
  paper: S.paper,
  bn: S.bn,
  idioma: ll,
  logo: S.logo,
  carrusel: esCarrusel() ? { i: S.actual + 1, n: nDiapos() } : null,
});

function escriuUrl() {
  escriuEstat({ tema: S.tema, paper: S.paper, bn: S.bn, p: S.plantilla, f: S.format, lang: S.idioma, logo: S.logo === 'peu' ? undefined : S.logo });
}

// ---------- Foto ----------

const foto = new FotoRiso();
let campFoto = null;
// què hi ha carregat ara en el motor de riso: 'galeria:<id>', 'usuari' o res
let carregat = null;
// cada diapositiva pot tindre la seua foto pujada: id de diapositiva → { fitxer, mantenirFons }
const fotosUsuari = new Map();
const clauImatge = () =>
  d_il() === 'galeria' ? `galeria:${opcionsP().imatge ?? GALERIA[0].id}` : d_il() === 'foto' ? `usuari:${S.idDiapo}` : null;
const fotoCarregada = () => carregat !== null && carregat === clauImatge();

/** Carrega en el motor la imatge que toca (galeria o foto pujada), si no hi és ja. */
async function asseguraImatge() {
  const clau = clauImatge();
  if (!clau || clau === carregat) return;
  if (clau.startsWith('usuari:')) {
    const f = fotosUsuari.get(S.idDiapo);
    if (f) await carregaFoto(f.fitxer, f.mantenirFons, { refrescar: false });
    return;
  }
  const g = imatgeGaleria(clau.slice('galeria:'.length));
  const blob = await fetch(new URL(`galeria/${g.fitxer}`, document.baseURI)).then((r) => r.blob());
  try {
    await foto.carrega(blob, { mantenirFons: true, fonsBlanc: g.fonsBlanc, ajust: g.ajust });
    carregat = clau;
    campFoto?.mostraControls();
  } catch (e) {
    if (!(e instanceof CarregaAnullada)) throw e;
  }
}
const densitatPrevi = (formatId) => (FORMATS[formatId].tipus === 'impres' || FORMATS[formatId].layoutDe ? 2 : 1);
const densitatExport = (formatId, layout) => midaImatge(formatId).w / layout.w;

async function capaFoto(r, k) {
  const zona = r.zonesFoto[0];
  if (!fotoCarregada() || !zona || !campFoto) return null;
  const mode = d_il() === 'galeria' ? imatgeGaleria(opcionsP().imatge ?? GALERIA[0].id).mode ?? 'riso' : campFoto.params.mode ?? 'riso';
  return foto.png(zona, { params: campFoto.params, col: campFoto.col, k, color: r.tema.photoInk, mode });
}

/** Dibuixa una peça; si porta foto, hi calcula la capa de riso a la densitat demanada. */
async function dibuixa(ll, formatId, k) {
  estableixLlengua(ll);
  const p = P();
  const d = dadesFormat(ll, formatId);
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
      await asseguraImatge();
      const r = await dibuixa(S.edita, S.format);
      ultim = r;
      $('previ').querySelector('svg')?.remove();
      $('previ').insertAdjacentHTML('afterbegin', r.svg);
      caixaUI?.situa();
      const avisos = [...r.avisos, ...(await avisosDeRender(r))];
      if (d_il() === 'foto' && !fotoCarregada()) avisos.push({ tipus: 'sense-foto' });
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
  const senseImatge = llista.length === 1 && llista[0] === 'cap';
  const il = d_il();
  $('ilustracions').hidden = senseImatge;
  $('sense-imatge').hidden = !senseImatge;
  $('ilustracions').innerHTML = llista.map((id) => `<button type="button" data-il="${id}">${NOMS_IL[id]}</button>`).join('');
  marcaSeg($('ilustracions'), 'il', il);
  // graella de la galeria
  $('galeria').hidden = il !== 'galeria';
  const actual = opcionsP().imatge ?? GALERIA[0].id;
  $('galeria').innerHTML = GALERIA.map(
    (g) => `<button type="button" data-imatge="${g.id}" aria-pressed="${g.id === actual}"><img src="galeria/mini/${g.id}.jpg" alt="" loading="lazy" width="160" height="110"><span>${esc(g.nom)}</span></button>`,
  ).join('');
  // controls del riso: per a la galeria i per a la foto pujada (la pujada només amb «Puja una foto»)
  $('camp-foto').hidden = il !== 'foto' && il !== 'galeria';
  $('camp-foto').dataset.mode = il;
  if (!campFoto) {
    campFoto = muntaCampFoto($('camp-foto'), {
      fitxer: (f, mantenir) => carregaFoto(f, mantenir),
      fons: (mantenir) => fotosUsuari.get(S.idDiapo) && carregaFoto(fotosUsuari.get(S.idDiapo).fitxer, mantenir),
      params: programa,
      col: programa,
    });
  }
}

async function carregaFoto(f, mantenirFons, { refrescar = true } = {}) {
  const id = S.idDiapo;
  fotosUsuari.set(id, { fitxer: f, mantenirFons });
  if (carregat === `usuari:${id}`) carregat = null;
  window.__editor.fotoProcessada = false;
  try {
    await foto.carrega(f, { mantenirFons, onProgres: (p) => campFoto.progres(p) });
    carregat = `usuari:${id}`;
    campFoto.mostraControls();
    if (refrescar) await refresca();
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
  $('baixa').textContent = esCarrusel()
    ? `Descarrega el carrusel (${nDiapos()}) en ${S.sortida.toUpperCase()}`
    : `Descarrega ${FORMATS[S.format].nom.va} en ${S.sortida.toUpperCase()}`;
}

function pintaDiapos() {
  const nom = (d) => PLANTILLES[d.plantilla]?.nom.va ?? d.plantilla;
  sincronitza();
  $('diapos').innerHTML =
    S.diapos.map((d, i) => `<button type="button" class="diapo" data-diapo="${i}" aria-pressed="${i === S.actual}">${i + 1} · ${esc(nom(d))}</button>`).join('') +
    `<button type="button" class="diapo afig" data-accio="afig">+ Diapositiva</button>` +
    (esCarrusel()
      ? `<span class="eines-diapo">
          <button type="button" data-accio="esquerra" aria-label="Mou la diapositiva a l'esquerra" ${S.actual === 0 ? 'disabled' : ''}>←</button>
          <button type="button" data-accio="dreta" aria-label="Mou la diapositiva a la dreta" ${S.actual === nDiapos() - 1 ? 'disabled' : ''}>→</button>
          <button type="button" data-accio="duplica">Duplica</button>
          <button type="button" data-accio="esborra">Esborra la diapositiva</button>
        </span>`
      : '');
}

function pintaTot() {
  marcaSeg($('logos'), 'logo', S.logo);
  pintaDiapos();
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

/** Recorre totes les diapositives (en carrusel) i torna a deixar la que hi havia. */
async function perCadaDiapo(fn) {
  const original = S.actual;
  try {
    for (let i = 0; i < nDiapos(); i++) {
      activa(i);
      await asseguraImatge();
      await fn(i);
    }
  } finally {
    activa(original);
    await asseguraImatge();
  }
}

const nomBase = () => (esCarrusel() ? 'carrusel' : S.plantilla);

async function arxiusDe(formatId, sortida) {
  const out = [];
  const layout = FORMATS[formatId].layoutDe ? FORMATS[FORMATS[formatId].layoutDe] : FORMATS[formatId];
  const sufix = (i) => (esCarrusel() ? `-${String(i + 1).padStart(2, '0')}` : '');
  if (sortida === 'pdf') {
    // una pàgina per diapositiva i idioma (primer totes en valencià, després en castellà)
    const perIdioma = Object.fromEntries(llengues().map((ll) => [ll, []]));
    await perCadaDiapo(async () => {
      for (const ll of llengues()) perIdioma[ll].push((await dibuixa(ll, formatId, densitatExport(formatId, layout))).svg);
    });
    out.push({ nom: nomFitxer(nomBase(), formatId, 'pdf'), blob: await svgsAPdf(llengues().flatMap((ll) => perIdioma[ll]), formatId) });
    return out;
  }
  const m = midaImatge(formatId);
  await perCadaDiapo(async (i) => {
    for (const ll of llengues()) {
      const r = await dibuixa(ll, formatId, m.w / layout.w);
      const blob = await svgAImatge(r.svg, { w: m.w, h: m.h, tipus: sortida });
      const nom = nomFitxer(nomBase(), formatId, sortida, { idioma: llengues().length > 1 ? ll : undefined }).replace(/(\.\w+)$/, `${sufix(i)}$1`);
      out.push({ nom, blob });
    }
  });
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
    else descarrega(await zip(fitxers), nomFitxer(nomBase(), S.format, 'zip'));
  });

const baixaTots = () =>
  ambOcupat(async () => {
    const fitxers = [];
    for (const f of ORDRE_FORMATS) {
      fitxers.push(...(await arxiusDe(f, 'png')));
      if (FORMATS[f].tipus === 'impres' || FORMATS[f].layoutDe) fitxers.push(...(await arxiusDe(f, 'pdf')));
    }
    descarrega(await zip(fitxers), nomFitxer(nomBase(), 'tots', 'zip'));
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
  if (S.logo !== 'peu') p.set('logo', S.logo);
  if ($('enllac-textos').checked) {
    sincronitza();
    const diapos = S.diapos.map(({ plantilla, textos, opcions, col }) => ({ plantilla, textos, opcions, col }));
    p.set('d', JSON.stringify({ textos: S.textos, opcions: S.opcions, diapos: diapos.length > 1 ? diapos : undefined, actual: S.actual }));
  }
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
  $('galeria').addEventListener('click', (e) => {
    const b = e.target.closest('[data-imatge]');
    if (!b) return;
    S.opcions[S.plantilla] = { ...(S.opcions[S.plantilla] ?? {}), imatge: b.dataset.imatge };
    marcaSeg($('galeria'), 'imatge', b.dataset.imatge);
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
  $('diapos').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b || b.disabled) return;
    sincronitza();
    const i = S.actual;
    if (b.dataset.diapo !== undefined) activa(+b.dataset.diapo);
    else if (b.dataset.accio === 'afig' || b.dataset.accio === 'duplica') {
      const copia = structuredClone(S.diapos[i]);
      const nova =
        b.dataset.accio === 'duplica'
          ? { ...copia, id: nouId() }
          : { id: nouId(), plantilla: copia.plantilla, textos: { va: {}, es: {} }, opcions: copia.opcions, col: copia.col };
      S.diapos.splice(i + 1, 0, nova);
      S.actual = i; // activa() sincronitza la de treball abans de canviar
      activa(i + 1);
    } else if (b.dataset.accio === 'esquerra' || b.dataset.accio === 'dreta') {
      const j = b.dataset.accio === 'esquerra' ? i - 1 : i + 1;
      [S.diapos[i], S.diapos[j]] = [S.diapos[j], S.diapos[i]];
      S.actual = j;
    } else if (b.dataset.accio === 'esborra' && nDiapos() > 1) {
      fotosUsuari.delete(S.diapos[i].id);
      S.diapos.splice(i, 1);
      const j = Math.max(0, i - 1);
      S.actual = j;
      Object.assign(S, { plantilla: S.diapos[j].plantilla, textos: S.diapos[j].textos, opcions: S.diapos[j].opcions, idDiapo: S.diapos[j].id });
    }
    pintaTot();
    programa();
    $('diapos').querySelector(`[data-diapo="${S.actual}"]`)?.focus();
  });
  $('logos').addEventListener('click', (e) => {
    const b = e.target.closest('[data-logo]');
    if (!b) return;
    S.logo = b.dataset.logo;
    marcaSeg($('logos'), 'logo', S.logo);
    programa();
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
    S.idDiapo = nouId();
    S.diapos = [{ id: S.idDiapo, plantilla: S.plantilla, textos: S.textos, opcions: S.opcions }];
    fotosUsuari.clear();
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
    zona: () => (fotoCarregada() ? ultim?.zonesFoto[0] : null),
    col: () => campFoto.col,
    onCol: (c) => {
      campFoto.posaCol(c);
      programa();
    },
  });
}

// ---------- Caixa de la imatge (redimensionable) ----------

let caixaUI = null;
function muntaCaixa() {
  caixaUI = muntaCaixaImatge($('previ'), {
    zona: () => ultim?.zonesFoto?.[0] ?? null,
    area: () => areaUtil(formatDeLayout(S.format)),
    llig: () => caixaDe(S.format),
    prova: (c) => {
      estableixLlengua(S.edita);
      const r = renderitza(P(), { ...dades(S.edita), caixaImatge: c }, S.format, opcionsTema(S.edita));
      return !r.avisos.length;
    },
    posa: (c) => {
      const op = { ...(S.opcions[S.plantilla] ?? {}) };
      const caixa = { ...(op.caixa ?? {}) };
      const clau = formatDeLayout(S.format).id;
      if (c) caixa[clau] = { h: +c.h.toFixed(4), w: +(c.w ?? 1).toFixed(4), alinea: c.alinea ?? 'esquerra' };
      else delete caixa[clau];
      op.caixa = caixa;
      S.opcions[S.plantilla] = op;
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
  muntaCaixa();
  Object.defineProperty(window.__editor, 'estat', { get: () => structuredClone(S) });
  Object.assign(window.__editor, {
    ultim: () => ultim,
    /** Per a les proves: espera que no quede cap redibuixat pendent. */
    espera: async () => {
      await new Promise((r) => requestAnimationFrame(() => r()));
      while (enCurs || rafPendent || pendent) await new Promise((r) => setTimeout(r, 20));
    },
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
