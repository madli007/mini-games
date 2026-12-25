/* ALUMINIJADA — testi kampanje (faza 12): zapis misij, cilji, pogoji, skripte, razlogi za neuspeh, mirujoče ekipe, šef, posebni zaboji, posnete rešitve. */
import { MISIJE, POGLAVJA, misija, naslednja, nastavitveMisije, nadaljuj, odprta } from '../games/aluminijada/data/kampanja/index.js';
import { preveriMisijo } from '../games/aluminijada/data/kampanja/preveri.js';
import { cilji, pogojBesedilo, razlog } from '../games/aluminijada/data/kampanja/besedila.js';
import { KARTE } from '../games/aluminijada/data/kampanja/karte.js';
import { jeObrat, OBRAT, POSEBNE } from '../games/aluminijada/data/obrati.js';
import { jeKarta, karta } from '../games/aluminijada/data/maps/index.js';
import { WEAPON } from '../games/aluminijada/data/weapons.js';
import { attach, clone, createGame } from '../games/aluminijada/engine/state.js';
import { step } from '../games/aluminijada/engine/step.js';
import { izloci, privzetoOrozje } from '../games/aluminijada/engine/turn.js';
import { napredek, pogoj, vrniZaboj } from '../games/aluminijada/engine/misija.js';
import { dig, explode, push } from '../games/aluminijada/engine/shots.js';
import { odigrajPotezo, potezaBota } from '../games/aluminijada/engine/bots.js';
import { hashGame } from '../games/aluminijada/engine/hash.js';
import { vnosi } from '../games/aluminijada/engine/zapis.js';
import { veljavne } from '../games/aluminijada/play/nastavitve.js';
import { potrdi, uredi } from '../games/aluminijada/net/razpored.js';
import { Napredek, kljucKampanje, preveriKampanjo, vpisi, zdruziKampanji } from '../games/aluminijada/play/napredek.js';
import { createNagrade, nagradaMisije } from '../games/aluminijada/play/nagrade.js';
import { ACHIEVEMENTS } from '../shared/achievements.js';

const RAVNO = { id: 'k:test', W: 800, H: 720, voda: 676, tekocina: 'talina', mine: 0, sodi: 0, mesta: [], oblike: [{ k: 'prav', m: 1, x: 0, y: 500, w: 500, h: 220 }] };
const O = { kovicnik: -1, sodcek: -1 };
/** Majhna misija na ravnem: igralec pri 100, ostalo po potrebi. */
const nova = (o = {}) => ({ id: '9-9', karta: 'k:test', seme: 't', jaz: { enote: [{ x: 100, y: 500 }], zaloga: O }, cilj: [{ k: 'izloci' }], zvezdici: [{ k: 'brez-izgub' }, { k: 'krog', n: 3 }], ...o });
const SOVRAG = (o = {}) => ({ obrat: 'pcp', stran: 1, bot: { t: 'vajenec', z: 'napadalen' }, zaloga: O, enote: [{ x: 400, y: 500 }], ...o });
const igra = (o, map = RAVNO) => { const d = nova(o); return createGame(map, { ...nastavitveMisije(d), map: map.id }); };
const doPoteze = s => { for (let i = 0; i < 3000 && s.stage !== 'poteza' && s.stage !== 'konec'; i++) step(s, null); return s; };
/** Konča potezo in teče do naslednje (ali do konca); vrne dogodke. */
const konec = s => { const ev = [], t = s.turn; doPoteze(s); step(s, { m: 0, c: { k: 'konec' } }); for (let i = 0; i < 5000 && s.stage !== 'konec' && (s.turn === t || s.stage === 'priprava'); i++) ev.push(...step(s, null)); return ev; };
const ven = (s, i, kako = 'malica') => izloci(s, s.units[i], kako, []);

export function aluminijadaKampanjaTests(test, { eq, ok }) {
  const T = (ime, f) => test('aluminijada kampanja: ' + ime, f);

  T('vseh 30 misij ima veljaven zapis, besedila in svojo oznako', () => {
    eq(MISIJE.map(m => m.id), [1, 2, 3, 4, 5].flatMap(p => [1, 2, 3, 4, 5, 6].map(m => `${p}-${m}`))); eq(POGLAVJA.map(p => p.misije[5].vrsta), Array(5).fill('sef'));
    for (const m of MISIJE) {
      eq(preveriMisijo(m, karta(m.karta)), []); ok(cilji(m) && m.zvezdici.every(q => pogojBesedilo(m, q)), m.id + ' ima besedila');
      const s = createGame(karta(m.karta), nastavitveMisije(m)), e = [m.jaz, ...(m.drugi || [])].flatMap(t => t.enote); eq(s.units.map(u => Math.round(u.x)), e.map(q => q.x)); eq(s.units[s.active].team, 0); ok(s.units.every((u, i) => u.y >= e[i].y - 6 && u.y - e[i].y <= 40), m.id + ': enote stojijo na mestih');
      eq(WEAPON.kovicnik.id && s.teams[0].ammo.kovicnik, m.jaz.zaloga.kovicnik ?? 0);
    }
  });
  T('preveriMisijo zavrne neznana imena, mesta v tleh in cilj brez predmeta', () => {
    const d = misija('1-2'), k = karta(d.karta), napake = o => preveriMisijo({ ...d, ...o }, k).length;
    ok(napake({ jaz: { enote: d.jaz.enote, zaloga: { laser: 1 } } }), 'orožje'); ok(napake({ jaz: { enote: [{ x: 110, y: 600 }], zaloga: {} } }), 'v tleh'); ok(napake({ jaz: { enote: [{ x: 110, y: 200 }], zaloga: {} } }), 'v zraku');
    ok(napake({ drugi: [{ ...d.drugi[0], enote: [{ x: 360, y: 505, vr: 'zmaj' }] }] }), 'enota'); ok(napake({ cilj: [{ k: 'zmagaj' }] }), 'cilj'); ok(napake({ cilj: [{ k: 'poberi', n: 1 }] }), 'zaboj'); ok(napake({ zvezdici: [{ k: 'potez' }, { k: 'krog', n: 1 }] }), 'število');
    ok(napake({ skripte: [{ ko: { luna: 1 }, naredi: [{ k: 'napis' }] }] }), 'pogoj skripte'); ok(napake({ skripte: [{ ko: { krog: 2 }, naredi: [{ k: 'praznik' }] }] }), 'dejanje'); ok(preveriMisijo(d, null).length, 'karta');
    const v = karta(misija('2-3').karta); ok(preveriMisijo({ ...misija('2-3'), predmeti: [{ k: 'zaboj', x: 370, y: 690, cilj: 1 }] }, v).length, 'v talini');
  });
  T('karte k: in posebne ekipe ne pridejo v nastavitve ali v sobo', () => {
    for (const k of Object.keys(KARTE)) { ok(!jeKarta(k), k); ok(karta(k), k); eq(veljavne({ v: 5, map: k }).map, 'auto'); }
    for (const p of POSEBNE) {
      ok(OBRAT[p.id] && !jeObrat(p.id), p.id); ok(jeObrat(veljavne({ v: 5, ekipe: [{ obrat: p.id }, { obrat: 'pcp' }] }).ekipe[0].obrat));
      const l = [{ id: 'a', nickname: 'A' }, { id: 'b', nickname: 'B' }], r = potrdi(null, 'a', { obrat: p.id }, l, {}); ok(r.izbire.every(([, q]) => q.obrat !== p.id)); ok(uredi({ izbire: [['a', { obrat: p.id }]] }, l, {}).mesta?.every?.(m => jeObrat(m.obrat)) ?? true);
    }
  });
  T('navadna tekma nima polj kampanje in ima vedno Kovičnik', () => {
    const s = createGame(karta('m1'), { seed: 'x', teams: [{ obrat: 'llt', imena: ['a'] }, { obrat: 'pcp', imena: ['b'] }] }), j = JSON.stringify(s);
    ok(!('misija' in s)); ok(!/"vr"|"hpm"|"miruje"|"dom"|"hpv"/.test(j)); eq(privzetoOrozje(s, s.teams[0]), 'kovicnik');
  });

  T('cilj izloči: konec šele, ko so zunaj vsi; misija z eno stranjo se ne konča takoj', () => {
    const s = igra({ drugi: [SOVRAG({ enote: [{ x: 300, y: 500 }, { x: 400, y: 500 }] })] }); doPoteze(s); ven(s, 1); konec(s); eq(s.stage === 'konec', false); eq(napredek(s, 0), { ima: 1, treba: 2 }); ven(s, 2); konec(s); eq([s.stage, s.misija.izid, s.winner], ['konec', 'uspeh', 0]);
    const p = igra({ cilj: [{ k: 'pridi', mesta: [{ x: 300, y: 450, w: 60, h: 60 }] }] }); konec(p); eq(p.stage === 'konec', false); eq(p.round, 2);
  });
  T('cilj pridi: območja po vrsti, konec sredi poteze', () => {
    const s = igra({ cilj: [{ k: 'pridi', mesta: [{ x: 140, y: 450, w: 40, h: 60 }, { x: 60, y: 450, w: 30, h: 60 }] }] }); doPoteze(s); for (let i = 0; i < 80; i++) step(s, { m: 2 }); eq(s.misija.pot, [1]); eq(s.stage, 'poteza');
    for (let i = 0; i < 300 && s.stage === 'poteza'; i++) step(s, { m: 1 }); eq(s.stage, 'umiritev'); doPoteze(s); eq([s.stage, s.misija.izid], ['konec', 'uspeh']);
  });
  T('cilj poberi in poseben zaboj: eksplozija ga ne uniči, iz taline se vrne, poplavljen je izgubljen', () => {
    const o = { predmeti: [{ k: 'zaboj', x: 200, y: 499, cilj: 1 }], cilj: [{ k: 'poberi', n: 1 }], zvezdici: [{ k: 'zaboji', n: 1 }, { k: 'potez', n: 1 }] };
    const s = doPoteze(igra(o)), z = s.items[0]; explode(s, 200, 495, WEAPON.kovicnik, []); eq(s.items.length, 1); ok(!z.off); z.x = 700; z.y = 690; z.mir = 0; const ev = step(s, null); ok(ev.some(e => e.e === 'vrnjen')); eq([z.x, Math.round(z.y)], [200, 499]);
    const p = doPoteze(igra(o)); for (let i = 0; i < 400 && p.stage === 'poteza'; i++) step(p, { m: 2 }); doPoteze(p); eq([p.misija.izid, p.misija.z], ['uspeh', 7]);
    const q = doPoteze(igra(o)); q.water = 480; vrniZaboj(q, q.items[0], []); q.water = 676; konec(q); eq(q.misija.izid, 'zaboj');
    const m = doPoteze(igra({ ...o, drugi: [SOVRAG({ enote: [{ x: 200, y: 500 }] })] })); step(m, null); eq(m.misija.st.pob, 0);                // nasprotnik posebnega zaboja ne pobere
  });
  T('cilj reši: dotik odpelje sodelavca, izguba ujetega je neuspeh', () => {
    const o = { drugi: [{ obrat: 'llt', stran: 0, miruje: 1, enote: [{ x: 130, y: 500, vr: 'ujet' }, { x: 400, y: 500, vr: 'ujet' }] }], cilj: [{ k: 'resi', n: 2 }], zvezdici: [{ k: 'brez-skode' }, { k: 'potez', n: 9 }] };
    const s = doPoteze(igra(o)); eq(s.teams[1].obrat, 'pcp'); for (let i = 0; i < 40; i++) step(s, { m: 2 }); eq([s.units[1].out, s.misija.st.res, s.misija.st.izg], ['resen', 1, 0]); ven(s, 2); konec(s); eq([s.misija.izid, s.winner], ['ujet', -1]);
    const p = doPoteze(igra(o)); p.units[2].dmg = 10; konec(p); ok(!pogoj(p, { k: 'brez-skode' }));
  });
  T('cilja varuj in preživi: štejejo celi krogi; varovana enota izgubljena je neuspeh', () => {
    const o = { drugi: [{ obrat: 'stroji', stran: 0, miruje: 1, enote: [{ x: 200, y: 500, vr: 'stroj', oz: 'pec' }] }, SOVRAG()], cilj: [{ k: 'varuj', kdo: 'pec', n: 2 }], zvezdici: [{ k: 'zdravje', kdo: 'pec', n: 75 }, { k: 'izloceni' }] };
    const s = igra(o); konec(s); eq([s.round, s.units[s.active].team], [1, 2]); konec(s); eq([s.round, s.stage === 'konec'], [2, false]); eq(napredek(s, 0).ima, 1); konec(s); eq(s.stage === 'konec', false); konec(s); eq([s.misija.izid, s.misija.z], ['uspeh', 3]);
    const p = doPoteze(igra(o)); ven(p, 1); konec(p); eq(p.misija.izid, 'varovan'); eq(p.winner, 1);
    const q = igra({ drugi: [SOVRAG()], cilj: [{ k: 'prezivi', n: 1 }] }); konec(q); konec(q); eq(q.misija.izid, 'uspeh');
  });
  T('neuspeh: ekipa zunaj, porabljene poteze; uspeh in neuspeh hkrati je uspeh', () => {
    const s = doPoteze(igra({ drugi: [SOVRAG()] })); ven(s, 0); konec(s); eq([s.misija.izid, s.misija.z, s.winner], ['ekipa', 0, 1]);
    const p = igra({ drugi: [SOVRAG()], pravila: { najPotez: 2 } }); konec(p); konec(p); eq(p.stage === 'konec', false); konec(p); eq(p.misija.izid, 'poteze');
    const q = doPoteze(igra({ drugi: [SOVRAG()], pravila: { najPotez: 1 } })); ven(q, 0); ven(q, 1); konec(q); eq([q.misija.izid, q.misija.z, q.winner], ['uspeh', 5, 0]);
    for (const r of ['ekipa', 'varovan', 'ujet', 'zaboj', 'poteze', 'skripta']) for (const m of MISIJE) if (m.pravila) ok(razlog(m, r));
  });
  T('vsi pogoji za zvezdice', () => {
    const s = doPoteze(igra({ drugi: [SOVRAG({ enote: [{ x: 300, y: 500, oz: 'a' }, { x: 400, y: 500 }] })] })), { st } = s.misija, da = q => pogoj(s, q);
    st.izg = 1; ok(!da({ k: 'brez-izgub' }) && da({ k: 'izgub', n: 1 })); st.potez = 4; ok(da({ k: 'potez', n: 4 }) && !da({ k: 'potez', n: 3 })); s.round = 5; ok(da({ k: 'krog', n: 5 }) && !da({ k: 'krog', n: 4 })); st.cas = 601; ok(!da({ k: 'cas', n: 10 }) && da({ k: 'cas', n: 11 }));
    ok(da({ k: 'brez-padca' })); st.pad = 1; ok(!da({ k: 'brez-padca' })); ok(!da({ k: 'izlocen', kdo: 'a' })); izloci(s, s.units[1], 'voda', []); ok(da({ k: 'izlocen', kdo: 'a' }) && da({ k: 'tekocina', n: 1 }) && !da({ k: 'izloceni' })); ven(s, 2); ok(da({ k: 'izloceni' }));
    st.sodi = 2; ok(da({ k: 'sodi', n: 2 }) && !da({ k: 'sodi', n: 3 })); ok(!da({ k: 'nekaj' }));
  });
  T('sod v verigi šteje, škoda padca šteje', () => {
    const s = doPoteze(igra({ predmeti: [{ k: 'sod', x: 300, y: 499 }, { k: 'sod', x: 340, y: 499 }], drugi: [SOVRAG({ enote: [{ x: 460, y: 500 }] })] })); explode(s, 296, 495, WEAPON.kovicnik, []); for (let i = 0; i < 60; i++) step(s, null); eq(s.misija.st.sodi, 2);
    const p = doPoteze(igra({ drugi: [SOVRAG()] })), u = p.units[0]; u.y = 300; u.m = 'zrak'; u.from = 300; for (let i = 0; i < 200 && !p.misija.st.pad; i++) step(p, null); eq(p.misija.st.pad, 1);
  });

  T('skripte: enkrat, vsakih k krogov, pogoji in vsa dejanja', () => {
    const s = igra({ drugi: [SOVRAG({ enote: [{ x: 400, y: 500, oz: 'b' }] })], cilj: [{ k: 'izloci' }], skripte: [
      { ko: { krog: 2 }, naredi: [{ k: 'napis', txt: 'dva' }, { k: 'zaloga', ekipa: 0, w: 'malica', n: 2 }, { k: 'veter', od: 5, do: 5 }] }, { ko: { krog: 2 }, vsak: 2, naredi: [{ k: 'gladina', n: 10 }] },
      { ko: { zdravje: { kdo: 'b', pod: 50 } }, naredi: [{ k: 'zaboj', x: 250, y: 500, v: 'malica' }] }, { ko: { izlocenih: 1 }, naredi: [{ k: 'okrepitev', ekipa: 1, enote: [{ x: 350, y: 500, vr: 'robot' }] }] }] });
    konec(s); eq(s.water, 676); eq(s.teams[0].ammo.malica, 0); const ev = konec(s); ok(ev.some(e => e.e === 'napis' && e.txt === 'dva')); eq([s.round, s.water, s.teams[0].ammo.malica, s.wind], [2, 666, 2, 5]);
    konec(s); konec(s); eq([s.round, s.water], [3, 666]); s.units[1].hp = 40; const e2 = konec(s); ok(e2.some(e => e.e === 'zaboj')); konec(s); eq([s.round, s.water], [4, 656]);
    ven(s, 1); konec(s); eq(s.misija.izid, 'uspeh');                                                                      // okrepitev, vezana na izločitev, zmage ne zadrži
    const p = igra({ drugi: [SOVRAG({ enote: [{ x: 300, y: 500 }] })], skripte: [{ ko: { krog: 2 }, naredi: [{ k: 'konec', uspeh: 0 }] }] }); konec(p); konec(p); eq(p.misija.izid, 'skripta');
  });
  T('okrepitev: doda enote na konec, zmaga jo počaka, bot jo vodi', () => {
    const s = doPoteze(igra({ drugi: [SOVRAG()], skripte: [{ ko: { krog: 2 }, naredi: [{ k: 'okrepitev', ekipa: 1, enote: [{ x: 350, y: 500, vr: 'robot', oz: 'r' }] }] }] })); ven(s, 1); const ev = konec(s); ok(ev.some(e => e.e === 'prihod' && e.u === 2)); eq([s.stage === 'konec', s.units.length, s.units[2].id, s.units[2].hp, s.units[2].hpm, s.misija.oz.r], [false, 3, 2, 60, 60, 2]);
    eq([s.active, s.round], [2, 2]); const t = s.turn; odigrajPotezo(s, { t: 'vajenec', z: 'napadalen' }, {}); ok(s.turn > t || s.stage === 'konec');
  });
  T('mirujoča ekipa ni nikoli na potezi in ne podaljša kroga', () => {
    const s = igra({ drugi: [{ obrat: 'tarce', stran: 1, miruje: 1, enote: [{ x: 300, y: 500, vr: 'tarca' }] }, SOVRAG()] }), kdo = []; for (let i = 0; i < 4; i++) { kdo.push(s.units[s.active].team); konec(s); } eq(kdo, [0, 2, 0, 2]); eq(s.round, 3);
  });
  T('zaloga je natanko navedena, od in prepoved VPN ne veljata, ekipa brez Kovičnika in brez vsega igra dalje', () => {
    const s = doPoteze(igra({ jaz: { enote: [{ x: 100, y: 500 }], zaloga: { malica: 1, vpn: 1 } }, drugi: [SOVRAG({ zaloga: { sodcek: 2 } })] })); eq(s.teams[0].w, 'malica'); step(s, { m: 0, c: { k: 'orozje', id: 'kovicnik' } }); eq(s.teams[0].w, 'malica'); step(s, { m: 0, c: { k: 'orozje', id: 'vpn' } }); eq(s.teams[0].w, 'vpn');
    step(s, { m: 0, c: { k: 'tarca', x: 200, y: 499 } }); konec(s); const r = odigrajPotezo(s, { t: 'mojster', z: 'napadalen' }, {}); eq([s.units[0].x, s.stage === 'konec' ? 'malica' : s.teams[0].w], [200, 'malica']); ok([null, 'sodcek'].includes(r.opis.w));
    const p = doPoteze(igra({ jaz: { enote: [{ x: 100, y: 500 }], zaloga: {} }, drugi: [SOVRAG({ zaloga: {} })] })); eq(p.teams[0].w, null); step(p, { m: 0, c: { k: 'ogenj', a: 0, p: 50 } }); step(p, { m: 0, c: { k: 'tarca', x: 200, y: 400 } }); eq(p.stage, 'poteza'); konec(p); odigrajPotezo(p, { t: 'mojster', z: 'napadalen' }, {}); eq(p.units[p.active].team, 0);
  });
  T('bot sam na karti konča potezo; ujetega ne napada', () => {
    const s = doPoteze(igra({ cilj: [{ k: 'prezivi', n: 5 }], drugi: [SOVRAG()], skripte: [{ ko: { krog: 9 }, naredi: [{ k: 'okrepitev', ekipa: 1, enote: [{ x: 300, y: 500 }] }] }] })); ven(s, 1); eq(potezaBota(s, { t: 'kovinar', z: 'napadalen' }, {}).opis.w, null);
  });

  T('šef: odriv je manjši, tekočina vzame 80 in ga vrne domov; pri premalo zdravja je zunaj', () => {
    const o = { drugi: [SOVRAG({ enote: [{ x: 300, y: 500, vr: 'sef', hp: 150 }] })] }, s = doPoteze(igra(o)), b = s.units[1]; push(s, b, 200, -100); eq([b.vx, b.vy], [60, -30]); b.x = 700; b.y = 700; b.dmg = 20; b.m = 'leti'; const ev = step(s, null); ok(ev.some(e => e.e === 'voda' && e.vzame === 80 && e.kop)); eq(b.m, 'ven');
    konec(s); eq([b.m, b.hp, Math.round(b.x), b.kop, 'hpv' in b, s.misija.st.sk, s.stage === 'konec'], ['tla', 50, 300, null, false, 0, false]);
    b.x = 700; b.y = 700; b.m = 'leti'; step(s, null); konec(s); eq([b.m, s.misija.izid], ['ven', 'uspeh']);
    const p = doPoteze(igra(o)), c = p.units[1]; p.water = 490; dig(p, { k: 'pas', x: 300, w: 60 }); c.y = 520; c.m = 'leti'; c.x = 300; step(p, null); p.water = 676; konec(p); ok(c.m !== 'ven' && Math.abs(c.x - 300) > 20, 'dom je izginil: najbližja prosta tla');
  });
  T('stroj se ne premakne, malica pozna največje zdravje enote', () => {
    const s = doPoteze(igra({ drugi: [{ obrat: 'stroji', stran: 0, miruje: 1, enote: [{ x: 250, y: 500, vr: 'stroj', oz: 'p' }] }, SOVRAG({ enote: [{ x: 400, y: 500, hp: 60 }] })] })), p = s.units[1]; push(s, p, 300, -300); eq([p.m, p.vx], ['tla', 0]);
    const q = s.units[2]; eq([q.hp, q.hpm], [60, 60]); q.hp = 50; s.items.push({ id: 99, k: 'zaboj', v: 'malica', x: q.x, y: 499, vx: 0, vy: 0, mir: 1, pad: 0, t: -1 }); step(s, null); eq(q.hp, 60);
  });

  T('ponovljivost in nadaljevanje iz posnetka sredi misije', () => {
    for (const id of ['2-5', '2-6']) {
      const c = nastavitveMisije(misija(id)), teci = (s, n) => { const sp = [{}, {}, {}]; for (let i = 0; i < n && s.stage !== 'konec'; i++) odigrajPotezo(s, c.teams[s.units[s.active].team].bot || { t: 'vajenec', z: 'previden' }, sp[s.units[s.active].team]); return s; };
      const a = teci(createGame(karta(c.map), c), 3), b = attach(JSON.parse(JSON.stringify(a)), a.karta); teci(a, 2); teci(b, 2); eq(hashGame(a), hashGame(b)); eq(hashGame(a), hashGame(clone(a)));
    }
  });
  T('odklepanje: ena zvezdica odpre naslednjo, šef odpre poglavje', () => {
    ok(odprta('1-1', {}) && !odprta('1-2', {})); ok(odprta('1-2', { '1-1': { z: 1 } })); ok(!odprta('1-2', { '1-1': { z: 0 } })); ok(!odprta('2-1', { '1-5': { z: 7 } }) && odprta('2-1', { '1-6': { z: 1 } })); eq(nadaljuj({ '1-1': { z: 1 } }).id, '1-2'); eq(naslednja('1-6').id, '2-1'); eq(naslednja('2-6').id, '3-1'); ok(odprta('3-1', { '2-6': { z: 1 } }) && !odprta('3-2', { '2-6': { z: 7 } })); eq(naslednja('5-6'), null); ok(!odprta('7-7', {}));
  });
  T('igralčev obrat zamenja nasprotnikovega', () => {
    eq(nastavitveMisije(misija('1-5'), { obrat: 'pcp' }).teams.map(t => t.obrat), ['pcp', 'llt']); eq(nastavitveMisije(misija('1-5'), { obrat: 'llt' }).teams.map(t => t.obrat), ['llt', 'pcp']);
  });
  T('napredek: vpis izida, najboljši izid in nove zvezdice', () => {
    let r = vpisi(null, '1-1', { uspeh: false, z: 6, potez: 3 }); eq(r.zapis.m['1-1'], { z: 0, n: 1 }); eq([r.prva, r.novih], [false, 0]);
    r = vpisi(r.zapis, '1-1', { uspeh: true, z: 5, potez: 3 }); eq(r.zapis.m['1-1'], { z: 5, n: 2, p: 3 }); eq([r.prva, r.novih, r.prej], [true, 2, 0]);
    r = vpisi(r.zapis, '1-1', { uspeh: true, z: 3, potez: 5 }); eq(r.zapis.m['1-1'], { z: 7, n: 3, p: 3 }); eq([r.prva, r.novih, r.prej], [false, 1, 5]);
    r = vpisi(r.zapis, '1-1', { uspeh: false, z: 0, potez: 1 }); eq(r.zapis.m['1-1'], { z: 7, n: 4, p: 3 });
  });
  T('napredek: pokvarjen zapis in neznana misija', () => {
    for (const x of [null, 5, 'x', []]) eq(preveriKampanjo(x), undefined);
    eq(preveriKampanjo({ m: 'x', vid: 3, obrat: 'joze' }), { v: 1, obrat: null, m: {}, vid: [] });
    eq(preveriKampanjo({ obrat: 'ft', m: { '1-1': { z: 99, n: 2 }, '1-2': { z: 6, n: 1 }, '1-3': { z: 7, n: 0, p: -1 }, x: { z: 1, n: 1 }, '9-1': { z: 1, n: 1 }, '1-4': null }, vid: ['1-1', '1-1', 7] }), { v: 1, obrat: 'ft', m: { '1-1': { z: 0, n: 2 }, '1-2': { z: 0, n: 1 }, '1-3': { z: 7, n: 1 }, '9-1': { z: 1, n: 1 } }, vid: ['1-1'] });
  });
  T('napredek: združevanje dveh naprav v obe smeri ohrani vse', () => {
    const a = { v: 1, obrat: 'ft', m: { '1-1': { z: 3, n: 4, p: 5 }, '1-2': { z: 1, n: 1, p: 2 } }, vid: ['1-1'] }, b = { v: 1, obrat: 'pcp', m: { '1-1': { z: 5, n: 2, p: 3 }, '1-3': { z: 0, n: 2 } }, vid: ['1-2'] }, x = zdruziKampanji(a, b), y = zdruziKampanji(b, a);
    eq(x.m, { '1-1': { z: 7, n: 4, p: 3 }, '1-2': { z: 1, n: 1, p: 2 }, '1-3': { z: 0, n: 2 } }); const po = m => Object.entries(m).sort(([p], [q]) => (p < q ? -1 : 1)); eq(po(y.m), po(x.m)); eq(x.vid, ['1-1', '1-2']); eq([x.obrat, y.obrat], ['ft', 'pcp']); eq(zdruziKampanji(x, x), x); eq(zdruziKampanji(a, null).m, a.m);
  });
  T('napredek: gost ima samo lokalni zapis, igralec svoj oblačni slot', async () => {
    const v = {}, shramba = { load: (k, d) => v[k] ?? d, save: (k, x) => { v[k] = x; } }; let slot = null; const cloudSync = (h, o) => { slot = o.slot; return { ready: Promise.resolve() }; };
    const g = new Napredek({ hub: { userId: 'g', guest: true }, shramba, cloudSync }); await g.ready; eq(slot, null); g.izid('1-1', { uspeh: true, z: 1, potez: 1 }); eq(v[kljucKampanje('g')].m['1-1'].z, 1);
    const n = new Napredek({ hub: { userId: 'u' }, shramba, cloudSync }); await n.ready; eq(slot, 'kampanja'); ok(n.nalozen); eq(n.m, {});
  });
  T('nagrada misije: zneski, neuspeh in natanko ena oddaja', async () => {
    const d = misija('1-1'), sef = misija('1-6'); eq(nagradaMisije({ d, uspeh: true, potez: 2, prva: true, novih: 3 })[0], ['awardXp', 70, 'misija 1-1']); eq(nagradaMisije({ d, uspeh: true, potez: 2 })[0][1], 15); eq(nagradaMisije({ d: sef, uspeh: true, potez: 5, prva: true, novih: 3 }).map(x => x[0]), ['awardXp', 'reportGame', 'unlock']);
    eq(nagradaMisije({ d, uspeh: false, potez: 2 }), null); eq(nagradaMisije({ d, uspeh: false, potez: 3 }), [['reportGame', { won: false, players: 1 }]]);
    for (const id of ['1-6', '2-6', '3-6', '4-6', '5-6']) ok(ACHIEVEMENTS.some(a => a.key.endsWith(nagradaMisije({ d: misija(id), uspeh: true, potez: 5 })[2][1])), id);
    const v = {}, klici = [], k = i => async (...a) => { klici.push([i, ...a]); }, hub = { userId: 'u', awardXp: k('awardXp'), reportGame: k('reportGame'), unlock: k('unlock') }, N = createNagrade({ hub, shramba: { load: (q, p) => v[q] ?? p, save: (q, x) => { v[q] = JSON.parse(JSON.stringify(x)); } }, objavljena: () => true });
    const o = { d: sef, uspeh: true, potez: 5, prva: true, novih: 1 }; eq([N.zapisiMisijo('k-1', o), N.zapisiMisijo('k-1', o)], [85, 0]); await N.placaj(); await N.placaj(); eq(klici.map(x => x[0]), ['awardXp', 'reportGame', 'unlock']); eq(N.stat(), {});
  });
  T('posnete rešitve vseh misij brez boja še držijo (★ in ★★★)', async () => {
    const beri = typeof process !== 'undefined' && process.versions?.node ? async f => (await import('node:fs/promises')).readFile(new URL(f, import.meta.url), 'utf8') : async f => (await fetch(new URL(f, import.meta.url))).text();
    for (const m of MISIJE.filter(q => !['boj', 'sef', 'obramba'].includes(q.vrsta))) for (const k of [1, 3]) {
      const r = JSON.parse(await beri(`./aluminijada-misije/${m.id}-${k}.json`)), c = nastavitveMisije(m), s = createGame(karta(c.map), c); for (const v of vnosi(r.zapis)) step(s, v); for (let i = 0; i < 3000 && s.stage !== 'konec'; i++) step(s, null);
      eq([m.id, k, s.stage, hashGame(s)], [m.id, k, 'konec', r.odtis]); ok(k === 1 ? s.misija.z & 1 : s.misija.z === 7, m.id);
    }
  });
}
