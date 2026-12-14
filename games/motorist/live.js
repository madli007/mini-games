/* =====================================================================
   MOTORIST — live.js: dirka v živo do 10 igralcev (lobby, ura sobe, ghosti v živo, host, prenos hosta,
   ponovna povezava, TV pogled, rezultati in serija treh prog). Zanka vožnje ostane v game.js, ki kliče
   frame / tick / event / finished (vrsta vožnje mode.kind === 'race').
   Vsak igralec simulira sebe; drugi so prosojni motorji brez trkov. Pravila: race.js, rules.js · protokol: net.js.

   Sporočila (room.send, vsa s predpono »m«):
     mh    { tv, req }                  pozdrav (TV naprava, zahteva sinhronizacije)
     mping { c } → mpong { to, c, h }   ura sobe (h = ura sobe pri hostu)
     mgo   { to?, gid, idx, ref, startAt, cfg, roster, S, snap }   začetek dirke / sinhronizacija (proga, igralci, serija)
     mp    { g, t, d, f, c, x, ct }     položaj (net.encodePos) + napake, kontrolna točka, x, čas točke
     mfin  { g, time, faults, cps }     cilj (ponavlja se, dokler ga host ne potrdi v mst)
     mdnf  { g, why }                   odstop / preveč napak
     mst   { g, snap, S }               stanje dirke (host: ob spremembi in vsaj vsako sekundo)
     mlobby {}                          host: nazaj v lobby
   ===================================================================== */
import { hub, ui, util } from '../../shared/hub.js';
import * as R from './rules.js';
import * as RC from './race.js';
import { NET, batchFor, sampleRun, PosSender, decodePos, LiveGhost, ClockSync } from './net.js';
import { colorsOf, trailOf, tintOf } from './gear.js';
import { lookOf } from './themes.js';
import { encodeTrack, decodeTrack } from './editor/share.js';
import * as ED from './editor/model.js';
import * as DY from './daily.js';
import { unpack, player } from './ghost.js';

const esc = ui.esc;
const $ = s => document.querySelector(s);
const QS = new URLSearchParams(location.search);
const ME = () => hub.userId;
const now = () => clock.now(Date.now());
const rid = () => Math.random().toString(36).slice(2, 10);

let G = null;                      // povezava z game.js (init)
let room = null, lobbyView = null, settingsEl = null, lastSettings = null;
let isTV = QS.get('tv') === '1';
const peers = new Map();           // id → { tv }
const clock = new ClockSync();
let race = null;                   // dirka na tej napravi
let host = null;                   // stanje hosta: { R, S, ref, roster, timer, sent, dirty, next }
let pingT = 0, pings = 0, uiT = 0;
const ZERO = { throttle: 0, brake: 0, lean: 0 };

/* ===================================================================== */
/*  Povezava z game.js                                                   */
/* ===================================================================== */

/**
 * @param {Object} deps { TRACKS, POOL, trackById, officialTracks, dailyNow, getWeekly, commTrack, startRide, stopPlay, showMenu,
 *   play(), view(), msg, sound, unlock, resume(p, entry), TOUCH }
 */
export function init(deps) {
  G = deps;
  setInterval(loop, 250);
}

/** Soba iz povezave (?room=) — game.js jo pokliče ob zagonu. */
export const fromUrl = () => hub.roomFromUrl();
export const inRoom = () => !!room;

/* ===================================================================== */
/*  Meni: ustvari / pridruži se                                          */
/* ===================================================================== */

export function menuView(m) {
  m.innerHTML = `<button class="mg-btn mg-btn--small" data-act="main">← Proge</button>
  <div class="mo-detail" style="margin-top:12px"><div class="mg-card">
    <div><span class="mg-muted">🏁 Do 10 igralcev hkrati</span><h2 style="margin:2px 0">Dirka v živo</h2>
    <p class="mg-muted" style="margin:0">Vsi vozite isto progo hkrati. Drugi so prosojni motorji brez trkov. Zmaga najboljši rezultat: čas + 5 s na napako, kot sicer.</p></div>
    <button class="mg-btn mg-btn--green mg-btn--big mg-btn--block" data-act="create">Ustvari sobo</button>
    <form class="mo-join" id="joinForm"><input class="mg-input mg-input--code" id="joinCode" maxlength="4" autocomplete="off" placeholder="KODA" aria-label="Koda sobe"><button class="mg-btn" type="submit">Pridruži se</button></form>
    <label class="mg-check"><input type="checkbox" id="tvBox" ${isTV ? 'checked' : ''}> 📺 Ta naprava je samo zaslon (TV) in ne vozi</label>
    <p class="mo-kbd">Za zabavo: sobo odpri na TV-ju ali prenosniku kot zaslon, ostali se pridružijo s telefoni prek kode ali QR kode.</p>
  </div><div class="mg-card mg-stack"><h3 style="margin:0">Kako poteka</h3>
    <ol class="mo-steps"><li>Host izbere progo (uradno, dnevno, progo tedna ali progo skupnosti), eno progo ali serijo treh, omejitev napak in čas po prvem v cilju.</li>
    <li>Odštevanje je za vse hkrati. Vsak vozi na svoji napravi.</li>
    <li>Kdor je v cilju, lahko gleda ostale. Serija: 10-8-6-5-4-3-2-1 točk.</li></ol></div></div>`;
  m.onclick = e => {
    const a = e.target.closest('[data-act]')?.dataset.act;
    if (a === 'main') G.showMenu();
    if (a === 'create') createRoom();
  };
  m.onchange = e => { if (e.target.id === 'tvBox') setTV(e.target.checked); };
  $('#joinForm').onsubmit = e => { e.preventDefault(); joinRoom($('#joinCode').value); };
}

function setTV(on) {
  isTV = !!on;
  try { const u = new URL(location.href); if (isTV) u.searchParams.set('tv', '1'); else u.searchParams.delete('tv'); history.replaceState(null, '', u); } catch { /* */ }
  if (room) hello(0);
}

async function createRoom() {
  try { enterRoom(await hub.createRoom({ maxPlayers: RC.RACE.MAX_PLAYERS, settings: { ...RC.DEFAULT_CFG, tracks: ['o:' + G.officialTracks()[0].id] }, isPublic: true })); clock.origin(); } catch (e) { ui.toast(e.message, { icon: '⚠️' }); }
}

export async function joinRoom(code) {
  try { enterRoom(await hub.joinRoom(String(code || '').trim().toUpperCase())); } catch (e) {
    if (e.code === 'wrong_game') {
      const g = (await hub.games()).find(x => x.id === e.game);
      if (g) { const l = hub.link(g.path); location.href = l + (l.includes('?') ? '&' : '?') + 'room=' + encodeURIComponent(code); return; }
    }
    const msg = { room_full: 'Soba je polna.', room_started: 'Dirka v tej sobi se je že začela.', room_not_found: 'Soba s to kodo ne obstaja.' }[e.code] || e.message;
    await ui.modal({ title: 'Ne gre', html: `<p>${esc(msg)}</p>` });
    try { const u = new URL(location.href); u.searchParams.delete('room'); history.replaceState(null, '', u); } catch { /* */ }
    G.showMenu('live');
  }
}

function enterRoom(r) {
  room = r;
  if (r.isHost && !clock.ready) clock.origin();
  wire(r);
  hello(1);
  ping();
  showLobby();
}

function hello(req) { send('mh', { tv: isTV ? 1 : 0, req }); }
function send(type, payload) { if (room && !room.left) room.send(type, payload); }

/* ===================================================================== */
/*  Lobby                                                                */
/* ===================================================================== */

let commRows = null;

export function showLobby() {
  if (!room) return G.showMenu('live');
  G.stopPlay();
  closeOverlays();
  const m = $('#menu');
  m.onclick = m.onchange = null;
  m.innerHTML = '<div class="mo-lobby"><div id="lobbyMain"></div><div id="lobbySide"></div></div>';
  lobbyView?.destroy();
  settingsEl = null;
  lobbyView = ui.lobby($('#lobbyMain'), room, {
    minPlayers: 1, title: 'Motorist — dirka v živo',
    onLeave: () => { room = null; race = null; host = null; G.showMenu('live'); },
    settingsForm: el => { settingsEl = el; renderSettings(el); return readSettings; },
  });
  renderSide();
  scrollTo(0, 0);
  if (room.isHost && !commRows) hub.listLevels({ sort: 'popular', limit: 20 }).then(r => { commRows = r || []; if (settingsEl) renderSettings(settingsEl); }).catch(() => { commRows = []; });
}

function trackOptions(sel) {
  const o = (v, n) => `<option value="${esc(v)}" ${v === sel ? 'selected' : ''}>${esc(n)}</option>`;
  const sets = [...new Set(G.officialTracks().map(t => t.set))];
  return `<optgroup label="Posebne">${o('o:rnd', '🎲 Naključna uradna proga')}${o('d', '☀️ Dnevna proga')}${o('w', '📅 Proga tedna')}</optgroup>
    ${sets.map(s => `<optgroup label="Sklop ${s}">${G.officialTracks().filter(t => t.set === s).map(t => o('o:' + t.id, `${lookOf(t).icon} ${t.name}`)).join('')}</optgroup>`).join('')}
    ${commRows?.length ? `<optgroup label="Proge skupnosti">${commRows.map(r => o('c:' + r.id, `🌍 ${r.name} (${r.nickname || '?'})`)).join('')}</optgroup>` : ''}`;
}

function renderSettings(el) {
  const s = { ...RC.DEFAULT_CFG, ...(lastSettings || room?.settings || {}) };
  const tr = Array.isArray(s.tracks) ? s.tracks : [];
  const opt = (v, cur, label) => `<option value="${v}" ${String(v) === String(cur) ? 'selected' : ''}>${label}</option>`;
  el.innerHTML = `<div class="mo-form" id="lf">
    <label>Dirka<select class="mg-select" name="series">${opt(1, s.series, 'Ena proga')}${opt(3, s.series, 'Serija treh prog (10-8-6-5-4-3-2-1)')}</select></label>
    ${[0, 1, 2].map(i => `<label class="${i && s.series < 3 ? 'mg-hidden' : ''}" data-tr="${i}">${s.series > 1 ? `Proga ${i + 1}` : 'Proga'}<select class="mg-select" name="t${i}">${trackOptions(tr[i] || (i ? 'o:rnd' : 'o:' + G.officialTracks()[0].id))}</select></label>`).join('')}
    <label>Največ napak<select class="mg-select" name="faults">${RC.RACE.FAULTS.map(v => opt(v, s.faults, v ? `${v} (potem DNF)` : 'brez omejitve')).join('')}</select></label>
    <label>Po prvem v cilju<select class="mg-select" name="limit">${RC.RACE.LIMITS.map(v => opt(v, s.limit, v ? `še ${v / 60} min` : 'brez omejitve (največ 20 min)')).join('')}</select></label>
    <label class="mg-check"><input type="checkbox" name="bots" ${s.bots ? 'checked' : ''}> 👻 Ghost rekorderja proge kot tekmec (brez točk)</label>
  </div>`;
  el.querySelector('[name=series]').onchange = () => { lastSettings = readSettings(); renderSettings(el); };
}

function readSettings() {
  const el = settingsEl?.querySelector('#lf');
  if (!el) return lastSettings || room?.settings || { ...RC.DEFAULT_CFG };
  const v = n => el.querySelector(`[name=${n}]`);
  const series = +v('series').value;
  const s = { series, limit: +v('limit').value, faults: +v('faults').value, bots: v('bots').checked, tracks: [0, 1, 2].slice(0, series).map(i => v('t' + i).value) };
  lastSettings = s;
  return s;
}

function renderSide() {
  const el = $('#lobbySide');
  if (!el || !room) return;
  const tv = [...peers.entries()].filter(([id, p]) => p.tv && room.players.some(x => x.id === id)).length;
  const riders = ridersOf().length;
  el.innerHTML = `<section class="mg-card mg-stack">
      <h2 class="mg-title" style="margin:0">Ta naprava</h2>
      <p class="mg-small mg-muted">${isTV ? '<b>📺 Samo zaslon (TV)</b>: brez lastnega motorja. Kamera sledi vodilnemu ali celotni skupini, ob strani je sprotna razvrstitev.' : 'Voziš s svojim motorjem. Na TV-ju ali prenosniku izberi »Samo zaslon«.'}</p>
      <button class="mg-btn mg-btn--ghost" id="btnTv" type="button">${isTV ? '🏍️ Vozim tudi jaz' : '📺 Samo zaslon (TV)'}</button>
      <p class="mg-small mg-muted">Vozijo: ${riders} ${util.pluralWord(riders, 'igralec', 'igralca', 'igralci', 'igralcev')}${tv ? ` · zasloni (TV): ${tv}` : ''}</p>
    </section>
    <section class="mg-card mg-stack mg-small"><b>Kontrole</b><span class="mg-muted">${G.TOUCH ? 'Levi palec: nagib. Desni palec: plin in zavora. ↺ nazaj na točko (napaka).' : '↑ plin · ↓ zavora · ← → nagib · R nazaj na točko (napaka)'}</span>
      <span class="mg-muted">Oprema iz trgovine (motor, čelada, dres, sled) se vidi vsem. Fizika je za vse enaka.</span></section>`;
  $('#btnTv').onclick = () => { setTV(!isTV); renderSide(); };
}

/** Igralci, ki vozijo (brez TV naprav). */
function ridersOf() {
  if (!room) return [];
  return room.players.filter(p => !(p.id === ME() ? isTV : peers.get(p.id)?.tv)).slice(0, RC.RACE.MAX_PLAYERS)
    .map(p => ({ id: p.id, name: p.nickname, nickname: p.nickname, avatar: p.avatar, equipped: p.equipped || {} }));
}

/* ===================================================================== */
/*  Sporočila                                                            */
/* ===================================================================== */

function wire(r) {
  r.onPlayers(() => { if ($('#lobbySide')) renderSide(); });
  r.onStart(settings => {
    lastSettings = settings;
    if (r.isHost) { r.setStatus('lobby').catch(() => {}); hostStart(settings, 0, null); }
    else G.msg('Pripravljam progo …', 3000);
  });
  r.on('hostChanged', ({ hostId }) => {
    const p = r.players.find(x => x.id === hostId);
    if (race) ui.toast('Novi host: ' + (p?.nickname || '?'), { icon: '👑' });
    if (hostId === ME()) becomeHost();
  });
  r.on('kicked', () => { room = null; race = null; host = null; ui.toast('Host te je odstranil iz sobe.', { icon: '🚪' }); G.showMenu('live'); });
  r.on('mh', (p, from) => {
    if (!p || typeof p !== 'object') return;
    peers.set(from, { tv: !!p.tv });
    if (p.req && from !== ME()) { hello(0); if (host && !host.R.over) sendGo(from); }
    if ($('#lobbySide')) renderSide();
  });
  r.on('mping', (p, from) => { if (r.isHost && from !== ME() && clock.ready) send('mpong', { to: from, c: p?.c, h: now() }); });
  r.on('mpong', p => { if (p?.to === ME() && !r.isHost) { clock.add(p.c, p.h, Date.now()); pings++; } });
  r.on('mgo', (p, from) => { if ((!p.to || p.to === ME()) && from === r.hostId) onGo(p); });
  r.on('mst', (p, from) => { if (from === r.hostId) onState(p); });
  r.on('mp', (p, from) => onPos(p, from));
  r.on('mfin', (p, from) => { if (host && p?.g === host.R.gid && !host.R.over) hostFinish(from, p); });
  r.on('mdnf', (p, from) => { if (host && p?.g === host.R.gid) { RC.onGiveUp(host.R, from, String(p.why || 'odstop').slice(0, 12)); host.dirty = true; } });
  r.on('mlobby', (p, from) => { if (from === r.hostId && from !== ME()) { race = null; showLobby(); } });
}

function ping() { if (room && !room.isHost) { send('mping', { c: Date.now() }); pingT = Date.now(); } }

/* ===================================================================== */
/*  Host                                                                 */
/* ===================================================================== */

/** Proga iz izbire v lobbyju → ref (gre vsem) in proga. */
async function resolveSpec(spec) {
  const off = G.officialTracks();
  if (spec === 'o:rnd') { const t = off[Math.floor(Math.random() * off.length)]; return { k: 'o', id: t.id }; }
  if (spec?.startsWith('o:') && G.trackById(spec.slice(2))) return { k: 'o', id: spec.slice(2) };
  if (spec === 'd') return { k: 'd', day: hub.dailySeed() };
  if (spec === 'w') {
    const w = await G.getWeekly();
    return w.row ? { k: 'c', id: w.row.id, name: w.T.name, dev: w.row.dev_ms, data: await encodeTrack(w.T) } : { k: 'o', id: w.T.id };
  }
  if (spec?.startsWith('c:')) {
    const row = await hub.getLevel(spec.slice(2));
    if (!row) throw new Error('Proge skupnosti ni več.');
    const T = G.commTrack(row);
    return { k: 'c', id: row.id, name: T.name, dev: row.dev_ms, data: await encodeTrack(T) };
  }
  return { k: 'o', id: off[0].id };
}

/** ref → proga (vsi odjemalci; prejeta proga skupnosti gre skozi sanitizeTrack in check). */
const trackCache = new Map();
async function trackOf(ref) {
  if (!ref) return null;
  if (ref.k === 'o') return G.trackById(ref.id) || null;
  if (ref.k === 'd') return { ...DY.dailyTrack(ref.day, G.POOL, G.TRACKS.filter(t => t.set >= 1 && t.set <= 2)), name: 'Dnevna proga' };
  if (ref.k === 'c') {
    const key = ref.id + ':' + (ref.data || '').length;
    if (trackCache.has(key)) return trackCache.get(key);
    if (!ref.data) return null;
    const T0 = await decodeTrack(ref.data);
    const errs = ED.check(T0);
    if (errs.length) throw new Error(errs[0]);
    const dev = Math.max(1000, Math.min(600000, +ref.dev || 60000));
    const T = { ...T0, id: 'c:' + String(ref.id).slice(0, 40), name: String(ref.name || T0.name || 'Proga skupnosti').slice(0, 40), set: 0, dev, medals: R.medalsFromDev(dev) };
    trackCache.set(key, T);
    return T;
  }
  return null;
}

const refLite = ref => (ref?.k === 'c' ? { k: 'c', id: ref.id, name: ref.name, dev: ref.dev } : ref);

async function hostStart(settings, idx, S) {
  const cfg = RC.cleanCfg(settings), specs = Array.isArray(settings?.tracks) ? settings.tracks : [];
  let ref;
  try { ref = await resolveSpec(specs[idx] || specs[0]); } catch (e) { ui.toast('Proge ni bilo mogoče naložiti: ' + e.message, { icon: '⚠️' }); ref = { k: 'o', id: G.officialTracks()[0].id }; }
  const roster = ridersOf();
  if (!roster.length) { ui.toast('Nihče ne vozi: vsi so samo zasloni.', { icon: '📺' }); return; }
  const startAt = now() + RC.RACE.COUNT_MS + (idx ? 0 : 800);
  const R0 = RC.createRace({ gid: rid(), idx, roster, cfg, startAt });
  clearTimeout(host?.next);
  host = { R: R0, S: S || { n: cfg.series, settings: { ...settings }, races: [], names: [] }, ref, roster, sent: 0, dirty: true, next: 0, T: null };
  host.S.names[idx] = (await trackOf(ref).catch(() => null))?.name || '';
  host.T = await trackOf(ref).catch(() => null);
  sendGo(null);
}

function goMsg(to) {
  const h = host;
  return { to: to || undefined, gid: h.R.gid, idx: h.R.idx, ref: h.ref, startAt: h.R.startAt, cfg: h.R.cfg, roster: h.roster, S: h.S, snap: RC.snapshot(h.R) };
}
function sendGo(to) { if (host) send('mgo', goMsg(to)); }

async function hostFinish(from, p) {
  const T = host.T || await trackOf(host.ref).catch(() => null);
  if (!T) return;
  const f = { time: +p.time, faults: p.faults | 0, cps: Array.isArray(p.cps) ? p.cps.slice(0, 64).map(Number) : [] };
  const res = RC.onFinish(host.R, from, f, now(), T);
  if (!res.ok && !res.dup) console.info('Motorist: cilj zavrnjen', from, res.why);
  host.dirty = true;
}

function becomeHost() {
  const r = race;
  if (!r) return;
  // nadaljuj iz zadnjega znanega stanja (posnetek iz mst / mgo)
  const R0 = RC.restore(r.snap, now());
  if (!R0) return;
  host = { R: R0, S: r.S || { n: R0.cfg.series, settings: lastSettings || {}, races: [], names: [] }, ref: r.ref, roster: r.roster, sent: 0, dirty: true, next: 0, T: r.T };
  if (r.ref?.k === 'c' && !r.ref.data && r.refFull) host.ref = r.refFull;
  if (R0.over) hostAfterOver();
  ui.toast('Prevzel si vodenje dirke.', { icon: '👑' });
}

function hostTick() {
  const h = host, t = now();
  if (!room?.isHost) { host = null; return; }
  if (!h.R.over) {
    RC.presence(h.R, room.players.map(p => p.id), t);
    if (RC.checkOver(h.R, t)) { h.dirty = true; hostAfterOver(); }
  }
  if (h.dirty || t - h.sent > NET.STATE_MS) {
    send('mst', { g: h.R.gid, snap: RC.snapshot(h.R), S: h.S });
    h.sent = t; h.dirty = false;
  }
}

/** Konec dirke pri hostu: rezultat v serijo, naslednja proga čez 10 s. */
function hostAfterOver() {
  const h = host;
  if (h.S.races.length <= h.R.idx) h.S.races[h.R.idx] = compact(RC.standings(h.R));
  if (h.S.races.length < h.S.n && !h.next) h.next = setTimeout(() => { if (host === h && room?.isHost) hostStart(h.S.settings, h.R.idx + 1, h.S); }, 10000);
  h.dirty = true;
}
const compact = list => list.map(e => ({ id: e.id, place: e.place, st: e.st, score: e.score, faults: e.faults, time: e.time, why: e.why }));

/** Host: naslednja proga serije takoj. */
function hostNextNow() { if (host?.next) { clearTimeout(host.next); host.next = 0; hostStart(host.S.settings, host.R.idx + 1, host.S); } }

/** Host: nazaj v lobby (po koncu). */
function hostToLobby() { if (host) { clearTimeout(host.next); host = null; } send('mlobby', {}); race = null; showLobby(); }

/* ===================================================================== */
/*  Odjemalec: začetek, stanje, položaji                                 */
/* ===================================================================== */

async function onGo(m) {
  if (!m || typeof m.gid !== 'string') return;
  if (race?.gid === m.gid) { race.S = m.S || race.S; if (m.ref?.data) race.refFull = m.ref; onState({ g: m.gid, snap: m.snap, S: m.S }); return; }
  let T;
  try { T = await trackOf(m.ref); } catch (e) { ui.toast('Proge iz sobe ni mogoče prebrati: ' + e.message, { icon: '⚠️' }); return; }
  if (!T) { hello(1); return; }
  closeOverlays();
  lobbyView?.destroy(); lobbyView = null;
  const roster = (m.roster || []).slice(0, RC.RACE.MAX_PLAYERS);
  const role = !isTV && roster.some(r => r.id === ME()) ? 'ride' : 'watch';
  race = {
    gid: m.gid, idx: m.idx | 0, ref: refLite(m.ref), refFull: m.ref?.data ? m.ref : null, T, startAt: +m.startAt, cfg: RC.cleanCfg(m.cfg), roster, S: m.S || null,
    snap: m.snap || null, role, rivals: new Map(), sender: new PosSender(), fin: null, finT: 0, out: false, shown: false, reported: false,
    cam: 'lead', watch: null, watchT: 0, tags: new Map(), countdown: false, bot: null, resumed: false, doneAt: 0,
  };
  for (const r of roster) if (r.id !== ME()) race.rivals.set(r.id, new LiveGhost());
  await G.startRide(T, { kind: 'race', back: ['live'] });
  const p = G.play();
  if (!p || race?.gid !== m.gid) return;
  setupView(p);
  // ponovna povezava sredi dirke: nazaj na zadnjo kontrolno točko z istimi napakami (hrani jih host)
  const me = m.snap?.entries?.[ME()];
  if (role === 'ride' && me && now() > race.startAt + 1500) {
    if (me.st === 'riding') { G.resume(p, { cp: me.cp, faults: me.faults, t: (now() - race.startAt) / 1000, cpTimes: me.cps.map(c => c / 1000) }); race.resumed = true; G.msg('Nazaj v dirki · kontrolna točka ' + (me.cp + 1), 1800); }
    else { race.out = true; race.fin = me.st === 'done' ? { time: me.time, faults: me.faults, cps: me.cps } : null; race.doneAt = Date.now(); p.waiting = true; }
  }
  if (race.cfg.bots) loadBot(race);
  ui.toast(`${T.name}${race.S?.n > 1 ? ` · proga ${race.idx + 1} od ${race.S.n}` : ''}`, { icon: '🏁' });
}

function setupView(p) {
  const v = G.view();
  v.hideSelf(race.role === 'watch');
  const list = race.roster.filter(r => r.id !== ME()).map((r, i) => ({
    id: r.id, src: { sample: t => race?.rivals.get(r.id)?.sample(t), stale: () => (Date.now() - (race?.rivals.get(r.id)?.recv || 0)) / 1000 > NET.STALE },
    colors: colorsOf(r.equipped), trail: trailOf(r.equipped), lite: G.TOUCH && race.roster.length > 4 || v.key === 'low',
  }));
  v.setRivals(list);
  ensureHud();
  $('#play').classList.add('mo-live');
  $('#play').classList.toggle('mo-tv', race.role === 'watch');
  const tags = $('#liveTags');
  tags.innerHTML = '';
  race.tags.clear();
  race.roster.forEach((r, i) => {
    if (r.id === ME() && race.role === 'ride') return;
    const d = document.createElement('div');
    d.className = 'mo-tag'; d.style.setProperty('--c', tintOf(r.equipped, i));
    d.innerHTML = ui.who({ ...r, nickname: r.name }, 'sm', { link: false });
    tags.appendChild(d); race.tags.set(r.id, d);
  });
  p.waiting = true;
}

async function loadBot(r) {
  if (r.ref.k !== 'o' && r.ref.k !== 'c') return;
  const level = r.ref.k === 'o' ? r.ref.id : R.customSeed(r.ref.id);
  try {
    const top = (await hub.getGhosts({ level, limit: 1 }))[0];
    if (!top || race !== r) return;
    const g = await hub.getGhost({ level, userId: top.user_id });
    if (!g?.data || race !== r) return;
    const pl = player(unpack(g.data), 'bot');
    r.bot = { id: '__bot', name: '👻 ' + (top.nickname || 'rekord'), pl };
    const v = G.view(), cur = [...(v.rivals?.values() || [])].map(o => ({ id: o.id, src: o.src, colors: o.colors, trail: o.trail, lite: o.lite }));
    v.setRivals([...cur, { id: '__bot', src: { sample: t => { const s = pl.sample(t); return s && !s.done ? s : null; }, stale: () => false }, colors: colorsOf(top.equipped), trail: 'brez', lite: true }]);
    const d = document.createElement('div');
    d.className = 'mo-tag mo-tag--bot'; d.textContent = r.bot.name;
    $('#liveTags').appendChild(d); r.tags.set('__bot', d);
  } catch (e) { console.info('Motorist: ghost tekmeca ni na voljo.', e?.message || e); }
}

function onState(m) {
  const r = race;
  if (!r || !m || m.g !== r.gid || !m.snap) return;
  r.snap = m.snap;
  if (m.S) r.S = m.S;
  const me = m.snap.entries?.[ME()];
  if (me && r.role === 'ride' && !r.out && (me.st === 'dnf' || me.st === 'out') && !r.fin) {
    r.out = true;
    G.msg(me.why === 'cas' ? 'Čas je potekel — DNF' : me.why === 'napake' ? 'Preveč napak — DNF' : 'Izločen iz dirke', 2400);
    const p = G.play(); if (p && p.state === 'ride') { p.state = 'done'; r.doneAt = Date.now(); }
  }
  if (m.snap.over && !r.shown) showResults();
}

function onPos(p, from) {
  if (!p) return;
  const r = race;
  if (r && p.g === r.gid && from !== ME()) { const g = r.rivals.get(from); if (g) g.push(decodePos(p), Date.now()); }
  if (host && p.g === host.R.gid && !host.R.over) {
    const e = host.R.entries[from], before = e?.st;
    RC.onProgress(host.R, from, { f: p.f, c: p.c, x: p.x, ct: p.ct }, now());
    if (e && e.st !== before) host.dirty = true;
  }
}

/* ===================================================================== */
/*  Klici iz zanke vožnje (game.js)                                      */
/* ===================================================================== */

/** Na vsako sličico. @returns {{go:boolean, block:boolean, rivalT:number, focus:Object|null}} */
export function frame(p, dt) {
  const r = race;
  if (!r) return { go: false, block: true, rivalT: null, focus: null };
  const t = (now() - r.startAt) / 1000;
  // odštevanje, poravnano na uro sobe
  if (!r.countdown && t > -3.2 && t < 0.5 && !r.resumed) { r.countdown = true; ui.countdown(Math.max(1, Math.min(3, Math.ceil(-t))), { go: 'GREMO!', step: 1000 }); }
  if (t < -3.2) { G.msg(`Start čez ${Math.ceil(-t)} s`, 0); r.startMsg = true; } else if (r.startMsg) { r.startMsg = false; G.msg(''); }
  const go = r.role === 'ride' && !r.out && !r.fin && t >= 0;
  const focus = camFocus(p, t);
  if (Date.now() - uiT > 200) { uiT = Date.now(); board(t); }
  tags();
  return { go, block: !!$('#overlay:not(.mg-hidden)') && r.role === 'ride', rivalT: Math.max(0, t - NET.DELAY), focus };
}

/** Po vsakem koraku fizike (vzorčenje položaja 20/s). */
export function tick(p) {
  const r = race;
  if (!r || r.role !== 'ride' || r.out) return;
  const run = p.run, m = r.sender.push(run.t, sampleRun(run), batchFor(r.roster.length));
  if (m) send('mp', { g: r.gid, ...m, f: run.faults, c: run.cp, x: Math.round(run.W.bike.chassis.getPosition().x * 10) / 10, ct: run.cp >= 0 ? Math.round(run.cpTimes[run.cp] * 1000) : undefined });
}

/** Dogodek fizike (padec: omejitev napak). */
export function event(p, e) {
  const r = race;
  if (!r || r.role !== 'ride' || r.out) return;
  if (e.type === 'crash' && R.overFaultLimit(p.run.faults, r.cfg.faults)) {
    r.out = true; r.doneAt = Date.now();
    send('mdnf', { g: r.gid, why: 'napake' });
    send('mp', { g: r.gid, t: 0, d: '', f: p.run.faults, c: p.run.cp });
    G.msg('Preveč napak — DNF', 2400);
    p.state = 'done';
  }
}

/** Cilj na tej napravi. */
export function finished(p) {
  const r = race;
  if (!r || r.role !== 'ride' || r.fin) return;
  const run = p.run;
  p.state = 'done';
  r.fin = { g: r.gid, time: Math.round(run.finishTime * 1000), faults: run.faults, cps: run.cpTimes.map(c => Math.round(c * 1000)) };
  r.doneAt = Date.now();
  send('mfin', r.fin); r.finT = Date.now();
  G.msg(`Cilj! ${R.fmt(R.scoreOf(r.fin.time, r.fin.faults))}`, 2200);
}

/** Pavza v dirki: čas teče naprej. */
export function pause(p) {
  const o = $('#overlay');
  o.innerHTML = `<div class="mg-card"><h2 style="margin:0">Dirka teče naprej</h2><p class="mg-muted" style="margin:0">${esc(p.track.name)}${race?.S?.n > 1 ? ` · proga ${race.idx + 1} od ${race.S.n}` : ''}</p>
    <button class="mg-btn mg-btn--green mg-btn--block" data-o="go">Nadaljuj</button>
    ${race?.role === 'ride' && !race.out && !race.fin ? '<button class="mg-btn mg-btn--block" data-o="quit">Odstopi (DNF)</button>' : ''}
    <button class="mg-btn mg-btn--block mg-btn--danger" data-o="leave">Zapusti sobo</button>
    <p class="mo-kbd">Med pavzo motor stoji, ura pa teče.</p></div>`;
  o.classList.remove('mg-hidden');
  o.querySelector('[data-o="go"]').focus();
  o.onclick = async e => {
    const k = e.target.closest('[data-o]')?.dataset.o;
    if (k === 'go') o.classList.add('mg-hidden');
    if (k === 'quit' && race) { race.out = true; race.doneAt = Date.now(); send('mdnf', { g: race.gid, why: 'odstop' }); p.state = 'done'; o.classList.add('mg-hidden'); G.msg('Odstopil si', 1600); }
    if (k === 'leave' && await ui.confirm('Zapustim sobo? Dirka se zate konča.', { danger: true, yes: 'Zapusti' })) leave();
  };
}

export async function leave() {
  if (race?.role === 'ride' && !race.fin) send('mdnf', { g: race.gid, why: 'odsel' });
  race = null; host = null;
  lobbyView?.destroy(); lobbyView = null;
  try { await room?.leave(); } catch { /* */ }
  room = null;
  G.showMenu('live');
}

/* ===================================================================== */
/*  Kamera (TV, gledanje po cilju), razvrstitev, imena                   */
/* ===================================================================== */

/** Vnosi z najsvežejšim x (iz ghostov v živo) za sprotno razvrstitev. */
function liveEntries() {
  const r = race, base = r.snap?.entries || Object.fromEntries(r.roster.map(q => [q.id, { id: q.id, st: 'riding', faults: 0, cp: -1, x: 0 }]));
  const v = G.view(), xs = new Map((v?.rivalStates() || []).map(s => [s.id, s.x]));
  const p = G.play();
  return Object.values(base).map(e => {
    const o = { ...e };
    if (o.st === 'riding' && xs.has(o.id)) o.x = xs.get(o.id);
    if (o.id === ME() && r.role === 'ride' && p?.run && o.st === 'riding') { o.x = p.run.W.bike.chassis.getPosition().x; o.cp = p.run.cp; o.faults = p.run.faults; if (r.fin) { o.st = 'done'; o.time = r.fin.time; o.at = Infinity; } }
    return o;
  });
}

function camFocus(p, t) {
  const r = race;
  const watching = r.role === 'watch' || ((r.fin || r.out) && Date.now() - r.doneAt > 2500 && r.cam !== 'me');
  if (!watching) return null;
  const st = G.view().rivalStates().filter(s => !s.stale && s.id !== '__bot');
  const ent = r.snap?.entries || {};
  const riding = st.filter(s => (ent[s.id]?.st || 'riding') === 'riding');
  const pool = riding.length ? riding : st;
  if (!pool.length) { const T = r.T; return { x: (T.start?.x || 0) + 3, y: 1, span: 0 }; }
  if (r.cam === 'group' && pool.length > 1) {
    const xs = pool.map(s => s.x), ys = pool.map(s => s.y), lo = Math.min(...xs), hi = Math.max(...xs);
    return { x: (lo + hi) / 2, y: ys.reduce((a, b) => a + b, 0) / ys.length, span: hi - lo };
  }
  let s = r.watch && pool.find(q => q.id === r.watch);
  if (!s) { s = pool.reduce((a, b) => (b.x > a.x ? b : a)); if (r.cam === 'lead') r.watch = null; }
  return { x: s.x, y: s.y, span: 0 };
}

function ensureHud() {
  if ($('#liveBoard')) return;
  const play = $('#play');
  play.insertAdjacentHTML('beforeend', `<div class="mo-tags" id="liveTags" aria-hidden="true"></div>
    <div class="mo-board" id="liveBoard" aria-live="off"></div>
    <div class="mo-cam mg-hidden" id="liveCam"><button class="mo-btn" data-cam="prev" aria-label="Prejšnji">◀</button><span id="liveCamName"></span><button class="mo-btn" data-cam="next" aria-label="Naslednji">▶</button><button class="mo-btn" data-cam="group" aria-label="Skupina">👥</button><button class="mo-btn" data-cam="me" aria-label="Moj motor">🏍️</button></div>`);
  $('#liveCam').onclick = e => {
    const k = e.target.closest('[data-cam]')?.dataset.cam, r = race;
    if (!k || !r) return;
    const ids = G.view().rivalStates().filter(s => s.id !== '__bot').map(s => s.id);
    if (k === 'group') r.cam = r.cam === 'group' ? 'lead' : 'group';
    if (k === 'me') r.cam = r.cam === 'me' ? 'lead' : 'me';
    if ((k === 'prev' || k === 'next') && ids.length) { const i = ids.indexOf(r.watch); r.watch = ids[(i + (k === 'next' ? 1 : ids.length - 1) + (i < 0 ? (k === 'next' ? 0 : 1) : 0)) % ids.length]; r.cam = 'pick'; }
  };
}

function board(t) {
  const r = race, el = $('#liveBoard');
  if (!el) return;
  const list = R.raceOrder(liveEntries()), names = new Map(r.roster.map((q, i) => [q.id, { ...q, i }]));
  const dl = r.snap ? RC.deadline({ ...r.snap, cfg: r.cfg }) : null, left = dl != null && r.snap?.firstAt != null && r.cfg.limit ? Math.max(0, dl - now()) : null;
  const tv = r.role === 'watch', small = G.TOUCH && !tv;
  const meI = list.findIndex(e => e.id === ME());
  const rows = small ? list.filter((e, i) => i < 3 || i === meI) : list;
  const lead = list[0];
  el.innerHTML = `<div class="mo-board__h">${r.S?.n > 1 ? `Proga ${r.idx + 1}/${r.S.n} · ` : ''}${left != null ? `⏱ ${R.fmt(left).replace(/,\d+$/, '')}` : t < 0 ? 'Start …' : '🏁 Dirka'}</div>
    ${rows.map(e => {
      const q = names.get(e.id) || { name: '?', i: 0 }, c = tintOf(q.equipped, q.i);
      const info = e.st === 'done' ? (lead && lead !== e && lead.st === 'done' ? R.fmtDiff(e.score - lead.score) : R.fmt(e.score)) : e.st === 'dnf' ? 'DNF' : e.st === 'out' ? 'odšel' : `🚩${e.cp + 1}${e.faults ? ` ✖${e.faults}` : ''}`;
      return `<div class="mo-board__r ${e.id === ME() ? 'me' : ''} ${e.st}"><b>${e.place}.</b><i style="background:${c}"></i><span>${esc(q.name)}</span><em>${info}</em></div>`;
    }).join('')}`;
  const cam = $('#liveCam'), watching = r.role === 'watch' || r.fin || r.out;
  cam.classList.toggle('mg-hidden', !watching);
  if (watching) $('#liveCamName').textContent = r.cam === 'group' ? 'Skupina' : r.cam === 'me' ? 'Moj motor' : r.watch ? names.get(r.watch)?.name || '' : 'Vodilni';
  // fin ponavljaj, dokler ga host ne potrdi
  if (r.fin && r.snap?.entries?.[ME()]?.st === 'riding' && Date.now() - r.finT > 1200) { send('mfin', r.fin); r.finT = Date.now(); }
}

function tags() {
  const r = race, v = G.view();
  if (!r || !v) return;
  const st = new Map(v.rivalStates().map(s => [s.id, s]));
  for (const [id, d] of r.tags) {
    const s = st.get(id), q = s && v.project(s.x, s.y + 1.7, -0.7);
    if (!q || q.x < -60 || q.x > v.w + 60) { d.style.display = 'none'; continue; }
    d.style.display = '';
    d.style.transform = `translate(${Math.round(q.x)}px,${Math.round(q.y)}px) translate(-50%,-100%)`;
    d.classList.toggle('stale', !!s.stale);
  }
}

/* ===================================================================== */
/*  Rezultati, serija, nagrade                                           */
/* ===================================================================== */

async function showResults() {
  const r = race;
  r.shown = true;
  const order = R.raceOrder(Object.values(r.snap.entries)), n = r.roster.length;
  const who = id => { const q = r.roster.find(x => x.id === id) || { id, name: '?' }; return { ...q, nickname: q.name }; };
  const meE = order.find(e => e.id === ME());
  let xp = 0;
  if (meE && r.role === 'ride' && !r.reported) {
    r.reported = true;
    const won = meE.place === 1 && meE.st === 'done' && n >= 2;
    hub.reportGame({ won, players: n, score: meE.score ?? null, daily: false });
    try { xp = (await hub.awardXp(15 + (won ? 25 : 0), 'motorist: dirka'))?.granted || 0; } catch { xp = 0; }
    if (won) G.unlock('zmaga-v-zivo');
    if (n >= RC.RACE.MAX_PLAYERS) G.unlock('polna-soba');
    const second = order[1];
    if (won && second?.st === 'done' && second.score - meE.score < 100) G.unlock('foto-finis');
    if (won && meE.faults === 0) G.unlock('brez-padca-v-zivo');
  }
  const S = r.S, races = S ? [...(S.races || [])] : [];
  if (S && !races[r.idx]) races[r.idx] = compact(order);
  const series = S && S.n > 1;
  const fmtE = e => (e.st === 'done' ? `${R.fmt(e.score)}${e.faults ? ` (${e.faults} ✖)` : ''}` : e.st === 'dnf' ? `DNF${e.why === 'cas' ? ' · čas' : e.why === 'napake' ? ' · napake' : ''}` : 'odšel');
  await new Promise(res => setTimeout(res, 1800));
  if (race !== r) return;
  if (series && races.filter(Boolean).length < S.n) {
    // vmesni zaslon serije
    const tab = R.seriesTable(races.filter(Boolean));
    const o = $('#overlay');
    o.innerHTML = `<div class="mg-card"><h2 style="margin:0">Proga ${r.idx + 1} od ${S.n}: ${esc(r.T.name)}</h2>
      <table class="mg-table mo-res"><tbody>${order.map(e => `<tr class="${e.id === ME() ? 'mg-me' : ''}"><td class="mg-rank">${e.place}.</td><td>${ui.who(who(e.id), 'sm', { link: false })}</td><td class="mg-num">${fmtE(e)}</td><td class="mg-num">+${R.seriesPoints(e.place, e.st)}</td></tr>`).join('')}</tbody></table>
      <h3 style="margin:6px 0 0">Serija</h3>
      <table class="mg-table mo-res"><tbody>${tab.map((e, i) => `<tr class="${e.id === ME() ? 'mg-me' : ''}"><td class="mg-rank">${i + 1}.</td><td>${ui.who(who(e.id), 'sm', { link: false })}</td><td class="mg-num"><b>${e.pts}</b> t.</td></tr>`).join('')}</tbody></table>
      ${xp ? `<div>+${xp} XP</div>` : ''}<p class="mg-muted" id="nextIn">Naslednja proga čez nekaj sekund …</p>
      ${room?.isHost ? '<button class="mg-btn mg-btn--green mg-btn--block" data-o="next">Naslednja proga zdaj</button>' : ''}</div>`;
    o.classList.remove('mg-hidden');
    o.onclick = e => { if (e.target.closest('[data-o="next"]')) hostNextNow(); };
    return;
  }
  // končni rezultat (ena proga ali konec serije)
  const tab = series ? R.seriesTable(races) : null;
  const list = series
    ? tab.map(e => ({ ...who(e.id), id: e.id, scoreText: `${e.pts} t.`, xp: e.id === ME() ? xp : 0 }))
    : order.map(e => ({ ...who(e.id), id: e.id, scoreText: fmtE(e), xp: e.id === ME() ? xp : 0 }));
  const extra = series ? `<p class="mg-muted mg-center">Serija ${S.n} prog: ${(S.names || []).filter(Boolean).map(esc).join(' · ')}</p>` : `<p class="mg-muted mg-center">${esc(r.T.name)} · rezultat = čas + 5 s na napako</p>`;
  const v = await ui.results(list, { title: series ? '🏆 Konec serije' : '🏁 Rezultati dirke', again: room?.isHost ? 'Nova dirka' : 'V lobby', exit: 'Zapusti sobo', extraHtml: extra });
  if (race !== r) return;
  if (v === 'again') { if (room?.isHost) hostToLobby(); else { race = null; showLobby(); } }
  else if (v === 'exit') leave();
}

function closeOverlays() { document.querySelectorAll('.mg-modal-back').forEach(x => x.remove()); $('#overlay')?.classList.add('mg-hidden'); }

/* ===================================================================== */
/*  Zanka (4×/s): host, ura                                              */
/* ===================================================================== */

function loop() {
  if (!room) return;
  if (room.isHost && host) hostTick();
  if (!room.isHost && Date.now() - pingT > (pings < 6 ? 700 : 8000)) ping();
}

/** Ali vožnja teče v dirki (game.js: brez pavze ob skritem zavihku). */
export const active = () => !!race;
