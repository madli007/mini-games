/* Testi za Aluminijado: naključna ozemlja (engine/ozemlja.js) — preverjanje, ponovljivost, led, zaboji pod stropom, izbira karte in koda. */
import { build, at, LED, TLA } from '../games/aluminijada/engine/terrain.js';
import { beri, oznaka, ozemlje, preveri, varna, VELIKOSTI, VRSTA, VRSTE } from '../games/aluminijada/engine/ozemlja.js';
import { jeKarta, karta, MAPS, PRIZORISCA } from '../games/aluminijada/data/maps/index.js';
import { createGame } from '../games/aluminijada/engine/state.js';
import { step } from '../games/aluminijada/engine/step.js';
import { dropCrate } from '../games/aluminijada/engine/items.js';
import { moveUnit, DESNO, SKOK } from '../games/aluminijada/engine/unit.js';
import { hashGame } from '../games/aluminijada/engine/hash.js';
import { odigrajPotezo } from '../games/aluminijada/engine/bots.js';
import { izberiKarto, veljavne, zaShrambo } from '../games/aluminijada/play/nastavitve.js';
import { OBRATI } from '../games/aluminijada/data/obrati.js';

const VEL = ['s', 'm', 'l'], ekipe = n => OBRATI.slice(0, n).map(o => ({ obrat: o.id, imena: o.imena }));
const odtis = m => { let h = 0x811c9dc5; for (let i = 0; i < m.length; i++) h = Math.imul(h ^ m[i], 16777619); return h >>> 0; };
/** Zlati odtis maske in mest: sprememba pomeni druga ozemlja za iste kode — takrat povečaj VERSION. */
const ZLATI = { grici: '633536681/4280768686', otoki: '2151843716/1609059982', jama: '148144200/3511378907', stolpi: '58877824/2784680118', hala: '2839499365/2934377992', zima: '3861556401/2892328146' };

export function aluminijadaOzemljaTests(test, { eq, ok }) {
  const T = (name, f) => test('aluminijada ozemlja: ' + name, f);
  for (const v of VRSTE) {
    T(`${v.ime}: 200 semen prestane preverjanje`, () => {
      for (let i = 0; i < 200; i++) {
        const vel = VEL[i % 3], m = ozemlje({ vrsta: v.id, vel, seme: 'q' + i }), e = preveri(m, { naj: VELIKOSTI[vel].naj, polno: v.polno });
        eq(e, [], m.id); ok(m.poskus >= 0, m.id + ' je varna oblika'); eq(m.W, VELIKOSTI[vel].W);
      }
    });
  }
  T('isto seme da bajtno enako masko in ista mesta; zlati odtisi', () => {
    for (const v of VRSTE) {
      const q = { vrsta: v.id, vel: 'm', seme: 'zlato' }, a = ozemlje(q), b = ozemlje(q), A = build(a).m, B = build(b).m;
      ok(A.every((x, i) => x === B[i]), v.id); eq(a.mesta, b.mesta);
      eq(`${odtis(A)}/${odtis(a.mesta.flat())}`, ZLATI[v.id], v.id);
    }
  });
  T('varna oblika vsake vrste in velikosti je primerna', () => {
    for (const v of VRSTE) for (const vel of VEL) eq(preveri(varna({ vrsta: v.id, vel, seme: 'x' }), { naj: VELIKOSTI[vel].naj, polno: v.polno }), [], v.id + vel);
  });
  T('oznaka karte: branje, neveljavne kode, ročne karte', () => {
    eq(beri('o:grici:m:k7f2q9'), { vrsta: 'grici', vel: 'm', seme: 'k7f2q9' }); eq(oznaka('jama', 's', 'a1'), 'o:jama:s:a1');
    for (const x of ['', null, undefined, 7, {}, [], 'o:', 'o:grici:m', 'o:grici:x:a', 'o:nic:m:a', 'o:constructor:m:a', 'o:grici:m:ČŠ', 'o:grici:m:' + 'a'.repeat(11), 'constructor', '__proto__', 'o:grici:m:a\n', ['m1'], ['o:grici:m:a']]) { eq(jeKarta(x), false, String(x)); eq(karta(x), null); }
    for (const id of Object.keys(MAPS)) ok(karta(id) === MAPS[id]);
    const m = karta('o:hala:l:abc'); eq(m.id, 'o:hala:l:abc'); ok(karta('o:hala:l:abc') === m, 'karta ostane v spominu');
  });
  T('preverjanje zavrne slabe karte', () => {
    const m = ozemlje({ vrsta: 'grici', vel: 'm', seme: 'z' }), slab = o => preveri({ ...m, ...o }, { naj: 16 }).length > 0;
    eq(preveri(m, { naj: 16 }), []); ok(slab({ mesta: m.mesta.slice(0, 10) }), 'premalo mest'); ok(slab({ mesta: [...m.mesta, [m.mesta[0][0] + 20, m.mesta[0][1]]] }), 'preblizu');
    ok(slab({ mesta: [...m.mesta, [800, 200]] }) || slab({ mesta: [...m.mesta, [20, 670]] }), 'v zraku ali ob vodi'); ok(slab({ oblike: [] }), 'prazno');
    const ob = [{ k: 'prav', m: TLA, x: 0, y: 300, w: 1600, h: 460 }, { k: 'prav', m: 0, x: 700, y: 500, w: 200, h: 60 }], mesto = [[800, 559]];
    ok(preveri({ ...m, oblike: ob, mesta: mesto }, { naj: 1, polno: [0, 1] }).some(e => e.startsWith('slabo mesto')), 'zaprta votlina');
  });
  T('zima: klanci so ledeni, začetna mesta ne', () => {
    let z = 0; for (let i = 0; i < 24; i++) { const m = ozemlje({ vrsta: 'zima', vel: VEL[i % 3], seme: 'led' + i }), t = build(m); if (t.m.includes(LED)) z++; for (const [x, y] of m.mesta) ok(at(t, x, y + 1) !== LED, m.id); }
    ok(z === 24, `led na ${z} od 24 kart`);
  });
  T('led: kovinar pospešuje počasi, po spustu tipke drsi in se ustavi, odriv z ledu dela', () => {
    const tek = snov => {
      const m = { ...MAPS.s1, id: 'led', oblike: [{ k: 'prav', m: snov, x: 0, y: 400, w: 1200, h: 360 }], mesta: [[200, 399], [900, 399]], mine: 0, sodi: 0 }, s = createGame(m, { seed: 1, teams: ekipe(2), units: 1, mine: 0 }), u = s.units[0], x0 = u.x, ev = [];
      for (let i = 0; i < 10; i++) moveUnit(s, u, DESNO, 0, ev); const start = u.x - x0;
      for (let i = 0; i < 60; i++) moveUnit(s, u, DESNO, 0, ev); const x1 = u.x; let n = 0; while (u.vx && n < 400) { moveUnit(s, u, 0, 0, ev); n++; }
      const drsa = u.x - x1; moveUnit(s, u, 0, SKOK, ev); ok(u.m === 'zrak', 'skok'); for (let i = 0; i < 200 && u.m !== 'tla'; i++) moveUnit(s, u, 0, 0, ev); eq(u.m, 'tla'); return { start, drsa, n };
    }, a = tek(TLA), b = tek(LED);
    ok(b.start < a.start / 2, `zagon ${b.start} / ${a.start}`); ok(a.drsa < 2 && b.drsa > 10 && b.n < 300, `drsenje ${b.drsa} v ${b.n} korakih`);
  });
  T('jama: zaboji padejo pod strop, ne nanj', () => {
    let n = 0;
    for (let i = 0; i < 30; i++) {
      const s = createGame(karta('o:jama:m:zab' + (i % 5)), { seed: 'z' + i, teams: ekipe(2), units: 2, mine: 0 }), ev = []; if (!dropCrate(s, ev)) continue; n++;
      const c = s.items.at(-1); ok(c.y > 60 && !at(s.T, c.x, c.y), `zaboj v stropu ${c.x}, ${c.y}`);
    }
    ok(n >= 25, `padlo ${n} od 30`);
  });
  T('polna zasedba dobi mesta na vsaki vrsti in velikosti; tekma je na dveh napravah enaka', () => {
    for (const v of VRSTE) for (const vel of VEL) {
      const id = oznaka(v.id, vel, 'poln'), naj = VELIKOSTI[vel].naj, n = naj / 2, mk = () => createGame(karta(id), { seed: 'p', teams: ekipe(n), units: 2 }), a = mk(), b = mk();
      eq(a.units.length, naj, id); eq(a.map, id); eq(hashGame(a), hashGame(b), id); for (let i = 0; i < 90; i++) { step(a, null); step(b, null); } eq(hashGame(a), hashGame(b), id); ok(a.units.every(u => u.m !== 'ven'), id);
    }
  });
  T('boti odigrajo poteze na vsaki vrsti', () => {
    for (const v of VRSTE) { const s = createGame(karta(oznaka(v.id, 'm', 'bot')), { seed: 'b', teams: ekipe(2), units: 2 }), sp = [{}, {}]; for (let i = 0; i < 2 && s.stage !== 'konec'; i++) { const t = s.turn; odigrajPotezo(s, { t: 'vajenec', z: 'napadalen' }, sp[s.units[s.active].team]); ok(s.turn > t || s.stage === 'konec', v.id); } }
  });
  T('izbira karte: samodejno, vrsta, koda, stare nastavitve', () => {
    for (let i = 0; i < 40; i++) ok(jeKarta(izberiKarto('auto', 's' + i, 2, 6)));
    const samo = n => Array.from({ length: 300 }, (_, i) => izberiKarto('auto', 's' + i, n, 6)), dve = samo(2), roc = dve.filter(id => !beri(id)); eq(new Set(dve.filter(beri).map(id => beri(id).vrsta)).size, VRSTE.length, 'samodejno pride do vseh vrst'); ok(roc.length > 75 && roc.length < 130, 'tretjina prizorišč: ' + roc.length);
    for (const n of [2, 5, 8]) { const p = new Set(samo(n).filter(id => !beri(id))), prave = PRIZORISCA.filter(m => n >= m.ekipe[0] && n <= m.ekipe[1]).map(m => m.id); eq([...p].sort(), prave.sort(), n + ' ekip'); }
    eq(izberiKarto('o:jama', 'abc', 2, 6), 'o:jama:m:abc'); eq(izberiKarto('o:jama', 'abc', 5, 10), 'o:jama:l:abc'); eq(izberiKarto('m1', 'abc', 9, 18), 'm1');
    eq(izberiKarto('o:zima:s:x1', 'abc', 2, 6), 'o:zima:s:x1'); eq(izberiKarto('o:zima:s:x1', 'abc', 6, 12), 'o:zima:m:x1'); eq(izberiKarto('o:zima:s:x1', 'abc', 10, 20), 'o:zima:l:x1');
    eq(veljavne({ map: 'l1' }).dejansko.map, 'l1', 'stara izbira'); for (const map of ['o:nic', 'o:constructor', 'constructor', 5, null, {}, ['auto']]) eq(veljavne({ map }).map, 'auto', String(map));
    for (const map of ['auto', 'o:hala', 's1', 'o:otoki:l:k9']) { const c = veljavne({ map, seme: 'abc123' }), d = veljavne(JSON.parse(JSON.stringify(zaShrambo(c)))); eq([d.map, d.seme, d.dejansko.map], [map, 'abc123', c.dejansko.map]); ok(createGame(karta(c.tekma().map), { seed: 1, ...c.tekma() }).units.length > 0); }
    for (const v of Object.values(VRSTA)) ok(v.izgled.length === 3 && v.ime && v.opis);
  });
}
