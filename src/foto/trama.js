// Etapa B: trama de punts a la resolució de destinació.
// La trama es calcula sobre la graella de píxels del cartell (no de la foto): els punts queden
// sempre a l'angle triat respecte del paper, encara que la foto es gire o s'escale, com en una riso.

/** Matriu afí [a, b, c, d, e, f]: x' = a·x + c·y + e, y' = b·x + d·y + f */
export const multiplica = (m, n) => [
  m[0] * n[0] + m[2] * n[1],
  m[1] * n[0] + m[3] * n[1],
  m[0] * n[2] + m[2] * n[3],
  m[1] * n[2] + m[3] * n[3],
  m[0] * n[4] + m[2] * n[5] + m[4],
  m[1] * n[4] + m[3] * n[5] + m[5],
];
export function inversa([a, b, c, d, e, f]) {
  const det = a * d - b * c;
  return [d / det, -b / det, -c / det, a / det, (c * f - d * e) / det, (b * e - a * f) / det];
}
export const trasllada = (x, y) => [1, 0, 0, 1, x, y];
export const escala = (s) => [s, 0, 0, s, 0, 0];
export const gira = (graus) => {
  const r = (graus * Math.PI) / 180;
  return [Math.cos(r), Math.sin(r), -Math.sin(r), Math.cos(r), 0, 0];
};

const hexRgb = (hex) => {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};

/**
 * Capa RGBA d'una sola tinta amb transparència.
 * @param to        { w, h, fosc, mascara } de calculaTo
 * @param desti     { w, h } en píxels de sortida
 * @param mapa      matriu afí font → destí (px)
 * @param cela      mida de la cel·la de la trama en px de destí
 * @param angle     graus de la trama
 * @param color     tinta en hex
 */
export function trama(to, { desti, mapa, cela, angle = 45, color = '#1D1E5E', mode = 'riso', tancament = 0 }) {
  const silueta = mode === 'silueta';
  const { w: W, h: H } = desti;
  const out = new Uint8ClampedArray(W * H * 4);
  const [r, g, b] = hexRgb(color);
  const inv = inversa(mapa);
  const a = (angle * Math.PI) / 180;
  const ca = Math.cos(a) / cela;
  const sa = Math.sin(a) / cela;
  const dosPi = 2 * Math.PI;
  const { w, h, fosc, mascara } = to;
  for (let y = 0; y < H; y++) {
    // coordenades de la font al principi de la fila; després s'avança amb la columna de la matriu
    let sx = inv[2] * y + inv[4];
    let sy = inv[3] * y + inv[5];
    for (let x = 0; x < W; x++, sx += inv[0], sy += inv[1]) {
      if (sx < -0.5 || sy < -0.5 || sx > w - 0.5 || sy > h - 0.5) continue;
      const ni = Math.min(w - 1, Math.round(sx)) + Math.min(h - 1, Math.round(sy)) * w;
      if (!mascara[ni]) continue;
      // foscor amb interpolació bilineal
      const x0 = Math.max(0, Math.min(w - 1, Math.floor(sx)));
      const y0 = Math.max(0, Math.min(h - 1, Math.floor(sy)));
      const x1 = Math.min(w - 1, x0 + 1);
      const y1 = Math.min(h - 1, y0 + 1);
      const fx = Math.min(1, Math.max(0, sx - x0));
      const fy = Math.min(1, Math.max(0, sy - y0));
      const d =
        (fosc[x0 + y0 * w] * (1 - fx) + fosc[x1 + y0 * w] * fx) * (1 - fy) +
        (fosc[x0 + y1 * w] * (1 - fx) + fosc[x1 + y1 * w] * fx) * fy;
      const u = x * ca + y * sa;
      const v = -x * sa + y * ca;
      // riso: trama de punts; silueta: tinta plana on la foto és fosca
      const punt = silueta ? 0.5 : 0.5 - 0.25 * (Math.cos(dosPi * u) + Math.cos(dosPi * v));
      if (d > punt) {
        const o = (x + y * W) * 4;
        out[o] = r;
        out[o + 1] = g;
        out[o + 2] = b;
        out[o + 3] = 255;
      }
    }
  }
  if (silueta && tancament > 0) tanca(out, W, H, tancament, [r, g, b]);
  return out;
}

/** Tancament morfològic (dilatar i erosionar) d'una capa de tinta: tapa forats i talls menuts. */
function tanca(rgba, W, H, radi, [r, g, b]) {
  const n = W * H;
  let m = new Uint8Array(n);
  for (let i = 0; i < n; i++) m[i] = rgba[i * 4 + 3] > 127 ? 1 : 0;
  const passada = (font, max) => {
    // filtre de mínim/màxim quadrat separable (horitzontal i vertical)
    const tmp = new Uint8Array(n);
    const res = new Uint8Array(n);
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        let v = max ? 0 : 1;
        for (let k = Math.max(0, x - radi); k <= Math.min(W - 1, x + radi); k++) {
          const a = font[k + y * W];
          if (max ? a : !a) {
            v = max ? 1 : 0;
            break;
          }
        }
        tmp[x + y * W] = v;
      }
    }
    for (let x = 0; x < W; x++) {
      for (let y = 0; y < H; y++) {
        let v = max ? 0 : 1;
        for (let k = Math.max(0, y - radi); k <= Math.min(H - 1, y + radi); k++) {
          const a = tmp[x + k * W];
          if (max ? a : !a) {
            v = max ? 1 : 0;
            break;
          }
        }
        res[x + y * W] = v;
      }
    }
    return res;
  };
  m = passada(passada(m, true), false);
  for (let i = 0; i < n; i++) {
    const o = i * 4;
    if (m[i]) {
      rgba[o] = r;
      rgba[o + 1] = g;
      rgba[o + 2] = b;
      rgba[o + 3] = 255;
    } else rgba[o + 3] = 0;
  }
}

/**
 * Col·locació de la foto dins d'una zona: «cover» a escala 1, centrada, amb desplaçament,
 * escala i gir de la usuària. Retorna la matriu font (px de la foto) → zona (unitats del cartell).
 * @param col { x, y, escala, gir } — x i y com a fracció de l'ample/alt de la zona
 */
export function mapaZona(to, zona, col = {}, ajust = 'cover') {
  const { x = 0, y = 0, escala: s = 1, gir = 0 } = col;
  // «cover» omple la zona (fotos amb fons); «contain» la mostra sencera (retalls)
  const base = ajust === 'contain' ? Math.min(zona.w / to.w, zona.h / to.h) : Math.max(zona.w / to.w, zona.h / to.h);
  const cover = base * s;
  let m = trasllada(-to.w / 2, -to.h / 2);
  m = multiplica(escala(cover), m);
  m = multiplica(gira(gir), m);
  return multiplica(trasllada(zona.w / 2 + x * zona.w, zona.h / 2 + y * zona.h), m);
}

/**
 * Capa de trama per a una zona del cartell a una densitat de píxels donada.
 * `celaBase` és la mida de cel·la a 1100 px d'ample de la zona (com riso.py);
 * a la densitat `k` (px per unitat del cartell) la cel·la val celaBase · zona.w / 1100 · k.
 */
export function tramaZona(to, zona, { col, ajust, k = 1, celaBase = 6, ampleRef = 1100, angle, color, mode = 'riso' }) {
  const desti = { w: Math.round(zona.w * k), h: Math.round(zona.h * k) };
  let mapa = multiplica(escala(k), mapaZona(to, zona, col, ajust));
  const cela = ((celaBase * zona.w) / ampleRef) * k;
  // Si la foto es mostra molt més menuda que el seu mapa de to, primer es redueix (mitjana 2×2)
  // fins a una resolució semblant a la de destí; si no, la trama mostreja a salts i ix soroll.
  const pxDesti = Math.sqrt(Math.abs(mapa[0] * mapa[3] - mapa[1] * mapa[2])); // px de destí per px de la foto
  let font = to;
  let factor = 1;
  while (pxDesti * factor < 0.6 && font.w > 64 && font.h > 64) {
    font = reduccio(font);
    factor *= 2;
  }
  if (factor > 1) mapa = multiplica(mapa, escala(factor));
  // silueta: tancament de 3 px a l'ample de treball de la foto (1100 px), escalat a la mida final
  const tancament = mode === 'silueta' ? Math.max(1, Math.round(1.5 * pxDesti)) : 0;
  return { desti, cela, rgba: trama(font, { desti, mapa, cela, angle, color, mode, tancament }) };
}

/** Meitat de resolució: mitjana de la foscor i majoria de la màscara (amb memòria cau). */
function reduccio(to) {
  if (to._meitat) return to._meitat;
  const w = Math.floor(to.w / 2);
  const h = Math.floor(to.h / 2);
  const fosc = new Float32Array(w * h);
  const mascara = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = 2 * x + 2 * y * to.w;
      const j = i + to.w;
      fosc[x + y * w] = (to.fosc[i] + to.fosc[i + 1] + to.fosc[j] + to.fosc[j + 1]) / 4;
      mascara[x + y * w] = to.mascara[i] + to.mascara[i + 1] + to.mascara[j] + to.mascara[j + 1] >= 2 ? 1 : 0;
    }
  }
  to._meitat = { w, h, fosc, mascara };
  return to._meitat;
}
