/* =====================================================================
   ALU OBRAMBA — versus.js: »Tovarna proti koroziji« in skupne stvari za več igralcev (čista logika, testi).
     versusLevel(svet)                 nivo za versus (brez valov: rjavce pošilja korozija)
     splitRows(vrst, n, sredina)       delitev vrst med n igralcev (own[r] = indeks, -2 = skupna srednja)
     vsPlayers / vsOwn                 igralci v sim (branilci najprej, nato korozija) in vrste vsake strani
     createCorrosionBot(o)             bot korozije: bot(st, p) → ukazi
     createDefenderBot(o)              bot branilca (avtopilot iz 1. dela z zamudo): bot(st, p) → ukazi
     botMatch(o)                       bot proti botu (testi in tools/alu-obramba-tune.mjs --versus)
   Pravila: branilec gradi levo od B.vs.zone, korozija postavlja kotle (rja) in lijake (rjavci) v stolpce zone … 7,
   v zadnjem stolpcu stojijo rjasti sodi. Korozija zmaga, ko rjavec pride do levega roba v B.vs.need vrstah
   (prvič v vrsti ga ustavi viličar), branilec, ko uniči B.vs.need sodov ali zdrži B.vs.limit sekund.
   ===================================================================== */
import { B } from './balance.js';
import { UNITS, UNIT_IDS } from './units.js';
import { ENEMIES } from './enemies.js';
import { TERRAINS, allowedUnits } from './level.js';
import { createState, step, viewFor, walletOf, canSend, canRig, rigAt, unitAt, sideOf, maySend } from './sim.js';
import { createAutopilot, chooseLoadout, DPS } from './autopilot.js';
import { make } from './rng.js';

/** Tereni za versus (streha ne, ker ravni streli ne sežejo do sodov). */
export const VS_WORLDS = [1, 2, 3, 4];
/** Rjavci, ki jih korozija lahko izbere (cene v B.send). */
export const FOE_IDS = Object.keys(B.send);
export const RIG_IDS = ['kotel', 'lijak'];
export const DIFFS = { lahka: 'Lahka', normalna: 'Normalna', tezka: 'Težka' };

/** Nivo za versus na terenu w. */
export function versusLevel(world = 1) {
  const T = TERRAINS[world] || TERRAINS[1];
  return { id: 'vs-' + T.id, name: `Versus: ${T.name}`, world, start: B.vs.start, sky: true, waves: [], versus: {}, ban: ['mala', 'kondenzator'], text: [] };
}

/**
 * Delitev vrst: zaporedni pasovi, prvi igralci dobijo ostanek. Pri dveh igralcih in lihem številu vrst je srednja
 * vrsta 'skupna' (-2: oba gradita) ali 'izmenicno' (-2, sim jo ob vsakem valu preda drugemu); brez tega je prvega.
 */
export function splitRows(rows, n, mid = 'skupna') {
  if (n <= 1) return Array(rows).fill(0);
  if (n === 2 && rows % 2 && mid) { const h = (rows - 1) / 2; return Array.from({ length: rows }, (_, r) => (r < h ? 0 : r > h ? 1 : -2)); }
  const out = [], base = Math.floor(rows / n), rem = rows % n;
  for (let p = 0; p < n; p++) for (let i = 0; i < base + (p < rem ? 1 : 0); i++) out.push(p);
  return out;
}
/** Preslika delitev z indeksi 0..n-1 na indekse igralcev (npr. korozija je igralec 2 in 3). */
export const mapOwn = (own, idx) => own.map(o => (o >= 0 ? idx[o] : o));

/**
 * Igralci za createState v versusu: branilci (b) najprej, nato korozija (k).
 * picks: { b: [[stroji], …], k: [[rjavci], …] }
 */
export function vsPlayers(picks) {
  return [...picks.b.map(cards => ({ side: 'b', cards })), ...picks.k.map(foes => ({ side: 'k', foes: [...RIG_IDS, ...foes] }))];
}
/** Lastništvo vrst v versusu: own (branilci gradijo), send (korozija pošilja). */
export function vsOwn(nb, nk, rows = B.rows) {
  return { own: mapOwn(splitRows(rows, nb, 'skupna'), [0, 1]).map(o => (o === -2 ? -1 : o)), send: mapOwn(splitRows(rows, nk, 'skupna'), [nb, nb + 1]).map(o => (o === -2 ? -1 : o)) };
}
/** Stanje versusa (vsi odjemalci in boti). */
export function versusState(world, picks, seed = 'vs') {
  const nb = picks.b.length, nk = picks.k.length;
  return createState(versusLevel(world), { seed, players: vsPlayers(picks), ...vsOwn(nb, nk), shared: false });
}

/* ------------------------------------------------------------ izbira kart */

/** Stroji za branilca v versusu: vsi osnovni in nadgrajeni, kar teren dovoli (enaki pogoji za vse). */
export const vsUnits = world => allowedUnits(versusLevel(world), UNIT_IDS).filter(u => !UNITS[u].helper);
/** Rjavci, ki gredo na teren (plavalcev ni v naboru; kopač in valjar le na suho). */
export const vsFoes = () => FOE_IDS.slice();
/** Predlog kart za branilca (pozna vse možne rjavce, izbire nasprotnika ne). */
export function defLoadout(world, n = B.vs.slots) {
  const L = { ...versusLevel(world), waves: [{ t: 1, e: [], pool: FOE_IDS, pts: 1 }] };
  return chooseLoadout(L, vsUnits(world), n);
}
/** Predlog kart za korozijo po težavnosti (seme da različne, a ponovljive nabore). */
export function foeLoadout(diff = 'normalna', seed = 'x', n = B.vs.foes) {
  const rnd = make('vs-foes:' + seed);
  const core = diff === 'lahka' ? ['rjavec', 'celada', 'vrtinec'] : diff === 'tezka' ? ['rjavec', 'celada', 'skakac', 'vedro'] : ['rjavec', 'celada', 'skakac'];
  const rest = rnd.shuffle(FOE_IDS.filter(k => !core.includes(k)));
  return [...core, ...rest].slice(0, n);
}

/* ------------------------------------------------------------ bot korozije */

/** Moč obrambe v vrsti (za bota korozije): strelci, zidovi, viličar. */
function lane(st, r) {
  let dps = 0, wall = 0;
  for (const u of st.units) if (u.r === r && u.hp > 0) { dps += DPS[u.u] || (UNITS[u.u].shoot ? 14 : 0); if (UNITS[u.u].wall) wall += u.hp; }
  const mower = st.mowers.find(m => m.r === r);
  const foes = st.enemies.filter(e => e.r === r && e.hp > 0).reduce((s, e) => s + e.hp + e.armor, 0);
  return { r, dps, wall, mower: !!mower && mower.s === 0, foes, broken: st.goals.includes(r), barrel: st.rigs.find(g => g.k === 'sod' && g.r === r) };
}

/**
 * Bot korozije. o: { diff: lahka|normalna|tezka, seed }. Vrne bot(st, p) → ukazi (največ en na premislek).
 * Načrt: kotli v vrste, kjer ogrožajo sod (ščitijo ga), varčevanje za napad, napad v najšibkejšo vrsto
 * z rjavci po meri (zid → skakač, lestvičar, kislina; veliko strelcev → vedro, ščit; pozno velikan).
 */
export function createCorrosionBot({ diff = 'normalna', seed = 'bot' } = {}) {
  const D = B.vs.bot[diff] || B.vs.bot.normalna, rnd = make('vs-bot:' + seed);
  let last = -99, target = -1, burst = 0;
  return (st, p) => {
    if (st.over || st.phase !== 'igra' || st.step - last < D.think) return [];
    last = st.step;
    const w = walletOf(st, p), v = viewFor(st, p);
    const has = k => w.foes.some(f => f.k === k && f.cd <= 0);
    const rows = st.L.rows.filter(r => maySend(st, r, p) && !st.goals.includes(r)).map(r => lane(st, r));
    if (!rows.length) return [];
    // gospodarstvo: kotel pred najbolj načetim sodom (ali v najmirnejšo vrsto)
    const kotli = st.rigs.filter(g => g.k === 'kotel' && g.o === p).length;
    const want = 1 + Math.floor(st.step / (B.hz * 75)) + (diff === 'tezka' ? 1 : 0);
    if (has('kotel') && kotli < Math.min(4, want) && w.rja >= B.vs.rigs.kotel.cost + (kotli ? 50 : 0)) {
      const order = [...rows].sort((a, b) => (a.barrel?.hp ?? 9e9) - (b.barrel?.hp ?? 9e9) || a.dps - b.dps);
      for (const l of order) for (const c of [B.cols - 2, st.vs.zone]) if (!canRig(v, l.r, c, 'kotel')) return [{ t: 'gradi', k: 'kotel', r: l.r, c }];
    }
    if (has('lijak') && w.rja >= B.vs.rigs.lijak.cost + 150 && st.step > B.hz * 60 && st.rigs.filter(g => g.k === 'lijak' && g.o === p).length < B.vs.lijaki) {
      const l = [...rows].sort((a, b) => a.dps - b.dps)[0];
      for (const c of [st.vs.zone, B.cols - 2]) if (!canRig(v, l.r, c, 'lijak')) return [{ t: 'gradi', k: 'lijak', r: l.r, c }];
    }
    // za kotel, ki ga še želi, prihrani (sicer bi rja odtekla v posamezne rjavce)
    const reserve = kotli < Math.min(4, want) ? B.vs.rigs.kotel.cost : 0;
    // cilj: najšibkejša vrsta (viličar že porabljen je vreden največ)
    const score = l => l.dps * 18 + l.wall * 0.25 + (l.mower ? 900 : 0) - l.foes * 0.6;
    const sorted = [...rows].sort((a, b) => score(a) - score(b));
    if (target < 0 || !rows.some(l => l.r === target) || rnd() < 0.08) target = (rnd() < D.err ? rnd.pick(rows) : sorted[0]).r;
    const L = rows.find(l => l.r === target);
    // varčevanje: težji bot zbere za val, nato pošlje več zapored
    const need = D.save && st.step > B.hz * 25 ? 150 + Math.min(250, st.step / B.hz / 2) : 0;
    if (!burst && w.rja < need + reserve) return [];
    if (!burst && need) burst = 3 + Math.floor(rnd() * 3);
    const pickKind = () => {
      const pool = [];
      if (L.wall > 1500) pool.push('skakac', 'lestvicar', 'kislina');
      if (L.dps > 30) pool.push('vedro', 'scit', 'celada');
      if (w.rja > 450 && st.step > B.hz * 90) pool.push('velikan', 'valjar');
      if (!L.mower) pool.push('vrtinec', 'rjavec', 'skakac');
      pool.push('celada', 'rjavec', 'kopac', 'balon');
      const ok = pool.filter(k => has(k) && !canSend(v, L.r, k));
      if (!ok.length) return null;
      return rnd() < D.err ? rnd.pick(ok) : ok[0];
    };
    const k = pickKind();
    if (!k) return [];
    if (burst) burst--;
    return [{ t: 'poslji', r: L.r, k }];
  };
}

/** Bot branilca: avtopilot s premislekom po težavnosti in deležem pobranih ingotov. */
export function createDefenderBot({ diff = 'normalna' } = {}) {
  const D = B.vs.bot[diff] || B.vs.bot.normalna;
  const ap = createAutopilot({ every: Math.round(D.think * 0.8), pick: D.pick });
  return (st, p) => ap(viewFor(st, p)).map(c => ({ ...c, p }));
}

/** Bot za stran igralca p. */
export const botFor = (st, p, o) => (sideOf(st, p) === 'k' ? createCorrosionBot(o) : createDefenderBot(o));

/**
 * Bot proti botu (testi, uglaševanje). → { won: 'b'|'k', reason, sec, broken, goals }
 * o: { world, seed, def: težavnost branilca, foe: težavnost korozije }
 */
export function botMatch({ world = 1, seed = 'm', def = 'normalna', foe = 'normalna' } = {}) {
  const st = versusState(world, { b: [defLoadout(world)], k: [foeLoadout(foe, seed)] }, seed);
  const bots = [createDefenderBot({ diff: def }), createCorrosionBot({ diff: foe, seed })];
  for (let i = 0; i < B.vs.limit * B.hz + 10 && !st.over; i++) {
    const cmds = [];
    for (let p = 0; p < bots.length; p++) for (const c of bots[p](st, p)) cmds.push({ ...c, p });
    step(st, cmds);
  }
  return { won: st.over?.side || 'b', reason: st.over?.reason || 'cas', sec: Math.round(st.step / B.hz), broken: st.vs.broken, goals: st.goals.length };
}

/* ------------------------------------------------------------ niz »najboljši iz 3« */

/** Nov niz: a in b sta skupini igralcev (id-ji); v 1. igri brani a. */
export const newSeries = (a, b) => ({ teams: [a, b], wins: [0, 0], game: 0, log: [] });
/** Kdo brani v igri g (strani se menjajo). → indeks ekipe */
export const defenderTeam = (s, g = s.game) => g % 2;
/** Zapiši izid igre: zmagala je stran side ('b' | 'k'). */
export function recordGame(s, side) {
  const d = defenderTeam(s), win = side === 'b' ? d : 1 - d;
  const wins = s.wins.slice(); wins[win]++;
  return { ...s, wins, game: s.game + 1, log: [...s.log, { def: d, win, side }] };
}
export const seriesOver = s => s.wins[0] >= 2 || s.wins[1] >= 2;
export const seriesWinner = s => (s.wins[0] >= 2 ? 0 : s.wins[1] >= 2 ? 1 : -1);
/** Obrat: zmagovalec niza je izgubil prvo igro. */
export const comeback = s => seriesOver(s) && s.log[0] && s.log[0].win !== seriesWinner(s);

/** Ali je kartica rjavca na voljo na terenu (water/land). */
export const foeFits = (k, world) => { const d = ENEMIES[k], wet = (TERRAINS[world]?.water || []).length > 0; return !d.water || wet; };
export { rigAt, unitAt };
