/* Lane wars: vodena prva partija (vodic.js), priročnik (prirocnik.js) in kozmetika (oprema.js). Registrira jih tests/tests.js. */
import { KORAKI, vodicOpts, novVodic, preveri, sprejmi, napis } from '../games/lane-wars/vodic.js';
import { LASTNOSTI, ZAVIHKI, vsebina, enoteDobe } from '../games/lane-wars/prirocnik.js';
import { PRIVZETO, PRAPORI, DOBE, opremaIz, narisiPrapor, narisiDobo } from '../games/lane-wars/oprema.js';
import { CLOUD_RULES } from '../games/lane-wars/cloud.js';
import { MISSIONS } from '../games/lane-wars/missions.js';
import { createState, step } from '../games/lane-wars/sim.js';
import { unitsOf } from '../games/lane-wars/mods.js';
import { ERAS, UNITS, TOWERS, SPECIALS, TRAITS, RULES, TPS } from '../games/lane-wars/balance.js';
import { FACTIONS, FACTION_IDS } from '../games/lane-wars/factions.js';
import { GAME_ITEMS, GAME_SLOTS } from '../shared/cosmetics.js';
import { gameAch } from '../shared/achievements.js';

/** Igralec vodiča. slog: spam = ves čas pošilja, normal = vsake 2,5 s, zadnji = zunaj korakov samo v zadnjem, brez = samo, kar korak zahteva. */
function odigraj(slog, seed) {
  const st = createState(vodicOpts(seed)), v = novVodic(), koraki = []; let r = seed, bral = 0, najmanj = Infinity, najdaljse = 0;
  const rnd = () => (r = (r * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  while (!st.over && st.t < 420 * TPS) {
    const cmds = [], daj = (c) => { c.side = 0; if (c.t === 'train' || c.t === 'special') c.lane = 0; const w = sprejmi(v, c, st); if (!w) cmds.push(c); return w; };
    preveri(v, st);
    if (v.caka) {
      const x = napis(v, st), m = x.mark; najdaljse = Math.max(najdaljse, x.besedilo.length); bral += 4; koraki.push(KORAKI[v.n]?.id || 'pocitek');
      const w = daj(m[0] === 'u' ? { t: 'train', u: unitsOf(st.sides[0])[m[1]] } : m[0] === 't0' ? { t: 'tower', slot: 0, k: ERAS[0].towers[0] } : m[0] === 'forge' ? { t: 'smith', cls: 'pehota' } : { t: m[0] });
      if (w) throw new Error('osvetljeni gumb ne deluje: ' + koraki.at(-1) + ': ' + w);
    } else {
      najdaljse = Math.max(najdaljse, napis(v, st).besedilo.length);
      if (slog === 'spam' || (slog === 'normal' && st.t % 50 === 0) || (slog === 'zadnji' && v.n >= KORAKI.length && st.t % 20 === 0)) daj({ t: 'train', u: unitsOf(st.sides[0])[slog === 'spam' ? 0 : Math.floor(rnd() * 3)] });
    }
    step(st, cmds); najmanj = Math.min(najmanj, st.sides[0].base);
  }
  return { zmaga: st.winner, s: st.t / TPS + bral, koraki, najmanj, polna: st.sides[0].baseMax || RULES.baseHp * 3, najdaljse };
}

/** Lažno platno: šteje klice risanja in lovi neveljavne številke. */
function platno() {
  const stanje = { risb: 0, slabo: 0 };
  const c = new Proxy(stanje, { get: (o, k) => (k in o ? o[k] : (...a) => { if (a.some((x) => typeof x === 'number' && !Number.isFinite(x))) o.slabo++; if (['fill', 'stroke', 'fillRect'].includes(k)) o.risb++; return { addColorStop() {} }; }), set: (o, k, x) => { o[k] = x; return true; } });
  return { c, stanje };
}

export function laneWarsVodicTests(test, { eq, ok }) {
  test('lane-wars vodič: vsak igralec pride skozi vse korake, zmaga in porabi največ 4 minute', () => {
    ok(KORAKI.length <= 8, 'korakov ' + KORAKI.length);
    for (const slog of ['spam', 'normal', 'zadnji', 'brez']) {
      const r = odigraj(slog, 1); eq(r.zmaga, 0, slog); eq(KORAKI.every((k) => r.koraki.includes(k.id)), true, slog); ok(r.s > 90 && r.s < (slog === 'brez' ? 330 : 240), `${slog}: ${r.s} s`);
      ok(r.najmanj > 1000, `${slog}: baza ${r.najmanj}`); ok(r.najdaljse <= 110, `${slog}: besedilo ${r.najdaljse} znakov`);
    }
    eq(odigraj('normal', 1).koraki, odigraj('normal', 1).koraki);
  });
  test('lane-wars vodič: korak čaka v nedogled, velja samo osvetljeno dejanje', () => {
    const st = createState(vodicOpts(1)), v = novVodic(), ukaz = (c) => sprejmi(v, { side: 0, ...c }, st), kijas = { t: 'train', lane: 0, u: ERAS[0].units[0] };
    for (let i = 0; i < 60 * TPS; i++) eq(preveri(v, st), true);
    eq(v.n, 0); eq(st.t, 0); ok(ukaz({ t: 'tower', slot: 0, k: ERAS[0].towers[0] })); ok(ukaz({ t: 'sell', slot: 0 })); eq(v.n, 0);
    eq(ukaz(kijas), ''); eq(v.n, 1); eq(v.caka, false);
    ok(ukaz({ t: 'evolve' }), 'nova doba pred svojim korakom'); ok(ukaz({ t: 'smith', cls: 'pehota' }), 'kovačnica pred svojim korakom');
  });
  test('lane-wars vodič: ni bitka kampanje, zapis se združi (opravljen ostane)', () => {
    ok(!Object.values(MISSIONS).some((m) => m.id === 'vodic')); const p = CLOUD_RULES.find((r) => r.name === 'vodic'), a = { s: 'opravljen' }, b = { s: 'preskocen' };
    eq(p.merge(a, b), a); eq(p.merge(b, a), a); eq(p.check(a)?.s, 'opravljen'); for (const x of [null, 5, {}, { s: 'x' }]) ok(!p.check(x), JSON.stringify(x));
    ok(gameAch('lane-wars').some((d) => d.key === 'vajenec'));
  });
  test('lane-wars priročnik: vse enote, stolpi, napadi in ljudstva s pravimi številkami', () => {
    const st = (n) => n.toLocaleString('sl', { maximumFractionDigits: 1 }), odsek = (h, a) => { const i = h.indexOf(a); ok(i >= 0, a); return h.slice(i, h.indexOf('</article>', i)); };
    let n = 0;
    ERAS.forEach((_, e) => { const h = vsebina('enote', e); for (const u of enoteDobe(e)) { const d = UNITS[u], o = odsek(h, `data-enota="${u}"`); n++; ok(o.includes(d.name) && o.includes(`<dd>${d.hp}</dd>`) && o.includes(`<dd>${d.dmg} na ${st(d.cd / TPS)} s</dd>`) && o.includes(`${d.cost}</dd>`) && o.includes(`<dd>${st(d.build / TPS)} s</dd>`), u); for (const [k, v] of Object.entries(d.traits || {})) ok(o.includes(LASTNOSTI[k](v).replace(/ %/g, '\u00a0%')), `${u}: ${k}`); } });
    eq(n, Object.keys(UNITS).length); eq(n, 35);
    const s = vsebina('stolpi'); eq(Object.keys(TOWERS).length, 10); eq(Object.keys(SPECIALS).length, 5);
    for (const [k, d] of Object.entries(TOWERS)) { const o = odsek(s, `data-stolp="${k}"`); ok(o.includes(d.name) && o.includes(`${d.cost}</dd>`) && o.includes(`<dd>${d.dmg} na ${st(d.cd / TPS)} s</dd>`), k); }
    for (const [k, d] of Object.entries(SPECIALS)) { const o = odsek(s, `data-napad="${k}"`); ok(o.includes(d.name) && o.includes(String(d.dmg)), k); }
    const l = vsebina('ljudstva'); eq(FACTION_IDS.length, 3); for (const id of FACTION_IDS) { ok(l.includes(`data-ljudstvo-pr="${id}"`) && l.includes(FACTIONS[id].name), id); for (const u of FACTIONS[id].own) ok(l.includes(UNITS[u].name), u); }
    const p = vsebina('pravila'); for (const x of [RULES.startGold, RULES.cap, RULES.baseHp, ...RULES.smithCost, ...RULES.mineCost]) ok(p.includes(String(x)), 'pravila: ' + x);
    for (const z of Object.keys(ZAVIHKI)) ok(!/undefined|NaN|\[object/.test(vsebina(z)), z);
  });
  test('lane-wars priročnik: vsaka lastnost ima razlago', () => {
    for (const k of Object.keys(TRAITS)) ok(typeof LASTNOSTI[k] === 'function' && LASTNOSTI[k](10).length > 20, 'brez razlage: ' + k);
    eq(Object.keys(LASTNOSTI).sort(), Object.keys(TRAITS).sort());
  });
  test('lane-wars oprema: vsak predmet ima risbo, vsak kos en brezplačen predmet, odklepi so pravi dosežki', () => {
    const vsi = GAME_ITEMS.filter((i) => i.game === 'lane-wars'); eq(GAME_SLOTS['lane-wars'], ['prapor', 'doba']); eq(vsi.length, 10);
    for (const [slot, risbe] of [['prapor', PRAPORI], ['doba', DOBE]]) {
      const l = vsi.filter((i) => i.slot === slot); eq(l.map((i) => i.value.key).sort(), Object.keys(risbe).sort()); eq(l.filter((i) => i.unlock?.free).map((i) => i.value.key), [PRIVZETO[slot]]);
      eq(opremaIz(null)[slot], PRIVZETO[slot]);
      for (const i of l) eq(opremaIz({ games: { 'lane-wars': { [slot]: i.id } } })[slot], i.value.key, i.id);
    }
    const dos = gameAch('lane-wars').map((d) => 'lane-wars:' + d.key); for (const i of vsi) if (i.unlock && !i.unlock.free) { ok(JSON.stringify(i.unlock).match(/lane-wars:[a-z0-9-]+/g)?.every((x) => dos.includes(x)), i.id); eq(i.price || 0, 0, i.id); }
    for (const x of [undefined, 'x', { games: null }, { games: { 'lane-wars': { prapor: 'ni-ga', doba: 7 } } }, { games: { 'lane-wars': { prapor: 'lane-wars-doba-ura', doba: 'lane-wars-prapor-zmaj' } } }]) eq(opremaIz(x), PRIVZETO, JSON.stringify(x));
  });
  test('lane-wars oprema: risbe obeh strani, tudi pri umirjenem gibanju, brez neveljavnih številk', () => {
    for (const k of Object.keys(PRAPORI)) for (const side of [0, 1]) for (const ms of [0, 777]) { const { c, stanje } = platno(); narisiPrapor(c, k, side, ms); ok(stanje.risb > 0 && !stanje.slabo, k); }
    for (const k of Object.keys(DOBE)) for (const calm of [false, true]) { const { c, stanje } = platno(); for (const q of [0, 0.2, 0.5, 0.9, 1]) narisiDobo(c, k, q, 1, calm); ok(!stanje.slabo && (k === 'steber' ? !stanje.risb : stanje.risb > 0), k); }
  });
}
