/* =====================================================================
   LETALSKA PATRULJA — generator dnevnega nivoja: seme hub.dailySeed() → nivo (~90 s) iz knjižnice valov.
   Vsi imajo enak nivo. Ozadje in šef (Kragulj ali Velikan na nižji težavnosti) iz semena.
   Upošteva poštenost: valovi s strani/od zadaj imajo opozorilo (sim), gostoto strelov omeji sim (capFor).
   ===================================================================== */
import { rng as makeRng } from '../../shared/util.js';
import { WAVES, markable } from './waves.js';
import { DAILY } from './balance.js';

const THEMES = ['zaliv', 'laguna', 'otoki', 'meglica', 'greben', 'nevihta', 'vulkan'];
/** Od tega dne (2. del) generator uporablja tudi nove valove, teme in šefa Morski orel; prejšnji dnevi ostanejo enaki. */
export const V2_FROM = '2026-12-07';
const THEMES2 = [...THEMES, 'led', 'konvoj', 'luka', 'oblaki'];
const NEW_WAVES = new Set(['ose-roj', 'srseni-roj', 'albatros', 'albatrosa', 'reflektor', 'oklepnica', 'baloni', 'ploscad', 'jastreb', 'jastreba']);
const cache = new Map();

/** Dnevni nivo za seme (predpomnjeno). */
export function dailyLevel(seed) {
  const key = String(seed);
  if (cache.has(key)) return cache.get(key);
  const r = makeRng(key + ':patrulja:daily');
  const diff = DAILY.diff;
  const v2 = key >= V2_FROM;
  const theme = r.pick(v2 ? THEMES2 : THEMES);
  const bx = r();
  const boss = v2 ? (bx < 0.34 ? 'velikan' : bx < 0.67 ? 'kragulj' : 'orel') : (bx < 0.5 ? 'velikan' : 'kragulj');
  const pool = Object.entries(WAVES).filter(([id, w]) => w.weight > 0 && w.diff <= diff && (v2 || !NEW_WAVES.has(id)));
  const total = pool.reduce((a, [, w]) => a + w.weight, 0);
  const pick = () => { let x = r() * total; for (const [id, w] of pool) { x -= w.weight; if (x < 0) return id; } return pool[0][0]; };
  const markAt = [0.18, 0.45, 0.72].map(f => f * DAILY.length);
  const waves = [];
  let t = 3, mi = 0, heavy = -99;
  while (t < DAILY.length - 4) {
    let id;
    if (mi < markAt.length && t >= markAt[mi]) {
      id = r.pick(Object.keys(WAVES).filter(markable));
      waves.push({ t, w: id, m: r() < 0.5 ? 1 : 0, k: 1 });
      mi++;
    } else {
      id = pick();
      // težki (Čmrlj, Galebi, Topovnjači) ne zapored
      const isHeavy = WAVES[id].type === 'cmrlj' || id === 'galebi' || id === 'topova' || id === 'albatros' || id === 'oklepnica';
      if (isHeavy && t - heavy < 8) id = 'ose-par';
      if (isHeavy) heavy = t;
      const e = { t, w: id };
      if (r() < 0.5) e.m = 1;
      if (WAVES[id].path === 'dive' || WAVES[id].path === 'enter' || WAVES[id].mode === 'ship') e.x = r.int(-3, 3) * 8;
      waves.push(e);
    }
    t += r.int(25, 42) / 10;
    t = Math.round(t * 10) / 10;
  }
  // mini šef sredi nivoja, če na koncu ni Kragulja
  if (boss === 'velikan' || boss === 'orel') {
    const mid = DAILY.length * 0.55;
    const i = waves.findIndex(w => w.t >= mid && !w.k);
    if (i >= 0) { waves.splice(i, 1, { t: waves[i].t, w: 'kragulj' }); }
  }
  const lvl = {
    n: 0, daily: key, name: 'Dnevni izziv', theme, length: DAILY.length, diff, boss: boss === 'kragulj' ? null : boss,
    endKragulj: boss === 'kragulj', hpMul: DAILY.hpMul, badges: ['dbl', 'wing', 'fan'], waves,
  };
  // Kragulj kot končni šef: val tik pred koncem
  if (lvl.endKragulj) waves.push({ t: DAILY.length - 4, w: 'kragulj', end: 1 });
  cache.set(key, lvl);
  if (cache.size > 64) cache.delete(cache.keys().next().value);
  return lvl;
}
