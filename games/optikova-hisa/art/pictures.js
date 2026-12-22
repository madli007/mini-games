/* OPTIKOVA HIŠA — pictures.js: slike poglavij in konca v oknih; brez slike ali ob napaki nalaganja ostane okno brez nje.
   Slika konca se naloži šele, ko igralec konec vidi; ime datoteke ga ne izda. */
import { HOUSE_ART } from './img/index.js';

const ENDS = { prekini: 'zadnja-1', nadaljuj: 'zadnja-2', odpri: 'zadnja-3' };
const url = id => (Object.hasOwn(HOUSE_ART, id) ? new URL(`./img/${HOUSE_ART[id].f}?v=${HOUSE_ART[id].v}`, import.meta.url).href : '');
/** <img> ali ''; slika je okras, zato je za bralnik zaslona ni. */
const html = src => (src ? `<img class="oh-pic" src="${src}" alt="" width="960" height="540" onerror="this.remove()">` : '');
export const chapterPic = n => html(url(`poglavje-${n}`));
export const endPic = id => html(url(ENDS[id] || ''));
export const endIds = () => Object.keys(ENDS);
