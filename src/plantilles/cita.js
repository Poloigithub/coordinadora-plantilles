// Cita o lema: una frase gran que omple la peça, amb les paraules destacades en banda.
import { context, signatura, paragraf } from '../components/base.js';
import { textRic } from '../components/text-ric.js';
import { escalaTipo, ajustaICompon } from './comu.js';
import { blocQr, CAMPS_QR } from '../components/qr.js';

export default {
  id: 'cita',
  nom: { va: 'Cita o lema', es: 'Cita o lema' },
  descripcio: { va: 'Una frase gran, un lema o unes paraules d’algú', es: 'Una frase grande, un lema o unas palabras de alguien' },
  camps: [
    { clau: 'context', etiqueta: 'Etiqueta de dalt', tipus: 'text', max: 40 },
    { clau: 'frase', etiqueta: 'Frase o lema', tipus: 'area', max: 140, ajuda: 'Les paraules *entre asteriscs* van destacades.' },
    { clau: 'autoria', etiqueta: 'Qui ho diu (opcional)', tipus: 'text', max: 60 },
    ...CAMPS_QR,
  ],
  il_lustracions: ['cap'],
  opcions: { ilustracio: 'cap' },
  exemple: {
    va: { context: 'Lema', frase: 'Ni déu, ni estat, *ni patró*', autoria: '— Lema anarquista' },
    es: { context: 'Lema', frase: 'Ni dios, ni estado, *ni patrón*', autoria: '— Lema anarquista' },
  },

  render(d, f, ctx) {
    const c = ctx.colors;
    const k = escalaTipo(f);
    return ajustaICompon(f, c, (e, area) => [
      context(f, area, c, d.context, { max: 34 * k * e }),
      textRic(f, area, c, d.frase, { min: 40 * k * e, max: 200 * k, interlineat: 0.9, espaiat: -0.035 }),
      paragraf(f, area, c, d.autoria, { mida: 28 * k * e, pes: 800 }),
      blocQr(f, area, c, d, { e }),
      signatura(f, area, c, { max: 22 * k }),
    ]);
  },
};
