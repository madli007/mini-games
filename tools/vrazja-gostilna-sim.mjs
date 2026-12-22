// Vražja gostilna: simulacija partij z boti (ravnovesje pravil in ocena trajanja). Poženi po spremembi pravil, nagrad ali botov.
//   node tools/vrazja-gostilna-sim.mjs --n 500 --igralcev 2,4,6,8
//   --krogov 6,7,8         primerjava dolžin        --nagrade nic,mize,pot,obe   končne nagrade
//   --enaki                vsi boti enaki (pravičnost sedežev)
//   --moc                  koliko zmaga igralec, ki je v mini igrah vedno prvi, naključen ali vedno zadnji (se poraz splača?)
import { ROUNDS, placesOf, standings } from '../games/vrazja-gostilna/engine/game.js';
import { GUESTS, NEUTRAL } from '../games/vrazja-gostilna/engine/bots.js';
import { autoGame, autoTray } from '../games/vrazja-gostilna/engine/auto.js';
import { estimate } from '../games/vrazja-gostilna/engine/tempo.js';

const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; };
const has = k => process.argv.includes('--' + k), nums = v => String(v).split(',').map(Number);
const N = Number(arg('n', 500)), AW = { nic: [], mize: ['mize'], pot: ['pot'], obe: ['mize', 'pot'] };
const pc = v => Math.round(v * 100) + ' %', f = v => v.toFixed(2);

function sim(n, rounds, awards, { same = false, places } = {}) {
  const T = { lead: 0, leadEnd: 0, tie: 0, close: 0, none: 0, keys: 0, top: 0, coins: 0, turned: 0, all: 0, me: 0 }, wins = Array(n).fill(0), kind = { kljuc: 0, most: 0, sod: 0 };
  let changes = 0;
  const players = GUESTS.slice(0, n).map(g => ({ name: g.name, bot: same ? NEUTRAL : g.bot }));
  for (let g = 0; g < N; g++) {
    const { s, log } = autoGame({ players, seed: `sim${g}`, rounds, awards, places });
    const pl = standings(s), k = s.players.map(p => p.keys).sort((a, b) => b - a), won = pl.filter(v => v === 1).length;
    pl.forEach((v, j) => { if (v === 1) wins[j] += 1 / won; });
    T.keys += k.reduce((a, b) => a + b, 0); T.top += k[0]; T.close += k[0] - k[1] <= 1; T.tie += k[0] === k[1]; T.none += !k.at(-1);
    T.coins += s.players.reduce((a, p) => a + p.coins, 0) / n;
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
  return { ...Object.fromEntries(Object.entries(T).map(([k, v]) => [k, v / N])), wins: wins.map(v => v / N), share };
}

const list = nums(arg('igralcev', '4')), rounds = nums(arg('krogov', ROUNDS)), aw = arg('nagrade', 'obe').split(',');
if (has('moc')) {
  for (const n of list) {
    const w = ['prvi', 'naključen', 'zadnji'].map(mode => {
      const places = (s, rand) => { const v = s.players.map(() => rand()); if (mode !== 'naključen') v[0] = mode === 'prvi' ? 2 : -1; return placesOf(v); };
      return `${mode} ${pc(sim(n, rounds[0], AW[aw[0]], { same: true, places }).wins[0])}`;
    });
    console.log(`${n} igralcev, v mini igrah vedno: ${w.join(' · ')} zmag (pošten delež ${pc(1 / n)})`);
  }
} else {
  for (const n of list) for (const r of rounds) for (const a of aw) {
    const o = sim(n, r, AW[a], { same: has('enaki') });
    console.log(`\n${n} igralcev · ${r} krogov · nagrade ${a} · ${N} partij`);
    console.log(`  menjav vodstva ${f(o.lead + o.leadEnd)} (${f(o.lead)} med partijo) · izenačeno po ključih ${pc(o.tie)} · razlika ≤ 1 ${pc(o.close)} · nagradi obrneta zmagovalca ${pc(o.turned)}`);
    console.log(`  ključev ${f(o.keys)} (zmagovalec ${f(o.top)}, nekdo brez ${pc(o.none)}) · cekinov na koncu ${f(o.coins)} · zmage po sedežih ${o.wins.map(pc).join(' ')}`);
    console.log(`  sprememba plošče: ključ ${pc(o.share.kljuc)} · most ${pc(o.share.most)} · sod ${pc(o.share.sod)}`);
    console.log(`  ocena trajanja: ${(o.all / 60000).toFixed(1)} min (vsi ljudje) · ${(o.me / 60000).toFixed(1)} min (1 človek, ostali boti)`);
  }
  for (const n of list) {
    const t = Array.from({ length: 60 }, (_, j) => autoTray('d' + j, Array(n).fill(0.5)).t).sort((a, b) => a - b);
    console.log(`pladenj, ${n} vrčkov: mediana ${t[30].toFixed(1)} s, 10–90 % ${t[6].toFixed(1)}–${t[54].toFixed(1)} s`);
  }
}
