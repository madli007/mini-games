/* =====================================================================
   ARKANA — uganka dneva: zapis, stanje, reševalec, izbor po dnevu, napredek (čiste funkcije, brez DOM).
   Uganka = pripravljena sredina dvoboja; igralec mora zmagati v TEJ potezi. Vse karte so razkrite (rules.open:
   tudi obrnjene nasprotnikove), nasprotnik se brani kar najbolje. Rešljivost torej ni stvar sreče ali ugibanja.
   V zapisih ni kart z naključjem ali vlečenjem (glej puzzleCard), zato je potek povsem določen.

   Zapis (puzzle/puzzles.js, ustvari tools/arkana-puzzles.mjs):
     { v: vitalnost nasprotnika, mv: moja, h: [id] roka, f: [bitje] moje polje, s: [id] moje nastavljene karte,
       of: [bitje], os: [id] nasprotnikove nastavljene, g: [id] moja Pozaba, len: najmanj dejanj, lv: težavnost 1–3 }
     bitje = 'id' (napad) | 'id/o' (obramba) | 'id/x' (obrnjeno v obrambi)
   ===================================================================== */
import { createGame, legalActions, applyAction } from '../engine/game.js';
import { CARD } from '../cards/index.js';
import { PUZZLES } from './puzzles.js';

export const FILLER = 'vitez-svetle-sulice';
export const DAY0 = '2026-12-20';          // prvi dan zbirke ugank; kasnejše so po vrsti, nato od začetka
export const ARCHIVE_DAYS = 30;
const DAY_MS = 86400000;
export const dayNo = d => Math.round((Date.parse(d + 'T00:00:00Z') - Date.parse(DAY0 + 'T00:00:00Z')) / DAY_MS);
export const addDays = (d, n) => new Date(Date.parse(d + 'T00:00:00Z') + n * DAY_MS).toISOString().slice(0, 10);

/** Uganka za dan (YYYY-MM-DD) — ista za vse; dnevi pred DAY0 nimajo uganke (null). */
export function puzzleFor(day, list = PUZZLES) {
  const n = dayNo(day);
  return list.length && n >= 0 ? list[n % list.length] : null;
}
/** Dnevi arhiva (od včeraj nazaj, največ 30). */
export function archiveDays(today) {
  const out = [];
  for (let i = 1; i <= ARCHIVE_DAYS; i++) { const d = addDays(today, -i); if (dayNo(d) >= 0) out.push(d); }
  return out;
}

const RANDOM_ACTIONS = ['draw', 'discard', 'mill', 'search', 'summonFrom'];
/** Ali karta sme v uganko (brez vlečenja, odmetavanja in naključnih tarč). */
export const puzzleCard = c => !c.effects.some(f => RANDOM_ACTIONS.includes(f.action) || f.target?.pick === 'random' || f.cost?.discard || f.condition?.vitBelow != null || f.condition?.vitAbove != null);

/** Začetno stanje uganke (igralec 0 na potezi, glavna faza). */
export function puzzleState(z, names = ['Ti', 'Nasprotnik']) {
  const split = x => { const [id, m] = x.split('/'); return { id, m: m || 'a' }; };
  const F = (z.f || []).map(split), OF = (z.of || []).map(split);
  const mine = [...z.h, ...F.map(x => x.id), ...(z.s || []), ...(z.g || []), FILLER, FILLER, FILLER];
  const his = [...OF.map(x => x.id), ...(z.os || []), FILLER, FILLER, FILLER];
  const s = createGame({ seed: 'uganka', players: [{ deck: mine, name: names[0] }, { deck: his, name: names[1] }], rules: { hand: 0, mulligan: true, open: true, vitBy: [z.mv || 4000, z.v] } });
  const pool = [0, 1].map(p => Object.keys(s.cards).filter(u => s.cards[u].owner === p));
  const take = (p, id) => { const i = pool[p].findIndex(u => s.cards[u].id === id); return pool[p].splice(i, 1)[0]; };
  const slot = (p, x) => ({ uid: take(p, x.id), pos: x.m === 'a' ? 'atk' : 'def', down: x.m === 'x', turn: 1, att: false, moved: false, mods: [], stun: 0 });
  const [A, B] = s.players;
  F.forEach((x, i) => { A.field[i] = slot(0, x); });
  OF.forEach((x, i) => { B.field[i] = slot(1, x); });
  (z.s || []).forEach((id, i) => { A.spells[i] = { uid: take(0, id), down: true, turn: 1 }; });
  (z.os || []).forEach((id, i) => { const t = CARD[id].type === 'urok' && CARD[id].subtype === 'trajni'; B.spells[i] = { uid: take(1, id), down: !t, turn: 2 }; });
  A.hand = z.h.map(id => take(0, id));
  A.pozaba = (z.g || []).map(id => take(0, id));
  A.deck = pool[0]; B.deck = pool[1];
  A.mull = B.mull = 0;
  s.turn = 5; s.active = 0; s.phase = 'glavna'; s.first = 0;
  return s;
}

/* ------------------------------------------------------------ reševalec */
const PASSIVE = a => a.type === 'end' || a.type === 'setCard' || (a.type === 'summon' && a.pos === 'set');
/** Dejanja, ki jih reševalec preizkuša (brez takih, ki v eni potezi ne morejo pomagati). */
export function tries(s) {
  if (s.window) return legalActions(s, s.window.p);
  return legalActions(s, 0).filter(a => !PASSIVE(a) && !(a.type === 'position' && s.players[0].field.some(x => x && x.uid === a.uid && x.pos === 'atk')));
}
const over = s => s.winner != null || s.active !== 0 || s.turn !== 5;

function keyOf(s) {
  let k = s.phase[0] + (s.window ? 'w' + s.window.p : '') + '|' + s.chain.map(l => l.uid + (l.target || '') + (l.negated ? '!' : '')).join(',');
  for (const P of s.players) {
    k += '|' + P.vit + (P.summoned ? 's' : '') + ';' + P.hand.slice().sort().join(',') + ';'
      + P.field.map(x => (x ? x.uid + x.pos[0] + (x.down ? 'd' : '') + (x.att ? 'u' : '') + (x.moved ? 'm' : '') + (x.turn === s.turn ? 'n' : '') + x.stun + '/' + x.mods.reduce((a, m) => a + m.atk, 0) + '/' + x.mods.reduce((a, m) => a + m.def, 0) : '-')).sort().join(',') + ';'
      + P.spells.map(x => (x ? x.uid + (x.down ? 'd' : '') : '-')).sort().join(',') + ';' + P.pozaba.slice().sort().join(',');
  }
  return k;
}
const tooBig = () => Object.assign(new Error('prevelika uganka'), { code: 'too_big' });

/**
 * Reševalec (globinsko iskanje z zapomnjenimi stanji). Najboljša obramba nasprotnika: moje vozlišče = obstaja dejanje,
 * njegovo okno za odziv = vsi odzivi. solve(s) → { win, len } (len = najmanj mojih dejanj do zmage, brez »v boj«).
 */
export function makeSolver({ limit = 200000 } = {}) {
  const memo = new Map();
  let nodes = 0;
  function solve(s) {
    if (s.winner != null) return { win: s.winner === 0, len: 0 };
    if (over(s)) return { win: false, len: 0 };
    const k = keyOf(s), m = memo.get(k);
    if (m) return m;
    if (++nodes > limit) throw tooBig();
    const mine = !s.window || s.window.p === 0;
    let win = !mine, len = mine ? Infinity : 0;
    for (const a of tries(s)) {
      const r = solve(applyAction(s, a, { trusted: true }).state);
      const c = mine && a.type !== 'battle' && a.type !== 'pass' ? 1 : 0;
      if (mine) { if (r.win) { win = true; len = Math.min(len, r.len + c); } }
      else if (!r.win) { win = false; break; } else len = Math.max(len, r.len);
    }
    const out = { win, len: win ? len : 0 };
    memo.set(k, out);
    return out;
  }
  return { solve, get nodes() { return nodes; } };
}

/** Največja zajamčena škoda v potezi (za generator: vitalnost nasprotnika = ta vrednost). */
export function maxDamage(s0, { limit = 60000 } = {}) {
  const memo = new Map();
  let nodes = 0;
  const opp = s => s.players[1].vit;
  function best(s) {
    if (s.winner != null) return s.winner === 0 ? 0 : -1e9;
    if (over(s)) return 0;
    const k = keyOf({ ...s, players: [s.players[0], { ...s.players[1], vit: 0 }] }), m = memo.get(k);
    if (m != null) return m;
    if (++nodes > limit) throw tooBig();
    const mine = !s.window || s.window.p === 0;
    let v = mine && !s.window ? 0 : mine ? -1e9 : 1e9;
    for (const a of tries(s)) {
      const n = applyAction(s, a, { trusted: true }).state;
      const x = opp(s) - opp(n) + best(n);
      v = mine ? Math.max(v, x) : Math.min(v, x);
    }
    memo.set(k, v);
    return v;
  }
  return best(s0);
}

/** Najboljše dejanje igralca, ki je na vrsti (rešitev ali najtrša obramba); null, če ni več zmage / dejanja. */
export function bestMove(s, solver) {
  const mine = !s.window || s.window.p === 0;
  let out = null, val = mine ? Infinity : -1;
  for (const a of tries(s)) {
    const r = solver.solve(applyAction(s, a, { trusted: true }).state);
    if (mine) { const l = r.len + (a.type === 'battle' || a.type === 'pass' ? 0 : 1); if (r.win && l < val) { val = l; out = a; } }
    // nasprotnik: ovrže rešitev, sicer izbere najdaljšo obrambo (raje se odzove, kot da ne stori nič)
    else { const l = r.win ? r.len + (a.type === 'respond' ? 0.5 : 0) : 1e6; if (l > val) { val = l; out = a; } }
  }
  return out;
}
/** Glavna varianta rešitve (seznam dejanj obeh) iz stanja; [] če ni rešljivo. */
export function solutionLine(s, solver = makeSolver()) {
  if (!solver.solve(s).win) return [];
  const out = [];
  for (let k = 0; k < 60 && s.winner == null; k++) {
    const a = bestMove(s, solver);
    if (!a) break;
    out.push(a);
    s = applyAction(s, a, { trusted: true }).state;
  }
  return out;
}

/** Preveri uganko: { ok, why, len, nodes, first: delež prvih dejanj, ki še zmagajo }. */
export function checkPuzzle(z, { limit = 200000 } = {}) {
  for (const id of [...z.h, ...(z.s || []), ...(z.os || []), ...(z.g || []), ...[...(z.f || []), ...(z.of || [])].map(x => x.split('/')[0])]) {
    if (!CARD[id]) return { ok: false, why: 'neznana karta ' + id };
    if (!puzzleCard(CARD[id])) return { ok: false, why: 'karta z naključjem ' + id };
  }
  const s = puzzleState(z), solver = makeSolver({ limit });
  const r = solver.solve(s);
  if (!r.win) return { ok: false, why: 'ni rešitve' };
  const list = tries(s).filter(a => a.type !== 'battle');
  const good = list.filter(a => solver.solve(applyAction(s, a, { trusted: true }).state).win).length;
  return { ok: r.len >= 3, why: r.len < 3 ? 'prelahka' : '', len: r.len, nodes: solver.nodes, first: list.length ? good / list.length : 1 };
}

/* ------------------------------------------------------------ napredek (game_saves, slot »uganke«) */
/** Zapis: { days: { 'YYYY-MM-DD': { t0, r?: 0|1, ms? } }, best: najdaljši niz } — šteje le prvi poskus na dan uganke. */
export function checkPuzzleSave(v) {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return undefined;
  const days = {};
  for (const [d, x] of Object.entries(v.days && typeof v.days === 'object' ? v.days : {}).sort().slice(-60)) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d) || !x || typeof x !== 'object' || !Number.isFinite(x.t0)) continue;
    days[d] = { t0: Math.max(0, Math.floor(x.t0)), ...(x.r === 0 || x.r === 1 ? { r: x.r, ms: Number.isFinite(x.ms) ? Math.max(0, Math.min(DAY_MS, Math.floor(x.ms))) : 0 } : {}) };
  }
  const best = Number.isFinite(v.best) ? Math.max(0, Math.min(5000, Math.floor(v.best))) : 0;
  return { days, best };
}
/** Dve napravi: za vsak dan velja končan poskus; če sta končana oba, tisti, ki se je začel prej. */
export function mergePuzzleSave(a, b) {
  const days = { ...b.days };
  for (const [d, x] of Object.entries(a.days)) {
    const y = days[d];
    if (!y) { days[d] = x; continue; }
    const fx = x.r != null, fy = y.r != null;
    days[d] = fx !== fy ? (fx ? x : y) : y.t0 < x.t0 ? y : x;
  }
  return { days: Object.fromEntries(Object.entries(days).sort().slice(-60)), best: Math.max(a.best | 0, b.best | 0) };
}
/** Trenutni niz (zaporedni dnevi, rešeni v prvem poskusu; današnji še neodigran niza ne prekine). */
export function streakOf(save, today) {
  const ok = d => save?.days?.[d]?.r === 1;
  let d = save?.days?.[today]?.r != null ? today : addDays(today, -1), n = 0;
  while (ok(d)) { n++; d = addDays(d, -1); }
  return n;
}
/** Zaključi prvi poskus: vrne nov zapis. */
export function finishDay(save, day, { won, ms }) {
  const days = { ...(save?.days || {}) };
  days[day] = { t0: days[day]?.t0 ?? 0, r: won ? 1 : 0, ms: Math.round(ms) };
  const out = { days, best: save?.best | 0 };
  out.best = Math.max(out.best, streakOf(out, day));
  return checkPuzzleSave(out);
}
/** Točke za lestvico (več je bolje, kot drugod v Arkani): 100000 − sekunde; nazaj v sekunde secOf. */
export const scoreOf = ms => Math.max(1, 100000 - Math.round(ms / 1000));
export const secOf = score => 100000 - score;
export const fmtSec = s => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;
