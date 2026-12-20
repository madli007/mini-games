/* =====================================================================
   ALU OBRAMBA — session.js: ena igra v živo (lockstep iz net.js nad sobo huba, room.send).
     const s = new Session({ room, st, me, order, bots, meta, onEnd });   // room = null: solo proti botu (brez omrežja)
     s.cmd(ukaz)            lasten ukaz (gre hostu, v simulacijo pride z zamikom)
     s.tick(dt, evs)        vsako sličico: host potrjuje korake, odjemalec simulira potrjene; dogodki v evs
     s.st, s.me, s.paused, s.waiting, s.isHost
   Sporočila (room.send, vsa s predpono ao:):
     c {n,s,c} ukaz → host · f paket korakov · need {a?} zahteva (ponovi od a ali posnetek) · snap {s,st,e,meta,to?}
     ping/pong zamik · pz {on} prošnja za pavzo · pause {on,left,by} · cur {r,c,u} kazalec · emo {e} emot
   Igralec, ki odide, dobi bota (host ga vodi); ko se vrne (osvežitev), bota odstrani in dobi posnetek.
   ===================================================================== */
import { B } from './balance.js';
import { Host, Client, snapshot, delayFor, SEND_EVERY, WAIT_MS, CATCHUP } from './net.js';
import { botFor } from './versus.js';
import { restStep } from './coop.js';

const T = 1000 / B.hz;
export const EMOTES = ['👍', '😅', '🔥', '🛠️', '😱', '🧯'];
export const MAX_PAUSES = 3;

export class Session {
  /**
   * @param {{room:any, st:any, me:number, order:(string|null)[], myId?:string, bots?:Map<number,Function>, meta?:any,
   *   snap?:any, onEnd?:(st:any)=>void, onInfo?:(t:string, o?:any)=>void, speed?:()=>number, botDiff?:string}} o
   *   order: userId po indeksu igralca (null = bot); me: moj indeks (-1 = gledalec ali TV)
   */
  constructor(o) {
    Object.assign(this, { room: o.room, me: o.me, order: o.order, myId: o.myId, meta: o.meta || {}, onEnd: o.onEnd, onInfo: o.onInfo || (() => {}), speed: o.speed || (() => 1), botDiff: o.botDiff || 'normalna' });
    this.st = o.st;
    this.bots = o.bots || new Map();
    this.client = new Client({ me: this.me });
    this.isHost = !this.room || this.room.isHost;
    this.host = this.isHost ? new Host({ from: this.st ? this.st.step : 0 }) : null;
    this.acc = 0; this.paused = false; this.pauses = 0; this.waiting = null; this.ended = false;
    this.offs = []; this.cursors = new Map(); this.asked = -1e9; this.pingAt = 0; this.ask = null;
    this.left = new Set();
    if (this.room) this.listen();
    if (o.snap) this.loadSnap(o.snap);
    if (!this.st && this.room) this.need();
    if (this.host && this.st && this.room) this.presence(this.room.players);       // kdor je med izbiro odšel, takoj dobi bota
  }

  get ready() { return !!this.st; }
  send(t, p) { if (this.room) this.room.send('ao:' + t, p); }
  playerOf(id) { return this.order.indexOf(id); }

  listen() {
    const on = (t, fn) => this.offs.push(this.room.on('ao:' + t, (p, from) => { try { fn(p || {}, from); } catch (e) { console.warn('ao:' + t, e); } }));
    on('c', (p, from) => { if (this.host) { const i = this.playerOf(from); if (i >= 0 && !this.bots.has(i)) this.host.push(i, p); } });
    on('f', p => { if (!this.host && this.st) this.client.receive(p, performance.now()); else if (!this.st) this.client.receive(p, performance.now()); });
    on('need', (p, from) => {
      if (!this.host || !this.st) return;
      if (p.a && p.a > this.client.base) { const pkt = this.host.resend(p.a); if (pkt) { this.send('f', pkt); return; } }
      this.send('snap', { s: this.st.step, st: snapshot(this.st), e: this.host.epoch, meta: this.meta, to: from, paused: this.paused });
    });
    on('snap', p => { if (this.host || (p.to && p.to !== this.myId)) return; this.loadSnap(p); });
    on('ping', (p, from) => { if (this.host) this.send('pong', { t: p.t, to: from }); });
    on('pong', p => { if (p.to === this.myId && !this.host) { const ping = performance.now() - p.t; this.client.delay = delayFor(ping); this.ping = Math.round(ping); } });
    on('pz', (p, from) => {
      if (!this.host) return;
      if (!p.on) { this.setPause(false, from); return; }
      if (this.paused || this.pauses >= MAX_PAUSES) return;
      if (from === this.myId) this.setPause(true, from);
      else { this.ask = from; this.onInfo('pz', { from }); }
    });
    on('pause', p => { if (!this.host) { this.paused = !!p.on; this.pauses = MAX_PAUSES - (p.left ?? MAX_PAUSES); this.onInfo('pause', p); } });
    on('cur', (p, from) => { const i = this.playerOf(from); if (i >= 0) this.cursors.set(i, { r: p.r, c: p.c, u: p.u, at: performance.now() }); });
    on('emo', (p, from) => { if (typeof p.e === 'string' && EMOTES.includes(p.e)) this.onInfo('emo', { from, e: p.e }); });
    this.offs.push(this.room.on('hostChanged', ({ hostId }) => this.hostChanged(hostId)));
    this.offs.push(this.room.onPlayers(players => this.presence(players)));
  }

  /** Host: potrdi pavzo (prošnjo ali svojo). */
  setPause(on, by) {
    if (!this.host) { this.send('pz', { on }); return; }
    if (on && (this.paused || this.pauses >= MAX_PAUSES)) return;
    if (on) this.pauses++;
    this.paused = on; this.ask = null;
    this.send('pause', { on, by, left: MAX_PAUSES - this.pauses });
    this.onInfo('pause', { on, by, left: MAX_PAUSES - this.pauses });
  }
  /** Prošnja za pavzo (gost) ali pavza (host). */
  requestPause(on = true) { if (this.host) this.setPause(on, this.myId); else this.send('pz', { on }); }
  /** Host zavrne prošnjo. */
  deny() { this.ask = null; }

  loadSnap(p) {
    if (!p || !p.st) return;
    if (this.st && p.e != null && p.e < this.client.epoch) return;
    const newEpoch = p.e != null && p.e > this.client.epoch;
    this.st = this.client.load(p);
    if (p.meta) this.meta = { ...this.meta, ...p.meta };
    if (p.paused != null) this.paused = !!p.paused;
    this.asked = -1e9;
    if (newEpoch) for (const q of this.client.resendAll(this.st.step)) this.send('c', q);
    this.onInfo('snap', p);
  }
  need(a = 0) {
    const now = performance.now();
    if (now - this.asked < (a ? 300 : 1500)) return;
    this.asked = now;
    this.send('need', a ? { a } : {});
  }

  hostChanged(hostId) {
    if (hostId !== this.myId || this.host || !this.st) return;
    // nov host: nadaljuj iz zadnjega potrjenega koraka, nova epoha, vsem posnetek
    const e = this.client.epoch + 1;
    this.client.epoch = e;
    this.host = new Host({ from: this.st.step, epoch: e });
    this.isHost = true;
    for (const [k] of this.client.frames) if (k > this.st.step) this.client.frames.delete(k);
    this.client.known = this.st.step;
    for (const q of this.client.pending) this.host.push(this.me, q);
    this.presence(this.room.players);
    this.send('snap', { s: this.st.step, st: snapshot(this.st), e, meta: this.meta, paused: this.paused });
    this.onInfo('host', {});
  }

  /** Host: kdor je odšel, dobi bota; kdor se je vrnil, ga spet vodi sam. */
  presence(players) {
    if (!this.host || !this.st || !this.room) return;
    const here = new Set(players.map(p => p.id));
    this.order.forEach((id, i) => {
      if (!id) return;
      if (!here.has(id) && !this.bots.has(i)) { this.bots.set(i, botFor(this.st, i, { diff: this.botDiff, seed: 'b' + i })); this.left.add(i); this.onInfo('left', { id, p: i }); }
      else if (here.has(id) && this.left.has(i)) { this.bots.delete(i); this.left.delete(i); this.onInfo('back', { id, p: i }); }
    });
  }

  /** Lasten ukaz. */
  cmd(c) {
    if (this.me < 0 || !this.st || this.st.over) return;
    const pkt = this.client.local(c, this.st.step);
    if (this.host) this.host.push(this.me, pkt); else this.send('c', pkt);
  }
  cursor(q, u) {
    const now = performance.now();
    if (!this.room || this.me < 0 || now - (this.curAt || 0) < 200) return;
    const k = q ? `${q.r},${q.c},${u || ''}` : '';
    if (k === this.curK) return;
    this.curAt = now; this.curK = k;
    this.send('cur', q ? { r: q.r, c: q.c, u: u || '' } : {});
  }
  emote(e) { if (EMOTES.includes(e)) { this.send('emo', { e }); if (!this.room) this.onInfo('emo', { from: this.myId, e }); } }

  /** Po vsakem koraku v vseh odjemalcih (deterministično): premor Preživetja. */
  stepped(st, evs) {
    for (const e of st.events) evs.push(e);
    if (restStep(st)) evs.push({ t: 'krog', round: st.round });
  }

  /**
   * Vsako sličico. dt v sekundah, evs = seznam za dogodke (izris, zvok, HUD).
   */
  tick(dt, evs, max = CATCHUP) {
    if (!this.st) { this.waiting = 'Povezujem se z igro …'; this.need(); return; }
    const st = this.st, now = performance.now();
    if (this.host) {
      if (!this.paused && !st.over) {
        this.acc += dt * 1000 * this.speed();
        let n = 0;
        while (this.acc >= T && n < max && !st.over) {
          this.acc -= T; n++;
          const k = st.step + 1;
          for (const [p, bot] of this.bots) for (const c of bot(st, p)) this.host.push(p, { s: k, c });
          const cmds = this.host.seal(k);
          this.client.frames.set(k, cmds); this.client.known = k;
          this.client.advance(st, 1, s => this.stepped(s, evs));
          this.host.after(st);
          if (k % SEND_EVERY === 0 || st.over) { const pkt = this.host.flush(); if (pkt) this.send('f', pkt); }
        }
        if (n >= max) this.acc = 0;
      }
      this.waiting = null;
    } else {
      const lag = this.client.lag(st);
      this.acc += dt * B.hz * this.speed();
      let n = Math.floor(this.acc);
      if (lag > 8) n = lag - 3;
      n = Math.min(n, lag, max);
      if (n > 0) { this.acc = Math.max(0, this.acc - n); this.client.advance(st, n, s => this.stepped(s, evs)); }
      else if (!lag) this.acc = Math.min(this.acc, 2);
      const gap = this.client.gap();
      if (gap) this.need(gap);
      if (this.client.bad) { console.warn(`Alu obramba: razhajanje stanja pri koraku ${this.client.bad} — zahtevam posnetek od hosta`); this.client.bad = null; this.need(); }
      const quiet = now - this.client.lastAt;
      this.waiting = !this.paused && !st.over && lag <= 0 && quiet > WAIT_MS ? 'Čakam na hosta …' : null;
      if (quiet > 4000 && !this.paused) this.need();
      if (now - this.pingAt > 3000) { this.pingAt = now; this.send('ping', { t: now }); }
    }
    if (st.over && !this.ended) { this.ended = true; this.onEnd?.(st); }
  }

  destroy() { this.offs.forEach(f => f()); this.offs = []; }
}
