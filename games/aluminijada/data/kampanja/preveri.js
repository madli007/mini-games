/* ALUMINIJADA — preveri.js: preveriMisijo — seznam napak v zapisu misije (neznano orožje, enota, cilj, pogoj ali dejanje, mesto v tleh ali tekočini, cilj brez predmeta). Uporabljajo ga testi. */
import { WEAPON, WEAPONS } from '../weapons.js';
import { OBRAT } from '../obrati.js';
import { TEZAVNOST, ZNACAJI } from '../boti.js';
import { ENOTE } from './enote.js';
import { at, build } from '../../engine/terrain.js';
import { free } from '../../engine/unit.js';

const CILJI = ['izloci', 'poberi', 'pridi', 'resi', 'varuj', 'prezivi', 'zgoraj'], POGOJI = ['brez-izgub', 'izgub', 'potez', 'krog', 'cas', 'brez-padca', 'tekocina', 'zdravje', 'zaboji', 'izlocen', 'izloceni', 'sodi', 'brez-skode', 'reseni', 'zgoraj', 'sam'];
const S_STEVILOM = ['izgub', 'potez', 'krog', 'cas', 'tekocina', 'zdravje', 'zaboji', 'sodi', 'reseni', 'zgoraj', 'sam'], KO = ['krog', 'izlocen', 'izlocenih', 'resenih', 'zdravje', 'cilj'], DEJANJA = ['napis', 'zaboj', 'zaloga', 'okrepitev', 'gladina', 'veter', 'poseg', 'konec', 'umakni'];

/** Naloge z enim strelom (n-1) in dnevni izziv (d:2026-12-25) nimajo pogovora. */
export function preveriMisijo(d, map) {
  const n = [], ne = (da, t) => { if (!da) n.push(`${d?.id}: ${t}`); };
  if (!map) return [`${d?.id}: karte ${d?.karta} ni`];
  const T = build(map), ekipe = [d.jaz, ...(d.drugi || [])], okrepitve = (d.skripte || []).flatMap(q => q.naredi).filter(a => a.k === 'okrepitev'), oznake = new Set([...ekipe, ...okrepitve].flatMap(t => t.enote.map(e => e.oz)).filter(Boolean));
  const orozje = (w, kje) => ne(Object.hasOwn(WEAPON, w) && WEAPONS.some(q => q.id === w), `neznano orožje ${w} (${kje})`);
  const enota = (e, kje) => {
    ne(!e.vr || Object.hasOwn(ENOTE, e.vr), `neznana enota ${e.vr} (${kje})`); ne(!e.obrat || Object.hasOwn(OBRAT, e.obrat), `neznan obrat ${e.obrat} (${kje})`); for (const w of e.or || []) orozje(w, kje); if (!(e.x > 5 && e.x < map.W - 5 && e.y > 0)) { ne(0, `enota izven karte (${kje})`); return; }
    ne(free(T, e.x, e.y), `enota v tleh pri ${e.x}, ${e.y} (${kje})`); let y = e.y; while (y < map.H && free(T, e.x, y + 1)) y++; ne(y - e.y <= 40, `enota visi v zraku pri ${e.x}, ${e.y} (${kje})`); ne(y < map.voda - 9, `enota v tekočini pri ${e.x} (${kje})`);
  };
  const izziv = /^(n-\d{1,2}|d:\d{4}-\d{2}-\d{2})$/.test(d.id); ne(izziv || /^\d-\d$/.test(d.id), 'neveljavna oznaka'); if (izziv) ne(d.pravila?.strelisce?.veter?.length === d.pravila.najPotez, 'veter mora biti za vsak strel'); for (const k of ['ime', 'vrsta', 'seme', 'opis', 'namig']) ne(typeof d[k] === 'string' && d[k], 'manjka ' + k);
  if (!izziv) ne(d.pogovor?.prej?.length >= 2 && d.pogovor.prej.length <= 5 && d.pogovor.potem?.length >= 2 && d.pogovor.potem.length <= 5, 'pogovor mora imeti 2–5 vrstic');
  ekipe.forEach((t, i) => {
    const kje = i ? t.obrat : 'jaz'; ne(t.enote.length > 0 || okrepitve.some(a => a.ekipa === i), 'ekipa brez enot: ' + kje); for (const e of [t, ...okrepitve.filter(a => a.ekipa === i)].flatMap(q => q.enote)) { const or = e.or || ENOTE[e.vr]?.orozja; ne(!or || or.some(w => t.zaloga?.[w] != null), `enota ${e.vr || 'kovinar'} nima nobenega svojega orožja (${kje})`); } for (const w of Object.keys(t.zaloga || {})) orozje(w, kje); for (const e of t.enote) enota(e, kje);
    if (!i) return; ne(Object.hasOwn(OBRAT, t.obrat), 'neznan obrat ' + t.obrat); ne(t.miruje || (Object.hasOwn(TEZAVNOST, t.bot?.t || '') && Object.hasOwn(ZNACAJI, t.bot.z || '')), 'ekipa brez bota: ' + kje); if (t.bot?.cilj) ne(oznake.has(t.bot.cilj), 'bot kaže na neznano enoto');
    if (t.miruje) ne(t.enote.every(e => ENOTE[e.vr]?.miruje), 'v mirujoči ekipi je enota, ki hodi: ' + kje);
  });
  const posebnih = (d.predmeti || []).filter(i => i.cilj).length;
  for (const i of d.predmeti || []) { ne(['zaboj', 'mina', 'sod'].includes(i.k), 'neznan predmet ' + i.k); ne(!at(T, i.x, i.y) && i.y < map.voda - 6, `predmet v tleh ali tekočini pri ${i.x}, ${i.y}`); }
  ne(d.cilj?.length > 0, 'brez cilja'); ne(d.zvezdici?.length === 2, 'pogoja za zvezdici morata biti dva');
  for (const c of d.cilj || []) {
    ne(CILJI.includes(c.k), 'neznan cilj ' + c.k); if (c.kdo || c.k === 'varuj') ne(oznake.has(c.kdo), 'cilj kaže na neznano enoto ' + c.kdo);
    if (c.k === 'poberi') ne(c.n > 0 && posebnih >= c.n, 'premalo posebnih zabojev'); if (c.k === 'zgoraj') ne(c.w > 0 && c.h > 0, 'cilj brez območja'); if (c.k === 'pridi') ne(c.mesta?.length > 0, 'cilj brez območja');
    if (c.k === 'resi') ne(ekipe.some(t => t.enote.some(e => e.vr === 'ujet')), 'nikogar ni treba rešiti'); if (c.k === 'varuj' || c.k === 'prezivi') ne(c.n > 0, 'manjka število krogov');
    if (c.k === 'izloci' && !c.kdo) ne(ekipe.some((t, i) => i && t.stran), 'ni nasprotnika');
  }
  for (const q of d.zvezdici || []) { ne(POGOJI.includes(q.k), 'neznan pogoj ' + q.k); if (S_STEVILOM.includes(q.k)) ne(q.n > 0, `pogoj ${q.k} brez števila`); if (q.kdo) ne(oznake.has(q.kdo), 'pogoj kaže na neznano enoto ' + q.kdo); if (q.k === 'zaboji') ne(posebnih >= q.n, 'premalo zabojev za zvezdico'); }
  for (const q of d.skripte || []) {
    const ko = Object.keys(q.ko || {}); ne(ko.length === 1 && KO.includes(ko[0]), 'neznan pogoj skripte ' + ko); if (q.ko?.krog) ne(q.ko.krog >= 2, 'skripta lahko steče šele pred 2. krogom'); if (q.ko?.zdravje) ne(oznake.has(q.ko.zdravje.kdo), 'skripta kaže na neznano enoto'); if (q.ko?.izlocen) ne(oznake.has(q.ko.izlocen), 'skripta kaže na neznano enoto');
    for (const a of q.naredi) { ne(DEJANJA.includes(a.k), 'neznano dejanje ' + a.k); if (a.w) orozje(a.w, 'skripta'); if (a.k === 'zaloga' || a.k === 'okrepitev') ne(ekipe[a.ekipa || 0], 'skripta kaže na neznano ekipo'); for (const e of a.enote || []) enota(e, 'okrepitev'); if (a.k === 'poseg') ne(a.kje?.length && a.kje.every(o => (o.k === 'pas' ? o.x > 0 && o.w > 0 : o.x > 0 && o.y > 0 && o.r > 0)), 'poseg brez mesta'); }
  }
  return n;
}
