// Textos fixos de les peces i de la interfície en valencià i castellà.
export const FIXOS = {
  va: { acarrec: 'a càrrec de', signatura: 'Coordinadora Llibertària de Castelló' },
  es: { acarrec: 'a cargo de', signatura: 'Coordinadora Llibertària de Castelló' },
};

export const fix = (llengua, clau) => FIXOS[llengua === 'es' ? 'es' : 'va'][clau];
