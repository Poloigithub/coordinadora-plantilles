// Punt d'entrada únic per a dibuixar: plantilla + dades + format → SVG.
import { FORMATS, formatDeLayout } from '../formats.js';
import { documentSvg } from './svg.js';
import { colors as resolColors } from '../tokens.js';

/**
 * @param plantilla  { id, nom, render(dades, format, ctx) → { svg, avisos } }
 * @param dades      valors del formulari
 * @param formatId   'a4' | 'a3' | 'post' | 'quadrat' | 'story'
 * @param opcions    { ground, ink, bn, estil }
 */
export function renderitza(plantilla, dades, formatId, opcions = {}) {
  const sortida = FORMATS[formatId];
  const f = formatDeLayout(formatId);
  const c = resolColors(opcions.ground, opcions.ink, opcions.bn);
  const { svg, avisos = [] } = plantilla.render(dades, f, { colors: c });
  return {
    svg: documentSvg({ w: f.w, h: f.h }, { w: sortida.w, h: sortida.h }, svg, {
      estil: opcions.estil,
      titol: `${plantilla.nom?.va ?? plantilla.id} · ${sortida.nom.va}`,
    }),
    avisos,
    format: sortida,
  };
}
