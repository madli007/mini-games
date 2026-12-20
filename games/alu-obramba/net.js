/* =====================================================================
   ALU OBRAMBA — net.js: lockstep za več igralcev (čista logika brez DOM-a in sob; testi v tests/alu-obramba-3.js).

   Pošiljajo se SAMO UKAZI. Vsi odjemalci poganjajo isto simulacijo (sim.js je deterministična).
     · Odjemalec ukaz označi s korakom t + D (D = delay(ping), privzeto ~6 korakov pri 30 Hz) in ga pošlje hostu
       ('ao:c' { n, s, c }: zaporedna številka, želeni korak, ukaz). Dokler ga ne vidi v paketu, ga hrani (pending).
     · Host je ura: vsak korak POTRDI (seal) z ukazi, ki so prispeli zanj (prepozne prestavi na prvi prost korak),
       in v ukaze vpiše igralca p (odjemalcu ne verjame). Potrjene korake razpošlje v paketih 'ao:f'
       { a: prvi korak, n: koliko, c: { korak: [ukazi] }, h?: [korak, hash], e: epoha }, ~15× na sekundo.
     · Odjemalec simulira samo potrjene korake. Brez paketa simulacija počaka (po 1 s napis »čakam na …«),
       zamujene nadoknadi (do 40 korakov na sličico), skrit zavihek pa nadoknadi ob vrnitvi.
     · Hash stanja vsakih HASH_EVERY korakov: ob razhajanju odjemalec zahteva posnetek ('ao:need'), host pošlje
       'ao:snap' { s: korak, st: stanje, e } — odjemalec ga naloži in nadaljuje s paketi za njim.
     · Prenos hosta: nov host nadaljuje iz svojega zadnjega potrjenega koraka, poveča epoho in vsem pošlje posnetek;
       ukazi, ki jih stari host ni več potrdil, se ponovno pošljejo (pending), dvojnike host zavrže po (p, n).
     · Ponovna povezava (osvežitev): odjemalec pošlje 'ao:need', host pošlje posnetek in nadaljuje.
   Pobiranje ingotov je ukaz: ingot dobi, čigar ukaz je v paketu prvi (vrstni red določi host).
   ===================================================================== */
import { step, hashState } from './sim.js';

export const HZ = 30;
export const DELAY = 6;              // privzeti zamik ukazov v korakih (200 ms)
export const SEND_EVERY = 2;         // host pošlje paket vsake 2 koraka (15 Hz)
export const HASH_EVERY = 30;        // hash vsako sekundo
export const KEEP = 450;             // toliko potrjenih korakov host hrani (ponovno pošiljanje, 15 s)
export const CATCHUP = 40;           // največ korakov na sličico pri nadoknadi
export const WAIT_MS = 1000;         // po toliko brez paketa: »čakam na …«

/** Zamik ukazov iz pinga (ms, tja in nazaj): pol pinga + rezerva, med 3 in 15 koraki. */
export const delayFor = ping => Math.max(3, Math.min(15, Math.ceil((ping / 2 + 90) / (1000 / HZ))));

/** Posnetek stanja za prenos: JSON brez dogodkov. */
export function snapshot(st) {
  const ev = st.events; st.events = [];
  const s = JSON.parse(JSON.stringify(st));
  st.events = ev;
  return s;
}
export const restore = s => ({ ...JSON.parse(JSON.stringify(s)), events: [] });

/* ------------------------------------------------------------ host */

/**
 * Host: zbira ukaze in potrjuje korake. sealed = zadnji potrjen korak (stanje st je po njem).
 * Uporaba na hostu (vsak korak simulacije):  const cmds = host.seal(st.step + 1); step(st, cmds); host.after(st);
 */
export class Host {
  constructor({ from = 0, epoch = 0 } = {}) {
    this.sealed = from;              // koraki ≤ sealed so potrjeni
    this.inbox = new Map();          // korak → [ukazi]
    this.log = new Map();            // korak → [ukazi] (potrjeni, za ponovno pošiljanje)
    this.seen = new Set();           // p:n — dvojniki
    this.epoch = epoch;
    this.out = { a: from + 1, n: 0, c: {} };
    this.hash = null;
  }
  /** Ukaz igralca p (od odjemalca ali hostov lasten): pkt { n, s, c }. */
  push(p, pkt) {
    if (!pkt || !pkt.c || typeof pkt.c.t !== 'string') return false;
    const key = p + ':' + pkt.n;
    if (pkt.n != null && this.seen.has(key)) return false;
    if (pkt.n != null) { this.seen.add(key); if (this.seen.size > 4000) this.seen = new Set([...this.seen].slice(-2000)); }
    const at = Math.max(this.sealed + 1, Number.isInteger(pkt.s) ? pkt.s : 0);
    const cmd = { ...pkt.c, p };
    if (pkt.n != null) cmd.n = pkt.n;
    if (!this.inbox.has(at)) this.inbox.set(at, []);
    this.inbox.get(at).push(cmd);
    return true;
  }
  /** Potrdi korak k in vrni njegove ukaze (vrstni red = vrstni red prihoda). */
  seal(k) {
    const cmds = this.inbox.get(k) || [];
    this.inbox.delete(k);
    this.sealed = k;
    this.log.set(k, cmds);
    if (this.log.size > KEEP) this.log.delete(this.log.keys().next().value);
    if (cmds.length) this.out.c[k] = cmds;
    this.out.n = k - this.out.a + 1;
    return cmds;
  }
  /** Po simulaciji koraka: hash za preverjanje. */
  after(st) { if (st.step % HASH_EVERY === 0 || st.over) this.hash = [st.step, hashState(st)]; }
  /** Paket za razpošiljanje (ali null, če ni novih korakov). */
  flush() {
    if (this.out.n <= 0) return null;
    const pkt = { a: this.out.a, n: this.out.n, c: this.out.c, e: this.epoch };
    if (this.hash && this.hash[0] >= pkt.a - 1) { pkt.h = this.hash; this.hash = null; }
    this.out = { a: this.sealed + 1, n: 0, c: {} };
    return pkt;
  }
  /** Ponovno pošlji korake od a naprej (odjemalec je zamudil paket). */
  resend(a) {
    const c = {};
    let first = null;
    for (const [k, cmds] of this.log) if (k >= a) { if (first == null) first = k; if (cmds.length) c[k] = cmds; }
    return first == null ? null : { a: first, n: this.sealed - first + 1, c, e: this.epoch };
  }
}
const strip = c => { const o = { ...c }; delete o.n; return o; };

/* ------------------------------------------------------------ odjemalec (tudi host za lastno simulacijo) */

/**
 * Odjemalec: hrani potrjene korake (frames) in čakajoče lastne ukaze (pending). Simulira lahko do known.
 *   client.local(cmd, st.step) → paket za hosta
 *   client.receive(pkt)        → paket od hosta
 *   client.advance(st, max)    → simulira potrjene korake (vrne število)
 */
export class Client {
  constructor({ me = 0, delay = DELAY, epoch = 0 } = {}) {
    this.me = me; this.delay = delay; this.epoch = epoch;
    this.frames = new Map();         // korak → [ukazi]
    this.known = 0;                  // vsi koraki ≤ known so prejeti
    this.pending = [];               // { n, s, c } še ne potrjeni lastni ukazi
    this.seq = 0;
    this.check = new Map();          // korak → hash od hosta
    this.bad = null;                 // korak razhajanja
    this.lastAt = 0;                 // čas zadnjega paketa (ms)
    this.events = [];
  }
  /** Lasten ukaz: korak = trenutni + zamik. → paket za hosta */
  local(cmd, now) {
    const pkt = { n: ++this.seq, s: now + this.delay, c: cmd };
    this.pending.push(pkt);
    return pkt;
  }
  /** Paket korakov od hosta. Vrne false, če je iz stare epohe. */
  receive(pkt, at = 0) {
    if (!pkt || !Number.isInteger(pkt.a) || !Number.isInteger(pkt.n)) return false;
    if (pkt.e != null && pkt.e < this.epoch) return false;
    if (pkt.e != null && pkt.e > this.epoch) this.epoch = pkt.e;
    for (let k = pkt.a; k < pkt.a + pkt.n; k++) if (!this.frames.has(k) && k > this.base) this.frames.set(k, pkt.c?.[k] || []);
    if (pkt.h) this.check.set(pkt.h[0], pkt.h[1]);
    while (this.frames.has(this.known + 1)) this.known++;
    this.lastAt = at;
    return true;
  }
  get base() { return this._base || 0; }
  /** Manjka paket (luknja): od katerega koraka naj host ponovi. */
  gap() { for (const k of this.frames.keys()) if (k > this.known + 1) return this.known + 1; return 0; }
  /** Simuliraj potrjene korake (do max naenkrat). onStep(st, cmds) za vsakim korakom (dogodki, hash). */
  advance(st, max = CATCHUP, onStep = null) {
    let n = 0;
    while (n < max && st.step < this.known && !st.over && this.frames.has(st.step + 1)) {
      const k = st.step + 1, cmds = this.frames.get(k);
      this.frames.delete(k);
      for (const c of cmds) if (c.p === this.me && c.n != null) this.pending = this.pending.filter(q => q.n !== c.n);
      step(st, cmds.map(strip));
      if (st.step !== k) { st.step = k; }        // faza brez koraka (premor): korak šteje vseeno
      n++;
      if (this.check.has(k)) { if (this.check.get(k) !== hashState(st)) this.bad = k; this.check.delete(k); }
      onStep?.(st, cmds);
    }
    return n;
  }
  /** Naloži posnetek: koraki do s so v stanju, prejeti paketi za njim ostanejo. */
  load(snap) {
    this._base = snap.s;
    for (const k of [...this.frames.keys()]) if (k <= snap.s) this.frames.delete(k);
    for (const k of [...this.check.keys()]) if (k <= snap.s) this.check.delete(k);
    this.known = snap.s;
    while (this.frames.has(this.known + 1)) this.known++;
    this.bad = null;
    if (snap.e != null) this.epoch = Math.max(this.epoch, snap.e);
    return restore(snap.st);
  }
  /** Koliko korakov zaostaja simulacija (za nadoknado in prikaz). */
  lag(st) { return this.known - st.step; }
  /** Po prenosu hosta: vsi čakajoči ukazi znova (host jih s (p, n) loči od dvojnikov). */
  resendAll(now) { return this.pending.map(q => ({ ...q, s: Math.max(q.s, now + this.delay) })); }
}
