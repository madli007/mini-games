/* =====================================================================
   Testi kampanje Arkane (prompts/74-arkana-kampanja.md): pravila pokrajin v motorju (aure, vitalnost,
   sprožilci), validator pravil, omejitve deckov, odklepanje zemljevida, izračun zvezdic in nagrad,
   osebnosti bota (determinizem), katalog kampanje = SQL, offline online_only, kratka simulacija.
   Registrira jih tests/tests.js.
   ===================================================================== */
import { createGame, legalActions, applyAction, viewFor, stats } from '../games/arkana/engine/game.js';
import { checkRules } from '../games/arkana/engine/vocab.js';
import { CARD, ALL_CARDS } from '../games/arkana/cards/index.js';
import { KAMPANJA } from '../games/arkana/cards/kampanja.js';
import { PRESETS } from '../games/arkana/decks/presets.js';
import { chooseAction, PERSONAS, botConfig } from '../games/arkana/bot/bot.js';
import { NODES, NODE, REGIONS, isDuel } from '../games/arkana/campaign/data.js';
import * as L from '../games/arkana/campaign/logic.js';
import { cardNo } from '../games/arkana/cards/packs.js';
import { LocalBackend } from '../shared/adapters/local.js';
import { arkanaSql } from '../tools/arkana-sql.mjs';
import { scene } from './arkana.js';
import { campaignDuel, GOOD_DECKS } from './arkana-sim.js';

const preset = id => PRESETS.find(p => p.id === id).list;
const winAll = ids => Object.fromEntries(ids.map(id => [id, { wins: 1, stars: 1 }]));

/** Odigraj dvoboj do konca z boti (oba igralca), vrne končno stanje in dejanja. */
function botGame(seed, deckA, deckB, rules, opts = [{}, {}], levels = ['vesc', 'vesc']) {
  let s = createGame({ seed, players: [{ deck: deckA }, { deck: deckB }], rules });
  const actions = [];
  const rng = [{ s: 11 }, { s: 23 }];
  for (let i = 0; i < 3000 && s.winner == null; i++) {
    let p = -1;
    for (let q = 0; q < 2; q++) if (legalActions(s, q).length) { p = q; break; }
    if (p < 0) break;
    const a = chooseAction(viewFor(s, p), p, levels[p], rng[p], opts[p]);
    actions.push(a);
    s = applyAction(s, a).state;
  }
  return { s, actions };
}

export function arkanaKampanjaTests(test, { eq, ok }) {
  /* ---------------------------------------------------------------- podatki */
  test('arkana kampanja: podatki — 5 pokrajin × (4 + šef) + Slivnica (3 + šef), dialogi, decki, pravila brez napak', () => {
    eq(L.validateCampaign(), []);
    eq(REGIONS.length, 6);
    const duels = NODES.filter(n => n.kind === 'duel');
    eq(duels.length, 29);
    for (const R of REGIONS) {
      const d = duels.filter(n => n.region === R.id);
      eq(d.map(n => n.order), R.id === 'slivnica' ? [1, 2, 3, 4] : [1, 2, 3, 4, 5], R.id);
      eq(d.filter(n => n.boss).length, 1, 'en šef ' + R.id);
      ok(NODES.some(n => n.region === R.id && n.kind === 'chest'), 'skrinja ' + R.id);
    }
    ok(NODES.filter(n => n.kind === 'izziv').length >= 3 && NODES.filter(n => n.kind === 'merchant').length >= 2, 'stranska vozlišča');
    for (const n of duels) ok(PERSONAS[n.persona], `${n.id}: osebnost ${n.persona}`);
    ok(new Set(duels.map(n => n.persona)).size >= 5, 'vseh 5 osebnosti');
    for (const n of duels.filter(n => n.boss)) {
      ok(n.rules && (n.rules.field || n.rules.vitBy), `${n.id}: pravilo pokrajine`);
      ok(n.ruleText, `${n.id}: besedilo pravila`);
      const ex = n.reward.cards.filter(id => CARD[id]?.set === 'kampanja');
      ok(ex.length >= 1 && ex.length <= 2, `${n.id}: 1–2 ekskluzivni karti`);
    }
  });
  test('arkana kampanja: ekskluzivne karte — 8, vsaka nagrada natanko enega vozlišča, ne v paketkih', () => {
    eq(KAMPANJA.length, 8);
    for (const c of KAMPANJA) {
      eq(c.set, 'kampanja');
      eq(L.rewardCards().filter(r => r.card === c.id).length, 1, c.id);
      ok(/^K\d\/8$/.test(cardNo(c.id)), cardNo(c.id));
    }
    for (const n of NODES.filter(isDuel)) for (const id of n.reward.cards) ok(CARD[id], id);
    ok(ALL_CARDS.length === 90 + 80 + 8);
    const mk = L.merchantPool(NODE['slivnica-trgovec']);
    ok(mk.length >= 5 && mk.every(id => CARD[id].set === 'mrak'), 'trgovec Slivnice prodaja 2. komplet');
  });

  /* ---------------------------------------------------------------- pravila v motorju */
  test('arkana kampanja: aura pokrajine (+OBR za element) velja za obe strani, ne za obrnjena bitja', () => {
    const rules = { field: { auras: [{ filter: { element: 'Zemlja' }, def: 300 }] } };
    const { s, u } = scene({ rules, p0: { field: ['kamniti-moz', 'ognjeni-lisjak', { id: 'jazbec-varuh', pos: 'def', down: true }] }, p1: { field: ['rudarski-skrat'] } });
    eq(stats(s, u['p0:field:0']).def, CARD['kamniti-moz'].def + 300);
    eq(stats(s, u['p0:field:1']).def, CARD['ognjeni-lisjak'].def, 'Ogenj brez bonusa');
    eq(stats(s, u['p1:field:0']).def, CARD['rudarski-skrat'].def + 300, 'velja tudi za bota');
    eq(stats(s, u['p0:field:2']).def, CARD['jazbec-varuh'].def, 'obrnjeno brez aure');
    const own = { field: { auras: [{ p: 1, filter: { element: 'Zemlja' }, atk: 500 }] } };
    const b = scene({ rules: own, p0: { field: ['kamniti-moz'] }, p1: { field: ['kamniti-moz'] } });
    eq(stats(b.s, b.u['p0:field:0']).atk, CARD['kamniti-moz'].atk);
    eq(stats(b.s, b.u['p1:field:0']).atk, CARD['kamniti-moz'].atk + 500);
  });
  test('arkana kampanja: različna začetna vitalnost, onTurnStart in onDestroy', () => {
    const s = createGame({ seed: 'v', players: [{ deck: preset('kresni-ogenj') }, { deck: preset('nocna-mora') }], rules: { vitBy: [4000, 6000] } });
    eq(s.players.map(p => p.vit), [4000, 6000]);
    // onTurnStart: aktivni igralec izgubi 100 na začetku vsake poteze
    const t = scene({ rules: { mulligan: false, field: { onTurnStart: [{ action: 'damage', who: 'active', amount: 100 }] } }, active: 0, turn: 3 });
    const v0 = t.s.players.map(p => p.vit);
    const st = applyAction(t.s, { type: 'end', p: 0 });
    eq(st.state.players[1].vit, v0[1] - 100, 'nasprotnik na začetku poteze −100');
    eq(st.state.players[0].vit, v0[0], 'kdor konča, ne izgubi');
    ok(st.events.some(e => e.t === 'rule' && e.kind === 'onTurnStart'), 'dogodek rule');
    // od poteze naprej (from) + vlečenje
    const d = scene({ rules: { field: { onTurnStart: [{ action: 'draw', who: 'active', amount: 1, from: 99 }] } }, active: 0, turn: 3 });
    const h = d.s.players[1].hand.length;
    eq(applyAction(d.s, { type: 'end', p: 0 }).state.players[1].hand.length, h + 1, 'brez dodatne karte pred potezo 99');
    // onDestroy: lastnik uničenega bitja izgubi 200
    const x = scene({ rules: { field: { onDestroy: [{ action: 'damage', who: 'active', amount: 200 }] } }, phase: 'boj', p0: { field: ['medved-s-sneznika'] }, p1: { field: ['ognjeni-lisjak'] } });
    const r = applyAction(x.s, { type: 'attack', p: 0, uid: x.u['p0:field:0'], target: x.u['p1:field:0'] });
    const lost = 4000 - r.state.players[1].vit;
    eq(lost, (CARD['medved-s-sneznika'].atk - CARD['ognjeni-lisjak'].atk) + 200, 'škoda boja + 200 pravila');
  });
  test('arkana kampanja: validator pravil zavrne nesmisle', () => {
    eq(checkRules(null), []);
    eq(checkRules({ auras: [{ filter: { element: 'Zemlja' }, def: 300 }], onTurnStart: [{ action: 'heal', who: 'all', amount: 100 }] }), []);
    ok(checkRules({ auras: [{ filter: { element: 'Lava' }, def: 300 }] }).length > 0, 'neznan element');
    ok(checkRules({ auras: [{ atk: 5000 }] }).length > 0, 'preveč NAP');
    ok(checkRules({ onTurnStart: [{ action: 'teleport', who: 'active', amount: 1 }] }).length > 0, 'neznano dejanje');
    ok(checkRules({ onTurnStart: [{ action: 'draw', who: 'active', amount: 5 }] }).length > 0, 'preveč vlečenja');
    ok(checkRules({ onWin: [] }).length > 0, 'neznan sprožilec');
  });

  /* ---------------------------------------------------------------- decki */
  test('arkana kampanja: decki — peskovnik ne, manjkajoče karte ne, omejitve izzivov', () => {
    const n = NODE['pohorje-1'];
    eq(L.deckProblems(n, preset('kresni-ogenj')), []);
    ok(L.deckProblems(n, preset('kresni-ogenj'), { kind: 'sand' })[0].includes('Peskovnik'));
    ok(L.deckProblems(n, preset('kresni-ogenj').slice(0, 10)).length > 0, 'premalo kart');
    ok(L.deckProblems(n, preset('kresni-ogenj'), { kind: 'own', owned: {} }).some(p => p.startsWith('Manjka')), 'ni v zbirki');
    const have = {}; for (const id of preset('kresni-ogenj')) have[id] = (have[id] | 0) + 1;
    eq(L.deckProblems(n, preset('kresni-ogenj'), { kind: 'own', owned: have }), []);
    ok(L.deckProblems(n, preset('kresni-ogenj'), { kind: 'own', owned: null }).length > 0, 'zbirka ni naložena');
    const lvl = NODE['barje-izziv'];
    ok(lvl.restrict.maxLevel === 4);
    ok(L.deckProblems(lvl, preset('kresni-ogenj')).some(p => p.includes('ravni 4')), 'bitja nad 4');
    const one = NODE['kras-izziv'];
    ok(L.deckProblems(one, GOOD_DECKS[1]).some(p => p.includes('enega elementa')), 'več elementov');
    const mono = Object.entries(CARD).filter(([, c]) => c.set === 'zora' && (c.element === 'Ogenj' || c.element == null)).flatMap(([id, c]) => Array(c.unique ? 1 : 3).fill(id)).slice(0, 40);
    eq(L.deckProblems(one, mono).filter(p => p.includes('enega elementa')), [], 'en element OK');
    eq(L.restrictTexts(lvl), ['samo bitja ravni 4 ali manj']);
  });

  /* ---------------------------------------------------------------- zemljevid */
  test('arkana kampanja: odklepanje — linearno po pokrajinah, stranska vozlišča z zvezdicami', () => {
    const P0 = {};
    eq(L.nodeState(NODE['pohorje-1'], P0), 'open');
    eq(L.nodeState(NODE['pohorje-2'], P0), 'locked');
    eq(L.nodeState(NODE['pohorje-sef'], P0), 'locked');
    eq(L.nodeState(NODE['pohorje-trgovec'], P0), 'locked');
    ok(!L.regionOpen('barje', P0));
    const P1 = winAll(['pohorje-1', 'pohorje-2', 'pohorje-3', 'pohorje-4']);
    eq(L.nodeState(NODE['pohorje-sef'], P1), 'open');
    eq(L.nodeState(NODE['pohorje-1'], P1), 'done');
    ok(!L.regionOpen('barje', P1), 'barje šele po šefu');
    P1['pohorje-sef'] = { wins: 1, stars: 1 };
    ok(L.regionOpen('barje', P1) && L.regionDone('pohorje', P1));
    eq(L.nodeState(NODE['pohorje-skrinja'], P1), 'locked', 'samo 5 ★');
    P1['pohorje-sef'].stars = 7; P1['pohorje-4'].stars = 3;
    eq(L.regionStars(P1, 'pohorje'), 5 + 2 + 1);
    eq(L.nodeState(NODE['pohorje-skrinja'], P1), 'open');
    P1['pohorje-skrinja'] = { wins: 1, stars: 0 };
    eq(L.nodeState(NODE['pohorje-skrinja'], P1), 'done');
    eq(L.nodeState(NODE['pohorje-trgovec'], { ...P1, 'pohorje-trgovec': { wins: 1, day: '2026-12-11' } }, '2026-12-12'), 'open', 'trgovec nov dan');
    eq(L.nodeState(NODE['pohorje-trgovec'], { ...P1, 'pohorje-trgovec': { wins: 1, day: '2026-12-12' } }, '2026-12-12'), 'done');
    // morin-1 zahteva triglav-sef
    const all = winAll(NODES.filter(n => n.kind === 'duel' && n.id !== 'triglav-sef').map(n => n.id));
    eq(L.nodeState(NODE['morin-1'], all), 'locked');
    eq(L.totalStars(winAll(NODES.filter(isDuel).map(n => n.id))), NODES.filter(isDuel).length);
    eq(REGIONS.reduce((a, R) => a + L.regionMaxStars(R.id), 0), 87 + NODES.filter(n => n.kind === 'izziv').length * 3);
  });

  /* ---------------------------------------------------------------- zvezdice in nagrade */
  test('arkana kampanja: zvezdice — zmaga, vitalnost, dodatni pogoj', () => {
    const n = NODE['pohorje-2'];   // vit 2000, noSpells
    const st = (vit, turn = 10, first = 0) => ({ players: [{ vit, st: { maxLv: 0 } }, { vit: 0 }], turn, first, cards: { a: { id: 'ognjeni-dih' } } });
    eq(L.starsFor(n, { won: false, state: st(4000), actions: [] }), 0);
    eq(L.starsFor(n, { won: true, state: st(1000), actions: [] }), L.STAR.win | L.STAR.extra);
    eq(L.starsFor(n, { won: true, state: st(2500), actions: [] }), 7);
    eq(L.starsFor(n, { won: true, state: st(2500), actions: [{ p: 0, type: 'cast', uid: 'a' }] }), 3, 'urok pokvari pogoj');
    eq(L.starsFor(n, { won: true, state: st(2500), actions: [{ p: 1, type: 'cast', uid: 'a' }] }), 7, 'nasprotnikov urok ne šteje');
    const t = NODE['pohorje-1'];   // turns 12
    eq(L.myTurns({ turn: 24, first: 0 }), 12);
    eq(L.myTurns({ turn: 24, first: 1 }), 12);
    eq(L.myTurns({ turn: 25, first: 0 }), 13);
    eq(L.starsFor(t, { won: true, state: st(100, 23), actions: [] }) & L.STAR.extra, L.STAR.extra);
    eq(L.starsFor(t, { won: true, state: st(100, 25), actions: [] }) & L.STAR.extra, 0);
    const own = NODE['pohorje-3'];
    eq(L.starsFor(own, { won: true, state: st(100), actions: [], deckKind: 'preset' }) & 4, 0);
    eq(L.starsFor(own, { won: true, state: st(100), actions: [], deckKind: 'own' }) & 4, 4);
    eq(L.popcount(7), 3);
    eq(L.starTexts(n), ['zmaga', 'zmaga z vsaj 2000 vitalnosti', 'zmaga brez urokov']);
  });
  test('arkana kampanja: nagrade — prva zmaga, ponovitev, nove zvezdice (kot strežnik)', () => {
    const b = NODE['pohorje-sef'];
    const r1 = L.rewardFor(b, {}, 3);
    eq(r1, { first: true, iskre: b.reward.iskre + b.starReward, packs: 2, cards: ['pohorska-krona'], newStars: 3, replay: false });
    const r2 = L.rewardFor(b, { 'pohorje-sef': { wins: 1, stars: 3 } }, 7);
    eq(r2, { first: false, iskre: b.replay + b.starReward, packs: 0, cards: [], newStars: 4, replay: true });
    const r3 = L.rewardFor(b, { 'pohorje-sef': { wins: 2, stars: 7 } }, 7, { replayLeft: 0 });
    eq(r3.iskre, 0);
    eq(L.deckHash(['b', 'a']), L.deckHash(['a', 'b']));
    ok(/^[0-9a-f]{8}$/.test(L.deckHash(preset('kresni-ogenj'))));
  });

  /* ---------------------------------------------------------------- bot */
  test('arkana kampanja: osebnosti bota — deterministične iz semena, različne odločitve', () => {
    const node = NODE['pohorje-2'];
    const g1 = botGame('oseb-1', preset('kresni-ogenj'), L.deckOf(node), L.duelRules(node), [{}, L.botOpts(node)]);
    const g2 = botGame('oseb-1', preset('kresni-ogenj'), L.deckOf(node), L.duelRules(node), [{}, L.botOpts(node)]);
    eq(g1.actions, g2.actions, 'isto seme = isti dvoboj');
    ok(g1.s.winner != null, 'dvoboj se konča');
    const seq = persona => botGame('oseb-2', preset('pohorski-skrati'), preset('pohorski-skrati'), {}, [{}, { persona }]).actions.filter(a => a.p === 1).map(a => a.type + (a.pos || '')).join(',');
    const per = ['agresiven', 'previden', 'zankar', 'kombo', 'kaoticen'].map(seq);
    ok(new Set(per).size >= 4, 'osebnosti igrajo različno');
    eq(botConfig('mojster', { reply: false }).reply, false);
    ok(botConfig('vesc', { persona: 'kaoticen' }).random > 0, 'kaotičen dela napake');
    eq(L.botOpts(NODE['kras-sef']).reply, false);
  });

  /* ---------------------------------------------------------------- strežnik */
  test('arkana kampanja: katalog kampanje = SQL, RPC-ji, RLS, brez pisanja s klienta', ctx => {
    const sql = ctx.arkanaSql.replace(/\r\n/g, '\n');
    ok(sql.includes(arkanaSql()), 'poženi node tools/arkana-sql.mjs --write');
    ok(sql.includes(`('campaign', '${JSON.stringify(L.campaignConfig()).replace(/'/g, "''")}'::jsonb)`), 'konfiguracija kampanje');
    for (const t of ['arkana_campaign', 'arkana_campaign_log']) ok(new RegExp(`alter table public\\.${t}\\s+enable row level security`).test(sql), 'RLS ' + t);
    for (const fn of ['arkana_campaign_state', 'arkana_campaign_win', 'arkana_campaign_chest', 'arkana_campaign_buy']) {
      ok(sql.includes(`create or replace function private.${fn}(`), 'private ' + fn);
      ok(new RegExp(`create or replace function public\\.${fn}\\([^)]*\\)[\\s\\S]{0,200}security invoker`).test(sql), 'ovojnica ' + fn);
    }
    for (const e of ['locked', 'unknown_node', 'bad_stars', 'already_opened', 'already_bought', 'daily_limit', 'too_fast']) ok(sql.includes(`'${e}'`), e);
    const c = L.campaignConfig();
    eq(c.replayPerDay, L.REPLAY_PER_DAY);
    eq(Object.keys(c.nodes).length, NODES.length);
    for (const id of c.duels) eq(c.nodes[id].reward, { ...NODE[id].reward, ...(NODE[id].region === 'slivnica' ? { set: 'mrak' } : {}) });
    ok(sql.split("coalesce(n #>> '{reward,set}', 'zora')").length === 3, 'paketki pokrajine (zmaga in skrinja)');
    ok(!JSON.stringify(c).includes('dialog'), 'strežnik ne potrebuje dialogov');
  });
  test('arkana kampanja: offline — RPC-ji kampanje vrnejo online_only, naloga in dosežki', async ctx => {
    const b = new LocalBackend({ userId: 'ak-test' });
    for (const fn of ['campaign_state', 'campaign_win', 'campaign_chest', 'campaign_buy']) {
      let code = null;
      try { await b.arkana(fn, {}); } catch (e) { code = e.code; }
      eq(code, 'online_only', fn);
    }
    const g = ctx.games.find(x => x.id === 'arkana');
    ok(g.quests.some(q => q.event === 'arkana:boss'), 'naloga šef');
    const { gameAch } = await import('../shared/achievements.js');
    const keys = gameAch('arkana').map(a => a.key);
    for (const k of ['poglavje-1', 'poglavje-2', 'poglavje-3', 'poglavje-4', 'poglavje-5', 'vse-zvezdice', 'finale']) ok(keys.includes(k), k);
  });

  /* ---------------------------------------------------------------- simulacija */
  test('arkana kampanja: kratka simulacija — prvi nasprotnik lažji od Morane', () => {
    const run = (id, deck, n) => { let w = 0; for (let i = 0; i < n; i++) if (campaignDuel(NODE[id], deck, `t-${id}-${i}`).won) w++; return w; };
    const easy = run('pohorje-1', preset('kresni-ogenj'), 6);
    const hard = run('morin-sef', preset('kresni-ogenj'), 6);
    ok(easy >= 4, `pohorje-1: ${easy}/6`);
    ok(hard <= easy, `morana ${hard}/6 ≤ ${easy}/6`);
    ok(GOOD_DECKS[5].length >= 30);
    return `pohorje-1 ${easy}/6, Morana ${hard}/6`;
  });
}
