// Testi: Aluminijada, objava — nagrade huba (kaj odda končana tekma, natanko enkrat), dnevnik potez, dosežki, naloge, statistika in koraki uvoda.
import { DALEC, DOSEZKI_KAMPANJE, VSE_ZVEZDICE, NAPADALNA, XP, createNagrade, dodajStat, dosezki, jeKratka, kljucOddaje, kljucStat, nagradaZa, najljubse, preveriStat, xpZa } from '../games/aluminijada/play/nagrade.js';
import { Dnevnik, povzemi } from '../games/aluminijada/play/dnevnik.js';
import { besedilo, KORAKI, listHTML, pojasnilo, prvaTekma, Uvod, uvodnaTekma, ZA_POJASNILO } from '../games/aluminijada/play/uvod.js';
import { Krajevna } from '../games/aluminijada/play/potek.js';
import { Bot } from '../games/aluminijada/play/viri.js';
import { privzeto, veljavne } from '../games/aluminijada/play/nastavitve.js';
import { OBRATI } from '../games/aluminijada/data/obrati.js';
import { WEAPON, WEAPONS } from '../games/aluminijada/data/weapons.js';
import { karta } from '../games/aluminijada/data/maps/index.js';
import { createGame } from '../games/aluminijada/engine/state.js';
import { step } from '../games/aluminijada/engine/step.js';
import { hashGame } from '../games/aluminijada/engine/hash.js';
import { DESNO, GOR, LEVO } from '../games/aluminijada/engine/unit.js';
import { def as achDef, gameAch } from '../shared/achievements.js';
import { gameEvents } from '../shared/quests.js';
import { merge } from '../shared/progress.js';
import { svet } from './aluminijada-mreza.js';

const IGRA = 'aluminijada', kopija = v => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)));
const laznaShramba = () => { const m = new Map(); return { load: (k, d) => (m.has(k) ? kopija(m.get(k)) : d), save: (k, v) => { m.set(k, kopija(v)); } }; };
const lazniHub = (userId = 'jaz', o = {}) => { const klici = [], hub = { klici, userId, device: false, ...o }; for (const n of ['awardXp', 'reportGame', 'reportEvent', 'unlock']) hub[n] = async (...a) => { klici.push([n, ...a]); }; return hub; };
const kolikokrat = (hub, ime) => hub.klici.filter(c => c[0] === ime).length;
const BOT = { t: 'kovinar' }, D = (o = {}) => ({ strelov: 3, raba: { kovicnik: 3 }, izlocil: {}, hkrati: 0, dalec: 0, kladivoVoda: false, sam: false, ...o });
/** Končana tekma n ekip; stran 0 je zmagovalka. */
function koncana(n = 2, o = {}, strani = null, ljudi = n) {
  const c = veljavne({ v: 5, postavitev: 'vsi', seme: 'k', map: 'm1', ekipe: Array.from({ length: n }, (_, i) => (i < ljudi ? {} : { bot: 'kovinar' })) }).tekma(), s = createGame(karta('m1'), { ...c, seed: 'k', ...o });
  if (strani) s.teams.forEach((t, i) => { t.stran = strani[i]; });
  s.stage = 'konec'; s.winner = 0; for (const u of s.units) if (s.teams[u.team].stran) u.m = 'ven'; return s;
}

export function aluminijadaNagradeTests(test, { eq, ok }) {
  const T = (name, f) => test('aluminijada nagrade: ' + name, f), U = (name, f) => test('aluminijada uvod: ' + name, f);

  T('karte igralcev: osnutek brez dosežkov, objavljena šteje igranje, domači teren', () => {
    const s = koncana(4, {}, null, 1), bot = [null, null, BOT, BOT], k = (lastna, tu = [true, true, false, false]) => nagradaZa({ s, jaz: 0, tu, bot, d: D(), lastna }), ima = (l, ime) => l.filter(c => c[0] === ime).map(c => c[1]);
    const navadna = k(null), osnutek = k({ objava: null, moja: true }), tuja = k({ objava: 'id-1', moja: false }), moja = k({ objava: 'id-1', moja: true });
    ok(ima(navadna, 'unlock').length > 0); eq(ima(osnutek, 'unlock'), []); eq(osnutek[0], navadna[0]); eq(ima(osnutek, 'reportGame'), ima(navadna, 'reportGame')); eq(ima(osnutek, 'levelPlayed'), []);
    eq(ima(tuja, 'levelPlayed'), ['id-1']); eq(ima(tuja, 'unlock'), ima(navadna, 'unlock')); eq(ima(moja, 'unlock'), [...ima(navadna, 'unlock'), 'domaci-teren']); ok(!ima(k({ objava: 'id-1', moja: true }, [true, false, false, false]), 'unlock').includes('domaci-teren'), 'sam proti botom');
  });
  T('tabela načinov: boti niso igralci, »Krajša tekma« polovico, več ljudi na eni napravi brez zmagovalca', () => {
    const s = koncana(4, {}, null, 1), sam = [true, false, false, false], bot = [null, BOT, BOT, BOT], of = (o, ime) => nagradaZa({ s, jaz: 0, tu: sam, bot, d: D(), ...o })?.find(c => c[0] === ime)?.[1];
    s.teams[0].st.out = 4;
    eq([of({}, 'awardXp'), of({}, 'reportGame')], [XP.tekma + XP.boti, { won: true, players: 1, score: 4 }]);
    ok(!gameEvents({ game: IGRA, ...of({}, 'reportGame') }).some(e => ['win', 'mp', 'party'].includes(e.name)), 'zmaga proti botom ni zmaga v družbi');
    const trije = { s: koncana(4, {}, null, 3), tu: [true, true, true, false], bot: [null, null, null, BOT] };
    eq([of(trije, 'awardXp'), of(trije, 'reportGame').players], [XP.tekma + XP.ljudje, 3]); ok(gameEvents({ game: IGRA, ...of(trije, 'reportGame') }).some(e => e.name === 'win'));
    eq([of({ ...trije, jaz: 1 }, 'awardXp'), of({ ...trije, jaz: 1 }, 'reportGame')], [XP.tekma, { won: false, players: 3, score: 0 }]);
    // skupaj proti botom: ljudje na isti strani, zmaga skupna, nasprotniki so samo boti
    const sk = koncana(4, {}, [0, 0, 1, 1], 2), q = { s: sk, tu: [true, true, false, false], bot: [null, null, BOT, BOT] };
    for (const jaz of [0, 1]) eq([of({ ...q, jaz }, 'awardXp'), of({ ...q, jaz }, 'reportGame').won, of({ ...q, jaz }, 'reportGame').players], [XP.tekma + XP.boti, true, 2]);
    // kdor je odšel, ne šteje: ne kot igralec ne kot premagani človek
    eq(of({ tu: [true, false, false, false], bot: [null, BOT, BOT, BOT] }, 'awardXp'), XP.tekma + XP.boti);
    eq(nagradaZa({ s: sk, jaz: -1, tu: [true, true, false, false], bot: [null, null, BOT, BOT], d: D() }), [['awardXp', XP.tekma, 'tekma'], ['reportGame', { won: false, players: 2 }]]);
    for (const o of [{ d: D({ strelov: 0 }) }, { tu: [false, true, false, false] }, { s: { ...s, stage: 'poteza' } }, { s: { ...s, cfg: { ...s.cfg, vadba: true } } }, { jaz: -1 }]) eq(nagradaZa({ s, jaz: 0, tu: sam, bot, d: D(), ...o }), null);
    eq(xpZa({ zmaga: true, protiLjudem: true, kratka: true }), 50);
  });
  T('krajša tekma se loči od privzete pri 2–10 ekipah', () => {
    for (let n = 2; n <= 10; n++) for (const solo of [true, false]) for (const hitra of [true, false]) {
      const e = Array.from({ length: n }, (_, i) => (solo && i ? { bot: 'kovinar' } : {})), c = veljavne({ v: 5, postavitev: 'vsi', seme: 'k', map: 'm1', ekipe: e, ...(hitra ? privzeto(n, true) : {}) }, solo).tekma();
      eq(jeKratka(createGame(karta(c.map), { ...c, seed: 1 }), e.map(t => (t.bot ? BOT : null))), hitra, `${n} ekip, solo ${solo}, hitra ${hitra}`);
    }
  });
  T('natanko enkrat: ponovljen zapis, osvežitev pred oddajo in med klici; drug igralec v istem brskalniku', async () => {
    const hub = lazniHub(), shramba = laznaShramba(), naredi = h => createNagrade({ hub: h, shramba, objavljena: () => true }), o = { kljuc: 'g1', s: koncana(), jaz: 0, tu: [true, true], bot: [null, null], d: D() };
    const A = naredi(hub); eq(A.zapisi(o), 100); eq(A.zapisi(o), 0); eq(hub.klici, [], 'pred podelitvijo nič');
    const B = naredi(hub); eq(B.zapisi(o), 0, 'po osvežitvi'); await B.placaj(); await A.placaj(); await B.placaj();
    eq([kolikokrat(hub, 'awardXp'), kolikokrat(hub, 'reportGame'), B.stat().tekme], [1, 1, 1]);
    const h2 = lazniHub(); h2.awardXp = (...a) => { h2.klici.push(['awardXp', ...a]); return new Promise(() => {}); };
    const C = naredi(h2); C.zapisi({ ...o, kljuc: 'g2' }); C.placaj(); await new Promise(r => setTimeout(r, 5));
    const h3 = lazniHub(); await naredi(h3).placaj(); eq([kolikokrat(h2, 'awardXp'), kolikokrat(h3, 'awardXp'), kolikokrat(h3, 'reportGame')], [1, 0, 1]);
    ok(naredi(lazniHub('drug')).zapisi(o) > 0);
  });
  T('dokler igra ni objavljena, na TV-ju in pri gledalcu ne gre v hub nič', async () => {
    for (const [ime, h, objavljena, jaz] of [['soon', lazniHub(), false, 0], ['TV', lazniHub('tv', { device: true }), true, 0], ['gledalec', lazniHub(), true, -1]]) {
      const shramba = laznaShramba(), N = createNagrade({ hub: h, shramba, objavljena: () => objavljena });
      eq(N.zapisi({ kljuc: 'g', s: koncana(), jaz, tu: [true, false], bot: [null, BOT], d: D() }), 0, ime); await N.placaj();
      eq([h.klici, shramba.load(kljucOddaje(h.userId), null), shramba.load(kljucStat(h.userId), null)], [[], null, null], ime);
    }
    // shranjeno prej, zdaj spet "soon": čaka, ne odda
    const h = lazniHub(), sh = laznaShramba(); let da = true; const N = createNagrade({ hub: h, shramba: sh, objavljena: () => da }); N.zapisi({ kljuc: 'g', s: koncana(), jaz: 0, tu: [true, true], bot: [null, null], d: D() }); da = false; await N.placaj(); eq(h.klici, []);
  });
  T('soba: host odide, igralec osveži stran; vsak človek odda enkrat, odšli ničesar', async () => {
    let oddanih = 0;
    for (let i = 0; i < 4; i++) {
      const W = svet({ seme: 'nagrade' + i, ljudi: 3, ekip: 4, o: { units: 3, voda: 8, tTurn: 20 } }), hubi = {}, N = {}, sh = {}, dn = {}; W.n.clear(); W.tu = [];
      const vstopi = (u, opt = {}) => {
        sh[u] ??= laznaShramba(); hubi[u] ??= lazniHub(u); N[u] = createNagrade({ hub: hubi[u], shramba: sh[u], objavljena: () => true });
        const d = new Dnevnik(-1, sh[u].load('d', null), p => sh[u].save('d', p)); dn[u] = d;
        W.dodaj(u, { ...opt, dnevnik: d, naKonec: s => queueMicrotask(() => { const n = W.n.get(u)?.seja; if (n?.sedez >= 0) N[u].zapisi({ kljuc: 'g', s, jaz: n.sedez, tu: n.prisotni, bot: n.sedezi.map(q => (q.uid ? null : q.bot)), d: d.povzetek() }); }) });
      };
      ['u0', 'u1', 'u2'].forEach(u => vstopi(u));
      ok(W.teci(() => W.n.get('u1').seja.poteza > 3 + i), 'začetek'); W.odide('u0', i % 2 === 0);
      ok(W.teci(() => W.n.get('u2').seja.poteza > 6 + i && W.n.get('u2').shr), 'sredina'); const shr = JSON.parse(W.n.get('u2').shr); W.odide('u2'); W.teci(() => false, 1000); vstopi('u2', { nazaj: true, shranjeno: shr });
      ok(W.teci(W.konec), 'konec: ' + W.opis()); await Promise.resolve(); const s = W.n.get('u1').seja.s;
      // še ena osvežitev po koncu
      const po = JSON.parse(W.n.get('u2').shr); W.odide('u2'); vstopi('u2', { nazaj: true, shranjeno: po }); W.teci(() => false, 3000); await Promise.resolve();
      for (const u of ['u0', 'u1', 'u2']) await N[u].placaj();
      eq(['u0', 'u1', 'u2'].map(u => kolikokrat(hubi[u], 'reportGame')), [0, +(dn.u1.povzetek().strelov > 0), +(dn.u2.povzetek().strelov > 0)], 'seme ' + i); oddanih += kolikokrat(hubi.u1, 'reportGame') + kolikokrat(hubi.u2, 'reportGame');   // brez strela tekma ne šteje
      const [a, b] = [hubi.u1, hubi.u2].map(h => h.klici.find(c => c[0] === 'reportGame')?.[1]); if (a) eq(a, { won: s.winner === 1, players: 2, score: s.teams[1].st.out }, 'kdor je odšel, ne šteje');
      if (b) eq(b.won, s.winner === 2);
    }
    ok(oddanih >= 5, 'oddanih ' + oddanih); return `oddanih ${oddanih} od 8`;
  });
  T('dnevnik ne spreminja tekme, ponovni odigrani koraki dajo isti povzetek', () => {
    for (const seed of ['d1', 'd2', 'd3']) {
      const cfg = { map: 'm1', seed, units: 3, tTurn: 20, voda: 4, teams: [{ obrat: 'llt', imena: [] }, { obrat: 'pcp', imena: [], bot: { t: 'kovinar' } }] }, spomin = {}; let b = null, t = -1;
      const clovek = { vrsta: 'clovek', korak: s => { if (s.turn !== t) { t = s.turn; b = new Bot(s, { t: 'mojster' }, spomin); } b.misli(1e4); return b.korak(s); } };
      const vnosi = [], d = new Dnevnik(0), k = new Krajevna(cfg, { clovek, stoj: () => false, pred() {}, po() {}, dnevnik: { zacni: s => d.zacni(s), korak: (s, ev, moj) => { d.korak(s, ev, moj); } } });
      const pravi = k.vir; ok(pravi); for (let i = 0; i < 400000 && k.s.stage !== 'konec'; i++) { const v = k.vir; if (v.misli && v !== clovek) v.misli(1e4); const f = v.korak.bind(v); let q; v.korak = s => (q = f(s)); const moj = v === clovek; k.korak(); if (moj) v.korak = f; else delete v.korak; vnosi.push([q, moj]); }
      eq(k.s.stage, 'konec');
      const s = createGame(karta('m1'), cfg), e = new Dnevnik(0); e.zacni(s); for (const [q, moj] of vnosi) e.korak(s, step(s, q), moj);
      eq(hashGame(s), hashGame(k.s)); const p = d.povzetek(); eq(e.povzetek(), p);
      ok(p.strelov > 2 && Object.keys(p.raba).length > 0, 'streli'); const out = Object.values(p.izlocil).reduce((a, n) => a + n, 0); ok(out <= s.teams[0].st.out && out >= s.teams[0].st.out - 1, `izločil ${out}, motor ${s.teams[0].st.out}`);
    }
  });
  T('povzetek: potez bota ne šteje, drobci so od svojega orožja, voda s kladivom', () => {
    const v = (o = {}) => ({ strel: 1, moj: 1, w: 'kovicnik', x: 0, out: [], d: 0, sam: 0, pozno: 0, ...o });
    eq(povzemi([v(), v({ strel: 0, moj: 0, out: [[1, 1], [2, 0]], d: 2000, sam: 1 }), v({ w: 'kladivo', out: [[3, 1]] }), v({ out: [[4, 0], [5, 0]], d: 901 })]), { strelov: 3, raba: { kovicnik: 2, kladivo: 1 }, izlocil: { kladivo: 1, kovicnik: 2 }, hkrati: 2, dalec: 901, kladivoVoda: true, sam: false });
    eq(povzemi([v({ strel: 0, sam: 1 })]).sam, true); eq(povzemi([v({ w: 'constructor' })]).raba, {});
  });
  T('dosežki: vsak pogoj da in ne, vsi ključi so v katalogu, vsaj dva sta skrita', () => {
    const s = koncana(), je = (k, z = s, o = {}) => dosezki(z, 0, { bot: [null, null], d: D(), stat: {}, ...o })[k], kljuci = Object.keys(dosezki(s, 0, { d: D() }));   // dosežka kampanje odklene misija, ne tekma
    eq([...kljuci, ...Object.values(DOSEZKI_KAMPANJE), VSE_ZVEZDICE, 'arhitekt', 'domaci-teren', 'pet-od-petih', 'teden-v-hali', 'ena-in-konec'].sort(), gameAch(IGRA, { hidden: true }).map(a => a.key).sort()); for (const k of kljuci) ok(achDef(k, IGRA) || gameAch(IGRA, { hidden: true }).some(a => a.key === k), k);
    ok(gameAch(IGRA, { hidden: true }).length - gameAch(IGRA).length >= 2 && kljuci.length >= 8 && kljuci.length <= 12);
    ok(je('prva-zmaga') && !je('prva-zmaga', { ...s, winner: 1 })); ok(je('vodja', s, { bot: [null, { t: 'vodja' }] }) && !je('vodja', s, { bot: [null, BOT] }) && !je('vodja', { ...s, winner: 1 }, { bot: [null, { t: 'vodja' }] }));
    ok(je('dva-na-mah', s, { d: D({ hkrati: 2 }) }) && !je('dva-na-mah', s, { d: D({ hkrati: 1 }) })); ok(je('v-hladilno', s, { d: D({ kladivoVoda: true }) }) && !je('v-hladilno'));
    ok(je('dalec', s, { d: D({ dalec: DALEC + 1 }) }) && !je('dalec', s, { d: D({ dalec: DALEC }) })); ok(je('sam-v-vodo', s, { d: D({ sam: true }) }) && !je('sam-v-vodo')); ok(je('vsi-na-malici', { ...s, winner: -1 }) && !je('vsi-na-malici'));
    const nit = koncana(); nit.units.filter(u => u.team === 0).forEach((u, i) => { if (i) u.m = 'ven'; else u.hp = 9; }); ok(je('na-nitki', nit)); nit.units[0].hp = 10; ok(!je('na-nitki', nit)); ok(!je('na-nitki'));
    ok(je('polno-igrisce', koncana(10)) && !je('polno-igrisce', koncana(9)));
    const vse = Object.fromEntries(NAPADALNA.map(w => ['o-' + w, 1])); ok(je('vsa-orozja', s, { stat: vse })); delete vse['o-hrosc']; ok(!je('vsa-orozja', s, { stat: vse })); ok(NAPADALNA.every(w => WEAPON[w].dmg) && WEAPONS.slice(0, 12).filter(w => w.dmg).length === NAPADALNA.length);
    const om = n => Object.fromEntries(WEAPONS.filter(w => w.dmg).slice(0, n).map(w => ['o-' + w.id, 1])); ok(je('polna-omarica', s, { stat: om(15) }) && !je('polna-omarica', s, { stat: om(14) }) && !je('polna-omarica', s, { stat: { 'o-kovicnik': 40 } }));
  });
  T('dnevnik faze 10: virus, dve orožji po kavi in kopija, ki se vrne ali propade, štejejo pravemu orožju', () => {
    const s = createGame(karta('m1'), { seed: 'dn10', teams: ['llt', 'pcp'].map(obrat => ({ obrat, imena: ['A', 'B', 'C'] })), units: 3 }), d = new Dnevnik(0), jaz = s.units.find(u => u.team === 0), on = s.units.filter(u => u.team === 1), po = (turn, a, ...ev) => { if (turn !== s.turn) { s.turn = turn; s.active = a.id; d.korak(s, [{ e: 'poteza' }], false); } d.korak(s, ev, true); };
    s.active = jaz.id; s.turn = 1; d.zacni(s, 0);
    po(1, jaz, { e: 'uporaba', u: jaz.id, w: 'kava', x: 0, y: 0 }, { e: 'strel', u: jaz.id, w: 'virus' }); po(1, jaz, { e: 'strel', u: jaz.id, w: 'kladivo' }, { e: 'zamah', w: 'kladivo', hits: [[on[0].id, 20]] }); po(1, jaz, { e: 'strel', u: jaz.id, w: 'kovicnik' }, { e: 'voda', u: on[0].id });
    po(2, on[1], { e: 'izlocen', u: on[1].id, ek: 0, w: 'virus' }); eq(d.povzetek().izlocil, { kladivo: 1, virus: 1 }); ok(d.povzetek().kladivoVoda);
    const dolg = d.povzetek().dalec; po(3, jaz, { e: 'uporaba', u: jaz.id, w: 'vilicar', x: 0, y: 0 }, { e: 'eksplozija', w: 'vilicar', hits: [[on[2].id, 50]] }, { e: 'izlocen', u: on[2].id, kop: 1 }); eq(d.povzetek().izlocil, { kladivo: 1, virus: 1 }, 'kopija še čaka'); eq(d.povzetek().dalec, dolg, 'vozilo ni dolg strel');
    po(4, on[2], { e: 'propadla', u: on[2].id, ek: 0, w: null, voda: 0 }); eq(d.povzetek().izlocil, { kladivo: 1, virus: 1, vilicar: 1 }); eq(povzemi(JSON.parse(JSON.stringify(Object.values(d.poteze)))).izlocil, d.povzetek().izlocil, 'shranjen dnevnik');
  });
  T('statistika: prišteje tekmo, zavrne pokvarjeno, združi dve napravi', () => {
    const s = koncana(); s.teams[0].st = { ...s.teams[0].st, out: 2, naj: 70 }; const a = dodajStat({ tekme: 1, naj: 90, 'r-kladivo': 1 }, s, 0, D({ izlocil: { kovicnik: 2 } }));
    eq(a, { tekme: 2, naj: 90, 'r-kladivo': 1, zmage: 1, izloceni: 2, 'r-kovicnik': 3, 'o-kovicnik': 2 }); eq(najljubse(a).w.id, 'kovicnik'); eq(najljubse({}), null);
    eq(preveriStat({ tekme: -1, zmage: 1.5, izloceni: '4', naj: 5, 'r-novo': 2, zlo: 3 }), { naj: 5, 'r-novo': 2 }); for (const v of [null, 5, [], 'x']) eq(preveriStat(v), undefined);
    eq(merge.maxBy({ tekme: 3, naj: 10 }, { tekme: 2, naj: 40, 'o-kolut': 1 }), { tekme: 3, naj: 40, 'o-kolut': 1 });
  });
  T('naloge: 6–10, vsaka z dogodkom, ki ga igra res odda v tekmi proti botom ali v dnevnem izzivu', ctx => {
    const g = ctx.games?.find(x => x.id === IGRA); if (!g) return 'preskočeno (brez games.json)';
    const s = koncana(4); s.teams[0].st = { ...s.teams[0].st, out: 5, naj: 80 }; const k = nagradaZa({ s, jaz: 0, tu: [true, false, false, false], bot: [null, BOT, BOT, BOT], d: D() });
    const ima = new Map([...gameEvents({ game: IGRA, ...k.find(c => c[0] === 'reportGame')[1] }).map(e => [e.name, e.value]), ...k.filter(c => c[0] === 'reportEvent').map(c => [c[1], c[2] ?? 1]), ['daily:aluminijada', 1]]);
    ok(g.quests.length >= 6 && g.quests.length <= 10); eq([...new Set(g.quests.map(q => q.tier))].sort(), ['e', 'h', 'm', 'w']);
    for (const q of g.quests) { ok(ima.has(q.event), 'dogodek ' + q.event); if (q.cmp === 'gte') ok(ima.get(q.event) >= q.goal, q.id); }
  });

  /* ---------- prvi obisk ---------- */
  /** Uvod v pravi igri: clovek(s, u) vrne vnos; vrne besedila, ki so se pokazala. */
  const odigraj = (clovek, naj = 9000) => {
    const k = new Krajevna(uvodnaTekma('llt'), { clovek: { vrsta: 'clovek', korak: s => clovek(s, u) }, stoj: () => false, pred() {}, po: (s, ev) => { if (u?.po(s, ev)) koraki.push(u.korak + (u.znova ? '+' : '')); } }), koraki = []; let u = new Uvod(k.s);
    const z = k.s; let i = 0; for (; i < naj && !u.konec && !u.padel; i++) k.korak(); return { u, k, z, koraki, i };
  };
  const cilj = s => { const a = s.units[0], t = s.units[1], levo = t.x < a.x; return { smer: levo ? LEVO : DESNO, a: levo ? 512 - 120 : 120 }; };
  U('igralec začne, tarča je na dosegu, veter je opazen; obrat je izbran, tarča drugačen', () => {
    for (const o of OBRATI) { const c = uvodnaTekma(o.id), s = createGame(karta(c.map), c), [a, t] = s.units, d = Math.abs(a.x - t.x); eq(s.active, 0); ok(d > 150 && d < 400, 'razdalja ' + d); ok(Math.abs(s.wind) >= 3 && Math.abs(s.wind) <= 6); ok(s.teams[0].obrat !== s.teams[1].obrat); eq(s.items?.length || 0, 0); }
  });
  U('štirje koraki se izpolnijo z dejanjem, zaporedje je premik, namerjanje, veter, umik', () => {
    const { u, koraki, i } = odigraj((s, q) => { const c = cilj(s); if (s.stage === 'umik') return { m: c.smer }; if (s.stage !== 'poteza') return null; return q.korak === 'premik' ? { m: c.smer } : q.korak === 'meri' ? { m: 0, c: { k: 'meri', a: c.a, p: 55 } } : { m: 0, c: { k: 'ogenj', a: c.a, p: 55 } }; });
    ok(u.konec, 'konec'); eq(koraki, ['meri', 'veter', 'umik', 'null']); ok(i < 1500, i + ' korakov');
  });
  U('mirovanje ničesar ne izpolni; prezgodnji strel preskoči na umik, zamujen umik se ponovi v naslednji potezi', () => {
    eq(odigraj(() => null, 2000).koraki, []);
    let n = 0; const { u, koraki } = odigraj(s => { const c = cilj(s); if (s.stage === 'umik') return n > 1 ? { m: c.smer } : null; if (s.stage !== 'poteza') return null; return { m: 0, c: { k: 'ogenj', a: c.a, p: 50 + n++ * 0 } }; });
    ok(u.konec); eq(koraki, ['umik', 'umik+', 'null']);
  });
  U('kdor pade iz igre, dobi ponovitev', () => { const { u, k } = odigraj(() => null, 5); k.s.units[0].m = 'ven'; ok(u.po(k.s, [])); ok(u.padel && !u.konec); ok(!u.po(k.s, [])); });
  U('besedila za dotik in tipkovnico so različna, kratka in brez praznih; pojasnilo orožja samo prvič', () => {
    const s = createGame(karta('m1'), uvodnaTekma('llt')), u = new Uvod(s);
    for (u.i = 0; u.i < KORAKI.length; u.i++) for (const w of [-5, 0, 5]) { s.wind = w; const [a, b] = [besedilo(u, s, true), besedilo(u, s, false)]; ok(a && b && a !== b && a.length <= 175 && b.length <= 175, `${u.korak} ${a.length} ${b.length}`); }
    u.i = 3; u.znova = true; ok(/Zdaj/.test(besedilo(u, s, true))); s.wind = 5; u.i = 2; ok(/desno/.test(besedilo(u, s, true)));
    for (const id of ZA_POJASNILO) { ok(WEAPON[id], id); ok(pojasnilo(id, [], true) !== pojasnilo(id, [], false)); eq(pojasnilo(id, [id], true), ''); } eq(pojasnilo('kovicnik', [], true), ''); eq(pojasnilo('constructor', [], true), '');
    ok(/Ogenj/.test(listHTML(true)) && /preslednica/.test(listHTML(false)));
  });
  U('prva tekma: ti proti enemu Vajencu', () => { const c = prvaTekma('abc'); eq([c.aktivne.length, c.aktivne[1].bot, !!c.aktivne[0].bot], [2, 'vajenec', false]); const t = c.tekma(); ok(t.teams[1].bot && !t.teams[0].bot); createGame(karta(t.map), { ...t, seed: 1 }); });
}
