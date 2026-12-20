/* =====================================================================
   Arkana — uglasitev prednastavljenih deckov s simulacijo (bot proti botu).
   node tests/arkana-sim.js [--n 200] [--level vesc] [--quiet]
   Vsak par deckov odigra n dvobojev (polovico začne prvi deck) → matrika zmag.
   Test pade (exit 1), če kateri par pade izven 35–65 %.
   node tests/arkana-sim.js --campaign [--n 36] — kampanja (prompt 74): za vsako vozlišče igralec-bot (Mojster)
   s prednastavljenimi decki (vseh 6 izmenično) in z »dobrim« deckom poglavja (GOOD_DECKS) → delež zmag.
   Test pade, če 1. poglavje ni 70–90 % s prednastavljenim ali finale ni < 30 % s prednastavljenim in 45–70 % z dobrim.
   Uvoz runSim() uporablja tudi tests/arkana.js (kratka različica v run-node).
   ===================================================================== */
import { createGame, legalActions, applyAction, viewFor } from '../games/arkana/engine/game.js';
import { chooseAction } from '../games/arkana/bot/bot.js';
import { PRESETS, STARTER_PRESETS } from '../games/arkana/decks/presets.js';
import { rngFrom } from '../games/arkana/engine/rng.js';
import { NODES, REGIONS, isDuel } from '../games/arkana/campaign/data.js';
import { deckOf, duelRules, botOpts } from '../games/arkana/campaign/logic.js';

/** En dvoboj bot proti botu. Vrne { winner, turns, first, actions, vit }. bots[i] = { persona, random } (kampanja). */
export function duel(deckA, deckB, seed, levels = ['vesc', 'vesc'], { rules = {}, bots = [{}, {}] } = {}) {
  let s = createGame({ seed, players: [{ deck: deckA, name: 'A' }, { deck: deckB, name: 'B' }], rules });
  const rngs = [rngFrom(seed + ':bot0'), rngFrom(seed + ':bot1')];
  let n = 0;
  while (s.winner == null && n < 4000) {
    let p = -1;
    for (let q = 0; q < s.players.length; q++) if (legalActions(s, q).length) { p = q; break; }
    if (p < 0) throw new Error('dvoboj obstal: ' + s.phase);
    const a = chooseAction(viewFor(s, p), p, levels[p], rngs[p], bots[p] || {});
    s = applyAction(s, a).state;
    n++;
  }
  return { winner: s.winner, turns: s.turn, first: s.first, actions: n, vit: s.players.map(x => x.vit) };
}

/* ------------------------------------------------------------ kampanja */
const X = o => Object.entries(o).flatMap(([id, n]) => Array(n).fill(id));
/**
 * »Dober« deck igralca po poglavjih: iz kart, ki so do tistega poglavja dosegljive (vse karte kompleta Zora iz paketkov
 * in trgovcev + ekskluzivne karte že premaganih šefov). Sestavljen ročno, uglašen s to simulacijo.
 */
export const GOOD_DECKS = {
  1: X({ 'soncni-sokol': 2, 'svetlobna-vila': 2, 'beli-konj': 3, 'vitez-svetle-sulice': 3, 'bela-zena': 2, 'danica': 2, 'orel-s-triglava': 3, 'medved-s-sneznika': 3, 'rojenice': 1, 'zarja': 1, 'zlatorog': 1, 'triglavska-roza': 1, 'zlatorogov-rog': 2, 'scit-svetlobe': 2, 'zrcalo-resnice': 2 }),
  // od 3. poglavja: ekskluzivne karte šefov 1–2 (Barjanski zmaj, Kolišče)
  3: X({ 'soncni-sokol': 2, 'beli-konj': 3, 'vitez-svetle-sulice': 3, 'bela-zena': 2, 'danica': 2, 'volkodlak': 3, 'orel-s-triglava': 3, 'medved-s-sneznika': 3, 'barjanski-zmaj': 1, 'zlatorog': 1, 'trot': 1, 'zarja': 1, 'zlatorogov-rog': 2, 'kolisce': 1, 'scit-svetlobe': 2, 'zrcalo-resnice': 2 }),
  // 4. poglavje: + Predjamski grad
  4: X({ 'soncni-sokol': 2, 'beli-konj': 3, 'vitez-svetle-sulice': 3, 'bela-zena': 2, 'danica': 1, 'volkodlak': 3, 'orel-s-triglava': 3, 'medved-s-sneznika': 3, 'barjanski-zmaj': 1, 'zlatorog': 1, 'trot': 1, 'zarja': 1, 'predjamski-grad': 1, 'zlatorogov-rog': 2, 'kolisce': 1, 'scit-svetlobe': 2, 'zrcalo-resnice': 2 }),
  // finale: senčni deck izkoristi pravilo »Večna zima« (+300 NAP bitjem Sence)
  5: X({ 'nocni-skrat': 3, 'crni-macek': 3, 'mora': 2, 'volkodlak': 3, 'grobni-duh': 2, 'pesoglavec': 2, 'hudi-duh-ursljegore': 2, 'trot': 1, 'vitez-svetle-sulice': 3, 'klic-iz-pozabe': 2, 'zlatorogov-rog': 2, 'senca-zanka': 2, 'zrcalo-resnice': 2, 'verige': 1 }),
};
GOOD_DECKS[2] = GOOD_DECKS[1];
// 6. pokrajina: + Morana, Ledeni dih in karte 2. kompleta
GOOD_DECKS[6] = X({ 'nocni-skrat': 2, 'crni-macek': 3, 'mora': 2, 'volkodlak': 3, 'grobni-duh': 2, 'pesoglavec': 2, 'hudi-duh-ursljegore': 1, 'morana': 1, 'mrak': 1, 'vitez-svetle-sulice': 3, 'torklja': 2, 'klic-iz-pozabe': 2, 'zlatorogov-rog': 2, 'senca-zanka': 2, 'zrcalo-resnice': 2, 'ledeni-dih': 1 });

/** Dvoboj vozlišča kampanje: igralec (0) z deckom proti nasprotniku vozlišča. */
export function campaignDuel(node, deck, seed, { player = 'mojster' } = {}) {
  const swap = Math.abs([...seed].reduce((a, c) => a * 31 + c.charCodeAt(0) | 0, 7)) % 2 === 1;
  const r = duel(deck, deckOf(node), seed, [player, node.level], { rules: { ...duelRules(node), first: swap ? 1 : 0 }, bots: [{}, botOpts(node)] });
  return { won: r.winner === 0, turns: r.turns, vit: r.vit[0] };
}

/** Delež zmag za vsako vozlišče: s prednastavljenimi decki (izmenično) in z dobrim deckom poglavja. */
export function runCampaignSim({ n = 36, nodes = NODES.filter(isDuel), onNode } = {}) {
  const rows = [];
  for (const node of nodes) {
    const ch = REGIONS.find(r => r.id === node.region).n;
    let wp = 0, wg = 0;
    for (let g = 0; g < n; g++) {
      if (campaignDuel(node, STARTER_PRESETS[g % STARTER_PRESETS.length].list, `camp:${node.id}:p:${g}`).won) wp++;
      if (campaignDuel(node, GOOD_DECKS[ch], `camp:${node.id}:g:${g}`).won) wg++;
    }
    const row = { id: node.id, ch, name: node.name, boss: !!node.boss, kind: node.kind, preset: wp / n, good: wg / n };
    rows.push(row);
    if (onNode) onNode(row);
  }
  return rows;
}

/** Cilji težavnosti kampanje (prompt 74). */
export function checkCampaign(rows) {
  const bad = [];
  const avg = (f, k) => { const r = rows.filter(f); return r.reduce((a, x) => a + x[k], 0) / (r.length || 1); };
  const c1 = avg(r => r.ch === 1 && r.kind === 'duel', 'preset');
  if (c1 < 0.7 || c1 > 0.9) bad.push(`1. poglavje s prednastavljenim ${Math.round(c1 * 100)} % (cilj 70–90 %)`);
  const fin = rows.find(r => r.id === 'morin-sef');
  if (fin && fin.preset >= 0.3) bad.push(`finale s prednastavljenim ${Math.round(fin.preset * 100)} % (cilj < 30 %)`);
  if (fin && (fin.good < 0.45 || fin.good > 0.7)) bad.push(`finale z dobrim deckom ${Math.round(fin.good * 100)} % (cilj 45–70 %)`);
  return bad;
}

export function formatCampaign(rows) {
  const pc = v => Math.round(v * 100) + ' %';
  return rows.map(r => `${String(r.ch)} ${(r.boss ? '★ ' : r.kind === 'izziv' ? '◆ ' : '  ') + r.name.padEnd(28)} preset ${pc(r.preset).padStart(5)}   dober ${pc(r.good).padStart(5)}`).join('\n');
}

/** Matrika zmag: m[i][j] = delež zmag decka i proti j. */
export function runSim({ n = 200, level = 'vesc', decks = PRESETS, onPair } = {}) {
  const k = decks.length;
  const m = Array.from({ length: k }, () => Array(k).fill(null));
  let firstWins = 0, games = 0, turns = 0;
  for (let i = 0; i < k; i++) {
    for (let j = i + 1; j < k; j++) {
      let wi = 0;
      for (let g = 0; g < n; g++) {
        const swap = g % 2 === 1;   // izmenično začne vsak
        const A = swap ? decks[j] : decks[i], B = swap ? decks[i] : decks[j];
        const r = duel(A.list, B.list, `sim:${A.id}:${B.id}:${g}`, [level, level]);
        const winI = swap ? r.winner === 1 : r.winner === 0;
        if (winI) wi++;
        if (r.winner === 0) firstWins++;
        games++;
        turns += r.turns;
      }
      m[i][j] = wi / n;
      m[j][i] = 1 - wi / n;
      if (onPair) onPair(decks[i], decks[j], wi / n);
    }
  }
  return { m, first: firstWins / games, turnsPerPlayer: turns / games / 2, games };
}

export function formatMatrix(res, decks = PRESETS) {
  const pad = (s, w) => String(s).padEnd(w);
  const rows = [pad('', 22) + decks.map(d => pad(d.name.slice(0, 10), 11)).join('')];
  for (let i = 0; i < decks.length; i++) {
    rows.push(pad(d0(decks[i]), 22) + res.m[i].map(v => pad(v == null ? '—' : Math.round(v * 100) + ' %', 11)).join(''));
  }
  rows.push(`prvi igralec: ${(res.first * 100).toFixed(1)} %, povprečno ${res.turnsPerPlayer.toFixed(1)} potez na igralca, ${res.games} dvobojev`);
  return rows.join('\n');
  function d0(d) { return d.name; }
}

const isMain = typeof process !== 'undefined' && process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, '/').split('/').pop());
if (isMain && process.argv.includes('--campaign')) {
  const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
  const only = arg('only', '');
  const t0 = Date.now();
  const rows = runCampaignSim({ n: +arg('n', 36), nodes: NODES.filter(isDuel).filter(x => !only || x.id.startsWith(only)), onNode: r => { if (!process.argv.includes('--quiet')) console.log(formatCampaign([r])); } });
  console.log(`(${((Date.now() - t0) / 1000).toFixed(1)} s)`);
  const bad = only ? [] : checkCampaign(rows);
  for (const b of bad) console.log('✘ ' + b);
  process.exit(bad.length ? 1 : 0);
} else if (isMain) {
  const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
  const n = +arg('n', 200), level = arg('level', 'vesc');
  const t0 = Date.now();
  const res = runSim({ n, level, onPair: (a, b, w) => { if (!process.argv.includes('--quiet')) console.log(`${a.name} : ${b.name} = ${Math.round(w * 100)} %`); } });
  console.log('\n' + formatMatrix(res));
  console.log(`(${((Date.now() - t0) / 1000).toFixed(1)} s)`);
  let bad = 0;
  for (let i = 0; i < res.m.length; i++) for (let j = i + 1; j < res.m.length; j++) if (res.m[i][j] < 0.35 || res.m[i][j] > 0.65) { bad++; console.log(`✘ ${PRESETS[i].name} : ${PRESETS[j].name} = ${Math.round(res.m[i][j] * 100)} % (izven 35–65 %)`); }
  process.exit(bad ? 1 : 0);
}
