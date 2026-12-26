// LANE WARS — report.js: kaj partija pošlje v hub (XP, kovanci, lestvica, dogodki nalog, dosežki). Do objave je izklopljeno (LIVE = false).
/* Ob objavi (faza 04, »Objava«, korak 2): LIVE = true, "status": "live" v games.json, ACH v shared/achievements.js in QUESTS v games.json. Test pazi, da se LIVE in stanje ujemata. */
export const LIVE = false;

const XP = { lahko: 1, srednje: 1.5, tezko: 2 };
export const ACH = [
  ['prva-zmaga', 'Prva baza pade', '🏹', 'Premagaj AI.', 'napredek'],
  ['vesolje', 'Od kija do laserja', '🚀', 'V eni partiji pridi od kamene dobe do vesolja.', 'napredek'],
  ['tezko', 'Trd nasprotnik', '💪', 'Premagaj AI na težavnosti Težko.', 'mojstrstvo'],
  ['brez-stolpov', 'Napad je obramba', '⚔️', 'Zmagaj brez postavljenega stolpa.', 'mojstrstvo'],
  ['zgodnja-doba', 'Napredek je precenjen', '🦴', 'Začni v kameni dobi in zmagaj, preden prideš čez srednji vek.', 'mojstrstvo'],
  ['nedotaknjen', 'Niti praske', '🏰', 'Zmagaj z vsaj 90 % HP baze.', 'mojstrstvo'],
  ['kovac', 'Mojster kovač', '🔨', 'Zmagaj z enim razredom na najvišji stopnji kovačnice.', 'mojstrstvo'],
  ['prodano', 'Vse na prodaj', '🪙', 'Postavi stolp, prodaj vse stolpe in zmagaj.', 'mojstrstvo'],
];
export const QUESTS = [
  { id: 'play', tier: 'e', text: 'Odigraj partijo Lane wars', event: 'play:lane-wars', target: 1 },
  { id: 'enote-50', tier: 'm', text: 'V Lane wars premagaj 50 enot', event: 'lane-wars:kills', target: 50 },
  { id: 'vesolje', tier: 'm', text: 'V Lane wars doseži vesoljsko dobo', event: 'lane-wars:doba', target: 1, cmp: 'gte', goal: 5 },
  { id: 'w-zmage-3', tier: 'w', text: 'Ta teden trikrat zmagaj v Lane wars', event: 'lane-wars:zmaga', target: 3 },
];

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
  for (const key of r.ach) { const a = ACH.find((x) => x[0] === key); await hub.unlock(key, { title: a[1], icon: a[2] }); }
  return true;
}
