/* =====================================================================
   JAMAR — XP, časi, pravila za napredek (čista logika).
   ===================================================================== */
export const XP = { run: 10, level: 10, boss: 40, full: 20, finale: 60, daily: 30, ghost: 10 };
/** XP za tek: končani nivoji, premagani šefi, nivoji na 100 %, Požeruh, končan dnevni nivo, premagani ghosti prijateljev. */
export const xpFor = ({ levels = 0, bosses = 0, full = 0, finale = 0, daily = false, ghosts = 0 } = {}) =>
  XP.run + levels * XP.level + bosses * XP.boss + full * XP.full + finale * XP.finale + (daily ? XP.daily : 0) + ghosts * XP.ghost;
/** Največ nagrajenih ghostov na dan. */
export const GHOST_BEAT_DAY = 3;
/** Koliko premaganih ghostov se še nagradi: cur = { day, n } → { n, cur }. */
export function countBeats(cur, day, beats) { const used = cur?.day === day ? cur.n : 0; return { n: Math.max(0, Math.min(GHOST_BEAT_DAY - used, beats)), cur: { day, n: used + beats } }; }
/** Dnevna lestvica: točke (vedno večkratnik 10), ob enakih krajši čas (na 5 s) → točke · 10 + (99 − čas). */
export const dailyBoard = (score, frames) => Math.floor(score / 10) * 100 + (99 - Math.min(99, Math.floor(frames / 300)));
export const dailyBoardPoints = v => Math.floor(v / 100) * 10;
export const framesToMs = f => Math.round((f * 1000) / 60);
export function fmtTime(ms) {
  const t = Math.max(0, Math.round(ms / 10)), m = Math.floor(t / 6000);
  return `${m}:${String(Math.floor((t % 6000) / 100)).padStart(2, '0')},${String(t % 100).padStart(2, '0')}`;
}
export const MEDALS = ['bron', 'srebro', 'zlato'];
export const MEDAL_ICON = { bron: '🥉', srebro: '🥈', zlato: '🥇' };
/** Zapis o nivoju za napredek: { m: medalja 1–3, t: sličice, s: točke, x: maska skrivnosti, l: maska črk, f: 100 %, b: šef }. */
export const recordOf = (sum, ranked = true) => ({          // ranked: brez nadgradenj in 1. krog (medalja, čas, točke); napredek velja vedno
  m: sum.won && ranked ? MEDALS.indexOf(sum.medal) + 1 : 0, t: sum.won && ranked ? sum.frames : 0, s: ranked ? sum.gained : 0,
  x: sum.secrets, l: sum.letters, f: sum.full ? 1 : 0, b: sum.boss ? 1 : 0,
});
export function mergeRecord(a, b) {
  if (!a) return b;
  if (!b) return a;
  return { m: Math.max(a.m, b.m), t: a.t && b.t ? Math.min(a.t, b.t) : a.t || b.t, s: Math.max(a.s, b.s), x: a.x | b.x, l: a.l | b.l, f: a.f | b.f, b: a.b | b.b };
}
