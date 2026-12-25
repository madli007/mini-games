/* ALUMINIJADA — misija.js: okvir misij kampanje — postavitev iz podatkov (tudi vrste enot, zavezniki in okrepitve), cilji, pogoja za zvezdici, skripte med potezami, razlogi za neuspeh in posebni zaboji.
   Vse je v s.misija (čist JSON), ki v navadni tekmi ne obstaja. Igralec vodi ekipo 0. Potek kliče turn.js (skripte, izid) in step.js (korakMisije).
   Strelišče (dnevni izziv in naloge enega strela): pravila.strelisce = { veter: [po strelih], cas?: [vžigalnik po strelih] } → s.misija.str; brez hoje, ure in škode igralcu. Navadne misije polja nimajo.
   s.misija = { id, cilj, zvezdici, skripte, naj: največ potez ali 0, veter: [od, do], oz: { oznaka: enota }, skr: krog zadnje sprožitve po skriptah, pot: doseženih območij po ciljih,
     st: { potez, cas, pad, sodi, pob, izg, zab, sk, tek, res, skp }, konec: null | 'uspeh' | 'skripta', izid: null | 'uspeh' | razlog, z: biti zvezdic }. */
import { ENOTE } from '../data/kampanja/enote.js';
import { addItem } from './items.js';
import { dig } from './shots.js';
import { free, najHp, novaEnota } from './unit.js';

const alive = u => u.m !== 'ven', JAZ = 0;
const stran = (s, u) => s.teams[u.team].stran, moja = s => s.teams[JAZ].stran;
const enota = (s, oz) => s.units[s.misija.oz[oz]];
/** Je enota živa ali pa se po obračunu še vrne (šef v talini)? */
const ziva = u => !!u && (alive(u) || !!u.kop);

/* ---------- postavitev ---------- */
/** Prosta tla v stolpcu x med y0 in gladino, ali null. */
function tla(s, x, y0) { for (let j = Math.floor(y0); j < s.water - 4; j++) if (free(s.T, x, j) && !free(s.T, x, j + 1)) return j; return null; }
/** Najbližje mesto, kjer enota lahko stoji: na mestu, pod njim ali v najbližjem stolpcu s tlemi. */
export function prostoMesto(s, x, y) {
  const j = tla(s, x, y - 6); if (j != null) return [x, j];
  for (let d = 12; d < s.W; d += 12) for (const q of [x - d, x + d]) { if (q < 20 || q > s.W - 20) continue; const k = tla(s, q, 30); if (k != null && k < s.water - 24) return [q, k]; }
  return null;
}
function dodajEnoto(s, team, e, imena) {
  const [x, y] = prostoMesto(s, e.x, e.y) || [e.x, e.y], n = s.units.filter(u => u.team === team).length, v = e.vr || 'kovinar', hp = e.hp ?? ENOTE[v].hp;
  const u = novaEnota({ id: s.units.length, team, n, name: e.ime || (ENOTE[v].sef && v !== 'sef' && ENOTE[v].ime) || imena?.[n % imena.length] || ENOTE[v].ime, x, y, dir: e.smer || (x < s.W / 2 ? 1 : -1), hp });
  if (v !== 'kovinar') u.vr = v;
  if (hp !== s.cfg.hp) u.hpm = hp;
  if (ENOTE[v].tekocina != null) u.dom = [x, y];
  const or = e.or || ENOTE[v].orozja; if (or) u.or = or;                       // samo ta orožja iz zaloge ekipe
  if (e.fol || ENOTE[v].folija) u.fol = 1;
  if (e.vir) u.vir = { ek: null, n: e.vir };                                    // okužen že na začetku; škoda ne šteje nobeni ekipi
  if (e.obrat) u.ob = e.obrat;                                                 // kovinar drugega obrata v isti ekipi (samo videz)
  s.units.push(u); if (e.oz) s.misija.oz[e.oz] = u.id;
  return u;
}
/** Postavi enote in predmete na mesta iz podatkov; ekipe so že v s.teams, prva je igralčeva. */
export function postaviMisijo(s, d, teams) {
  const p = d.pravila || {};
  s.misija = {
    id: d.id, cilj: d.cilj, zvezdici: d.zvezdici, skripte: d.skripte || [], naj: p.najPotez || 0, ...(p.tema ? { tema: 1 } : {}), ...(p.strelisce ? { str: p.strelisce } : {}), veter: p.veter || [0, 0], oz: {}, skr: (d.skripte || []).map(() => 0), pot: d.cilj.map(() => 0),
    st: { potez: 0, cas: 0, pad: 0, sodi: 0, pob: 0, izg: 0, zab: 0, sk: 0, tek: 0, res: 0, skp: 0 }, konec: null, izid: null, z: 0,
  };
  [d.jaz, ...(d.drugi || [])].forEach((e, i) => { for (const u of e.enote) dodajEnoto(s, i, u, teams[i].imena); });
  for (const i of d.predmeti || []) {
    const { k, x, y, ...o } = i, z = addItem(s, k, x, y, { mir: 1, ...(k === 'zaboj' ? { v: i.v || 'cilj' } : {}), ...o }); if (i.cilj) z.dom = [x, y];
  }
  const id = [...new Set(s.teams.map(t => t.stran))]; s.strani = id.map(q => ({ id: q, i: 0, ekipe: s.teams.filter(t => t.stran === q).map(t => t.id) }));
}

/* ---------- cilji ---------- */
const krogKonec = s => s.teams.filter(t => !t.miruje && s.units.some(u => u.team === t.id && alive(u))).every(t => s.krog.includes(t.id));
/** Koliko celih krogov je mimo; med potezo zadnje ekipe še ne. */
const celih = s => s.round - (['obracun', 'dogodek', 'konec'].includes(s.stage) && krogKonec(s) ? 0 : 1);
const nasprotniki = s => s.units.filter(u => stran(s, u) !== moja(s) && ziva(u));
/** Še neprožene okrepitve, vezane na krog: misija »izloči vse« jih počaka. */
const prihajajo = s => s.misija.skripte.some((q, i) => !s.misija.skr[i] && q.ko.krog && q.naredi.some(n => n.k === 'okrepitev'));
const vsiZunaj = s => !nasprotniki(s).length && !prihajajo(s);
const ujeti = s => s.units.filter(u => u.vr === 'ujet' && alive(u)).length;
/** Igralčevi kovinarji, ki so že na cilju (cilj zgoraj) in jih ni več na karti. */
const zgoraj = s => s.units.filter(u => u.team === JAZ && u.out === 'resen').length, naKarti = s => s.units.some(u => u.team === JAZ && ziva(u));
const ujetih = s => s.units.filter(u => u.vr === 'ujet').length;
/** Napredek cilja: { ima, treba }. */
export function napredek(s, i) {
  const m = s.misija, c = m.cilj[i];
  switch (c.k) {
    case 'izloci': { if (c.kdo) return { ima: m.oz[c.kdo] == null || ziva(enota(s, c.kdo)) ? 0 : 1, treba: 1 }; const n = s.units.filter(u => stran(s, u) !== moja(s)).length, z = nasprotniki(s).length; return { ima: n - z, treba: n + (z || !prihajajo(s) ? 0 : 1) }; }
    case 'poberi': return { ima: m.st.pob, treba: c.n };
    case 'pridi': return { ima: m.pot[i], treba: c.mesta.length };
    case 'resi': return { ima: m.st.res, treba: c.n || ujetih(s) };
    case 'zgoraj': return { ima: zgoraj(s), treba: c.n || 1 };
    case 'varuj': case 'prezivi': return { ima: vsiZunaj(s) ? c.n : Math.min(c.n, celih(s)), treba: c.n };
    default: return { ima: 0, treba: 1 };
  }
}
const dosezen = (s, i) => { const c = s.misija.cilj[i], q = napredek(s, i); return q.ima >= q.treba && (c.k !== 'varuj' || ziva(enota(s, c.kdo))) && (!c.vsi || !ujeti(s) || (s.misija.naj > 0 && s.misija.st.potez >= s.misija.naj && s.stage !== 'poteza')) && (c.k !== 'zgoraj' || !naKarti(s)) && (c.k !== 'prezivi' || s.units.some(u => u.team === JAZ && alive(u))); };
const uspeh = s => s.misija.konec === 'uspeh' || s.misija.cilj.every((_, i) => dosezen(s, i));
/** Razlog neuspeha ali null: 'ekipa' | 'varovan' | 'ujet' | 'zaboj' | 'poteze' | 'skripta'. */
function neuspeh(s) {
  const m = s.misija;
  if (m.konec) return m.konec;
  if (!s.units.some(u => u.team === JAZ && alive(u))) return 'ekipa';
  if (m.cilj.some(c => c.k === 'varuj' && !ziva(enota(s, c.kdo)))) return 'varovan';
  if (m.cilj.some((c, i) => c.k === 'resi' && m.st.res + ujeti(s) < napredek(s, i).treba)) return 'ujet';
  if (m.st.zab && m.cilj.some(c => c.k === 'poberi' && m.st.pob + s.items.filter(i => i.cilj).length < c.n)) return 'zaboj';
  if (m.naj && m.st.potez >= m.naj) return 'poteze';
  return null;
}
const m_ima = (s, oz) => s.misija.oz[oz] != null;
/** Je pogoj za zvezdico (trenutno) izpolnjen? */
export function pogoj(s, q) {
  const { st } = s.misija;
  switch (q.k) {
    case 'brez-izgub': return !st.izg;
    case 'izgub': return st.izg <= q.n;
    case 'potez': return st.potez <= q.n;
    case 'krog': return s.round <= q.n;
    case 'cas': return st.cas <= q.n * 60;
    case 'brez-padca': return !st.pad;
    case 'tekocina': return st.tek >= q.n;
    case 'zdravje': return (enota(s, q.kdo)?.hp || 0) >= q.n;
    case 'zaboji': return st.pob >= q.n;
    case 'izlocen': return m_ima(s, q.kdo) && !ziva(enota(s, q.kdo));
    case 'izloceni': return vsiZunaj(s);
    case 'sodi': return st.sodi >= q.n;
    case 'reseni': { const l = s.units.filter(u => u.vr === 'ujet' && u.out === 'resen'); return l.length >= q.n && l.every(u => u.hp >= (q.hp || 0)); }
    case 'zgoraj': return zgoraj(s) >= q.n && (!q.zdravi || s.units.every(u => u.team !== JAZ || u.hp >= najHp(s, u)));
    case 'sam': return s.teams[JAZ].st.out >= q.n;
    case 'brez-skode': return !st.skp;
    default: return false;
  }
}
/** Po obračunu ali dogodku: ali je misije konec. Uspeh ima prednost pred neuspehom. */
export function izidMisije(s) {
  const m = s.misija, da = uspeh(s), ne = da ? null : neuspeh(s); if (!da && !ne) return null;
  m.izid = da ? 'uspeh' : ne; m.z = da ? 1 | (pogoj(s, m.zvezdici[0]) ? 2 : 0) | (pogoj(s, m.zvezdici[1]) ? 4 : 0) : 0;
  const n = s.teams.find(t => t.stran !== moja(s) && !t.miruje && s.units.some(u => u.team === t.id && alive(u)));
  return { zmaga: da ? moja(s) : n ? n.stran : -1, izid: m.izid, z: m.z };
}

/* ---------- skripte ---------- */
function izpolnjen(s, ko, krog) {
  const m = s.misija;
  if (ko.krog) return krog >= ko.krog;
  if (ko.izlocenih) return m.st.sk >= ko.izlocenih;
  if (ko.resenih) return m.st.res >= ko.resenih;
  if (ko.izlocen) return m_ima(s, ko.izlocen) && !ziva(enota(s, ko.izlocen));
  if (ko.zdravje) { const u = enota(s, ko.zdravje.kdo); return !ziva(u) || u.hp < ko.zdravje.pod; }
  return ko.cilj != null && dosezen(s, ko.cilj);
}
/** Okrepitev ne pride v kovinarja, ki že stoji tam. */
function prostX(s, x) { for (const d of [0, 18, -18, 36, -36, 54, -54]) if (x + d > 20 && x + d < s.W - 20 && !s.units.some(u => alive(u) && Math.abs(u.x - x - d) < 15)) return x + d; return x; }
const DEJANJA = {
  napis: (s, n, ev) => { ev.push({ e: 'napis', txt: n.txt, ...(n.zv ? { zv: n.zv } : {}) }); },
  zaboj: (s, n, ev) => { const i = addItem(s, 'zaboj', n.x, Math.max(-10, n.y - 130), { pad: 1, v: n.v, ...(n.w ? { w: n.w, n: n.n || 1 } : {}) }); ev.push({ e: 'zaboj', i: i.id, x: i.x, y: i.y, v: i.v }); },
  zaloga: (s, n) => { const a = s.teams[n.ekipa || 0].ammo; if (a[n.w] >= 0) a[n.w] += n.n; },
  okrepitev: (s, n, ev) => { for (const q of n.enote) { if (n.naj && s.units.filter(u => u.team === n.ekipa && u.vr === q.vr && alive(u)).length >= n.naj) continue; const e = { ...q, x: prostX(s, q.x) }, u = dodajEnoto(s, n.ekipa, e, n.imena); s.teams[n.ekipa].padla = null; ev.push({ e: 'prihod', u: u.id, x: u.x, y: u.y }); } },
  /** Enota tiho odide (tarča dnevnega izziva, ki je čas že potekel): ne šteje kot izločena. */
  umakni: (s, n, ev) => { const u = enota(s, n.kdo); if (u && alive(u)) { u.m = 'ven'; u.out = 'umik'; u.hp = u.dmg = u.vx = u.vy = 0; ev.push({ e: 'umaknjen', u: u.id, x: u.x, y: u.y }); } },
  gladina: (s, n) => { s.dvig += n.n; },
  veter: (s, n) => { s.misija.veter = [n.od, n.do]; },
  /** Rjavci med potezama podrejo most ali steno: krog { x, y, r } ali pas { x, w }. Oznako poteze da dig, zato ga Ctrl+Z v naslednji potezi vrne. */
  poseg: (s, n, ev) => { for (const { k = 'krog', ...o } of n.kje) { dig(s, { k, ...o }); ev.push({ e: 'poseg', x: o.x, y: o.y ?? s.water, r: o.r || o.w / 2 }); } for (const i of s.items) i.mir = 0; },
  konec: (s, n) => { s.misija.konec = n.uspeh ? 'uspeh' : 'skripta'; },
};
/** Med potezama sproži skripte po vrsti; krog = tisti, ki se bo začel ali še traja. Vrne, ali se je kaj zgodilo. */
export function sproziSkripte(s, ev) {
  const m = s.misija, mimo = krogKonec(s), krog = s.round + (mimo ? 1 : 0); let je = false;
  m.skripte.forEach((q, i) => {
    if (m.skr[i] ? !q.vsak || krog < m.skr[i] + q.vsak : !izpolnjen(s, q.ko, krog)) return;
    m.skr[i] = krog; je = true; for (const n of q.naredi) DEJANJA[n.k](s, n, ev);
  });
  if (je && mimo) for (const t of s.teams) if (!s.krog.includes(t.id)) s.krog.push(t.id);      // okrepitev izločene ekipe ne podaljša kroga, ki je že mimo
  return je;
}

/* ---------- štetje ---------- */
/** Dokončna izločitev (turn.js, izloci in propadla kopija). */
export function izlocen(s, u, voda) { const { st } = s.misija; if (u.team === JAZ) st.izg++; else if (stran(s, u) !== moja(s)) { st.sk++; if (voda) st.tek++; } }
/** Sme enota pobrati predmet? Posebni zaboj samo igralčeva ekipa, mirujoče enote nič. */
export const smePobrati = (s, u, i) => !s.teams[u.team].miruje && (!i.cilj || u.team === JAZ);
/** Posebni zaboj je padel v tekočino ali s karte: vrne se na začetno mesto; če je to že poplavljeno, je izgubljen. */
export function vrniZaboj(s, i, ev) {
  const [x, y] = i.dom;
  if (y > s.water - 6) { i.off = 1; s.misija.st.zab++; ev.push({ e: 'izgubljen', x: i.x, y: s.water }); return; }
  Object.assign(i, { x, y, vx: 0, vy: 0, mir: 0, pad: 0 }); ev.push({ e: 'vrnjen', x, y });
}
const vObmocju = (u, o) => u.m === 'tla' && u.x > o.x && u.x < o.x + o.w && u.y > o.y && u.y <= o.y + o.h;
/** Vsak korak: števci iz dogodkov, rešeni sodelavci in območja. Vrne true, ko so cilji izpolnjeni sredi igralčeve poteze. */
export function korakMisije(s, ev) {
  const m = s.misija, { st } = m, a = s.active < 0 ? null : s.units[s.active], igram = !!a && a.team === JAZ;
  for (const e of ev) {
    if (e.e === 'padec' && s.units[e.u].team === JAZ) st.pad++;
    else if (e.e === 'eksplozija' && e.w === 'sod') st.sodi++;
    else if (e.e === 'skoda' && s.teams[s.units[e.u].team].miruje && stran(s, s.units[e.u]) === moja(s)) st.skp += e.n;
    else if (e.e === 'poteza' && e.team === JAZ) st.potez++;
  }
  if (!igram || (s.stage !== 'poteza' && s.stage !== 'umik')) return false;
  if (s.stage === 'poteza') st.cas++;
  if (!alive(a)) return false;
  for (const u of s.units) if (u.vr === 'ujet' && alive(u) && Math.abs(u.x - a.x) < 16 && Math.abs(u.y - a.y) < 20) { u.m = 'ven'; u.out = 'resen'; u.dmg = 0; st.res++; ev.push({ e: 'resen', u: u.id, x: u.x, y: u.y }); }
  m.cilj.forEach((c, i) => { if (c.k === 'pridi' && m.pot[i] < c.mesta.length && vObmocju(a, c.mesta[m.pot[i]])) { m.pot[i]++; ev.push({ e: 'dosezeno', i: m.pot[i], x: a.x, y: a.y }); } });
  // cilj zgoraj: kovinar, ki pride v območje, gre z dvigalom naprej in ga na karti ni več; poteza se konča
  if (m.cilj.some(c => c.k === 'zgoraj' && !s.dej && !a.dmg && vObmocju(a, c))) { a.m = 'ven'; a.out = 'resen'; ev.push({ e: 'dosezeno', i: zgoraj(s), x: a.x, y: a.y }); return true; }
  return !s.dej && !a.dmg && uspeh(s);
}
