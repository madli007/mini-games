/* =====================================================================
   ARKANA — skrita informacija za dvoboj brez strežnika, ki bi delil karte (commit-reveal)

   1. Vsak igralec i izbere zasebno seme seed_i in naključni prispevek r_i ter objavi
        c_i  = sha256(seed_i | deck_i)      (deck_i urejen po id-jih, ločen z vejicami)
        rc_i = sha256(r_i)
   2. Ko sta objavljena oba para, oba razkrijeta r_i  →  skupno = sha256(r_A | r_B).
      Nihče ne more izbrati svojega r glede na nasprotnikovega (prvi je zavezan s hashem).
      Skupno seme poganja VSE skupno naključje motorja (kdo začne, naključna tarča, odvržena karta, mulligan).
   3. Vrstni red decka: shuffle(sha256(seed_i | skupno), deck_i). Ker skupno pride šele po zavezi, si nihče ne
      »izbere« dobrega vrstnega reda. Karta na indeksu k decka igralca p ima uid c(odmik_p + k + 1).
   4. Ko motor potrebuje identiteto karte, ki še ni javna (priklic, urok, razkritje, Pozaba …), vpraša orakelj.
      Klient lastnika odgovori, odgovor gre na »trak« poteze; nasprotnik ga prebere s traku. Če igralec na potezi
      ne pozna odgovora (npr. napade obrnjeno nasprotnikovo bitje), potezo dokonča nasprotnik (pend → need).
      Izbire iz skritih con (»karta iz decka«) izbere lastnik (pick), drugi porabi enako naključje.
   5. Po koncu oba razkrijeta seed_i in deck_i. Klient preveri: zaveza se ujema, deck je veljaven, celoten
      dvoboj se s polno informacijo ponovi in vsak odgovor na traku je resničen (karta je bila res na
      razkritem indeksu, izbira je bila res pravilna), vsako dejanje je bilo dovoljeno, zmagovalec se ujema.

   Čista logika brez DOM-a (Web Crypto: brskalnik in Node ≥ 18).
   ===================================================================== */
import { createGame, applyAction, isLegal, checkDeck, legalActions, viewFor } from './game.js';
import { rngFrom, shuffle } from './rng.js';
import { CARD } from '../cards/index.js';

const enc = new TextEncoder();

/** sha256 niza → hex. */
export async function sha256hex(str) {
  const buf = await globalThis.crypto.subtle.digest('SHA-256', enc.encode(String(str)));
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
}

/** Naključen hex niz (n bajtov). */
export function randomHex(n = 16) {
  const a = new Uint8Array(n);
  globalThis.crypto.getRandomValues(a);
  return [...a].map(b => b.toString(16).padStart(2, '0')).join('');
}

/** Kanonični zapis decka (neodvisen od vrstnega reda). */
export const canonDeck = deck => deck.slice().sort().join(',');

export const commitOf = (seed, deck) => sha256hex(`${seed}|${canonDeck(deck)}`);
export const rcOf = r => sha256hex(`r|${r}`);
/** Skupno seme iz prispevkov vseh igralcev po sedežih (2 v dvoboju, 4 v 2v2). */
export const sharedOf = (...rs) => sha256hex(rs.join('|'));
/** me je sedež, seznam sedežev (jaz + boti, katerih karte so znane vsem) ali 'all'. */
const mineOf = (me, p) => me === 'all' || me === p || (Array.isArray(me) && me.includes(p));

/** Zasebni vrstni red decka (vrh = indeks 0). */
export async function privateOrder(seed, shared, deck) {
  const h = await sha256hex(`${seed}|${shared}`);
  return shuffle(rngFrom(h), deck.slice().sort());
}

/** Nastavitev igralca za eno igro: { seed, r, c, rc }. */
export async function makeSetup(deck) {
  const seed = randomHex(16), r = randomHex(16);
  return { seed, r, c: await commitOf(seed, deck), rc: await rcOf(r) };
}

/**
 * Nov dvoboj v skritem načinu.
 * @param {{shared:string, sizes:number[], names:string[], orders:(string[]|null)[], rules?:Object}} o
 *   orders[p] = zasebni vrstni red (poznam) ali null (nasprotnik)
 */
export function hiddenGame({ shared, sizes, names, orders, rules = {} }) {
  return createGame({
    seed: shared,
    players: sizes.map((n, p) => (orders[p] ? { deck: orders[p], name: names[p] } : { deck: null, size: n, name: names[p] })),
    rules: { ...rules, hidden: true },
  });
}

/* ------------------------------------------------------------ gledalec (TV, publika) */

/**
 * Motor gledalca: brez zasebnih vrstnih redov (nihče ga ne pozna). Ker gre vsak odgovor oraklja na trak poteze,
 * gledalec s applyMove(state, move, []) dobi enako javno stanje kot igralca — brez semen, deckov in rok.
 */
export const watchGame = ({ shared, sizes, names, rules = {} }) => hiddenGame({ shared, sizes, names, orders: sizes.map(() => null), rules });

/**
 * Javni pogled (TV, gledalec): kar vidi miza — brez rok, deckov in obrnjenih kart (vseh sedežev, tudi botov).
 * Števci (roka, deck, Pozaba) ostanejo pravilni.
 */
export function publicView(state) {
  const v = viewFor(state, -1);
  v.view = 'tv';
  return v;
}

/* ------------------------------------------------------------ orakelj in trak */

/** Napaka: odgovor pozna le igralec `owner` (poteza čaka nanj). */
export class NeedInfo extends Error {
  constructor(owner) { super('need_info'); this.code = 'need_info'; this.owner = owner; }
}
const desync = msg => Object.assign(new Error(msg), { code: 'desync' });

/**
 * Orakelj. me = moj sedež (ali 'all' za preverjanje s polno informacijo).
 * tape = dosedanji odgovori [[ključ, vrednost], …]; check = primerjaj trak z resnico (preverjanje).
 */
export function makeOracle({ me, tape = [], check = false }) {
  const out = tape.slice();
  let i = 0;
  const step = (key, owner, known, compute) => {
    if (i < out.length) {
      const [k, v] = out[i];
      if (k !== key) throw desync(`trak: pričakovan ${key}, zapisan ${k}`);
      if (check) {
        const truth = compute();
        if (truth !== v) throw Object.assign(new Error(`lažen odgovor ${key}: ${v} ≠ ${truth}`), { code: 'tape_lie' });
      }
      i++;
      return v;
    }
    if (check) throw desync(`trak prekratek (${key})`);
    if (mineOf(me, owner) || known) {
      const v = compute();
      out.push([key, v]);
      i++;
      return v;
    }
    throw new NeedInfo(owner);
  };
  return {
    id(uid, owner, known) { return step('i' + uid, owner, known != null, () => known); },
    pick(q, compute) { return step('p' + q, q, false, compute); },
    get tape() { return out; },
    get used() { return i; },
  };
}

/**
 * Predlagaj svoje dejanje: izvede ga z mojim znanjem in trakom doslej.
 * @returns {{done:true, tape, result} | {done:false, tape, need:number}}
 */
export function propose(state, a, me, tape = []) {
  const o = makeOracle({ me, tape });
  try {
    const result = applyAction(state, a, { trusted: !mineOf(me, a.p) || tape.length > 0, oracle: o });
    return { done: true, tape: o.tape, result };
  } catch (e) {
    if (e.code === 'need_info') return { done: false, tape: o.tape, need: e.owner };
    throw e;
  }
}

/** Grobo preverjanje tujega dejanja (popolno preverjanje je po koncu, s polno informacijo). */
export function sane(state, a) {
  if (!a || typeof a !== 'object' || !Number.isInteger(a.p) || a.p < 0 || a.p >= state.players.length) return false;
  if (a.type === 'concede') return state.winner == null;
  if (state.winner != null) return false;
  const P = state.players[a.p];
  const inHand = () => P.hand.includes(a.uid);
  const onField = () => P.field.some(x => x && x.uid === a.uid);
  const inSpells = () => P.spells.some(x => x && x.uid === a.uid);
  if (state.phase === 'mulligan') return a.type === 'mulligan' && P.mull == null && Array.isArray(a.idx) && a.idx.every(i => Number.isInteger(i) && i >= 0 && i < P.hand.length);
  if (state.window) return state.window.p === a.p && (a.type === 'pass' || (a.type === 'respond' && inSpells()));
  if (state.pending) return state.pending.p === a.p && a.type === 'discard' && inHand();
  if (state.active !== a.p) return false;
  switch (a.type) {
    case 'summon': return inHand() && (a.tributes || []).every(u => P.field.some(x => x && x.uid === u)) && (a.pos === 'atk' || a.pos === 'set') && !P.summoned;
    case 'cast': return inHand() && P.spells.some(x => !x) && (!a.cost || a.cost.every(u => P.hand.includes(u) && u !== a.uid));
    case 'setCard': return inHand() && P.spells.some(x => !x);
    case 'activate': return inSpells();
    case 'flip': case 'position': return onField();
    case 'attack': return onField() && state.phase === 'boj';
    case 'battle': return state.phase === 'glavna';
    case 'end': return state.phase === 'glavna' || state.phase === 'boj';
    default: return false;
  }
}

/**
 * Uporabi končno potezo { a, t } (svojo ali tujo). Tuje dejanje se le grobo preveri.
 * @returns {{state, events}}
 */
export function applyMove(state, move, me) {
  const a = move.a;
  if (!mineOf(me, a.p) && !sane(state, a)) throw Object.assign(new Error('nedovoljena poteza nasprotnika'), { code: 'bad_move' });
  const o = makeOracle({ me, tape: move.t || [] });
  let r;
  try { r = applyAction(state, a, { trusted: true, oracle: o }); }
  catch (e) {
    if (e.code === 'need_info') throw desync('poteza zahteva podatek, ki ga ni na traku');
    throw e;
  }
  if (o.used !== (move.t || []).length) throw desync('trak predolg');
  return r;
}

/* ------------------------------------------------------------ preverjanje po koncu */

/**
 * Preveri dvoboj s polno informacijo.
 * @param {{shared:string, setups:{c,rc,r,n}[], reveals:{seed,deck}[], log:{a,t}[], names:string[], rules?:Object,
 *          deckRules?:Object, deckOk?:(p:number, deck:string[])=>string|null, end?:{w:number}}} o
 * @returns {Promise<{ok:boolean, reason?:string, p?:number, state?:Object}>}
 */
export async function verifyDuel(o) {
  const { setups, reveals, log } = o;
  const n = setups.length;
  for (let p = 0; p < n; p++) {
    const S = setups[p], R = reveals[p];
    if (!S || !R || !Array.isArray(R.deck)) return { ok: false, p, reason: 'manjka razkritje' };
    if (await commitOf(R.seed, R.deck) !== S.c) return { ok: false, p, reason: 'zaveza decka se ne ujema' };
    if (await rcOf(S.r) !== S.rc) return { ok: false, p, reason: 'prispevek k semenu se ne ujema' };
    if (R.deck.length !== S.n) return { ok: false, p, reason: 'velikost decka se ne ujema' };
    if (R.deck.some(id => !CARD[id])) return { ok: false, p, reason: 'neznana karta v decku' };
    const ck = checkDeck(R.deck, o.deckRules || {});
    if (!ck.ok) return { ok: false, p, reason: 'neveljaven deck: ' + ck.errors[0] };
    const why = await o.deckOk?.(p, R.deck);
    if (why) return { ok: false, p, reason: why };
  }
  const shared = await sharedOf(...setups.map(x => x.r));
  if (o.shared && o.shared !== shared) return { ok: false, reason: 'skupno seme se ne ujema' };
  const orders = [];
  for (let p = 0; p < n; p++) orders.push(await privateOrder(reveals[p].seed, shared, reveals[p].deck));
  let s = hiddenGame({ shared, sizes: setups.map(x => x.n), names: o.names || [], orders, rules: o.rules || {} });
  for (let i = 0; i < log.length; i++) {
    const m = log[i];
    // trditev o odhodu/izteku časa: predaja v imenu drugega je dovoljena le kot zapisana trditev (claim)
    const claim = m.claim && m.a?.type === 'concede';
    if (!claim && !isLegal(s, m.a)) return { ok: false, p: m.a?.p, reason: `nedovoljeno dejanje #${i + 1} (${m.a?.type})` };
    const or = makeOracle({ me: 'all', tape: m.t || [], check: true });
    try { s = applyAction(s, m.a, { trusted: true, oracle: or }).state; }
    catch (e) { return { ok: false, p: m.a?.p, reason: `poteza #${i + 1}: ${e.message}` }; }
    if (or.used !== (m.t || []).length) return { ok: false, p: m.a?.p, reason: `poteza #${i + 1}: trak predolg` };
  }
  if (o.end && s.winner !== o.end.w) return { ok: false, reason: 'zmagovalec se ne ujema' };
  return { ok: true, state: s };
}

/** Dejanje, ki ga klient naredi sam ob izteku časa (pass, konec poteze, naključna karta v Pozabo, obdrži roko). */
export function timeoutAction(state, p) {
  const L = legalActions(state, p);
  if (!L.length) return null;
  return L.find(a => a.type === 'pass') || L.find(a => a.type === 'end') || L.find(a => a.type === 'mulligan' && !a.idx.length) || L.find(a => a.type === 'discard') || null;
}
