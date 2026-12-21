/* =====================================================================
   MINI GAMES — letni povzetek »Tvoje leto v mini igrah« (čista logika).

   - yearRecapLocal / groupRecapLocal: isti podatki kot SQL year_recap / group_recap
     (supabase/schema.sql), izračunani iz lokalnih zbirk (offline adapter).
   - buildSlides(recap, group, games, opt): seznam diapozitivov z besedili v slovenščini.
   - cardData / drawCard: zaključna kartica za deljenje (canvas 1080×1920, brez zunanjih knjižnic).

   Vir: play_log (natančno). Pred uvedbo dnevnika približek: po (dan, igra) VEČJE od števila
   rezultatov (game_scores) in vrstic coin_ledger 'game' — ne vsota. Polja s približkom so v recap.estimated.
   ===================================================================== */

import { plural, pluralWord, tzClock, level as levelOf } from './util.js';
import { item as catalogItem } from './cosmetics.js';

export const MIN_GAMES = 5;           // manj iger = kratka različica; skupni pregled šteje le igralce z ≥ 5 igrami
export const BANNER_FROM = '12-26';   // pasica na dashboardu: od 26. 12. …
export const BANNER_TO = '01-15';     // … do 15. 1. (povzetek za leto, ki se je končalo)

const GAME_RE = /^[a-z0-9-]{1,32}$/;
const dayOf = iso => tzClock(new Date(iso)).day;

/* ------------------------------------------------------------ kdaj */

/**
 * Za kateri datum je povzetek »pripravljen« (pasica): 26. 12.–31. 12. → to leto, 1. 1.–15. 1. → prejšnje leto.
 * @param {string} today 'YYYY-MM-DD'
 * @returns {number|null} leto ali null
 */
export function recapYearFor(today) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(today || '')) return null;
  const y = +today.slice(0, 4), md = today.slice(5);
  if (md >= BANNER_FROM) return y;
  if (md <= BANNER_TO) return y - 1;
  return null;
}

/* ------------------------------------------------- lokalni izračun */

/** Leto in začetek dnevnika: najzgodnejši dan v play_log (vsi igralci). */
function logStart(logs) {
  let ls = null;
  for (const r of logs) if (r.day && (!ls || r.day < ls)) ls = r.day;
  return ls;
}

/**
 * Igre po (igralec, dan, igra) — kot private.recap_plays.
 * @returns {{user_id:string, day:string, game:string, n:number, est:boolean}[]}
 */
export function recapPlays({ uid = null, year, logs = [], scores = [], ledger = {} }) {
  const y0 = `${year}-01-01`, y1 = `${year + 1}-01-01`;
  const ls = logStart(logs) || y1;
  const inYear = d => d >= y0 && d < y1;
  const preOk = d => d <= ls;                    // dan uvedbe dnevnika: večje od obojega
  const key = (u, d, g) => `${u}|${d}|${g}`;
  const lg = new Map(), sc = new Map(), cl = new Map();
  const inc = (m, k) => m.set(k, (m.get(k) || 0) + 1);
  for (const r of logs) if ((!uid || r.user_id === uid) && inYear(r.day)) inc(lg, key(r.user_id, r.day, r.game));
  for (const r of scores) {
    if (uid && r.user_id !== uid) continue;
    const d = dayOf(r.created_at);
    if (inYear(d) && preOk(d)) inc(sc, key(r.user_id, d, r.game));
  }
  for (const [u, list] of Object.entries(ledger || {})) {
    if (uid && u !== uid) continue;
    for (const l of list || []) {
      if (l.reason === 'game' && GAME_RE.test(l.ref || '') && inYear(l.day) && preOk(l.day)) inc(cl, key(u, l.day, l.ref));
    }
  }
  const keys = new Set([...lg.keys(), ...sc.keys(), ...cl.keys()]);
  return [...keys].sort().map(k => {
    const [user_id, day, game] = k.split('|');
    const n = lg.get(k) || 0, e = Math.max(sc.get(k) || 0, cl.get(k) || 0);
    return { user_id, day, game, n: Math.max(n, e), est: e > n };
  });
}

/** Časi iger (ljubljanski): play_log + pred dnevnikom coin_ledger 'game' (est) — kot private.recap_times. */
export function recapTimes({ uid = null, year, logs = [], ledger = {} }) {
  const y0 = `${year}-01-01`, y1 = `${year + 1}-01-01`;
  const ls = logStart(logs) || y1;
  const out = [];
  for (const r of logs) if ((!uid || r.user_id === uid) && r.day >= y0 && r.day < y1) out.push({ user_id: r.user_id, ...tzClock(new Date(r.created_at)), est: false });
  for (const [u, list] of Object.entries(ledger || {})) {
    if (uid && u !== uid) continue;
    for (const l of list || []) {
      if (l.reason === 'game' && l.day >= y0 && l.day < y1 && l.day < ls && l.created_at) out.push({ user_id: u, ...tzClock(new Date(l.created_at)), est: true });
    }
  }
  return out;
}

/** Najboljši rezultat vsakega igralca po igri in mesto (lestvica vseh časov) — kot private.recap_ranks. */
export function recapRanks(scores = [], asc = []) {
  const ascSet = new Set(asc);
  const best = new Map();   // game → Map(uid → best)
  for (const r of scores) {
    if (!best.has(r.game)) best.set(r.game, new Map());
    const m = best.get(r.game), cur = m.get(r.user_id);
    const a = ascSet.has(r.game);
    if (cur == null || (a ? r.score < cur : r.score > cur)) m.set(r.user_id, r.score);
  }
  const out = [];
  for (const [game, m] of best) {
    const a = ascSet.has(game);
    const vals = [...m.values()];
    for (const [user_id, b] of m) {
      const rnk = 1 + vals.filter(v => (a ? v < b : v > b)).length;
      out.push({ game, user_id, best: b, rnk, total: m.size });
    }
  }
  return out;
}

/** Najpogostejša vrednost (ob izenačenju manjša). */
function mode(values) {
  const c = new Map();
  for (const v of values) c.set(v, (c.get(v) || 0) + 1);
  let best = null, bc = 0;
  for (const [v, n] of c) if (n > bc || (n === bc && v < best)) { best = v; bc = n; }
  return best;
}

/** Najdaljši niz zaporednih dni v seznamu 'YYYY-MM-DD'. */
export function longestRun(days) {
  const ts = [...new Set(days)].map(d => Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10))).sort((a, b) => a - b);
  let best = 0, run = 0, prev = null;
  for (const t of ts) {
    run = prev != null && t - prev === 864e5 ? run + 1 : 1;
    best = Math.max(best, run);
    prev = t;
  }
  return best;
}

const pick = (p, uid) => p ? { id: uid, nickname: p.nickname, avatar: p.avatar, equipped: p.equipped || {} } : null;

/**
 * Letni povzetek iz lokalnih podatkov (isti obseg kot SQL year_recap).
 * @param {{year:number, uid:string, logs:Object[], scores:Object[], ledger:Object, ach:Object[], inventory:Object,
 *          profiles:Object, asc?:string[], xpByDay?:Object}} d
 */
export function yearRecapLocal({ year, uid, logs = [], scores = [], ledger = {}, ach = [], inventory = {}, profiles = {}, asc = [], xpByDay = null }) {
  const y0 = `${year}-01-01`, y1 = `${year + 1}-01-01`;
  const ls = logStart(logs);
  const pr = profiles[uid] || {};
  const plays = recapPlays({ uid, year, logs, scores, ledger });
  const games = plays.reduce((a, r) => a + r.n, 0);
  const est = plays.some(r => r.est);
  const ranks = recapRanks(scores, asc).filter(r => r.user_id === uid);
  const byGameMap = new Map();
  for (const r of plays) byGameMap.set(r.game, (byGameMap.get(r.game) || 0) + r.n);
  const by_game = [...byGameMap].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).slice(0, 5)
    .map(([game, n]) => ({ game, n, best: ranks.find(k => k.game === game)?.best ?? null }));
  const times = recapTimes({ uid, year, logs, ledger });
  const myLog = logs.filter(r => r.user_id === uid && r.day >= y0 && r.day < y1);
  const myLedger = (ledger[uid] || []).filter(l => l.day >= y0 && l.day < y1);
  const preWins = myLedger.filter(l => l.reason === 'win' && (!ls || l.day < ls));
  const buys = myLedger.filter(l => l.reason === 'buy' && l.amount < 0).sort((a, b) => a.amount - b.amount);
  const myAch = ach.filter(a => a.user_id === uid && dayOf(a.unlocked_at) >= y0 && dayOf(a.unlocked_at) < y1);
  const holders = a => ach.filter(x => x.game === a.game && x.key === a.key).length;
  const rarest = myAch.map(a => ({ a, h: holders(a) })).sort((p, q) => p.h - q.h || (p.a.unlocked_at < q.a.unlocked_at ? -1 : 1))[0];
  // mates: druge vrstice istega dne, igre in sobe (v offline načinu so drugi igralci gostujoči profili v istem brskalniku)
  const mateCount = new Map();
  for (const m of myLog.filter(r => r.room)) {
    for (const o of logs) {
      if (o.user_id !== uid && o.room === m.room && o.day === m.day && o.game === m.game) {
        if (!mateCount.has(o.user_id)) mateCount.set(o.user_id, new Set());
        mateCount.get(o.user_id).add(m.day + '|' + m.room);
      }
    }
  }
  const mates = [...mateCount].map(([id, s]) => ({ ...pick(profiles[id], id), n: s.size }))
    .filter(m => m.nickname).sort((a, b) => b.n - a.n || (a.nickname < b.nickname ? -1 : 1)).slice(0, 3);
  // prva igra
  const firsts = [
    ...myLog.map(r => ({ at: r.created_at, game: r.game, est: false })),
    ...myLedger.filter(l => l.reason === 'game' && (!ls || l.day < ls) && l.created_at).map(l => ({ at: l.created_at, game: l.ref, est: true })),
    ...scores.filter(s => s.user_id === uid && dayOf(s.created_at) >= y0 && dayOf(s.created_at) < y1 && (!ls || dayOf(s.created_at) < ls))
      .map(s => ({ at: s.created_at, game: s.game, est: true })),
  ].sort((a, b) => (a.at < b.at ? -1 : 1));
  // XP: offline adapter ne hrani zgodovine XP po dnevih → nivo na začetku leta ni znan (null)
  let xpGained = null, levelStart = null;
  if (xpByDay) {
    xpGained = Object.entries(xpByDay).filter(([d]) => d >= y0 && d < y1).reduce((a, [, v]) => a + v, 0);
    const after = Object.entries(xpByDay).filter(([d]) => d >= y1).reduce((a, [, v]) => a + v, 0);
    levelStart = levelOf(Math.max(0, (pr.xp || 0) - after - xpGained)).level;
  }
  const inv = Object.values(inventory[uid] || {});
  const timeEst = times.some(t => t.est);
  return {
    year, log_start: ls,
    games, days_played: new Set(plays.map(r => r.day)).size,
    by_game,
    best_streak: longestRun(plays.map(r => r.day)),
    profile_best_streak: pr.best_streak || 0,
    top_hour: times.length ? mode(times.map(t => t.h)) : null,
    top_weekday: times.length ? mode(times.map(t => t.dow)) : null,
    wins_mp: myLog.filter(r => r.won && r.players >= 2).length + preWins.length,
    coins_earned: myLedger.filter(l => l.amount > 0).reduce((a, l) => a + l.amount, 0),
    coins_spent: -myLedger.filter(l => l.amount < 0).reduce((a, l) => a + l.amount, 0),
    items_bought: inv.filter(v => v.source === 'buy' && dayOf(v.acquired_at) >= y0 && dayOf(v.acquired_at) < y1).length,
    top_item: buys.length ? { id: buys[0].ref, price: -buys[0].amount } : null,
    achievements: myAch.length,
    rarest: rarest ? { game: rarest.a.game, key: rarest.a.key, title: rarest.a.title, icon: rarest.a.icon, holders: rarest.h } : null,
    players_total: Object.keys(profiles).length,
    xp_gained: xpGained,
    level_start: levelStart,
    level_end: levelOf(pr.xp || 0).level,
    best_scores: ranks.filter(k => byGameMap.has(k.game))
      .sort((a, b) => a.rnk - b.rnk || b.total - a.total || (a.game < b.game ? -1 : 1)).slice(0, 5)
      .map(k => ({ game: k.game, best: k.best, rank: k.rnk, total: k.total })),
    mates,
    first_game: firsts.length ? { day: dayOf(firsts[0].at), game: firsts[0].game } : null,
    estimated: {
      games: est, days_played: est, by_game: est, best_streak: est,
      top_hour: timeEst, top_weekday: timeEst, wins_mp: preWins.length > 0,
      first_game: !!firsts[0]?.est, mates: !ls || ls > y0,
    },
  };
}

/** Skupni pregled družbe iz lokalnih podatkov (kot SQL group_recap). */
export function groupRecapLocal({ year, logs = [], scores = [], ledger = {}, profiles = {}, asc = [] }) {
  const plays = recapPlays({ year, logs, scores, ledger });
  const per = new Map();
  for (const r of plays) {
    const u = per.get(r.user_id) || { games: 0, days: new Set() };
    u.games += r.n; u.days.add(r.day);
    per.set(r.user_id, u);
  }
  const us = [...per].filter(([id, u]) => u.games >= MIN_GAMES && profiles[id])
    .map(([id, u]) => ({ ...pick(profiles[id], id), games: u.games, days: u.days.size }))
    .sort((a, b) => (a.nickname < b.nickname ? -1 : 1));
  const ids = new Set(us.map(u => u.id));
  const gm = new Map();
  for (const r of plays) if (ids.has(r.user_id)) gm.set(r.game, (gm.get(r.game) || 0) + r.n);
  const top = [...gm].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))[0];
  const night = new Map();
  for (const t of recapTimes({ year, logs, ledger })) if (ids.has(t.user_id) && (t.h >= 22 || t.h < 4)) night.set(t.user_id, (night.get(t.user_id) || 0) + 1);
  const rec = new Map();
  for (const k of recapRanks(scores, asc)) if (k.rnk === 1 && ids.has(k.user_id)) rec.set(k.user_id, (rec.get(k.user_id) || 0) + 1);
  const award = (m) => {
    const best = [...m].map(([id, n]) => ({ u: us.find(x => x.id === id), n })).sort((a, b) => b.n - a.n || (a.u.nickname < b.u.nickname ? -1 : 1))[0];
    return best ? { ...strip(best.u), n: best.n } : null;
  };
  const strip = u => ({ id: u.id, nickname: u.nickname, avatar: u.avatar, equipped: u.equipped });
  const grinder = [...us].sort((a, b) => b.days - a.days || b.games - a.games || (a.nickname < b.nickname ? -1 : 1))[0];
  return {
    year, players: us.length, games: us.reduce((a, u) => a + u.games, 0),
    top_game: top ? { game: top[0], n: top[1] } : null,
    grinder: grinder ? { ...strip(grinder), n: grinder.days } : null,
    night_owl: award(night),
    record_holder: award(rec),
    list: us.map(strip),
  };
}

/* ---------------------------------------------------- diapozitivi */

const WEEKDAY_AT = ['', 'ob ponedeljkih', 'ob torkih', 'ob sredah', 'ob četrtkih', 'ob petkih', 'ob sobotah', 'ob nedeljah'];
/** Število s pikami za tisočice (kot ui.coins): 1234 → '1.234'. */
export const fmtNum = n => String(Math.round(Number(n) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const fmt = fmtNum;
const iger = n => pluralWord(n, 'igra', 'igri', 'igre', 'iger');
const dni = n => pluralWord(n, 'dan', 'dneva', 'dnevi', 'dni');
const dneh = n => pluralWord(n, 'dnevu', 'dneh', 'dneh', 'dneh');
const NOTE_EST = 'ocena';

/** Kratek opis ure. */
export function hourLabel(h) {
  if (h == null) return '';
  if (h >= 22 || h < 4) return 'Nočna ptica 🦉';
  if (h < 11) return 'Jutranja ptica 🌅';
  if (h < 17) return 'Popoldanska izmena ☀️';
  return 'Večerna izmena 🌙';
}

/** Datum 'YYYY-MM-DD' → '30. 11.' */
export function shortDate(d) {
  if (!d) return '';
  return `${+d.slice(8, 10)}. ${+d.slice(5, 7)}.`;
}

/**
 * Diapozitivi zgodbe. Diapozitiv brez podatkov se izpusti; igralec z manj kot MIN_GAMES igrami dobi kratko različico.
 * @param {Object} recap year_recap (SQL ali yearRecapLocal)
 * @param {Object|null} group group_recap
 * @param {Object[]} games games.json
 * @param {{profile?:Object}} [opt] profile: { nickname, avatar, equipped } za uvod
 * @returns {{id:string, title:string, big:string, sub:string, note:string, color:string, count?:number, items?:Object[], people?:Object[]}[]}
 */
export function buildSlides(recap, group, games = [], { profile = null } = {}) {
  const r = recap || {};
  const y = r.year;
  const est = r.estimated || {};
  const g = id => games.find(x => x.id === id) || { id, name: id, icon: '🎮' };
  const gname = id => g(id).name;
  const gicon = id => (/\.(svg|png)$/i.test(g(id).icon || '') ? '🎮' : (g(id).icon || '🎮'));
  const S = [];
  const add = s => S.push({ note: '', sub: '', big: '', ...s });
  const n = r.games || 0;

  add({ id: 'intro', title: `Tvoje leto ${y}`, big: profile?.nickname || 'Igralec', sub: 'v mini igrah — poglejmo, kaj se je dogajalo.', color: '#ff4fd8', people: profile ? [profile] : [] });

  if (n < MIN_GAMES) {
    add({
      id: 'games', title: 'Šele začenjaš', big: String(n), count: n,
      sub: n === 0 ? `Letos še nisi odigral_a nobene igre. Leto ${y + 1} je tvoje!` : `${iger(n)} letos — komaj se je začelo. Naslednje leto bo večje!`,
      note: est.games ? NOTE_EST : '', color: '#6fd3ff',
    });
    add({ id: 'outro', title: `Se vidimo v letu ${y + 1}`, big: '🎮', sub: 'Shrani svojo kartico in povabi prijatelje.', color: '#ffd23f' });
    return S.map(fixNeutral);
  }

  add({
    id: 'games', title: 'Letos na tvojem števcu', big: fmt(n), count: n,
    sub: `${iger(n)} v ${fmt(r.days_played)} ${dneh(r.days_played)}${r.first_game ? ` · prva: ${gname(r.first_game.game)} (${shortDate(r.first_game.day)})` : ''}`,
    note: est.games ? NOTE_EST : '', color: '#6fd3ff',
  });

  if (r.by_game?.length) {
    const fav = r.by_game[0];
    add({
      id: 'fav', title: 'Najljubša igra', big: `${gicon(fav.game)} ${gname(fav.game)}`,
      sub: `${fmt(fav.n)} ${iger(fav.n)}`, note: est.by_game ? NOTE_EST : '', color: g(fav.game).color || '#ffd23f',
      items: r.by_game.map((b, i) => ({ rank: i + 1, icon: gicon(b.game), label: gname(b.game), value: `${fmt(b.n)}×` })),
    });
  }

  const bs = (r.best_scores || []).filter(b => b.rank >= 1);
  if (bs.length) {
    const top = bs[0];
    const firsts = bs.filter(b => b.rank === 1).length;
    add({
      id: 'records', title: 'Na lestvicah', big: `${top.rank}. mesto`,
      sub: `${gicon(top.game)} ${gname(top.game)} — od ${fmt(top.total)} ${pluralWord(top.total, 'igralca', 'igralcev', 'igralcev', 'igralcev')}${firsts > 1 ? ` · prvi si v ${fmt(firsts)} ${pluralWord(firsts, 'igri', 'igrah', 'igrah', 'igrah')}` : ''}`,
      note: 'lestvica vseh časov', color: '#39ff88',
      items: bs.slice(1).map(b => ({ rank: b.rank, icon: gicon(b.game), label: gname(b.game), value: `${b.rank}. / ${b.total}` })),
    });
  }

  const streak = r.best_streak || 0;
  if (streak >= 2) {
    add({ id: 'streak', title: 'Najdaljši niz', big: `${fmt(streak)} ${dni(streak)}`, count: streak, sub: 'zapored si se vračal_a v igre. 🔥', note: est.best_streak ? NOTE_EST : '', color: '#ff7a1a' });
  }

  if (r.top_hour != null) {
    add({
      id: 'time', title: 'Tvoja ura', big: `${String(r.top_hour).padStart(2, '0')}:00`,
      sub: `${hourLabel(r.top_hour)}${r.top_weekday ? ` · najraje ${WEEKDAY_AT[r.top_weekday]}` : ''}`,
      note: est.top_hour ? NOTE_EST : '', color: '#a78bfa',
    });
  }

  if (r.mates?.length) {
    const m = r.mates[0];
    add({
      id: 'mates', title: 'Tvoja ekipa', big: m.nickname,
      sub: `${fmt(m.n)} ${pluralWord(m.n, 'skupna soba', 'skupni sobi', 'skupne sobe', 'skupnih sob')}${r.wins_mp ? ` · ${fmt(r.wins_mp)} ${pluralWord(r.wins_mp, 'zmaga', 'zmagi', 'zmage', 'zmag')} v multiplayerju` : ''}`,
      note: est.mates && r.log_start ? `soigralci se beležijo od ${shortDate(r.log_start)}` : '',
      color: '#ff3b4a', people: r.mates.map(x => ({ ...x, label: `${fmt(x.n)}×` })),
    });
  }

  if (r.coins_earned > 0) {
    const it = r.top_item ? catalogItem(r.top_item.id) : null;
    add({
      id: 'coins', title: 'Kovanci', big: `${fmt(r.coins_earned)} 🪙`, count: r.coins_earned,
      sub: `zasluženih · ${fmt(r.coins_spent)} porabljenih${r.items_bought ? ` za ${fmt(r.items_bought)} ${pluralWord(r.items_bought, 'predmet', 'predmeta', 'predmete', 'predmetov')}` : ''}`,
      color: '#ffd23f',
      items: it ? [{ icon: '🛍️', label: `Najdražji nakup: ${it.name}`, value: `${fmt(r.top_item.price)} 🪙` }] : [],
    });
  }

  if (r.achievements > 0) {
    const ra = r.rarest;
    const rareText = ra ? (ra.holders <= 1 ? 'ima ga samo ti' : `ima ga ${fmt(ra.holders)} od ${fmt(r.players_total)} igralcev`) : '';
    add({
      id: 'ach', title: 'Dosežki', big: fmt(r.achievements), count: r.achievements,
      sub: `${pluralWord(r.achievements, 'nov dosežek', 'nova dosežka', 'novi dosežki', 'novih dosežkov')}`,
      color: '#ff4fd8',
      items: ra ? [{ icon: ra.icon || '🏆', label: `Najredkejši: ${ra.title || ra.key}`, value: rareText }] : [],
    });
  }

  if (r.level_end) {
    const up = r.level_start != null && r.level_end > r.level_start;
    add({
      id: 'level', title: up ? 'Rasteš' : 'Tvoj nivo', big: up ? `${r.level_start} → ${r.level_end}` : `Nivo ${r.level_end}`,
      sub: r.xp_gained ? `+${fmt(r.xp_gained)} XP letos` : 'Vsaka igra šteje.', color: '#39ff88',
    });
  }

  if (group && group.players >= 2) {
    const aw = [];
    if (group.grinder) aw.push({ ...group.grinder, label: `🔥 Najbolj zagnan_a · ${fmt(group.grinder.n)} ${dni(group.grinder.n)}` });
    if (group.night_owl) aw.push({ ...group.night_owl, label: `🦉 Nočna ptica · ${fmt(group.night_owl.n)} ${iger(group.night_owl.n)} po 22.00` });
    if (group.record_holder) aw.push({ ...group.record_holder, label: `🏆 Rekorder · ${fmt(group.record_holder.n)} ${pluralWord(group.record_holder.n, 'prvo mesto', 'prvi mesti', 'prva mesta', 'prvih mest')}` });
    add({
      id: 'group', title: `Družba v letu ${y}`, big: fmt(group.games), count: group.games,
      sub: `${iger(group.games)} skupaj · ${fmt(group.players)} ${pluralWord(group.players, 'igralec', 'igralca', 'igralci', 'igralcev')}${group.top_game ? ` · hit leta: ${gname(group.top_game.game)}` : ''}`,
      note: est.games ? NOTE_EST : '', color: '#6fd3ff', people: aw,
    });
  }

  add({ id: 'outro', title: `To je bilo tvoje leto ${y}`, big: '', sub: 'Shrani kartico in jo deli s prijatelji.', color: '#ffd23f' });
  return S.map(fixNeutral);
}

/** Spolno nevtralne oblike: »vračal_a« → »vračal/-a«. */
function fixNeutral(s) {
  const f = t => (typeof t === 'string' ? t.replace(/_a\b/g, '/-a') : t);
  return { ...s, title: f(s.title), sub: f(s.sub), people: s.people?.map(p => ({ ...p, label: f(p.label) })) };
}

/* ----------------------------------------------------- kartica (PNG) */

export const CARD_W = 1080;
export const CARD_H = 1920;

/** Pet ključnih številk za kartico. */
export function cardData(recap, games = [], profile = null) {
  const r = recap || {};
  const gname = id => games.find(x => x.id === id)?.name || id;
  const stats = [
    { label: pluralWord(r.games || 0, 'igra', 'igri', 'igre', 'iger'), value: fmtNum(r.games) },
    { label: pluralWord(r.days_played || 0, 'dan igranja', 'dneva igranja', 'dnevi igranja', 'dni igranja'), value: String(r.days_played || 0) },
    { label: 'najljubša igra', value: r.by_game?.[0] ? gname(r.by_game[0].game) : '—' },
    { label: 'najdaljši niz', value: plural(r.best_streak || 0, 'dan', 'dneva', 'dnevi', 'dni') },
    { label: pluralWord(r.achievements || 0, 'dosežek', 'dosežka', 'dosežki', 'dosežkov'), value: String(r.achievements || 0) },
  ];
  const eqEmoji = catalogItem(profile?.equipped?.emoji);
  return {
    year: r.year,
    nickname: profile?.nickname || 'Igralec',
    emoji: eqEmoji?.kind === 'emoji' ? eqEmoji.value : (profile?.avatar?.emoji || '🙂'),
    color: profile?.avatar?.color || '#ffd23f',
    stats,
    estimated: !!(r.estimated?.games),
  };
}

/**
 * Nariše kartico na canvas (1080×1920). Deluje tudi s sistemskimi pisavami (brez nalaganja).
 * @param {{width:number,height:number,getContext:Function}} canvas
 * @param {ReturnType<typeof cardData>} d
 */
export function drawCard(canvas, d) {
  canvas.width = CARD_W;
  canvas.height = CARD_H;
  const c = canvas.getContext('2d');
  const W = CARD_W, H = CARD_H;
  const font = (w, px) => `${w} ${px}px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`;
  const bg = c.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#1a0b3a');
  bg.addColorStop(0.55, '#090a1a');
  bg.addColorStop(1, '#0b2a3a');
  c.fillStyle = bg;
  c.fillRect(0, 0, W, H);
  // okrasni krogi
  const blobs = [[160, 260, 260, 'rgba(255,79,216,.22)'], [940, 520, 320, 'rgba(111,211,255,.18)'], [200, 1680, 360, 'rgba(255,210,63,.14)']];
  for (const [x, yy, r, col] of blobs) { c.fillStyle = col; c.beginPath(); c.arc(x, yy, r, 0, Math.PI * 2); c.fill(); }

  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillStyle = '#ffd23f';
  c.font = font(800, 54);
  c.fillText('MINI GAMES', W / 2, 150);
  c.fillStyle = '#f4f8ff';
  c.font = font(900, 120);
  c.fillText(`Moje leto ${d.year}`, W / 2, 290);

  // avatar
  c.fillStyle = d.color;
  c.beginPath(); c.arc(W / 2, 520, 150, 0, Math.PI * 2); c.fill();
  c.lineWidth = 12; c.strokeStyle = '#f4f8ff'; c.stroke();
  c.font = font(400, 170);
  c.fillStyle = '#000';
  c.fillText(d.emoji, W / 2, 530);
  c.fillStyle = '#f4f8ff';
  c.font = font(800, 76);
  c.fillText(String(d.nickname).slice(0, 16), W / 2, 760);

  // pet številk
  const top = 880, rowH = 180;
  d.stats.slice(0, 5).forEach((s, i) => {
    const yy = top + i * rowH;
    c.fillStyle = 'rgba(255,255,255,.07)';
    roundRect(c, 110, yy, W - 220, rowH - 30, 28);
    c.fill();
    c.textAlign = 'left';
    c.fillStyle = '#c9cbe6';
    c.font = font(600, 36);
    c.fillText(s.label.toUpperCase(), 160, yy + 42);
    c.fillStyle = ['#6fd3ff', '#39ff88', '#ff4fd8', '#ff7a1a', '#ffd23f'][i];
    c.font = font(900, 70);
    c.fillText(fitText(c, s.value, W - 320), 160, yy + 102);
  });
  c.textAlign = 'center';
  c.fillStyle = '#8a8db3';
  c.font = font(500, 34);
  c.fillText(d.estimated ? 'Del podatkov je ocena (pred uvedbo dnevnika iger).' : 'Igraj z nami: mini games', W / 2, H - 90);
  return canvas;
}

function fitText(c, text, max) {
  let t = String(text);
  if (!c.measureText) return t;
  while (t.length > 3 && c.measureText(t).width > max) t = t.slice(0, -2) + '…';
  return t;
}

function roundRect(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}

/**
 * Javni profil (offline; isti izračun kot SQL public_profile): statistika, rekordi, redkost dosežkov.
 * Brez kovancev. logs = play_log, scores = game_scores, ach = vsi dosežki, inventory = { uid: { item: … } }.
 * @returns {null|{id, games, days_played, log_start, fav_game, items, achievements, players, records, ach_stats}}
 */
export function publicProfileLocal({ uid, logs = [], scores = [], ach = [], inventory = {}, profiles = {}, asc = [] }) {
  if (!uid || !profiles[uid]) return null;
  const mine = logs.filter(l => l.user_id === uid);
  const byGame = new Map();
  for (const l of mine) byGame.set(l.game, (byGame.get(l.game) || 0) + 1);
  const fav = [...byGame].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))[0];
  const stats = new Map();
  for (const a of ach) { const k = a.game + ':' + a.key; stats.set(k, (stats.get(k) || 0) + 1); }
  const records = recapRanks(scores, asc).filter(r => r.user_id === uid)
    .map(({ game, best, rnk, total }) => ({ game, best, rank: rnk, total }))
    .sort((a, b) => a.rank - b.rank || b.total - a.total || (a.game < b.game ? -1 : 1));
  const days = logs.map(l => l.day).filter(Boolean).sort();
  return {
    id: uid,
    games: mine.length,
    days_played: new Set(mine.map(l => l.day)).size,
    log_start: days[0] || null,
    fav_game: fav ? { game: fav[0], n: fav[1] } : null,
    items: Object.keys(inventory[uid] || {}).length,
    achievements: ach.filter(a => a.user_id === uid).length,
    players: Object.values(profiles).filter(p => p?.kind !== 'naprava').length,   // brez naprav (TV)
    records,
    ach_stats: [...stats].map(([k, holders]) => { const i = k.indexOf(':'); return { game: k.slice(0, i), key: k.slice(i + 1), holders }; }),
  };
}
