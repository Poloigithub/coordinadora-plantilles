// Exportació: PNG/JPG (SVG → canvas a la mida exacta), PDF vectorial (svg2pdf + jsPDF amb Archivo
// incrustada) i ZIP. Les llibreries de PDF i ZIP es carreguen només quan es fan servir.
import { FORMATS } from '../formats.js';
import { PESOS } from '../core/fonts.js';
import { camiText, fontsCarregades } from '../core/text.js';

// Límit de canvas dels iPhone/iPad (16,7 Mpx). L'A3 a 300 ppp (17,4 Mpx) no hi cap.
export const MAX_PIXELS = 16_777_216;
const esIOS = () => /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

const base = () => new URL('fonts/', document.baseURI);
const cache = {};
async function bytesFont(pes, ext) {
  const clau = `${pes}.${ext}`;
  cache[clau] ??= fetch(new URL(`archivo-${pes}.${ext}`, base())).then((r) => r.arrayBuffer());
  return cache[clau];
}
function aBase64(buf) {
  const b = new Uint8Array(buf);
  let s = '';
  for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000));
  return btoa(s);
}

/** @font-face amb les fonts en base64, per a incrustar-les dins de l'SVG exportat. */
let cssFonts;
export async function estilFonts() {
  cssFonts ??= Promise.all(
    PESOS.map(async (p) => `@font-face{font-family:Archivo;font-weight:${p};src:url(data:font/woff2;base64,${aBase64(await bytesFont(p, 'woff2'))}) format('woff2')}`),
  ).then((v) => v.join(''));
  return cssFonts;
}

/** Mida en píxels de l'exportació d'imatge (amb el límit del mòbil). */
export function midaImatge(formatId) {
  let [w, h] = FORMATS[formatId].exporta.png;
  let limitat = false;
  if (esIOS() && w * h > MAX_PIXELS) {
    const k = Math.sqrt(MAX_PIXELS / (w * h)) * 0.98;
    w = Math.floor(w * k);
    h = Math.floor(h * k);
    limitat = true;
  }
  return { w, h, limitat };
}

/** Posa la mida de sortida (width/height) a un SVG ja dibuixat i hi incrusta les fonts. */
async function preparaSvg(svg, w, h) {
  const css = svg.includes('<text') ? await estilFonts() : '';
  return svg.replace(/^(?:<\?xml[^>]*>\s*)?<svg\b([^>]*)>/, (_, at) => {
    const a = at.replace(/\s(width|height)="[^"]*"/g, '');
    return `<svg${a} width="${w}" height="${h}">${css ? `<style>${css}</style>` : ''}`;
  });
}

/**
 * Separa les capes de foto (`<g data-foto>` amb un `<image href="data:…">`) de la resta del dibuix.
 * Safari no sap carregar data URL tan grans dins d'un SVG fet imatge ni dins de svg2pdf, així que
 * pintem cada foto a banda: { trossos: [svg abans, svg després…], fotos: [{ x, y, w, h, href }] }.
 * Les capes de foto sempre van al nivell de dalt de l'SVG (sense transformacions pare).
 */
export function separaFotos(svg) {
  if (!svg.includes('data-foto')) return { trossos: [svg], fotos: [] };
  const doc = new DOMParser().parseFromString(svg, 'image/svg+xml');
  const arrel = doc.documentElement;
  const grups = [...arrel.querySelectorAll('g[data-foto]')];
  const [vx, vy] = (arrel.getAttribute('viewBox') || '0 0').split(/[\s,]+/).map(Number);
  const fotos = [];
  for (const gr of grups) {
    const im = gr.querySelector('image');
    const href = im?.getAttribute('href') || im?.getAttribute('xlink:href');
    if (!href) continue;
    const n = (a) => Number(im.getAttribute(a) || 0);
    fotos.push({ grup: gr, x: n('x') - vx, y: n('y') - vy, w: n('width'), h: n('height'), href });
  }
  if (!fotos.length) return { trossos: [svg], fotos: [] };
  // cada element del nivell de dalt (que no siga <defs>/<style>) va al tros que li toca segons l'ordre
  const fills = [...arrel.children];
  const tros = (i) => {
    const c = arrel.cloneNode(false);
    let k = 0;
    for (const f of fills) {
      if (fotos[k]?.grup === f) {
        k++;
        continue;
      }
      if (k === i || ['defs', 'style', 'title', 'desc'].includes(f.localName)) c.append(f.cloneNode(true));
    }
    return new XMLSerializer().serializeToString(c);
  };
  // si alguna foto no és fill directe, no ens arrisquem: deixem l'SVG sencer
  if (fotos.some((f) => f.grup.parentNode !== arrel)) return { trossos: [svg], fotos: [] };
  const trossos = fotos.map((_, i) => tros(i)).concat(tros(fotos.length));
  return { trossos, fotos: fotos.map(({ grup, ...f }) => f) };
}

/** Bytes d'una data URL (base64) sense passar-la per cap càrrega de recurs. */
function bytesDataUrl(href) {
  const m = /^data:([^;,]+)(;base64)?,(.*)$/s.exec(href);
  if (!m) return null;
  const bin = m[2] ? atob(m[3]) : decodeURIComponent(m[3]);
  const b = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) b[i] = bin.charCodeAt(i);
  return { tipus: m[1], bytes: b };
}

async function carregaImatge(url) {
  const img = new Image();
  img.src = url;
  await img.decode();
  return img;
}

/** Una imatge (data URL o URL) → <img> carregada, passant per un blob perquè Safari no s'ofegue. */
async function imatgeDe(href) {
  const d = bytesDataUrl(href);
  if (!d) return carregaImatge(href);
  const url = URL.createObjectURL(new Blob([d.bytes], { type: d.tipus }));
  try {
    return await carregaImatge(url);
  } finally {
    URL.revokeObjectURL(url);
  }
}

const desescapa = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&apos;/g, "'").replace(/&amp;/g, '&');
const FORA = new Set(['x', 'y', 'font-family', 'font-weight', 'font-size', 'letter-spacing', 'text-anchor', 'textLength', 'lengthAdjust', 'data-ample']);

/**
 * Converteix els <text> a traçats (per a PNG/JPG). Safari pinta l'SVG-imatge abans d'haver
 * carregat les fonts incrustades i el text eixia invisible; amb traçats no hi ha res a carregar.
 */
export function textATracats(svg) {
  if (!fontsCarregades()) return svg;
  return svg.replace(/<text\b([^>]*)>([^<]*)<\/text>/g, (tot, at, contingut) => {
    const a = {};
    for (const m of at.matchAll(/([\w:-]+)="([^"]*)"/g)) a[m[1]] = m[2];
    try {
      const d = camiText(desescapa(contingut), {
        x: +a.x || 0,
        y: +a.y || 0,
        pes: +a['font-weight'] || 900,
        mida: +a['font-size'] || 16,
        espaiatPx: +a['letter-spacing'] || 0,
        ancora: a['text-anchor'] || 'start',
      });
      const resta = Object.entries(a).filter(([k]) => !FORA.has(k)).map(([k, v]) => ` ${k}="${v}"`).join('');
      return `<path${resta} d="${d}"/>`;
    } catch {
      return tot;
    }
  });
}

/** SVG (sense fotos) → <img> carregada a la mida w×h, amb les fonts incrustades. */
async function svgAImg(svg, w, h) {
  const url = URL.createObjectURL(new Blob([await preparaSvg(svg, w, h)], { type: 'image/svg+xml' }));
  try {
    return await carregaImatge(url);
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** SVG → PNG/JPG a la mida exacta. Les fotos es pinten a banda, entre els trossos de l'SVG. */
export async function svgAImatge(svg, { w, h, tipus = 'png', qualitat = 0.92 }) {
  const { trossos, fotos } = separaFotos(textATracats(svg));
  const vista = Number((/viewBox="[^"]*?\s([\d.]+)\s[\d.]+"/.exec(svg) || [])[1]) || w;
  const k = w / vista;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, w, h);
  for (const [i, t] of trossos.entries()) {
    ctx.drawImage(await svgAImg(t, w, h), 0, 0, w, h);
    const f = fotos[i];
    if (f) ctx.drawImage(await imatgeDe(f.href), f.x * k, f.y * k, f.w * k, f.h * k);
  }
  const mime = tipus === 'jpg' ? 'image/jpeg' : 'image/png';
  return await new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('No s’ha pogut crear la imatge'))), mime, qualitat));
}

/** Crea un document PDF amb Archivo registrada en els tres pesos. */
async function nouPdf(wpt, hpt) {
  const [{ jsPDF }] = await Promise.all([import('jspdf'), import('svg2pdf.js')]);
  const pdf = new jsPDF({ unit: 'pt', format: [wpt, hpt], orientation: hpt >= wpt ? 'portrait' : 'landscape', compress: true });
  for (const p of PESOS) {
    const nom = `archivo-${p}.ttf`;
    pdf.addFileToVFS(nom, aBase64(await bytesFont(p, 'ttf')));
    // svg2pdf demana la font com a «<pes>normal» (p. ex. «900normal»)
    pdf.addFont(nom, 'Archivo', `${p}normal`);
  }
  return pdf;
}

/** Mida de pàgina en punts: mm reals per als impresos; 1 px = 0,75 pt per a xarxes. */
function midaPagina(formatId) {
  const f = FORMATS[formatId];
  if (f.exporta.pdf) return f.exporta.pdf.mm.map((mm) => (mm * 72) / 25.4);
  return [f.w * 0.75, f.h * 0.75];
}

/**
 * Prepara un SVG per a svg2pdf: jsPDF no fa kerning ni entén letter-spacing, així que fixem
 * l'amplada de cada text amb `textLength` (la que hem mesurat nosaltres) i reparteix l'espai.
 */
export function perAPdf(svg) {
  return svg.replace(/<text\b([^>]*)>/g, (tot, at) => {
    const m = / data-ample="([\d.]+)"/.exec(at);
    if (!m) return tot;
    return `<text${at.replace(/ letter-spacing="[^"]*"/, '')} textLength="${m[1]}" lengthAdjust="spacing">`;
  });
}

/** Una o diverses peces (una per pàgina) → PDF vectorial amb les fonts incrustades. */
export async function svgsAPdf(svgs, formatId) {
  const [wpt, hpt] = midaPagina(formatId);
  const pdf = await nouPdf(wpt, hpt);
  const { svg2pdf } = await import('svg2pdf.js');
  const amagat = document.createElement('div');
  amagat.style.cssText = 'position:fixed;left:-99999px;top:0;width:0;height:0;overflow:hidden';
  document.body.append(amagat);
  try {
    for (const [i, svg] of svgs.entries()) {
      if (i) pdf.addPage([wpt, hpt], hpt >= wpt ? 'portrait' : 'landscape');
      const { trossos, fotos } = separaFotos(perAPdf(svg));
      const vista = Number((/viewBox="[^"]*?\s([\d.]+)\s[\d.]+"/.exec(svg) || [])[1]) || wpt;
      const k = wpt / vista;
      for (const [j, t] of trossos.entries()) {
        amagat.innerHTML = t;
        await svg2pdf(amagat.firstElementChild, pdf, { x: 0, y: 0, width: wpt, height: hpt });
        const f = fotos[j];
        if (!f) continue;
        const d = bytesDataUrl(f.href);
        const format = /jpe?g/.test(d?.tipus ?? '') ? 'JPEG' : 'PNG';
        pdf.addImage(d ? d.bytes : f.href, format, f.x * k, f.y * k, f.w * k, f.h * k, undefined, 'FAST');
      }
    }
  } finally {
    amagat.remove();
  }
  return pdf.output('blob');
}

export async function zip(fitxers) {
  const { default: JSZip } = await import('jszip');
  const z = new JSZip();
  for (const { nom, blob } of fitxers) z.file(nom, blob);
  return z.generateAsync({ type: 'blob' });
}

export function nomFitxer(plantilla, formatId, ext, { idioma, data = new Date() } = {}) {
  const dia = data.toISOString().slice(0, 10);
  return `coordinadora-${plantilla}-${formatId}-${dia}${idioma === 'es' ? '-es' : ''}.${ext}`;
}

export function descarrega(blob, nom) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = nom;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}
