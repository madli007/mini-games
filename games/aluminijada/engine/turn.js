/* ALUMINIJADA — turn.js: potek tekme — stopnje poteze (priprava, poteza, umik, umiritev, obracun, dogodek, konec), vrstni red po straneh, veter,
   zaboji, dvig vode, statistika in zmagovalna stran. */
import { B } from '../data/balance.js';
import { WEAPON } from '../data/weapons.js';
import { int } from './rng.js';
import { release } from './rope.js';
import { dropCrate, itemsCalm } from './items.js';
import { opeci } from './zar.js';

export const secs = n => Math.round(n * 60);
export const alive = u => u.m !== 'ven';
export const teamAlive = (s, t) => s.units.some(u => u.team === t && alive(u));
export const activeUnit = s => (s.active < 0 ? null : s.units[s.active]);
export const sideOf = (s, u) => s.teams[u.team].stran;
/** Žive strani (id). */
export const sidesAlive = s => s.strani.filter(q => q.ekipe.some(t => teamAlive(s, t))).map(q => q.id);
/** Je na kateri strani več ekip? */
export const isTeamGame = s => s.strani.some(q => q.ekipe.length > 1);
/** Ima ekipa orožje in ali je v tem krogu že odprto? Ekipa, ki začne, v prvi potezi nima VPN. */
export const canUse = (s, t, w) => !!w && (s.teams[t].ammo[w.id] ?? 0) !== 0 && (s.cfg.vadba || (s.round >= w.od && !(w.neprvi && s.turn === 1)));

function stage(s, name, sec) { s.stage = name; s.clock = secs(sec); }

/** Naslednja poteza: strani se izmenjujejo (A1, B1, A2, B2 …), krog se konča, ko je bila vsaka živa ekipa vsaj enkrat na vrsti. */
export function startTurn(s, ev) {
  const live = s.teams.filter(t => teamAlive(s, t.id)).map(t => t.id);
  if (live.every(t => s.krog.includes(t))) {
    s.round++; s.krog = [];
    if (s.cfg.voda && s.round === s.cfg.voda) ev.push({ e: 'opozorilo' });
    if (s.cfg.voda && s.round === s.cfg.voda + 1) ev.push({ e: 'konecsihta' });
  }
  const n = s.strani.length;
  let q;
  do { s.cur = (s.cur + 1) % n; q = s.strani[s.cur]; } while (!q.ekipe.some(t => live.includes(t)));
  while (!live.includes(q.ekipe[q.i % q.ekipe.length])) q.i++;
  const t = s.teams[q.ekipe[q.i % q.ekipe.length]], mine = s.units.filter(u => u.team === t.id);
  q.i = (q.i + 1) % q.ekipe.length;
  if (!s.krog.includes(t.id)) s.krog.push(t.id);
  s.turn++; s.tdmg = 0;
  while (!alive(mine[t.next % mine.length])) t.next++;
  s.active = mine[t.next % mine.length].id;
  t.next = (t.next + 1) % mine.length;
  s.wind = int(s, -10, 10);
  s.salvo = 0; s.dej = null;
  if (s.zidovi.length) s.zidovi = s.zidovi.filter(z => z.ek !== t.id && teamAlive(s, z.ek));      // Požarni zid stoji do naslednje poteze svoje ekipe
  if (s.cfg.vadba) s.units[s.active].hp = s.cfg.hp;
  if (!canUse(s, t.id, WEAPON[t.w])) t.w = 'kovicnik';
  stage(s, 'priprava', B.tReady);
  ev.push({ e: 'poteza', team: t.id, u: s.active, wind: s.wind });
}

const calm = s => !s.shots.length && s.units.every(u => u.m === 'tla' || u.m === 'ven') && itemsCalm(s);

function settle(s, ev) {
  const u = activeUnit(s);
  if (u?.m === 'vrv') release(u, ev);
  s.salvo = 0; s.dej = null;
  stage(s, 'umiritev', B.tSettleMax);
}
/** Strel je oddan: ura potez se ustavi, začne se umik. */
export function afterFire(s, w) { s.salvo = 0; stage(s, 'umik', w.umik ?? B.tRetreat); }

/** Izločitev šteje ekipi, ki jo je povzročila (privzeto ekipa na potezi), samo če je izločila nasprotnika. */
export function scoreOut(s, u, ek = activeUnit(s)?.team) { if (ek != null && s.teams[ek].stran !== sideOf(s, u)) s.teams[ek].st.out++; }
/** Škoda gre v statistiko ekipe, ki jo je povzročila; po soigralcih ne šteje. */
function pripisi(s, u, n, ek) {
  const t = s.teams[ek]; if (!t || !n) return;
  if (sideOf(s, u) !== t.stran) { t.st.dmg += n; if (activeUnit(s)?.team === ek) s.tdmg += n; } else if (u.team === ek) t.st.self += n;
}
/** Kdor pade v vodo, pred obračunom izgine: škoda strela, ki ga je porinil, se prišteje tu. */
export function utopljen(s, u) { if (u.dmg > 0) pripisi(s, u, Math.min(u.hp, u.fol ? Math.round(u.dmg / 2) : u.dmg), activeUnit(s)?.team); }

function count(s, ev) {
  const a = activeUnit(s), me = a && s.teams[a.team], opekline = s.dog ? new Map() : opeci(s);      // žar škoduje enkrat na potezo
  let any = false;
  for (const u of s.units) {
    if (u.lx != null) { const d = Math.round(Math.abs(u.x - u.lx)); u.lx = null; if (d > (s.rek?.d || 0)) s.rek = { u: u.id, d }; }
    const z = opekline.get(u.id);
    if (!u.dmg && !z) continue;
    if (!alive(u)) { u.dmg = 0; continue; }
    any = true;
    let d = u.dmg, p = z ? z.n : 0;                                   // škoda te poteze in škoda, ki jo je zakrivila morda druga ekipa
    if (u.fol) { const v = Math.round((d + p) / 2); d = Math.min(v, Math.round(d / 2)); p = v - d; u.fol = 0; ev.push({ e: 'strgana', u: u.id, x: u.x, y: u.y }); }
    const n1 = Math.min(u.hp, d), n2 = Math.min(u.hp - n1, p), n = n1 + n2;
    pripisi(s, u, n1, me?.id); if (z) pripisi(s, u, n2, z.ek);
    u.hp -= n; ev.push({ e: 'skoda', u: u.id, n, x: u.x, y: u.y });
    u.dmg = 0;
    if (u.hp <= 0) { u.m = 'ven'; u.out = 'malica'; u.vx = u.vy = 0; const k = n2 > 0 ? z : null; scoreOut(s, u, k?.ek); ev.push({ e: 'izlocen', u: u.id, x: u.x, y: u.y, ...(k ? { ek: k.ek, w: k.w } : {}) }); }
  }
  if (me && s.tdmg > me.st.naj) me.st.naj = s.tdmg;
  stage(s, 'obracun', any ? B.tCount : B.tCountNone);
}

/** Konec tekme, ko ostane največ ena stran (v vadbi, ko ni nikogar). */
function over(s, ev) {
  for (const t of s.teams) if (t.padla == null && !teamAlive(s, t.id)) t.padla = s.turn;
  const left = sidesAlive(s);
  if (left.length > (s.cfg.vadba ? 0 : 1)) return false;
  s.stage = 'konec'; s.clock = 0; s.active = -1; s.winner = left.length ? left[0] : -1;
  ev.push({ e: 'konec', winner: s.winner });
  return true;
}
/** Po obračunu: dvig vode (konec šihta) in morebiten zaboj, sicer takoj naslednja poteza. */
function event(s, ev) {
  s.dvig = s.cfg.voda && s.round > s.cfg.voda ? B.waterUp : 0;
  if (s.dvig) ev.push({ e: 'dvig', n: s.dvig });
  const crate = s.cfg.zaboji && s.round >= B.crateFrom && s.items.filter(i => i.k === 'zaboj').length < B.crateMax && int(s, 1, 100) <= s.cfg.zaboji && dropCrate(s, ev);
  if (!s.dvig && !crate) return false;
  s.dog = 1;
  stage(s, 'dogodek', B.tEvent);
  return true;
}

/** Konec koraka: ura in prehodi med stopnjami. */
export function stepTurn(s, ev) {
  if (s.stage !== 'poteza' || !(s.cfg.vadba || s.dej)) s.clock--;
  const u = activeUnit(s);
  switch (s.stage) {
    case 'priprava': if (s.clock <= 0) stage(s, 'poteza', s.cfg.tTurn); break;
    case 'poteza': case 'umik':
      if (!alive(u) || u.dmg > 0 || s.clock <= 0) settle(s, ev);
      break;
    case 'umiritev':
      if (s.clock <= 0) s.shots = [];
      if (s.clock <= 0 || (calm(s) && s.clock < secs(B.tSettleMax - B.tSettleMin))) { s.dog = 0; count(s, ev); }
      break;
    case 'obracun':
      if (s.clock > 0 || over(s, ev)) break;
      if (s.dog || !event(s, ev)) startTurn(s, ev);
      break;
    case 'dogodek':
      if (s.dvig && s.clock % 5 === 0) { s.water--; s.dvig--; }
      if (s.dvig || s.clock > 0 || (!calm(s) && s.clock > -secs(6))) break;
      if (s.units.some(q => q.dmg)) count(s, ev); else if (!over(s, ev)) startTurn(s, ev);
      break;
    default:
  }
}
/** Igralec sam konča potezo. */
export const endTurn = settle;
