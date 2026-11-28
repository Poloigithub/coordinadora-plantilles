// Anàlisi del render al navegador: proporció de superfície d'un color (p. ex. el roig en el tema Blanc).

/** Rasteritza l'SVG a baixa resolució i compta els píxels que són d'eixe color. */
export async function proporcioColor(svg, hex, { ample = 240, tolerancia = 24 } = {}) {
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const h = Math.round((img.naturalHeight / img.naturalWidth) * ample) || ample;
    const c = document.createElement('canvas');
    c.width = ample;
    c.height = h;
    const ctx = c.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(img, 0, 0, ample, h);
    const d = ctx.getImageData(0, 0, ample, h).data;
    const n = parseInt(hex.slice(1), 16);
    const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    let compte = 0;
    for (let i = 0; i < d.length; i += 4) {
      if (Math.abs(d[i] - r) <= tolerancia && Math.abs(d[i + 1] - g) <= tolerancia && Math.abs(d[i + 2] - b) <= tolerancia) compte++;
    }
    return compte / (ample * h);
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Avisos que depenen del resultat dibuixat (asíncrons). */
export async function avisosDeRender(r) {
  const avisos = [];
  if (r.tema.limitRoig) {
    const p = await proporcioColor(r.svg, '#E63A2E');
    if (p > r.tema.limitRoig) avisos.push({ tipus: 'massa-roig', proporcio: p, limit: r.tema.limitRoig });
  }
  return avisos;
}
