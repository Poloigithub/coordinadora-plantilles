// Línia gràfica de la Coordinadora Llibertària de Castelló.
// Paleta tancada de quatre colors i tres temes. Les plantilles només llegeixen tokens de tema:
// cap color escrit a mà fora d'este fitxer.

export const PALETA = {
  roig: '#E63A2E',
  blau: '#1D1E5E',
  blanc: '#FFFFFF',
  crema: '#F1ECE2',
};

// El negre només existeix en la versió B/N per a fotocopiar.
const NEGRE = '#000000';
const BLANC_BN = '#FFFFFF';

/**
 * Rols de color de cada peça:
 *  ground   fons general          ink       tinta principal (titulars, text, signatura)
 *  paper    paper (crema o blanc: no es combinen en la mateixa peça)
 *  bandBg/bandFg    banda invertida        box1Bg/box1Fg   caixa 1
 *  box2Bg/box2Fg/box2Border   caixa 2      bars      franges laterals
 *  accent/accentFg  adhesiu i accents      photoInk  tinta de la foto en riso i les il·lustracions
 *  flagRed  tela roja de les banderes      flagOutline  contorn de les teles (null = sense)
 *  halftone trama de mig to de fons
 */
function temaRoig() {
  const { roig, blau, crema } = PALETA;
  return {
    id: 'roig',
    ground: roig,
    ink: blau,
    paper: crema,
    bandBg: blau,
    bandFg: roig,
    box1Bg: blau,
    box1Fg: crema,
    box2Bg: crema,
    box2Fg: blau,
    box2Border: blau,
    bars: blau,
    accent: blau,
    accentFg: roig,
    photoInk: blau,
    flagRed: roig,
    flagOutline: blau, // banderes roges sobre fons roig: sempre amb contorn
    halftone: blau,
  };
}

function temaInvertit(paperId = 'crema') {
  const { roig, blau } = PALETA;
  const paper = PALETA[paperId === 'blanc' ? 'blanc' : 'crema'];
  return {
    id: 'invertit',
    ground: blau,
    ink: paper,
    paper,
    bandBg: paper,
    bandFg: blau,
    box1Bg: paper,
    box1Fg: blau,
    box2Bg: roig, // «accents roigs» (guia v2)
    box2Fg: paper,
    box2Border: roig,
    bars: paper,
    accent: paper,
    accentFg: blau,
    photoInk: paper,
    flagRed: roig, // les teles roges es mantenen roges
    flagOutline: null,
    halftone: paper,
  };
}

function temaBlanc() {
  const { roig, blau, blanc } = PALETA;
  return {
    id: 'blanc',
    ground: blanc,
    ink: blau,
    paper: blanc, // en este tema no s'usa el crema
    bandBg: roig,
    bandFg: blanc,
    box1Bg: blau,
    box1Fg: blanc,
    box2Bg: roig,
    box2Fg: blanc,
    box2Border: roig,
    bars: roig,
    accent: roig,
    accentFg: blanc,
    photoInk: blau,
    flagRed: roig,
    flagOutline: null,
    halftone: roig, // el roig només en detalls
    limitRoig: 0.25, // el roig no pot passar del 25% de la superfície
  };
}

export const TEMES = [
  { id: 'roig', nom: { va: 'Roig', es: 'Rojo' }, crea: temaRoig },
  { id: 'invertit', nom: { va: 'Invertit', es: 'Invertido' }, crea: temaInvertit, variantPaper: true },
  { id: 'blanc', nom: { va: 'Blanc', es: 'Blanco' }, crea: temaBlanc },
];

export const PER_DEFECTE = { tema: 'roig', paper: 'crema', bn: false };

/** Versió B/N per a fotocopiar, igual per a tots els temes: tintes → negre, fons i paper → blanc. */
function aBn(t) {
  const K = NEGRE;
  const W = BLANC_BN;
  return {
    ...t,
    ground: W,
    ink: K,
    paper: W,
    bandBg: K,
    bandFg: W,
    box1Bg: K,
    box1Fg: W,
    box2Bg: W,
    box2Fg: K,
    box2Border: K,
    bars: K,
    accent: K,
    accentFg: W,
    photoInk: K,
    flagRed: 'url(#ratlles-bn)', // les teles roges passen a ratlles perquè es distingisquen
    flagOutline: K,
    halftone: K,
    limitRoig: undefined,
    bn: true,
  };
}

/** Tokens del tema. `paper` només afecta el tema invertit (crema/blanc). */
export function tema({ tema: id = PER_DEFECTE.tema, paper = PER_DEFECTE.paper, bn = false } = {}) {
  const def = TEMES.find((t) => t.id === id) ?? TEMES[0];
  const t = { ...def.crea(paper), bn: false };
  return bn ? aBn(t) : t;
}

/** Definicions SVG que necessita el tema (la trama de ratlles del B/N). */
export function defsTema(t) {
  if (!t.bn) return '';
  return `<defs><pattern id="ratlles-bn" patternUnits="userSpaceOnUse" width="8" height="8" patternTransform="rotate(45)"><rect width="8" height="8" fill="${BLANC_BN}"/><rect width="4" height="8" fill="${NEGRE}"/></pattern></defs>`;
}

export const TIPO = {
  familia: 'Archivo',
  pesos: { text: 600, secundari: 800, titular: 900 },
  // Escala de la guia d'estil v2 (tracking en em; mides en px de treball: A4 794 / xarxes 1080)
  titular: { interlineat: 0.86, espaiat: -0.045, max: { a4: 150, xarxes: 164 } },
  banda: { espaiat: -0.035, pad: { dalt: 0.08, costats: 0.22, baix: 0.12 }, max: { a4: 88, xarxes: 88 } },
  hora: { espaiat: -0.04, interlineat: 0.88, max: { a4: 92, xarxes: 116 } },
  context: { espaiat: -0.01, max: { a4: 64, xarxes: 84 } },
  etiqueta: { espaiat: 0, mida: { a4: 22, xarxes: 28 } }, // 900, interlineat 1,1
  lloc: { espaiat: 0, mida: { a4: 21, xarxes: 27 } }, // 800, interlineat 1,15
  signatura: { espaiat: 0.04, mida: { a4: 18, xarxes: 24 } },
  rotacio: { banda: -2, adhesiu: 5, data3d: -9, casa: -3 },
  extrusio: { capes: 15, pas: 2, contorn: 5 },
};

// ---------- Contrast (WCAG 2.x) ----------
function canal(c) {
  const s = c / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}
export function luminancia(hex) {
  const n = parseInt(hex.slice(1), 16);
  return 0.2126 * canal((n >> 16) & 255) + 0.7152 * canal((n >> 8) & 255) + 0.0722 * canal(n & 255);
}
export function contrast(a, b) {
  const [l1, l2] = [luminancia(a), luminancia(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
}

// Política acordada: 4,5:1 per a text xicotet, 3:1 per a text gran.
// «Gran» = cos ≥ 3% de l'ample del format (≈24 px en A4, ≈32 px a 1080) i pes ≥ 800.
export const CONTRAST_GRAN = 3;
export const CONTRAST_XICOTET = 4.5;
export const TEXT_GRAN_RATI = 0.03;

export function esTextGran(midaPx, ampleFormat, pes = 900) {
  return pes >= 800 && midaPx >= ampleFormat * TEXT_GRAN_RATI;
}

export function contrastMinim(midaPx, ampleFormat, pes) {
  return esTextGran(midaPx, ampleFormat, pes) ? CONTRAST_GRAN : CONTRAST_XICOTET;
}

/**
 * Mida mínima d'un text segons el contrast real de la parella: si no arriba a 4,5:1,
 * el text ha de ser «gran» (≥ 3% de l'ample, pes ≥ 800) perquè valga el 3:1.
 */
export function midaMinimaText(fg, bg, format, midaMinima = format.midaMinima) {
  if (fg.startsWith('url(') || bg.startsWith('url(')) return midaMinima;
  const r = contrast(fg, bg);
  if (r >= CONTRAST_XICOTET) return midaMinima;
  return Math.max(midaMinima, Math.ceil(format.w * TEXT_GRAN_RATI));
}

/** Mida de la guia per a un format: `taula` = { a4, xarxes } (l'A4 s'escala si el layout és més gran). */
export function midaGuia(taula, format) {
  return format.tipus === 'xarxes' ? taula.xarxes * (format.w / 1080) : taula.a4 * (format.w / 794);
}
