/* =====================================================================
   ALU OBRAMBA — puzzles.js: uganke (čista logika, testi).
     Razbij zaboje     mreža zabojev s skritimi stroji in rjavci; kar dobiš, postaviš.
     Obrnjena izmena   igralec je korozija: za rjo pošilja rjavce nad postavljene stroje
                       (ukaz { t:'poslji', r, k }, cene B.send), cilj je levi rob v vseh vrstah.
   Vsaka ima 9 ročnih ugank in neskončni način. Generator vsako uganko REŠI (solveCrates brez
   kukanja v zaboje, solveReverse s simulacijo) in vrne le rešljive.
   Format nivoja: crates [[vrstica, stolpec, vsebina, znano?]] + belt.hand · reverse { cards, rja } + pre.
   ===================================================================== */
import { B } from './balance.js';
import { createState, step, canSend } from './sim.js';
import { createAutopilot } from './autopilot.js';
import { make } from './rng.js';

/* ------------------------------------------------------------ zapis z zemljevidom */

const KEY = {
  C: 'celica', S: 'stiskalnica', D: 'dvojna', V: 'ventilator', B: 'blok', P: 'paleta', T: 'termit', K: 'kalup', R: 'robot', X: 'skarje', M: 'magnet', G: 'trak', I: 'iskrilnik',
  r: 'rjavec', c: 'celada', v: 'vedro', z: 'vrtinec', s: 'scit', k: 'skakac', l: 'lestvicar', a: 'kislina', g: 'velikan',
};
/** Pet vrstic znakov → [vrstica, stolpec, kaj]; from = prvi stolpec, pika = prazno. */
const cells = (rows, from) => rows.flatMap((s, r) => [...s].map((ch, i) => (ch === '.' ? null : [r + 1, from + i, KEY[ch]])).filter(Boolean));

/* ------------------------------------------------------------ Razbij zaboje */

/** known: vrste strojev, katerih zaboji so označeni (zelen znak). */
const crateLevel = (id, name, rows, { known = '', text = [], hp = 1, goal = null } = {}) => {
  const list = cells(rows, 10 - rows[0].length), mark = new Set([...known].map(k => KEY[k]));
  return { id, name, world: 2, sky: false, start: 0, belt: { hand: true }, hpMul: hp, goal, text, crates: list.map(([r, c, k]) => (mark.has(k) ? [r, c, k, 1] : [r, c, k])) };
};
export const CRATES = [
  crateLevel('zaboj-1', 'Prvi zaboji', ['....', 'SrS.', 'rSSr', 'SrS.', '....'], { text: ['Zaboji z izgubljenimi nalepkami. V nekaterih so stroji, v nekaterih pa stanujejo.', 'Razbijaj od leve in najprej postavi, kar dobiš.'] }),
  crateLevel('zaboj-2', 'Napačna pošta', ['rSS.', 'SrBr', 'SScS', 'SrBr', 'rSS.'], { known: 'B', text: ['Zeleni znak pomeni, da je v zaboju zagotovo stroj. Za ostale ne jamči nihče.'] }),
  crateLevel('zaboj-3', 'Hladna veriga', ['SrVr', 'VScr', 'SzSz', 'VScr', 'SrVr'], { known: 'V' }),
  crateLevel('zaboj-4', 'Pokvarljivo', ['SrrTr', 'SrScr', 'BSrrS', 'SrScr', 'SrrTr'], { known: 'T', text: ['V dveh zabojih je termit. Prihrani ga za gnečo, ne za prvega.'] }),
  crateLevel('zaboj-5', 'Težka kovina', ['SSrvS', 'SrcSr', 'RSrcS', 'SrcSr', 'SSrvS'], { known: 'R' }),
  crateLevel('zaboj-6', 'Ščiti in škarje', ['SRsXr', 'RScrS', 'SSrsR', 'RScrS', 'SRsXr'], { known: 'RX' }),
  crateLevel('zaboj-7', 'Skladišče brez oken', ['SRSkrc', 'PSrcSr', 'SVSzTv', 'PSrcSr', 'SRSkrc'], { known: 'PT' }),
  crateLevel('zaboj-8', 'Carina', ['SDRvcS', 'VSrlSB', 'SRscrT', 'VSrSSB', 'SDRrcS'], { known: 'DT' }),
  crateLevel('zaboj-9', 'Velika inventura', ['SDRcvS', 'SVSsTr', 'XSTTgD', 'SVSsTr', 'SDRcvS'], { known: 'XT', text: ['V enem zaboju je nekaj velikega. Slišim ga dihati.'] }),
];

/** Neskončni način: n = zaporedna uganka (od 1), seed = igra. Vedno rešljiva. */
export function crateEndless(n, seed) {
  const size = Math.min(6, 4 + Math.floor(n / 4)), total = Math.min(30, 11 + Math.floor(n * 1.4));
  for (let i = 0; ; i++) {
    const rnd = make(`alu-zaboji:${seed}:${n}:${i}`), spots = [];
    for (let r = 1; r <= 5; r++) for (let c = 10 - size; c <= 9; c++) spots.push([r, c]);
    const put = rnd.shuffle(spots).slice(0, total);
    const foes = ['rjavec', 'rjavec', 'rjavec', 'celada', ...(n > 2 ? ['vrtinec', 'scit'] : []), ...(n > 4 ? ['vedro', 'skakac'] : []), ...(n > 7 ? ['celada', 'vedro', 'lestvicar'] : [])];
    const help = ['stiskalnica', 'stiskalnica', 'stiskalnica', 'ventilator', 'dvojna', 'blok', 'robot', 'termit', 'skarje', 'kalup'];
    // ob neuspehu vsak poskus doda kanček več strojev
    const share = Math.max(0.3, Math.min(0.52, 0.3 + n * 0.016) - i * 0.03), foeN = Math.round(total * share);
    const crates = put.map(([r, c], j) => { const k = j < foeN ? rnd.pick(foes) : j < foeN + 4 ? 'stiskalnica' : rnd.pick(help); return j >= foeN && rnd() < 0.2 ? [r, c, k, 1] : [r, c, k]; });
    const L = { id: 'zaboji', name: `Zaboji brez konca · ${n}`, world: 2, sky: false, start: 0, belt: { hand: true }, hpMul: 1 + Math.min(48, Math.max(0, n - 12)) * 0.03, text: [], waves: [], crates: crates.sort((a, b) => a[0] - b[0] || a[1] - b[1]) };
    if (solveCrates(L)) return L;
  }
}

/** Igralec, ki v zaboje ne kuka: postavi, kar ima, in razbije najbližji zaboj v najmočnejši vrsti. */
export function crateMove(st, ap) {
  const cmds = ap(st);
  if (cmds.some(c => c.t === 'postavi') || st.step % 10) return cmds;
  const busy = st.enemies.filter(e => e.hp > 0).length;
  const shooters = r => st.units.filter(u => u.r === r && !['blok', 'paleta', 'kalup', 'celica'].includes(u.u)).length;
  const waiting = st.belt.filter(u => u !== 'termit' && u !== 'kalup').length;
  if (busy > (st.crates.length < 4 ? 1 : 0) || (waiting && st.step % 300)) return cmds;
  const left = {};
  for (const k of st.crates) if (!left[k.r] || k.c < left[k.r].c) left[k.r] = k;
  const pick = Object.values(left).sort((a, b) => (b.m ? 1 : 0) - (a.m ? 1 : 0) || shooters(b.r) - shooters(a.r) || a.c - b.c || a.r - b.r)[0];
  if (pick) cmds.push({ t: 'razbij', r: pick.r, c: pick.c });
  return cmds;
}
export function solveCrates(L) {
  const st = createState(L, { seed: L.id }), ap = createAutopilot();
  while (!st.over && st.step < B.hz * 600) step(st, crateMove(st, ap));
  return !!st.over?.won;
}

/* ------------------------------------------------------------ Obrnjena izmena */

const reverseLevel = (id, name, rows, cards, rja, text = []) => ({ id, name, world: 1, sky: false, noMowers: true, rate: 2, start: 0, waves: [], pre: cells(rows, 1).map(([r, c, k]) => [k, r, c]), reverse: { cards, rja }, text });
export const REVERSE = [
  reverseLevel('obrat-1', 'Prvi šiht', ['CS....', 'CS....', 'C.....', 'CS....', 'CS....'], ['rjavec', 'celada'], 0, ['Dober večer. Jaz sem Mojster Oksid. Nocoj delaš zame.', 'Za rjo pošiljaš rjavce. V vsaki vrsti mora eden priti do levega roba. Pojedena celica ti vrne 25 rje.']),
  reverseLevel('obrat-2', 'Čez zid', ['CS.B..', 'CS....', 'CSS...', 'CS....', 'CS.B..'], ['rjavec', 'celada', 'skakac'], 0, ['Blok stoji tam, da ga preskočiš.']),
  reverseLevel('obrat-3', 'Vedra ven', ['CSS...', 'CVS...', 'CSSB..', 'CVS...', 'CSS...'], ['rjavec', 'celada', 'vedro', 'vrtinec'], 0),
  reverseLevel('obrat-4', 'Plamen v očeh', ['CSR...', 'CCS.B.', 'CRR...', 'CCS.B.', 'CSR...'], ['celada', 'vedro', 'skakac', 'kislina'], 0, ['Robot vari samo tri polja daleč. Brizgalec jih ima dve. Računaj.']),
  reverseLevel('obrat-5', 'Magnetna nevihta', ['CSS.B.', 'CSM...', 'CDS.B.', 'CSM...', 'CSS.B.'], ['rjavec', 'vedro', 'skakac', 'lestvicar'], 0, ['Magnet krade vedra. Skakaču pa nima česa vzeti.']),
  reverseLevel('obrat-6', 'Od zadaj', ['CCD.B.', 'CSS.P.', 'CVD.B.', 'CSS.P.', 'CCD.B.'], ['rjavec', 'vedro', 'kopac', 'lestvicar', 'vrtinec'], 0, ['Kopač pride ven pri celicah. Tam nihče ne gleda.']),
  reverseLevel('obrat-7', 'Balonarji', ['CDS.P.', 'CVS.B.', 'CDDG..', 'CVS.B.', 'CDS.P.'], ['rjavec', 'vedro', 'balon', 'scit', 'lestvicar'], 0),
  reverseLevel('obrat-8', 'Težka gradbena', ['CDRG.B', 'CSXS.B', 'CVDR.P', 'CSXS.B', 'CDRG.B'], ['celada', 'vedro', 'valjar', 'kopac', 'skakac', 'kislina'], 0, ['Nocoj imaš valjar. Vozniški izpit ni potreben.']),
  reverseLevel('obrat-9', 'Cela tovarna', ['CDDR.P', 'CVSR.B', 'CDVXGP', 'CVSR.B', 'CDDR.P'], ['celada', 'vedro', 'balon', 'kopac', 'valjar', 'velikan', 'skakac'], 0, ['Jožetova najboljša postavitev. Učil me je, zdaj pa jaz učim njo.']),
];

/** Skupine rjavcev, ki jih reševalec poskusi v eni vrsti, od najcenejše. */
function packs(cards) {
  const out = cards.map(k => [k]);
  for (const a of cards) for (const b of cards) out.push([a, b]);
  for (const a of cards) out.push([a, a, a], [a, a, a, a]);
  const tank = ['velikan', 'vedro', 'celada'].find(k => cards.includes(k)), cheap = ['rjavec', 'vrtinec', 'celada', 'skakac'].find(k => cards.includes(k));
  if (tank && cheap) out.push([tank, tank, cheap], [tank, tank, tank, cheap], [tank, tank, tank, tank, cheap, cheap], [tank, tank, tank, tank, tank, tank, cheap]);
  const cost = p => p.reduce((s, k) => s + B.send[k], 0);
  return out.map(p => ({ p, cost: cost(p) })).sort((a, b) => a.cost - b.cost);
}
/**
 * Reši Obrnjeno izmeno: po vrstah poišče najcenejšo skupino, ki pride do roba (s simulacijo).
 * @returns {null | { cost:number, plan:{r:number,p:string[]}[], spend:number }} cost = najmanjša začetna rja za ta načrt
 */
export function solveReverse(L) {
  let st = createState({ ...L, reverse: { ...L.reverse, rja: 1e6 } }, { seed: L.id });
  const all = packs(L.reverse.cards), plan = [];
  let low = 0;
  for (const r of st.L.rows) {
    let done = null;
    for (const { p } of all) {
      const s = structuredClone(st), todo = [...p];
      let min = s.rja;
      const end = s.step + B.hz * 150;
      while (!s.over && s.step < end && !s.goals.includes(r)) {
        const go = todo.length && !canSend(s, r, todo[0]) ? [{ t: 'poslji', r, k: todo.shift() }] : null;
        step(s, go);
        if (s.rja < min) min = s.rja;
        if (!todo.length && !s.enemies.length) break;
      }
      if (!s.goals.includes(r)) continue;
      while (!s.over && s.enemies.length && s.step < end) step(s);           // ostali dokončajo pot (pojedene celice)
      done = { s, p, min };
      break;
    }
    if (!done) return null;
    low = Math.max(low, 1e6 - done.min); plan.push({ r, p: done.p }); st = done.s;
  }
  return { cost: low, plan, spend: plan.reduce((n, q) => n + q.p.reduce((m, k) => m + B.send[k], 0), 0) };
}
const startRja = cost => Math.ceil(cost * B.reverse.slack / 25) * 25;

const ROW = [['S'], ['SS', 'S.B'], ['SV', 'SSB', 'RS'], ['DS', 'SRB', 'SVB', 'MS'], ['DSB', 'VDB', 'SRP', 'SSX'], ['DDB', 'DVRP', 'SXSB', 'VSGB'], ['DDRP', 'DVGB', 'DXRB', 'DVSP']];
const DECKS = [['rjavec', 'celada'], ['rjavec', 'celada', 'skakac', 'vrtinec'], ['rjavec', 'celada', 'vedro', 'skakac', 'kislina'], ['rjavec', 'vedro', 'lestvicar', 'kopac', 'scit'], ['celada', 'vedro', 'balon', 'skakac', 'valjar'], ['celada', 'vedro', 'kopac', 'valjar', 'balon', 'velikan']];
/** Neskončni način Obrnjene izmene: naključna postavitev, začetna rja = najcenejša znana rešitev × B.reverse.slack. */
export function reverseEndless(n, seed) {
  for (let i = 0; ; i++) {
    const rnd = make(`alu-obrat:${seed}:${n}:${i}`), lvl = Math.min(ROW.length - 1, n / 2.2);
    const rows = Array.from({ length: 5 }, () => 'C' + rnd.pick(ROW[Math.max(0, Math.min(ROW.length - 1, Math.round(lvl - 0.8 + rnd() * 1.6)))]));
    const cards = DECKS[Math.min(DECKS.length - 1, Math.floor(n / 2.5) + (rnd() < 0.3 ? 1 : 0))];
    const L = reverseLevel('obrat', `Obrat brez konca · ${n}`, rows.map(s => s.padEnd(6, '.')), cards, 0);
    const s = solveReverse(L);
    if (s) { L.reverse.rja = startRja(s.cost); return L; }
  }
}
// začetna rja ročnih ugank: iz solveReverse (node tools/alu-obramba-tune.mjs --uganke), zapisana, da se meni naloži takoj
const RJA = { 'obrat-1': 600, 'obrat-2': 475, 'obrat-3': 1250, 'obrat-4': 425, 'obrat-5': 1075, 'obrat-6': 1625, 'obrat-7': 1225, 'obrat-8': 2200, 'obrat-9': 1625 };
for (const L of REVERSE) L.reverse.rja = RJA[L.id] || 0;
export const PUZZLES = [...CRATES, ...REVERSE];
export const puzzleLevel = id => PUZZLES.find(p => p.id === id);
