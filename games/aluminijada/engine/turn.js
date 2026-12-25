/* ALUMINIJADA — turn.js: potek tekme — stopnje poteze (priprava, poteza, umik, umiritev, obracun, dogodek, konec), vrstni red po straneh, veter,
   zaboji, dvig vode, statistika in zmagovalna stran. */
import { B } from '../data/balance.js';
import { WEAPON, WEAPONS } from '../data/weapons.js';
import { ENOTE } from '../data/kampanja/enote.js';
import { int } from './rng.js';
import { release } from './rope.js';
import { dropCrate, itemsCalm } from './items.js';
import { opeci } from './zar.js';
import { free, najHp } from './unit.js';
import { izidMisije, izlocen, prostoMesto, sproziSkripte } from './misija.js';
import { pozeni } from './trakovi.js';

export const secs = n => Math.round(n * 60);
export const alive = u => u.m !== 'ven';
export const teamAlive = (s, t) => s.units.some(u => u.team === t && alive(u));
export const activeUnit = s => (s.active < 0 ? null : s.units[s.active]);
export const sideOf = (s, u) => s.teams[u.team].stran;
/** Žive strani (id). */
export const sidesAlive = s => s.strani.filter(q => q.ekipe.some(t => teamAlive(s, t))).map(q => q.id);
/** Je na kateri strani več ekip? */
export const isTeamGame = s => s.strani.some(q => q.ekipe.filter(t => !s.teams[t].miruje).length > 1);
/** Ekipa, ki še pride na potezo; mirujoče (tarče, ujeti, stroji v kampanji) nikoli. */
export const igra = (s, t) => !t.miruje && teamAlive(s, t.id);
/** Enota na potezi ima v misiji lahko svoj seznam orožij (u.or); zaloga ostane last ekipe. */
function nePozna(s, t, w) { const u = activeUnit(s); return !!u?.or && u.team === t && !u.or.includes(w.id); }
/** Ima ekipa orožje in ali je v tem krogu že odprto? Ekipa, ki začne, v prvi potezi nima VPN. */
export const canUse = (s, t, w) => !!w && !(s.misija && nePozna(s, t, w)) && (s.teams[t].ammo[w.id] ?? 0) !== 0 && (s.cfg.vadba || !!s.misija || (s.round >= w.od && !(w.neprvi && s.turn === 1)));
/** Orožje, ki ga ekipa dobi v roko, ko njenega ni več: Kovičnik, v kampanji pa prvo, ki ga ima, ali nič (null). */
export function privzetoOrozje(s, t) { const u = s.misija && activeUnit(s); if (u?.or && u.team === t.id) return u.or.find(w => t.ammo[w] !== 0) ?? null; return !s.misija || t.ammo.kovicnik !== 0 ? 'kovicnik' : WEAPONS.find(w => t.ammo[w.id] !== 0)?.id ?? null; }

function stage(s, name, sec) { s.stage = name; s.clock = secs(sec); }

/** Naslednja poteza: strani se izmenjujejo (A1, B1, A2, B2 …), krog se konča, ko je bila vsaka živa ekipa vsaj enkrat na vrsti. */
export function startTurn(s, ev) {
  const live = s.teams.filter(t => igra(s, t)).map(t => t.id);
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
  const str = s.misija?.str;
  s.wind = str ? str.veter[(s.turn - 1) % str.veter.length] : s.misija ? int(s, s.misija.veter[0], s.misija.veter[1]) : int(s, -10, 10);
  s.salvo = 0; s.dej = null; s.kava = s.caka = 0;
  for (const u of s.units) if (u.pos === 2) u.pos = 0;                          // posodobitev velja eno potezo zadetega kovinarja
  if (s.units[s.active].pos) s.units[s.active].pos = 2;
  if (s.zidovi.length) s.zidovi = s.zidovi.filter(z => z.ek !== t.id && teamAlive(s, z.ek));      // Požarni zid stoji do naslednje poteze svoje ekipe
  if (s.cfg.vadba) s.units[s.active].hp = s.cfg.hp;
  if (str?.cas) t.fuse = str.cas[(s.turn - 1) % str.cas.length];
  if (!canUse(s, t.id, WEAPON[t.w])) t.w = privzetoOrozje(s, t);
  stage(s, 'priprava', str && s.misija.naj === 1 ? 0.4 : B.tReady);      // naloga z enim strelom: ponovitev je v manj kot sekundi
  ev.push({ e: 'poteza', team: t.id, u: s.active, wind: s.wind });
}

const calm = s => !s.shots.length && s.units.every(u => u.m === 'tla' || u.m === 'ven') && itemsCalm(s) && !s.trak;

function settle(s, ev) {
  const u = activeUnit(s);
  if (u?.m === 'vrv') release(u, ev);
  s.salvo = 0; s.dej = null; s.kava = s.caka = 0;
  stage(s, 'umiritev', B.tSettleMax);
}
/** Strel je oddan: ura potez se ustavi, začne se umik. Po prvem strelu s kavo poteza teče naprej, drugi počaka, da se vse umiri. */
export function afterFire(s, w) {
  s.salvo = 0;
  if (s.kava > 1 && s.stage === 'poteza') { s.kava = 1; s.caka = 1; const t = s.teams[activeUnit(s).team]; if (!canUse(s, t.id, WEAPON[t.w])) t.w = privzetoOrozje(s, t); return; }
  s.kava = s.caka = 0; pozeni(s); stage(s, 'umik', s.misija?.str ? 0.2 : w.umik ?? B.tRetreat);
}

/** Izločitev šteje ekipi, ki jo je povzročila, samo če je izločila nasprotnika. */
function scoreOut(s, u, ek, voda) { if (s.misija) izlocen(s, u, voda); if (ek != null && s.teams[ek].stran !== sideOf(s, u)) s.teams[ek].st.out++; }
/** Škoda gre v statistiko ekipe, ki jo je povzročila; po soigralcih ne šteje. stara = iz prejšnjih potez, v največ na potezo ne gre. */
function pripisi(s, u, n, ek, stara) {
  const t = s.teams[ek]; if (!t || !n) return;
  if (sideOf(s, u) !== t.stran) { t.st.dmg += n; if (activeUnit(s)?.team === ek && !stara) s.tdmg += n; } else if (u.team === ek) t.st.self += n;
}
/** Vsaka izločitev gre skozi to funkcijo. kako = 'voda' ali 'malica'; vzrok = { ek, w } poznejše škode (žar, virus), sicer ekipa na potezi.
    Kdor ima varnostno kopijo, se po obračunu vrne, zato izločitev do takrat ne šteje (e.kop). */
export function izloci(s, u, kako, ev, vzrok = null) {
  const ek = vzrok ? vzrok.ek : activeUnit(s)?.team ?? null;
  // kdor pade v vodo, pred obračunom izgine: škoda strela, ki ga je porinil, se prišteje tu
  if (kako === 'voda' && u.dmg > 0) pripisi(s, u, Math.min(u.hp, u.fol ? Math.round(u.dmg / 2) : u.dmg), activeUnit(s)?.team);
  // šefa in plavalca v kampanji tekočina ne izloči: šefu vzame nekaj zdravja, po obračunu pa se vrneta na začetno mesto
  const vzame = kako === 'voda' && s.misija ? ENOTE[u.vr]?.tekocina : null;
  if (vzame != null) { const ostane = u.hp - u.dmg - vzame; if (ostane > 0) { u.hpv = ostane; u.kop = u.dom; } }
  u.m = 'ven'; u.out = kako; u.hp = u.dmg = 0; u.rope = null; if (kako !== 'voda') u.vx = u.vy = 0; u.fol = u.pos = 0; u.vir = null;
  if (u.kop) u.krivec = { ek, w: vzrok?.w ?? null, voda: kako === 'voda' ? 1 : 0 }; else scoreOut(s, u, ek, kako === 'voda');
  const o = { ...(vzrok ? { ek, w: vzrok.w } : {}), ...(u.kop ? { kop: 1 } : {}), ...(u.hpv ? { vzame } : {}) };
  ev.push(kako === 'voda' ? { e: 'voda', u: u.id, x: u.x, y: s.water, ...o } : { e: 'izlocen', u: u.id, x: u.x, y: u.y, ...o });
}
/** Kam se vrne kopija z oznako (x, y): na prva prosta tla pri njej ali pod njo; null, če je spodaj samo voda. */
export function mestoKopije(s, x, y) { for (let j = Math.floor(y) - 6; j < s.water - 4; j++) if (free(s.T, x, j) && !free(s.T, x, j + 1)) return j; return null; }
/** Varnostne kopije po obračunu, pred preverjanjem konca tekme. */
function vrniKopije(s, ev) {
  for (const u of s.units) {
    if (u.m !== 'ven' || !u.kop) continue;
    const [x, y] = u.kop, z = u.krivec || { ek: null, w: null, voda: 0 }, [X, j] = u.hpv ? prostoMesto(s, x, y) || [x, null] : [x, mestoKopije(s, x, y)], hp = u.hpv ?? Math.min(najHp(s, u), WEAPON.kopija.vrne); delete u.hpv; u.kop = u.krivec = null;
    if (j == null) { scoreOut(s, u, z.ek, z.voda); ev.push({ e: 'propadla', u: u.id, x, y, ek: z.ek, w: z.w, voda: z.voda }); continue; }
    Object.assign(u, { x: X, y: j, px: X, py: j, from: j, m: 'tla', out: null, hp, dmg: 0, j: 0, skok: 0, climb: 0, hooks: 0, lx: null });
    ev.push({ e: 'obnovljen', u: u.id, x: X, y: j });
  }
}
/** Virus: škoda ob koncu kroga po enotah. */
const okuzeni = s => new Map(s.units.filter(u => alive(u) && u.vir).map(u => [u.id, { n: u.vir.n, ek: u.vir.ek, w: 'virus' }]));

function count(s, ev) {
  const a = activeUnit(s), me = a && s.teams[a.team], opekline = s.okuz ? okuzeni(s) : s.dog ? new Map() : opeci(s);      // žar škoduje enkrat na potezo, virus enkrat na krog
  let any = false; const krog = s.okuz; s.okuz = 0;
  for (const u of s.units) {
    if (u.lx != null) { const d = Math.round(Math.abs(u.x - u.lx)); u.lx = null; if (d > (s.rek?.d || 0)) s.rek = { u: u.id, d }; }
    const z = opekline.get(u.id);
    if (!u.dmg && !z) continue;
    if (!alive(u)) { u.dmg = 0; continue; }
    any = true;
    let d = u.dmg, p = z ? z.n : 0;                                   // škoda te poteze in škoda, ki jo je zakrivila morda druga ekipa
    if (u.fol) { const v = Math.round((d + p) / 2); d = Math.min(v, Math.round(d / 2)); p = v - d; u.fol = 0; ev.push({ e: 'strgana', u: u.id, x: u.x, y: u.y }); }
    const n1 = Math.min(u.hp, d), n2 = Math.min(u.hp - n1, p), n = n1 + n2;
    pripisi(s, u, n1, me?.id); if (z) pripisi(s, u, n2, z.ek, krog);
    u.hp -= n; ev.push({ e: 'skoda', u: u.id, n, x: u.x, y: u.y });
    u.dmg = 0;
    if (u.hp <= 0) izloci(s, u, 'malica', ev, n2 > 0 ? z : null);
  }
  if (me && s.tdmg > me.st.naj) me.st.naj = s.tdmg;
  stage(s, 'obracun', any ? B.tCount : B.tCountNone);
}

/** Konec tekme, ko ostane največ ena stran (v vadbi, ko ni nikogar). */
function over(s, ev) {
  vrniKopije(s, ev);
  for (const t of s.teams) if (t.padla == null && !teamAlive(s, t.id)) t.padla = s.turn;
  if (s.misija) {
    const r = izidMisije(s); if (!r) return false;
    s.stage = 'konec'; s.clock = 0; s.active = -1; s.winner = r.zmaga; ev.push({ e: 'konec', winner: r.zmaga, izid: r.izid, z: r.z });
    return true;
  }
  const left = sidesAlive(s);
  if (left.length > (s.cfg.vadba ? 0 : 1)) return false;
  s.stage = 'konec'; s.clock = 0; s.active = -1; s.winner = left.length ? left[0] : -1;
  ev.push({ e: 'konec', winner: s.winner });
  return true;
}
/** Po obračunu: dvig vode (konec šihta), morebiten zaboj in po zadnji potezi kroga virus, sicer takoj naslednja poteza. */
function event(s, ev) {
  s.dvig = s.cfg.voda && s.round > s.cfg.voda ? B.waterUp : 0;
  const skripta = s.misija ? sproziSkripte(s, ev) : false;
  if (s.dvig) ev.push({ e: 'dvig', n: s.dvig });
  const crate = s.cfg.zaboji && s.round >= B.crateFrom && s.items.filter(i => i.k === 'zaboj').length < B.crateMax && int(s, 1, 100) <= s.cfg.zaboji && dropCrate(s, ev);
  const zivi = s.teams.filter(t => igra(s, t));
  s.okuz = zivi.every(t => s.krog.includes(t.id)) && s.units.some(u => alive(u) && u.vir) ? 1 : 0;
  if (!s.dvig && !crate && !s.okuz && !skripta) return false;
  s.dog = 1;
  stage(s, 'dogodek', s.dvig || crate || skripta ? B.tEvent : 0.3);
  return true;
}

/** Konec koraka: ura in prehodi med stopnjami. */
export function stepTurn(s, ev) {
  if (s.stage !== 'poteza' || !(s.cfg.vadba || s.dej || s.misija?.str)) s.clock--;
  const u = activeUnit(s);
  switch (s.stage) {
    case 'priprava': if (s.clock <= 0) stage(s, 'poteza', s.cfg.tTurn); break;
    case 'poteza': case 'umik':
      if (s.dej?.v) break;                                                       // vozilo pelje do konca, tudi če je pilot zadet
      if (s.caka && calm(s)) s.caka = 0;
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
      if (s.okuz || s.units.some(q => q.dmg)) count(s, ev); else if (!over(s, ev)) startTurn(s, ev);
      break;
    default:
  }
}
/** Igralec sam konča potezo. */
export const endTurn = settle;
