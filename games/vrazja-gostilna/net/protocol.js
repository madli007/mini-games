/* VRAŽJA GOSTILNA — net/protocol.js: miza v sobi (ena naprava): namere, koraki hosta, ura potez, boti na praznih sedežih in prevzem hosta. Brez DOM, čas in omrežje dobi od zunaj.
   Samo vodja (host) kliče act. Vsak korak nosi celotno stanje, zato lahko partijo nadaljuje kdorkoli.
     akcija { gid, seq, a }   igralec; seq = korak, na katerem je izbral (at). Mini igra: a = { type: 'mini', score }
     korak  { gid, term, h, seq, at, t, state, events, roster, got, who? }   vodja; t = ms od začetka poteze (negativno: še se predvaja)
     daj    { gid }            kdor se vrne ali opazi vrzel
     utrip  { gid, term, h, seq, got, end }   vodja vsaki 2 s
     grem   { gid }            igralec zapušča mizo · vzklik { gid, i }
   term (mandat) zraste ob vsakem prevzemu: višji mandat vedno velja, zato se uskladita tudi dva, ki hkrati mislita, da vodita. */
import { act, createGame, current, legal, placesOf } from '../engine/game.js';
import { NEUTRAL, choose as botChoice } from '../engine/bots.js';
import { autoScores, miniSeed } from '../engine/auto.js';
import { ANNOUNCE, HELLO, ROOM, THINK, total } from '../engine/tempo.js';

export const EMOTES = ['🍻', '😂', '😱', '😈'];
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
/** Koliko časa vsi predvajajo dogodke koraka (z razglasitvijo mini igre). */
export const busy = events => total(events) + (events.some(e => e.type === 'places') ? ROOM.result : 0);

/**
 * uid = jaz, gid = partija; hostId() in present() → kdo je host sobe in kdo je prisoten; send(type, payload) vsem.
 * onStep({ state, events, jump, same }) ob vsakem novem koraku, onInfo() ob spremembi zbranih točk, onEmote(sedež, i).
 * make() → { seats: [{ uid | null, name, bot, who }], seed, rounds } za novo partijo; back = vrnitev (najprej vprašaj druge), saved/save = shramba zavihka.
 */
export function createNode({ uid, gid, hostId, present, send, make, onStep = () => {}, onInfo = () => {}, onEmote = () => {}, now = Date.now, rand = Math.random, back = false, saved = null, save = () => {} }) {
  let g = saved, lead = false, pending = null, sentAt = 0, askedAt = -1e9, beatAt = -1e9, heardAt = now(), replyAt = -1e9;
  const born = now(), missing = new Map(), gone = new Map(), emoted = new Map();

  const rank = p => (!g ? 1 : p.term - g.term || (p.h > g.h ? 1 : p.h < g.h ? -1 : 0));
  const seatOf = id => (g ? g.roster.findIndex(r => r[0] === id) : -1);
  const wire = (events, full) => ({ gid, term: g.term, h: g.h, seq: g.seq, at: g.at, t: now() - g.activeAt, state: g.state, events, roster: g.roster, got: Object.keys(g.got).map(Number), ...(full ? { who: g.who } : {}) });
  const emit = (events, jump, unchanged) => { save(g); onStep({ state: g.state, events, jump, same: unchanged }); };
  const ask = () => { if (now() - askedAt >= ROOM.resend) { askedAt = now(); send('daj', { gid }); } };
  const reply = () => { if (now() - replyAt >= 300) { replyAt = now(); send('korak', wire([], true)); } };
  const beat = () => { beatAt = now(); send('utrip', { gid, term: g.term, h: uid, seq: g.seq, got: Object.keys(g.got).map(Number), end: g.state.phase === 'end' }); };

  /* --- vodja --- */
  function step(a) {
    const r = act(g.state, a);
    Object.assign(g, { state: r.state, seq: g.seq + 1, at: g.seq + 1, activeAt: now() + busy(r.events), got: {} });
    pending = null;
    send('korak', wire(r.events));
    emit(r.events, false, false);
  }
  function start() {
    const { seats, seed, rounds } = make();
    const state = createGame({ seed, rounds, players: seats.map(p => ({ name: p.name, bot: p.uid ? null : p.bot })) });
    g = { term: 1, h: uid, seq: 1, at: 1, state, roster: seats.map(p => [p.uid || null, false]), who: seats.map(p => p.who || null), got: {}, activeAt: now() + HELLO };
    lead = true;
    send('korak', wire([], true));
    emit([], true, false);
  }
  function takeOver() {
    Object.assign(g, { term: g.term + 1, h: uid, seq: g.seq + 1, got: {}, activeAt: Math.max(g.activeAt, now()) });
    lead = true;
    send('korak', wire([], true));
    emit([], false, true);
    if (pending) receive(pending, uid);
  }
  /** Sprejme namero igralca; zastarela, podvojena ali nedovoljena se tiho zavrže. */
  function receive({ seq, a }, from) {
    const i = seatOf(from), s = g.state;
    if (i < 0 || seq !== g.at || !a) return;
    if (s.phase === 'mini') {
      if (a.type !== 'mini' || !Number.isFinite(a.score) || i in g.got) return;
      g.got[i] = a.score;
      beat(); onInfo();
    } else if (s.phase !== 'end' && s.phase !== 'rule' && current(s) === i && legal(s).some(l => same(l, a))) step(a);
  }
  function roster() {
    let change = false;
    g.roster = g.roster.map(([id, away], i) => {
      if (!id) return [id, away];
      const since = missing.get(id), next = gone.has(id) || (since != null && (away || now() - since >= ROOM.away));
      if (next === away) return [id, away];
      change = true;
      if (!next && g.state.phase !== 'end' && g.state.phase !== 'mini' && current(g.state) === i) g.activeAt = Math.max(g.activeAt, now());   // vrnil se je na svojo potezo
      return [id, next];
    });
    if (!change) return;
    g.seq++;
    send('korak', wire([], true));
    emit([], false, true);
  }
  function advance() {
    const s = g.state, e = now() - g.activeAt;
    if (s.phase === 'end' || e < 0) return;
    if (s.phase === 'rule') { step({ type: 'next' }); return; }
    if (s.phase === 'mini') {
      const people = g.roster.flatMap(([id, away], i) => (id && !away ? [i] : []));
      const done = people.length ? people.every(i => i in g.got) : e >= ANNOUNCE + 3000;
      if (!done && e < ANNOUNCE + ROOM.mini) return;
      // ZAČASNO (do faze 04): vsak je igral zase, bote in odsotne odigra host; kdor točk ni poslal, ima 0
      const bots = autoScores(s.minis[s.round - 1], miniSeed(s), s.players.map(p => (p.bot || NEUTRAL).skill));
      step({ type: 'mini', places: placesOf(s.players.map((_, i) => g.got[i] ?? (people.includes(i) ? 0 : bots[i]))) });
      return;
    }
    const i = current(s), [id, away] = g.roster[i];
    if (!id || away) { if (e >= THINK[s.phase]) step(botChoice(s, i, rand)); } else if (e >= ROOM.turn) step(s.phase === 'roll' ? { type: 'roll' } : botChoice(s, i, rand));
  }

  /* --- vsi --- */
  function adopt(p) {
    const next = p.seq === g?.seq + 1 && p.events.length > 0, unchanged = !!g && same(p.state, g.state);
    if (lead && p.h !== uid) lead = false;
    g = { term: p.term, h: p.h, seq: p.seq, at: p.at, state: p.state, roster: p.roster, who: p.who || g?.who || null, got: Object.fromEntries((p.got || []).map(i => [i, g?.at === p.at ? g.got[i] ?? 0 : 0])), activeAt: now() - p.t };
    if (pending && pending.seq !== g.at) pending = null;
    heardAt = now();
    if (pending) sentAt = -1e9;                              // nov host morda moje izbire nima: pošlji takoj
    if (!g.who) ask();
    emit(p.events, !next && !unchanged, unchanged);
  }
  function onMessage(type, p, from) {
    if (!p || p.gid !== gid) return;
    if (type === 'korak') {
      if (from !== p.h && now() - askedAt > 3000 && p.h !== uid) return;        // kopijo od drugega sprejmem le na svojo prošnjo ali če sem izgubil spomin
      if (from === uid) return;
      const r = rank(p);
      if (r > 0 || (r === 0 && p.seq > g.seq)) { if (p.h === uid) lead = false; adopt(p); } else if (r === 0 && p.seq === g.seq && !g.who && p.who) { g.who = p.who; emit([], true, false); }
    } else if (type === 'utrip') {
      if (from === uid || from !== p.h) return;
      const r = rank(p);
      if (r > 0 || (r === 0 && p.seq > g.seq)) ask();
      else if (r === 0) {
        heardAt = now();
        if (p.seq < g.seq) reply();                          // host je po osvežitvi pozabil del partije
        else { const got = Object.fromEntries((p.got || []).map(i => [i, 0])); if (!same(Object.keys(got), Object.keys(g.got))) { g.got = got; onInfo(); } }
      }
    } else if (type === 'daj') { if (from !== uid) { gone.delete(from); if (g && (lead || from === g.h || from === hostId())) reply(); } }
    else if (type === 'akcija') { if (lead && from !== uid) receive(p, from); }
    else if (type === 'grem') gone.set(from, now());
    else if (type === 'vzklik') {
      const i = seatOf(from);
      if (i < 0 || !EMOTES[p.i] || now() - (emoted.get(from) ?? -1e9) < ROOM.emote * 0.8) return;
      emoted.set(from, now());
      onEmote(i, p.i);
    }
    if (lead) tick();                                        // sporočila budijo hosta tudi v upočasnjenem skritem zavihku
  }
  /** Kliči približno 4-krat na sekundo. */
  function tick() {
    const here = new Set(present()), T = now();
    here.add(uid);
    for (const id of g ? [...g.roster.map(r => r[0]).filter(Boolean), g.h] : []) {
      if (here.has(id)) { missing.delete(id); if (T - gone.get(id) > 3000) gone.delete(id); } else if (!missing.has(id)) missing.set(id, T);
    }
    if (lead) { roster(); advance(); if (T - beatAt >= ROOM.beat) beat(); return; }
    const settled = !back || T - born >= ROOM.settle, host = hostId() === uid;
    if (!settled && T - askedAt >= 700) { askedAt = T; send('daj', { gid }); }
    if (!g) { if (host && settled) start(); else if (settled) ask(); return; }
    const lost = g.h === uid ? settled : gone.has(g.h) || T - (missing.get(g.h) ?? T) >= ROOM.host;
    if (host && lost) { takeOver(); return; }
    if (T - heardAt > ROOM.beat * 2.5) ask();
    if (pending && !(pending.a.type === 'mini' && seatOf(uid) in g.got) && T - sentAt >= ROOM.resend) { sentAt = T; send('akcija', { gid, ...pending }); }
  }
  /** Moja izbira ({ type: 'mini', score } za mini igro); pošilja se, dokler je korak ne potrdi. Točke si zapomnim do konca mini igre, ker jih nov host nima. */
  function choose(a) {
    pending = { seq: g.at, a };
    if (lead) receive(pending, uid); else { sentAt = now(); send('akcija', { gid, ...pending }); }
  }
  let mine = -1e9;
  return {
    gid, onMessage, tick, choose,
    leave() { send('grem', { gid }); },
    /** Pošlje vzklik; false, če je od prejšnjega premalo časa. */
    emote(i) { if (now() - mine < ROOM.emote) return false; mine = now(); send('vzklik', { gid, i }); return true; },
    get state() { return g?.state || null; }, get roster() { return g?.roster || []; }, get who() { return g?.who || null; },
    get seq() { return g?.seq || 0; }, get term() { return g?.term || 0; }, get lead() { return lead; }, get seat() { return seatOf(uid); },
    /** Ali je moja izbira že oddana (čaka na potrditev ali so točke zbrane). */
    get sent() { return !!pending || (g?.state.phase === 'mini' && seatOf(uid) in g.got); },
    /** Sedeži ljudi, katerih točke mini igre še manjkajo. */
    waiting() { return g ? g.roster.flatMap(([id, away], i) => (id && !away && !(i in g.got) && !(id === uid && pending) ? [i] : [])) : []; },
    get activeAt() { return g?.activeAt ?? 0; },
    /** Do kdaj ima čas igralec na potezi oziroma vsi v mini igri; null, če nihče ne odšteva. */
    deadline() {
      const s = g?.state;
      if (!s || s.phase === 'end' || s.phase === 'rule') return null;
      if (s.phase === 'mini') return g.activeAt + ANNOUNCE + ROOM.mini;
      const [id, away] = g.roster[current(s)];
      return id && !away ? g.activeAt + ROOM.turn : null;
    },
    /** Host se že nekaj časa ne oglasi. */
    get silent() { return !lead && now() - heardAt > ROOM.beat * 3; },
  };
}
