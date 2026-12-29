/* =====================================================================
   GNEČA — level.js: nalaganje, privzete vrednosti in validacija nivoja
   (JSON v games/gneca/levels/). Brez DOM-a; fetch je le v loadIndex.
   ===================================================================== */
import { B } from './balance.js';

export const OPS = ['+', 'x', '-', '/'];
export const OP_LABEL = { '+': '+', x: '×', '-': '−', '/': '÷' };
export const OBSTACLES = ['fence', 'roller', 'saw', 'belt', 'press', 'ice', 'snowball'];
export const THEMES = ['puscava', 'kanjon', 'tovarna', 'zima'];
export const MAX_GATES = 32;   // bitna maska uporabljenih vrat je Uint32

const num = (v, d) => (typeof v === 'number' && Number.isFinite(v) ? v : d);

/** Oznaka vrat za prikaz (npr. »×3«, »−10«). */
export function gateLabel(op, v) { return OP_LABEL[op] + v; }
/** Ali so vrata »dobra« (zelena) ali »slaba« (rdeča). */
export function gateGood(op, v) { return op === '+' ? v > 0 : op === 'x' ? v > 1 : false; }

/**
 * Normaliziraj nivo: dopolni privzete vrednosti. Ne spreminja vhoda.
 * @param {any} raw
 */
export function normalizeLevel(raw) {
  const L = {
    id: String(raw.id || 'nivo'),
    name: String(raw.name || 'Nivo'),
    set: raw.set || 'puscava',
    theme: raw.theme || raw.set || 'puscava',
    length: num(raw.length, B.lane.length),
    width: num(raw.width, B.lane.width),
    time: num(raw.time, B.lane.time),
    towerHp: num(raw.towerHp, B.tower.hp),
    boss: !!raw.boss,
    hint: raw.hint ? String(raw.hint) : '',
    stars: Array.isArray(raw.stars) ? raw.stars.slice(0, 2).map(Number) : [1500, 2000],
    gates: (raw.gates || []).map(g => ({
      x: num(g.x, 0), z: num(g.z, 10), w: num(g.w, 3), op: g.op, v: num(g.v, 2),
      move: g.move ? { amp: num(g.move.amp, 2), speed: num(g.move.speed, 1), phase: num(g.move.phase, 0) } : null,
      change: g.change ? { after: num(g.change.after, 30), to: num(g.change.to, 1), op: g.change.op || null } : null,
      cycle: g.cycle ? { open: num(g.cycle.open, 3), closed: num(g.cycle.closed, 2), phase: num(g.cycle.phase, 0) } : null,
      frozen: num(g.frozen, 0),
      swap: g.swap ? { every: num(g.swap.every, 8), list: (g.swap.list || []).map(s => ({ op: s.op, v: num(s.v, 2) })) } : null,
    })),
    obstacles: (raw.obstacles || []).map(o => ({
      type: o.type, x: num(o.x, 0), z: num(o.z, 20), w: num(o.w, 3),
      d: num(o.d, o.type === 'roller' ? B.obstacle.rollerDepth : B[o.type]?.d ?? 0.4),
      r: num(o.r, B[o.type]?.r ?? B.obstacle.sawRadius), amp: num(o.amp, 0), speed: num(o.speed, B[o.type]?.speed ?? 1), phase: num(o.phase, 0),
      ...(o.type === 'belt' ? { push: num(o.push, B.belt.push), flip: num(o.flip, 0) } : {}),
      ...(o.type === 'press' ? { every: num(o.every, B.press.every), duty: num(o.duty, B.press.duty) } : {}),
      ...(o.type === 'snowball' ? { every: num(o.every, B.snowball.every), rMax: num(o.rMax, B.snowball.rMax), to: num(o.to, 5) } : {}),
    })),
    turrets: (raw.turrets || []).map(t => ({
      x: num(t.x, 0), z: num(t.z, 30), hp: num(t.hp, B.turret.hp), rate: num(t.rate, B.turret.rate), range: num(t.range, B.turret.range),
    })),
    waves: (raw.waves || []).map(w => ({
      t: num(w.t, 2), n: num(w.n, 0), every: num(w.every, 0), until: num(w.until, 0), grow: num(w.grow, 0),
      giant: num(w.giant, 0), hp: num(w.hp, B.enemyGiant.hp), frost: !!w.frost,
    })),
  };
  return L;
}

/**
 * Validacija surovega nivoja. Vrne seznam napak (prazen = OK).
 * @param {any} raw
 */
export function validateLevel(raw) {
  const e = [];
  if (!raw || typeof raw !== 'object') return ['nivo ni objekt'];
  const L = normalizeLevel(raw);
  if (!/^[a-z0-9-]{1,32}$/.test(L.id)) e.push('id: male črke, številke, -');
  if (L.length < 30 || L.length > 120) e.push('length mora biti 30–120');
  if (L.width < 6 || L.width > 16) e.push('width mora biti 6–16');
  if (L.time < 20 || L.time > 300) e.push('time mora biti 20–300');
  if (L.towerHp < 1 || L.towerHp > 5000) e.push('towerHp 1–5000');
  if (!THEMES.includes(L.theme)) e.push('neznana tema ' + L.theme);
  if (L.gates.length > MAX_GATES) e.push('največ ' + MAX_GATES + ' vrat');
  if (L.stars.length !== 2 || !(L.stars[0] < L.stars[1])) e.push('stars: [meja 2★, meja 3★], naraščajoče');
  const hw = L.width / 2;
  L.gates.forEach((g, i) => {
    const p = 'vrata ' + i + ': ';
    if (!OPS.includes(g.op)) e.push(p + 'op mora biti + x - /');
    if (!(g.v >= 1 && g.v <= 100 && Number.isInteger(g.v))) e.push(p + 'v mora biti celo število 1–100');
    if (g.op === '/' && g.v < 2) e.push(p + '÷ potrebuje v ≥ 2');
    if (g.z < 3 || g.z > L.length - 4) e.push(p + 'z izven steze');
    if (g.w < 1 || g.w > L.width) e.push(p + 'w izven meja');
    const amp = g.move ? Math.abs(g.move.amp) : 0;
    if (Math.abs(g.x) + g.w / 2 + amp > hw + 0.01) e.push(p + 'sega čez rob steze');
    if (g.change && !(g.change.to >= 1 && Number.isInteger(g.change.to))) e.push(p + 'change.to mora biti celo število ≥ 1');
    if (g.change && g.change.op && !OPS.includes(g.change.op)) e.push(p + 'change.op neznan');
    if (g.cycle && !(g.cycle.open >= 0.5 && g.cycle.closed >= 0.5)) e.push(p + 'cycle: open in closed ≥ 0,5 s');
    if (!(g.frozen >= 0 && g.frozen <= 200 && Number.isInteger(g.frozen))) e.push(p + 'frozen mora biti celo število 0–200');
    if (g.swap) {
      if (g.swap.every < 2 || g.swap.list.length < 2) e.push(p + 'swap: every ≥ 2 in vsaj dva para');
      if (g.change) e.push(p + 'swap in change ne gresta skupaj');
      for (const s of g.swap.list) if (!OPS.includes(s.op) || !(s.v >= 1 && s.v <= 100 && Number.isInteger(s.v)) || (s.op === '/' && s.v < 2)) e.push(p + 'swap: neveljaven par');
      if (g.swap.list[0] && (g.swap.list[0].op !== g.op || g.swap.list[0].v !== g.v)) e.push(p + 'swap: prvi par mora biti enak op in v');
    }
  });
  L.obstacles.forEach((o, i) => {
    const p = 'ovira ' + i + ': ';
    if (!OBSTACLES.includes(o.type)) e.push(p + 'type mora biti eden od: ' + OBSTACLES.join(', '));
    if (o.z < 3 || o.z > L.length - 3) e.push(p + 'z izven steze');
    const half = o.type === 'saw' ? o.r : o.type === 'snowball' ? o.rMax : o.w / 2;
    if (['belt', 'ice', 'press'].includes(o.type) && (o.z - o.d / 2 < 2 || o.z + o.d / 2 > L.length - 2)) e.push(p + 'd sega izven steze');
    if (o.type === 'belt' && (!o.push || Math.abs(o.push) > 6 || o.flip < 0)) e.push(p + 'push −6 do 6 (ne 0), flip ≥ 0');
    if (o.type === 'press' && !(o.every >= 1 && o.duty > 0 && o.duty <= 0.7)) e.push(p + 'every ≥ 1, duty 0–0,7');
    if (o.type === 'snowball' && !(o.to >= 2 && o.to < o.z && o.speed > 0 && o.every >= 2 && o.r > 0 && o.rMax >= o.r)) e.push(p + 'kepa: 2 ≤ to < z, speed > 0, every ≥ 2, r ≤ rMax');
    if (o.type === 'snowball' && o.every * o.speed < o.z - o.to) e.push(p + 'kepa mora v enem ciklu prikotaliti do konca (every × speed ≥ z − to)');
    if (Math.abs(o.x) + half + Math.abs(o.amp) > hw + 0.01) e.push(p + 'sega čez rob steze');
  });
  L.turrets.forEach((t, i) => {
    if (Math.abs(t.x) > hw || t.z < 5 || t.z > L.length - 2) e.push('stolpič ' + i + ': položaj izven steze');
    if (t.rate <= 0 || t.rate > 10) e.push('stolpič ' + i + ': rate 0–10');
  });
  if (!L.waves.length) e.push('nivo potrebuje vsaj en val');
  L.waves.forEach((w, i) => {
    if (w.t < 0 || w.t > L.time) e.push('val ' + i + ': t izven časa');
    if (w.n < 0 || w.n > 300 || w.giant < 0 || w.giant > 10) e.push('val ' + i + ': n 0–300, giant 0–10');
    if (w.frost && L.gates.length >= MAX_GATES) e.push('val ' + i + ': ledeni velikani dovolijo največ ' + (MAX_GATES - 1) + ' vrat');
    if (w.every && w.every < 1) e.push('val ' + i + ': every ≥ 1');
  });
  return e;
}

/**
 * Razširi urnik valov v seznam dogodkov [{ step, n, giant, hp }], urejen po koraku.
 * @param {ReturnType<typeof normalizeLevel>} L
 */
export function expandWaves(L) {
  const out = [];
  const end = L.time;
  for (const w of L.waves) {
    let t = w.t, n = w.n, k = 0;
    const until = w.every ? (w.until || end) : w.t;
    while (t <= until + 1e-9 && k < 200) {
      out.push({ step: Math.round(t * B.hz), n: Math.round(n), giant: w.giant, hp: w.hp, frost: w.frost });
      if (!w.every) break;
      t += w.every; n += w.grow; k++;
    }
  }
  out.sort((a, b) => a.step - b.step);
  return out;
}

/** Naloži kazalo nivojev in vse nivoje (brskalnik). */
export async function loadIndex(base = 'levels/') {
  const idx = await (await fetch(base + 'index.json', { cache: 'no-cache' })).json();
  const sets = [];
  for (const s of idx.sets) {
    const levels = await Promise.all(s.levels.map(async f => (await fetch(base + f, { cache: 'no-cache' })).json()));
    sets.push({ id: s.id, name: s.name, icon: s.icon, levels });
  }
  return sets;
}
