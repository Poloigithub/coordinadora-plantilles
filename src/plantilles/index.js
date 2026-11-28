// Registre de plantilles de l'editor, en l'ordre en què es mostren.
import xerrada from './xerrada.js';
import mobilitzacio from './mobilitzacio.js';
import convocatoria from './convocatoria.js';
import comunicat from './comunicat.js';
import cita from './cita.js';
import dada from './dada.js';

export const PLANTILLES = { xerrada, mobilitzacio, convocatoria, comunicat, cita, dada };
export const ORDRE_PLANTILLES = ['xerrada', 'mobilitzacio', 'convocatoria', 'comunicat', 'cita', 'dada'];
