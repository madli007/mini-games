/* =====================================================================
   Testi: Lane wars — dvoboj (prompts/lane-wars/09): lockstep z izgubo paketov, prenos hosta, vrnitev, tuji ukazi, predaja, pavza, zrcaljen pogled, VERZIJA.
   ===================================================================== */
import { createState, step, hashState, VERZIJA } from '../games/lane-wars/sim.js';
import * as BALANCE from '../games/lane-wars/balance.js';
import { check } from '../games/lane-wars/commands.js';
import { createAi, playMatch } from '../games/lane-wars/ai.js';
import { FACTIONS, FACTION_IDS } from '../games/lane-wars/factions.js';
import { MAPS, mapOpts } from '../games/lane-wars/maps.js';
import { clean, delayFor, Host } from '../games/lane-wars/net.js';
import { Session, AWAY, RESUME, PAUSES, STALL, GIVE_UP } from '../games/lane-wars/session.js';
import { pogled, pogledDogodkov } from '../games/lane-wars/pogled.js';
import { createTally } from '../games/lane-wars/stats.js';
import { NEPOSTENI, NAJVEC_IGER, oznaka, posten, poravnaj, razlaga, novaPartija, stanjePartije, niz, obrat } from '../games/lane-wars/pari.js';
import { reportDuel, prvic } from '../games/lane-wars/report.js';
import { stanjeIz, bralnik, odigraj, snemaj, sestavi, kodiraj, dekodiraj, odpriKodo, izBesedila, povezava, createPosnetki, NAJDALJSA_POVEZAVA, HRANI } from '../games/lane-wars/replay.js';
import { tockeZa, preveriTeden, zdruziTedna, sestevek, NAJVEC } from '../games/lane-wars/liga.js';
import { createLiga, CLOUD_RULES } from '../games/lane-wars/cloud.js';
import { mergeBags } from '../shared/progress.js';
import { MISSIONS } from '../games/lane-wars/missions.js';
import { VOZLISCA, ocisti } from '../games/lane-wars/tech.js';

/** Omrežje v navideznem času: zakasnitev lag(), izguba loss; prisotnost je takojšnja, host se zamenja po 5 s kot v shared/room.js. */
function omrezje({ lag = () => 40, loss = 0, seed = 1 } = {}) {
  let t = 0, s = seed; const rnd = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
  const pot = [], sobe = new Map(), net = { rnd, loss, lag, get t() { return t; }, cut: new Set() };
  const list = () => [...sobe.keys()].map((id) => ({ id }));
  net.vstopi = (id) => {
    const h = new Map(), room = { hostId: net.hostId ||= id, get isHost() { return this.hostId === id; }, get players() { return list(); }, h,
      on(k, f) { if (!h.has(k)) h.set(k, new Set()); h.get(k).add(f); return () => h.get(k).delete(f); }, onPlayers(f) { const off = this.on('__p', f); f(list()); return off; },
      emit(k, ...a) { for (const f of [...(h.get(k) || [])]) f(...a); },
      send(k, p) { const m = JSON.stringify(p); for (const to of sobe.keys()) { if (to !== id && (rnd() < net.loss || net.cut.has(id) || net.cut.has(to))) continue; pot.push({ at: t + (to === id ? 0 : net.lag(rnd)), to, k, m, from: id }); } } };
    sobe.set(id, room); for (const r of sobe.values()) r.emit('__p', list()); return room;
  };
  net.odidi = (id) => { sobe.delete(id); for (const r of sobe.values()) r.emit('__p', list()); if (net.hostId === id) net.hostGone = t; };
  /** En milisekundni korak ure po d ms; every() je vsaka sličica. */
  net.teci = (ms, every, d = 25) => { for (const do_ = t + ms; t < do_;) {
    t += d; if (net.hostGone !== undefined && t - net.hostGone > 5000) { net.hostGone = undefined; if (!sobe.has(net.hostId)) { net.hostId = [...sobe.keys()][0]; for (const r of sobe.values()) { r.hostId = net.hostId; r.emit('hostChanged', { hostId: net.hostId }); } } }
    pot.sort((a, b) => a.at - b.at); while (pot.length && pot[0].at <= t) { const p = pot.shift(); sobe.get(p.to)?.emit(p.k, JSON.parse(p.m), p.from); }
    if (every?.() === false) return;
  } };
  return net;
}
const IDS = ['ana', 'bor'];
/** Partija dveh igralcev (AI prek omrežja), po želji z gledalcem. */
function partija(net, opts, { gledalec = false, ai = true, ids = IDS } = {}) {
  const P = {}, all = [...ids, ...(gledalec ? ['gal'] : [])];
  const nov = (id, room, extra = {}) => {
    const p = P[id] = { id, room, oddani: P[id]?.oddani || [], izvedeni: [], konec: 0, ustavljen: 0, bot: P[id]?.bot };
    p.s = new Session({ room, myId: id, seats: IDS, meta: { id: 'g1' }, now: () => net.t, first: 1000 + net.t, after: (st, evs) => { p.evs = evs; }, onEnd: () => p.konec++, onStop: () => p.ustavljen++, onEmo: (from, e) => { p.emo = [from, e]; }, ...extra });
    if (!p.bot && ai && IDS.includes(id)) p.bot = createAi(IDS.indexOf(id), id === 'ana' ? 'napadalec' : 'zbiralec', 'tezko', 7 + IDS.indexOf(id));
    return p;
  };
  const rooms = all.map((id) => net.vstopi(id)); all.forEach((id, i) => nov(id, rooms[i], { st: createState(opts) }));
  const tick = () => { for (const p of Object.values(P)) { if (p.off) continue; p.s.tick(); if (p.bot && !p.s.st.over && p.s.running) for (const { side, ...c } of p.bot.think(p.s.st)) if (p.s.cmd(c)) p.oddani.push(p.s.client.seq); } };
  /** Osvežitev strani: soba se zapusti in po ms spet vstopi, stanje pride s posnetkom. */
  const osvezi = (id, ms) => { const p = P[id]; p.off = true; p.s.destroy(); net.odidi(id); net.teci(ms, tick); const room = net.vstopi(id); room.hostId = net.hostId; let snap = null; const off = room.on('lw:snap', (q) => { if (!q.to || q.to === id) snap = q; }); room.send('lw:need', { g: 'g1' });
    net.teci(3000, () => { tick(); if (!snap && net.t % 500 === 0) room.send('lw:need', { g: 'g1' }); return !snap; }); off(); nov(id, room, { snap, state: snap.state, hostId: net.hostId }); };
  return { P, tick, osvezi, nov };
}
const enaki = (P) => new Set(Object.values(P).filter((p) => !p.off).map((p) => hashState(p.s.st))).size === 1;
/** Izvedeni ukazi strani po številkah: brez dvojnikov in v zapisu vseh odjemalcev isti. */
const zapis = (p) => JSON.stringify(p.s.client.log);

export function laneWarsDvobojTests(test, { eq, ok }) {
  test('lane-wars dvoboj: VERZIJA je vezana na potek partij in na številke', () => {
    const a = hashState(playMatch(createAi(0, 'napadalec', 'tezko', 1), createAi(1, 'zbiralec', 'tezko', 2)));
    const b = hashState(playMatch(createAi(0, 'napadalec', 'tezko', 3), createAi(1, 'stolpar', 'tezko', 4), undefined, createState(mapOpts('prelazi', { seed: 5, factions: ['gorjani', 'brodarji'] }))));
    const c = hashState({ ...BALANCE, MAPS, FACTIONS });
    // Če ta test pade, si spremenil potek partij: povečaj VERZIJA v sim.js in sem vpiši nove vrednosti.
    eq([VERZIJA, a, b, c].join(), '1,93bf01db,b5c6b94f,d4c5d1c');
  });
  test('lane-wars: vsi moduli igre se naložijo, game.js nima sintaktične napake', async () => {
    if (typeof process === 'undefined') return;                       // v brskalniku module naloži igra sama
    const { readdir } = await import('node:fs/promises'), { spawnSync } = await import('node:child_process'), { fileURLToPath } = await import('node:url'), dir = new URL('../games/lane-wars/', import.meta.url);
    const vsi = (await readdir(dir)).filter((x) => x.endsWith('.js')); ok(vsi.length > 30);
    for (const m of vsi) if (m !== 'game.js') await import(new URL(m, dir));
    const r = spawnSync(process.execPath, ['--check', fileURLToPath(new URL('game.js', dir))], { encoding: 'utf8' }); eq(r.status, 0, r.stderr);
  });
  test('lane-wars dvoboj: predaja konča partijo takoj, zmaga nasprotnik', () => {
    for (const side of [0, 1]) { const st = createState(), evs = step(st, [{ t: 'predaj', side }, { t: 'predaj', side: 1 - side }]); eq(st.over, true); eq(st.t, 1); eq(st.winner, 1 - side); eq(st.reason, 'predaja'); eq(evs.length, 1); ok(check(st, { t: 'predaj', side })); }
  });
  test('lane-wars dvoboj: pogled strani 1 je enak pogledu strani 0 v zrcalno odigrani partiji', () => {
    for (const [map, f] of [['ena', [null, null]], ['bliznjica', ['gorjani', 'stepnjaki']], ['prelazi', ['brodarji', 'gorjani']]]) {
      const a = createState(mapOpts(map, { seed: 3, factions: f })), b = createState(mapOpts(map, { seed: 3, factions: [f[1], f[0]] })), x = createAi(0, 'napadalec', 'tezko', 5), y = createAi(1, 'zbiralec', 'tezko', 6), sort = (l) => l.map((e) => JSON.stringify(Object.entries(e).sort())).sort().join('\n');
      const norm = (st) => JSON.stringify({ ...st, fx: [...st.fx].sort((p, q) => p.side - q.side) });
      while (!a.over) { const c = [...x.think(a), ...y.think(a)], ea = step(a, c), eb = step(b, c.map((q) => ({ ...q, side: 1 - q.side }))); if (sort(pogledDogodkov(ea)) !== sort(eb) || (a.t % 20 === 0 || a.over) && norm(pogled(a)) !== norm(b)) { ok(false, `${map} korak ${a.t}`); break; } }
      ok(a.over && b.over); const h = hashState(a); pogled(a).sides[0] = null; pogled(a).fx.push(1); eq(hashState(a), h, 'izvirnik ostane');
    }
  });
  test('lane-wars dvoboj: iz omrežja pridejo samo znana polja in svoja stran', () => {
    eq(JSON.stringify(clean({ t: 'train', u: 'kijas', lane: 1 }, 1)), '{"t":"train","side":1,"u":"kijas","lane":1}'); eq(clean({ t: 'mine' }, 0).side, 0);
    for (const c of [null, 5, {}, { t: 'x' }, { t: 'constructor' }, { t: 'mine', side: 1 }, { t: 'mine', zlato: 5 }, { t: 'train' }, { t: 'train', u: {} }, { t: 'train', u: 'x'.repeat(40) }, { t: 'sell', slot: 1.5 }, { t: 'sell', slot: -1 }, { t: 'special', lane: '0' }]) eq(clean(c, 0), null, JSON.stringify(c));
    const h = new Host(); ok(h.push(1, { n: 5, s: 3, c: { t: 'mine' } })); ok(!h.push(1, { n: 5, s: 4, c: { t: 'mine' } }), 'dvojnik'); ok(h.push(0, { n: 5, s: 1e9, c: { t: 'mine' } })); ok(!h.push(0, { n: 'a', c: { t: 'mine' } })); ok(Math.max(...h.inbox.keys()) <= 40, 'ne v daljno prihodnost');
    eq(delayFor(0), 3); eq(delayFor(100), 5); eq(delayFor(9999), 12);
  });
  test('lane-wars dvoboj: vsi zemljevidi in pari ljudstev, izguba 10 %, zakasnitev 0–400 ms — brez razhajanja', () => {
    const pari = [[null, null], ...FACTION_IDS.flatMap((a, i) => FACTION_IDS.slice(i).map((b) => [a, b]))]; let n = 0;
    for (const map of Object.keys(MAPS)) for (const f of pari) {
      n++; const net = omrezje({ lag: (r) => r() * 400, loss: 0.1, seed: n * 77 }), g = partija(net, mapOpts(map, { seed: n, factions: f }), { gledalec: n % 3 === 0 }); let bad = 0;
      const vsi = Object.values(g.P); net.teci(700000, () => { g.tick(); for (const p of vsi) if (p.s.client.bad) bad++; return !vsi.every((p) => p.s.st.over); }, 40);
      const name = `${map} ${f}`; ok(vsi.every((p) => p.s.st.over && p.konec === 1), name + ' do konca'); ok(enaki(g.P), name); eq(bad, 0, name); ok(vsi.every((p) => zapis(p) === zapis(vsi[0])), name + ' zapis');
      const l = vsi[0].s.client.log.filter((x) => x[1].n).map((x) => x[1].side + ':' + x[1].n); eq(new Set(l).size, l.length, name + ' dvojniki');
      for (const [i, id] of IDS.entries()) { const mine = l.filter((x) => x[0] == i).map((x) => +x.slice(2)); ok(g.P[id].oddani.length - mine.length <= 3, `${name}: ${id} oddal ${g.P[id].oddani.length}, izvedenih ${mine.length}`); }
      const z = createState(mapOpts(map, { seed: n, factions: f })); const by = new Map(); for (const [k, c] of vsi[0].s.client.log) by.set(k, [...(by.get(k) || []), c]); while (!z.over) step(z, by.get(z.t + 1) || []); eq(hashState(z), hashState(vsi[0].s.st), name + ' ponovitev iz zapisa');
    }
  });
  test('lane-wars dvoboj: pokvarjeno stanje pri gostu se popravi v 2 s', () => {
    const net = omrezje({ lag: () => 60 }), g = partija(net, {}), warn = console.warn; let warned = 0; console.warn = () => { warned++; };
    try { net.teci(30000, g.tick); ok(g.P.bor.s.st.t > 550); g.P.bor.s.st.sides[0].gold += 5000; net.teci(2000, g.tick); } finally { console.warn = warn; }
    eq(warned, 1); net.teci(400, g.tick); let same = false; net.teci(1000, () => { g.tick(); if (g.P.ana.s.st.t === g.P.bor.s.st.t) { same = enaki(g.P); return false; } }); const [a, b] = [g.P.ana, g.P.bor].map((p) => p.s); ok(same || a.st.sides[0].gold >= b.st.sides[0].gold - 2000);
    g.P.ana.bot = g.P.bor.bot = null; a.askPause(); net.teci(300, g.tick); b.answerPause(true); net.teci(1500, g.tick); eq(hashState(a.st), hashState(b.st));
  });
  test('lane-wars dvoboj: prenos hosta — noben ukaz izgubljen ali podvojen, epoha raste', () => {
    for (const [gledalec, seed] of [[false, 1], [true, 2], [true, 3], [true, 4]]) {
      const net = omrezje({ lag: (r) => 20 + r() * 300, loss: 0.05, seed }), ids = gledalec ? ['ana', 'bor'] : IDS;
      if (gledalec) net.hostId = 'gal';                                         // vodi gledalec (TV), oba igralca ostaneta
      const g = partija(net, { seed }, { gledalec, ids }); net.teci(40000 + seed * 130, g.tick); const vodi = gledalec ? 'gal' : 'ana'; ok(g.P[vodi].s.isHost);
      if (gledalec) { const prej = Object.fromEntries(IDS.map((id) => [id, [...g.P[id].oddani]])); g.P.gal.off = true; g.P.gal.s.destroy(); net.odidi('gal'); net.teci(9000, g.tick);
        ok(g.P.ana.s.isHost !== g.P.bor.s.isHost); net.teci(3000, g.tick); const l = g.P.ana.s.client.log.filter((x) => x[1].n).map((x) => x[1].side + ':' + x[1].n); eq(new Set(l).size, l.length, 'brez dvojnikov');
        IDS.forEach((id, i) => { for (const n of prej[id]) ok(l.includes(i + ':' + n), `${id} ${n} se je izgubil`); }); net.teci(600000, () => { g.tick(); return !IDS.every((id) => g.P[id].s.st.over); }); ok(enaki(g.P)); eq(g.P.ana.s.client.epoch, 2); ok(zapis(g.P.ana) === zapis(g.P.bor));
      } else { g.osvezi('ana', 9000); ok(g.P.bor.s.isHost && !g.P.ana.s.isHost); net.teci(600000, () => { g.tick(); return !IDS.every((id) => g.P[id].s.st.over); }); ok(enaki(g.P)); ok(g.P.ana.s.st.reason !== 'predaja', 'vrnil se je pravočasno'); eq(zapis(g.P.ana), zapis(g.P.bor)); }
    }
  });
  test('lane-wars dvoboj: osvežitev gosta sredi partije — ukazi po vrnitvi spet veljajo', () => {
    const net = omrezje({ lag: (r) => 20 + r() * 200, loss: 0.05, seed: 9 }), g = partija(net, mapOpts('dolini', { seed: 9 })); net.teci(60000, g.tick); const prej = [...g.P.bor.oddani]; g.osvezi('bor', 4000); const n = g.P.bor.oddani.length; net.teci(20000, g.tick);
    ok(g.P.bor.oddani.length > n + 3); net.teci(600000, () => { g.tick(); return !IDS.every((id) => g.P[id].s.st.over); }); ok(enaki(g.P)); const l = g.P.ana.s.client.log.filter((x) => x[1].side === 1).map((x) => x[1].n); eq(new Set(l).size, l.length); ok(g.P.bor.oddani.filter((x) => !l.includes(x)).length <= 4, 'odprti samo ukazi tik pred osvežitvijo in koncem'); ok(prej.length > 5);
  });
  test('lane-wars dvoboj: osvežitev hosta v manj kot 5 s — gost pošlje svoje stanje, host nadaljuje v novi epohi', () => {
    const net = omrezje(), g = partija(net, {}, { gledalec: true }); net.teci(20000, g.tick); const p = g.P.ana; p.off = true; p.s.destroy(); net.odidi('ana'); net.teci(2000, g.tick); const t = g.P.bor.s.st.t;
    const room = net.vstopi('ana'); g.nov('ana', room, { snap: JSON.parse(JSON.stringify({ ...g.P.bor.s.client.snapshot(g.P.bor.s.st) })), state: g.P.bor.s.state, lead: true }); net.teci(3000, g.tick);
    ok(g.P.ana.s.isHost && !g.P.bor.s.isHost); eq(g.P.bor.s.client.epoch, 2); ok(g.P.bor.s.st.t > t + 40); eq(g.P.gal.s.client.epoch, 2);
  });
  test('lane-wars dvoboj: tuj ukaz, neznano polje in gledalec ne spremenijo ničesar', () => {
    const net = omrezje(), g = partija(net, {}, { gledalec: true, ai: false }); net.teci(2000, g.tick);
    const send = (id, c, n) => g.P[id].room.send('lw:c', { g: 'g1', n, s: 0, c }); send('bor', { t: 'predaj', side: 0 }, 1); send('bor', { t: 'train', u: 'kijas', zlato: 1 }, 2); send('gal', { t: 'predaj' }, 3); send('gal', { t: 'train', u: 'kijas' }, 4); ok(!g.P.gal.s.cmd({ t: 'mine' }));
    net.teci(1500, g.tick); for (const p of Object.values(g.P)) { ok(!p.s.st.over); ok(p.s.st.sides.every((s) => !s.queue.length && !s.units.length)); }
    send('bor', { t: 'train', u: 'kijas' }, 5); net.teci(500, g.tick); for (const p of Object.values(g.P)) { eq(p.s.st.sides[1].queue.length, 1); eq(p.s.st.sides[0].queue.length, 0); }
    ok(g.P.ana.s.emote(2)); ok(!g.P.ana.s.emote(1), 'prehitro'); net.teci(200, g.tick); eq(g.P.bor.emo[0], 'ana'); g.P.gal.room.send('lw:emo', { g: 'g1', e: 'toString' }); net.teci(200, g.tick); eq(g.P.bor.emo[0], 'ana');
  });
  test('lane-wars dvoboj: odhod — 30 s čakanja, nato predaja; odide lahko tudi host', () => {
    for (const kdo of IDS) {
      const net = omrezje(), g = partija(net, {}, { ai: false }), drugi = IDS.find((x) => x !== kdo); net.teci(5000, g.tick); g.P[kdo].off = true; g.P[kdo].s.destroy(); net.odidi(kdo); net.teci(8000, g.tick);
      const s = g.P[drugi].s; eq(s.state.odsoten?.[0], IDS.indexOf(kdo)); const t = s.st.t; net.teci(5000, g.tick); eq(s.st.t, t, 'partija čaka'); ok(!s.st.over); ok(!s.cmd({ t: 'train', u: 'kijas' })); net.teci(AWAY, g.tick); ok(s.st.over); eq(s.st.reason, 'predaja'); eq(s.st.winner, IDS.indexOf(drugi)); eq(g.P[drugi].konec, 1);
    }
  });
  test('lane-wars dvoboj: pavza na prošnjo, največ trikrat, predaja tudi med pavzo', () => {
    const net = omrezje(), g = partija(net, {}, { ai: false }), [a, b] = IDS.map((id) => g.P[id].s); net.teci(1000, g.tick);
    b.askPause(); net.teci(200, g.tick); eq(a.state.prosi, 1); eq(b.state.prosi, 1); b.answerPause(true); net.teci(200, g.tick); ok(a.running, 'sebi ne more potrditi'); a.answerPause(false); net.teci(200, g.tick); eq(a.state.prosi, -1); eq(a.state.pavz, 0);
    for (let i = 0; i < PAUSES; i++) { a.askPause(); net.teci(200, g.tick); b.answerPause(true); net.teci(300, g.tick); ok(!a.running && !b.running); const t = a.st.t; net.teci(5000, g.tick); eq(a.st.t, t); eq(b.waiting, ''); b.resume(); net.teci(RESUME + 400, g.tick); ok(a.running && b.running); ok(a.st.t > t); }
    a.askPause(); net.teci(200, g.tick); eq(a.state.prosi, -1, 'četrte ni'); a.state.pavza = true; ok(b.surrender()); net.teci(400, g.tick); ok(a.st.over && b.st.over); eq(a.st.winner, 0);
  });
  test('lane-wars dvoboj: nepošten par igra brez ljudstev, niz na dve zmagi, preobrat', () => {
    const veljavni = new Set([...FACTION_IDS, null].flatMap((a) => [...FACTION_IDS, null].filter((b) => b !== a).map((b) => oznaka(a, b)))); eq(veljavni.size, 6);
    for (const [map, l] of Object.entries(NEPOSTENI)) { ok(MAPS[map], map); for (const p of l) ok(veljavni.has(p), p); ok(razlaga(map).includes(MAPS[map].name)); }
    eq(razlaga('ena'), ''); ok(!posten('prelazi', 'brodarji', 'gorjani') && !posten('prelazi', 'gorjani', 'brodarji')); eq(poravnaj('prelazi', ['brodarji', 'gorjani']).join(), ','); eq(poravnaj('prelazi', ['gorjani', 'gorjani']).join(), 'gorjani,gorjani'); eq(poravnaj('ena', ['gorjani', null])[0], 'gorjani');
    const nova = (o) => novaPartija({ id: 'x', map: 'prelazi', bo: 2, seed: 5, izbrani: ['brodarji', 'gorjani'], igralci: [{ id: 'a' }, { id: 'b' }], ...o }), m = nova(), st = stanjePartije(m); eq(st.lanes.length, 3); ok(st.sides.every((s) => !s.faction)); eq(m.izbrani[0], 'brodarji');
    let r = niz(m, 1); ok(!r.konec); eq(r.zmage.join(), '0,1'); r = niz(nova({ n: 2, zmage: r.zmage, izidi: r.izidi }), 0); ok(!r.konec); const m3 = nova({ n: 3, zmage: r.zmage, izidi: r.izidi }); r = niz(m3, 0); ok(r.konec); eq(r.zmagovalec, 0); ok(obrat(m3, r, 0)); ok(!obrat(m3, r, 1));
    r = niz(m, 0); r = niz(nova({ n: 2, zmage: r.zmage, izidi: r.izidi }), 0); ok(r.konec); ok(!obrat(m, r, 0), 'brez izgubljene prve');
    r = niz(nova({ bo: 1 }), -1); ok(r.konec); eq(r.zmagovalec, -1); ok(!niz(m, -1).konec); ok(niz(nova({ n: NAJVEC_IGER }), -1).konec, 'niz ni neskončen');
  });
  test('lane-wars dvoboj: poročilo in enkratna oddaja', () => {
    const st = createState(); st.over = true; st.winner = 0; st.sides[0].stats.kills = 7; let r = reportDuel(pogled(st), { zmaga: true, obrat: true });
    eq(r.xp, 80); eq(r.game.players, 2); ok(r.game.won); eq(r.ach.join(), 'dvoboj-zmaga,obrat'); ok(r.events.some((e) => e[0] === 'lane-wars:dvoboj-zmaga')); r = reportDuel(st, { zmaga: false, obrat: false }); eq(r.xp, 20); eq(r.ach.length, 0); eq(r.events.map((e) => e[0]).join(), 'lane-wars:kills');
    const m = new Map(), store = { load: (k, d) => m.get(k) ?? d, save: (k, v) => m.set(k, v) }; ok(prvic(store, 'u', 'a')); ok(!prvic(store, 'u', 'a')); ok(prvic(store, 'v', 'a')); for (let i = 0; i < 80; i++) prvic(store, 'u', 'p' + i); ok(m.get('lane-wars:oddani:u').length <= 60);
  });
  const posnemi = (pogoji, tipa = ['zbiralec', 'napadalec']) => { const s = snemaj(pogoji), st = stanjeIz({ drevo: [], ...pogoji }), [a, b] = tipa.map((t, i) => createAi(i, t, 'tezko', 5 + i)); while (!st.over) { const c = [...a.think(st), ...b.think(st)]; s.ukazi(st.t + 1, c); step(st, c); } return [s.koncaj(st), st]; };
  test('lane-wars posnetki: vsaka vrsta partije se po kodiranju in dekodiranju konča z istim hashom', () => {
    const drevo = ocisti(Object.keys(VOZLISCA), 20), osnova = { f: ['gorjani', null], seed: 77, imena: ['Špela 🦊', 'Žan'] }; ok(drevo.length > 2);
    for (const x of [{ vrsta: 'ai', map: 'ena', drevo }, { vrsta: 'dvoboj', map: 'prelazi', stran: 1 }, { vrsta: 'dnevni', dan: '2026-12-28', map: 'ena' }, { vrsta: 'bitka', bitka: '2-3', lahko: true, drevo, map: 'ena' }, { vrsta: 'bitka', bitka: MISSIONS.find((m) => !m.foe.persona).id, map: 'ena' }]) {
      const [p, st] = posnemi({ ...osnova, ...x }); ok(p, x.vrsta); const koda = kodiraj(p), r = odpriKodo(koda); ok(!r.napaka, r.napaka); eq(r.p.hash, hashState(st)); eq(r.p.imena[0], 'Špela 🦊'); eq(kodiraj(r.p), koda); ok(povezava(koda, 'https://primer.test/a/b/?x=1#y').length < NAJDALJSA_POVEZAVA); eq(izBesedila(povezava(koda, 'https://primer.test/a/?x=1')), koda); eq(izBesedila(' ' + koda + ' '), koda);
      ok(r.skoki.every((s) => s.t > 0 && s.t <= p.cas)); const b = bralnik(r.p), pol = b.na(p.cas >> 1); eq(pol.t, p.cas >> 1); while (!pol.over) b.korak(pol); eq(hashState(pol), p.hash, 'premik po času');
    }
  });
  test('lane-wars posnetki: posnetek dvoboja iz dnevnika odjemalca, tudi po osvežitvi', () => {
    const net = omrezje(), g = partija(net); net.teci(20000, g.tick); const s = g.P.bor.s; ok(s.client.log.length > 0); s.surrender(); net.teci(1000, g.tick); ok(s.st.over);
    const kode = IDS.map((id) => { const q = g.P[id].s, p = sestavi({ vrsta: 'dvoboj', map: 'ena', f: [null, null], seed: 1, imena: ['a', 'b'] }, q.client.log, q.st); return p && kodiraj(p); });
    ok(kode[0]); eq(kode[0], kode[1]); eq(odigraj(dekodiraj(kode[0]).p).st.reason, 'predaja');
  });
  test('lane-wars posnetki: tuja koda se zavrne, preden se karkoli zažene', () => {
    const [p] = posnemi({ vrsta: 'dvoboj', map: 'ena', f: [null, null], seed: 3, imena: ['a', 'b'] }), koda = kodiraj(p), slaba = (q) => { const r = odpriKodo(kodiraj({ ...p, ...q })); ok(r.napaka, JSON.stringify(q).slice(0, 80)); return r.napaka; };
    for (const k of ['', 'abc', koda.slice(0, -9), koda + '<b>', 'A'.repeat(50000), null, {}]) ok(dekodiraj(k).napaka || odpriKodo(k).napaka, String(k).slice(0, 20));
    for (const q of [{ map: 'toString' }, { map: 'nic' }, { f: ['constructor', null] }, { seed: 0 }, { seed: 1.5 }, { imena: ['x'.repeat(30), 'b'] }, { imena: [{}, 'b'] }, { stran: 2 }, { cas: 1e9 }, { cas: p.cas - 1 }, { hash: 'zzz' }, { hash: '0' }, { w: 5 }, { vrsta: 'bitka', bitka: '9-9' }, { vrsta: 'dnevni', dan: 'danes' }, { drevo: ['nic'] }, { vrsta: 'x' }, { c: [[1, { t: 'train', u: 'nic', side: 0 }]] }, { c: [[p.cas + 5, { t: 'mine', side: 0 }]] }, { c: [[1, { t: 'special', lane: 2, side: 0 }]] }, { c: Array.from({ length: 6001 }, () => [1, { t: 'mine', side: 0 }]) }]) slaba(q);
    ok(slaba({ v: VERZIJA + 1 }).includes('različice')); eq(sestavi({ vrsta: 'ai', map: 'ena', seed: 3 }, [], odigraj(p).st), null, 'partija, ki se ne ponovi, nima posnetka');
    let s = 9; const bajti = atob(koda.replace(/-/g, '+').replace(/_/g, '/')); for (let i = 0; i < 300; i++) { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; const j = s % bajti.length, k = btoa(bajti.slice(0, j) + String.fromCharCode((s >>> 9) & 255) + bajti.slice(j + 1)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''), r = dekodiraj(k); ok(r.napaka || r.p, 'nikoli ne vrže'); if (i < 25) ok(odpriKodo(k)); }
  });
  test('lane-wars posnetki: na napravi ostane zadnjih 10', () => {
    const m = new Map(), store = { load: (k, d) => m.get(k) ?? d, save: (k, v) => m.set(k, v) }, z = createPosnetki('u', store), [p] = posnemi({ vrsta: 'ai', map: 'ena', f: [null, null], seed: 4, imena: ['a', 'b'] });
    for (let i = 0; i < 13; i++) z.dodaj({ ...p, imena: ['a' + i, 'b'] }, 100 + i); eq(z.get().length, HRANI); eq(dekodiraj(z.get()[0].k).p.imena[0], 'a12'); z.dodaj({ ...p, imena: ['a12', 'b'] }, 999); eq(z.get()[0].at, 112, 'ista partija samo enkrat'); eq(createPosnetki('drug', store).get().length, 0); m.set('lane-wars:posnetki:u', 'smeti'); eq(z.get().length, 0);
  });
  test('lane-wars liga: točke, prvih 10 dvobojev in dve napravi', () => {
    eq([{ zmaga: true }, { zmaga: true, predaja: true }, { zmaga: false }, { neodloceno: true }, { zmaga: false, predaja: true }].map(tockeZa).join(), '3,3,1,1,0');
    const m = new Map(), store = { load: (k, d) => m.get(k) ?? d, save: (k, v) => m.set(k, v) }, z = createLiga('u', store), T = '2026-W53'; eq(z.dodaj(T, 'a', 3, 100).length, 1); eq(z.dodaj(T, 'a', 3, 200), null, 'po osvežitvi enkrat');
    for (let i = 0; i < 12; i++) z.dodaj(T, 'd' + i, 1, 200 + i); eq(z.get(T).length, NAJVEC); eq(sestevek(z.get(T)), 3 + 9); eq(z.dodaj(T, 'pozno', 3, 999), null); eq(z.get('2027-W01').length, 0); eq(createLiga('v', store).get(T).length, 0);
    const a = [['x', 10, 3], ['y', 30, 1]], b = [['y', 30, 1], ['z', 20, 0]]; eq(zdruziTedna(a, b).map((x) => x[0]).join(), 'x,z,y'); eq(JSON.stringify(zdruziTedna(a, b)), JSON.stringify(zdruziTedna(b, a)));
    for (const v of [null, 'x', [], [['a', 5, 100]], [[1, 5, 3]], [['a', -1, 3]], [['a'.repeat(40), 5, 3]]]) eq(preveriTeden(v), undefined); eq(preveriTeden([['a', 5, 3], ['a', 6, 3]]).length, 1);
    const bag = mergeBags(CLOUD_RULES, { ['liga:' + T]: a }, { ['liga:' + T]: b }); eq(sestevek((bag.bag || bag)['liga:' + T]), 4);
  });
  test('lane-wars dvoboj: povezava stoji — napis po 1 s, konec brez zmagovalca šele po 30 s, sicer se nadaljuje', () => {
    const net = omrezje(), g = partija(net, {}, { ai: false }), [a, b] = IDS.map((id) => g.P[id].s); net.teci(3000, g.tick); ok(!b.waiting); net.cut.add('bor'); net.teci(1500, g.tick); ok(b.waiting && !b.stuck); net.teci(STALL, g.tick); ok(a.waiting, 'tudi host počaka'); const t = a.st.t; net.teci(3000, g.tick); eq(a.st.t, t);
    net.cut.clear(); net.teci(4000, g.tick); ok(!a.waiting && !b.waiting && a.st.t > t); b.stop(); eq(g.P.bor.ustavljen, 1); net.teci(300, g.tick); eq(g.P.ana.ustavljen, 0, 'gost sam ne more razveljaviti partije');
    const n2 = omrezje(), h = partija(n2, {}, { ai: false }); n2.teci(2000, h.tick); n2.cut.add('bor'); n2.teci(GIVE_UP + STALL + 2000, h.tick); ok(h.P.ana.s.stuck && h.P.bor.s.stuck); h.P.ana.s.stop(); eq(h.P.ana.ustavljen, 1); eq(h.P.ana.konec, 0);
  });
}
