/* OPTIKOVA HIŠA — rooms/index.js: register sob, vrstni red kampanje in pravilo, katera soba je odprta. */
import trgovina from './trgovina.js';
import delavnica from './delavnica.js';
import otroska from './otroska.js';
import jedilnica from './jedilnica.js';
import temnica from './temnica.js';
import kurilnica from './kurilnica.js';
import klet from './klet.js';
import arhiv from './arhiv.js';
import trgovina74 from './trgovina74.js';
import vrt from './vrt.js';
import observatorij from './observatorij.js';
import soba12 from './soba12.js';
import preizkus from './preizkus.js';
import vzorec from './vzorec.js';
import { DAILY } from '../daily/index.js';

/** Vse sobe, ki obstajajo; vsako preverijo testi. Postavitev je v view/rooms/<id>.js, dnevnih sob (daily: true, niso v kampanji) v view/daily/<id>.js. */
export const ROOMS = Object.fromEntries([trgovina, delavnica, otroska, jedilnica, temnica, kurilnica, klet, arhiv, trgovina74, vrt, observatorij, soba12, preizkus, vzorec, ...DAILY].map(r => [r.id, r]));
/** Kampanja po vrsti; soba brez podatkov v ROOMS je na začetnem zaslonu »v pripravi«. */
export const CAMPAIGN = [{ id: 'trgovina', name: 'Trgovina' }, { id: 'delavnica', name: 'Delavnica' }, { id: 'otroska', name: 'Otroška soba' }, { id: 'jedilnica', name: 'Jedilnica' },
  { id: 'temnica', name: 'Temnica' }, { id: 'kurilnica', name: 'Kurilnica' }, { id: 'klet', name: 'Vinska klet' }, { id: 'arhiv', name: 'Arhiv stekel' },
  { id: 'trgovina74', name: 'Trgovina 1974' }, { id: 'vrt', name: 'Zimski vrt' }, { id: 'observatorij', name: 'Observatorij' }, { id: 'soba12', name: 'Soba, ki je ni' }];

/** Poglavja po štiri sobe; dnevne in preizkusne sobe niso v nobenem (0). */
export const CHAPTERS = ['Hiša', 'Klet', 'Leto 1974'];
export const chapterOf = id => Math.floor(CAMPAIGN.findIndex(r => r.id === id) / 4) + 1;

/** Soba je odprta, če je prva, že rešena ali je rešena prejšnja (rooms = rešene sobe iz napredka). */
export function unlocked(id, rooms = {}) {
  if (!ROOMS[id]) return false;
  if (ROOMS[id].daily) return !!rooms[CAMPAIGN[0].id];                                              // podstrešje se odpre po 1. sobi
  const i = CAMPAIGN.findIndex(r => r.id === id);
  return i <= 0 || !!rooms[id] || !!rooms[CAMPAIGN[i - 1].id];
}
/** Naslednja soba kampanje, če že obstaja. */
export const nextRoom = id => { const i = CAMPAIGN.findIndex(r => r.id === id); return (i >= 0 && ROOMS[CAMPAIGN[i + 1]?.id]?.id) || null; };

/** Seme premešane ali dnevne sobe: base, če so podatki dobro berljivi (room.fair), sicer prvo naslednje; vary in stalna semena ostanejo. */
export function fairSeed(room, base) {
  for (let i = 0; room.fair && i < 200; i++) { const seed = i ? `${base}-${i}` : base; if (room.fair(room.vary(seed))) return seed; }
  return base;
}
/** Samo stalno seme sobe šteje za kampanjo; vse drugo je premešana soba. */
export const isMixed = state => state.seed !== ROOMS[state.room].seed;
