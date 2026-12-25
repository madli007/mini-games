/* ALUMINIJADA — step.js: en korak igre (1/60 s): vnos { m: tipke, c: ukaz } → dogodki. Edina vstopna točka, ki spreminja stanje.
   Ukazi: orozje { id }, cas { n }, meri { a, p }, ogenj { a, p }, tarca { x, y, a: lega }, smer, konec. */
import { WEAPON, WEAPONS, orozje } from '../data/weapons.js';
import { alive, activeUnit, afterFire, canUse, endTurn, izloci, privzetoOrozje, stepTurn } from './turn.js';
import { DESNO, LEVO, moveUnit } from './unit.js';
import { attach as attachRope, moveRope } from './rope.js';
import { bodyDist, damageOf, dig, drop, explode, fireMelee, fireRay, flyShot, launch, okuzi, prebij, spawn } from './shots.js';
import { stepItems } from './items.js';
import { korakMisije } from './misija.js';
import { useTarget } from './target.js';
import { iztisni, odpri, pogasi, STANJA, vname, zge } from './posebna.js';
import { korakVozila, ukazVozila, zacniVoznjo } from './vozila.js';
import { koncajDejanje, korakDejanja, zacniDejanje } from './dejanje.js';
import { zazari } from './zar.js';
import { korakTrakov } from './trakovi.js';
import { int } from './rng.js';
import { B } from '../data/balance.js';
import { cos, facesRight, sin } from './trig.js';

function aim(s, u, t, c) {
  if (Number.isInteger(c.a)) {
    u.a = c.a & 1023;
    if (u.a !== 256 && u.a !== 768) u.dir = facesRight(u.a) ? 1 : -1; else if (s.misija?.str) u.dir = 1;      // na strelišču je strel odvisen samo od kota in moči
  }
  if (Number.isInteger(c.p)) t.p = Math.max(0, Math.min(100, c.p));
}

/** Strel po kavi je šibkejši. */
const sib = (s, q) => { if (s.kava) q.sib = 1; return q; };
const vzemi = (t, w) => { if (t.ammo[w.id] > 0) t.ammo[w.id]--; };
/** Po uporabi, ki ne konča poteze: prazno orožje zamenja Kovičnik (v kampanji prvo, ki ga ekipa ima). */
const vRoko = (s, t) => { if (!canUse(s, t.id, WEAPON[t.w])) t.w = privzetoOrozje(s, t); };

function fire(s, u, t, ev) {
  const w = orozje({ sib: s.kava }, t.w), ne = err => ev.push({ e: 'zavrnjeno', u: u.id, w: w.id, x: u.x, y: u.y, err });
  if (!canUse(s, t.id, w)) return;
  if (u.pos === 2 && ['padalo', 'vrv', 'vozilo'].includes(w.kind)) { ne('sistem se posodablja'); return; }
  if (w.kind === 'padalo') { if (u.m === 'zrak') { vzemi(t, w); odpri(s, u, w, ev); } else if (u.m === 'tla') ne('padalo se odpre v zraku'); return; }
  if (w.kind === 'vrv') {
    if (u.m === 'leti' || u.hooks < 0) return;      // po petem pripetju se je treba dotakniti tal
    const more = u.hooks > 0;                       // naslednja pripetja iste uporabe
    if (!attachRope(s, u, u.a, ev)) return;
    if (more) u.hooks--; else { if (t.ammo[w.id] > 0) t.ammo[w.id]--; u.hooks = B.ropeHooks - 1; }
    if (!u.hooks) u.hooks = -1;                     // to je zadnje pripetje
    return;
  }
  if (u.m !== 'tla' || w.cilj) return;                // orožja z mestom sproži ukaz tarca
  if (w.kind === 'stanje') { const err = STANJA[w.id](s, u, w, ev); if (err) ne(err); else { vzemi(t, w); if (w.nadaljuj) vRoko(s, t); else afterFire(s, w); } return; }
  if (s.caka) return;                                 // drugi strel s kavo počaka, da se vse umiri
  if (w.kind === 'vozilo') { const err = zacniVoznjo(s, u, w, ev); if (err) ne(err); else vzemi(t, w); return; }
  if (w.kind === 'dejanje') { vzemi(t, w); zacniDejanje(s, u, w, ev); return; }
  if (!s.salvo && t.ammo[w.id] > 0) t.ammo[w.id]--;
  if (w.kind === 'izstrelek') {
    spawn(s, sib(s, launch(s.T, w, u, u.a, t.p, t.fuse)));
    ev.push({ e: 'strel', u: u.id, w: w.id, x: u.x, y: u.y, a: u.a, p: t.p });
  } else if (w.kind === 'odlozeno') { spawn(s, sib(s, drop(s.T, w, u))); ev.push({ e: 'odlozeno', u: u.id, w: w.id, x: u.x, y: u.y }); } else if (w.kind === 'zarek') fireRay(s, u, w, u.a, ev);
  else if (w.kind === 'blizina') (w.profil ? iztisni : w.oblak ? pogasi : fireMelee)(s, u, w, u.a, ev);
  const left = (s.salvo || w.salvo || 1) - 1;
  if (left > 0) s.salvo = left; else afterFire(s, w);
}

function place(s, u, t, c, ev) {
  const w = WEAPON[t.w];
  if (!w?.cilj || u.m !== 'tla' || (s.caka && !w.nadaljuj) || !canUse(s, t.id, w) || !useTarget(s, u, w, c, ev)) return;
  vzemi(t, w);
  if (w.nadaljuj) vRoko(s, t); else afterFire(s, w);
}

/** Izstrelek se razleti na drobce v pahljači navzgor; naključje je iz stanja tekme. */
function burst(s, r, q, w, ev) {
  const d = w.drobci;
  ev.push({ e: 'razlet', w: w.id, x: r.x, y: r.y });
  for (let i = 0; i < d.n; i++) {
    const a = 256 + Math.round((i - (d.n - 1) / 2) * d.sir) + int(s, -12, 12), v = int(s, d.v[0], d.v[1]);
    spawn(s, { w: d.w, x: r.x, y: r.y, vx: cos(a) * v, vy: -sin(a) * v, t: 0, fuse: -1, own: q.own, out: 1, mir: 0, hop: 0, ...(q.sib ? { sib: 1 } : {}) });
  }
}

function command(s, u, c, ev) {
  const t = s.teams[u.team], str = s.misija?.str; if (str && (c.k === 'konec' || (c.k === 'cas' && str.cas))) return;
  if (s.dej?.v) { ukazVozila(s, u, c, ev); return; }
  if (s.dej) { if (c.k === 'ogenj' || c.k === 'konec') koncajDejanje(s, u, ev); return; }
  switch (c.k) {
    case 'orozje': if (!s.salvo && u.m !== 'vrv' && canUse(s, t.id, WEAPON[c.id])) { t.w = c.id; ev.push({ e: 'orozje', id: c.id }); } break;
    case 'cas': if (Number.isInteger(c.n)) t.fuse = Math.max(1, Math.min(5, c.n)); break;
    case 'meri': aim(s, u, t, c); break;
    case 'ogenj': aim(s, u, t, c); fire(s, u, t, ev); break;
    case 'tarca': place(s, u, t, c, ev); break;
    case 'smer': u.dir = -u.dir; u.a = (512 - u.a) & 1023; break;
    case 'konec': endTurn(s, ev); break;
    default:
  }
}

/** @returns {object[]} dogodki koraka za prikaz in zvok */
export function step(s, input) {
  const ev = [];
  if (s.stage === 'konec') return ev;
  const k = s.misija?.str ? 0 : (input?.m | 0) & 31, press = k & ~s.keys, u = activeUnit(s);
  s.keys = k; s.t++;
  // strelišče: ← → samo obrneta kovinarja
  if (s.misija?.str && s.stage === 'poteza' && alive(u) && (((input?.m & LEVO) && u.dir > 0) || ((input?.m & DESNO) && u.dir < 0))) { u.dir = -u.dir; u.a = (512 - u.a) & 1023; }
  if (input?.c && s.stage === 'poteza' && alive(u)) command(s, u, input.c, ev);
  else if (input?.c?.k === 'konec' && s.stage === 'umik') endTurn(s, ev);      // umik je mogoče končati prej
  korakTrakov(s, ev);
  const moves = s.stage === 'poteza' || s.stage === 'umik', vozi = !!s.dej?.v;
  for (const q of s.units) {
    if (q.m === 'ven') continue;
    const mine = moves && q === u && !vozi, kk = mine ? k : 0, pp = mine ? press : 0;       // med vožnjo ima tipke vozilo
    if (mine && s.dej) korakDejanja(s, q, kk, pp, ev);
    else if (q.m === 'vrv') moveRope(s, q, kk, pp, ev);
    else {
      const pada = q.m === 'pada', t = s.teams[q.team];
      moveUnit(s, q, kk, pp, ev);
      if (mine && s.stage === 'poteza' && q.m === 'zrak' && q.vy >= B.chuteAuto && t.w === 'padalo' && q.pos !== 2 && canUse(s, t.id, WEAPON.padalo)) { vzemi(t, WEAPON.padalo); odpri(s, q, WEAPON.padalo, ev); }
      if (pada && mine && q.m === 'tla') vRoko(s, t);
    }
    if (q.y - 9 > s.water) izloci(s, q, 'voda', ev);
  }
  if (vozi && s.dej) korakVozila(s, u, k, press, ev);
  const boom = [], gori = [];
  s.shots = s.shots.filter(q => {
    const hop = q.hop, r = flyShot(q, s);
    if (q.hop > hop) ev.push({ e: 'odboj', w: q.w, x: q.x, y: q.y, n: q.hop });
    if (q.gori && r?.k !== 'zid') gori.push(q);
    if (!r) return true;
    if (r.k === 'voda') ev.push({ e: 'pljusk', w: q.w, x: r.x, y: r.y });
    else if (r.k === 'zid') ev.push({ e: 'zidzadet', w: q.w, x: r.x, y: r.y });
    else if (r.k !== 'ven' && r.k !== 'dogorel') boom.push([r, q]);
    return false;
  });
  for (const q of gori) zge(s, q, orozje(q), ev);
  for (const [r, q] of boom) {
    const w = orozje(q);
    if (w.pas) { dig(s, { k: 'pas', x: Math.round(q.x), w: w.pas }); for (const i of s.items) i.mir = 0; ev.push({ e: 'izbris', w: w.id, x: q.x, y: r.y, l: w.pas }); }
    else if (w.okuzi) okuzi(s, r.x, r.y, w, s.units[q.own].team, ev);
    else if (w.prebija) prebij(s, r, q, w, ev);
    else if (w.drobci) burst(s, r, q, w, ev);
    else if (w.vrta) vname(s, r, q, w, ev);
    else { explode(s, r.x, r.y, w, ev, damageOf(w, q)); if (w.zar && r.k === 'tla') zazari(s, r.x, r.y, w.zar, s.units[q.own].team, WEAPONS.find(v => v.nebo?.w === w.id).id); }
  }
  for (const [x, y, w] of stepItems(s, bodyDist, ev)) explode(s, x, y, w, ev);
  stepTurn(s, ev);
  if (s.misija && korakMisije(s, ev)) endTurn(s, ev);
  return ev;
}
