// Caixes d'hora i lloc (graella de 1 o 2 columnes) i adhesiu girat +5°.
import { el, g, rotacio } from '../core/svg.js';
import { text, autofit, amplada, partix, majuscules, metriques } from '../core/text.js';
import { TIPO, midaMinimaText, midaGuia } from '../tokens.js';

const rad = (graus) => (graus * Math.PI) / 180;

/** Colors de cada tipus de caixa segons el tema. */
const colorsCaixa = (t, tipus) =>
  tipus === 2 ? { bg: t.box2Bg, fg: t.box2Fg, vora: t.box2Border } : { bg: t.box1Bg, fg: t.box1Fg, vora: null };

/**
 * Una caixa: hora enorme + etiqueta en majúscules + lloc.
 * @returns { w, h, cap, dibuixa(x, y, hFinal) }
 */
export function caixa(f, ample, t, { hora, etiqueta, lloc }, tipus = 1, e = 1) {
  const c = colorsCaixa(t, tipus);
  const k = f.w / 794;
  const vora = c.vora && c.vora !== c.bg ? (f.tipus === 'xarxes' ? 6 : 5) : 0;
  const pad = Math.round(16 * k) + vora;
  const dins = ample - 2 * pad;
  const minim = midaMinimaText(c.fg, c.bg, f);

  const tEtiq = majuscules(etiqueta);
  const espEtiq = TIPO.etiqueta.espaiat;
  const pesEtiq = 900;
  // en una línia si cap a la mida mínima; si no, es parteix en dues o més línies
  const fEtiq = autofit(tEtiq || ' ', { ampleMax: dins, max: Math.max(minim, midaGuia(TIPO.etiqueta.mida, f) * e), min: minim, pes: pesEtiq, espaiat: espEtiq });
  const linEtiq = !tEtiq ? [] : fEtiq.cap ? [tEtiq] : partix(tEtiq, { ampleMax: dins, mida: fEtiq.mida, pes: pesEtiq, espaiat: espEtiq });
  const capEtiq = fEtiq.mida * metriques(pesEtiq).majuscula;
  const pasEtiq = fEtiq.mida * 1.1;

  // l'hora, 4× l'etiqueta (i mai més de 92 px en A4 / 116 a 1080)
  const tHora = majuscules(hora).replace('H', 'h');
  const maxHora = Math.min(midaGuia(TIPO.hora.max, f), midaGuia(TIPO.etiqueta.mida, f) * 4) * e;
  const fHora = autofit(tHora, { ampleMax: dins, max: maxHora, min: minim * 2, espaiat: TIPO.hora.espaiat });
  const capHora = fHora.mida * metriques(900).majuscula;

  const midaLloc = Math.max(minim, midaGuia(TIPO.lloc.mida, f) * e);
  const linLloc = lloc ? partix(lloc, { ampleMax: dins, mida: midaLloc, pes: 800 }) : [];
  const capLloc = midaLloc * metriques(800).majuscula;
  const pasLloc = midaLloc * 1.15;

  const sep = 12 * k;
  const hContingut = capHora + (linEtiq.length ? sep * 1.4 + capEtiq + pasEtiq * (linEtiq.length - 1) : 0) + (linLloc.length ? sep + capLloc + pasLloc * (linLloc.length - 1) : 0);
  const h = hContingut + 2 * pad;
  const cap = fHora.cap && linEtiq.every((l) => amplada(l, { pes: pesEtiq, mida: fEtiq.mida, espaiat: espEtiq }) <= dins + 0.5);

  return {
    w: ample,
    h,
    cap,
    dibuixa: (x, y, hFinal = h) => {
      const parts = [
        el('rect', {
          x: x + vora / 2,
          y: y + vora / 2,
          width: ample - vora,
          height: hFinal - vora,
          fill: c.bg,
          stroke: vora ? c.vora : undefined,
          'stroke-width': vora || undefined,
        }),
      ];
      let yy = y + pad + capHora;
      parts.push(text(x + pad, yy, tHora, { mida: fHora.mida, espaiat: TIPO.hora.espaiat, color: c.fg, sobre: c.bg }));
      if (linEtiq.length) {
        yy += sep * 1.4 + capEtiq;
        linEtiq.forEach((l, i) =>
          parts.push(text(x + pad, yy + i * pasEtiq, l, { pes: pesEtiq, mida: fEtiq.mida, espaiat: espEtiq, color: c.fg, sobre: c.bg })),
        );
        yy += pasEtiq * (linEtiq.length - 1);
      }
      if (linLloc.length) {
        yy += sep + capLloc;
        linLloc.forEach((l, i) =>
          parts.push(text(x + pad, yy + i * pasLloc, l, { pes: 800, mida: midaLloc, color: c.fg, sobre: c.bg })),
        );
      }
      return parts.join('');
    },
  };
}

/** Graella de 1 o 2 caixes (la 1a de tipus 1, la 2a de tipus 2), d'igual alçada. */
export function graellaCaixes(f, area, t, dades, { e = 1 } = {}) {
  const n = dades.length;
  const gap = Math.round(f.w * 0.03);
  const ample = n > 1 ? (area.w - gap) / 2 : area.w;
  const caixes = dades.map((d, i) => caixa(f, ample, t, d, i === 0 ? 1 : 2, e));
  const h = Math.max(...caixes.map((c) => c.h));
  return {
    h,
    cap: caixes.every((c) => c.cap),
    dibuixa: (y) => caixes.map((c, i) => c.dibuixa(area.x + i * (ample + gap), y, h)).join(''),
  };
}

/** Adhesiu: caixa de color d'accent girada +5° amb «+ SOPAR!» i una frase curta. Va a la dreta. */
export function adhesiu(f, area, t, { titol, frase }) {
  const k = f.w / 794;
  const angle = TIPO.rotacio.adhesiu;
  const ample = Math.min(area.w, Math.round(area.w * 0.5));
  const pad = Math.round(16 * k);
  const dins = ample - 2 * pad;
  const minim = midaMinimaText(t.accentFg, t.accent, f);
  const tTitol = majuscules(titol);
  const fTitol = autofit(tTitol, { ampleMax: dins, max: 56 * k, min: minim });
  const capTitol = fTitol.mida * metriques(900).majuscula;
  const midaFrase = Math.max(minim, 20 * k);
  const linFrase = frase ? partix(frase, { ampleMax: dins, mida: midaFrase, pes: 800 }) : [];
  const capFrase = midaFrase * metriques(800).majuscula;
  const pasFrase = midaFrase * 1.2;
  const sep = 12 * k;
  const hCaixa = 2 * pad + capTitol + (linFrase.length ? sep + capFrase + pasFrase * (linFrase.length - 1) : 0);
  // caixa girada: ocupa més en vertical
  const hGir = ample * Math.sin(rad(angle)) + hCaixa * Math.cos(rad(angle));
  const wGir = ample * Math.cos(rad(angle)) + hCaixa * Math.sin(rad(angle));
  return {
    h: hGir,
    cap: fTitol.cap,
    dibuixa: (y) => {
      const x0 = area.x + area.w - wGir / 2 - ample / 2;
      const cx = area.x + area.w - wGir / 2;
      const cy = y + hGir / 2;
      const y0 = cy - hCaixa / 2;
      let yy = y0 + pad + capTitol;
      const parts = [
        el('rect', { x: x0, y: y0, width: ample, height: hCaixa, fill: t.accent }),
        text(x0 + pad, yy, tTitol, { mida: fTitol.mida, espaiat: -0.02, color: t.accentFg, sobre: t.accent }),
      ];
      yy += sep + capFrase;
      linFrase.forEach((l, i) =>
        parts.push(text(x0 + pad, yy + i * pasFrase, l, { pes: 800, mida: midaFrase, color: t.accentFg, sobre: t.accent })),
      );
      return g({ transform: rotacio(angle, cx, cy) }, parts);
    },
  };
}

/**
 * Franja d'una sola línia: hora enorme a l'esquerra i lloc + data a la dreta (model «Pel dret a l'habitatge»).
 */
export function franja(f, area, t, { hora, lloc, data }, { e = 1 } = {}) {
  const k = f.w / 794;
  const bg = t.box1Bg;
  const fg = t.box1Fg;
  const minim = midaMinimaText(fg, bg, f);
  const pad = Math.round(18 * k);
  const tHora = majuscules(hora).replace('H', 'h');
  const ampleHora = tHora ? (area.w - 2 * pad) * 0.38 : 0;
  const fHora = autofit(tHora || ' ', { ampleMax: ampleHora, max: midaGuia(TIPO.hora.max, f) * 1.2 * e, min: minim * 2, espaiat: TIPO.hora.espaiat });
  const capHora = tHora ? fHora.mida * metriques(900).majuscula : 0;
  const xDreta = area.x + pad + (tHora ? ampleHora + pad : 0);
  const ampleDreta = area.x + area.w - pad - xDreta;
  const tLloc = majuscules(lloc);
  const mLloc = Math.max(minim, 38 * k * e);
  const linLloc = tLloc ? partix(tLloc, { ampleMax: ampleDreta, mida: mLloc, pes: 900, espaiat: -0.02 }) : [];
  const tData = majuscules(data);
  const fData = autofit(tData || ' ', { ampleMax: ampleDreta, max: Math.max(minim, 24 * k * e), min: minim, pes: 800, espaiat: 0.02 });
  const linData = !tData ? [] : fData.cap ? [tData] : partix(tData, { ampleMax: ampleDreta, mida: fData.mida, pes: 800, espaiat: 0.02 });
  const capLloc = mLloc * metriques(900).majuscula;
  const pasLloc = mLloc * 0.98;
  const capData = fData.mida * metriques(800).majuscula;
  const pasData = fData.mida * 1.12;
  const sep = 12 * k;
  const hDreta =
    (linLloc.length ? capLloc + pasLloc * (linLloc.length - 1) : 0) +
    (linData.length ? (linLloc.length ? sep * 1.3 : 0) + capData + pasData * (linData.length - 1) : 0);
  const h = Math.max(capHora, hDreta) + 2 * pad;
  const cap =
    fHora.cap &&
    linLloc.every((l) => amplada(l, { mida: mLloc, espaiat: -0.02 }) <= ampleDreta + 0.5) &&
    linData.every((l) => amplada(l, { pes: 800, mida: fData.mida, espaiat: 0.02 }) <= ampleDreta + 0.5);
  return {
    h,
    cap,
    dibuixa: (y) => {
      const out = [el('rect', { x: area.x, y, width: area.w, height: h, fill: bg })];
      if (tHora) out.push(text(area.x + pad, y + (h + capHora) / 2, tHora, { mida: fHora.mida, espaiat: TIPO.hora.espaiat, color: fg, sobre: bg }));
      let yy = y + (h - hDreta) / 2;
      if (linLloc.length) {
        yy += capLloc;
        linLloc.forEach((l, i) => out.push(text(xDreta, yy + i * pasLloc, l, { mida: mLloc, espaiat: -0.02, color: fg, sobre: bg })));
        yy += pasLloc * (linLloc.length - 1) + sep * 1.3;
      }
      if (linData.length) {
        yy += capData;
        linData.forEach((l, i) => out.push(text(xDreta, yy + i * pasData, l, { pes: 800, mida: fData.mida, espaiat: 0.02, color: fg, sobre: bg })));
      }
      return out.join('');
    },
  };
}
