/* =====================================================================
   ALU OBRAMBA — modes.js: načini iz podatkov (čista logika, testi):
   Nadurno delo (nivoji kampanje še enkrat, težje), Preživetje (krogi po 5 valov)
   in 8 mini-iger. Vsak način vrne navaden nivo (JSON, format v README.md).
   ===================================================================== */
import { B } from './balance.js';
import { UNITS, CAMP_IDS } from './units.js';
import { createState, addUnit } from './sim.js';
import { TERRAINS, allowedUnits } from './level.js';
import { make } from './rng.js';

/* ------------------------------------------------------------ Nadurno delo */

/** Teh strojev igra nikoli ne vsili: brez njih ali z njimi nivo ni več igra izbire. */
const FREE_CHOICE = new Set(['celica', 'stiskalnica', 'zerjav', 'splav', 'nosilec', 'kondenzator', 'reflektor', 'strelovod', 'crpalka', 'valj']);
/** Žreb vsiljenih strojev, ki ga tu preskočimo, ker nivo z njim ni bil dobro rešljiv (tools/alu-obramba-tune.mjs --nadure --zreb). */
export const SKIP = { '3-7': 12, '3-9': 1, '3-10': 6, '4-8': 5, '4-9': 5, '5-8': 3 };
/** Nivo kampanje v Nadurnem delu: močnejši rjavci, dva stroja na karticah izbere tovarna. */
export function overtimeLevel(L) {
  const o = { ...L, id: 'n' + L.id, src: L.id, hpMul: (L.hpMul || 1) * B.over.hp, start: (L.start ?? B.startIngots) + B.over.start + (L.boss ? 500 : 0), reward: null, text: ['Nadure. Isti nivo, trši rjavci. Dva stroja sem izbral jaz, ostale izberi ti.'] };
  if (L.given || L.belt) return { ...o, text: ['Nadure. Isti nivo, trši rjavci, plača pa enaka. Skoraj.'] };
  const rnd = make('nadure:' + L.id), pool = allowedUnits(L, CAMP_IDS).filter(u => !FREE_CHOICE.has(u));
  for (let i = SKIP[L.id] || 0; i > 0; i--) rnd.shuffle(pool);
  return { ...o, locked: rnd.shuffle(pool).slice(0, B.over.locked) };
}

/* ------------------------------------------------------------ Preživetje */

/** Tereni Preživetja (svet → seme lestvice = TERRAINS[w].id). */
export const SURV_WORLDS = [1, 3, 4, 5];
const SURV_POOL = {
  1: ['rjavec', 'celada', 'vrtinec', 'scit', 'skakac', 'vedro', 'lestvicar', 'kislina', 'velikan'],
  3: ['rjavec', 'celada', 'plavalec', 'vreca', 'vedro', 'potapljac', 'scit', 'valjar', 'velikan'],
  4: ['rjavec', 'celada', 'skrivac', 'balon', 'vedro', 'scit', 'kislina', 'delovodja', 'valjar', 'velikan'],
  5: ['rjavec', 'celada', 'scit', 'vzmetnik', 'plezalec', 'deznik', 'vedro', 'balon', 'velikan'],
};
/** Nivo za en krog (round od 0): B.surv.chunk valov, vsak krog težji. */
export function survivalLevel(world, round, seed = 'x') {
  const S = B.surv, rnd = make(`alu-prezivetje:${seed}:${world}:${round}`), waves = [];
  let t = round ? 18 : 30;
  for (let i = 0; i < S.chunk; i++) {
    const n = round * S.chunk + i, big = i === S.chunk - 1;
    const pts = Math.max(1, Math.round((S.base + S.grow * Math.pow(n, S.pow)) * (big ? 1.5 : 1)));
    // nove vrste prihajajo postopoma; velikan šele, ko je val dovolj težak
    const pool = SURV_POOL[world].slice(0, Math.min(SURV_POOL[world].length, n < 2 ? 1 : 2 + Math.floor(n / 2))).filter(k => B.enemies[k].pts <= pts / 2 || k === 'rjavec');
    waves.push({ t: Math.round(t), pool, pts, ...(big ? { big: true } : {}) });
    t += S.gap + (big ? 6 : 0) + rnd() * 3;
  }
  return {
    id: 'prezivetje-' + TERRAINS[world].id, name: `Preživetje: ${TERRAINS[world].name}`, world, survival: true, start: S.start,
    hpMul: 1 + Math.max(0, round - S.hpFrom + 1) * S.hpStep, waves,
    ...(world === 5 ? { storm: 45, pre: ROOF_PRE, start: S.start + 250 } : {}), ...(world === 4 ? { start: S.start + 50 } : {}),
    text: round ? [] : ['Pet valov, kratek odmor, pa spet pet valov. Zmage ni, je samo rekord.', 'Na odmoru si izbereš nove kartice, stroji pa ostanejo, kjer so.'],
  };
}
const ROOF_PRE = [1, 2, 3, 4, 5].flatMap(r => [['nosilec', r, 1], ['nosilec', r, 2], ['nosilec', r, 3]]);

/* ------------------------------------------------------------ mini-igre */

const W = s => s.split('|').map(x => { const m = /^\s*(\d+)(!?)\s+(.*?)\s*$/.exec(x); return { t: +m[1], e: m[3].split(' '), ...(m[2] ? { big: true } : {}) }; });
const all = (u, c) => [1, 2, 3, 4, 5].map(r => [u, r, c]);
/** after: nivo kampanje, ki mini-igro odklene. */
export const MINIS = [
  { id: 'trak', name: 'Tekoči trak', icon: '🛤️', after: '1-5', desc: 'Stroji prihajajo po traku, ingotov ni.', level: {
    world: 1, belt: { every: 4.6, pool: { stiskalnica: 6, ventilator: 2, dvojna: 1.5, blok: 2, robot: 1.5, termit: 1.2, kalup: 1.2 } },
    goal: { type: 'units', n: 45 }, text: ['Trak teče, ti pa tudi. Kar pride, postavi.'],
    waves: W('16 rjavec|30 rjavec*2|44 celada rjavec|58 vrtinec*2|74 scit rjavec*2|94! rjavec*5 celada*2|122 skakac*2 rjavec|140 vedro rjavec*2|158 scit*2 celada|178 vrtinec*3 rjavec*2|200! rjavec*6 celada*3 vedro|232 scit*2 skakac*2|256! rjavec*7 celada*3 vedro*2 scit vrtinec*2') } },
  { id: 'posiljka', name: 'Velikanska pošiljka', icon: '📦', after: '2-10', desc: 'Pridejo samo oksidni velikani. Termita je dovolj.', level: {
    world: 1, hpMul: 0.52, start: 1200, given: ['termit', 'skarje', 'kalup', 'stiskalnica', 'ventilator'], costs: { termit: 50, kalup: 25 }, cds: { termit: 7, skarje: 5, kalup: 6 },
    goal: { type: 'units', n: 40 }, text: ['Naročil sem enega velikana za muzej. Poslali so paleto. Cenejša zlitina, en termit na kos.', 'Termit je po akcijski ceni in se hladi samo sedem sekund.'],
    waves: W('24 velikan|52 velikan|78 velikan*2|106 velikan*2|136! velikan*4|176 velikan*2|200 velikan*3|232! velikan*5') } },
  { id: 'izmena', name: 'Hitra izmena', icon: '⏩', after: '2-3', desc: 'Vse teče 2,5-krat hitreje, med valovi ni premora.', level: {
    world: 1, rate: 2.5, start: 300, goal: { type: 'kinds', n: 4 }, text: ['Šef je rekel, da se mudi. Danes so roke hitrejše od glave.'],
    waves: W('26 rjavec|38 rjavec*2|50 rjavec celada|62 vrtinec*2|74 rjavec*3|88! rjavec*4 celada*2|106 scit rjavec|118 rjavec*3 celada|130 vrtinec*2 rjavec|142 celada*2 rjavec*2|158! rjavec*6 celada*2 scit|180 vedro rjavec*2|194 vrtinec*3|208 scit*2 celada|226! rjavec*7 celada*3 vedro*2') } },
  { id: 'tema', name: 'Izpad elektrike', icon: '🕯️', after: '2-7', desc: 'Tema. Halo vidiš le, ko se zabliska.', level: {
    world: 1, dark: true, sky: true, start: 200, goal: { type: 'ingots', n: 300 }, text: ['Varovalko je vrglo. Zunaj pa nevihta, hvala bogu: vsaj svetlobe bo kaj.', 'Zapomni si, kje kaj stoji. Kartice vidiš, hale pa ne.'],
    waves: W('30 rjavec|52 rjavec*2|74 celada rjavec|96 scit rjavec|118 vrtinec*2|142! rjavec*4 celada*2|172 vedro rjavec|194 scit*2 rjavec|216 celada*3|242! rjavec*6 celada*2 vedro scit') } },
  { id: 'kegljanje', name: 'Kegljanje s koluti', icon: '🎳', after: '1-10', desc: 'Kotali kolute. Navaden se od rjavca odbije v sosednjo vrsto.', level: {
    world: 1, bowl: true, belt: { every: 2.6, pool: { kolut: 8, termkolut: 1.3, velkolut: 1 } },
    goal: { type: 'bounce', n: 12 }, text: ['Kolut pokotališ iz prvih treh stolpcev. Če se odbije in podre še koga, je to umetnost.', 'Rdeč poči, velik povozi vse v vrsti.'],
    waves: W('8 rjavec|18 rjavec*2|28 rjavec*3|40 celada rjavec*2|52 rjavec*4|68! rjavec*8 celada*2|92 vrtinec*2 rjavec*3|106 celada*2 rjavec*3|120 rjavec*6|136 vedro rjavec*3|154! rjavec*9 celada*3 vedro|182 vrtinec*3 rjavec*4|200! rjavec*10 celada*5 vedro') } },
  { id: 'ingoti', name: 'Lov na ingote', icon: '🪙', after: '1-7', desc: 'Ingoti dežujejo, rjavci jih kradejo. Naberi 2500, preden zmanjka valov.', level: {
    world: 1, hunt: { goal: 2500 }, start: 50, ban: ['celica', 'kondenzator', 'velika'], goal: { type: 'time', n: 210 }, text: ['Strešno okno je odprto in ingoti letijo na vse strani. Poberi jih, preden jih poberejo oni.'],
    waves: W('16 rjavec|34 rjavec*2|52 rjavec celada|70 vrtinec*2|88! rjavec*4 celada|112 rjavec*3 vrtinec|130 scit rjavec*2|148 celada*2 vrtinec*2|168! rjavec*5 celada*2 scit|194 vrtinec*3 celada|214 vedro rjavec*3|236! rjavec*6 celada*3 vedro|262 scit*2 vrtinec*3|286! rjavec*7 celada*3 vedro*2') } },
  { id: 'popravilo', name: 'Popravilo linije', icon: '🛠️', after: '2-5', desc: 'Stroji so načeti, imaš pa samo osem popravil.', level: {
    world: 1, repairs: 8, start: 100, sky: true, given: ['blok', 'kalup'], protect: 8, goal: { type: 'repairs', n: 4 },
    pre: [...all('stiskalnica', 2).map(p => [...p, 0.3]), ...[1, 3, 5].map(r => ['dvojna', r, 3, 0.25]), ...[2, 4].map(r => ['ventilator', r, 3, 0.25]), ...[1, 5].map(r => ['robot', r, 5, 0.4]), ...[2, 3, 4].map(r => ['blok', r, 6, 0.2])],
    text: ['Nočna izmena je linijo pustila v takem stanju. Z roko 🔧 stroj popraviš do konca, a le osemkrat.', 'Če ostane manj kot osem naših strojev, smo ob službo.'],
    waves: W('16 rjavec*2|34 celada rjavec|52 rjavec*3|70 vrtinec*2 rjavec|92! rjavec*5 celada*2|118 scit rjavec*2|136 vedro rjavec|154 celada*3|178! rjavec*6 celada*2 scit*2|206 vedro*2 vrtinec*2|230! rjavec*7 celada*3 vedro scit') } },
  { id: 'zadnja', name: 'Zadnja izmena', icon: '🏁', after: '3-5', desc: 'Vse postaviš pred začetkom. Med igro ne dobiš ničesar.', level: {
    world: 2, prep: true, sky: false, start: 5000, given: ['stiskalnica', 'dvojna', 'ventilator', 'robot', 'blok', 'paleta', 'trak', 'skarje', 'kalup', 'magnet'],
    goal: { type: 'ingots', n: 900 }, text: ['Pet tisoč ingotov in en sam poskus. Ko pritisneš Začni, grem jaz domov.'],
    waves: W('6 rjavec*2|20 rjavec*3 celada|34 celada*2 scit|48 vrtinec*3 rjavec*2|64! rjavec*6 celada*3 vedro|88 scit*2 lestvicar|104 skakac*2 vedro|120 vedro*2 celada*3|138! rjavec*7 scit*3 vedro*2 lestvicar|166 velikan|184 vedro*3 scit*2|204! velikan rjavec*8 celada*4 vedro*3') } },
];
export const MINI_IDS = MINIS.map(m => m.id);
export const miniLevel = id => { const m = MINIS.find(x => x.id === id); return { id: 'mini-' + m.id, name: m.name, ...m.level }; };

/* ------------------------------------------------------------ shranjeno Preživetje */

/** Stanje ob premoru → kratek zapis za napredek (game_saves): krog, ingoti, stroji, viličarji, sledi. */
export function packRun(st, world, seed) {
  return { w: world, round: st.round, seed, ingots: st.ingots, units: st.units.map(u => [u.u, u.r, u.c, Math.round(u.hp), u.pre ? 1 : 0, u.arm ? 1 : 0]), mow: st.mowers.map(m => [m.r, m.s === 0 ? 0 : 2]), kills: st.stats.nKills, lost: st.stats.lost };
}
const int = (v, max) => (Number.isFinite(v) ? Math.max(0, Math.min(max, Math.floor(v))) : 0);
/** Preveri shranjen zapis (tuj ali pokvarjen → null). */
export function cleanRun(o) {
  if (!o || typeof o !== 'object' || !SURV_WORLDS.includes(o.w) || !(o.round >= 1) || !Array.isArray(o.units)) return null;
  const units = o.units.filter(u => Array.isArray(u) && UNITS[u[0]] && !UNITS[u[0]].helper && u[1] >= 0 && u[1] < B.rows && u[2] >= 0 && u[2] < B.cols && u[3] > 0).slice(0, 90).map(u => [u[0], int(u[1], 4), int(u[2], 8), int(u[3], 20000), u[4] ? 1 : 0, u[5] ? 1 : 0]);
  return { w: o.w, round: int(o.round, 999), seed: String(o.seed || 'x').slice(0, 24), ingots: int(o.ingots, B.maxIngots), units, mow: (Array.isArray(o.mow) ? o.mow : []).filter(Array.isArray).slice(0, 5).map(m => [int(m[0], 4), m[1] ? 2 : 0]), kills: int(o.kills, 1e6), lost: int(o.lost, 1e6) };
}
/** Zapis → stanje v premoru pred krogom run.round (potem nextRound kot v živi igri). */
export function unpackRun(run, o = {}) {
  const L = survivalLevel(run.w, run.round - 1, run.seed), st = createState({ ...L, pre: [] }, { ...o, seed: `${L.id}:${run.seed}:${run.round}` });
  st.phase = 'premor'; st.round = run.round; st.ingots = run.ingots; st.L.pre = [];
  for (const [u, r, c, hp, pre, arm] of run.units) { const q = addUnit(st, u, r, c, !!pre); q.hp = hp; if (arm) q.arm = true; }
  st.mowers = run.mow.map(([r, s]) => ({ r, s, x: s ? B.cols + 2 : -0.6 }));
  st.stats.nKills = run.kills; st.stats.lost = run.lost;
  return st;
}
