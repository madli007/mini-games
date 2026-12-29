/* =====================================================================
   ARKANA — dvoboj s prijatelji (soba 1v1 ali 2v2 — manjkajoče igralce zamenjajo boti): lobby, izbira in zaklep decka, DuelClient ↔ DuelView,
   časovnik, emote, odhod nasprotnika, rezultati (iskre, Elo, tedenska lestvica, dosežki).
   Paketni turnir (solo in v sobi) je v ui/sealed.js, turnirski večer v ui/vecer.js; skupni del (bindMatch, bindWatch)
   uporabljata oba.
   TV in gledalci (prompt 99): naprava (hub.device) in igralec, ki izbere »Gledam« (room.setWatching), nista sedež —
   bindWatch: DuelClient brez sedeža (me = -1) + DuelView mode 'tv' (javni pogled, brez rok). Telefon igralca ima
   postavitev »krmilnik« (privzeto, ko je v sobi TV). Emote iz publike (CROWD, 1 na 5 s), zaslon rezultatov s statistiko.

   initOnline(A) dobi odvisnosti iz game.js: { hub, ui, app, show, menu, loadDecks, deckMissing, col, unlock,
   settings, saveSettings, recordOnline, applyState }.
   ===================================================================== */
import { DuelClient, newMatch, scoreOf, teamIn, LEAVE_MS, isoWeek } from '../online/duel-client.js';
import { chooseAction } from '../bot/bot.js';
import { rngFrom } from '../engine/rng.js';
import { sha256hex, canonDeck } from '../engine/hidden.js';
import { checkDeck, teamOf } from '../engine/game.js';
import { DuelView } from './board.js';
import { PRESETS, presetById } from '../decks/presets.js';
import { deckGridHTML } from './deckcard.js';
import { CARD } from '../cards/index.js';
import { esc, cardHTML } from './card.js';
import * as SND from '../sound.js';
import * as MUS from '../music.js';
import * as S from '../../../shared/storage.js';

export const EMOTES = ['Pozdravljen!', 'Dobra poteza!', 'Hm …', 'Ups', 'Dober dvoboj'];
export const MODE_NAME = { own: 'Lastni decki', preset: 'Prednastavljeni decki', mirror: 'Zrcalni dvoboj', sandbox: 'Peskovnik', sealed: 'Paketni turnir' };
/** Hitri znaki soigralcu v 2v2 (vidi jih le soigralec). Nasprotnika sta po vrstnem redu sedežev, zato velja isto za oba. */
const oppSeats = (M, p) => M.seats.map((_, q) => q).filter(q => teamIn(M, q) !== teamIn(M, p));
const signalsFor = (M, p) => [...oppSeats(M, p).map(q => `⚔ Napadi: ${M.names[q]}`), '🪤 Imam zanko', '🛡 Varuj me', '⏳ Čakam', '👍 Dobro!'];
const LEVEL_NAME = { vajenec: 'Vajenec', vesc: 'Vešč', mojster: 'Mojster' };
const BOT_NICK = ['Škrat Bine', 'Vila Zala', 'Povodni Jaka', 'Vešča Neža'];
/** Sedeži 2v2 (A1, B1, A2, B2) za igralce po vrstnem redu prihoda. */
const PAIRS = { skupaj: [0, 2, 1, 3], nasproti: [0, 1, 2, 3] };
const TIME_OPTS = [[60, '60 s'], [90, '90 s'], [180, '180 s'], [0, 'brez']];
/** Mesta za gledalce v sobi dvoboja (sedeži ostanejo 2 / 4; naprave ne štejejo v max_players). */
export const WATCH_SLOTS = 6;
/** Emote iz publike (gledalci na telefonih), največ 1 na CROWD_GAP ms. */
export const CROWD = ['👏 Bravo!', '😱 Uf!', '🔥 Še!', '😂 Haha', '🍿 Napeto!'];
const CROWD_GAP = 5000;
/** Postavitev telefona: 'krmilnik' | 'navadno' | null (samodejno: krmilnik, ko je v sobi TV). */
export const layoutPref = () => S.load('arkana:layout', null);
export const setLayoutPref = v => S.save('arkana:layout', v);
const ctrlOn = room => (layoutPref() ? layoutPref() === 'krmilnik' : room.players.some(p => p.device));
export const store = { load: (k, d) => S.load(k, d), save: (k, v) => S.save(k, v) };

export const weekSeed = hub => 'dvoboj:' + isoWeek(hub.dailySeed());

const ERR = {
  room_full: 'Soba je polna.', room_started: 'Dvoboj v tej sobi se je že začel.', room_not_found: 'Soba s to kodo ne obstaja.',
  not_owned: 'V zbirki nimaš vseh kart tega decka.', not_preset: 'Deck se ne ujema s prednastavljenim.', already_locked: 'Deck za to tekmo je že zaklenjen.',
  not_in_room: 'Nisi v tej sobi.', bad_hash: 'Napaka pri zaklepu decka.',
  not_sealed: 'Deck se ne ujema s tvojim turnirskim deckom.', too_many_copies: 'Preveč izvodov iste karte.', bad_size: 'Deck ima napačno število kart.',
  draft_started: 'Draft se je že začel brez tebe — vstopnine nisi plačal.', no_draft: 'Draft se še ni začel.', not_seated: 'Za to mizo ne sediš.', bad_card: 'Te karte ni več v paketku.',
  no_ticket: 'Nimaš vstopnice.', weekly_limit: 'Ta teden si porabil vse vstope v paketni turnir.', already_active: 'Paketni turnir že igraš.',
  too_many_rooms: 'Preveč odprtih sob — počakaj nekaj minut.', already_done: 'Ta turnir je že končan.', already_playing: 'Deck po prvem dvoboju ni več mogoče spremeniti.', not_in_pool: 'Karta ni v tvojem bazenu.',
  not_enough_iskre: 'Premalo isker.', disputed: 'Nasprotnik rezultata ne priznava.', too_fast: 'Prehitro — poskusi čez nekaj sekund.',
};
export const errMsg = e => ERR[e?.code] || ERR[e?.message] || e?.message || 'Napaka';

let A = null;
export function initOnline(api) { A = api; }

/* ------------------------------------------------------------ vstop */
export function duelHome() {
  const { hub, ui, col } = A;
  if (hub.device) { tvHome(); return; }
  const rt = S.load(`arkana:rating:${hub.userId || 'anon'}`, null);
  A.show(`<section class="ak-screen mg-container ak-online">
    <div class="mg-row" style="justify-content:space-between"><button class="mg-btn mg-btn--ghost mg-btn--small" data-go="back">← Meni</button>
      ${rt ? `<span class="mg-badge mg-badge--cyan" title="Ocena dvobojev (Elo)">⚖ Ocena ${rt.rating} · ${rt.wins}/${rt.games} zmag</span>` : ''}</div>
    <div class="mg-card mg-stack">
      <h2 class="mg-title" style="margin:0">⚔ Dvoboj s prijatelji</h2>
      <p class="mg-muted" style="margin:0">Ustvari sobo in pošlji kodo prijatelju. Karte v roki in vrstni red decka ostanejo skrite: vsak igralec se na začetku zaveže svojemu decku, po koncu pa se vse preveri.</p>
      <div class="mg-row" style="gap:8px;flex-wrap:wrap">
        <button class="mg-btn mg-btn--pink" data-go="create">➕ Soba 1 proti 1</button>
        <button class="mg-btn mg-btn--green" data-go="create2">👥 Soba 2 proti 2</button>
        <form class="mg-row" data-join style="gap:6px"><input class="mg-input mg-input--code" maxlength="4" placeholder="KODA" aria-label="Koda sobe" style="width:110px"><button class="mg-btn mg-btn--cyan">Pridruži se</button></form>
      </div>
      <p class="mg-small mg-muted" style="margin:0"><b>2 proti 2:</b> ekipa si deli vitalnost, vsak ima svoje polje, roko in deck. Prazna mesta zasedejo boti, zato lahko začneš že sam ali v dvoje.</p>
      ${col.online ? '' : '<p class="mg-small mg-muted" style="margin:0">Brez povezave: na voljo so prednastavljeni, zrcalni in peskovniški dvoboji (v več zavihkih). Lastni decki in paketni turnir delujejo samo s povezavo.</p>'}
    </div>
    <div class="mg-card mg-stack">
      <h3 class="mg-title" style="margin:0">🏆 Turnirski večer</h3>
      <p class="mg-muted" style="margin:0">Turnir za 3–10 prijateljev, vsak s svojim deckom. Dvoboji kroga tečejo hkrati, lestvica in razpored se vodita sama, na koncu finale. TV je neobvezen.</p>
      <div class="mg-row" style="gap:8px;flex-wrap:wrap"><button class="mg-btn mg-btn--pink" data-go="evening">🏆 Nov večer</button></div>
      ${A.eveningHistory?.() || ''}
    </div>
    <div class="mg-card mg-stack">
      <h3 class="mg-title" style="margin:0">🎁 Paketni turnir</h3>
      ${col.online
        ? `<p class="mg-muted" style="margin:0">Odpri 6 svežih paketkov, sestavi deck iz bazena (+ karte Osnove) in odigraj 3 dvoboje. Vse karte bazena ostanejo tebi, zmage prinesejo iskre.</p>
           <div class="mg-row" style="gap:8px;flex-wrap:wrap"><button class="mg-btn mg-btn--primary" data-go="sealed">🎁 Solo turnir</button><button class="mg-btn" data-go="sealedRoom">👥 Turnir s prijatelji</button></div>`
        : '<p class="mg-muted" style="margin:0">Paketni turnir deluje samo s povezavo.</p>'}
    </div>
    <div class="mg-card mg-stack">
      <h3 class="mg-title" style="margin:0">🔁 Draft</h3>
      <p class="mg-muted" style="margin:0">Odpri paketek, vzemi eno karto, ostanek podaj sosedu. Iz 30 izbranih kart sestaviš deck in odigraš turnir. Zbirke ne potrebuješ.${col.online ? ' Draft s prijatelji ima isto vstopnino, tedensko mejo in nagrade kot paketni turnir; vadba je brezplačna.' : ' Brez povezave je draft vadba: karte ne gredo v zbirko in isker ni.'}</p>
      <div class="mg-row" style="gap:8px;flex-wrap:wrap"><button class="mg-btn mg-btn--primary" data-go="draftSolo">${A.hasDraft?.() ? '▶ Nadaljuj vadbeni draft' : '🤖 Vadbeni draft z boti'}</button>${col.online || hub.offline ? '<button class="mg-btn" data-go="draftRoom">👥 Draft s prijatelji</button>' : ''}</div>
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
    if (go === 'create') createDuel(1);
    if (go === 'create2') createDuel(2);
    if (go === 'evening') A.createEvening();
    if (go === 'sealed') A.sealedSolo();
    if (go === 'sealedRoom') createRoom({ kind: 'sealed', pref: 'ko' }, 8);
    if (go === 'draftSolo') A.draftSolo();
    if (go === 'draftRoom') createRoom(DRAFT_ROOM, 8);
  });
}

const DRAFT_ROOM = { kind: 'draft', pref: 'ko', level: 'vesc', watch: true };
/** Soba dvoboja 1v1 (n = 1) ali 2v2 (n = 2) z mesti za gledalce. */
function createDuel(n) {
  const { col } = A;
  if (n === 1) createRoom({ kind: 'duel', mode: col.online ? 'own' : 'preset', time: 90, vit: 4000, bo: 1, preset: PRESETS[0].id, watch: true }, 2 + WATCH_SLOTS);
  else createRoom({ kind: '2v2', mode: 'preset', time: 90, vit: 6000, bot: 'vesc', pairs: 'skupaj', watch: true }, 4 + WATCH_SLOTS);
}

/** TV naprava (hub.device): samo ustvari sobo ali se pridruži kot zaslon. */
function tvHome() {
  A.show(`<section class="ak-screen mg-container ak-online ak-tvhome">
    <div class="mg-card mg-stack" style="text-align:center">
      <h2 class="mg-title" style="margin:0">📺 Arkana na velikem zaslonu</h2>
      <p class="mg-muted" style="margin:0">Ta naprava je miza: pokaže dvoboj v velikem, igralci igrajo na telefonih. Karte v roki ostanejo skrite.</p>
      <div class="mg-row" style="gap:10px;flex-wrap:wrap;justify-content:center">
        <button class="mg-btn mg-btn--pink mg-btn--big" data-go="create">➕ Soba 1 proti 1</button>
        <button class="mg-btn mg-btn--green mg-btn--big" data-go="create2">👥 Soba 2 proti 2</button>
        <button class="mg-btn mg-btn--primary mg-btn--big" data-go="evening">🏆 Turnirski večer</button>
        <button class="mg-btn mg-btn--big" data-go="draftRoom">🔁 Draft</button>
      </div>
      <form class="mg-row" data-join style="gap:6px;justify-content:center"><input class="mg-input mg-input--code" maxlength="4" placeholder="KODA" aria-label="Koda sobe" style="width:130px"><button class="mg-btn mg-btn--cyan">Pokaži sobo</button></form>
      <p class="mg-small mg-muted" style="margin:0">Igralci se pridružijo s kodo ali QR kodo na telefonu. Kdor ne igra, lahko izbere »👀 Gledam«.</p>
    </div>
  </section>`);
  const root = A.app.querySelector('.ak-tvhome');
  root.querySelector('[data-join]').addEventListener('submit', e => { e.preventDefault(); const c = e.target.querySelector('input').value.trim().toUpperCase(); if (c) joinRoom(c); });
  root.addEventListener('click', e => {
    const b = e.target.closest('[data-go]');
    if (!b) return;
    SND.unlock(); SND.play('click');
    if (b.dataset.go === 'evening') { A.createEvening(); return; }
    if (b.dataset.go === 'draftRoom') { createRoom(DRAFT_ROOM, 8); return; }
    createDuel(b.dataset.go === 'create2' ? 2 : 1);
  });
}

export async function createRoom(settings, maxPlayers) {
  try { enterRoom(await A.hub.createRoom({ maxPlayers, settings })); }
  catch (e) { A.ui.toast(errMsg(e), { icon: '⚠' }); }
}

export async function joinRoom(code) {
  const { hub, ui } = A;
  try { enterRoom(await hub.joinRoom(code, { watch: true })); }   // med dvobojem le kot gledalec (settings.watch)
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
  if (['sealed', 'draft'].includes((room.settings || {}).kind)) { A.sealedRoom(room); return; }
  if ((room.settings || {}).kind === 'vecer') { A.eveningRoom(room); return; }
  R = { room, bind: null, lobby: null, offs: [] };
  const me = A.hub.userId;
  // sedež ali gledalec: kdor ni v M.seats (TV, »Gledam«, pozen prihod), gleda
  const begin = (st, ver) => (st.M.seats.includes(me) ? startMatch(st, ver) : startWatch(st, ver));
  if (!A.hub.device && S.load(watchKey(room), false, 'session')) { try { await room.setWatching(true); } catch { /* */ } }
  // varnostna mreža v lobbyju: če zgrešim dogodek 'state' ob začetku tekme, jo najdem z branjem vsake 4 s
  const poll = setInterval(async () => {
    if (!R || R.room !== room || R.bind) return;
    try {
      const s = await room.getState();
      const M = s?.state?.kind === 'duel' ? s.state.M : null;
      if (R && !R.bind && M && !M.done) begin(s.state, s.version);
    } catch { /* */ }
  }, 4000);
  R.offs.push(() => clearInterval(poll));
  R.offs.push(A.watchTv(room));
  R.offs.push(room.on('state', ({ state, version }) => {
    if (state?.kind !== 'duel') return;
    if (R?.bind) R.bind.ingest(state, version);
    else if (state.M && !state.M.done) begin(state, version);
  }));
  // »Znova« s telefona, ko je host TV ali gledalec (le host sme vrniti sobo v lobby)
  R.offs.push(room.on('ak-start', (_, from) => {
    const seats = room.seatPlayers();
    if (room.isHost && room.status === 'lobby' && seats.some(p => p.id === from) && seats.length >= (room.settings?.kind === '2v2' ? 1 : 2)) room.start(room.settings).catch(() => {});
  }));
  R.offs.push(room.on('ak-again', (_, from) => {
    if (room.isHost && room.status !== 'lobby' && room.seatPlayers().some(p => p.id === from)) room.setStatus('lobby').catch(() => {});
  }));
  R.offs.push(room.on('status', s => { if (s === 'lobby' && R && !R.lobby) { R.bind?.destroy(); R.bind = null; lobby(); } }));
  R.offs.push(room.on('kicked', () => { A.ui.toast('Host te je odstranil iz sobe.', { icon: '🚪' }); leaveRoom(); A.menu(); }));
  R.offs.push(room.onStart(async settings => {
    if (!room.isHost) return;
    if (settings.kind === '2v2') { await startTeams(room, settings); return; }
    const ps = room.seatPlayers().slice(0, 2);   // TV in gledalci niso sedež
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
  if (s?.state?.kind === 'duel' && s.state.M && (room.status === 'playing' || room.status === 'finished')) {
    if (s.state.M.seats.includes(me)) { startMatch(s.state, s.version); return; }
    if (!s.state.M.done) { startWatch(s.state, s.version); return; }
  }
  lobby();
}

/** Host: začetek 2v2 — sedeži po izbranih parih, prazna mesta boti z naključnimi prednastavljenimi decki. */
async function startTeams(room, st) {
  let ps = room.seatPlayers().slice(0, 4);
  if (st.pairs === 'zreb') ps = ps.map(p => [Math.random(), p]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
  const map = PAIRS[st.pairs] || PAIRS.skupaj;
  const seats = Array(4).fill(null), names = Array(4).fill(null), bots = Array(4).fill(null);
  ps.forEach((p, i) => { seats[map[i]] = p.id; names[map[i]] = p.nickname || 'Igralec'; });
  const pool = PRESETS.slice().sort(() => Math.random() - 0.5);
  for (let q = 0; q < 4; q++) if (!seats[q]) {
    const P = pool.pop();
    seats[q] = 'bot:' + q; names[q] = BOT_NICK[q];
    bots[q] = { level: LEVEL_NAME[st.bot] ? st.bot : 'vesc', preset: P.id, deck: P.list.slice() };
  }
  try {
    const { version } = await room.getState();
    const M = newMatch({ id: `${room.code}-${Date.now().toString(36)}`, seats, names, bots, cfg: { mode: st.mode, time: st.time, vit: st.vit || 6000, bo: 1 } });
    await room.setState({ kind: 'duel', M }, { expectedVersion: version });
  } catch (e) { console.warn('[arkana] začetek 2v2', e.code || e.message); }
}

function lobbyTeams() {
  const { ui, col } = A;
  const room = R.room;
  A.show(`<section class="ak-screen mg-container"><div data-lobby></div>
    <p class="mg-small mg-muted">Vrstni red potez: ekipa A, ekipa B, ekipa A, ekipa B. V prvem krogu nihče ne napada. Z zankami in hitrimi uroki lahko zaščitiš tudi soigralca. Če igralec zapusti dvoboj za več kot 2 minuti ali se preda, je to poraz njegove ekipe.</p></section>`);
  R.lobby = ui.lobby(A.app.querySelector('[data-lobby]'), room, {
    minPlayers: 1, title: '👥 2 proti 2', ...lobbyWatch(room),
    onLeave: () => { leaveRoom(); duelHome(); },
    settingsForm(el) {
      const s = { mode: 'preset', time: 90, vit: 6000, bot: 'vesc', pairs: 'skupaj', ...(room.settings || {}) };
      const modes = ['preset', 'own', 'sandbox'].filter(m => m !== 'own' || col.online);
      const sel = (id, opts, v) => `<select class="mg-select" id="${id}">${opts.map(([k, l]) => `<option value="${k}" ${String(k) === String(v) ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>`;
      el.innerHTML = `<div class="mg-grid mg-grid--2" style="gap:10px">
        <div class="mg-field"><label class="mg-label" for="ak2Mode">Decki</label>${sel('ak2Mode', modes.map(m => [m, MODE_NAME[m]]), s.mode)}</div>
        <div class="mg-field"><label class="mg-label" for="ak2Pairs">Ekipi</label>${sel('ak2Pairs', [['skupaj', 'prva dva skupaj'], ['nasproti', 'prva dva nasproti'], ['zreb', 'žreb']], s.pairs)}</div>
        <div class="mg-field"><label class="mg-label" for="ak2Bot">Boti na praznih mestih</label>${sel('ak2Bot', Object.entries(LEVEL_NAME), s.bot)}</div>
        <div class="mg-field"><label class="mg-label" for="ak2Time">Čas poteze</label>${sel('ak2Time', TIME_OPTS, s.time)}</div>
        <div class="mg-field"><label class="mg-label" for="ak2Vit">Vitalnost ekipe</label>${sel('ak2Vit', [[4000, '4000'], [6000, '6000'], [8000, '8000']], s.vit)}</div>
      </div>
      <p class="mg-small mg-muted" style="margin:6px 0 0">Iskre za zmago so kot v dvoboju (dnevna meja), če je v nasprotni ekipi vsaj en človek. Peskovnik je brez nagrad.</p>`;
      const v = id => el.querySelector('#' + id).value;
      return () => ({ kind: '2v2', watch: true, mode: v('ak2Mode'), pairs: v('ak2Pairs'), bot: v('ak2Bot'), time: +v('ak2Time'), vit: +v('ak2Vit') });
    },
  });
  wrapLobby(room);
}

/** Možnosti lobbyja za TV in gledalce: gumb »Gledam«, »Ta naprava je samo zaslon«; TV dobi velik lobby. */
export const watchKey = room => 'arkana:watch:' + room.code;
/** Host je TV: prvi igralec na sedežu lahko začne dvoboj s telefona (host ga začne z nastavitvami sobe). */
function wrapLobby(room) {
  const L = R.lobby, el = A.app.querySelector('[data-lobby]');
  if (!L || !el) return;
  const box = document.createElement('div');
  box.className = 'ak-askstart';
  el.after(box);
  const upd = () => { box.innerHTML = askAgain(room) && !room.watching ? '<button class="mg-btn mg-btn--primary mg-btn--big" data-askstart>▶ Začni dvoboj</button><p class="mg-small mg-muted" style="margin:4px 0 0">Host sobe je TV — dvoboj lahko začneš s telefona.</p>' : ''; };
  upd();
  const off = room.onPlayers(upd);
  box.addEventListener('click', e => { if (e.target.closest('[data-askstart]')) { SND.play('click'); room.send('ak-start'); } });
  R.lobby = { ...L, destroy: () => { off(); box.remove(); L.destroy?.(); } };
}
export function lobbyWatch(room) {
  document.body.classList.toggle('ak-tvlobby', !!A.hub.device);
  return { watch: true, tvDevice: true, onWatch: on => S.save(watchKey(room), on, 'session') };
}

function lobby() {
  const { ui, col } = A;
  const room = R.room;
  if (room.settings?.kind === '2v2') { lobbyTeams(); return; }
  A.show(`<section class="ak-screen mg-container"><div data-lobby></div>
    <p class="mg-small mg-muted">Po začetku vsak izbere svoj deck. Med dvobojem igralec ne vidi nasprotnikove roke in decka; ${A.hub.offline ? 'igra se' : 'strežnik zaklene deck, igra pa se'} po koncu preveri iz zavez obeh igralcev.</p></section>`);
  R.lobby = ui.lobby(A.app.querySelector('[data-lobby]'), room, {
    minPlayers: 2, title: '⚔ Dvoboj', ...lobbyWatch(room),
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
      const info = { own: 'Vsak igra svoj deck iz zbirke (strežnik preveri karte). Zmaga prinese iskre.', preset: 'Vsak izbere enega od osmih prednastavljenih deckov. Zmaga prinese iskre.', mirror: 'Oba igrata isti deck.', sandbox: 'Poljubne karte (tudi peskovniški decki) — prijateljsko, brez nagrad.' };
      const upd = () => {
        const m = el.querySelector('#akMode').value;
        el.querySelector('[data-mirror]').classList.toggle('mg-hidden', m !== 'mirror');
        el.querySelector('[data-modeinfo]').textContent = info[m];
      };
      el.querySelector('#akMode').addEventListener('change', upd);
      upd();
      return () => ({ kind: 'duel', watch: true, mode: el.querySelector('#akMode').value, preset: el.querySelector('#akPreset').value, time: +el.querySelector('#akTime').value, vit: +el.querySelector('#akVit').value, bo: +el.querySelector('#akBo').value });
    },
  });
  wrapLobby(room);
}

function startMatch(root, version) {
  if (!R || R.bind) return;
  R.lobby?.destroy?.();
  R.lobby = null;
  document.body.classList.remove('ak-tvlobby');
  A.show('<div data-duel></div>');
  const room = R.room;
  R.bind = bindMatch({
    room, root, version, el: A.app.querySelector('[data-duel]'),
    select: r => (r?.kind === 'duel' ? r.M : null), assign: (r, M) => ({ ...r, M }),
    onDone: (b, res) => duelResults(b, res),
  });
}

/** Gledalec (TV, »Gledam«, pozen prihod): miza brez rok, nič ne piše. */
function startWatch(root, version) {
  if (!R || R.bind) return;
  R.lobby?.destroy?.();
  R.lobby = null;
  document.body.classList.remove('ak-tvlobby');
  A.show('<div data-duel></div>');
  R.bind = bindWatch({ room: R.room, root, version, el: A.app.querySelector('[data-duel]') });
}

/* ------------------------------------------------------------ statistika tekme (rezultati, TV) */
export const newStats = n => ({ hit: Array(n).fill(null), best: Array(n).fill(null), dealt: Array(n).fill(0), played: Array(n).fill(0), lost: Array(n).fill(0) });
/** Doda potezo m (onMove) v statistiko: najmočnejše bitje (osnovni NAP), zadana škoda (in največ v eni potezi), odigrane karte, izgubljena bitja. */
export function addStats(st, m) {
  const a = m.a, s = m.next;
  const hit = {};   // škoda te poteze po igralcih: { d, c: karta }
  for (const e of m.events || []) {
    if ((e.t === 'summon' && !e.down) || e.t === 'reveal') {
      const id = s.cards[e.uid]?.id, d = id && CARD[id], p = s.cards[e.uid]?.owner;
      if (d?.type === 'bitje' && p != null && st.best[p] !== undefined && (!st.best[p] || d.atk > st.best[p].atk)) st.best[p] = { id, atk: d.atk };
    }
    if (e.t === 'damage') {
      // škodo je zadal lastnik vira (potezo lahko sproži tudi nasprotnik, ko se odpove odzivu)
      const src = s.cards[e.src], by = src?.owner ?? a?.p;
      if (by != null && teamOf(s, e.p) !== teamOf(s, by)) { st.dealt[by] += e.amount | 0; const h = (hit[by] ||= { d: 0, c: src?.id || null }); h.d += e.amount | 0; }
    }
    if (e.t === 'destroy' && e.from === 'field' && e.p != null) st.lost[e.p]++;
  }
  if (a && ['summon', 'cast', 'setCard'].includes(a.type)) st.played[a.p]++;
  for (const [p, h] of Object.entries(hit)) if (h.d > (st.hit[p]?.d || 0)) st.hit[p] = h;
}
function statsHTML(M, st) {
  const row = p => {
    const b = st.best[p], d = b && CARD[b.id];
    return `<div class="ak-rstat">
      <div class="ak-rstat__card">${d ? cardHTML(d, { size: 's' }) : '<span class="ak-rstat__none">—</span>'}</div>
      <div class="ak-rstat__nums"><b class="ak-rstat__who">${esc(M.names[p] || 'Igralec')}${M.teams ? ` <small class="mg-muted">· ekipa ${'AB'[teamIn(M, p)]}</small>` : ''}</b>
        <span>Najmočnejše bitje: <b>${d ? esc(d.name) : '—'}</b>${d ? ` (${d.atk})` : ''}</span>
        <span>⚔ Zadana škoda: <b>${st.dealt[p]}</b></span><span>🃏 Odigrane karte: <b>${st.played[p]}</b></span><span>💀 Izgubljena bitja: <b>${st.lost[p]}</b></span></div></div>`;
  };
  return `<div class="ak-rstats${M.seats.length > 2 ? ' ak-rstats--4' : ''}">${M.seats.map((_, p) => row(p)).join('')}</div>`;
}
/** Prikaz igralca na sedežu p (ui.who ali bot). */
function seatInfo(room, M) {
  const { ui } = A;
  const who = p => {
    const pl = room.players.find(x => x.id === M.seats[p]);
    if (M.bots?.[p]) return `<span style="font-size:18px">${presetById(M.bots[p].preset)?.icon || '🤖'}</span><b>${esc(M.names[p])}</b><small class="mg-muted">🤖 ${LEVEL_NAME[M.bots[p].level]}</small>`;
    return pl ? ui.who(pl, 'sm', { link: false }) : `<b>${esc(M.names[p] || 'Igralec')}</b>`;
  };
  return M.seats.map((_, p) => ({ name: M.names[p] || 'Igralec', who: who(p), eq: room.players.find(x => x.id === M.seats[p])?.equipped }));
}

/* ------------------------------------------------------------ gledalec: TV in publika */
/** o: { room, root, version, el, onDone?(b), select?, assign? (tekma v stanju turnirja, kot pri bindMatch) } — brez onDone pokaže zaslon rezultatov sobe dvoboja. */
export function bindWatch(o) {
  const room = o.room;
  const b = { o, room, me: -1, watch: true, client: null, view: null, viewG: -1, done: false, closed: false, stats: null, lastCrowd: 0 };
  const offs = [];
  const transport = {
    get: async () => { const s = await room.getState(); return { state: s.state, version: s.version }; },
    set: () => Promise.reject(Object.assign(new Error('gledalec ne piše v stanje sobe'), { code: 'watcher' })),
  };
  const c = new DuelClient({
    transport, me: -1, store, select: o.select || (r => (r?.kind === 'duel' ? r.M : null)), assign: o.assign || ((r, M) => ({ ...r, M })),
    hooks: {
      onGameStart: () => { b.needView = true; },
      onMove: (cl, m) => { addStats(b.stats ||= newStats(cl.M.seats.length), m); if (b.view && b.viewG === c.engG) b.view.feed(m); },
      onUpdate: () => updateWatch(b),
      onError: e => console.warn('[arkana gledalec]', e.code || '', e.message),
    },
  });
  b.client = c;
  c.ingest(o.root, o.version, true);
  b.ingest = (state, version) => c.ingest(state, version);
  offs.push(room.on('emote', (p, from) => {
    if (!b.view || p?.m !== c.M?.id) return;
    const seat = c.M.seats.indexOf(from);
    if (seat >= 0) {
      if (c.M.teams) return;   // 2v2: znaki so le za soigralca (TV jih ne izda)
      const t = EMOTES[p.i | 0];
      if (t) b.view.showEmote(seat, t);
      return;
    }
    const t = p.aud && CROWD[p.i | 0];
    if (t) b.view.showCrowd(room.players.find(x => x.id === from)?.nickname || 'Gledalec', t);
  }));
  b.tick = setInterval(async () => {
    if (b.closed || c.busy || Date.now() - (b.polled || 0) < 4000) return;
    b.polled = Date.now();
    try { const s = await transport.get(); if (!b.closed && !c.busy && s.version > c.ver) c.ingest(s.state, s.version, true); } catch { /* */ }
  }, 1000);
  b.destroy = () => { b.closed = true; clearInterval(b.tick); for (const f of offs) try { f(); } catch { /* */ } b.view?.destroy(); b.view = null; };
  waitScreen(b, 'Pripravljam mizo …');
  return b;
}

function crowd(b, t) {
  const now = Date.now();
  if (now - b.lastCrowd < CROWD_GAP) { A.ui.toast('Publika lahko vzklika enkrat na 5 sekund.', { icon: '⏳' }); return; }
  b.lastCrowd = now;
  b.room.send('emote', { i: CROWD.indexOf(t), m: b.client.M.id, aud: true });
}

function updateWatch(b) {
  const c = b.client, M = c.M;
  if (b.closed || !M) return;
  if (M.done && !b.done) { b.done = true; setTimeout(() => (b.o.onDone ? b.o.onDone(b) : watchResults(b)), b.view ? 2200 : 0); return; }
  if (b.needView && c.state) { b.needView = false; makeTvView(b); }
  if (!b.view) {
    const G = c.G, miss = G ? M.names.filter((_, p) => !G.setup[p]) : [];
    waitScreen(b, miss.length ? `Čakam, da deck izbere: ${miss.join(', ')} …` : 'Mešam karte …');
    return;
  }
  b.view.render();
}

function makeTvView(b) {
  const c = b.client, M = c.M;
  b.view?.destroy();
  b.o.el.innerHTML = '';
  const holder = document.createElement('div');
  b.o.el.appendChild(holder);
  if (M.cfg.bo === 3) holder.insertAdjacentHTML('beforebegin', `<div class="ak-bo mg-small">Igra ${M.g + 1} · najboljši iz 3 · ${scoreOf(M).join(' : ')}</div>`);
  b.viewG = c.engG;
  SND.setLevel(A.hub.device ? 1.4 : 0.8);   // TV glasno, gledalec na telefonu tišje (O6)
  b.view = new DuelView(holder, {
    ui: A.ui, mode: 'tv', me: 0, state: c.state, players: seatInfo(b.room, M),
    emotes: A.hub.device ? null : CROWD, emote: t => crowd(b, t),
    deadline: () => c.deadline(), pending: () => false, submit: async () => false, onEnd: () => {},
  }).start();
  window.__arkana = b.view;
}

function watchResults(b) {
  const room = b.room, M = b.client.M, st = b.stats;
  b.destroy();
  if (!R) return;
  const sc = M.done.score || scoreOf(M);
  const names = t => esc(M.names.filter((_, p) => teamIn(M, p) === t).join(' + '));
  const w = M.done.invalid ? null : M.done.w;
  if (!MUS.inJingle()) SND.play(w == null ? 'lose' : 'win');
  A.show(`<section class="ak-screen mg-container ak-results ak-tvres">
    <div class="mg-card mg-stack" style="text-align:center">
      <div class="ak-tvres__icon">${M.done.invalid ? '⚠' : '🏆'}</div>
      <h2 class="mg-title ak-tvres__title">${M.done.invalid ? 'Tekma je neveljavna' : w == null ? 'Konec dvoboja' : `Zmaga: ${names(w)}`}</h2>
      <p class="ak-tvres__score">${names(0)} <b>${sc[0]} : ${sc[1]}</b> ${names(1)}</p>
      ${M.done.left ? '<p class="mg-muted">Ena stran je zapustila dvoboj.</p>' : ''}
      ${M.done.invalid ? `<p class="mg-error">Preverjanje po koncu ni uspelo (${esc(M.done.reason || 'neznano')}). Rezultat ne šteje.</p>` : ''}
      ${st ? statsHTML(M, st) : ''}
      <div class="mg-row" style="justify-content:center;gap:8px;flex-wrap:wrap">
        ${room.isHost ? '<button class="mg-btn mg-btn--pink" data-go="again">↻ Revanša</button>' : ''}
        <span class="mg-small mg-muted">Revanšo začne host ali igralec z gumbom »↻ Revanša« na telefonu.</span>
        <button class="mg-btn mg-btn--ghost" data-go="leave">Zapusti sobo</button>
      </div>
    </div>
  </section>`);
  A.app.querySelector('.ak-tvres').addEventListener('click', async e => {
    const x = e.target.closest('[data-go]');
    if (!x) return;
    if (x.dataset.go === 'again') { try { await room.setStatus('lobby'); } catch (er) { A.ui.toast(errMsg(er), { icon: '⚠' }); } }
    if (x.dataset.go === 'leave') { await leaveRoom(); duelHome(); }
  });
  if (R) R.bind = null;
}

/* ------------------------------------------------------------ skupno: ena tekma (dvoboj ali par v turnirju) */
/**
 * Poveže tekmo M v stanju sobe z DuelClientom in DuelView.
 * o: { room, root, version, el, select, assign, onDone(b, res), pickDeck?(b) → deck|null, lockKind?() → vrsta zaklepa,
 *      onLockError?(e) (počaka, nato nov poskus), deckOk?(p, deck) → razlog|null, ctrl? (telefon privzeto krmilnik) }
 */
export function bindMatch(o) {
  const { hub, ui } = A;
  const room = o.room, myId = hub.userId;
  const M0 = o.select(o.root);
  const me = M0.seats.indexOf(myId), team = !!M0.teams, op = team ? (me + 1) % 4 : 1 - me;
  const mate = team ? (me + 2) % 4 : -1;
  const b = { o, me, op, team, mate, left: op, room, client: null, view: null, viewG: -1, done: false, leftAt: null, emotesOff: !!S.load('arkana:emotesOff', false), hashes: null, closed: false, stats: newStats(M0.seats.length), audience: room.watchers?.().length > 0 };
  const offs = [];
  const transport = {
    get: async () => { const s = await room.getState(); return { state: s.state, version: s.version }; },
    set: (state, v) => room.setState(state, { expectedVersion: v }),
  };
  const c = new DuelClient({
    transport, me, store, select: r => (r ? o.select(r) : null), assign: o.assign,
    hooks: {
      // bote vodi prvi prisotni človek po sedežih (host ali kdorkoli po prenosu)
      isDriver: cl => {
        const here = new Set(room.players.map(p => p.id));
        const i = cl.M.seats.findIndex((id, p) => !cl.isBot(p) && (p === me || here.has(id)));
        return i === me;
      },
      needDeck: () => pickDeck(b),
      lostPriv: () => { if (!b.lostShown) { b.lostShown = true; o.el.innerHTML = `<div class="mg-card mg-container" style="margin-top:20px"><h2 class="mg-title">Ni zasebnih podatkov tekme</h2><p>Ta tekma se je začela v drugem brskalniku ali napravi (zaveza decka je shranjena tam). Nadaljuj tam ali zapusti sobo.</p><button class="mg-btn" data-x>Zapusti</button></div>`; o.el.querySelector('[data-x]').onclick = () => o.onDone(b, { left: true }); } },
      onGameStart: () => { b.needView = true; },
      onMove: (_, m) => { addStats(b.stats, m); if (b.view && b.viewG === c.engG) b.view.feed(m); },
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
    if (seat < 0) return;
    if (team && seat !== me && seat !== mate) return;   // znaki so le za soigralca
    if (seat !== me && b.emotesOff) return;
    const t = (team ? signalsFor(c.M, seat) : EMOTES)[p?.i | 0];
    if (t) b.view.showEmote(seat, t);
  }));
  // odhod nasprotnika
  const checkPresent = ps => {
    const M = c.M;
    if (ps.some(x => x.device || x.watching)) b.audience = true;   // dosežek »Pred občinstvom«
    if (!M || M.done || b.done) { b.leftAt = null; return; }
    const gone = M.seats.findIndex((id, q) => q !== me && !String(id).startsWith('bot:') && !ps.some(x => x.id === id));
    if (gone < 0) { if (b.leftAt) { b.leftAt = null; ui.toast(team ? `${M.names[b.left]} je spet tu.` : 'Nasprotnik je spet tu.', { icon: '🔌' }); } }
    else if (!b.leftAt || gone !== b.left) { b.left = gone; b.leftAt = Date.now(); }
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
  if (team) {
    const rng = rngFrom(M0.id + ':boti');
    // zamik, da je poteza berljiva; med animacijo počakaj
    b.bots = setInterval(() => {
      if (b.closed || c.busy || b.view?.busy || b.view?.queue.length) return;
      c.botMove((v, p, bt) => chooseAction(v, p, bt.level, rng)).catch(e => console.warn('[arkana] bot', e.code || e.message));
    }, 650);
  }
  b.destroy = () => { b.closed = true; clearInterval(b.tick); clearInterval(b.bots); for (const f of offs) try { f(); } catch { /* */ } b.view?.destroy(); b.view = null; };
  waitScreen(b, 'Pripravljam dvoboj …');
  return b;
}

/** Nasprotnik je odšel za več kot 2 min: zmaga s predajo (trditev v dnevniku) ali konec tekme. */
async function forfeitLeft(b) {
  const c = b.client, s = c.state;
  if (s && s.winner == null && !c.G?.end) { await c.submit({ type: 'concede', p: b.left, claim: 'left' }); return; }
  await c.write(M2 => {
    if (M2.done) return false;
    const sc = scoreOf(M2);
    // 2v2: odigrana igra obdrži zmagovalca; pred koncem izgubi ekipa, ki je odšla
    M2.done = { w: !b.team ? b.me : sc[0] !== sc[1] ? (sc[0] > sc[1] ? 0 : 1) : 1 - teamIn(M2, b.left), score: sc, left: true };
    return true;
  });
  c.kick();   // write ne sproži obdelave → brez tega se zaslon ne preklopi na rezultat
}

function leaveBanner(b) {
  let el = document.querySelector('.ak-leave');
  if (!b.leftAt || b.done || b.closed) { el?.remove(); return; }
  if (!el) { el = document.createElement('div'); el.className = 'ak-leave mg-card'; document.body.appendChild(el); }
  const left = Math.max(0, Math.ceil((LEAVE_MS - (Date.now() - b.leftAt)) / 1000));
  const clock = `<b>${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}</b>`;
  el.innerHTML = b.team ? `🔌 ${esc(b.client.M.names[b.left])} je brez povezave. Če se ne vrne v ${clock}, izgubi ${b.left === b.mate ? 'vajina' : 'nasprotna'} ekipa.`
    : `🔌 Nasprotnik je izgubil povezavo. Če se ne vrne v ${clock}, zmagaš s predajo.`;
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
    const t = teamIn(M, b.me);
    const res = { won: M.done.w === t, invalid: !!M.done.invalid, reason: M.done.reason || null, left: !!M.done.left, score: [sc[t], sc[1 - t]], M };
    setTimeout(() => b.o.onDone(b, res), b.view ? 1400 : 0);
    return;
  }
  if (b.needView && c.state) { b.needView = false; makeView(b); }
  if (!b.view) {
    const G = c.G;
    if (!G) return;
    if (!G.setup[b.me]) waitScreen(b, 'Izberi deck …');
    else if (b.team && !G.setup.every(Boolean)) waitScreen(b, `Čakam, da deck izbere: ${M.names.filter((_, p) => !G.setup[p]).join(', ')} …`);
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
  const players = seatInfo(room, M);
  const ctrl = ctrlOn(room) || (!layoutPref() && !!b.o.ctrl);
  SND.setLevel(ctrl ? 0.6 : 1);   // telefon pred TV-jem tišje (O6)
  const says = b.team ? signalsFor(M, b.me) : EMOTES;
  b.o.el.innerHTML = '';
  const holder = document.createElement('div');
  b.o.el.appendChild(holder);
  if (M.cfg.bo === 3) holder.insertAdjacentHTML('beforebegin', `<div class="ak-bo mg-small">Igra ${M.g + 1} · najboljši iz 3 · ${scoreOf(M)[b.me]} : ${scoreOf(M)[b.op]}</div>`);
  b.viewG = c.engG;
  b.view = new DuelView(holder, {
    ui, mode: 'online', me: b.me, state: c.state, players, fast: A.settings().fast,
    myDeck: c.deck, past: (c.G?.log || []).slice(0, c.applied).map(x => x.a),
    emotes: b.team && M.bots[b.mate] ? null : says,   // bot znakov ne bere
    emote: t => room.send('emote', { i: says.indexOf(t), m: M.id }),
    emotesOff: () => b.emotesOff,
    toggleEmotes: () => { b.emotesOff = !b.emotesOff; S.save('arkana:emotesOff', b.emotesOff); return b.emotesOff; },
    submit: a => c.submit(a),
    pending: () => !!c.G?.pend || c.applied < (c.G?.log.length || 0),
    deadline: () => c.deadline(),
    myClock: () => c.actors().includes(b.me),
    onFast: v => A.saveSettings({ fast: v }),
    layout: ctrl ? 'krmilnik' : null,
    onLayout: v => { setLayoutPref(v); SND.setLevel(v === 'krmilnik' ? 0.6 : 1); },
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
    b.hashes = { by: Object.fromEntries((r.decks || []).map(d => [d.user_id, d.hash])) };
  } catch (e) { console.warn('[arkana] reveal', e.code || e.message); b.hashes = { by: {}, err: true }; }
  return b.hashes;
}

/** Preverjanje razkritega decka po pravilih načina (null = v redu). */
async function deckOk(b, p, deck) {
  const M = b.client.M, mode = M.cfg.mode;
  const canon = canonDeck(deck);
  const own = await b.o.deckOk?.(p, deck);
  if (own) return own;
  if (M.bots?.[p]) return canonDeck(M.bots[p].deck) === canon ? null : 'deck bota ni pravi';
  if (mode === 'mirror') { const P = presetById(M.cfg.preset); return P && canonDeck(P.list) === canon ? null : 'deck ni zrcalni'; }
  if (mode === 'preset' && !PRESETS.some(P => canonDeck(P.list) === canon)) return 'deck ni prednastavljen';
  if (p === b.me || mode === 'sandbox' || mode === 'mirror') return null;
  if (!A.col.online) return null;
  const h = await serverHashes(b);
  if (!h || h.err) return null;   // strežnik ni dosegljiv: preverjanje zaveze ostane
  const locked = h.by[M.seats[p]];
  if (!locked) return 'deck ni zaklenjen na strežniku';
  return locked === await sha256hex(canon) ? null : 'deck se ne ujema z zaklenjenim na strežniku';
}

const lockKind = mode => (mode === 'own' ? 'own' : mode === 'preset' ? 'preset' : mode === 'mirror' ? 'mirror' : mode === 'sealed' ? 'sealed' : null);

/** Zaklep decka na strežniku (online, razen peskovnika). */
export async function lockDeck(room, deck, mode, team = null, kind = lockKind(mode)) {
  if (!A.col.online || !kind) return true;
  const hash = await sha256hex(canonDeck(deck));
  await A.hub.arkana('lock_deck', { p_room: room.code, p_deck_hash: hash, p_deck: deck, p_kind: kind, ...(team != null ? { p_team: team } : {}) });
  return true;
}

export function deckChoices(mode) {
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
    if (b.o.pickDeck) { deck = await b.o.pickDeck(b); meta = { kind: b.o.lockKind?.() || 'sealed' }; }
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
        html: deckGridHTML(list, { attr: 'data-k', on: last }),
        actions: [{ label: 'Zapusti sobo', value: '__leave' }],
        onOpen: (box, close) => box.addEventListener('click', e => { const x = e.target.closest('[data-k]'); if (x) close(x.dataset.k); }),
      });
      if (!pick || pick === '__leave') { b.o.onDone(b, { left: true }); return; }
      const d = list.find(x => x.key === pick);
      S.save('arkana:onlineDeck', pick);
      deck = d.cards.slice(); meta = { key: d.key, name: d.name };
    }
    if (!deck) return;
    try { await lockDeck(b.room, deck, mode, b.team ? teamIn(M, b.me) : null, b.o.lockKind?.()); }
    catch (e) {
      SND.play('error');
      ui.toast(errMsg(e), { icon: '⚠' });
      if (b.o.onLockError) { await b.o.onLockError(e); b.picking = false; setTimeout(() => pickDeck(b), 1500); return; }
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
  const names = t => esc(M.names.filter((_, p) => teamIn(M, p) === t).join(' + '));
  const myT = teamIn(M, b.me);
  A.show(`<section class="ak-screen mg-container ak-results"><div class="mg-empty"><span class="mg-spin"></span> Zapisujem rezultat …</div></section>`);
  const out = await recordMatch({ M, me: b.me, res, room, mode, audience: b.audience });
  if (!R) return;
  const sc = res.score;
  const head = res.invalid ? '⚠' : res.won ? '🏆' : '🌑';
  const title = res.invalid ? 'Tekma je neveljavna' : res.won ? 'Zmaga!' : 'Poraz';
  const why = res.invalid ? `Preverjanje po koncu ni uspelo (${esc(res.reason || 'neznano')}). Rezultat ne šteje, nagrad ni — opozorilo vidita oba igralca.`
    : res.left ? (b.team ? (res.won ? 'Nasprotna ekipa je zapustila dvoboj.' : 'Vajina ekipa je zapustila dvoboj.') : res.won ? 'Nasprotnik je zapustil dvoboj.' : 'Zapustil si dvoboj.') : '';
  A.show(`<section class="ak-screen mg-container ak-results">
    <div class="mg-card" style="text-align:center">
      <div style="font-size:54px">${head}</div>
      <h2 class="mg-title" style="margin:0">${title}</h2>
      <p class="mg-muted">${names(myT)} ${sc[0]} : ${sc[1]} ${names(1 - myT)} · ${esc(MODE_NAME[mode] || '')}${M.cfg.bo === 3 ? ' · najboljši iz 3' : ''}</p>
      ${why ? `<p class="${res.invalid ? 'mg-error' : ''}">${why}</p>` : ''}
      ${!res.invalid ? `<p class="mg-small">${verifiedText(M.games.filter(G => G.verdict?.every(v => v === 'ok')).length)} ✓ (zaveze, deck, vse poteze)</p>` : ''}
      ${out.lines.map(l => `<p class="mg-small">${l}</p>`).join('')}
      ${statsHTML(M, b.stats)}
      <div class="mg-row" style="justify-content:center;gap:8px;flex-wrap:wrap">
        ${room.isHost ? '<button class="mg-btn mg-btn--pink" data-go="again">↻ Revanša</button>' : askAgain(room) ? '<button class="mg-btn mg-btn--pink" data-go="ask">↻ Revanša</button>' : '<span class="mg-small mg-muted" data-wait>Revanšo začne host.</span>'}
        <button class="mg-btn mg-btn--ghost" data-go="leave">Zapusti sobo</button>
      </div>
    </div>
  </section>`);
  A.app.querySelector('.ak-results').addEventListener('click', async e => {
    const x = e.target.closest('[data-go]');
    if (!x) return;
    if (x.dataset.go === 'again') { try { await room.setStatus('lobby'); } catch (er) { ui.toast(errMsg(er), { icon: '⚠' }); } }
    if (x.dataset.go === 'ask') { room.send('ak-again'); x.disabled = true; ui.toast('Host (TV) bo sobo vrnil v lobby.', { icon: '↻' }); }
    if (x.dataset.go === 'leave') { await leaveRoom(); duelHome(); }
  });
  if (R) R.bind = null;
}

/** Host je TV ali gledalec (nima gumbov za igralce): revanšo lahko zahteva prvi prisotni igralec na sedežu. */
export function askAgain(room) {
  const seats = room.seatPlayers();
  return !seats.some(p => p.id === room.hostId) && seats[0]?.id === A.hub.userId;
}

/** Statistika, poročilo huba, Elo, nagrada, tedenska lestvica in dosežki — enkrat na tekmo (tudi po osvežitvi). */
export async function recordMatch({ M, me, res, room, mode, sealed = false, audience = false }) {
  const { hub, col } = A;
  const key = `arkana:duel:${M.id}:rep:${me}`;
  const lines = [];
  const prev = S.load(key, null);
  if (prev) return prev;
  const out = { lines };
  S.save(key, { lines: ['Rezultat je že zapisan.'] });
  A.recordOnline({ won: res.won && !res.invalid, invalid: res.invalid, sandbox: mode === 'sandbox', sealed });
  if (!res.invalid) {
    try { await hub.reportGame({ won: res.won, players: M.seats.filter(x => !String(x).startsWith('bot:')).length, score: res.won ? 1 : 0 }); } catch (e) { console.warn('[arkana] report', e); }
    try { await hub.awardXp(res.won ? 40 : 20, res.won ? 'zmaga online' : 'dvoboj online'); } catch { /* */ }
  }
  const human = !M.teams || M.seats.some((id, p) => teamIn(M, p) !== teamIn(M, me) && !String(id).startsWith('bot:'));
  if (M.teams && res.won && !res.invalid) A.unlock('ekipa');
  if (audience && res.won && !res.invalid) A.unlock('pred-obcinstvom');   // TV ali vsaj en gledalec (naprava dosežkov ne dobi)
  if (!human) lines.push('Proti samim botom ni isker in lestvice — je pa dobra vaja.');
  const server = col.online && mode !== 'sandbox' && human;
  if (server) {
    try {
      const rt = await hub.arkana('match_end', { p_room: room.code, p_result: res.invalid ? 'invalid' : res.won ? 'win' : 'loss' });
      S.save(`arkana:rating:${hub.userId}`, rt);
      // ocena se posodobi, ko konec javita oba; če je nasprotnik še ni, ponovi klic (idempotenten) čez nekaj sekund
      if (!res.invalid && !M.teams) {
        const again = (ms, n) => setTimeout(async () => {
          try { const r2 = await hub.arkana('match_end', { p_room: room.code, p_result: res.won ? 'win' : 'loss' }); S.save(`arkana:rating:${hub.userId}`, r2); if (r2.games === rt.games && n > 0) again(ms * 2, n - 1); } catch { /* */ }
        }, ms);
        again(5000, 2);
      }
      lines.push(`${M.teams ? '' : `⚖ Ocena: <b>${rt.rating}</b> · `}ta teden ${rt.week_wins} ${rt.week_wins === 1 ? 'zmaga' : rt.week_wins === 2 ? 'zmagi' : rt.week_wins === 3 || rt.week_wins === 4 ? 'zmage' : 'zmag'}`);
      if (res.won && !res.invalid) try { await hub.submitScore(rt.week_wins, { seed: 'dvoboj:' + rt.week }); } catch { /* */ }
    } catch (e) { console.warn('[arkana] match_end', e.code || e.message); }
    if (res.won && !res.invalid && !sealed && (mode === 'own' || mode === 'preset')) {   // zrcalni in peskovnik brez isker
      try {
        const g = await hub.arkana('reward', { p_kind: 'duel', p_level: room.code });
        A.applyState(g);
        lines.push(g.granted ? `✦ +${g.granted} isker za zmago` : g.reason === 'daily_limit' ? 'Dnevna meja nagrad za dvoboje je dosežena (5 na dan).' : g.reason === 'same_opponent' ? 'Proti istemu nasprotniku sta danes nagrajeni le 2 zmagi.' : '');
      } catch (e) { lines.push(e.code === 'disputed' ? 'Nasprotnik rezultata ne priznava — brez nagrade.' : 'Nagrade ni bilo mogoče prevzeti.'); console.warn('[arkana] nagrada', e.code || e.message); }
    }
  } else if (!res.invalid && mode !== 'sandbox' && res.won && human) {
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
