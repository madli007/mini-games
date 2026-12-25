/* ALUMINIJADA — editor/delavec.js: Web Worker za naloge urejevalnika (naloge.js), da risanje ne zastane. */
import { createIzvajalec } from './naloge.js';

const izvajalec = createIzvajalec(m => postMessage(m), 60);
onmessage = ({ data }) => { if (data.preklici) izvajalec.preklici(data.id); else izvajalec.zacni(data.id, data.kaj, data.vhod); };
