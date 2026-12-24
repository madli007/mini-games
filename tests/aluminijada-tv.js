// Testi: Aluminijada, TV in čakanje — vloge zaslona, sedeži brez TV-ja, oznake za soigralce, vnaprej izbrano orožje, ocena čakanja, razmik napisov in navidezna soba z desetimi igralci in TV-jem.
import { svet } from './aluminijada-mreza.js';
import { dodajOznako, odloca, vidiOznako, zaslon, ZAMIK } from '../games/aluminijada/net/vloge.js';
import { potrdi, prazen, sedezi } from '../games/aluminijada/net/razpored.js';
import { cakanjeNapis, samoBoti, Trajanja, ukazVnaprej, zaNaprej } from '../games/aluminijada/play/cakanje.js';
import { doVrste, naslednje } from '../games/aluminijada/play/vrsta.js';
import { razmakni } from '../games/aluminijada/view/razmik.js';
import { MAPS } from '../games/aluminijada/data/maps/index.js';
import { OBRATI } from '../games/aluminijada/data/obrati.js';
import { WEAPON } from '../games/aluminijada/data/weapons.js';
import { createGame } from '../games/aluminijada/engine/state.js';
import { step } from '../games/aluminijada/engine/step.js';
import { hashGame } from '../games/aluminijada/engine/hash.js';
import { activeUnit } from '../games/aluminijada/engine/turn.js';

const igra = (strani, o = {}) => createGame(MAPS.m1, { seed: 7, units: 1, ...o, teams: strani.map((q, i) => ({ obrat: OBRATI[i].id, stran: q, imena: [] })) });
const naPotezo = s => { while (s.stage !== 'poteza') step(s, null); };
/** Soba s TV-jem, ki je lahko host; seje igralcev so u0, u1 … */
function sTv(o, host = true) {
  const W = svet(o); if (host) { W.host = 'tv'; W.tu.unshift('tv'); }
  W.dodaj('tv', { zamik: () => ZAMIK.tv, odloca: () => 'u0' }); if (o.po) for (const n of W.n.values()) o.po(n); return W;
}
const S = (W, u) => W.n.get(u).seja;

export function aluminijadaTvTests(test, { eq, ok }) {
  const T = (ime, f) => test('aluminijada tv: ' + ime, f), D = (ime, f) => test('aluminijada tv dolgo: ' + ime, f);
  const konec = (W, opis = '') => { ok(W.teci(W.konec, 40 * 60 * 1000), `${opis} ni konca: ${W.opis()}`); ok(W.enako(), opis + ' različni odtisi'); eq(W.opozorila, [], opis); };

  T('vloga zaslona za vse kombinacije in kdo odloča, ko je host TV', () => {
    for (const tv of [false, true]) for (const tvTu of [false, true]) for (const sedez of [false, true]) eq(zaslon({ tv, tvTu, sedez }), tv ? 'tv' : tvTu && sedez ? 'krmilnik' : 'oboje', `${tv} ${tvTu} ${sedez}`);
    const L = [{ id: 'a' }, { id: 'b' }]; eq(odloca('b', L), 'b'); eq(odloca('tv', L), 'a'); eq(odloca('tv', []), 'tv');
  });
  T('TV in gledalec nikoli ne dobita sedeža, tudi ob desetih igralcih', () => {
    const L = [{ id: 'tv', nickname: 'TV', device: true }, ...Array.from({ length: 10 }, (_, i) => ({ id: 'i' + i, nickname: 'N' + i })), { id: 'g', nickname: 'G', watching: true }];
    for (const postavitev of ['vsi', '5v5', 'skupaj', 'meri']) {
      let r = prazen(); for (const p of L) r = potrdi(r, p.id, { obrat: 'llt', stran: 0 }, L, { postavitev }); eq(r.izbire.some(q => q[0] === 'tv' || q[0] === 'g'), false);
      const q = sedezi(r, L, { postavitev, mest: 4 }, 1); eq(q.sedezi.length, 10); eq(q.sedezi.filter(m => m.uid).length, 10); ok(!q.sedezi.some(m => m.uid === 'tv' || m.uid === 'g'));
    }
  });
  T('vnaprej izbrano orožje: odda se na svoji potezi; brez zaloge, neodprto ali neznano se tiho prezre', () => {
    const s = igra([0, 1]); const m = activeUnit(s).team; eq(ukazVnaprej(s, m, 'zebljalnik'), null, 'v pripravi še ne'); naPotezo(s);
    eq(ukazVnaprej(s, m, 'zebljalnik'), { k: 'orozje', id: 'zebljalnik' }); eq(ukazVnaprej(s, 1 - m, 'zebljalnik'), null, 'tuja poteza');
    for (const id of ['malica', 'vpn', 'bomba', 'constructor', null, s.teams[m].w]) eq(ukazVnaprej(s, m, id), null, String(id));
    s.teams[m].ammo.nosilec = 0; eq(ukazVnaprej(s, m, 'nosilec'), null, 'brez zaloge'); ok(!zaNaprej(s, m, WEAPON.nosilec));
    ok(zaNaprej(s, m, WEAPON.ostruzki), 'odprto v naslednjem krogu'); ok(!zaNaprej(s, m, WEAPON.malica), 'šele čez dva kroga');
    const h = hashGame(s); ukazVnaprej(s, m, 'zebljalnik'); eq(hashGame(s), h, 'stanja ne spremeni');
  });
  T('čakanje: število potez in čas iz dejanskih trajanj', () => {
    const s = igra([0, 1, 2]), t = new Trajanja(), jaz = doVrste(s, activeUnit(s).team); eq(jaz, []); t.poteza(s, false);
    const zadnja = naslednje(s, 2)[1], prva = naslednje(s, 1)[0]; eq(doVrste(s, zadnja).length, 2); const a = t.do(s, zadnja); eq(a.potez, 2); ok(a.sekund > 40, 'ocena brez meritev ' + a.sekund);
    for (let i = 0; i < 6; i++) { const k = s.turn; while (s.turn === k) step(s, s.stage === 'poteza' && s.clock < s.cfg.tTurn * 60 - 300 ? { m: 0, c: { k: 'konec' } } : null); t.poteza(s, false); }
    const b = t.do(s, zadnja === activeUnit(s).team ? prva : zadnja); ok(b.sekund > 5 && b.sekund < 30, 'po meritvah ' + b.sekund); eq(t.do(s, activeUnit(s).team), null); eq(t.do(s, -1), null);
    eq(cakanjeNapis({ potez: 1, sekund: 31 }), 'naslednji si na vrsti, približno 30 s'); eq(cakanjeNapis({ potez: 5, sekund: 130 }), 'na vrsti si čez 5 potez, približno 2 min'); eq(cakanjeNapis(null), '');
  });
  T('samo še boti: ko so vsi prisotni ljudje izločeni', () => {
    const s = igra([0, 1, 2, 3]), q = [{ uid: 'a' }, { uid: 'b' }, { uid: null }, { uid: null }], ven = t => { for (const u of s.units) if (u.team === t) u.m = 'ven'; };
    ok(!samoBoti(s, q)); ven(0); ok(!samoBoti(s, q)); ok(samoBoti(s, q, [false, true]), 'živ je samo odsotni'); ven(1); ok(samoBoti(s, q)); ok(!samoBoti(s, q.map(() => ({ uid: null }))), 'brez ljudi');
  });
  T('napisi se ne prekrivajo: 10 ekip na kupu, telefon 375 in TV 1280', () => {
    for (const [sirina, w, h, n] of [[375, 42, 18, 20], [375, 74, 34, 6], [812, 74, 34, 14], [1280, 70, 34, 20], [1280, 150, 62, 10]]) for (let k = 0; k < 40; k++) {
      const list = Array.from({ length: n }, (_, i) => ({ x: sirina / 2 + ((i * 37 + k * 11) % 60) - 30, y: 420 + ((i * 13 + k) % 25), w, h })), m = razmakni(list, sirina, 0); eq(m.length, n);
      for (let i = 0; i < n; i++) { ok(m[i].x >= w / 2 - 0.1 && m[i].x <= sirina - w / 2 + 0.1 && m[i].y - h >= -0.1, `na zaslonu ${sirina} ${JSON.stringify(m[i])}`); for (let j = 0; j < i; j++) ok(Math.abs(m[i].x - m[j].x) >= w - 0.1 || Math.abs(m[i].y - m[j].y) >= h - 0.1, `${sirina} ${i}/${j}`); }
    }
    eq(razmakni([{ x: 100, y: 50, w: 40, h: 10 }], 375), [{ x: 100, y: 50, i: 0 }], 'sam ostane na mestu');
  });

  /* ---------- oznake ---------- */
  T('oznake: vidi jih samo stran pošiljatelja, največ dve, izginejo s potezo, odtis ostane', () => {
    ok(vidiOznako([{ stran: 0 }, { stran: 1 }, { stran: 0 }], 0, 2)); for (const [m, od] of [[0, 1], [-1, 0], [0, -1], [0, 9]]) ok(!vidiOznako([{ stran: 0 }, { stran: 1 }, { stran: 0 }], m, od), `${m} ${od}`);
    let l = []; for (let i = 0; i < 4; i++) l = dodajOznako(l, { sedez: i % 2, poteza: 1, i: 0, t: i }); l = dodajOznako(l, { sedez: 0, poteza: 1, i: 1, t: 9 }); eq(l.map(o => o.t), [1, 2, 3, 9]);
    const W = sTv({ seme: 'ozn', ljudi: 4, ekip: 4, strani: [0, 1, 0, 1], o: { hp: 50 } }); ok(W.teci(() => S(W, 'u0').s?.stage === 'poteza' && ['u1', 'u3'].includes(S(W, 'u0').vodja), 90000));
    const pred = S(W, 'u0').odtis; ok(S(W, 'u0').oznaci(0, 100, 200)); eq(S(W, 'u0').odtis, pred, 'stanje je isto'); ok(!S(W, 'u0').oznaci(1, 1, 1), 'premor med oznakama'); ok(!S(W, 'tv').oznaci(0, 1, 1), 'TV ne pošilja'); ok(!S(W, S(W, 'u0').vodja).oznaci(0, 1, 1), 'kdor je na potezi, ne pošilja');
    for (let i = 0; i < 4; i++) W.korak(); eq(['u0', 'u1', 'u2', 'u3', 'tv'].map(u => S(W, u).oznake.length), [1, 0, 1, 0, 0]);
    for (let k = 0; k < 2; k++) { for (let i = 0; i < 9; i++) W.korak(); S(W, 'u0').oznaci(1, 5 + k, 5); } for (let i = 0; i < 4; i++) W.korak(); ok(S(W, 'u2').oznake.length <= 2);
    S(W, 'u1').onMessage('oznaka', { gid: 'g', poteza: S(W, 'u1').poteza, i: 0, x: 1, y: 1 }, 'u0'); eq(S(W, 'u1').oznake, [], 'nasprotnik jo zavrže'); S(W, 'u2').onMessage('oznaka', { gid: 'g', poteza: S(W, 'u2').poteza, i: 7, x: NaN, y: 1 }, 'u0');
    const t = S(W, 'u2').poteza; W.teci(() => S(W, 'u2').poteza > t); eq(S(W, 'u2').oznake, []); konec(W);
  });

  /* ---------- TV v sobi ---------- */
  T('TV je host in odide sredi poteze ali med letom, nato se vrne', () => {
    for (const let_ of [false, true]) {
      const W = sTv({ seme: let_ ? 'tvhfalse' : 'tvh', ljudi: 3, ekip: 4, o: { units: 2 } }); eq(S(W, 'tv').sedez, -1);
      ok(W.teci(() => { const v = S(W, 'tv').vodja; return v && v !== 'tv' && (let_ ? S(W, v).s?.shots.length > 0 : S(W, v).s?.stage === 'poteza' && S(W, v).odigranih > 180); }), 'poteza človeka'); ok(S(W, 'tv').lead, 'TV je host');
      const v = S(W, 'tv').vodja; W.n.get(v).skoki = 0; W.odide('tv', let_); W.teci(() => false, 9000); ok(W.seje().some(n => n.lead), 'nov host'); eq(W.n.get(v).skoki, 0, 'poteza se ni prekinila');
      const tv = W.dodaj('tv', { nazaj: true, zamik: () => ZAMIK.tv }).seja; ok(W.teci(() => tv.s && tv.poteza === S(W, v).poteza, 20000), 'TV se vrne'); eq(tv.sedez, -1); konec(W, String(let_));
    }
  });
  T('zamik TV-ja: pod 250 ms v dobrem omrežju, ob zastojih se medpomnilnik podaljša', () => {
    const izmeri = (zamik, izguba) => {
      const W = sTv({ seme: 'zam' + zamik, ljudi: 3, ekip: 3, zamik, izguba, o: { tTurn: 30 } }, false), l = []; let zg = [];
      W.teci(() => { const tv = S(W, 'tv'), v = tv.vodja; if (v && v !== 'tv' && S(W, v).s.stage === 'poteza' && S(W, v).poteza === tv.poteza) { zg.push([W.t, S(W, v).odigranih]); if (tv.odigranih > 60) { const q = zg.find(z => z[1] >= tv.odigranih); if (q) l.push(W.t - q[0]); } } else zg = []; return W.konec(); });
      l.sort((a, b) => a - b); eq(W.opozorila, []); return { sred: l.reduce((a, b) => a + b, 0) / l.length, p95: l[Math.floor(l.length * 0.95)], zastojev: S(W, 'tv').stevec.zastojev };
    };
    const a = izmeri([15, 45], 0), b = izmeri([40, 160], 0.03); ok(a.sred < 250, 'povprečje ' + a.sred); ok(b.sred < 450, 'slabo ' + b.sred);
    return `15–45 ms: povprečje ${Math.round(a.sred)} ms, 95 % ${a.p95} ms, zastojev ${a.zastojev}; 40–160 ms in 3 % izgube: ${Math.round(b.sred)} ms, 95 % ${b.p95} ms, zastojev ${b.zastojev}`;
  });
  T('vsi ljudje izločeni: boti tečejo 2×, preskok na podelitev odloči prvi igralec, ne drugi', () => {
    const W = sTv({ seme: 'ven', ljudi: 2, ekip: 6, pravi: true, o: { units: 1, voda: 0 } }); W.teci(() => S(W, 'tv').poteza >= 2 && W.seje().every(n => n.poteza === S(W, 'tv').poteza && n.s.stage === 'priprava'));
    const vMotorju = f => { for (const n of W.seje()) f(n.s); }; vMotorju(s => { for (const u of s.units) if (u.team < 2) { u.m = 'ven'; u.hp = 0; } });
    // stanje je spremenjeno na vseh enako, zato se odtisi do naslednje poteze spet ujamejo
    ok(W.teci(() => S(W, 'tv').vir.vrsta === 'bot' && S(W, 'tv').s.stage === 'poteza', 60000)); ok(S(W, 'u0').samoBoti);
    const t0 = W.t, k0 = S(W, 'tv').odigranih, p0 = S(W, 'tv').poteza; for (let i = 0; i < 20; i++) W.korak(); if (S(W, 'tv').poteza === p0) { const v = (S(W, 'tv').odigranih - k0) / ((W.t - t0) * 0.06); ok(v > 1.8 && v < 2.2, 'hitrost ' + v); eq(S(W, 'u1').hitro, 2, 'telefon sledi'); }
    S(W, 'u1').tempo(-1); for (let i = 0; i < 6; i++) W.korak(); ok(!S(W, 'tv').preskakuje, 'drugi igralec ne odloča'); const zac = W.t, posl = W.poslano.tv; S(W, 'u0').tempo(-1); ok(W.teci(W.konec, 60000), 'konec: ' + W.opis()); ok(W.enako()); const s = (W.t - zac) / 1000; ok(s < 40, 'trajanje ' + s);
    ok((W.poslano.tv - posl) / s <= 20, `${(W.poslano.tv - posl) / s} sporočil na sekundo`); return `do podelitve ${s.toFixed(1)} s`;
  });
  D('10 igralcev in TV do konca: enak odtis, promet pod mejo 20 sporočil na sekundo', () => {
    const W = sTv({ seme: 'deset', ljudi: 10, ekip: 10, karta: 'l1', izguba: 0.01, zamik: [15, 60], o: { units: 2, tTurn: 20 } }), okno = {}; let naj = 0, najSoba = 0, najB = 0;
    W.naPoslano = (u, t, q, b) => { const i = Math.floor(W.t / 5000), k = okno[i] ||= { n: {}, v: 0, b: 0 }; k.n[u] = (k.n[u] || 0) + 1; k.v++; k.b += b + 90; naj = Math.max(naj, k.n[u] / 5); najSoba = Math.max(najSoba, k.v / 5); najB = Math.max(najB, k.b / 5); };
    konec(W); const vseh = Object.values(W.poslano).reduce((a, b) => a + b, 0) / (W.t / 1000); ok(naj <= 20, naj + ' na napravo');
    return `${S(W, 'tv').poteza} potez, ${(W.t / 60000).toFixed(1)} min; naprava največ ${naj.toFixed(1)}, soba povprečno ${vseh.toFixed(1)} in največ ${najSoba.toFixed(1)} sporočil na sekundo (${(najB / 1000).toFixed(1)} kB/s)`;
  });
}
