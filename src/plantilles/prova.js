// Plantilla de prova: exercita tots els tokens del tema (fons, franges, tinta, banda, adhesiu, caixes 1 i 2)
// i, opcionalment, una zona de foto en riso. No és una de les plantilles finals (fase 1).
import { areaUtil } from '../formats.js';
import { fons, signatura, titular, banda, context } from '../components/base.js';
import { graellaCaixes, adhesiu } from '../components/caixes.js';
import { fotoRiso } from '../components/foto-riso.js';
import { reparteix } from '../core/layout.js';

const escala = (f) => f.w / 794;

export default {
  id: 'prova',
  nom: { va: 'Prova de render', es: 'Prueba de render' },
  exemple: {
    titular: 'Columna',
    banda: 'Llibertària',
    context: 'Fins a la manifestació',
    adhesiu: { titol: '+ Sopar!', frase: 'Vine amb gana: el que menges finança la vaga' },
    caixes: [
      { hora: '17h', etiqueta: 'Trobada de la columna', lloc: 'Plaça Cronista Muntaner' },
      { hora: '18h', etiqueta: 'Manifestació', lloc: 'Plaça Maria Agustina' },
    ],
  },
  render(dades, f, { colors: c, fotos = {} }) {
    const area = areaUtil(f);
    const k = escala(f);
    const blocs = [];
    const zonesFoto = [];
    blocs.push(context(f, area, c, dades.context, { max: 34 * k }));

    if (dades.foto) {
      // zona de foto: tot l'ample útil, alçada proporcional al format
      const h = Math.round(area.h * (f.h / f.w > 1.5 ? 0.42 : 0.34));
      const zona = { id: 'principal', x: area.x, w: area.w, h };
      zonesFoto.push(zona);
      blocs.push({ h, dibuixa: (y) => (zona.y = y) && fotoRiso({ ...zona, y }, fotos.principal, { id: 'foto-principal' }) });
    }

    const t = titular(f, area, c, [dades.titular], { max: (dades.foto ? 170 : 260) * k });
    const b = banda(f, area, c, dades.banda, { max: t.mida * 0.62 });
    const sep = t.mida * 0.12;
    blocs.push({ h: t.h + sep + b.h, cap: t.cap && b.cap, dibuixa: (y) => t.dibuixa(y) + b.dibuixa(y + t.h + sep) });

    if (dades.adhesiu && !dades.foto) blocs.push(adhesiu(f, area, c, dades.adhesiu));
    if (dades.caixes?.length) blocs.push(graellaCaixes(f, area, c, dades.caixes));
    blocs.push(signatura(f, area, c, { max: 22 * k }));

    const r = reparteix(blocs, area);
    const avisos = [...r.avisos, ...blocs.filter((x) => x.cap === false).map(() => ({ tipus: 'no-cap' }))];
    // la zona de foto rep la y en dibuixar-se; la completem per a qui haja de rasteritzar-la
    for (const z of zonesFoto) z.y ??= area.y;
    return { svg: fons(f, c) + r.svg, avisos, zonesFoto };
  },
};
