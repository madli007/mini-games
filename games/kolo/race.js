/* =====================================================================
   KAMNITO KOLO — dirka z ghosti v živo: čista logika (brez DOM in omrežja; testi v tests/kolo.js).
   Vsi vozijo isto progo (scope 'odsek:N' | 'svet:W' | 'dnevna' + seme), vsak v svoji deterministični
   simulaciji (način 'dirka': padec = zadnja kontrolna točka + kazen MODERN.penalty). Drugi so le ghosti:
   vsak igralec ~12-krat na sekundo pošlje 'kl:st' (stanje), na koncu 'kl:fin' (čas, padci).
   Prejemnik stanja interpolira z zamikom ~100 ms (Interp). Mesta: končani po času, nato po napredku.
   Nemogoč čas (hitreje, kot je sploh mogoče prevoziti progo) → diskvalifikacija (host ga ne upošteva).
   Sporočila:
     'kl:st'  { i, si, sid, x, y, g, a, d, ph, p, t, fl, dn }   i = zaporedna številka, si/sid = odsek,
              x/y v pikslih ×4 (cela števila), g stopnja, a zrak, d sklon, ph faza (0 vožnja, 1 padec, 2 drugo),
              p prevoženi piksli (trak napredka), t čas teka (sličice, s kaznimi), fl padci, dn končal
     'kl:fin' { t, fl, p }                                      končni čas (sličice), padci, napredek
     'kl:res' { rows: [{ id, t, fl, dnf, bad }] }               host objavi končne rezultate
   ===================================================================== */
import { GEARS, SUB, PHASE, MODERN } from './balance.js';
import { raceSections, progressOf } from './sim.js';

export const SEND_EVERY = 5;          // 60 / 5 = 12 Hz
export const INTERP_MS = 100;         // prikaz drugih z zamikom (gladko)
export const STALE_MS = 15000;        // brez novic toliko časa → igralec je odšel
export const PENALTY = MODERN.penalty;

/** Odseki dirke za nastavitve sobe. */
export const raceTrack = st => raceSections(st.scope, st.seed);

/**
 * Najmanjši mogoči čas proge (sličice): vsak odsek na najvišji stopnji brez zaviranja; šef zahteva vsaj
 * toliko, kot traja njegov najkrajši potek (ocena, z rezervo 15 %). Hitrejši rezultat je nemogoč.
 */
export function minFrames(secs) {
  let f = 0;
  for (const s of secs) {
    f += Math.ceil(s.length * SUB / GEARS[4]);
    if (s.boss) f += 240;
  }
  return Math.floor(f * 0.85);
}

/** Ali je končni čas mogoč? */
export const possible = (t, secs) => Number.isInteger(t) && t >= minFrames(secs);

const PH = { ride: 0, boss: 0, fall: 1 };
/** Stanje za pošiljanje. */
export function encodeSt(s, i, done = 0) {
  const k = s.k, pr = progressOf(s);
  return {
    i, si: s.si, sid: s.sec.id, x: Math.round(k.x * 4 / SUB), y: Math.round(k.y * 4 / SUB), g: k.gear, a: k.air ? 1 : 0, d: k.duck ? 1 : 0,
    ph: PH[s.phase] ?? 2, p: Math.round(pr.px), t: s.total, fl: s.falls, dn: done ? 1 : 0,
  };
}

const int = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi;
/** Preveri prejeto stanje (tuj vnos) → stanje ali null. */
export function decodeSt(p) {
  if (!p || typeof p !== 'object') return null;
  if (!int(p.i, 0, 1e9) || !int(p.si, 0, 30) || typeof p.sid !== 'string' || p.sid.length > 32) return null;
  if (!int(p.x, -1e7, 1e8) || !int(p.y, -1e7, 1e7) || !int(p.g, 1, 5) || !int(p.p, 0, 1e7) || !int(p.t, 0, 1e8) || !int(p.fl, 0, 1e5)) return null;
  return { i: p.i, si: p.si, sid: p.sid, x: p.x, y: p.y, g: p.g, a: p.a ? 1 : 0, d: p.d ? 1 : 0, ph: int(p.ph, 0, 2) ? p.ph : 2, p: p.p, t: p.t, fl: p.fl, dn: p.dn ? 1 : 0 };
}
export function decodeFin(p) {
  if (!p || typeof p !== 'object' || !int(p.t, 1, 1e8) || !int(p.fl, 0, 1e5)) return null;
  return { t: p.t, fl: p.fl, p: int(p.p, 0, 1e7) ? p.p : 0 };
}

/** Interpolacija stanja tekmeca: push(stanje, čas prejema ms), at(čas ms) → { x, y, … } ali null. */
export class Interp {
  constructor(delay = INTERP_MS) { this.delay = delay; this.buf = []; }
  push(st, ms) {
    const last = this.buf[this.buf.length - 1];
    if (last && st.i <= last.st.i) return;                      // staro ali podvojeno
    if (last && st.sid !== last.st.sid) this.buf = [];         // nov odsek: brez interpolacije čez mejo
    this.buf.push({ st, ms });
    if (this.buf.length > 8) this.buf.shift();
  }
  at(ms) {
    const b = this.buf;
    if (!b.length) return null;
    const t = ms - this.delay;
    if (t <= b[0].ms) return { ...b[0].st };
    for (let i = 1; i < b.length; i++) {
      if (b[i].ms >= t) {
        const A = b[i - 1], Bq = b[i], u = (t - A.ms) / Math.max(1, Bq.ms - A.ms);
        if (Math.abs(Bq.st.x - A.st.x) > 4 * 400) return { ...Bq.st };   // skok (kontrolna točka): brez drsenja
        return { ...Bq.st, x: A.st.x + (Bq.st.x - A.st.x) * u, y: A.st.y + (Bq.st.y - A.st.y) * u };
      }
    }
    return { ...b[b.length - 1].st };
  }
  get last() { return this.buf[this.buf.length - 1]?.st || null; }
}

/** Interpolirano stanje → oblika k za izris (podenote). */
export const kOf = st => ({ x: Math.round(st.x * SUB / 4), y: Math.round(st.y * SUB / 4), gear: st.g, air: st.a, duck: st.d, sw: -1 });

/**
 * Vrstni red: končani (veljaven čas) po času, nato padcih; nato voznik(i) po napredku; na koncu diskvalificirani in odšli.
 * status: Map id → { p, t, fl, done, bad, gone }.
 */
export function standings(roster, status) {
  const rows = roster.map(id => ({ id, p: 0, t: 0, fl: 0, done: 0, bad: 0, gone: 0, ...(status.get(id) || {}) }));
  const rank = r => (r.bad ? 3 : r.done ? 0 : r.gone ? 2 : 1);
  return rows.sort((a, b) => rank(a) - rank(b) || (rank(a) === 0 ? a.t - b.t || a.fl - b.fl : b.p - a.p) || (a.id < b.id ? -1 : 1))
    .map((r, i) => ({ ...r, place: i + 1 }));
}

/** Zmagovalec (id) ali null: prvi končani z veljavnim časom. */
export function winnerOf(roster, status) {
  const top = standings(roster, status)[0];
  return top && top.done && !top.bad ? top.id : null;
}

/** Končni rezultati, ki jih objavi host: [{ id, t, fl, dnf, bad }] po vrsti. */
export function resultRows(roster, status, secs) {
  return standings(roster, status).map(r => ({ id: r.id, t: r.done ? r.t : 0, fl: r.fl, dnf: r.done ? 0 : 1, bad: r.done && !possible(r.t, secs) ? 1 : r.bad ? 1 : 0, p: r.p }));
}

/** Kontrolna točka za ponovno povezavo (iz lokalno shranjenega napredka). */
export function resumePoint(saved, nsec) {
  if (!saved || !int(saved.si, 0, nsec - 1) || !int(saved.cpx, 0, 1e6) || !int(saved.t, 0, 1e8)) return null;
  return { si: saved.si, cpx: saved.cpx, frames: saved.t, falls: int(saved.fl, 0, 1e5) ? saved.fl : 0 };
}

/** Kontrolna točka teka s (za shranjevanje ob 'cp' in začetku odseka). */
export function checkpointOf(s) {
  const cps = s.sec.checkpoints || [40];
  return { si: s.si, cpx: cps[Math.max(0, Math.min(cps.length - 1, s.cpi))] | 0, t: s.total, fl: s.falls };
}

/** Odštevanje pred začetkom traja PHASE.intro (uvod odseka) — vsi začnejo hkrati po ui.countdown. */
export const INTRO_FRAMES = PHASE.intro;
