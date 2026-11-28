// Agenda de la setmana: diversos actes en una sola peça (molt útil per a stories).
import { context, titularDestacat, signatura, paragraf, pila } from '../components/base.js';
import { el } from '../core/svg.js';
import { text, autofit, partix, majuscules, metriques, amplada } from '../core/text.js';
import { midaMinimaText } from '../tokens.js';
import { escalaTipo, ajustaICompon } from './comu.js';
import { blocQr, CAMPS_QR } from '../components/qr.js';

const N = 6;
const campsActe = (i) => ({
  grup: `Acte ${i}`,
  claus: [
    { clau: `dia${i}`, etiqueta: 'Dia', tipus: 'text', max: 10 },
    { clau: `hora${i}`, etiqueta: 'Hora', tipus: 'text', max: 8 },
    { clau: `titol${i}`, etiqueta: 'Què', tipus: 'text', max: 60 },
    { clau: `lloc${i}`, etiqueta: 'On', tipus: 'text', max: 50 },
  ],
});

/** Una fila: el dia en una caixa de tinta i, al costat, hora + què (900) i on (800). */
function fila(f, area, c, a, e, ampleDia) {
  const k = f.w / 794;
  const pad = 12 * k;
  const xT = area.x + ampleDia + 16 * k;
  const ampleT = area.x + area.w - xT;
  const minG = midaMinimaText(c.ink, c.ground, f);
  const minCaixa = midaMinimaText(c.box1Fg, c.box1Bg, f);
  const titol = majuscules([a.hora, a.titol].filter(Boolean).join(' · '));
  // el títol manté la mida i, si cal, passa a dues línies (no s'encongeix fins a quedar més menut que el lloc)
  const fT = { mida: Math.max(minG, 32 * k * e) };
  const linT = !titol ? [] : partix(titol, { ampleMax: ampleT, mida: fT.mida, pes: 900, espaiat: -0.02 });
  const capT = fT.mida * metriques(900).majuscula;
  const pasT = fT.mida * 0.98;
  const lloc = paragraf(f, { ...area, x: xT, w: ampleT }, c, a.lloc, { mida: Math.min(22 * k * e, fT.mida * 0.72), pes: 800, x: xT, ample: ampleT });
  const hT = (linT.length ? capT + pasT * (linT.length - 1) : 0) + (lloc ? 8 * k + lloc.h : 0);
  const dia = majuscules(a.dia);
  const fD = autofit(dia || ' ', { ampleMax: ampleDia - 2 * pad, max: Math.max(minCaixa, 44 * k * e), min: minCaixa, espaiat: -0.03 });
  const capD = fD.mida * metriques(900).majuscula;
  const h = Math.max(hT, capD + 2 * pad);
  return {
    h,
    cap: fD.cap && (linT.length ? linT : []).every((l) => amplada(l, { mida: fT.mida, espaiat: -0.02 }) <= ampleT + 0.5) && (lloc?.cap ?? true),
    dibuixa: (y) => {
      const out = [el('rect', { x: area.x, y, width: ampleDia, height: h, fill: c.box1Bg })];
      if (dia) out.push(text(area.x + pad, y + (h + capD) / 2, dia, { mida: fD.mida, espaiat: -0.03, color: c.box1Fg, sobre: c.box1Bg }));
      let yy = y + (h - hT) / 2;
      if (linT.length) {
        yy += capT;
        linT.forEach((l, i) => out.push(text(xT, yy + i * pasT, l, { mida: fT.mida, espaiat: -0.02, color: c.ink, sobre: c.ground })));
        yy += pasT * (linT.length - 1) + 8 * k;
      }
      if (lloc) out.push(lloc.dibuixa(yy));
      return out.join('');
    },
  };
}

export default {
  id: 'agenda',
  nom: { va: 'Agenda de la setmana', es: 'Agenda de la semana' },
  descripcio: { va: 'Diversos actes en una peça; ideal per a stories', es: 'Varios actos en una pieza; ideal para stories' },
  camps: [
    { clau: 'context', etiqueta: 'Etiqueta de dalt', tipus: 'text', max: 40 },
    { clau: 'titular', etiqueta: 'Titular', tipus: 'area', max: 60, ajuda: 'El que poses *entre asteriscs* va a la banda.' },
    { clau: 'setmana', etiqueta: 'Dates de la setmana', tipus: 'text', max: 60 },
    ...Array.from({ length: N }, (_, i) => campsActe(i + 1)),
    ...CAMPS_QR,
  ],
  il_lustracions: ['cap'],
  opcions: { ilustracio: 'cap' },
  exemple: {
    va: {
      context: 'Agenda llibertària',
      titular: 'Aquesta *setmana*',
      setmana: 'Del 30 de novembre al 5 de desembre',
      dia1: 'Dl 30', hora1: '19h', titol1: 'Assemblea oberta', lloc1: 'ECA La Verduleria',
      dia2: 'Dc 2', hora2: '18h', titol2: "Taller d'autodefensa laboral", lloc2: 'Ateneu Llibertari',
      dia3: 'Dj 3', hora3: '20h', titol3: 'Cinefòrum: Tierra y libertad', lloc3: 'ECA La Verduleria',
      dia4: 'Dv 4', hora4: '19h', titol4: 'Xerrada: habitatge i barris', lloc4: 'Casal Popular',
      dia5: 'Ds 5', hora5: '11h', titol5: "Mercat d'intercanvi", lloc5: 'Plaça de la Pau',
    },
    es: {
      context: 'Agenda libertaria',
      titular: 'Esta *semana*',
      setmana: 'Del 30 de noviembre al 5 de diciembre',
      dia1: 'Lu 30', hora1: '19h', titol1: 'Asamblea abierta', lloc1: 'ECA La Verduleria',
      dia2: 'Mi 2', hora2: '18h', titol2: 'Taller de autodefensa laboral', lloc2: 'Ateneu Llibertari',
      dia3: 'Ju 3', hora3: '20h', titol3: 'Cinefórum: Tierra y libertad', lloc3: 'ECA La Verduleria',
      dia4: 'Vi 4', hora4: '19h', titol4: 'Charla: vivienda y barrios', lloc4: 'Casal Popular',
      dia5: 'Sá 5', hora5: '11h', titol5: 'Mercado de intercambio', lloc5: 'Plaça de la Pau',
    },
  },

  render(d, f, ctx) {
    const c = ctx.colors;
    const k = escalaTipo(f);
    const actes = Array.from({ length: N }, (_, i) => i + 1)
      .map((i) => ({ dia: d[`dia${i}`], hora: d[`hora${i}`], titol: d[`titol${i}`], lloc: d[`lloc${i}`] }))
      .filter((a) => a.dia || a.titol);
    return ajustaICompon(f, c, (e, area) => {
      const ampleDia = Math.round(area.w * 0.24);
      // la llista d'actes creix fins a omplir l'espai (entre 1× i 1,8× la mida base)
      const llista = (esc) => pila(actes.map((a) => fila(f, area, c, a, e * esc, ampleDia)), 14 * k * e * esc);
      const base = llista(1);
      const files = !base
        ? null
        : {
            flex: { min: base.h, max: llista(1.8).h },
            h: 0,
            cap: base.cap,
            dibuixa: (y, h) => {
              let lo = 1;
              let hi = 1.8;
              for (let i = 0; i < 14; i++) {
                const m = (lo + hi) / 2;
                if (llista(m).h <= h) lo = m;
                else hi = m;
              }
              const l = llista(lo);
              return l.dibuixa(y + (h - l.h) / 2);
            },
          };
      return [
        context(f, area, c, d.context, { max: 34 * k * e }),
        titularDestacat(f, area, c, d.titular, { max: 170 * k * e }),
        paragraf(f, area, c, d.setmana, { mida: 26 * k * e, pes: 800 }),
        files,
        blocQr(f, area, c, d, { e }),
        signatura(f, area, c, { max: 22 * k }),
      ];
    });
  },
};
