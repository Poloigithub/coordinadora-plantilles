// Text ric: paràgrafs amb paraules *destacades* (en banda invertida dins de la línia) que s'ajusten
// a la mida més gran que omple l'espai disponible. El fan servir la cita, el comunicat i la dada.
import { el } from '../core/svg.js';
import { text, amplada, majuscules, metriques } from '../core/text.js';
import { midaMinimaText, contrast, CONTRAST_XICOTET } from '../tokens.js';

/** «Ni déu, ni estat, *ni patró*» → paraules amb la marca de destacat. Intro = salt de línia. */
export function tokens(s, { majus = false } = {}) {
  const out = [];
  String(s ?? '')
    .split('\n')
    .forEach((linia, i) => {
      if (i) out.push({ salt: true });
      linia.split('*').forEach((tros, j) => {
        const hi = j % 2 === 1;
        for (const p of tros.split(/\s+/).filter(Boolean)) out.push({ t: majus ? majuscules(p) : p, hi });
      });
    });
  return out;
}

function parteix(toks, ample, mida, pes, espaiat) {
  const esp = amplada(' ', { pes, mida }) + espaiat * mida;
  const linies = [];
  let actual = [];
  let w = 0;
  for (const tk of toks) {
    if (tk.salt) {
      linies.push({ paraules: actual, w });
      actual = [];
      w = 0;
      continue;
    }
    const pw = amplada(tk.t, { pes, mida, espaiat });
    if (actual.length && w + esp + pw > ample) {
      linies.push({ paraules: actual, w });
      actual = [];
      w = 0;
    }
    actual.push({ ...tk, w: pw });
    w += (actual.length > 1 ? esp : 0) + pw;
  }
  if (actual.length) linies.push({ paraules: actual, w });
  return { linies: linies.filter((l) => l.paraules.length), esp };
}

/**
 * Bloc de text ric. Amb `flex`, s'emporta l'espai sobrant i tria la mida més gran (≤ max) que hi cap.
 * @param opcions { min, max, pes, majus, interlineat, espaiat, flex }
 */
export function textRic(f, area, c, contingut, { min: minDonat, max, pes = 900, majus = true, interlineat = 0.95, espaiat = -0.02, flex = true } = {}) {
  const toks = tokens(contingut, { majus });
  if (!toks.some((t) => t.t)) return null;
  const hiHa = toks.some((t) => t.hi);
  // si el destacat no arriba a 4,5:1 (p. ex. blanc sobre roig), el bloc va a 800 perquè compte com a text gran
  if (hiHa && pes < 800 && contrast(c.bandFg, c.bandBg) < CONTRAST_XICOTET) pes = 800;
  const min = Math.max(minDonat ?? f.midaMinima, midaMinimaText(c.ink, c.ground, f), hiHa ? midaMinimaText(c.bandFg, c.bandBg, f) : 0);
  const capR = metriques(pes).majuscula;
  const padY = 0.14;
  const padX = hiHa ? 0.12 : 0; // marge perquè el fons del destacat no isca de l'àrea
  const mesura = (m) => {
    const ample = area.w - 2 * padX * m;
    const { linies, esp } = parteix(toks, ample, m, pes, espaiat);
    const pas = m * (interlineat + (hiHa ? 2 * padY : 0));
    const h = m * capR + pas * (linies.length - 1) + (hiHa ? 2 * m * padY : 0) + (pes < 900 && !majus ? m * 0.22 : 0);
    const cap = linies.every((l) => l.w <= ample + 0.5);
    return { linies, esp, pas, h, cap, m, x0: area.x + padX * m };
  };
  const millor = (alt) => {
    // la mida més gran que cap en l'alçada (cerca binària; l'alçada creix amb la mida)
    let lo = min;
    let hi = Math.max(min, max);
    if (mesura(lo).h > alt) return mesura(lo);
    for (let i = 0; i < 22; i++) {
      const mig = (lo + hi) / 2;
      if (mesura(mig).h <= alt && mesura(mig).cap) lo = mig;
      else hi = mig;
    }
    return mesura(Math.floor(lo * 10) / 10);
  };
  const dibuixaAmb = (r, y) => {
    const out = [];
    const capH = r.m * capR;
    r.linies.forEach((l, i) => {
      const base = y + capH + i * r.pas + (hiHa ? r.m * padY : 0);
      let x = r.x0;
      // rectangles de les tirades destacades de la línia
      let inici = null;
      l.paraules.forEach((p, j) => {
        if (p.hi && inici === null) inici = x;
        const fi = x + p.w;
        const seguentHi = l.paraules[j + 1]?.hi;
        if (p.hi && !seguentHi) {
          const pad = r.m * 0.12;
          out.push(el('rect', { x: inici - pad, y: base - capH - r.m * padY, width: fi - inici + 2 * pad, height: capH + 2 * r.m * padY, fill: c.bandBg }));
          inici = null;
        }
        x = fi + r.esp;
      });
      x = r.x0;
      for (const p of l.paraules) {
        out.push(
          text(x, base, p.t, {
            pes,
            mida: r.m,
            espaiat,
            color: p.hi ? c.bandFg : c.ink,
            sobre: p.hi ? c.bandBg : c.ground,
          }),
        );
        x += p.w + r.esp;
      }
    });
    return out.join('');
  };
  const alMinim = mesura(min);
  if (!flex) {
    const r = millor(Infinity);
    return { h: r.h, cap: r.cap, dibuixa: (y) => dibuixaAmb(r, y) };
  }
  return {
    h: 0,
    flex: { min: alMinim.h, max: mesura(max).h },
    cap: alMinim.cap,
    // si el text no pot créixer més (el limita l'ample), es centra en el seu espai: cap buit gran
    dibuixa: (y, h) => {
      const r = millor(h);
      return dibuixaAmb(r, y + Math.max(0, (h - r.h) / 2));
    },
  };
}
