// Punt d'entrada únic per a dibuixar: plantilla + dades + format + tema → SVG.
import { FORMATS, formatDeLayout } from '../formats.js';
import { documentSvg } from './svg.js';
import { tema as resolTema, defsTema } from '../tokens.js';

/**
 * @param plantilla  { id, nom, render(dades, format, ctx) → { svg, avisos } }
 * @param dades      valors del formulari
 * @param formatId   'a4' | 'a3' | 'post' | 'quadrat' | 'story'
 * @param opcions    { tema, paper, bn, estil, fotos }
 */
export function renderitza(plantilla, dades, formatId, opcions = {}) {
  const sortida = FORMATS[formatId];
  const f = formatDeLayout(formatId);
  const t = resolTema(opcions);
  const { svg, avisos = [], zonesFoto = [] } = plantilla.render(dades, f, { colors: t, fotos: opcions.fotos ?? {}, idioma: opcions.idioma ?? 'va' });
  return {
    svg: documentSvg({ w: f.w, h: f.h }, { w: sortida.w, h: sortida.h }, defsTema(t) + svg, {
      estil: opcions.estil,
      titol: `${plantilla.nom?.va ?? plantilla.id} · ${sortida.nom.va}`,
    }),
    avisos,
    zonesFoto,
    tema: t,
    format: sortida,
    layout: f,
  };
}
