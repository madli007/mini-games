/* =====================================================================
   ARKANA — motor pravil (čist JS, brez DOM-a, determinističen iz semena)

   createGame({ seed, players: [{ deck, name }], rules }) → stanje
   legalActions(state, p)    → seznam dovoljenih dejanj igralca p
   applyAction(state, a)     → { state, events } (novo stanje, staro ostane nespremenjeno)
   viewFor(state, p)         → stanje s skrito informacijo (za UI, bota in kasneje online)

   Stanje je navaden JSON. Vse naključje gre skozi state.rng.
   Igralci so seznam (ne trdo kodirana dva); nasprotnik = naslednji živi igralec druge ekipe.

   2v2 (rules.teams = TEAMS_2V2, vrstni red A1 → B1 → A2 → B2): ekipa si deli vitalnost (vsi člani imajo isto vrednost),
   v prvem krogu nihče ne napada, napadeš lahko polje kateregakoli nasprotnika (Straža velja za svoje polje),
   »tvoja« bitja pri učinkih = bitja ekipe, roka/deck/Pozaba pa so vedno lastni. Odziv dobijo po vrsti vsi nasprotniki
   tistega, ki je na vrhu sklada. Prazen deck ali predaja enega člana = poraz ekipe. Zmagovalec s.winner je prvi član
   zmagovalne ekipe (wonBy pove, ali je zmagal igralec p).

   Skriti način (online, rules.hidden): vsak klient pozna le svoje karte (cards[uid].id), deck vsakega igralca
   je že premešan z njegovim zasebnim semenom, uid-ji so po vrsti (igralec p, indeks k v decku). Ko motor med
   razreševanjem potrebuje identiteto karte, ki še ni javna (c.pub), vpraša »orakelj« (applyAction(…, { oracle })):
   lastnikov klient odgovori iz svojega znanja, nasprotnikov odgovor prebere s traku poteze. Glej engine/hidden.js.
   ===================================================================== */
import { rngFrom, rnd, rint, shuffle } from './rng.js';
import { TRAP_LINK } from './vocab.js';
import { CARD } from '../cards/index.js';

export const DEFAULT_RULES = {
  vit: 4000, hand: 5, maxHand: 8, deckMin: 30, deckMax: 40, copies: 3,
  slots: 5, spellSlots: 4, first: 0, maxTurns: 90, mulligan: true, teams: null,
  vitBy: null,      // začetna vitalnost po igralcih (npr. [4000, 6000]); null = vsi `vit`
  field: null,      // pravilo pokrajine (kampanja): { auras, onTurnStart, onDestroy } — vocab.js checkRules
};
/** Ekipe in pravila za 2v2 (sedeži 0–3 = A1, B1, A2, B2). */
export const TEAMS_2V2 = [0, 1, 0, 1];
export const RULES_2V2 = { teams: TEAMS_2V2, vit: 6000, maxTurns: 160 };

/* ------------------------------------------------------------ neznane karte (viewFor) */
const UNKNOWN = {
  creature: { id: null, type: 'bitje', name: 'Obrnjeno bitje', level: 4, atk: 1200, def: 1200, keywords: [], effects: [], unknown: true },
  spell: { id: null, type: 'zanka', name: 'Obrnjena karta', keywords: [], effects: [], unknown: true },
  other: { id: null, type: 'neznana', name: 'Neznana karta', keywords: [], effects: [], unknown: true },
};

/** Orakelj skritega načina (nastavljen le med applyAction z { oracle }). */
let ORACLE = null;

/**
 * Razkrij karto v skritem načinu: vpraša orakelj (če karta še ni javna) in jo označi kot javno.
 * Brez oraklja (trening, bot, UI) ne naredi nič.
 */
function need(s, uid) {
  if (!ORACLE) return;
  const c = s.cards[uid];
  if (!c || c.pub !== false) return;
  const id = ORACLE.id(uid, c.owner, c.id ?? null);
  if (!CARD[id]) throw Object.assign(new Error(`neveljavno razkritje ${uid}`), { code: 'bad_reveal' });
  s.cards = { ...s.cards, [uid]: { ...c, id, pub: true } };
}

/** Definicija karte po uid (ali neznana, če je skrita v viewFor). */
export function defOf(state, uid, zone = 'other') {
  if (ORACLE) need(state, uid);
  const c = state.cards[uid];
  return (c && c.id && CARD[c.id]) || UNKNOWN[zone] || UNKNOWN.other;
}

/* ------------------------------------------------------------ pomočniki */
const has = (d, k) => d.keywords && d.keywords.includes(k);
const alive = (s, i) => !s.players[i].out;
export const teamOf = (s, i) => (s.rules.teams ? s.rules.teams[i] : i);
/** Ali je dvoboj končan z zmago igralca p (ali njegove ekipe). */
export const wonBy = (s, p) => s.winner != null && teamOf(s, s.winner) === teamOf(s, p);
/** Prva poteza, v kateri se sme napadati (1v1: druga poteza, 2v2: po celem prvem krogu). */
export const firstAttackTurn = s => (s.rules.teams ? s.players.length + 1 : 2);
/** Nasprotniki igralca p (vrstni red potez za p). */
export function opponents(s, p) {
  const n = s.players.length, out = [];
  for (let k = 1; k < n; k++) {
    const q = (p + k) % n;
    if (alive(s, q) && teamOf(s, q) !== teamOf(s, p)) out.push(q);
  }
  return out;
}
export const oppOf = (s, p) => opponents(s, p)[0] ?? ((p + 1) % s.players.length);

/** Kje je karta: { p, zone, i } ali null. */
export function locate(s, uid) {
  for (let p = 0; p < s.players.length; p++) {
    const P = s.players[p];
    let i = P.field.findIndex(x => x && x.uid === uid);
    if (i >= 0) return { p, zone: 'field', i };
    i = P.spells.findIndex(x => x && x.uid === uid);
    if (i >= 0) return { p, zone: 'spells', i };
    for (const z of ['hand', 'deck', 'pozaba', 'exile']) {
      i = P[z].indexOf(uid);
      if (i >= 0) return { p, zone: z, i };
    }
  }
  return null;
}
const slotOf = (s, uid) => {
  const L = locate(s, uid);
  return L && (L.zone === 'field' || L.zone === 'spells') ? s.players[L.p][L.zone][L.i] : null;
};

/** Trenutni NAP/OBR bitja na polju (osnova + spremembe + aure). */
export function stats(s, uid) {
  const L = locate(s, uid);
  const d = defOf(s, uid, 'creature');
  let atk = d.atk | 0, def = d.def | 0;
  if (!L || L.zone !== 'field') return { atk, def, level: d.level | 0 };
  const slot = s.players[L.p].field[L.i];
  for (const m of slot.mods) { atk += m.atk | 0; def += m.def | 0; }
  if (!slot.down) {
    for (let q = 0; q < s.players.length; q++) {
      const Q = s.players[q];
      for (const src of [...Q.field, ...Q.spells]) {
        if (!src || src.down) continue;
        const sd = defOf(s, src.uid);
        for (const f of sd.effects) {
          if (f.trigger !== 'aura') continue;
          if (f.condition && !conditionOk(s, q, f.condition, { src: src.uid })) continue;
          if (f.target.zone === 'this' ? src.uid === uid : matches(s, q, f.target, L.p, uid, d, slot)) {
            atk += f.amount.atk | 0; def += f.amount.def | 0;
          }
        }
      }
    }
    // pravilo pokrajine: stalne spremembe bitij (npr. »vsa bitja Vode +200 OBR«)
    const ra = s.rules.field?.auras;
    if (ra) for (const a of ra) if ((a.p == null || a.p === L.p) && filterOk(s, a.filter, uid, d, null)) { atk += a.atk | 0; def += a.def | 0; }
  }
  return { atk: Math.max(0, atk), def: Math.max(0, def), level: d.level | 0 };
}

function sideOk(s, owner, side, p) {
  if (side === 'any' || !side) return true;
  const same = teamOf(s, owner) === teamOf(s, p);
  return side === 'own' ? same : !same;
}
/** Kupi (roka, deck, Pozaba): »tvoja« je v 2v2 samo lastna, ne soigralčeva. */
const pileOk = (s, owner, side, p) => (s.rules.teams && side === 'own' ? owner === p : sideOk(s, owner, side, p));
function filterOk(s, f, uid, d, slot) {
  if (!f) return true;
  if (f.type && d.type !== f.type) return false;
  if (f.maxLevel != null && !(d.level <= f.maxLevel)) return false;
  if (f.minLevel != null && !(d.level >= f.minLevel)) return false;
  if (f.element && d.element !== f.element) return false;
  if (f.rod && d.rod !== f.rod) return false;
  if (f.down != null && slot && !!slot.down !== f.down) return false;
  if (f.maxAtk != null || f.minAtk != null) {
    const a = slot ? stats(s, uid).atk : d.atk | 0;
    if (f.maxAtk != null && a > f.maxAtk) return false;
    if (f.minAtk != null && a < f.minAtk) return false;
  }
  return true;
}
function matches(s, srcP, t, owner, uid, d, slot) {
  if (!sideOk(s, owner, t.side, srcP)) return false;
  const f = t.filter;
  if (f && (f.maxAtk != null || f.minAtk != null)) {
    // aura ne sme brati NAP (rekurzija): filter po NAP velja le za osnovo
    if (f.maxAtk != null && (d.atk | 0) > f.maxAtk) return false;
    if (f.minAtk != null && (d.atk | 0) < f.minAtk) return false;
  }
  const { maxAtk, minAtk, ...rest } = f || {};
  return filterOk(s, rest, uid, d, slot);
}

/* ------------------------------------------------------------ ustvarjanje */

/**
 * Nov dvoboj.
 * @param {{seed:string|number, players:{deck:string[], name?:string}[], rules?:Object}} o
 */
export function createGame({ seed, players, rules = {} }) {
  const R = { ...DEFAULT_RULES, ...rules };
  const rng = rngFrom(seed);
  const s = {
    v: 1, seed: String(seed), rng, rules: R, turn: 0, active: 0, phase: 'mulligan',
    players: [], cards: {}, chain: [], window: null, pending: null, winner: null, reason: null, n: 0,
  };
  const sizeOf = pl => (pl.deck ? pl.deck.length : pl.size | 0);
  const total = players.reduce((a, p) => a + sizeOf(p), 0);
  // uid-ji naključni (ne razkrijejo vrstnega reda seznama decka); v skritem načinu po vrsti, ker je deck že
  // premešan z zasebnim semenom lastnika (deck: null + size = nasprotnikov deck, ki ga ne poznamo)
  const ids = R.hidden ? Array.from({ length: total }, (_, i) => i + 1) : shuffle(rng, Array.from({ length: total }, (_, i) => i + 1));
  let k = 0;
  for (const [p, pl] of players.entries()) {
    const deck = [];
    for (let j = 0; j < sizeOf(pl); j++) {
      const id = pl.deck ? pl.deck[j] : null;
      if ((id != null || !R.hidden) && !CARD[id]) throw new Error(`neznana karta ${id}`);
      const uid = 'c' + ids[k++];
      s.cards[uid] = R.hidden ? { id, owner: p, pub: false } : { id, owner: p };
      deck.push(uid);
    }
    if (!R.hidden) shuffle(rng, deck);
    s.players.push({
      name: pl.name || `Igralec ${p + 1}`, vit: (R.vitBy && R.vitBy[p]) || R.vit, deck, hand: [], field: Array(R.slots).fill(null),
      spells: Array(R.spellSlots).fill(null), pozaba: [], exile: [], summoned: false, mull: R.mulligan ? null : true, out: false,
      st: { dmg: 0, maxLv: 0, best: null, summons: 0 },
    });
  }
  // urejen objekt kart (ključi po uid) → enak JSON za isto seme
  s.cards = Object.fromEntries(Object.entries(s.cards).sort((a, b) => +a[0].slice(1) - +b[0].slice(1)));
  const ev = [];
  for (let p = 0; p < s.players.length; p++) for (let i = 0; i < R.hand; i++) drawCard(s, p, ev);
  s.first = R.first === 'random' ? rint(rng, s.players.length) : R.first | 0;
  if (!R.mulligan) startTurn(s, s.first, ev);
  return s;
}

/** Preveri deck glede na pravila: { ok, errors }. */
export function checkDeck(deck, rules = {}) {
  const R = { ...DEFAULT_RULES, ...rules };
  const errors = [];
  if (!Array.isArray(deck)) return { ok: false, errors: ['deck ni seznam'] };
  if (deck.length < R.deckMin) errors.push(`Premalo kart (${deck.length}/${R.deckMin}).`);
  if (deck.length > R.deckMax) errors.push(`Preveč kart (${deck.length}/${R.deckMax}).`);
  const cnt = {};
  for (const id of deck) {
    if (!CARD[id]) { errors.push(`Neznana karta ${id}.`); continue; }
    cnt[id] = (cnt[id] || 0) + 1;
  }
  for (const [id, n] of Object.entries(cnt)) {
    const lim = has(CARD[id], 'edinstvena') ? 1 : R.copies;
    if (n > lim) errors.push(`${CARD[id].name}: ${n} izvodov (največ ${lim}).`);
  }
  return { ok: !errors.length, errors };
}

/* ------------------------------------------------------------ kloniranje (hitro; cards so nespremenljive) */
export function cloneState(s) {
  return {
    ...s,
    rng: { s: s.rng.s },
    players: s.players.map(P => ({
      ...P, deck: P.deck.slice(), hand: P.hand.slice(), pozaba: P.pozaba.slice(), exile: P.exile.slice(), st: { ...P.st },
      field: P.field.map(x => x && { ...x, mods: x.mods.slice() }), spells: P.spells.map(x => x && { ...x }),
    })),
    chain: s.chain.map(l => ({ ...l })),
    window: s.window && { ...s.window },
    pending: s.pending && { ...s.pending },
  };
}

/* ------------------------------------------------------------ osnovni premiki */

function drawCard(s, p, ev) {
  const P = s.players[p];
  if (!P.deck.length) { lose(s, p, 'deck', ev); return false; }
  const uid = P.deck.shift();
  P.hand.push(uid);
  ev.push({ t: 'draw', p, uid });
  return true;
}

function lose(s, p, reason, ev) {
  const P = s.players[p];
  if (P.out) return;
  P.out = true;
  ev.push({ t: 'lose', p, reason });
  if (s.rules.teams) s.players.forEach((x, i) => { if (teamOf(s, i) === teamOf(s, p)) x.out = true; });
  const teams = new Set(s.players.map((x, i) => (x.out ? null : teamOf(s, i))).filter(x => x != null));
  if (teams.size <= 1 && s.winner == null) {
    const w = s.players.findIndex(x => !x.out);
    s.winner = w;
    s.reason = reason;
    s.phase = 'konec';
    s.window = null; s.pending = null; s.chain = [];
    ev.push({ t: 'win', p: w, reason });
  }
}

/** Vitalnost igralca (v 2v2 skupna: velja za vse člane ekipe). */
function setVit(s, p, v) {
  if (!s.rules.teams) { s.players[p].vit = v; return; }
  s.players.forEach((x, i) => { if (teamOf(s, i) === teamOf(s, p)) x.vit = v; });
}
function damage(s, p, n, ev, src = null) {
  n = Math.max(0, Math.round(n));
  if (!n || s.winner != null) return;
  const P = s.players[p];
  setVit(s, p, Math.max(0, P.vit - n));
  ev.push({ t: 'damage', p, amount: n, src, vit: P.vit });
  if (src) {
    const sp = s.cards[src]?.owner;
    if (sp != null && sp !== p) s.players[sp].st.dmg += n;
  }
  if (P.vit <= 0) lose(s, p, 'vit', ev);
}
function heal(s, p, n, ev) {
  const P = s.players[p];
  setVit(s, p, P.vit + n);
  ev.push({ t: 'heal', p, amount: n, vit: P.vit });
}

/**
 * Sprožilci pravila pokrajine (rules.field.onTurnStart / onDestroy): [{ action: damage|heal|draw, who, amount, from? }].
 * who: 'active' (igralec na potezi / lastnik uničenega bitja), 'other' (njegovi nasprotniki), 'all'.
 */
function ruleHooks(s, kind, p, ev) {
  const list = s.rules.field?.[kind];
  if (!list || s.winner != null) return;
  for (const h of list) {
    if (h.from && s.turn < h.from) continue;
    const who = h.who === 'other' ? opponents(s, p) : h.who === 'all' ? s.players.map((_, i) => i).filter(i => alive(s, i)) : [p];
    ev.push({ t: 'rule', kind, action: h.action, p });
    for (const q of who) {
      if (s.winner != null) return;
      if (h.action === 'damage') damage(s, q, h.amount, ev, null);
      else if (h.action === 'heal') heal(s, q, h.amount, ev);
      else if (h.action === 'draw') for (let i = 0; i < h.amount && s.winner == null; i++) drawCard(s, q, ev);
    }
  }
}

function freeSlot(arr) { return arr.findIndex(x => !x); }

/** Postavi bitje na polje. */
function place(s, p, uid, { pos = 'atk', down = false, special = false } = {}, ev) {
  const P = s.players[p];
  const i = freeSlot(P.field);
  if (i < 0) return false;
  P.field[i] = { uid, pos, down, turn: s.turn, att: false, moved: false, mods: [], stun: 0 };
  const d = defOf(s, uid);
  if (!down) {
    P.st.summons++;
    if ((d.level | 0) > P.st.maxLv) P.st.maxLv = d.level | 0;
    const best = P.st.best ? CARD[P.st.best] : null;
    if (d.id && (!best || d.atk > best.atk)) P.st.best = d.id;
  }
  ev.push({ t: 'summon', p, uid, slot: i, pos, down, special });
  return true;
}

/** Odstrani karto z njenega mesta (polje/reža/roka/deck/Pozaba). */
function lift(s, uid) {
  const L = locate(s, uid);
  if (!L) return null;
  const P = s.players[L.p];
  if (L.zone === 'field' || L.zone === 'spells') P[L.zone][L.i] = null;
  else P[L.zone].splice(L.i, 1);
  return L;
}

function toPozaba(s, uid, ev, why = 'destroy') {
  need(s, uid);   // Pozaba je javna
  const L = lift(s, uid);
  if (!L) return null;
  const owner = s.cards[uid].owner;
  s.players[owner].pozaba.push(uid);
  ev.push({ t: why, uid, p: owner, from: L.zone });
  return L;
}

/** Uniči karto na polju (bitje ali karto v reži). Sproži Ob uničenju in Odmev. */
function destroy(s, uid, ev) {
  const L = locate(s, uid);
  if (!L || (L.zone !== 'field' && L.zone !== 'spells')) return false;
  const slot = s.players[L.p][L.zone][L.i];
  const wasDown = slot.down;
  if (wasDown) ev.push({ t: 'reveal', uid, p: L.p });
  toPozaba(s, uid, ev, 'destroy');
  if (L.zone === 'field') {
    const d = defOf(s, uid);
    for (const f of d.effects) {
      if (f.trigger === 'onDestroy' || (f.trigger === 'onSummon' && has(d, 'odmev'))) runEffect(s, { uid, p: L.p }, f, {}, ev);
    }
    ruleHooks(s, 'onDestroy', L.p, ev);
  }
  return true;
}

/* ------------------------------------------------------------ tarče */

/** Kandidati izbirnika tarč (seznam uid). ctx: { chain, link, src, chosen } */
export function candidates(s, src, t, ctx = {}, srcDef = null) {
  const sd = srcDef || defOf(s, src.uid);
  const spellSrc = sd.type !== 'bitje';
  const out = [];
  const base = ctx.chain || s.chain;
  const linkOf = kind => base.slice().reverse().find(l => l.kind === kind);
  const fieldOk = uid => {
    const L = locate(s, uid);
    if (!L || L.zone !== 'field') return false;
    const slot = s.players[L.p].field[L.i];
    if (!sideOk(s, L.p, t.side, src.p)) return false;
    // obrnjeno bitje: izbira ne razkrije ničesar (filter in Krinka se preverita šele ob razrešitvi)
    if (slot.down && !ctx.resolving) return true;
    // brez filtra in ne urok: identitete obrnjenega bitja ni treba poznati (skriti način je ne razkrije)
    if (slot.down && !spellSrc && !(t.filter && Object.keys(t.filter).length)) return true;
    const d = defOf(s, uid, 'creature');
    if (spellSrc && slot.down && has(d, 'krinka')) return false;
    return filterOk(s, t.filter, uid, d, slot);
  };
  switch (t.zone) {
    case 'this': return locate(s, src.uid)?.zone === 'field' ? [src.uid] : [];
    case 'attacker': { const l = linkOf('attack'); return l && fieldOk2(l.uid) ? [l.uid] : []; }
    case 'defender': { const l = linkOf('attack'); return l && l.target !== 'direct' && fieldOk2(l.target) ? [l.target] : []; }
    case 'summoned': { const l = linkOf('summon'); return l && fieldOk2(l.uid) ? [l.uid] : []; }
    case 'creature':
      for (const P of s.players) for (const x of P.field) if (x && fieldOk(x.uid)) out.push(x.uid);
      return out;
    case 'spell':
      for (let q = 0; q < s.players.length; q++) {
        for (const x of s.players[q].spells) {
          if (!x || x.uid === src.uid || !sideOk(s, q, t.side, src.p)) continue;
          if (base.some(l => l.uid === x.uid)) continue;   // karta, ki se razrešuje, ni tarča
          out.push(x.uid);
        }
      }
      return out;
    case 'pozaba': case 'deck': case 'hand':
      for (let q = 0; q < s.players.length; q++) {
        if (!pileOk(s, q, t.side, src.p)) continue;
        for (const uid of s.players[q][t.zone]) {
          const d = defOf(s, uid);
          if (d.unknown) continue;
          if (['revive', 'summonFrom'].includes(ctx.action) && d.type !== 'bitje') continue;
          if (filterOk(s, t.filter, uid, d, null)) out.push(uid);
        }
      }
      return out;
  }
  return out;
  function fieldOk2(uid) {
    const L = locate(s, uid);
    if (!L || L.zone !== 'field') return false;
    const slot = s.players[L.p].field[L.i];
    return filterOk(s, t.filter, uid, defOf(s, uid, 'creature'), slot);
  }
}

/** Izberi tarče po pick (samodejno) ali vrni izbrano. */
function pickTargets(s, src, t, ctx, action) {
  // skrita cona (deck/roka) v skritem načinu: izbere lastnik cone (orakelj), drugi klient porabi enako naključje
  if (ORACLE && (t.zone === 'deck' || t.zone === 'hand')) {
    const owners = s.players.map((_, q) => q).filter(q => pileOk(s, q, t.side, src.p));
    if (owners.some(q => s.players[q][t.zone].some(u => s.cards[u].pub === false))) {
      if (owners.length !== 1 || !['random', 'strongest', 'weakest'].includes(t.pick)) throw Object.assign(new Error('skrita cona'), { code: 'bad_reveal' });
      const q = owners[0];
      const uid = ORACLE.pick(q, () => {
        const save = ORACLE;
        ORACLE = null;
        try { return pickTargetsKnown({ ...s, rng: { s: s.rng.s } }, src, t, ctx, action)[0] ?? null; } finally { ORACLE = save; }
      });
      if (uid != null && !s.players[q][t.zone].includes(uid)) throw Object.assign(new Error('neveljavna izbira'), { code: 'bad_reveal' });
      if (uid != null && t.pick === 'random') rnd(s.rng);   // rint porabi natanko eno število
      return uid == null ? [] : [uid];
    }
  }
  return pickTargetsKnown(s, src, t, ctx, action);
}
function pickTargetsKnown(s, src, t, ctx, action) {
  const list = candidates(s, src, t, { ...ctx, action, resolving: true });
  if (!list.length) return [];
  if (t.zone === 'this' || ['attacker', 'defender', 'summoned'].includes(t.zone)) return list;
  switch (t.pick) {
    case 'all': return list;
    case 'choose': return ctx.target && list.includes(ctx.target) ? [ctx.target] : [];
    case 'random': return [list[rint(s.rng, list.length)]];
    case 'strongest': case 'weakest': {
      const val = uid => {
        const z = locate(s, uid)?.zone;
        const st = z === 'field' ? stats(s, uid) : defOf(s, uid);
        return (st.atk | 0) * 10 + (st.level | 0);
      };
      const sorted = list.slice().sort((a, b) => (t.pick === 'strongest' ? val(b) - val(a) : val(a) - val(b)) || (a < b ? -1 : 1));
      return [sorted[0]];
    }
  }
  return [];
}

/* ------------------------------------------------------------ pogoji in učinki */

function conditionOk(s, p, c, ctx) {
  if (!c) return true;
  const P = s.players[p], O = s.players[oppOf(s, p)];
  const count = X => X.field.filter(Boolean).length;
  if (c.vitBelow != null && !(P.vit < c.vitBelow)) return false;
  if (c.vitAbove != null && !(P.vit > c.vitAbove)) return false;
  if (c.oppMoreCreatures && !(count(O) > count(P))) return false;
  if (c.noCreatures && count(P) > 0) return false;
  if (c.pozabaMin != null && P.pozaba.length < c.pozabaMin) return false;
  // Zveza: še eno lastno odkrito bitje tega rodu (poleg vira učinka)
  if (c.zveza && !P.field.some(x => x && !x.down && x.uid !== ctx.src && defOf(s, x.uid).rod === c.zveza)) return false;
  if (c.minLevel != null) {
    const l = (ctx.chain || s.chain).slice().reverse().find(x => x.kind === 'summon');
    if (!l || (defOf(s, l.uid).level | 0) < c.minLevel) return false;
  }
  return true;
}

/** Izvedi en učinek. src = { uid, p } (lastnik učinka). */
function runEffect(s, src, f, ctx, ev) {
  if (s.winner != null) return;
  if (f.condition && !conditionOk(s, src.p, f.condition, { ...ctx, src: src.uid })) {
    // igralec mora videti, zakaj se ni zgodilo nič (učinki ob začetku/koncu poteze bi se ponavljali, zato molčijo)
    if (f.trigger !== 'onTurnStart' && f.trigger !== 'onTurnEnd') ev.push({ t: 'noeffect', uid: src.uid, p: src.p, zveza: f.condition.zveza || null });
    return;
  }
  const who = f.target === 'self' ? src.p : oppOf(s, src.p);
  ev.push({ t: 'effect', uid: src.uid, p: src.p, action: f.action });
  switch (f.action) {
    case 'damage': damage(s, who, f.amount, ev, src.uid); return;
    case 'heal': heal(s, who, f.amount, ev); return;
    case 'draw': for (let i = 0; i < f.amount && s.winner == null; i++) drawCard(s, who, ev); return;
    case 'discard': {
      const P = s.players[who];
      for (let i = 0; i < f.amount && P.hand.length; i++) {
        const uid = P.hand[rint(s.rng, P.hand.length)];
        toPozaba(s, uid, ev, 'discard');
      }
      return;
    }
    case 'mill': {
      const P = s.players[who];
      for (let i = 0; i < f.amount && P.deck.length; i++) toPozaba(s, P.deck[0], ev, 'mill');
      return;
    }
    case 'negate': {
      const i = ctx.linkIndex;
      if (i > 0 && s.chain[i - 1]) { s.chain[i - 1].negated = true; ev.push({ t: 'negate', uid: s.chain[i - 1].uid, kind: s.chain[i - 1].kind }); }
      return;
    }
  }
  const targets = pickTargets(s, src, f.target, ctx, f.action);
  for (const uid of targets) {
    if (s.winner != null) return;
    const L = locate(s, uid);
    if (!L) continue;
    switch (f.action) {
      case 'destroy': destroy(s, uid, ev); break;
      case 'bounce': {
        if (L.zone !== 'field' && L.zone !== 'spells') break;
        lift(s, uid);
        s.players[s.cards[uid].owner].hand.push(uid);
        ev.push({ t: 'bounce', uid, p: s.cards[uid].owner, from: L.zone });
        break;
      }
      case 'exile': {
        need(s, uid);
        lift(s, uid);
        s.players[s.cards[uid].owner].exile.push(uid);
        ev.push({ t: 'exile', uid, p: s.cards[uid].owner, from: L.zone });
        break;
      }
      case 'buff': {
        const slot = slotOf(s, uid);
        if (!slot || L.zone !== 'field') break;
        slot.mods.push({ atk: f.amount.atk | 0, def: f.amount.def | 0, until: f.duration === 'turn' ? s.turn : 0 });
        ev.push({ t: 'buff', uid, atk: f.amount.atk | 0, def: f.amount.def | 0 });
        break;
      }
      case 'position': {
        const slot = slotOf(s, uid);
        if (!slot || L.zone !== 'field' || slot.pos === f.amount) break;
        slot.pos = f.amount;
        if (slot.down && f.amount === 'atk') { need(s, uid); slot.down = false; ev.push({ t: 'reveal', uid, p: L.p }); }
        ev.push({ t: 'position', uid, pos: f.amount });
        break;
      }
      case 'stun': {
        const slot = slotOf(s, uid);
        if (!slot || L.zone !== 'field') break;
        slot.stun = Math.max(slot.stun, f.amount + (L.p === s.active ? 0 : 0));
        ev.push({ t: 'stun', uid, turns: f.amount });
        break;
      }
      case 'flipUp': {
        const slot = slotOf(s, uid);
        if (!slot || !slot.down) break;
        need(s, uid);
        slot.down = false;
        ev.push({ t: 'reveal', uid, p: L.p });
        break;
      }
      case 'revive': case 'summonFrom': {
        const owner = s.cards[uid].owner;
        const to = teamOf(s, owner) === teamOf(s, src.p) ? owner : src.p;   // iz tuje Pozabe prikličeš k sebi
        if (freeSlot(s.players[to].field) < 0) break;
        lift(s, uid);
        if (to !== owner) s.cards = { ...s.cards, [uid]: { ...s.cards[uid], owner: to } };
        place(s, to, uid, { pos: f.amount === 'def' ? 'def' : 'atk', special: true }, ev);
        onSummoned(s, to, uid, ev);
        break;
      }
      case 'search': {
        lift(s, uid);
        s.players[s.cards[uid].owner].hand.push(uid);
        ev.push({ t: 'search', uid, p: s.cards[uid].owner });
        break;
      }
    }
  }
}

/** Samodejni učinki ob priklicu (posebni priklic ali razrešen navadni). */
function onSummoned(s, p, uid, ev) {
  const d = defOf(s, uid);
  for (const f of d.effects) if (f.trigger === 'onSummon') runEffect(s, { uid, p }, f, {}, ev);
}
function onFlipped(s, p, uid, ev) {
  if (locate(s, uid)?.zone !== 'field' && !s.players[p].pozaba.includes(uid)) return;
  const d = defOf(s, uid);
  for (const f of d.effects) if (f.trigger === 'onFlip') runEffect(s, { uid, p }, f, {}, ev);
}

/* ------------------------------------------------------------ potek poteze */

function startTurn(s, p, ev) {
  s.turn++;
  s.active = p;
  s.phase = 'zora';
  const P = s.players[p];
  P.summoned = false;
  for (const x of P.field) if (x) { x.att = false; x.moved = false; }
  ev.push({ t: 'turn', p, turn: s.turn });
  if (s.turn > s.rules.maxTurns) {
    // varovalka: predolg dvoboj → zmaga igralec z več vitalnosti (enako: drugi igralec)
    const order = s.players.map((x, i) => i).sort((a, b) => s.players[b].vit - s.players[a].vit);
    for (const q of order.slice(1)) if (teamOf(s, q) !== teamOf(s, order[0])) lose(s, q, 'turns', ev);
    return;
  }
  if (!(s.turn === 1)) { if (!drawCard(s, p, ev)) return; }
  ruleHooks(s, 'onTurnStart', p, ev);
  if (s.winner != null) return;
  triggerField(s, p, 'onTurnStart', ev);
  if (s.winner != null) return;
  wake(s, p, ev);
  if (s.winner != null) return;
  s.phase = 'glavna';
  ev.push({ t: 'phase', phase: 'glavna', p });
}

/** Prebujenje: bitje, ki odkrito dočaka začetek lastnikove poteze, enkrat izvede učinke onWake. */
function wake(s, p, ev) {
  for (const x of s.players[p].field.slice()) {
    if (!x || x.down || x.awake || s.winner != null || !locate(s, x.uid)) continue;
    const fx = defOf(s, x.uid).effects.filter(f => f.trigger === 'onWake');
    if (!fx.length) continue;
    x.awake = true;
    ev.push({ t: 'wake', uid: x.uid, p });
    for (const f of fx) runEffect(s, { uid: x.uid, p }, f, {}, ev);
  }
}

function triggerField(s, p, trig, ev) {
  const P = s.players[p];
  for (const x of [...P.field, ...P.spells]) {
    if (!x || x.down || s.winner != null) continue;
    if (!locate(s, x.uid)) continue;
    const d = defOf(s, x.uid);
    for (const f of d.effects) if (f.trigger === trig) runEffect(s, { uid: x.uid, p }, f, {}, ev);
  }
}

function endTurn(s, ev) {
  const p = s.active, P = s.players[p];
  s.phase = 'mrak';
  ev.push({ t: 'phase', phase: 'mrak', p });
  triggerField(s, p, 'onTurnEnd', ev);
  if (s.winner != null) return;
  // trajanje »do konca poteze« in omamljenost
  for (const Q of s.players) for (const x of Q.field) if (x) x.mods = x.mods.filter(m => !m.until || m.until > s.turn);
  for (const x of P.field) if (x && x.stun > 0) x.stun--;
  if (P.hand.length > s.rules.maxHand) {
    s.pending = { kind: 'discard', p, n: P.hand.length - s.rules.maxHand };
    return;
  }
  nextTurn(s, ev);
}
function nextTurn(s, ev) {
  const n = s.players.length;
  let q = s.active;
  for (let k = 0; k < n; k++) { q = (q + 1) % n; if (alive(s, q)) break; }
  startTurn(s, q, ev);
}

/* ------------------------------------------------------------ odzivni sklad */

/** Ali karta v reži igralca p lahko odgovori na vrh sklada; vrne seznam dejanj (z izbiro tarče). */
function responseOptions(s, p) {
  const out = [];
  const top = s.chain[s.chain.length - 1];
  if (!top || teamOf(s, top.p) === teamOf(s, p)) return out;
  for (const x of s.players[p].spells) {
    if (!x || !x.down || x.turn >= s.turn) continue;
    const d = defOf(s, x.uid, 'spell');
    if (d.unknown) continue;
    let ok = false;
    if (d.type === 'zanka') ok = d.effects.some(f => TRAP_LINK[f.trigger] === top.kind && conditionOk(s, p, f.condition, {}));
    else if (d.type === 'urok' && d.subtype === 'hitri') ok = true;
    if (!ok) continue;
    for (const target of targetsFor(s, { uid: x.uid, p }, d)) out.push({ type: 'respond', p, uid: x.uid, ...(target ? { target } : {}) });
  }
  return out;
}

/**
 * Možne izbire tarče za aktivacijo karte: [null] (brez izbire), seznam uid ali [] (ni mogoče aktivirati).
 * Karta s ciljanimi učinki potrebuje vsaj eno veljavno tarčo.
 */
function targetsFor(s, src, d) {
  let choose = null, anyTargeted = false, anyOk = false;
  for (const f of d.effects) {
    if (f.trigger === 'aura' || f.trigger === 'onTurnStart' || f.trigger === 'onTurnEnd') continue;
    if (f.action === 'negate') { anyOk = true; continue; }
    if (!f.target || typeof f.target !== 'object') { anyOk = true; continue; }
    anyTargeted = true;
    const list = candidates(s, src, f.target, { action: f.action }, d);
    if (f.target.pick === 'choose') { if (!choose) choose = list; else choose = choose.filter(u => list.includes(u)); }
    if (list.length) anyOk = true;
  }
  if (choose) return choose.length ? choose : [];
  if (d.type === 'urok' && d.subtype === 'trajni' && !anyTargeted) return [null];
  return anyOk || !anyTargeted ? [null] : [];
}

function costOk(s, p, d, uid, cost) {
  const c = d.effects.find(f => f.cost)?.cost;
  if (!c) return true;
  const P = s.players[p];
  if (c.vit && P.vit <= c.vit) return false;
  if (c.discard) {
    if (!Array.isArray(cost) || cost.length !== c.discard) return false;
    if (new Set(cost).size !== cost.length) return false;
    if (cost.some(u => u === uid || !P.hand.includes(u))) return false;
  }
  return true;
}
function costOptions(s, p, d, uid) {
  const c = d.effects.find(f => f.cost)?.cost;
  if (!c || !c.discard) return [null];
  const hand = s.players[p].hand.filter(u => u !== uid);
  if (hand.length < c.discard) return [];
  if (c.discard === 1) return hand.map(u => [u]);
  return [hand.slice(0, c.discard)];
}
function payCost(s, p, d, cost, ev) {
  const c = d.effects.find(f => f.cost)?.cost;
  if (!c) return;
  if (c.vit) damage(s, p, c.vit, ev, null);
  if (c.discard) for (const u of cost) toPozaba(s, u, ev, 'discard');
}

/** Odpri okno za odziv ali takoj razreši sklad. */
/** Skriti način: okno se odpre po javnem merilu (obrnjena karta v reži, nastavljena pred to potezo). */
const maybeResponds = (s, q) => s.players[q].spells.some(x => x && x.down && x.turn < s.turn);

/** after = igralec, ki je pravkar rekel »Naprej«: okno dobi naslednji nasprotnik po vrsti (2v2), sicer se sklad razreši. */
function openWindow(s, ev, after = null) {
  if (s.winner != null) return;
  const top = s.chain[s.chain.length - 1];
  const list = opponents(s, top.p);
  for (const q of after == null ? list : list.slice(list.indexOf(after) + 1)) {
    if (s.rules.hidden ? maybeResponds(s, q) : responseOptions(s, q).length) {
      s.window = { p: q, kind: top.kind };
      ev.push({ t: 'window', p: q, kind: top.kind, uid: top.uid });
      return;
    }
  }
  resolveChain(s, ev);
}

function resolveChain(s, ev) {
  s.window = null;
  while (s.chain.length && s.winner == null) {
    const i = s.chain.length - 1;
    const l = s.chain[i];
    resolveLink(s, l, i, ev);
    s.chain.pop();
  }
  s.chain = [];
}

function resolveLink(s, l, i, ev) {
  const d = defOf(s, l.uid);
  ev.push({ t: 'resolve', uid: l.uid, kind: l.kind, negated: !!l.negated });
  if (l.kind === 'spell' || l.kind === 'trap') {
    const where = locate(s, l.uid);
    if (!l.negated && where && where.zone === 'spells') {
      for (const f of d.effects) {
        if (['aura', 'onTurnStart', 'onTurnEnd'].includes(f.trigger)) continue;
        runEffect(s, { uid: l.uid, p: l.p }, f, { target: l.target, chain: s.chain.slice(0, i + 1), linkIndex: i }, ev);
        if (s.winner != null) return;
      }
    }
    const still = locate(s, l.uid);
    if (still && still.zone === 'spells' && (l.negated || !(d.type === 'urok' && d.subtype === 'trajni'))) toPozaba(s, l.uid, ev, 'used');
    return;
  }
  if (l.kind === 'summon') {
    if (l.negated) return;
    const L = locate(s, l.uid);
    if (L && L.zone === 'field' && !s.players[L.p].field[L.i].down) onSummoned(s, L.p, l.uid, ev);
    return;
  }
  if (l.kind === 'attack') {
    if (l.negated) { ev.push({ t: 'attackStopped', uid: l.uid }); return; }
    battle(s, l, ev);
  }
}

/* ------------------------------------------------------------ boj */

function battle(s, l, ev) {
  const A = locate(s, l.uid);
  if (!A || A.zone !== 'field') return;
  const aslot = s.players[A.p].field[A.i];
  if (aslot.pos !== 'atk' || aslot.down) return;
  const ad = defOf(s, l.uid, 'creature');
  for (const f of ad.effects) if (f.trigger === 'onAttack') runEffect(s, { uid: l.uid, p: A.p }, f, {}, ev);
  if (s.winner != null || locate(s, l.uid)?.zone !== 'field') return;
  const pd = l.tp;
  if (l.target === 'direct') {
    if (s.players[pd].field.some(Boolean)) { ev.push({ t: 'attackStopped', uid: l.uid }); return; }
    const a = stats(s, l.uid).atk;
    ev.push({ t: 'battle', a: l.uid, d: 'direct', p: pd });
    damage(s, pd, a, ev, l.uid);
    if (a > 0) dealt(s, A.p, l.uid, ev);
    return;
  }
  const D = locate(s, l.target);
  if (!D || D.zone !== 'field') { ev.push({ t: 'attackStopped', uid: l.uid }); return; }
  const dslot = s.players[D.p].field[D.i];
  let flipped = false;
  if (dslot.down) { need(s, l.target); dslot.down = false; flipped = true; ev.push({ t: 'reveal', uid: l.target, p: D.p }); }
  const a = stats(s, l.uid).atk;
  const T = stats(s, l.target);
  ev.push({ t: 'battle', a: l.uid, d: l.target, p: D.p, atk: a, val: dslot.pos === 'atk' ? T.atk : T.def, pos: dslot.pos });
  if (dslot.pos === 'atk') {
    if (a > T.atk) { destroy(s, l.target, ev); damage(s, D.p, a - T.atk, ev, l.uid); dealt(s, A.p, l.uid, ev); }
    else if (a < T.atk) { destroy(s, l.uid, ev); damage(s, A.p, T.atk - a, ev, l.target); }
    else if (a > 0) { destroy(s, l.target, ev); destroy(s, l.uid, ev); }
  } else {
    if (a > T.def) {
      destroy(s, l.target, ev);
      if (has(ad, 'prebojnost')) { damage(s, D.p, a - T.def, ev, l.uid); dealt(s, A.p, l.uid, ev); }
    } else if (a < T.def) damage(s, A.p, T.def - a, ev, l.target);
  }
  if (flipped && s.winner == null) onFlipped(s, D.p, l.target, ev);
}
function dealt(s, p, uid, ev) {
  if (s.winner != null || locate(s, uid)?.zone !== 'field') return;
  const d = defOf(s, uid);
  for (const f of d.effects) if (f.trigger === 'onDamage') runEffect(s, { uid, p }, f, {}, ev);
}

/** Veljavne tarče napada bitja uid (lastnik p): uid-ji ali 'direct'. */
export function attackTargets(s, p, uid) {
  const out = [];
  for (const q of opponents(s, p)) {
    const field = s.players[q].field.filter(Boolean);
    if (!field.length) { out.push({ target: 'direct', tp: q }); continue; }
    const guards = field.filter(x => !x.down && has(defOf(s, x.uid, 'creature'), 'straza'));
    for (const x of (guards.length ? guards : field)) out.push({ target: x.uid, tp: q });
  }
  return out;
}

/* ------------------------------------------------------------ dovoljena dejanja */

/** Najmanjše skupine daritev (vsota ravni ≥ lv; brez odvečnih bitij). */
export function tributeSets(s, p, lv) {
  const own = s.players[p].field.filter(Boolean).map(x => ({ uid: x.uid, lv: defOf(s, x.uid).level | 0 }));
  const out = [];
  const n = own.length;
  for (let m = 1; m < 1 << n; m++) {
    const set = own.filter((_, i) => m & (1 << i));
    const sum = set.reduce((a, x) => a + x.lv, 0);
    if (sum < lv) continue;
    if (set.some(x => sum - x.lv >= lv)) continue;   // odvečno bitje
    out.push(set.map(x => x.uid));
  }
  return out;
}

export function legalActions(s, p) {
  if (s.winner != null) return [];
  const P = s.players[p];
  const out = [];
  if (s.phase === 'mulligan') {
    if (P.mull != null) return [];
    const n = P.hand.length;
    for (let m = 0; m < 1 << n; m++) out.push({ type: 'mulligan', p, idx: [...Array(n).keys()].filter(i => m & (1 << i)) });
    return out;
  }
  if (s.window) {
    if (s.window.p !== p) return [];
    return [...responseOptions(s, p), { type: 'pass', p }];
  }
  if (s.pending) {
    if (s.pending.p !== p) return [];
    return P.hand.map(uid => ({ type: 'discard', p, uid }));
  }
  if (s.active !== p) return [];
  if (s.phase === 'glavna') {
    const free = freeSlot(P.field) >= 0;
    const sfree = freeSlot(P.spells) >= 0;
    const seen = new Set();
    for (const uid of P.hand) {
      const d = defOf(s, uid);
      if (d.unknown || seen.has(d.id)) continue;
      seen.add(d.id);   // enake karte v roki → ista dejanja (manj vej za bota)
      if (d.type === 'bitje' && !P.summoned) {
        if (d.level <= 4) {
          if (free) { out.push({ type: 'summon', p, uid, pos: 'atk' }); out.push({ type: 'summon', p, uid, pos: 'set' }); }
        } else {
          for (const tr of tributeSets(s, p, d.level)) {
            out.push({ type: 'summon', p, uid, pos: 'atk', tributes: tr });
            out.push({ type: 'summon', p, uid, pos: 'set', tributes: tr });
          }
        }
      }
      if (d.type === 'urok' && sfree) {
        for (const target of targetsFor(s, { uid, p }, d)) {
          for (const cost of costOptions(s, p, d, uid)) {
            if (!costOk(s, p, d, uid, cost)) continue;
            out.push({ type: 'cast', p, uid, ...(target ? { target } : {}), ...(cost ? { cost } : {}) });
          }
        }
      }
      if ((d.type === 'zanka' || (d.type === 'urok' && d.subtype === 'hitri')) && sfree) out.push({ type: 'setCard', p, uid });
    }
    for (const x of P.field) {
      if (!x || x.turn === s.turn || x.moved || x.att) continue;
      if (x.down) out.push({ type: 'flip', p, uid: x.uid });
      else out.push({ type: 'position', p, uid: x.uid });
    }
    for (const x of P.spells) {
      if (!x || !x.down || x.turn >= s.turn) continue;
      const d = defOf(s, x.uid);
      if (d.type !== 'urok' || d.subtype !== 'hitri') continue;
      if (d.effects.some(f => f.action === 'negate' || ['attacker', 'defender', 'summoned'].includes(f.target?.zone))) continue;
      for (const target of targetsFor(s, { uid: x.uid, p }, d)) out.push({ type: 'activate', p, uid: x.uid, ...(target ? { target } : {}) });
    }
    if (s.turn >= firstAttackTurn(s) && P.field.some(x => x && !x.down && x.pos === 'atk' && !x.att && !x.stun)) out.push({ type: 'battle', p });
    out.push({ type: 'end', p });
    return out;
  }
  if (s.phase === 'boj') {
    for (const x of P.field) {
      if (!x || x.down || x.pos !== 'atk' || x.att || x.stun) continue;
      for (const t of attackTargets(s, p, x.uid)) out.push({ type: 'attack', p, uid: x.uid, target: t.target, tp: t.tp });
    }
    out.push({ type: 'end', p });
    return out;
  }
  return out;
}

const keyOf = a => JSON.stringify([a.type, a.p, a.uid ?? null, a.pos ?? null, a.target ?? null, a.tributes ? a.tributes.slice().sort() : null, a.cost ?? null, a.idx ?? null]);

/** Ali je dejanje dovoljeno (primerja z legalActions). Za mulligan in enake karte v roki preveri ločeno. */
export function isLegal(s, a) {
  if (!a || typeof a !== 'object') return false;
  if (a.type === 'concede') return s.winner == null && a.p >= 0 && a.p < s.players.length && !s.players[a.p].out;
  const list = legalActions(s, a.p);
  if (a.type === 'mulligan') {
    const n = s.players[a.p].hand.length;
    return list.length > 0 && Array.isArray(a.idx) && a.idx.every(i => Number.isInteger(i) && i >= 0 && i < n) && new Set(a.idx).size === a.idx.length;
  }
  const k = keyOf(a);
  if (list.some(x => keyOf(x) === k && (a.type !== 'attack' || !s.rules.teams || x.tp === a.tp))) return true;
  // enake karte v roki: legalActions vrne le prvi izvod — dovoli tudi druge izvode
  if (['summon', 'cast', 'setCard'].includes(a.type) && s.players[a.p]?.hand.includes(a.uid)) {
    const id = s.cards[a.uid]?.id;
    const twin = s.players[a.p].hand.find(u => s.cards[u].id === id);
    if (twin && twin !== a.uid) {
      if (a.cost && a.cost.includes(a.uid)) return false;
      return isLegal(s, { ...a, uid: twin, cost: a.cost && a.cost.map(u => (u === twin ? a.uid : u)) });
    }
  }
  return false;
}

/* ------------------------------------------------------------ uporaba dejanja */

/**
 * Uporabi dejanje. Vrne { state, events }; ob nedovoljenem dejanju vrže napako (code 'illegal').
 * @param {Object} state
 * @param {Object} a dejanje iz legalActions
 * @param {{trusted?:boolean}} [opt] trusted = brez preverjanja (bot v simulaciji)
 */
export function applyAction(state, a, { trusted = false, oracle = null } = {}) {
  if (!trusted && !isLegal(state, a)) {
    const e = new Error(`nedovoljeno dejanje ${JSON.stringify(a)}`);
    e.code = 'illegal';
    throw e;
  }
  if (!oracle) return applyInner(state, a);
  ORACLE = oracle;
  try { return applyInner(state, a); } finally { ORACLE = null; }
}

function applyInner(state, a) {
  const s = cloneState(state);
  const ev = [];
  s.n++;
  const P = s.players[a.p];
  switch (a.type) {
    case 'concede': lose(s, a.p, 'concede', ev); break;
    case 'mulligan': {
      const back = a.idx.map(i => P.hand[i]);
      if (back.length) {
        P.hand = P.hand.filter(u => !back.includes(u));
        P.deck.push(...back);
        shuffle(s.rng, P.deck);
        for (let i = 0; i < back.length; i++) drawCard(s, a.p, ev);
      }
      P.mull = back.length;
      ev.push({ t: 'mulligan', p: a.p, n: back.length });
      if (s.players.every(x => x.mull != null)) startTurn(s, s.first, ev);
      break;
    }
    case 'summon': {
      const d = defOf(s, a.uid);
      for (const t of a.tributes || []) { toPozaba(s, t, ev, 'tribute'); }
      P.hand.splice(P.hand.indexOf(a.uid), 1);
      P.summoned = true;
      const down = a.pos === 'set';
      place(s, a.p, a.uid, { pos: down ? 'def' : 'atk', down }, ev);
      if (!down) {
        s.chain = [{ kind: 'summon', p: a.p, uid: a.uid }];
        openWindow(s, ev);
      }
      void d;
      break;
    }
    case 'flip': {
      const slot = slotOf(s, a.uid);
      slot.down = false; slot.pos = 'atk'; slot.moved = true;
      ev.push({ t: 'reveal', uid: a.uid, p: a.p });
      ev.push({ t: 'position', uid: a.uid, pos: 'atk' });
      onFlipped(s, a.p, a.uid, ev);
      break;
    }
    case 'position': {
      const slot = slotOf(s, a.uid);
      slot.pos = slot.pos === 'atk' ? 'def' : 'atk';
      slot.moved = true;
      ev.push({ t: 'position', uid: a.uid, pos: slot.pos });
      break;
    }
    case 'setCard': {
      P.hand.splice(P.hand.indexOf(a.uid), 1);
      const i = freeSlot(P.spells);
      P.spells[i] = { uid: a.uid, down: true, turn: s.turn };
      ev.push({ t: 'set', p: a.p, uid: a.uid, slot: i });
      break;
    }
    case 'cast': case 'activate': {
      const d = defOf(s, a.uid);
      if (a.type === 'cast') {
        payCost(s, a.p, d, a.cost, ev);
        P.hand.splice(P.hand.indexOf(a.uid), 1);
        const i = freeSlot(P.spells);
        P.spells[i] = { uid: a.uid, down: false, turn: s.turn };
        ev.push({ t: 'cast', p: a.p, uid: a.uid, slot: i, target: a.target ?? null });
      } else {
        slotOf(s, a.uid).down = false;
        ev.push({ t: 'cast', p: a.p, uid: a.uid, target: a.target ?? null, set: true });
      }
      s.chain = [{ kind: 'spell', p: a.p, uid: a.uid, target: a.target ?? null }];
      openWindow(s, ev);
      break;
    }
    case 'respond': {
      const d = defOf(s, a.uid);
      slotOf(s, a.uid).down = false;
      const kind = d.type === 'zanka' ? 'trap' : 'spell';
      ev.push({ t: kind === 'trap' ? 'trap' : 'cast', p: a.p, uid: a.uid, target: a.target ?? null, response: true });
      s.window = null;
      s.chain.push({ kind, p: a.p, uid: a.uid, target: a.target ?? null });
      openWindow(s, ev);
      break;
    }
    case 'pass': ev.push({ t: 'pass', p: a.p }); s.window = null; openWindow(s, ev, a.p); break;
    case 'discard': {
      toPozaba(s, a.uid, ev, 'discard');
      s.pending.n--;
      if (s.pending.n <= 0) { s.pending = null; nextTurn(s, ev); }
      break;
    }
    case 'battle': s.phase = 'boj'; ev.push({ t: 'phase', phase: 'boj', p: a.p }); break;
    case 'attack': {
      const slot = slotOf(s, a.uid);
      slot.att = true;
      ev.push({ t: 'attack', p: a.p, uid: a.uid, target: a.target, tp: a.tp });
      s.chain = [{ kind: 'attack', p: a.p, uid: a.uid, target: a.target, tp: a.tp }];
      openWindow(s, ev);
      break;
    }
    case 'end': endTurn(s, ev); break;
    default: throw Object.assign(new Error('neznano dejanje'), { code: 'illegal' });
  }
  return { state: s, events: ev };
}

/* ------------------------------------------------------------ pogled igralca (skrita informacija) */

/**
 * Stanje, kot ga vidi igralec p: brez nasprotnikove roke, vrstnega reda deckov, obrnjenih nasprotnikovih kart in semena.
 * V 2v2 soigralčeve roke ne vidiš (le število kart); njegove obrnjene karte na polju so vidne, če jih motor pozna.
 */
export function viewFor(state, p) {
  const s = cloneState(state);
  const hide = new Set();
  for (let q = 0; q < s.players.length; q++) {
    const P = s.players[q];
    const mine = teamOf(s, q) === teamOf(s, p);
    for (const u of P.deck) hide.add(u);
    P.deck.sort((a, b) => +a.slice(1) - +b.slice(1));
    if (q !== p) for (const u of P.hand) hide.add(u);
    if (!mine && !s.rules.open) {   // rules.open (uganka dneva): nasprotnikove obrnjene karte so razkrite
      for (const x of P.field) if (x && x.down) hide.add(x.uid);
      for (const x of P.spells) if (x && x.down) hide.add(x.uid);
    }
  }
  const cards = {};
  for (const [u, c] of Object.entries(s.cards)) cards[u] = hide.has(u) ? { id: null, owner: c.owner } : c;
  s.cards = cards;
  s.rng = { s: 0 };
  s.seed = '';
  s.view = p;
  return s;
}

/** Javni povzetek igralca (za UI). */
export function summaryOf(s, p) {
  const P = s.players[p];
  return { name: P.name, vit: P.vit, hand: P.hand.length, deck: P.deck.length, pozaba: P.pozaba.length, exile: P.exile.length };
}
