/* =====================================================================
   ARKANA — stanje zbirke na klientu (samo prikaz; vse vrednosti hrani strežnik, supabase/games/arkana.sql).
   col.online: zbirka je na voljo (prijava + Supabase). Offline: »Zbirka deluje samo s povezavo«, nič se ne ponareja.
   ===================================================================== */
import { ownedCounts, albumProgress, SET_CARDS } from './cards/packs.js';
import { withProfileNote } from '../../shared/role.js';

export const col = { online: false, loaded: false, st: {}, coll: [], err: null };

/** Odgovor RPC-ja → stanje (zbirka pride kot [[karta, različica, število], …]). */
export function applyState(r) {
  if (!r || typeof r !== 'object') return col;
  const { collection, ...rest } = r;
  col.st = { ...col.st, ...rest };
  if (Array.isArray(collection)) col.coll = collection.map(([card, finish, qty]) => ({ card, finish, qty }));
  return col;
}
export const parseColl = rows => (rows || []).map(([card, finish, qty]) => ({ card, finish, qty }));

/** Naloži stanje s strežnika. Vrne col; ob napaki col.online = false in col.err. */
export async function loadCollection(hub) {
  col.loaded = true;
  if (hub.offline || !hub.profile) { col.online = false; col.err = { code: 'online_only' }; return col; }
  try {
    applyState(await hub.arkana('state'));
    col.online = true;
    col.err = null;
  } catch (e) {
    console.warn('[arkana] zbirka', e.code || e.message);
    col.online = false;
    col.err = e;
  }
  return col;
}

export const owned = () => ownedCounts(col.coll);
export const progress = (set = 'zora') => albumProgress(col.coll, SET_CARDS[set]);
export const unopened = (set = 'zora') => (col.st.packs && col.st.packs[set]) | 0;
/** Neodprti paketki vseh kompletov. */
export const unopenedAll = () => Object.keys(SET_CARDS).reduce((a, s) => a + unopened(s), 0);
export const pity = (set = 'zora') => (col.st.pity && col.st.pity[set]) | 0;
/** Najboljša različica karte, ki jo imam (duh > ultimativna > osnovna), ali null. */
export function bestFinish(id, coll = col.coll) {
  const fs = coll.filter(r => r.card === id).map(r => r.finish);
  return fs.includes('duh') ? 'duh' : fs.includes('ultimativna') ? 'ultimativna' : fs.length ? 'osnovna' : null;
}

/** Sporočilo za kodo napake (slovensko). */
export function errText(e) {
  return {
    online_only: withProfileNote('Zbirka deluje samo s povezavo.'),
    not_enough_iskre: 'Premalo isker ✦.',
    not_enough_prah: 'Premalo prahu.',
    too_fast: 'Prehitro — počakaj trenutek.',
    daily_limit: 'Dosežena je dnevna meja paketkov (100).',
    not_owned: 'Te karte nimaš (ali ne toliko izvodov).',
    not_craftable: 'Super in ultra redkih kart ni mogoče izdelati.',
    craft_max: 'Te karte imaš že 3 izvode.',
    already_started: 'Začetni paket si že prevzel.',
    no_profile: 'Najprej izberi vzdevek.',
  }[e?.code] || e?.message || 'Napaka.';
}
