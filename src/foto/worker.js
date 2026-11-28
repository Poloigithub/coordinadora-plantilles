// Worker de la «Foto en riso»: el càlcul pesat no bloqueja la interfície (important al mòbil).
import { aTreball } from './entrada.js';
import { preparaFoto, calculaTo, PARAMS_RISO } from './riso.js';
import { tramaZona } from './trama.js';

let prep = null;
let to = null;

const ordres = {
  async prepara({ bitmap, ample, fonsBlanc }) {
    const { rgba, w, h } = aTreball(bitmap, ample ?? PARAMS_RISO.ample);
    bitmap.close?.();
    prep = preparaFoto(rgba, w, h, PARAMS_RISO, { fonsBlanc });
    to = null;
    return { w, h };
  },
  to({ params }) {
    if (!prep) throw new Error('Encara no hi ha cap foto');
    to = calculaTo(prep, { ...PARAMS_RISO, ...params, vora: PARAMS_RISO.vora });
    return { w: to.w, h: to.h };
  },
  trama({ zona, opcions }) {
    if (!to) throw new Error('Falta calcular el to');
    const { desti, cela, rgba } = tramaZona(to, zona, opcions);
    return { resultat: { w: desti.w, h: desti.h, cela, rgba }, transferir: [rgba.buffer] };
  },
};

self.onmessage = async ({ data: { id, ordre, args } }) => {
  try {
    const r = await ordres[ordre](args);
    if (r && r.transferir) self.postMessage({ id, ok: true, resultat: r.resultat }, r.transferir);
    else self.postMessage({ id, ok: true, resultat: r });
  } catch (e) {
    self.postMessage({ id, ok: false, error: e.message });
  }
};
