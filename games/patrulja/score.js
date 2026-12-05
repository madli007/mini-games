/* =====================================================================
   LETALSKA PATRULJA — točke, bonusi ob pristanku, dodatna življenja, nadgradnje, XP (čiste funkcije).
   ===================================================================== */
import { SCORE, LIVES, LOOP } from './balance.js';

/** Prvi prag za dodatno življenje po `score` točkah: 20.000, nato vsakih 50.000 (70.000, 120.000 …). */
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

/** Odstotek sestreljenih (celo število); brez sovražnikov = 100. */
export const pct = (kills, total) => (total > 0 ? Math.floor((100 * kills) / total) : 100);
/** Stopničast bonus za odstotek: 50 % → 1000, 75 % → 3000, 90 % → 6000, 100 % → 10.000. */
export function pctBonus(p) {
  for (const [min, pts] of SCORE.pct) if (p >= min) return pts;
  return 0;
}

/** Tabela pristanka: { kills, total, pct, pctPts, loops, loopPts, noHit, noHitPts, boss, bossKilled, bossPts, sum }. */
export function landingBonus({ kills, total, loopsLeft, hits, boss, bossKilled }) {
  const p = pct(kills, total);
  const b = {
    kills, total, pct: p, pctPts: pctBonus(p),
    loops: loopsLeft, loopPts: Math.min(LOOP.max, loopsLeft) * LOOP.bonus,
    noHit: hits === 0, noHitPts: hits === 0 ? SCORE.noHit : 0,
    boss: boss || null, bossKilled: !!bossKilled, bossPts: boss && bossKilled ? SCORE[boss] || 0 : 0,
  };
  b.sum = b.pctPts + b.loopPts + b.noHitPts + b.bossPts;
  return b;
}

/* ------------------------------------------------------------ nadgradnje */
/** Stanje nadgradenj igralca: { dbl, wingL, wingR, fan }. Pahljača le z dvojnim strelom. */
export const POWER_ORDER = ['dbl', 'wing', 'fan'];
const has = (p, k) => (k === 'dbl' ? p.dbl : k === 'wing' ? p.wingL && p.wingR : k === 'fan' ? p.fan : false);
const can = (p, k) => !has(p, k) && (k !== 'fan' || p.dbl);

/** Katera nadgradnja se dejansko uporabi za značko `kind` ('dbl'|'wing'|'fan'|'loop'|'pts'). */
export function resolveBadge(p, kind) {
  if (kind === 'loop' || kind === 'pts') return kind;
  if (can(p, kind)) return kind;
  if (kind === 'fan' && !p.dbl) return 'dbl';
  for (const k of POWER_ORDER) if (can(p, k)) return k;
  return 'pts';
}
/** Uporabi nadgradnjo na igralcu (spremeni p). */
export function applyPower(p, k) {
  if (k === 'dbl') p.dbl = true;
  else if (k === 'wing') { p.wingL = true; p.wingR = true; }
  else if (k === 'fan') p.fan = true;
}
/** Ob zadetku izgubiš eno stopnjo: najprej pahljačo, nato spremljevalca, nato dvojni strel. Vrne izgubljeno ali null. */
export function loseStage(p) {
  if (p.fan) { p.fan = false; return 'fan'; }
  if (p.wingL || p.wingR) { p.wingL = false; p.wingR = false; return 'wing'; }
  if (p.dbl) { p.dbl = false; return 'dbl'; }
  return null;
}
/** Stopnja nadgradnje 0–3 (za HUD). */
export const powerLevel = p => (p.dbl ? 1 : 0) + (p.wingL || p.wingR ? 1 : 0) + (p.fan ? 1 : 0);

/** XP: 10 za tek, +10 za vsak končan nivo, +40 za premaganega šefa, +30 za dnevni nivo, +60 za finale,
 *  +20 za zmago v dvoboju ali Patruljni tekmi (co-op enako kot solo). */
export function xpFor({ levels = 0, bosses = 0, daily = false, finale = false, mpWin = false }) {
  return 10 + 10 * levels + 40 * bosses + (daily ? 30 : 0) + (finale ? 60 : 0) + (mpWin ? 20 : 0);
}
