// Vražja gostilna: simulacija partij z boti (ravnovesje pravil in ocena trajanja). Poženi po spremembi pravil, nagrad ali botov.
//   node tools/vrazja-gostilna-sim.mjs --n 500 --igralcev 2,4,6,8
//   Izpiše tudi nakupe po predmetih (cilj 5–40 % vseh nakupov) in sprejete stave.
//   --krogov 6,7,8         primerjava dolžin        --nagrade nic,mize,pot,obe   končne nagrade
//   --hitro                mini igre odloči naključje po spretnosti (za nastavljanje cen in botov; končne številke vedno brez tega)
//   --enaki                vsi boti enaki (pravičnost sedežev)
//   --moc                  koliko zmaga igralec, ki je v mini igrah vedno prvi, naključen ali vedno zadnji (se poraz splača?)
//   --mini                 posamezne mini igre: delež zmag samega (mačka, sodar), strani in manjše ekipe v »Zamašku«, trajanje skupnih iger, stalna izbira pri »Grabi vrč« in stalen čas pri »Še eno rundo?«
import { placesOf, roundsFor, standings } from '../games/vrazja-gostilna/engine/game.js';
import { ITEMS } from '../games/vrazja-gostilna/engine/items.js';
import { GUESTS, NEUTRAL } from '../games/vrazja-gostilna/engine/bots.js';
import { autoGame, autoTray, autoWorld, freeSides } from '../games/vrazja-gostilna/engine/auto.js';
import { sidePlaces } from '../games/vrazja-gostilna/engine/sides.js';
import { minisFor } from '../games/vrazja-gostilna/engine/minis.js';
import { CAT, misiWinner } from '../games/vrazja-gostilna/engine/misi.js';
import { ROLLER, sodiWinner } from '../games/vrazja-gostilna/engine/sodi.js';
import { zamasekWinner } from '../games/vrazja-gostilna/engine/zamasek.js';
import { NIGHTS, botNight, nightPoints } from '../games/vrazja-gostilna/engine/runda.js';
import { GRABS, botGrab, grabPoints, mugsFor } from '../games/vrazja-gostilna/engine/vrc.js';
import { estimate } from '../games/vrazja-gostilna/engine/tempo.js';
import { opravilo } from './lib/napredek.mjs';

opravilo('simulacija', 'Vražja gostilna: ravnovesje');   // napredek v Orodjarni

const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; };
const has = k => process.argv.includes('--' + k), nums = v => String(v).split(',').map(Number);
const N = Number(arg('n', 500)), AW = { nic: [], mize: ['mize'], pot: ['pot'], obe: ['mize', 'pot'] };
const pc = v => Math.round(v * 100) + ' %', f = v => v.toFixed(2);

/** Približek mini iger brez fizike: ekipna igra ima zmagovalno stran, sicer spretnost in sreča. */
const quick = (s, rand) => (s.sides ? sidePlaces(s.sides, rand() < 0.5 ? 1 : 0) : placesOf(s.players.map(p => (p.bot || NEUTRAL).skill + rand() * 0.9)));
function sim(n, rounds = roundsFor(n), awards, { same = false, places = has('hitro') ? quick : undefined } = {}) {
  const T = { lead: 0, leadEnd: 0, tie: 0, close: 0, none: 0, keys: 0, top: 0, coins: 0, turned: 0, all: 0, me: 0 }, wins = Array(n).fill(0), kind = { kljuc: 0, most: 0, sod: 0 };
  let changes = 0;
  const items = Object.fromEntries(Object.keys(ITEMS).map(k => [k, { buy: 0, used: 0, own: 0, won: 0 }])), bets = {}; let stops = 0;
  const players = GUESTS.slice(0, n).map(g => ({ name: g.name, bot: same ? NEUTRAL : g.bot }));
  for (let g = 0; g < N; g++) {
    const { s, log } = autoGame({ players, seed: `sim${g}`, rounds, awards, places });
    const pl = standings(s), k = s.players.map(p => p.keys).sort((a, b) => b - a), won = pl.filter(v => v === 1).length;
    pl.forEach((v, j) => { if (v === 1) wins[j] += 1 / won; });
    T.keys += k.reduce((a, b) => a + b, 0); T.top += k[0]; T.close += k[0] - k[1] <= 1; T.tie += k[0] === k[1]; T.none += !k.at(-1);
    T.coins += s.players.reduce((a, p) => a + p.coins, 0) / n;
    const bought = new Set();
    for (const e of log) {
      if (e.type === 'shop') stops++;
      if (e.type === 'buy' && e.item !== 'ne') { items[e.item].buy++; bought.add(e.item + ':' + e.player); }
      if (e.type === 'item') items[e.item].used++;
      if (e.type === 'block') items.cesen.used++;
      if (e.type === 'bet') bets[e.offer] = (bets[e.offer] || 0) + 1;
    }
    for (const b of bought) { const [k, i] = b.split(':'); items[k].own++; if (pl[i] === 1) items[k].won += 1 / won; }
    const own = Array(n).fill(0); let lead = -1, before = null;
    for (const e of log) {
      if (e.type === 'award') before ??= own.slice();
      if (e.keys != null) {
        own[e.player] = e.keys;
        const m = Math.max(...own), who = own.indexOf(m);
        if (own.filter(v => v === m).length === 1 && who !== lead) { if (lead >= 0) T[before ? 'leadEnd' : 'lead']++; lead = who; }
      }
      if (e.type === '@' && e.phase === 'power') { kind[e.a.kind]++; changes++; }
    }
    const old = before || own, bestOld = Math.max(...old);
    if (old.filter((v, j) => v === bestOld && pl[j] === 1).length === 0) T.turned++;
    T.all += estimate(log, n); T.me += estimate(log, 1);
  }
  const share = Object.fromEntries(Object.entries(kind).map(([k, v]) => [k, changes ? v / changes : 0]));
  return { ...Object.fromEntries(Object.entries(T).map(([k, v]) => [k, v / N])), wins: wins.map(v => v / N), share, items, bets, stops: stops / N / n, rounds };
}

const list = nums(arg('igralcev', '4')), rounds = has('krogov') ? nums(arg('krogov')) : [undefined], aw = arg('nagrade', 'obe').split(',');
if (has('mini')) {
  for (const n of list) {
    console.log(`\n${n} igralcev: ${minisFor(n).join(', ')}`);
    // strani: delež zmag mačke, sodarja in (pri enakih botih) manjše ekipe, pri sodem številu leve
    for (const [id, name, won, same] of [['misi', 'mačka', w => misiWinner(w) === CAT], ['sodi', 'sodar', w => sodiWinner(w) === ROLLER], ['zamasek', n % 2 ? 'manjša ekipa' : 'leva ekipa', (w, s) => zamasekWinner(w) === (s.filter(v => !v).length <= n / 2 ? 0 : 1), true]]) {
      if (!minisFor(n).includes(id)) continue;
      const skills = GUESTS.slice(0, n).map(g => (same ? 0.5 : g.bot.skill)), t = []; let cat = 0;
      for (let g = 0; g < N; g++) { const s = freeSides(id, 'm' + g, n), w = autoWorld(id, 'm' + g, skills, s); t.push(w.t); if (won(w, s)) cat++; }
      t.sort((a, b) => a - b);
      console.log(`  ${id}: ${name} zmaga ${pc(cat / N)} · trajanje: mediana ${t[N >> 1].toFixed(1)} s, 10–90 % ${t[Math.floor(N * 0.1)].toFixed(1)}–${t[Math.floor(N * 0.9)].toFixed(1)} s`);
    }
    // sedež 0 vedno izbere isti vrč, drugi igrajo kot boti; pošten delež je 1 / n
    const wins = Array.from({ length: mugsFor(n) }, (_, v) => { let w = 0; for (let g = 0; g < N; g++) { const sum = Array(n).fill(0); for (let i = 0; i < GRABS; i++) grabPoints(Array.from({ length: n }, (_, j) => (j ? botGrab('v' + g, i, j, 0.5, n) : v + 1)), i).forEach((p, j) => { sum[j] += p; }); const top = Math.max(...sum); if (sum[0] === top) w += 1 / sum.filter(x => x === top).length; } return w / N; });
    console.log(`  stalna izbira vrča 1–${mugsFor(n)}: ${wins.map(pc).join(' ')} zmag (pošten delež ${pc(1 / n)})`);
    const still = [1500, 2500, 3500, 4500, 5500, 6500, 7500].map(at => { let w = 0; for (let g = 0; g < N; g++) { const sum = Array(n).fill(0); for (let i = 0; i < NIGHTS; i++) nightPoints(sum.map((_, j) => (j ? botNight('r' + g, i, j, 0.5) : at)), 'r' + g, i).forEach((p, j) => { sum[j] += p; }); const top = Math.max(...sum); if (sum[0] === top) w += 1 / sum.filter(x => x === top).length; } return `${at / 1000} s ${pc(w / N)}`; });
    console.log(`  runda, stalen čas odhoda: ${still.join(' · ')}`);
  }
} else if (has('moc')) {
  for (const n of list) {
    const w = ['prvi', 'naključen', 'zadnji'].map(mode => {
      const places = (s, rand) => {
        const me = mode === 'naključen' ? rand() < 0.5 : mode === 'prvi', all = s.sides;
        if (all) return sidePlaces(all, me ? all[0] : 1 - all[0]);           // v ekipi zmaga ali izgubi vsa stran
        const v = s.players.map(() => rand()); if (mode !== 'naključen') v[0] = me ? 2 : -1; return placesOf(v); };
      return `${mode} ${pc(sim(n, rounds[0], AW[aw[0]], { same: true, places }).wins[0])}`;
    });
    console.log(`${n} igralcev, v mini igrah vedno: ${w.join(' · ')} zmag (pošten delež ${pc(1 / n)})`);
  }
} else {
  for (const n of list) for (const r of rounds) for (const a of aw) {
    const o = sim(n, r, AW[a], { same: has('enaki') });
    console.log(`\n${n} igralcev · ${o.rounds} krogov · nagrade ${a} · ${N} partij`);
    console.log(`  menjav vodstva ${f(o.lead + o.leadEnd)} (${f(o.lead)} med partijo) · izenačeno po ključih ${pc(o.tie)} · razlika ≤ 1 ${pc(o.close)} · nagradi obrneta zmagovalca ${pc(o.turned)}`);
    console.log(`  ključev ${f(o.keys)} (zmagovalec ${f(o.top)}, nekdo brez ${pc(o.none)}) · cekinov na koncu ${f(o.coins)} · zmage po sedežih ${o.wins.map(pc).join(' ')}`);
    console.log(`  sprememba plošče: ključ ${pc(o.share.kljuc)} · most ${pc(o.share.most)} · sod ${pc(o.share.sod)}`);
    const all = Object.values(o.items).reduce((a, i) => a + i.buy, 0), sum = Object.values(o.bets).reduce((a, b) => a + b, 0);
    console.log(`  pult: postankov na igralca ${f(o.stops)}, nakupov ${f(all / N / n)} · delež nakupov / uporabljeni / zmage kupcev (pošteno ${pc(1 / n)}): ${Object.entries(o.items).map(([k, i]) => `${k} ${pc(i.buy / all)}/${pc(i.used / i.buy)}/${pc(i.won / i.own)}`).join(' · ')}`);
    console.log(`  stave: ${Object.entries(o.bets).map(([k, v]) => `${k} ${pc(v / sum)}`).join(' · ')}`);
    console.log(`  ocena trajanja: ${(o.all / 60000).toFixed(1)} min (vsi ljudje) · ${(o.me / 60000).toFixed(1)} min (1 človek, ostali boti)`);
  }
  if (!has('hitro')) for (const n of list) {
    const t = Array.from({ length: 60 }, (_, j) => autoTray('d' + j, Array(n).fill(0.5)).t).sort((a, b) => a - b);
    console.log(`pladenj, ${n} vrčkov: mediana ${t[30].toFixed(1)} s, 10–90 % ${t[6].toFixed(1)}–${t[54].toFixed(1)} s`);
  }
}
