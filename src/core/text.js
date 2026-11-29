// Mesura de text amb opentype.js sobre els mateixos fitxers d'Archivo que es dibuixen.
// L'amplada és lineal respecte de la mida, així que l'auto-fit és una divisió, no una cerca.

import { el, esc } from './svg.js';
import { TIPO } from '../tokens.js';

const fonts = {};
let llengua = 'ca';

/** Registra les fonts carregades: { 600: Font, 800: Font, 900: Font } */
export function registraFonts(f) {
  Object.assign(fonts, f);
}
export function fontsCarregades() {
  return [600, 800, 900].every((p) => fonts[p]);
}
export function estableixLlengua(l) {
  llengua = l === 'es' ? 'es' : 'ca';
}

function font(pes) {
  const f = fonts[pes] ?? fonts[900];
  if (!f) throw new Error('Les fonts encara no estan carregades');
  return f;
}

// Mesura pròpia: avanç de cada glif + kerning GPOS. No usem el «shaping» d'opentype.js
// perquè falla amb les substitucions contextuals d'Archivo (i en majúscules no canvien l'amplada).
const kernCache = new WeakMap();
function taulesKern(f) {
  if (!kernCache.has(f)) {
    let t = null;
    try {
      t = f.position?.getKerningTables(f.position.getDefaultScriptName());
    } catch {
      t = null;
    }
    kernCache.set(f, t);
  }
  return kernCache.get(f);
}
function ampladaUnitats(f, t) {
  const glifs = [...t].map((ch) => f.charToGlyph(ch));
  const kern = taulesKern(f);
  let x = 0;
  for (let i = 0; i < glifs.length; i++) {
    x += glifs[i].advanceWidth || 0;
    if (i < glifs.length - 1) {
      x += kern
        ? f.position.getKerningValue(kern, glifs[i].index, glifs[i + 1].index)
        : f.getKerningValue(glifs[i], glifs[i + 1]);
    }
  }
  return x;
}

/**
 * Text → traçat SVG (atribut `d`) amb el mateix avanç, kerning i espaiat que la mesura.
 * Per a les exportacions d'imatge: així no depenem que el navegador carregue les fonts dins de l'SVG.
 */
export function camiText(t, { x = 0, y = 0, pes = 900, mida = 100, espaiatPx = 0, ancora = 'start' } = {}) {
  const f = font(pes);
  const glifs = [...String(t ?? '')].map((ch) => f.charToGlyph(ch));
  const kern = taulesKern(f);
  const k = mida / f.unitsPerEm;
  const total = ampladaUnitats(f, String(t ?? '')) * k + espaiatPx * Math.max(0, glifs.length - 1);
  let cx = x - (ancora === 'middle' ? total / 2 : ancora === 'end' ? total : 0);
  const trossos = [];
  for (let i = 0; i < glifs.length; i++) {
    const d = traçatGlif(glifs[i], cx, y, k);
    if (d) trossos.push(d);
    cx += (glifs[i].advanceWidth || 0) * k + espaiatPx;
    if (i < glifs.length - 1) {
      cx += (kern ? f.position.getKerningValue(kern, glifs[i].index, glifs[i + 1].index) : f.getKerningValue(glifs[i], glifs[i + 1])) * k;
    }
  }
  return trossos.join('');
}

// Traçat d'un glif a mà (el toPathData d'opentype.js trau NaN en alguns glifs segons la posició).
const n2 = (v) => +v.toFixed(2);
function traçatGlif(glif, ox, oy, k) {
  const ordres = glif.path?.commands ?? [];
  let d = '';
  for (const c of ordres) {
    const X = (v) => n2(ox + v * k);
    const Y = (v) => n2(oy - v * k);
    if (c.type === 'M' || c.type === 'L') d += `${c.type}${X(c.x)} ${Y(c.y)}`;
    else if (c.type === 'Q') d += `Q${X(c.x1)} ${Y(c.y1)} ${X(c.x)} ${Y(c.y)}`;
    else if (c.type === 'C') d += `C${X(c.x1)} ${Y(c.y1)} ${X(c.x2)} ${Y(c.y2)} ${X(c.x)} ${Y(c.y)}`;
    else if (c.type === 'Z') d += 'Z';
  }
  return d.includes('NaN') ? '' : d;
}

export const majuscules = (s) => String(s ?? '').toLocaleUpperCase(llengua);

/** Amplada (px) d'una línia de text. `espaiat` en em. */
export function amplada(text, { pes = 900, mida = 100, espaiat = 0 } = {}) {
  const t = String(text ?? '');
  if (!t) return 0;
  const f = font(pes);
  const n = [...t].length;
  return (ampladaUnitats(f, t) / f.unitsPerEm) * mida + espaiat * mida * (n - 1);
}

/** Mètriques verticals relatives a la mida (fraccions d'em). */
export function metriques(pes = 900) {
  const f = font(pes);
  const u = f.unitsPerEm;
  return {
    majuscula: (f.tables.os2?.sCapHeight || 0.686 * u) / u,
    ascendent: f.ascender / u,
    descendent: -f.descender / u,
  };
}

/**
 * Tria la mida més gran (≤ max) amb què totes les línies caben en `ampleMax`.
 * Retorna { mida, cap } on `cap` és false si ni a la mida mínima hi cap.
 */
export function autofit(linies, { ampleMax, max, min, pes = 900, espaiat = TIPO.titular.espaiat, marge = 0.01 }) {
  const ls = (Array.isArray(linies) ? linies : [linies]).filter((l) => l);
  if (!ls.length) return { mida: max, cap: true };
  const amplaUnitat = Math.max(...ls.map((l) => amplada(l, { pes, mida: 1, espaiat })));
  const ideal = (ampleMax * (1 - marge)) / amplaUnitat;
  const mida = Math.min(max, Math.max(min, ideal));
  return { mida: Math.floor(mida * 10) / 10, cap: ideal >= min };
}

/**
 * Parteix un text en línies que caben en `ampleMax` a una mida donada (per a textos llargs).
 */
export function partix(text, { ampleMax, mida, pes = 600, espaiat = 0 }) {
  const linies = [];
  for (const paragraf of String(text ?? '').split('\n')) {
    let actual = '';
    for (const paraula of paragraf.split(/\s+/).filter(Boolean)) {
      const prova = actual ? `${actual} ${paraula}` : paraula;
      if (!actual || amplada(prova, { pes, mida, espaiat }) <= ampleMax) actual = prova;
      else {
        linies.push(actual);
        actual = paraula;
      }
    }
    linies.push(actual);
  }
  return linies;
}

/**
 * Element <text> amb l'espaiat en px (svg2pdf no entén `em`). `y` és la línia base.
 * `sobre` és el color del que hi ha davall: el guardem en `data-sobre` per a comprovar el contrast.
 */
export function text(x, y, contingut, { pes = 900, mida, espaiat = 0, color, sobre, ancora = 'start', extra = {} } = {}) {
  return el(
    'text',
    {
      x,
      y,
      'font-family': TIPO.familia,
      'font-weight': pes,
      'font-size': mida,
      'letter-spacing': espaiat ? +(espaiat * mida).toFixed(2) : undefined,
      'text-anchor': ancora === 'start' ? undefined : ancora,
      fill: color,
      'data-sobre': sobre,
      // amplada mesurada amb el nostre motor: el PDF la fa servir com a textLength (jsPDF no fa kerning ni letter-spacing)
      'data-ample': contingut ? +amplada(contingut, { pes, mida, espaiat }).toFixed(2) : undefined,
      ...extra,
    },
    esc(contingut),
  );
}
