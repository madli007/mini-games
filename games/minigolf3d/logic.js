/* =====================================================================
   MINIGOLF 3D — čista logika (brez DOM-a): točkovanje glede na par, nazivi, skupni rezultat,
   dnevni izbor lukenj in dodatka, izmenična igra (vrstni red, kdo je na vrsti), XP,
   pravila za napredek online (shared/progress.js) in branje holes/index.json.
   Testi: tests/minigolf3d.js (Node in tests.html).
   ===================================================================== */

export const GAME = 'minigolf3d';
/** Pot do seznama lukenj (isti seznam bere Godot: godot/minigolf3d/holes/index.json). */
export const HOLES_URL = '../../godot/minigolf3d/holes/index.json';
/** Različica fizike in igrišča. Ob spremembi, ki vpliva na rezultate, jo povečaj: lestvica igrišča, rekord in posnetek se začnejo znova. */
export const FIZIKA = 2;
/** Seme lestvice igrišča (stare lestvice ostanejo v bazi). */
export const COURSE_SEED = `igrisce:f${FIZIKA}`;
export const OVER_PAR_CAP = 4;
export const DAILY_HOLES = 5;
export const MAX_PLAYERS = 4;
export const BALL_COLORS = ['#f2403a', '#3380f2', '#33bf59', '#fac726'];

/** Dodatki dnevnega igrišča (parameter `mods` v startHole). */
export const MODS = [
  { id: 'led', name: 'Led povsod', icon: '🧊', desc: 'Vse steze so ledene — krogla drsi daleč.', mods: { ice: true } },
  { id: 'gravitacija', name: 'Nizka gravitacija', icon: '🪐', desc: 'Krogla leti dlje in pada počasneje.', mods: { lowGravity: true } },
  { id: 'veter', name: 'Veter', icon: '🌬️', desc: 'Stalen veter v znani smeri potiska kroglo.', mods: { wind: 0 } },
  { id: 'mala', name: 'Majhna luknja', icon: '🎯', desc: 'Luknja je za četrtino ožja.', mods: { smallCup: true } },
  { id: 'mlini', name: 'Hitri mlini', icon: '🌀', desc: 'Krila mlinov se vrtijo skoraj dvakrat hitreje.', mods: { fastMills: true } },
];

const WIND_TO = ['severu', 'severovzhodu', 'vzhodu', 'jugovzhodu', 'jugu', 'jugozahodu', 'zahodu', 'severozahodu'];
const WIND_ARROWS = ['↑', '↗', '→', '↘', '↓', '↙', '←', '↖'];

/* ------------------------------------------------------------------ seznam lukenj */

/**
 * Preveri holes/index.json (tuj vnos) in vrne seznam lukenj [{ id, name, par, tags }].
 * @throws {Error} ob neveljavni obliki
 */
export function parseHoleIndex(json) {
  if (!json || typeof json !== 'object' || !Array.isArray(json.holes)) throw new Error('holes/index.json: ni seznama lukenj');
  const out = [];
  const seen = new Set();
  for (const h of json.holes) {
    if (!h || !/^hole_\d{2}$/.test(h.id)) throw new Error('neveljaven id luknje ' + h?.id);
    if (seen.has(h.id)) throw new Error('podvojena luknja ' + h.id);
    seen.add(h.id);
    const par = h.par | 0;
    if (par < 2 || par > 5) throw new Error('neveljaven par ' + h.id);
    out.push({ id: h.id, name: String(h.name || h.id).slice(0, 40), par, tags: Array.isArray(h.tags) ? h.tags.map(String) : [] });
  }
  if (out.length < DAILY_HOLES) throw new Error('premalo lukenj');
  return out;
}

export const coursePar = holes => holes.reduce((s, h) => s + h.par, 0);
export const capFor = par => par + OVER_PAR_CAP;

/* ------------------------------------------------------------------ točkovanje */

/** Rezultat glede na par za prikaz: »E«, »−2«, »+3« (pravi minus). */
export function relPar(diff) {
  if (!diff) return 'E';
  return diff < 0 ? '−' + Math.abs(diff) : '+' + diff;
}

/** Naziv rezultata na luknji. */
export function scoreName(strokes, par) {
  if (strokes === 1) return 'Luknja v enem!';
  const d = strokes - par;
  if (d <= -4) return 'Kondor';
  return { [-3]: 'Albatros', [-2]: 'Orel', [-1]: 'Ptiček', 0: 'Par', 1: 'Bogi', 2: 'Dvojni bogi', 3: 'Trojni bogi' }[d] || relPar(d);
}

/** CSS razred barvne oznake: ace | eagle | birdie | par | bogey | double | worse. */
export function scoreClass(strokes, par) {
  if (strokes === 1) return 'ace';
  const d = strokes - par;
  if (d <= -2) return 'eagle';
  if (d === -1) return 'birdie';
  if (d === 0) return 'par';
  if (d === 1) return 'bogey';
  if (d === 2) return 'double';
  return 'worse';
}

/**
 * Skupni rezultat igralca.
 * @param {(number|null)[]} strokes udarci po luknjah (null = še ni odigrana)
 * @param {{par:number}[]} holes
 */
export function totals(strokes, holes) {
  let total = 0, par = 0, played = 0;
  holes.forEach((h, i) => {
    const s = strokes[i];
    if (Number.isFinite(s)) { total += s; par += h.par; played++; }
  });
  return { total, par, diff: total - par, played, text: relPar(total - par) };
}

/** Število lukenj pod parom. */
export const underParCount = (strokes, holes) => holes.filter((h, i) => Number.isFinite(strokes[i]) && strokes[i] < h.par).length;

/** XP: 20 za igrišče, +5 za vsako luknjo pod parom (dodatek največ 25). */
export function xpFor(strokes, holes) {
  return 20 + Math.min(25, 5 * underParCount(strokes, holes));
}

/** Solo: zmaga = rezultat ≤ par igrišča. */
export const soloWon = (strokes, holes) => totals(strokes, holes).diff <= 0;

/* ------------------------------------------------------------------ dnevno igrišče */

/**
 * Dnevni izbor: 5 lukenj (v vrstnem redu igrišča) in dodatek dneva.
 * @param {(seed:string)=>{():number, int:(a:number,b:number)=>number, shuffle:Function}} rngOf hub.rng
 * @param {string} day hub.dailySeed()
 */
export function dailyPick(rngOf, day, holes) {
  const r = rngOf(day + ':' + GAME);
  const idx = r.shuffle(holes.map((_, i) => i)).slice(0, DAILY_HOLES).sort((a, b) => a - b);
  const mod = MODS[r.int(0, MODS.length - 1)];
  const out = { day, holes: idx.map(i => holes[i].id), mod: { ...mod, mods: { ...mod.mods } } };
  if (mod.id === 'veter') {
    const k = r.int(0, 7);
    out.mod.mods.wind = k * 45;
    out.mod.desc = `Veter piha proti ${WIND_TO[k]} ${WIND_ARROWS[k]} (sever je smer od tee-ja prve luknje naprej).`;
    out.mod.arrow = WIND_ARROWS[k];
  }
  return out;
}

/* ------------------------------------------------------------------ izmenična igra */

/**
 * Vrstni red na luknji: najprej tisti z najmanj udarci na prejšnji luknji; ob enakosti ostane prejšnji vrstni red.
 * @param {number[]} prevOrder indeksi igralcev v vrstnem redu prejšnje luknje
 * @param {(number|null)[]} prevStrokes udarci na prejšnji luknji po indeksu igralca (null = prva luknja)
 */
export function holeOrder(prevOrder, prevStrokes) {
  if (!prevStrokes || prevStrokes.every(s => s == null)) return [...prevOrder];
  return [...prevOrder].sort((a, b) => (prevStrokes[a] ?? 99) - (prevStrokes[b] ?? 99) || prevOrder.indexOf(a) - prevOrder.indexOf(b));
}

/**
 * Kdo je na vrsti po udarcu: naslednji v vrstnem redu, ki luknje še ni končal (krožno).
 * @param {number} pos položaj trenutnega igralca v `order`
 * @param {boolean[]} done po položaju v `order`
 * @returns {number} položaj naslednjega ali -1, če so vsi končali
 */
export function nextTurn(pos, done) {
  const n = done.length;
  for (let k = 1; k <= n; k++) {
    const j = (pos + k) % n;
    if (!done[j]) return j;
  }
  return -1;
}

/** Razvrstitev igralcev po skupnem rezultatu (manj je bolje; ob enakosti več lukenj v enem, nato vrstni red). */
export function standings(cards, holes) {
  return cards.map((c, i) => ({ i, ...totals(c.strokes, holes), aces: c.strokes.filter(s => s === 1).length }))
    .sort((a, b) => a.total - b.total || b.aces - a.aces || a.i - b.i);
}

/* ------------------------------------------------------------------ dosežki (iz izidov lukenj) */

/**
 * Dosežki po odigranem igrišču / luknji.
 * @param {{ results: {strokes:number, par:number, penalties:number, ace:boolean, wallBounces:number, mill?:{present:boolean,firstTry:boolean}}[], complete:boolean, players:number }} p
 */
export function achievementsFor({ results, complete, players, practice = false }) {
  const out = [];
  if (practice) return out;
  if (results.some(r => r.ace)) out.push('ace');
  if (results.some(r => r.wallBounces >= 3 && r.strokes <= r.par + 1 && !r.capped && r.holed !== false)) out.push('trik');
  if (results.some(r => r.mill?.present && r.mill.firstTry)) out.push('mlin');
  if (complete) {
    const tot = results.reduce((s, r) => s + r.strokes, 0), par = results.reduce((s, r) => s + r.par, 0);
    if (tot < par) out.push('pod-par');
    if (results.every(r => !r.penalties)) out.push('brez-kazni');
  }
  if (complete && players >= 4) out.push('druzba');
  return out;
}

/* ------------------------------------------------------------------ napredek online (cloudSync) */

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const HOLE_ID = /^hole_\d{2}$/;
const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v);
const GHOST_RE = /^[A-Za-z0-9+/=]{0,12000}$/;
export const GHOST_MAX = 40000;

/** Odigrane luknje (za vadbo): seznam id-jev. */
export const checkPlayed = v => (Array.isArray(v) ? [...new Set(v.filter(x => typeof x === 'string' && HOLE_ID.test(x)))].sort().slice(0, 50) : undefined);
export const mergePlayed = (a, b) => [...new Set([...a, ...b])].sort().slice(0, 50);

/** Najboljši rezultat igrišča (celo število udarcev). */
export const checkBest = v => (Number.isInteger(v) && v > 0 && v < 200 ? v : undefined);

/** Dnevni poskus: { day, used (prvi začeti poskus šteje), best, reported, holes: [udarci] }. */
export function checkDaily(v) {
  if (!isObj(v) || !DAY.test(v.day)) return undefined;
  const best = Number.isInteger(v.best) && v.best > 0 && v.best < 200 ? v.best : null;
  return { day: v.day, used: !!v.used, best, reported: !!v.reported };
}
export function mergeDaily(a, b) {
  if (a.day !== b.day) return a.day > b.day ? a : b;
  const best = a.best == null ? b.best : b.best == null ? a.best : Math.min(a.best, b.best);
  return { day: a.day, used: a.used || b.used, best, reported: a.reported || b.reported };
}

/** Najboljši ghost igrišča: { score, holes: { hole_01: base64 } } (manj udarcev je bolje). */
export function checkGhost(v) {
  if (!isObj(v) || !Number.isInteger(v.score) || v.score <= 0 || !isObj(v.holes)) return undefined;
  const holes = {};
  let size = 0;
  for (const [k, d] of Object.entries(v.holes)) {
    if (!HOLE_ID.test(k) || typeof d !== 'string' || !GHOST_RE.test(d)) continue;
    size += d.length;
    if (size > GHOST_MAX) break;
    holes[k] = d;
  }
  return { score: v.score, holes };
}
export const mergeGhost = (a, b) => (b.score < a.score ? b : a);

/**
 * Igrišče v teku (osvežitev strani sredi igre ne sme pokvariti napredka).
 * { t, mode: 'igrisce'|'dnevno'|'izmenicno', holes: [id], idx, players: [{ name, me }], cards: [[udarci]], results: [[izid]], mod?, daily? }
 */
export function checkRun(v) {
  if (!isObj(v) || !['igrisce', 'dnevno', 'izmenicno'].includes(v.mode)) return undefined;
  if (!Array.isArray(v.holes) || !v.holes.length || v.holes.length > 9 || !v.holes.every(h => HOLE_ID.test(h))) return undefined;
  if (!Array.isArray(v.players) || !v.players.length || v.players.length > MAX_PLAYERS) return undefined;
  const n = v.holes.length;
  const idx = v.idx | 0;
  if (idx < 0 || idx > n) return undefined;
  const players = v.players.map(p => ({ name: String(p?.name || 'Igralec').slice(0, 20), me: !!p?.me }));
  const cards = players.map((_, i) => Array.from({ length: n }, (_, k) => {
    const s = v.cards?.[i]?.[k];
    return Number.isInteger(s) && s > 0 && s < 30 ? s : null;
  }));
  const results = Array.isArray(v.results) ? v.results.slice(0, n).map(r => (isObj(r) ? r : null)) : [];
  const out = { t: Number(v.t) || 0, mode: v.mode, holes: [...v.holes], idx, players, cards, results };
  if (v.daily && DAY.test(v.daily)) { out.daily = v.daily; out.counting = !!v.counting; }
  if (isObj(v.mod) && typeof v.mod.id === 'string') out.mod = { id: v.mod.id, name: String(v.mod.name || ''), mods: isObj(v.mod.mods) ? v.mod.mods : {} };
  return out;
}

/** Pravila za shared/progress.js (slot `napredek`). */
export function cloudRules(M) {
  return [
    { name: 'played', key: u => `minigolf3d:played:${u}`, check: checkPlayed, merge: mergePlayed },
    { name: `best${FIZIKA}`, key: u => `minigolf3d:best:f${FIZIKA}:${u}`, check: checkBest, merge: M.min },
    { name: 'daily', key: u => `minigolf3d:daily:${u}`, check: checkDaily, merge: mergeDaily },
    { name: `ghost${FIZIKA}`, key: u => `minigolf3d:ghost:f${FIZIKA}:${u}`, check: checkGhost, merge: mergeGhost },
    { name: `run${FIZIKA}`, key: u => `minigolf3d:run:f${FIZIKA}:${u}`, check: checkRun, merge: M.latest },
  ];
}

/** Prevelik zapis: najprej odreži ghost. */
export function shrinkBag(bag, max) {
  if (JSON.stringify({ v: 1, k: bag }).length > max && bag[`ghost${FIZIKA}`]) delete bag[`ghost${FIZIKA}`];
  return bag;
}
