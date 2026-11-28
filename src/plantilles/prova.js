// Plantilla de prova de la fase 0: comprova fonts, franges, auto-fit i repartiment vertical.
import { areaUtil } from '../formats.js';
import { fons, signatura, titular, banda, context } from '../components/base.js';
import { reparteix } from '../core/layout.js';

const escala = (f) => f.w / 794; // els formats de xarxes creixen proporcionalment

export default {
  id: 'prova',
  nom: { va: 'Prova de render', es: 'Prueba de render' },
  exemple: {
    titular: 'Columna',
    banda: 'Llibertària',
    context: 'Fins a la manifestació',
  },
  render(dades, f, { colors: c }) {
    const area = areaUtil(f);
    const k = escala(f);
    const blocs = [
      context(f, area, c, dades.context, { max: 34 * k }),
      {
        ...(() => {
          const t = titular(f, area, c, [dades.titular], { max: 260 * k });
          const b = banda(f, area, c, dades.banda, { max: t.mida * 0.62 });
          const sep = t.mida * 0.12;
          return {
            h: t.h + sep + b.h,
            cap: t.cap && b.cap,
            dibuixa: (y) => t.dibuixa(y) + b.dibuixa(y + t.h + sep),
          };
        })(),
      },
      signatura(f, area, c, { max: 22 * k }),
    ];
    const r = reparteix(blocs, area);
    const avisos = [...r.avisos, ...blocs.filter((b) => b.cap === false).map(() => ({ tipus: 'no-cap' }))];
    return { svg: fons(f, c) + r.svg, avisos };
  },
};
