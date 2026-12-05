/* =====================================================================
   LETALSKA PATRULJA — knjižnica valov (uporabljajo jo ročni nivoji in generator dnevnega nivoja).
   Val: { type, path, n (letal), gap (sličic med letali), dx (vodoravni zamik med letali), mode, diff (najnižja
   težavnost za dnevni generator), weight (pogostost v dnevnem), fire (pričakovani streli/s za oceno gostote) }.
   mode: 'path' (sledi poti), 'chase' (vstop, nato sledi igralcu), 'ship' (plava z morjem), 'kragulj' (mini šef).
   Vnos v časovnici nivoja: { t: sekunda, w: id vala, m: zrcaljeno, x: vodoravni zamik, k: označena formacija }.
   ===================================================================== */
import { entrySide } from './paths.js';

export const WAVES = {
  'ose-zavoj':     { type: 'osa', path: 'swoop', n: 5, gap: 14, mode: 'path', diff: 1, weight: 4 },
  'ose-pikiranje': { type: 'osa', path: 'dive', n: 5, gap: 12, mode: 'path', diff: 1, weight: 4 },
  'ose-krog':      { type: 'osa', path: 'loop', n: 5, gap: 14, mode: 'path', diff: 1, weight: 3 },
  'ose-kavelj':    { type: 'osa', path: 'hook', n: 5, gap: 12, mode: 'path', diff: 1, weight: 3 },
  'ose-cikcak':    { type: 'osa', path: 'zig', n: 4, gap: 16, mode: 'path', diff: 2, weight: 2 },
  'ose-par':       { type: 'osa', path: 'dive', n: 2, gap: 0, dx: 26, mode: 'path', diff: 1, weight: 2 },
  'ose-prelet':    { type: 'osa', path: 'cross', n: 5, gap: 14, mode: 'path', diff: 2, weight: 2 },
  'ose-nizko':     { type: 'osa', path: 'sideLow', n: 4, gap: 16, mode: 'path', diff: 4, weight: 2 },
  'srsen':         { type: 'srsen', path: 'enter', n: 1, gap: 0, mode: 'chase', diff: 1, weight: 3 },
  'srseni':        { type: 'srsen', path: 'enter', n: 2, gap: 30, dx: 50, mode: 'chase', diff: 2, weight: 3 },
  'galeb':         { type: 'galeb', path: 'back', n: 1, gap: 0, mode: 'path', diff: 2, weight: 2 },
  'galebi':        { type: 'galeb', path: 'back', n: 3, gap: 22, mode: 'path', diff: 4, weight: 2 },
  'cmrlj':         { type: 'cmrlj', path: 'bomber', n: 1, gap: 0, mode: 'path', diff: 3, weight: 2 },
  'cmrlj-zadaj':   { type: 'cmrlj', path: 'backSlow', n: 1, gap: 0, mode: 'path', diff: 4, weight: 1 },
  'topov':         { type: 'topovnjaca', path: null, n: 1, gap: 0, mode: 'ship', diff: 5, weight: 2 },
  'topova':        { type: 'topovnjaca', path: null, n: 2, gap: 0, dx: 64, mode: 'ship', diff: 5, weight: 1 },
  'kragulj':       { type: 'kragulj', path: null, n: 1, gap: 0, mode: 'kragulj', diff: 3, weight: 0 },
  // 2. del (nivoji 9–16)
  'ose-roj':       { type: 'osa', path: 'swoop', n: 7, gap: 11, mode: 'path', diff: 6, weight: 1 },
  'srseni-roj':    { type: 'srsen', path: 'enter', n: 3, gap: 24, dx: 36, mode: 'chase', diff: 6, weight: 1 },
  'albatros':      { type: 'albatros', path: 'glide', n: 1, gap: 0, mode: 'path', diff: 5, weight: 2 },
  'albatrosa':     { type: 'albatros', path: 'glide', n: 2, gap: 44, mode: 'path', diff: 8, weight: 0 },
  'reflektor':     { type: 'reflektor', path: null, n: 1, gap: 0, mode: 'ship', diff: 7, weight: 0 },
  'oklepnica':     { type: 'oklepnica', path: null, n: 1, gap: 0, mode: 'ship', diff: 5, weight: 1 },
  'baloni':        { type: 'balon', path: null, n: 2, gap: 0, dx: 56, mode: 'balloon', diff: 5, weight: 1 },
  'ploscad':       { type: 'ploscad', path: null, n: 1, gap: 0, mode: 'ship', diff: 7, weight: 0 },
  'jastreb':       { type: 'jastreb', path: 'loopBack', n: 1, gap: 0, mode: 'path', diff: 5, weight: 2 },
  'jastreba':      { type: 'jastreb', path: 'loopBack', n: 2, gap: 18, mode: 'path', diff: 7, weight: 1 },
};
export const WAVE_IDS = Object.keys(WAVES);

/** Od kod pride val: 'top' | 'left' | 'right' | 'back' (s strani in od zadaj = opozorilo). */
export function waveSide(id, mirror = false) {
  const w = WAVES[id];
  if (!w || !w.path) return 'top';
  return entrySide(w.path, mirror);
}
export const needsWarn = (id, mirror) => waveSide(id, mirror) !== 'top';

/** Ali je val primeren za označeno formacijo (5 letal iste vrste). */
export const markable = id => WAVES[id]?.type === 'osa' && WAVES[id].n === 5;

/** Preveri vnos časovnice (za teste in dnevni generator). */
export function validEntry(e) {
  return !!e && Number.isFinite(e.t) && e.t >= 0 && !!WAVES[e.w] && (!e.k || markable(e.w));
}
