// Convocatòria amb foto (model «Pel dret a l'habitatge»): la foto en riso és la protagonista.
import { titularDestacat, signatura, paragraf, context } from '../components/base.js';
import { franja } from '../components/caixes.js';
import { escalaTipo, ilustracio, ajustaICompon, blocImatge } from './comu.js';
import { blocQr, CAMPS_QR } from '../components/qr.js';

export default {
  id: 'convocatoria',
  nom: { va: 'Convocatòria amb foto', es: 'Convocatoria con foto' },
  descripcio: { va: 'Mani, concentració, acció: amb foto en riso', es: 'Mani, concentración, acción: con foto en riso' },
  camps: [
    { clau: 'titular', etiqueta: 'Titular', tipus: 'area', max: 80, ajuda: 'El que poses *entre asteriscs* va a la banda.' },
    { clau: 'subtitol', etiqueta: 'Subtítol', tipus: 'area', max: 120 },
    { clau: 'ciutat', etiqueta: 'Ciutat o barri', tipus: 'text', max: 30 },
    { grup: 'Franja de baix', claus: [
      { clau: 'hora', etiqueta: 'Hora', tipus: 'text', max: 8 },
      { clau: 'lloc', etiqueta: 'Lloc', tipus: 'text', max: 50 },
      { clau: 'data', etiqueta: 'Data', tipus: 'text', max: 40 },
    ] },
    ...CAMPS_QR,
  ],
  il_lustracions: ['galeria', 'foto', 'cap'],
  opcions: { ilustracio: 'galeria', imatge: 'edifici-grua' },
  exemple: {
    va: {
      titular: 'Pel dret a *l’habitatge*',
      subtitol: 'Ni un desnonament més. Els barris no es venen.',
      ciutat: 'Castelló',
      hora: '18h',
      lloc: 'Plaça Santa Clara',
      data: 'Dissabte 12 de desembre',
    },
    es: {
      titular: 'Por el derecho a *la vivienda*',
      subtitol: 'Ni un desahucio más. Los barrios no se venden.',
      ciutat: 'Castelló',
      hora: '18h',
      lloc: 'Plaça Santa Clara',
      data: 'Sábado 12 de diciembre',
    },
  },

  render(d, f, ctx) {
    const c = ctx.colors;
    const k = escalaTipo(f);
    const il = d.ilustracio ?? 'galeria';
    return ajustaICompon(f, c, (e, area, zonesFoto) => [
      titularDestacat(f, area, c, d.titular, { max: 170 * k * e }),
      paragraf(f, area, c, d.subtitol, { mida: 28 * k * e, pes: 800 }),
      il !== 'cap'
        ? blocImatge(d, area, { min: area.h * 0.22 * e, max: area.h * 0.62 }, (z) => ilustracio(il, z, c, ctx, k, zonesFoto))
        : null,
      context(f, area, c, d.ciutat, { max: 64 * k * e }),
      d.hora || d.lloc || d.data ? franja(f, area, c, { hora: d.hora, lloc: d.lloc, data: d.data }, { e }) : null,
      blocQr(f, area, c, d, { e }),
        signatura(f, area, c, { max: 22 * k }),
    ]);
  },
};
