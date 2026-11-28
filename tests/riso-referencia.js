// Executa scripts/referencia/riso.py i compara la seua tinta amb la del port en JavaScript.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { preparaFoto, calculaTo, PARAMS_RISO } from '../src/foto/riso.js';
import { trama } from '../src/foto/trama.js';

const arrel = fileURLToPath(new URL('..', import.meta.url));
const RISO = join(arrel, 'scripts/referencia/riso.py');
const A_CRU = join(arrel, 'scripts/referencia/a_cru.py');

const py = (...args) => execFileSync('python3', args, { cwd: arrel, encoding: 'utf8' }).trim();

/** Executa riso.py (opcionalment sense soroll) i retorna { entrada, tinta, w, h } en cru. */
export function referencia(foto, { senseSoroll = false, cela = 6 } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'riso-'));
  let script = RISO;
  if (senseSoroll) {
    script = join(dir, 'riso_sense_soroll.py');
    const codi = readFileSync(RISO, 'utf8')
      .replace('rng.normal(0, 0.06, dark.shape)', '0')
      .replace('rng.normal(0, 0.08, edge.shape)', '0');
    writeFileSync(script, codi);
  }
  const eix = join(dir, 'riso.png');
  py(script, foto, eix, String(cela));
  const [w, h] = py(A_CRU, 'entrada', foto, join(dir, 'entrada.rgba')).split(' ').map(Number);
  py(A_CRU, 'cru', eix.replace('.png', '-tinta.png'), join(dir, 'tinta.rgba'));
  return {
    w,
    h,
    entrada: new Uint8ClampedArray(readFileSync(join(dir, 'entrada.rgba'))),
    tinta: new Uint8ClampedArray(readFileSync(join(dir, 'tinta.rgba'))),
  };
}

/** El port JS amb la mateixa entrada: trama a la mateixa resolució, sense transformar. */
export function portJs(entrada, w, h, params = {}) {
  const p = { ...PARAMS_RISO, ...params, vora: { ...PARAMS_RISO.vora, ...params.vora } };
  const to = calculaTo(preparaFoto(entrada, w, h, p), p);
  return trama(to, { desti: { w, h }, mapa: [1, 0, 0, 1, 0, 0], cela: p.trama, angle: p.angle });
}

/** Coincidència píxel a píxel de la tinta (canal alfa). */
export function coincidencia(a, b) {
  let iguals = 0;
  const n = a.length / 4;
  for (let i = 3; i < a.length; i += 4) if (a[i] > 127 === b[i] > 127) iguals++;
  return iguals / n;
}

/** Compara la cobertura de tinta per blocs (desfà la trama): correlació, diferència mitjana i global. */
export function comparaCobertura(a, b, w, h, bloc = 12) {
  const bw = Math.floor(w / bloc);
  const bh = Math.floor(h / bloc);
  const ca = [];
  const cb = [];
  for (let by = 0; by < bh; by++) {
    for (let bx = 0; bx < bw; bx++) {
      let sa = 0;
      let sb = 0;
      for (let y = by * bloc; y < (by + 1) * bloc; y++) {
        for (let x = bx * bloc; x < (bx + 1) * bloc; x++) {
          const i = (x + y * w) * 4 + 3;
          sa += a[i] > 127;
          sb += b[i] > 127;
        }
      }
      ca.push(sa / bloc ** 2);
      cb.push(sb / bloc ** 2);
    }
  }
  const mitja = (v) => v.reduce((s, x) => s + x, 0) / v.length;
  const ma = mitja(ca);
  const mb = mitja(cb);
  let num = 0;
  let da = 0;
  let db = 0;
  let abs = 0;
  for (let i = 0; i < ca.length; i++) {
    num += (ca[i] - ma) * (cb[i] - mb);
    da += (ca[i] - ma) ** 2;
    db += (cb[i] - mb) ** 2;
    abs += Math.abs(ca[i] - cb[i]);
  }
  return { correlacio: num / Math.sqrt(da * db), difMitjana: abs / ca.length, difGlobal: Math.abs(ma - mb), cobertura: [ma, mb] };
}
