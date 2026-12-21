/* =====================================================================
   ARKANA — ovojnica igre: meni, trening, decki, statistika, pravila, rezultati.
   Pravila in motor: engine/game.js · bot: bot/bot.js · zaslon dvoboja: ui/board.js
   Napredek online (cloud.js → game_saves), lokalno le nastavitve in tekoči dvoboj.
   Zbirka (iskre, paketki, album, prah) samo online: collection.js + supabase/games/arkana.sql.
   Kampanja (zemljevid, nasprotniki, zvezdice) samo online: ui/campaign.js, campaign/*, RPC arkana_campaign_*.
   ===================================================================== */
import { hub, ui } from '../../shared/hub.js';
import * as S from '../../shared/storage.js';
import { fxDialog, fxLabel } from './ui/fx-settings.js';
import { gameAch } from '../../shared/achievements.js';
import { ALL_CARDS, CARD } from './cards/index.js';
import { PRESETS, STARTER_PRESETS, presetById } from './decks/presets.js';
import { deckCardHTML, deckGridHTML, deckRowHTML } from './ui/deckcard.js';
import { checkDeck, applyAction, createGame } from './engine/game.js';
import { LEVELS } from './bot/bot.js';
import { cardHTML, ensureSprite, esc, elIcon, textOf } from './ui/card.js';
import { ART_IMAGES } from './art/img/index.js';
import { typeLine, RARITY_NAME } from './engine/describe.js';
import { DuelView, tableURL } from './ui/board.js';
import { BOT_IMAGES } from './art/boti/img/index.js';
import { BOT_NAME } from './art/dvoboj.js';
import { openDeckbuilder, deckWarnings } from './ui/deckbuilder.js';
import { tutorialState, tutorialSteps, tutorialBot } from './ui/tutorial.js';
import { keys, startCloud, MAX_DECKS, STAT_KEYS, encodeDeck } from './cloud.js';
import * as SND from './sound.js';
import { col, applyState, loadCollection, owned, progress, unopenedAll, errText } from './collection.js';
import { shopScreen } from './ui/packs.js';
import { albumScreen } from './ui/album.js';
import { tiltHTML, tiltAll } from './ui/tilt.js';
import { missingFor, STARTERS } from './cards/packs.js';
import { NODE, NODES, REGIONS, isDuel } from './campaign/data.js';
import * as CL from './campaign/logic.js';
import { initOnline, duelHome, joinRoom as joinOnline } from './ui/online.js';
import { initSealed, sealedSolo, sealedRoom } from './ui/sealed.js';
import { initEvening, eveningRoom, createEvening, eveningHistory } from './ui/vecer.js';
import { initPuzzle, puzzleHome, puzzleBadge } from './ui/puzzle.js';
import { marketScreen, checkMail, unreadCount } from './ui/market.js';
import { camp, loadCampaign, applyCamp, campaignScreen, campResultHTML, campErr, portraitHTML, regionUrl, sayBubble, LEVEL_NAME as CAMP_LEVEL } from './ui/campaign.js';

const GAME = 'arkana';
/** »… deluje samo s povezavo« (gost: »… in profilom«, prompt 104). */
const SP = 'samo s povezavo' + (hub.guest ? ' in profilom' : '');
const ACH = gameAch(GAME);
const achDef = k => ACH.find(a => a.key === k) || { title: k, icon: '🃏' };
const unlocked = new Set();
const unlock = k => { if (unlocked.has(k)) return; unlocked.add(k); return hub.unlock(k, { title: achDef(k).title, icon: achDef(k).icon }); };

const LEVEL_NAME = { vajenec: 'Vajenec', vesc: 'Vešč', mojster: 'Mojster' };
const LEVEL_DESC = { vajenec: 'Uči se pravil, včasih se zmoti.', vesc: 'Preudaren nasprotnik, pozna vse karte.', mojster: 'Načrtuje celo potezo in tvoj odgovor.' };
const BOT_NAMES = BOT_NAME;
const BOT_BASE = new URL('./art/boti/img/', import.meta.url).href;
/** Portret bota v treningu (AI slika) ali emoji decka. */
function botPic(preset, icon) {
  const im = BOT_IMAGES[preset];
  if (!im || !/^[a-z0-9-]+\.webp$/.test(im.f)) return `<span style="font-size:20px">${icon}</span>`;
  return `<img class="ak-botpic" src="${BOT_BASE}${im.f}?v=${im.v}" alt="" onerror="this.outerHTML='<span style=&quot;font-size:20px&quot;>${icon}</span>'">`;
}

const app = document.getElementById('app');
let view = null;   // tekoči DuelView
let uid = 'anon';
let mailN = 0;     // neprebrano v Pošti tržnice

/* ------------------------------------------------------------ shramba */
const K = () => ({ decks: keys.decks(uid), stats: keys.stats(uid), wins: keys.wins(uid), tut: keys.tut(uid), duel: keys.duel(uid), last: keys.last(uid) });
const loadDecks = () => (S.load(K().decks, []) || []).filter(d => d && !d.gone);
const allDeckRows = () => S.load(K().decks, []) || [];
function saveDeck(d) {
  const rows = allDeckRows().filter(x => x.id !== d.id);
  rows.push({ id: d.id, name: d.name, cards: d.cards, t: Date.now(), ...(d.own ? { own: true } : {}) });
  S.save(K().decks, rows);
}
function deleteDeck(id) {
  const rows = allDeckRows().filter(x => x.id !== id);
  rows.push({ id, name: '', cards: [], t: Date.now(), gone: true });
  S.save(K().decks, rows);
}
const stats = () => ({ ...Object.fromEntries(STAT_KEYS.map(k => [k, 0])), ...(S.load(K().stats, {}) || {}) });
const settings = () => ({ fast: false, level: 'vesc', mine: 'kresni-ogenj', opp: 'random', first: 'random', holo: true, art: 'img', ...(S.load('arkana:settings', {}) || {}) });
const saveSettings = o => S.save('arkana:settings', { ...settings(), ...o });
const applyHolo = () => document.body.classList.toggle('ak-noholo', !settings().holo);
/** Ilustracije: 'img' (slike iz art/img, kjer obstajajo) ali 'svg' (klasične). Le prikaz, lokalna nastavitev. */
const HAS_ART_IMAGES = Object.keys(ART_IMAGES).length > 0;
const applyArt = () => document.body.classList.toggle('ak-svgart', settings().art === 'svg');
/** Manjkajoče karte »mojega decka« glede na zbirko ([] = popoln; offline neznano → null). */
const deckMissing = d => (d.own && col.online ? missingFor(d.cards, owned()) : d.own ? null : []);

/** Deck po ključu: 'p:<preset>' ali 'd:<id>'. */
function deckByKey(key) {
  if (!key) return null;
  if (key.startsWith('c:')) { const n = NODE[key.slice(2)]; return n && isDuel(n) && { key, name: n.name, cards: CL.deckOf(n), icon: n.boss ? '👑' : '⚔', preset: null, node: n }; }
  if (key.startsWith('d:')) { const d = loadDecks().find(x => x.id === key.slice(2)); return d && { key, name: d.name, cards: d.cards, icon: d.own ? '📗' : '🧪', own: !!d.own, preset: null }; }
  const p = presetById(key.replace(/^p:/, ''));
  return p && { key: 'p:' + p.id, name: p.name, cards: p.list, icon: p.icon, preset: p.id, element: p.element };
}

/* ------------------------------------------------------------ zasloni */
/** Iskre ✦ v glavi igre (samo online). */
function headerIskre() {
  const head = document.querySelector('.mg-header');
  if (!head) return;
  let el = head.querySelector('.ak-iskre-chip');
  if (!col.online) { el?.remove(); return; }
  if (!el) { el = document.createElement('span'); el.className = 'ak-iskre-chip'; el.title = 'Iskre ✦ — za paketke v Arkani'; head.querySelector('.mg-coin-chip')?.before(el); }
  el.textContent = `✦ ${col.st.iskre | 0}`;
}
function show(html) {
  if (view) { view.destroy(); view = null; }
  headerIskre();
  app.innerHTML = html;
  window.scrollTo(0, 0);
}

function menu() {
  if (hub.device) { duelHome(); return; }   // TV naprava (prompt 104) je le miza za dvoboje
  const st = stats();
  const saved = S.load(K().duel, null);
  const heroCards = ['zlatorog', 'zmaj-smarne-gore', 'vila-z-nanosa', 'povodni-moz', 'pesoglavec'].filter(id => CARD[id]).slice(0, 3);
  show(`<section class="ak-screen ak-menu mg-container">
    <div class="ak-hero mg-card">
      <div class="ak-hero__text">
        <h1 class="mg-title" style="margin:0">Arkana</h1>
        <p class="mg-muted" style="margin:4px 0 0">Zbirateljska igra s kartami iz slovenskih pripovedk. Prikliči bitja, nastavi zanke, daruj šibke za močne in spravi nasprotnikovo vitalnost na nič.</p>
      </div>
      <div class="ak-hero__cards">${heroCards.map((id, i) => `<div style="transform:rotate(${(i - 1) * 8}deg) translateY(${Math.abs(i - 1) * 8}px)">${cardHTML(CARD[id], { size: 'm' })}</div>`).join('')}</div>
    </div>
    ${saved ? `<div class="ak-prompt"><p>Imaš nedokončan dvoboj (poteza ${saved.turn || 1}, ${saved.camp && NODE[saved.camp] ? 'kampanja: ' + esc(NODE[saved.camp].name) : esc(LEVEL_NAME[saved.level] || '')}).</p><button class="mg-btn mg-btn--green mg-btn--small" data-go="resume">▶ Nadaljuj</button><button class="mg-btn mg-btn--danger mg-btn--small" data-go="drop">Predaj</button></div>` : ''}
    <div class="mg-grid">
      <button class="mg-btn mg-btn--pink mg-btn--big" data-go="train">⚔ Trening<small>Dvoboj proti botu</small></button>
      <button class="mg-btn mg-btn--green mg-btn--big" data-go="puzzle">🧩 Uganka dneva<small>${puzzleBadge()}</small></button>
      <button class="mg-btn mg-btn--cyan mg-btn--big" data-go="decks">🃏 Decki<small>Peskovnik in predloge</small></button>
      <button class="mg-btn mg-btn--green mg-btn--big" data-go="rules">📜 Pravila<small>${S.load(K().tut, false) ? 'Vodič ✓ · seznam kart' : 'Interaktivni vodič'}</small></button>
      <button class="mg-btn mg-btn--big" data-go="stats">📊 Statistika<small>${st.duels} dvobojev · ${st.wins} zmag</small></button>
      <button class="mg-btn mg-btn--primary mg-btn--big ${col.online ? '' : 'ak-dim'}" data-go="packs">🎴 Paketki<small>${col.online ? (unopenedAll() ? `neodprti: ${unopenedAll()}` : `${col.st.iskre | 0} ✦`) : 'Zbirka deluje ' + SP}</small></button>
      <button class="mg-btn mg-btn--big ${col.online ? '' : 'ak-dim'}" data-go="album">📖 Album<small>${col.online ? `${progress('zora').all[0] + progress('mrak').all[0]}/${progress('zora').all[1] + progress('mrak').all[1]} kart` : 'Zbirka deluje ' + SP}</small></button>
      <button class="mg-btn mg-btn--cyan mg-btn--big ${col.online ? '' : 'ak-dim'}" data-go="camp">🗺 Kampanja<small>${col.online ? (camp.loaded ? `★ ${CL.totalStars(camp.progress)}/${REGIONS.reduce((a, R) => a + CL.regionMaxStars(R.id), 0)} · Dežela arkan` : 'Dežela arkan') : 'Kampanja deluje ' + SP}</small></button>
      <button class="mg-btn mg-btn--pink mg-btn--big" data-go="online">🤝 Dvoboj s prijatelji<small>${st.online ? `${st.online} dvobojev · ${st.onlineW} zmag` : col.online ? 'Soba s kodo · paketni turnir' : 'Soba s kodo (več zavihkov)'}</small></button>
      <button class="mg-btn mg-btn--primary mg-btn--big ${col.online ? '' : 'ak-dim'}" data-go="market">🏪 Tržnica${mailN ? ` <span class="ak-mbadge">${mailN}</span>` : ''}<small>${col.online ? (mailN ? `${mailN} ${mailN === 1 ? 'novo' : mailN === 2 ? 'novi' : mailN < 5 ? 'nove' : 'novih'} v Pošti` : 'Menjava in prodaja kart') : 'Deluje ' + SP}</small></button>
    </div>
    <div class="mg-row" style="justify-content:flex-end;gap:6px;flex-wrap:wrap"><button class="mg-btn mg-btn--ghost mg-btn--small" data-go="holo" aria-pressed="${settings().holo}">${settings().holo ? '✨ Holo učinki: vklopljeni' : '✨ Holo učinki: izklopljeni'}</button>${HAS_ART_IMAGES ? `<button class="mg-btn mg-btn--ghost mg-btn--small" data-go="art" title="Slike ali klasične ilustracije kart (samo videz)">${settings().art === 'svg' ? '🖼 Ilustracije: klasične' : '🖼 Ilustracije: slike'}</button>` : ''}<button class="mg-btn mg-btn--ghost mg-btn--small" data-go="fx">🎇 Učinki: ${fxLabel()}</button><button class="mg-btn mg-btn--ghost mg-btn--small" data-go="mute">${SND.isMuted() ? '🔇 Zvok izklopljen' : '🔊 Zvok vklopljen'}</button></div>
  </section>`);
  app.querySelector('.ak-menu').addEventListener('click', async e => {
    const b = e.target.closest('[data-go]');
    if (!b) return;
    SND.unlock(); SND.play('click');
    const go = b.dataset.go;
    if (go === 'train') trainSetup();
    if (go === 'decks') decksScreen();
    if (go === 'puzzle') puzzleHome();
    if (go === 'rules') rulesScreen();
    if (go === 'stats') statsScreen();
    if (go === 'resume') resumeDuel();
    if (go === 'camp') campaignView();
    if (go === 'online') duelHome();
    if (go === 'drop') {
      if (!(await ui.confirm('Nedokončan dvoboj bo štel kot poraz s predajo.', { yes: 'Predaj', danger: true }))) return;
      const sv = S.load(K().duel, null);
      S.remove(K().duel);
      if (sv) recordResult({ won: false, level: sv.level, conceded: true, camp: sv.camp || null, preset: deckByKey(sv.mine)?.preset, turns: sv.turn || 1, st: { dmg: 0, maxLv: 0 }, vit: 0 });
      menu();
    }
    if (go === 'fx' && await fxDialog(ui)) menu();
    if (go === 'mute') { SND.setMuted(!SND.isMuted()); menu(); }
    if (go === 'holo') { saveSettings({ holo: !settings().holo }); applyHolo(); menu(); }
    if (go === 'art') { saveSettings({ art: settings().art === 'svg' ? 'img' : 'svg' }); applyArt(); menu(); }
    if (go === 'market') {
      if (!col.online) { await loadCollection(hub); if (!col.online) { ui.toast(!hub.profile ? 'Za tržnico izberi vzdevek.' : 'Menjava in tržnica delujeta ' + SP + '.', { icon: '📡' }); menu(); return; } }
      if (!col.st.starter) { await starterPicker(); return; }
      marketView();
      return;
    }
    if (go === 'packs' || go === 'album') {
      if (!col.online) { await loadCollection(hub); if (!col.online) { ui.toast(col.err?.code === 'no_profile' || !hub.profile ? 'Za zbirko izberi vzdevek.' : 'Zbirka deluje ' + SP + '.', { icon: '📡' }); menu(); return; } }
      if (!col.st.starter) { await starterPicker(); return; }
      if (go === 'packs') packsScreen(); else albumView();
    }
  });
}

/* ------------------------------------------------------------ trening: izbira */
function deckOptions() {
  const own = loadDecks().filter(d => checkDeck(d.cards).ok);
  return [...PRESETS.map(p => deckByKey('p:' + p.id)), ...own.map(d => deckByKey('d:' + d.id))];
}
function deckLabel(d) {
  const row = loadDecks().find(x => 'd:' + x.id === d.key);
  if (!row) return `${d.cards.length} kart`;
  if (!row.own) return `Peskovnik · ${d.cards.length} kart · samo trening`;
  const m = deckMissing(row);
  return `Moj deck · ${d.cards.length} kart · ${m == null ? 'zbirka ni naložena' : m.length ? `manjka ${m.reduce((a, x) => a + x.need - x.have, 0)} kart — v treningu kot peskovnik` : 'vse karte v zbirki'}`;
}
function trainSetup() {
  const set = settings();
  let mine = deckByKey(set.mine) ? set.mine : 'p:kresni-ogenj';
  if (!mine.includes(':')) mine = 'p:' + mine;
  let opp = set.opp, level = set.level, first = set.first;
  // kartice se izrišejo enkrat; ob izbiri se spremenijo samo oznake (fokus, drsenje in slike ostanejo)
  const own = deckOptions().map(d => (d.preset ? d : { ...d, desc: deckLabel(d) }));
  const oppRow = () => (opp !== 'random' && deckByKey(opp) ? deckRowHTML(deckByKey(opp)) : '<span><b>🎲 Naključen</b><small>Bot izbere enega od osmih deckov.</small></span>');
  show(`<section class="ak-screen mg-container ak-setup">
    <div class="mg-row"><button class="mg-btn mg-btn--ghost mg-btn--small" data-back>← Meni</button><h2 class="ak-h2" style="margin:0">Trening</h2></div>
    <h3 class="ak-h3">Tvoj deck</h3>${deckGridHTML(own, { attr: 'data-mine', on: mine })}
    <h3 class="ak-h3">Nasprotnikov deck</h3>
    <details class="ak-opp"><summary>${oppRow()}</summary>${deckGridHTML(PRESETS.map(p => deckByKey('p:' + p.id)), { attr: 'data-opp', on: opp, before: `<button type="button" class="ak-dcard ak-dcard--rnd" data-opp="random" aria-pressed="${opp === 'random'}"><span class="ak-dcard__body"><b>🎲 Naključen</b><small>Bot izbere enega od osmih deckov.</small></span></button>` })}</details>
    <h3 class="ak-h3">Težavnost</h3>
    <div class="ak-pick">${Object.keys(LEVELS).map(l => `<button data-level="${l}" aria-pressed="${level === l}"><b>${LEVEL_NAME[l]}</b><small>${LEVEL_DESC[l]}</small></button>`).join('')}</div>
    <h3 class="ak-h3">Kdo začne</h3>
    <div class="ak-pick">${[['random', '🎲 Žreb'], ['me', 'Jaz'], ['bot', 'Bot']].map(([k, t]) => `<button data-first="${k}" aria-pressed="${first === k}"><b>${t}</b></button>`).join('')}</div>
    <p class="mg-small mg-muted">Kdor začne, v prvi potezi ne vleče karte in ne napada.</p>
    <button class="mg-btn mg-btn--pink mg-btn--big mg-btn--block" data-start>⚔ V dvoboj</button>
  </section>`);
  app.querySelector('.ak-setup').addEventListener('click', e => {
    const t = e.target.closest('button');
    if (!t) return;
    if (t.dataset.back != null) { menu(); return; }
    if (t.dataset.mine) mine = t.dataset.mine;
    if (t.dataset.opp) opp = t.dataset.opp;
    if (t.dataset.level) level = t.dataset.level;
    if (t.dataset.first) first = t.dataset.first;
    if (t.dataset.start != null) {
      saveSettings({ mine, opp, level, first });
      const oppKey = opp === 'random' ? 'p:' + PRESETS[Math.floor(Math.random() * PRESETS.length)].id : opp;
      const firstIdx = first === 'random' ? (Math.random() < 0.5 ? 0 : 1) : first === 'me' ? 0 : 1;
      startDuel({ seed: 'ak-' + Date.now().toString(36) + '-' + Math.floor(Math.random() * 1e6).toString(36), mine, opp: oppKey, level, first: firstIdx, actions: [] });
      return;
    }
    SND.play('select');
    for (const [a, v] of Object.entries({ mine, opp, level, first })) app.querySelectorAll(`.ak-setup [data-${a}]`).forEach(b => b.setAttribute('aria-pressed', String(b.dataset[a] === v)));
    if (t.dataset.opp) {
      const box = app.querySelector('.ak-opp'), sum = box.querySelector('summary');
      sum.innerHTML = oppRow();
      box.open = false;
      sum.focus({ preventScroll: true });
      sum.scrollIntoView({ block: 'nearest' });
    }
  });
}

/* ------------------------------------------------------------ dvoboj */
function duelPlayers(cfg) {
  const A = deckByKey(cfg.mine), B = deckByKey(cfg.opp);
  if (!A || !B) return null;
  const me = hub.profile || { nickname: 'Ti' };
  const me0 = { deck: A.cards, name: me.nickname || 'Ti', who: ui.who(me, 'sm', { link: false }), eq: me.equipped };
  if (B.node) return [me0, { deck: B.cards, name: B.node.name, who: `${portraitHTML(B.node, 'is-xs')}<b>${esc(B.node.name)}</b>`, bot: B.node.level, botOpts: CL.botOpts(B.node) }];
  const botName = `${BOT_NAMES[B.preset] || 'Bot'} · ${LEVEL_NAME[cfg.level]}`;
  return [
    me0,
    { deck: B.cards, name: botName, who: `${botPic(B.preset, B.icon)}<b>${esc(botName)}</b>`, bot: cfg.level },
  ];
}

/** Pravila dvoboja (kdo začne + pravilo pokrajine v kampanji). */
const cfgRules = cfg => ({ first: cfg.first, ...(cfg.camp && NODE[cfg.camp] ? CL.duelRules(NODE[cfg.camp]) : {}) });

function startDuel(cfg, { replay = false } = {}) {
  const players = duelPlayers(cfg);
  if (!players) { ui.toast('Deck ne obstaja več.', { icon: '⚠' }); S.remove(K().duel); menu(); return; }
  show('<div data-duel></div>');
  const root = app.querySelector('[data-duel]');
  const set = settings();
  const node = cfg.camp ? NODE[cfg.camp] : null;
  let saidTribute = false;
  view = new DuelView(root, {
    ui, seed: cfg.seed, players, rules: cfgRules(cfg), arena: deckByKey(cfg.opp)?.element || deckByKey(cfg.mine)?.element || null, arenaURL: node ? regionUrl(node.region) : null, ruleText: node?.ruleText || null, actions: cfg.actions, mode: replay ? 'replay' : node ? 'kampanja' : 'trening', fast: set.fast,
    onEvents: (events, s, a) => {
      if (!node || replay || saidTribute) return;
      if (a.p === 1 && a.type === 'summon' && a.tributes?.length) { saidTribute = true; sayBubble(node, node.dialog.tribute); }
    },
    onFast: v => saveSettings({ fast: v }),
    onAction: (actions, s) => {
      if (replay) return;
      if (s.winner == null) S.save(K().duel, { ...cfg, actions, turn: s.turn, t: Date.now() });
    },
    onQuit: () => menu(),
    onEnd: res => {
      if (replay) { setTimeout(() => results(cfg, res, { replay: true }), 900); return; }
      S.remove(K().duel);
      const P = res.state.players[0];
      const myTurns = Math.ceil(res.state.turn / 2);
      const info = { won: res.won, level: cfg.level, conceded: res.state.reason === 'concede' && !res.won, preset: deckByKey(cfg.mine)?.preset, turns: myTurns, st: P.st, vit: P.vit, camp: cfg.camp || null };
      const rec = recordResult(info);
      S.save(K().last, { ...cfg, actions: res.actions });
      if (node) { campaignEnd(cfg, res, info, rec); return; }
      setTimeout(async () => { try { await Promise.race([rec, new Promise(r => setTimeout(r, 2500))]); } catch { /* */ } results(cfg, res, { info }); }, 1100);
    },
  }).start();
  window.__arkana = view;
}

function resumeDuel() {
  const sv = S.load(K().duel, null);
  if (!sv) { menu(); return; }
  // preveri, da se zapis še ujema z motorjem (sicer ga zavrzi)
  try {
    const players = duelPlayers(sv);
    if (sv.camp && !NODE[sv.camp]) throw new Error('neznano vozlišče');
    let s = createGame({ seed: sv.seed, players: players.map(p => ({ deck: p.deck, name: p.name })), rules: cfgRules(sv) });
    for (const a of sv.actions || []) s = applyAction(s, a).state;
  } catch (e) {
    console.warn('[arkana] shranjen dvoboj ni veljaven', e.message);
    S.remove(K().duel);
    ui.toast('Shranjenega dvoboja ni bilo mogoče obnoviti.', { icon: '⚠' });
    menu();
    return;
  }
  startDuel(sv);
}

/** XP za dvoboj (kampanja: več, šef največ). */
function xpFor(r) {
  const n = r.camp && NODE[r.camp];
  if (n) return 20 + (r.won ? 25 : 0) + (r.won && n.boss ? 45 : 0);
  return 15 + (r.won ? 20 : 0) + (r.won && r.level === 'mojster' ? 15 : 0);
}

/** Statistika, XP, dosežki, naloge. Kliče se enkrat na dvoboj. */
async function recordResult(r) {
  const st = stats();
  st.duels++;
  if (r.won) st.wins++; else st.losses++;
  if (r.conceded) st.concede++;
  st.turns += r.turns | 0;
  st.dmg += r.st?.dmg | 0;
  st.maxLv = Math.max(st.maxLv, r.st?.maxLv | 0);
  if (r.level && st[r.level + '_d'] != null) { st[r.level + '_d']++; if (r.won) st[r.level + '_w']++; }
  S.save(K().stats, st);
  if (r.won && r.preset) {
    const w = S.load(K().wins, {}) || {};
    w[r.preset] = (w[r.preset] | 0) + 1;
    S.save(K().wins, w);
    if (STARTER_PRESETS.every(p => w[p.id] > 0)) unlock('vsi-decki');
  }
  try {
    await hub.reportGame({ won: r.won, players: 1, score: r.won ? 1 : 0 });
    if (r.won) await hub.reportEvent('arkana:win', 1);
    if ((r.st?.maxLv | 0) >= 6) await hub.reportEvent('arkana:big', 1);
    if (r.camp && r.won) { await hub.reportEvent('arkana:camp', 1); if (NODE[r.camp]?.boss) await hub.reportEvent('arkana:boss', 1); }
    const xp = xpFor(r);
    if (!r.conceded || r.won) await hub.awardXp(xp, r.won ? 'zmaga' : 'dvoboj');
  } catch (e) { console.warn('[arkana] hub', e); }
  if (r.won && !r.conceded && col.online && r.level && !r.camp) {
    try { const g = await hub.arkana('reward', { p_kind: 'training', p_level: r.level }); applyState(g); r.iskre = g.granted | 0; r.iskreWhy = g.reason || null; }
    catch (e) { console.warn('[arkana] nagrada', e.code || e.message); }
  }
  unlock('prvi-dvoboj');
  if (r.won) unlock('prva-zmaga');
  if (r.won && r.level === 'mojster') unlock('mojster');
  if ((r.st?.maxLv | 0) >= 8) unlock('daritev-8');
  if (r.won && r.vit >= 4000) unlock('brez-ran');
}

function results(cfg, res, { info = null, replay = false } = {}) {
  const s = res.state;
  const P = s.players[0], O = s.players[1];
  const won = s.winner === 0;
  const why = { vit: won ? 'Nasprotnikova vitalnost je padla na 0.' : 'Tvoja vitalnost je padla na 0.', deck: won ? 'Nasprotniku je zmanjkalo kart v decku.' : 'Zmanjkalo ti je kart v decku.', concede: won ? 'Nasprotnik se je predal.' : 'Predal si se.', turns: 'Dvoboj je trajal predolgo — zmaga višja vitalnost.' }[s.reason] || '';
  const best = P.st.best && CARD[P.st.best];
  const xp = info ? xpFor(info) : 0;
  const bg = tableURL(won ? 'zmaga' : 'poraz');
  const opp = deckByKey(cfg.opp);
  const tiles = [['Tvoja vitalnost', P.vit], ['Nasprotnik', O.vit], ['Tvoje poteze', Math.ceil(s.turn / 2)], ['Povzročena škoda', P.st.dmg], ['Priklici', P.st.summons], ['Najvišja raven', P.st.maxLv || '—']];
  show(`<section class="ak-screen mg-container ak-results ${won ? 'is-win' : 'is-lose'}">
    <div class="ak-endhero"${bg ? ` style="background-image:linear-gradient(180deg, rgba(10,6,24,.15), rgba(10,6,24,.85)), url('${bg}')"` : ''}>
      <div class="ak-endhero__ico">${won ? '🏆' : '🌑'}</div>
      <h2 class="ak-endhero__title">${replay ? 'Ponovitev končana' : won ? 'Zmaga!' : 'Poraz'}</h2>
      <p class="ak-endhero__why">${esc(why)}${opp && !opp.node ? ` · ${esc(opp.name)} (${esc(LEVEL_NAME[cfg.level] || '')})` : ''}</p>
      ${info && !(info.conceded && !won) ? `<p class="ak-endhero__rew"><span>+${xp} XP</span>${info.iskre ? `<span>+${info.iskre} ✦</span>` : ''}</p>` : ''}
      ${info?.won && col.online && !info.iskre && info.iskreWhy ? `<p class="mg-small mg-muted">${info.iskreWhy === 'daily_limit' ? 'Današnje nagrade isker za trening so porabljene.' : 'Iskre za to zmago: prehitro po prejšnji zmagi.'}</p>` : ''}
      ${won && !replay ? '<div class="ak-endhero__spark" aria-hidden="true"></div>' : ''}
    </div>
    <div class="ak-endbody">
      <div class="ak-stats-grid">${tiles.map(([k, v], i) => `<div class="ak-stat ak-stat--pop" style="--i:${i}"><small>${k}</small><b>${v}</b></div>`).join('')}</div>
      ${best ? `<div class="ak-endbest">${tiltHTML(cardHTML(best, { size: 'm' }))}<div><small class="mg-muted">Najmočnejše bitje v dvoboju</small><h3 style="margin:2px 0 4px">${esc(best.name)}</h3><p class="mg-muted" style="margin:0">${esc(typeLine(best))} · raven ${best.level || '—'}</p></div></div>` : ''}
    </div>
    <div class="mg-row ak-endbtns" style="gap:8px;flex-wrap:wrap">
      <button class="mg-btn mg-btn--pink" data-r="again">⚔ Znova</button>
      <button class="mg-btn mg-btn--cyan" data-r="replay">⏪ Ponovi dvoboj</button>
      <button class="mg-btn mg-btn--ghost" data-r="log">📋 Kopiraj dnevnik</button>
      <button class="mg-btn mg-btn--ghost" data-r="menu">Meni</button>
    </div>
  </section>`);
  tiltAll(app);
  app.querySelector('.ak-results').addEventListener('click', async e => {
    const b = e.target.closest('[data-r]');
    if (!b) return;
    const r = b.dataset.r;
    if (r === 'menu') menu();
    if (r === 'again') startDuel({ ...cfg, seed: 'ak-' + Date.now().toString(36) + '-' + Math.floor(Math.random() * 1e6).toString(36), actions: [] });
    if (r === 'replay') startDuel({ ...cfg, actions: res.actions }, { replay: true });
    if (r === 'log') {
      const text = duelLogText(cfg, res);
      let ok = false;
      try { await navigator.clipboard.writeText(text); ok = true; } catch { /* */ }
      if (ok) ui.toast('Dnevnik dvoboja je v odložišču.', { icon: '📋' });
      else await ui.modal({ title: 'Dnevnik dvoboja', wide: true, html: `<textarea class="mg-input" rows="12" readonly style="width:100%;font-family:monospace;font-size:12px">${esc(text)}</textarea>` });
    }
  });
}

/** Berljiv dnevnik + koda za ponovitev (seme, decki, dejanja). */
export function duelLogText(cfg, res) {
  const s = res.state;
  const A = deckByKey(cfg.mine), B = deckByKey(cfg.opp);
  const lines = [`Arkana — dvoboj ${new Date().toLocaleString('sl-SI')}`, `${A?.name} proti ${B?.name} (${LEVEL_NAME[cfg.level]})`, `Zmagovalec: ${s.players[s.winner]?.name} (${s.reason}), poteza ${s.turn}`, ''];
  const name = u => CARD[s.cards[u]?.id]?.name || u;
  for (const a of res.actions) {
    const who = a.p === 0 ? 'Jaz' : 'Bot';
    const t = { summon: `prikliče ${name(a.uid)}${a.pos === 'set' ? ' (obrnjeno)' : ''}${a.tributes ? ` z daritvijo ${a.tributes.map(name).join(' + ')}` : ''}`, setCard: `nastavi ${name(a.uid)}`, cast: `odigra ${name(a.uid)}${a.target ? ' → ' + name(a.target) : ''}`, activate: `aktivira ${name(a.uid)}`, respond: `odzove se z ${name(a.uid)}`, attack: `${name(a.uid)} napade ${a.target === 'direct' ? 'neposredno' : name(a.target)}`, flip: `obrne ${name(a.uid)}`, position: `spremeni položaj ${name(a.uid)}`, battle: 'gre v boj', end: 'konča potezo', pass: 'brez odziva', discard: `odvrže ${name(a.uid)}`, mulligan: `zamenja ${a.idx.length} kart`, concede: 'se preda' }[a.type] || a.type;
    lines.push(`${who}: ${t}`);
  }
  lines.push('', 'Koda za ponovitev:', JSON.stringify({ v: 1, seed: cfg.seed, first: cfg.first, level: cfg.level, a: A?.cards, b: B?.cards, actions: res.actions }));
  return lines.join('\n');
}

/* ------------------------------------------------------------ kampanja */
/** Decki za kampanjo: predloge, moji decki (iz zbirke) in peskovnik (zavrnjen z razlogom). */
function campDecks() {
  const own = loadDecks();
  return [
    ...PRESETS.map(p => ({ ...deckByKey('p:' + p.id), kind: 'preset' })),
    ...own.filter(d => d.own).map(d => ({ ...deckByKey('d:' + d.id), kind: 'own' })),
    ...own.filter(d => !d.own).map(d => ({ ...deckByKey('d:' + d.id), kind: 'sand' })),
  ];
}
async function campaignView() {
  if (!col.online) await loadCollection(hub);
  if (!col.online) { ui.toast(!hub.profile && !hub.offline ? 'Za kampanjo izberi vzdevek.' : 'Kampanja deluje ' + SP + '.', { icon: '📡' }); menu(); return; }
  if (!camp.loaded || camp.err) {
    app.innerHTML = '<div class="mg-empty"><span class="mg-spin"></span> Odpiram zemljevid …</div>';
    await loadCampaign(hub);
    if (!camp.loaded) { ui.toast(campErr(camp.err), { icon: '⚠' }); menu(); return; }
  }
  show('<div data-camp></div>');
  campaignScreen({
    hub, ui, root: app.querySelector('[data-camp]'), onBack: () => menu(),
    decks: campDecks, owned: () => (col.online ? owned() : null), lastDeck: settings().campDeck || null,
    onChanged: () => headerIskre(),
    onDuel: (node, key) => {
      saveSettings({ campDeck: key });
      const first = Math.random() < 0.5 ? 0 : 1;
      startDuel({ camp: node.id, seed: 'akc-' + Date.now().toString(36) + '-' + Math.floor(Math.random() * 1e6).toString(36), mine: key, opp: 'c:' + node.id, level: node.level, first, actions: [] });
    },
  });
}

/** Konec dvoboja kampanje: zvezdice → strežnik (arkana_campaign_win), dosežki, zaslon z nagradami. */
async function campaignEnd(cfg, res, info, rec) {
  const node = NODE[cfg.camp];
  const mine = deckByKey(cfg.mine);
  const kind = mine?.preset ? 'preset' : 'own';
  const stars = CL.starsFor(node, { won: res.won, state: res.state, actions: res.actions, deckKind: kind });
  let granted = null, err = null;
  if (res.won && !info.conceded) {
    const P = res.state.players[0];
    const summary = { v: 1, deck: CL.deckHash(mine.cards), kind, preset: mine.preset || null, seed: cfg.seed, first: cfg.first, turns: CL.myTurns(res.state), vit: P.vit, opp: res.state.players[1].vit, reason: res.state.reason, n: res.actions.length };
    if (JSON.stringify(res.actions).length < 30000) summary.actions = res.actions;
    try {
      const r = await hub.arkana('campaign_win', { p_node: node.id, p_stars: stars, p_summary: summary });
      applyCamp(r);
      granted = r.granted;
      if (granted?.cards?.length) SND.play('craft');
    } catch (e) { err = campErr(e); console.warn('[arkana] kampanja', e.code || e.message); }
    campAch(node);
  }
  try { await Promise.race([rec, new Promise(r => setTimeout(r, 2500))]); } catch { /* */ }
  setTimeout(() => campResults(cfg, res, { info, stars, granted, err }), 700);
}
function campAch(node) {
  const P = camp.progress;
  if (CL.won(P, 'pohorje-sef')) unlock('poglavje-1');
  if (CL.won(P, 'barje-sef')) unlock('poglavje-2');
  if (CL.won(P, 'kras-sef')) unlock('poglavje-3');
  if (CL.won(P, 'triglav-sef')) unlock('poglavje-4');
  if (CL.won(P, 'morin-sef')) unlock('poglavje-5');
  if (CL.won(P, 'slivnica-sef')) unlock('poglavje-6');
  if (NODES.filter(n => n.kind === 'duel' && n.region !== 'slivnica').every(n => CL.won(P, n.id))) unlock('finale');
  if (CL.totalStars(P) >= REGIONS.reduce((a, R) => a + CL.regionMaxStars(R.id), 0)) unlock('vse-zvezdice');
}
function campResults(cfg, res, { info, stars, granted, err }) {
  const node = NODE[cfg.camp];
  const s = res.state, P = s.players[0], O = s.players[1];
  const won = s.winner === 0;
  show(`<section class="ak-screen mg-container ak-results">
    <div class="mg-card ak-campend ${won ? 'is-won' : ''}">
      <div class="mg-row" style="gap:12px;align-items:center">${portraitHTML(node, node.boss ? 'is-boss' : '')}<div style="flex:1"><h2 class="mg-title" style="margin:0">${won ? 'Zmaga!' : 'Poraz'}</h2><p class="mg-small mg-muted" style="margin:0">${esc(node.name)}${node.boss ? ' · šef pokrajine' : ''}</p></div></div>
      <div class="ak-say">${esc(won ? node.dialog.win : node.dialog.lose)}</div>
      ${campResultHTML(node, { won, stars, granted, err })}
      ${info && !(info.conceded && !won) ? `<p class="mg-small">+${xpFor(info)} XP</p>` : ''}
    </div>
    <div class="ak-stats-grid">
      <div class="ak-stat"><small>Tvoja vitalnost</small><b>${P.vit}</b></div>
      <div class="ak-stat"><small>Nasprotnik</small><b>${O.vit}</b></div>
      <div class="ak-stat"><small>Tvoje poteze</small><b>${CL.myTurns(s)}</b></div>
      <div class="ak-stat"><small>Najvišja raven</small><b>${P.st.maxLv || '—'}</b></div>
    </div>
    <div class="mg-row" style="gap:8px;flex-wrap:wrap">
      <button class="mg-btn mg-btn--cyan" data-r="map">🗺 Na zemljevid</button>
      <button class="mg-btn mg-btn--pink" data-r="again">⚔ Znova</button>
      <button class="mg-btn mg-btn--ghost" data-r="replay">⏪ Ponovi dvoboj</button>
      <button class="mg-btn mg-btn--ghost" data-r="menu">Meni</button>
    </div>
  </section>`);
  app.querySelector('.ak-results').addEventListener('click', e => {
    const b = e.target.closest('[data-r]');
    if (!b) return;
    SND.play('click');
    const r = b.dataset.r;
    if (r === 'map') campaignView();
    if (r === 'menu') menu();
    if (r === 'again') startDuel({ ...cfg, seed: 'akc-' + Date.now().toString(36) + '-' + Math.floor(Math.random() * 1e6).toString(36), first: Math.random() < 0.5 ? 0 : 1, actions: [] });
    if (r === 'replay') startDuel({ ...cfg, actions: res.actions }, { replay: true });
  });
}

/* ------------------------------------------------------------ decki */
function decksScreen() {
  const mine = loadDecks();
  show(`<section class="ak-screen mg-container ak-decks">
    <div class="mg-row"><button class="mg-btn mg-btn--ghost mg-btn--small" data-back>← Meni</button><h2 class="ak-h2" style="margin:0">Decki</h2></div>
    <p class="mg-muted">Deck ima ${30}–${40} kart, največ 3 enake (edinstvene 1). Shrani lahko do ${MAX_DECKS} deckov skupaj; shranijo se v tvoj profil.</p>
    <div class="mg-row" style="justify-content:space-between;flex-wrap:wrap;gap:6px"><h3 class="ak-h3" style="margin:0">📗 Moji decki (iz zbirke)</h3><button class="mg-btn mg-btn--green mg-btn--small" data-new="own" ${mine.length >= MAX_DECKS || !col.online ? 'disabled' : ''}>+ Nov deck iz zbirke</button></div>
    <p class="mg-small mg-muted" style="margin:0">${col.online ? 'Samo karte, ki jih imaš. Uporabni bodo za kampanjo, dvoboje s prijatelji in vse prihodnje načine.' : 'Zbirka deluje ' + SP + ' — ownership ni preverjen.'}</p>
    ${deckCards(mine.filter(d => d.own), 'Še nimaš deckov iz zbirke.')}
    <div class="mg-row" style="justify-content:space-between;flex-wrap:wrap;gap:6px"><h3 class="ak-h3" style="margin:0">🧪 Peskovnik</h3><button class="mg-btn mg-btn--ghost mg-btn--small" data-new="sand" ${mine.length >= MAX_DECKS ? 'disabled' : ''}>+ Nov peskovnik</button></div>
    <p class="mg-small mg-muted" style="margin:0">Vse karte so na voljo — samo za trening proti botu.</p>
    ${deckCards(mine.filter(d => !d.own), 'Ni peskovniških deckov.')}
    <h3 class="ak-h3">Prednastavljeni decki</h3>
    <div class="ak-pick">${PRESETS.map(p => `<div class="mg-card" style="display:flex;flex-direction:column;gap:6px;padding:10px"><b>${p.icon} ${esc(p.name)}</b><small class="mg-muted">${esc(p.desc)}</small>
      <div class="mg-row" style="gap:4px"><button class="mg-btn mg-btn--ghost mg-btn--small" data-view="${p.id}">Poglej</button><button class="mg-btn mg-btn--cyan mg-btn--small" data-copy="${p.id}" ${mine.length >= MAX_DECKS ? 'disabled' : ''}>🧪 V peskovnik</button>${col.online ? `<button class="mg-btn mg-btn--green mg-btn--small" data-copyown="${p.id}" ${mine.length >= MAX_DECKS ? 'disabled' : ''}>📗 V moje</button>` : ''}</div></div>`).join('')}</div>
  </section>`);
  function deckCards(list, empty) {
    if (!list.length) return `<p class="mg-muted mg-small">${empty}</p>`;
    return `<div class="ak-pick">${list.map(d => {
      const ok = checkDeck(d.cards).ok;
      const m = deckMissing(d);
      const miss = m && m.length ? m.reduce((a, x) => a + x.need - x.have, 0) : 0;
      return `<div class="mg-card" style="display:flex;flex-direction:column;gap:6px;padding:10px"><b>${d.own ? '📗' : '🧪'} ${esc(d.name)}</b><small class="${ok && !miss ? 'ak-ok' : 'ak-warn'}">${d.cards.length} kart · ${!ok ? 'neveljaven' : miss ? `manjka ${miss} kart iz zbirke` : 'pripravljen'}</small>
        <div class="mg-row" style="gap:4px;flex-wrap:wrap"><button class="mg-btn mg-btn--cyan mg-btn--small" data-edit="${d.id}">Uredi</button>${miss ? `<button class="mg-btn mg-btn--ghost mg-btn--small" data-miss="${d.id}">Kaj manjka</button>` : ''}<button class="mg-btn mg-btn--ghost mg-btn--small" data-exp="${d.id}">Izvozi</button><button class="mg-btn mg-btn--ghost mg-btn--small" data-dup="${d.id}" ${mine.length >= MAX_DECKS ? 'disabled' : ''}>Podvoji</button><button class="mg-btn mg-btn--danger mg-btn--small" data-del="${d.id}">✕</button></div></div>`;
    }).join('')}</div>`;
  }
  const newId = () => 'd' + Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36);
  const edit = d => {
    show('<div class="mg-container" data-db></div>');
    openDeckbuilder(app.querySelector('[data-db]'), { deck: d, ui, owned: d.own && col.online ? owned() : null, onSave: nd => saveDeck({ ...nd, own: !!d.own }), onBack: () => decksScreen() });
  };
  app.querySelector('.ak-decks').addEventListener('click', async e => {
    const b = e.target.closest('button');
    if (!b) return;
    SND.play('click');
    const ds = b.dataset;
    if (ds.back != null) menu();
    if (ds.new) edit({ id: newId(), name: ds.new === 'own' ? 'Moj deck' : 'Peskovnik', cards: [], own: ds.new === 'own' });
    if (ds.edit) edit(loadDecks().find(d => d.id === ds.edit));
    if (ds.copy) { const p = presetById(ds.copy); edit({ id: newId(), name: p.name + ' (kopija)', cards: p.list.slice() }); }
    if (ds.copyown) { const p = presetById(ds.copyown); const have = owned(); const cards = []; for (const id of p.list) if (cards.filter(x => x === id).length < (have[id] | 0)) cards.push(id); edit({ id: newId(), name: p.name + ' (moj)', cards, own: true }); }
    if (ds.miss) { const d = loadDecks().find(x => x.id === ds.miss); await ui.modal({ title: `Manjka za »${d.name}«`, html: `<p class="mg-muted">Te karte dobiš v paketkih; navadne in redke lahko izdelaš v albumu.</p>${missingFor(d.cards, owned()).map(m => `<p>${esc(CARD[m.id].name)} — v decku ${m.need}, imaš ${m.have}</p>`).join('')}` }); }
    if (ds.dup) { const d = loadDecks().find(x => x.id === ds.dup); saveDeck({ id: newId(), name: (d.name + ' (2)').slice(0, 32), cards: d.cards.slice(), own: !!d.own }); decksScreen(); }
    if (ds.del) { const d = loadDecks().find(x => x.id === ds.del); if (await ui.confirm(`Izbrišem deck »${d.name}«?`, { yes: 'Izbriši', danger: true })) { deleteDeck(ds.del); decksScreen(); } }
    if (ds.exp) {
      const d = loadDecks().find(x => x.id === ds.exp);
      const code = encodeDeck(d.name, d.cards);
      let ok = false;
      try { await navigator.clipboard.writeText(code); ok = true; } catch { /* */ }
      await ui.modal({ title: 'Koda decka', html: `<p>${ok ? 'Koda je kopirana v odložišče.' : 'Kopiraj kodo:'}</p><textarea class="mg-input" rows="4" readonly style="width:100%;font-family:monospace;font-size:12px">${esc(code)}</textarea>` });
    }
    if (ds.view) {
      const p = presetById(ds.view);
      const ids = Object.keys(p.cards);
      await ui.modal({ title: `${p.icon} ${p.name}`, wide: true, html: `<p class="mg-muted">${esc(p.desc)}</p>${deckWarnings(p.list).map(w => `<p class="ak-warn">${esc(w)}</p>`).join('')}<div class="ak-grid">${ids.map(id => `<div class="ak-cell">${p.cards[id] > 1 ? `<span class="ak-count">${p.cards[id]}</span>` : ''}${cardHTML(CARD[id], { size: 'm' })}</div>`).join('')}</div>` });
    }
  });
}

/* ------------------------------------------------------------ statistika */
function statsScreen() {
  const st = stats();
  const w = S.load(K().wins, {}) || {};
  const pct = (a, b) => (b ? Math.round((100 * a) / b) + ' %' : '—');
  show(`<section class="ak-screen mg-container ak-statscr">
    <div class="mg-row"><button class="mg-btn mg-btn--ghost mg-btn--small" data-back>← Meni</button><h2 class="ak-h2" style="margin:0">Statistika</h2></div>
    <div class="ak-stats-grid">
      <div class="ak-stat"><small>Dvoboji</small><b>${st.duels}</b></div>
      <div class="ak-stat"><small>Zmage</small><b>${st.wins} <span class="mg-small mg-muted">${pct(st.wins, st.duels)}</span></b></div>
      <div class="ak-stat"><small>Porazi</small><b>${st.losses}</b></div>
      <div class="ak-stat"><small>Predaje</small><b>${st.concede}</b></div>
      <div class="ak-stat"><small>Poteze na dvoboj</small><b>${st.duels ? (st.turns / st.duels).toFixed(1) : '—'}</b></div>
      <div class="ak-stat"><small>Skupna škoda</small><b>${st.dmg}</b></div>
      <div class="ak-stat"><small>Najvišja raven</small><b>${st.maxLv || '—'}</b></div>
    </div>
    <h3 class="ak-h3">Dvoboji s prijatelji</h3>
    <div class="ak-stats-grid">
      <div class="ak-stat"><small>Tekme</small><b>${st.online}</b></div>
      <div class="ak-stat"><small>Zmage</small><b>${st.onlineW} <span class="mg-small mg-muted">${pct(st.onlineW, st.online)}</span></b></div>
      ${(() => { const rt = S.load(`arkana:rating:${hub.userId || 'anon'}`, null); return rt ? `<div class="ak-stat"><small>Ocena (Elo)</small><b>${rt.rating}</b></div>` : ''; })()}
    </div>
    <h3 class="ak-h3">Po težavnosti</h3>
    <div class="ak-stats-grid">${Object.keys(LEVELS).map(l => `<div class="ak-stat"><small>${LEVEL_NAME[l]}</small><b>${st[l + '_w']}/${st[l + '_d']}</b><span class="mg-small mg-muted">${pct(st[l + '_w'], st[l + '_d'])}</span></div>`).join('')}</div>
    <h3 class="ak-h3">Zmage s prednastavljenimi decki</h3>
    <div class="ak-stats-grid">${PRESETS.map(p => `<div class="ak-stat"><small>${p.icon} ${esc(p.name)}</small><b>${w[p.id] | 0}</b></div>`).join('')}</div>
    <h3 class="ak-h3">Dosežki</h3>
    <div class="ak-ach">${ACH.map(a => `<div class="ak-ach__item ${unlocked.has(a.key) ? '' : 'locked'}"><span>${a.icon}</span><div><b>${esc(a.title)}</b><small class="mg-muted">${esc(a.desc)}</small></div></div>`).join('')}</div>
  </section>`);
  app.querySelector('[data-back]').onclick = () => menu();
}

/* ------------------------------------------------------------ pravila, vodič, seznam kart */
function rulesScreen() {
  show(`<section class="ak-screen mg-container ak-rules">
    <div class="mg-row"><button class="mg-btn mg-btn--ghost mg-btn--small" data-back>← Meni</button><h2 class="ak-h2" style="margin:0">Pravila</h2></div>
    <div class="ak-tut"><h3>Interaktivni vodič</h3><p>Pet kratkih korakov na pripravljenem dvoboju: priklic, zanka, napad, odziv in daritev.</p>
      <button class="mg-btn mg-btn--pink" data-tut style="margin-top:8px">▶ Začni vodič</button></div>
    <div class="mg-card mg-stack" style="gap:6px">
      <p><b>Cilj:</b> nasprotnikovo vitalnost (4000) spravi na 0. Izgubiš tudi, če moraš vleči iz praznega decka.</p>
      <p><b>Poteza:</b> Zora (vlečeš karto) → Glavna faza (priklic, uroki, zanke) → Boj (napadi) → Mrak (konec). Kdor začne, v prvi potezi ne vleče in ne napada.</p>
      <p><b>Bitja:</b> eno običajno priklicanje na potezo, v napad (odkrito) ali obrnjeno v obrambo. Bitja do ravni 4 prikličeš brez daritve. Za bitje ravni 5 ali več daruješ svoja bitja s polja, katerih ravni skupaj dosežejo njegovo raven (npr. 4 + 3 za raven 7). Šteje vsota ravni, ne število bitij: dve bitji ravni 2 (skupaj 4) ne zadoščata za bitje ravni 5.</p>
      <p><b>Boj:</b> napad proti napadu — šibkejše je uničeno, razlika gre od vitalnosti. Napad proti obrambi — če je NAP večji od OBR, je branilec uničen (brez škode, razen s <i>Prebojnostjo</i>); če je manjši, razliko izgubi napadalec. Brez bitij na polju napadeš neposredno.</p>
      <p><b>Uroki:</b> navadni delujejo enkrat, trajni ostanejo na polju, hitri se lahko nastavijo in odzovejo v nasprotnikovi potezi. <b>Zanke</b> nastaviš obrnjene; sprožijo se na nasprotnikov napad, priklic ali urok, a šele od naslednje poteze.</p>
      <p><b>Odzivi:</b> na vsako dejanje se lahko odzoveš z zanko ali hitrim urokom; zadnji odziv se razreši prvi. <i>Preklic</i> ustavi dejanje pod sabo.</p>
      <p><b>Ključne besede:</b> <i>Straža</i> (napadati moraš njo), <i>Prebojnost</i> (škoda skozi obrambo), <i>Odmev</i> (učinek ob priklicu se ponovi ob uničenju), <i>Krinka</i> (obrnjeno ne more biti tarča urokov in zank), <i>Edinstvena</i> (le ena v decku).</p>
      <p><b>Roka:</b> na koncu poteze največ 8 kart. Na začetku dvoboja lahko enkrat zamenjaš poljubne karte iz začetne roke.</p>
    </div>
    <div class="mg-row" style="justify-content:space-between"><h3 class="ak-h3" style="margin:0">Vse karte (${ALL_CARDS.length})</h3><button class="mg-btn mg-btn--ghost mg-btn--small" data-table>Tabela</button></div>
    <div class="ak-grid ak-album" data-album>${ALL_CARDS.map(c => `<div class="ak-cell" data-id="${c.id}">${cardHTML(c, { size: 'm' })}</div>`).join('')}</div>
  </section>`);
  const R = app.querySelector('.ak-rules');
  R.querySelector('[data-back]').onclick = () => menu();
  R.querySelector('[data-tut]').onclick = () => { SND.unlock(); startTutorial(); };
  R.querySelector('[data-album]').addEventListener('click', async e => {
    const c = e.target.closest('[data-id]');
    if (!c) return;
    const d = CARD[c.dataset.id];
    await ui.modal({ title: '', wide: true, onOpen: box => tiltAll(box), html: `<div class="ak-preview">${tiltHTML(cardHTML(d, { size: 'l' }))}<div class="ak-preview__side"><p class="mg-small mg-muted">${esc(typeLine(d))} · ${RARITY_NAME[d.rarity]}</p>${textOf(d).lines.map(l => `<p class="ak-kwhelp">${esc(l)}</p>`).join('')}</div></div>` });
  });
  R.querySelector('[data-table]').onclick = () => cardTable();
}

function cardTable() {
  show(`<section class="ak-screen mg-container ak-table">
    <div class="mg-row"><button class="mg-btn mg-btn--ghost mg-btn--small" data-back>← Pravila</button><h2 class="ak-h2" style="margin:0">Seznam kart</h2></div>
    <div style="overflow-x:auto"><table class="mg-table ak-cardtable"><thead><tr><th>Karta</th><th>Vrsta</th><th>Rv</th><th>NAP</th><th>OBR</th><th>Redkost</th><th>Besedilo</th></tr></thead><tbody>
    ${ALL_CARDS.map(c => { const t = textOf(c); return `<tr><td><span class="ak-chip-el ak-bg-${c.type === 'bitje' ? c.element : 'null'}">${elIcon(c.type === 'bitje' ? c.element : c.type)}</span> <b>${esc(c.name)}</b></td><td>${esc(typeLine(c))}</td><td>${c.level || ''}</td><td>${c.atk ?? ''}</td><td>${c.def ?? ''}</td><td>${RARITY_NAME[c.rarity]}</td><td class="mg-small">${esc([t.keywords.join(', '), ...t.lines].filter(Boolean).join(' '))}</td></tr>`; }).join('')}
    </tbody></table></div>
  </section>`);
  app.querySelector('[data-back]').onclick = () => rulesScreen();
}

function startTutorial() {
  show('<div data-duel></div>');
  const root = app.querySelector('[data-duel]');
  const state = tutorialState();
  const me = hub.profile || { nickname: 'Ti' };
  const tutorial = {
    state, steps: tutorialSteps(state.tut), botAction: tutorialBot,
    onDone: async () => {
      S.save(K().tut, true);
      unlock('vodic');
      await ui.modal({ title: 'Vodič opravljen! 🎉', html: '<p>Poznaš osnove: priklic, zanke, napad, odziv in daritev. Dvoboj lahko odigraš do konca proti Vajencu ali se vrneš v meni.</p>', actions: [{ label: 'Igraj naprej', value: 1, kind: 'green' }, { label: 'Meni', value: 0 }] }).then(v => { if (!v) menu(); });
    },
  };
  view = new DuelView(root, {
    ui, seed: 'arkana-vodic', mode: 'tutorial', tutorial, fast: false,
    players: [{ deck: [], name: me.nickname || 'Ti', who: ui.who(me, 'sm', { link: false }), eq: me.equipped }, { deck: [], name: 'Pohorski škrat', who: '<span style="font-size:20px">⛏️</span><b>Pohorski škrat · Vajenec</b>', bot: 'vajenec' }],
    onQuit: () => rulesScreen(),
    onEnd: res => setTimeout(async () => { await ui.modal({ title: res.won ? 'Zmaga!' : 'Konec', html: `<p>${res.won ? 'Vodič si končal z zmago.' : 'Dvoboj v vodiču je končan.'} Pravi dvoboji te čakajo v Treningu.</p>` }); menu(); }, 900),
  }).start();
  window.__arkana = view;
}

/* ------------------------------------------------------------ zbirka */
/** Dosežki in naloge po odpiranju paketkov. */
async function afterOpen(res) {
  headerIskre();
  const cards = res.opened.flatMap(p => p.cards);
  try { await hub.reportEvent('arkana:pack', res.opened.length); } catch (e) { console.warn('[arkana] hub', e); }
  unlock('prvi-paketek');
  if (cards.some(c => c.r === 'ultra')) unlock('ultra');
  if (cards.some(c => c.f === 'duh')) unlock('duh');
  checkAlbumAch();
}
function checkAlbumAch() {
  const [have, all] = progress().all;
  if (have * 2 >= all) unlock('album-50');
  if (have >= all) unlock('album-100');
  const [h2, a2] = progress('mrak').all;
  if (h2 * 2 >= a2) unlock('album-barje');
}
async function afterDismantle(n) {
  headerIskre();
  if (n > 0) try { await hub.reportEvent('arkana:dismantle', n); } catch (e) { console.warn('[arkana] hub', e); }
}
function packsScreen() {
  show('<div data-shop></div>');
  shopScreen({ hub, ui, root: app.querySelector('[data-shop]'), onBack: () => menu(), onOpened: afterOpen, onDismantled: afterDismantle });
}
function albumView() {
  show('<div data-alb></div>');
  albumScreen({
    hub, ui, root: app.querySelector('[data-alb]'), other: null, onBack: () => menu(), loadDecks, unlock,
    onChanged: (kind, r) => { headerIskre(); if (kind === 'dismantle') afterDismantle(r?.count | 0); if (kind === 'craft') checkAlbumAch(); },
  });
}
/** Tržnica in menjava (samo online). */
function marketView(tab) {
  show('<div data-mk></div>');
  marketScreen({
    hub, ui, root: app.querySelector('[data-mk]'), me: hub.userId, tab, loadDecks, unlock,
    onBack: () => menu(),
    onChanged: () => { headerIskre(); checkAlbumAch(); mailN = unreadCount(hub.userId); },
  });
}
/** Začetni paket: 1 od 6 deckov (karte v zbirko) + neodprti paketki. Samo enkrat (strežnik: already_started). */
async function starterPicker() {
  const pick = await ui.modal({
    title: 'Izberi začetni deck', wide: true,
    html: `<p>Zbirka se začne tu. Izberi enega od šestih začetnih deckov — njegove karte postanejo tvoje, zraven dobiš še <b>3 neodprte paketke</b> in ${col.st.iskre | 0} ✦. Izbire ni mogoče spremeniti.</p>
      <div class="ak-dgrid">${STARTER_PRESETS.map(p => deckCardHTML(deckByKey('p:' + p.id), { attr: 'data-pid', value: p.id, desc: `${p.desc} · ${Object.keys(STARTERS[p.id] || {}).length} različnih kart` })).join('')}</div>`,
    actions: [{ label: 'Kasneje', value: null }],
    onOpen: (box, close) => box.addEventListener('click', e => { const b = e.target.closest('[data-pid]'); if (b) close(b.dataset.pid); }),
  });
  if (!pick) { menu(); return; }
  try {
    applyState(await hub.arkana('starter', { p_deck: pick }));
    SND.play('craft');
    ui.toast('Začetni deck je v zbirki. Odpri svoje prve paketke!', { icon: '🎴' });
    checkAlbumAch();
    packsScreen();
  } catch (e) { SND.play('error'); ui.toast(errText(e), { icon: '⚠' }); menu(); }
}

/* ------------------------------------------------------------ online: dvoboj s prijatelji, paketni turnir */
/** Statistika in dosežki online dvoboja (enkrat na tekmo; nagrade ureja ui/online.js). */
function recordOnline(r) {
  if (r.invalid) return;
  const st = stats();
  st.online++;
  if (r.won) st.onlineW++;
  S.save(K().stats, st);
  unlock('prvi-online');
  if (r.won) unlock('zmaga-online');
  if (st.onlineW >= 10) unlock('10-zmag');
}
const API = {
  hub, ui, app, col, show, menu, settings, saveSettings, loadDecks, deckMissing, unlock, recordOnline, headerIskre,
  applyState: r => { applyState(r); headerIskre(); },
  reloadCollection: async () => { await loadCollection(hub); headerIskre(); },
  albumView: () => albumView(), duelHome: () => duelHome(), sealedSolo: () => sealedSolo(), sealedRoom: r => sealedRoom(r),
  eveningRoom: r => eveningRoom(r), createEvening: () => createEvening(), eveningHistory: () => eveningHistory(),
  setView: v => { view = v; window.__arkana = v; },
};
initOnline(API);
initSealed(API);
initEvening(API);
initPuzzle(API);

/* ------------------------------------------------------------ zagon */
await hub.init({ gameId: GAME });
uid = hub.userId || 'anon';
ui.header({ title: 'Arkana' });
ensureSprite();
app.innerHTML = '<div class="mg-empty"><span class="mg-spin"></span> Mešam karte …</div>';
try { await startCloud(hub, () => { if (!view && !(hub.room && !hub.room.left)) menu(); }); } catch (e) { console.warn('[arkana] cloud', e); }
try { for (const a of await hub.getAchievements()) unlocked.add(a.key); } catch { /* */ }
applyHolo();
applyArt();
await loadCollection(hub);
if (hub.roomFromUrl()) joinOnline(hub.roomFromUrl()); else menu();
if (col.online) loadCampaign(hub).then(() => { if (!view && app.querySelector('.ak-menu')) menu(); });
if (col.online && col.st.starter) checkMail({ hub, ui, unlock, me: hub.userId }).then(n => { mailN = n; if (!view && app.querySelector('.ak-menu')) menu(); });
window.addEventListener('pointerdown', () => SND.unlock(), { once: true });
