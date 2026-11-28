// Components estructurals comuns a tots els formats. `c` són sempre els tokens del tema (tokens.js).
import { el, g, rotacio } from '../core/svg.js';
import { text, autofit, amplada, partix, majuscules, metriques } from '../core/text.js';
import { TIPO, midaMinimaText, contrast, CONTRAST_XICOTET, midaGuia } from '../tokens.js';

const rad = (graus) => (graus * Math.PI) / 180;

/** Fons pla + franges laterals. `t` són els tokens del tema. */
export function fons(f, t) {
  return [
    el('rect', { x: 0, y: 0, width: f.w, height: f.h, fill: t.ground }),
    el('rect', { x: 0, y: 0, width: f.franja, height: f.h, fill: t.bars }),
    el('rect', { x: f.w - f.franja, y: 0, width: f.franja, height: f.h, fill: t.bars }),
  ]
    .join('')
    .replace(/<rect /g, '<rect data-fons="1" ');
}

/** Signatura centrada al peu. Retorna un bloc { h, dibuixa(y) }. */
export function signatura(f, area, c, { max }) {
  const contingut = 'COORDINADORA LLIBERTÀRIA DE CASTELLÓ';
  const espaiat = TIPO.signatura.espaiat;
  const min = midaMinimaText(c.ink, c.ground, f);
  const { mida, cap } = autofit(contingut, { ampleMax: area.w, max: Math.max(max, min), min, pes: 800, espaiat });
  const h = mida * metriques(800).majuscula;
  return {
    h,
    cap,
    // marca: ajustaICompon el substitueix pel logotip (B al peu, o res si el logo D va a la capçalera)
    signatura: true,
    dibuixa: (y) => text(f.w / 2, y + h, contingut, { pes: 800, mida, espaiat, color: c.ink, sobre: c.ground, ancora: 'middle' }),
  };
}

/** Titular gegant d'una o més línies, ajustat a l'ample. */
export function titular(f, area, c, linies, { max, min: minDonat = f.midaMinima * 2 }) {
  const min = Math.max(minDonat, midaMinimaText(c.ink, c.ground, f));
  const ls = linies.map(majuscules).filter(Boolean);
  const { espaiat, interlineat } = TIPO.titular;
  // mai més gran que la guia (150 px en A4, 164 a 1080); si no cap, es redueix el cos, no el tracking
  const { mida, cap } = autofit(ls, { ampleMax: area.w, max: Math.min(max, midaGuia(TIPO.titular.max, f)), min, espaiat });
  const capH = mida * metriques(900).majuscula;
  const pas = mida * interlineat;
  const h = capH + pas * (ls.length - 1);
  return {
    h,
    cap,
    mida,
    dibuixa: (y) =>
      ls.map((l, i) => text(area.x, y + capH + i * pas, l, { mida, espaiat, color: c.ink, sobre: c.ground })).join(''),
  };
}

/** Banda invertida: rectangle de tinta amb text en color de fons, girat −2°. */
export function banda(f, area, c, contingut, { max, min: minDonat = f.midaMinima * 1.5 }) {
  const min = Math.max(minDonat, midaMinimaText(c.bandFg, c.bandBg, f));
  const t = majuscules(contingut);
  const { espaiat, pad } = TIPO.banda;
  const angle = TIPO.rotacio.banda;
  // el gir fa créixer l'ample; reservem el que ocupa la diagonal
  const coll = Math.cos(rad(angle));
  const padX = pad.costats;
  max = Math.min(max, midaGuia(TIPO.banda.max, f));
  const ajust = autofit(t, { ampleMax: area.w / coll, max, min, espaiat });
  let mida = ajust.mida;
  const ampleRect = (m) => amplada(t, { mida: m, espaiat }) + 2 * padX * m;
  while (ampleRect(mida) * coll > area.w && mida > min) mida -= 0.5;
  const capH = mida * metriques(900).majuscula;
  // els accents de les majúscules (À, É, Ó…) pugen per damunt de l'alçada de la «C»: els reservem lloc
  // dins de la banda; si no, quedarien fora, en color de fons sobre el fons, i no es veurien
  const ambAccent = /[ÀÁÈÉÍÌÏÒÓÚÙÜÑÇ]/.test(t);
  const padDalt = (pad.dalt + (ambAccent ? 0.2 : 0)) * mida;
  const padBaix = pad.baix * mida;
  const rw = ampleRect(mida);
  const rh = capH + padDalt + padBaix;
  const extraV = Math.abs(rw * Math.sin(rad(angle)));
  const cap = ajust.cap && ampleRect(mida) * coll <= area.w + 0.5;
  return {
    h: rh + extraV,
    cap,
    mida,
    dibuixa: (y) => {
      const x0 = area.x;
      const y0 = y + extraV / 2;
      const cx = x0 + rw / 2;
      const cy = y0 + rh / 2;
      return g({ transform: rotacio(angle, cx, cy) }, [
        el('rect', { x: x0, y: y0, width: rw, height: rh, fill: c.bandBg }),
        text(x0 + padX * mida, y0 + padDalt + capH, t, { mida, espaiat, color: c.bandFg, sobre: c.bandBg }),
      ]);
    },
  };
}

/** Línia de context: frase curta en majúscules 900. */
export function context(f, area, c, contingut, { max }) {
  const t = majuscules(contingut);
  const espaiat = TIPO.context.espaiat;
  const min = midaMinimaText(c.ink, c.ground, f);
  max = Math.min(max, midaGuia(TIPO.context.max, f));
  const { mida, cap } = autofit(t, { ampleMax: area.w, max: Math.max(max, min), min, espaiat });
  const h = mida * metriques(900).majuscula;
  return { h, cap, mida, dibuixa: (y) => text(area.x, y + h, t, { mida, espaiat, color: c.ink, sobre: c.ground }) };
}

/**
 * Titular amb paraules destacades: «Columna *llibertària*» → «COLUMNA» gegant + banda «LLIBERTÀRIA».
 * Les línies (Intro) fora dels asteriscs van al titular; el que hi ha entre asteriscs, a la banda.
 */
export function partTitular(s) {
  const txt = String(s ?? '');
  const banda = [...txt.matchAll(/\*([^*]+)\*/g)].map((m) => m[1].trim()).join(' ');
  const linies = txt
    .replace(/\*[^*]*\*/g, '\n')
    .split('\n')
    .map((l) => l.trim().replace(/[,;:]+$/, (m) => (m === ',' ? ',' : m)))
    .filter(Boolean);
  return { linies, banda };
}

/** Bloc titular + banda (la banda pot faltar). */
export function titularDestacat(f, area, c, contingut, { max, maxBanda = 0.62 }) {
  const { linies, banda: tBanda } = partTitular(contingut);
  const t = titular(f, area, c, linies.length ? linies : [tBanda], { max });
  if (!tBanda || !linies.length) return t;
  const b = banda(f, area, c, tBanda, { max: t.mida * maxBanda });
  const sep = t.mida * 0.12;
  return { h: t.h + sep + b.h, cap: t.cap && b.cap, mida: t.mida, dibuixa: (y) => t.dibuixa(y) + b.dibuixa(y + t.h + sep) };
}

/** Pes del text corrent: 600 si el contrast permet text xicotet; si no, 800 (perquè compte com a «gran»). */
export const pesCos = (fg, bg) => (fg.startsWith('url(') || contrast(fg, bg) >= CONTRAST_XICOTET ? 600 : 800);

/**
 * Paràgraf partit en línies, alineat a l'esquerra.
 * @param opcions { mida, pes, majus, espaiat, interlineat, color, sobre }
 */
export function paragraf(f, area, c, contingut, { mida, pes, majus = false, espaiat = 0, interlineat = 1.22, color, sobre, ample = area.w, x = area.x } = {}) {
  const fg = color ?? c.ink;
  const bg = sobre ?? c.ground;
  const p = pes ?? pesCos(fg, bg);
  const min = midaMinimaText(fg, bg, f);
  const m = Math.max(min, mida);
  const tx = majus ? majuscules(contingut) : String(contingut ?? '');
  if (!tx.trim()) return null;
  const linies = partix(tx, { ampleMax: ample, mida: m, pes: p, espaiat });
  const capH = m * metriques(p).majuscula;
  const pas = m * interlineat;
  const h = capH + pas * (linies.length - 1) + m * 0.22; // + descendents
  const cap = linies.every((l) => amplada(l, { pes: p, mida: m, espaiat }) <= ample + 0.5);
  return {
    h,
    cap,
    dibuixa: (y) => linies.map((l, i) => text(x, y + capH + i * pas, l, { pes: p, mida: m, espaiat, color: fg, sobre: bg })).join(''),
  };
}

/** Diversos blocs apilats com un de sol, amb separació. */
export function pila(blocs, sep = 0) {
  const bs = blocs.filter(Boolean);
  if (!bs.length) return null;
  const h = bs.reduce((s, b) => s + b.h, 0) + sep * (bs.length - 1);
  return {
    h,
    cap: bs.every((b) => b.cap !== false),
    dibuixa: (y) => {
      let yy = y;
      return bs
        .map((b) => {
          const o = b.dibuixa(yy, b.h);
          yy += b.h + sep;
          return o;
        })
        .join('');
    },
  };
}
