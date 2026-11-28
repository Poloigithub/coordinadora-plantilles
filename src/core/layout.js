// Repartiment vertical dels blocs, equivalent a `justify-content: space-between`.
// Cada bloc: { h: alçada, dibuixa: (y) => svg }. Retorna l'SVG i l'espai sobrant.

export function reparteix(blocs, area, { buitMax = Infinity } = {}) {
  const bs = blocs.filter(Boolean);
  const total = bs.reduce((s, b) => s + b.h, 0);
  const sobrant = area.h - total;
  const avisos = [];
  if (sobrant < 0) avisos.push({ tipus: 'desborda', px: -sobrant });
  const buit = bs.length > 1 ? Math.min(buitMax, Math.max(0, sobrant) / (bs.length - 1)) : 0;
  let y = area.y;
  const svg = bs.map((b) => {
    const out = b.dibuixa(y);
    y += b.h + buit;
    return out;
  });
  return { svg: svg.join(''), buit, avisos };
}
