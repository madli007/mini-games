/* =====================================================================
   ALU OBRAMBA — replay.js: posnetek ukazov kot dokaz zmage (čista logika, testi).
   Simulacija je deterministična: isti nivo + isti ukazi = isti konec. Dokaz { v, n, h, log }:
     n   koliko klicev step() je trajala igra (tudi izbira strojev je klic)
     h   hashState ob koncu
     log ukazi: »razmik:Črka+podatki« ločeni s ; (številke v osnovi 36): I izberi · P postavi · O odstrani · G poberi
   ===================================================================== */
import { UNITS } from './units.js';
import { HZ } from './balance.js';
import { step, hashState } from './sim.js';
import { resultOf } from './score.js';
import { playState, LIMITS } from './custom.js';

export const MAX_LOG = 40000;
const n36 = n => Math.max(0, n | 0).toString(36), int = s => (/^[0-9a-z]{1,7}$/.test(s) ? parseInt(s, 36) : NaN);
const PUT = {
  izberi: c => 'I' + c.u.filter(u => UNITS[u]).join('.'), postavi: c => (UNITS[c.u] ? `P${c.u}.${n36(c.r)}.${n36(c.c)}` : ''),
  odstrani: c => `O${n36(c.r)}.${n36(c.c)}`, poberi: c => 'G' + (c.ids || [c.id]).map(n36).join('.'),
};
const GET = {
  I: a => ({ t: 'izberi', u: a }), P: a => ({ t: 'postavi', u: a[0], r: int(a[1] || ''), c: int(a[2] || '') }),
  O: a => ({ t: 'odstrani', r: int(a[0]), c: int(a[1] || '') }), G: a => ({ t: 'poberi', ids: a.map(int) }),
};

/** Snemalnik ene igre: play(st, ukazi) je step z zapisom. */
export class Recorder {
  constructor() { this.n = 0; this.log = []; }
  play(st, cmds) { if (cmds?.length) this.log.push([this.n, cmds]); this.n++; step(st, cmds); }
  proof(st) { return { v: 1, n: this.n, h: hashState(st), log: encodeLog(this.log) }; }
}
export function encodeLog(log) {
  const out = [];
  let last = 0;
  for (const [n, cmds] of log) for (const c of cmds) { const s = PUT[c.t]?.(c); if (s) { out.push(`${n36(n - last)}:${s}`); last = n; } }
  return out.join(';');
}
/** → Map(klic → ukazi) ali null, če zapis ni veljaven. */
export function decodeLog(s) {
  if (typeof s !== 'string' || s.length > MAX_LOG) return null;
  const m = new Map();
  let at = 0;
  if (s) for (const tok of s.split(';')) {
    const q = /^([0-9a-z]{1,5}):([IPOG])([a-z0-9.]*)$/.exec(tok);
    if (!q) return null;
    at += parseInt(q[1], 36);
    if (!m.has(at)) m.set(at, []);
    m.get(at).push(GET[q[2]](q[3].split('.')));
  }
  return m;
}

/** Ali je zapis dokaza sploh prave oblike (tuj JSON)? */
export const isProof = p => !!p && typeof p === 'object' && p.v === 1 && Number.isInteger(p.n) && p.n > 0 && p.n <= LIMITS.steps && /^[0-9a-f]{8}$/.test(p.h || '') && typeof p.log === 'string' && p.log.length <= MAX_LOG;

/**
 * Odigra posnetek od začetka in preveri, da res pripelje do zmage.
 * @returns {{ok:boolean, why?:'oblika'|'ni-zmage'|'drugacen-konec', stars?:number, score?:number, sec?:number}}
 */
export function verifyProof(D, p) {
  const log = isProof(p) ? decodeLog(p.log) : null;
  if (!log) return { ok: false, why: 'oblika' };
  const st = playState(D);
  let i = 0;
  while (i < p.n && !st.over) step(st, log.get(i++));
  if (!st.over?.won) return { ok: false, why: 'ni-zmage' };
  if (i !== p.n || hashState(st) !== p.h) return { ok: false, why: 'drugacen-konec' };
  const r = resultOf(st);
  return { ok: true, stars: r.stars, score: r.score, sec: Math.round(st.step / HZ) };
}
