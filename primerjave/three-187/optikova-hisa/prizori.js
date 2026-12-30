/* Optikova hiša: sobe takoj po vstopu, z različnimi lečami (tipke 1–4: toplota, UV, rentgen, preteklost). */
import { sestavi, po } from '../igra.js';
const VSE = Object.fromEntries(['trgovina', 'delavnica', 'otroska', 'jedilnica', 'temnica', 'kurilnica', 'klet', 'arhiv', 'trgovina74', 'vrt', 'observatorij'].map(id => [id, { stars: 3, hints: 0, ms: 60000 }]));
const tipka = n => w => ({ click: () => w.dispatchEvent(new w.KeyboardEvent('keydown', { code: 'Digit' + n, key: String(n) })) });
const soba = (id, ime, s, leca = 0, o = {}) => ({ id, ime, q: 'seme=slika', ls: { 'optikova-hisa:napredek:*': { v: 1, rooms: VSE, mixed: {}, shards: [], ends: [] } },
  klik: [w => w.document.querySelector(`[data-room="${s}"]:not([disabled])`), ...(s === 'soba12' ? [] : [w => w.document.querySelector('.mg-modal-back') ? [...w.document.querySelectorAll('.mg-modal-back button')].find(b => /znova/i.test(b.textContent)) : !w.document.querySelector('#play').hidden && { click() {} }])],
  je: w => !w.document.querySelector('#play').hidden && w.__optik()?.room, cas: (cakaj => w => { if (!cakaj.has(w)) cakaj.set(w, { k: 0 }); const c = cakaj.get(w); if (++c.k === 420 && leca) tipka(leca)(w).click(); return c.k > 560; })(new WeakMap()),
  opis: w => w.__optik().room.id, podpis: `Soba ${s}, leča ${leca || 'oko'}`, ...o });
export const { PRIZORI, url, pripravljen, postavi } = sestavi('optikova-hisa', [
  soba('trgovina', 'Trgovina, prosto oko', 'trgovina'), soba('vrt', 'Zimski vrt', 'vrt'), soba('observatorij', 'Observatorij', 'observatorij'),
  soba('toplota', 'Soba 12, toplota', 'soba12', 1), soba('uv', 'Soba 12, UV', 'soba12', 2), soba('rentgen', 'Soba 12, rentgen', 'soba12', 3), soba('preteklost', 'Soba 12, preteklost', 'soba12', 4),
  soba('telefon', 'Klet na telefonu', 'klet', 0, { w: 375, h: 812, ratio: 2 }),
]);
