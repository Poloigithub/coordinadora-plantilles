// Comunicat / text per a xarxes: titular + 3–5 línies de text + signatura. Pensat per a post i story.
import { context, titularDestacat, signatura } from '../components/base.js';
import { textRic } from '../components/text-ric.js';
import { pesCos } from '../components/base.js';
import { escalaTipo, ajustaICompon } from './comu.js';
import { blocQr, CAMPS_QR } from '../components/qr.js';

export default {
  id: 'comunicat',
  nom: { va: 'Comunicat', es: 'Comunicado' },
  descripcio: { va: 'Titular i unes línies de text, sense imatge', es: 'Titular y unas líneas de texto, sin imagen' },
  camps: [
    { clau: 'context', etiqueta: 'Etiqueta de dalt', tipus: 'text', max: 40 },
    { clau: 'titular', etiqueta: 'Titular', tipus: 'area', max: 90, ajuda: 'El que poses *entre asteriscs* va a la banda.' },
    { clau: 'cos', etiqueta: 'Text (3–5 línies; pots fer paràgrafs amb Intro)', tipus: 'area', max: 700, ajuda: 'També ací pots destacar *paraules* entre asteriscs.' },
    ...CAMPS_QR,
  ],
  il_lustracions: ['cap'],
  opcions: { ilustracio: 'cap' },
  exemple: {
    va: {
      context: 'Comunicat',
      titular: 'Els desnonaments *no s’aturen sols*',
      cos: 'Aquesta setmana tres famílies del barri han rebut l’ordre de desnonament i cap no té on anar. Des de la Coordinadora fem una crida a acompanyar-les i a parar els desnonaments amb la *solidaritat dels barris*. Ens organitzem perquè ningú es quede al carrer.',
    },
    es: {
      context: 'Comunicado',
      titular: 'Los desahucios *no se paran solos*',
      cos: 'Esta semana tres familias del barrio han recibido la orden de desahucio y ninguna tiene adónde ir. Desde la Coordinadora hacemos un llamamiento a acompañarlas y a parar los desahucios con la *solidaridad de los barrios*. Nos organizamos para que nadie se quede en la calle.',
    },
  },

  render(d, f, ctx) {
    const c = ctx.colors;
    const k = escalaTipo(f);
    return ajustaICompon(f, c, (e, area) => [
      context(f, area, c, d.context, { max: 34 * k * e }),
      titularDestacat(f, area, c, d.titular, { max: 190 * k * e }),
      // el text s'emporta l'espai i creix fins a omplir-lo (sense passar d'una mida de lectura raonable)
      textRic(f, area, c, d.cos, { min: 22 * k * e, max: 46 * k, pes: pesCos(c.ink, c.ground) === 600 ? 600 : 800, majus: false, interlineat: 1.28, espaiat: 0 }),
      blocQr(f, area, c, d, { e }),
      signatura(f, area, c, { max: 22 * k }),
    ]);
  },
};
