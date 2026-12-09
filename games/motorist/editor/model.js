/* =====================================================================
   MOTORIST — editor/model.js: model urejevalnika. Čista logika brez DOM-a (testi: tests/motorist2.js).
   Vse operacije so funkcije (T, …) → nova proga; vhodne ne spremenijo. History hrani razveljavi/uveljavi.
   ===================================================================== */
import { hashString } from '../../../shared/util.js';
import { THEMES, OBJECT_TYPES, SURFACES, ROUTE_IDS, validateTrack, groundY, bounds, partsOf, linePoints } from '../track.js';
import { Builder } from '../builder.js';

export const MAX_LEN = 800, MAX_Y = 100, MAX_CPS = 30;
export const clone = v => JSON.parse(JSON.stringify(v));
export const r2 = v => Math.round(v * 100) / 100;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const num = v => typeof v === 'number' && Number.isFinite(v);

/** Lastnosti objektov za stransko ploščo: [ključ, ime, najmanj, največ, korak, privzeto]. */
export const PROPS = {
  block: [['w', 'Širina', 0.3, 20, 0.1, 3], ['h', 'Višina', 0.1, 6, 0.1, 0.5]],
  ramp: [['w', 'Širina', 0.5, 20, 0.1, 3], ['h', 'Višina', 0.1, 8, 0.1, 0.8], ['dir', 'Smer (1 gor, −1 dol)', -1, 1, 2, 1]],
  crate: [['w', 'Širina', 0.3, 4, 0.1, 0.8], ['h', 'Višina', 0.3, 4, 0.1, 0.6], ['mass', 'Masa (kg)', 5, 400, 5, 25]],
  log: [['r', 'Polmer', 0.1, 1.5, 0.05, 0.3], ['mass', 'Masa (kg)', 5, 600, 5, 130], ['fixed', 'Pritrjen', 'bool', 0, 0, true]],
  seesaw: [['len', 'Dolžina', 2, 14, 0.5, 6], ['max', 'Največji nagib (rad)', 0.05, 0.8, 0.01, 0.3]],
  bridge: [['len', 'Dolžina', 2, 30, 0.5, 8], ['delay', 'Zdrži (s)', 0.1, 5, 0.05, 0.55]],
  barrel: [['r', 'Polmer', 0.2, 1, 0.02, 0.42]],
  lift: [['w', 'Širina', 1, 12, 0.1, 4.7], ['dx', 'Pot vodoravno', -40, 40, 0.5, 0], ['dy', 'Pot navpično', -30, 30, 0.5, 3], ['period', 'Trajanje kroga (s)', 2, 60, 0.5, 9], ['phase', 'Zamik (0–1)', 0, 1, 0.05, 0]],
};
export const NAMES = { block: 'Zaboj', ramp: 'Klančina', crate: 'Lahek zaboj', log: 'Hlod', seesaw: 'Gugalnica', bridge: 'Most', barrel: 'Sod', lift: 'Dvigalo' };
const EXTRA = { block: { angle: [-1.5, 1.5] }, crate: { angle: [-1.5, 1.5] }, seesaw: { tilt: [-0.8, 0.8], mass: [10, 400] }, bridge: { n: [2, 40], mass: [2, 100] }, lift: { h: [0.1, 2] }, barrel: { mass: [5, 200] } };

export function newTrack(name = 'Nova proga') {
  return { id: 'moja', name, theme: 'kamnolom', desc: '', terrain: [{ points: [[-8, 0], [10, 0], [20, 0], [28, 1.2], [36, 0], [60, 0]] }], objects: [], start: { x: 0 }, checkpoints: [{ x: 18 }], finish: { x: 50 } };
}

/* ---------------------------------------------------------------- teren */

const fit = p => [r2(clamp(p[0], -20, MAX_LEN)), r2(clamp(p[1], -MAX_Y, MAX_Y))];
/** Uredi točke po x in odstrani skoraj enake. Navpične stene (enak x) obdržijo vrstni red. */
function tidy(points) {
  const s = points.map(fit).map((p, i) => [p, i]).sort((a, b) => a[0][0] - b[0][0] || a[1] - b[1]).map(q => q[0]);
  return s.filter((p, i) => !i || Math.hypot(p[0] - s[i - 1][0], p[1] - s[i - 1][1]) >= 0.02);
}
const withPart = (T, k, fn) => { const N = clone(T); fn(N.terrain[k]); return N; };
export const partOk = p => p.points.length >= 2 && p.points[p.points.length - 1][0] - p.points[0][0] >= 0.5;

/** Dodaj točko v del k (na pravo mesto po x). */
export const addPoint = (T, k, x, y) => withPart(T, k, p => {
  const q = fit([x, y]), at = p.points.findIndex(a => a[0] > q[0]);
  p.points.splice(at < 0 ? p.points.length : at, 0, q);
  p.points = tidy(p.points);
});
/** Vstavi točko na odsek i (med točkama i in i + 1). */
export const insertPoint = (T, k, i, x, y) => withPart(T, k, p => {
  const a = p.points[i], b = p.points[i + 1];
  p.points.splice(i + 1, 0, fit([clamp(x, a[0], b[0]), y]));
  p.points = tidy(p.points);
});
/** Premakni točko; x ostane med sosedoma, zato črta nikoli ne gre nazaj. */
export const movePoint = (T, k, i, x, y) => withPart(T, k, p => {
  const n = p.points.length, lo = i ? p.points[i - 1] : null, hi = i < n - 1 ? p.points[i + 1] : null;
  let nx = x;
  if (hi) nx = Math.min(nx, hi[0]);
  if (lo) nx = Math.max(nx, lo[0]);
  const q = fit([nx, y]);
  if (i === 0 && hi) q[0] = Math.min(q[0], r2(p.points[n - 1][0] - 0.5));
  if (i === n - 1 && lo) q[0] = Math.max(q[0], r2(p.points[0][0] + 0.5));
  for (let g = 0; g < 4 && [lo, hi].some(s => s && Math.hypot(q[0] - s[0], q[1] - s[1]) < 0.05); g++) q[1] = r2(q[1] + (q[1] > MAX_Y - 1 ? -0.1 : 0.1));
  p.points[i] = q;
});
/** Izbriši točko; zadnji dve točki pomenita izbris dela. */
export function deletePoint(T, k, i) {
  if (T.terrain[k].points.length <= 2) return deletePart(T, k);
  const N = withPart(T, k, p => { p.points.splice(i, 1); p.points = tidy(p.points); });
  return partOk(N.terrain[k]) ? N : T;
}
/** Premakni del terena. */
export const movePart = (T, k, dx, dy) => withPart(T, k, p => {
  p.points = p.points.map(q => fit([q[0] + dx, q[1] + dy]));
  for (const z of p.zones || []) { z.from = r2(z.from + dx); z.to = r2(z.to + dx); }
});
/** Nov del; island = lebdeč otok. */
export function addPart(T, x, y, island = true) {
  const N = clone(T);
  N.terrain.push({ points: tidy([[x, y], [x + 8, y]]), ...(island ? { thick: 0.6 } : {}) });
  return N;
}
export function deletePart(T, k) {
  if (T.terrain.length < 2) return T;
  const N = clone(T); N.terrain.splice(k, 1); return N;
}
export const setPart = (T, k, o) => withPart(T, k, p => {
  if ('curve' in o) { if (o.curve) p.curve = true; else delete p.curve; }
  if ('thick' in o) { if (o.thick) p.thick = clamp(r2(o.thick), 0.2, 20); else delete p.thick; }
});
/** Površina med x-oma: null (navadno), 'ice' ali 'belt'. Prejšnje odseke na tem mestu zamenja. */
export const setSurface = (T, k, from, to, surface, speed = 3) => withPart(T, k, p => {
  const a = r2(Math.min(from, to)), b = r2(Math.max(from, to)), out = [];
  for (const z of p.zones || []) {
    if (z.to <= a || z.from >= b) { out.push(z); continue; }
    if (z.from < a) out.push({ ...z, to: a });
    if (z.to > b) out.push({ ...z, from: b });
  }
  if (surface && b - a > 0.05) out.push({ from: a, to: b, surface, ...(surface === 'belt' ? { speed: clamp(r2(speed) || 3, -12, 12) } : {}) });
  p.zones = out.sort((u, v) => u.from - v.from);
  if (!p.zones.length) delete p.zones;
});
export const surfaceAt = (part, x) => (part.zones || []).find(z => x >= z.from && x <= z.to) || null;
/** Naklon odseka v stopinjah. */
export const slopeDeg = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI;

/* -------------------------------------------------------------- razcepi */

/** Predloge razcepa (2 ali 3 poti) za urejevalnik; vsebino poti nato uredi avtor. */
const FORK_TEMPLATE = {
  2: { A: b => b.flat(6).leap(2).island(8).flat(2), B: b => b.flat(5).log(0.3, true).flat(10) },
  3: { A: b => b.flat(6).leap(2).island(8).flat(2), B: b => b.flat(5).log(0.3, true).flat(10), C: b => b.flat(4).seesaw(6, 0.9).flat(6) },
};
const FORK_NAMES = { A: 'Zgoraj', B: 'Sredina', C: 'Spodaj' };

/**
 * Vstavi razcep z n potmi pri x na navaden (ne lebdeč) del terena. Vse za x se premakne naprej in navzdol
 * (spodnja pot konča nižje). @returns nova proga ali null, če pri x ni navadnih tal.
 */
export function insertFork(T, x, n = 2) {
  x = r2(x);
  const k = T.terrain.findIndex(p => !p.thick && p.points[0][0] < x - 1 && p.points[p.points.length - 1][0] > x + 1);
  if (k < 0) return null;
  const y = groundY({ terrain: [T.terrain[k]] }, x);
  const b = new Builder({ id: 'x', name: 'x', theme: T.theme });
  b.T.terrain = []; b.T.objects = []; b.hints = []; b.x = x; b.y = y; b.open();
  b.fork(FORK_TEMPLATE[n === 3 ? 3 : 2], { names: n === 3 ? FORK_NAMES : { A: 'Zgoraj', B: 'Spodaj' } }).flat(4);
  const dx = r2(b.x - x), dy = r2(b.y - y), sh = p => [r2(p[0] + dx), r2(p[1] + dy)], after = v => v > x;
  const N = clone(T), main = N.terrain[k], tpl = b.T.terrain[0];
  const tail = main.points.filter(p => after(p[0])).map(sh);
  main.points = [...main.points.filter(p => !after(p[0])), ...tpl.points.slice(1), ...tail];
  if (main.zones) main.zones = main.zones.map(z => (z.from >= x ? { ...z, from: r2(z.from + dx), to: r2(z.to + dx) } : z));
  N.terrain.forEach((p, i) => { if (i !== k && p.points[0][0] > x) { p.points = p.points.map(sh); if (p.zones) p.zones = p.zones.map(z => ({ ...z, from: r2(z.from + dx), to: r2(z.to + dx) })); } });
  N.terrain.push(...clone(b.T.terrain.slice(1)));
  for (const o of N.objects || []) if (after(o.x)) { o.x = r2(o.x + dx); o.y = r2(o.y + dy); }
  N.objects = [...(N.objects || []), ...clone(b.T.objects)];
  const mk = m => { if (after(m.x)) { m.x = r2(m.x + dx); if (m.y !== undefined) m.y = r2(m.y + dy); } };
  mk(N.start); mk(N.finish); N.checkpoints.forEach(mk);
  for (const f of N.forks || []) if (after(f.x0)) { f.x0 = r2(f.x0 + dx); f.x1 = r2(f.x1 + dx); for (const r of f.routes) { r.xs = r2(r.xs + dx); r.y0 = r2(r.y0 + dy); } }
  N.forks = [...(N.forks || []), ...clone(b.T.forks)].sort((a, c) => a.x0 - c.x0);
  return N;
}
/** Ime poti razcepa. */
export function setRouteName(T, f, i, name) { const N = clone(T); N.forks[f].routes[i].name = String(name).trim().slice(0, 24); return N; }
/** Izbriši opis razcepa (teren ostane). */
export function deleteFork(T, f) { const N = clone(T); N.forks.splice(f, 1); if (!N.forks.length) delete N.forks; return N; }

/* -------------------------------------------------------------- objekti */

export function makeObject(type, x, y) {
  const o = { type, x: r2(x), y: r2(y) };
  for (const [k, , , , , d] of PROPS[type]) if (k !== 'dx' && k !== 'dy' && !(k === 'phase')) o[k] = d;
  if (type === 'lift') { o.h = 0.4; o.path = [0, 3]; }
  return o;
}
/** Višina sredine objekta, da stoji na tleh pri y = g. */
export function restY(o, g) {
  const up = { block: o.h / 2, crate: o.h / 2, log: o.r, barrel: o.r || 0.42, seesaw: r2(Math.sin(o.max || 0.3) * o.len / 2), lift: -(o.h || 0.4) / 2 }[o.type] || 0;
  return r2(g + up);
}
export function addObject(T, o) { const N = clone(T); (N.objects ||= []).push(clone(o)); return N; }
export function moveObject(T, i, x, y) { const N = clone(T), p = fit([x, y]); N.objects[i].x = p[0]; N.objects[i].y = p[1]; return N; }
export function deleteObject(T, i) { const N = clone(T); N.objects.splice(i, 1); return N; }
export function setObject(T, i, key, v) {
  const N = clone(T), o = N.objects[i], d = PROPS[o.type].find(q => q[0] === key);
  if (!d) return T;
  if (d[2] === 'bool') { o[key] = !!v; return N; }
  if (!num(v)) return T;
  const val = r2(clamp(v, d[2], d[3]));
  if (key === 'dx' || key === 'dy') { o.path = [...(o.path || [0, 0])]; o.path[key === 'dx' ? 0 : 1] = val; }
  else if (key === 'dir') o.dir = v < 0 ? -1 : 1;
  else o[key] = val;
  return N;
}
export const propOf = (o, key) => (key === 'dx' ? o.path?.[0] ?? 0 : key === 'dy' ? o.path?.[1] ?? 0 : o[key] ?? PROPS[o.type].find(q => q[0] === key)[5]);

/* --------------------------------------------- start, kontrolne točke, cilj */

/** Oznaka: 'start' | 'finish' | 'cp'. Doda y, kadar je nad njo še kak del terena. */
function marker(T, x, y) {
  const m = { x: r2(clamp(x, -20, MAX_LEN)) };
  const top = groundY(T, m.x), own = y === undefined ? top : groundY(T, m.x, y + 0.6);
  if (own !== null && top !== null && top - own > 0.5) m.y = r2(own);
  return m;
}
export function setMarker(T, kind, x, y, i = -1) {
  const N = clone(T), m = marker(T, x, y);
  if (kind === 'start') N.start = m;
  else if (kind === 'finish') { N.finish = m; delete N.finish.y; }
  else if (i >= 0) N.checkpoints[i] = m;
  else if (N.checkpoints.length < MAX_CPS) N.checkpoints.push(m);
  return N;
}
export function deleteCp(T, i) { const N = clone(T); N.checkpoints.splice(i, 1); return N; }

/** Urejenost: točke po x, kontrolne točke po x, start pred ciljem, brez praznih delov. */
export function normalize(T) {
  const N = clone(T);
  N.terrain = N.terrain.map(p => ({ ...p, points: tidy(p.points) })).filter(partOk);
  N.checkpoints = [...(N.checkpoints || [])].sort((a, b) => a.x - b.x).filter((c, i, l) => !i || c.x - l[i - 1].x > 0.5);
  if (N.start.x > N.finish.x) { const s = N.start.x; N.start = { x: N.finish.x }; N.finish = { x: s }; }
  N.checkpoints = N.checkpoints.filter(c => c.x > N.start.x && c.x < N.finish.x);
  return N;
}

/* ------------------------------------------------------------ preverjanje */

/** Napake proge (validator igre + omejitve lastnih prog). */
export function check(T) {
  const e = validateTrack(T);
  if (e.length) return e;
  const b = bounds(T);
  if (trackLen(T) < 30) e.push('med startom in ciljem mora biti vsaj 30 m');
  if (b.x1 - b.x0 > MAX_LEN + 20) e.push(`proga je predolga (največ ${MAX_LEN} m)`);
  if (b.y0 < -MAX_Y || b.y1 > MAX_Y) e.push(`teren mora biti med −${MAX_Y} in ${MAX_Y} m`);
  if (T.checkpoints.length > MAX_CPS) e.push(`največ ${MAX_CPS} kontrolnih točk`);
  return e;
}

/** Očisti progo iz tujega vira: obdrži le znana polja v dovoljenih mejah. Vrže Error s slovenskim sporočilom. */
export function sanitizeTrack(L) {
  if (!L || typeof L !== 'object' || Array.isArray(L)) throw new Error('To ni proga.');
  const N = (v, lo, hi, n) => { if (!num(v) || v < lo || v > hi) throw new Error(`Neveljavna vrednost: ${n}.`); return v; };
  const P = (p, n) => { if (!Array.isArray(p) || p.length !== 2) throw new Error(`Neveljavna točka: ${n}.`); return [N(p[0], -50, MAX_LEN + 50, n), N(p[1], -MAX_Y - 20, MAX_Y + 20, n)]; };
  const list = (v, max, n) => { if (!Array.isArray(v) || v.length > max) throw new Error(`Polje ${n} ni veljavno.`); return v; };
  const T = { id: 'moja', name: String(L.name ?? '').trim().slice(0, 40), theme: THEMES.includes(L.theme) ? L.theme : 'kamnolom', desc: String(L.desc ?? '').slice(0, 200) };
  let left = 3000;
  T.terrain = list(Array.isArray(L.terrain) ? partsOf(L) : null, 80, 'terrain').map(p => {
    if (!p || typeof p !== 'object') throw new Error('Teren ni veljaven.');
    left -= list(p.points, 1500, 'points').length;
    if (left < 0) throw new Error('Preveč točk terena.');
    const o = { points: p.points.map(a => P(a, 'teren')) };
    if (p.curve) o.curve = true;
    if (p.thick !== undefined) o.thick = N(p.thick, 0.2, 20, 'debelina');
    if (p.zones !== undefined) o.zones = list(p.zones, 100, 'zones').map(z => {
      if (!SURFACES.includes(z?.surface)) throw new Error('Neznana površina.');
      return { from: N(z.from, -50, MAX_LEN + 50, 'površina'), to: N(z.to, -50, MAX_LEN + 50, 'površina'), surface: z.surface, ...(z.surface === 'belt' ? { speed: N(z.speed, -12, 12, 'hitrost traku') } : {}) };
    });
    return o;
  });
  T.objects = list(L.objects ?? [], 200, 'objects').map(o => {
    if (!OBJECT_TYPES.includes(o?.type)) throw new Error('Neznana vrsta objekta.');
    const c = { type: o.type, x: N(o.x, -50, MAX_LEN + 50, 'objekt'), y: N(o.y, -MAX_Y - 20, MAX_Y + 20, 'objekt') };
    for (const [k, , lo, hi] of PROPS[o.type]) {
      if (k === 'dx' || k === 'dy' || o[k] === undefined) continue;
      if (lo === 'bool') c[k] = !!o[k]; else if (k === 'dir') c.dir = o.dir < 0 ? -1 : 1; else c[k] = N(o[k], k === 'max' ? 0.01 : Math.min(lo, 0.06), Math.max(hi, 60), k);
    }
    for (const [k, [lo, hi]] of Object.entries(EXTRA[o.type] || {})) if (o[k] !== undefined) c[k] = k === 'n' ? Math.round(N(o[k], lo, hi, k)) : N(o[k], lo, hi, k);
    if (o.type === 'lift') c.path = [N(o.path?.[0], -60, 60, 'pot'), N(o.path?.[1], -60, 60, 'pot')];
    return c;
  });
  const M = (m, n) => ({ x: N(m?.x, -50, MAX_LEN + 50, n), ...(m.y !== undefined ? { y: N(m.y, -MAX_Y - 20, MAX_Y + 20, n) } : {}) });
  T.start = M(L.start, 'start'); T.finish = M(L.finish, 'cilj');
  T.checkpoints = list(L.checkpoints, MAX_CPS, 'checkpoints').map(c => M(c, 'kontrolna točka'));
  if (L.forks !== undefined) T.forks = list(L.forks, 6, 'forks').map(f => ({
    x0: N(f?.x0, -50, MAX_LEN + 50, 'razcep'), x1: N(f?.x1, -50, MAX_LEN + 50, 'razcep'),
    routes: list(f.routes, 3, 'routes').map((r, i) => ({ id: ROUTE_IDS[i], name: String(r?.name ?? '').slice(0, 24), xs: N(r?.xs, -50, MAX_LEN + 50, 'pot'), y0: N(r?.y0, -MAX_Y - 20, MAX_Y + 20, 'pot') })),
  }));
  const errs = check(T);
  if (errs.length) { const e = new Error('Proga ni veljavna: ' + errs.slice(0, 3).join('; ')); e.errors = errs; throw e; }
  return T;
}

/** Vsota oblike proge (brez imena, opisa in teme): 8 hex znakov. */
const sorted = (k, v) => (v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort((a, b) => (a[0] < b[0] ? -1 : 1))) : v);
export const trackHash = T => hashString(JSON.stringify([T.terrain, T.objects || [], T.start, T.checkpoints, T.finish, ...(T.forks?.length ? [T.forks.map(f => ({ ...f, routes: f.routes.map(({ dev, ...r }) => r) }))] : [])], sorted)).toString(16).padStart(8, '0');
/** Dolžina vožnje v metrih. */
export const trackLen = T => Math.round(T.finish.x - T.start.x);
/** Ocena težavnosti 1–3 iz povprečne hitrosti avtorja (počasnejša vožnja = težje ovire). */
export const difficulty = (len, devMs) => { const v = len / Math.max(1, devMs / 1000); return v > 7.6 ? 1 : v > 5.8 ? 2 : 3; };
export const DIFF_NAME = { 1: 'lahka', 2: 'srednja', 3: 'težka' };

/* ------------------------------------------------------------ zgodovina */

export class History {
  constructor(T, max = 200) { this.cur = T; this.undoList = []; this.redoList = []; this.max = max; this.base = null; }
  /** Ena operacija. */
  push(T) {
    if (JSON.stringify(T) === JSON.stringify(this.cur)) return false;
    this.undoList.push(this.cur); if (this.undoList.length > this.max) this.undoList.shift();
    this.redoList = []; this.cur = T; return true;
  }
  /** Vlek: begin → preview… → end je ena operacija. */
  begin() { this.base ||= this.cur; }
  preview(T) { this.cur = T; }
  end() { const b = this.base, T = this.cur; this.base = null; if (!b) return false; this.cur = b; return this.push(T); }
  cancel() { if (this.base) { this.cur = this.base; this.base = null; } }
  undo() { if (!this.undoList.length) return false; this.redoList.push(this.cur); this.cur = this.undoList.pop(); return true; }
  redo() { if (!this.redoList.length) return false; this.undoList.push(this.cur); this.cur = this.redoList.pop(); return true; }
}
