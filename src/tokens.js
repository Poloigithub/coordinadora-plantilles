// Línia gràfica de la Coordinadora Llibertària de Castelló.
// Risografia a dues tintes amb un punt constructivista: una sola tinta sobre un fons pla.

export const PALETA = {
  ground: [
    { id: 'roig', nom: { va: 'Roig', es: 'Rojo' }, hex: '#E63A2E' },
    { id: 'taronja', nom: { va: 'Taronja', es: 'Naranja' }, hex: '#F26B3A' },
    { id: 'groc', nom: { va: 'Groc', es: 'Amarillo' }, hex: '#F2C230' },
  ],
  ink: [
    { id: 'blau', nom: { va: 'Blau marí', es: 'Azul marino' }, hex: '#1D1E5E' },
    { id: 'negre', nom: { va: 'Negre', es: 'Negro' }, hex: '#111111' },
  ],
  paper: { id: 'crema', hex: '#F1ECE2' },
};

export const PER_DEFECTE = { ground: 'roig', ink: 'blau' };

// Versió B/N per a fotocopiar.
export const BN = { ground: '#FFFFFF', ink: '#000000', paper: '#FFFFFF' };

export const TIPO = {
  familia: 'Archivo',
  pesos: { text: 600, secundari: 800, titular: 900 },
  titular: { interlineat: 0.88, espaiat: -0.04 }, // espaiat en em
  etiqueta: { espaiat: 0.06 },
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

// Política acordada: 3:1 per a text gran, 4,5:1 per a text xicotet.
// «Gran» = cos ≥ 3% de l'ample del format (≈24 px en A4, ≈32 px a 1080) i pes ≥ 800.
export const CONTRAST_GRAN = 3;
export const CONTRAST_XICOTET = 4.5;
export const TEXT_GRAN_RATI = 0.03;

export function esTextGran(midaPx, ampleFormat, pes = 900) {
  return pes >= 800 && midaPx >= ampleFormat * TEXT_GRAN_RATI;
}

/** Combinacions fons/tinta que s'ofereixen. `xicotet` indica si permeten text xicotet directament sobre el fons. */
export function combinacions() {
  const out = [];
  for (const g of PALETA.ground) {
    for (const i of PALETA.ink) {
      const r = contrast(g.hex, i.hex);
      if (r >= CONTRAST_GRAN) out.push({ ground: g.id, ink: i.id, ratio: r, xicotet: r >= CONTRAST_XICOTET });
    }
  }
  return out;
}

export function colors(ground = PER_DEFECTE.ground, ink = PER_DEFECTE.ink, bn = false) {
  if (bn) return { ...BN, bn: true };
  const g = PALETA.ground.find((c) => c.id === ground) ?? PALETA.ground[0];
  const i = PALETA.ink.find((c) => c.id === ink) ?? PALETA.ink[0];
  return { ground: g.hex, ink: i.hex, paper: PALETA.paper.hex, bn: false };
}
