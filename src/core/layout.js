// Repartiment vertical dels blocs.
// Cada bloc: { h, dibuixa(y, h) } i, opcionalment, `flex: { min, max }`: els blocs flexibles (una
// il·lustració, una foto) s'emporten l'espai que sobra; així no queden buits grans. El que reste
// després es reparteix entre els blocs com `justify-content: space-between`, amb un màxim per buit.

export function reparteix(blocs, area, { buitMin = 0, buitMax = Infinity } = {}) {
  const bs = blocs.filter(Boolean);
  const fixos = bs.filter((b) => !b.flex);
  const flexibles = bs.filter((b) => b.flex);
  const nBuits = Math.max(0, bs.length - 1);
  const ocupat = fixos.reduce((s, b) => s + b.h, 0) + flexibles.reduce((s, b) => s + b.flex.min, 0) + nBuits * buitMin;
  let sobrant = area.h - ocupat;
  const avisos = [];
  if (sobrant < -0.5) avisos.push({ tipus: 'desborda', px: -sobrant });
  sobrant = Math.max(0, sobrant);

  // primer, als flexibles (fins al seu màxim)
  const alt = new Map();
  let perFlex = flexibles.length ? sobrant / flexibles.length : 0;
  for (const b of flexibles) {
    const h = Math.min(b.flex.max ?? Infinity, b.flex.min + perFlex);
    alt.set(b, h);
    sobrant -= h - b.flex.min;
  }
  const buit = nBuits ? buitMin + Math.min(buitMax, sobrant / nBuits) : 0;
  // si els buits arriben al màxim i encara sobra, es queda baix del tot (davall de la signatura no: dalt)
  const resta = Math.max(0, sobrant - (buit - buitMin) * nBuits);

  let y = area.y + (nBuits ? 0 : resta / 2);
  const svg = bs.map((b) => {
    const h = alt.get(b) ?? b.h;
    const out = b.dibuixa(y, h);
    y += h + buit;
    return out;
  });
  return { svg: svg.join(''), buit, avisos, resta };
}
