// Caixa de la imatge redimensionable, com en un editor gràfic: es toca la imatge, apareix un marc amb
// tiradors i s'arrossega per a fer-la més alta o més estreta. El marc viu damunt de la previsualització
// (HTML), no dins de l'SVG: mai no ix en l'arxiu.
import { LIMITS_CAIXA } from '../plantilles/comu.js';

const TIRADORS = ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw'];

/**
 * @param previ      contenidor de la previsualització (té l'SVG dins)
 * @param opcions    {
 *   zona(): zona actual en unitats del cartell ({x,y,w,h}) o null,
 *   area(): àrea útil del format actual,
 *   llig(): mida guardada ({h,w,alinea}) o undefined,
 *   prova(c): true si amb esta mida tot cap (es crida mentre s'arrossega),
 *   posa(c): guarda la mida (undefined = automàtica) i redibuixa,
 * }
 */
export function muntaCaixaImatge(previ, op) {
  previ.style.position = 'relative';
  const marc = document.createElement('div');
  marc.className = 'marc-imatge';
  marc.hidden = true;
  marc.innerHTML =
    TIRADORS.map((t) => `<button type="button" class="tirador t-${t}" data-t="${t}" aria-label="${etiqueta(t)}" tabindex="-1"></button>`).join('') +
    `<div class="barra-imatge" role="toolbar" aria-label="Caixa de la imatge">
       <button type="button" data-alinea="esquerra" aria-label="Caixa a l'esquerra">◧</button>
       <button type="button" data-alinea="centre" aria-label="Caixa al centre">▣</button>
       <button type="button" data-alinea="dreta" aria-label="Caixa a la dreta">◨</button>
       <button type="button" data-auto>Mida automàtica</button>
     </div>`;
  previ.append(marc);
  let seleccionada = false;

  const escala = () => {
    const svg = previ.querySelector('svg');
    if (!svg) return null;
    const r = svg.getBoundingClientRect();
    const p = previ.getBoundingClientRect();
    return { k: r.width / svg.viewBox.baseVal.width, dx: r.left - p.left, dy: r.top - p.top };
  };

  function situa() {
    const z = op.zona();
    const e = escala();
    if (!seleccionada || !z || !e) {
      marc.hidden = true;
      return;
    }
    marc.hidden = false;
    Object.assign(marc.style, {
      left: `${e.dx + z.x * e.k}px`,
      top: `${e.dy + z.y * e.k}px`,
      width: `${z.w * e.k}px`,
      height: `${z.h * e.k}px`,
    });
    const c = op.llig();
    const estreta = (c?.w ?? 1) < 0.999;
    for (const b of marc.querySelectorAll('[data-alinea]')) {
      b.hidden = !estreta;
      b.setAttribute('aria-pressed', String((c?.alinea ?? 'esquerra') === b.dataset.alinea));
    }
    marc.querySelector('[data-auto]').hidden = !c;
  }

  function selecciona(si) {
    seleccionada = si;
    previ.classList.toggle('amb-seleccio', si);
    situa();
  }

  // tocar la imatge la selecciona; tocar fora, no (un arrossegament no compta com a toc)
  let inici = null;
  previ.addEventListener('pointerdown', (e) => {
    inici = { x: e.clientX, y: e.clientY };
  });
  previ.addEventListener('pointerup', (e) => {
    if (!inici || e.target.closest('.marc-imatge')) return;
    const mogut = Math.hypot(e.clientX - inici.x, e.clientY - inici.y) > 6;
    inici = null;
    if (mogut) return;
    const z = op.zona();
    const s = escala();
    if (!z || !s) return selecciona(false);
    const x = (e.clientX - previ.getBoundingClientRect().left - s.dx) / s.k;
    const y = (e.clientY - previ.getBoundingClientRect().top - s.dy) / s.k;
    selecciona(x >= z.x && x <= z.x + z.w && y >= z.y && y <= z.y + z.h);
  });
  // tocar qualsevol cosa fora de la previsualització també la desselecciona
  document.addEventListener('pointerdown', (e) => {
    if (seleccionada && !previ.contains(e.target)) selecciona(false);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && seleccionada) selecciona(false);
  });

  // arrossegar un tirador
  marc.addEventListener('pointerdown', (e) => {
    const t = e.target.closest('.tirador')?.dataset.t;
    if (!t) return;
    e.preventDefault();
    e.stopPropagation();
    const z = op.zona();
    const area = op.area();
    const s = escala();
    if (!z || !s) return;
    const base = { h: z.h / area.h, w: z.w / area.w, alinea: op.llig()?.alinea ?? 'esquerra' };
    const x0 = e.clientX;
    const y0 = e.clientY;
    e.target.setPointerCapture(e.pointerId);
    let ultimaBona = op.llig() ?? null;
    const mou = (ev) => {
      const dx = (ev.clientX - x0) / s.k / area.w;
      const dy = (ev.clientY - y0) / s.k / area.h;
      const c = { ...base };
      // vertical: els dos tiradors canvien l'alçada (la caixa està en el seu lloc de la composició)
      if (t.includes('s')) c.h = base.h + dy;
      if (t.includes('n')) c.h = base.h - dy;
      // horitzontal: segons l'alineació, la vora que es mou o les dues (centrada)
      const factor = base.alinea === 'centre' ? 2 : 1;
      if (t.includes('e')) c.w = base.w + dx * factor * (base.alinea === 'dreta' ? -1 : 1);
      if (t.includes('w')) c.w = base.w - dx * factor * (base.alinea === 'dreta' ? -1 : 1);
      c.h = Math.max(LIMITS_CAIXA.hMin, Math.min(LIMITS_CAIXA.hMax, c.h));
      c.w = Math.max(LIMITS_CAIXA.wMin, Math.min(1, c.w));
      if (c.w > 0.995) c.w = 1;
      // si amb esta mida algun text ja no cap, es queda en l'última mida bona
      if (op.prova(c)) {
        ultimaBona = c;
        op.posa(c);
      } else if (ultimaBona) {
        op.posa(ultimaBona);
      }
    };
    const acaba = () => {
      e.target.removeEventListener('pointermove', mou);
      e.target.removeEventListener('pointerup', acaba);
      e.target.removeEventListener('pointercancel', acaba);
    };
    e.target.addEventListener('pointermove', mou);
    e.target.addEventListener('pointerup', acaba);
    e.target.addEventListener('pointercancel', acaba);
  });

  marc.addEventListener('click', (e) => {
    const al = e.target.closest('[data-alinea]')?.dataset.alinea;
    if (al) op.posa({ ...(op.llig() ?? {}), alinea: al });
    if (e.target.closest('[data-auto]')) op.posa(undefined);
  });

  return { situa, selecciona, get seleccionada() { return seleccionada; } };
}

function etiqueta(t) {
  return {
    n: 'Fes la imatge més alta o més baixa (dalt)',
    s: 'Fes la imatge més alta o més baixa (baix)',
    e: 'Fes la imatge més ampla o més estreta (dreta)',
    w: 'Fes la imatge més ampla o més estreta (esquerra)',
    ne: 'Redimensiona (cantó de dalt a la dreta)',
    nw: 'Redimensiona (cantó de dalt a l’esquerra)',
    se: 'Redimensiona (cantó de baix a la dreta)',
    sw: 'Redimensiona (cantó de baix a l’esquerra)',
  }[t];
}
