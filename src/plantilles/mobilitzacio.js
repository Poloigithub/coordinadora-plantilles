// Mobilització / bloc a una mani (model «Columna llibertària 11N»).
import { context, titularDestacat, signatura, pila } from '../components/base.js';
import { graellaCaixes } from '../components/caixes.js';
import { data3d, midaData3d } from '../components/data3d.js';
import { text, autofit, amplada, partix, majuscules, metriques } from '../core/text.js';
import { midaMinimaText } from '../tokens.js';
import { escalaTipo, ilustracio, ajustaICompon, blocImatge } from './comu.js';
import { blocQr, CAMPS_QR } from '../components/qr.js';

/**
 * Frase en majúscules ajustada a un ample (p. ex. «VAGA GENERAL»). Si ni a la mida mínima cap
 * en una línia, es parteix en dues o més.
 */
function frase(f, c, contingut, { x, ample, max, pes = 900, espaiat = -0.02 }) {
  const t = majuscules(contingut);
  if (!t) return null;
  const min = midaMinimaText(c.ink, c.ground, f);
  const ajust = autofit(t, { ampleMax: ample, max: Math.max(max, min), min, pes, espaiat });
  const linies = ajust.cap ? [t] : partix(t, { ampleMax: ample, mida: ajust.mida, pes, espaiat });
  const capH = ajust.mida * metriques(pes).majuscula;
  const pas = ajust.mida * 1.08;
  const h = capH + pas * (linies.length - 1);
  const cap = linies.every((l) => amplada(l, { pes, mida: ajust.mida, espaiat }) <= ample + 0.5);
  return {
    h,
    cap,
    dibuixa: (y) => linies.map((l, i) => text(x, y + capH + i * pas, l, { pes, mida: ajust.mida, espaiat, color: c.ink, sobre: c.ground })).join(''),
  };
}

export default {
  id: 'mobilitzacio',
  nom: { va: 'Mobilització', es: 'Movilización' },
  descripcio: { va: 'Bloc a una mani, columna, concentració', es: 'Bloque en una mani, columna, concentración' },
  camps: [
    { clau: 'context', etiqueta: 'Context (frase curta de dalt)', tipus: 'text', max: 60 },
    { clau: 'titular', etiqueta: 'Titular', tipus: 'area', max: 80, ajuda: 'El que poses *entre asteriscs* va a la banda.' },
    { clau: 'ambData3d', etiqueta: 'Data o número en 3D (11N, 1M…)', tipus: 'interruptor' },
    { grup: 'Data en 3D', si: (d) => d.ambData3d, claus: [{ clau: 'data3d', etiqueta: 'Data o número', tipus: 'text', max: 6 }] },
    { clau: 'frase', etiqueta: 'Frase al costat de la data', tipus: 'text', max: 40 },
    { clau: 'data', etiqueta: 'Data completa', tipus: 'text', max: 50 },
    { grup: 'Caixa 1', claus: [
      { clau: 'hora1', etiqueta: 'Hora', tipus: 'text', max: 8 },
      { clau: 'etiqueta1', etiqueta: 'Què', tipus: 'text', max: 40 },
      { clau: 'lloc1', etiqueta: 'Lloc', tipus: 'text', max: 60 },
    ] },
    { clau: 'segonaCaixa', etiqueta: 'Segona caixa', tipus: 'interruptor' },
    { grup: 'Caixa 2', si: (d) => d.segonaCaixa, claus: [
      { clau: 'hora2', etiqueta: 'Hora', tipus: 'text', max: 8 },
      { clau: 'etiqueta2', etiqueta: 'Què', tipus: 'text', max: 40 },
      { clau: 'lloc2', etiqueta: 'Lloc', tipus: 'text', max: 60 },
    ] },
    ...CAMPS_QR,
  ],
  il_lustracions: ['galeria', 'foto', 'cap'],
  opcions: { ilustracio: 'galeria', imatge: 'colom-volant', segonaCaixa: true, ambData3d: true },
  exemple: {
    va: {
      context: 'Fins a la manifestació',
      titular: 'Columna *llibertària*',
      data3d: '11N',
      frase: 'Vaga general',
      data: 'Dimecres 11 de novembre',
      hora1: '17h',
      etiqueta1: 'Trobada de la columna',
      lloc1: 'Plaça Cronista Muntaner',
      hora2: '18h',
      etiqueta2: 'Manifestació',
      lloc2: 'Plaça Maria Agustina',
    },
    es: {
      context: 'Hasta la manifestación',
      titular: 'Columna *libertaria*',
      data3d: '11N',
      frase: 'Huelga general',
      data: 'Miércoles 11 de noviembre',
      hora1: '17h',
      etiqueta1: 'Encuentro de la columna',
      lloc1: 'Plaça Cronista Muntaner',
      hora2: '18h',
      etiqueta2: 'Manifestación',
      lloc2: 'Plaça Maria Agustina',
    },
  },

  render(d, f, ctx) {
    const c = ctx.colors;
    const k = escalaTipo(f);
    return ajustaICompon(f, c, (e, area, zonesFoto) => {
      const caixes = [{ hora: d.hora1, etiqueta: d.etiqueta1, lloc: d.lloc1 }];
      if (d.segonaCaixa && (d.hora2 || d.etiqueta2)) caixes.push({ hora: d.hora2, etiqueta: d.etiqueta2, lloc: d.lloc2 });

      const il = d.ilustracio ?? 'galeria';
      const ambIl = il !== 'cap';
      const ambD3 = d.ambData3d !== false && !!String(d.data3d ?? '').trim();
      const sep = 14 * k * e;

      /**
       * Fila de la data: el 3D a l'esquerra i, al costat, la frase i la data completa.
       * Sense 3D, la frase i la data ocupen tot l'ample.
       */
      const filaData = (altMax) => {
        const ampleD3 = ambD3 ? area.w * 0.46 : 0;
        const mida = ambD3 ? midaData3d(d.data3d, ampleD3, altMax, { max: 260 * k * e, k }) : 0;
        const d3 = ambD3 ? data3d(d.data3d, 0, 0, c, { mida, k }) : null;
        const xText = area.x + (d3 ? d3.w + sep * 2 : 0);
        const ampleText = area.x + area.w - xText;
        const fr = frase(f, c, d.frase, { x: xText, ample: ampleText, max: (d3 ? 46 : 64) * k * e });
        const dt = frase(f, c, d.data, { x: xText, ample: ampleText, max: (d3 ? 24 : 30) * k * e, pes: 800, espaiat: 0.02 });
        const textos = pila([fr, dt], sep * 0.7);
        const h = Math.max(d3 ? d3.h : 0, textos ? textos.h : 0);
        if (!h) return null;
        return {
          h,
          cap: textos ? textos.cap !== false : true,
          dibuixa: (y) =>
            (d3 ? data3d(d.data3d, area.x + d3.w / 2, y + h / 2, c, { mida, k }).svg : '') +
            (textos ? textos.dibuixa(y + (h - textos.h) / 2) : ''),
        };
      };

      // la imatge ocupa tot l'ample i s'emporta l'espai que sobra
      const imatge = ambIl
        ? blocImatge(d, area, { min: area.h * 0.18 * e, max: area.h * 0.7 }, (z) => ilustracio(il, z, c, ctx, k, zonesFoto))
        : null;
      // sense imatge, la fila de la data és la que creix (el 3D es fa més gran)
      const fila = ambIl
        ? filaData(area.h * 0.17 * e)
        : (() => {
            const base = filaData(area.h * 0.17 * e);
            if (!base) return null;
            return {
              flex: { min: base.h, max: area.h * 0.5 },
              h: 0,
              cap: base.cap,
              dibuixa: (y, h) => {
                const r = filaData(h);
                return r ? r.dibuixa(y + (h - r.h) / 2) : '';
              },
            };
          })();

      return [
        context(f, area, c, d.context, { max: 34 * k * e }),
        titularDestacat(f, area, c, d.titular, { max: 230 * k * e }),
        imatge,
        fila,
        caixes.some((x) => x.hora || x.etiqueta) ? graellaCaixes(f, area, c, caixes, { e }) : null,
        blocQr(f, area, c, d, { e }),
        signatura(f, area, c, { max: 22 * k }),
      ];
    });
  },
};
