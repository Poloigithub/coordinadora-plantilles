// Càrrega de les fonts al navegador: opentype per a mesurar i FontFace per a dibuixar.
import opentype from 'opentype.js';
import { registraFonts } from './text.js';

export const PESOS = [600, 800, 900];
const base = () => new URL('fonts/', document.baseURI);

let promesa;
export function carregaFonts() {
  promesa ??= Promise.all(
    PESOS.map(async (pes) => {
      const resp = await fetch(new URL(`archivo-${pes}.ttf`, base()));
      if (!resp.ok) throw new Error(`No s'ha pogut carregar Archivo ${pes}`);
      const buf = await resp.arrayBuffer();
      const cara = new FontFace('Archivo', buf, { weight: String(pes) });
      await cara.load();
      document.fonts.add(cara);
      await document.fonts.load(`${pes} 1em Archivo`); // carrega també la cara CSS (woff2) del mateix pes
      return [pes, opentype.parse(buf), buf];
    }),
  ).then((llista) => {
    registraFonts(Object.fromEntries(llista.map(([p, f]) => [p, f])));
    return Object.fromEntries(llista.map(([p, , b]) => [p, b]));
  });
  return promesa;
}
