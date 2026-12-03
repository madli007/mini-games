/* =====================================================================
   MOTORIST — track.js: format proge, validator, višina tal, vnosi posnetka. Brez DOM-a.
   Deli terena: { points: [[x,y],…], curve?, thick?, zones?: [{ from, to, surface: 'ice'|'belt', speed? }] }
   (dovoljeno je tudi golo polje točk = en del). thick = lebdeči otok te debeline (tudi spodaj trden).
   ===================================================================== */
export const THEMES = ['kamnolom', 'gozd', 'gradbisce', 'tovarna', 'zima', 'neon'];
export const SURFACES = ['ice', 'belt'];
export const OBJECT_TYPES = ['block', 'ramp', 'crate', 'log', 'seesaw', 'bridge', 'barrel', 'lift'];
const num = v => typeof v === 'number' && Number.isFinite(v);
const pt = p => Array.isArray(p) && p.length === 2 && num(p[0]) && num(p[1]);

/** Deli terena v enotni obliki. */
export function partsOf(T) {
  const t = T.terrain;
  if (!Array.isArray(t)) return [];
  return pt(t[0]) ? [{ points: t, curve: !!T.curve }] : t;
}

/** Catmull-Rom skozi točke, razdeljen na odseke ~0,4 m. */
export function smooth(points) {
  const out = [];
  for (let i = 0; i < points.length - 1; i++) {
    const p1 = points[i], p2 = points[i + 1], p0 = points[i - 1] || p1, p3 = points[i + 2] || p2;
    const n = Math.max(1, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / 0.4));
    for (let k = 0; k < n; k++) {
      const t = k / n, t2 = t * t, t3 = t2 * t;
      const f = j => 0.5 * (2 * p1[j] + (p2[j] - p0[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 + (3 * p1[j] - p0[j] - 3 * p2[j] + p3[j]) * t3);
      out.push([Math.max(f(0), out.length ? out[out.length - 1][0] + 0.01 : -1e9), f(1)]);
    }
  }
  out.push(points[points.length - 1].slice());
  return out;
}
/** Točke dela, kot jih vidi fizika. */
const lines = new WeakMap();
export function linePoints(part) {
  if (!part.curve) return part.points;
  const c = lines.get(part);
  if (c?.src === part.points) return c.line;
  const line = smooth(part.points);
  lines.set(part, { src: part.points, line });
  return line;
}

/** Višina tal pri x (najvišja pod maxY); null, če tal ni. */
export function groundY(T, x, maxY = Infinity) {
  let best = null;
  for (const part of partsOf(T)) {
    const p = linePoints(part);
    if (x < p[0][0] || x > p[p.length - 1][0]) continue;
    for (let i = 0; i < p.length - 1; i++) {
      const [x0, y0] = p[i], [x1, y1] = p[i + 1];
      if (x < x0 || x > x1) continue;
      const y = x1 === x0 ? Math.max(y0, y1) : y0 + (y1 - y0) * (x - x0) / (x1 - x0);
      if (y <= maxY && (best === null || y > best)) best = y;
    }
  }
  return best;
}
/** Meje proge { x0, x1, y0, y1 }. */
export function bounds(T) {
  const b = { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity };
  for (const part of partsOf(T)) for (const [x, y] of part.points) {
    b.x0 = Math.min(b.x0, x); b.x1 = Math.max(b.x1, x); b.y0 = Math.min(b.y0, y); b.y1 = Math.max(b.y1, y);
  }
  return b;
}
/** Pod to višino je padec s proge. */
export const killY = T => bounds(T).y0 - 6;

/** Največja sprememba višine tal ob točki (start, kontrolna točka). */
function flatness(T, p) {
  const hs = [-1, -0.5, 0, 0.5, 1].map(d => groundY(T, p.x + d, p.y !== undefined ? p.y + 0.5 : Infinity));
  if (hs.some(h => h === null)) return Infinity;
  return Math.max(...hs) - Math.min(...hs);
}

/** Preveri progo. @returns {string[]} napake (prazno = veljavna) */
export function validateTrack(T) {
  const e = [];
  if (!T || typeof T !== 'object' || Array.isArray(T)) return ['proga ni objekt'];
  if (typeof T.id !== 'string' || !/^[a-z0-9-]{1,43}$/.test(T.id)) e.push('id: male črke, številke in vezaji');
  if (typeof T.name !== 'string' || T.name.trim().length < 2 || T.name.length > 40) e.push('ime mora imeti 2–40 znakov');
  if (!THEMES.includes(T.theme)) e.push(`neznana tema: ${T.theme}`);
  const parts = partsOf(T);
  if (!parts.length || parts.length > 80) { e.push('teren mora imeti 1–80 delov'); return e; }
  let count = 0;
  parts.forEach((part, k) => {
    const n = `teren, del ${k + 1}`;
    if (!part || typeof part !== 'object' || !Array.isArray(part.points) || part.points.length < 2) { e.push(`${n}: potrebni sta vsaj 2 točki`); return; }
    count += part.points.length;
    if (part.points.some(p => !pt(p) || Math.abs(p[0]) > 2000 || Math.abs(p[1]) > 500)) { e.push(`${n}: neveljavna točka`); return; }
    for (let i = 1; i < part.points.length; i++) {
      const [a, b] = part.points[i - 1], [c, d] = part.points[i];
      if (c < a) { e.push(`${n}: točka ${i + 1} gre nazaj (x mora naraščati)`); break; }
      if (Math.hypot(c - a, d - b) < 0.02) { e.push(`${n}: točki ${i} in ${i + 1} sta skoraj enaki`); break; }
    }
    if (part.points[part.points.length - 1][0] - part.points[0][0] < 0.5) e.push(`${n}: prekratek`);
    if (part.thick !== undefined && !(num(part.thick) && part.thick >= 0.2 && part.thick <= 20)) e.push(`${n}: debelina 0,2–20 m`);
    if (part.zones !== undefined && !Array.isArray(part.zones)) { e.push(`${n}: zones mora biti seznam`); return; }
    for (const z of part.zones || []) {
      if (!SURFACES.includes(z?.surface)) { e.push(`${n}: neznana površina ${z?.surface}`); continue; }
      if (!num(z.from) || !num(z.to) || z.to <= z.from) e.push(`${n}: neveljaven odsek površine`);
      if (z.surface === 'belt' && !(num(z.speed) && Math.abs(z.speed) <= 12)) e.push(`${n}: tekoči trak potrebuje hitrost do 12 m/s`);
    }
  });
  if (count > 3000) e.push('preveč točk terena (največ 3000)');
  if (e.length) return e;
  const obj = T.objects || [];
  if (!Array.isArray(obj) || obj.length > 200) e.push('največ 200 objektov');
  else obj.forEach((o, i) => {
    const n = `objekt ${i + 1} (${o?.type})`;
    if (!o || !OBJECT_TYPES.includes(o.type)) { e.push(`objekt ${i + 1}: neznana vrsta ${o?.type}`); return; }
    if (!num(o.x) || !num(o.y)) { e.push(`${n}: manjka položaj`); return; }
    const need = { block: ['w', 'h'], ramp: ['w', 'h'], crate: ['w', 'h'], log: ['r'], seesaw: ['len'], bridge: ['len'], barrel: [], lift: ['w'] }[o.type];
    for (const k of need) if (!num(o[k]) || o[k] <= 0.05 || o[k] > 60) e.push(`${n}: neveljaven ${k}`);
    if (o.mass !== undefined && !(num(o.mass) && o.mass > 0 && o.mass <= 2000)) e.push(`${n}: masa 0–2000 kg`);
    if (o.type === 'bridge' && o.n !== undefined && !(Number.isInteger(o.n) && o.n >= 2 && o.n <= 40)) e.push(`${n}: 2–40 desk`);
    if (o.type === 'lift' && (!pt(o.path) || !(num(o.period) && o.period >= 1 && o.period <= 60))) e.push(`${n}: dvigalo potrebuje path [dx, dy] in period 1–60 s`);
  });
  if (!Array.isArray(T.checkpoints)) e.push('manjka seznam kontrolnih točk');
  const pts = [['start', T.start], ...(Array.isArray(T.checkpoints) ? T.checkpoints.map((c, i) => [`kontrolna točka ${i + 1}`, c]) : []), ['cilj', T.finish]];
  let last = -Infinity;
  for (const [n, p] of pts) {
    if (!p || !num(p.x)) { e.push(`${n}: manjka x`); continue; }
    if (p.x <= last) e.push(`${n}: mora biti za prejšnjo točko`);
    last = p.x;
    const f = flatness(T, p);
    if (f === Infinity) e.push(`${n}: pod točko ni tal`);
    else if (n !== 'cilj' && f > 0.4) e.push(`${n}: tla niso dovolj ravna`);
  }
  if (T.medals) {
    const { gold, silver, bronze } = T.medals;
    if (![gold, silver, bronze].every(v => num(v) && v > 0) || !(gold < silver && silver < bronze)) e.push('medalje: zlato < srebro < bron (ms)');
  }
  return e;
}

/* ---------------------------------------------------------- vnosi: {throttle, brake, lean, rev} ↔ koda (36 in več = vzvratno; starejši posnetki ga nimajo) */

/** Vhod koraka v celo število (nagib v korakih po 1/4). */
export const packInput = i => (i.throttle ? 1 : 0) + (i.brake ? 2 : 0) + (Math.round(Math.max(-1, Math.min(1, i.lean || 0)) * 4) + 4) * 4 + (i.rev ? 36 : 0);
export const unpackInput = c => { const k = c % 36; return { throttle: k & 1, brake: (k >> 1) & 1, lean: ((k >> 2) - 4) / 4, rev: c >= 36 ? 1 : 0 }; };
/** Seznam kod → »koda.število« v osnovi 36. */
export function encodeRoute(codes) {
  const out = [];
  for (let i = 0; i < codes.length;) { let n = 1; while (codes[i + n] === codes[i]) n++; out.push(codes[i].toString(36) + '.' + n.toString(36)); i += n; }
  return out.join(' ');
}
export function decodeRoute(s) {
  const out = [];
  for (const t of String(s).split(' ')) {
    const [c, n] = t.split('.').map(x => parseInt(x, 36));
    if (!Number.isInteger(c) || c < 0 || c > 71 || !Number.isInteger(n) || n < 1 || out.length + n > 120 * 1200) throw new Error('neveljaven posnetek vnosov');
    for (let i = 0; i < n; i++) out.push(c);
  }
  return out;
}

/** Naloži seznam prog (brskalnik). @returns {{sets, tracks}} */
export async function loadTracks(base) {
  const get = async f => { const r = await fetch(new URL(f, base), { cache: 'no-cache' }); if (!r.ok) throw new Error(f + ' ' + r.status); return r.json(); };
  const idx = await get('index.json');
  const tracks = await Promise.all(idx.sets.flatMap(s => s.tracks).map(f => get(f)));
  for (const T of tracks) { const er = validateTrack(T); if (er.length) console.warn('[motorist]', T.id, er.join(' · ')); }
  return { sets: idx.sets, tracks };
}
