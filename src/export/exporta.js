// Exportació: PNG/JPG (SVG → canvas a la mida exacta), PDF vectorial (svg2pdf + jsPDF amb Archivo
// incrustada) i ZIP. Les llibreries de PDF i ZIP es carreguen només quan es fan servir.
import { FORMATS } from '../formats.js';
import { PESOS } from '../core/fonts.js';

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
  const css = await estilFonts();
  return svg
    .replace(/^<svg([^>]*?) width="[^"]*" height="[^"]*"/, `<svg$1 width="${w}" height="${h}"`)
    .replace(/(<svg[^>]*>)/, `$1<style>${css}</style>`);
}

/** SVG → PNG/JPG a la mida exacta. */
export async function svgAImatge(svg, { w, h, tipus = 'png', qualitat = 0.92 }) {
  const complet = await preparaSvg(svg, w, h);
  const url = URL.createObjectURL(new Blob([complet], { type: 'image/svg+xml' }));
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(img, 0, 0, w, h);
    const mime = tipus === 'jpg' ? 'image/jpeg' : 'image/png';
    return await new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('No s’ha pogut crear la imatge'))), mime, qualitat));
  } finally {
    URL.revokeObjectURL(url);
  }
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
      amagat.innerHTML = svg;
      await svg2pdf(amagat.firstElementChild, pdf, { x: 0, y: 0, width: wpt, height: hpt });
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
