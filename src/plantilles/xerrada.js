// Xerrada / acte (model «Aturem-ho tot, ens va la vida!»).
import { context, titularDestacat, signatura, paragraf, pila } from '../components/base.js';
import { graellaCaixes, adhesiu } from '../components/caixes.js';
import { text, autofit, majuscules, metriques } from '../core/text.js';
import { midaMinimaText } from '../tokens.js';
import { fix } from '../i18n.js';
import { escalaTipo, ilustracio, ajustaICompon } from './comu.js';

/** Nom de la persona ponent: 900, ajustat a l'ample. */
function nom(f, area, c, contingut, max) {
  const t = String(contingut ?? '').trim();
  if (!t) return null;
  const min = midaMinimaText(c.ink, c.ground, f);
  const { mida, cap } = autofit(t, { ampleMax: area.w, max: Math.max(max, min), min, espaiat: -0.02 });
  const h = mida * metriques(900).majuscula;
  return { h, cap, dibuixa: (y) => text(area.x, y + h, t, { mida, espaiat: -0.02, color: c.ink, sobre: c.ground }) };
}

export default {
  id: 'xerrada',
  nom: { va: 'Xerrada / acte', es: 'Charla / acto' },
  descripcio: { va: 'Xerrada, debat, presentació, assemblea oberta', es: 'Charla, debate, presentación, asamblea abierta' },
  camps: [
    { clau: 'context', etiqueta: 'Context (frase curta de dalt)', tipus: 'text', max: 60 },
    { clau: 'titular', etiqueta: 'Titular', tipus: 'area', max: 90, ajuda: 'El que poses *entre asteriscs* va a la banda. Amb Intro forces un salt de línia.' },
    { clau: 'subtitol', etiqueta: 'Subtítol', tipus: 'area', max: 140 },
    { clau: 'tipus', etiqueta: 'Tipus d’acte', tipus: 'text', max: 40 },
    { clau: 'ponent', etiqueta: 'A càrrec de (nom)', tipus: 'text', max: 50 },
    { clau: 'descripcio', etiqueta: 'Qui és (descripció curta)', tipus: 'area', max: 120 },
    { grup: 'Quan i on', claus: [
      { clau: 'dia', etiqueta: 'Dia', tipus: 'text', max: 40 },
      { clau: 'hora', etiqueta: 'Hora', tipus: 'text', max: 8 },
      { clau: 'lloc', etiqueta: 'Lloc', tipus: 'text', max: 60 },
    ] },
    { clau: 'adhesiu', etiqueta: 'Adhesiu (menjar, fira, concert…)', tipus: 'interruptor' },
    { grup: 'Adhesiu', si: (d) => d.adhesiu, claus: [
      { clau: 'adhesiuTitol', etiqueta: 'Títol de l’adhesiu', tipus: 'text', max: 16 },
      { clau: 'adhesiuFrase', etiqueta: 'Frase', tipus: 'text', max: 70 },
    ] },
  ],
  il_lustracions: ['casa', 'banderes', 'foto', 'cap'],
  opcions: { ilustracio: 'casa', adhesiu: true },
  exemple: {
    va: {
      context: "Vaga general per l'habitatge",
      titular: 'Aturem-ho tot,\n*ens va la vida!*',
      subtitol: "Claus, estratègies d'acció i context a la nostra ciutat",
      tipus: 'Xerrada + debat',
      ponent: 'Raúl Beltrán',
      descripcio: 'Professor, investigador i tècnic en habitatge',
      dia: 'Dijous 5 de novembre',
      hora: '19h',
      lloc: 'ECA La Verduleria',
      adhesiuTitol: '+ Sopar!',
      adhesiuFrase: 'Vine amb gana: el que menges finança la vaga',
    },
    es: {
      context: 'Huelga general por la vivienda',
      titular: 'Parémoslo todo,\n*¡nos va la vida!*',
      subtitol: 'Claves, estrategias de acción y contexto en nuestra ciudad',
      tipus: 'Charla + debate',
      ponent: 'Raúl Beltrán',
      descripcio: 'Profesor, investigador y técnico en vivienda',
      dia: 'Jueves 5 de noviembre',
      hora: '19h',
      lloc: 'ECA La Verduleria',
      adhesiuTitol: '+ ¡Cena!',
      adhesiuFrase: 'Ven con hambre: lo que comes financia la huelga',
    },
  },

  render(d, f, ctx) {
    const c = ctx.colors;
    const k = escalaTipo(f);
    const il = d.ilustracio ?? 'casa';
    return ajustaICompon(f, c, (e, area, zonesFoto) => {
      const ad = d.adhesiu && d.adhesiuTitol ? adhesiu(f, area, c, { titol: d.adhesiuTitol, frase: d.adhesiuFrase }) : null;
      const quiTitol = [d.tipus, d.ponent ? fix(ctx.idioma, 'acarrec') : ''].filter(Boolean).join(' ');
      const ponent = pila(
        [
          quiTitol ? paragraf(f, area, c, quiTitol, { mida: 20 * k * e, pes: 800, majus: true, espaiat: 0.04 }) : null,
          nom(f, area, c, d.ponent, 46 * k * e),
          paragraf(f, area, c, d.descripcio, { mida: 21 * k * e }),
        ],
        10 * k * e,
      );

      // zona d'il·lustració flexible; l'adhesiu s'hi solapa a la dreta
      const central =
        il !== 'cap' || ad
          ? {
              flex: { min: Math.max(ad ? ad.h : 0, area.h * 0.13 * e), max: area.h * 0.5 },
              h: 0,
              dibuixa: (y, h) => {
                const out = [];
                if (il !== 'cap') {
                  const w = ad && il !== 'foto' ? area.w * 0.62 : area.w;
                  out.push(ilustracio(il, { x: area.x, y, w, h }, c, ctx, k, zonesFoto));
                }
                if (ad) out.push(ad.dibuixa(y + (il === 'cap' ? (h - ad.h) / 2 : il === 'foto' ? h - ad.h : 0)));
                return out.join('');
              },
            }
          : null;

      const caixa = d.hora || d.dia || d.lloc ? graellaCaixes(f, area, c, [{ hora: d.hora, etiqueta: d.dia, lloc: d.lloc }], { e }) : null;

      return [
        context(f, area, c, d.context, { max: 32 * k * e }),
        titularDestacat(f, area, c, d.titular, { max: 200 * k * e }),
        paragraf(f, area, c, d.subtitol, { mida: 27 * k * e, pes: 800 }),
        central,
        ponent,
        caixa,
        signatura(f, area, c, { max: 22 * k }),
      ];
    });
  },
};
