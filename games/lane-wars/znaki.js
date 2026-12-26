// LANE WARS — znaki.js: ikone vmesnika v SVG (kovanec, izkušnje, zvok, pavza, krona elite) in ščit z znakom dobe; debela temna obroba kot pri likih.
import { INK } from './sprites.js';

const svg = (box, inside, name = '') => `<svg class="zn ${name}" viewBox="0 0 ${box}" aria-hidden="true">${inside}</svg>`;
const line = `stroke="${INK}" stroke-linejoin="round" stroke-linecap="round"`;

export const KOVANEC = svg('24 24', `<circle cx="12" cy="12" r="10" fill="#d9a441" ${line} stroke-width="2.4"/><path d="M5.6 12A6.4 6.4 0 0 1 12 5.6" fill="none" stroke="#f6dfa0" stroke-width="2" stroke-linecap="round"/><path d="M12 7.5l4.5 4.5-4.5 4.5L7.5 12z" fill="#7d5518"/>`, 'kovanec');
export const IZKUSNJE = svg('24 24', `<path d="M12 1.8l3 6.6 7.2.8-5.4 4.9 1.5 7.1-6.3-3.6-6.3 3.6 1.5-7.1L1.8 9.2 9 8.4z" fill="#a58ad0" ${line} stroke-width="2.2"/><path d="M8.7 10.3l2.1-.3 1-2.3" fill="none" stroke="#dccdf2" stroke-width="1.8" stroke-linecap="round"/>`, 'izkusnje');
export const KRONA = svg('24 18', `<path d="M3 15.5L1.8 4.5l5.7 4L12 1.8l4.5 6.7 5.7-4L21 15.5z" fill="#d8b56a" ${line} stroke-width="2.2"/>`, 'krona');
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
