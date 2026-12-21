/* =====================================================================
   ARKANA — paketni turnir (sealed): solo (3 boti, vedno močnejši; konec ob 2 porazih) in turnir v sobi
   (2–8 igralcev, boti zapolnijo mesta, 10 min za gradnjo, vsak z vsakim / izločanje / švicarski).
   Bazen odpre strežnik (arkana_sealed_*); karte gredo v zbirko šele ob koncu turnirja.
   Samo online (brez povezave se ne ponuja).
   ===================================================================== */
import {
  SEALED, SEALED_RULES, OSNOVA, IS_OSNOVA, SOLO_BOTS, poolFromSeeds, poolCounts, checkSealedDeck, autoDeck, rewardFor,
  formatFor, roundRobin, swissPairs, knockoutFirst, knockoutNext, seatOrder, standingsOf, botDeck,
} from '../sealed/logic.js';
import { newMatch } from '../online/duel-client.js';
import { DuelView } from './board.js';
import { CARD } from '../cards/index.js';
import { cardHTML, esc } from './card.js';
import { rngFrom, rnd } from '../engine/rng.js';
import { RARITY_NAME } from '../engine/describe.js';
import { bindMatch, errMsg, recordMatch, dropRoomParam, store } from './online.js';
import { LEAVE_MS } from '../online/duel-client.js';
import * as SND from '../sound.js';
import { talker } from './vzkliki.js';
import { QUIP_BY_NAME } from '../bot/vzkliki.js';
import * as S from '../../../shared/storage.js';

const LEVEL_NAME = { vajenec: 'Vajenec', vesc: 'Vešč', mojster: 'Mojster' };
const BOTS = ['Kurent', 'Povodni mož', 'Perkmandeljc', 'Vila z Nanosa', 'Rojenica', 'Mora', 'Vedomec'];
const RAR_ORDER = { navadna: 0, redka: 1, super: 2, ultra: 3, duh: 4 };
const sortIds = (a, b) => {
  const A = CARD[a], B = CARD[b];
  return (RAR_ORDER[B.rarity] | 0) - (RAR_ORDER[A.rarity] | 0) || (A.type === B.type ? 0 : A.type === 'bitje' ? -1 : 1) || (A.level | 0) - (B.level | 0) || A.name.localeCompare(B.name, 'sl');
};
const mmss = ms => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

let A = null;
export function initSealed(api) { A = api; }

/** Rezultat turnirja na strežnik (30 s razmika med rezultati: ob too_fast počakaj). */
async function sendResult(id, won, note) {
  for (let k = 0; k < 14; k++) {
    try { return await A.hub.arkana('sealed_result', { p_id: id, p_won: won }); }
    catch (e) {
      if ((e.code || e.message) !== 'too_fast') throw e;
      note?.(`Zapisujem rezultat … (${k + 1})`);
      await new Promise(r => setTimeout(r, 5000));
    }
  }
  throw Object.assign(new Error('too_fast'), { code: 'too_fast' });
}

/* =====================================================================
   SOLO
   ===================================================================== */
export async function sealedSolo() {
  const { hub, ui, col } = A;
  if (!col.online) { ui.toast('Paketni turnir deluje samo s povezavo.', { icon: '📡' }); A.duelHome(); return; }
  A.show('<div class="mg-empty"><span class="mg-spin"></span> Nalagam turnir …</div>');
  let info;
  try { info = await hub.arkana('sealed_state'); }
  catch (e) { ui.toast(errMsg(e), { icon: '⚠' }); A.duelHome(); return; }
  if (info.run) { soloRun(info.run); return; }
  entryScreen(info);
}

function rewardsTable() {
  return `<table class="ak-table mg-small"><tr><th>Zmage</th>${[0, 1, 2, 3].map(w => `<td>${w}</td>`).join('')}</tr><tr><th>Iskre</th>${[0, 1, 2, 3].map(w => `<td>${rewardFor(w)} ✦</td>`).join('')}</tr></table>`;
}

function entryScreen(info) {
  const { hub, ui } = A;
  const can = info.left > 0;
  A.show(`<section class="ak-screen mg-container ak-sealed">
    <button class="mg-btn mg-btn--ghost mg-btn--small" data-go="back">← Dvoboj s prijatelji</button>
    <div class="mg-card mg-stack">
      <h2 class="mg-title" style="margin:0">🎁 Paketni turnir · solo</h2>
      <ol class="mg-small" style="margin:0;padding-left:18px">
        <li>Strežnik odpre <b>${SEALED.packs} svežih paketkov</b> v ločen bazen.</li>
        <li>Iz bazena in kart <b>Osnove</b> (poljubno izvodov) sestaviš deck z vsaj ${SEALED_RULES.deckMin} kartami. Vitalnost ${SEALED_RULES.vit}.</li>
        <li>Odigraš do ${SEALED.maxMatches} dvoboje proti vedno močnejšim botom (${SOLO_BOTS.map(l => LEVEL_NAME[l]).join(' → ')}); turnir se konča ob ${SEALED.maxLosses} porazih.</li>
        <li>Na koncu gredo <b>vse karte bazena v zbirko</b>, zmage prinesejo iskre:</li>
      </ol>
      ${rewardsTable()}
      <p class="mg-small mg-muted" style="margin:0">Vstopov ta teden: še ${info.left} od ${SEALED.perWeek} (solo in sobe skupaj).</p>
      <div class="mg-row" style="gap:8px;flex-wrap:wrap">
        ${info.tickets > 0 ? `<button class="mg-btn mg-btn--green" data-go="ticket" ${can ? '' : 'disabled'}>🎟 Vstopnica (imaš ${info.tickets})</button>` : ''}
        <button class="mg-btn mg-btn--primary" data-go="iskre" ${can && info.iskre >= info.entry ? '' : 'disabled'}>✦ ${info.entry} isker</button>
      </div>
      ${info.iskre < info.entry && !info.tickets ? `<p class="mg-small mg-muted" style="margin:0">Imaš ${info.iskre | 0} ✦.</p>` : ''}
    </div>
  </section>`);
  A.app.querySelector('.ak-sealed').addEventListener('click', async e => {
    const b = e.target.closest('[data-go]');
    if (!b) return;
    SND.play('click');
    if (b.dataset.go === 'back') { A.duelHome(); return; }
    b.disabled = true;
    try {
      const r = await hub.arkana('sealed_start', { p_entry: b.dataset.go === 'ticket' ? 'ticket' : 'iskre' });
      A.applyState({ iskre: r.iskre });
      SND.play('tear');
      poolReveal(r.run, () => soloRun(r.run));
    } catch (er) { SND.play('error'); ui.toast(errMsg(er), { icon: '⚠' }); b.disabled = false; }
  });
}

/** Pregled odprtega bazena (najprej redke). */
function poolReveal(run, next) {
  const ids = run.pool.map(c => c.id).sort(sortIds);
  A.show(`<section class="ak-screen mg-container ak-sealed">
    <div class="mg-card mg-stack">
      <h2 class="mg-title" style="margin:0">Tvoj bazen · ${ids.length} kart</h2>
      <p class="mg-small mg-muted" style="margin:0">Karte so tvoje šele ob koncu turnirja. Zdaj iz njih sestavi deck.</p>
      <div class="ak-sgrid">${ids.map((id, i) => `<div class="ak-pop" style="animation-delay:${Math.min(i, 30) * 40}ms">${cardHTML(CARD[id], { size: 's' })}</div>`).join('')}</div>
      <button class="mg-btn mg-btn--pink" data-go>🛠 Sestavi deck</button>
    </div></section>`);
  A.app.querySelector('[data-go]').onclick = () => { SND.play('click'); next(); };
}

function soloRun(run) {
  if (run.status === 'build') { builder(run, { title: 'Paketni turnir · gradnja', onSave: async deck => { const r = await A.hub.arkana('sealed_deck', { p_id: run.id, p_deck: deck }); soloRun(r.run); } }); return; }
  if (run.status === 'done') { finalScreen(run, { solo: true }); return; }
  soloLobby(run);
}

function soloLobby(run) {
  const { hub, ui } = A;
  const k = run.matches | 0;
  const level = SOLO_BOTS[Math.min(k, SOLO_BOTS.length - 1)];
  const saved = S.load(duelKey('solo', run.id, k), null);
  A.show(`<section class="ak-screen mg-container ak-sealed">
    <button class="mg-btn mg-btn--ghost mg-btn--small" data-go="back">← Dvoboj s prijatelji</button>
    <div class="mg-card mg-stack">
      <h2 class="mg-title" style="margin:0">🎁 Paketni turnir · solo</h2>
      <div class="ak-sealed__score">${[0, 1, 2].map(i => `<span class="${i < run.wins ? 'is-win' : i < run.wins + run.losses ? 'is-loss' : ''}">${i < run.matches ? (i < run.wins ? '✓' : '✗') : i + 1}</span>`).join('')}</div>
      <p style="margin:0">Zmage <b>${run.wins}</b> · porazi <b>${run.losses}</b> · deck ${run.deck?.length || 0} kart</p>
      <p class="mg-muted" style="margin:0">Naslednji: <b>${esc(BOTS[k % BOTS.length])}</b> · ${LEVEL_NAME[level]} (dvoboj ${k + 1}/${SEALED.maxMatches})</p>
      ${rewardsTable()}
      <div class="mg-row" style="gap:8px;flex-wrap:wrap">
        <button class="mg-btn mg-btn--pink" data-go="play">${saved ? '▶ Nadaljuj dvoboj' : '⚔ V dvoboj'}</button>
        <button class="mg-btn mg-btn--ghost" data-go="finish">Končaj turnir</button>
      </div>
    </div></section>`);
  A.app.querySelector('.ak-sealed').addEventListener('click', async e => {
    const b = e.target.closest('[data-go]');
    if (!b) return;
    SND.play('click');
    if (b.dataset.go === 'back') A.duelHome();
    if (b.dataset.go === 'play') {
      botDuel({
        key: duelKey('solo', run.id, k), seed: `sealed:${run.id}:${k}`, myDeck: run.deck, botDeckCards: botDeck(`solo:${run.id}:${k}`), level, botName: BOTS[k % BOTS.length],
        onEnd: async won => {
          A.show('<div class="mg-empty"><span class="mg-spin"></span> <span data-note>Zapisujem rezultat …</span></div>');
          try {
            const r = await sendResult(run.id, won, t => { const n = A.app.querySelector('[data-note]'); if (n) n.textContent = t; });
            const rr = r.result_run;
            if (rr.status === 'done') { await A.reloadCollection(); finalScreen(rr, { solo: true }); } else soloLobby(rr);
          } catch (er) { ui.toast(errMsg(er), { icon: '⚠' }); sealedSolo(); }
        },
      });
    }
    if (b.dataset.go === 'finish') {
      if (!(await ui.confirm(`Preostali dvoboji štejejo kot porazi. Dobiš ${rewardFor(run.wins)} ✦ in vse karte bazena.`, { yes: 'Končaj' }))) return;
      try { const r = await hub.arkana('sealed_finish', { p_id: run.id }); await A.reloadCollection(); finalScreen(r.result_run, { solo: true }); }
      catch (er) { ui.toast(errMsg(er), { icon: '⚠' }); }
    }
  });
}

function finalScreen(run, { solo = false, room = null, table = '' } = {}) {
  const w = run.wins | 0;
  const rw = run.reward || { iskre: rewardFor(w), cards: run.pool?.length || 0 };
  if (w >= 3 && (run.losses | 0) === 0) A.unlock('3-0');
  A.headerIskre?.();
  A.show(`<section class="ak-screen mg-container ak-results">
    <div class="mg-card" style="text-align:center">
      <div style="font-size:54px">${w >= 3 ? '🏆' : w ? '🎖' : '🎁'}</div>
      <h2 class="mg-title" style="margin:0">Turnir končan</h2>
      <p>${w} ${w === 1 ? 'zmaga' : w === 2 ? 'zmagi' : 'zmag'} · ${run.losses | 0} ${(run.losses | 0) === 1 ? 'poraz' : 'porazov'}</p>
      <p><b>✦ +${rw.iskre | 0}</b> · <b>${rw.cards | 0} kart</b> iz bazena je zdaj v tvoji zbirki.</p>
      ${table}
      <div class="mg-row" style="justify-content:center;gap:8px;flex-wrap:wrap">
        <button class="mg-btn mg-btn--primary" data-go="album">📖 Album</button>
        <button class="mg-btn mg-btn--ghost" data-go="back">${room ? 'Zapusti sobo' : 'Nazaj'}</button>
      </div>
    </div></section>`);
  A.app.querySelector('.ak-results').addEventListener('click', async e => {
    const b = e.target.closest('[data-go]');
    if (!b) return;
    if (room) await leaveSealedRoom();
    if (b.dataset.go === 'album') A.albumView(); else A.duelHome();
  });
  if (solo) SND.play('win');
}

/* ------------------------------------------------------------ dvoboj proti botu (solo in v sobi) */
const duelKey = (where, id, k) => `arkana:sealedDuel:${where}:${id}:${k}`;

export function botDuel({ key, seed, myDeck, botDeckCards, level, botName, onEnd, rules = { vit: SEALED_RULES.vit }, back = null, reason = 'paketni turnir', quips = QUIP_BY_NAME[botName] }) {
  const { hub, ui } = A;
  const saved = S.load(key, null);
  A.show('<div data-duel></div>');
  const me = hub.profile || { nickname: 'Ti' };
  const view = new DuelView(A.app.querySelector('[data-duel]'), {
    ui, seed, rules, talk: talker({ id: quips, name: botName, pic: '<span style="font-size:26px">🤖</span>', seed }), mode: 'trening', fast: A.settings().fast, actions: saved?.actions || [],
    players: [
      { deck: myDeck, name: me.nickname || 'Ti', who: ui.who(me, 'sm', { link: false }), eq: me.equipped },
      { deck: botDeckCards, name: `${botName} · ${LEVEL_NAME[level]}`, who: `<span style="font-size:20px">🤖</span><b>${esc(botName)} · ${LEVEL_NAME[level]}</b>`, bot: level },
    ],
    onFast: v => A.saveSettings({ fast: v }),
    onAction: (actions, s) => { if (s.winner == null) S.save(key, { actions }); },
    onQuit: () => back?.(),
    onEnd: async res => {
      S.remove(key);
      try { await hub.reportGame({ won: res.won, players: 1, score: res.won ? 1 : 0 }); await hub.awardXp(res.won ? 30 : 15, reason); } catch { /* */ }
      setTimeout(() => onEnd(res.won), 1100);
    },
  }).start();
  A.setView(view);
}

/* ------------------------------------------------------------ gradnja decka */
/**
 * Graditelj sealed decka: bazen (do števila izvodov) + Osnova (neomejeno), vsaj 20 kart.
 * o: { title, onSave(deck) (lahko vrže), deadline? (ms), onTimeout? }
 */
export function builder(run, o) {
  const { ui } = A;
  const pool = run.pool;
  const have = poolCounts(pool);
  const dk = `arkana:sealedDraft:${run.id}`;
  let deck = (run.deck || S.load(dk, null) || []).filter(id => CARD[id]);
  const poolIds = Object.keys(have).sort(sortIds);
  const osn = OSNOVA.filter(id => CARD[id]);
  let saving = false;
  A.show(`<section class="ak-screen mg-container ak-sealed ak-sbuild">
    <div class="mg-row" style="justify-content:space-between;flex-wrap:wrap;gap:8px">
      <h2 class="mg-title" style="margin:0">${esc(o.title || 'Sestavi deck')}</h2>
      ${o.deadline ? '<span class="ak-timer" data-clock></span>' : ''}
    </div>
    <div class="ak-db">
      <div class="mg-stack" style="gap:10px">
        <h3 class="mg-title" style="margin:0">Bazen <small class="mg-muted">(${pool.length} kart)</small></h3>
        <div class="ak-sgrid" data-pool></div>
        <h3 class="mg-title" style="margin:0">Osnova <small class="mg-muted">(poljubno izvodov)</small></h3>
        <div class="ak-sgrid" data-osn></div>
      </div>
      <aside class="ak-deck mg-card">
        <div class="mg-row" style="justify-content:space-between"><b data-count></b><span class="mg-small mg-muted" data-mix></span></div>
        <div data-warn class="mg-small"></div>
        <div class="ak-deck__list" data-list></div>
        <div class="mg-row" style="gap:6px;flex-wrap:wrap">
          <button class="mg-btn mg-btn--small" data-go="auto">✨ Predlagaj deck</button>
          <button class="mg-btn mg-btn--ghost mg-btn--small" data-go="clear">Počisti</button>
          <button class="mg-btn mg-btn--green mg-btn--small" data-go="save">✔ Potrdi deck</button>
        </div>
      </aside>
    </div></section>`);
  const root = A.app.querySelector('.ak-sbuild');
  const cnt = () => { const n = {}; for (const id of deck) n[id] = (n[id] || 0) + 1; return n; };
  const tile = (id, left, osnova) => `<button class="ak-stile ${left <= 0 && !osnova ? 'is-out' : ''}" data-add="${id}" title="${esc(CARD[id].name)}">${cardHTML(CARD[id], { size: 's' })}<span class="ak-stile__n">${osnova ? '∞' : `${left}×`}</span></button>`;
  const render = () => {
    const n = cnt();
    root.querySelector('[data-pool]').innerHTML = poolIds.map(id => tile(id, have[id] - (n[id] | 0), false)).join('');
    root.querySelector('[data-osn]').innerHTML = osn.map(id => tile(id, Infinity, true)).join('');
    const ck = checkSealedDeck(deck, pool);
    const types = { bitje: 0, urok: 0, zanka: 0 };
    for (const id of deck) types[CARD[id].type]++;
    root.querySelector('[data-count]').textContent = `${deck.length} kart (${SEALED_RULES.deckMin}–${SEALED_RULES.deckMax})`;
    root.querySelector('[data-mix]').textContent = `${types.bitje} bitij · ${types.urok} urokov · ${types.zanka} zank`;
    root.querySelector('[data-warn]').innerHTML = ck.ok ? '<span class="ak-ok">✓ Deck je veljaven.</span>' : ck.errors.slice(0, 3).map(x => `<div class="mg-error">${esc(x)}</div>`).join('');
    const rows = Object.entries(n).sort((a, b) => sortIds(a[0], b[0]));
    root.querySelector('[data-list]').innerHTML = rows.map(([id, k]) => `<button class="ak-deck__row" data-rm="${id}"><span>${k}×</span> ${esc(CARD[id].name)}${IS_OSNOVA.has(id) ? ' <small class="mg-muted">Osnova</small>' : ''}<small class="mg-muted"> · ${RARITY_NAME[CARD[id].rarity] || ''}</small></button>`).join('') || '<p class="mg-small mg-muted">Tapni karto v bazenu, da jo dodaš.</p>';
    root.querySelector('[data-go="save"]').disabled = !ck.ok || saving;
    S.save(dk, deck);
  };
  const save = async () => {
    if (saving) return;
    const ck = checkSealedDeck(deck, pool);
    if (!ck.ok) { SND.play('error'); ui.toast(ck.errors[0], { icon: '⚠' }); return; }
    saving = true; render();
    try { await o.onSave(deck.slice()); clearInterval(clock); SND.play('craft'); }
    catch (e) { SND.play('error'); ui.toast(errMsg(e), { icon: '⚠' }); saving = false; render(); }
  };
  root.addEventListener('click', e => {
    const add = e.target.closest('[data-add]'), rm = e.target.closest('[data-rm]'), go = e.target.closest('[data-go]');
    if (add) {
      const id = add.dataset.add;
      if (!IS_OSNOVA.has(id) && (cnt()[id] | 0) >= (have[id] | 0)) { SND.play('error'); return; }
      if (deck.length >= SEALED_RULES.deckMax) { SND.play('error'); ui.toast(`Največ ${SEALED_RULES.deckMax} kart.`); return; }
      if (CARD[id].keywords?.includes('edinstvena') && cnt()[id]) { SND.play('error'); ui.toast('Edinstvena karta je lahko v decku le enkrat.'); return; }
      deck.push(id); SND.play('select'); render();
    }
    if (rm) { const i = deck.lastIndexOf(rm.dataset.rm); if (i >= 0) deck.splice(i, 1); SND.play('click'); render(); }
    if (go?.dataset.go === 'auto') { deck = autoDeck(pool, { size: 22, seed: Date.now() }); SND.play('fan'); render(); }
    if (go?.dataset.go === 'clear') { deck = []; render(); }
    if (go?.dataset.go === 'save') save();
  });
  let clock = null;
  if (o.deadline) {
    const tickClock = () => {
      const el = root.querySelector('[data-clock]');
      if (!el || !document.body.contains(el)) { clearInterval(clock); return; }
      const left = o.deadline - Date.now();
      el.textContent = `⏱ ${mmss(left)}`;
      el.classList.toggle('is-low', left < 60000);
      if (left <= 0 && !saving) {
        clearInterval(clock);
        if (!checkSealedDeck(deck, pool).ok) deck = autoDeck(pool, { size: 22, seed: run.id });
        ui.toast('Čas za gradnjo je potekel — deck je potrjen.', { icon: '⏱' });
        save();
      }
    };
    clock = setInterval(tickClock, 500);
    tickClock();
  }
  render();
}

/* =====================================================================
   TURNIR V SOBI
   ===================================================================== */
let T = null;   // { room, root, ver, run, lobby, bind, offs, absent: {id: since}, ui: 'lobby'|'build'|'wait'|'duel'|'final' }

export async function leaveSealedRoom() {
  const t = T;
  T = null;
  if (!t) return;
  clearInterval(t.timer);
  t.bind?.destroy();
  t.lobby?.destroy?.();
  for (const f of t.offs) try { f(); } catch { /* */ }
  try { await t.room.leave(); } catch { /* */ }
  dropRoomParam();
}

export async function sealedRoom(room) {
  const { ui, col } = A;
  if (!col.online) {
    await ui.modal({ title: 'Paketni turnir', html: '<p>Paketni turnir deluje samo s povezavo.</p>' });
    try { await room.leave(); } catch { /* */ }
    dropRoomParam();
    A.menu();
    return;
  }
  T = { room, root: null, ver: 0, run: null, lobby: null, bind: null, offs: [], absent: {}, mode: null, joining: false };
  T.offs.push(room.on('state', ({ state, version }) => { if (T && state?.kind === 'sealed' && version > T.ver) { T.root = state; T.ver = version; onRoot(); } }));
  T.offs.push(room.on('status', s => { if (T && s === 'lobby' && T.mode !== 'lobby' && T.root?.phase === 'done') sealedLobby(); }));
  T.offs.push(room.on('kicked', () => { ui.toast('Host te je odstranil iz sobe.', { icon: '🚪' }); leaveSealedRoom(); A.menu(); }));
  T.offs.push(room.onPlayers(ps => {
    if (!T) return;
    const now = Date.now();
    for (const p of T.root?.players || []) {
      if (p.bot) continue;
      if (ps.some(x => x.id === p.id)) delete T.absent[p.id];
      else if (!T.absent[p.id]) T.absent[p.id] = now;
    }
  }));
  T.offs.push(A.watchTv(room));
  T.offs.push(room.onStart(async settings => { if (room.isHost) await hostInit(settings); }));
  T.timer = setInterval(() => { if (T) { hostStep(); renderClock(); pollRoot(); } }, 1000);
  const s = await room.getState().catch(() => null);
  const mine = s?.state?.kind === 'sealed' && s.state.players.some(p => p.id === A.hub.userId);
  if (s?.state?.kind === 'sealed') { T.root = s.state; T.ver = s.version; }
  if (mine && s.state.phase !== 'done') { onRoot(); return; }
  if (mine) {
    // turnir je končan, medtem ko me ni bilo: zaključi svoj bazen (karte in iskre), če še ni
    try { const r = await A.hub.arkana('sealed_join', { p_room: room.code, p_entry: 'ticket' }); T.run = r.room_run; if (T.run.status !== 'done') { await finishMine(); return; } }
    catch { /* already_done: vse je že zaključeno */ }
  }
  sealedLobby();
}

/** Varnostna mreža: zgrešen realtime dogodek 'state' (zavihek v ozadju, prekinjena povezava) → vsake 4 s preberi stanje sobe. */
async function pollRoot() {
  const t = T;
  if (!t || t.polling || Date.now() - (t.polled || 0) < 4000) return;
  t.polling = true; t.polled = Date.now();
  try {
    const s = await t.room.getState();
    if (T === t && s?.state?.kind === 'sealed' && s.version > t.ver) { t.root = s.state; t.ver = s.version; onRoot(); }
  } catch { /* */ } finally { t.polling = false; }
}

function sealedLobby() {
  const { ui } = A;
  const room = T.room;
  T.mode = 'lobby';
  T.bind?.destroy(); T.bind = null;
  A.show(`<section class="ak-screen mg-container"><div data-lobby></div>
    <div class="mg-card mg-stack" style="margin-top:12px">
      <h3 class="mg-title" style="margin:0">🎁 Paketni turnir s prijatelji</h3>
      <p class="mg-small" style="margin:0">Vsak igralec dobi svoj bazen ${SEALED.packs} paketkov (vstopnica ali ${SEALED.entry} ✦), ima ${SEALED.buildSec / 60} minut za deck, nato sledijo dvoboji. Do 4 igralci: vsak z vsakim; 5–8: izločanje ali švicarski sistem. Prazna mesta zapolnijo boti. Na koncu dobi vsak karte svojega bazena in iskre po zmagah.</p>
      ${rewardsTable()}
      ${T.root?.phase === 'done' ? `<h3 class="mg-title" style="margin:8px 0 0">Zadnji turnir</h3>${tableHTML(T.root)}` : ''}
    </div></section>`);
  T.lobby = ui.lobby(A.app.querySelector('[data-lobby]'), room, {
    minPlayers: 2, title: '🎁 Paketni turnir',
    onLeave: () => { leaveSealedRoom(); A.duelHome(); },
    settingsForm(el) {
      const s = room.settings || {};
      el.innerHTML = `<div class="mg-field"><label class="mg-label" for="akFmt">Oblika pri 5–8 igralcih</label>
        <select class="mg-select" id="akFmt"><option value="ko" ${s.pref !== 'swiss' ? 'selected' : ''}>Izločanje (3 krogi)</option><option value="swiss" ${s.pref === 'swiss' ? 'selected' : ''}>Švicarski sistem (3 krogi)</option></select></div>
        <p class="mg-small mg-muted" style="margin:6px 0 0">Do 4 igralci: vsak z vsakim (3 krogi), boti dopolnijo do 4.</p>`;
      return () => ({ kind: 'sealed', pref: el.querySelector('#akFmt').value });
    },
  });
}

/* ------------------------------------------------------------ host: začetek in vodenje */
async function writeRoot(mut) {
  const room = T?.room;
  if (!room) return false;
  for (let k = 0; k < 8; k++) {
    const { state, version } = await room.getState();
    const next = JSON.parse(JSON.stringify(state));
    if (!next || next.kind !== 'sealed' || !mut(next)) return false;
    try {
      const v = await room.setState(next, { expectedVersion: version });
      if (T && v > T.ver) { T.root = next; T.ver = v; onRoot(); }
      return true;
    } catch (e) { if (e.code !== 'version_conflict') throw e; }
  }
  return false;
}

async function hostInit(settings) {
  const room = T.room;
  const humans = room.players.slice(0, 8).map(p => ({ id: p.id, name: p.nickname || 'Igralec', bot: null }));
  const fmt = formatFor(humans.length, settings.pref);
  const bots = Array.from({ length: Math.max(0, fmt.size - humans.length) }, (_, i) => ({ id: `bot:${i + 1}`, name: BOTS[i % BOTS.length], bot: 'vesc' }));
  const id = `${room.code}-${Date.now().toString(36)}`;
  const players = [...humans, ...bots];
  const order = seatOrder(players.map(p => p.id), id);
  const root = {
    kind: 'sealed', v: 1, id, fmt, players, order, phase: 'build', buildUntil: Date.now() + SEALED.buildSec * 1000, ready: {},
    round: 0, rounds: [pairsFor(fmt, order, 0, [])], schedule: fmt.kind === 'rr' ? roundRobin(order) : null, matches: {},
  };
  if (root.schedule) root.rounds = [root.schedule[0].map((p, i) => pair(0, i, p))];
  for (const b of bots) root.ready[b.id] = true;
  const { version } = await room.getState();
  try { await room.setState(root, { expectedVersion: version }); } catch (e) { console.warn('[arkana] sealed init', e.code || e.message); }
}

const pair = (r, i, [a, b]) => ({ k: `r${r}p${i}`, a, b, w: null });
function pairsFor(fmt, order, r, results, standings) {
  if (fmt.kind === 'rr') return [];
  if (r === 0) return (fmt.kind === 'ko' ? knockoutFirst(order) : swissPairs(order.map(id => ({ id, wins: 0 })))).map((p, i) => pair(r, i, p));
  if (fmt.kind === 'ko') return knockoutNext(results).map((p, i) => pair(r, i, p));
  const played = new Set(results.map(x => (x.a < x.b ? `${x.a}|${x.b}` : `${x.b}|${x.a}`)));
  return swissPairs(standings, played).map((p, i) => pair(r, i, p));
}
const allPairs = root => root.rounds.flat();
const isBot = (root, id) => !!root.players.find(p => p.id === id)?.bot;
const nameOf = (root, id) => root.players.find(p => p.id === id)?.name || '?';

/** Host: napreduj turnir (gradnja → igra, boti, odsotni, naslednji krog, konec). */
let stepping = false;
async function hostStep() {
  if (!T?.room.isHost || !T.root || stepping) return;
  const root = T.root;
  if (root.phase === 'done') return;
  stepping = true;
  try {
    const now = Date.now();
    const humans = root.players.filter(p => !p.bot);
    const gone = id => T.absent[id] && now - T.absent[id] > LEAVE_MS;
    if (root.phase === 'build') {
      if (humans.every(p => root.ready[p.id] || gone(p.id)) || now > root.buildUntil + 30000) {
        await writeRoot(R => { if (R.phase !== 'build') return false; R.phase = 'play'; startRound(R); return true; });
      }
      return;
    }
    const cur = root.rounds[root.round] || [];
    // boti med sabo, odsotni, končane tekme
    const fix = cur.filter(p => p.w == null && ((isBot(root, p.a) && isBot(root, p.b)) || gone(p.a) || gone(p.b) || root.matches[p.k]?.done));
    if (fix.length) {
      await writeRoot(R => {
        let ch = false;
        for (const p of R.rounds[R.round]) {
          if (p.w != null) continue;
          const M = R.matches[p.k];
          if (M?.done && M.done.w != null && !M.done.invalid) { p.w = M.seats[M.done.w]; ch = true; }
          else if (M?.done) { p.w = p.a; p.invalid = true; ch = true; }
          else if (isBot(R, p.a) && isBot(R, p.b)) { p.w = rnd(rngFrom(R.id + p.k)) < 0.5 ? p.a : p.b; ch = true; }
          else if (gone(p.a) || gone(p.b)) { p.w = gone(p.a) ? p.b : p.a; p.left = true; ch = true; }
        }
        return ch;
      });
      return;
    }
    if (cur.length && cur.every(p => p.w != null)) {
      await writeRoot(R => {
        const C = R.rounds[R.round];
        if (!C.every(p => p.w != null)) return false;
        for (const p of C) if (R.matches[p.k]?.games) R.matches[p.k] = { done: R.matches[p.k].done, seats: R.matches[p.k].seats };   // stisni končane tekme
        const r = R.round + 1;
        const res = allPairs(R).map(p => ({ a: p.a, b: p.b, w: p.w }));
        const winners = C.map(p => p.w);
        if (r >= R.fmt.rounds || (R.fmt.kind === 'ko' && winners.length < 2)) { R.phase = 'done'; R.doneAt = Date.now(); return true; }
        R.round = r;
        R.rounds.push(R.schedule ? R.schedule[r].map((p, i) => pair(r, i, p)) : pairsFor(R.fmt, R.order, r, R.fmt.kind === 'ko' ? winners : res, standingsOf(R.order, res)));
        startRound(R);
        return true;
      });
    }
  } catch (e) { console.warn('[arkana] host', e.code || e.message); }
  finally { stepping = false; }
}

/** Ustvari tekme za pare ljudi v trenutnem krogu. */
function startRound(R) {
  for (const p of R.rounds[R.round]) {
    if (isBot(R, p.a) || isBot(R, p.b) || R.matches[p.k]) continue;
    R.matches[p.k] = newMatch({ id: `${R.id}-${p.k}`, seats: [p.a, p.b], names: [nameOf(R, p.a), nameOf(R, p.b)], cfg: { mode: 'sealed', time: 90, vit: SEALED_RULES.vit, bo: 1, deckRules: SEALED_RULES } });
  }
}

/* ------------------------------------------------------------ igralec: odziv na stanje */
async function onRoot() {
  const root = T?.root;
  if (!root) return;
  const me = A.hub.userId;
  if (!root.players.some(p => p.id === me)) { if (T.mode !== 'lobby') sealedLobby(); return; }
  T.bind?.ingest(root, T.ver);
  // bazen (vstop) — enkrat na turnir
  if (!T.run || T.run.room_code !== T.room.code) {
    if (T.joining) return;
    T.joining = true;
    try { T.run = await joinRun(); } finally { T.joining = false; }
    if (!T.run) return;
  }
  if (root.phase === 'build') {
    if (T.run.status === 'build' && T.mode !== 'build') {
      T.mode = 'build';
      builder(T.run, {
        title: 'Paketni turnir · gradnja', deadline: root.buildUntil,
        onSave: async deck => {
          const r = await A.hub.arkana('sealed_deck', { p_id: T.run.id, p_deck: deck });
          T.run = r.run;
          await writeRoot(R => { if (R.ready[me]) return false; R.ready[me] = true; return true; });
          T.mode = 'wait'; waitTable();
        },
      });
    } else if (T.run.status !== 'build') {
      if (!root.ready[me]) await writeRoot(R => { if (R.ready[me]) return false; R.ready[me] = true; return true; });
      if (T.mode !== 'wait') { T.mode = 'wait'; }
      waitTable();
    }
    return;
  }
  if (root.phase === 'done') { await finishMine(); return; }
  // igra: moj par v trenutnem krogu
  const P = (root.rounds[root.round] || []).find(p => p.a === me || p.b === me);
  if (!P || P.w != null) {
    if (T.bind && T.bind.pairK && P?.k === T.bind.pairK && !T.bind.done) return;
    if (T.mode === 'duel' && T.botK === P?.k) return;
    // izločen v izločanju: turnir zame je končan
    if (root.fmt.kind === 'ko' && root.round > 0 && !P && T.run.status !== 'done') { await finishMine(); return; }
    T.mode = 'wait'; waitTable();
    return;
  }
  const opp = P.a === me ? P.b : P.a;
  if (isBot(root, opp)) {
    if (T.mode === 'duel' && T.botK === P.k) return;
    T.mode = 'duel'; T.botK = P.k;
    const bp = root.players.find(p => p.id === opp);
    botDuel({
      key: duelKey('room', root.id, P.k), seed: `${root.id}:${P.k}`, myDeck: T.run.deck, botDeckCards: botDeck(`${root.id}:${opp}`), level: bp.bot, botName: bp.name,
      onEnd: async won => {
        await pairDone(P.k, won ? me : opp, won);
        if (T) { T.botK = null; T.mode = 'wait'; onRoot(); }   // onRoot: čakanje ali (če je turnir medtem končan) zaključek
      },
    });
    return;
  }
  if (T.bind?.pairK === P.k) return;
  if (!root.matches[P.k]) { T.mode = 'wait'; waitTable(); return; }
  T.mode = 'duel';
  A.show('<div data-duel></div>');
  T.bind = bindMatch({
    room: T.room, root, version: T.ver, el: A.app.querySelector('[data-duel]'),
    // stisnjena (končana) tekma ni več za klienta
    select: r => (r?.matches?.[P.k]?.games ? r.matches[P.k] : null),
    assign: (r, M) => ({ ...r, matches: { ...r.matches, [P.k]: M } }),
    pickDeck: async () => T.run.deck.slice(),   // zaklep 'sealed' naredi bindMatch (lockDeck)
    onDone: async (b, res) => {
      b.destroy();
      if (res.M) await recordMatch({ M: res.M, me: b.me, res, room: T.room, mode: 'sealed', sealed: true });
      const w = res.invalid ? null : res.won ? me : opp;
      await pairDone(P.k, w, res.won && !res.invalid);
      if (T) { T.bind = null; T.mode = 'wait'; onRoot(); }
    },
  });
  T.bind.pairK = P.k;
}

/** Vstop v turnir sobe (bazen; drugi klic vrne isti bazen). */
async function joinRun() {
  const { hub, ui } = A;
  let info = null;
  try { info = await hub.arkana('sealed_state'); } catch { /* */ }
  const tryJoin = entry => hub.arkana('sealed_join', { p_room: T.room.code, p_entry: entry });
  try { const r = await tryJoin('ticket'); return r.room_run; }   // že obstoječ bazen ali vstopnica
  catch (e) {
    const code = e.code || e.message;
    if (code === 'already_done') { ui.toast('Turnir v tej sobi si že odigral.', { icon: 'ℹ' }); return null; }
    if (code !== 'no_ticket') { ui.toast(errMsg(e), { icon: '⚠' }); return null; }
  }
  const ok = await ui.confirm(`Vstopnina za turnir je ${SEALED.entry} ✦ (imaš ${info?.iskre | 0} ✦). Dobiš ${SEALED.packs} paketkov za bazen.`, { yes: `Plačaj ${SEALED.entry} ✦` });
  if (!ok) { await leaveSealedRoom(); A.duelHome(); return null; }
  try { const r = await tryJoin('iskre'); A.applyState({ iskre: r.iskre }); SND.play('tear'); return r.room_run; }
  catch (e) { ui.toast(errMsg(e), { icon: '⚠' }); await leaveSealedRoom(); A.duelHome(); return null; }
}

/** Rezultat para v stanje sobe + na strežnik (moj bazen). */
async function pairDone(k, w, won) {
  const me = A.hub.userId;
  await writeRoot(R => {
    const p = allPairs(R).find(x => x.k === k);
    if (!p || p.w != null) return false;
    p.w = w ?? p.a;
    if (w == null) p.invalid = true;
    return true;
  });
  void me, won;
  queueResults();
}

/** Pošlji strežniku vse moje končane pare, ki jih še nima (po vrsti; strežnik zahteva 30 s razmika). */
async function syncResults() {
  const me = A.hub.userId;
  if (!T?.run || !T.root) return;
  const mine = allPairs(T.root).filter(p => p.w != null && (p.a === me || p.b === me));
  while (T?.run && T.run.status === 'play' && T.run.matches < mine.length) {
    const p = mine[T.run.matches];
    const r = await sendResult(T.run.id, p.w === me);
    T.run = r.result_run;
  }
}
/** Rezultate pošiljaj v vrsti (nikoli dva hkrati), da finishMine lahko počaka nanje. */
function queueResults() {
  if (!T) return Promise.resolve();
  T.pending = (T.pending || Promise.resolve()).then(syncResults).catch(e => console.warn('[arkana] sealed_result', e.code || e.message));
  return T.pending;
}

async function finishMine() {
  if (!T?.run || T.finishing) return;
  T.finishing = true;
  // najprej vsi rezultati (sicer bi zaključek bazena prehitel zadnji dvoboj, ki čaka na razmik)
  await queueResults();
  if (!T) return;
  try {
    if (T.run.status === 'play') { const r = await A.hub.arkana('sealed_finish', { p_id: T.run.id }); T.run = r.result_run; }
  } catch (e) { console.warn('[arkana] sealed_finish', e.code || e.message); }
  await A.reloadCollection();
  T.mode = 'final';
  finalScreen(T.run, { room: T.room, table: tableHTML(T.root) });
  T.finishing = false;
}

/* ------------------------------------------------------------ tabela */
export function tableHTML(root) {
  if (!root) return '';
  const res = allPairs(root).filter(p => p.w != null).map(p => ({ a: p.a, b: p.b, w: p.w }));
  const st = standingsOf(root.order, res);
  const me = A.hub.userId;
  const rows = st.map((x, i) => `<tr class="${x.id === me ? 'is-me' : ''}"><td>${i + 1}.</td><td>${isBot(root, x.id) ? '🤖 ' : ''}${esc(nameOf(root, x.id))}</td><td>${x.wins}</td><td>${x.losses}</td></tr>`).join('');
  const rounds = root.rounds.map((C, r) => `<div class="ak-round"><b>Krog ${r + 1}</b>${C.map(p => `<div class="ak-pair ${p.w ? 'is-done' : ''}">${pname(root, p, p.a)} <span class="mg-muted">vs</span> ${pname(root, p, p.b)}${p.w ? '' : root.phase === 'play' && r === root.round ? ' <span class="mg-pulse">▶</span>' : ''}</div>`).join('') || '<div class="mg-muted">—</div>'}</div>`).join('');
  const fmtName = { rr: 'vsak z vsakim', ko: 'izločanje', swiss: 'švicarski sistem' }[root.fmt.kind];
  return `<div class="ak-ttable"><p class="mg-small mg-muted" style="margin:0">${root.players.length} igralcev · ${fmtName}</p>
    <table class="ak-table"><tr><th>#</th><th>Igralec</th><th>Z</th><th>P</th></tr>${rows}</table>
    <div class="ak-rounds">${rounds}</div></div>`;
}
const pname = (root, p, id) => `<span class="${p.w === id ? 'ak-ok' : p.w ? 'mg-muted' : ''}">${esc(nameOf(root, id))}${p.w === id ? ' ✓' : ''}</span>`;

function waitTable() {
  const root = T?.root;
  if (!root) return;
  const me = A.hub.userId;
  const building = root.phase === 'build';
  const notReady = root.players.filter(p => !p.bot && !root.ready[p.id]).map(p => p.name);
  A.show(`<section class="ak-screen mg-container ak-sealed">
    <div class="mg-card mg-stack">
      <div class="mg-row" style="justify-content:space-between;flex-wrap:wrap;gap:8px"><h2 class="mg-title" style="margin:0">🎁 Paketni turnir · soba ${esc(T.room.code)}</h2>${building ? '<span class="ak-timer" data-clock></span>' : ''}</div>
      <p class="mg-muted" style="margin:0">${building ? `Gradnja deckov … ${notReady.length ? 'Čakam: ' + esc(notReady.join(', ')) : 'Vsi so pripravljeni.'}` : `Krog ${root.round + 1}/${root.fmt.rounds} · čakam na ostale dvoboje …`}</p>
      ${T.run ? `<p class="mg-small" style="margin:0">Tvoj bazen: ${T.run.pool.length} kart · deck ${T.run.deck?.length || 0} kart · zmage ${T.run.wins | 0}</p>` : ''}
      ${tableHTML(root)}
      <button class="mg-btn mg-btn--ghost mg-btn--small" data-go="leave">Zapusti turnir</button>
    </div></section>`);
  renderClock();
  A.app.querySelector('[data-go="leave"]').onclick = async () => {
    if (!(await A.ui.confirm('Če zapustiš turnir, preostali dvoboji štejejo kot porazi. Bazen ostane tvoj — prejmeš ga, ko se turnir konča.', { yes: 'Zapusti', danger: true }))) return;
    await leaveSealedRoom(); A.duelHome();
  };
  void me;
}

function renderClock() {
  const el = document.querySelector('.ak-sealed [data-clock]');
  if (!el || !T?.root || T.root.phase !== 'build') return;
  const left = T.root.buildUntil - Date.now();
  el.textContent = `⏱ ${mmss(left)}`;
  el.classList.toggle('is-low', left < 60000);
}

export { store };
