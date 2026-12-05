/* =====================================================================
   LETALSKA PATRULJA — co-op protokol (čista logika, brez DOM-a in sob; uporablja ga coop.js, testi v tests/patrulja.js).

   HOST-AUTHORITATIVE: host poganja sim.js z dvema igralcema. Gost pošilja maske vnosov paketno
   (vsake INPUT_BATCH sličic, z zaporedno številko), host jih porablja po eno na korak (InputQueue).
   Host pošilja vsem:
     · 'pt:snap'  vsake SNAP_EVERY sličic (15 Hz) — zmanjšano, kvantizirano stanje za izris (snapOf), z `ack`
                  (zadnja porabljena gostova maska) za napoved gostovega letala;
     · 'pt:full'  vsake FULL_EVERY sličic (2 Hz) in na zahtevo — CELOTNO stanje simulacije (packState: brez neaktivnih
                  elementov bazenov), z RNG in položajem v časovnici, zato ga lahko ob prenosu hosta prevzame gost
                  (izgubi se največ ~0,5 s igre) in z njim se ob osvežitvi znova poveže gost.
   Gost izriše »pogled« (view): zadnje celotno stanje, prepisano s posnetki; sovražnike in krogle interpolira med
   zadnjima posnetkoma (po indeksu v bazenu), svoje letalo pa napoveduje lokalno (Predictor) in ga gladko popravlja.
   Zadetke gosta preverja host po svojem stanju, z rahlo manjšim hitboxom gosta (COOP.guestHit v balance.js).
   ===================================================================== */
import { POOL_MAKERS, moveXY, simInit } from './sim.js';
import { TYPES, TYPE_ID } from './enemies.js';

export const SNAP_EVERY = 4;      // 60 / 4 = 15 Hz
export const FULL_EVERY = 30;     // 2 Hz
export const INPUT_BATCH = 3;     // gost pošlje maske vsake 3 sličice
export const MAX_QUEUE = 6;       // več čakajočih mask → host preskoči (manj zakasnitve)

const POOLS = Object.keys(POOL_MAKERS);

/* ------------------------------------------------------------ celotno stanje (prenos hosta, ponovna povezava) */
/** Celotno stanje brez dogodkov in brez neaktivnih elementov bazenov → navaden JSON objekt. */
export function packState(s) {
  const o = {};
  for (const k of Object.keys(s)) {
    if (k === 'events') continue;
    if (POOLS.includes(k)) {
      const a = s[k], on = [];
      for (let i = 0; i < a.length; i++) if (a[i].on) on.push([i, a[i]]);
      o[k] = { n: a.length, on };
    } else o[k] = s[k];
  }
  return JSON.parse(JSON.stringify(o));
}
/** Obratno od packState: polni bazeni, prazni dogodki → stanje, s katerim simStep nadaljuje enako. */
export function unpackState(p) {
  const s = {};
  for (const k of Object.keys(p)) {
    if (POOLS.includes(k)) {
      const mk = POOL_MAKERS[k], a = Array.from({ length: p[k].n }, mk);
      for (const [i, obj] of p[k].on) a[i] = { ...mk(), ...obj };
      s[k] = a;
    } else s[k] = JSON.parse(JSON.stringify(p[k]));
  }
  s.events = [];
  return s;
}

/* ------------------------------------------------------------ posnetek za izris (15 Hz) */
const q = v => Math.round(v * 2) / 2;
const flags = p => (p.alive ? 1 : 0) | (p.out ? 2 : 0) | (p.away ? 4 : 0) | (p.dbl ? 8 : 0) | (p.wingL ? 16 : 0) | (p.wingR ? 32 : 0) | (p.fan ? 64 : 0);

/** Zmanjšano stanje (vse, kar potrebuje izris), kvantizirano na pol piksla. ack = zadnja porabljena gostova maska. */
export function snapOf(s, ack = 0) {
  const en = [], eb = [], sh = [], fx = [];
  s.en.forEach((e, i) => {
    if (!e.on) return;
    const marked = e.grp >= 0 && s.groups[e.grp]?.marked ? 1 : 0;
    en.push(i, TYPE_ID[e.type], q(e.x), q(e.y), e.hitT | (marked << 4), e.link, e.type === 'reflektor' ? Math.round(e.ang * 100) : 0, e.type === 'reflektor' ? e.turn : 0);
  });
  s.eb.forEach((b, i) => { if (b.on) eb.push(i, q(b.x), q(b.y)); });
  s.shots.forEach(b => { if (b.on) sh.push(q(b.x), q(b.y)); });
  s.fx.forEach(f => { if (f.on) fx.push(q(f.x), q(f.y), f.t, f.big ? 1 : 0); });
  const o = {
    f: s.frame, ph: s.phase, pt: s.pt, lt: s.lt, li: s.li, rd: s.round, sc: s.score, ov: s.over ? 1 : 0, wn: s.won ? 1 : 0, ack,
    ps: s.ps.map(p => [q(p.x), q(p.y), flags(p), p.inv, p.loop, p.lives, p.loops, p.score, p.deadT]),
    en, eb, sh, fx,
    bd: s.badge.on ? [q(s.badge.x), q(s.badge.y), s.badge.kind] : 0,
    rc: s.rescue.on ? [q(s.rescue.x), q(s.rescue.y)] : 0,
    wr: s.warns, wl: s.wall, wd: Math.round(s.wind * 1000) / 1000, bl: s.bolts,
    bo: s.boss, lv: [s.lv.kills, s.lv.total, s.lv.hits],
  };
  if (s.phase === 'landing' || s.phase === 'ending' || s.over) { o.bn = s.bonuses; o.lg = s.log; o.run = s.run; }
  return o;
}

/**
 * Prepiše pogled (view = razpakirano celotno stanje) s posnetkom b; sovražnike in krogle interpolira od a do b (alpha 0–1).
 * Ko se zamenja nivo (li/rd), naj klicatelj najprej uporabi novo celotno stanje (levels, groups …).
 */
export function applySnap(view, a, b, alpha = 1) {
  const k = Math.max(0, Math.min(1, alpha));
  const lerp = (x0, x1) => x0 + (x1 - x0) * k;
  view.frame = b.f; view.phase = b.ph; view.pt = b.pt; view.lt = b.lt; view.li = b.li; view.round = b.rd; view.score = b.sc;
  view.over = !!b.ov; view.won = !!b.wn;
  b.ps.forEach((r, i) => {
    const p = view.ps[i]; if (!p) return;
    const ra = a?.ps?.[i] || r;
    p.x = lerp(ra[0], r[0]); p.y = lerp(ra[1], r[1]);
    const fl = r[2];
    p.alive = !!(fl & 1); p.out = !!(fl & 2); p.away = !!(fl & 4); p.dbl = !!(fl & 8); p.wingL = !!(fl & 16); p.wingR = !!(fl & 32); p.fan = !!(fl & 64);
    p.inv = r[3]; p.loop = r[4]; p.lives = r[5]; p.loops = r[6]; p.score = r[7]; p.deadT = r[8];
  });
  // sovražniki: indeks v bazenu je stalen → interpolacija med posnetkoma
  const prevE = new Map();
  if (a) for (let j = 0; j < a.en.length; j += 8) prevE.set(a.en[j], j);
  for (const e of view.en) e.on = false;
  for (let j = 0; j < b.en.length; j += 8) {
    const i = b.en[j], e = view.en[i]; if (!e) continue;
    const type = TYPES[b.en[j + 1]];
    let x = b.en[j + 2], y = b.en[j + 3];
    const pj = prevE.get(i);
    if (pj != null && a.en[pj + 1] === b.en[j + 1] && Math.abs(a.en[pj + 2] - x) < 30 && Math.abs(a.en[pj + 3] - y) < 30) { x = lerp(a.en[pj + 2], x); y = lerp(a.en[pj + 3], y); }
    e.on = true; e.type = type; e.x = x; e.y = y; e.hitT = b.en[j + 4] & 15; e.link = b.en[j + 5]; e.ang = b.en[j + 6] / 100; e.turn = b.en[j + 7];
    e.grp = (b.en[j + 4] >> 4) & 1 ? -2 : -1;   // -2 = označena formacija (samo za izris)
  }
  const prevB = new Map();
  if (a) for (let j = 0; j < a.eb.length; j += 3) prevB.set(a.eb[j], j);
  for (const o of view.eb) o.on = false;
  for (let j = 0; j < b.eb.length; j += 3) {
    const i = b.eb[j], o = view.eb[i]; if (!o) continue;
    let x = b.eb[j + 1], y = b.eb[j + 2];
    const pj = prevB.get(i);
    if (pj != null && Math.abs(a.eb[pj + 1] - x) < 12 && Math.abs(a.eb[pj + 2] - y) < 12) { x = lerp(a.eb[pj + 1], x); y = lerp(a.eb[pj + 2], y); }
    o.on = true; o.x = x; o.y = y;
  }
  view.shots.forEach(o => { o.on = false; });
  for (let j = 0, n = 0; j < b.sh.length && n < view.shots.length; j += 2, n++) Object.assign(view.shots[n], { on: true, x: b.sh[j], y: b.sh[j + 1] });
  view.fx.forEach(o => { o.on = false; });
  for (let j = 0, n = 0; j < b.fx.length && n < view.fx.length; j += 4, n++) Object.assign(view.fx[n], { on: true, x: b.fx[j], y: b.fx[j + 1], t: b.fx[j + 2], big: !!b.fx[j + 3] });
  view.badge.on = !!b.bd; if (b.bd) { view.badge.x = b.bd[0]; view.badge.y = b.bd[1]; view.badge.kind = b.bd[2]; }
  view.rescue.on = !!b.rc; if (b.rc) { view.rescue.x = b.rc[0]; view.rescue.y = b.rc[1]; }
  view.warns = b.wr; view.wall = b.wl; view.wind = b.wd; view.bolts = b.bl;
  if (b.bo && a?.bo && a.bo.id === b.bo.id) view.boss = { ...b.bo, x: lerp(a.bo.x, b.bo.x), y: lerp(a.bo.y, b.bo.y) };
  else view.boss = b.bo;
  if (view.lv) { view.lv.kills = b.lv[0]; view.lv.total = b.lv[1]; view.lv.hits = b.lv[2]; }
  if (b.bn) { view.bonuses = b.bn; view.bonus = b.bn[0]; }
  if (b.lg) view.log = b.lg;
  if (b.run) view.run = b.run;
  return view;
}

/** Pogled za gosta, preden pride prvo celotno stanje (prazen nivo). */
export const emptyView = o => simInit({ ...o, players: 2 });

/* ------------------------------------------------------------ vnosi gosta */
/** Gost: zbira maske in jih pošilja paketno ({ s: zaporedna št. prve, m: [maske] }). */
export function inputBatcher(send, every = INPUT_BATCH) {
  let seq = 0, buf = [], first = 1;
  return {
    push(m) {
      seq++;
      if (!buf.length) first = seq;
      buf.push(m & 63);
      if (buf.length >= every) this.flush();
      return seq;
    },
    flush() { if (buf.length) { send({ s: first, m: buf }); buf = []; } },
    get seq() { return seq; },
  };
}

/** Host: vrsta gostovih mask; vsak korak porabi eno (ali ponovi zadnjo), preveč čakajočih združi (salto se ne izgubi). */
export class InputQueue {
  constructor() { this.q = []; this.last = 0; this.ack = 0; }
  push(pkt) {
    if (!pkt || !Array.isArray(pkt.m)) return;
    pkt.m.forEach((m, k) => { const seq = pkt.s + k; if (seq > this.ack && !this.q.some(x => x.seq === seq)) this.q.push({ seq, m: m & 63 }); });
    this.q.sort((x, y) => x.seq - y.seq);
  }
  next() {
    while (this.q.length > MAX_QUEUE) { const d = this.q.shift(); this.q[0].m |= d.m & 32; this.ack = d.seq; }
    const it = this.q.shift();
    if (it) { this.last = it.m; this.ack = it.seq; return it.m; }
    return this.last & ~32;   // brez novih vnosov: drži smer in strel, salta ne ponovi
  }
  reset() { this.q = []; this.last = 0; this.ack = 0; }
}

/* ------------------------------------------------------------ napoved gostovega letala */
/**
 * Gost svoje letalo premika takoj (iste hitrosti kot sim), ob posnetku pa od hostovega položaja ponovi še
 * nepotrjene maske (seq > ack) in prikaz gladko približa popravljenemu položaju.
 */
export class Predictor {
  constructor() { this.hist = []; this.pos = null; this.disp = null; }
  local(seq, m, view, me) {
    this.hist.push({ seq, m });
    if (this.hist.length > 120) this.hist.shift();
    const p = view.ps[me];
    if (!this.pos) this.pos = { x: p.x, y: p.y };
    if (p.alive && (view.phase === 'play' || view.phase === 'boss')) moveXY(this.pos, m, view.wind || 0);
  }
  /** Posnetek: hostov položaj mojega letala + ack. */
  correct(snap, me, view) {
    const r = snap.ps[me]; if (!r) return;
    this.hist = this.hist.filter(h => h.seq > snap.ack);
    const pos = { x: r[0], y: r[1] };
    const alive = !!(r[2] & 1);
    if (alive && (snap.ph === 'play' || snap.ph === 'boss')) for (const h of this.hist) moveXY(pos, h.m, snap.wd || 0);
    if (!this.pos || !alive || snap.ph !== 'play' && snap.ph !== 'boss' || Math.hypot(pos.x - this.pos.x, pos.y - this.pos.y) > 24) this.pos = pos;
    else { this.pos.x += (pos.x - this.pos.x) * 0.35; this.pos.y += (pos.y - this.pos.y) * 0.35; }
    void view;
  }
  /** Prikazan položaj (gladko sledi napovedi). */
  display() {
    if (!this.pos) return null;
    if (!this.disp) this.disp = { ...this.pos };
    const dx = this.pos.x - this.disp.x, dy = this.pos.y - this.disp.y;
    if (Math.hypot(dx, dy) > 16) this.disp = { ...this.pos };
    else { this.disp.x += dx * 0.5; this.disp.y += dy * 0.5; }
    return this.disp;
  }
}

/** Velikost sporočila v bajtih (JSON) — za meritve v testih in v ?debug=1. */
export const sizeOf = o => JSON.stringify(o).length;
