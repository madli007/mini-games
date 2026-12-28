// LANE WARS — session.js: ena partija dvoboja nad sobo (Host in Client iz net.js): ura, pavza na prošnjo, odhod in vrnitev, prenos hosta, čakanje na povezavo; brez DOM-a.
/* Sporočila (vsa »lw:…« z g = oznaka partije): c ukaz → host · f potrjeni koraki · need {a?} ponovi od a ali pošlji posnetek · snap posnetek · stanje {e, t, pavza, prosi, pavz, cez, odsoten, stoji} ·
   ping {t, p: izmerjeni ping, h: skrit zavihek} / pong · pz prošnja za pavzo, pzo odgovor, pzn nadaljuj · stop konec brez zmagovalca · emo.
   Kdor vodi (host), je ura za vse. Ko se pojavi host z višjo epoho, stari odstopi in si naloži njegov posnetek. */
import { TPS } from './balance.js';
import { Host, Client, clean, delayFor, SEND_EVERY, CATCH_UP } from './net.js';

const T = 1000 / TPS;
export const WAIT = 1000, STALL = 4000, GIVE_UP = 30000, AWAY = 30000, PAUSES = 3, RESUME = 3000;
export const EMOTI = ['👍', '😄', '😮', '😅', '🔥', '🤝'];
const ASK = 15000, EMO = 1500;

export class Session {
  /** o: { room, myId, seats: [id strani 0, id strani 1], meta (z id partije), st, snap, now, before(st), after(st, dogodki), onLoad(st), onEnd(st), onStop(), onEmo(id, e), hidden() } */
  constructor(o) {
    Object.assign(this, { room: o.room, myId: o.myId, seats: o.seats, meta: o.meta, o, now: o.now || (() => performance.now()), side: o.seats.indexOf(o.myId) });
    this.client = new Client({ side: this.side, first: o.first });
    this.host = null; this.hostId = o.hostId || this.room.hostId;
    this.state = { pavza: false, prosi: -1, pavz: 0, cez: 0, odsoten: null, stoji: false };
    this.acc = 0; this.last = this.lastAt = this.now(); this.asked = this.pinged = this.told = this.resent = -1e9; this.ping = 80;
    this.away = [0, 0]; this.seen = [this.last, this.last]; this.hid = [false, false]; this.pings = [80, 80]; this.emos = new Map();
    this.ended = this.stopped = false; this.offs = [];
    this.st = o.snap ? this.client.load(o.snap) : o.st;
    if (o.state) Object.assign(this.state, o.state);
    this.listen();
    if (!o.snap && this.myId === this.hostId) this.lead(1); else if (o.lead) this.takeOver();
    else if (!o.snap) this.client.epoch = 1;
  }
  get isHost() { return !!this.host; }
  /** Ali ura teče? */
  get running() { const s = this.state; return !s.pavza && !s.odsoten && !s.stoji; }
  /** Napis, kadar partija stoji brez pavze ali odhoda: '' ali besedilo; stuck = že dovolj dolgo, da se sme končati brez zmagovalca. */
  get waiting() { if (this.st.over || this.state.pavza || this.state.odsoten) return ''; return this.quiet > WAIT || this.state.stoji ? 'Čakam na povezavo …' : ''; }
  get quiet() { return this.host ? 0 : this.now() - this.lastAt; }
  get stuck() { return !!this.waiting && this.now() - (this.host || this.state.stoji ? this.stallAt || this.now() : this.lastAt) > GIVE_UP; }
  /** Delež do naslednjega koraka za gladek izris. */
  get part() { return this.st.over ? 1 : Math.min(1, this.acc / T); }

  send(t, p = {}) { this.room.send('lw:' + t, { ...p, g: this.meta.id }); }
  listen() {
    const on = (t, f) => this.offs.push(this.room.on('lw:' + t, (p, from) => { if (p?.g === this.meta.id && !this.stopped) f(p, from, this.seats.indexOf(from)); }));
    const lead = (t, f) => on(t, (p, from, side) => { if (this.host) f(p, side, from); });
    lead('c', (p, side) => { if (side >= 0) this.take(side, p); });
    on('f', (p, from) => { if (from !== this.myId && this.leader(p.e, from) && this.client.receive(p) === 'ok') this.lastAt = this.now(); });
    on('need', (p, from) => {
      if (!this.host || from === this.myId) return;
      const again = p.a && this.host.resend(p.a);
      if (again) this.send('f', again); else this.sendSnap(from);
    });
    on('snap', (p, from) => {
      if (from === this.myId || (p.to && p.to !== this.myId) || p.e < this.client.epoch || (p.e === this.client.epoch && from !== this.hostId) || (p.e === this.client.epoch && (!p.to || p.s < this.st.t))) return;
      this.host = null; this.hostId = from; this.lastAt = this.now(); this.asked = -1e9; this.load(p);
    });
    on('stanje', (p, from) => {
      if (from === this.myId || !this.leader(p.e, from)) return;
      this.lastAt = this.now(); const { pavza, prosi, pavz, cez, odsoten, stoji } = p;
      if (stoji && !this.state.stoji) this.stallAt = this.now();
      Object.assign(this.state, { pavza: !!pavza, prosi, pavz, cez, odsoten, stoji: !!stoji });
      if (p.t > this.client.known) this.need(this.client.known + 1);
    });
    lead('ping', (p, side, from) => {
      if (side >= 0) { this.seen[side] = this.now(); this.hid[side] = !!p.h; if (p.p >= 0 && p.p < 5000) this.pings[side] = p.p; this.host.delay = this.client.delay = delayFor(Math.max(...this.pings.filter((_, i) => i !== this.side))); }
      this.send('pong', { t: p.t, to: from });
    });
    on('pong', (p) => { if (p.to === this.myId && !this.host) this.ping = Math.round(0.6 * this.ping + 0.4 * Math.max(0, this.now() - p.t)); });
    lead('pz', (_, side) => { const s = this.state; if (side < 0 || s.pavza || s.prosi >= 0 || s.pavz >= PAUSES || this.st.over) return; s.prosi = side; this.askAt = this.now(); this.tell(); });
    lead('pzo', (p, side) => { const s = this.state; if (side < 0 || s.prosi !== 1 - side) return; s.prosi = -1; if (p.da) { s.pavza = true; s.pavz++; this.resumeAt = 0; } this.tell(); });
    lead('pzn', (_, side) => { if (side < 0 || !this.state.pavza || this.resumeAt) return; this.resumeAt = this.now() + RESUME; this.tell(); });
    // Konec brez zmagovalca: od hosta vedno, od gosta le, če je host tudi sam opazil prekinitev.
    on('stop', (_, from, side) => { if (from === this.myId || this.st.over) return; if (from === this.hostId || (this.host && side >= 0 && this.now() - this.seen[side] > STALL)) this.stop(false); });
    on('emo', (p, from) => { const t = this.now(); if (!Number.isInteger(p.e) || !EMOTI[p.e] || t - (this.emos.get(from) ?? -1e9) < EMO * 0.8) return; this.emos.set(from, t); this.o.onEmo?.(from, EMOTI[p.e]); });
    this.offs.push(this.room.on('hostChanged', ({ hostId }) => { if (hostId === this.myId && !this.host) this.takeOver(); }));
    this.offs.push(this.room.onPlayers((l) => this.presence(l)));
  }
  /** Ali paket te epohe prihaja od veljavnega hosta? Ob novejši epohi si naloži posnetek novega hosta. */
  leader(e, from) {
    const mine = this.client.epoch;
    if (e > mine || (e === mine && this.host && from < this.myId)) { this.host = null; this.hostId = from; this.need(); return false; }
    return e === mine && !this.host && from === this.hostId;
  }

  /* ---------- host ---------- */
  lead(epoch) {
    this.client.epoch = epoch; this.hostId = this.myId; this.client.known = this.st.t;
    this.host = new Host({ from: this.st.t, epoch, seen: this.client.recent, delay: this.client.delay });
    this.seen = this.seen.map(() => this.now()); this.state.stoji = false; this.acc = 0; this.resumeAt = this.state.pavza && this.state.cez ? this.now() + this.state.cez : 0; this.away = [0, 0];
    this.presence(this.room.players);
  }
  /** Prevzem: najprej izvede vse prejete potrjene korake, nato v novi epohi vsem pošlje posnetek in znova vloži svoje nepotrjene ukaze. */
  takeOver() {
    this.client.advance(this.st, Infinity, this.o.before, this.o.after);
    this.client.frames.clear(); this.lead(this.client.epoch + 1);
    for (const p of this.client.pending) this.host.push(this.side, p);
    this.sendSnap(); this.tell(); this.end();
  }
  /** Posnetek pošlje host; kadar se vrača host brez stanja, mu ga da kdor koli (rez). */
  sendSnap(to) { this.send('snap', { ...this.client.snapshot(this.st), meta: this.meta, seats: this.seats, state: this.state, ...(to && { to }), ...(!this.host && { rez: true }) }); }
  take(side, p) {
    if (this.st.over || !this.host.push(side, p.c?.t === 'predaj' ? { ...p, s: 0 } : p)) return;
    if (p.c.t === 'predaj') this.force = true;                       // predaja velja tudi, kadar partija stoji
  }
  presence(players) {
    if (!this.host) return;
    const here = new Set(players.map((p) => p.id)), t = this.now(); let change = false;
    this.seats.forEach((id, i) => { const gone = !here.has(id); if (gone !== !!this.away[i]) { this.away[i] = gone ? t : 0; if (!gone) this.seen[i] = t; change = true; } });
    if (change) { this.absent(); this.tell(); }
  }
  /** Kdo manjka in koliko ms še počakamo; po izteku se zanj odda predaja. */
  absent() {
    const i = this.away[0] && (!this.away[1] || this.away[0] <= this.away[1]) ? 0 : this.away[1] ? 1 : -1, left = i < 0 ? 0 : AWAY - (this.now() - this.away[i]);
    this.state.odsoten = i < 0 || this.st.over ? null : [i, Math.max(0, left)];
    if (i >= 0 && left <= 0 && !this.st.over) this.take(i, { n: 0, c: { t: 'predaj' } });
  }
  tell() { if (!this.host) return; this.told = this.now(); const s = this.state; this.send('stanje', { ...s, cez: this.resumeAt ? Math.max(0, this.resumeAt - this.now()) : 0, e: this.client.epoch, t: this.st.t }); }
  watch(t) {
    const s = this.state, idle = !this.running;
    if (this.away[0] || this.away[1]) this.absent();
    if (s.prosi >= 0 && t - this.askAt > ASK) { s.prosi = -1; this.tell(); }
    if (this.resumeAt) { s.cez = Math.max(0, this.resumeAt - t); if (!s.cez) { s.pavza = false; this.resumeAt = 0; this.tell(); } }
    const lost = !this.st.over && !s.pavza && !s.odsoten && [0, 1].some((i) => i !== this.side && !this.away[i] && !this.hid[i] && t - this.seen[i] > STALL);      // prisoten, a se ne oglaša
    if (lost !== s.stoji) { s.stoji = lost; this.stallAt = t; this.tell(); }
    if ((idle || this.st.over || s.prosi >= 0) && t - this.told > 1000) this.tell();
  }

  /* ---------- igralec ---------- */
  /** Ukaz igralca; vrne false, če ura ne teče ali gleda. */
  cmd(c) {
    if (this.side < 0 || this.st.over || this.stopped || (!this.running && c.t !== 'predaj')) return false;
    const { side, ...own } = c, p = this.client.local(own, this.st.t);
    if (!clean(own, this.side)) { this.client.pending.pop(); return false; }
    p.sent = this.now(); if (this.host) this.take(this.side, p); else this.send('c', p);
    return true;
  }
  surrender() { return this.cmd({ t: 'predaj' }); }
  askPause() { this.send('pz'); }
  answerPause(da) { this.send('pzo', { da: !!da }); }
  resume() { this.send('pzn'); }
  emote(n) { const t = this.now(); if (t - (this.emoAt ?? -1e9) < EMO) return false; this.emoAt = t; this.send('emo', { e: n }); return true; }
  need(a = 0) { const t = this.now(); if (t - this.asked < (a ? 300 : 1200)) return; this.asked = t; this.send('need', a ? { a } : {}); }
  load(p) {
    this.st = this.client.load(p); if (p.state) Object.assign(this.state, p.state); if (p.meta) this.meta = p.meta; this.acc = 0;
    for (const q of this.client.pending) { q.sent = this.now(); this.send('c', q); }
    this.o.onLoad?.(this.st); this.end();
  }

  /** Kliči ob vsaki sličici in iz časovnika (skrit zavihek); čas meri sam. */
  tick() {
    if (this.stopped) return;
    const t = this.now(), dt = Math.min(2000, t - this.last), st = this.st; this.last = t;
    if (this.host) {
      this.watch(t);
      if (!st.over && (this.running || this.force)) {
        this.acc = this.force ? T : this.acc + dt;
        while (this.acc >= T && !st.over) {
          this.acc -= T; const cmds = this.host.seal();
          this.client.frames.set(this.host.sealed, cmds); this.client.known = this.host.sealed;
          this.client.advance(st, 1, this.o.before, this.o.after); this.host.after(st);
          if (st.t % SEND_EVERY === 0 || st.over) this.send('f', this.host.flush());
        }
        if (this.force) { this.force = false; this.acc = 0; }
        if (st.over) this.tell();
      }
    } else {
      const lag = this.client.known - st.t, quiet = t - this.lastAt; this.acc += dt;
      let n = Math.floor(this.acc / T); if (lag > 8) n = Math.max(n, lag - 3); n = Math.min(n, lag, CATCH_UP);
      this.acc = Math.max(0, Math.min(T, this.acc - n * T)); if (n > 0) this.client.advance(st, n, this.o.before, this.o.after);
      const gap = this.client.gap(); if (gap) this.need(gap);
      if (this.client.bad) { console.warn(`Lane wars: razhajanje pri koraku ${this.client.bad}, zahtevam posnetek`); this.asked = -1e9; this.client.bad = 0; this.need(); }
      if (quiet > 3000 && !st.over) this.need();
      if (quiet > STALL && this.room.isHost) this.takeOver();                       // soba šteje mene za hosta, vodi pa nihče
      if (t - this.pinged > 1000) { this.pinged = t; this.send('ping', { t, p: this.ping, h: !!this.o.hidden?.() }); }
      if (t - this.resent > 500) { this.resent = t; for (const p of this.client.pending) if (t - (p.sent ?? 0) > 900) { p.sent = t; this.send('c', p); } }      // izgubljen ukaz; dvojnika host zavrže
    }
    this.end();
  }
  end() { if (this.st.over && !this.ended) { this.ended = true; this.o.onEnd?.(this.st); } }
  /** Konec brez zmagovalca (povezava je predolgo stala). */
  stop(tell = true) { if (this.stopped || this.st.over) return; if (tell) this.send('stop'); this.stopped = true; this.o.onStop?.(); }
  destroy() { this.stopped = true; this.offs.forEach((f) => f()); this.offs = []; }
}
