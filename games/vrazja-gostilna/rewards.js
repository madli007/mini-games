/* VRAŽJA GOSTILNA — rewards.js: nagrade huba (XP, oddaja igre, dogodki nalog, dosežki) in lastna statistika iz končnega stanja partije; vsaka partija natanko enkrat.
   Kličeta ga game.js in net/table.js, nikoli prikaz. TV, gost, vaja in zapuščena partija ne oddajo ničesar; enako igra, dokler v games.json ni "live". */
import { SHORT_GAME, standings } from './engine/game.js';
import { LOGIC } from './engine/minis.js';
import { GRABS } from './engine/vrc.js';
import { NIGHTS, lastSeconds } from './engine/runda.js';

const GAME = 'vrazja-gostilna', KEEP = 30;
/** Toliko različnih mini iger je treba dobiti za dosežek vse-mini; število ne raste z novimi igrami. */
export const MANY = 6;
/** Dosežek dvanajst; tudi to število ostane, če pridejo nove igre. */
export const DOZEN = 12;
/** »Še eno rundo?«: tolikokrat v eni igri oditi v zadnji sekundi, preden vrag zaloputne vrata. */
export const NICK = 3;
export const XP = { game: 40, people: 60, bots: 20 };
/** Shramba: oddane partije (s koraki, ki še čakajo) in statistika; ključa sta vezana na igralca. */
export const paidKey = uid => `${GAME}:nagrade:${uid}`, statKey = uid => `${GAME}:statistika:${uid}`;
const CALLS = ['awardXp', 'reportGame', 'reportEvent', 'unlock'];

export const xpOf = ({ won, people, rounds }) => (XP.game + (won ? (people > 1 ? XP.people : XP.bots) : 0)) / (rounds <= SHORT_GAME ? 2 : 1);

/** Statistika je en sam objekt števil: partije, zmage, ključi in dobljene mini igre (m-<id>). Tuj zapis preveri, neznano zavrže;
    mini igre, ki je ta različica še ne pozna, pa ohrani, da je starejša naprava ne izbriše. */
export function checkStats(v) {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return undefined;
  const out = {};
  for (const k of Object.keys(v).slice(0, 60)) if ((['partije', 'zmage', 'kljuci'].includes(k) || /^m-[a-z]{2,12}$/.test(k)) && Number.isInteger(v[k]) && v[k] > 0) out[k] = v[k];
  return out;
}
/** Mini igre, ki jih je gost na sedežu dobil (tudi v ekipi ali kot miš). */
const wonMinis = (s, p) => p.tops.map(r => s.minis[Math.abs(r) - 1]);
export function addStats(old, s, seat) {
  const p = s.players[seat], out = { ...(checkStats(old) || {}) }, add = (k, n) => { if (n > 0) out[k] = (out[k] || 0) + n; };
  add('partije', 1); add('zmage', standings(s)[seat] === 1 ? 1 : 0); add('kljuci', p.keys);
  for (const id of wonMinis(s, p)) add('m-' + id, 1);
  return out;
}
/** Najboljša mini igra v statistiki: { id, n } ali null. */
export function bestMini(stats) {
  const l = Object.keys(LOGIC).map(id => ({ id, n: stats?.['m-' + id] || 0 })).sort((a, b) => b.n - a.n);
  return l[0].n ? l[0] : null;
}

/** Dosežki iz končnega stanja; stats = statistika, v kateri je ta partija že upoštevana. */
export function marks(s, seat, people, stats = {}) {
  const p = s.players[seat], pl = standings(s), won = pl[seat] === 1, got = Object.keys(LOGIC).filter(id => stats['m-' + id] > 0).length, inRound = r => p.buys.filter(b => b === r).length;
  return {
    'prvi-kljuc': p.buys.length > 0, 'prva-zmaga': won, 'zmaga-druzba': won && people > 1, 'polna-miza': won && s.players.length === 8,
    'dva-kljuca': p.buys.some(r => inRound(r) >= 2), macka: p.tops.some(r => r > 0 && s.minis[r - 1] === 'misi'),
    'vse-mini': got >= MANY, dvanajst: got >= DOZEN,
    'drobni-tisk': won && !p.buys.length && p.keys > 0, dolznik: won && p.loan,
  };
}
/** »Grabi vrč«: v vseh krogih je izbral vrč, ki ga ni nihče drug. m = končana mini igra (net/mini.js). */
export const soleMug = (m, seat) => m.id === 'vrc' && seat >= 0 && m.res.length === GRABS && m.res.every(all => all[seat] > 0 && all.every((v, i) => i === seat || v !== all[seat]));

/** »Še eno rundo?«: dovoljkrat je odšel tik pred vragom. */
export const lastMinute = (m, seat) => m.id === 'runda' && seat >= 0 && m.res.length === NIGHTS && lastSeconds(m.seed, m.res, seat) >= NICK;

/**
 * Kaj odda ta naprava za končano partijo; null = nič. people = ljudje za mizo ob koncu (z mano; boti ne štejejo).
 * Vrne korake [ime klica huba, …argumenti]; vsak se izvede enkrat.
 */
export function rewardOf({ state: s, seat, people, stats }) {
  if (s.phase !== 'end' || !(seat >= 0) || people < 1 || s.rounds < SHORT_GAME) return null;     // krajše partije so samo za preizkus (?krogi=)
  const p = s.players[seat], won = standings(s)[seat] === 1, out = [
    ['awardXp', xpOf({ won, people, rounds: s.rounds }), won ? 'zmaga' : 'partija'],
    ['reportGame', { won, players: people, score: p.keys }],
  ];
  if (p.buys.length) out.push(['reportEvent', `${GAME}:kljuc`, 1, { times: p.buys.length }]);
  if (p.tops.length) out.push(['reportEvent', `${GAME}:mini`, 1, { times: p.tops.length }]);
  if (won) out.push(['reportEvent', `${GAME}:zmaga`]);
  for (const [key, yes] of Object.entries(marks(s, seat, people, stats))) if (yes) out.push(['unlock', key]);
  return out;
}

/**
 * Oddaja. note() korake takoj zapiše (preživijo osvežitev), pay() jih pokliče, ko igralec izid že vidi. Vsak se odčrta tik pred klicem, zato se nobeden ne ponovi.
 * store = shared/storage.js · live() → ali igra že oddaja v hub
 */
export function createRewards({ hub, store, live }) {
  const uid = () => hub.userId, on = () => !!uid() && live() && !hub.device && !hub.guest;
  const read = () => { const v = store.load(paidKey(uid()), null); return Array.isArray(v) ? v.filter(x => x && typeof x.key === 'string' && Array.isArray(x.todo)) : []; };
  const write = v => store.save(paidKey(uid()), v.slice(-KEEP));
  let line = Promise.resolve();
  async function drain() {
    while (on()) {
      const all = read(), job = all.find(x => x.todo.length);
      if (!job) return;
      const [name, ...args] = job.todo.shift();
      write(all);
      if (CALLS.includes(name)) try { await hub[name](...args); } catch (e) { console.warn(`${name}:`, e); }
    }
  }
  return {
    stats: () => checkStats(store.load(statKey(uid()), null)) || {},
    /** Zapiše končano partijo pod njenim ključem (gid); vrne XP zanjo ali 0, če je že zapisana ali ne šteje. */
    note({ key, state, seat, people }) {
      if (!on() || read().some(x => x.key === key)) return 0;
      const stats = state.phase === 'end' && seat >= 0 ? addStats(store.load(statKey(uid()), null), state, seat) : {}, todo = rewardOf({ state, seat, people, stats });
      if (!todo) return 0;
      const xp = todo[0][1];
      write([...read(), { key, todo }]);
      store.save(statKey(uid()), stats);
      return xp;
    },
    pay() { line = line.then(drain).catch(e => console.warn('nagrade:', e)); return line; },
    /** Konec mini igre v partiji (ne v vaji). */
    mini(m, seat) { if (!on()) return line; if (soleMug(m, seat)) line = line.then(() => hub.unlock('sam-vrc')).catch(e => console.warn('nagrade:', e)); if (lastMinute(m, seat)) line = line.then(() => hub.unlock('zadnji-hip')).catch(e => console.warn('nagrade:', e)); return line; },
  };
}
