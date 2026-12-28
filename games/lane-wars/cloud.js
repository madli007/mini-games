// LANE WARS — cloud.js: napredek online (shared/progress.js → game_saves, slot »napredek«); dnevni poskusi, kampanja, drevo znanja, liga tedna in vodič.
import * as S from '../../shared/storage.js';
import { cloudSync, merge } from '../../shared/progress.js';
import { checkTry, mergeTry, newTry } from './daily.js';
import { checkProgress, mergeProgress, record } from './campaign.js';
import { preveriDrevo } from './tech.js';
import { preveriTeden, zdruziTedna } from './liga.js';

const prefix = (uid) => `lane-wars:daily:${uid || 'anon'}:`;
const campaignKey = (uid) => `lane-wars:kampanja:${uid || 'anon'}`;
const techKey = (uid) => `lane-wars:drevo:${uid || 'anon'}`;
const ligaKey = (uid) => `lane-wars:liga:${uid || 'anon'}:`;
const vodicKey = (uid) => `lane-wars:vodic:${uid || 'anon'}`;
const preveriVodic = (z) => (z && (z.s === 'opravljen' || z.s === 'preskocen') ? { s: z.s } : null);
export const CLOUD_RULES = [{ name: 'vodic', key: vodicKey, check: preveriVodic, merge: (a, b) => (a.s === 'opravljen' ? a : b) }, { name: 'drevo', key: techKey, check: preveriDrevo, merge: merge.newer((z) => z.v.length) }, { name: 'kampanja', key: campaignKey, check: checkProgress, merge: mergeProgress }, { name: 'daily:', prefix, re: /^\d{4}-\d{2}-\d{2}$/, check: checkTry, merge: mergeTry, cap: 40 }, { name: 'liga:', prefix: ligaKey, re: /^\d{4}-W\d{2}$/, check: preveriTeden, merge: zdruziTedna, cap: 8 }];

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
/** Dvoboji lige enega igralca po tednih (»2026-W53«; zapis: liga.js). */
export function createLiga(uid, store = S) {
  const get = (teden) => preveriTeden(store.load(ligaKey(uid) + teden, null)) || [];
  return { get, /** Vpiše dvoboj; vrne nov seznam ali null, če je že vpisan ali je prvih 10 polnih. */ dodaj(teden, id, tocke, at = Date.now()) {
    const l = get(teden); if (l.some((x) => x[0] === id)) return null; const n = zdruziTedna(l, [[id, at, tocke]]); if (!n.some((x) => x[0] === id)) return null;
    store.save(ligaKey(uid) + teden, n); return n;
  } };
}
/** Vodič enega igralca: '' = še ni odločitve, 'preskocen' ali 'opravljen'; opravljenega preskok ne razveljavi. */
export function createVodicZapis(uid, store = S) {
  const get = () => preveriVodic(store.load(vodicKey(uid), null))?.s || '';
  return { get, set(s) { if (get() !== 'opravljen') store.save(vodicKey(uid), { s }); } };
}
export const startCloud = (hub, onRemote) => cloudSync(hub, { slot: 'napredek', rules: CLOUD_RULES, onRemote });
