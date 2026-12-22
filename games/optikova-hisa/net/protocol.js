/* OPTIKOVA HIŠA — protocol.js: ena soba na več napravah. Vsi delajo hkrati, dejanja izvaja samo vodja (host). Brez DOM; čas in omrežje dobi od zunaj.
     dejanje { gid, id, a }    kdorkoli; id = »naprava:zaporedna številka«. Vodja izvede vsakega enkrat in po vrsti, igralec ga pošilja do potrditve.
     korak   { gid, term, h, seq, t, state, events, holders, offers, roster, done, who? }   vodja; t = ms od začetka sobe, done = zadnja izvedena številka vsake naprave
     Pri izbiri konca nosi še votes = { uid: izbira }; soba se konča šele, ko vsi prisotni izberejo isto (vote).
     daj     { gid }           kdor se vrne ali opazi vrzel; odgovor je korak brez dogodkov
     utrip   { gid, term, h, seq, t, end }   vodja vsaki 2 s
     poglej  { gid, spot, at }  obroč na mestu · kje { gid, spot, on } pri čem je igralec in katera njegova stekla so vklopljena · grem { gid } igralec zapušča sobo
   Vsak korak nosi celo stanje, zato nadaljuje kdorkoli. term (mandat) zraste ob vsakem prevzemu; višji velja vedno.
   Dejanja mreže poleg motorjevih: { t: 'swap', to, give, want } predlaga menjavo leč, { t: 'answer', yes } odgovori nanjo. */
import { EXIT, LENSES, applyAction, canPair, choiceOf, hasPair, isOpen, puzzleOf } from '../engine/room.js';
import { canSwap, deal, lensesOf, release, share, swap, useful } from './lenses.js';

export const NET = { beat: 2000, resend: 900, away: 20000, settle: 2000, ask: 600, flush: 100, offer: 15000, point: 2000, where: 4000 };
const LOG = 60;                                            // toliko potrjenih dejanj hranim, če jih nov vodja še ne pozna
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/** Dogodki med dvema stanjema, kadar je vmesni korak manjkal. */
export function between(a, b) {
  const out = [];
  for (const [item, at] of Object.entries(b.items)) {
    if (a.items[item] === at) continue;
    if (a.items[item] === 'mesto') out.push({ t: 'take', item, ...(at === 'leca' && b.lenses.length > a.lenses.length ? { lens: b.lenses.find(l => !a.lenses.includes(l)) } : {}) });
    if (at !== 'leca' && at !== 'inv' && at !== 'mesto') out.push({ t: 'use', item, on: at });
  }
  for (const id of b.solved) if (!a.solved.includes(id)) out.push({ t: 'solved', id });
  if (b.glass && !a.glass) out.push({ t: 'glass' });
  if (b.done && !a.done) out.push({ t: 'end' });
  return out;
}
/** Novo stanje je za starim (nič rešenega ali vzetega ni izginilo). */
const ahead = (a, b) => a.solved.every(id => b.solved.includes(id)) && Object.keys(a.items).every(i => a.items[i] === 'mesto' || b.items[i] !== 'mesto') && !(a.glass && !b.glass) && !(a.done && !b.done);

/**
 * uid = jaz, gid = igra; rooms = register sob; hostId() in present() → host sobe in prisotni; send(vrsta, vsebina) vsem.
 * make() → { state, players: [uid], who: { uid: igralec }, shift } za novo igro. back = vrnitev (najprej vprašaj druge), saved in save(g) = shramba zavihka.
 * onStep({ events, regress }) ob vsaki spremembi; events imajo by (kdo). soon() = nekaj čaka na flush().
 */
export function createNode({ uid, gid, rooms, hostId, present, send, make, onStep = () => {}, onPoint = () => {}, now = Date.now, rand = Math.random, back = false, saved = null, save = () => {}, soon = () => {} }) {
  let g = saved && { votes: {}, ...saved }, lead = false, askedAt = -1e9, beatAt = -1e9, heardAt = now(), replyAt = -1e9, sentAt = -1e9, lostAt = null, outAt = -1e9, pointAt = -1e9, whereAt = -1e9, spot = null, on = [];
  let sid = '', count = 0, log = [], waiting = new Map(), outbox = null;
  const born = now(), missing = new Map(), gone = new Set(), where = new Map(), pointed = new Map();
  const session = () => { sid = `${uid}~${Math.floor(rand() * 1e9).toString(36)}`; count = 0; };
  session();

  const room = () => rooms[g.state.room];
  const time = () => (g.state.done ? g.end : Math.max(0, now() - g.t0));
  const seated = id => !!g && g.roster.some(r => r[0] === id);
  const active = () => g.roster.filter(r => !r[1]).map(r => r[0]);
  const acked = () => g.done[sid] || 0;
  const pending = () => (g ? log.filter(x => x.n > acked()) : []);
  const rank = p => (!g ? 1 : p.term - g.term || (p.h > g.h ? 1 : p.h < g.h ? -1 : 0));
  const ask = () => { if (now() - askedAt >= NET.ask) { askedAt = now(); send('daj', { gid }); } };
  const wire = (events, full) => ({ gid, term: g.term, h: g.h, seq: g.seq, t: time(), state: g.state, events, shift: g.shift, holders: g.holders, offers: g.offers, votes: g.votes, roster: g.roster, done: g.done, ...(full ? { who: g.who } : {}) });
  const reply = () => { if (now() - replyAt < 300) return; if (outbox) flushSteps(); replyAt = now(); send('korak', wire([], true)); };

  /* --- vodja --- */
  function flushSteps(full = false) {
    const events = outbox || [];
    outbox = null; outAt = now(); g.seq++;
    save(g);
    send('korak', wire(events, full));
  }
  /** Izid gre na zaslon takoj, drugim pa skupaj največ 10-krat na sekundo; samo premiki ključavnic lahko počakajo. */
  function emit(events, full = false) {
    (outbox ||= []).push(...events);
    if (full || events.some(e => e.t !== 'set') || now() - outAt >= NET.flush) flushSteps(full); else soon();
    onStep({ events, regress: false });
  }
  const stamp = until => time() < until;
  function perform(by, a) {
    if (!seated(by) || !a || typeof a !== 'object') return [];
    if (a.t === 'swap') {
      const { to, give, want } = a, busy = x => g.offers.some(o => o.by === x || o.to === x);
      if (g.state.done || !active().includes(to) || !canSwap(g.holders, by, to, give, want)) return [];
      if (busy(by) || busy(to)) return [{ t: 'busy', to }];
      g.offers = [...g.offers, { by, to, give, want, until: time() + NET.offer }];
      return [{ t: 'offer', to, give, want }];
    }
    if (a.t === 'answer') {
      const o = g.offers.find(x => x.to === by);
      if (!o || !stamp(o.until)) return [];
      g.offers = g.offers.filter(x => x !== o);
      if (!a.yes || !canSwap(g.holders, o.by, o.to, o.give, o.want)) return [{ t: 'declined', to: o.by }];
      g.holders = swap(g.holders, o.by, o.to, o.give, o.want);
      return [{ t: 'swap', to: o.by, give: o.want, want: o.give }];
    }
    if (a.t === 'exit' && !g.state.done && isOpen(room(), g.state, EXIT) && choiceOf(room(), a.choice, g.state)) {
      if (g.votes[by] === a.choice) return [];
      g.votes = { ...g.votes, [by]: a.choice };
      return [{ t: 'vote', choice: a.choice }, ...agree()];
    }
    return engine(a);
  }
  /** Vsi prisotni so izbrali isti konec: šele zdaj gre skupno dejanje v motor. */
  function agree() {
    const all = active(), choice = g.votes[all[0]];
    return choice && !g.state.done && all.every(id => g.votes[id] === choice) ? engine({ t: 'exit', choice }) : [];
  }
  function engine(a) {
    const before = g.state.lenses, r = applyAction(room(), g.state, { ...a, at: time() });
    if (r.state.done && !g.state.done) g.end = time();
    g.state = r.state;
    if (r.state.lenses.length !== before.length) redeal();
    return r.events;
  }
  function redeal() { g.holders = deal(g.state.lenses, active(), g.shift); g.offers = []; }
  function run(by, id, n, a) {
    g.done = { ...g.done, [id]: n };
    emit(perform(by, a).map(e => ({ ...e, by, k: `${id}:${n}` })));
  }
  /** Dejanje drugega igralca: podvojeno prezre, prehitro počaka na prejšnja. */
  function receive({ id, a }, from) {
    const m = typeof id === 'string' && /^(.+):(\d+)$/.exec(id);
    if (!m || !m[1].startsWith(`${from}~`) || !seated(from)) return;
    const n = +m[2], last = () => g.done[m[1]] || 0;
    if (n <= last()) { reply(); return; }                    // potrditev se je izgubila
    if (n > last() + LOG) return;
    if (!waiting.has(m[1])) waiting.set(m[1], new Map());
    const w = waiting.get(m[1]);
    w.set(n, a);
    while (w.has(last() + 1)) { const k = last() + 1, x = w.get(k); w.delete(k); run(from, m[1], k, x); }
  }
  function start() {
    const { state, players, who, shift } = make();
    g = { term: 1, h: uid, seq: 0, t0: now(), end: 0, state, shift, holders: deal(state.lenses, players, shift), offers: [], votes: {}, roster: players.map(id => [id, false]), who, done: {} };
    lead = true;
    emit([], true);
  }
  function takeOver() {
    Object.assign(g, { term: g.term + 1, h: uid });
    lead = true; lostAt = null; outbox = null; waiting = new Map();
    emit([], true);
    for (const x of pending()) run(uid, sid, x.n, x.a);
  }
  function roster() {
    const events = [];
    for (const [id, away] of g.roster) {
      const since = missing.get(id), next = gone.has(id) || (since != null && (away || now() - since >= NET.away));
      if (next === away) continue;
      g.roster = g.roster.map(r => (r[0] === id ? [id, next] : r));
      if (next) { g.holders = release(g.holders, id, active()); g.offers = g.offers.filter(o => o.by !== id && o.to !== id); g.votes = Object.fromEntries(Object.entries(g.votes).filter(([k]) => k !== id)); } else redeal();
      events.push({ t: next ? 'away' : 'back', by: id });
    }
    for (const o of g.offers) if (!stamp(o.until)) { g.offers = g.offers.filter(x => x !== o); events.push({ t: 'declined', by: o.to, to: o.by }); }
    events.push(...agree());                                 // odsotni ne šteje: morda smo zdaj ostali složni
    if (events.length) emit(events, true);
  }

  /* --- vsi --- */
  function adopt(p) {
    const old = g, shown = new Set(log.filter(x => x.shown).map(x => `${sid}:${x.n}`));
    const next = !!old && p.term === old.term && p.seq === old.seq + 1 && !(p.who && !p.events.length), regress = !!old && !ahead(old.state, p.state), T = now();
    lead = false; lostAt = null; outbox = null; heardAt = T;
    g = { term: p.term, h: p.h, seq: p.seq, t0: old ? Math.min(old.t0, T - p.t) : T - p.t, end: p.t, state: p.state, shift: p.shift, holders: p.holders, offers: p.offers, votes: p.votes || {}, roster: p.roster, done: p.done, who: p.who || old?.who || null };
    if (!g.who) ask();
    if (log.length && acked() < log[0].n - 1) {              // nov vodja je predaleč zadaj: nepotrjena dejanja pošljem pod novo številko
      const rest = pending();
      session();
      log = rest.map(x => ({ ...x, n: ++count, sent: 0 }));
    }
    while (log.length > LOG && log[0].n <= acked()) log.shift();
    if (old && p.term !== old.term) for (const x of pending()) x.sent = 0;
    save(g);
    onStep({ events: next ? p.events.filter(e => !(e.t === 'set' && shown.has(e.k))) : old && !regress ? between(old.state, p.state) : [], regress });
    flush();
  }
  function onMessage(type, p, from) {
    if (!p || p.gid !== gid || from === uid) return;
    if (type === 'korak') {
      if (from !== p.h && now() - askedAt > 3000 && p.h !== uid) return;        // kopijo od drugega sprejmem le na svojo prošnjo ali če sem izgubil spomin
      const r = rank(p);
      if (r > 0 || (r === 0 && p.seq > g.seq)) adopt(p); else if (r === 0 && p.seq === g.seq && !g.who && p.who) { g.who = p.who; onStep({ events: [], regress: false }); }
    } else if (type === 'utrip') {
      if (from !== p.h) return;
      const r = rank(p);
      if (r > 0 || (r === 0 && p.seq > g.seq)) ask();
      else if (r === 0) { heardAt = now(); g.t0 = Math.min(g.t0, now() - p.t); if (p.seq < g.seq) reply(); }                  // vodja je po osvežitvi pozabil del igre
    } else if (type === 'daj') { gone.delete(from); if (g && (lead || from === g.h || from === hostId())) reply(); }
    else if (type === 'dejanje') { if (lead) receive(p, from); }
    else if (type === 'grem') { gone.add(from); where.delete(from); }
    else if (type === 'kje') { if (seated(from)) where.set(from, { spot: typeof p.spot === 'string' ? p.spot : null, on: Array.isArray(p.on) ? p.on.filter(l => LENSES.includes(l)).slice(0, 2) : [], at: now() }); }
    else if (type === 'poglej') {
      if (!seated(from) || now() - (pointed.get(from) ?? -1e9) < NET.point * 0.8 || !Array.isArray(p.at) || p.at.length !== 3 || !p.at.every(Number.isFinite)) return;
      pointed.set(from, now());
      onPoint({ by: from, spot: p.spot, at: p.at });
    }
    if (lead) tick();                                        // sporočila budijo vodjo tudi v upočasnjenem skritem zavihku
  }
  /** Pošlje čakajoča dejanja (premike združene, največ 10-krat na sekundo) in kot vodja zadržane korake. */
  function flush(force = false) {
    if (!g) return;
    if (lead) { if (outbox) { if (force || now() - outAt >= NET.flush) flushSteps(); else soon(); } return; }
    const list = pending().filter(x => !x.sent);
    if (!list.length) return;
    if (!force && now() - sentAt < NET.flush && list.every(x => x.a.t === 'set')) { soon(); return; }
    sentAt = now();
    for (const x of list) { x.sent = sentAt; send('dejanje', { gid, id: `${sid}:${x.n}`, a: x.a }); }
  }
  /** Kliči približno 4-krat na sekundo. */
  function tick() {
    const here = new Set(present()), T = now();
    here.add(uid);
    for (const id of g ? [...g.roster.map(r => r[0]), g.h] : []) if (here.has(id)) missing.delete(id); else if (!missing.has(id)) missing.set(id, T);
    if (g && !g.state.done && seated(uid) && T - whereAt >= NET.where) { whereAt = T; send('kje', { gid, spot, on }); }
    if (lead) { if (!g.state.done) roster(); flush(); if (T - beatAt >= NET.beat) { beatAt = T; send('utrip', { gid, term: g.term, h: uid, seq: g.seq, t: time(), end: g.state.done }); } return; }
    const settled = !back || T - born >= NET.settle, host = hostId() === uid;
    if (!settled) ask();
    if (!g) { if (host && settled) start(); else if (settled && T - born > 500) ask(); return; }
    const lost = g.h === uid ? settled : gone.has(g.h) || missing.has(g.h);                      // hostId() se spremeni šele po 5 s odsotnosti
    if (host && lost) {
      if (lostAt === null) { lostAt = T; askedAt = -1e9; ask(); }                                // morda ima kdo novejši korak
      if (T - lostAt >= NET.ask) takeOver();
      return;
    }
    lostAt = null;
    if (T - heardAt > NET.beat * 2.5) ask();
    const wait = pending(), again = wait.some(x => x.sent && T - x.sent >= NET.resend);
    if (again) for (const x of wait) x.sent = 0;
    flush(again);
  }

  /* --- moja dejanja --- */
  const lockOf = id => puzzleOf(room(), id)?.lock;
  /** Potrjeno stanje in moji premiki, ki še potujejo. Poskus (tudi zadnja tipka) čaka na vodjo. */
  function preview() {
    if (!g || lead) return g?.state || null;
    const stop = new Set();
    let s = g.state;
    for (const { a } of pending()) {
      if (a.t !== 'set' || stop.has(a.id)) { if (a.id) stop.add(a.id); continue; }
      const l = lockOf(a.id);
      if (!l || (l.type === 'order' && a.i !== undefined && s.values[a.id].length + 1 >= l.k)) { stop.add(a.id); continue; }
      s = applyAction(room(), s, { ...a, at: time() }).state;
    }
    return s;
  }
  function act(a) {
    if (!g || g.state.done || !seated(uid)) return;
    if (lead) { log.push({ n: ++count, a, sent: now(), shown: true }); if (log.length > LOG) log.shift(); run(uid, sid, count, a); return; }
    const last = log.at(-1), from = preview();
    const turn = last && !last.sent && last.n > acked() && a.t === 'set' && last.a.t === 'set' && last.a.id === a.id && last.a.i === a.i && lockOf(a.id)?.type === 'wheels';
    let mine = last;
    if (turn && a.value !== undefined) last.a = a; else if (turn) last.a = last.a.value === undefined ? { ...last.a, d: last.a.d + a.d } : { ...last.a, value: last.a.value + a.d };
    else log.push(mine = { n: ++count, a, sent: 0, shown: false });
    const to = preview();
    if (!same(from, to)) { mine.shown = true; onStep({ events: [{ t: 'set', id: a.id, ...(a.i === undefined ? {} : { i: a.i }), by: uid }], regress: false }); }
    flush(a.t !== 'set');
  }
  return {
    gid, onMessage, tick, flush, act,
    leave() { flush(true); send('grem', { gid }); },
    /** Pokaže mesto vsem (tudi meni); false, če je od prejšnjega premalo časa. */
    point(id, at) { if (!g || !seated(uid) || now() - pointAt < NET.point) return false; pointAt = now(); send('poglej', { gid, spot: id, at }); onPoint({ by: uid, spot: id, at }); return true; },
    /** Pri čem sem (mesto v sobi ali null) in katera stekla imam vklopljena. */
    look(id, lit = on) { if (id === spot && same(lit, on)) return; spot = id; on = lit; if (g && seated(uid)) { whereAt = now(); send('kje', { gid, spot, on }); } },
    /** Soigralec, ki gleda isto mesto skozi steklo, s katerim ima moje v tej sobi par: { id, lens } ali null. */
    mate(id, lens) {
      if (!g || !id || !lens || !seated(uid) || !canPair(room(), g.state)) return null;
      const all = this.all;
      for (const p of active()) {
        const w = p !== uid && where.get(p);
        if (!w || w.spot !== id || now() - w.at >= NET.where * 3 || !present().includes(p)) continue;
        const l = w.on.find(x => hasPair(room(), x, lens) && all[x]?.includes(p));
        if (l) return { id: p, lens: l };
      }
      return null;
    },
    whereIs(id) { const w = where.get(id); return w && now() - w.at < NET.where * 3 ? w.spot : null; },
    /** Moje stanje za prikaz (s še nepotrjenimi premiki); base je potrjeno. */
    get state() { return preview(); }, get base() { return g?.state || null; },
    get time() { return g ? time() : 0; },
    /** Leče: own = osnovna delitev (za menjavo), all = s skupnimi. */
    get own() { return g?.holders || {}; },
    get all() { return g ? share(g.holders, useful(room(), g.state), active()) : {}; },
    get mine() { return lensesOf(this.all, uid); },
    get offers() { return (g?.offers || []).filter(o => stamp(o.until)); },
    /** Izbire konca: { uid: izbira }. */
    get votes() { return g?.votes || {}; },
    get roster() { return g?.roster || []; }, get who() { return g?.who || {}; },
    get seq() { return g?.seq || 0; }, get term() { return g?.term || 0; }, get lead() { return lead; }, get host() { return g?.h || null; }, get seated() { return seated(uid); },
    get waiting() { return pending().length; },
    /** Vodja se že nekaj časa ne oglasi. */
    get silent() { return !!g && !lead && now() - heardAt > NET.beat * 3; },
  };
}
