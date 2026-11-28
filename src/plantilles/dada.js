// La dada: una xifra enorme en 3D, una frase que l'explica i la font (sempre amb font).
import { context, signatura, paragraf } from '../components/base.js';
import { textRic } from '../components/text-ric.js';
import { data3d, midaData3d } from '../components/data3d.js';
import { escalaTipo, ajustaICompon } from './comu.js';
import { blocQr, CAMPS_QR } from '../components/qr.js';

export default {
  id: 'dada',
  nom: { va: 'La dada', es: 'El dato' },
  descripcio: { va: 'Una xifra gran amb la seua font', es: 'Una cifra grande con su fuente' },
  camps: [
    { clau: 'context', etiqueta: 'Tema (dalt)', tipus: 'text', max: 50 },
    { clau: 'xifra', etiqueta: 'Xifra', tipus: 'text', max: 7 },
    { clau: 'frase', etiqueta: 'Frase davall de la xifra', tipus: 'area', max: 110, ajuda: 'Les paraules *entre asteriscs* van destacades.' },
    { clau: 'font', etiqueta: 'Font de la dada', tipus: 'text', max: 110, ajuda: 'Sempre amb font: d’on ix la xifra.' },
    ...CAMPS_QR,
  ],
  il_lustracions: ['cap'],
  opcions: { ilustracio: 'cap' },
  exemple: {
    va: {
      context: 'Habitatge · Castelló',
      xifra: '+59%',
      frase: 'Ha pujat el *lloguer real* per m²',
      font: "Font: argumentari de la vaga general per l'habitatge",
    },
    es: {
      context: 'Vivienda · Castelló',
      xifra: '+59%',
      frase: 'Ha subido el *alquiler real* por m²',
      font: 'Fuente: argumentario de la huelga general por la vivienda',
    },
  },

  render(d, f, ctx) {
    const c = ctx.colors;
    const k = escalaTipo(f);
    return ajustaICompon(f, c, (e, area) => [
      context(f, area, c, d.context, { max: 34 * k * e }),
      d.xifra
        ? {
            // la xifra la limita l'ample: la zona no creix més del que ella necessita
            flex: { min: area.h * 0.22 * e, max: Math.max(area.h * 0.22 * e, data3d(d.xifra, 0, 0, c, { mida: midaData3d(d.xifra, area.w, area.h, { max: 420 * k, k }), k }).h) },
            h: 0,
            dibuixa: (y, h) => {
              const mida = midaData3d(d.xifra, area.w, h, { max: 420 * k, k });
              const r = data3d(d.xifra, 0, 0, c, { mida, k });
              return data3d(d.xifra, area.x + r.w / 2, y + h / 2, c, { mida, k }).svg;
            },
          }
        : null,
      textRic(f, area, c, d.frase, { min: 30 * k * e, max: 80 * k * e, flex: false, interlineat: 0.95 }),
      paragraf(f, area, c, d.font, { mida: 18 * k * e, pes: 800 }),
      blocQr(f, area, c, d, { e }),
      signatura(f, area, c, { max: 22 * k }),
    ]);
  },
};
