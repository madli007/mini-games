// Aluminijada: tekme botov — ravnovesje orožij, prednost začetnika in trajanje. Poženi po spremembi orožij, pravil, kart ali botov (teke nad 100 tekem v ozadju).
//   node tools/aluminijada-sim.mjs --n 100 --ekip 2 --tezavnost kovinar --karta m1     tekme; brez --karta izbere igra
//       --karta o:grici:m   naključna ozemlja: vsaka postavitev novo seme; o:grici:m:k7f2q9 vedno isto
//       --strani 0,1,0,1   stran vsake ekipe      --units 3  --seme x  --cas 30  --voda 12  --hp 100   namesto privzetih
//       --tezavnost vajenec,mojster   ekipe po vrsti (krožno); izpiše tudi delež zmag po težavnosti
//       --daj padalo:2,folija:3   začetna zaloga namesto privzete      --eni dron:1   samo prva ekipa dobi dodatno orožje; izpiše njen delež zmag
//       --procesov 6   tekme (ali položaje) razdeli na več procesov in združi izpis
//   node tools/aluminijada-sim.mjs --orozja --n 200          vsako orožje posebej v naključnih položajih (povprečna in najboljša škoda, delež brez učinka)
//   node tools/aluminijada-sim.mjs --zadetki --n 200         delež zadetkov s kovičnikom proti mirni tarči na srednji razdalji po težavnostih
// Minute »ljudje« so ocena: izmerjene stopnje poteze, človek pa za potezo porabi 60 % časa, celo sekunde umika in 1 s za predajo naprave.
import { execFile } from 'node:child_process';
import { setPriority } from 'node:os';
import { fileURLToPath } from 'node:url';
import { createGame } from '../games/aluminijada/engine/state.js';
import { step } from '../games/aluminijada/engine/step.js';
import { odigrajPotezo } from '../games/aluminijada/engine/bots.js';
import { sideOf, startTurn } from '../games/aluminijada/engine/turn.js';
import { surfaces } from '../games/aluminijada/engine/spots.js';
import { karta as poOznaki, MAPS, mapFor } from '../games/aluminijada/data/maps/index.js';
import { OBRATI } from '../games/aluminijada/data/obrati.js';
import { jeOd, WEAPON, WEAPONS } from '../games/aluminijada/data/weapons.js';
import { TEZAVNOSTI, ZNACAJI } from '../games/aluminijada/data/boti.js';
import { B } from '../games/aluminijada/data/balance.js';
import { privzeto, vodaKarte } from '../games/aluminijada/play/nastavitve.js';
import { opravilo } from './lib/napredek.mjs';

opravilo('simulacija', 'Aluminijada: tekme botov');   // napredek v Orodjarni

try { setPriority(10); } catch { /* brez pravice ostane običajna prioriteta */ }   // dolgi teki ne smejo ovirati drugega dela
const arg = (k, d) => { const i = process.argv.lastIndexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; }, has = k => process.argv.includes('--' + k);
const N = +arg('n', 100), pc = v => (v * 100).toFixed(v < 0.0995 ? 1 : 0).replace('.', ',') + ' %', f1 = v => v.toFixed(1).replace('.', ','), t0 = Date.now();
const tabela = (head, rows) => { const w = head.map((h, i) => Math.max(h.length, ...rows.map(r => String(r[i]).length))); for (const r of [head, ...rows]) console.log('  ' + r.map((c, i) => (i ? String(c).padStart(w[i]) : String(c).padEnd(w[i]))).join('  ')); };
const ekipe = (n, strani) => OBRATI.slice(0, n).map((o, i) => ({ obrat: o.id, imena: o.imena, ...(strani ? { stran: strani[i] } : {}) }));
const zaloga = k => (arg(k) ? arg(k).split(',').map(q => q.split(':')) : []), zn = Object.keys(ZNACAJI), DAJ = zaloga('daj'), ENI = zaloga('eni'), POSAMIC = arg('delez') != null;
for (const [id, k] of [...DAJ, ...ENI]) if (!WEAPON[id] || !Number.isInteger(+k)) { console.error('Neznano: --daj ' + id + ':' + k); process.exit(2); }
/** Seštej dve zbirki števil, seznamov in objektov (rezultati več procesov); ključ naj je največja vrednost. */
function zdruzi(a, b) { for (const [k, v] of Object.entries(b)) a[k] = a[k] == null ? v : Array.isArray(v) ? [...a[k], ...v] : typeof v === 'object' ? zdruzi(a[k], v) : k === 'naj' ? Math.max(a[k], v) : a[k] + v; return a; }
/** Razdeli delo na procese; vsak dobi svoj del n (večkratnik korak) in vrne JSON. */
async function razdeli(korak) {
  const k = Math.max(1, Math.min(24, +arg('procesov', 1))), del = Math.ceil(N / k / korak) * korak, sir = [];
  for (let i = 0, od = 0; od < N; i++, od += del) sir.push(new Promise((da, ne) => execFile(process.execPath, [fileURLToPath(import.meta.url), ...process.argv.slice(2), '--n', String(Math.min(del, N - od)), '--delez', String(od)], { maxBuffer: 1 << 28 }, (e, out) => (e ? ne(e) : da(JSON.parse(out))))));
  return (await Promise.all(sir)).reduce(zdruzi);
}

/** Ista postavitev, začne druga stran: vsako postavitev odigra vsaka stran kot prva, zato sreča začetnih mest ne moti meritve vrstnega reda. */
function zavrti(s, k) { if (!k) return; s.strani.push(...s.strani.splice(0, k)); s.cur = -1; s.turn = 0; s.krog = []; for (const q of s.strani) q.i = 0; for (const t of s.teams) t.next = 0; startTurn(s, []); }
async function tekme() {
  const n = +arg('ekip', 2), p = privzeto(n), karta = arg('karta', mapFor(n)), strani = arg('strani') ? arg('strani').split(',').map(Number) : null;
  const o = { units: +arg('units', p.units), tTurn: +arg('cas', p.tTurn), voda: +arg('voda', vodaKarte(karta, p.voda)), hp: +arg('hp', p.hp) }, tez = arg('tezavnost', 'kovinar').split(',');
  const T = { krogi: [], poteze: [], zmage: {}, tez: {}, izenaceno: 0, skoda: 0, brez: 0, cas: {}, out: 0, voda: 0, padec: 0, sam: 0, bot: 0, ljudje: [], prvi: 0, vzrok: { skoda: 0, padec: 0, voda: 0, virus: 0 }, eni: 0, vrnjeni: 0 }, W = Object.fromEntries(WEAPONS.map(w => [w.id, { n: 0, ima: 0, d: 0, naj: 0, out: 0, self: 0, nic: 0, voda: 0, nk: 0 }]));
  const S = strani ? new Set(strani).size : n, od = +arg('delez', 0); let par = [], pari = 0, iste = 0, orBrez = { n: 0 };
  if (!POSAMIC && +arg('procesov', 1) > 1) { const r = await razdeli(S); Object.assign(T, r.T); Object.assign(W, r.W); ({ orBrez, pari, iste } = r); }
  else for (let g = od; g < od + N; g++) {
    const s = createGame(poOznaki(/^o:[a-z]+:[sml]$/.test(karta) ? `${karta}:${arg('seme', 'sim')}${Math.floor(g / S)}` : karta), { seed: arg('seme', 'sim') + Math.floor(g / S), teams: ekipe(n, strani), ...o }); zavrti(s, g % S); for (const [id, k] of DAJ) for (const q of s.teams) q.ammo[id] = +k; for (const [id, k] of ENI) s.teams[0].ammo[id] = Math.max(0, s.teams[0].ammo[id]) + +k;
    const red = s.strani.map(q => q.id), spomin = s.teams.map(() => ({})), t = i => tez[(i + g * (tez.length > 1)) % tez.length];
    let korakov = 0;
    while (s.stage !== 'konec' && s.turn < 600) {
      const a = s.units[s.active], my = sideOf(s, a), hp = s.units.map(u => u.hp), ziv = s.units.map(u => u.m !== 'ven'), ima = WEAPONS.filter(w => s.teams[a.team].ammo[w.id] && s.round >= w.od).map(w => w.id), umik = {}, pozni = {}, raba = {}, zadel = {}, udar = {}, pad = {};
      const r = odigrajPotezo(s, { t: t(a.team), z: zn[(a.id + g) % 3] }, spomin[a.team], (ev, st) => { T.cas[st] = (T.cas[st] || 0) + 1; if (st !== 'poteza' && st !== 'umik') korakov++; else if (st === 'umik') umik.je = 1; for (const e of ev) { for (const [u, n] of e.hits || []) { udar[u] = (udar[u] || 0) + n; const o = WEAPONS.find(q => jeOd(q.id, e.w)); if (o) zadel[u] = o.id; } if (e.e === 'padec') { T.padec += e.n; pad[e.u] = (pad[e.u] || 0) + e.n; } else if (e.e === 'uporaba' && WEAPON[e.w].nadaljuj) raba[e.w] = 1; else if (e.e === 'izlocen' && e.ek != null && (e.ek !== a.team || e.w === 'virus')) pozni[e.u] = e; else if (e.e === 'obnovljen') T.vrnjeni++; } });
      for (const id of Object.keys(raba)) { W[id].n++; W[id].nk++; }
      for (const id of ima) W[id].ima++;
      const w = W[r.opis.w] || orBrez; w.n++; if (r.opis.w2) W[r.opis.w2].n++; if (r.opis.vrv) { W.kljuka.n++; W.kljuka.nk++; }
      let d = 0; s.units.forEach((u, i) => { if (!ziv[i]) return; const ven = u.m === 'ven', z = pozni[i]; if (z && ven) { if (s.teams[z.ek].stran !== sideOf(s, u)) { T.out++; W[z.w].out++; T.vzrok[z.w === 'virus' ? 'virus' : 'skoda']++; } return; } const o = W[zadel[i]] || w; const x = Math.max(0, hp[i] - (ven ? 0 : u.hp)); if (sideOf(s, u) !== my) { d += x; o.d = (o.d || 0) + x; if (ven) { o.out = (o.out || 0) + 1; T.out++; T.vzrok[u.out === 'voda' ? 'voda' : (pad[i] || 0) > (udar[i] || 0) ? 'padec' : 'skoda']++; if (u.out === 'voda') { T.voda++; o.voda = (o.voda || 0) + 1; } } } else if (i === a.id) { w.self = (w.self || 0) + x; T.sam += ven; } });
      w.naj = Math.max(w.naj || 0, d); if (!d) { w.nic = (w.nic || 0) + 1; T.brez++; } T.skoda += d;
      korakov += (umik.je ? B.tRetreat * 60 : 0) + o.tTurn * 0.6 * 60 + 60;
    }
    T.krogi.push(s.round); T.poteze.push(s.turn); T.bot += s.t / 3600; T.ljudje.push(korakov / 3600);
    if (g % S === 0) par = []; par.push(s.winner); if (S > 1 && par.length === S) { pari++; if (par[0] >= 0 && par.every(q => q === par[0])) iste++; }
    if (s.winner >= 0 && s.winner === s.teams[0].stran) T.eni++;
    if (s.winner < 0) T.izenaceno++; else { const m = red.indexOf(s.winner); T.zmage[m] = (T.zmage[m] || 0) + 1; for (const q of s.teams) if (q.stran === s.winner) { const k = t(q.id); T.tez[k] = (T.tez[k] || 0) + 1; } }
  }
  if (POSAMIC) return process.stdout.write(JSON.stringify({ T, W, orBrez, pari, iste }));
  const po = l => l.reduce((a, b) => a + b, 0) / l.length, q = (l, x) => [...l].sort((a, b) => a - b)[Math.min(l.length - 1, Math.floor(l.length * x))], P = T.poteze.reduce((a, b) => a + b, 0);
  console.log(`${N} tekem · ${n} ekip${strani ? ' po straneh ' + strani.join('') : ''} · karta ${karta} · ${tez.join(', ')} · ${o.units} kovinarjev, ${o.hp} zdravja, ${o.tTurn} s, voda po ${o.voda}. krogu`);
  console.log(`  krogi ${f1(po(T.krogi))} (10–90 %: ${q(T.krogi, 0.1)}–${q(T.krogi, 0.9)}) · poteze ${f1(po(T.poteze))} · minute: ljudje ${f1(po(T.ljudje))} (90 %: ${f1(q(T.ljudje, 0.9))}), sami boti ${f1(T.bot / N)}`);
  console.log(`  škoda na potezo ${f1(T.skoda / P)} · poteze brez škode ${pc(T.brez / P)} · izločitve z vodo ${pc(T.voda / Math.max(1, T.out))} · samoizločitve ${pc(T.sam / P)} potez · škoda padcev na potezo ${f1(T.padec / P)}`);
  console.log(`  zmage po vrstnem redu: ${Array.from({ length: S }, (_, i) => pc((T.zmage[i] || 0) / N)).join(' · ')} (pošteno ${pc(1 / S)}) · izenačeno ${pc(T.izenaceno / N)}`);
  { const v = Object.values(T.vzrok).reduce((a, b) => a + b, 0) || 1, o = w => WEAPON[w].sk === 'osnovna'; console.log(`  vzrok izločitve: škoda ${pc(T.vzrok.skoda / v)} · padec ${pc(T.vzrok.padec / v)} · voda ${pc(T.vzrok.voda / v)} · virus ${pc(T.vzrok.virus / v)} · osnovna orožja skupaj ${pc(Object.entries(W).filter(([w]) => o(w)).reduce((a, [, w]) => a + (w.out || 0), 0) / Math.max(1, T.out))} · vrnjeni iz kopije ${T.vrnjeni}`); }
  if (ENI.length) console.log(`  ekipa z dodatnim orožjem (${arg('eni')}) dobi ${pc(T.eni / N)}`);
  if (pari) console.log(`  ista stran dobi vse tekme postavitve, ne glede na to, kdo začne: ${pc(iste / pari)} od ${pari} (samo sreča: ${pc(S ** (1 - S))})`);
  if (tez.length > 1) console.log('  zmage po težavnosti: ' + tez.map(k => `${k} ${pc((T.tez[k] || 0) / N)}`).join(' · '));
  tabela(['orožje', 'izbrano', 'ko ga ima', 'škoda', 'največ', 'izločitve', 'od teh voda', 'sebi', 'brez škode', 'ne konča'], [...Object.entries(W).map(([id, w]) => [WEAPON[id].name, w]), ['(brez strela)', orBrez]].filter(r => r[1].n).map(([ime, w]) => [ime, pc(w.n / P), w.ima ? pc(w.n / w.ima) : '—', f1((w.d || 0) / w.n), w.naj || 0, pc((w.out || 0) / Math.max(1, T.out)), pc((w.voda || 0) / Math.max(1, w.out || 0)), f1((w.self || 0) / w.n), pc((w.nic || 0) / w.n), w.nk || '—']));
}

/** Naključen položaj sredi tekme: dve ekipi po 3 na naključnih tleh karte. */
function polozaj(g, karta = ['s1', 'm1', 'l1'][g % 3]) {
  const s = createGame(MAPS[karta], { seed: 'polozaj' + g, teams: ekipe(2), units: 3 }); s.round = 6; return s;
}
async function orozja() {
  if (!POSAMIC) console.log(`Vsako orožje v ${N} naključnih položajih (karte s1, m1, l1; bot ${arg('tezavnost', 'mojster')} sme na mesto):`);
  let R = {}; const od = +arg('delez', 0);
  if (!POSAMIC && +arg('procesov', 1) > 1) R = await razdeli(1);
  else for (const w of WEAPONS.filter(q => q.dmg || q.pas)) {
    let d = 0, naj = 0, nic = 0, out = 0, sebi = 0, naj1 = 0;
    for (let g = od; g < od + N; g++) {
      const s = polozaj(g), a = s.units[s.active], hp = s.units.map(u => u.hp); odigrajPotezo(s, { t: arg('tezavnost', 'mojster'), z: 'napadalen', samo: w.id }, {});
      let x = 0; s.units.forEach((u, i) => { const n = Math.max(0, hp[i] - u.hp); if (u.team !== a.team) { x += n; out += u.m === 'ven'; } else sebi += n; if (u.team !== a.team && u.m !== 'ven') naj1 = Math.max(naj1, n); });
      d += x; naj = Math.max(naj, x); nic += !x;
    }
    R[w.id] = { d, naj, nic, out, sebi, ena: { naj: naj1 } };
  }
  if (POSAMIC) return process.stdout.write(JSON.stringify(R));
  const rows = Object.entries(R).map(([id, q]) => [WEAPON[id].name, f1(q.d / N), q.naj, q.ena.naj, pc(q.nic / N), pc(q.out / N), f1(q.sebi / N)]);
  tabela(['orožje', 'povpr. škoda', 'največ', 'na enega živega', 'brez učinka', 'izločitev', 'sebi in svojim'], rows);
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
if (has('orozja')) await orozja(); else if (has('zadetki')) zadetki(); else await tekme();
if (!POSAMIC) console.log(`  (${((Date.now() - t0) / 1000).toFixed(0)} s)`);
