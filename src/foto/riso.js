// «Foto en riso»: port de scripts/referencia/riso.py, amb els mateixos passos i paràmetres.
// Funcions pures sobre arrays (sense DOM): s'executen al worker i a les proves de Node.
//
// Etapa A (to): grisos → equalitzar → màscara d'enfocament → nivells → gamma → gra → vora.
// L'etapa B (la trama) està a trama.js i es calcula a la resolució final.

import { generador } from './aleatori.js';

export const PARAMS_RISO = {
  ample: 1100, // ample de treball de la foto, com riso.py
  trama: 6, // mida de la cel·la en px a 1100 px d'ample
  contrast: 3, // percentils de nivells automàtics: [contrast, 100 − contrast]
  intensitat: 1.15, // gamma: com més alta, més tinta en els clars
  gra: 0.06, // σ del soroll gaussià sobre la foscor
  angle: 45, // graus de la trama
  invertir: false,
  enfocament: { radi: 4, percent: 120, llindar: 2 },
  vora: { desenfoc: 1.2, soroll: 0.08 },
  llavor: 7,
};

// ---------- Operacions equivalents a Pillow ----------

/** ImageOps.grayscale: L = R·299/1000 + G·587/1000 + B·114/1000 (aritmètica entera de Pillow). */
export function grisos(rgba, n) {
  const out = new Uint8Array(n);
  for (let i = 0, j = 0; i < n; i++, j += 4) {
    out[i] = (rgba[j] * 19595 + rgba[j + 1] * 38470 + rgba[j + 2] * 7471 + 0x8000) >> 16;
  }
  return out;
}

/** ImageOps.equalize (mateixa LUT que Pillow). */
export function equalitza(g) {
  const h = new Array(256).fill(0);
  for (let i = 0; i < g.length; i++) h[g[i]]++;
  const noBuits = h.filter((v) => v);
  if (noBuits.length <= 1) return g.slice();
  const step = Math.floor((noBuits.reduce((a, b) => a + b, 0) - noBuits[noBuits.length - 1]) / 255);
  if (!step) return g.slice();
  const lut = new Uint8Array(256);
  let acc = Math.floor(step / 2);
  for (let i = 0; i < 256; i++) {
    lut[i] = Math.min(255, Math.floor(acc / step));
    acc += h[i];
  }
  const out = new Uint8Array(g.length);
  for (let i = 0; i < g.length; i++) out[i] = lut[g[i]];
  return out;
}

/** Radi de caixa equivalent per a 3 passades (Pillow: _gaussian_blur_radius). */
function radiCaixa(sigma, passades = 3) {
  const s2 = (sigma * sigma) / passades;
  const L = Math.sqrt(12 * s2 + 1);
  const l = Math.floor((L - 1) / 2);
  let a = (2 * l + 1) * (l * (l + 1) - 3 * s2);
  a /= 6 * (s2 - (l + 1) * (l + 1));
  return l + a;
}

/** Una passada de caixa amb radi fraccionari sobre una línia (vores estesos), arredonint a 8 bits com Pillow. */
function caixaLinia(entrada, eixida, inici, pas, n, r) {
  const ri = Math.floor(r);
  const ww = 1 / (2 * r + 1);
  const fw = (1 - (2 * ri + 1) * ww) / 2;
  const at = (k) => entrada[inici + Math.min(n - 1, Math.max(0, k)) * pas];
  let acc = 0;
  for (let k = -ri; k <= ri; k++) acc += at(k);
  for (let x = 0; x < n; x++) {
    const v = acc * ww + (at(x - ri - 1) + at(x + ri + 1)) * fw;
    eixida[inici + x * pas] = Math.min(255, Math.max(0, Math.round(v)));
    acc += at(x + ri + 1) - at(x - ri);
  }
}

/** ImageFilter.GaussianBlur(sigma) de Pillow: 3 passades de caixa horitzontals i 3 verticals. */
export function desenfoca(img, w, h, sigma) {
  if (sigma <= 0) return img.slice();
  const r = radiCaixa(sigma);
  let a = Uint8Array.from(img);
  let b = new Uint8Array(img.length);
  for (let p = 0; p < 3; p++) {
    for (let y = 0; y < h; y++) caixaLinia(a, b, y * w, 1, w, r);
    [a, b] = [b, a];
  }
  for (let p = 0; p < 3; p++) {
    for (let x = 0; x < w; x++) caixaLinia(a, b, x, w, h, r);
    [a, b] = [b, a];
  }
  return a;
}

/** ImageFilter.UnsharpMask(radius, percent, threshold). */
export function enfoca(g, w, h, { radi, percent, llindar }) {
  const borros = desenfoca(g, w, h, radi);
  const out = new Uint8Array(g.length);
  for (let i = 0; i < g.length; i++) {
    const diff = g[i] - borros[i];
    out[i] = Math.abs(diff) >= llindar ? Math.min(255, Math.max(0, g[i] + Math.trunc((diff * percent) / 100))) : g[i];
  }
  return out;
}

/** np.percentile (interpolació lineal) sobre valors 0–255 a partir d'un histograma. */
function percentil(hist, total, q) {
  const pos = (q / 100) * (total - 1);
  const k = (idx) => {
    let acc = 0;
    for (let v = 0; v < 256; v++) {
      acc += hist[v];
      if (acc > idx) return v;
    }
    return 255;
  };
  const lo = Math.floor(pos);
  const f = pos - lo;
  const a = k(lo);
  return f ? a + (k(lo + 1) - a) * f : a;
}

// ---------- Etapa A ----------

/**
 * Part de l'etapa A que no depén dels controls: es calcula una vegada per foto.
 * @param rgba Uint8ClampedArray (w·h·4) ja retallada i a l'ample de treball
 */
export function preparaFoto(rgba, w, h, params = PARAMS_RISO, { fonsBlanc = false } = {}) {
  const n = w * h;
  const alfa = new Uint8Array(n);
  for (let i = 0; i < n; i++) alfa[i] = rgba[i * 4 + 3];
  // Opció (galeria): el que és transparent compta com a paper blanc i no com a negre. Així una silueta
  // fosca retallada no queda «buida» en equalitzar. Per defecte, false: igual que riso.py.
  let font = rgba;
  if (fonsBlanc) {
    font = new Uint8ClampedArray(rgba.length);
    for (let i = 0; i < rgba.length; i += 4) {
      const a = rgba[i + 3] / 255;
      font[i] = rgba[i] * a + 255 * (1 - a);
      font[i + 1] = rgba[i + 1] * a + 255 * (1 - a);
      font[i + 2] = rgba[i + 2] * a + 255 * (1 - a);
      font[i + 3] = rgba[i + 3];
    }
  }
  const lum = enfoca(equalitza(grisos(font, n)), w, h, params.enfocament);
  const vora = desenfoca(alfa, w, h, params.vora.desenfoc);
  return { w, h, lum, alfa, vora };
}

/**
 * Resta de l'etapa A: nivells, gamma, inversió, gra i vora «menjada».
 * Retorna { w, h, fosc: Float32Array 0–1, mascara: Uint8Array 0/1 }.
 */
export function calculaTo(prep, p = PARAMS_RISO) {
  const { w, h, lum, alfa, vora } = prep;
  const n = w * h;
  const hist = new Array(256).fill(0);
  let total = 0;
  for (let i = 0; i < n; i++) {
    if (alfa[i] / 255 > 0.5) {
      hist[lum[i]]++;
      total++;
    }
  }
  let lo = 0;
  let hi = 1;
  if (total > 1) {
    lo = percentil(hist, total, p.contrast) / 255;
    hi = percentil(hist, total, 100 - p.contrast) / 255;
  }
  const rang = hi - lo || 1;
  const rng = generador(p.llavor);
  const fosc = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const l = Math.min(1, Math.max(0, (lum[i] / 255 - lo) / rang)) ** p.intensitat;
    let d = 1 - l;
    if (p.invertir) d = 1 - d;
    fosc[i] = Math.min(1, Math.max(0, d + rng.normal(p.gra)));
  }
  const mascara = new Uint8Array(n);
  for (let i = 0; i < n; i++) mascara[i] = vora[i] / 255 + rng.normal(p.vora.soroll) > 0.5 ? 1 : 0;
  return { w, h, fosc, mascara };
}
