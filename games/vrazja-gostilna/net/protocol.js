/* VRAŽJA GOSTILNA — net/protocol.js: miza v sobi (ena naprava): namere, koraki hosta, ura potez, boti na praznih sedežih in prevzem hosta. Brez DOM, čas in omrežje dobi od zunaj.
   Samo vodja (host) kliče act. Vsak korak nosi celotno stanje, zato lahko partijo nadaljuje kdorkoli.
     akcija { gid, seq, a }   igralec; seq = korak, na katerem je izbral (at)
     korak  { gid, term, h, seq, at, t, state, events, roster, mini, who? }   vodja; t = ms od začetka poteze (negativno: še se predvaja)
     daj    { gid }            kdor se vrne ali opazi vrzel
     utrip  { gid, term, h, seq, end }   vodja vsaki 2 s
     mini   { gid, term, h, at, … } · mi, pos { gid, … }   mini igra v živo; opis v net/mini.js
     grem   { gid }            igralec zapušča mizo · vzklik { gid, i }
     star   { gid }            naprava z drugo različico igre: ne igra in ne more voditi
   korak in utrip nosita različico v (engine/version.js); koraka z drugo ali brez nje naprava ne sprejme in obmolkne.
   term (mandat) zraste ob vsakem prevzemu: višji mandat vedno velja, zato se uskladita tudi dva, ki hkrati mislita, da vodita. */
import { act, createGame, current, legal } from '../engine/game.js';
import { minisFor } from '../engine/minis.js';
import { NEUTRAL, choose as botChoice } from '../engine/bots.js';
import { miniSeed } from '../engine/auto.js';
import { ANNOUNCE, HELLO, LIVE, ROOM, THINK, total } from '../engine/tempo.js';
import { VERSION } from '../engine/version.js';
import { createMini } from './mini.js';

export const EMOTES = ['🍻', '😂', '😱', '😈'];
/** Kaj se zgodi, ko prisotnemu igralcu poteče čas: navaden met, brez nakupa; drugje izbere računalnik. */
const LATE = { roll: { type: 'roll' }, shop: { type: 'shop', item: 'ne' } };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/**
 * uid = jaz, gid = partija; hostId() in present() → kdo je host sobe in kdo je prisoten; send(type, payload) vsem.
 * onStep({ state, events, jump, same }) ob vsakem novem koraku, onMini() ob spremembi mini igre, onEmote(sedež, i).
 * make() → { seats: [{ uid | null, name, bot, who }], seed, rounds, prev? (mini igre prejšnje partije), mini? (vedno ista mini igra, za preizkus) } za novo partijo; back = vrnitev (najprej vprašaj druge), saved/save = shramba zavihka.
 * version = različica te naprave, onOld() enkrat, ko vodja partije uporablja drugo.
 */
export function createNode({ uid, gid, hostId, present, send, make, onStep = () => {}, onMini = () => {}, onEmote = () => {}, now = Date.now, rand = Math.random, back = false, saved = null, save = () => {}, version = VERSION, onOld = () => {} }) {
  let g = saved?.v === version && saved.state ? saved : null, old = false, lead = false, pending = null, sentAt = 0, askedAt = -1e9, beatAt = -1e9, heardAt = now(), replyAt = -1e9;
  const born = now(), missing = new Map(), gone = new Map(), emoted = new Map(), odd = new Map();

  const rank = p => (!g ? 1 : p.term - g.term || (p.h > g.h ? 1 : p.h < g.h ? -1 : 0));
  const mini = createMini({
    now, onChange: () => onMini(), lead: () => lead, seat: () => seatOf(uid),
    send: (type, p) => send(type, type === 'mini' ? { gid, term: g.term, h: g.h, at: g.at, ...p } : { gid, ...p }),
    skills: () => g.state.players.map(p => (p.bot || NEUTRAL).skill),
    humans: () => g.roster.flatMap(([id, away], i) => (id && !away ? [i] : [])),
    here: i => !missing.has(g.roster[i][0]) && !gone.has(g.roster[i][0]),
    away: i => { const id = g.roster[i][0]; return id !== uid && (gone.has(id) || now() - (missing.get(id) ?? now()) >= LIVE.out); },
    finish: places => step({ type: 'mini', places }),
  });
  /** Host sobe; če ima drugo različico igre, vodi prvi od ostalih prisotnih. */
  const chief = () => { const h = hostId(), ok = id => !(now() - odd.get(id) < ROOM.beat * 3); return ok(h) ? h : [...new Set([...present(), uid])].filter(ok).sort()[0]; };
  const seatOf = id => (g ? g.roster.findIndex(r => r[0] === id) : -1);
  const wire = (events, full) => ({ gid, v: version, term: g.term, h: g.h, seq: g.seq, at: g.at, t: now() - g.activeAt, state: g.state, events, roster: g.roster, ...(mini.m ? { mini: mini.wire() } : {}), ...(full ? { who: g.who } : {}) });
  const emit = (events, jump, unchanged) => { save({ ...g, v: version, ...(mini.m ? { mini: mini.wire() } : {}) }); onStep({ state: g.state, events, jump, same: unchanged }); };
  const ask = () => { if (now() - askedAt >= ROOM.resend) { askedAt = now(); send('daj', { gid }); } };
  const reply = () => { if (now() - replyAt >= 300) { replyAt = now(); send('korak', wire([], true)); } };
  const beat = () => { beatAt = now(); send('utrip', { gid, v: version, term: g.term, h: uid, seq: g.seq, end: g.state.phase === 'end' }); };

  /* --- vodja --- */
  function step(a) {
    const r = act(g.state, a);
    Object.assign(g, { state: r.state, seq: g.seq + 1, at: g.seq + 1, activeAt: now() + total(r.events) });
    pending = null;
    if (r.state.phase === 'mini') mini.open({ at: g.at, id: r.state.minis[r.state.round - 1], seed: miniSeed(r.state), sides: r.state.sides, since: g.activeAt + ANNOUNCE }); else mini.close();
    send('korak', wire(r.events));
    emit(r.events, false, false);
  }
  function start() {
    const { seats, seed, rounds, prev, mini: only } = make();
    const state = createGame({ seed, rounds, prev, players: seats.map(p => ({ name: p.name, bot: p.uid ? null : p.bot })) });
    if (minisFor(seats.length).includes(only)) state.minis = state.minis.map(() => only);
    g = { term: 1, h: uid, seq: 1, at: 1, state, roster: seats.map(p => [p.uid || null, false]), who: seats.map(p => p.who || null), activeAt: now() + HELLO };
    lead = true;
    send('korak', wire([], true));
    emit([], true, false);
  }
  function takeOver() {
    Object.assign(g, { term: g.term + 1, h: uid, seq: g.seq + 1, activeAt: Math.max(g.activeAt, now()) });
    lead = true;
    mini.takeOver();
    send('korak', wire([], true));
    emit([], false, true);
    if (pending) receive(pending, uid);
  }
  /** Sprejme namero igralca; zastarela, podvojena ali nedovoljena se tiho zavrže. */
  function receive({ seq, a }, from) {
    const i = seatOf(from), s = g.state;
    if (i < 0 || seq !== g.at || !a) return;
    if (s.phase !== 'mini' && s.phase !== 'end' && s.phase !== 'rule' && current(s) === i && legal(s).some(l => same(l, a))) step(a);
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
    if (s.phase === 'mini') { mini.tick(); return; }
    if (s.phase === 'end' || e < 0) return;
    if (s.phase === 'rule') { step({ type: 'next' }); return; }
    const i = current(s), [id, away] = g.roster[i];
    if (!id || away) { if (e >= THINK[s.phase]) step(botChoice(s, i, rand)); } else if (e >= ROOM.turn) step(LATE[s.phase] || botChoice(s, i, rand));
  }

  /* --- vsi --- */
  function adopt(p) {
    const next = p.seq === g?.seq + 1 && p.events.length > 0, unchanged = !!g && same(p.state, g.state);
    const renew = !g || p.term !== g.term || p.at !== g.at;
    if (lead && p.h !== uid) lead = false;
    g = { term: p.term, h: p.h, seq: p.seq, at: p.at, state: p.state, roster: p.roster, who: p.who || g?.who || null, activeAt: now() - p.t };
    if (pending && pending.seq !== g.at) pending = null;
    heardAt = now();
    if (pending) sentAt = -1e9;                              // nov host morda moje izbire nima: pošlji takoj
    if (!g.who) ask();
    if (p.mini) mini.take(p.mini, renew); else mini.close();
    emit(p.events, !next && !unchanged, unchanged);
  }
  function onMessage(type, p, from) {
    if (!p || p.gid !== gid || old) return;
    if ((type === 'korak' || type === 'utrip') && p.v !== version) {
      if (from !== uid && from === p.h && !lead && rank(p) >= 0) { old = true; mini.close(); onOld(); }
      return;
    }
    if (type === 'korak') {
      if (from !== p.h && now() - askedAt > 3000 && p.h !== uid) return;        // kopijo od drugega sprejmem le na svojo prošnjo ali če sem izgubil spomin
      if (from === uid) return;
      const r = rank(p);
      if (r > 0 || (r === 0 && p.seq > g.seq)) { if (p.h === uid) lead = false; adopt(p); } else if (r === 0 && p.seq === g.seq && !g.who && p.who) { g.who = p.who; emit([], true, false); }
      else if (r === 0 && p.at === g.at && !lead) mini.take(p.mini);
    } else if (type === 'utrip') {
      if (from === uid || from !== p.h) return;
      const r = rank(p);
      if (r > 0 || (r === 0 && p.seq > g.seq)) ask();
      else if (r === 0) {
        heardAt = now();
        if (p.seq < g.seq) reply();                          // host je po osvežitvi pozabil del partije
      }
    } else if (type === 'mini') {
      if (from === uid || from !== p.h) return;
      const r = rank(p);
      if (r === 0 && p.at === g.at) { heardAt = now(); mini.take(p); } else if (r > 0 || (r === 0 && p.at > g.at)) ask();
    } else if (type === 'pos') {
      if (from !== uid && !lead && from === g?.h) { heardAt = now(); mini.absorb(p); return; }
    } else if (type === 'mi') {
      if (lead && from !== uid) mini.receive(seatOf(from), p);
    } else if (type === 'daj') { if (from !== uid) { gone.delete(from); odd.delete(from); if (g && (lead || from === g.h || from === chief())) reply(); } }
    else if (type === 'akcija') { if (lead && from !== uid) receive(p, from); }
    else if (type === 'grem') gone.set(from, now());
    else if (type === 'star') { if (from !== uid) { odd.set(from, now()); gone.set(from, now()); } }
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
    if (old) return;
    const here = new Set(present()), T = now();
    here.add(uid);
    for (const id of g ? [...g.roster.map(r => r[0]).filter(Boolean), g.h] : []) {
      if (here.has(id)) { missing.delete(id); if (T - gone.get(id) > 3000) gone.delete(id); } else if (!missing.has(id)) missing.set(id, T);
    }
    if (lead) { roster(); advance(); if (T - beatAt >= ROOM.beat) beat(); return; }
    const settled = !back || T - born >= ROOM.settle, host = chief() === uid;
    if (!settled && T - askedAt >= 700) { askedAt = T; send('daj', { gid }); }
    if (!g) { if (host && settled) start(); else if (settled) ask(); return; }
    const lost = g.h === uid ? settled : gone.has(g.h) || T - (missing.get(g.h) ?? T) >= ROOM.host;
    if (host && lost) { takeOver(); return; }
    mini.tick();
    if (T - heardAt > ROOM.beat * 2.5) ask();
    if (pending && T - sentAt >= ROOM.resend) { sentAt = T; send('akcija', { gid, ...pending }); }
  }
  /** Moja izbira; pošilja se, dokler je korak ne potrdi. */
  function choose(a) {
    if (old) return;
    pending = { seq: g.at, a };
    if (lead) receive(pending, uid); else { sentAt = now(); send('akcija', { gid, ...pending }); }
  }
  if (g?.mini) { mini.take(g.mini, true); delete g.mini; }
  let mine = -1e9;
  return {
    gid, mini, onMessage, tick, choose,
    leave() { send('grem', { gid }); },
    /** Pošlje vzklik; false, če je od prejšnjega premalo časa. */
    emote(i) { if (now() - mine < ROOM.emote) return false; mine = now(); send('vzklik', { gid, i }); return true; },
    get state() { return g?.state || null; }, get roster() { return g?.roster || []; }, get who() { return g?.who || null; },
    get seq() { return g?.seq || 0; }, get term() { return g?.term || 0; }, get lead() { return lead; }, get old() { return old; }, get host() { return g?.h || null; }, get seat() { return seatOf(uid); },
    /** Ali je moja izbira že oddana in čaka na potrditev. */
    get sent() { return !!pending; },
    get activeAt() { return g?.activeAt ?? 0; },
    /** Do kdaj ima čas igralec na potezi; null, če nihče ne odšteva (mini igra ima svoje roke). */
    deadline() {
      const s = g?.state;
      if (!s || ['end', 'rule', 'mini'].includes(s.phase)) return null;
      const [id, away] = g.roster[current(s)];
      return id && !away ? g.activeAt + ROOM.turn : null;
    },
    /** Host se že nekaj časa ne oglasi. */
    get silent() { return !lead && now() - heardAt > ROOM.beat * 3; },
  };
}
