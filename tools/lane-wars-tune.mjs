// Lane wars: ravnovesje — boti proti botom v enem procesu (matrika osebnosti in težavnosti, enovrstne vojske, trikotnik, trajanje, moč enot).
//   node tools/lane-wars-tune.mjs            poln zagon (~2 min)
//   node tools/lane-wars-tune.mjs --hitro    manj partij (~40 s)
//   --samo dvoboj --zemljevid prelazi    pari ljudstev za dvoboj na enem zemljevidu (~2 min, meja 40–60 zahteva dovolj partij; --par gorjani:brodarji samo en par, --hitro grobo)
//   --samo matrika,tezavnost,vojska,trikotnik,vzorci,igralec,enote,nalozbe,dnevni,zemljevidi,ljudstva,kampanja,drevo,dvoboj,hash   samo izbrani sklopi (hash = samo spodnja vrstica; ljudstva še --pari, --enote ali --ponavljanje za en del) · --seme 1 · --n 1.5 (faktor števila partij) · --zemljevid prelazi (sklop zemljevidi samo za enega) · --bitka 1-3 ali --poglavje 1 (sklop kampanja), --moje gorjani (ljudstvo igralca), --drevo (igralec ima polno drevo)
import { RULES as R, UNITS, TOWERS, ERAS, sec } from '../games/lane-wars/balance.js';
import { createState, step, spawn, hashState } from '../games/lane-wars/sim.js';
import { check } from '../games/lane-wars/commands.js';
import { createAi, playMatch, value, PERSONAS, LEVELS } from '../games/lane-wars/ai.js';
import { dailyOf, dailyScore } from '../games/lane-wars/daily.js';
import { MAPS, mapOpts } from '../games/lane-wars/maps.js';
import { FACTIONS, FACTION_IDS } from '../games/lane-wars/factions.js';
import { unitsOf } from '../games/lane-wars/mods.js';
import { MISSIONS, missionOpts, isBoss } from '../games/lane-wars/missions.js';
import { starsOf } from '../games/lane-wars/campaign.js';
import { VEJE, modsOf, ocisti, porabljeno } from '../games/lane-wars/tech.js';
import { createTally } from '../games/lane-wars/stats.js';
import { human, bought as elites } from './lib/lane-wars-igralec.mjs';
import { opravilo } from './lib/napredek.mjs';

opravilo('simulacija', 'Lane wars: ravnovesje');   // napredek v Orodjarni

const args = process.argv.slice(2), arg = (k, d) => { const i = args.indexOf('--' + k); return i < 0 ? d : args[i + 1]; };
const fast = args.includes('--hitro'), SEED = +arg('seme', 1), Q = +arg('n', 1) * (fast ? 0.3 : 1), only = arg('samo', '').split(',').filter(Boolean);
const on = (k) => !only.length || only.includes(k), t0 = Date.now();
const pct = (x, n) => (n ? Math.round(100 * x / n) : 0), mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const sorted = (a) => [...a].sort((x, y) => x - y), q = (a, p) => sorted(a)[Math.min(a.length - 1, Math.floor(a.length * p))] ?? 0;
const row = (good, name, val, goal) => console.log(`${good ? '✅' : '❌'} ${name}: ${val}  [cilj ${goal}]`);
const types = Object.keys(PERSONAS), levels = Object.keys(LEVELS);
// Drevo znanja: vse (izbira A), veja do konca, po širini z danim Znanjem.
const veja = (i, ab = 0) => VEJE[i].stopnje.map((s) => (s[ab] || s[0]).id), polno = (ab = 0) => VEJE.flatMap((_, i) => veja(i, ab)), poSirini = (znanje) => ocisti([0, 1, 2, 3, 4].flatMap((k) => VEJE.map((_, i) => veja(i)[k])), znanje);
let games = 0, steps = 0, simMs = 0;
const match = (a, b, each, from) => { const t = performance.now(), st = playMatch(a, b, each, from); simMs += performance.now() - t; games++; steps += st.t; return st; };
/** Delež zmag A (neodločeno = pol), strani izmenično. mk(stran, seme, i) → AI. */
function rate(mkA, mkB, n, from) {
  let w = 0; n = Math.max(6, Math.round(n));
  for (let i = 0; i < n; i++) {
    const s = i % 2, a = mkA(s, SEED * 1000 + i * 7 + 1, i), b = mkB(1 - s, SEED * 1000 + i * 7 + 2, i), r = match(s ? b : a, s ? a : b, undefined, from?.(i)).winner;
    w += r < 0 ? 0.5 : r === s ? 1 : 0;
  }
  return pct(w, n);
}
/** Števec deležev po stezah. */
const pctOf = (n) => { let c = Array(n).fill(0); return { add: (l) => c[l]++, take: () => { const all = c.reduce((a, b) => a + b, 0), r = c.map((x) => pct(x, all)); c = Array(n).fill(0); return r; } }; };
// Vodstvo: delež baze (1 % = 10 zlata), vrednost vojske, stolpov in dobe.
const lead = (st) => { const v = st.sides.map((s) => 1000 * s.base / s.maxBase + value(s.units) + s.towers.reduce((n, w) => n + (w ? TOWERS[w.k].cost : 0), 0) + s.era * 400); return Math.sign(v[0] - v[1]); };
console.log(`Lane wars — ravnovesje, seme ${SEED}, faktor ${Q.toFixed(2)}`);

if (on('vojska')) {
  const mix = ['oklep', 'pehota', 'strelec'], orders = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]].map((o) => o.map((x) => mix[x]));
  // Brez naložb (kovačnica v enem razredu je v vzorcih). Stalen vrstni red je ena sama partija, zato izmenično vseh šest vrstnih redov.
  const comp = (o, era) => (s, k, i) => createAi(s, 'napadalec', 'tezko', k, { only: o || orders[(i >> 1) % 6], noTowers: true, noEvolve: !era, noInvest: true });
  for (const era of [0, 1]) {
    const m = mix.map((c) => [c, rate(comp(null, era), comp([c], era), 60 * Q)]);
    // Čez vse dobe pehota ne šteje: vojska s stalnim vrstnim redom ni ne igralec ne AI; pravo vprašanje meri sklop »igralec« (faza 04c).
    row(m.every((x) => x[1] >= 65 || (era && x[0] === 'pehota')), `Mešana proti enovrstni (${era ? 'vse dobe' : '1. doba'})`, m.map((x) => x.join(' ')).join(' · '), era ? '≥ 65, pehota samo za podatek' : '≥ 65');
    const a = mix.map((c) => [c, rate((s, k) => createAi(s, 'napadalec', 'tezko', k, { noTowers: true, noEvolve: !era }), comp([c], era), 60 * Q)]);
    row(a.every((x) => x[1] >= 65), `Prilagodljivi AI proti enovrstni (${era ? 'vse dobe' : '1. doba'})`, a.map((x) => x.join(' ')).join(' · '), '≥ 65');
  }
  const w = rate((s, k) => createAi(s, 'zbiralec', 'tezko', k, { noTowers: true }), (s, k) => createAi(s, 'napadalec', 'tezko', k, { noTowers: true }), 200 * Q);
  row(w >= 35 && w <= 65, 'Varčevanje za skupino proti sprotnemu pošiljanju (brez stolpov)', `${w} %`, '35–65');
}

if (on('trikotnik')) {
  /** Spopad: isto zlato, vojski korakata druga proti drugi. */
  const duel = (ua, ub, gold, k) => {
    const st = createState();
    [ua, ub].forEach((u, i) => { for (let n = Math.min(R.cap, Math.max(1, Math.round(gold / UNITS[u].cost))), j = 0; j < n; j++) spawn(st, i, u, 4000 - j * 350 - (k * 53 + i * 19) % 90); });
    while (st.sides[0].units.length && st.sides[1].units.length && st.t < sec(240)) step(st);
    return st.sides[0].units.length ? 1 : 0;
  };
  ERAS.forEach((E, e) => {
    const of = (c) => E.units.find((u) => UNITS[u].cls === c && !UNITS[u].elite), out = [];
    for (const [a, b] of [['pehota', 'oklep'], ['oklep', 'strelec'], ['strelec', 'pehota']]) {
      let w = 0, n = 0;
      for (let gm = 6; gm <= 15; gm++) for (let k = 0; k < 4; k++) { w += duel(of(a), of(b), gm * UNITS[E.units[0]].cost * 2, k); n++; }
      out.push([`${a}>${b}`, pct(w, n)]);
    }
    row(out.every((x) => x[1] >= 60), `Trikotnik, doba ${e + 1}`, out.map((x) => x.join(' ')).join(' · '), '≥ 60');
  });
}

if (on('matrika')) {
  for (const lv of fast ? ['tezko'] : levels) {
    const dur = [], eras = [], evo = [[], [], [], []], wins = {}; let fell = 0, n = 0, led = 0, ledN = 0;
    for (const a of types) for (const b of types) for (let i = 0; i < Math.max(4, Math.round(40 * Q)); i++) {
      let snap = 0;
      const st = match(createAi(0, a, lv, SEED * 1000 + i * 5 + 1), createAi(1, b, lv, SEED * 1000 + i * 5 + 3), (x) => { if (x.t === sec(180)) snap = lead(x); });
      n++; dur.push(st.t / 20); if (st.reason === 'baza') fell++;
      if (snap && st.winner >= 0) { ledN++; if ((snap > 0 ? 0 : 1) === st.winner) led++; }
      for (const s of st.sides) { eras.push(s.era + 1); s.stats.evolveAt.forEach((t, k) => evo[k].push(t / 20)); }
      if (a !== b) { const k = [a, b].sort(), w = wins[k.join(':')] ||= [0, 0]; w[1]++; w[0] += st.winner < 0 ? 0.5 : [a, b][st.winner] === k[0] ? 1 : 0; }
    }
    const med = q(dur, 0.5), avg = eras.reduce((x, y) => x + y, 0) / eras.length, lp = pct(led, ledN), duo = Object.entries(wins).map(([k, w]) => [k, pct(...w)]);
    console.log(`— ${LEVELS[lv].name} (${n} partij)`);
    row(fell / n >= 0.9, 'Baza pade pred 10:00', `${pct(fell, n)} %`, '≥ 90');
    row(med >= 300 && med <= 480, 'Srednje trajanje', `${mmss(med)} (10–90 %: ${mmss(q(dur, 0.1))}–${mmss(q(dur, 0.9))})`, '5–8 min');
    row(lp >= 55 && lp <= 75, 'Kdor vodi pri 3:00, zmaga', `${lp} %`, '55–75');
    row(duo.every((x) => x[1] >= 30 && x[1] <= 70), 'Osebnosti med seboj', duo.map((x) => x.join(' ')).join(' · '), '30–70');
    row(avg >= 4, 'Dosežena doba v povprečju', `${avg.toFixed(1)}; nova doba ob ${evo.map((e) => mmss(q(e, 0.5))).join(', ')}`, '≥ 4');
  }
}

if (on('tezavnost')) {
  for (const [a, b] of [['srednje', 'lahko'], ['tezko', 'srednje']]) {
    const by = types.map((t) => [t, rate((s, k) => createAi(s, t, a, k), (s, k, i) => createAi(s, types[(i >> 1) % 3], b, k), 100 * Q)]);
    const all = Math.round(by.reduce((n, x) => n + x[1], 0) / 3);
    row(all >= 70 && all <= 90, `${LEVELS[a].name} proti ${LEVELS[b].name}`, `${all} % (${by.map((x) => x.join(' ')).join(' · ')})`, '70–90');
  }
}

  /* »Igralec«, ki ves čas ponavlja isti vrstni red enot (0 pehota, 1 strelec, 2 oklep, 3 elita): nova doba takoj, napad pri dveh enotah, brez stolpov.
     Ujame prevladujočo taktiko, ki je AI-ji med seboj ne pokažejo (najdeno v fazi 02: sama elita je premagala Težko v 100 %). */
  // smith: razredi, v katere vlaga (najprej rudnik do 2:00, nato kovačnica od 1:30 naprej), če nasprotnik ni pred bazo.
  // own: namesto seq v vsaki dobi enota ljudstva (izmenično z enotami iz seq, če jih je kaj).
  const bot = (side, seq, smith, own) => { let n = 0; return { think(st) {
    const out = [], units = unitsOf(st.sides[side]), safe = !st.sides[1 - side].units.some((u) => u.x > 6500);
    if (smith && safe) for (const c of [st.t < sec(120) && { t: 'mine', side }, st.t > sec(90) && smith.map((cls) => ({ t: 'smith', side, cls })).find((x) => st.sides[side].smith[x.cls] < 3)]) {
      if (!c) continue; const why = check(st, c); if (!why) return [c]; if (why === 'Premalo zlata' && st.sides[side].units.length > 2) return [];
    }
    if (!check(st, { t: 'evolve', side })) return [{ t: 'evolve', side }];
    if (st.sides[1 - side].units.length > 1 && !check(st, { t: 'special', side })) out.push({ t: 'special', side });
    const list = own ? [units.findIndex((u) => UNITS[u].faction), ...seq] : seq, c = { t: 'train', side, u: units[list[n % list.length]] };
    if (!check(st, c)) { out.push(c); n++; }
    return out;
  } }; };
if (on('vzorci')) {
  const S = { pehota: [0], strelec: [1], oklep: [2], elita: [3], 'elita+strelec': [3, 1], 'oklep+strelec': [2, 1], 'oklep+2 strelca': [2, 1, 1], 'pehota+strelec': [0, 1], 'vse po vrsti': [2, 1, 0, 3] };
  for (const [lv, max] of [['srednje', 75], ['tezko', 50]]) {
    const smart = { 'pehota+kov.': [[0], ['pehota']], 'oklep+kov.': [[2], ['oklep']], 'elita+kov.': [[3], ['oklep']], 'oklep+strelec+kov.': [[2, 1], ['oklep', 'strelec']] };
    const r = [...Object.entries(S).map(([k, seq]) => [k, [seq]]), ...Object.entries(smart)].map(([k, a]) => [k, rate((s) => bot(s, ...a), (s, k2, i) => createAi(s, types[(i >> 1) % 3], lv, k2), 60 * Q)]);
    row(r.every((x) => x[1] <= max), `Ponavljanje istega proti ${LEVELS[lv].name}`, r.map((x) => x.join(' ')).join(' · '), '≤ ' + max);
  }
}

if (on('igralec')) {
  // Smiseln igralec (tools/lib/lane-wars-igralec.mjs): razlikuje se samo, KAJ pošilja. Ali človek lahko zmaguje samo s pehoto in ali se mu elita splača?
  const mixed = { what: 'mesano', smith: 'oklep' };
  const W = { pehota: { what: [0] }, 'pehota v skupinah': { what: [0], group: 4 }, 'pehota 3:1 strelec': { what: [0, 0, 0, 1], group: 3 }, 'pehota 3:1 oklep': { what: [0, 0, 0, 2], group: 3 }, mešano: mixed, 'mešano v skupinah': { what: 'mesano', smith: 'strelec', group: 4 }, 'mešano+elite': { ...mixed, elite: [0, 1, 2, 3, 4] } };
  for (const [lv, max] of [['srednje', 100], ['tezko', 50]]) {   // Srednje premaga vsak smiseln igralec; pomembno je, da pehota ni boljša od mešane
    const r = Object.entries(W).map(([k, w]) => [k, rate((s, x) => human(s, x, w), (s, x, i) => createAi(s, types[(i >> 1) % 3], lv, x), 150 * Q)]);
    row(Math.max(r[0][1], r[1][1]) <= Math.min(max, 10 + Math.max(r[4][1], r[5][1])), `Smiseln igralec proti ${LEVELS[lv].name}`, r.map((x) => x.join(' ')).join(' · '), `sama pehota največ 10 nad mešano, ≤ ${max}`);
  }
  const versus = ['pehota', 'pehota v skupinah'].map((k) => [k, rate((s, x) => human(s, x, W['mešano v skupinah']), (s, x) => human(s, x, W[k]), 200 * Q)]);
  row(versus.every((x) => x[1] >= 60), 'Smiseln mešani igralec proti istemu s samo pehoto', versus.map((x) => x.join(' ')).join(' · '), '≥ 60');
  // Elita ene dobe (vsaka četrta enota) proti istemu igralcu brez nje.
  const el = [0, 1, 2, 3, 4].map((e) => { const u = ERAS[e].units[3]; elites[u] = 0; const n = Math.round(200 * Q), w = rate((s, x) => human(s, x, { ...mixed, elite: [e] }), (s, x) => human(s, x, mixed), n); return [u, w, (elites[u] / n).toFixed(1)]; });
  row(el.every((x) => x[1] >= 45 && x[1] <= 65 && x[2] >= 0.5), 'Igralec z elito ene dobe proti istemu brez nje', el.map((x) => `${x[0]} ${x[1]} (${x[2]}×)`).join(' · '), '45–65, vsaj 0,5× na partijo');
}

if (on('nalozbe')) {
  const buys = {};
  for (const lv of levels) {
    const by = types.map((p) => [p, rate((s, k) => createAi(s, p, lv, k), (s, k) => createAi(s, p, lv, k, { noInvest: true }), 120 * Q)]), all = Math.round(by.reduce((n, x) => n + x[1], 0) / 3);
    row(all >= 50 && all <= 65, `Z naložbami proti brez, ${LEVELS[lv].name}`, `${all} % (${by.map((x) => x.join(' ')).join(' · ')})`, '50–65');
  }
  const only = (kind) => rate((s, k, i) => createAi(s, types[(i >> 1) % 3], 'tezko', k, { style: kind === 'mine' ? { smith: [] } : { mine: [] } }), (s, k, i) => createAi(s, types[(i >> 1) % 3], 'tezko', k, { noInvest: true }), 120 * Q);
  console.log(`   samo rudnik ${only('mine')} % · samo kovačnica ${only('smith')} %`);
  const first = types.map((p) => [p, rate((s, k) => createAi(s, p, 'tezko', k, { style: { mine: [0, 0, 0] } }), (s, k) => createAi(s, 'napadalec', 'tezko', k, { noInvest: true }), 120 * Q)]);
  row(first.every((x) => x[1] <= 55), 'Najprej poln rudnik proti zgodnjemu napadu', first.map((x) => x.join(' ')).join(' · '), '≤ 55');
  for (const p of types) { const st = match(createAi(0, p, 'tezko', SEED), createAi(1, p, 'tezko', SEED + 1)); buys[p] = `rudnik ${st.sides[0].mine}, kovačnica ${Object.values(st.sides[0].smith).join('/')}`; }
  console.log('   primer:', JSON.stringify(buys));
}

if (on('dnevni')) {
  // Težko igra namesto človeka: vsak dan z vsemi tremi osebnostmi; dan brez zmage še z drugimi semeni.
  const days = Math.round(200 * Math.min(1, Q)), wins = [], hard = [], sc = [[], []], by = {}; const D0 = Date.UTC(2026, 11, 28);
  const play = (d, p, k) => { const a = createAi(0, p, 'tezko', k), b = createAi(1, d.persona, d.level, d.seed); return match(a, b, undefined, createState(d.opts)); };
  for (let i = 0; i < days; i++) {
    const d = dailyOf(new Date(D0 + i * 864e5).toISOString().slice(0, 10)); let w = 0;
    types.forEach((p, j) => { const st = play(d, p, i * 9 + j + 1), win = st.winner === 0; if (win) w++; sc[win ? 0 : 1].push(dailyScore(st)); });
    wins.push(w); for (const k of [d.mod.id, 'doba ' + (d.era + 1), d.persona, d.map]) { const x = by[k] ||= [0, 0]; x[0] += w; x[1] += 3; }
    if (!w) { let ok = 0; for (let k = 0; k < 12 && !ok; k++) if (play(d, types[k % 3], 5000 + k).winner === 0) ok = 1; hard.push(`${d.day} ${d.persona}/${d.mod.id}/doba ${d.era + 1}${ok ? '' : ' BREZ ZMAGE'}`); }
  }
  const all = pct(wins.reduce((a, b) => a + b, 0), days * 3);
  row(all >= 60 && all <= 95, `Dnevni izziv (${days} dni), Težko namesto igralca zmaga`, `${all} %`, '60–95');
  row(!hard.some((x) => x.includes('BREZ')), 'Dan brez poti do zmage', `${hard.filter((x) => x.includes('BREZ')).join(', ') || 'noben'}; brez zmage v prvih treh: ${hard.length}`, 'noben');
  row(Math.min(...sc[0]) > Math.max(...sc[1]), 'Točke', `zmaga ${Math.min(...sc[0])}–${Math.max(...sc[0])} (srednje ${q(sc[0], 0.5)}), poraz ${Math.min(...sc[1])}–${Math.max(...sc[1])}`, 'zmaga vedno več');
  console.log('   po delih:', Object.entries(by).map(([k, w]) => `${k} ${pct(...w)}`).join(' · '));
}

if (on('zemljevidi')) {
  // Vsak zemljevid z več stezami posebej: ali partija teče, ali zastava ne odloča in ali se izbira steze splača (--zemljevid id = samo eden).
  for (const id of Object.keys(MAPS).filter((k) => k !== 'ena' && (!arg('zemljevid') || arg('zemljevid') === k))) {
    const M = MAPS[id], n = M.lanes.length, from = (i) => createState(mapOpts(id, { seed: i + 1 })), share = pctOf(n);
    console.log(`— ${M.name}: steze ${M.lanes.join(', ')}${M.flag ? `, zastava +${M.flag.gain} na stezi ${M.flag.lane + 1}` : ''}`);
    for (const lv of ['srednje', 'tezko']) {
      const dur = [], first = [0, 0], own = [0, 0]; let fell = 0, all = 0, turns = 0, army = 0, ticks = 0;
      for (const a of types) for (const b of types) for (let i = 0; i < Math.max(4, Math.round(24 * Q)); i++) {
        let took = -1, last = -1;
        const st = match(createAi(0, a, lv, SEED * 1000 + i * 5 + 1), createAi(1, b, lv, SEED * 1000 + i * 5 + 3), (x) => {
          const o = x.flag?.owner ?? -1; if (o >= 0 && took < 0) took = o; if (o !== last) { if (last >= 0) turns++; last = o; }
          if (o >= 0) own[1]++; ticks++; army += x.sides[0].units.length + x.sides[1].units.length;
          for (const s of x.sides) for (const u of s.units) if (!u.seen) { Object.defineProperty(u, 'seen', { value: true }); share.add(u.lane); }
        }, from(i));
        all++; dur.push(st.t / 20); if (st.reason === 'baza') fell++;
        if (took >= 0) { first[1]++; first[0] += st.winner < 0 ? 0.5 : st.winner === took ? 1 : 0; }
      }
      const med = q(dur, 0.5), sh = share.take();
      row(fell / all >= 0.9 && med >= 300 && med <= 480, `${LEVELS[lv].name}: baza pade · srednje trajanje`, `${pct(fell, all)} % · ${mmss(med)} (10–90 %: ${mmss(q(dur, 0.1))}–${mmss(q(dur, 0.9))}); enot na stezah na stran ${(army / ticks / 2).toFixed(1)}`, '≥ 90 · 5–8 min');
      if (M.flag) row(pct(...first) <= 65, `${LEVELS[lv].name}: prvi prevzem zastave zmaga`, `${pct(...first)} % (menjav na partijo ${(turns / all).toFixed(1)}, zastava ima lastnika ${pct(own[1], ticks)} % časa)`, '≤ 65');
      row(sh.every((x) => x >= (n === 2 ? 20 : 12)), `${LEVELS[lv].name}: delež enot po stezah`, sh.join(' · '), n === 2 ? '≥ 20' : '≥ 12');
    }
    const hard = rate((s, k, i) => createAi(s, types[(i >> 1) % 3], 'tezko', k), (s, k, i) => createAi(s, types[(i >> 3) % 3], 'srednje', k), 200 * Q, from);
    row(hard >= 70 && hard <= 90, 'Težko proti Srednje', `${hard} %`, '70–90');
    const w = { what: 'mesano', smith: 'oklep' }, pick = M.lanes.map((_, l) => rate((s, k) => human(s, k, w), (s, k) => human(s, k, { ...w, lane: l }), 80 * Q, from));
    row(pick.every((x) => x >= 60), 'Igralec, ki stezo izbira, proti istemu na eni (po stezah)', pick.join(' · '), '≥ 60');
    console.log(`   isti igralec proti AI: Srednje ${rate((s, k) => human(s, k, w), (s, k, i) => createAi(s, types[(i >> 1) % 3], 'srednje', k), 100 * Q, from)} · Težko ${rate((s, k) => human(s, k, w), (s, k, i) => createAi(s, types[(i >> 1) % 3], 'tezko', k), 100 * Q, from)}`);
    const inv = levels.map((lv) => [lv, rate((s, k, i) => createAi(s, types[(i >> 1) % 3], lv, k), (s, k, i) => createAi(s, types[(i >> 1) % 3], lv, k, { noInvest: true }), 150 * Q, from)]);
    console.log(`   z naložbami proti brez (za fazo 06): ${inv.map((x) => x.join(' ')).join(' · ')}`);
  }
}

if (on('ljudstva')) {
  // Ljudstva med seboj in proti »brez«, na eni stezi in na Treh prelazih; strani in osebnosti se menjajo. Privzeto 414 partij na par (šum ± 2,5 točke), vedno mnogokratnik 18, da se vse kombinacije osebnosti in strani zvrstijo enako pogosto.
  const n = Math.max(1, Math.round(414 * Q / 18)) * 18, opp = [[0, 1], [0, 2], [1, 2], [0, null], [1, null], [2, null]].map((p) => p.map((i) => (i === null ? null : FACTION_IDS[i]))), nm = (f) => (f ? FACTIONS[f].name : 'brez');
  const from = (map, a, b) => (i) => createState(mapOpts(map, { seed: i + 1, factions: i % 2 ? [b, a] : [a, b] })), good = (r) => r.every((x) => x[1] >= 45 && x[1] <= 55), show = (r) => r.map((x) => x.join(' ')).join(' · ');
  const vs = (lv) => [(s, k, i) => createAi(s, types[(i >> 1) % 3], lv, k), (s, k, i) => createAi(s, types[Math.floor(i / 6) % 3], lv, k)], w = { what: 'mesano', smith: 'oklep', elite: [1, 2] };
  for (const map of args.includes('--enote') || args.includes('--ponavljanje') ? [] : ['ena', 'prelazi']) {
    if (arg('zemljevid') && arg('zemljevid') !== map) continue;
    // Meja velja za skupni izid obeh težavnosti (polovica partij na Srednje, polovica na Težko); posamezna težavnost je izpisana za občutek, ker se AI-ja razlikujeta.
    const lvs = fast ? ['tezko'] : ['srednje', 'tezko'], by = lvs.map((lv) => opp.map(([a, b]) => [`${nm(a)}:${nm(b)}`, rate(...vs(lv), n, from(map, a, b))]));
    const both = by[0].map(([k], i) => [k, Math.round(by.reduce((x, r) => x + r[i][1], 0) / by.length)]); row(good(both), `${MAPS[map].name}, AI`, show(both), '45–55');
    lvs.forEach((lv, i) => console.log(`   samo ${LEVELS[lv].name}: ${show(by[i])}`));
    const r = opp.map(([a, b]) => [`${nm(a)}:${nm(b)}`, rate((s, k) => human(s, k, w), (s, k) => human(s, k, w), n, from(map, a, b))]); row(good(r), `${MAPS[map].name}, smiseln igralec`, show(r), '45–55');
  }
  if (!args.includes('--pari') && !args.includes('--ponavljanje')) {
    // Vsaka svoja enota posebej: isto ljudstvo z njo proti istemu, ki ima na njenem mestu navadno. Partija se začne v dobi enote (zlato kot v dnevnem izzivu), da enota res odloča.
    const plain = ERAS.map((e) => e.units), bonus = (f) => ({ ...FACTIONS[f], eras: plain });
    const own = FACTION_IDS.flatMap((f) => { const all = FACTIONS[f].eras; FACTIONS[f + '-navadno'] = bonus(f); const r = FACTIONS[f].own.map((u) => {
      const e = UNITS[u].era, el = UNITS[u].elite, m = Math.max(6, Math.round(300 * Q)), h = { ...w, elite: el ? [e] : [] }; elites[u] = 0;
      const gold = [{ target: 'pravila', stat: 'startGold', mul: Math.round(100 * UNITS[plain[e][0]].cost / 50) }], start = (i) => createState({ era: e, mods: [gold, gold], factions: i % 2 ? [f + '-navadno', f] : [f, f + '-navadno'] });
      FACTIONS[f].eras = plain.map((l) => l.map((x) => (x === UNITS[u].for ? u : x)));
      const a = rate((s, k) => human(s, k, h), (s, k) => human(s, k, h), m, start), n = elites[u] / m, b = rate(...vs('tezko'), m, start); return [u, a, b, n.toFixed(1)]; }); FACTIONS[f].eras = all; delete FACTIONS[f + '-navadno']; return r; });
    row(own.every((x) => Math.min(x[1], x[2]) >= 45 && x[3] > 0), 'Svoja enota proti navadni na istem mestu (igralec · AI · kupljena na partijo)', own.map((x) => `${x[0]} ${x[1]}·${x[2]}·${x[3]}×`).join(' | '), '≥ 50 (šum ± 3), kupljena');
  }
  if (!args.includes('--pari') && !args.includes('--enote')) {
    const rep = FACTION_IDS.flatMap((f) => [['sama', []], ['+strelec', [1]], ['+oklep', [2]]].map(([t, seq]) => [`${nm(f)} ${t}`, rate((s) => bot(s, seq, null, true), (s, k, i) => createAi(s, types[(i >> 1) % 3], 'tezko', k), 100 * Q, from('ena', f, null))]));
    row(rep.every((x) => x[1] <= 50), 'Ponavljanje svoje enote proti Težko', show(rep), '≤ 50');
    const os = FACTION_IDS.map((f) => [nm(f), rate((s) => bot(s, [2, 1]), (s, k, i) => createAi(s, types[(i >> 1) % 3], 'tezko', k), 200 * Q, from('ena', f, null))]); row(os.every((x) => x[1] <= 55), 'Oklep + strelec ljudstva proti Težko', show(os), '≤ 55 (brez ljudstva 52)');
  }
}

if (on('drevo')) {
  /* Težko proti Težko z istimi osebnostmi na obeh straneh; razlikuje se samo drevo. n je mnogokratnik 6, da se strani in osebnosti izravnajo (šum ± 2,5 točke pri 420). */
  const n = Math.max(1, Math.round(420 * Q / 6)) * 6;
  const duel = (a, b) => { const mk = (s, k, i) => createAi(s, types[(i >> 1) % 3], 'tezko', k), t = [modsOf(a), modsOf(b)]; return rate(mk, mk, n, (i) => createState({ seed: i + 1, tech: i % 2 ? [t[1], t[0]] : t })); };
  const pol = poSirini(37), full = [0, 1].map((ab) => duel(polno(ab), [])), half = duel(pol, []);
  row(full.every((x) => x >= 65 && x <= 85), 'Polno drevo proti brez (izbire A · izbire B)', full.join(' · '), '65–85');
  row(half >= 55 && half <= 70, `Polovica Znanja proti brez (${porabljeno(pol)}: ${pol.join(' ')})`, `${half} %`, '55–70');
  console.log(`   ena veja proti brez: ${VEJE.map((v, i) => `${v.id} ${duel(veja(i), [])}`).join(' · ')}`);
  const pari = [[0, 1], [0, 2], [1, 2]].map(([a, b]) => [`${VEJE[a].id}:${VEJE[b].id}`, duel(veja(a), veja(b))]);
  row(pari.every((x) => x[1] >= 40 && x[1] <= 60), 'Veja proti veji', pari.map((x) => x.join(' ')).join(' · '), '40–60');
  const ab = VEJE.map((v, i) => [v.id, duel(veja(i, 0), veja(i, 1))]);
  row(ab.every((x) => x[1] >= 40 && x[1] <= 60), 'Izbira A proti B', ab.map((x) => x.join(' ')).join(' · '), '40–60');
  // Veja gospodarstvo s cenejšim rudnikom na obeh straneh: naložb ne sme narediti ugodnejših kot brez nje (04c). Šum je ± 2,5, zato šteje primerjava na istih semenih, ne sama vrednost.
  const [brez, inv] = [[], modsOf(veja(1, 1))].map((g) => rate((s, k, i) => createAi(s, types[(i >> 1) % 3], 'tezko', k), (s, k, i) => createAi(s, types[(i >> 1) % 3], 'tezko', k, { noInvest: true }), n, (i) => createState({ seed: i + 1, tech: [g, g] })));
  row(inv <= brez + 5, 'Z naložbami proti brez, obe strani z vejo gospodarstvo', `${inv} % (brez veje ${brez} %)`, 'največ 5 več');
}

if (on('enote')) {
  // Težko brez ene enote proti Težko z vsemi: čez 50 % pomeni, da enota škodi tistemu, ki jo kupuje.
  // Enota, ki je AI skoraj ne kupi, se tako ne da izmeriti (rezultat je samo šum), zato je izpisana posebej.
  const all = Object.keys(UNITS).filter((u) => !UNITS[u].faction), out = [], bought = {}, before = games;
  const seen = (a) => ({ think(st) { const c = a.think(st); for (const x of c) if (x.t === 'train') bought[x.u] = (bought[x.u] || 0) + 1; return c; } });
  for (const u of all) out.push([u, rate((s, k, i) => createAi(s, types[(i >> 1) % 3], 'tezko', k, { ban: [u] }), (s, k, i) => seen(createAi(s, types[(i >> 1) % 3], 'tezko', k)), 200 * Q)]);
  const per = (u) => (bought[u] || 0) / (games - before), rare = all.filter((u) => per(u) < 0.2), main = out.filter((x) => !rare.includes(x[0]));
  row(main.every((x) => x[1] <= 53), 'Zmage Težko brez enote', main.map((x) => x.join(' ')).join(' · '), '≤ 53');
  console.log(`   ni merljivo, ker jih Težko skoraj ne kupi (na partijo): ${rare.map((u) => `${u} ${per(u).toFixed(2)}`).join(' · ') || '—'}`);
}
if (on('kampanja')) {
  /* Vsako bitko igra pet načinov, ki predstavljajo igralca: smiselni igralec (posamič, v skupinah z elito) in Težko z vsemi tremi osebnostmi; za primerjavo še ponavljanje enega vrstnega reda.
     Cilj velja za najboljšega: 60–95 %, pri šefu 45–85 %. Zvezdica mora biti dosežena vsaj enkrat, »Lažje« ne sme biti težje. */
  const n = Math.max(6, Math.round(24 * Q)), mine = arg('moje', '') || null, tech = args.includes('--drevo') ? modsOf(polno()) : [];
  const ways = { 'igralec': (k) => human(0, k, { what: 'mesano' }), 'igralec v skupinah': (k) => human(0, k, { what: 'mesano', group: 3, elite: [0, 1, 2, 3, 4], smith: 'oklep' }), ...Object.fromEntries(types.map((t) => ['Težko ' + t, (k) => createAi(0, t, 'tezko', k)])) };
  const same = { pehota: [0], strelec: [1], oklep: [2], 'oklep+strelec': [2, 1], 'pehota+strelec': [0, 1] }, none = { think: () => [] };
  const play = (m, me, k, easy) => {
    const tally = createTally(), st = createState(missionOpts(m, { seed: k, faction: mine, easy, tech })), foe = m.foe.persona ? createAi(1, m.foe.persona, m.foe.level, k, m.foe.ai) : none, t = performance.now();
    while (!st.over) { const c = [...me.think(st), ...foe.think(st)]; tally.add(step(st, c), st); }
    simMs += performance.now() - t; games++; steps += st.t; return { st, mask: starsOf(m, st, tally, easy), tally };
  };
  for (const m of MISSIONS.filter((x) => (!arg('bitka', '') || x.id === arg('bitka')) && (!arg('poglavje', '') || x.id.startsWith(arg('poglavje') + '-')))) {
    const got = [0, 0], dur = [], ends = {}, info = { baza: [], izgube: [], uboji: [], elita: [] };
    const res = Object.entries(ways).map(([name, mk]) => {
      let w = 0, e = 0, half = 0;                                // half = navadne zmage na istih semenih kot »Lažje«
      for (let i = 0; i < n; i++) {
        const k = SEED * 1000 + i * 7 + 1, r = play(m, mk(k), k, false), me = r.st.sides[0];
        if (r.mask && i < n / 2) half++;
        if (r.mask) { w++; got.forEach((_, j) => { if (r.mask & 2 << j) got[j]++; }); dur.push(r.st.t / 20); info.baza.push(100 * me.base / me.maxBase); info.izgube.push(me.stats.lost); info.uboji.push(me.stats.kills); info.elita.push(Object.entries(r.tally.sent).reduce((a, [u, x]) => a + (UNITS[u].elite ? x : 0), 0)); }
        else ends[r.st.reason] = (ends[r.st.reason] || 0) + 1;
        if (i < n / 2 && play(m, mk(k), k, true).mask) e++;
      }
      return [name, pct(w, n), e, half];
    });
    const rep = Object.entries(same).map(([name, seq]) => { let w = 0; for (let i = 0; i < n / 2; i++) { const k = SEED * 1000 + i * 7 + 1; if (play(m, bot(0, seq), k, false).mask) w++; } return [name, pct(w, Math.ceil(n / 2))]; });
    const best = Math.max(...res.map((x) => x[1])), [lo, hi] = isBoss(m) ? [45, 85] : [60, 95], mid = (a) => Math.round(q(a, 0.5)), wins = dur.length;
    console.log(`— ${m.id} ${m.name} (${m.goal.t})`);
    row(best >= lo && best <= hi, 'Zmage', res.map((x) => `${x[0]} ${x[1]}`).join(' · '), `najboljši ${lo}–${hi}`);
    row(res.every((x) => x[2] >= x[3] - 1) && res.reduce((a, x) => a + x[2] - x[3], 0) >= 0, `»Lažje« proti navadni (zmag od ${Math.ceil(n / 2)}, ista semena)`, res.map((x) => `${x[2]}/${x[3]}`).join(' · '), 'vedno lažje');
    row(!isBoss(m) || rep.every((x) => x[1] <= 50), 'Ponavljanje', rep.map((x) => x.join(' ')).join(' · '), isBoss(m) ? '≤ 50' : 'samo podatek');
    row(got.every(Boolean), 'Zvezdici', m.stars.map((s, j) => `${s.t} ${pct(got[j], wins)} % zmag`).join(' · '), 'vsaka vsaj enkrat');
    console.log(`   zmaga: ${mmss(q(dur, 0.5))} (10–90 %: ${mmss(q(dur, 0.1))}–${mmss(q(dur, 0.9))}), baza ${mid(info.baza)} %, izgube ${mid(info.izgube)}, uboji ${mid(info.uboji)}, elita ${mid(info.elita)} · porazi: ${Object.entries(ends).map((x) => x.join(' ')).join(', ') || '—'}`);
  }
}
if (only.includes('dvoboj')) {
  /* Pari ljudstev v dvoboju: vsaka taktika enega proti vsaki taktiki drugega na istih semenih. Šteje najboljša igra obeh: vrednost matrike (mešana strategija), torej delež zmag, ko prvi izbere najboljšo taktiko in drugi najboljši odgovor nanjo.
     Samo v tem sklopu (ne v privzetem zagonu). »zagotovi« = kar si vsak zagotovi z eno samo taktiko (najboljša taktika prvega proti najboljšemu odgovoru drugega in obratno). */
  const mix = { smith: 'oklep', elite: [1, 2] }, tak = { igralec: (s, k) => human(s, k, { ...mix, what: 'mesano' }), skupine: (s, k) => human(s, k, { ...mix, what: 'mesano', group: 4 }), 'oklep+strelec': (s, k) => human(s, k, { ...mix, what: [2, 1] }), napadalec: (s, k) => createAi(s, 'napadalec', 'tezko', k), zbiralec: (s, k) => createAi(s, 'zbiralec', 'tezko', k) }, T = Object.keys(tak);
  const n = Math.max(2, Math.round(8 * Q)) * 2, nm = (x) => (x ? FACTIONS[x].name : 'brez'), F = [...FACTION_IDS, null], pari = F.flatMap((a, i) => F.slice(i + 1).map((b) => [a, b])).filter((p) => !arg('par') || arg('par') === p.map((x) => x || 'brez').join(':'));
  /** Vrednost matrike A[i][j] = delež zmag prvega; izmenično najboljši odgovor na dosedanjo mešanico drugega. */
  const vrednost = (A) => { const m = A.length, r = Array(m).fill(0), c = Array(m).fill(0), x = Array(m).fill(0), y = Array(m).fill(0), N = 20000; let i = 0; for (let t = 0; t < N; t++) { x[i]++; for (let j = 0; j < m; j++) c[j] += A[i][j]; const j = c.indexOf(Math.min(...c)); y[j]++; for (let q = 0; q < m; q++) r[q] += A[q][j]; i = r.indexOf(Math.max(...r)); } return [(Math.max(...r) + Math.min(...c)) / 2 / N, x.map((v) => v / N), y.map((v) => v / N)]; };
  for (const map of Object.keys(MAPS)) {
    if (arg('zemljevid') && arg('zemljevid') !== map) continue;
    for (const [a, b] of pari) {
      const W = T.map(() => T.map(() => [0, 0]));                 // [točke prvega, partij] po celicah
      const igraj = (p, q, m) => { const c = W[p][q]; for (let z = 0; z < m; z++) { const i = c[1]++, s = i % 2, k = SEED * 1000 + i * 7 + 1, A = tak[T[p]](s, k), B = tak[T[q]](1 - s, k + 1), r = match(s ? B : A, s ? A : B, undefined, createState(mapOpts(map, { seed: i + 1, factions: s ? [b, a] : [a, b] }))).winner; c[0] += r < 0 ? 0.5 : r === s ? 1 : 0; } };
      const delezi = () => W.map((l) => l.map((c) => 100 * c[0] / c[1]));
      T.forEach((_, p) => T.forEach((_, q) => igraj(p, q, n)));
      // Dodatne partije samo tam, kjer odloča: taktike iz mešanice proti vsem odgovorom (6 krogov).
      for (let z = 0; z < 6; z++) { const [, x, y] = vrednost(delezi()); T.forEach((_, p) => T.forEach((_, q) => { if (x[p] > 0.15 || y[q] > 0.15) igraj(p, q, n); })); }
      const A = delezi();
      const [v, x, y] = vrednost(A), lo = Math.max(...A.map((l) => Math.min(...l))), hi = Math.min(...T.map((_, j) => Math.max(...A.map((l) => l[j])))), kdo = (p) => T.filter((_, i) => p[i] > 0.1).join('/');
      // Napaka vrednosti: uteženi raztros celic, ki jih mešanici res uporabljata.
      const se = 100 * Math.sqrt(x.reduce((q, p, i) => q + y.reduce((z, o, j) => { const c = Math.min(0.95, Math.max(0.05, A[i][j] / 100)); return z + p * p * o * o * c * (1 - c) / W[i][j][1]; }, 0), 0));
      row(v >= 40 && v <= 60, `${MAPS[map].name}, ${nm(a)} : ${nm(b)}`, `${Math.round(v)} % (± ${Math.round(se)}), zagotovi ${Math.round(lo)}–${Math.round(hi)}, ${kdo(x)} proti ${kdo(y)}`, '40–60');
      if (args.includes('--matrika')) console.log(A.map((l, i) => '     ' + T[i].padEnd(14) + l.map((q) => String(Math.round(q)).padStart(5)).join('')).join('\n'));
    }
  }
}
if (games) console.log(`${games} partij, ${(simMs / games).toFixed(1)} ms na partijo (${(1000 * simMs / steps).toFixed(1)} µs na korak), skupaj ${((Date.now() - t0) / 1000).toFixed(0)} s`);
// Vzorčna partija: hash se spremeni, če se spremeni simulacija, številka ali AI (faze samo z videzom ga morajo ohraniti).
console.log('hash vzorčne partije: ' + hashState(playMatch(createAi(0, 'napadalec', 'tezko', 1), createAi(1, 'zbiralec', 'tezko', 2))));
