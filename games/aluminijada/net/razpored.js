/* ALUMINIJADA — razpored.js: sedeži v lobbyju — kdo je v kateri ekipi in na kateri strani. Izbiro igralca potrdi host, ob sporu velja prva; prazna mesta dobijo boti. Čista logika.
   Razpored je { izbire: [[uid, { obrat?, stran? }] …] } po vrsti potrditve; vse drugo se vsakič izračuna iz njega, prisotnih igralcev in nastavitev. */
import { OBRATI, OBRAT } from '../data/obrati.js';
import { TEZAVNOST } from '../data/boti.js';
import { MAX_IME, POSTAVITVE, veljavne } from '../play/nastavitve.js';

const NAJ = 10;
/** TV in gledalci nimajo sedeža, tudi če jih kdo poda (sicer room.seatPlayers()). */
const brezTV = l => l.filter(p => !p.device && !p.watching);
export const prazen = () => ({ izbire: [] });
/** Nastavitve hosta za sobo: privzete vrednosti; pravila tekme (kovinarji, čas …) preveri play/nastavitve.js. */
export const privzeteNast = () => ({ postavitev: 'vsi', mest: 4, tez: 'kovinar' });
const beri = r => new Map((Array.isArray(r?.izbire) ? r.izbire : []).filter(q => Array.isArray(q) && q[1] && typeof q[1] === 'object'));

/** Postavitev, v katero gredo vsi igralci: premajhna se zamenja z naslednjo dovolj veliko. n = število mest. */
export function postavitevZa(nast, vseh) {
  const ljudi = Math.min(NAJ, vseh);
  let p = POSTAVITVE.find(q => q.id === nast?.postavitev) || POSTAVITVE[0];
  if (p.n && p.n < ljudi) p = POSTAVITVE.find(q => q.n >= ljudi && q.n >= p.n);
  if (p.id === 'skupaj' && ljudi >= NAJ) p = POSTAVITVE[0];
  const mest = Number.isInteger(nast?.mest) ? nast.mest : 4;
  return { p, n: p.n || Math.min(NAJ, Math.max(2, mest, ljudi + (p.id === 'skupaj' ? 1 : 0))) };
}
/** Strani, med katerimi igralec izbira; prazno, kadar izbire ni (vsi proti vsem, skupaj proti botom). */
export function izbiraStrani(p, n) {
  if (!p.stran) return [0, 1, 2, 3, 4];
  return p.n ? [...new Set(Array.from({ length: n }, (_, i) => p.stran(i)))] : [];
}
const prostorStrani = (p, n, stran) => (p.n ? Array.from({ length: n }, (_, i) => p.stran(i)).filter(q => q === stran).length : NAJ);

/** Host potrdi izbiro igralca; kar je že zasedel kdo drug, ostane njemu. Vrne nov razpored. */
export function potrdi(r, uid, izbira, vsi, nast) {
  const igralci = brezTV(vsi);
  const m = beri(r), tu = new Set(igralci.map(q => q.id)); for (const id of m.keys()) if (!tu.has(id)) m.delete(id);
  if (!tu.has(uid) || !izbira) return { izbire: [...m] };
  const { p, n } = postavitevZa(nast, igralci.length), moja = { ...m.get(uid) }, drugi = [...m].filter(([id]) => id !== uid).map(q => q[1]);
  if (Object.hasOwn(OBRAT, izbira.obrat) && !drugi.some(q => q.obrat === izbira.obrat)) moja.obrat = izbira.obrat;
  if (izbiraStrani(p, n).includes(izbira.stran) && drugi.filter(q => q.stran === izbira.stran).length < prostorStrani(p, n, izbira.stran)) moja.stran = izbira.stran;
  m.set(uid, moja); return { izbire: [...m] };
}

/** Končna mesta: [{ uid | null, ime, obrat, stran, bot: '' | težavnost }] in uporabljena postavitev. */
export function uredi(r, igralci, nast) {
  const ljudje = brezTV(igralci).slice(0, NAJ), m = beri(r), { p, n } = postavitevZa(nast, ljudje.length), mesta = Array(n).fill(null), strani = izbiraStrani(p, n);
  const vrsta = [...m.keys()].map(id => ljudje.find(q => q.id === id)).filter(Boolean).concat(ljudje.filter(q => !m.has(q.id)));
  const zeli = q => { const v = m.get(q.id)?.stran; return strani.includes(v) ? v : null; };
  const daj = (q, i) => { mesta[i] = { uid: q.id, ime: String(q.nickname || '').slice(0, MAX_IME), stran: zeli(q) ?? i % 2 }; };
  const cakajo = vrsta.filter(q => { if (!p.n || zeli(q) == null) return true; const i = mesta.findIndex((v, k) => !v && p.stran(k) === zeli(q)); if (i < 0) return true; daj(q, i); return false; });
  for (const q of cakajo) daj(q, mesta.indexOf(null));
  const zasedeni = new Set(); for (const v of mesta) { const o = v && m.get(v.uid)?.obrat; if (Object.hasOwn(OBRAT, o || '') && !zasedeni.has(o)) { v.obrat = o; zasedeni.add(o); } }
  const prost = () => { const o = OBRATI.find(q => !zasedeni.has(q.id)).id; zasedeni.add(o); return o; };
  const stevilo = [0, 0, 0, 0, 0]; for (const v of mesta) if (v) stevilo[v.stran]++;
  const bot = Object.hasOwn(TEZAVNOST, nast?.tez || '') ? nast.tez : 'kovinar';
  mesta.forEach((v, i) => {
    if (v) { v.obrat ||= prost(); v.bot = ''; return; }
    // »po meri«: boti izravnajo uporabljeni strani
    const s = stevilo.reduce((a, k, j) => ((j < 2 || k) && k < stevilo[a] ? j : a), stevilo.findIndex((k, j) => j < 2 || k)); stevilo[s]++;
    mesta[i] = { uid: null, ime: '', obrat: prost(), stran: s, bot };
  });
  const c = veljavne({ v: 4, ...nast, postavitev: p.id, ekipe: mesta.map(v => ({ obrat: v.obrat, ime: v.ime, bot: v.bot, stran: v.stran })) });
  mesta.forEach((v, i) => { v.stran = c.strani[i]; });
  return { p, n, strani, mesta, c };
}

/** Podatki za začetek tekme: cfg za createGame in zaklenjeni sedeži; bot ob igralcu je njegov namestnik, če odide. */
export function sedezi(r, igralci, nast, seme) {
  const { mesta, c } = uredi(r, igralci, nast), cfg = { ...c.tekma(), seed: seme };
  const znacaji = ['napadalen', 'previden', 'zbiralec'];
  return { cfg, sedezi: mesta.map((v, i) => ({ uid: v.uid, ime: v.ime, obrat: v.obrat, stran: v.stran, bot: cfg.teams[i].bot || { t: 'kovinar', z: znacaji[i % 3] } })) };
}
/** Host premeša igralce po straneh; izbrani obrati ostanejo. nakljucje() → [0, 1). */
export function premesaj(r, igralci, nast, nakljucje = Math.random) {
  const { p, n } = postavitevZa(nast, igralci.length), m = beri(r); if (!izbiraStrani(p, n).length) return r;
  const s = p.n ? Array.from({ length: n }, (_, i) => p.stran(i)) : igralci.map((_, i) => i % 2);
  for (let i = s.length - 1; i > 0; i--) { const j = Math.floor(nakljucje() * (i + 1)); [s[i], s[j]] = [s[j], s[i]]; }
  return { izbire: igralci.slice(0, NAJ).map((q, i) => [q.id, { ...m.get(q.id), stran: s[i] }]) };
}
