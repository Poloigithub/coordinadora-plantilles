// Generador pseudoaleatori amb llavor (mulberry32) i soroll gaussià (Box-Muller).
// Mateixa llavor → mateix gra: la foto no «balla» entre la previsualització i l'exportació.

export function generador(llavor = 7) {
  let a = llavor >>> 0;
  const uniforme = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  let reserva = null;
  const normal = (sigma = 1) => {
    if (reserva !== null) {
      const r = reserva;
      reserva = null;
      return r * sigma;
    }
    let u = 0;
    while (u === 0) u = uniforme();
    const v = uniforme();
    const m = Math.sqrt(-2 * Math.log(u));
    reserva = m * Math.sin(2 * Math.PI * v);
    return m * Math.cos(2 * Math.PI * v) * sigma;
  };
  return { uniforme, normal };
}
