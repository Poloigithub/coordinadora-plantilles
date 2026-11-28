// Il·lustracions de paper retallat: banderes en ventall, casa i trama de mig to.
// Tot en colors del tema (photoInk, flagRed, flagOutline, halftone, ground), sense degradats.
// Les coordenades es calculen en absolut (sense escalar grups) perquè la trama de ratlles del B/N
// i els contorns tinguen el mateix gruix en tots els formats.
import { el, g, rotacio } from '../core/svg.js';

const rad = (graus) => (graus * Math.PI) / 180;
const p2 = (pts) => pts.map(([x, y]) => `${+x.toFixed(2)},${+y.toFixed(2)}`).join(' ');

// ---------- Banderes en ventall ----------

const TELES = ['diagonal', 'solida', 'contorn', 'diagonal', 'solida', 'contorn'];

/** Geometria del ventall en unitats (pal de llargària ≈ 1), abans d'escalar. */
function geometriaVentall(n) {
  const angles = Array.from({ length: n }, (_, i) => -38 + (74 * i) / (n - 1));
  const centre = (n - 1) / 2;
  return angles.map((angle, i) => {
    // els pals del mig, més llargs; les teles dels costats onegen cap a fora
    const L = 1.15 - 0.12 * Math.abs(i - centre);
    const w = 0.4;
    const h = 0.27;
    const s = angle < -1 ? -1 : 1;
    const local = {
      pal: [
        [-0.014, 0],
        [0.014, 0],
        [0.014, L + 0.02],
        [-0.014, L + 0.02],
      ],
      tela: [
        [0, L],
        [s * w, L - 0.025],
        [s * w * 0.95, L - h - 0.01],
        [0, L - h],
      ],
    };
    return { angle, L, local, tipus: TELES[i % TELES.length] };
  });
}

/** Transforma un punt local (x dreta, y amunt) a coordenades del cartell. */
const aCartell = (base, angle, escala) => ([x, y]) => {
  const a = rad(angle);
  // y local amunt = −y de l'SVG; el gir positiu inclina cap a la dreta
  const lx = x * escala;
  const ly = -y * escala;
  return [base[0] + lx * Math.cos(a) - ly * Math.sin(a), base[1] + lx * Math.sin(a) + ly * Math.cos(a)];
};

/**
 * Ventall de banderes que cap sencer dins de `zona` ({x,y,w,h}). Les banderes dels costats no es tallen.
 */
export function banderes(zona, t, { n = 5 } = {}) {
  const geo = geometriaVentall(n);
  // caixa en unitats amb escala 1 i base a l'origen
  const tots = geo.flatMap((b) => [...b.local.pal, ...b.local.tela].map(aCartell([0, 0], b.angle, 1)));
  const minX = Math.min(...tots.map((p) => p[0]));
  const maxX = Math.max(...tots.map((p) => p[0]));
  const minY = Math.min(...tots.map((p) => p[1]));
  const maxY = Math.max(...tots.map((p) => p[1]));
  const marge = 0.98;
  const escala = Math.min((zona.w * marge) / (maxX - minX), (zona.h * marge) / (maxY - minY));
  const ample = (maxX - minX) * escala;
  const base = [zona.x + (zona.w - ample) / 2 - minX * escala, zona.y + zona.h - maxY * escala - (zona.h - (maxY - minY) * escala) * 0];
  const contorn = t.flagOutline;
  const gruix = Math.max(2, escala * 0.012);
  const parts = [];
  for (const b of geo) {
    const T = aCartell(base, b.angle, escala);
    const tela = b.local.tela.map(T);
    const pal = b.local.pal.map(T);
    parts.push(el('polygon', { points: p2(pal), fill: t.photoInk }));
    const traç = contorn ? { stroke: contorn, 'stroke-width': gruix, 'stroke-linejoin': 'miter' } : {};
    if (b.tipus === 'diagonal') {
      // partida en diagonal: meitat roja (dalt) i meitat de tinta
      parts.push(el('polygon', { points: p2([tela[0], tela[1], tela[3]]), fill: t.flagRed }));
      parts.push(el('polygon', { points: p2([tela[1], tela[2], tela[3]]), fill: t.photoInk }));
      if (contorn) parts.push(el('polygon', { points: p2(tela), fill: 'none', ...traç }));
    } else if (b.tipus === 'solida') {
      parts.push(el('polygon', { points: p2(tela), fill: t.photoInk }));
    } else {
      parts.push(
        el('polygon', {
          points: p2(tela),
          fill: t.flagRed,
          stroke: contorn ?? t.photoInk,
          'stroke-width': Math.max(3, escala * 0.02),
          'stroke-linejoin': 'miter',
        }),
      );
    }
  }
  return g({ 'data-il': 'banderes' }, parts);
}

// ---------- Trama de mig to ----------

/** Definició de la trama de punts (≈2 px cada 8 px a A4). */
export function defsMigTo(t, k = 1, id = 'mig-to') {
  const pas = 8 * k;
  return el(
    'defs',
    {},
    el('pattern', { id, patternUnits: 'userSpaceOnUse', width: pas, height: pas, patternTransform: 'rotate(45)' }, [
      el('circle', { cx: pas / 2, cy: pas / 2, r: 1.1 * k, fill: t.halftone }),
    ]),
  );
}

// ---------- Casa ----------

/** Casa simple girada −3°, amb porta retallada en color de fons i una trama de mig to darrere. */
export function casa(zona, t, { k = 1 } = {}) {
  const prop = 0.92; // ample/alt de la casa
  let h = zona.h * 0.86;
  let w = h * prop;
  if (w > zona.w * 0.7) {
    w = zona.w * 0.7;
    h = w / prop;
  }
  const x = zona.x + (zona.w - w) / 2;
  const y = zona.y + (zona.h - h) / 2;
  const P = (u, v) => [x + u * w, y + v * h];
  const teulada = [P(-0.08, 0.46), P(0.5, 0), P(1.08, 0.46)];
  const cos = [P(0.04, 0.42), P(0.96, 0.42), P(0.96, 1), P(0.04, 1)];
  const porta = [P(0.39, 0.62), P(0.61, 0.62), P(0.61, 1.001), P(0.39, 1.001)];
  const finestra = [P(0.14, 0.55), P(0.3, 0.55), P(0.3, 0.71), P(0.14, 0.71)];
  const xemeneia = [P(0.7, 0.08), P(0.82, 0.08), P(0.82, 0.3), P(0.7, 0.22)];
  const cx = x + w / 2;
  const cy = y + h / 2;
  // trama de mig to: un rectangle desplaçat darrere, com un segon passe de tinta
  const tw = Math.min(zona.w, w * 1.35);
  const th = h * 0.78;
  return [
    defsMigTo(t, k, 'mig-to-casa'),
    el('rect', { x: cx - tw / 2 + w * 0.1, y: y + h * 0.26, width: tw, height: th, fill: 'url(#mig-to-casa)' }),
    g({ transform: rotacio(-3, cx, cy), 'data-il': 'casa' }, [
      el('polygon', { points: p2(xemeneia), fill: t.photoInk }),
      el('polygon', { points: p2(teulada), fill: t.photoInk }),
      el('polygon', { points: p2(cos), fill: t.photoInk }),
      el('polygon', { points: p2(porta), fill: t.ground }),
      el('polygon', { points: p2(finestra), fill: t.ground }),
    ]),
  ].join('');
}
