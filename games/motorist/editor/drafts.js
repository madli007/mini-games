/* =====================================================================
   MOTORIST — editor/drafts.js: osnutki lastnih prog (localStorage prek shared/storage.js) in rekordi lastnih prog.
   Osnutek: { key, T, updated, verified: { hash, time } | null, published: { id, hash } | null }
   ===================================================================== */
import * as S from '../../../shared/storage.js';
import { trackHash } from './model.js';

const KEY = 'motorist:editor:drafts';
export const MAX_DRAFTS = 30;

export function listDrafts() {
  const a = S.load(KEY, []);
  return (Array.isArray(a) ? a : []).filter(d => d?.key && Array.isArray(d.T?.terrain)).sort((x, y) => (y.updated || 0) - (x.updated || 0));
}
export const getDraft = key => listDrafts().find(d => d.key === key) || null;
export const newKey = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
/** Shrani osnutek. Vrne false, če je dosežena meja (nič se ne izbriše samo od sebe). */
export function saveDraft(d) {
  const list = listDrafts().filter(x => x.key !== d.key);
  if (list.length >= MAX_DRAFTS) return false;
  list.unshift({ ...d, updated: Date.now() });
  S.save(KEY, list);
  return true;
}
export const removeDraft = key => S.save(KEY, listDrafts().filter(x => x.key !== key));
export const isVerified = d => !!(d?.verified && d.verified.hash === trackHash(d.T));

export const currentKey = () => S.load('motorist:editor:current', null);
export const setCurrent = k => S.save('motorist:editor:current', k);
