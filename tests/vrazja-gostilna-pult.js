// Testi: Vražja gostilna, pult in vrag — predmeti, česen, nova pravila in stave, vsi pari pravilo × predmet, zbadljivke iz semena (samo čista logika).
import { rng } from '../shared/util.js';
import { RULES, ahead, act, createGame, current, legal, placesOf, roundsFor, standings, uses } from '../games/vrazja-gostilna/engine/game.js';
import { BETS, GUESS, ITEMS, MAX_ITEMS, PAWN, shopOf } from '../games/vrazja-gostilna/engine/items.js';
import { LINES, SILENT, again, pick, prompt, quote } from '../games/vrazja-gostilna/engine/lines.js';
import { GUESTS, choose } from '../games/vrazja-gostilna/engine/bots.js';
import { autoGame } from '../games/vrazja-gostilna/engine/auto.js';
import { BRIDGES, KEY_NODES, dist } from '../games/vrazja-gostilna/engine/board.js';

const people = n => Array.from({ length: n }, (_, i) => ({ name: 'Igralec ' + i, bot: null }));
const json = v => JSON.parse(JSON.stringify(v));

export function vrazjaGostilnaPultTests(test, { eq, ok }) {
  const T = (name, f) => test('vrazja-gostilna pult: ' + name, f);
  /** Igralec 0 je na potezi; pl = polja igralcev po sedežih. */
  const at = (over = {}, pl = [], n = 4) => { const s = createGame({ seed: 'x', players: people(n) }); s.order = s.players.map((_, i) => i); s.chest = 12; Object.assign(s, over); pl.forEach((p, i) => Object.assign(s.players[i], p)); return s; };
  const use = (s, item, target) => act(s, { type: 'item', item, target });
  const fails = (f, m) => { let e; try { f(); } catch (x) { e = x; } ok(e, m); };
  /** Stanje, v katerem nabita kocka pelje igralca 0 s polja 13 točno na pult. */
  const toBar = (coins, items = []) => at({ fix: 2 }, [{ pos: 13, coins, items }]);

  T('6 predmetov, 12 pravil, 6 stav, vsi z imenom, znakom in opisom', () => {
    eq([ITEMS, RULES, BETS].map(o => Object.keys(o).length), [6, 12, 6]);
    for (const o of [ITEMS, RULES, BETS]) for (const [k, v] of Object.entries(o)) ok(v.icon && v.name && v.text, k);
  });
  T('na pultu so trije različni, isti za vse v krogu, vsak predmet pride na vrsto', () => {
    const seen = new Set();
    for (let round = 1; round <= 40; round++) { const s = { seed: 'p', round }, on = shopOf(s); eq(on, shopOf(json(s))); eq(new Set(on).size, 3); on.forEach(k => seen.add(k)); }
    eq(seen.size, 6);
  });
  T('nakup — ob prihodu in mimogrede, največ en, pot se nato nadaljuje', () => {
    for (const [fix, end] of [[2, 0], [4, 2]]) {
      const s = act(at({ fix }, [{ pos: 13, coins: 20 }]), { type: 'roll' }).state;
      eq([s.phase, s.players[0].pos, s.players[0].coins], ['shop', 0, 23]);
      const item = shopOf(s)[0], r = act(s, { type: 'shop', item }), p = r.state.players[0];
      eq([p.items, p.pos], [[item], end]); ok(r.state.phase !== 'shop');
      eq(r.events[0].d, -ITEMS[item].price); ok(r.events.some(e => e.type === 'buy' && e.item === item));
      const no = act(s, { type: 'shop', item: 'ne' }); eq(no.state.players[0].items, []); ok(no.events.length > 0, 'zavrnitev je dogodek (sicer bi mreža mislila, da je vrzel)');
      fails(() => act(s, { type: 'shop', item: Object.keys(ITEMS).find(k => !shopOf(s).includes(k)) }), 'ni na pultu');
    }
  });
  T('pult ne ustavi, kdor nima dovolj ali ima že dva predmeta', () => {
    const min = Math.min(...shopOf(at()).map(k => ITEMS[k].price));
    ok(act(toBar(min - 4), { type: 'roll' }).state.phase !== 'shop'); eq(act(toBar(min - 3), { type: 'roll' }).state.phase, 'shop', '+3 na pultu že šteje:');
    ok(act(toBar(50, ['krpa', 'sod']), { type: 'roll' }).state.phase !== 'shop'); eq(act(toBar(50, ['krpa']), { type: 'roll' }).state.phase, 'shop'); eq(MAX_ITEMS, 2);
  });
  T('pult dela tudi v rikvercu in po izbiri poti', () => {
    eq(act(at({ rule: 'rikverc', fix: 3 }, [{ pos: 1, coins: 20 }]), { type: 'roll' }).state.phase, 'shop');
  });
  T('na potezo največ en predmet, naslednji igralec spet lahko', () => {
    let s = at({}, [{ items: ['krpa', 'zep'] }, { items: ['krpa'] }]);
    eq(uses(s).length, 6); s = use(s, 'krpa', 1).state; eq([uses(s).length, s.players[0].items], [0, ['zep']]); fails(() => use(s, 'zep', 1), 'drugi');
    while (s.turn === 0) s = act(s, legal(s).at(-1).type === 'roll' ? { type: 'roll' } : legal(s).at(-1)).state;
    ok(uses(s).length > 0 || !s.players[current(s)].items.length);
  });

  T('nabita kocka — izbrana vrednost, pri dvojni kocki le prva, šestica še vedno stane', () => {
    for (let v = 1; v <= 6; v++) eq(act(use(at({}, [{ items: ['kocka'] }]), 'kocka', v).state, { type: 'roll' }).events[0].total, v);
    const two = act(use(at({ rule: 'dvojna' }, [{ items: ['kocka'] }]), 'kocka', 5).state, { type: 'roll' }).events[0]; eq([two.dice.length, two.dice[0]], [2, 5]);
    ok(act(use(at({ rule: 'sestica' }, [{ items: ['kocka'], coins: 9 }]), 'kocka', 6).state, { type: 'roll' }).events.some(e => e.why === 'sestica' && e.d === -5));
    eq(uses(at({ rule: 'kratke' }, [{ items: ['kocka'] }])).map(a => a.target), [1, 2, 3]);
    eq(act(use(at({}, [{ items: ['kocka'] }]), 'kocka', 4).state, { type: 'roll' }).state.fix, 0);
  });
  T('mokra krpa — 3 korake manj, vsaj 1, enkrat', () => {
    for (const [fix, total] of [[6, 3], [4, 1], [1, 1]]) {
      const s = at({ fix }, [{ wet: true }]), r = act(s, { type: 'roll' }); eq([r.events[0].total, r.state.players[0].wet], [total, false]);
    }
    const s = use(at({}, [{ items: ['krpa', 'krpa'] }]), 'krpa', 2).state; ok(s.players[2].wet);
    ok(!uses({ ...s, used: false }).some(a => a.target === 2), 'mokrega ne moreš še enkrat');
    eq(act(at({ fix: 2 }, [{ wet: true, boost: 3 }]), { type: 'roll' }).events[0].total, 2);
  });
  T('zamenjava vrčkov — zamenja mesti, ključa ne da', () => {
    const s = at({ chest: 7 }, [{ pos: 1, coins: 30, items: ['menjava'] }, { pos: 7 }, { pos: 1 }]); ok(!uses(s).some(a => a.target === 2), 'isto polje');
    const r = use(s, 'menjava', 1).state; eq([r.players[0].pos, r.players[1].pos, r.players[0].keys, r.phase], [7, 1, 0, 'roll']);
  });
  T('rezervni sod — zapre pot kot zadnji, do konca naslednjega kroga', () => {
    const s = at({}, [{ items: ['sod'] }]), a = uses(s)[0], r = act(s, a).state; eq([r.barrel, r.barrelTill], [a.target, 2]);
  });
  T('žeparska rokavica — do 5 cekinov, nihče pod 0', () => {
    for (const [has, got] of [[9, 5], [3, 3]]) { const r = use(at({}, [{ coins: 2, items: ['zep'] }, { coins: has }]), 'zep', 1).state; eq([r.players[0].coins, r.players[1].coins], [2 + got, has - got]); }
    ok(!uses(at({}, [{ items: ['zep'] }, { coins: 0 }])).some(a => a.target === 1));
  });
  T('česen — odbije krajo, krpo in zamenjavo, enkrat; ne varuje pred vragom', () => {
    for (const item of ['zep', 'krpa', 'menjava']) {
      const s = at({}, [{ pos: 2, items: [item, item] }, { pos: 5, items: ['cesen'] }]), r = use(s, item, 1), q = r.state.players[1];
      eq([q.coins, q.wet, q.pos, q.items], [8, false, 5, []], item); ok(r.events.some(e => e.type === 'block' && e.player === 1 && e.by === 0)); eq(r.state.players[0].items, [item]);
      const b = use({ ...r.state, used: false }, item, 1).state.players[1]; ok(b.coins < 8 || b.wet || b.pos !== 5, 'drugič ne: ' + item);
    }
    const z = act(at({ rule: 'zeparji', fix: 1 }, [{}, { pos: 1, items: ['cesen'] }]), { type: 'roll' }).state; eq([z.players[1].coins, z.players[1].items], [8, []], 'žeparji:');
    const v = act(at({ phase: 'mini', rule: 'stoli' }, [{ pos: 3 }, {}, {}, { pos: 9, items: ['cesen'] }]), { type: 'mini', places: [1, 2, 3, 4] }).state; eq([v.players[3].pos, v.players[3].items], [3, ['cesen']], 'stoli:');
    eq(uses(at({}, [{ items: ['cesen'] }])), []);
  });

  T('gneča — 3 cekini najrevnejšemu na polju', () => {
    const r = act(at({ rule: 'gneca', fix: 1 }, [{ coins: 8 }, { pos: 1, coins: 9 }, { pos: 1, coins: 4 }]), { type: 'roll' }).state;
    eq(r.players.map(p => p.coins), [8, 9, 7, 8], '−3 gneča, +3 polje:');
    eq(act(at({ rule: 'gneca', fix: 1 }, [{ coins: 1 }, { pos: 1, coins: 0 }]), { type: 'roll' }).state.players[1].coins, 1);
    eq(act(at({ rule: 'gneca', fix: 1 }), { type: 'roll' }).state.players[0].coins, 11, 'prazno polje:');
  });
  T('davek — najbogatejši plača 5 najrevnejšemu, pri enakih nič', () => {
    const s = at({ phase: 'rule', round: 2, rules: ['davek'] }, [{ coins: 3 }, { coins: 20 }, { coins: 1 }]); eq(act(s, { type: 'next' }).state.players.map(p => p.coins), [3, 15, 6, 8]);
    eq(act(at({ phase: 'rule', round: 2, rules: ['davek'] }), { type: 'next' }).events.length, 1);
  });
  T('obrnjena gostilna — +3 vzame, −3 da', () => {
    eq(act(at({ rule: 'obrnjena', fix: 1 }), { type: 'roll' }).state.players[0].coins, 5); eq(act(at({ rule: 'obrnjena', fix: 1, barrel: [3, 15] }, [{ pos: 3 }]), { type: 'roll' }).state.players[0].coins, 11);
  });
  T('kratke noge — vsaka kocka šteje največ 3, pivo se prišteje', () => {
    for (let i = 0; i < 40; i++) { const r = act(at({ rule: 'kratke', seed: 'k' + i }, [{ coins: 9, boost: i % 2 * 3 }]), { type: 'roll', extra: true }).events.find(e => e.type === 'dice'); eq(r.total, r.dice.reduce((a, d) => a + Math.min(3, d), 0) + r.boost); }
  });
  T('ključ beži — na začetku kroga in po nakupu na najbolj oddaljeno polje', () => {
    const far = (s, to, was) => { const d = n => Math.min(...s.players.map(p => dist(s, p.pos, n))); eq(d(to), Math.max(...KEY_NODES.filter(n => n !== was).map(d).filter(Number.isFinite))); };
    let r = act(at({ phase: 'rule', round: 2, rules: ['bezi'] }, [{ pos: 5 }, { pos: 9 }]), { type: 'next' }); ok(r.state.chest !== 12); far(r.state, r.state.chest, 12);
    r = act(at({ rule: 'bezi', chest: 1, fix: 1 }, [{ coins: 15 }]), { type: 'roll' }); eq(r.state.players[0].keys, 1); far(r.state, r.state.chest, 1);
  });

  T('stave — trije od šestih, le izvedljive, zapisane v stanju, zavrniš lahko vedno', () => {
    const seen = new Set();
    for (let i = 0; i < 80; i++) {
      const s = act(at({ seed: 's' + i, fix: 1 }, [{ pos: 1, keys: i % 2, coins: i % 3 ? 9 : 0, debt: i % 5 ? 0 : 12 }]), { type: 'roll' }).state;
      eq(s.phase, 'bet'); ok(s.offers.length <= 3 && new Set(s.offers).size === s.offers.length); s.offers.forEach(k => seen.add(k));
      ok(legal(s).every(a => act(s, a).state.players.every(p => p.coins >= 0 && p.keys >= 0))); eq(legal(s).at(-1).offer, 'ne'); eq(act(s, { type: 'bet', offer: 'ne' }).state.offers, null);
      if (i % 2 === 0) ok(!s.offers.includes('zastava')); if (i % 3 === 0) ok(!s.offers.includes('napoved'));
    }
    eq(seen.size, 6);
    for (let i = 0; i < 30; i++) ok(!act(at({ seed: 'd' + i, fix: 1 }, [{ pos: 1, coins: 9 }], 2), { type: 'roll' }).state.offers.includes('napoved'), 'pri dveh napovedi ni');
  });
  T('napoved, zastavljalnica in slepi stol', () => {
    const s = at({ phase: 'bet', offers: ['napoved', 'zastava', 'slepi'], turn: 3, order: [1, 2, 3, 0] }, [{ keys: 2, coins: 5, pos: 4 }, { pos: 9 }, { pos: 9 }, { pos: 4 }]);
    const g = act(s, { type: 'bet', offer: 'napoved', target: 2 }).state; eq([g.phase, g.players[0].coins, g.players[0].guess], ['mini', 2, 2]); fails(() => act(s, { type: 'bet', offer: 'napoved', target: 0 }), 'nase');
    eq(act(g, { type: 'mini', places: [4, 2, 1, 3] }).state.players[0].coins, 2 + 1 + GUESS.win); const miss = act(g, { type: 'mini', places: [4, 1, 2, 3] }).state.players[0]; eq([miss.coins, miss.guess], [3, null]);
    const z = act(s, { type: 'bet', offer: 'zastava' }).state.players[0]; eq([z.keys, z.coins], [1, 5 + PAWN]);
    const b = act(s, { type: 'bet', offer: 'slepi' }).state.players; eq(b[0].pos, 9); eq(b.map(p => p.pos).sort(), [4, 4, 9, 9]);
  });

  T('vsi pari pravilo × predmet: 432 partij z 2–8 igralci, naključne poteze, vsaka možnost je veljavna', () => {
    const rules = Object.keys(RULES), items = Object.keys(ITEMS), used = new Set(); let games = 0, max = 0;
    for (const rule of rules) for (const item of items) for (let g = 0; g < 6; g++) {
      const n = 2 + (games++ % 7), r = rng(`par:${rule}:${item}:${g}`);
      let s = createGame({ seed: `${rule}${item}${g}`, players: people(n), rounds: 3 }); s.rules = [rule, rule]; s.players.forEach(p => { p.items = [item, r.pick(items)]; p.coins = r.int(0, 20); });
      for (let k = 0; s.phase !== 'end'; k++) {
        ok(k < 600, 'partija se ne konča');
        const list = legal(s), pack = list.filter(a => a.type === 'item' && a.item === item), a = s.phase === 'mini' ? { type: 'mini', places: placesOf(s.players.map(() => r.int(0, 5))) } : pack.length && r() < 0.6 ? r.pick(pack) : r.pick(list);
        if (a.type === 'item' && s.rule) used.add(s.rule + a.item);
        const x = act(s, a); ok(x.events.length > 0, 'korak brez dogodka'); eq(json(x), x); s = x.state; max = Math.max(max, JSON.stringify(s).length);
        ok(s.players.every(p => p.coins >= 0 && p.keys >= 0 && p.items.length <= MAX_ITEMS), `${rule} × ${item}`); ok(ahead(s, s.players[0].pos) > 0);
      }
      ok(standings(s).includes(1));
    }
    for (const rule of rules) for (const item of items) if (item !== 'cesen') ok(used.has(rule + item), `ni preizkušeno: ${rule} × ${item}`);
    return `${games} partij, stanje največ ${max} B`;
  });
  T('boti — v zadnjem krogu ne kupujejo, kupljeno uporabijo, previden ima raje česen, zamerljiv krpo in rokavico', () => {
    const buys = {}, got = {}, done = {};
    for (let i = 0; i < 120; i++) for (const e of autoGame({ seed: 'b' + i, players: GUESTS.slice(0, 4), places: (s, r) => placesOf(s.players.map(() => r())) }).log) {
      if (e.type === '@' && e.phase === 'shop' && e.a.item !== 'ne') { ok(e.round < roundsFor(4), 'zadnji krog'); const st = GUESTS[e.player].bot.style; (buys[st] ??= {})[e.a.item] = (buys[st][e.a.item] || 0) + 1; got[e.a.item] = (got[e.a.item] || 0) + 1; }
      if (e.type === 'item') done[e.item] = (done[e.item] || 0) + 1;
    }
    const part = (st, ...k) => k.reduce((a, x) => a + (buys[st][x] || 0), 0) / Object.values(buys[st]).reduce((a, b) => a + b);
    ok(part('previden', 'cesen') > part('miren', 'cesen') * 1.3, 'česen'); ok(part('zamerljiv', 'krpa', 'zep') > part('miren', 'krpa', 'zep') * 1.15, 'krpa in rokavica');
    for (const k of Object.keys(ITEMS)) if (k !== 'cesen') ok(done[k] / got[k] > 0.8, `${k}: uporabljenih ${done[k]} od ${got[k]}`);
    ok(choose(at({ phase: 'shop', round: 7 }, [{ coins: 30 }]), 0, () => 0.5).item === 'ne');
  });

  T('zbadljivke — vsaj 80, brez ponovitve, dokler so še druge', () => {
    const n = Object.values(LINES).flat().length; ok(n >= 80, n + ' zbadljivk'); eq(new Set(Object.values(LINES).flat()).size, n);
    for (const kind of Object.keys(LINES)) { const s = { seed: 'z', said: SILENT }, k = LINES[kind].length, l = Array.from({ length: k }, () => pick(s, kind)); eq(new Set(l).size, k, kind); eq(again(s, kind), quote(l.at(-1))); eq(pick(s, kind), l[0]); }
    for (const [kind, players] of [['roll', 4], ['mini', 4], ['power', 4]]) { const seen = Array.from({ length: 7 }, (_, r) => prompt({ seed: 'q', round: r + 1, turn: 1, players: Array(players) }, kind)); eq(new Set(seen).size, 7, kind); }
    return n + ' zbadljivk';
  });
  T('zbadljivka je v dogodku, zato je na vseh napravah enaka; v partiji se ne ponovi prezgodaj', () => {
    for (let i = 0; i < 20; i++) {
      const count = {};
      for (const e of autoGame({ seed: 'l' + i, players: GUESTS.slice(0, 4), places: (s, r) => placesOf(s.players.map(() => r())) }).log) if (e.l) {
        ok(quote(e.l), e.l); const kind = e.l.split(':')[0], c = count[kind] ??= []; ok(!c.slice(-(c.length % LINES[kind].length) || c.length).includes(e.l), 'ponovitev ' + e.l); c.push(e.l);
      }
    }
  });
  T('zbadljivke poznajo položaj: tretji poraz, vodstvo, zadnji krog, prazen mošnjiček, tretja zavrnitev', () => {
    const has = (r, kind) => r.events.some(e => e.l?.startsWith(kind + ':'));
    ok(has(act(at({ phase: 'mini' }, [{ lost: 2 }]), { type: 'mini', places: [4, 1, 2, 3] }), 'poraz3')); ok(!has(act(at({ phase: 'mini' }, [{ lost: 1 }]), { type: 'mini', places: [4, 1, 2, 3] }), 'poraz3'));
    eq(act(at({ phase: 'mini' }, [{ lost: 2 }]), { type: 'mini', places: [1, 2, 3, 4] }).state.players[0].lost, 0);
    ok(has(act(at({ chest: 1, fix: 1 }, [{ coins: 15, keys: 1 }, { keys: 1, coins: 20 }]), { type: 'roll' }), 'vodstvo')); ok(has(act(at({ chest: 1, fix: 1 }, [{ coins: 20, keys: 1 }]), { type: 'roll' }), 'key'));
    const p = act(at({ phase: 'mini', round: 6 }), { type: 'mini', places: [4, 1, 2, 3] }).state; ok(has(act(p, legal(p)[0]), 'krog'));
    ok(has(act(at({ phase: 'duel' }, [{ coins: 1 }, { coins: 1 }]), { type: 'duel', target: 1 }), 'prazen')); ok(has(act(at({ phase: 'bet', offers: [] }, [{ no: 2 }]), { type: 'bet', offer: 'ne' }), 'ne3'));
  });
  T('most, sod in ključ: vseh možnosti zadnjega je največ 8 tudi z novimi pravili', () => { for (let b = 0; b < BRIDGES.length; b++) ok(legal(at({ phase: 'power', bridge: b, power: { player: 0, spots: [5, 6] } })).length <= 8); });
}
