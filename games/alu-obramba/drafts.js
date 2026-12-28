/* =====================================================================
   ALU OBRAMBA — drafts.js: osnutki nivojev (slot »nivoji« v game_saves, lokalno predpomnilnik).
   Zapis { d: { ključ: { L, t, pf?: dokaz zmage + h: odtis, pub?: { id, h } } | { x: 1, t } } }; x = izbrisan (nagrobnik).
   Združevanje dveh naprav: po osnutku velja novejši t.
   ===================================================================== */
import * as S from '../../shared/storage.js';
import { cloudSync } from '../../shared/progress.js';
import { cleanLevel, levelHash } from './custom.js';
import { isProof } from './replay.js';

export const MAX_DRAFTS = 12;
const MAX = 55000;                                      // pod mejo game_saves (60.000 znakov)
export const draftsKey = uid => `alu-obramba:nivoji:${uid || 'anon'}`;
const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v);

export function cleanStore(s) {
  const all = Object.entries(isObj(s?.d) ? s.d : {}).filter(([k, v]) => /^[a-z0-9]{4,24}$/.test(k) && isObj(v) && Number.isFinite(v.t)).sort((a, b) => b[1].t - a[1].t);
  const live = all.filter(([, v]) => isObj(v.L)).slice(0, MAX_DRAFTS), gone = all.filter(([, v]) => v.x).slice(0, 30);
  const d = {};
  for (const [k, v] of live) d[k] = { L: cleanLevel(v.L), t: v.t, ...(isProof(v.pf) && typeof v.pf.of === 'string' ? { pf: v.pf } : {}), ...(typeof v.pub?.id === 'string' ? { pub: { id: v.pub.id, h: String(v.pub.h) } } : {}) };
  for (const [k, v] of gone) d[k] = { x: 1, t: v.t };
  return fit({ d });
}
/** Ko zmanjka prostora, najstarejši osnutki izgubijo dokaz zmage (nivo ostane). */
function fit(s) {
  const old = Object.values(s.d).filter(v => v.pf).sort((a, b) => a.t - b.t);
  while (old.length && JSON.stringify(s).length > MAX) delete old.shift().pf;
  return s;
}
export function mergeStore(a, b) {
  const d = { ...(a?.d || {}) };
  for (const [k, v] of Object.entries(b?.d || {})) if (!d[k] || v.t > d[k].t) d[k] = v;
  return cleanStore({ d });
}
export const startDrafts = hub => cloudSync(hub, { slot: 'nivoji', rules: [{ name: 'nivoji', key: draftsKey, check: v => (isObj(v) ? cleanStore(v) : undefined), merge: mergeStore }] });

/** Osnutki enega igralca nad shared/storage.js. */
export class Drafts {
  constructor(uid) { this.key = draftsKey(uid); }
  get store() { return cleanStore(S.load(this.key, null)); }
  list() { return Object.entries(this.store.d).filter(([, v]) => v.L).map(([key, v]) => ({ key, ...v })).sort((a, b) => b.t - a.t); }
  get(key) { return this.list().find(d => d.key === key) || null; }
  /** → 'ok' | 'polno' (največ MAX_DRAFTS) | 'preveliko' */
  put(key, { L, pf = null, pub = null }) {
    const s = this.store;
    if (!s.d[key]?.L && this.list().length >= MAX_DRAFTS) return 'polno';
    s.d[key] = { L: cleanLevel(L), t: Date.now(), ...(pf ? { pf } : {}), ...(pub ? { pub } : {}) };
    fit(s);
    if (JSON.stringify(s).length > MAX) return 'preveliko';
    S.save(this.key, s);
    return 'ok';
  }
  remove(key) { const s = this.store; s.d[key] = { x: 1, t: Date.now() }; S.save(this.key, s); }
  static newKey() { return (Date.now().toString(36) + Math.random().toString(36).slice(2, 7)).slice(0, 20); }
}
/** Dokaz velja, dokler se vsebina nivoja ne spremeni. */
export const provenBy = (L, pf) => !!pf && pf.of === levelHash(L);
