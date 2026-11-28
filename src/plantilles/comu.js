// Peces comunes de les plantilles: escala tipogràfica, zona flexible d'il·lustració/foto i ajust automàtic.
import { areaUtil } from '../formats.js';
import { fons } from '../components/base.js';
import { reparteix } from '../core/layout.js';
import { defsMigTo } from '../components/ilustracions.js';
import { el } from '../core/svg.js';
import { fotoRiso } from '../components/foto-riso.js';
import { logo } from '../components/logo.js';

/** Escala de la lletra respecte de l'A4 (794 px d'ample). Els formats de xarxes creixen proporcionalment. */
export const escalaTipo = (f) => f.w / 794;

export const IL_LUSTRACIONS = ['galeria', 'foto', 'cap'];

/**
 * Dibuixa la imatge triada dins d'una zona: una foto de la galeria o una de pujada, en riso. Registra
 * la zona perquè l'editor hi calcule la capa de tinta, i la pinta si ja la té.
 */
export function ilustracio(tipus, zona, t, ctx, k, zonesFoto) {
  if (tipus === 'galeria' || tipus === 'foto') {
    const z = { id: 'principal', ...zona };
    zonesFoto.push(z);
    if (ctx.fotos?.principal) return fotoRiso(z, ctx.fotos.principal, { id: 'foto-principal' });
    // encara sense foto: una trama de mig to ocupa el lloc (l'editor avisa que cal pujar-la)
    return defsMigTo(t, k, 'mig-to-foto') + el('rect', { x: zona.x, y: zona.y, width: zona.w, height: zona.h, fill: 'url(#mig-to-foto)', 'data-il': 'espera-foto' });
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
    // el logo substitueix la signatura de text: B al peu o D obrint la peça (mai tots dos)
    const ambLogo = t.logo !== 'text';
    let blocs = construeix(e, area, zonesFoto)
      .filter(Boolean)
      .map((b) => (b.signatura && ambLogo ? (t.logo === 'capcalera' ? null : logo(f, area, t, 'B')) : b))
      .filter(Boolean);
    if (ambLogo && t.logo === 'capcalera') blocs = [logo(f, area, t, 'D'), ...blocs];
    // el que sobre després dels blocs flexibles es reparteix entre tots els buits (mai un sol buit gran)
    const r = reparteix(blocs, area, { buitMin: Math.round(f.h * 0.012) });
    const noCap = blocs.filter((b) => b.cap === false).length;
    ultim = { r, noCap, zonesFoto, e };
    if (!r.avisos.length && !noCap) break;
  }
  const avisos = [...ultim.r.avisos, ...Array.from({ length: ultim.noCap }, () => ({ tipus: 'no-cap' }))];
  return { svg: fons(f, t) + ultim.r.svg, avisos, zonesFoto: ultim.zonesFoto, escala: ultim.e };
}

/** Límits de la caixa d'imatge quan la usuària la redimensiona (fraccions de l'àrea útil). */
export const LIMITS_CAIXA = { hMin: 0.1, hMax: 0.75, wMin: 0.3 };

/**
 * Bloc de la imatge. Per defecte és flexible (s'emporta l'espai que sobra). Si la usuària n'ha fixat
 * la mida (`d.caixaImatge` = { h, w, alinea } en fraccions de l'àrea), es respecta.
 * @param dibuixa (zona) => svg
 */
export function blocImatge(d, area, { min, max, ample = 1 }, dibuixa) {
  const c = d.caixaImatge;
  const zona = (y, h) => {
    const w = Math.max(LIMITS_CAIXA.wMin, Math.min(1, c?.w ?? ample)) * area.w;
    const despl = { esquerra: 0, centre: (area.w - w) / 2, dreta: area.w - w }[c?.alinea ?? 'esquerra'] ?? 0;
    return { x: area.x + despl, y, w, h };
  };
  if (c?.h) {
    const h = Math.max(LIMITS_CAIXA.hMin, Math.min(LIMITS_CAIXA.hMax, c.h)) * area.h;
    return { h, dibuixa: (y) => dibuixa(zona(y, h)) };
  }
  return { flex: { min, max }, h: 0, dibuixa: (y, h) => dibuixa(zona(y, h)) };
}
