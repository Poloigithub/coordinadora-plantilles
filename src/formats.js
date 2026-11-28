// Formats de treball (px a 96 ppp per als impresos) i d'exportació.
// Cada format té el seu layout; l'A3 reutilitza el de l'A4 escalat (mateixa proporció).

export const FORMATS = {
  a4: {
    id: 'a4',
    nom: { va: 'A4 vertical', es: 'A4 vertical' },
    tipus: 'impres',
    w: 794,
    h: 1123,
    franja: 18,
    marge: 48, // ≈6% de l'ample
    segura: { dalt: 0, baix: 0 },
    midaMinima: 18,
    exporta: { png: [2480, 3508], pdf: { mm: [210, 297] } },
  },
  a3: {
    id: 'a3',
    nom: { va: 'A3 vertical', es: 'A3 vertical' },
    tipus: 'impres',
    w: 1123,
    h: 1588,
    layoutDe: 'a4', // es dibuixa amb el layout de l'A4 i s'escala
    exporta: { png: [3508, 4961], pdf: { mm: [297, 420] } },
  },
  post: {
    id: 'post',
    nom: { va: 'Post 4:5', es: 'Post 4:5' },
    tipus: 'xarxes',
    w: 1080,
    h: 1350,
    franja: 26,
    marge: 64,
    segura: { dalt: 0, baix: 0 },
    midaMinima: 24,
    exporta: { png: [1080, 1350] },
  },
  quadrat: {
    id: 'quadrat',
    nom: { va: 'Quadrat', es: 'Cuadrado' },
    tipus: 'xarxes',
    w: 1080,
    h: 1080,
    franja: 26,
    marge: 64,
    segura: { dalt: 0, baix: 0 },
    midaMinima: 24,
    exporta: { png: [1080, 1080] },
  },
  story: {
    id: 'story',
    nom: { va: 'Story / Reel', es: 'Story / Reel' },
    tipus: 'xarxes',
    w: 1080,
    h: 1920,
    franja: 26,
    marge: 64,
    segura: { dalt: 250, baix: 250 }, // zones que tapa la interfície d'Instagram
    midaMinima: 24,
    exporta: { png: [1080, 1920] },
  },
};

export const ORDRE_FORMATS = ['a4', 'a3', 'post', 'quadrat', 'story'];

/** Format amb què es fa el layout (per a l'A3, el de l'A4). */
export function formatDeLayout(id) {
  const f = FORMATS[id];
  return f.layoutDe ? FORMATS[f.layoutDe] : f;
}

/** Àrea útil per al contingut: dins de franges, marges i zona segura. */
export function areaUtil(f) {
  const x = f.franja + f.marge;
  const y = f.marge + f.segura.dalt;
  return { x, y, w: f.w - 2 * x, h: f.h - y - f.marge - f.segura.baix };
}
