// Estat de l'editor en la URL (hash): tema, paper, B/N i la resta d'opcions.
// Un enllaç copiat reprodueix el mateix disseny. La foto no hi va (pesa massa).
import { PER_DEFECTE, TEMES } from '../tokens.js';

const CLAUS_TEMA = ['tema', 'paper', 'bn'];

export function llegixEstat(hash = location.hash) {
  const p = new URLSearchParams(hash.replace(/^#/, ''));
  const tema = TEMES.some((t) => t.id === p.get('tema')) ? p.get('tema') : PER_DEFECTE.tema;
  const paper = p.get('paper') === 'blanc' ? 'blanc' : 'crema';
  const bn = p.get('bn') === '1';
  const resta = Object.fromEntries([...p].filter(([k]) => !CLAUS_TEMA.includes(k)));
  return { tema, paper, bn, ...resta };
}

export function escriuEstat(estat) {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(estat)) {
    if (v === undefined || v === null || v === '') continue;
    if (k === 'bn') {
      if (v) p.set('bn', '1');
      continue;
    }
    if (k === 'paper' && estat.tema !== 'invertit') continue;
    p.set(k, typeof v === 'object' ? JSON.stringify(v) : String(v));
  }
  const nou = `#${p}`;
  if (nou !== location.hash) history.replaceState(null, '', nou);
  return nou;
}
