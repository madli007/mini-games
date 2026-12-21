/* =====================================================================
   ALU OBRAMBA — mp.js: igra z drugimi (sobe huba, lobby, izbira kart, serija, rezultati).
     · Skupna izmena (co-op 2–4): skupna mreža, vrste po igralcih, ločeni ali skupni ingoti, darila.
     · Tovarna proti koroziji (versus 1 na 1 ali 2 na 2): branilec proti koroziji, na dve zmagi z menjavo strani.
     · Versus proti botu (brez sobe, offline): izbereš stran in težavnost.
   Simulacija v živo: session.js (lockstep iz net.js). Sporočila tega modula (room.send):
     ao:set povzetek nastavitev · ao:pick {g, c} izbira · ao:lock {g, seats} kdo je izbral · ao:go {g, picks, seed} začetek
     ao:next {g} naslednja igra serije · ao:hello / ao:phase ponovna povezava med izbiro
   game.js poda env: { startNet, showMenu, toMenu, prog, save, unlocked, slots, levels, coopLevels, unlock, finishXp }.
   ===================================================================== */
import { hub, ui } from '../../shared/hub.js';
import { B } from './balance.js';
import { UNITS, UNIT_IDS } from './units.js';
import { allowedUnits, TERRAINS } from './level.js';
import { SURV_WORLDS } from './modes.js';
import { coopState, coopSurvival, coopLoadout, coopFor } from './coop.js';
import { VS_WORLDS, DIFFS, versusState, vsUnits, vsFoes, defLoadout, foeLoadout, botFor, newSeries, defenderTeam, recordGame, seriesOver, seriesWinner, comeback, splitRows } from './versus.js';
import { Session, EMOTES, MAX_PAUSES } from './session.js';
import { loadout } from './ui-game.js';
import { survived } from './sim.js';
import { resultOf } from './score.js';
import { recordCoop, recordVersus } from './progress.js';

const $ = s => document.querySelector(s);
const esc = s => ui.esc(String(s ?? ''));
const Q = new URLSearchParams(location.search);
/** Barve igralcev (vrste, kazalci, ingoti). */
export const COLORS = ['#f2b632', '#3f8fe0', '#e0503f', '#3fae6a'];
export const KINDS = {
  coop: { title: 'Skupna izmena', min: 2, icon: '🤝', sub: '2–4 igralci, ena hala' },
  vs1: { title: 'Versus 1 na 1', min: 2, icon: '⚔️', sub: 'Tovarna proti koroziji' },
  vs2: { title: 'Versus 2 na 2', min: 4, icon: '🛡️', sub: 'Ekipa proti ekipi' },
};
const PICK_S = { coop: 45, vs: 30 };
const SPLITS = { skupna: 'Srednja vrsta je skupna', izmenicno: 'Srednja vrsta se menja vsak val' };

let env = null, room = null, lobby = null, game = null, offs = [], lastSum = '';
const known = new Map();
const remember = () => { for (const p of room?.players || []) known.set(p.id, p); };
const me = () => ({ id: hub.userId, ...(hub.profile || { nickname: 'Jaz', avatar: { emoji: '🏭', color: '#9fb4c7' } }) });
export const who = id => (id === hub.userId ? me() : known.get(id) || { id, nickname: id ? '?' : 'Bot', avatar: { emoji: '🤖', color: '#7d8b99' } });
const BOT = i => ({ id: 'bot' + i, nickname: 'Bot', avatar: { emoji: '🤖', color: '#7d8b99' } });
export const inRoom = () => !!room;
export const isTv = () => !!game?.tv;

export function initMp(e) {
  env = e;
  const code = hub.roomFromUrl();
  if (code) { joinRoom(code); return true; }
  return false;
}

/* ------------------------------------------------------------ meni »Z prijatelji« */

/** Seznam nivojev za co-op v lobbyju: co-op, Preživetje, nivoji kampanje (prosta igra). */
function levelList() {
  const co = env.coopLevels.map(L => ({ id: L.id, name: `${L.name} (${L.size || 5} vrst)`, grp: 'Skupna izmena' }));
  const sv = SURV_WORLDS.map(w => ({ id: 'surv-' + TERRAINS[w].id, name: `Preživetje: ${TERRAINS[w].name}`, grp: 'Co-op Preživetje' }));
  const fr = env.levels.filter(L => !L.belt && !L.bowl && !L.hunt && !L.reverse).map(L => ({ id: L.id, name: `${L.id} ${L.name}`, grp: 'Prosta igra (nivoji kampanje)' }));
  return [...co, ...sv, ...fr];
}

export function renderHome(el) {
  const bot = { side: 'b', diff: 'normalna', world: 1, ...(env.loadSet('alu-obramba:vsbot') || {}) };
  el.innerHTML = `<div class="mg-stack ao-view ao-view--skupaj">
    <div class="mg-row"><button class="mg-btn mg-btn--ghost" type="button" data-back>← Meni</button><h2 class="mg-title" style="margin:0">Z prijatelji</h2></div>
    <div class="ao-tiles">${Object.entries(KINDS).map(([k, d]) => `<button class="ao-tile" type="button" data-room="${k}"><span class="ao-tile__ic">${d.icon}</span><b>${d.title}</b><small>${d.sub}</small></button>`).join('')}</div>
    <form class="mg-card mg-row ao-join" id="mpJoin"><b>Imaš kodo?</b><input class="mg-input" id="mpCode" maxlength="4" placeholder="ABCD" autocomplete="off" aria-label="Koda sobe"><button class="mg-btn mg-btn--cyan" type="submit">Pridruži se</button></form>
    <section class="mg-card mg-stack"><h2 class="mg-title" style="margin:0">Versus proti botu</h2>
      <p class="mg-muted mg-small" style="margin:0">Brez povezave. Branilec ubrani halo ali razbije tri rjaste sode; korozija prebije tri vrste.</p>
      <div class="ao-mpform">
        <label>Stran<select class="mg-input" id="vbSide"><option value="b">Branilec (tovarna)</option><option value="k">Korozija (rjavci)</option></select></label>
        <label>Bot<select class="mg-input" id="vbDiff">${Object.entries(DIFFS).map(([k, n]) => `<option value="${k}">${n}</option>`).join('')}</select></label>
        <label>Teren<select class="mg-input" id="vbWorld">${VS_WORLDS.map(w => `<option value="${w}">${esc(TERRAINS[w].name)}</option>`).join('')}</select></label>
      </div>
      <button class="mg-btn mg-btn--primary" type="button" id="vbGo">Začni dvoboj</button></section>
    <section class="mg-card" id="coopBoard"></section>
    <details class="mg-card"><summary><b>Kako gre igra z drugimi</b></summary><div class="mg-small ao-help">
      <p><b>Skupna izmena:</b> vsak gradi v svojih vrstah (rob vrste je v tvoji barvi). Ingote pobiraš le svoje barve, prijatelju lahko podariš ${B.gift} ingotov. Vijaki in zvezdice gredo vsem.</p>
      <p><b>Versus:</b> branilec gradi stroje v levih ${B.vs.zone} stolpcih. Korozija ima rjo: z njo pošilja rjavce (vsak ima svoj čas ohlajanja), v desna polja postavlja rjaste kotle (rja) in lijake (zastonj rjavci). Korozija zmaga, ko pride do vrat v ${B.vs.need} od 5 vrst; branilec, ko razbije ${B.vs.need} rjaste sode ali zdrži ${Math.round(B.vs.limit / 60)} minut. Igra se na dve zmagi, strani se zamenjata.</p>
      <p><b>TV:</b> host lahko igra na velikem zaslonu (gumb v lobbyju ali <code>?tv=1</code>), vsi drugi pa s telefoni.</p></div></details></div>`;
  el.querySelector('[data-back]').onclick = () => env.showMenu('home');
  el.querySelectorAll('[data-room]').forEach(b => { b.onclick = () => createRoom(b.dataset.room); });
  el.querySelector('#mpJoin').onsubmit = e => { e.preventDefault(); const c = el.querySelector('#mpCode').value.trim(); if (c) joinRoom(c); };
  const sel = { side: el.querySelector('#vbSide'), diff: el.querySelector('#vbDiff'), world: el.querySelector('#vbWorld') };
  sel.side.value = bot.side; sel.diff.value = bot.diff; sel.world.value = bot.world;
  el.querySelector('#vbGo').onclick = () => {
    const o = { side: sel.side.value, diff: sel.diff.value, world: +sel.world.value };
    env.saveSet('alu-obramba:vsbot', o);
    soloVersus(o);
  };
  ui.leaderboard(el.querySelector('#coopBoard'), { title: 'Co-op Preživetje: ekipe', format: s => s + ' valov', tabs: [2, 3, 4].map(n => ({ label: `${n} igralci`, seed: 'coop:' + n })) });
}

/* ------------------------------------------------------------ sobe */

const defaults = kind => ({ kind, level: 'c-01', diff: 'normalna', split: 'skupna', rows: null, shared: false, free: false, all: false, world: 1, first: null, teams: null, tv: hub.tvView(), spec: [] });

async function createRoom(kind) {
  try { enterRoom(await hub.createRoom({ maxPlayers: 10, settings: defaults(kind), isPublic: true })); }
  catch (e) { ui.toast(e.message, { icon: '⚠️' }); }
}
async function joinRoom(code) {
  try { enterRoom(await hub.joinRoom(code)); }
  catch (e) {
    if (e.code === 'wrong_game') {
      const g = (await hub.games()).find(x => x.id === e.game);
      if (g) { const l = hub.link(g.path); location.href = l + (l.includes('?') ? '&' : '?') + 'room=' + encodeURIComponent(code); return; }
    }
    const msg = { room_full: 'Soba je polna.', room_started: 'Igra v tej sobi se je že začela. Gledalci se pridružijo pred začetkom.', room_not_found: 'Soba s to kodo ne obstaja.' }[e.code] || e.message;
    await ui.modal({ title: 'Ne gre', html: `<p>${esc(msg)}</p>` });
    clearRoomUrl();
    env.showMenu('skupaj');
  }
}
function clearRoomUrl() { try { const u = new URL(location.href); u.searchParams.delete('room'); history.replaceState(null, '', u); } catch { /* */ } }

function enterRoom(r) {
  leaveListeners();
  room = r; remember();
  const on = (t, fn) => offs.push(r.on(t, (p, from) => { try { fn(p || {}, from); } catch (e) { console.warn(t, e); } }));
  offs.push(r.onPlayers(remember));
  offs.push(r.on('kicked', () => { drop(); ui.toast('Host te je odstranil iz sobe.', { icon: '🚪' }); env.showMenu('skupaj'); }));
  offs.push(r.on('status', s => { if (s === 'lobby' && game) { document.querySelectorAll('.mg-modal-back').forEach(e => e.remove()); endGame(); showLobby(); } }));
  on('ao:set', p => { const b = $('#mpSum'); if (b && !room.isHost) b.innerHTML = esc(p.text || ''); });
  on('ao:pick', (p, from) => hostPick(p, from));
  on('ao:lock', p => { if (game && p.g === game.g) { game.locked = new Set(p.seats); lockInfo(); } });
  on('ao:go', p => { if (game && p.g === game.g && !game.session) launch(p); });
  on('ao:next', p => { if (game && p.g === game.g + 1) { game.g = p.g; pickPhase(); } });
  on('ao:hello', (p, from) => { if (room.isHost && !game && lastSum) room.send('ao:set', { text: lastSum }); if (room.isHost && game) room.send('ao:phase', { to: from, g: game.g, settings: game.settings, series: game.series, playing: !!game.session }); });
  on('ao:phase', p => { if (p.to === hub.userId && (!game || game.rejoin)) resume(p); });
  on('ao:need', (p, from) => { if (room.isHost && game && !game.session) room.send('ao:phase', { to: from, g: game.g, settings: game.settings, series: game.series, playing: false }); });
  offs.push(r.on('hostChanged', ({ hostId }) => { if (hostId === hub.userId && game && !game.session && game.picks) { game.host = true; startPickTimer(); } }));
  if (r.status === 'playing') rejoin(); else showLobby();
}
function leaveListeners() { offs.forEach(f => f()); offs = []; }
function drop() { endGame(); lobby?.destroy(); lobby = null; leaveListeners(); room = null; }
export async function leave() { const r = room; drop(); clearRoomUrl(); try { await r?.leave(); } catch { /* */ } }

/* ------------------------------------------------------------ lobby */

function showLobby() {
  env.toMenu();
  lobby?.destroy();
  const el = $('#menu');
  const k = room.settings.kind || 'coop';
  lobby = ui.lobby(el, room, {
    title: KINDS[k].title, minPlayers: KINDS[k].min, tvDevice: true,
    onStart: s => begin(s), onLeave: () => { drop(); clearRoomUrl(); env.showMenu('skupaj'); },
    settingsForm: (box) => settingsForm(box),
  });
  const sum = document.createElement('div');
  sum.id = 'mpSum'; sum.className = 'mg-card mg-small ao-mpsum';
  sum.innerHTML = room.isHost ? '' : 'Host izbira nastavitve …';
  el.querySelector('.mg-lobby').append(sum);
  if (!room.isHost) room.send('ao:hello', {});
}

/** Nastavitve (samo host): vrsta igre, nivo, delitev vrst, ingoti, ekipe, TV. → bralnik ob začetku */
function settingsForm(box) {
  let s = { ...defaults(room.settings.kind || 'coop'), ...room.settings };
  const draw = () => {
    const players = room.seatPlayers(), coop = s.kind === 'coop';   // naprave (TV) niso sedež
    const seats = seatIds(s, players);
    const L = coop ? levelRaw(s.level) : null, size = L?.size || 5, n = seats.length;
    if (coop && (!s.rows || s.rows.length !== size || s.rowsN !== n || s.rows.some(o => o >= n))) { s.rows = splitRows(size, n, s.split); s.rowsN = n; }
    const opt = (v, cur, t) => `<option value="${esc(v)}" ${String(v) === String(cur) ? 'selected' : ''}>${esc(t)}</option>`;
    const groups = [...new Set(levelList().map(x => x.grp))];
    box.innerHTML = `<div class="ao-mpform">
      <label>Način<select class="mg-input" data-k="kind">${Object.entries(KINDS).map(([k, d]) => opt(k, s.kind, d.title)).join('')}</select></label>
      ${coop ? `<label>Nivo<select class="mg-input" data-k="level">${groups.map(g => `<optgroup label="${esc(g)}">${levelList().filter(x => x.grp === g).map(x => opt(x.id, s.level, x.name)).join('')}</optgroup>`).join('')}</select></label>
      <label>Težavnost<select class="mg-input" data-k="diff">${Object.keys(B.diff).map(d => opt(d, s.diff, DIFFS[d] || d)).join('')}</select></label>
      ${n === 2 && size % 2 ? `<label>Srednja vrsta<select class="mg-input" data-k="split">${Object.entries(SPLITS).map(([k, t]) => opt(k, s.split, t)).join('')}</select></label>` : ''}`
      : `<label>Teren<select class="mg-input" data-k="world">${VS_WORLDS.map(w => opt(w, s.world, TERRAINS[w].name)).join('')}</select></label>`}
      </div>
      ${coop && n > 2 ? `<div class="ao-mprows"><b>Vrste</b>${s.rows.map((o, r) => `<label>${r + 1}.<select class="mg-input" data-row="${r}" style="border-color:${COLORS[o] || '#888'}">${seats.map((id, i) => opt(i, o, who(id).nickname + (id ? '' : ' (bot)'))).join('')}</select></label>`).join('')}</div>` : ''}
      ${coop ? `<label class="ao-chk"><input type="checkbox" data-c="shared" ${s.shared ? 'checked' : ''}> Skupni ingoti (en kup za vse)</label>
      <label class="ao-chk"><input type="checkbox" data-c="free" ${s.free ? 'checked' : ''}> Prosto po celi mreži</label>
      <label class="ao-chk"><input type="checkbox" data-c="all" ${s.all ? 'checked' : ''}> Vsi stroji odklenjeni</label>` : ''}
      ${s.kind === 'vs1' ? `<label>Prvi branilec<select class="mg-input" data-k="first">${seats.filter(Boolean).map(id => opt(id, s.first || seats[0], who(id).nickname)).join('')}</select></label>` : ''}
      ${s.kind === 'vs2' ? `<div class="ao-mprows"><b>Ekipi</b>${players.filter(p => !(s.tv && p.id === hub.userId) && !s.spec.includes(p.id)).map(p => `<label>${esc(p.nickname)}<select class="mg-input" data-team="${esc(p.id)}">${opt(0, teamOf(s, p.id, players), 'Ekipa A')}${opt(1, teamOf(s, p.id, players), 'Ekipa B')}</select></label>`).join('')}</div>` : ''}
      <div class="ao-mprows"><b>Gledalci</b>${players.filter(p => p.id !== hub.userId).map(p => `<label class="ao-chk"><input type="checkbox" data-spec="${esc(p.id)}" ${s.spec.includes(p.id) ? 'checked' : ''}> ${esc(p.nickname)}</label>`).join('') || '<span class="mg-muted">—</span>'}</div>
      <label class="ao-chk"><input type="checkbox" data-c="tv" ${s.tv ? 'checked' : ''}> 📺 Ta zaslon je TV (host ne igra, kaže celo halo)</label>
      <p class="mg-small mg-muted" style="margin:0">${esc(summary(s, players))}</p>`;
    box.querySelectorAll('[data-k]').forEach(i => { i.onchange = () => { s[i.dataset.k] = i.dataset.k === 'world' ? +i.value : i.value; if (i.dataset.k === 'level' || i.dataset.k === 'split') s.rows = null; if (i.dataset.k === 'kind') { s.rows = null; room.settings = { ...room.settings, kind: s.kind }; } draw(); }; });
    box.querySelectorAll('[data-c]').forEach(i => { i.onchange = () => { s[i.dataset.c] = i.checked; draw(); }; });
    box.querySelectorAll('[data-row]').forEach(i => { i.onchange = () => { s.rows[+i.dataset.row] = +i.value; draw(); }; });
    box.querySelectorAll('[data-team]').forEach(i => { i.onchange = () => { s.teams = { ...(s.teams || {}), [i.dataset.team]: +i.value }; draw(); }; });
    box.querySelectorAll('[data-spec]').forEach(i => { i.onchange = () => { s.spec = i.checked ? [...s.spec, i.dataset.spec] : s.spec.filter(x => x !== i.dataset.spec); s.rows = null; draw(); }; });
    lastSum = summary(s, players);
    room.send('ao:set', { text: lastSum });
  };
  const off = room.onPlayers(() => { if (box.isConnected) draw(); else off(); });
  draw();
  return () => {
    const players = room.seatPlayers();   // naprave (TV) niso sedež
    const seats = seatIds(s, players);
    const out = { ...s, order: seats };
    if (s.kind !== 'coop') out.teams = teamsOf(s, players, seats);
    return out;
  };
}
function summary(s, players) {
  const seats = seatIds(s, players), names = seats.map(id => (id ? who(id).nickname : 'bot')).join(', ');
  if (s.kind === 'coop') { const L = levelList().find(x => x.id === s.level); return `${KINDS.coop.title}: ${L?.name || s.level} · ${DIFFS[s.diff] || s.diff} · igrajo ${names}${s.shared ? ' · skupni ingoti' : ''}${s.free ? ' · prosto po mreži' : ''}${s.all ? ' · vsi stroji' : ''}${s.tv ? ' · TV' : ''}`; }
  return `${KINDS[s.kind].title} na terenu ${TERRAINS[s.world].name} · ${names}${s.tv ? ' · TV' : ''} · na dve zmagi`;
}
/** Sedeži igralcev (id ali null = bot): co-op do 4, versus 2 ali 4. */
function seatIds(s, players) {
  const ids = players.map(p => p.id).filter(id => !(s.tv && id === hub.userId && room?.isHost) && !s.spec.includes(id));
  if (s.kind === 'coop') return ids.slice(0, 4).length >= 1 ? ids.slice(0, 4) : [null, null];
  const need = s.kind === 'vs2' ? 4 : 2;
  const out = ids.slice(0, need);
  while (out.length < need) out.push(null);
  return out;
}
const teamOf = (s, id, players) => s.teams?.[id] ?? (seatIds(s, players).indexOf(id) % 2);
/** Ekipi [A, B]: v 1. igri brani A. */
function teamsOf(s, players, seats) {
  if (s.kind === 'vs1') { const f = seats.includes(s.first) ? s.first : seats[0]; return [[f], seats.filter(x => x !== f).slice(0, 1)]; }
  const a = seats.filter(id => id && teamOf(s, id, players) === 0), b = seats.filter(id => id && teamOf(s, id, players) === 1);
  for (const id of seats) if (!id) (a.length < 2 ? a : b).push(null);
  while (a.length > 2) b.push(a.pop());
  while (b.length > 2) a.push(b.pop());
  return [a, b];
}
function levelRaw(id) {
  if (!id) return env.coopLevels[0];
  return env.coopLevels.find(L => L.id === id) || env.levels.find(L => L.id === id) || (id.startsWith('surv-') ? { id, size: 5, survival: true } : env.coopLevels[0]);
}

/* ------------------------------------------------------------ igra: izbira kart */

function begin(settings) {
  lobby?.destroy(); lobby = null;
  remember();
  const s = { ...defaults(settings.kind), ...settings };
  game = { settings: s, g: 0, series: s.kind === 'coop' ? null : newSeries(...(s.teams || [[s.order[0]], [s.order[1]]])), tv: s.tv && room.isHost, session: null };
  pickPhase();
}
/** Sedeži v tej igri: co-op po vrsti, versus najprej branilci. */
function orderOf(g = game) {
  if (g.settings.kind === 'coop') return g.settings.order;
  const d = defenderTeam(g.series, g.g);
  return [...g.series.teams[d], ...g.series.teams[1 - d]];
}
const nbOf = g => (g.settings.kind === 'coop' ? g.settings.order.length : g.settings.kind === 'vs2' ? 2 : 1);
const sideOfSeat = (g, i) => (g.settings.kind === 'coop' || i < nbOf(g) ? 'b' : 'k');

/** Karte, ki jih sme sedež izbrati (in predlog). */
function cardsFor(g, i, solo = false) {
  const s = g.settings;
  if (s.kind === 'coop') {
    const L = coopRaw(s, 0, 'x');
    const allowed = allowedUnits(L, s.all ? UNIT_IDS : env.unlocked()).filter(u => !UNITS[u].helper);
    const slots = s.all ? 8 : env.slots();
    return { allowed, slots, pick: [...new Set([...env.prog().pick.filter(u => allowed.includes(u)), ...coopLoadout(L, allowed, slots)])].slice(0, slots), level: L };
  }
  const L = { id: 'vs', world: s.world, waves: [], locked: [] };
  if (sideOfSeat(g, i) === 'b') return { allowed: vsUnits(s.world), slots: B.vs.slots, pick: defLoadout(s.world), level: L };
  return { allowed: vsFoes(), slots: B.vs.foes, pick: foeLoadout(solo ? 'normalna' : 'tezka', 'p' + i + g.g), level: L, foes: true };
}

function pickPhase() {
  const g = game;
  g.session?.destroy(); g.session = null;
  g.order = orderOf(g); g.seat = g.order.indexOf(hub.userId);
  g.picks = new Map(); g.locked = new Set(); g.host = room.isHost; g.rejoin = false;
  env.toMenu();
  const title = g.settings.kind === 'coop' ? 'Izberi svoje stroje' : g.seat < 0 ? '' : sideOfSeat(g, g.seat) === 'b' ? 'Branilec: izberi stroje' : 'Korozija: izberi rjavce';
  const el = $('#menu');
  el.innerHTML = `<div class="mg-stack ao-view ao-mpwait"><section class="mg-card mg-stack mg-center"><h2 class="mg-title" style="margin:0">${g.series ? `Igra ${g.g + 1} · ${g.series.wins[0]} : ${g.series.wins[1]}` : esc(KINDS.coop.title)}</h2>
    <p class="mg-muted" id="mpWaitTxt">${g.seat < 0 ? 'Igralci izbirajo stroje …' : 'Izbiraš …'}</p><div class="ao-mplocks" id="mpLocks"></div></section></div>`;
  lockInfo();
  if (g.seat >= 0) {
    const c = cardsFor(g, g.seat);
    const ctl = {};
    g.ctl = ctl;
    const sideTxt = g.settings.kind === 'coop' ? 'Vsak izbere svoje. Izbire drugih vidiš šele v hali.' : 'Izbira je skrita: nasprotnik jo vidi šele, ko se igra začne.';
    loadout($('#mpOver'), { level: c.level, allowed: c.allowed, slots: c.slots, pick: c.pick, title, note: sideTxt, back: '', timer: g.settings.kind === 'coop' ? PICK_S.coop : PICK_S.vs, ctl, foes: g.settings.kind === 'coop', go: 'Zakleni izbiro 🔒' })
      .then(cards => {
        if (game !== g || g.session) return;
        g.mine = cards;
        room.send('ao:pick', { g: g.g, c: cards });
        $('#mpWaitTxt') && ($('#mpWaitTxt').textContent = 'Izbira je zaklenjena. Čakam na ostale …');
      });
    const hdr = $('#mpOver .ao-load header');
    if (hdr) { const d = document.createElement('div'); d.className = 'ao-mplocks'; d.id = 'mpLocks2'; hdr.append(d); lockInfo(); }
  }
  if (g.host) startPickTimer();
}
function startPickTimer() {
  const g = game;
  clearTimeout(g.timer);
  g.timer = setTimeout(() => { if (game === g && !g.session && room?.isHost) finalize(); }, ((g.settings.kind === 'coop' ? PICK_S.coop : PICK_S.vs) + 3) * 1000);
}
function lockInfo() {
  const g = game;
  if (!g?.order) return;
  const html = g.order.map((id, i) => `<span class="${g.locked.has(i) || !id ? 'ok' : ''}" style="--c:${COLORS[i]}">${ui.who(id ? who(id) : BOT(i), 'sm', { link: false })}${g.locked.has(i) || !id ? ' 🔒' : ' …'}</span>`).join('');
  for (const id of ['#mpLocks', '#mpLocks2']) { const el = $(id); if (el) el.innerHTML = html; }
}
function hostPick(p, from) {
  const g = game;
  if (!g || !room?.isHost || g.session || p.g !== g.g || !Array.isArray(p.c)) return;
  const i = g.order.indexOf(from);
  if (i < 0) return;
  const c = cardsFor(g, i);
  g.picks.set(i, p.c.filter(u => c.allowed.includes(u)).slice(0, c.slots));
  g.locked.add(i);
  room.send('ao:lock', { g: g.g, seats: [...g.locked] });
  lockInfo();
  const here = new Set(room.players.map(x => x.id));
  if (g.order.every((id, k) => !id || !here.has(id) || g.locked.has(k))) finalize();
}
function finalize() {
  const g = game;
  if (g.final) return;
  g.final = true; clearTimeout(g.timer);
  const picks = g.order.map((id, i) => {
    const got = g.picks.get(i);
    if (got && got.length) return got;
    const c = cardsFor(g, i);
    return sideOfSeat(g, i) === 'k' ? foeLoadout('normalna', 'bot' + i + g.g) : c.pick;
  });
  room.send('ao:go', { g: g.g, picks, seed: Math.random().toString(36).slice(2, 10) });
}

/* ------------------------------------------------------------ igra v živo */

function coopRaw(s, n, seed) {
  const L = levelRaw(s.level);
  if (L.survival) { const w = SURV_WORLDS.find(k => 'surv-' + TERRAINS[k].id === s.level) || 1; return coopSurvival(w, 0, seed, n || 2); }
  const d = B.diff[s.diff] || B.diff.normalna;
  return { ...L, hpMul: (L.hpMul || 1) * d.hp };
}
/** Stanje igre iz izbir (enako pri vseh). */
export function buildState(s, order, picks, seed) {
  if (s.kind === 'coop') {
    const n = order.length, raw = coopRaw(s, n, seed), surv = s.level.startsWith('surv-') ? { world: SURV_WORLDS.find(k => 'surv-' + TERRAINS[k].id === s.level) || 1, seed } : null;
    const st = coopState(raw, { n, seed: surv ? `${raw.id}:${seed}:0` : seed, picks, split: s.split, own: s.rows, shared: s.shared, freeGrid: s.free, survival: surv });
    if (st.phase === 'izbira') st.phase = 'igra';
    return st;
  }
  const nb = s.kind === 'vs2' ? 2 : 1;
  return versusState(s.world, { b: picks.slice(0, nb), k: picks.slice(nb) }, seed);
}

function launch(p) {
  const g = game;
  clearTimeout(g.timer);
  g.ctl?.finish?.();
  $('#mpOver').classList.add('mg-hidden'); $('#mpOver').innerHTML = '';
  const st = buildState(g.settings, g.order, p.picks, p.seed);
  startSession(st, null);
}
function startSession(st, snap) {
  const g = game;
  const bots = new Map();
  if (room.isHost && st) g.order.forEach((id, i) => { if (!id) bots.set(i, botFor(st, i, { diff: 'normalna', seed: 'b' + i + g.g })); });
  g.final = false;
  const s = g.session = new Session({
    room, st, snap, me: g.seat, order: g.order, myId: hub.userId, bots, meta: { g: g.g, settings: g.settings, series: g.series },
    onInfo: (t, o) => info(t, o), onEnd: () => {},
  });
  if (s.ready) open(s);
}
function open(s) {
  const g = game;
  g.opened = true;
  const kind = g.settings.kind;
  env.startNet({
    session: s, me: g.seat, colors: COLORS, tv: g.tv, kind, side: g.seat >= 0 ? sideOfSeat(g, g.seat) : 'b',
    title: kind === 'coop' ? levelList().find(x => x.id === g.settings.level)?.name || KINDS.coop.title : `${KINDS[kind].title} · igra ${g.g + 1}`,
    names: g.order.map((id, i) => (id ? who(id) : BOT(i))),
  });
}

function info(t, o = {}) {
  const g = game;
  if (!g) return;
  if (t === 'snap' && !g.opened && g.session?.ready) { open(g.session); return; }
  if (t === 'pause') env.netPause(!!o.on, o);
  if (t === 'pz') askPause(o.from);
  if (t === 'emo') env.emote(o.from, o.e, g.order.indexOf(o.from));
  if (t === 'host') ui.toast('Host je odšel. Zdaj vodiš igro ti.', { icon: '👑' });
  if (t === 'left') ui.toast(`${who(o.id).nickname} je odšel. Njegove vrste prevzame bot.`, { icon: '🤖' });
  if (t === 'back') ui.toast(`${who(o.id).nickname} je spet tu.`, { icon: '👋' });
}
async function askPause(from) {
  const s = game?.session;
  if (!s?.isHost) return;
  const v = await ui.modal({ title: 'Prošnja za pavzo', html: `<p style="margin:0">${ui.who(who(from), 'sm', { link: false })} prosi za pavzo. Ostane jih še ${MAX_PAUSES - s.pauses}.</p>`, actions: [{ label: 'Ne zdaj', value: false }, { label: 'Pavza', value: true, kind: 'primary' }] });
  if (v && game?.session === s) s.setPause(true, from); else s.deny();
}

/** Ponovna povezava (osvežitev med igro). */
function rejoin() {
  env.toMenu();
  $('#menu').innerHTML = '<div class="mg-card mg-center ao-mpwait"><p>Vračam se v igro …</p></div>';
  game = { rejoin: true, g: -1 };
  room.send('ao:hello', {});
  setTimeout(() => { if (game?.rejoin && room) room.send('ao:hello', {}); }, 2500);
  setTimeout(() => { if (game?.rejoin && room) { ui.toast('Igra se je medtem končala.', { icon: '⌛' }); game = null; showLobby(); } }, 8000);
}
function resume(p) {
  game = { settings: p.settings, g: p.g, series: p.series, tv: false, session: null, rejoin: false };
  if (!p.playing) { pickPhase(); return; }
  game.order = orderOf(game); game.seat = game.order.indexOf(hub.userId);
  startSession(null, null);
}

function endGame() {
  if (!game) return;
  clearTimeout(game.timer);
  game.session?.destroy();
  game = null;
}

/* ------------------------------------------------------------ konec igre */

/** Konec igre (kliče game.js po napisu): napredek, XP, hub, serija, rezultati. */
export async function finished(r) {
  const g = game, st = r.net.st;
  if (!g) return;
  const solo = !room;
  const kind = g.settings.kind, n = g.order.filter(Boolean).length;
  const res = resultOf(st), seat = g.seat;
  let won = !!st.over.won, side = seat >= 0 ? sideOfSeat(g, seat) : 'b';
  if (st.vs) won = (st.over.won ? 'b' : 'k') === side;
  const play = seat >= 0;
  let xp = 0, waves = 0;
  if (play) {
    if (kind === 'coop') {
      const id = g.settings.level.startsWith('surv-') ? g.settings.level : g.settings.level;
      if (st.coopSurv) {
        waves = survived(st);
        hub.submitScore(waves, { seed: 'coop:' + g.order.length, meta: { igralci: n } });
        won = waves >= 10;
      }
      env.save(recordCoop(env.prog(), id.slice(0, 18), { won, stars: res.stars, score: res.score, bolts: st.stats.bolts, seen: Object.keys(st.stats.seen), kills: st.stats.nKills, by: st.stats.kills, placed: {} }));
      xp = 20 + (won ? 25 : 0);
      if (won) { env.unlock('skupna-izmena'); if (g.order.length >= 4 && g.order.every(Boolean)) env.unlock('cela-ekipa'); }
      hub.reportEvent('alu-obramba:coop', 1);
    } else {
      const hard = solo && g.botDiff === 'tezka';
      env.save(recordVersus(env.prog(), { won, side, hardBot: hard }));
      xp = 20 + (won ? 30 : 0);
      if (won) { env.unlock(side === 'b' ? 'branilec-zmaga' : 'korozija-zmaga'); hub.reportEvent('alu-obramba:vs-win', 1); }
      if (env.prog().vs.hard.length >= 2) env.unlock('bot-tezek');
    }
    hub.awardXp(xp, kind === 'coop' ? 'skupna izmena' : 'versus');
    hub.reportGame({ won, players: Math.max(2, n), score: kind === 'coop' ? (waves || res.score) : won ? 1 : 0 });
  }
  if (g.series) {
    g.series = recordGame(g.series, st.over.won ? 'b' : 'k');
    if (!seriesOver(g.series) && !solo) {
      interim(g, st);
      if (room.isHost) setTimeout(() => { if (game === g && room) room.send('ao:next', { g: g.g + 1 }); }, 7000);
      return;
    }
    if (play && seriesOver(g.series) && comeback(g.series) && g.series.teams[seriesWinner(g.series)].includes(hub.userId)) env.unlock('obrat');
  }
  // končni rezultati
  const players = g.order.map((id, i) => ({ ...(id ? who(id) : BOT(i)), i }));
  const winSide = st.over.won ? 'b' : 'k', done = g.series && seriesOver(g.series);
  const score = p => (done ? (g.series.teams[seriesWinner(g.series)]?.includes(g.order[p.i]) ? 1 : 0) : st.vs ? (sideOfSeat(g, p.i) === winSide ? 1 : 0) : st.over.won ? 1 : 0);
  const list = players.map(p => ({ ...p, score: score(p), scoreText: st.vs ? (score(p) ? (done ? 'Zmaga serije' : 'Zmaga') : 'Poraz') : waves ? `${waves} valov` : st.over.won ? 'Hala ubranjena' : 'Proizvodnja stoji', xp: p.id === hub.userId ? xp : undefined })).sort((a, b) => b.score - a.score);
  const title = g.series ? (solo ? (won ? 'Zmaga!' : 'Poraz') : `Serija ${g.series.wins[0]} : ${g.series.wins[1]}`) : st.over.won || waves >= 10 ? 'Izmena uspela!' : 'Proizvodnja stoji';
  const extra = `<p class="mg-center mg-muted">${esc(reasonText(st, side, play))}</p>`;
  const v = await ui.results(list, { title, again: solo ? 'Še enkrat' : room?.isHost ? 'Nazaj v lobby' : false, exit: solo ? 'Meni' : 'Zapusti sobo', extraHtml: extra });
  if (game !== g) return;
  if (solo) { endGame(); if (v === 'again') soloVersus(g.solo); else if (v !== 'hub') env.showMenu('skupaj'); return; }
  if (v === 'again' && room?.isHost) { await room.setStatus('lobby'); return; }
  if (v === 'exit' || v === 'hub') { await leave(); if (v === 'exit') env.showMenu('skupaj'); return; }
  $('#menu').innerHTML = '<div class="mg-card mg-center ao-mpwait"><p>Čakam, da host odpre lobby …</p></div>';
  env.toMenu();
}
function reasonText(st, side, play) {
  const R = { vdor: 'Rjavci so prišli do vrat v treh vrstah.', sodi: 'Branilec je razbil tri rjaste sode.', cas: 'Hala je zdržala do konca izmene.' };
  if (st.vs) return R[st.over.reason] || '';
  return play ? '' : '';
}
function interim(g, st) {
  const wb = st.over.won;
  env.toMenu();
  $('#menu').innerHTML = `<div class="mg-stack ao-view ao-mpwait"><section class="mg-card mg-stack mg-center">
    <h2 class="mg-title" style="margin:0">${wb ? 'Branilec je zmagal' : 'Korozija je zmagala'}</h2>
    <p>${esc(reasonText(st))}</p>
    <div class="ao-mpscore"><div>${g.series.teams[0].map((id, i) => ui.who(id ? who(id) : BOT(i), 'sm', { link: false })).join('')}<b>${g.series.wins[0]}</b></div><span>:</span><div><b>${g.series.wins[1]}</b>${g.series.teams[1].map((id, i) => ui.who(id ? who(id) : BOT(i + 2), 'sm', { link: false })).join('')}</div></div>
    <p class="mg-muted">Strani se zamenjata. Naslednja igra se začne čez nekaj sekund …</p></section></div>`;
}

/* ------------------------------------------------------------ versus proti botu */

export function soloVersus({ side = 'b', diff = 'normalna', world = 1 } = {}) {
  endGame();
  const s = { ...defaults('vs1'), world, tv: false };
  const order = side === 'b' ? [hub.userId, null] : [null, hub.userId];
  game = { settings: { ...s, order }, g: 0, series: newSeries([order[0]], [order[1]]), tv: false, session: null, solo: { side, diff, world }, botDiff: diff };
  game.order = order; game.seat = side === 'b' ? 0 : 1;
  const c = cardsFor(game, game.seat, true);
  env.toMenu();
  loadout($('#mpOver'), { level: c.level, allowed: c.allowed, slots: c.slots, pick: c.pick, title: side === 'b' ? 'Branilec: izberi stroje' : 'Korozija: izberi rjavce', note: `Bot: ${DIFFS[diff]}. Teren: ${TERRAINS[world].name}.`, foes: false, go: 'V boj ▶︎' }).then(cards => {
    if (!cards) { env.showMenu('skupaj'); return; }
    const other = 1 - game.seat;
    const botPick = other === 0 ? defLoadout(world) : foeLoadout(diff, 'solo');
    const picks = game.seat === 0 ? [cards, botPick] : [botPick, cards];
    const st = buildState(game.settings, order, picks, Math.random().toString(36).slice(2, 10));
    const bots = new Map([[other, botFor(st, other, { diff, seed: 'solo' })]]);
    const sess = game.session = new Session({ room: null, st, me: game.seat, order, myId: hub.userId, bots, meta: {}, botDiff: diff, onInfo: (t, o) => info(t, o) });
    game.opened = true;
    env.startNet({ session: sess, me: game.seat, colors: COLORS, tv: false, kind: 'vs1', side, solo: true, title: `Versus proti botu (${DIFFS[diff]})`, names: order.map((id, i) => (id ? who(id) : BOT(i))) });
  });
}

export { EMOTES };
