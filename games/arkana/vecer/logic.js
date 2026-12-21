/* =====================================================================
   ARKANA — turnirski večer: format in krogi, žreb parov, prosti krogi, odstopi, lestvica, finale, zgodovina.
   Čista logika brez DOM in omrežja (testi: tests/arkana-vecer.js). Vodenje sobe in zasloni: ui/vecer.js.

   Stanje sobe večera (room_state; dvoboji tečejo vsak v svoji sobi, tu so le kode in rezultati):
   { kind: 'vecer', v, id, org, cfg, players: [{ id, name, out?, away? }], order: [id], fmt: { kind, rounds, final },
     phase: 'deck' | 'pause' | 'play' | 'done', ready: { id: { hash, kind, el, name, ch? } }, schedule (rr),
     rounds: [{ at, final?, pairs: [P] }], nextAt, doneAt }
   P = { k, a, b, w, by, code?, bo?, vit?: [a, b], score?: [a, b], st?, tries?, hold? }
     b = null: prost krog · b = 'bot': dvoboj z botom (le za par) · w = '' brez zmagovalca (oba odsotna, odstop)
     by = 'duel' | 'bye' | 'left' | 'host'
   Rezultat para se zapiše enkrat (setResult), zato ga lahko varno javita oba igralca.
   ===================================================================== */
import { roundRobin, swissPairs, knockoutFirst, knockoutNext, seatOrder } from '../sealed/logic.js';

export const MIN_PLAYERS = 3;
export const MAX_PLAYERS = 10;
export const POINTS = 3;                 // točke za zmago
export const BOT = 'bot';
export const DRAW_MS = 15000;            // žreb prvega kroga
export const BREAK_MS = 30000;           // odmor med krogi (vodja ga lahko skrajša ali ustavi)
export const NOSHOW_MS = 240000;         // toliko sme igralec manjkati od začetka kroga (telefon z ugasnjenim zaslonom med čakanjem)
export const FORMAT_NAME = { rr: 'vsak z vsakim', swiss: 'švicarski sistem', ko: 'izločanje' };
export const DEFAULTS = { format: 'auto', rounds: 0, final: 3, decks: 'any', time: 90, vit: 4000, odd: 'bye', swap: false, roundMin: 30 };

const key = (a, b) => (a < b ? `${a}|${b}` : `${b}|${a}`);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v | 0));

/** Oblika turnirja za n igralcev in nastavitve hosta: { kind, rounds, final } (final: 0 brez, 1 ena igra, 3 najboljši iz 3). */
export function planFor(n, cfg = {}) {
  let kind = cfg.format || 'auto';
  if (kind === 'auto' || (kind === 'rr' && n > 6)) kind = n <= 6 ? 'rr' : 'swiss';
  if (n < 4) kind = 'rr';
  const final = [0, 1, 3].includes(cfg.final) ? cfg.final : DEFAULTS.final;
  if (kind === 'rr') return { kind, rounds: n % 2 ? n : n - 1, final };
  if (kind === 'ko') return { kind, rounds: Math.ceil(Math.log2(n)), final: final || 1 };
  return { kind, rounds: clamp(cfg.rounds || (n <= 8 ? 3 : 4), 3, n % 2 ? n : n - 1), final };
}
/** Groba ocena trajanja v minutah (≈ 12 min na dvoboj). */
export function estimateMin(plan) {
  const rounds = plan.kind === 'ko' ? plan.rounds - 1 : plan.rounds;
  const fin = plan.final === 3 ? 28 : plan.final === 1 ? 12 : 0;
  return Math.round((rounds * 13 + fin) / 5) * 5;
}

const pair = (r, i, a, b, rr = false) => {
  if (a == null) [a, b] = [b, a];
  if (a === BOT) [a, b] = [b, a];
  return { k: `r${r}p${i}`, a, b: b ?? null, w: b == null ? a : null, ...(b == null ? { by: 'bye', ...(rr ? { rest: true } : {}) } : {}) };
};
const outRow = (r, i, id) => ({ k: `r${r}x${i}`, a: id, b: null, w: '', by: 'left' });

/** Nov večer (host, ob začetku). players: [{ id, name }] */
export function newEvening({ id, players, cfg, org }) {
  const c = { ...DEFAULTS, ...cfg };
  const ids = players.map(p => p.id);
  const order = seatOrder(ids, id);
  const fmt = planFor(ids.length, c);
  return {
    kind: 'vecer', v: 1, id, org: org || null, cfg: c, players: players.map(p => ({ ...p })), order, fmt, phase: 'deck', ready: {},
    schedule: fmt.kind === 'rr' ? rrSchedule(order, c.odd === 'bot') : null, rounds: [], nextAt: null, doneAt: null,
  };
}
/** Krožni razpored; pri lihem številu ima vsak en prost krog (ali dvoboj z botom). */
function rrSchedule(ids, bot) {
  const odd = ids.length % 2 === 1;
  return roundRobin(odd && bot ? [...ids, BOT] : ids).map(C => {
    const inn = new Set(C.flat());
    return [...C, ...ids.filter(x => !inn.has(x)).map(x => [x, null])];
  });
}

export const playerOf = (root, id) => root.players.find(p => p.id === id) || null;
export const nameOf = (root, id) => (id === BOT ? 'Bot' : playerOf(root, id)?.name || '?');
export const curRound = root => root.rounds[root.rounds.length - 1] || null;
export const allPairs = root => root.rounds.flatMap(R => R.pairs);
export const isPaused = root => root.phase === 'pause';
/** Pari, ki jih je smiselno pokazati (brez vrstic za tiste, ki so odstopili). */
export const shownPairs = R => (R ? R.pairs.filter(p => p.w !== '' || p.b) : []);
/** Moj odprti par v krogu, ki teče (ali null). */
export function myPair(root, id) {
  if (root.phase !== 'play') return null;
  return curRound(root)?.pairs.find(p => (p.a === id || p.b === id) && p.w == null) || null;
}
export const findPair = (root, k) => allPairs(root).find(p => p.k === k) || null;
/** Krog finala (0 … rounds-1 so redni krogi). */
export const isFinal = R => !!R?.final;

/* ------------------------------------------------------------ lestvica */
/**
 * Lestvica rednega dela: [{ id, pts, w, l, diff, byes, out }], urejena: točke, medsebojni dvoboji (če so vsi izenačeni
 * igrali med seboj), razlika vitalnosti, žreb. Prost krog v »vsak z vsakim« ne šteje (ima ga vsak enkrat).
 */
export function standings(root) {
  const T = new Map(root.order.map((id, i) => [id, { id, pts: 0, w: 0, l: 0, diff: 0, byes: 0, i, out: !!playerOf(root, id)?.out }]));
  const beat = new Set(), met = new Set();
  for (const R of root.rounds) {
    if (R.final && root.fmt.kind !== 'ko') continue;
    for (const p of R.pairs) {
      if (p.w == null) continue;
      const A = T.get(p.a), B = T.get(p.b);
      if (p.by === 'bye') { if (A) { A.byes++; if (!p.rest) { A.pts += POINTS; A.w++; } } continue; }
      const win = p.w === '' ? null : p.w;
      for (const X of [A, B]) if (X) { if (X.id === win) { X.w++; X.pts += POINTS; } else X.l++; }
      if (win && p.b && p.b !== BOT) { beat.add(`${win}>${win === p.a ? p.b : p.a}`); met.add(key(p.a, p.b)); }
      if (p.vit && win) {
        const d = Math.max(0, win === p.a ? p.vit[0] - p.vit[1] : p.vit[1] - p.vit[0]);
        if (A) A.diff += win === p.a ? d : -d;
        if (B) B.diff += win === p.b ? d : -d;
      }
    }
  }
  const rows = [...T.values()];
  for (const x of rows) {
    const g = rows.filter(y => y.pts === x.pts);
    const full = g.length > 1 && g.every((y, i) => g.every((z, j) => j <= i || met.has(key(y.id, z.id))));
    x.h2h = full ? g.filter(y => beat.has(`${x.id}>${y.id}`)).length : 0;
  }
  rows.sort((a, b) => b.pts - a.pts || b.h2h - a.h2h || b.diff - a.diff || a.i - b.i);
  return rows.map(({ i, ...x }) => x);
}

/** Končna (ali trenutna) razvrstitev: finale odloči prvi dve mesti; izločanje po krogu izpada. */
export function ranking(root) {
  const st = standings(root);
  if (root.fmt.kind === 'ko') {
    const lost = {};
    root.rounds.forEach((R, r) => { for (const p of R.pairs) if (p.w != null) for (const id of [p.a, p.b]) if (id && id !== p.w && lost[id] == null) lost[id] = r; });
    return st.map((x, i) => ({ x, i })).sort((a, b) => (lost[b.x.id] ?? 99) - (lost[a.x.id] ?? 99) || b.x.diff - a.x.diff || a.i - b.i).map(o => o.x);
  }
  const F = root.rounds.find(isFinal)?.pairs[0];
  if (!F?.w) return st;
  const second = F.w === F.a ? F.b : F.a;
  const by = id => st.find(x => x.id === id);
  return [by(F.w), by(second), ...st.filter(x => x.id !== F.w && x.id !== second)].filter(Boolean);
}

/* ------------------------------------------------------------ krogi */
const activeIds = root => root.order.filter(id => !playerOf(root, id)?.out);
const hereIds = root => activeIds(root).filter(id => !playerOf(root, id)?.away);

/** Švicarski krog: liho število → prost krog (ali bot) najnižjemu, ki ga še ni imel, tako da se pari ne ponovijo, če se da. */
function swissRound(root, r) {
  const here = new Set(hereIds(root));
  const st = standings(root).filter(x => here.has(x.id));
  const played = new Set(allPairs(root).filter(p => p.b && p.b !== BOT).map(p => key(p.a, p.b)));
  const rows = l => l.map(x => ({ id: x.id, wins: x.pts }));
  const fresh = C => C.every(([a, b]) => !played.has(key(a, b)));
  const extra = root.order.filter(id => !here.has(id));
  let pairs, sit = null;
  if (st.length % 2) {
    const had = id => allPairs(root).filter(p => p.a === id && (p.by === 'bye' || p.b === BOT)).length;
    const cand = st.map((x, i) => ({ x, i, n: had(x.id) })).sort((a, b) => a.n - b.n || b.i - a.i);
    const least = cand[0].n;
    for (const c of cand.filter(c => c.n === least)) {
      const C = swissPairs(rows(st.filter(y => y !== c.x)), played);
      if (!pairs || fresh(C)) { pairs = C; sit = c.x.id; if (fresh(C)) break; }
    }
  } else pairs = swissPairs(rows(st), played);
  const out = pairs.map(([a, b], i) => pair(r, i, a, b));
  if (sit) out.push(pair(r, out.length, sit, root.cfg.odd === 'bot' ? BOT : null));
  return [...out, ...extra.map((id, i) => outRow(r, i, id))];
}

/** Izločanje: prvi krog (dopolnjen s prostimi krogi do potence 2) ali naslednji iz zmagovalcev. */
function koRound(root, r) {
  if (r === 0) {
    const size = 2 ** root.fmt.rounds;
    const ids = [...root.order, ...Array(size - root.order.length).fill(null)];
    // vrstni red parov tako, da se prosta kroga ne srečata takoj, če se da: 1. par z zadnjim itd.
    const C = knockoutFirst(ids), half = C.length / 2;
    const mix = half >= 1 ? Array.from({ length: half }, (_, i) => [C[i], C[C.length - 1 - i]]).flat() : C;
    return mix.map(([a, b], i) => pair(r, i, a, b));
  }
  return knockoutNext(root.rounds[r - 1].pairs.map(p => p.w)).map(([a, b], i) => pair(r, i, a, b));
}

/** Doda naslednji krog (faza 'pause' do nextAt). Vrne false, če kroga ni več → konec večera. */
function pushRound(root, now, wait) {
  const r = root.rounds.length, { kind, rounds, final } = root.fmt;
  let pairs = null, fin = false;
  if (activeIds(root).length < 2) return false;
  if (r < rounds) {
    if (kind === 'rr') pairs = root.schedule[r].map(([a, b], i) => pair(r, i, a, b, true));
    else if (kind === 'ko') { pairs = koRound(root, r); fin = pairs.length === 1; }
    else pairs = hereIds(root).length >= 2 ? swissRound(root, r) : null;
  }
  if (!pairs && kind !== 'ko' && final && !root.rounds.some(isFinal)) {
    const top = standings(root).filter(x => !x.out).slice(0, 2);
    if (top.length === 2) { pairs = [pair(r, 0, top[0].id, top[1].id)]; fin = true; }
  }
  if (!pairs) return false;
  if (fin) pairs[0].bo = final === 3 ? 3 : 1;
  root.rounds.push({ at: null, ...(fin ? { final: true } : {}), pairs });
  root.phase = 'pause';
  root.nextAt = now + wait;
  return true;
}

/** Decki so izbrani → žreb prvega kroga. */
export function startPlay(root, now) {
  if (root.phase !== 'deck') return false;
  if (!pushRound(root, now, DRAW_MS)) finish(root, now);
  return true;
}
/** Konec odmora → krog teče. */
export function startRound(root, now) {
  if (root.phase !== 'pause') return false;
  root.phase = 'play';
  root.nextAt = null;
  curRound(root).at = now;
  return true;
}
function finish(root, now) { root.phase = 'done'; root.nextAt = null; root.doneAt = now; }
export const roundDone = root => !!curRound(root)?.pairs.every(p => p.w != null);
/** Krog je končan → naslednji krog, finale ali konec. */
export function advance(root, now) {
  if (root.phase !== 'play' || !roundDone(root)) return false;
  if (!pushRound(root, now, BREAK_MS)) finish(root, now);
  return true;
}

/* ------------------------------------------------------------ rezultati */
/** Zapiše rezultat para (samo prvič). w: id zmagovalca, BOT ali '' (brez zmagovalca). */
export function setResult(root, k, { w, by = 'duel', vit = null, score = null, st = null }) {
  const p = findPair(root, k);
  if (!p || p.w != null || w == null) return false;
  if (w !== '' && w !== p.a && w !== p.b) return false;
  p.w = w; p.by = by;
  if (vit) p.vit = vit.map(x => Math.max(0, x | 0));
  if (score) p.score = score;
  if (st) p.st = st;
  delete p.hold;
  return true;
}
/** Koda sobe dvoboja (zapiše jo tisti, ki jo je ustvaril; prva velja). */
export function setCode(root, k, code) {
  const p = findPair(root, k);
  if (!p || p.w != null || p.code || root.phase !== 'play') return false;
  p.code = code;
  return true;
}
/** Preverjanje dvoboja ni uspelo ali sobe ni več: prvič se dvoboj ponovi v novi sobi, drugič odloči vodja. */
export function voidDuel(root, k, code) {
  const p = findPair(root, k);
  if (!p || p.w != null || p.code !== code) return false;
  p.tries = (p.tries | 0) + 1;
  delete p.code;
  if (p.tries >= 2) p.hold = true;
  return true;
}
/** Vodja ponovi dvoboj (nova soba). */
export function replay(root, k) {
  const p = findPair(root, k);
  if (!p || p.w != null) return false;
  p.tries = (p.tries | 0) + 1;
  delete p.code; delete p.hold;
  return true;
}
/** Igralec odstopi (out = true) ali se vrne. */
export function setOut(root, id, out) {
  const p = playerOf(root, id);
  if (!p || !!p.out === out || root.phase === 'done') return false;
  if (out) p.out = true; else delete p.out;
  delete p.away;
  return true;
}
/** Porazi zaradi odstopa ali odsotnosti v tekočem krogu. gone(id) → odsoten predolgo. */
export function forfeits(root, gone) {
  if (root.phase !== 'play') return false;
  let ch = false;
  for (const p of curRound(root).pairs) {
    if (p.w != null) continue;
    const no = id => {
      if (id === BOT) return false;
      const P = playerOf(root, id);
      if (!P || P.out) return true;
      if (P.away) return true;
      if (gone(id)) { P.away = true; return true; }
      return false;
    };
    const A = no(p.a), B = no(p.b);
    if (!A && !B) continue;
    // oba odsotna: brez zmagovalca; v izločanju mora nekdo naprej
    setResult(root, p.k, { w: A && B ? (root.fmt.kind === 'ko' ? p.a : '') : A ? p.b : p.a, by: 'left' });
    ch = true;
  }
  return ch;
}
/** Odsotni igralci, ki so spet tu, v naslednjem krogu spet igrajo. */
export function clearAway(root, here) {
  let ch = false;
  for (const p of root.players) if (p.away && here(p.id)) { delete p.away; ch = true; }
  return ch;
}

/* ------------------------------------------------------------ statistika večera */
const withStats = pairs => pairs.filter(p => p.st && p.by === 'duel');
/** Najboljša poteza: največ škode v eni potezi → { id (igralec), d, card } ali null. */
export function bestHit(pairs) {
  let best = null;
  for (const p of withStats(pairs)) [p.a, p.b].forEach((id, i) => { const h = p.st.hit?.[i]; if (h?.d > 0 && (!best || h.d > best.d)) best = { id, d: h.d, card: h.c || null }; });
  return best;
}
export function eveningStats(root) {
  const all = allPairs(root);
  let beast = null, fast = null;
  for (const p of withStats(all)) {
    [p.a, p.b].forEach((id, i) => { const b = p.st.best?.[i]; if (b && (!beast || b.a > beast.atk)) beast = { id, card: b.c, atk: b.a }; });
    if (p.st.turns > 0 && p.w && (!fast || p.st.turns < fast.turns)) fast = { id: p.w, turns: p.st.turns };
  }
  return { hit: bestHit(all), beast, fast };
}
/** Zmage in porazi v resničnih dvobojih večera (z ljudmi, tudi finale) — za dosežke. */
export function recordOf(root, id) {
  let w = 0, l = 0;
  for (const p of allPairs(root)) {
    if (p.w == null || p.by === 'bye' || (p.a !== id && p.b !== id)) continue;
    if (p.w !== id) l++;
    else if (p.by === 'duel' && p.b !== BOT) w++;
  }
  return { w, l };
}
/** Dosežki igralca ob koncu večera (ključi iz shared/achievements.js). */
export function eveningAch(root, id) {
  if (root.phase !== 'done') return [];
  const out = [], rec = recordOf(root, id), first = ranking(root)[0]?.id === id;
  if (first && rec.w > 0) out.push('vecer-prvak');
  if (first && rec.w >= 2 && rec.l === 0) out.push('vecer-neporazen');
  if (root.org === id && root.players.length >= 4) out.push('vecer-organizator');
  return out;
}

/* ------------------------------------------------------------ zgodovina (game_saves, zadnjih 10) */
export const HISTORY_MAX = 10;
export function historyEntry(root) {
  const R = ranking(root);
  return { id: root.id, t: root.doneAt || Date.now(), fmt: root.fmt.kind, win: nameOf(root, R[0].id), rows: R.map(x => ({ n: nameOf(root, x.id), p: x.pts, w: x.w, l: x.l })) };
}
export function checkHistory(v) {
  if (!Array.isArray(v)) return undefined;
  const s = (x, n) => String(x ?? '').slice(0, n), n = x => (Number.isFinite(x) ? Math.max(0, Math.min(999, Math.floor(x))) : 0);
  return v.filter(e => e && typeof e === 'object' && typeof e.id === 'string' && Number.isFinite(e.t) && Array.isArray(e.rows))
    .map(e => ({ id: s(e.id, 40), t: e.t, fmt: FORMAT_NAME[e.fmt] ? e.fmt : 'rr', win: s(e.win, 40), rows: e.rows.slice(0, MAX_PLAYERS).map(r => ({ n: s(r?.n, 40), p: n(r?.p), w: n(r?.w), l: n(r?.l) })) }))
    .sort((a, b) => b.t - a.t).slice(0, HISTORY_MAX);
}
export function mergeHistory(a, b) {
  const m = new Map();
  for (const e of [...(a || []), ...(b || [])]) if (!m.has(e.id)) m.set(e.id, e);
  return checkHistory([...m.values()]) || [];
}
