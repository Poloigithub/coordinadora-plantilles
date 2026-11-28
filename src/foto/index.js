// API de la «Foto en riso» per a l'editor: carregar, ajustar i obtindre la capa de tinta d'una zona.
import { retallaFons } from './retall.js';
import { PARAMS_RISO } from './riso.js';

const PARAMS_TO = ['contrast', 'intensitat', 'gra', 'invertir'];

/** Una càrrega nova ha substituït esta: no és un error per a la usuària. */
export class CarregaAnullada extends Error {
  constructor() {
    super('Càrrega substituïda per una altra');
    this.name = 'CarregaAnullada';
  }
}

export class FotoRiso {
  constructor() {
    this.worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
    this.pendents = new Map();
    this.seguent = 0;
    this.worker.onmessage = ({ data }) => {
      const p = this.pendents.get(data.id);
      this.pendents.delete(data.id);
      if (data.ok) p?.resolve(data.resultat);
      else p?.reject(new Error(data.error));
    };
    this.original = null;
    this.retallat = null;
    this.mida = null;
    this.paramsTo = null;
  }

  crida(ordre, args, transferir = []) {
    const id = ++this.seguent;
    return new Promise((resolve, reject) => {
      this.pendents.set(id, { resolve, reject });
      this.worker.postMessage({ id, ordre, args }, transferir);
    });
  }

  /** Carrega una foto. Sense `mantenirFons`, retalla el fons (la primera vegada descarrega el model). */
  async carrega(fitxer, { mantenirFons = false, onProgres, fonsBlanc = false, ajust } = {}) {
    // cada càrrega anul·la l'anterior: si n'arriba una altra mentre retallem, esta no escriu res
    const meua = (this.generacio = (this.generacio ?? 0) + 1);
    const anullada = () => meua !== this.generacio;
    if (fitxer !== this.original) {
      this.original = fitxer;
      this.retallat = null;
    }
    let font = fitxer;
    if (!mantenirFons) {
      const retall = this.retallat ?? (await retallaFons(fitxer, { onProgres }));
      if (anullada()) throw new CarregaAnullada();
      this.retallat = retall;
      font = retall;
    }
    onProgres?.({ fase: 'trama', fet: 0 });
    const bitmap = await createImageBitmap(font, { imageOrientation: 'from-image' });
    if (anullada()) {
      bitmap.close();
      throw new CarregaAnullada();
    }
    const mida = await this.crida('prepara', { bitmap, fonsBlanc }, [bitmap]);
    if (anullada()) throw new CarregaAnullada();
    this.ajust = ajust ?? (mantenirFons ? 'cover' : 'contain');
    this.mida = mida;
    this.paramsTo = null;
    return this.mida;
  }

  /** Recalcula l'etapa A si han canviat contrast, intensitat, gra o inversió. */
  async ajusta(params) {
    const p = Object.fromEntries(PARAMS_TO.map((k) => [k, params[k] ?? PARAMS_RISO[k]]));
    if (this.paramsTo && PARAMS_TO.every((k) => this.paramsTo[k] === p[k])) return;
    await this.crida('to', { params: p });
    this.paramsTo = p;
  }

  /**
   * Capa de tinta d'una zona a la densitat `k` (px per unitat del cartell).
   * Per a exportar a 300 ppp es torna a cridar amb la `k` de l'exportació: la trama es recalcula, no s'amplia.
   */
  async capa(zona, { params = {}, col, k = 1, color, mode = 'riso' }) {
    await this.ajusta(params);
    const opcions = {
      col,
      ajust: this.ajust,
      k,
      color,
      celaBase: params.trama ?? PARAMS_RISO.trama,
      angle: params.angle ?? PARAMS_RISO.angle,
      mode,
    };
    return this.crida('trama', { zona, opcions });
  }

  /** Capa com a data URL PNG (per a l'<image> de l'SVG). */
  async png(zona, opcions) {
    const c = await this.capa(zona, opcions);
    const llenç = document.createElement('canvas');
    llenç.width = c.w;
    llenç.height = c.h;
    llenç.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(c.rgba), c.w, c.h), 0, 0);
    return { href: llenç.toDataURL('image/png'), w: c.w, h: c.h, cela: c.cela };
  }
}
