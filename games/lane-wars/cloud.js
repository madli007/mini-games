// LANE WARS — cloud.js: napredek online (shared/progress.js → game_saves, slot »napredek«); dnevni poskusi, kampanja in drevo znanja.
import * as S from '../../shared/storage.js';
import { cloudSync, merge } from '../../shared/progress.js';
import { checkTry, mergeTry, newTry } from './daily.js';
import { checkProgress, mergeProgress, record } from './campaign.js';
import { preveriDrevo } from './tech.js';

const prefix = (uid) => `lane-wars:daily:${uid || 'anon'}:`;
const campaignKey = (uid) => `lane-wars:kampanja:${uid || 'anon'}`;
const techKey = (uid) => `lane-wars:drevo:${uid || 'anon'}`;
export const CLOUD_RULES = [{ name: 'drevo', key: techKey, check: preveriDrevo, merge: merge.newer((z) => z.v.length) }, { name: 'kampanja', key: campaignKey, check: checkProgress, merge: mergeProgress }, { name: 'daily:', prefix, re: /^\d{4}-\d{2}-\d{2}$/, check: checkTry, merge: mergeTry, cap: 40 }];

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
/** Napredek kampanje enega igralca (zapis: campaign.js). */
export function createCampaign(uid, store = S) {
  const get = () => checkProgress(store.load(campaignKey(uid), null)) || {};
  return { get, /** Vpiše bitko in vrne nov napredek. */ record(id, mask, time, easy) { const p = record(get(), id, mask, time, easy); store.save(campaignKey(uid), p); return p; } };
}
/** Drevo znanja enega igralca: seznam izbranih vozlišč; vsaka sprememba (tudi ponastavitev) poveča rev, novejši zapis zmaga. */
export function createTech(uid, store = S) {
  const get = () => preveriDrevo(store.load(techKey(uid), null)) || { rev: 0, v: [] };
  return { get: () => get().v, set(v) { store.save(techKey(uid), { rev: get().rev + 1, v }); } };
}
export const startCloud = (hub, onRemote) => cloudSync(hub, { slot: 'napredek', rules: CLOUD_RULES, onRemote });
