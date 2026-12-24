// Testi: Aluminijada — boti (games/aluminijada/engine/bots.js), poti in nastavitve proti botom. Dolga testa sta v SLOW v tests/run-node.mjs.
import { createGame } from '../games/aluminijada/engine/state.js';
import { step } from '../games/aluminijada/engine/step.js';
import { hashGame } from '../games/aluminijada/engine/hash.js';
import { kotProti, mislec, odigrajPotezo, potezaBota } from '../games/aluminijada/engine/bots.js';
import { sideOf } from '../games/aluminijada/engine/turn.js';
import { cos, sin } from '../games/aluminijada/engine/trig.js';
import { hoja, okolje } from '../games/aluminijada/engine/pot.js';
import { karta, MAPS } from '../games/aluminijada/data/maps/index.js';
import { OBRATI } from '../games/aluminijada/data/obrati.js';
import { WEAPON } from '../games/aluminijada/data/weapons.js';
import { botOf, TEZAVNOSTI, ZNACAJI } from '../games/aluminijada/data/boti.js';
import { veljavne, zaShrambo } from '../games/aluminijada/play/nastavitve.js';

const ekipe = (n, strani) => OBRATI.slice(0, n).map((o, i) => ({ obrat: o.id, imena: o.imena, ...(strani ? { stran: strani[i] } : {}) }));
const ZN = Object.keys(ZNACAJI), KARTE = Object.keys(MAPS);

export function aluminijadaBotiTests(test, { eq, ok }) {
  const T = (name, f) => test('aluminijada boti: ' + name, f);

  T('ista poteza iz istega semena, tekme med razmišljanjem ne spremeni', () => {
    const mk = () => createGame(MAPS.m1, { seed: 'isto', teams: ekipe(2), units: 3 }), a = mk(), b = mk(), h = hashGame(a);
    for (const { id } of TEZAVNOSTI) {
      const x = potezaBota(a, { t: id, z: 'previden' }, {}), g = mislec(b, { t: id, z: 'previden' }, {}); let r, kosov = 0; do { r = g.next(); kosov++; } while (!r.done);
      eq(x.zapis, r.value.zapis); ok(kosov > 20, 'dela po kosih: ' + kosov);
    }
    eq(hashGame(a), h);
  });
  T('odigrana poteza da na dveh kopijah isto stanje', () => {
    const [a, b] = [0, 1].map(() => createGame(MAPS.s1, { seed: 'dvojcka', teams: ekipe(3), units: 2 })), sp = [{}, {}];
    for (let i = 0; i < 4; i++) { odigrajPotezo(a, { t: 'mojster' }, sp[0]); odigrajPotezo(b, { t: 'mojster' }, sp[1]); }
    eq(hashGame(a), hashGame(b));
  });
  T('kot proti točki, neznana težavnost in značaj', () => {
    for (const [x, y] of [[100, 0], [30, -80], [-50, 20], [0, -9]]) { const a = kotProti(x, y), L = Math.sqrt(x * x + y * y); ok(cos(a) * x / L - sin(a) * y / L > 0.9999, `${x},${y}`); }
    eq(botOf(null).t.id, 'kovinar'); eq(botOf({ t: 'x', z: 'x' }).z.ime, 'napadalen');
  });
  T('pot se ustavi pred vodo in mino', () => {
    for (let g = 0; g < 30; g++) {
      const s = createGame(MAPS[KARTE[g % 3]], { seed: 'pot' + g, teams: ekipe(2), units: 2 }); while (s.stage === 'priprava') step(s, null);
      const u = s.units[s.active], o = okolje(s);
      for (const d of [1, -1]) for (const t of hoja(o, u, d, 400).tocke) { ok(t.y < s.water - 8 && t.x > 0 && t.x < s.W, 'v vodi'); ok(!o.mine.some(([x, y]) => Math.abs(t.x - x) < 12 && Math.abs(t.y - y) < 12), 'na mini'); }
    }
  });
  T('poteza se lahko konča že med umikom', () => {
    const s = createGame(MAPS.m1, { seed: 3, teams: ekipe(2), units: 1 }); while (s.stage === 'priprava') step(s, null);
    step(s, { m: 0, c: { k: 'orozje', id: 'zebljalnik' } }); for (let i = 0; i < 2; i++) step(s, { m: 0, c: { k: 'ogenj', a: 256, p: 50 } });
    eq(s.stage, 'umik'); step(s, { m: 0, c: { k: 'konec' } }); eq(s.stage, 'umiritev');
  });
  T('nastavitve: solo od 1 do 9 botov, skupaj proti botom, največ 20 kovinarjev', () => {
    for (let n = 1; n < 10; n++) for (const p of ['vsi', 'skupaj', 'meri']) {
      const c = veljavne({ postavitev: p, ekipe: Array.from({ length: n + 1 }, () => ({ bot: 'mojster' })) }, true), cfg = c.tekma();
      eq(cfg.teams.length, n + 1); eq(cfg.teams.filter(t => t.bot).length, n); eq(cfg.teams[0].bot, null); ok(c.dejansko.stevilo.reduce((a, b) => a + b, 0) <= 20, 'preveč');
      if (p === 'skupaj') { eq(c.strani, [0, ...Array(n).fill(1)]); const moc = [0, 1].map(q => c.dejansko.stevilo.filter((_, i) => c.strani[i] === q).reduce((a, b) => a + b, 0)); eq(moc[0], moc[1]); }
      createGame(karta(cfg.map), { seed: 1, ...cfg });
    }
    const brez = veljavne({ postavitev: 'skupaj', ekipe: [{}, {}, {}] }); eq(brez.boti, 1); eq(new Set(brez.strani).size, 2);
    const sami = veljavne({ postavitev: 'skupaj', ekipe: [{ bot: 'vajenec' }, { bot: 'vajenec' }] }); eq(sami.aktivne[0].bot, '');
    eq(veljavne({ ekipe: [{ bot: 'constructor' }, { bot: 7 }] }).boti, 0);
    const c = veljavne({ ekipe: [{}, { bot: 'vodja' }] }); eq(veljavne(zaShrambo(c)).aktivne[1].bot, 'vodja');
    eq(veljavne({ voda: 12 }).voda, 0, 'stari privzetek'); eq(veljavne({ ...zaShrambo(c), voda: 12 }).voda, 12);
  });
  T('100 položajev: veljavna poteza v času, brez sprehoda v vodo in brez škode za svoje', () => {
    let zaSvoje = 0, strelov = 0;
    for (let g = 0; g < 100; g++) {
      const strani = g % 2 ? [0, 1, 0, 1] : null, s = createGame(MAPS[KARTE[g % 3]], { seed: 'p' + g, teams: ekipe(strani ? 4 : 2, strani), units: 2, tTurn: [15, 30, 45][g % 3] });
      s.round = 1 + g % 7; s.units.forEach((u, i) => { u.hp = 30 + (g * 17 + i * 23) % 70; });
      const a = s.units[s.active], bot = { t: TEZAVNOSTI[g % 4].id, z: ZN[g % 3] }, hp = s.units.map(u => u.hp), ev = []; let zadnja = '', potekla = false;
      const r = odigrajPotezo(s, bot, {}, (e, st) => { ev.push(...e); if (st === 'poteza' && s.stage === 'umiritev' && s.clock === 720 && !e.length && zadnja === 'nic') potekla = true; zadnja = st; });
      const sebe = ev.findIndex(e => e.e === 'voda' && e.u === a.id), udarec = ev.findIndex(e => e.hits?.some(h => h[0] === a.id));
      ok(sebe < 0 || (udarec >= 0 && udarec < sebe), `p${g}: sprehod v vodo`);
      ok(!ev.some(e => e.e === 'zavrnjeno') && !potekla, `p${g}: zavrnjeno mesto ali potekel čas`);
      ok(r.opis.w === null || (ev.some(e => ['strel', 'zarek', 'zamah', 'odlozeno', 'zgrajeno', 'skokvpn'].includes(e.e) || (e.e === 'uporaba' && e.w === r.opis.w)) && WEAPON[r.opis.w]), `p${g}: ${r.opis.w} ni ustrelil`);
      if (r.opis.w) strelov++;
      let svoji = 0, tuji = 0; s.units.forEach((u, i) => { const n = Math.max(0, hp[i] - u.hp); if (sideOf(s, u) === sideOf(s, a)) svoji += n; else tuji += n; }); if (svoji > tuji) zaSvoje++;
    }
    ok(strelov >= 90, 'streljali samo ' + strelov); ok(zaSvoje <= 5, 'bolj škodili svojim: ' + zaSvoje);
  });
  T('orožja faze 10: bot jih zna uporabiti v položaju, kjer pomagajo, in poteza je veljavna', () => {
    const map = { id: 'x', W: 1200, H: 720, voda: 700, oblike: [{ k: 'prav', m: 1, x: 0, y: 500, w: 1200, h: 220 }], mesta: [[200, 400], [900, 400], [400, 400], [700, 400], [1000, 400], [100, 400]] }, raba = [];
    const polozaj = (id, x, tuji, o = {}) => {
      const s = createGame(o.map || map, { seed: 'u' + id + (o.k || ''), teams: ekipe(2), units: 2, zaboji: 0, mine: 0, voda: 0 }); for (let i = 0; i < 900 && s.stage !== 'poteza'; i++) step(s, null); s.round = 5; s.wind = 0; s.items = []; if (id === 'kopija') s.units[s.active].hp = 20;
      const a = s.units[s.active], moji = s.units.filter(u => u.team === a.team && u !== a), oni = s.units.filter(u => u.team !== a.team), daj = (u, q) => { u.x = q; u.y = 500; u.m = 'tla'; u.vx = u.vy = 0; }; daj(a, x); daj(moji[0], o.moj ?? 60); oni.forEach((u, i) => daj(u, tuji[i]));
      const z = s.teams[a.team].ammo; for (const k in z) z[k] = 0; z[id] = 1; if (id === 'kava') z.kovicnik = -1; o.pred?.(s, a, oni); return { s, a, oni };
    };
    for (const [id, x, tuji] of [['virus', 300, [600, 615]], ['posodobitev', 300, [600, 700]], ['dron', 300, [560, 700]], ['vilicar', 300, [560, 700]], ['mainframe', 200, [700, 715]], ['droptable', 200, [700, 900]], ['kava', 300, [560, 700]], ['kopija', 300, [560, 700]]]) {
      let s, a, ev, r; for (let k = 0; k < (id === 'kava' ? 6 : 1) && !r?.opis.kava; k++) { ({ s, a } = polozaj(id, x, tuji, { k })); ev = []; r = odigrajPotezo(s, { t: 'mojster', z: 'napadalen' }, {}, e => { ev.push(...e); }); }      // kavo popije le v delu primernih položajev
      ok(id === 'kava' ? r.opis.kava : r.opis.w === id, `${id}: izbral ${r.opis.w}`); ok(!ev.some(e => e.e === 'zavrnjeno'), id + ' zavrnjeno'); ok(a.m !== 'ven' && ev.some(e => (e.e === 'uporaba' || e.e === 'strel') && e.w === id), id + ' uporaba'); raba.push(id);
    }
    return raba.join(', ');
  });
  T('Mojster premaga Vajenca v vsaj 80 % od 40 tekem', () => {
    let zmag = 0;
    for (let g = 0; g < 40; g++) {
      const s = createGame(MAPS.m1, { seed: 'moj' + g, teams: ekipe(2), units: 2 }), sp = [{}, {}], m = g % 2;
      while (s.stage !== 'konec' && s.turn < 200) { const t = s.units[s.active].team; odigrajPotezo(s, { t: t === m ? 'mojster' : 'vajenec' }, sp[t]); }
      zmag += s.winner === m;
    }
    ok(zmag >= 32, 'zmag ' + zmag);
  });
}
