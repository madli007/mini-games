/* =====================================================================
   Testni podatki za letni povzetek (prompt 50).
   - recapFixture(uid, year): fiksni dnevnik + lestvice + kovanci + dosežki (deterministično)
   - seedRecapFixture(S, uid, year): zapiše jih v lokalne zbirke offline adapterja
     (recap.html?offline=1&debug=1&datum=2026-12-27). Prejšnje testne vrstice (id 'fx-…') zamenja.
   Pričakovano (year 2026): najljubša Skoki (54), niz 37 dni (20. 11.–26. 12.), ura 21, soigralka Ana (3 sobe),
   igre pred 30. 11. so ocena (Krogla: 3 na dan iz kovancev, 2 iz lestvice → 3).
   ===================================================================== */

const pad = n => String(n).padStart(2, '0');
const addDay = (d, k) => { const t = new Date(Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10) + k)); return t.toISOString().slice(0, 10); };
/** Ljubljanski čas novembra/decembra = UTC+1. */
const lj = (day, h, m = 0) => { const t = new Date(Date.UTC(+day.slice(0, 4), +day.slice(5, 7) - 1, +day.slice(8, 10), h - 1, m)); return t.toISOString(); };

export const FX = { ana: 'fx-ana', bor: 'fx-bor' };

export function recapFixture(uid, year = 2026) {
  const logs = [], scores = [], ach = [];
  const ledger = { [uid]: [], [FX.ana]: [], [FX.bor]: [] };
  let n = 0;
  const id = () => `fx-${++n}`;
  const log = (u, day, game, h, m, extra = {}) => logs.push({ id: id(), user_id: u, day, game, players: 1, won: false, score: null, room: null, created_at: lj(day, h, m), ...extra });
  // pred uvedbo dnevnika (20.–29. 11.): Krogla — 2 rezultata na lestvici, 3 vrstice kovancev na dan (ocena = 3)
  for (let i = 0; i < 10; i++) {
    const day = addDay(`${year}-11-20`, i);
    for (let k = 0; k < 2; k++) scores.push({ id: id(), game: 'krogla', user_id: uid, score: 1000 + i * 10 + k, seed: null, meta: {}, created_at: lj(day, 17, k) });
    for (let k = 0; k < 3; k++) ledger[uid].push({ day, amount: 4, reason: 'game', ref: 'krogla', created_at: lj(day, 17, 10 + k) });
  }
  // dnevnik (30. 11.–26. 12.): vsak dan 2× Skoki ob 21.30
  for (let i = 0; i < 27; i++) {
    const day = addDay(`${year}-11-30`, i);
    log(uid, day, 'skoki', 21, 30);
    log(uid, day, 'skoki', 21, 40, { score: 2000 + i });
    ledger[uid].push({ day, amount: 8, reason: 'game', ref: 'skoki', created_at: lj(day, 21, 41) });
  }
  scores.push({ id: id(), game: 'skoki', user_id: uid, score: 5000, seed: null, meta: {}, created_at: lj(`${year}-12-02`, 21, 40) });
  scores.push({ id: id(), game: 'skoki', user_id: FX.ana, score: 4000, seed: null, meta: {}, created_at: lj(`${year}-12-02`, 21, 41) });
  scores.push({ id: id(), game: 'reakcija', user_id: uid, score: 250, seed: null, meta: {}, created_at: lj(`${year}-12-03`, 10) });
  scores.push({ id: id(), game: 'reakcija', user_id: FX.ana, score: 210, seed: null, meta: {}, created_at: lj(`${year}-12-03`, 11) });
  log(uid, `${year}-12-03`, 'reakcija', 10, 0);
  // sobe: z Ano 3 skupne (ena zmaga), z Borom 1
  const rooms = [['ABCD', `${year}-12-05`, [FX.ana, FX.bor]], ['EFGH', `${year}-12-06`, [FX.ana]], ['JKLM', `${year}-12-12`, [FX.ana]]];
  rooms.forEach(([room, day, others], i) => {
    log(uid, day, 'ladjice', 23, 10, { room, players: others.length + 1, won: i === 0 });
    for (const o of others) log(o, day, 'ladjice', 23, 10, { room, players: others.length + 1, won: i !== 0 });
  });
  // Ana igra še sama ponoči (nočna ptica), Bor ima le 1 igro (ni v skupnem pregledu)
  for (let i = 0; i < 6; i++) log(FX.ana, addDay(`${year}-12-01`, i), 'herodle', 23, 30);
  // kovanci: nakupi
  ledger[uid].push({ day: `${year}-12-10`, amount: -250, reason: 'buy', ref: 'frame-neon-pink', created_at: lj(`${year}-12-10`, 12) });
  ledger[uid].push({ day: `${year}-12-11`, amount: -60, reason: 'buy', ref: 'badge-star', created_at: lj(`${year}-12-11`, 12) });
  const inventory = { [uid]: {
    'frame-neon-pink': { acquired_at: lj(`${year}-12-10`, 12), source: 'buy' },
    'badge-star': { acquired_at: lj(`${year}-12-11`, 12), source: 'buy' },
  } };
  // dosežki: »Prva krv« ima samo uid, »Prvi skok« imajo vsi
  ach.push({ user_id: uid, game: 'ladjice', key: 'prva-krv', title: 'Prva krv', icon: '🩸', unlocked_at: lj(`${year}-12-05`, 23, 20) });
  for (const u of [uid, FX.ana, FX.bor]) ach.push({ user_id: u, game: 'skoki', key: 'prvi-skok', title: 'Prvi skok', icon: '🎿', unlocked_at: lj(`${year}-12-01`, 21, 31) });
  const profiles = {
    [uid]: { id: uid, nickname: 'Testni', avatar: { emoji: '🦊', color: '#ff4fd8' }, xp: 2000, coins: 100, equipped: {}, streak: 3, best_streak: 37 },
    [FX.ana]: { id: FX.ana, nickname: 'Ana', avatar: { emoji: '🐼', color: '#6fd3ff' }, xp: 500, coins: 0, equipped: {}, streak: 0, best_streak: 6 },
    [FX.bor]: { id: FX.bor, nickname: 'Bor', avatar: { emoji: '🐸', color: '#39ff88' }, xp: 100, coins: 0, equipped: {}, streak: 0, best_streak: 1 },
  };
  return { logs, scores, ledger, ach, inventory, profiles };
}

/**
 * Zapiše testne podatke v lokalne zbirke (samo offline, za ročni pregled recap.html).
 * Obstoječi profil igralca ostane (doda se le, če ga ni); gostujoča profila Ana in Bor se dodata.
 */
export function seedRecapFixture(S, uid, year = 2026) {
  const fx = recapFixture(uid, year);
  const isFx = r => String(r.id || '').startsWith('fx-') || String(r.user_id || '').startsWith('fx-');
  S.update('db:play_log', rows => [...rows.filter(r => !isFx(r)), ...fx.logs], []);
  S.update('db:scores', rows => [...rows.filter(r => !isFx(r)), ...fx.scores], []);
  S.update('db:ach', rows => [...rows.filter(r => !String(r.user_id).startsWith('fx-') && !(r.user_id === uid && fx.ach.some(a => a.user_id === uid && a.game === r.game && a.key === r.key))), ...fx.ach], []);
  S.update('db:ledger', all => {
    const mine = (all[uid] || []).filter(l => !fx.ledger[uid].some(f => f.created_at === l.created_at && f.reason === l.reason));
    return { ...all, [uid]: [...mine, ...fx.ledger[uid]], [FX.ana]: fx.ledger[FX.ana], [FX.bor]: fx.ledger[FX.bor] };
  }, {});
  S.update('db:inventory', all => ({ ...all, [uid]: { ...(all[uid] || {}), ...fx.inventory[uid] } }), {});
  S.update('db:profiles', all => ({ ...all, [FX.ana]: fx.profiles[FX.ana], [FX.bor]: fx.profiles[FX.bor], [uid]: all[uid] || fx.profiles[uid] }), {});
  return fx;
}

export { pad };
