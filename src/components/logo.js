// Logotip de la Coordinadora com a bloc de la composició (guia d'estil v2):
//   B · variant horitzontal: al peu (per defecte). Mínim 70 mm d'ample.
//   D · logotip principal: a la capçalera de les peces d'imatge. Mínim 50 mm (190 px).
// Una sola tinta (la del tema); la banda té les lletres calades. El viewBox ja porta l'àrea de respecte
// (l'alçada de la «C») al voltant, així que res no hi entra.
import { el, g } from '../core/svg.js';
import { LOGO_B, LOGO_D } from '../logos.js';

const MM = 794 / 210; // px de treball per mil·límetre en A4

/** Ample del dibuix (sense l'àrea de respecte) en px de treball. */
function ampleLogo(f, area, tipus) {
  // com als cartells de la guia: B al peu ≈ 70% de l'ample útil; D a la capçalera ≈ 60%
  if (tipus === 'B') return Math.min(area.w, Math.max(70 * MM * (f.w / 794), area.w * 0.7));
  return Math.min(area.w, Math.max(f.tipus === 'xarxes' ? 300 : 50 * MM * (f.w / 794), area.w * 0.6));
}

/**
 * @param tipus 'B' (peu, centrat) o 'D' (capçalera, a l'esquerra)
 * @returns bloc { h, dibuixa(y) }
 */
export function logo(f, area, c, tipus = 'B') {
  const L = tipus === 'D' ? LOGO_D : LOGO_B;
  const [vx, vy, vw, vh] = L.viewBox;
  const contingut = vw + 2 * vx; // el dibuix comença en 0; vx és negatiu (marge de respecte)
  const s = ampleLogo(f, area, tipus) / contingut;
  const h = vh * s;
  return {
    h,
    logo: tipus,
    dibuixa: (y) => {
      const x = tipus === 'D' ? area.x : area.x + (area.w - contingut * s) / 2;
      return g({ transform: `translate(${(x - 0 * s).toFixed(2)} ${(y - vy * s).toFixed(2)}) scale(${s.toFixed(5)})`, 'data-logo': tipus, fill: c.ink }, [
        el('title', {}, 'Coordinadora Llibertària de Castelló'),
        ...L.camins.map((p) => el('path', { d: p.d, 'fill-rule': p.regla ?? undefined, transform: p.transform ?? undefined })),
      ]);
    },
  };
}
