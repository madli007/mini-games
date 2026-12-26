// LANE WARS — cloud.js: napredek online (shared/progress.js → game_saves, slot »napredek«); zdaj samo dnevni poskusi, faze 07 in 08 dodajo svoje.
import * as S from '../../shared/storage.js';
import { cloudSync } from '../../shared/progress.js';
import { checkTry, mergeTry, newTry } from './daily.js';

const prefix = (uid) => `lane-wars:daily:${uid || 'anon'}:`;
export const CLOUD_RULES = [{ name: 'daily:', prefix, re: /^\d{4}-\d{2}-\d{2}$/, check: checkTry, merge: mergeTry, cap: 40 }];

/** Dnevni poskusi enega igralca; store je zamenljiv zaradi testov. */
export function createTries(uid, store = S) {
  const key = (day) => prefix(uid) + day, get = (day) => checkTry(store.load(key(day), null)) || null;
  return {
    get,
    /** Začne partijo; vrne začetek poskusa, ki šteje, ali 0, če je današnji že porabljen (vadba). */
    begin(day, now = Date.now()) { if (get(day)) return 0; store.save(key(day), newTry(now)); return now; },
    /** Vpiše rezultat, samo če je ta partija še vedno poskus, ki šteje. */
    finish(day, at, score) { const t = get(day); if (!at || !t || t.done || t.at !== at) return false; store.save(key(day), checkTry({ at, done: true, score })); return true; },
  };
}
export const startCloud = (hub) => cloudSync(hub, { slot: 'napredek', rules: CLOUD_RULES });
