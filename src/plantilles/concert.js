// Concert / festa / fira: titular, imatge, cartell de grups o activitats, adhesiu amb el preu i franja.
import { context, titularDestacat, signatura } from '../components/base.js';
import { franja, adhesiu } from '../components/caixes.js';
import { text, autofit, majuscules, metriques } from '../core/text.js';
import { midaMinimaText } from '../tokens.js';
import { escalaTipo, ilustracio, ajustaICompon, blocImatge } from './comu.js';
import { blocQr, CAMPS_QR } from '../components/qr.js';

/** El cartell: una línia per grup o activitat, cada una ajustada a l'ample i un poc més menuda que l'anterior. */
function cartell(f, area, c, contingut, e) {
  const k = f.w / 794;
  const linies = String(contingut ?? '')
    .split('\n')
    .map((l) => majuscules(l.trim()))
    .filter(Boolean);
  if (!linies.length) return null;
  const min = midaMinimaText(c.ink, c.ground, f);
  const mides = linies.map((l, i) => autofit(l, { ampleMax: area.w, max: Math.max(min, (76 - i * 10) * k * e), min, espaiat: -0.03 }));
  const caps = mides.map((m) => m.mida * metriques(900).majuscula);
  const sep = 10 * k * e;
  const h = caps.reduce((s, x) => s + x, 0) + sep * (linies.length - 1);
  return {
    h,
    cap: mides.every((m) => m.cap),
    dibuixa: (y) => {
      let yy = y;
      return linies
        .map((l, i) => {
          yy += caps[i];
          const out = text(area.x, yy, l, { mida: mides[i].mida, espaiat: -0.03, color: c.ink, sobre: c.ground });
          yy += sep;
          return out;
        })
        .join('');
    },
  };
}

export default {
  id: 'concert',
  nom: { va: 'Concert / festa / fira', es: 'Concierto / fiesta / feria' },
  descripcio: { va: 'Grups o activitats, preu i lloc', es: 'Grupos o actividades, precio y lugar' },
  camps: [
    { clau: 'context', etiqueta: 'Context (frase curta de dalt)', tipus: 'text', max: 60 },
    { clau: 'titular', etiqueta: 'Titular', tipus: 'area', max: 70, ajuda: 'El que poses *entre asteriscs* va a la banda.' },
    { clau: 'cartell', etiqueta: 'Cartell (un grup o activitat per línia)', tipus: 'area', max: 200 },
    { clau: 'adhesiu', etiqueta: 'Adhesiu (preu, entrada…)', tipus: 'interruptor' },
    { grup: 'Adhesiu', si: (d) => d.adhesiu, claus: [
      { clau: 'adhesiuTitol', etiqueta: 'Títol de l’adhesiu', tipus: 'text', max: 18 },
      { clau: 'adhesiuFrase', etiqueta: 'Frase', tipus: 'text', max: 70 },
    ] },
    { grup: 'Franja de baix', claus: [
      { clau: 'hora', etiqueta: 'Hora', tipus: 'text', max: 8 },
      { clau: 'lloc', etiqueta: 'Lloc', tipus: 'text', max: 50 },
      { clau: 'data', etiqueta: 'Data', tipus: 'text', max: 40 },
    ] },
    ...CAMPS_QR,
  ],
  il_lustracions: ['galeria', 'foto', 'cap'],
  opcions: { ilustracio: 'galeria', imatge: 'bandada', adhesiu: true },
  exemple: {
    va: {
      context: 'Festa per la caixa de resistència',
      titular: 'Concert *solidari*',
      cartell: 'Les Ratetes\nPunk de Barri\nDJ Aurora',
      adhesiuTitol: 'Taquilla inversa',
      adhesiuFrase: 'Paga el que pugues: tot va a la caixa de resistència',
      hora: '20h',
      lloc: 'ECA La Verduleria',
      data: 'Dissabte 19 de desembre',
    },
    es: {
      context: 'Fiesta por la caja de resistencia',
      titular: 'Concierto *solidario*',
      cartell: 'Les Ratetes\nPunk de Barri\nDJ Aurora',
      adhesiuTitol: 'Taquilla inversa',
      adhesiuFrase: 'Paga lo que puedas: todo va a la caja de resistencia',
      hora: '20h',
      lloc: 'ECA La Verduleria',
      data: 'Sábado 19 de diciembre',
    },
  },

  render(d, f, ctx) {
    const c = ctx.colors;
    const k = escalaTipo(f);
    const il = d.ilustracio ?? 'galeria';
    return ajustaICompon(f, c, (e, area, zonesFoto) => {
      const ad = d.adhesiu && d.adhesiuTitol ? adhesiu(f, area, c, { titol: d.adhesiuTitol, frase: d.adhesiuFrase }) : null;
      let central = null;
      if (il !== 'cap') {
        const bloc = blocImatge(d, area, { min: Math.max(ad ? ad.h : 0, area.h * 0.14 * e), max: area.h * 0.5 }, (z) => ilustracio(il, z, c, ctx, k, zonesFoto));
        central = { ...bloc, dibuixa: (y, h) => bloc.dibuixa(y, h) + (ad ? ad.dibuixa(y) : '') };
      } else if (ad) {
        central = { h: ad.h, dibuixa: (y) => ad.dibuixa(y) };
      }
      return [
        context(f, area, c, d.context, { max: 32 * k * e }),
        titularDestacat(f, area, c, d.titular, { max: 190 * k * e }),
        central,
        cartell(f, area, c, d.cartell, e),
        d.hora || d.lloc || d.data ? franja(f, area, c, { hora: d.hora, lloc: d.lloc, data: d.data }, { e }) : null,
        blocQr(f, area, c, d, { e }),
        signatura(f, area, c, { max: 22 * k }),
      ];
    });
  },
};
