/* =====================================================================
   ARKANA — napredek online (shared/progress.js → hub.writeSave, tabela game_saves)
   Sloti:  decki     arkana:decks:<uid>   (shranjeni decki iz peskovnika, do 20)
           napredek  arkana:stats:<uid>   (statistika treninga, števci)
                     arkana:wins:<uid>    (zmage po prednastavljenih deckih)
                     arkana:tut:<uid>     (opravljen vodič)
           uganke    arkana:uganke:<uid>  (uganka dneva: prvi poskusi zadnjih 60 dni, najdaljši niz)
           vecer     arkana:vecer:<uid>   (zgodovina turnirskih večerov, zadnjih 10)
           zgodbe    arkana:zgodbe:<uid>  (odklenjene zgodbe kart in števci odigranih kart)
   Lokalno ostanejo le nastavitve (zvok, hitrost) in tekoči dvoboj.
   Čiste funkcije (brez DOM): testi v tests/arkana.js.
   ===================================================================== */
import { merge as M, cloudSync } from '../../shared/progress.js';
import { CARD } from './cards/index.js';
import { PRESETS } from './decks/presets.js';
import { checkHistory, mergeHistory } from './vecer/logic.js';
import { checkPuzzleSave, mergePuzzleSave } from './puzzle/logic.js';
import { checkZgodbe, mergeZgodbe } from './cards/zgodbe-pravila.js';

export const MAX_DECKS = 20;
const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v);
const num = (v, max = 1e9) => (Number.isFinite(v) ? Math.max(0, Math.min(max, Math.floor(v))) : 0);

export const keys = {
  decks: u => `arkana:decks:${u}`,
  stats: u => `arkana:stats:${u}`,
  wins: u => `arkana:wins:${u}`,
  tut: u => `arkana:tut:${u}`,
  puzzle: u => `arkana:uganke:${u}`,
  duel: u => `arkana:duel:${u}`,
  evening: u => `arkana:vecer:${u}`,
  stories: u => `arkana:zgodbe:${u}`,
  last: u => `arkana:last:${u}`,
};

/** En shranjen deck: { id, name, cards: [id], t, own? } — own: »moj deck« iz zbirke (sicer peskovnik). */
export function checkDeck(d) {
  if (!isObj(d) || typeof d.id !== 'string' || !/^[a-z0-9-]{1,24}$/.test(d.id)) return null;
  const name = typeof d.name === 'string' ? d.name.trim().slice(0, 32) : '';
  const cards = Array.isArray(d.cards) ? d.cards.filter(id => typeof id === 'string' && CARD[id]).slice(0, 60) : [];
  return { id: d.id, name: name || 'Moj deck', cards, t: num(d.t, 4e12), ...(d.own === true ? { own: true } : {}), ...(d.gone ? { gone: true } : {}) };
}
export function checkDecks(v) {
  if (!Array.isArray(v)) return undefined;
  const out = [];
  const seen = new Set();
  for (const d of v) { const c = checkDeck(d); if (c && !seen.has(c.id)) { seen.add(c.id); out.push(c); } }
  return out.slice(0, MAX_DECKS * 2);
}
/** Decki z dveh naprav: po id novejši (t); izbrisani so nagrobniki { gone } in ostanejo, da se ne vrnejo. */
export function mergeDecks(a, b) {
  const map = new Map();
  for (const d of [...b, ...a]) {
    const o = map.get(d.id);
    if (!o || d.t > o.t) map.set(d.id, d);
  }
  const list = [...map.values()].sort((x, y) => x.t - y.t);
  const live = list.filter(d => !d.gone).slice(-MAX_DECKS);
  const gone = list.filter(d => d.gone).slice(-MAX_DECKS);
  return [...gone, ...live];
}

export const STAT_KEYS = ['duels', 'wins', 'losses', 'turns', 'dmg', 'maxLv', 'vajenec_d', 'vajenec_w', 'vesc_d', 'vesc_w', 'mojster_d', 'mojster_w', 'concede', 'online', 'onlineW'];
export function checkStats(v) {
  if (!isObj(v)) return undefined;
  const o = {};
  for (const k of STAT_KEYS) o[k] = num(v[k]);
  return o;
}
export function checkWins(v) {
  if (!isObj(v)) return undefined;
  const o = {};
  for (const p of PRESETS) if (v[p.id]) o[p.id] = num(v[p.id]);
  return o;
}

export const SLOTS = {
  decki: { rules: [{ name: 'decks', key: keys.decks, check: checkDecks, merge: mergeDecks }] },
  napredek: {
    rules: [
      { name: 'stats', key: keys.stats, check: checkStats, merge: M.maxBy },
      { name: 'wins', key: keys.wins, check: checkWins, merge: M.maxBy },
      { name: 'tut', key: keys.tut, check: v => (v === true ? true : undefined), merge: M.or },
    ],
  },
  uganke: { rules: [{ name: 'uganke', key: keys.puzzle, check: checkPuzzleSave, merge: mergePuzzleSave }] },
  vecer: { rules: [{ name: 'zgodovina', key: keys.evening, check: checkHistory, merge: mergeHistory }] },
  zgodbe: { rules: [{ name: 'zgodbe', key: keys.stories, check: checkZgodbe, merge: mergeZgodbe }] },
};

/** Vklopi sinhronizacijo (po hub.init). Razreši se, ko je prvi prenos končan (≤ ~4 s). */
export function startCloud(hub, onRemote) {
  return Promise.all(Object.entries(SLOTS).map(([slot, o]) => cloudSync(hub, { slot, ...o, onRemote }).ready));
}

/* ------------------------------------------------------------ koda decka (izvoz/uvoz) */
const b64e = s => (typeof btoa === 'function' ? btoa(unescape(encodeURIComponent(s))) : Buffer.from(s, 'utf8').toString('base64'));
const b64d = s => (typeof atob === 'function' ? decodeURIComponent(escape(atob(s))) : Buffer.from(s, 'base64').toString('utf8'));

/** Deck → koda (base64 JSON: { n: ime, c: { id: število } }). */
export function encodeDeck(name, cards) {
  const c = {};
  for (const id of cards) c[id] = (c[id] || 0) + 1;
  return 'AK1.' + b64e(JSON.stringify({ n: String(name || '').slice(0, 32), c }));
}
/** Koda → { name, cards } ali null (neveljavna). */
export function decodeDeck(code) {
  try {
    const s = String(code || '').trim();
    if (!s.startsWith('AK1.') || s.length > 4000) return null;
    const o = JSON.parse(b64d(s.slice(4)));
    if (!isObj(o) || !isObj(o.c)) return null;
    const cards = [];
    for (const [id, n] of Object.entries(o.c)) {
      if (!CARD[id]) continue;
      for (let i = 0; i < Math.min(3, num(n)); i++) cards.push(id);
    }
    return { name: typeof o.n === 'string' ? o.n.slice(0, 32) : 'Uvožen deck', cards: cards.slice(0, 40) };
  } catch { return null; }
}
