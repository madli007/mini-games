/* =====================================================================
   ARKANA — dvoboj s prijatelji (soba 1v1): lobby, izbira in zaklep decka, DuelClient ↔ DuelView,
   časovnik, emote, odhod nasprotnika, rezultati (iskre, Elo, tedenska lestvica, dosežki).
   Paketni turnir (solo in v sobi) je v ui/sealed.js; skupni del (bindMatch) uporablja tudi turnir.

   initOnline(A) dobi odvisnosti iz game.js: { hub, ui, app, show, menu, loadDecks, deckMissing, col, unlock,
   settings, saveSettings, recordOnline, applyState }.
   ===================================================================== */
import { DuelClient, newMatch, scoreOf, LEAVE_MS, isoWeek } from '../online/duel-client.js';
import { sha256hex, canonDeck } from '../engine/hidden.js';
import { checkDeck } from '../engine/game.js';
import { DuelView } from './board.js';
import { PRESETS, presetById } from '../decks/presets.js';
import { CARD } from '../cards/index.js';
import { esc } from './card.js';
import * as SND from '../sound.js';
import * as S from '../../../shared/storage.js';

export const EMOTES = ['Pozdravljen!', 'Dobra poteza!', 'Hm …', 'Ups', 'Dober dvoboj'];
export const MODE_NAME = { own: 'Lastni decki', preset: 'Prednastavljeni decki', mirror: 'Zrcalni dvoboj', sandbox: 'Peskovnik', sealed: 'Paketni turnir' };
const TIME_OPTS = [[60, '60 s'], [90, '90 s'], [180, '180 s'], [0, 'brez']];
export const store = { load: (k, d) => S.load(k, d), save: (k, v) => S.save(k, v) };

export const weekSeed = hub => 'dvoboj:' + isoWeek(hub.dailySeed());

const ERR = {
  room_full: 'Soba je polna.', room_started: 'Dvoboj v tej sobi se je že začel.', room_not_found: 'Soba s to kodo ne obstaja.',
  not_owned: 'V zbirki nimaš vseh kart tega decka.', not_preset: 'Deck se ne ujema s prednastavljenim.', already_locked: 'Deck za to tekmo je že zaklenjen.',
  not_in_room: 'Nisi v tej sobi.', bad_hash: 'Napaka pri zaklepu decka.',
  not_sealed: 'Deck se ne ujema s tvojim turnirskim deckom.', too_many_copies: 'Preveč izvodov iste karte.', bad_size: 'Deck ima napačno število kart.',
  no_ticket: 'Nimaš vstopnice.', weekly_limit: 'Ta teden si porabil vse vstope v paketni turnir.', already_active: 'Paketni turnir že igraš.',
  already_done: 'Ta turnir je že končan.', already_playing: 'Deck po prvem dvoboju ni več mogoče spremeniti.', not_in_pool: 'Karta ni v tvojem bazenu.',
  not_enough_iskre: 'Premalo isker.', disputed: 'Nasprotnik rezultata ne priznava.', too_fast: 'Prehitro — poskusi čez nekaj sekund.',
};
export const errMsg = e => ERR[e?.code] || ERR[e?.message] || e?.message || 'Napaka';

let A = null;
export function initOnline(api) { A = api; }

/* ------------------------------------------------------------ vstop */
export function duelHome() {
  const { hub, ui, col } = A;
  const rt = S.load(`arkana:rating:${hub.userId || 'anon'}`, null);
  A.show(`<section class="ak-screen mg-container ak-online">
    <div class="mg-row" style="justify-content:space-between"><button class="mg-btn mg-btn--ghost mg-btn--small" data-go="back">← Meni</button>
      ${rt ? `<span class="mg-badge mg-badge--cyan" title="Ocena dvobojev (Elo)">⚖ Ocena ${rt.rating} · ${rt.wins}/${rt.games} zmag</span>` : ''}</div>
    <div class="mg-card mg-stack">
      <h2 class="mg-title" style="margin:0">⚔ Dvoboj s prijatelji</h2>
      <p class="mg-muted" style="margin:0">Ustvari sobo in pošlji kodo prijatelju. Karte v roki in vrstni red decka ostanejo skrite: vsak igralec se na začetku zaveže svojemu decku, po koncu pa se vse preveri.</p>
      <div class="mg-row" style="gap:8px;flex-wrap:wrap">
        <button class="mg-btn mg-btn--pink" data-go="create">➕ Ustvari sobo</button>
        <form class="mg-row" data-join style="gap:6px"><input class="mg-input mg-input--code" maxlength="4" placeholder="KODA" aria-label="Koda sobe" style="width:110px"><button class="mg-btn mg-btn--cyan">Pridruži se</button></form>
      </div>
      ${col.online ? '' : '<p class="mg-small mg-muted" style="margin:0">Brez povezave: na voljo so prednastavljeni, zrcalni in peskovniški dvoboji (v več zavihkih). Lastni decki in paketni turnir delujejo samo s povezavo.</p>'}
    </div>
    <div class="mg-card mg-stack">
      <h3 class="mg-title" style="margin:0">🎁 Paketni turnir</h3>
      ${col.online
        ? `<p class="mg-muted" style="margin:0">Odpri 6 svežih paketkov, sestavi deck iz bazena (+ karte Osnove) in odigraj 3 dvoboje. Vse karte bazena ostanejo tebi, zmage prinesejo iskre.</p>
           <div class="mg-row" style="gap:8px;flex-wrap:wrap"><button class="mg-btn mg-btn--primary" data-go="sealed">🎁 Solo turnir</button><button class="mg-btn" data-go="sealedRoom">👥 Turnir s prijatelji</button></div>`
        : '<p class="mg-muted" style="margin:0">Paketni turnir deluje samo s povezavo.</p>'}
    </div>
    <div class="mg-card"><h3 class="mg-title" style="margin:0 0 8px">🏅 Zmage v dvobojih ta teden</h3><div data-lb></div></div>
  </section>`);
  const root = A.app.querySelector('.ak-online');
  ui.leaderboard(root.querySelector('[data-lb]'), { seed: weekSeed(hub), limit: 10, format: s => `${s} ${s === 1 ? 'zmaga' : s === 2 ? 'zmagi' : s < 5 ? 'zmage' : 'zmag'}` });
  root.querySelector('[data-join]').addEventListener('submit', e => { e.preventDefault(); const c = e.target.querySelector('input').value.trim().toUpperCase(); if (c) joinRoom(c); });
  root.addEventListener('click', e => {
    const b = e.target.closest('[data-go]');
    if (!b) return;
    SND.play('click');
    const go = b.dataset.go;
    if (go === 'back') A.menu();
    if (go === 'create') createRoom({ kind: 'duel', mode: col.online ? 'own' : 'preset', time: 90, vit: 4000, bo: 1, preset: PRESETS[0].id }, 2);
    if (go === 'sealed') A.sealedSolo();
    if (go === 'sealedRoom') createRoom({ kind: 'sealed', pref: 'ko' }, 8);
  });
}

export async function createRoom(settings, maxPlayers) {
  try { enterRoom(await A.hub.createRoom({ maxPlayers, settings })); }
  catch (e) { A.ui.toast(errMsg(e), { icon: '⚠' }); }
}

export async function joinRoom(code) {
  const { hub, ui } = A;
  try { enterRoom(await hub.joinRoom(code)); }
  catch (e) {
    if (e.code === 'wrong_game') {
      const g = (await hub.games()).find(x => x.id === e.game);
      if (g) { const l = hub.link(g.path); location.href = l + (l.includes('?') ? '&' : '?') + 'room=' + encodeURIComponent(code); return; }
    }
    await ui.modal({ title: 'Ne gre', html: `<p>${esc(errMsg(e))}</p>` });
    dropRoomParam();
    A.menu();
  }
}
export function dropRoomParam() { try { const u = new URL(location.href); u.searchParams.delete('room'); history.replaceState(null, '', u); } catch { /* */ } }

/* ------------------------------------------------------------ soba dvoboja */
let R = null;        // { room, bind, lobby, offs[] }

export async function leaveRoom() {
  const r = R;
  R = null;
  if (!r) return;
  r.bind?.destroy();
  r.lobby?.destroy?.();
  for (const f of r.offs) try { f(); } catch { /* */ }
  try { await r.room.leave(); } catch { /* */ }
  dropRoomParam();
}

async function enterRoom(room) {
  if ((room.settings || {}).kind === 'sealed') { A.sealedRoom(room); return; }
  R = { room, bind: null, lobby: null, offs: [] };
  // varnostna mreža v lobbyju: če zgrešim dogodek 'state' ob začetku tekme, jo najdem z branjem vsake 4 s
  const poll = setInterval(async () => {
    if (!R || R.room !== room || R.bind) return;
    try {
      const s = await room.getState();
      const M = s?.state?.kind === 'duel' ? s.state.M : null;
      if (R && !R.bind && M && !M.done && M.seats.includes(A.hub.userId)) startMatch(s.state, s.version);
    } catch { /* */ }
  }, 4000);
  R.offs.push(() => clearInterval(poll));
  const me = A.hub.userId;
  R.offs.push(room.on('state', ({ state, version }) => {
    if (state?.kind !== 'duel') return;
    if (R?.bind) R.bind.ingest(state, version);
    else if (state.M && !state.M.done && state.M.seats.includes(me)) startMatch(state, version);
  }));
  R.offs.push(room.on('status', s => { if (s === 'lobby' && R && !R.lobby) { R.bind?.destroy(); R.bind = null; lobby(); } }));
  R.offs.push(room.on('kicked', () => { A.ui.toast('Host te je odstranil iz sobe.', { icon: '🚪' }); leaveRoom(); A.menu(); }));
  R.offs.push(room.onStart(async settings => {
    if (!room.isHost) return;
    const ps = room.players.slice(0, 2);
    if (ps.length < 2) return;
    const { version } = await room.getState();
    const M = newMatch({
      id: `${room.code}-${Date.now().toString(36)}`, seats: ps.map(p => p.id), names: ps.map(p => p.nickname || 'Igralec'),
      cfg: { mode: settings.mode, time: settings.time, vit: settings.vit, bo: settings.bo, preset: settings.preset },
    });
    try { await room.setState({ kind: 'duel', M }, { expectedVersion: version }); }
    catch (e) { console.warn('[arkana] začetek', e.code || e.message); }
  }));
  const s = await room.getState().catch(() => null);
  if (s?.state?.kind === 'duel' && s.state.M && (room.status === 'playing' || room.status === 'finished') && s.state.M.seats.includes(me)) { startMatch(s.state, s.version); return; }
  lobby();
}

function lobby() {
  const { ui, col } = A;
  const room = R.room;
  A.show(`<section class="ak-screen mg-container"><div data-lobby></div>
    <p class="mg-small mg-muted">Po začetku vsak izbere svoj deck. Med dvobojem igralec ne vidi nasprotnikove roke in decka; ${A.hub.offline ? 'igra se' : 'strežnik zaklene deck, igra pa se'} po koncu preveri iz zavez obeh igralcev.</p></section>`);
  R.lobby = ui.lobby(A.app.querySelector('[data-lobby]'), room, {
    minPlayers: 2, title: '⚔ Dvoboj',
    onLeave: () => { leaveRoom(); duelHome(); },
    settingsForm(el) {
      const s = { mode: 'preset', time: 90, vit: 4000, bo: 1, preset: PRESETS[0].id, ...(room.settings || {}) };
      if (s.mode === 'own' && !col.online) s.mode = 'preset';
      const modes = ['own', 'preset', 'mirror', 'sandbox'].filter(m => m !== 'own' || col.online);
      const sel = (id, opts, v) => `<select class="mg-select" id="${id}">${opts.map(([k, l]) => `<option value="${k}" ${String(k) === String(v) ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>`;
      el.innerHTML = `<div class="mg-grid mg-grid--2" style="gap:10px">
        <div class="mg-field"><label class="mg-label" for="akMode">Decki</label>${sel('akMode', modes.map(m => [m, MODE_NAME[m]]), s.mode)}</div>
        <div class="mg-field" data-mirror><label class="mg-label" for="akPreset">Zrcalni deck</label>${sel('akPreset', PRESETS.map(p => [p.id, `${p.icon} ${p.name}`]), s.preset)}</div>
        <div class="mg-field"><label class="mg-label" for="akTime">Čas poteze</label>${sel('akTime', TIME_OPTS, s.time)}</div>
        <div class="mg-field"><label class="mg-label" for="akVit">Vitalnost</label>${sel('akVit', [[4000, '4000'], [6000, '6000']], s.vit)}</div>
        <div class="mg-field"><label class="mg-label" for="akBo">Tekma</label>${sel('akBo', [[1, 'ena igra'], [3, 'najboljši iz 3']], s.bo)}</div>
      </div>
      <p class="mg-small mg-muted" data-modeinfo style="margin:6px 0 0"></p>
      ${col.online ? '' : '<p class="mg-small mg-muted" style="margin:4px 0 0">Lastni decki delujejo samo s povezavo.</p>'}`;
      const info = { own: 'Vsak igra svoj deck iz zbirke (strežnik preveri karte). Zmaga prinese iskre.', preset: 'Vsak izbere enega od šestih prednastavljenih deckov. Zmaga prinese iskre.', mirror: 'Oba igrata isti deck.', sandbox: 'Poljubne karte (tudi peskovniški decki) — prijateljsko, brez nagrad.' };
      const upd = () => {
        const m = el.querySelector('#akMode').value;
        el.querySelector('[data-mirror]').classList.toggle('mg-hidden', m !== 'mirror');
        el.querySelector('[data-modeinfo]').textContent = info[m];
      };
      el.querySelector('#akMode').addEventListener('change', upd);
      upd();
      return () => ({ kind: 'duel', mode: el.querySelector('#akMode').value, preset: el.querySelector('#akPreset').value, time: +el.querySelector('#akTime').value, vit: +el.querySelector('#akVit').value, bo: +el.querySelector('#akBo').value });
    },
  });
}

function startMatch(root, version) {
  if (!R || R.bind) return;
  R.lobby?.destroy?.();
  R.lobby = null;
  A.show('<div data-duel></div>');
  const room = R.room;
  R.bind = bindMatch({
    room, root, version, el: A.app.querySelector('[data-duel]'),
    select: r => (r?.kind === 'duel' ? r.M : null), assign: (r, M) => ({ ...r, M }),
    onDone: (b, res) => duelResults(b, res),
  });
}

/* ------------------------------------------------------------ skupno: ena tekma (dvoboj ali par v turnirju) */
/**
 * Poveže tekmo M v stanju sobe z DuelClientom in DuelView.
 * o: { room, root, version, el, select, assign, onDone(b, res), pickDeck?(b) → deck|null, deckKind? }
 */
export function bindMatch(o) {
  const { hub, ui } = A;
  const room = o.room, myId = hub.userId;
  const M0 = o.select(o.root);
  const me = M0.seats.indexOf(myId), op = 1 - me;
  const b = { o, me, op, room, client: null, view: null, viewG: -1, done: false, leftAt: null, emotesOff: !!S.load('arkana:emotesOff', false), hashes: null, closed: false };
  const offs = [];
  const transport = {
    get: async () => { const s = await room.getState(); return { state: s.state, version: s.version }; },
    set: (state, v) => room.setState(state, { expectedVersion: v }),
  };
  const c = new DuelClient({
    transport, me, store, select: r => (r ? o.select(r) : null), assign: o.assign,
    hooks: {
      needDeck: () => pickDeck(b),
      lostPriv: () => { if (!b.lostShown) { b.lostShown = true; o.el.innerHTML = `<div class="mg-card mg-container" style="margin-top:20px"><h2 class="mg-title">Ni zasebnih podatkov tekme</h2><p>Ta tekma se je začela v drugem brskalniku ali napravi (zaveza decka je shranjena tam). Nadaljuj tam ali zapusti sobo.</p><button class="mg-btn" data-x>Zapusti</button></div>`; o.el.querySelector('[data-x]').onclick = () => o.onDone(b, { left: true }); } },
      onGameStart: () => { b.needView = true; },
      onMove: (_, m) => { if (b.view && b.viewG === c.engG) b.view.feed(m); },
      onUpdate: () => update(b),
      onError: e => { if (e.code !== 'conflict') ui.toast('Napaka v dvoboju: ' + (e.message || e), { icon: '⚠' }); },
      deckOk: (p, deck) => deckOk(b, p, deck),
    },
  });
  b.client = c;
  c.ingest(o.root, o.version, true);
  b.ingest = (state, version) => c.ingest(state, version);
  // emote
  offs.push(room.on('emote', (p, from) => {
    if (!b.view || p?.m !== c.M?.id) return;
    const seat = c.M?.seats.indexOf(from);
    if (seat < 0 || p?.m !== c.M?.id) return;
    if (seat === op && b.emotesOff) return;
    const t = EMOTES[p?.i | 0];
    if (t) b.view.showEmote(seat, t);
  }));
  // odhod nasprotnika
  const checkPresent = ps => {
    const M = c.M;
    if (!M || M.done || b.done) { b.leftAt = null; return; }
    const here = ps.some(x => x.id === M.seats[op]);
    if (here) { if (b.leftAt) { b.leftAt = null; ui.toast('Nasprotnik je spet tu.', { icon: '🔌' }); } }
    else if (!b.leftAt && !String(M.seats[op]).startsWith('bot:')) b.leftAt = Date.now();
    leaveBanner(b);
  };
  offs.push(room.onPlayers(checkPresent));
  b.tick = setInterval(async () => {
    if (b.closed) return;
    try { await c.tick(); } catch (e) { console.warn('[arkana] tick', e.code || e.message); }
    // varnostna mreža: zgrešen dogodek 'state' (zavihek v ozadju, izgubljen broadcast) → občasno preberi stanje
    if (!c.busy && Date.now() - (b.polled || 0) > 4000) {
      b.polled = Date.now();
      try {
        const s = await transport.get();
        // enaka verzija z drugačno vsebino: moj zapis je izgubil tekmo (offline zavihki) → prevzemi strežniško stanje
        if (!b.closed && !c.busy && (s.version > c.ver || (s.version === c.ver && JSON.stringify(s.state) !== JSON.stringify(c.root)))) c.ingest(s.state, s.version, true);
      } catch { /* */ }
    }
    leaveBanner(b);
    if (b.leftAt && Date.now() - b.leftAt > LEAVE_MS && !b.done && !c.busy) await forfeitLeft(b);
  }, 1000);
  b.destroy = () => { b.closed = true; clearInterval(b.tick); for (const f of offs) try { f(); } catch { /* */ } b.view?.destroy(); b.view = null; };
  waitScreen(b, 'Pripravljam dvoboj …');
  return b;
}

/** Nasprotnik je odšel za več kot 2 min: zmaga s predajo (trditev v dnevniku) ali konec tekme. */
async function forfeitLeft(b) {
  const c = b.client, s = c.state;
  if (s && s.winner == null && !c.G?.end) { await c.submit({ type: 'concede', p: b.op, claim: 'left' }); return; }
  await c.write(M2 => {
    if (M2.done) return false;
    const sc = scoreOf(M2);
    M2.done = { w: b.me, score: sc, left: true };
    return true;
  });
  c.kick();   // write ne sproži obdelave → brez tega se zaslon ne preklopi na rezultat
}

function leaveBanner(b) {
  let el = document.querySelector('.ak-leave');
  if (!b.leftAt || b.done || b.closed) { el?.remove(); return; }
  if (!el) { el = document.createElement('div'); el.className = 'ak-leave mg-card'; document.body.appendChild(el); }
  const left = Math.max(0, Math.ceil((LEAVE_MS - (Date.now() - b.leftAt)) / 1000));
  el.innerHTML = `🔌 Nasprotnik je izgubil povezavo. Če se ne vrne v <b>${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}</b>, zmagaš s predajo.`;
}

function waitScreen(b, text) {
  if (b.view) return;
  b.o.el.innerHTML = `<div class="mg-empty"><span class="mg-spin"></span> ${esc(text)}</div>`;
}

function update(b) {
  const c = b.client, M = c.M;
  if (b.closed || !M) return;
  if (M.done && !b.done) {
    b.done = true;
    leaveBanner(b);
    const sc = M.done.score || scoreOf(M);
    const res = { won: M.done.w === b.me, invalid: !!M.done.invalid, reason: M.done.reason || null, left: !!M.done.left, score: [sc[b.me], sc[b.op]], M };
    setTimeout(() => b.o.onDone(b, res), b.view ? 1400 : 0);
    return;
  }
  if (b.needView && c.state) { b.needView = false; makeView(b); }
  if (!b.view) {
    const G = c.G;
    if (!G) return;
    if (!G.setup[b.me]) waitScreen(b, 'Izberi deck …');
    else if (!G.setup[b.op]) waitScreen(b, 'Čakam, da nasprotnik izbere deck …');
    else waitScreen(b, 'Mešam karte …');
    return;
  }
  const G = c.G;
  if (G?.end && !b.endShown) {
    b.endShown = G;
    const sc = scoreOf(M);
    if (M.cfg.bo === 3) b.view.addLog(`Igra ${M.g + 1} končana · rezultat ${sc[b.me]} : ${sc[b.op]}. Preverjam zaveze …`, 'hl');
  }
  b.view.render();
}

function makeView(b) {
  const { ui } = A;
  const c = b.client, M = c.M, room = b.room;
  b.view?.destroy();
  b.endShown = null;
  const who = p => {
    const pl = room.players.find(x => x.id === M.seats[p]);
    return pl ? ui.who(pl, 'sm', { link: false }) : `<b>${esc(M.names[p] || 'Igralec')}</b>`;
  };
  const players = [0, 1].map(p => ({ name: M.names[p] || 'Igralec', who: who(p) }));
  b.o.el.innerHTML = '';
  const holder = document.createElement('div');
  b.o.el.appendChild(holder);
  if (M.cfg.bo === 3) holder.insertAdjacentHTML('beforebegin', `<div class="ak-bo mg-small">Igra ${M.g + 1} · najboljši iz 3 · ${scoreOf(M)[b.me]} : ${scoreOf(M)[b.op]}</div>`);
  b.viewG = c.engG;
  b.view = new DuelView(holder, {
    ui, mode: 'online', me: b.me, state: c.state, players, fast: A.settings().fast,
    emotes: EMOTES,
    emote: t => room.send('emote', { i: EMOTES.indexOf(t), m: M.id }),
    emotesOff: () => b.emotesOff,
    toggleEmotes: () => { b.emotesOff = !b.emotesOff; S.save('arkana:emotesOff', b.emotesOff); return b.emotesOff; },
    submit: a => c.submit(a),
    pending: () => !!c.G?.pend || c.applied < (c.G?.log.length || 0),
    deadline: () => c.deadline(),
    myClock: () => c.actors().includes(b.me),
    onFast: v => A.saveSettings({ fast: v }),
    onEnd: () => {},
  }).start();
  window.__arkana = b.view;
}

/* ------------------------------------------------------------ deck */
async function serverHashes(b) {
  if (!A.col.online) return null;
  if (b.hashes) return b.hashes;
  try {
    const r = await A.hub.arkana('match_reveal', { p_room: b.room.code });
    const op = (r.decks || []).find(d => d.user_id === b.client.M.seats[b.op]);
    b.hashes = { op: op?.hash || null, kind: op?.kind || null };
  } catch (e) { console.warn('[arkana] reveal', e.code || e.message); b.hashes = { op: null, err: true }; }
  return b.hashes;
}

/** Preverjanje razkritega decka po pravilih načina (null = v redu). */
async function deckOk(b, p, deck) {
  const M = b.client.M, mode = M.cfg.mode;
  const canon = canonDeck(deck);
  if (mode === 'mirror') { const P = presetById(M.cfg.preset); return P && canonDeck(P.list) === canon ? null : 'deck ni zrcalni'; }
  if (mode === 'preset' && !PRESETS.some(P => canonDeck(P.list) === canon)) return 'deck ni prednastavljen';
  if (p === b.me || mode === 'sandbox' || mode === 'mirror') return null;
  if (!A.col.online) return null;
  const h = await serverHashes(b);
  if (!h || h.err) return null;   // strežnik ni dosegljiv: preverjanje zaveze ostane
  if (!h.op) return 'deck ni zaklenjen na strežniku';
  return h.op === await sha256hex(canon) ? null : 'deck se ne ujema z zaklenjenim na strežniku';
}

const lockKind = mode => (mode === 'own' ? 'own' : mode === 'preset' ? 'preset' : mode === 'mirror' ? 'mirror' : mode === 'sealed' ? 'sealed' : null);

/** Zaklep decka na strežniku (online, razen peskovnika). */
export async function lockDeck(room, deck, mode) {
  const kind = lockKind(mode);
  if (!A.col.online || !kind) return true;
  const hash = await sha256hex(canonDeck(deck));
  await A.hub.arkana('lock_deck', { p_room: room.code, p_deck_hash: hash, p_deck: deck, p_kind: kind });
  return true;
}

function deckChoices(mode) {
  const own = A.loadDecks();
  const pre = PRESETS.map(p => ({ key: 'p:' + p.id, name: p.name, icon: p.icon, cards: p.list, desc: p.desc }));
  if (mode === 'preset') return pre;
  if (mode === 'own') return own.filter(d => d.own && checkDeck(d.cards).ok && (A.deckMissing(d) || []).length === 0).map(d => ({ key: 'd:' + d.id, name: d.name, icon: '📗', cards: d.cards, desc: `${d.cards.length} kart iz zbirke` }));
  return [...pre, ...own.filter(d => checkDeck(d.cards).ok).map(d => ({ key: 'd:' + d.id, name: d.name, icon: d.own ? '📗' : '🧪', cards: d.cards, desc: `${d.cards.length} kart` }))];
}

async function pickDeck(b) {
  if (b.picking || b.closed) return;
  b.picking = true;
  const { ui } = A;
  const c = b.client, M = c.M, mode = M.cfg.mode;
  try {
    let deck = null, meta = {};
    if (b.o.pickDeck) { deck = await b.o.pickDeck(b); meta = { kind: 'sealed' }; }
    else if (mode === 'mirror') { const P = presetById(M.cfg.preset); deck = P.list.slice(); meta = { key: 'p:' + P.id, name: P.name }; }
    else {
      const list = deckChoices(mode);
      if (!list.length) {
        await ui.modal({ title: 'Ni veljavnega decka', html: '<p>Za ta dvoboj potrebuješ deck iz svoje zbirke (30–40 kart, vse v zbirki). Sestavi ga v zaslonu »Decki« in se vrni v sobo.</p>' });
        b.o.onDone(b, { left: true, noDeck: true });
        return;
      }
      const last = S.load('arkana:onlineDeck', null);
      const pick = await ui.modal({
        title: `Izberi deck · ${MODE_NAME[mode]}`, wide: true,
        html: `<div class="ak-pick">${list.map(d => `<button data-k="${esc(d.key)}" class="${d.key === last ? 'is-on' : ''}"><b>${d.icon} ${esc(d.name)}</b><small>${esc(d.desc || '')}</small></button>`).join('')}</div>`,
        actions: [{ label: 'Zapusti sobo', value: '__leave' }],
        onOpen: (box, close) => box.addEventListener('click', e => { const x = e.target.closest('[data-k]'); if (x) close(x.dataset.k); }),
      });
      if (!pick || pick === '__leave') { b.o.onDone(b, { left: true }); return; }
      const d = list.find(x => x.key === pick);
      S.save('arkana:onlineDeck', pick);
      deck = d.cards.slice(); meta = { key: d.key, name: d.name };
    }
    if (!deck) return;
    try { await lockDeck(b.room, deck, mode); }
    catch (e) {
      SND.play('error');
      ui.toast(errMsg(e), { icon: '⚠' });
      b.picking = false;
      if (e.code === 'already_locked' || e.message === 'already_locked') return;
      setTimeout(() => pickDeck(b), 400);
      return;
    }
    c.setDeck(deck, meta);
  } finally { b.picking = false; }
}

/* ------------------------------------------------------------ rezultati dvoboja */
/** »1 igra preverjena«, »2 igri preverjeni«, »3 igre preverjene«, »5 iger preverjenih«. */
const verifiedText = n => `${n} ${[, 'igra preverjena', 'igri preverjeni', 'igre preverjene', 'igre preverjene'][n % 100] || 'iger preverjenih'}`;

async function duelResults(b, res) {
  const { hub, ui } = A;
  const room = b.room;
  b.destroy();
  if (res.left && !res.M) { await leaveRoom(); duelHome(); return; }
  const M = res.M, mode = M.cfg.mode;
  A.show(`<section class="ak-screen mg-container ak-results"><div class="mg-empty"><span class="mg-spin"></span> Zapisujem rezultat …</div></section>`);
  const out = await recordMatch({ M, me: b.me, res, room, mode });
  if (!R) return;
  const sc = res.score;
  const head = res.invalid ? '⚠' : res.won ? '🏆' : '🌑';
  const title = res.invalid ? 'Tekma je neveljavna' : res.won ? 'Zmaga!' : 'Poraz';
  const why = res.invalid ? `Preverjanje po koncu ni uspelo (${esc(res.reason || 'neznano')}). Rezultat ne šteje, nagrad ni — opozorilo vidita oba igralca.`
    : res.left ? (res.won ? 'Nasprotnik je zapustil dvoboj.' : 'Zapustil si dvoboj.') : '';
  A.show(`<section class="ak-screen mg-container ak-results">
    <div class="mg-card" style="text-align:center">
      <div style="font-size:54px">${head}</div>
      <h2 class="mg-title" style="margin:0">${title}</h2>
      <p class="mg-muted">${esc(M.names[b.me])} ${sc[0]} : ${sc[1]} ${esc(M.names[b.op])} · ${esc(MODE_NAME[mode] || '')}${M.cfg.bo === 3 ? ' · najboljši iz 3' : ''}</p>
      ${why ? `<p class="${res.invalid ? 'mg-error' : ''}">${why}</p>` : ''}
      ${!res.invalid ? `<p class="mg-small">${verifiedText(M.games.filter(G => G.verdict?.every(v => v === 'ok')).length)} ✓ (zaveze, deck, vse poteze)</p>` : ''}
      ${out.lines.map(l => `<p class="mg-small">${l}</p>`).join('')}
      <div class="mg-row" style="justify-content:center;gap:8px;flex-wrap:wrap">
        ${room.isHost ? '<button class="mg-btn mg-btn--pink" data-go="again">↻ Revanša</button>' : '<span class="mg-small mg-muted" data-wait>Revanšo začne host.</span>'}
        <button class="mg-btn mg-btn--ghost" data-go="leave">Zapusti sobo</button>
      </div>
    </div>
  </section>`);
  A.app.querySelector('.ak-results').addEventListener('click', async e => {
    const x = e.target.closest('[data-go]');
    if (!x) return;
    if (x.dataset.go === 'again') { try { await room.setStatus('lobby'); } catch (er) { ui.toast(errMsg(er), { icon: '⚠' }); } }
    if (x.dataset.go === 'leave') { await leaveRoom(); duelHome(); }
  });
  if (R) R.bind = null;
}

/** Statistika, poročilo huba, Elo, nagrada, tedenska lestvica in dosežki — enkrat na tekmo (tudi po osvežitvi). */
export async function recordMatch({ M, me, res, room, mode, sealed = false }) {
  const { hub, col } = A;
  const key = `arkana:duel:${M.id}:rep:${me}`;
  const lines = [];
  const prev = S.load(key, null);
  if (prev) return prev;
  const out = { lines };
  S.save(key, { lines: ['Rezultat je že zapisan.'] });
  A.recordOnline({ won: res.won && !res.invalid, invalid: res.invalid, sandbox: mode === 'sandbox', sealed });
  if (!res.invalid) {
    try { await hub.reportGame({ won: res.won, players: 2, score: res.won ? 1 : 0 }); } catch (e) { console.warn('[arkana] report', e); }
    try { await hub.awardXp(res.won ? 40 : 20, res.won ? 'zmaga online' : 'dvoboj online'); } catch { /* */ }
  }
  const server = col.online && mode !== 'sandbox';
  if (server) {
    try {
      const rt = await hub.arkana('match_end', { p_room: room.code, p_result: res.invalid ? 'invalid' : res.won ? 'win' : 'loss' });
      S.save(`arkana:rating:${hub.userId}`, rt);
      // ocena se posodobi, ko konec javita oba; če je nasprotnik še ni, ponovi klic (idempotenten) čez nekaj sekund
      if (!res.invalid) {
        const again = (ms, n) => setTimeout(async () => {
          try { const r2 = await hub.arkana('match_end', { p_room: room.code, p_result: res.won ? 'win' : 'loss' }); S.save(`arkana:rating:${hub.userId}`, r2); if (r2.games === rt.games && n > 0) again(ms * 2, n - 1); } catch { /* */ }
        }, ms);
        again(5000, 2);
      }
      lines.push(`⚖ Ocena: <b>${rt.rating}</b> · ta teden ${rt.week_wins} ${rt.week_wins === 1 ? 'zmaga' : 'zmag'}`);
      if (res.won && !res.invalid) try { await hub.submitScore(rt.week_wins, { seed: 'dvoboj:' + rt.week }); } catch { /* */ }
    } catch (e) { console.warn('[arkana] match_end', e.code || e.message); }
    if (res.won && !res.invalid && !sealed && (mode === 'own' || mode === 'preset')) {   // zrcalni in peskovnik brez isker
      try {
        const g = await hub.arkana('reward', { p_kind: 'duel', p_level: room.code });
        A.applyState(g);
        lines.push(g.granted ? `✦ +${g.granted} isker za zmago` : g.reason === 'daily_limit' ? 'Dnevna meja nagrad za dvoboje je dosežena (5 na dan).' : g.reason === 'same_opponent' ? 'Proti istemu nasprotniku sta danes nagrajeni le 2 zmagi.' : '');
      } catch (e) { lines.push(e.code === 'disputed' ? 'Nasprotnik rezultata ne priznava — brez nagrade.' : 'Nagrade ni bilo mogoče prevzeti.'); console.warn('[arkana] nagrada', e.code || e.message); }
    }
  } else if (!res.invalid && mode !== 'sandbox' && res.won) {
    // brez strežnika: tedenska lestvica le lokalno (na časten način)
    const wk = weekSeed(hub), k = `arkana:week:${hub.userId || 'anon'}`;
    const w = S.load(k, null);
    const n = (w?.wk === wk ? w.n : 0) + 1;
    S.save(k, { wk, n });
    try { await hub.submitScore(n, { seed: wk }); } catch { /* */ }
  }
  if (mode === 'sandbox') lines.push('Peskovnik: prijateljski dvoboj brez nagrad.');
  const fin = { lines: lines.filter(Boolean) };
  S.save(key, fin);
  return fin;
}
