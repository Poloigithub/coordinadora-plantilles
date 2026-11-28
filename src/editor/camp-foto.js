// Controls de la «Foto en riso»: pujar foto, mantindre el fons, progrés, trama, contrast, intensitat,
// gra, angle, invertir, escala i gir. Es reutilitzarà tal qual en el formulari de l'editor (fase 2).
import { PARAMS_RISO } from '../foto/riso.js';

export const COL_INICIAL = { x: 0, y: 0, escala: 1, gir: 0 };

const LLISCADORS = [
  { clau: 'trama', etiqueta: 'Mida de la trama', min: 3, max: 14, pas: 0.5, unitat: ' px' },
  { clau: 'contrast', etiqueta: 'Contrast', min: 0, max: 15, pas: 0.5, unitat: '%' },
  { clau: 'intensitat', etiqueta: 'Intensitat', min: 0.5, max: 2.5, pas: 0.05, unitat: '' },
  { clau: 'gra', etiqueta: 'Gra', min: 0, max: 0.2, pas: 0.01, unitat: '' },
  { clau: 'angle', etiqueta: 'Angle de la trama', min: 0, max: 90, pas: 1, unitat: '°' },
];
const COLLOCACIO = [
  { clau: 'escala', etiqueta: 'Escala', min: 0.5, max: 3, pas: 0.01, unitat: '×' },
  { clau: 'gir', etiqueta: 'Gir', min: -180, max: 180, pas: 1, unitat: '°' },
];

const fmt = (v, pas) => (pas < 1 ? (+v).toFixed(String(pas).split('.')[1].length) : String(Math.round(v)));

/**
 * @param arrel  element on es munta
 * @param on     { fitxer(file, mantenirFons), params(p), col(c), fons(mantenirFons) }
 */
export function muntaCampFoto(arrel, on) {
  const params = Object.fromEntries([...LLISCADORS.map((l) => [l.clau, PARAMS_RISO[l.clau]]), ['invertir', false], ['mode', 'riso']]);
  let col = { ...COL_INICIAL };
  const id = (c) => `foto-${c}`;

  const lliscador = (l, valor, grup) => `
    <div class="lliscador">
      <label for="${id(l.clau)}">${l.etiqueta}</label>
      <input type="range" id="${id(l.clau)}" data-grup="${grup}" data-clau="${l.clau}" min="${l.min}" max="${l.max}" step="${l.pas}" value="${valor}">
      <output for="${id(l.clau)}" id="${id(l.clau)}-v">${fmt(valor, l.pas)}${l.unitat}</output>
    </div>`;

  arrel.innerHTML = `
    <fieldset class="camp-foto">
      <legend>Foto en riso</legend>
      <label class="boto-fitxer" for="${id('fitxer')}">Puja una foto</label>
      <input type="file" id="${id('fitxer')}" accept="image/*" class="visualment-amagat">
      <label class="interruptor"><input type="checkbox" id="${id('fons')}"> Mantindre el fons <small>(carrers, edificis)</small></label>
      <div class="progres" id="${id('progres')}" hidden>
        <p role="status" id="${id('progres-text')}"></p>
        <progress id="${id('progres-barra')}" max="1" value="0"></progress>
      </div>
      <div class="controls" id="${id('controls')}" hidden>
        <div class="seg estil-foto" role="group" aria-label="Estil de la foto">
          <button type="button" data-mode="riso" aria-pressed="true">Trama de punts</button>
          <button type="button" data-mode="silueta" aria-pressed="false">Silueta</button>
        </div>
        <p class="ajuda">Silueta (tinta plana): per a bandades i coses menudes.</p>
        ${LLISCADORS.map((l) => lliscador(l, params[l.clau], 'params')).join('')}
        <button type="button" class="boto" id="${id('invertir')}" aria-pressed="false">Invertir</button>
        <h3>Posició</h3>
        <p class="ajuda">Arrossega la foto en la previsualització; amb dos dits l'escales i la gires.</p>
        ${COLLOCACIO.map((l) => lliscador(l, col[l.clau], 'col')).join('')}
        <button type="button" class="boto" id="${id('centra')}">Centrar</button>
      </div>
    </fieldset>`;

  const $ = (c) => arrel.querySelector(`#${id(c)}`);
  const actualitzaEtiqueta = (input) => {
    const l = [...LLISCADORS, ...COLLOCACIO].find((x) => x.clau === input.dataset.clau);
    $(`${l.clau}-v`).textContent = `${fmt(input.value, l.pas)}${l.unitat}`;
  };

  $('fitxer').addEventListener('change', (e) => {
    const f = e.target.files?.[0];
    if (f) on.fitxer?.(f, $('fons').checked);
  });
  $('fons').addEventListener('change', (e) => on.fons?.(e.target.checked));
  arrel.addEventListener('input', (e) => {
    const { grup, clau } = e.target.dataset ?? {};
    if (!grup) return;
    actualitzaEtiqueta(e.target);
    if (grup === 'params') {
      params[clau] = +e.target.value;
      on.params?.({ ...params });
    } else {
      col = { ...col, [clau]: +e.target.value };
      on.col?.({ ...col });
    }
  });
  arrel.querySelector('.estil-foto').addEventListener('click', (e) => {
    const b = e.target.closest('[data-mode]');
    if (!b) return;
    params.mode = b.dataset.mode;
    for (const x of arrel.querySelectorAll('.estil-foto [data-mode]')) x.setAttribute('aria-pressed', String(x === b));
    on.params?.({ ...params });
  });
  $('invertir').addEventListener('click', (e) => {
    params.invertir = !params.invertir;
    e.currentTarget.setAttribute('aria-pressed', String(params.invertir));
    on.params?.({ ...params });
  });
  $('centra').addEventListener('click', () => api.posaCol({ ...COL_INICIAL }, true));

  const api = {
    get params() {
      return { ...params };
    },
    get col() {
      return { ...col };
    },
    get mantenirFons() {
      return $('fons').checked;
    },
    /** Actualitza la col·locació des dels gestos de la previsualització. */
    posaCol(nova, avisa = false) {
      col = { ...col, ...nova };
      for (const l of COLLOCACIO) {
        const input = $(l.clau);
        input.value = col[l.clau];
        actualitzaEtiqueta(input);
      }
      if (avisa) on.col?.({ ...col });
    },
    progres({ fase, fet }) {
      const caixa = $('progres');
      if (!fase) {
        caixa.hidden = true;
        return;
      }
      caixa.hidden = false;
      const text = {
        model: `Descarregant el model de retall (només la primera vegada)… ${Math.round(fet * 100)}%`,
        retall: 'Retallant el fons…',
        trama: 'Aplicant la trama…',
        error: fet,
      }[fase];
      $('progres-text').textContent = text;
      const barra = $('progres-barra');
      if (fase === 'model') barra.value = fet;
      else barra.removeAttribute('value'); // indeterminat
      barra.hidden = fase === 'error';
    },
    mostraControls() {
      $('controls').hidden = false;
    },
  };
  return api;
}

/**
 * Gestos sobre la previsualització: un dit/ratolí mou, dos dits escalen i giren, la roda escala.
 * `zona()` retorna la zona en unitats del cartell; `svg()` l'element SVG actual.
 */
export function gestosFoto(contenidor, { svg, zona, col, onCol }) {
  const punters = new Map();
  let inici = null;
  const escalaPantalla = () => {
    const s = svg();
    return s.getBoundingClientRect().width / s.viewBox.baseVal.width;
  };
  const estatDosDits = () => {
    const [a, b] = [...punters.values()];
    return { d: Math.hypot(b.x - a.x, b.y - a.y), ang: (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI };
  };
  const dinsZona = (e) => {
    const s = svg();
    const z = zona();
    if (!s || !z) return false;
    const r = s.getBoundingClientRect();
    const k = escalaPantalla();
    const x = (e.clientX - r.left) / k;
    const y = (e.clientY - r.top) / k;
    return x >= z.x && x <= z.x + z.w && y >= z.y && y <= z.y + z.h;
  };

  contenidor.addEventListener('pointerdown', (e) => {
    if (!punters.size && !dinsZona(e)) return;
    contenidor.setPointerCapture(e.pointerId);
    punters.set(e.pointerId, { x: e.clientX, y: e.clientY });
    inici = { col: col(), punters: new Map(punters), dos: punters.size === 2 ? estatDosDits() : null };
  });
  contenidor.addEventListener('pointermove', (e) => {
    if (!punters.has(e.pointerId)) return;
    punters.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const z = zona();
    const k = escalaPantalla();
    if (punters.size === 1) {
      const p0 = inici.punters.get(e.pointerId);
      if (!p0) return;
      onCol({
        x: inici.col.x + (e.clientX - p0.x) / k / z.w,
        y: inici.col.y + (e.clientY - p0.y) / k / z.h,
      });
    } else if (punters.size === 2 && inici.dos) {
      const ara = estatDosDits();
      onCol({
        escala: Math.min(3, Math.max(0.5, inici.col.escala * (ara.d / inici.dos.d))),
        gir: ((inici.col.gir + ara.ang - inici.dos.ang + 540) % 360) - 180,
      });
    }
  });
  const acaba = (e) => {
    punters.delete(e.pointerId);
    inici = punters.size ? { col: col(), punters: new Map(punters), dos: punters.size === 2 ? estatDosDits() : null } : null;
  };
  contenidor.addEventListener('pointerup', acaba);
  contenidor.addEventListener('pointercancel', acaba);
  contenidor.addEventListener(
    'wheel',
    (e) => {
      if (!dinsZona(e)) return;
      e.preventDefault();
      const c = col();
      onCol({ escala: Math.min(3, Math.max(0.5, c.escala * Math.exp(-e.deltaY * 0.0015))) });
    },
    { passive: false },
  );
}
