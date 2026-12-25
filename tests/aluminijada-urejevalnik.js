// Testi: Aluminijada, karte igralcev — zapis in preverjanje, oznaka, register, urejanje, osnutki dveh naprav, pogoj za objavo in pošiljanje karte v sobi.
import { besediloNapake, cistoIme, createRegister, izZapisa, jeOznakaLastne, MEJE, oznakaZapisa, PRAZNA, preveriObliko, preveriZapis, vZapis } from '../games/aluminijada/engine/lastna.js';
import { dodajLastno, jeKarta, karta, MAPS, register } from '../games/aluminijada/data/maps/index.js';
import { ozemlje, VRSTE } from '../games/aluminijada/engine/ozemlja.js';
import { at, build, ZRAK } from '../games/aluminijada/engine/terrain.js';
import { hashMask } from '../games/aluminijada/engine/hash.js';
import { createGame } from '../games/aluminijada/engine/state.js';
import { int, next, seedOf } from '../games/aluminijada/engine/rng.js';
import { izberiKarto, veljavne } from '../games/aluminijada/play/nastavitve.js';
import { OBRATI } from '../games/aluminijada/data/obrati.js';
import { copic, dodajObliko, izbrisi, izKarte, mnogokotnik, podTocko, poravnajMesta, pravokotnik, predlagajMesta, premakni, velikost, zrcali, Zgodovina } from '../games/aluminijada/editor/model.js';
import { kopijaImena, NAJ_OSNUTKOV, Osnutki, preveriOsnutek } from '../games/aluminijada/editor/osnutki.js';
import { besediloObjave, pogoj } from '../games/aluminijada/editor/objava.js';
import { SupabaseBackend } from '../shared/adapters/supabase.js';
import { svet } from './aluminijada-mreza.js';

const kopija = v => JSON.parse(JSON.stringify(v)), obrni = (k, v) => (v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).reverse()) : v);
const maska = m => hashMask(build(m).m), ekipe = n => OBRATI.slice(0, n).map((o, i) => ({ obrat: o.id, imena: o.imena, stran: i }));
/** Dobra karta velikosti s za teste: kopija ročne karte. */
export const dobra = (id = 'livarna', ime = 'Moja karta') => vZapis(MAPS[id], ime);

export function aluminijadaUrejevalnikTests(test, { eq, ok }) {
  const T = (name, f) => test('aluminijada karte igralcev: ' + name, f), M = (name, f) => test('aluminijada mreza karte: ' + name, f);
  const napake = z => preveriObliko(z).napake.map(q => q.k);

  /* ---------- zapis ---------- */
  T('seznam skupnosti poimenuje povezavo do avtorja (sicer PostgREST vrne PGRST201)', async () => {
    const klici = [], q = new Proxy({}, { get: (_, k) => (k === 'then' ? ok => ok({ data: null, error: null }) : () => q) }), client = { from: t => ({ select: s => { klici.push([t, s]); return q; } }) };
    const B = SupabaseBackend.prototype; await B.getLevel.call({ client }, { game: 'aluminijada', id: 'x' }); try { await B.listLevels.call({ client }, { game: 'aluminijada' }); } catch { /* prazen odgovor */ }
    eq(klici.length, 2); for (const [t, s] of klici) ok(s.endsWith(`,profiles!${t}_user_id_fkey(nickname,avatar,equipped)`), s);
  });
  T('ročne karte in ozemlja v zapisu dajo isto masko, zapis se vrne brez izgube', () => {
    for (const m of Object.values(MAPS)) {
      if (m.id === 'sevojno') continue;                                      // trak čez jašek je v ročni karti pod izrezom, karte igralcev rišejo trak vedno zadnji
      const { q, napake: e } = preveriObliko(vZapis(m)); eq(e, [], m.id); const k = izZapisa(q);
      eq(maska(k), maska(m), m.id); eq([k.W, k.H, k.voda, k.vel, k.tekocina, k.prostor, !!k.strop], [m.W, m.H, m.voda, m.vel, m.tekocina, m.prostor, !!m.strop], m.id); eq(k.trakovi, m.trakovi, m.id);
      const drugic = preveriObliko(kopija(q)); eq(drugic.q, q, 'brez izgube'); eq(vZapis(k, q.ime).map.length, k.oblike.length);
    }
    for (const v of VRSTE) for (const vel of 'sml') { const m = ozemlje({ vrsta: v.id, vel, seme: 'zapis' }), r = preveriZapis(vZapis(m)); eq(r.napake, [], m.id); eq(maska(r.karta), maska(m), m.id); }
  });
  T('oznaka: premešani ključi in ime je ne spremenijo, vsako polje za igro ali videz pa', () => {
    const z = dobra('valjarna'), a = preveriZapis(z).karta, b = preveriZapis(JSON.parse(JSON.stringify(z), obrni)).karta;
    ok(jeOznakaLastne(a.id), a.id); eq(b.id, a.id); eq(maska(b), maska(a)); eq(preveriZapis({ ...z, ime: 'Drugo ime', tuje: 5 }).karta.id, a.id); ok(!('tuje' in preveriObliko({ ...z, tuje: 5 }).q));
    const idji = new Set([a.id]); for (const p of [{ voda: 670 }, { talina: 1 }, { strop: 1 }, { videz: 'menza' }, { mine: 1 }, { sodi: 0 }, { trakovi: z.trakovi.slice(1) }, { mesta: z.mesta.slice(1) }, { map: z.map.slice(1) }, { map: [z.map[1], z.map[0], ...z.map.slice(2)] }]) idji.add(oznakaZapisa(preveriObliko({ ...z, ...p }).q));
    eq(idji.size, 11); eq(oznakaZapisa(preveriObliko(PRAZNA('m')).q), oznakaZapisa(preveriObliko(kopija(PRAZNA('m'))).q));
  });
  T('meje: tik pod gre, tik nad ne', () => {
    const z = PRAZNA('m'), W = 1600, da = (p, op) => eq(napake({ ...z, ...p }), [], op + ' da'), ne = (p, k, op) => eq(napake({ ...z, ...p }), [k], op + ' ne'), o = (...s) => ({ map: [s] });
    da(o('p', 1, -100, -100, W + 200, 920), 'pravokotnik'); for (const s of [[-101, 0, 5, 5], [0, -101, 5, 5], [0, 0, W + 101, 5], [0, 0, 5, 821], [0, 0, 0, 5], [0.5, 0, 5, 5], ['1', 0, 5, 5], [NaN, 0, 5, 5], [0, 0, Infinity, 5]]) ne(o('p', 1, ...s), 'oblika', 'pravokotnik ' + s);
    da(o('k', 0, W + 100, 820, 200), 'krog'); da(o('k', 4, 0, 0, 4), 'krog'); for (const s of [[1, 5, 5, 3], [1, 5, 5, 201], [5, 5, 5, 9], [-1, 5, 5, 9], [1, W + 101, 5, 9], [1, 5, 821, 9]]) ne(o('k', ...s), 'oblika', 'krog ' + s);
    da(o('c', 1, 6, 5, 5), 'čopič'); da(o('c', 1, 60, 5, 5, 50, 5), 'čopič'); for (const s of [[1, 5, 5, 5], [1, 61, 5, 5], [1, 6, 5], [1, 6, 5, 5, 6], [1, 6]]) ne(o('c', ...s), 'oblika', 'čopič ' + s);
    da(o('m', 1, 0, 0, 0, 9, 9, 0, 9), 'mnogokotnik'); for (const s of [[1, 0, 0, 0, 9, 9], [1, 2, 0, 0, 9, 9, 0, 9], [1, 0, 0, 0, 9, 9, 0, 9, 9]]) ne(o('m', ...s), 'oblika', 'mnogokotnik ' + s); ne(o('x', 1, 0, 0, 9, 9), 'oblika', 'vrsta');
    const kvad = ['p', 1, 0, 0, 9, 9]; da({ map: Array(200).fill(kvad) }, 'oblik'); ne({ map: Array(201).fill(kvad) }, 'oblik', 'oblik');
    const crta = n => ['c', 1, 60, ...Array.from({ length: n }, (_, i) => [i % 2, 0]).flat()], poli = n => ['m', 1, 0, ...Array.from({ length: n }, (_, i) => [i % 50, i % 40]).flat()];
    da({ map: [poli(1500)] }, 'točk'); ne({ map: [poli(1500), poli(3)] }, 'tock', 'točk'); ne({ map: [poli(1501)] }, 'oblika', 'točk v eni obliki');
    da({ map: [crta(1200)] }, 'krogov'); ne({ map: [crta(1201)] }, 'krogov', 'krogov'); eq(preveriObliko({ ...z, map: [['c', 1, 10, 0, 0, 100, 0]] }).stevec.krogov, 21); eq(izZapisa({ ...z, map: [['c', 1, 10, 0, 0, 100, 0]] }).oblike.length, 21);
    for (const v of [560, 690]) da({ voda: v }, 'gladina'); for (const v of [559, 691, 600.5, '600', null]) ne({ voda: v }, 'zapis', 'gladina ' + v); for (const k of ['mine', 'sodi']) { da({ [k]: 8 }, k); ne({ [k]: 9 }, 'zapis', k); ne({ [k]: -1 }, 'zapis', k); }
    da({ trakovi: Array(6).fill([0, 300, 120, 1]) }, 'trakov'); ne({ trakovi: Array(7).fill([0, 300, 120, 1]) }, 'trakov', 'trakov'); da({ trakovi: [[W - 360, 300, 360, -1]] }, 'trak'); for (const t of [[0, 300, 119, 1], [0, 300, 361, 1], [0, 300, 200, 0], [0, 300, 200, 2], [W - 359, 300, 360, 1], [-1, 300, 200, 1], [0, 300, 200]]) ne({ trakovi: [t] }, 'trak', 'trak ' + t);
    da({ mesta: Array(28).fill([5, 5]) }, 'mest'); ne({ mesta: Array(29).fill([5, 5]) }, 'mest', 'mest'); for (const p of [[5], [5, 721], [W + 1, 5], [5, 5.5]]) ne({ mesta: [p] }, 'zapis', 'mesto ' + p);
    ne({ v: 2 }, 'novejsa', 'različica'); for (const p of [{ v: 0 }, { v: undefined }, { vel: 'x' }, { vel: 'constructor' }, { size: [60, 36] }, { size: [80, 35] }, { size: 80 }, { videz: 'toString' }, { videz: 'x' }, { talina: 2 }, { strop: true }, { map: null }, { mesta: {} }]) ne(p, 'zapis', JSON.stringify(p));
    // največji mogoči zapis (vse meje hkrati) gre v dovoljeno velikost
    const naj = { ...z, ime: 'Ž'.repeat(40), map: [...Array.from({ length: 10 }, () => ['m', 1, 1, ...Array(300).fill(-100)]), ...Array(190).fill(['p', 1, -100, -100, 1800, 920])], mesta: Array(28).fill([1600, 700]), trakovi: Array(6).fill([1200, 700, 360, -1]) }, r = preveriObliko(naj); eq(r.napake, []); ok(r.stevec.znakov <= MEJE.znakov, 'znakov ' + r.stevec.znakov);
    return `največji zapis ${r.stevec.znakov} znakov`;
  });
  T('500 pokvarjenih zapisov: brez izjeme, brez NaN in hitro', () => {
    const r = { rng: seedOf('pokvari') }, viri = [dobra('livarna'), dobra('valjarna'), vZapis(ozemlje({ vrsta: 'zima', vel: 's', seme: 'x' }))], smeti = [null, undefined, NaN, Infinity, -1, 0.5, 1e9, '5', '', [], {}, true, '__proto__', [[]], -0]; let slabih = 0, ms = 0;
    for (let i = 0; i < 500; i++) {
      const z = kopija(viri[i % 3]); for (let k = int(r, 1, 3); k > 0; k--) { let o = z; for (;;) { const kl = Object.keys(o), j = kl[int(r, 0, kl.length - 1)]; if (o[j] && typeof o[j] === 'object' && next(r) < 0.8 && Object.keys(o[j]).length) { o = o[j]; continue; } if (next(r) < 0.2) { if (Array.isArray(o)) o.splice(+j, 1); else delete o[j]; } else o[j] = smeti[int(r, 0, smeti.length - 1)]; break; } }
      const t0 = performance.now(), v = preveriZapis(z); ms += performance.now() - t0;
      if (!v.karta) { slabih++; ok(v.napake.length && v.napake.every(e => /^[A-ZČŠŽ].*\.$/.test(besediloNapake(e))), JSON.stringify(v.napake)); } else ok(v.karta.oblike.every(o => Object.values(o).flat(2).every(x => typeof x === 'string' || Number.isInteger(x))), 'cela števila');
    }
    ok(slabih > 350, 'slabih ' + slabih); ok(ms / 500 < 5, `povprečje ${(ms / 500).toFixed(1)} ms`); for (const z of [null, 5, 'x', [], () => 1, { get v() { throw new Error('past'); } }]) ok(!preveriZapis(z).karta);
    return `${slabih} zavrnjenih, ${(ms / 500).toFixed(1)} ms`;
  });
  T('napake karte so razumljivi stavki z mestom', () => {
    const z = dobra(), W = 1600, n = p => preveriZapis({ ...z, ...p }).napake.map(e => besediloNapake(e, { W, talina: 1 })).join(' '); eq(n({}), '');
    ok(/preblizu taline/.test(n({ mesta: [...z.mesta, [1500, 672]] }))); ok(/lebdi v zraku/.test(n({ mesta: [...z.mesta, [800, 100]] })) && /na sredini/.test(n({ mesta: [...z.mesta, [800, 100]] }))); ok(/premalo: 5 od najmanj 6/.test(n({ mesta: z.mesta.slice(0, 5) })));
    ok(/preblizu drugega/.test(n({ mesta: [...z.mesta, z.mesta[0]] }))); ok(/Tal je premalo/.test(n({ map: [] }))); ok(/skoraj polna/.test(n({ map: [['p', 1, 0, 0, W, 760]] }))); ok(/Jekla je preveč/.test(n({ map: [['p', 3, 0, 500, W, 200]] }))); ok(/v tleh/.test(n({ map: [...z.map, ['p', 1, 0, 300, W, 400]] })));
    ok(/na ledu/.test(n({ map: [['p', 4, 0, 500, W, 200]], mesta: [100, 400, 700, 900, 1200, 1500].map(x => [x, 500]) }))); ok(/votlini/.test(n({ map: [['p', 1, 0, 300, W, 400], ['p', 0, 200, 500, 200, 60]], mesta: [[300, 560], [100, 300], [600, 300], [800, 300], [1000, 300], [1300, 300]] })));
  });
  T('register: samo znane karte, zadnjih 16, pripeta ostane; stare poti neznane ne sprejmejo', () => {
    const R = createRegister(4), id = i => R.dodaj({ ...dobra(), voda: 670 + i }).karta.id, prva = id(0); R.pripni('tekma', prva); const l = [1, 2, 3, 4, 5].map(id); eq(R.stevilo, 4); ok(R.ima(prva) && !R.ima(l[0]) && R.ima(l[4])); R.pripni('tekma', null); id(6); ok(!R.ima(prva));
    ok(!jeKarta('u:00000000') && !karta('u:00000000') && !jeKarta('u:1') && !jeKarta('u:__proto__')); eq(veljavne({ map: 'u:00000000', seme: 'a' }).map, 'auto');
    const { karta: k } = dodajLastno(dobra('livarna', 'Za igro'), { objava: 'abcd-1', avtor: 'jaz' }); ok(jeKarta(k.id) && karta(k.id) === k); eq(register.meta(k.id), { objava: 'abcd-1', avtor: 'jaz' }); eq(izberiKarto(k.id, 'x', 4, 8), k.id); eq(veljavne({ map: k.id, seme: 'a' }).dejansko.map, k.id);
    eq(dodajLastno({ ...dobra(), voda: 1 }).karta, null); eq(cistoIme('  a\u202eb\n<img onerror=x>  '), 'a b <img onerror=x>'); eq(cistoIme(5), ''); eq(preveriObliko({ ...dobra(), ime: 5 }).q.ime, 'Brez imena');
  });
  T('na premajhni karti stoji 20 kovinarjev, drugje pravilo ostane', () => {
    const z = { ...PRAZNA('s'), map: [['p', 1, 300, 500, 600, 260]], mesta: [330, 390, 530, 640, 815, 885].map(x => [x, 500]) }, { karta: k, napake: e } = preveriZapis(z); eq(e, []);
    const s = createGame(k, { seed: 1, teams: ekipe(10), units: 2 }); eq(s.units.length, 20); for (const u of s.units) ok(at(s.T, u.x, u.y + 1) !== ZRAK && u.x > 290 && u.x < 910);
    let padla = false; try { createGame({ ...k, lastna: 0 }, { seed: 1, teams: ekipe(10), units: 2 }); } catch { padla = true; } ok(padla);
  });
  T('največja dovoljena karta se sestavi hitro', () => {
    const crta = Array.from({ length: 20 }, (_, i) => ['c', 1 + i % 3, 60, ...Array.from({ length: 30 }, (_, j) => [(i * 77 + j * 53) % 2400, 100 + (i * 31 + j * 60) % 600]).flat()]), z = { ...PRAZNA('l'), map: [] }; for (const c of crta) if (!napake({ ...z, map: [...z.map, c] }).length) z.map.push(c);
    while (z.map.length < 200) z.map.push(z.map.length % 2 ? ['k', z.map.length % 5, z.map.length * 12, 300, 200] : ['m', 1, 1, ...Array.from({ length: 10 }, (_, j) => [z.map.length * 11 % 2400 + (j % 5) * 90, j * 70]).flat()]);
    while (napake(z).length) z.map.pop(); const q = preveriObliko(z); let naj = Infinity; for (let i = 0; i < 10; i++) { const t = performance.now(); build(izZapisa(q.q)); naj = Math.min(naj, performance.now() - t); } ok(naj < 150, naj.toFixed(0) + ' ms'); return `${naj.toFixed(0)} ms, ${JSON.stringify(q.stevec)}`;
  });

  /* ---------- urejanje ---------- */
  T('čopič, premik, brisanje in iskanje pod kazalcem', () => {
    let q = PRAZNA('m'); q = dodajObliko(q, copic(q, 1, 22, [[100, 100], [150, 100.4], [200, 100], [200, 300]])); eq(q.map[0], ['c', 1, 22, 100, 100, 200, 100, 200, 300]); q = dodajObliko(q, pravokotnik(q, 2, 400, 500, 300, 400)); eq(q.map[1], ['p', 2, 300, 400, 100, 100]); eq(pravokotnik(q, 1, 5, 5, 6, 90), null);
    q = dodajObliko(q, mnogokotnik(q, 3, 1, [[600, 600], [700, 600], [650, 500], [650, 500]])); eq(q.map[2].length, 9); q = { ...q, mesta: [[350, 400]], trakovi: [[800, 300, 200, 1]] };
    eq(podTocko(q, 350, 390), { k: 'mesto', i: 0 }); eq(podTocko(q, 350, 450), { k: 'oblika', i: 1 }); eq(podTocko(q, 900, 305), { k: 'trak', i: 0 }); eq(podTocko(q, 215, 200, 0), { k: 'oblika', i: 0 }); eq(podTocko(q, 230, 200, 0), null); eq(podTocko(q, 650, 570), { k: 'oblika', i: 2 });
    eq(premakni(q, { k: 'oblika', i: 1 }, -9999, 5.4).map[1], ['p', 2, -100, 405, 100, 100]); eq(napake(premakni(q, { k: 'oblika', i: 0 }, 9999, 9999)), []); eq(premakni(q, { k: 'trak', i: 0 }, 9999, 0).trakovi[0][0], 1400); eq(izbrisi(q, { k: 'oblika', i: 0 }).map.length, 2); eq(izbrisi(q, { k: 'mesto', i: 0 }).mesta, []);
    const dolga = copic(q, 1, 10, Array.from({ length: 400 }, (_, i) => [i, 300 + 40 * Math.sin(i / 40)])); ok(dolga.length < 80, 'točk ' + dolga.length);
  });
  T('zrcaljenje: tla, mesta in trakovi so simetrični, drugič ne spremeni ničesar', () => {
    for (const id of ['m1', 'livarna', 'valjarna', 's1', 'newyork']) {
      const q = zrcali(izKarte(MAPS[id])), W = q.size[0] * 20, t = build(izZapisa(q)); let raz = 0; for (let y = 0; y < 720; y++) for (let x = 0; x < W / 2; x++) if (t.m[y * W + x] !== t.m[y * W + W - 1 - x]) raz++; ok(raz < 40, id + ' razlika ' + raz);
      eq(napake(q), [], id); eq(zrcali(q), q, id); for (const [x, y] of q.mesta) ok(q.mesta.some(p => p[0] === W - x && p[1] === y)); for (const [x, y, w, s] of q.trakovi) ok(q.trakovi.some(p => p[0] === W - x - w && p[1] === y && p[3] === -s));
    }
  });
  T('mesta: predlog je na vseh kartah brez napak, po izkopu mesto pade na tla', () => {
    for (const m of Object.values(MAPS)) { const p = predlagajMesta({ ...vZapis(m), mesta: [] }); eq(preveriZapis(p).napake, [], m.id); eq(preveriZapis(izKarte(m)).napake, [], m.id + ' kopija'); }
    let q = { ...PRAZNA('m'), map: [['p', 1, 0, 500, 1600, 260]], mesta: [[300, 500], [900, 500]] }; q = poravnajMesta(dodajObliko(q, ['p', 0, 200, 400, 200, 150])); eq(q.mesta, [[300, 550], [900, 500]]); q = poravnajMesta(dodajObliko(q, ['p', 1, 850, 440, 100, 60])); eq(q.mesta[1], [900, 440]); ok(poravnajMesta(q) === q);
  });
  T('velikost: karta ostane na sredini in veljavna', () => { for (const [a, b] of [['m', 'l'], ['m', 's'], ['l', 's'], ['s', 'l']]) { const q = velikost(izKarte(MAPS[{ s: 'alcad', m: 'livarna', l: 'valjarna' }[a]]), b); eq(napake(q), [], a + b); eq(q.vel, b); ok(q.map.length); } const q = izKarte(MAPS.m1); eq(velikost(velikost(q, 'l'), 'm').map, q.map); });
  T('zgodovina: razveljavi in uveljavi vsaj 50 korakov, nov korak odreže naprej', () => {
    const z = new Zgodovina(PRAZNA('s')); for (let i = 1; i <= 120; i++) z.dodaj({ ...z.zdaj, voda: 560 + i }); eq(z.zdaj.voda, 680); for (let i = 0; i < 60; i++) z.razveljavi(); eq(z.zdaj.voda, 620); z.uveljavi(); eq(z.zdaj.voda, 621); z.dodaj({ ...z.zdaj, voda: 600 }); ok(!z.naprej && z.nazaj); z.razveljavi(); eq(z.zdaj.voda, 621); while (z.nazaj) z.razveljavi(); ok(z.zdaj.voda <= 580); z.razveljavi();
  });

  /* ---------- osnutki ---------- */
  const naprava = oblak => { const lok = new Map(), men = []; const o = new Osnutki({ hub: { userId: 'u', backend: { loadSave: async ({ slot }) => (oblak.pade ? Promise.reject(new Error('ni povezave')) : oblak.get(slot) ? kopija(oblak.get(slot)) : null) }, writeSave: async (data, { slot, rev }) => { if (oblak.pade) return false; oblak.set(slot, kopija({ data, rev })); return true; } }, shramba: { load: (k, d) => (lok.has(k) ? JSON.parse(lok.get(k)) : d), save: (k, v) => lok.set(k, JSON.stringify(v)) }, spremenjeno: m => men.push(...m), zamik: 1e6 }); o.men = men; return o; };
  T('osnutki: dve napravi, spor da »(kopija)«, brisanje ne odnese novejšega dela', async () => {
    const C = new Map(), a = naprava(C), b = naprava(C), P = PRAZNA('s'), ime = (o, n, t) => o.shrani(n, { zapis: { ...o.daj(n).zapis, ime: t } }), imena = o => o.seznam.map(v => v.zapis.ime).sort();
    const n = a.nov({ ...P, ime: 'Prva' }); await a.izprazni(); eq(n, 1); eq(C.get('karta-1').rev, 1); await b.uskladiVse(); eq(imena(b), ['Prva']);
    ime(a, 1, 'Prva A'); await a.izprazni(); ime(b, 1, 'Prva B'); await b.izprazni(); eq(imena(b), ['Prva A', 'Prva B (kopija)']); eq(b.men.filter(m => m.spor), [{ stari: 1, novi: 2, spor: true }]); await b.izprazni(); await a.uskladiVse(); eq(imena(a), ['Prva A', 'Prva B (kopija)']);
    a.brisi(1); await a.izprazni(); ime(b, 1, 'Še vedno potrebna'); await b.izprazni(); await a.uskladiVse(); eq(imena(a), imena(b)); ok(imena(a).includes('Še vedno potrebna'));
    // brez povezave vsaka naredi svoj nov osnutek na istem mestu: ostaneta oba, ime ostane
    C.pade = true; a.nov({ ...P, ime: 'Doma' }); b.nov({ ...P, ime: 'V službi' }); await a.izprazni(); eq(a.stanje, 'napaka'); C.pade = false; a.poslji(3); b.poslji(3); await a.izprazni(); await b.izprazni(); await b.izprazni(); await a.uskladiVse(); ok(['Doma', 'V službi'].every(x => imena(a).includes(x) && imena(b).includes(x)), imena(a) + ' / ' + imena(b));
  });
  T('osnutki: največ 20, neveljaven zapis pade, zapis novejše igre ostane, ime kopije v mejah', async () => {
    const C = new Map(), a = naprava(C); for (let i = 0; i < NAJ_OSNUTKOV; i++) ok(a.nov(PRAZNA('s'))); eq(a.nov(PRAZNA('s')), 0); ok(a.poln); a.brisi(7); eq(a.nov(PRAZNA('m')), 7); for (const t of a.cakajo.values()) clearTimeout(t); a.cakajo.clear();
    eq(preveriOsnutek({ id: 'abcd', zig: 'efgh', t: 1, zapis: { v: 1 } }), null); eq(preveriOsnutek(null), null); ok(preveriOsnutek({ id: 'abcd', zig: 'efgh', t: 1, zapis: PRAZNA('s'), objava: 5 }).objava === null); ok(kopijaImena('x'.repeat(40)).length <= 40 && kopijaImena('a (kopija)') === 'a (kopija)');
    const D = new Map([['karta-1', { data: { id: 'abcd', zig: 'novo1', t: 1, zapis: { ...PRAZNA('s'), v: 2 } }, rev: 9 }]]), b = naprava(D); b.nov({ ...PRAZNA('s'), ime: 'Moja' }); await b.izprazni(); await b.izprazni(); eq(D.get('karta-1').rev, 9); eq(b.seznam[0].n, 2); eq(D.get('karta-2').data.zapis.ime, 'Moja');
  });

  /* ---------- objava ---------- */
  const izid = z => { const g = pogoj(z); let r, zadnji = 0, n = 0; do { r = g.next(); if (!r.done) { ok(r.value.delez >= zadnji && r.value.delez <= 1 && r.value.faza); zadnji = r.value.delez; n++; } } while (!r.done); return { ...r.value, n }; };
  T('pogoj za objavo: dobra karta gre, premajhna in nedosegljiva ne', () => {
    const a = izid(dobra('kovacija')); ok(a.ok && a.krogov <= 25 && a.devMs > 5000 && a.devMs < 600000 && a.n > 5, JSON.stringify(a)); eq(izid(dobra('kovacija')), a, 'ponovljivo');
    const mala = { ...PRAZNA('s'), map: [['p', 1, 200, 300, 800, 460]], mesta: [260, 330, 400, 560, 800, 900].map(x => [x, 300]) }; mala.map = [['p', 1, 0, 600, 1200, 160], ...mala.mesta.map(([x]) => ['p', 1, x - 24, 300, 48, 310])]; const m = izid({ ...mala, voda: 590 }); ok(!m.ok, JSON.stringify(m));
    // deset globokih jeklenih jaškov: tekma traja 21 krogov, zato je s krajšo mejo nedosegljiva
    const xs = Array.from({ length: 10 }, (_, i) => 120 + i * 240), jaski = { ...PRAZNA('l'), map: [['p', 1, 0, 60, 2400, 700], ...xs.flatMap(x => [['p', 3, x - 67, 60, 134, 572], ['p', 0, x - 55, 50, 110, 570]])], mesta: xs.map(x => [x, 620]) }, g = pogoj(jaski, { najKrogov: 2 }); let r; do r = g.next(); while (!r.done); ok(!r.value.ok && /ne dosežeta/.test(r.value.razlog), JSON.stringify(r.value));
    eq(besediloObjave({ code: 'too_many_levels' }), besediloObjave(new Error('too_many_levels'))); ok(/ni dosegljiva/.test(besediloObjave(new Error('Failed to fetch')))); eq(besediloNapake({ k: '?' }), 'Zapisa karte ni mogoče prebrati.');
  });

  /* ---------- soba ---------- */
  const zacetek = W => W.teci(() => W.seje().every(n => n.s), 60000), konec = (W, op) => { ok(W.teci(W.konec), op + ' ni konca: ' + W.opis()); ok(W.enako(), op + ' odtisi'); eq(W.opozorila, [], op); for (const n of W.seje()) eq(n.s.map, W.lastna, op); };
  M('gost karte nima: dobi jo na zahtevo in tekma se konča povsod enako', () => { const W = svet({ seme: 'k1', lastna: dobra() }); ok(zacetek(W)); ok(W.t < 1500, W.t + ' ms'); ok(['u1', 'u2'].every(u => W.n.get(u).reg.ima(W.lastna))); konec(W, 'osnovna'); });
  M('izgubljena karta: prošnja se ponovi, drugi prejemniki je ne pošiljajo brez potrebe', () => {
    let n = 0; const W = svet({ seme: 'k2', lastna: dobra(), ljudi: 4, ekip: 4 }); W.blok = t => t === 'karta' && n++ < 4; ok(zacetek(W)); ok(W.t < 5000, W.t + ' ms'); ok([...W.n.values()].reduce((a, q) => a + q.karte.stevec.poslano, 0) <= 6, 'pošiljk'); konec(W, 'izguba');
  });
  M('host odide pred pošiljanjem karte: nov host začne na drugi karti; če jo ima kdo drug, ostane prava', () => {
    const W = svet({ seme: 'k3', lastna: dobra() }); W.blok = t => t === 'karta'; W.teci(() => W.t > 800); W.blok = null; W.odide('u0', false); ok(W.teci(() => W.seje().every(n => n.s), 40000), W.opis()); for (const n of W.seje()) eq(n.s.map, 's1'); ok(W.teci(W.konec)); ok(W.enako());
    const V = svet({ seme: 'k4', lastna: dobra() }); V.blok = (t, u, za) => t === 'karta' && za === 'u2'; ok(V.teci(() => V.n.get('u1').seja.s, 9000)); V.odide('u0', false); V.teci(() => V.t > 4000); V.blok = null; ok(V.teci(() => V.seje().every(n => n.s), 40000), V.opis()); konec(V, 'drugi pošlje');
  });
  M('osvežitev in pozen gledalec: karto dobi od kogar koli, tudi med tekmo', () => {
    const W = svet({ seme: 'k5', lastna: dobra() }); ok(zacetek(W)); W.teci(() => W.t > 20000); W.odide('u0'); W.teci(() => W.t > 32000); W.dodaj('u0', { nazaj: true }); W.dodaj('g', { nazaj: true }); ok(W.teci(() => W.seje().every(n => n.s), 20000), W.opis()); eq(W.n.get('g').seja.sedez, -1); konec(W, 'vrnitev');
  });
  M('pokvarjena, prevelika in podtaknjena karta se zavrnejo, prava pride', () => {
    const W = svet({ seme: 'k6', lastna: dobra() }), n = W.n.get('u1').karte, id = 'u:12345678', p = (z, od = 'u0', i = id) => n.onMessage('karta', { id: i, z }, od), z = W.n.get('u1').zavrnjeno;
    p('{'); p('x'.repeat(24001)); p(5); p(JSON.stringify({ ...dobra(), voda: 5 })); p(JSON.stringify(dobra('kovacija'))); eq(z.length, 5); ok(/ne ujema/.test(z[4])); ok(!W.n.get('u1').reg.ima(id)); p(JSON.stringify(dobra('kovacija')), 'u2'); eq(z.length, 5, 'od neznanca brez prošnje ne sprejme');
    for (const q of [null, {}, { id: 5 }, { id: 'u:x' }]) { n.onMessage('karta', q, 'u0'); n.onMessage('dajkarto', q, 'u0'); } konec(W, 'po napadu');
  });
  M('največja karta pri 200 ms in 10 % izgube: začetek v 3 s', () => {
    const z = dobra(); const t = []; for (let i = 0; (JSON.stringify(z).length < 13500) && z.map.length < 190; i++) z.map.push(['m', 1, 0, ...Array.from({ length: 11 }, (_, j) => [1100 + (i % 9) * 3 + j, 660 + j % 3]).flat()]);
    while (z.map.length < 200) z.map.push(['p', 1, 1100, 660, 1 + z.map.length % 9, 10]);
    let vel = 0; for (let k = 0; k < 12; k++) { const W = svet({ seme: 'k7' + k, lastna: z, zamik: [200, 260], izguba: 0.1 }); W.naPoslano = (u, v, q, n) => { if (v === 'karta') vel = n; }; ok(zacetek(W)); t.push(W.t); } t.sort((a, b) => a - b); ok(t[6] <= 3000, 'mediana ' + t[6]); ok(t[10] <= 6000, t.join()); return `karta ${(vel / 1000).toFixed(1)} kB, začetek ${t[6]} ms (najdlje ${t[11]})`;
  });
  test('aluminijada mreza dolgo: karte igralcev: 10 tekem s po 3 napravami, povsod enak odtis', () => { const viri = ['livarna', 'valjarna', 'alcad', 'pohorje', 'm1', 'menza', 'newyork', 'skladisce', 's1', 'razvoj']; viri.forEach((v, i) => { const W = svet({ seme: 'kd' + i, lastna: zrcali(izKarte(MAPS[v])).mesta.length > 5 && i % 2 ? popravljena(zrcali(izKarte(MAPS[v]))) : izKarte(MAPS[v]), izguba: i % 3 ? 0.05 : 0, dvojno: 0.05 }); konec(W, v); }); });
}
const popravljena = q => (preveriZapis(q).karta ? q : predlagajMesta(q));
