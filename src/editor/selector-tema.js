// Selector de tema: substitueix el selector de colors lliure. Tres temes + paper crema/blanc + B/N.
import { TEMES, tema } from '../tokens.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

/**
 * @param arrel     element on es munta
 * @param estat     { tema, paper, bn }
 * @param onCanvi   (nouEstat) => void
 */
export function muntaSelectorTema(arrel, estat, onCanvi, llengua = 'va') {
  const pinta = () => {
    arrel.innerHTML = `
      <fieldset class="temes">
        <legend>Tema</legend>
        ${TEMES.map((d) => {
          const t = tema({ tema: d.id, paper: estat.paper });
          return `<label class="tema" style="--g:${t.ground};--i:${t.ink};--b:${t.bandBg};--bf:${t.bandFg};--bars:${t.bars}">
            <input type="radio" name="tema" value="${d.id}" ${estat.tema === d.id ? 'checked' : ''}>
            <span class="mostra" aria-hidden="true"><span class="m-titol">Aa</span><span class="m-banda">Aa</span></span>
            <span class="nom">${esc(d.nom[llengua])}</span>
          </label>`;
        }).join('')}
      </fieldset>
      <div class="interruptors">
        <fieldset class="paper" ${estat.tema === 'invertit' ? '' : 'disabled hidden'}>
          <legend>Paper</legend>
          <label><input type="radio" name="paper" value="crema" ${estat.paper !== 'blanc' ? 'checked' : ''}> Crema</label>
          <label><input type="radio" name="paper" value="blanc" ${estat.paper === 'blanc' ? 'checked' : ''}> Blanc</label>
        </fieldset>
        <label class="bn"><input type="checkbox" name="bn" ${estat.bn ? 'checked' : ''}> Versió B/N per fotocopiar</label>
      </div>`;
  };
  pinta();
  arrel.addEventListener('change', (e) => {
    const { name, value, checked } = e.target;
    if (name === 'tema') estat = { ...estat, tema: value };
    else if (name === 'paper') estat = { ...estat, paper: value };
    else if (name === 'bn') estat = { ...estat, bn: checked };
    else return;
    pinta();
    arrel.querySelector(`input[name="${name}"]${name === 'bn' ? '' : `[value="${value}"]`}`)?.focus();
    onCanvi(estat);
  });
}
