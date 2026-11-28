// Components estructurals comuns a tots els formats. `c` són sempre els tokens del tema (tokens.js).
import { el, g, rotacio } from '../core/svg.js';
import { text, autofit, amplada, majuscules, metriques } from '../core/text.js';
import { TIPO, midaMinimaText } from '../tokens.js';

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
  const espaiat = TIPO.etiqueta.espaiat;
  const min = midaMinimaText(c.ink, c.ground, f);
  const { mida, cap } = autofit(contingut, { ampleMax: area.w, max: Math.max(max, min), min, pes: 800, espaiat });
  const h = mida * metriques(800).majuscula;
  return {
    h,
    cap,
    dibuixa: (y) => text(f.w / 2, y + h, contingut, { pes: 800, mida, espaiat, color: c.ink, sobre: c.ground, ancora: 'middle' }),
  };
}

/** Titular gegant d'una o més línies, ajustat a l'ample. */
export function titular(f, area, c, linies, { max, min: minDonat = f.midaMinima * 2 }) {
  const min = Math.max(minDonat, midaMinimaText(c.ink, c.ground, f));
  const ls = linies.map(majuscules).filter(Boolean);
  const { espaiat, interlineat } = TIPO.titular;
  const { mida, cap } = autofit(ls, { ampleMax: area.w, max, min, espaiat });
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
  const { espaiat } = TIPO.titular;
  const angle = TIPO.rotacio.banda;
  // el gir fa créixer l'ample; reservem el que ocupa la diagonal
  const coll = Math.cos(rad(angle));
  const padX = 0.18;
  const ajust = autofit(t, { ampleMax: area.w / coll, max, min, espaiat });
  let mida = ajust.mida;
  const ampleRect = (m) => amplada(t, { mida: m, espaiat }) + 2 * padX * m;
  while (ampleRect(mida) * coll > area.w && mida > min) mida -= 0.5;
  const capH = mida * metriques(900).majuscula;
  const padY = 0.16 * mida;
  const rw = ampleRect(mida);
  const rh = capH + 2 * padY;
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
        text(x0 + padX * mida, y0 + padY + capH, t, { mida, espaiat, color: c.bandFg, sobre: c.bandBg }),
      ]);
    },
  };
}

/** Línia de context: frase curta en majúscules 900. */
export function context(f, area, c, contingut, { max }) {
  const t = majuscules(contingut);
  const espaiat = -0.02;
  const min = midaMinimaText(c.ink, c.ground, f);
  const { mida, cap } = autofit(t, { ampleMax: area.w, max: Math.max(max, min), min, espaiat });
  const h = mida * metriques(900).majuscula;
  return { h, cap, mida, dibuixa: (y) => text(area.x, y + h, t, { mida, espaiat, color: c.ink, sobre: c.ground }) };
}
