// LANE WARS — znaki.js: ikone vmesnika v SVG (kovanec, izkušnje, zvok, pavza, krona elite) in ščit z znakom dobe; debela temna obroba kot pri likih.
import { INK } from './sprites.js';
import { FACTIONS } from './factions.js';

const svg = (box, inside, name = '') => `<svg class="zn ${name}" viewBox="0 0 ${box}" aria-hidden="true">${inside}</svg>`;
const line = `stroke="${INK}" stroke-linejoin="round" stroke-linecap="round"`;

export const KOVANEC = svg('24 24', `<circle cx="12" cy="12" r="10" fill="#d9a441" ${line} stroke-width="2.4"/><path d="M5.6 12A6.4 6.4 0 0 1 12 5.6" fill="none" stroke="#f6dfa0" stroke-width="2" stroke-linecap="round"/><path d="M12 7.5l4.5 4.5-4.5 4.5L7.5 12z" fill="#7d5518"/>`, 'kovanec');
export const IZKUSNJE = svg('24 24', `<path d="M12 1.8l3 6.6 7.2.8-5.4 4.9 1.5 7.1-6.3-3.6-6.3 3.6 1.5-7.1L1.8 9.2 9 8.4z" fill="#a58ad0" ${line} stroke-width="2.2"/><path d="M8.7 10.3l2.1-.3 1-2.3" fill="none" stroke="#dccdf2" stroke-width="1.8" stroke-linecap="round"/>`, 'izkusnje');
export const KRONA = svg('24 18', `<path d="M3 15.5L1.8 4.5l5.7 4L12 1.8l4.5 6.7 5.7-4L21 15.5z" fill="#d8b56a" ${line} stroke-width="2.2"/>`, 'krona');
/** Znak ljudstva v njegovi barvi. */
export const znakLjudstva = (id) => `<svg class="zn lj" viewBox="-2 -2 24 24" aria-hidden="true"><path d="${FACTIONS[id].znak}" fill="none" ${line} stroke-width="4"/><path d="${FACTIONS[id].znak}" fill="${FACTIONS[id].color}"/></svg>`;
export const ZVEZDA = svg('24 24', `<path d="M12 1.8l3 6.6 7.2.8-5.4 4.9 1.5 7.1-6.3-3.6-6.3 3.6 1.5-7.1L1.8 9.2 9 8.4z" fill="currentColor" ${line} stroke-width="2.2"/>`, 'zvezda');
export const PAVZA = svg('24 24', '<path d="M6 4.5h4.2v15H6zM13.8 4.5H18v15h-4.2z" fill="currentColor"/>');
export const NAPREJ = svg('24 24', '<path d="M7.5 4l12.5 8-12.5 8z" fill="currentColor" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>');
export const zvok = (on) => svg('24 24', `<path d="M3 9h4l5.5-4.5v15L7 15H3z" fill="currentColor" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><path d="${on ? 'M15.7 9a4.5 4.5 0 0 1 0 6M18.3 6.3a8.3 8.3 0 0 1 0 11.4' : 'M16 9.5l5 5M21 9.5l-5 5'}" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"/>`);

/** Znak dobe: kamnita sekira, utrdba, bomba, zvezda, planet. */
const DOBE = [
  '<path d="M8 31L22 13" stroke-width="4" stroke="#fff" stroke-linecap="round"/><path d="M15 11c4-5 10-5 14-1-1 3-1 6 0 9-5 1-10-1-14-8z" fill="#fff"/>',
  '<path d="M10 30V13h4v3h3v-3h6v3h3v-3h4v17h-7v-6a3 3 0 0 0-6 0v6z" fill="#fff"/>',
  '<circle cx="18" cy="24" r="8" fill="#fff"/><path d="M23 17l3-4c2-2 4-1 5 1" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/>',
  '<path d="M20 11l2.9 6.2 6.8.8-5 4.6 1.3 6.7-6-3.3-6 3.3 1.3-6.7-5-4.6 6.8-.8z" fill="#fff"/>',
  '<circle cx="20" cy="21" r="6.5" fill="#fff"/><path d="M10 26c-3 4 6 2 13-3s10-10 6-9" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/>',
];
export const scit = (era, side) => svg('40 44', `<path d="M4 5c6 1 11 0 16-3 5 3 10 4 16 3v17c0 9-7 15-16 20C11 37 4 31 4 22z" fill="${['#3f86c4', '#b5372a'][side]}" ${line} stroke-width="3.6"/><path d="M4 5c6 1 11 0 16-3 5 3 10 4 16 3v17c0 9-7 15-16 20C11 37 4 31 4 22z" fill="none" stroke="#c9ab6c" stroke-width="1.4"/><path d="M7.5 9c5 .5 9-.5 12.5-2.5" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="2" stroke-linecap="round"/>${DOBE[era]}`, 'scit');
export const znakDobe = (era) => `<svg class="zn doba" viewBox="6 8 28 26" aria-hidden="true">${DOBE[era]}</svg>`;

const crta = 'fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"';
export const KLJUCAVNICA = svg('24 24', `<path d="M5 11h14v10H5z" fill="currentColor"/><path d="M8 11V8a4 4 0 0 1 8 0v3" ${crta} stroke-width="2.4"/>`);
export const STOLP = svg('24 24', `<path d="M4 21V9h2.5v2h2V9H12v2h2V9h2.5v12h-4v-4.5h-4V21z" fill="currentColor" transform="translate(-1 0)"/><path d="M19 2.5v7M15.5 6h7" ${crta} stroke-width="2.4"/>`);
export const KLADIVO = svg('24 24', `<path d="M4 3.5h13l3.5 2.5v3.5H4z" fill="currentColor"/><path d="M11 11v10" ${crta} stroke-width="3.4"/>`);
export const KRAMP = svg('24 24', `<path d="M3 9C7 3 17 3 21 9c-5-2.5-13-2.5-18 0z" fill="currentColor"/><path d="M12 7v14" ${crta} stroke-width="3"/>`);
export const ZAPRI = svg('24 24', `<path d="M6 6l12 12M18 6L6 18" ${crta} stroke-width="2.6"/>`);
export const KLJUKICA = svg('24 24', `<path d="M4 13l5.5 5.5L20 6.5" ${crta} stroke-width="3.4"/>`);
export const BAZA = svg('24 24', '<path d="M3 21V7h3.5v2.5H10V7h4v2.5h3.5V7H21v14h-6v-4a3 3 0 0 0-6 0v4z" fill="currentColor"/>');
export const URA = svg('24 24', `<circle cx="12" cy="12" r="9" ${crta} stroke-width="2.6"/><path d="M12 7v5l3.5 2.5" ${crta} stroke-width="2.6"/>`);
/** Znaki posebnih napadov: mamut, kaplja olja, topovske krogle, eksplozija, žarek. */
export const POSEBNI = {
  creda: svg('24 24', `<path d="M2 20v-7c0-4 3-7 7-7h4c1-2 3-3 5-2 3 1 4 4 4 7v5h-2.5v-4H18v2c-1 1-2 1.5-3 1.5V20h-3v-4H8v4z" fill="currentColor"/><path d="M17 14c0 4 2 5 4.5 4.5" ${crta} stroke-width="1.7"/>`),
  olje: svg('24 24', '<path d="M12 2c4.5 5 6.5 8.5 6.5 12.5a6.5 6.5 0 0 1-13 0C5.5 10.5 7.5 7 12 2z" fill="currentColor"/>'),
  salva: svg('24 24', `<circle cx="17.5" cy="6.5" r="4" fill="currentColor"/><circle cx="9" cy="12.5" r="3.5" fill="currentColor"/><circle cx="17.5" cy="18.5" r="3.5" fill="currentColor"/><path d="M2 6.5h8M2 12.5h1M3 18.5h8" ${crta} stroke-width="2"/>`),
  topnistvo: svg('24 24', '<path d="M12 1l2.3 5.7L20 4l-2.7 5.7L23 12l-5.7 2.3L20 20l-5.7-2.7L12 23l-2.3-5.7L4 20l2.7-5.7L1 12l5.7-2.3L4 4l5.7 2.7z" fill="currentColor"/>'),
  zarek: svg('24 24', `<path d="M8 2h8v3.5H8zM10.5 7h3l3.5 11H7z" fill="currentColor"/><path d="M3 3.7h3M18 3.7h3M4 21.5h16" ${crta} stroke-width="2"/>`),
};
