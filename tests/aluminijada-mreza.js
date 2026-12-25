// Testi: Aluminijada, mreža — protokol tekme na navideznem omrežju z umetno uro (zakasnitev, izguba, podvojena in zamenjana sporočila, odhodi, vrnitve, dva hosta), brez brskalnika.
import { createRegister } from '../games/aluminijada/engine/lastna.js';
import { createKarte } from '../games/aluminijada/net/karte.js';
import { createSeja, CAS, VZKLIKI } from '../games/aluminijada/net/protokol.js';
import { Trak, ocisti } from '../games/aluminijada/net/trak.js';
import { potrdi, prazen, sedezi, uredi } from '../games/aluminijada/net/razpored.js';
import { doPoteze } from '../games/aluminijada/play/vrsta.js';
import { Bot } from '../games/aluminijada/play/viri.js';
import { karta, MAPS } from '../games/aluminijada/data/maps/index.js';
import { OBRATI } from '../games/aluminijada/data/obrati.js';
import { WEAPONS } from '../games/aluminijada/data/weapons.js';
import { clone, createGame } from '../games/aluminijada/engine/state.js';
import { step } from '../games/aluminijada/engine/step.js';
import { hashGame } from '../games/aluminijada/engine/hash.js';
import { activeUnit } from '../games/aluminijada/engine/turn.js';
import { int, next, seedOf } from '../games/aluminijada/engine/rng.js';
import { LEVO, DESNO, SKOK, GOR } from '../games/aluminijada/engine/unit.js';
import { createZapis, vnosi, zapisi } from '../games/aluminijada/engine/zapis.js';

/** Hiter igralec brez premisleka: malo hodi, izbere orožje, ustreli in včasih konča umik. */
function igralec(r) {
  let t = -1, m = 0, cakaj = 0, faza = 0;
  return { vrsta: 'clovek', korak(s) {
    if (s.turn !== t) { t = s.turn; faza = 0; cakaj = int(r, 20, 90); m = [0, LEVO, DESNO, DESNO | GOR][int(r, 0, 3)]; }
    if (s.stage === 'umik') return { m: int(r, 0, 1) ? LEVO : DESNO, c: int(r, 0, 60) ? null : { k: 'konec' } };
    if (s.stage !== 'poteza') return null;
    if (cakaj-- > 0) return { m: m | (int(r, 0, 30) ? 0 : SKOK), c: cakaj % 3 ? null : { k: 'meri', a: int(r, 0, 1023), p: int(r, 30, 100) } };
    cakaj = int(r, 5, 50);
    if (faza++ % 2 === 0) return { m: 0, c: { k: 'orozje', id: WEAPONS[int(r, 0, WEAPONS.length - 1)].id } };
    const u = activeUnit(s); return { m: 0, c: int(r, 0, 4) ? { k: 'ogenj', a: int(r, 0, 1023), p: int(r, 40, 100) } : { k: 'tarca', x: Math.round(u.x) + int(r, -60, 60), y: Math.round(u.y) - int(r, 20, 60), a: int(r, 0, 7) } };
  } };
}
/** Igralec za preizkus orožja: do kroga krog poteze hitro konča, nato uporabi orožje id; dron vodi gor in v stran, po kavi še dvakrat ustreli. */
function preizkusnik(r, id, krog) {
  let n = 0, t = -1;
  return { vrsta: 'clovek', korak(s) {
    if (s.turn !== t) { t = s.turn; n = 0; } if (s.stage !== 'poteza') return s.stage === 'umik' ? { m: 0, c: { k: 'konec' } } : null; n++;
    if (s.dej) return { m: (n >> 5) & 1 ? GOR | DESNO : GOR, c: n > 330 ? { k: 'ogenj' } : null }; if (s.caka || n % 25) return { m: 0, c: null }; const w = s.teams[activeUnit(s).team].w, k = n / 25;
    if (s.round < krog || k > 14) return { m: 0, c: { k: 'konec' } }; if (k === 1) return { m: 0, c: { k: 'orozje', id } }; if (s.kava === 2 && w === id) return { m: 0, c: { k: 'orozje', id: 'kovicnik' } }; return { m: 0, c: { k: 'ogenj', a: int(r, 180, 330), p: int(r, 60, 100) } };
  } };
}
/** Supabase Realtime med prenosom preuredi ključe objektov, zato jih navidezna mreža vedno obrne: odtis ne sme biti odvisen od vrstnega reda. */
const premesaj = (k, v) => (v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).reverse()) : v);
/** Navidezna soba: ljudi naprav (u0 je host) in boti do `ekip`. Vsaka pošiljka gre skozi JSON kot v resnici. */
export function svet({ seme, ljudi = 3, ekip = 3, izguba = 0, dvojno = 0, zamik = [20, 60], o = {}, pravi = false, strani = null, karta = 's1', clovek = igralec, lastna = null }) {
  const r = { rng: seedOf('mreza:' + seme) }, W = { t: 0, q: [], n: new Map(), host: 'u0', tu: [], opozorila: [], poslano: {}, bajtov: {}, blok: null, r };
  const ustvari = u => ({
    cfg: { map: lastna ? (W.n.get(u).reg.ima(W.lastna) ? W.lastna : 's1') : karta, seed: seme, units: 2, hp: 100, tTurn: 15, voda: 3, mine: 1, zaboji: 70, ...o, teams: Array.from({ length: ekip }, (_, i) => ({ obrat: OBRATI[i].id, ime: '', stran: strani ? strani[i] : i, imena: OBRATI[i].imena })) },
    sedezi: Array.from({ length: ekip }, (_, i) => ({ uid: i < ljudi ? 'u' + i : null, ime: 'I' + i, obrat: OBRATI[i].id, stran: strani ? strani[i] : i, bot: { t: 'kovinar', z: 'previden' } })),
  });
  W.dodaj = (u, opt = {}) => {
    // vsaka naprava ima svoj register kart; karto igralca na začetku pozna samo host
    const n = { u, shr: null, konec: 0, star: 0, vzk: [], skoki: 0, koraki: 0, reg: createRegister(), zavrnjeno: [], prisla: null }, send = (t, q) => W.poslji(u, t, q);
    if (lastna && !W.lastna) W.lastna = n.reg.dodaj(lastna).karta.id;
    n.karte = createKarte({ register: n.reg, poslji: send, uid: u, hostId: () => W.host, present: () => W.tu, now: () => W.t, prisla: () => { n.prisla = W.t; }, zavrnjena: b => n.zavrnjeno.push(b) });
    W.n.set(u, n);
    n.seja = createSeja({
      uid: u, gid: 'g', hostId: () => W.host, present: () => W.tu, now: () => W.t, ura: () => W.t, ustvari: () => ustvari(u), karte: n.karte, clovek: clovek(r),
      bot: (s, q) => (pravi ? new Bot(s, q.bot, {}) : { ...igralec(r), vrsta: 'bot', misli() {} }), shrani: g => { n.shr = JSON.stringify(g); }, naKonec: () => { n.konec++; }, naStar: () => { n.star++; }, opozori: t => W.opozorila.push(`${u}: ${t}`),
      send, ...opt,
    });
    n.seja.prikazi({ pred() {}, po() { n.koraki++; }, zamenjan() { n.skoki++; }, vodja() {}, vzklik: (i, e) => n.vzk.push([i, e]) });
    W.n.set(u, n); if (!W.tu.includes(u)) W.tu.push(u); return n;
  };
  W.poslji = (u, t, q) => {
    const m = JSON.stringify(q); W.poslano[u] = (W.poslano[u] || 0) + 1; W.bajtov[u] = (W.bajtov[u] || 0) + m.length + 90; W.naPoslano?.(u, t, q, m.length);
    for (const za of W.n.keys()) for (let k = next(r) < dvojno ? 2 : 1; k > 0; k--) if (za !== u && next(r) >= izguba && !W.blok?.(t, u, za)) W.q.push({ ob: W.t + zamik[0] + next(r) * (zamik[1] - zamik[0]), za, t, m, od: u });
  };
  /** Naprava izgine: tiho (izguba povezave) ali se poslovi. */
  W.odide = (u, tiho = true) => { if (!tiho) W.n.get(u).seja.zapusti(); W.n.delete(u); W.tu = W.tu.filter(x => x !== u); if (W.host === u) W.menjava = W.t + (tiho ? 5000 : 50); };
  W.korak = (ms = 50) => {
    W.t += ms;
    const zdaj = W.q.filter(m => m.ob <= W.t).sort((a, b) => a.ob - b.ob); W.q = W.q.filter(m => m.ob > W.t);
    for (const m of zdaj) { const n = W.n.get(m.za), q = JSON.parse(m.m, premesaj); if (m.t === 'karta' || m.t === 'dajkarto') n?.karte.onMessage(m.t, q, m.od); else n?.seja.onMessage(m.t, q, m.od); }
    if (W.menjava && W.t >= W.menjava) { W.menjava = 0; if (!W.tu.includes(W.host)) W.host = W.tu[0]; }
    for (const n of [...W.n.values()]) { n.karte.tick(); n.seja.tick(); }
  };
  W.teci = (stop, naj = 20 * 60 * 1000) => { const k = W.t + naj; while (!stop() && W.t < k) W.korak(); return stop(); };
  W.seje = () => [...W.n.values()].map(n => n.seja);
  W.konec = () => W.seje().every(n => n.konec);
  W.enako = () => new Set(W.seje().map(n => n.odtis)).size === 1;
  W.opis = () => W.seje().map(n => `${n.poteza}/${n.epoha}/${n.mandat} ${n.s?.stage} ${n.odigranih}/${n.korakov} ${n.vodja}`).join(' | ');
  for (let i = 0; i < ljudi; i++) W.dodaj('u' + i);
  return W;
}

export function aluminijadaMrezaTests(test, { eq, ok }) {
  const T = (name, f) => test('aluminijada mreza: ' + name, f), D = (name, f) => test('aluminijada mreza dolgo: ' + name, f);
  const konec = (W, opis = '') => { ok(W.teci(W.konec), `${opis} ni konca po ${W.t / 1000} s: ${W.opis()}`); ok(W.enako(), `${opis} različni odtisi`); eq(W.opozorila, [], opis); };
  const vodi = (W, u, stopnja = 'poteza') => W.teci(() => { const n = W.n.get(u).seja; return n.vir.vrsta === 'clovek' && n.s.stage === stopnja && n.odigranih > 150; });
  const drugje = (W, u) => W.seje().find(n => n !== W.n.get(u)?.seja);

  /* ---------- čista logika ---------- */
  T('ukaze očisti ena funkcija: NaN, neskončno, neznano orožje in neznan ukaz padejo', () => {
    for (const c of [null, 5, {}, { k: 'x' }, { k: 'orozje', id: 'bomba' }, { k: 'orozje', id: 'constructor' }, { k: 'orozje' }, { k: 'ogenj', a: NaN, p: 5 }, { k: 'ogenj', a: 1, p: Infinity }, { k: 'meri', a: '5' }, { k: 'tarca', x: NaN, y: 1 }, { k: 'tarca', x: 1 }, { k: 'cas', n: 'a' }]) eq(ocisti(c), null, JSON.stringify(c));
    eq(ocisti({ k: 'ogenj', a: -1, p: 300, x: 1 }), { k: 'ogenj', a: 1023, p: 100 }); eq(ocisti({ k: 'meri', a: 1024.4, p: -3 }), { k: 'meri', a: 0, p: 0 });
    eq(ocisti({ k: 'tarca', x: 10.6, y: -3.2, a: 9 }), { k: 'tarca', x: 11, y: -3, a: 1 }); eq(ocisti({ k: 'cas', n: 9 }), { k: 'cas', n: 5 }); eq(ocisti({ k: 'konec', x: 1 }), { k: 'konec' });
  });
  T('trak: paketi v poljubnem prekrivanju dajo isti zapis, vrzel in pokvarjen paket se zavrneta', () => {
    const r = { rng: 5 }, a = new Trak(), b = new Trak(), z = createZapis(), p = igralec(r), s = createGame(MAPS.s1, { seed: 1, teams: [{ obrat: 'llt', imena: [] }, { obrat: 'pcp', imena: [] }] });
    for (let i = 0; i < 700; i++) { const v = p.korak(s); a.dodaj(v); const w = a.vnos(i); zapisi(z, w); step(s, w); if (i % 6 === 5) { const n = b.sprejmi(JSON.parse(JSON.stringify(a.paket(Math.max(0, i - 25))))); eq(n, 6); } }
    b.sprejmi(a.paket(600)); eq(b.zapis(), a.zapis()); eq([...vnosi(b.zapis())], [...vnosi(z)]);
    eq(b.sprejmi({ od: 9999, m: [], c: [] }), 'vrzel');
    for (const q of [null, {}, { od: -1, m: [], c: [] }, { od: 0, m: [[0, 1e9]], c: [] }, { od: 0, m: [[0, 0.5]], c: [] }, { od: 0, m: [5], c: [] }]) eq(b.sprejmi(q), 'slab');
    ok(a.enak(b)); const c = new Trak(); c.dodaj({ m: 1 }); ok(!a.enak(c));
  });
  T('vrstni red: čez koliko potez sem na vrsti, se ujema z motorjem', () => {
    const s = createGame(MAPS.m1, { seed: 3, units: 2, teams: [0, 1, 0, 1, 1].map((q, i) => ({ obrat: OBRATI[i].id, stran: q, imena: [] })) }), odtis = hashGame(s), red = [];
    const nap = s.teams.map(t => doPoteze(s, t.id)); eq(hashGame(s), odtis, 'stanja ne spremeni');
    const q = clone(s); for (let t = 0; t < 12; t++) { red.push(q.units[q.active].team); const st = q.turn; for (let i = 0; i < 9000 && q.turn === st; i++) step(q, q.stage === 'poteza' ? { m: 0, c: { k: 'konec' } } : null); }
    nap.forEach((n, i) => eq(red.indexOf(i), n, 'ekipa ' + i)); eq(doPoteze(s, -1), -1);
  });
  T('prevzem sredi poteze: bot počaka na tla, spusti vrv in nadaljuje; po strelu ne naredi nič', () => {
    const s = createGame(MAPS.m1, { seed: 4, teams: [{ obrat: 'llt', imena: [] }, { obrat: 'pcp', imena: [] }] }); while (s.stage !== 'poteza') step(s, null);
    const u = activeUnit(s); u.y -= 60; u.m = 'zrak'; u.vy = 0;
    const b = new Bot(s, { t: 'vajenec', z: 'previden' }, {}), t = s.turn; let n = 0;
    while (s.turn === t && n++ < 6000) { b.misli(1000); step(s, b.korak(s)); }
    ok(n < 3000, 'poteza ni stekla do ure: ' + n);
    while (s.stage !== 'poteza') step(s, null); step(s, { m: 0, c: { k: 'ogenj', a: 200, p: 50 } }); eq(s.stage, 'umik');
    const c = new Bot(s, { t: 'vajenec', z: 'previden' }, {}); eq(c.korak(s), null); ok(!c.misliSe);
  });

  /* ---------- razpored ---------- */
  T('razpored: prva izbira velja, prosti dobijo mesto, boti zapolnijo', () => {
    const L = ['a', 'b', 'c'].map(id => ({ id, nickname: 'Ime' + id })), nast = { postavitev: '2v2', mest: 4, tez: 'mojster' };
    let r = prazen(); r = potrdi(r, 'b', { obrat: 'ft', stran: 1 }, L, nast); r = potrdi(r, 'a', { obrat: 'ft', stran: 1 }, L, nast); r = potrdi(r, 'c', { stran: 1 }, L, nast);
    const v = uredi(r, L, nast), kje = id => v.mesta.find(m => m.uid === id); eq(v.mesta.length, 4);
    eq(kje('b').obrat, 'ft'); ok(kje('a').obrat !== 'ft', 'obrat ostane prvemu'); eq([kje('a').stran, kje('b').stran], [1, 1], 'stran ima dve mesti'); eq(kje('c').stran, 0, 'tretji gre na drugo stran');
    eq(new Set(v.mesta.map(m => m.obrat)).size, 4); eq(v.mesta.filter(m => !m.uid).length, 1);
    const q = sedezi(r, L, nast, 'seme'); eq(q.cfg.teams.length, 4); eq(q.cfg.teams.map(t => t.stran), q.sedezi.map(m => m.stran)); eq(q.sedezi.filter(m => m.uid).map(m => m.ime).sort(), ['Imea', 'Imeb', 'Imec']); eq(q.sedezi.find(m => !m.uid).bot.t, 'mojster');
  });
  T('razpored: 1–10 ljudi v vseh postavitvah, ista vsebina pri vseh, nihče brez mesta', () => {
    for (let n = 1; n <= 10; n++) for (const postavitev of ['vsi', '2v2', '3v3', '4v4', '5v5', '2v2v2', 'skupaj', 'meri', 'x']) for (const mest of [2, 4, 10, NaN]) {
      const L = Array.from({ length: n }, (_, i) => ({ id: 'i' + i, nickname: 'N' + i })), nast = { postavitev, mest }; let r = prazen(); L.forEach((p, i) => { r = potrdi(r, p.id, { stran: i % 3, obrat: OBRATI[(i * 3) % 10].id }, L, nast); });
      const q = sedezi(JSON.parse(JSON.stringify(r)), L, nast, 1), op = `${n} ${postavitev} ${mest}`; eq(q.sedezi.filter(m => m.uid).length, n, op); ok(new Set(q.sedezi.map(m => m.stran)).size > 1, op + ' strani');
      eq(q.sedezi.map(m => m.obrat), q.cfg.teams.map(t => t.obrat), op); ok(q.sedezi.every(m => m.bot?.t), op); if (mest === 2 && n % 4 === 1) createGame(karta(q.cfg.map), q.cfg);
    }
  });

  /* ---------- omrežje ---------- */
  T('mirna tekma treh naprav z botom: enak konec, brez prevzemov, promet vodje pod mejo', () => {
    const vrste = {}, W = svet({ seme: 'mir', ljudi: 3, ekip: 4, o: { tTurn: 30 } }), okno = {}; let naj = 0, najB = 0, posnetek = 0;
    W.naPoslano = (u, t, q, b) => { vrste[t] = (vrste[t] || 0) + 1; const k = u + Math.floor(W.t / 5000); (okno[k] ||= [0, 0])[0]++; okno[k][1] += b + 90; naj = Math.max(naj, okno[k][0] / 5); najB = Math.max(najB, okno[k][1] / 5); if (t === 'posnetek') posnetek = Math.max(posnetek, b); };
    konec(W); eq(W.seje().map(n => n.stevec.prevzemov), [0, 0, 0]); ok(!vrste.prevzem, 'prevzemov ni');
    ok(naj <= 12, `${naj} sporočil na sekundo`); ok(najB <= 3000, `${najB} B na sekundo`);
    return `največ ${naj.toFixed(1)} sporočil in ${Math.round(najB)} B na sekundo (z ovojnico 90 B)`;
  });
  T('odhod vodje med letom izstrelka: vsi končajo enako, strel se izteče', () => {
    for (const tiho of [true, false]) {
      const W = svet({ seme: 'let9' + tiho, ljudi: 3, ekip: 3 }); let k = null; ok(W.teci(() => (k = ['u1', 'u2'].find(u => W.n.get(u).seja.vir.vrsta === 'clovek' && W.n.get(u).seja.s.shots.length > 0))), 'strel');
      const t = W.n.get(k).seja.poteza; W.odide(k, tiho); ok(W.teci(() => W.seje().every(n => n.poteza > t), 40000), 'poteza se izteče: ' + W.opis()); konec(W, String(tiho));
    }
  });
  T('odhod vodje pred strelom: v 6 s nadaljuje bot; kdor je odigral več, se vrne na potrjeni korak', () => {
    const W = svet({ seme: 'pred', ljudi: 3, ekip: 3 }); ok(vodi(W, 'u1')); W.blok = (t, od, za) => od === 'u1' && za === 'u0'; for (let i = 0; i < 12; i++) W.korak();
    ok(W.n.get('u2').seja.korakov > W.n.get('u0').seja.korakov, 'u2 ima več'); W.odide('u1'); W.blok = null; const t = W.t, n = W.n.get('u2');
    n.skoki = 0; ok(W.teci(() => W.n.get('u0').seja.vir.vrsta === 'bot' || W.n.get('u0').seja.poteza > n.seja.poteza, 8000), 'bot: ' + W.opis()); ok(W.t - t <= 6000, 'v 6 s'); W.teci(() => n.skoki > 0, 1000); ok(n.skoki > 0, 'vrnitev'); konec(W);
  });
  for (const [ime, id, krog, je] of [['vožnjo drona', 'dron', 3, s => s.dej?.v && s.dej.n > 60], ['dvojnim strelom po kavi', 'kava', 2, s => s.kava === 1 && s.caka]]) T(`odhod in osvežitev vodje med ${ime}: vsi končajo enako, promet ostane pod mejo`, () => {
    for (const kako of ['tiho', 'slovo', 'osvezitev', 'host']) {
      const W = svet({ seme: id + kako, ljudi: 3, ekip: 3, o: { zaboji: 0, voda: 6 }, clovek: r => preizkusnik(r, id, krog) }), okno = {}; let k = null, naj = 0, najB = 0; W.naPoslano = (u, t, q, b) => { const o = okno[u + Math.floor(W.t / 5000)] ||= [0, 0]; o[0]++; o[1] += b + 90; naj = Math.max(naj, o[0] / 5); najB = Math.max(najB, o[1] / 5); };
      ok(W.teci(() => (k = (kako === 'host' ? ['u0'] : ['u1', 'u2']).find(u => { const n = W.n.get(u).seja; return n.vir.vrsta === 'clovek' && je(n.s); }))), `${kako}: ${ime} se ni začela`);
      const n = W.n.get(k), t = n.seja.poteza, shr = JSON.parse(n.shr); W.odide(k, kako !== 'slovo'); if (kako === 'osvezitev') { for (let i = 0; i < 20; i++) W.korak(); W.dodaj(k, { nazaj: true, shranjeno: shr }); }
      ok(W.teci(() => W.seje().every(q => q.poteza > t), 60000), `${kako}: poteza se izteče: ${W.opis()}`); konec(W, kako); ok(naj < 12 && najB < 4000, `${naj} sporočil, ${najB} B na sekundo`);
    }
  });
  T('odhod hosta: med tujo potezo se ta nadaljuje, vodja nič ne izgubi', () => {
    const W = svet({ seme: 'host', ljudi: 3, ekip: 3 }); ok(vodi(W, 'u2')); const n = W.n.get('u2'); n.skoki = 0; W.odide('u0');
    ok(W.teci(() => W.n.get('u1').seja.lead, 8000), 'nov host'); eq(W.n.get('u1').seja.mandat, 2); eq(n.skoki, 0, 'vodja poteze se ni vrnil'); konec(W);
  });
  T('host in vodja odideta hkrati', () => { const W = svet({ seme: 'oba', ljudi: 4, ekip: 4 }); ok(vodi(W, 'u2')); W.odide('u0'); W.odide('u2'); konec(W); });
  T('osvežitev vodje sredi poteze: v nekaj sekundah nadaljuje svojo potezo', () => {
    const W = svet({ seme: 'osv', ljudi: 3, ekip: 3 }); ok(vodi(W, 'u1')); const n = W.n.get('u1'), t = n.seja.poteza, k = n.seja.odigranih, shr = JSON.parse(n.shr); W.odide('u1'); for (let i = 0; i < 30; i++) W.korak();
    const m = W.dodaj('u1', { nazaj: true, shranjeno: shr }); ok(W.teci(() => m.seja.vir.vrsta === 'clovek' || m.seja.poteza !== t, 3000), W.opis()); eq(m.seja.poteza, t, 'ista poteza'); ok(m.seja.odigranih > k - 40, 'nadaljuje, ne začne znova'); konec(W);
  });
  T('osvežitev hosta: ostane host z višjim mandatom, tudi brez shrambe in čisto sam', () => {
    for (const brez of [false, true]) { const W = svet({ seme: 'osvh' + brez, ljudi: 2, ekip: 3 }); W.teci(() => W.seje()[0].poteza >= 2); const n = W.n.get('u0'), shr = JSON.parse(n.shr); W.odide('u0'); W.menjava = 0; for (let i = 0; i < 20; i++) W.korak(); W.dodaj('u0', { nazaj: true, shranjeno: brez ? null : shr }); ok(W.teci(() => W.n.get('u0').seja.lead, 5000), 'host'); eq(W.n.get('u0').seja.mandat, 2); konec(W, String(brez)); }
    const W = svet({ seme: 'sam', ljudi: 1, ekip: 2 }); W.teci(() => W.seje()[0].poteza >= 3); const shr = JSON.parse(W.n.get('u0').shr); W.odide('u0'); W.menjava = 0; W.host = 'u0'; W.dodaj('u0', { nazaj: true, shranjeno: shr }); W.teci(() => W.seje()[0].lead, 5000); ok(W.seje()[0].poteza >= 3, 'od shranjene poteze'); konec(W);
  });
  T('odsoten 30 s: na sedežu je bot, po vrnitvi igra svojo naslednjo potezo; gledalec pride sredi tekme', () => {
    const W = svet({ seme: 'ods', ljudi: 3, ekip: 3, o: { units: 3, hp: 150, voda: 0 } }); ok(vodi(W, 'u1')); W.odide('u1'); for (let i = 0; i < 600; i++) W.korak();
    ok(W.n.get('u0').seja.boti[1], 'bot na sedežu'); const m = W.dodaj('u1', { nazaj: true }); W.dodaj('gleda', { nazaj: true });
    W.teci(() => m.seja.vir.vrsta === 'clovek', 120000); eq(m.seja.vir.vrsta, 'clovek', W.opis()); eq(m.seja.boti[1], null); eq(W.n.get('gleda').seja.sedez, -1);
    for (let i = 0; i < 100; i++) W.korak(); const t = Math.max(...W.seje().map(n => n.poteza)); ok(W.teci(() => W.seje().every(n => n.poteza > t && n.odigranih < 20), 90000) && W.seje().length === 4, 'vsi sledijo'); eq(W.opozorila, []);
  });
  T('dva hosta hkrati: ločeni polovici se po združitvi uskladita na en mandat', () => {
    const W = svet({ seme: 'dva', ljudi: 4, ekip: 4 }); W.teci(() => W.seje()[0].poteza >= 2); const A = ['u0', 'u1']; W.blok = (t, a, b) => A.includes(a) !== A.includes(b);
    ok(W.teci(() => W.seje().filter(n => n.lead).length === 2, 20000), 'dva hosta: ' + W.opis()); for (let i = 0; i < 100; i++) W.korak(); W.blok = null;
    ok(W.teci(() => W.seje().filter(n => n.lead).length === 1, 10000), 'en host'); W.opozorila.length = 0; konec(W);
  });
  T('tuj igralec, stara epoha, pokvarjen ukaz in smeti: nič od tega ne vpliva na tekmo', () => {
    const W = svet({ seme: 'smeti', ljudi: 3, ekip: 3 }); ok(vodi(W, 'u1')); const h = W.n.get('u0').seja, n = h.korakov, e = h.epoha, v = { gid: 'g', poteza: h.poteza, epoha: e, od: n, m: [[1, 50]], c: [] };
    h.onMessage('vnos', v, 'u2'); eq(h.korakov, n, 'tuj igralec'); h.onMessage('vnos', { ...v, epoha: e - 1 }, 'u1'); eq(h.korakov, n, 'stara epoha'); h.onMessage('vnos', { ...v, gid: 'x' }, 'u1'); eq(h.korakov, n, 'druga tekma');
    for (const [t, q] of [['vnos', { ...v, od: NaN }], ['vnos', { ...v, m: 'x' }], ['posnetek', { v: 1, mandat: 99, h: 'u1', stanje: {}, zapis: {} }], ['prevzem', { v: 1, mandat: 99, poteza: 1 }], ['izid', {}], ['daj', { od: 'x' }], ['vzklik', { i: 99 }], ['neznano', {}]]) h.onMessage(t, { gid: 'g', ...q }, 'u1');
    eq(h.korakov, n); W.opozorila.length = 0;
    const p = W.n.get('u1').seja; p.zapis; const zadnji = h.zapis.n; h.onMessage('vnos', { ...v, c: [[n, { k: 'ogenj', a: NaN, p: 5 }], [n + 1, { k: 'orozje', id: 'bomba' }]], m: [[0, 2]] }, 'u1'); eq(h.zapis.n, zadnji + 2); eq(h.zapis.c.filter(q => q[0] >= n), [], 'pokvarjena ukaza sta padla');
  });
  T('druga različica: ne igra in ne prevzame hosta, na njenem sedežu je bot', () => {
    const W = svet({ seme: 'star', ljudi: 1, ekip: 3 }); W.dodaj('u1', { version: 99 }); W.dodaj('u2'); W.teci(() => W.n.get('u1').star, 5000); eq(W.n.get('u1').star, 1, 'enkrat pove');
    const B = svet({ seme: 'star2', ljudi: 3, ekip: 3 }); const x = B.n.get('u1'); B.n.delete('u1'); B.dodaj('u1', { version: 99 }); ok(x); ok(B.teci(() => B.n.get('u1').star && B.n.get('u0').seja.boti[1], 10000), 'bot na sedežu'); B.odide('u0'); ok(B.teci(() => B.n.get('u2').seja.lead, 15000), 'host je u2, ne u1'); ok(B.teci(() => B.n.get('u2').seja.konec), 'konec');
  });
  T('razlika v odtisu: opozorilo s potezo in obema odtisoma, nato spet enako', () => {
    const W = svet({ seme: 'raz', ljudi: 3, ekip: 3 }); W.teci(() => W.seje()[0].poteza >= 2); W.n.get('u2').seja.s.units[0].x += 0.001;
    ok(W.teci(() => W.opozorila.length > 0, 60000), 'opozorilo'); ok(/potezi \d+.*[0-9a-f]+-[0-9a-f]+.*[0-9a-f]+-[0-9a-f]+/.test(W.opozorila.join()), W.opozorila[0]); W.teci(() => false, 3000); W.opozorila.length = 0; konec(W);
  });
  T('zaostanek nad 3 s se preskoči, manjši se dohiti do 1,25×; vzklik največ enkrat na 3 s', () => {
    const W = svet({ seme: 'zaost', ljudi: 2, ekip: 2, zamik: [30, 40] }); ok(vodi(W, 'u0')); const a = W.n.get('u0').seja, n = W.n.get('u1'), b = n.seja, za = () => a.odigranih - b.odigranih; ok(za() > 10 && za() < 40, 'zamik ' + za());
    ok(a.vzklik(1)); ok(!a.vzklik(2)); for (let i = 0; i < 4; i++) W.korak(); eq(n.vzk, [[0, 1]]); eq(VZKLIKI.length, 4);
    W.blok = (t, od) => od === 'u0'; n.skoki = 0; for (let i = 0; i < 80 && a.poteza === b.poteza; i++) W.korak(); W.blok = null; const t = W.t; ok(W.teci(() => a.poteza !== b.poteza || za() < 45, 3000), 'dohitel ' + za()); ok(W.t - t < 2500); konec(W);
  });
  T('isti konec s pravimi boti (host računa, ostali predvajajo)', () => { const W = svet({ seme: 'boti', ljudi: 2, ekip: 3, pravi: true, o: { hp: 50, voda: 3 } }); W.n.get('u0').seja; konec(W); });

  /* ---------- 30 tekem z odhodi ---------- */
  for (const [k, kdo] of ['vodja', 'host', 'oba'].entries()) D(`10 tekem, odide ${kdo} na naključnem koraku (50–400 ms, 10 % izgube, dvojna in zamenjana sporočila)`, () => {
    let prevzemov = 0;
    for (let i = 0; i < 10; i++) {
      const r = { rng: seedOf(`${kdo}${i}`) }, W = svet({ seme: `odhod-${kdo}-${i}`, ljudi: 3 + (kdo === 'oba' ? 1 : 0), ekip: 4, izguba: 0.1, dvojno: 0.1, zamik: [50, 400] });
      const cas = int(r, 3000, 70000); W.teci(() => W.t >= cas && !W.konec()); const v = W.seje()[0].vodja, tarce = kdo === 'host' ? ['u0'] : kdo === 'vodja' ? [v] : ['u0', v === 'u0' ? 'u1' : v];
      for (const u of new Set(tarce)) if (u && W.n.has(u)) W.odide(u, int(r, 0, 1) === 0);
      konec(W, `${kdo} ${i}`); prevzemov += W.seje().reduce((a, n) => a + n.stevec.prevzemov, 0);
    }
    ok(prevzemov >= (k === 1 ? 5 : 8), 'prevzemi: ' + prevzemov); return `${prevzemov} prevzemov`;
  });
}
