// Mobilització / bloc a una mani (model «Columna llibertària 11N»).
import { context, titularDestacat, signatura, pila } from '../components/base.js';
import { graellaCaixes } from '../components/caixes.js';
import { data3d, midaData3d } from '../components/data3d.js';
import { text, autofit, amplada, partix, majuscules, metriques } from '../core/text.js';
import { midaMinimaText } from '../tokens.js';
import { escalaTipo, ilustracio, ajustaICompon } from './comu.js';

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
    { clau: 'data3d', etiqueta: 'Data o número en 3D', tipus: 'text', max: 6 },
    { clau: 'frase', etiqueta: 'Frase davall de la data', tipus: 'text', max: 40 },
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
  ],
  il_lustracions: ['galeria', 'foto', 'cap'],
  opcions: { ilustracio: 'galeria', imatge: 'colom-volant', segonaCaixa: true },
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

      // bloc central: il·lustració + data 3D; s'emporta l'espai que sobra
      const central = {
        flex: { min: area.h * 0.2 * e, max: area.h * 0.62 },
        h: 0,
        dibuixa: (y, h) => {
          const zona = { x: area.x, y, w: area.w, h };
          const il = d.ilustracio ?? 'galeria';
          const ambIl = il !== 'cap';
          const costat = ambIl && zona.w / zona.h > 1.15;
          const zIl = !ambIl ? null : costat ? { ...zona, w: zona.w * 0.5 } : { ...zona, h: zona.h * 0.56 };
          const zData = !ambIl
            ? zona
            : costat
              ? { x: zona.x + zona.w * 0.52, y: zona.y, w: zona.w * 0.48, h: zona.h }
              : { x: zona.x, y: zona.y + zona.h * 0.58, w: zona.w, h: zona.h * 0.42 };
          const out = [];
          if (zIl) out.push(ilustracio(il, zIl, c, ctx, k, zonesFoto));
          // grup de la data: 3D + frase + data completa, centrat en vertical a la seua zona
          const fr = frase(f, c, d.frase, { x: zData.x, ample: zData.w, max: 46 * k * e });
          const dt = frase(f, c, d.data, { x: zData.x, ample: zData.w, max: 24 * k * e, pes: 800, espaiat: 0.02 });
          const sep = 14 * k * e;
          const textos = pila([fr, dt], sep * 0.7);
          const hText = textos ? textos.h + sep * 1.4 : 0;
          if (d.data3d) {
            const mida = midaData3d(d.data3d, zData.w, Math.max(10, zData.h - hText), { max: 260 * k * e, k });
            const d3 = data3d(d.data3d, 0, 0, c, { mida, k });
            const total = d3.h + hText;
            // al costat de les banderes, la data s'arrima a dalt (prop del titular); apilada, es centra
            const y0 = zData.y + (costat ? 0 : Math.max(0, (zData.h - total) / 2));
            const cx = zData.x + Math.min(zData.w, d3.w) / 2;
            out.push(data3d(d.data3d, cx, y0 + d3.h / 2, c, { mida, k }).svg);
            if (textos) out.push(textos.dibuixa(y0 + d3.h + sep * 1.4));
          } else if (textos) {
            out.push(textos.dibuixa(zData.y + (zData.h - textos.h) / 2));
          }
          return out.join('');
        },
      };

      return [
        context(f, area, c, d.context, { max: 34 * k * e }),
        titularDestacat(f, area, c, d.titular, { max: 230 * k * e }),
        central,
        caixes.some((x) => x.hora || x.etiqueta) ? graellaCaixes(f, area, c, caixes, { e }) : null,
        signatura(f, area, c, { max: 22 * k }),
      ];
    });
  },
};
