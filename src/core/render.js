// Punt d'entrada únic per a dibuixar: plantilla + dades + format + tema → SVG.
import { FORMATS, formatDeLayout } from '../formats.js';
import { documentSvg } from './svg.js';
import { tema as resolTema, defsTema, midaMinimaText } from '../tokens.js';
import { areaUtil } from '../formats.js';
import { text } from './text.js';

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
  const r = plantilla.render(dades, f, { colors: { ...t, logo: opcions.logo ?? 'peu' }, fotos: opcions.fotos ?? {}, idioma: opcions.idioma ?? 'va' });
  const { avisos = [], zonesFoto = [] } = r;
  // carrusel: «2/5 · LLISCA →» dalt a la dreta, en el marge (només en formats de xarxes)
  const svg = r.svg + (opcions.carrusel && sortida.tipus === 'xarxes' ? comptador(f, t, opcions.carrusel, opcions.idioma) : '');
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

/** Comptador de carrusel: «2/5 · LLISCA →» (en l'última, només «5/5»). */
function comptador(f, t, { i, n }, idioma) {
  const area = areaUtil(f);
  const mida = Math.max(midaMinimaText(t.ink, t.ground, f), Math.round(f.w * 0.024));
  const llisca = idioma === 'es' ? 'DESLIZA →' : 'LLISCA →';
  const contingut = i < n ? `${i}/${n} · ${llisca}` : `${i}/${n}`;
  const y = f.segura.dalt + f.marge * 0.62;
  return text(area.x + area.w, y, contingut, { pes: 800, mida, espaiat: 0.04, color: t.ink, sobre: t.ground, ancora: 'end', extra: { 'data-comptador': '1' } });
}
