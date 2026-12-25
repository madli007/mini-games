/* ALUMINIJADA — testi faze 15: dnevni izziv (generator, točke, en poskus na dan, oddaja), naloge z enim strelom, čelade in pokali. */
import { createGame, clone } from '../games/aluminijada/engine/state.js';
import { step } from '../games/aluminijada/engine/step.js';
import { hashGame } from '../games/aluminijada/engine/hash.js';
import { VERSION } from '../games/aluminijada/engine/version.js';
import { vnosi } from '../games/aluminijada/engine/zapis.js';
import { DESNO, LEVO } from '../games/aluminijada/engine/unit.js';
import { BLIZU, dnevni, stevec, tockeStrela } from '../games/aluminijada/engine/dnevni.js';
import { karta } from '../games/aluminijada/data/maps/index.js';
import { nastavitveMisije } from '../games/aluminijada/data/kampanja/index.js';
import { preveriMisijo } from '../games/aluminijada/data/kampanja/preveri.js';
import { cilji, pogojBesedilo } from '../games/aluminijada/data/kampanja/besedila.js';
import { KARTE_NALOG, NALOGE, naloga } from '../games/aluminijada/data/naloge.js';
import { besediloIzida, Dnevni, izracunaj, kljucDnevni, niz, odigraj, preveriDnevne, ZapisDnevnih, zdruziDnevne } from '../games/aluminijada/play/dnevni.js';
import { preveriNaloge, vpisiNalogo, vseNaloge, zdruziNaloge } from '../games/aluminijada/play/naloge.js';
import { preveriKampanjo } from '../games/aluminijada/play/napredek.js';
import { createNagrade, nagradaDnevnega, nagradaNaloge } from '../games/aluminijada/play/nagrade.js';
import { CELADE, deliOpreme, opremaOd, POKALI } from '../games/aluminijada/view/oprema.js';
import { ACHIEVEMENTS } from '../shared/achievements.js';
import { GAME_ITEMS, GAME_SLOTS, GAME_SLOT_LABEL, GAME_SLOT_ONE } from '../shared/cosmetics.js';
import { gameEvents } from '../shared/quests.js';
import { najdi, preizkus } from '../tools/lib/aluminijada-okno.mjs';
import { najdiStrel, OKNO } from '../tools/lib/aluminijada-naloge.mjs';

const DAN = '2026-12-25', plus = (d, n) => new Date(Date.parse(d + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10);
const zacetek = d => { const { d: m } = dnevni(d); const c = nastavitveMisije(m); return createGame(karta(c.map), c); };
const doPoteze = (s, st) => { for (let i = 0; i < 6000 && s.stage !== 'poteza' && s.stage !== 'konec'; i++) { const ev = step(s, null); st?.korak(s, ev); } return s; };
const strel = (s, a, p, st) => { doPoteze(s, st); const ev = step(s, { m: 0, c: { k: 'ogenj', a: a & 1023, p } }); st?.korak(s, ev); return doPoteze(s, st); };
const shramba = () => { const m = new Map(); return { m, load: (k, d) => (m.has(k) ? JSON.parse(m.get(k)) : d), save: (k, v) => { m.set(k, JSON.stringify(v)); }, remove: k => m.delete(k) }; };
/** Pet strelov: prvi zadene, ostali po vrsti kamorkoli. */
const PET = [[60, 60], [100, 40], [40, 70], [80, 50], [120, 30]];

export function aluminijadaIzziviTests(test, { eq, ok }) {
  const T = (ime, f) => test('aluminijada izzivi: ' + ime, f);

  /* ---------- generator ---------- */
  T('400 dni zapored: veljaven zapis, prepovedi orožij, isti datum da isto', () => {
    const vrste = new Set();
    for (let i = 0; i < 400; i++) {
      const d = plus(DAN, i), q = dnevni(d), n = {}; vrste.add(q.map.vrsta);
      eq(preveriMisijo(q.d, q.map), [], d); eq(q.streli.length, 5); eq(q.streli[0].w, 'kovicnik'); for (const s of q.streli) n[s.w] = (n[s.w] || 0) + 1;
      ok(Object.keys(n).every(w => ['kovicnik', 'sodcek', 'rondela', 'kolut', 'termit'].includes(w)) && Object.values(n).every(v => v <= 2), d + ' orožja'); ok(q.streli.filter(s => s.veter).length >= 2, d + ' veter');
      if (i % 25 === 0) { eq(JSON.stringify(dnevni(d)), JSON.stringify(q)); eq(hashGame(zacetek(d)), hashGame(zacetek(d))); }
    }
    eq(vrste.size, 5); ok(JSON.stringify(dnevni(DAN).streli) !== JSON.stringify(dnevni(plus(DAN, 1)).streli));
  });
  T('rešljivost: 60 dni, vse tarče imajo okno ±6 kota in ±4 moči', () => {
    for (let i = 0; i < 60; i++) { const d = plus(DAN, i * 6 + (i % 5)), s = zacetek(d), st = stevec(); for (let k = 0; k < 5; k++) { doPoteze(s, st); const v = najdi(s); ok(v, `${d} strel ${k + 1}`); strel(s, v.a, v.p, st); ok(st.streli[k].zadeta, `${d} strel ${k + 1}: motor zadetka ne potrdi`); } eq(s.stage, 'konec'); eq(s.turn, 5); }
  });
  /* ---------- točke ---------- */
  T('točke: neposreden zadetek, rob, zgrešeno, voda', () => {
    eq(tockeStrela(0, true), 200); eq(tockeStrela(BLIZU / 2, false), 50); eq(tockeStrela(BLIZU, false), 0); eq(tockeStrela(BLIZU * 3, false), 0); eq(tockeStrela(null, false), 0);
    const s = zacetek(DAN), st = stevec(); doPoteze(s, st); const v = najdi(s), t = clone(s); strel(s, v.a, v.p, st); ok(st.streli[0].zadeta && st.streli[0].tock > 100);
    const sv = stevec(); strel(t, 512, 100, sv); eq(sv.streli.length, 1); eq([sv.streli[0].zadeta, sv.streli[0].tock], [false, 0]);        // nazaj čez rob: v vodo ali ven
  });
  T('naslednje tarče ni, dokler ni na vrsti; stare po strelu ni več', () => {
    const s = zacetek(DAN); doPoteze(s); eq(s.units.filter(u => u.vr === 'tarca').length, 1); strel(s, 512, 100); const zive = s.units.filter(u => u.vr === 'tarca' && u.m !== 'ven'); eq(zive.length, 1); eq(s.misija.oz.t2, zive[0].id); eq(s.teams[0].w, dnevni(DAN).streli[1].w); eq(s.wind, dnevni(DAN).streli[1].veter);
  });
  T('na strelišču ni hoje, ure in škode zase; tipki ← → samo obrneta', () => {
    const s = zacetek(DAN); doPoteze(s); const u = s.units[0], x = u.x, a = u.a; for (let i = 0; i < 4000; i++) step(s, { m: DESNO }); eq([s.stage, u.x, u.a], ['poteza', x, a]);
    step(s, { m: LEVO }); eq([u.dir, u.a, u.x], [-1, (512 - a) & 1023, x]); step(s, { m: LEVO }); eq(u.dir, -1); step(s, { m: DESNO }); eq([u.dir, u.a], [1, a]);
    const hp = u.hp; strel(s, 768, 40); eq(u.hp, hp); eq(u.x, x);
  });
  T('ponovljivost: shranjeni streli dajo iste točke, ne glede na čakanje pred strelom', () => {
    const r = izracunaj(DAN, PET), s = zacetek(DAN), st = stevec(); for (const [a, p] of PET) { doPoteze(s, st); for (let i = 0; i < 137; i++) st.korak(s, step(s, { m: 0, c: { k: 'meri', a: i * 3, p: 20 } })); strel(s, a, p, st); }
    eq(st.tock, r.tock); eq(st.streli.map(q => q.tock), r.streli.map(q => q.tock)); eq(r.streli.length, 5);
    const del = zacetek(DAN), sd = stevec(); odigraj(del, PET.slice(0, 3), sd); eq([del.turn, del.stage, sd.streli.length], [4, 'poteza', 3]); eq(sd.streli.map(q => q.tock), r.streli.slice(0, 3).map(q => q.tock));
  });
  /* ---------- en poskus na dan ---------- */
  const okolje = ({ hub = {}, dan = DAN, S = shramba() } = {}) => {
    const klici = [], H = { userId: 'u1', guest: false, device: false, dailySeed: () => dan, ...hub }; for (const k of ['awardXp', 'reportGame', 'reportEvent', 'unlock', 'levelPlayed', 'submitScore']) H[k] = async (...a) => { klici.push([k, ...a]); return true; };
    const nagrade = createNagrade({ hub: H, shramba: S, objavljena: () => true }), zapis = new ZapisDnevnih({ hub: H, shramba: S, cloudSync: () => ({ ready: Promise.resolve() }) });
    const d = new Dnevni({ hub: H, ui: {}, zapis, obrat: () => 'llt', risi() {}, placaj: () => nagrade.placaj(), oddaj: o => nagrade.zapisiKorake('d-' + o.dan, nagradaDnevnega(o)) }); return { klici, H, S, nagrade, zapis, d };
  };
  T('zapis po vsakem strelu; drug zavihek s starim stanjem strela ne more vpisati', () => {
    const { zapis } = okolje(), pr = []; for (const [a, p] of PET.slice(0, 3)) { ok(zapis.strel(DAN, pr.length + 1, pr, a, p)); pr.push([a, p]); }
    eq(zapis.dan(DAN).strel, PET.slice(0, 3)); eq(zapis.strel(DAN, 3, PET.slice(0, 2), 9, 9), false); eq(zapis.strel(DAN, 4, [[1, 1], [2, 2], [3, 3]], 9, 9), false); eq(zapis.dan(DAN).strel.length, 3);
    ok(zapis.strel(DAN, 4, pr, 80, 50)); ok(zapis.strel(DAN, 5, PET.slice(0, 4), 120, 30)); eq(zapis.strel(DAN, 6, PET, 1, 1), false); eq(zapis.dan(DAN).v, VERSION);
  });
  T('dve napravi: velja več strelov, nato zgodnejši; točke se ne združijo', () => {
    const q = (n, t, tock, o = {}) => ({ v: VERSION, strel: PET.slice(0, n), t, tock, ...o }), z = (a, b) => zdruziDnevne({ [DAN]: a }, { [DAN]: b })[DAN];
    eq(z(q(3, 50, 100), q(2, 10, 300)).strel.length, 3); eq(z(q(3, 50, 100), q(2, 10, 300)).tock, 100); eq(z(q(3, 50, 100), q(3, 10, 90)).tock, 90); eq(z(q(3, 10, 90), q(3, 50, 100)).tock, 90); ok(z(q(5, 1, 9), q(5, 1, 9, { oddan: true })).oddan);
    eq(zdruziDnevne({ [DAN]: q(1, 1, 1) }, { '2026-12-24': q(5, 1, 7) })['2026-12-24'].tock, 7);
  });
  T('zapis zavrže neveljavno in starejšim od 30 dni pusti samo točke', () => {
    eq(preveriDnevne(null), undefined); eq(preveriDnevne({ x: 1, '2026-13-1': {}, [DAN]: { strel: [[0, 500]], tock: 3 } }), {}); const v = {}; for (let i = 0; i < 40; i++) v[plus(DAN, i)] = { v: 1, strel: PET, tock: i, t: 1, oddan: true };
    const o = preveriDnevne(v); eq(o[DAN], { tock: 0 }); eq(o[plus(DAN, 9)], { tock: 9 }); eq(o[plus(DAN, 10)].strel.length, 5); eq(niz(o, plus(DAN, 39)), 40); eq(niz(o, plus(DAN, 40)), 0); delete v[plus(DAN, 35)]; eq(niz(preveriDnevne(v), plus(DAN, 39)), 4);
  });
  T('oddaja natanko enkrat, s pravim semenom in kratkim posnetkom; tudi po osvežitvi', async () => {
    const e = okolje(), pr = []; for (const [a, p] of PET) { e.zapis.strel(DAN, pr.length + 1, pr, a, p); pr.push([a, p]); }
    e.zapis.tocke(DAN, 1); eq(e.d.oddaj(DAN), 40); eq(e.d.oddaj(DAN), 0); await e.nagrade.placaj(); const drugi = okolje({ S: e.S }); await drugi.zapis.ready; await Promise.resolve(); await drugi.nagrade.placaj(); eq(drugi.klici, []);
    const s = e.klici.filter(k => k[0] === 'submitScore'); eq(s.length, 1); eq(s[0][1], izracunaj(DAN, PET).tock, 'točke so izračunane iz strelov, ne iz zapisa'); eq(s[0][2].seed, DAN); eq(s[0][2].meta, { v: VERSION, strel: PET }); ok(JSON.stringify(s[0][2].meta).length < 200);
    eq(e.klici.filter(k => k[0] === 'awardXp').length, 1); eq(e.klici.filter(k => k[0] === 'reportGame').length, 1);
  });
  T('zaprta stran med petim strelom: izid odda naslednji obisk, tudi čez polnoč za pravi dan', async () => {
    const S = shramba(); S.save(kljucDnevni('u1'), { [DAN]: { v: VERSION, strel: PET, tock: 0, t: 1 } }); const e = okolje({ S, dan: plus(DAN, 1) }); await e.zapis.ready; await new Promise(r => setTimeout(r, 0)); await e.nagrade.placaj(); eq(e.klici.find(k => k[0] === 'submitScore')?.[2].seed, DAN);
    S.save(kljucDnevni('u1'), { [DAN]: { v: VERSION, strel: PET.slice(0, 2), tock: 0, t: 1 } }); eq(okolje({ S, dan: plus(DAN, 1) }).d.naVrsti, DAN); eq(okolje({ S, dan: plus(DAN, 2) }).d.naVrsti, plus(DAN, 2));
  });
  T('brez povezave rezultat počaka in se odda pozneje; gost in TV ne oddata ničesar', async () => {
    const S = shramba(), e = okolje({ S }); let dela = false; const n = []; e.H.submitScore = async (...a) => { n.push(a); return dela ? true : null; }; e.nagrade.zapisiKorake('d-' + DAN, nagradaDnevnega({ dan: DAN, tock: 500, v: 1, strel: PET }));
    await e.nagrade.placaj(); eq(n.length, 1); dela = true; await e.nagrade.placaj(); await e.nagrade.placaj(); eq(n.length, 2); eq(e.klici.filter(k => k[0] === 'awardXp').length, 1);
    const tv = okolje({ hub: { device: true } }); eq(tv.nagrade.zapisiKorake('x', nagradaDnevnega({ dan: DAN, tock: 1, v: 1, strel: PET })), 0); const g = okolje({ hub: { userId: null, guest: true } }); eq(g.nagrade.zapisiKorake('x', nagradaDnevnega({ dan: DAN, tock: 1, v: 1, strel: PET })), 0); await tv.nagrade.placaj(); await g.nagrade.placaj(); eq([tv.klici, g.klici], [[], []]);
  });
  T('nagrada dnevnega izziva ne opravi naloge score-3; dosežka za pet tarč in sedem dni', ctx => {
    const t = nagradaDnevnega({ dan: DAN, tock: 742, v: 1, strel: PET }), r = t.find(k => k[0] === 'reportGame')[1]; eq(r, { won: true, players: 1, daily: true });
    const ev = new Map(gameEvents({ game: 'aluminijada', ...r }).map(q => [q.name, q.value])); ok(ev.has('daily:aluminijada') && !ev.has('score:aluminijada')); eq(t.filter(k => k[0] === 'unlock'), []);
    eq(nagradaDnevnega({ dan: DAN, tock: 1000, v: 1, strel: PET, vse: true, niz: 7 }).filter(k => k[0] === 'unlock').map(k => k[1]), ['pet-od-petih', 'teden-v-hali']); eq(nagradaDnevnega({ dan: DAN, tock: 1, v: 1, strel: PET, niz: 6 }).filter(k => k[0] === 'unlock'), []);
    eq(besediloIzida(DAN, [{ zadeta: 1, tock: 190 }, { tock: 60 }, { tock: 0 }], 250), 'Aluminijada 25. 12.: 🎯🟡⚪ 250');
    if (ctx.games) { const g = ctx.games.find(q => q.id === 'aluminijada'); ok(g.tags.includes('daily')); eq(g.quests.filter(q => q.event === 'daily:aluminijada').map(q => [q.tier, q.target]), [['e', 1], ['w', 5]]); }
  });

  /* ---------- naloge z enim strelom ---------- */
  T('dvanajst nalog: veljaven zapis, besedila, en strel, zasebna oznaka karte', () => {
    eq(NALOGE.map(q => q.id), Array.from({ length: 12 }, (_, i) => 'n-' + (i + 1))); eq(NALOGE.map(q => q.orozje), ['kovicnik', 'kovicnik', 'zebljalnik', 'sodcek', 'rondela', 'kolut', 'ostruzki', 'termit', 'hrosc', 'lonec', 'kladivo', 'sodcek']);
    for (const q of NALOGE) { eq(preveriMisijo(q, karta(q.karta)), [], q.id); eq(q.pravila.najPotez, 1); ok(cilji(q) && q.zvezdici.length === 2 && q.zvezdici.every(c => pogojBesedilo(q, c)) && q.opis && q.namig, q.id); eq(karta(q.karta), KARTE_NALOG[q.karta]); }
  });
  T('posneti rešitvi za ★ in ★★★ vseh nalog še držita', async () => {
    const beri = typeof process === 'object' ? async p => (await import('node:fs/promises')).readFile(new URL(p, import.meta.url), 'utf8') : async p => (await fetch(new URL(p, import.meta.url))).text();
    for (const q of NALOGE) for (const k of [1, 3]) { const r = JSON.parse(await beri(`./aluminijada-misije/${q.id}-${k}.json`)), c = nastavitveMisije(q), s = createGame(karta(c.map), c); for (const v of vnosi(r.zapis)) step(s, v); for (let i = 0; i < 3000 && s.stage !== 'konec'; i++) step(s, null); eq([s.misija.izid, s.misija.st.potez], ['uspeh', 1], q.id); ok(k === 1 ? s.misija.z & 1 : s.misija.z === 7, `${q.id} za ${k}: ${s.misija.z}`); }
  });
  T('okno strela: ★ ±6 kota in ±4 moči, ★★★ vsaj ±2', () => { eq(OKNO, { 1: [6, 4], 3: [2, 2] }); for (const q of NALOGE) { const c = nastavitveMisije(q), s = doPoteze(createGame(karta(c.map), c)); for (const k of [1, 3]) ok(najdiStrel(s, q.id, k), `${q.id} za ${k}`); } });
  T('brez strela v pravo smer nobena naloga ni rešena sama od sebe', () => { for (const q of NALOGE) { if (['hrosc', 'kladivo', 'lonec'].includes(q.orozje)) continue; const c = nastavitveMisije(q), s = createGame(karta(c.map), c); strel(s, 768, 5); if (q.orozje === 'zebljalnik') { for (let i = 0; i < 60; i++) step(s, null); strel(s, 768, 5); } for (let i = 0; i < 3000 && s.stage !== 'konec'; i++) step(s, null); eq([s.stage, s.misija.z], ['konec', 0], q.id); } });
  T('napredek nalog: vpis, preverjanje, združevanje; kampanjski zapis oznak n-1 ne sprejme', () => {
    let r = vpisiNalogo(null, 'n-1', { uspeh: false, z: 0, dan: DAN }); eq([r.prva, r.novih, r.danes, r.zapis.m['n-1']], [false, 0, false, { z: 0, n: 1 }]); r = vpisiNalogo(r.zapis, 'n-1', { uspeh: true, z: 3, dan: DAN }); eq([r.prva, r.novih, r.danes, r.zapis.m['n-1']], [true, 2, true, { z: 3, n: 2, d: DAN }]);
    r = vpisiNalogo(r.zapis, 'n-1', { uspeh: true, z: 5, dan: DAN }); eq([r.prva, r.novih, r.danes, r.zapis.m['n-1'].z], [false, 1, false, 7]); eq(vpisiNalogo(r.zapis, 'n-1', { uspeh: true, z: 1, dan: plus(DAN, 1) }).danes, true);
    eq(preveriNaloge([]), undefined); eq(preveriNaloge({ m: { 'n-1': { z: 6, n: 2 }, '1-1': { z: 7, n: 1 }, 'n-99': { z: 7, n: 1 } } }).m, { 'n-1': { z: 0, n: 2 }, 'n-99': { z: 7, n: 1 } });
    eq(zdruziNaloge({ m: { 'n-1': { z: 3, n: 5, d: DAN } } }, { m: { 'n-1': { z: 5, n: 2, d: '2026-12-20' }, 'n-2': { z: 1, n: 1 } } }).m, { 'n-1': { z: 7, n: 5, d: DAN }, 'n-2': { z: 1, n: 1 } }); eq(vseNaloge(Object.fromEntries(NALOGE.map(q => [q.id, { z: 7 }]))), true); eq(vseNaloge({}), false);
    eq(preveriKampanjo({ m: { 'n-1': { z: 7, n: 1 } } }).m, {});
  });
  T('nagrada naloge: 15 prvič, 5 za novo zvezdico, igra enkrat na dan', () => {
    eq(nagradaNaloge({ id: 'n-1', prva: true, novih: 1, danes: true }), [['awardXp', 15, 'naloga n-1'], ['reportGame', { won: true, players: 1 }]]); eq(nagradaNaloge({ id: 'n-1', prva: true, novih: 3, danes: true })[0][1], 25); eq(nagradaNaloge({ id: 'n-1', novih: 1 }), [['awardXp', 5, 'naloga n-1']]); eq(nagradaNaloge({ id: 'n-1' }), []); eq(nagradaNaloge({ id: 'n-1', novih: 1, vse: true })[1], ['unlock', 'ena-in-konec']);
  });

  /* ---------- čelade in pokali ---------- */
  const I = GAME_ITEMS.filter(i => i.game === 'aluminijada');
  T('katalog: 12 čelad in 9 pokalov, vsak ima risbo, dosežek obstaja, SQL se ujema', ctx => {
    eq(GAME_SLOTS.aluminijada, ['helmet', 'trophy']); ok(GAME_SLOT_LABEL.trophy === 'Pokali' && GAME_SLOT_ONE.trophy === 'pokal'); const n = s => I.filter(i => i.slot === s); eq([n('helmet').length, n('trophy').length], [12, 9]); eq([I.filter(i => i.price).length, I.filter(i => i.unlock).length], [14, 7]);
    eq(n('helmet').map(i => i.value.key).sort(), Object.keys(CELADE).sort()); eq(n('trophy').map(i => i.value.key).sort(), Object.keys(POKALI).sort()); const dos = new Set(ACHIEVEMENTS.filter(a => a.game === 'aluminijada').map(a => a.key));
    for (const i of I) { eq(i.id, `aluminijada-${i.slot}-${i.value.key}`); ok(!i.currency && !!i.price !== !!i.unlock, i.id); if (i.unlock) { const [g, k] = i.unlock.achievement.split(':'); ok(g === 'aluminijada' && dos.has(k), i.id); } if (ctx.schemaSql) ok(ctx.schemaSql.includes(`('${i.id}', 'game', '${i.rarity}', ${i.price}, `), i.id); }
  });
  T('oprema profila: izbrana, neznana in umaknjena; v atlas gredo samo nošeni deli', () => {
    const e = (h, t) => ({ games: { aluminijada: { helmet: h, trophy: t } } }); eq(opremaOd(e('aluminijada-helmet-maska', 'aluminijada-trophy-matica')), { kapa: 'maska', pokal: 'matica' }); eq(opremaOd(e('aluminijada-helmet-xyz', null)), null); eq(opremaOd(null), null); eq(opremaOd({}), null); eq(opremaOd(e('motorist-helmet-tovarniska', undefined)), null);
    eq(Object.keys(deliOpreme([null, { kapa: 'maska', pokal: null }, { kapa: 'maska', pokal: 'rondela' }])).sort(), ['kapa:maska', 'pokal:disk', 'pokal:rondela']); eq(deliOpreme([{ kapa: 'constructor', pokal: 'xyz' }]), {}); eq(deliOpreme(undefined), {});
    const deset = deliOpreme(Object.keys(CELADE).slice(0, 10).map((kapa, i) => ({ kapa, pokal: Object.keys(POKALI)[i % 9] }))); eq(Object.keys(deset).filter(k => k.startsWith('kapa:') && k !== 'kapa:krak').length, 10); for (const [o] of Object.values(deset)) ok(o[2] > o[0] && o[3] > o[1] && o[1] >= -19);
    for (const k of Object.keys(CELADE)) ok(deliOpreme([{ kapa: k }])['kapa:' + k][0][1] >= -12.6, 'dodatek je največ 6 enot nad čelado');
  });
}
