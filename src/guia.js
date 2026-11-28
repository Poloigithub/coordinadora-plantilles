// Web de la guia d'estil: peces vives dibuixades amb el motor de l'editor, parallax, registre desplaçat
// de dues tintes, aparicions en fer scroll i el provador de titulars.
import { carregaFonts } from './core/fonts.js';
import { renderitza } from './core/render.js';
import { estableixLlengua } from './core/text.js';
import { documentSvg, el, g } from './core/svg.js';
import { PLANTILLES } from './plantilles/index.js';
import { LOGO_D } from './logos.js';
import { tema as temaDe, PALETA } from './tokens.js';
import { titularDestacat } from './components/base.js';
import { adhesiu, graellaCaixes } from './components/caixes.js';
import { data3d, midaData3d } from './components/data3d.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const quiet = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- Coloms com a màscara ----------
// La ruta va en la variable --img de l'HTML; un url() dins d'una variable CSS es resol des del full
// d'estil (assets/), no des de la pàgina. Per això posem la màscara ací, amb l'adreça absoluta.
for (const o of $$('.ocell')) {
  const m = /url\((['"]?)(.+?)\1\)/.exec(o.style.getPropertyValue('--img'));
  if (!m) continue;
  const url = `url("${new URL(m[2], document.baseURI).href}")`;
  o.style.webkitMaskImage = url;
  o.style.maskImage = url;
}

// ---------- Logo de la portada (dues tintes en registre desplaçat) ----------
function logoSvg(svg, color) {
  const [x, y, w, h] = LOGO_D.viewBox;
  svg.setAttribute('viewBox', `${x} ${y} ${w} ${h}`);
  svg.innerHTML = LOGO_D.camins
    .map((c) => `<path d="${c.d}" fill="${color}"${c.regla ? ` fill-rule="${c.regla}"` : ''}${c.transform ? ` transform="${c.transform}"` : ''}/>`)
    .join('');
}
logoSvg($('#logo-hero-crema'), PALETA.crema);
logoSvg($('#logo-hero-blau'), PALETA.blau);

if (!quiet) {
  const logo = $('.g-hero-logo');
  addEventListener('pointermove', (e) => {
    const dx = (e.clientX / innerWidth - 0.5) * 18;
    const dy = (e.clientY / innerHeight - 0.5) * 14;
    logo.style.setProperty('--dx', `${dx.toFixed(1)}px`);
    logo.style.setProperty('--dy', `${dy.toFixed(1)}px`);
  });
}

// ---------- Navegació: apareix en deixar la portada i marca la secció actual ----------
const nav = $('.g-nav');
new IntersectionObserver(([e]) => nav.classList.toggle('visible', !e.isIntersecting), { threshold: 0.1 }).observe($('.g-hero'));
const enllacos = new Map($$('.g-nav ul a').map((a) => [a.getAttribute('href').slice(1), a]));
const obsSeccions = new IntersectionObserver(
  (ents) => {
    for (const e of ents) {
      const a = enllacos.get(e.target.id);
      if (a && e.isIntersecting) {
        for (const x of enllacos.values()) x.removeAttribute('aria-current');
        a.setAttribute('aria-current', 'true');
      }
    }
  },
  { rootMargin: '-45% 0px -50% 0px' },
);
$$('main section[id]').forEach((s) => obsSeccions.observe(s));

// ---------- Aparicions ----------
const obsRevela = new IntersectionObserver(
  (ents) => {
    for (const e of ents) {
      if (e.isIntersecting) {
        e.target.classList.add('visible');
        obsRevela.unobserve(e.target);
      }
    }
  },
  { threshold: 0.12 },
);
$$('.revela').forEach((x) => obsRevela.observe(x));

// ---------- Parallax ----------
const capes = $$('[data-parallax]');
if (!quiet && capes.length) {
  let pendent = false;
  const mou = () => {
    pendent = false;
    const vh = innerHeight;
    for (const c of capes) {
      const r = c.parentElement.getBoundingClientRect();
      if (r.bottom < -200 || r.top > vh + 200) continue;
      const centre = r.top + r.height / 2 - vh / 2;
      const v = parseFloat(c.dataset.parallax);
      c.style.transform = `translate3d(0, ${(centre * v).toFixed(1)}px, 0)`;
    }
  };
  addEventListener('scroll', () => {
    if (!pendent) {
      pendent = true;
      requestAnimationFrame(mou);
    }
  }, { passive: true });
  addEventListener('resize', mou);
  mou();
}

// ---------- Copiar colors ----------
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('visible');
  clearTimeout(toast.t);
  toast.t = setTimeout(() => t.classList.remove('visible'), 1800);
}
for (const b of $$('[data-copia]')) {
  b.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(b.dataset.copia);
      toast(`Copiat ${b.dataset.copia}`);
    } catch {
      toast(b.dataset.copia);
    }
  });
}

// ---------- Àrea de respecte ----------
$('#mostra-respecte').addEventListener('click', (e) => {
  const on = e.currentTarget.getAttribute('aria-pressed') !== 'true';
  e.currentTarget.setAttribute('aria-pressed', String(on));
  e.currentTarget.textContent = on ? "Amaga l'àrea de respecte" : "Mostra l'àrea de respecte";
  $('#logo-respecte img').classList.toggle('respecte', on);
});

// ---------- Provador de titulars ----------
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
function provaTitular() {
  const v = $('#prova-titular').value;
  const parts = v.split('*');
  $('#prova-sortida').innerHTML = parts
    .map((p, i) => (i % 2 ? `<span class="banda-g">${esc(p)}</span>` : esc(p)))
    .join('')
    .replace(/(<\/span>)\s*/g, '$1 ')
    .replace(/\s*(<span)/g, '<br>$1');
}
$('#prova-titular').addEventListener('input', provaTitular);
provaTitular();

// ---------- Mides dels fitxers de descàrrega ----------
for (const s of $$('[data-mida]')) {
  fetch(s.dataset.mida, { method: 'HEAD' })
    .then((r) => {
      const n = +r.headers.get('content-length');
      if (n) s.textContent = n > 1e6 ? `${(n / 1e6).toFixed(1).replace('.', ',')} MB` : `${Math.round(n / 1e3)} kB`;
    })
    .catch(() => {});
}

// ---------- Peces vives amb el motor de l'editor ----------
const imatges = new Map();
function carregaImatge(src) {
  if (!imatges.has(src)) {
    imatges.set(
      src,
      new Promise((res, rej) => {
        const i = new Image();
        i.onload = () => res(i);
        i.onerror = rej;
        i.src = src;
      }),
    );
  }
  return imatges.get(src);
}

/** Capa de foto per a una zona: la imatge de la galeria (ja en riso) encaixada i pintada amb la tinta del tema. */
async function capaGaleria(src, zona, color, ajust = 'contain', k = 1.5) {
  const img = await carregaImatge(src);
  const c = document.createElement('canvas');
  c.width = Math.round(zona.w * k);
  c.height = Math.round(zona.h * k);
  const x = c.getContext('2d');
  const s = ajust === 'cover' ? Math.max(c.width / img.width, c.height / img.height) : Math.min(c.width / img.width, c.height / img.height);
  x.drawImage(img, (c.width - img.width * s) / 2, (c.height - img.height * s) / 2, img.width * s, img.height * s);
  x.globalCompositeOperation = 'source-in';
  x.fillStyle = color.startsWith('url(') ? '#000' : color;
  x.fillRect(0, 0, c.width, c.height);
  return { href: c.toDataURL('image/png') };
}

async function peca(contenidor, plantillaId, formatId, opcions, imatge) {
  const p = PLANTILLES[plantillaId];
  const d = { ...p.opcions, ...p.exemple.va, ...(opcions.dades ?? {}) };
  estableixLlengua('va');
  const r0 = renderitza(p, d, formatId, opcions);
  let r = r0;
  if (imatge && r0.zonesFoto[0]) {
    const capa = await capaGaleria(imatge.src, r0.zonesFoto[0], r0.tema.photoInk, imatge.ajust);
    r = renderitza(p, d, formatId, { ...opcions, fotos: { principal: capa } });
  }
  contenidor.innerHTML = r.svg;
}

/** Peça petita de demostració d'un component. */
function component(contenidor, alt, construeix) {
  const f = { id: 'comp', tipus: 'impres', w: 794, h: alt, franja: 0, marge: 40, segura: { dalt: 0, baix: 0 }, midaMinima: 18 };
  const t = temaDe({ tema: 'roig' });
  const area = { x: 40, y: 34, w: 794 - 80, h: alt - 68 };
  const cos = construeix(f, area, t);
  contenidor.innerHTML = documentSvg({ w: 794, h: alt }, { w: 794, h: alt }, el('rect', { width: 794, height: alt, fill: t.ground }) + cos);
}

async function peces() {
  await carregaFonts();
  const colom = { src: './galeria/riso/colom-volant.png', ajust: 'contain' };
  const temes = { roig: { tema: 'roig' }, invertit: { tema: 'invertit', paper: 'crema' }, blanc: { tema: 'blanc' }, bn: { tema: 'roig', bn: true } };
  await Promise.all(
    $$('#temes-peces [data-tema]').map((fig) =>
      peca($('.peca', fig), 'mobilitzacio', 'post', { ...temes[fig.dataset.tema], idioma: 'va', logo: 'peu' }, colom),
    ),
  );
  await peca($('#us-xerrada'), 'xerrada', 'post', { tema: 'roig', idioma: 'va', logo: 'peu' }, { src: './galeria/riso/colom-posat.png', ajust: 'contain' });
  await peca($('#us-convocatoria'), 'convocatoria', 'post', { tema: 'blanc', idioma: 'va', logo: 'capcalera' }, { src: './galeria/riso/coloms-neu.png', ajust: 'cover' });

  component($('#comp-titular'), 330, (f, area, t) => titularDestacat(f, area, t, 'Columna *llibertària*', { max: 150 }).dibuixa(area.y));
  component($('#comp-adhesiu'), 330, (f, area, t) => {
    const a = adhesiu(f, { ...area, x: area.x + area.w * 0.1, w: area.w * 0.8 }, t, { titol: '+ Sopar!', frase: 'Vine amb gana: el que menges finança la vaga' });
    return a.dibuixa(area.y + (area.h - a.h) / 2);
  });
  component($('#comp-caixes'), 330, (f, area, t) => {
    const c = graellaCaixes(f, area, t, [
      { hora: '17h', etiqueta: 'Trobada', lloc: 'Pl. Cronista Muntaner' },
      { hora: '18h', etiqueta: 'Manifestació', lloc: 'Pl. Maria Agustina' },
    ]);
    return c.dibuixa(area.y + (area.h - c.h) / 2);
  });
  component($('#comp-data'), 330, (f, area, t) => {
    const mida = midaData3d('11N', area.w * 0.6, area.h, { max: 220, k: 1 });
    return g({}, [data3d('11N', f.w / 2, 330 / 2, t, { mida, k: 1 }).svg]);
  });
  window.__guia = { llesta: true };
}

peces().catch((e) => {
  console.error(e);
  window.__guia = { llesta: true, error: e.message };
});
