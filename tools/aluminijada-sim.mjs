// Aluminijada: tekme botov — ravnovesje orožij, prednost začetnika in trajanje. Poženi po spremembi orožij, pravil, kart ali botov (en proces, dolge teke v ozadju).
//   node tools/aluminijada-sim.mjs --n 100 --ekip 2 --tezavnost kovinar --karta m1     tekme; brez --karta izbere igra
//       --karta o:grici:m   naključna ozemlja: vsaka postavitev novo seme; o:grici:m:k7f2q9 vedno isto
//       --strani 0,1,0,1   stran vsake ekipe      --units 3  --seme x  --cas 30  --voda 12  --hp 100   namesto privzetih
//       --tezavnost vajenec,mojster   ekipe po vrsti (krožno); izpiše tudi delež zmag po težavnosti
//   node tools/aluminijada-sim.mjs --orozja --n 200          vsako orožje posebej v naključnih položajih (povprečna in najboljša škoda, delež brez učinka)
//   node tools/aluminijada-sim.mjs --zadetki --n 200         delež zadetkov s kovičnikom proti mirni tarči na srednji razdalji po težavnostih
// Minute »ljudje« so ocena: izmerjene stopnje poteze, človek pa za potezo porabi 60 % časa, celo sekunde umika in 1 s za predajo naprave.
import { createGame } from '../games/aluminijada/engine/state.js';
import { step } from '../games/aluminijada/engine/step.js';
import { odigrajPotezo } from '../games/aluminijada/engine/bots.js';
import { sideOf, startTurn } from '../games/aluminijada/engine/turn.js';
import { surfaces } from '../games/aluminijada/engine/spots.js';
import { karta as poOznaki, MAPS, mapFor } from '../games/aluminijada/data/maps/index.js';
import { OBRATI } from '../games/aluminijada/data/obrati.js';
import { WEAPON, WEAPONS } from '../games/aluminijada/data/weapons.js';
import { TEZAVNOSTI, ZNACAJI } from '../games/aluminijada/data/boti.js';
import { B } from '../games/aluminijada/data/balance.js';
import { privzeto } from '../games/aluminijada/play/nastavitve.js';

const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; }, has = k => process.argv.includes('--' + k);
const N = +arg('n', 100), pc = v => (v * 100).toFixed(v < 0.0995 ? 1 : 0).replace('.', ',') + ' %', f1 = v => v.toFixed(1).replace('.', ','), t0 = Date.now();
const tabela = (head, rows) => { const w = head.map((h, i) => Math.max(h.length, ...rows.map(r => String(r[i]).length))); for (const r of [head, ...rows]) console.log('  ' + r.map((c, i) => (i ? String(c).padStart(w[i]) : String(c).padEnd(w[i]))).join('  ')); };
const ekipe = (n, strani) => OBRATI.slice(0, n).map((o, i) => ({ obrat: o.id, imena: o.imena, ...(strani ? { stran: strani[i] } : {}) }));
const zn = Object.keys(ZNACAJI);

/** Ista postavitev, začne druga stran: vsako postavitev odigra vsaka stran kot prva, zato sreča začetnih mest ne moti meritve vrstnega reda. */
function zavrti(s, k) { if (!k) return; s.strani.push(...s.strani.splice(0, k)); s.cur = -1; s.turn = 0; s.krog = []; for (const q of s.strani) q.i = 0; for (const t of s.teams) t.next = 0; startTurn(s, []); }
function tekme() {
  const n = +arg('ekip', 2), p = privzeto(n), karta = arg('karta', mapFor(n)), strani = arg('strani') ? arg('strani').split(',').map(Number) : null;
  const o = { units: +arg('units', p.units), tTurn: +arg('cas', p.tTurn), voda: +arg('voda', p.voda), hp: +arg('hp', p.hp) }, tez = arg('tezavnost', 'kovinar').split(',');
  const T = { krogi: [], poteze: [], zmage: {}, tez: {}, izenaceno: 0, skoda: 0, brez: 0, cas: {}, out: 0, voda: 0, padec: 0, sam: 0, bot: 0, ljudje: [], prvi: 0 }, W = Object.fromEntries(WEAPONS.map(w => [w.id, { n: 0, ima: 0, d: 0, naj: 0, out: 0, self: 0, nic: 0, voda: 0 }]));
  let par = [], pari = 0, iste = 0;
  const orBrez = { n: 0 }, S = strani ? new Set(strani).size : n;
  for (let g = 0; g < N; g++) {
    const s = createGame(poOznaki(/^o:[a-z]+:[sml]$/.test(karta) ? `${karta}:${arg('seme', 'sim')}${Math.floor(g / S)}` : karta), { seed: arg('seme', 'sim') + Math.floor(g / S), teams: ekipe(n, strani), ...o }); zavrti(s, g % S);
    const red = s.strani.map(q => q.id), spomin = s.teams.map(() => ({})), t = i => tez[(i + g * (tez.length > 1)) % tez.length];
    let korakov = 0;
    while (s.stage !== 'konec' && s.turn < 600) {
      const a = s.units[s.active], my = sideOf(s, a), hp = s.units.map(u => u.hp), ziv = s.units.map(u => u.m !== 'ven'), ima = WEAPONS.filter(w => s.teams[a.team].ammo[w.id] && s.round >= w.od).map(w => w.id), umik = {};
      const r = odigrajPotezo(s, { t: t(a.team), z: zn[(a.id + g) % 3] }, spomin[a.team], (ev, st) => { T.cas[st] = (T.cas[st] || 0) + 1; if (st !== 'poteza' && st !== 'umik') korakov++; else if (st === 'umik') umik.je = 1; for (const e of ev) if (e.e === 'padec') T.padec += e.n; });
      for (const id of ima) W[id].ima++;
      const w = W[r.opis.w] || orBrez; w.n++; if (r.opis.vrv) W.kljuka.n++;
      let d = 0; s.units.forEach((u, i) => { if (!ziv[i]) return; const ven = u.m === 'ven', x = Math.max(0, hp[i] - (ven ? 0 : u.hp)); if (sideOf(s, u) !== my) { d += x; if (ven) { w.out = (w.out || 0) + 1; T.out++; if (u.out === 'voda') { T.voda++; w.voda = (w.voda || 0) + 1; } } } else if (i === a.id) { w.self = (w.self || 0) + x; T.sam += ven; } });
      w.d = (w.d || 0) + d; w.naj = Math.max(w.naj || 0, d); if (!d) { w.nic = (w.nic || 0) + 1; T.brez++; } T.skoda += d;
      korakov += (umik.je ? B.tRetreat * 60 : 0) + o.tTurn * 0.6 * 60 + 60;
    }
    T.krogi.push(s.round); T.poteze.push(s.turn); T.bot += s.t / 3600 / N; T.ljudje.push(korakov / 3600);
    if (g % S === 0) par = []; par.push(s.winner); if (S > 1 && par.length === S) { pari++; if (par[0] >= 0 && par.every(q => q === par[0])) iste++; }
    if (s.winner < 0) T.izenaceno++; else { const m = red.indexOf(s.winner); T.zmage[m] = (T.zmage[m] || 0) + 1; for (const q of s.teams) if (q.stran === s.winner) { const k = t(q.id); T.tez[k] = (T.tez[k] || 0) + 1; } }
  }
  const po = l => l.reduce((a, b) => a + b, 0) / l.length, q = (l, x) => [...l].sort((a, b) => a - b)[Math.min(l.length - 1, Math.floor(l.length * x))], P = T.poteze.reduce((a, b) => a + b, 0);
  console.log(`${N} tekem · ${n} ekip${strani ? ' po straneh ' + strani.join('') : ''} · karta ${karta} · ${tez.join(', ')} · ${o.units} kovinarjev, ${o.hp} zdravja, ${o.tTurn} s, voda po ${o.voda}. krogu`);
  console.log(`  krogi ${f1(po(T.krogi))} (10–90 %: ${q(T.krogi, 0.1)}–${q(T.krogi, 0.9)}) · poteze ${f1(po(T.poteze))} · minute: ljudje ${f1(po(T.ljudje))} (90 %: ${f1(q(T.ljudje, 0.9))}), sami boti ${f1(T.bot)}`);
  console.log(`  škoda na potezo ${f1(T.skoda / P)} · poteze brez škode ${pc(T.brez / P)} · izločitve z vodo ${pc(T.voda / Math.max(1, T.out))} · samoizločitve ${pc(T.sam / P)} potez · škoda padcev na potezo ${f1(T.padec / P)}`);
  console.log(`  zmage po vrstnem redu: ${Array.from({ length: S }, (_, i) => pc((T.zmage[i] || 0) / N)).join(' · ')} (pošteno ${pc(1 / S)}) · izenačeno ${pc(T.izenaceno / N)}`);
  if (pari) console.log(`  ista stran dobi vse tekme postavitve, ne glede na to, kdo začne: ${pc(iste / pari)} od ${pari} (samo sreča: ${pc(S ** (1 - S))})`);
  if (tez.length > 1) console.log('  zmage po težavnosti: ' + tez.map(k => `${k} ${pc((T.tez[k] || 0) / N)}`).join(' · '));
  tabela(['orožje', 'izbrano', 'ko ga ima', 'škoda', 'največ', 'izločitve', 'od teh voda', 'sebi', 'brez škode'], [...Object.entries(W).map(([id, w]) => [WEAPON[id].name, w]), ['(brez strela)', orBrez]].filter(r => r[1].n).map(([ime, w]) => [ime, pc(w.n / P), w.ima ? pc(w.n / w.ima) : '—', f1((w.d || 0) / w.n), w.naj || 0, pc((w.out || 0) / Math.max(1, T.out)), pc((w.voda || 0) / Math.max(1, w.out || 0)), f1((w.self || 0) / w.n), pc((w.nic || 0) / w.n)]));
}

/** Naključen položaj sredi tekme: dve ekipi po 3 na naključnih tleh karte. */
function polozaj(g, karta = ['s1', 'm1', 'l1'][g % 3]) {
  const s = createGame(MAPS[karta], { seed: 'polozaj' + g, teams: ekipe(2), units: 3 }); s.round = 6; return s;
}
function orozja() {
  console.log(`Vsako orožje v ${N} naključnih položajih (karte s1, m1, l1; bot ${arg('tezavnost', 'mojster')} sme na mesto):`);
  const rows = [];
  for (const w of WEAPONS.filter(q => q.dmg)) {
    let d = 0, naj = 0, nic = 0, out = 0, sebi = 0;
    for (let g = 0; g < N; g++) {
      const s = polozaj(g), a = s.units[s.active], hp = s.units.map(u => u.hp); odigrajPotezo(s, { t: arg('tezavnost', 'mojster'), z: 'napadalen', samo: w.id }, {});
      let x = 0; s.units.forEach((u, i) => { const n = Math.max(0, hp[i] - u.hp); if (u.team !== a.team) { x += n; out += u.m === 'ven'; } else sebi += n; });
      d += x; naj = Math.max(naj, x); nic += !x;
    }
    rows.push([w.name, f1(d / N), naj, pc(nic / N), pc(out / N), f1(sebi / N)]);
  }
  tabela(['orožje', 'povpr. škoda', 'največ', 'brez učinka', 'izločitev', 'sebi in svojim'], rows);
}
function zadetki() {
  const out = [], tla = surfaces(createGame(MAPS.m1, { teams: ekipe(2), units: 1 }).T, MAPS.m1);
  for (const t of TEZAVNOSTI) {
    let hit = 0, n = 0, dr = 0;
    for (let g = 0; n < N && g < N * 6; g++) {
      const s = createGame(MAPS.m1, { seed: 'zad' + g, teams: ekipe(2), units: 1, mine: 0 }), a = s.units[s.active], b = s.units.find(u => u !== a);
      const A = tla[(g * 37) % tla.length], C = tla.filter(q => { const d = Math.abs(q[0] - A[0]); return d > 220 && d < 520 && Math.abs(q[1] - A[1]) < 130; }), Q = C[(g * 13) % Math.max(1, C.length)];
      if (!Q) continue;
      a.x = A[0]; a.y = A[1]; b.x = Q[0]; b.y = Q[1];
      const r = odigrajPotezo(s, { t: t.id, z: 'napadalen', samo: 'kovicnik', stoji: 1 }, {}); if (r.opis.w !== 'kovicnik') continue;
      n++; const x = 100 - (b.m === 'ven' ? 0 : b.hp); hit += x > 0; dr += x;
    }
    out.push([t.ime, n, pc(hit / n), f1(dr / n)]);
  }
  tabela(['težavnost', 'strelov', 'zadetkov', 'povpr. škoda'], out);
}
if (has('orozja')) orozja(); else if (has('zadetki')) zadetki(); else tekme();
console.log(`  (${((Date.now() - t0) / 1000).toFixed(0)} s)`);
