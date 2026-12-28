// LANE WARS — net.js: lockstep za dvoboj brez DOM-a in sobe: čiščenje ukazov iz omrežja, Host (potrjuje korake) in Client (simulira samo potrjene).
/* Pošiljajo se samo ukazi. Odjemalec ukaz označi s korakom »moj trenutni + zamik«, host ga potrdi v tem koraku (prepoznega v prvem prostem) in vpiše stran po pošiljatelju.
   Zamik določi host za vse enako, tudi zase, zato od pogleda na sliko do učinka mine enako korakov na obeh straneh.
   Epoha: vsak nov host jo poveča in vsem pošlje posnetek; paketi stare epohe se zavržejo. Lastni ukazi, ki jih posnetek nove epohe ne vsebuje, gredo hostu znova. */
import { TPS } from './balance.js';
import { step, hashState } from './sim.js';

export const SEND_EVERY = 2;                          // paket vsaka 2 koraka (10 na sekundo)
export const HASH_EVERY = TPS;
export const KEEP = 15 * TPS;                         // potrjeni koraki za ponovno pošiljanje
export const CATCH_UP = 200;                          // največ korakov nadoknade naenkrat
const RECENT = 120;                                   // toliko zadnjih ukazov si zapomnimo za izločanje dvojnikov
const AHEAD = 2 * TPS, PER_STEP = 12;                 // najdlje v prihodnost in največ ukazov ene strani na korak

/** Zamik ukazov v korakih iz pinga (ms, tja in nazaj): ping, razmik paketov in rezerva; med 3 (150 ms) in 12 (600 ms). */
export const delayFor = (ping) => Math.max(3, Math.min(12, Math.ceil((ping + 110) * TPS / 1000)));

const word = (v) => typeof v === 'string' && v.length <= 24, index = (v) => Number.isInteger(v) && v >= 0 && v < 10;
const FIELDS = { train: { u: word, lane: index }, cancel: { slot: index }, tower: { slot: index, k: word }, sell: { slot: index }, buySlot: {}, smith: { cls: word }, mine: {}, evolve: {}, special: { lane: index }, predaj: {} };
/** Ukaz iz omrežja: samo znana polja pravih vrst, stran vpiše host. Vrne nov ukaz ali null (neznan ukaz, neznano polje, tuja stran). */
export function clean(c, side) {
  if (!c || typeof c !== 'object' || typeof c.t !== 'string' || !Object.hasOwn(FIELDS, c.t) || (c.side !== undefined && c.side !== side)) return null;
  const f = FIELDS[c.t], out = { t: c.t, side };
  for (const k of Object.keys(c)) {
    if (k === 't' || k === 'side' || c[k] === undefined) continue;
    if (!Object.hasOwn(f, k) || !f[k](c[k])) return null;
    out[k] = c[k];
  }
  return Object.keys(f).every((k) => k in out || k === 'lane') ? out : null;
}
const bare = ({ n, ...c }) => c, idOf = (c) => c.side + ':' + c.n;

/** Host: zbira ukaze in potrjuje korake. from = zadnji že potrjen korak, seen = že izvedeni ukazi (»stran:številka«). */
export class Host {
  constructor({ from = 0, epoch = 1, seen = [], delay = 4 } = {}) {
    Object.assign(this, { sealed: from, epoch, delay, inbox: new Map(), log: new Map(), seen: new Set(seen), hash: null, out: { a: from + 1, n: 0, c: {} } });
  }
  /** Ukaz strani side: pkt { n: številka, s: želeni korak, c: ukaz }. Vrne false, če je neveljaven ali že sprejet. */
  push(side, pkt) {
    const c = pkt && clean(pkt.c, side), n = pkt?.n;
    if (!c || !Number.isSafeInteger(n) || this.seen.has(side + ':' + n)) return false;
    const at = Math.min(this.sealed + AHEAD, Math.max(this.sealed + 1, Number.isInteger(pkt.s) ? pkt.s : 0)), list = this.inbox.get(at) || [];
    if (list.filter((x) => x.side === side).length >= PER_STEP) return false;
    this.seen.add(side + ':' + n); if (this.seen.size > 4000) this.seen = new Set([...this.seen].slice(-2000));
    this.inbox.set(at, [...list, { ...c, n }]);
    return true;
  }
  /** Potrdi naslednji korak in vrne njegove ukaze. */
  seal() {
    const k = ++this.sealed, cmds = this.inbox.get(k) || [];
    this.inbox.delete(k); this.log.set(k, cmds); if (this.log.size > KEEP) this.log.delete(k - KEEP);
    if (cmds.length) this.out.c[k] = cmds;
    this.out.n++;
    return cmds;
  }
  after(st) { if (st.t % HASH_EVERY === 0 || st.over) this.hash = [st.t, hashState(st)]; }
  /** Paket novih korakov ali null. */
  flush() {
    if (!this.out.n) return null;
    const p = { ...this.out, e: this.epoch, d: this.delay }; if (this.hash) p.h = this.hash;
    this.hash = null; this.out = { a: this.sealed + 1, n: 0, c: {} };
    return p;
  }
  /** Ponovi že poslane korake od a naprej; null, če jih ni več v dnevniku. */
  resend(a) {
    if (!this.log.has(a) || a >= this.out.a) return null;
    const c = {}; for (let k = a; k < this.out.a; k++) if (this.log.get(k).length) c[k] = this.log.get(k);
    return { a, n: this.out.a - a, c, e: this.epoch, d: this.delay };
  }
}

/** Odjemalec (tudi pri hostu): prejeti koraki (frames), lastni nepotrjeni ukazi (pending) in vsi ukazi partije (log, za posnetek in za prevzem). */
export class Client {
  /** first: prva številka ukaza; po osvežitvi mora biti večja kot prej (ura), sicer bi host ukaze zavrgel kot dvojnike. */
  constructor({ side = -1, first = Date.now() } = {}) {
    Object.assign(this, { side, seq: first, epoch: 0, delay: 4, known: 0, frames: new Map(), pending: [], own: [], log: [], recent: [], check: new Map(), bad: 0 });
  }
  local(c, now) { const p = { n: ++this.seq, s: now + this.delay, c }; this.pending.push(p); return p; }
  /** Paket hosta: 'ok', 'staro' (stara epoha) ali 'nova' (nova epoha: potreben je posnetek). */
  receive(p) {
    if (!p || !Number.isInteger(p.a) || !Number.isInteger(p.n) || p.n < 0 || p.n > KEEP + 1 || !(p.e >= this.epoch)) return 'staro';
    if (p.e > this.epoch) return 'nova';
    for (let k = Math.max(p.a, this.known + 1); k < p.a + p.n; k++) if (!this.frames.has(k)) this.frames.set(k, p.c?.[k] || []);
    while (this.frames.has(this.known + 1)) this.known++;
    if (p.h) this.check.set(p.h[0], p.h[1]);
    if (p.d) this.delay = p.d;
    return 'ok';
  }
  /** Prvi manjkajoči korak, če je za njim že prejet paket, sicer 0. */
  gap() { return this.frames.size && Math.max(...this.frames.keys()) > this.known ? this.known + 1 : 0; }
  /** Simulira potrjene korake; before(st) in after(st, dogodki, ukazi) ob vsakem. */
  advance(st, max = CATCH_UP, before, after) {
    let n = 0;
    while (n < max && st.t < this.known && !st.over) {
      const k = st.t + 1, cmds = this.frames.get(k); this.frames.delete(k);
      for (const c of cmds) { this.note(k, c); }
      before?.(st); const evs = step(st, cmds.map(bare)); n++;
      if (this.check.has(k)) { if (this.check.get(k) !== hashState(st)) this.bad = k; this.check.delete(k); }
      after?.(st, evs, cmds);
    }
    return n;
  }
  note(k, c) {
    this.log.push([k, c]); this.recent.push(idOf(c)); if (this.recent.length > RECENT) this.recent.shift();
    if (c.side !== this.side) return;
    const i = this.pending.findIndex((p) => p.n === c.n);
    if (i >= 0) this.own.push({ ...this.pending.splice(i, 1)[0], at: k });
    if (this.own.length > 40) this.own.shift();
  }
  /** Posnetek za druge: stanje, epoha, zadnji ukazi (dvojniki) in vsi ukazi partije. */
  snapshot(st) { return { s: st.t, st, e: this.epoch, d: this.delay, r: this.recent, l: this.log }; }
  /** Naloži posnetek in vrne novo stanje. Lastni ukazi, ki so bili potrjeni pozneje ali jih posnetek nima, ostanejo za ponovno pošiljanje. */
  load(p) {
    const q = JSON.parse(JSON.stringify(p)), has = new Set(q.r || []), mine = (x) => has.has(this.side + ':' + x.n);
    const newer = q.e > this.epoch;
    this.pending = [...(newer ? this.own.filter((x) => x.at > q.s).map(({ at, ...x }) => x) : []), ...this.pending].filter((x) => !mine(x));
    this.own = this.own.filter((x) => x.at <= q.s);
    if (newer) { this.frames.clear(); this.check.clear(); }
    for (const m of [this.frames, this.check]) for (const k of m.keys()) if (k <= q.s) m.delete(k);
    this.epoch = q.e; this.recent = q.r || []; this.log = q.l || []; this.delay = q.d || this.delay; this.bad = 0;
    this.known = q.s; while (this.frames.has(this.known + 1)) this.known++;
    return q.st;
  }
}
