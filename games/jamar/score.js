/* =====================================================================
   JAMAR — XP, časi, pravila za napredek (čista logika).
   ===================================================================== */
export const XP = { run: 10, level: 10, boss: 40, full: 20 };
/** XP za tek: { levels, bosses, full } = končani nivoji, premagani šefi, nivoji na 100 %. */
export const xpFor = ({ levels = 0, bosses = 0, full = 0 } = {}) => XP.run + levels * XP.level + bosses * XP.boss + full * XP.full;
export const framesToMs = f => Math.round((f * 1000) / 60);
export function fmtTime(ms) {
  const t = Math.max(0, Math.round(ms / 10)), m = Math.floor(t / 6000);
  return `${m}:${String(Math.floor((t % 6000) / 100)).padStart(2, '0')},${String(t % 100).padStart(2, '0')}`;
}
export const MEDALS = ['bron', 'srebro', 'zlato'];
export const MEDAL_ICON = { bron: '🥉', srebro: '🥈', zlato: '🥇' };
/** Zapis o nivoju za napredek: { m: medalja 1–3, t: sličice, s: točke, x: maska skrivnosti, l: maska črk, f: 100 %, b: šef }. */
export const recordOf = (sum, ranked = true) => ({
  m: sum.won && ranked ? MEDALS.indexOf(sum.medal) + 1 : 0, t: sum.won && ranked ? sum.frames : 0, s: ranked ? sum.gained : 0,
  x: sum.secrets, l: sum.letters, f: sum.full && ranked ? 1 : 0, b: sum.boss && ranked ? 1 : 0,
});
export function mergeRecord(a, b) {
  if (!a) return b;
  if (!b) return a;
  return { m: Math.max(a.m, b.m), t: a.t && b.t ? Math.min(a.t, b.t) : a.t || b.t, s: Math.max(a.s, b.s), x: a.x | b.x, l: a.l | b.l, f: a.f | b.f, b: a.b | b.b };
}
