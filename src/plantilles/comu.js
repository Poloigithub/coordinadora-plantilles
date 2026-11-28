// Peces comunes de les plantilles: escala tipogràfica, zona flexible d'il·lustració/foto i ajust automàtic.
import { areaUtil } from '../formats.js';
import { fons } from '../components/base.js';
import { reparteix } from '../core/layout.js';
import { banderes, casa } from '../components/ilustracions.js';
import { fotoRiso } from '../components/foto-riso.js';

/** Escala de la lletra respecte de l'A4 (794 px d'ample). Els formats de xarxes creixen proporcionalment. */
export const escalaTipo = (f) => f.w / 794;

export const IL_LUSTRACIONS = ['casa', 'banderes', 'foto', 'cap'];

/**
 * Dibuixa la il·lustració triada dins d'una zona. Si és la foto, registra la zona perquè l'editor
 * hi calcule la capa de riso, i la pinta si ja la té.
 */
export function ilustracio(tipus, zona, t, ctx, k, zonesFoto) {
  if (tipus === 'banderes') return banderes(zona, t);
  if (tipus === 'casa') return casa(zona, t, { k });
  if (tipus === 'foto') {
    const z = { id: 'principal', ...zona };
    zonesFoto.push(z);
    return fotoRiso(z, ctx.fotos?.principal, { id: 'foto-principal' });
  }
  return '';
}

/**
 * Construeix la peça amb una escala tipogràfica `e` i, si no cap, la torna a construir més xicoteta
 * (fins al 60%). Així un titular llarg o un format quadrat no desborden.
 * @param construeix (e, area, zonesFoto) => blocs[]
 */
export function ajustaICompon(f, t, construeix) {
  const area = areaUtil(f);
  let ultim = null;
  for (let e = 1; e >= 0.6 - 1e-9; e -= 0.05) {
    const zonesFoto = [];
    const blocs = construeix(e, area, zonesFoto).filter(Boolean);
    const r = reparteix(blocs, area, { buitMin: Math.round(f.h * 0.012), buitMax: f.h * 0.06 });
    const noCap = blocs.filter((b) => b.cap === false).length;
    ultim = { r, noCap, zonesFoto, e };
    if (!r.avisos.length && !noCap) break;
  }
  const avisos = [...ultim.r.avisos, ...Array.from({ length: ultim.noCap }, () => ({ tipus: 'no-cap' }))];
  return { svg: fons(f, t) + ultim.r.svg, avisos, zonesFoto: ultim.zonesFoto, escala: ultim.e };
}
