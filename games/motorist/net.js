/* =====================================================================
   MOTORIST — net.js: protokol dirke v živo (čista logika, brez DOM-a; testi: tests/motorist6.js).
   • položaj za ghost: isti kanali kot ghost.js (x, y, kot šasije, nagib, vzmet zadaj/spredaj, kot kolesa, padec),
     vzorčenje 20/s, kvantizirano v Int16 (16 B na vzorec) + base64; več vzorcev v enem sporočilu, ko je igralcev veliko
   • LiveGhost: interpolacija tujega motorja z zamikom ~120 ms (skok ob vrnitvi na kontrolno točko brez drsenja)
   • ClockSync: ura sobe iz ping/pong (najmanjši RTT izmed zadnjih 8)
   Protokol je opisan v games/motorist/README.md (»Dirka v živo«).
   ===================================================================== */

export const NET = {
  RATE: 20,          // vzorcev na sekundo
  DELAY: 0.12,       // zamik interpolacije (s)
  EXTRA: 0.25,       // ekstrapolacija za zadnjim vzorcem največ (s)
  JUMP: 2.5,         // večji premik med vzorcema = vrnitev na točko (brez interpolacije)
  STALE: 4,          // brez vzorcev dlje kot 4 s → ghost je »zamrznjen« (prosojnejši)
  STATE_MS: 1000,    // host pošlje stanje dirke vsaj vsako sekundo
  PER: 8,            // Int16 na vzorec
};

/** Vzorcev v enem sporočilu glede na število igralcev: 1–3 → 20 sporočil/s, 4–6 → 10/s, 7–10 → ~7/s (Supabase: skupaj ≤ ~75/s). */
export const batchFor = n => (n <= 3 ? 1 : n <= 6 ? 2 : 3);

/* ------------------------------------------------------------ base64 (brskalnik in Node) */

function toB64(u8) { let s = ''; for (let i = 0; i < u8.length; i++) s += String.fromCharCode(u8[i]); return btoa(s); }
function fromB64(str) { const s = atob(str), u8 = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u8[i] = s.charCodeAt(i); return u8; }

const c16 = v => Math.max(-32768, Math.min(32767, Math.round(v)));
const wrap = a => Math.atan2(Math.sin(a || 0), Math.cos(a || 0));

/**
 * Vzorec iz stanja vožnje (run iz physics.js). Brez DOM-a, a potrebuje Planck telesa.
 * @returns {{x,y,a,lean,rear,front,wa,crashed}}
 */
export function sampleRun(run) {
  const k = run.W.bike, p = k.chassis.getPosition();
  return { x: p.x, y: p.y, a: k.chassis.getAngle(), lean: k.lean, rear: k.rear.comp, front: k.front.comp, wa: k.rear.body.getAngle(), crashed: !!run.crashed };
}

/**
 * Zakodiraj vzorce. x, y: 1/32 m (±1024 m) · koti: 1/5000 rad · nagib, vzmeti: 1/10000.
 * @param {number} t0 čas prvega vzorca (s vožnje) @param {Object[]} samples zaporedni vzorci (1/RATE s narazen)
 * @returns {{t:number, d:string}}
 */
export function encodePos(t0, samples) {
  const a = new Int16Array(samples.length * NET.PER);
  samples.forEach((s, i) => {
    const o = i * NET.PER;
    a[o] = c16(s.x * 32); a[o + 1] = c16(s.y * 32); a[o + 2] = c16(wrap(s.a) * 5000); a[o + 3] = c16((s.lean || 0) * 10000);
    a[o + 4] = c16((s.rear || 0) * 10000); a[o + 5] = c16((s.front || 0) * 10000); a[o + 6] = c16(wrap(s.wa) * 5000); a[o + 7] = s.crashed ? 1 : 0;
  });
  return { t: Math.round(t0 * 1000), d: toB64(new Uint8Array(a.buffer)) };
}

/** Odkodiraj (obratno od encodePos). Pokvarjeni podatki → []. */
export function decodePos(o) {
  try {
    if (!o || typeof o.d !== 'string' || o.d.length > 2000 || !Number.isFinite(o.t)) return [];
    const u8 = fromB64(o.d), a = new Int16Array(u8.buffer, 0, u8.length >> 1), out = [];
    for (let i = 0; i + NET.PER <= a.length; i += NET.PER) {
      out.push({ t: o.t / 1000 + out.length / NET.RATE, x: a[i] / 32, y: a[i + 1] / 32, a: a[i + 2] / 5000, lean: a[i + 3] / 10000, rear: a[i + 4] / 10000, front: a[i + 5] / 10000, wa: a[i + 6] / 5000, crashed: !!(a[i + 7] & 1) });
    }
    return out;
  } catch { return []; }
}

/** Velikost sporočila v bajtih (JSON). */
export const msgSize = o => new TextEncoder().encode(JSON.stringify(o)).length;

/** Pošiljatelj: zbira vzorce (20/s po času vožnje) in vrne sporočilo, ko jih je dovolj. */
export class PosSender {
  constructor() { this.buf = []; this.t0 = 0; this.next = 0; }
  reset(t = 0) { this.buf = []; this.next = t; }
  /** @returns {{t,d}|null} */
  push(t, sample, batch) {
    if (t + 1e-9 < this.next) return null;
    this.next = Math.max(this.next + 1 / NET.RATE, t);   // po vrnitvi naprej brez dohitevanja
    if (!this.buf.length) this.t0 = t;
    this.buf.push(sample);
    if (this.buf.length < batch) return null;
    const m = encodePos(this.t0, this.buf);
    this.buf = [];
    return m;
  }
}

/* ------------------------------------------------------------ interpolacija tujega motorja */

const lerp = (a, b, f) => a + (b - a) * f;
const lerpA = (a, b, f) => a + wrap(b - a) * f;

export class LiveGhost {
  constructor(max = 80) { this.buf = []; this.max = max; this.recv = 0; }
  /** Dodaj vzorce (urejene po času). Precej starejši vzorci kot prvi = nova vožnja (ponovna povezava). */
  push(list, now = 0) {
    for (const s of list) {
      const b = this.buf, last = b[b.length - 1];
      if (last && s.t <= last.t) { if (s.t < b[0].t - 1) this.buf = [s]; continue; }
      b.push(s);
      if (b.length > this.max) b.shift();
    }
    if (list.length) this.recv = now;
  }
  clear() { this.buf = []; }
  get last() { return this.buf[this.buf.length - 1] || null; }
  /** Stanje ob času t (s vožnje): interpolacija; za zadnjim vzorcem ekstrapolacija do EXTRA. */
  sample(t) {
    const b = this.buf;
    if (!b.length) return null;
    if (t <= b[0].t) return { ...b[0] };
    const L = b[b.length - 1];
    if (t >= L.t) {
      const P = b[b.length - 2], dt = Math.min(NET.EXTRA, t - L.t);
      if (!P || L.crashed || Math.hypot(L.x - P.x, L.y - P.y) > NET.JUMP) return { ...L };
      const k = dt / Math.max(1e-6, L.t - P.t);
      return { ...L, x: L.x + (L.x - P.x) * k, y: L.y + (L.y - P.y) * k };
    }
    let i = b.length - 1;
    while (i > 0 && b[i - 1].t > t) i--;
    const A = b[i - 1], B = b[i], f = (t - A.t) / Math.max(1e-6, B.t - A.t);
    if (Math.hypot(B.x - A.x, B.y - A.y) > NET.JUMP || A.crashed !== B.crashed) return { ...(f < 0.5 ? A : B) };
    return { ...B, x: lerp(A.x, B.x, f), y: lerp(A.y, B.y, f), a: lerpA(A.a, B.a, f), lean: lerp(A.lean, B.lean, f), rear: lerp(A.rear, B.rear, f), front: lerp(A.front, B.front, f), wa: lerpA(A.wa, B.wa, f) };
  }
}

/* ------------------------------------------------------------ ura sobe */

/** Ocena »ure sobe« (ura prvega hosta). Host je izvor: offset 0. Nov host obdrži svojo oceno. */
export class ClockSync {
  constructor() { this.samples = []; this.offset = null; }
  /** Izvor ure (prvi host). */
  origin() { this.samples = []; this.offset = 0; }
  /** @param {number} sent lokalni čas pošiljanja ping @param {number} host ura sobe ob odgovoru @param {number} recv lokalni čas prejema */
  add(sent, host, recv) {
    const rtt = recv - sent;
    if (!(rtt >= 0) || rtt > 5000) return;
    this.samples.push({ rtt, off: host + rtt / 2 - recv });
    if (this.samples.length > 8) this.samples.shift();
    this.offset = this.samples.reduce((m, s) => (s.rtt < m.rtt ? s : m)).off;
  }
  get ready() { return this.offset != null; }
  now(local) { return local + (this.offset || 0); }
}
