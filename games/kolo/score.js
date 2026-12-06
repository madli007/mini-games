/* =====================================================================
   KAMNITO KOLO — točke, bonusi ob koncu odseka, dodatna življenja, XP, kodiranje lestvic (čiste funkcije).
   ===================================================================== */
import { LIVES, POINTS, FPS } from './balance.js';

/** Naslednji prag za dodatno življenje: 10.000, nato vsakih 25.000 (35.000, 60.000 …). */
export function nextLifeAt(score) {
  if (score < LIVES.first) return LIVES.first;
  return LIVES.first + (Math.floor((score - LIVES.first) / LIVES.every) + 1) * LIVES.every;
}
/** Koliko dodatnih življenj prinese skok s `from` na `to` točk. */
export function livesBetween(from, to) {
  let n = 0, at = nextLifeAt(from);
  while (at <= to) { n++; at = nextLifeAt(at); }
  return n;
}

/** Točke za prevožene metre pri stopnji g. */
export const meterPoints = (meters, gear) => meters * POINTS.meter * gear;

/** Bonus ob koncu odseka: { time, target, timeBonus, clean, cleanBonus, boss, bossBonus, sum }. */
export function sectionBonus({ frames, targetTime, deaths, boss = false }) {
  const sec = Math.floor(frames / FPS);
  const timeBonus = Math.max(0, targetTime - sec) * POINTS.perSecond;
  const cleanBonus = deaths === 0 ? POINTS.clean : 0;
  const bossBonus = boss ? POINTS.boss : 0;
  return { sec, target: targetTime, timeBonus, clean: deaths === 0, cleanBonus, boss, bossBonus, sum: timeBonus + cleanBonus + bossBonus };
}

/**
 * XP: 10 za tek, +10 za vsak končan odsek, +40 za vsakega šefa (Grabež, Mrazoklun), +30 za dnevno progo,
 * +60 za končni žar (Grabežev vrh), +20 za zmago v dirki, +10 za vsak premagan ghost prijatelja (največ 3 na dan — game.js).
 */
export const xpFor = ({ sections = 0, boss = false, bosses = boss ? 1 : 0, daily = false, finale = false, raceWin = false, ghostBeats = 0 }) =>
  10 + 10 * sections + 40 * bosses + (daily ? 30 : 0) + (finale ? 60 : 0) + (raceWin ? 20 : 0) + 10 * Math.max(0, Math.min(3, ghostBeats));
export const GHOST_BEAT_DAY = 3;

/** Dnevna lestvica: točke, ob enakih točkah krajši čas → vrednost = točke · 1000 + (999 − min(999, sekunde)). */
export const dailyBoard = (score, frames) => score * 1000 + (999 - Math.min(999, Math.floor(frames / FPS)));
export const dailyBoardPoints = v => Math.floor(v / 1000);

/** Čas v ms iz sličic (lestvice odsekov in moderne vožnje). */
export const framesToMs = f => Math.round(f * 1000 / FPS);
/** 83456 ms → »1:23,4« */
export function fmtTime(ms) {
  const t = Math.max(0, Math.round(ms / 100));
  const m = Math.floor(t / 600), s = Math.floor(t / 10) % 60, d = t % 10;
  return `${m}:${String(s).padStart(2, '0')},${d}`;
}
