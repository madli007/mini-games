// LANE WARS — report.js: kaj partija pošlje v hub (XP, kovanci, lestvica, dogodki nalog, dosežki). Dosežki so v shared/achievements.js, naloge v games.json.
// LIVE se mora ujemati s stanjem igre v games.json (test).
export const LIVE = true;

const XP = { lahko: 1, srednje: 1.5, tezko: 2 };

/** Povzetek za hub. tally = createTally strani 0; daily = { day, score, counts } ali null. Čista funkcija. */
export function reportOf(st, tally, level, daily = null, startEra = 0) {
  const me = st.sides[0], won = st.winner === 0, ach = [], add = (key, yes) => { if (yes) ach.push(key); };
  add('prva-zmaga', won); add('vesolje', startEra === 0 && me.era === 4); add('tezko', won && level === 'tezko');
  add('brez-stolpov', won && !tally.built); add('zgodnja-doba', won && startEra === 0 && me.era <= 1); add('nedotaknjen', won && me.base * 10 >= me.maxBase * 9);
  add('kovac', won && Object.values(me.smith).some((n) => n >= 3)); add('prodano', won && tally.built > 0 && me.towers.every((w) => !w));
  return {
    game: { won, players: 1, score: daily?.counts ? daily.score : null, daily: !!daily?.counts }, xp: 20 + (won ? 40 * XP[level] : 0),
    submit: daily?.counts ? { score: daily.score, seed: daily.day, meta: { won, doba: me.era + 1 } } : null, ach,
    events: [['lane-wars:kills', 1, Math.min(100, me.stats.kills)], ['lane-wars:doba', me.era + 1, 1], ...(won ? [['lane-wars:zmaga', 1, 1]] : [])].filter((e) => e[2] > 0),
  };
}

export async function send(hub, r, live = LIVE) {
  if (!live) return false;
  if (r.submit) await hub.submitScore(r.submit.score, { seed: r.submit.seed, meta: r.submit.meta });
  await hub.reportGame(r.game);
  for (const [name, value, times] of r.events) await hub.reportEvent(name, value, { times });
  await hub.awardXp(r.xp, 'lane-wars');
  for (const key of r.ach) await hub.unlock(key);
  return true;
}
