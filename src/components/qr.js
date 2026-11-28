// Codi QR vectorial (un sol <path>), en caixa de paper amb la tinta fosca del tema, i un text al costat.
// Sempre fosc sobre clar, perquè es puga llegir amb qualsevol mòbil, també en el tema invertit.
import qrcode from 'qrcode-generator';
import { el } from '../core/svg.js';
import { text, autofit, partix, majuscules, metriques, amplada } from '../core/text.js';
import { luminancia, midaMinimaText } from '../tokens.js';

export const CAMPS_QR = [
  { clau: 'ambQr', etiqueta: 'Codi QR (web, formulari, caixa de resistència…)', tipus: 'interruptor' },
  {
    grup: 'Codi QR',
    si: (d) => d.ambQr,
    claus: [
      { clau: 'qrUrl', etiqueta: 'Enllaç', tipus: 'text', max: 300 },
      { clau: 'qrText', etiqueta: 'Text al costat (opcional)', tipus: 'text', max: 50 },
    ],
  },
];

/** Matriu del QR (correcció M: aguanta brutícia i trama de fotocòpia). */
export function matriuQr(url) {
  const q = qrcode(0, 'M');
  q.addData(String(url));
  q.make();
  const n = q.getModuleCount();
  return { n, fosc: (x, y) => q.isDark(y, x) };
}

/** Bloc del QR: caixa quadrada a l'esquerra i el text, en majúscules, al costat. */
export function blocQr(f, area, c, d, { e = 1 } = {}) {
  const url = String(d.qrUrl ?? '').trim();
  if (!d.ambQr || !url) return null;
  const k = f.w / 794;
  const clar = c.paper;
  const fosc = luminancia(c.ink) < luminancia(c.ground) ? c.ink : c.ground;
  const m = matriuQr(url);
  const marge = 2; // zona de silenci, en mòduls (dins de la caixa de paper)
  const costat = Math.round(Math.min(area.w * 0.26, 170 * k) * Math.max(0.8, e));
  const mod = costat / (m.n + 2 * marge);
  const t = majuscules(d.qrText ?? '');
  const xText = area.x + costat + 18 * k;
  const ampleText = area.x + area.w - xText;
  const min = midaMinimaText(c.ink, c.ground, f);
  const ajust = t ? autofit(t, { ampleMax: ampleText, max: Math.max(min, 34 * k * e), min, espaiat: -0.02 }) : null;
  const linies = !t ? [] : ajust.cap ? [t] : partix(t, { ampleMax: ampleText, mida: ajust.mida, pes: 900, espaiat: -0.02 });
  const capH = ajust ? ajust.mida * metriques(900).majuscula : 0;
  const pas = ajust ? ajust.mida * 0.98 : 0;
  const hText = linies.length ? capH + pas * (linies.length - 1) : 0;
  return {
    h: costat,
    cap: !ajust || linies.every((l) => amplada(l, { mida: ajust.mida, espaiat: -0.02 }) <= ampleText + 0.5),
    dibuixa: (y) => {
      let dPath = '';
      for (let yy = 0; yy < m.n; yy++) {
        for (let xx = 0; xx < m.n; xx++) {
          if (m.fosc(xx, yy)) {
            const px = area.x + (xx + marge) * mod;
            const py = y + (yy + marge) * mod;
            dPath += `M${px.toFixed(2)} ${py.toFixed(2)}h${mod.toFixed(3)}v${mod.toFixed(3)}h-${mod.toFixed(3)}z`;
          }
        }
      }
      const yText = y + (costat - hText) / 2 + capH;
      return [
        el('rect', { x: area.x, y, width: costat, height: costat, fill: clar, 'data-qr': '1' }),
        el('path', { d: dPath, fill: fosc, 'shape-rendering': 'crispEdges' }),
        ...linies.map((l, i) => text(xText, yText + i * pas, l, { mida: ajust.mida, espaiat: -0.02, color: c.ink, sobre: c.ground })),
      ].join('');
    },
  };
}
