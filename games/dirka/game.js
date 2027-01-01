/* =====================================================================
   HRČKOVA DIRKA — game.js: meni, lobby, potek igre (odštevanje, dirka, med dirkami, konec),
   mreža, HUD, zvok, nagrade.

   Vsaka naprava ima celo dirko (race.js → sess.R); razlika je le, katere krogle simulira:
     ghosti  vsak svojo ('pos' ~12×/s, 'fin' ob cilju), host še bote ('snap')
     trki    host vse ('snap' 15×/s z dogodki), klienti pošiljajo vhod ('in') in napovedujejo svojo
   Host pošilja 'full' 1×/s (faza, časi, stanje) za prenos hosta, ponovno povezavo in potrditev ciljev.
   ===================================================================== */
import { hub, ui } from '../../shared/hub.js';
import { postaviMeni } from '../../shared/meni.js';
import * as S from '../../shared/storage.js';
import { rng } from '../../shared/util.js';
import { gameAch } from '../../shared/achievements.js';
import { makeBody, advanceWorld, stepBody } from '../krogla/physics.js';
import { DEFAULT_SKIN, QUALITY, QUALITY_ORDER, detectQuality } from '../krogla/render.js';
import { Input } from '../krogla/input.js';
import { PALETTE } from '../rusilec/match.js';
import { dash, tickDash } from '../rusilec/collide.js';
import { encodeInput, decodeInput, correct, EventLog, EventSink } from '../rusilec/net.js';
import { ArenaAudio } from '../rusilec/sound.js';
import { routeAt } from '../frnikole/race.js';
import * as TR from './track.js';
import * as RC from './race.js';
import * as LG from './logic.js';
import { botInput, botName, BOT_LEVELS } from './bots.js';
import { NET, posHz, packCars, unpackCars, Remote, applyCar, leadGroup } from './net.js';
import { RaceRenderer, yawOf } from './view.js';

const GAME = 'dirka', STEP = RC.STEP;
const COUNT = 5.2;      // od nove dirke do starta (s): nalaganje proge, ogled, odštevanje
const BETWEEN = 14;     // med dirkami turnirja (s)
const $ = s => document.querySelector(s);
const esc = s => ui.esc(String(s ?? ''));
const QS = new URLSearchParams(location.search);
const DEV = QS.has('dev');
const reduced = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; } };
const nowS = () => performance.now() / 1000;
const ACH = gameAch(GAME);

/* ===================================================================== */
/*  Stanje                                                               */
/* ===================================================================== */

let TRACKS = [], IDS = [];
let ME = null;
let room = null;
let isTV = false;
let lobbyView = null, lastCfg = null;
let renderer = null, input = null, engineFailed = false;
const audio = new ArenaAudio();
// samo nastavitve naprave (lokalno); napredka, ki bi ga bilo treba hraniti, igra nima: časi so na lestvicah
const settings = Object.assign({ sfx: true, music: true, quality: 'auto', calm: false, touch: 'stick' }, S.load('dirka:settings', {}));
const saveSettings = () => S.save('dirka:settings', settings);
const mySkin = sanitizeSkin(Object.assign({}, DEFAULT_SKIN, S.load('krogla:skin', {})));
let myAch = new Set();
/** id → { sk, tv } (iz sporočil 'hello'). */
const peers = new Map();
const handlers = new Map();
let dashCount = 0, resetCount = 0;
let sess = null;
let overShown = null;

const net = {
  send(type, payload) {
    if (room && !room.left) { room.send(type, payload); return; }
    queueMicrotask(() => (handlers.get(type) || []).forEach(f => f(payload, ME)));   // vadba: le sebi
  },
};
function onMsg(type, fn) {
  if (!handlers.has(type)) handlers.set(type, []);
  handlers.get(type).push(fn);
}

function sanitizeSkin(s) {
  const o = { ...DEFAULT_SKIN };
  if (!s || typeof s !== 'object') return o;
  for (const k of ['glass', 'rim', 'fur', 'tint']) if (typeof s[k] === 'string' && /^#[0-9a-f]{6}$/i.test(s[k])) o[k] = s[k];
  if (typeof s.opacity === 'number') o.opacity = Math.max(0.1, Math.min(0.6, s.opacity));
  if (typeof s.roughness === 'number') o.roughness = Math.max(0, Math.min(0.3, s.roughness));
  if (['none', 'stripes', 'dots', 'stars', 'hex'].includes(s.pattern)) o.pattern = s.pattern;
  if (s.rider === 'hamster' || (typeof s.rider === 'string' && [...s.rider].length <= 2)) o.rider = s.rider;
  o.trail = null;
  return o;
}
const skinFor = r => (r.bot ? DEFAULT_SKIN : r.id === ME ? mySkin : peers.get(r.id)?.sk || DEFAULT_SKIN);

/* ===================================================================== */
/*  Zagon in meni                                                        */
/* ===================================================================== */

async function main() {
  isTV = hub.tvView();
  await hub.init({ gameId: GAME, scoreOrder: 'asc' });
  ME = hub.userId;
  ui.header({ title: 'Hrčkova dirka' });
  try { TRACKS = await TR.loadRaceTracks(new URL('tracks/', import.meta.url)); IDS = TRACKS.map(t => t.id); }
  catch (e) { console.warn(e); $('#menu').innerHTML = '<div class="mg-empty">Prog ni bilo mogoče naložiti.</div>'; return; }
  hub.getAchievements({ game: GAME }).then(a => { myAch = new Set(a.map(x => x.key)); }).catch(() => {});
  wireNet();
  wireControls();
  if (DEV) window.__di = { get renderer() { return renderer; }, get sess() { return sess; }, get input() { return input; }, get room() { return room; }, RC, botInput };
  addEventListener('pointerdown', () => audio.unlock(), { passive: true });
  addEventListener('keydown', () => audio.unlock(), { passive: true });
  audio.setSfx(settings.sfx); audio.setMusic(settings.music);
  const code = hub.roomFromUrl();
  if (code) joinRoom(code); else showMenu();
  requestAnimationFrame(frame);
}

function show(id) {
  for (const s of ['menu', 'lobby', 'play']) $('#' + s).classList.toggle('mg-hidden', s !== id);
  document.body.classList.toggle('ru-playing', id === 'play');
  if (id !== 'play') document.body.classList.remove('ru-tv');
}

/** Tloris proge (meni). */
function drawMini(cv, T) {
  const dpr = Math.min(2, devicePixelRatio || 1), W = cv.clientWidth || 160, H = 84;
  cv.width = W * dpr; cv.height = H * dpr;
  const g = cv.getContext('2d'); g.scale(dpr, dpr);
  const lines = [T.path.slice(0, T.finish + 1), ...T.splits.map(s => [T.path[s.from], ...s.alt, T.path[s.to]])];
  const all = lines.flat(), xs = all.map(p => p[0]), zs = all.map(p => p[1]);
  const x0 = Math.min(...xs), z0 = Math.min(...zs), w = Math.max(...xs) - x0, d = Math.max(...zs) - z0;
  const k = Math.min((W - 16) / w, (H - 16) / d), ox = (W - w * k) / 2, oz = (H - d * k) / 2;
  const P = p => [ox + (p[0] - x0) * k, oz + (p[1] - z0) * k];
  g.lineJoin = g.lineCap = 'round';
  lines.forEach((l, i) => {
    g.beginPath(); l.forEach((p, j) => (j ? g.lineTo(...P(p)) : g.moveTo(...P(p))));
    g.lineWidth = i ? 3 : 5; g.strokeStyle = i ? 'rgba(255,210,63,.9)' : 'rgba(77,225,255,.85)'; g.stroke();
  });
  const dot = (p, c) => { g.beginPath(); g.arc(...P(p), 4.5, 0, 7); g.fillStyle = c; g.fill(); };
  dot(T.path[0], '#39ff88'); if (!T.loop) dot(T.path[T.finish], '#ff4d6d');
}

function showMenu() {
  stopSession();
  show('menu');
  const saved = LG.sanitizeCfg({ bots: 5, ...S.load('dirka:practice', {}) }, IDS);
  const boards = TRACKS.flatMap(T => [[T.id, 1, T.name + (T.loop ? ' · 1 krog' : '')], ...(T.loop ? [[T.id, 2, T.name + ' · 2 kroga']] : [])]);
  $('#menu').innerHTML = `
    <section class="mg-card mg-card--glow mg-cover mg-stack">
      <div class="ru-hero di-hero"><div class="ru-hero__icon mg-cover__icon" aria-hidden="true">🏁</div>
        <div><h1 class="mg-title" style="margin:0">Hrčkova dirka</h1>
        <p class="mg-muted">Hrčki v kroglah dirkajo po širokih zračnih progah. Prvi v cilju zmaga. 2–8 igralcev, vsak na svojem PC-ju ali telefonu.</p></div></div>
    </section>
    <div id="nacini"></div>
    <div class="mg-card mg-stack" id="pracCard" hidden>
      ${formHtml(saved)}
      <p class="mg-small mg-muted">Časi brez sunka štejejo za lestvico proge. Brez botov voziš sam proti uri.</p>
    </div>
    <div class="mg-card mg-stack" id="pPrijatelji" hidden>
      <button class="mg-btn mg-btn--green mg-btn--big" id="btnCreate" type="button">Ustvari sobo</button>
      <form class="ru-join" id="joinForm"><input class="mg-input mg-input--code" id="joinCode" maxlength="4" placeholder="KODA" aria-label="Koda sobe" autocomplete="off">
        <button class="mg-btn mg-btn--cyan" type="submit">Pridruži se</button></form>
    </div>
    <section class="mg-card mg-stack">
      <h2 class="mg-title" style="margin:0">Proge</h2>
      <div class="ru-arenas">${TRACKS.map(T => `<div class="ru-arena di-track"><canvas data-track="${esc(T.id)}" aria-hidden="true"></canvas><b>${esc(T.name)}</b>
        <small>${esc(T.desc)}</small><span class="mg-small">${T.loop ? '🔁 krožna · ' : ''}autopilot ${LG.fmtTime(T.dev.time)}</span></div>`).join('')}</div>
    </section>
    <section class="mg-card mg-stack">
      <div class="ru-form"><label>Lestvica proge<select class="mg-select" id="lbTrack">${boards.map(([id, l, n]) => `<option value="${esc(TR.boardSeed(id, l))}">${esc(n)}</option>`).join('')}</select></label></div>
      <div id="lb"></div>
    </section>
    <section class="mg-card mg-stack">
      <h2 class="mg-title" style="margin:0">Kako se igra</h2>
      <dl class="ru-keys">
        <dt>Premik</dt><dd>puščice / WASD · miška (krogla gre proti kazalcu) · na telefonu palica ali nagib</dd>
        <dt>Nazaj na točko</dt><dd>R ali gumb ↺ (ura teče naprej)</dd>
        <dt>👻 Ghosti</dt><dd>vsak vozi svojo kroglo brez trkov, drugi so prosojni</dd>
        <dt>💥 Trki</dt><dd>krogle se odbijajo — izrivanje je dovoljeno</dd>
        <dt>Sunek</dt><dd>če je vklopljen: preslednica, klik ali gumb SUNEK, vsake 4 s</dd>
        <dt>Konec</dt><dd>po prvem v cilju imajo ostali še 30 s, nato odloči napredek</dd>
      </dl>
      <h3 style="margin:0">Ta naprava</h3>${deviceHtml()}
    </section>
    <section class="mg-card mg-stack">
      <h2 class="mg-title" style="margin:0">Dosežki</h2>
      <div class="ru-ach">${ACH.map(a => `<div class="${myAch.has(a.key) ? '' : 'locked'}" title="${esc(a.desc)}">${a.icon} <b>${esc(a.title)}</b><br><span class="mg-muted">${esc(a.desc)}</span></div>`).join('')}</div>
    </section>
    <p class="mg-small mg-muted">Sorodne igre: <a href="${esc(hub.link('games/krogla/'))}">🐹 Hrčkova krogla</a> · <a href="${esc(hub.link('games/rusilec/'))}">💥 Rušilec</a> · <a href="${esc(hub.link('games/frnikole/'))}">🔮 Dirka frnikol</a></p>`;
  document.querySelectorAll('canvas[data-track]').forEach(cv => drawMini(cv, trackOf(cv.dataset.track)));
  const board = () => ui.leaderboard($('#lb'), { seed: $('#lbTrack').value, title: '', format: ms => LG.fmtTime(ms / 1000) });
  $('#lbTrack').onchange = board; board();
  $('#btnCreate').onclick = createRoom;
  $('#joinCode').oninput = e => { e.target.value = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4); };
  $('#joinForm').onsubmit = e => { e.preventDefault(); joinRoom($('#joinCode').value); };
  const opis = c => `${c.track === 'random' ? 'Naključna proga' : c.track === 'turnir' ? 'Turnir, 3 proge' : trackOf(c.track).name}, ${c.bots ? `boti: ${c.bots}` : 'sam proti uri'}`;
  const meni = postaviMeni($('#nacini'), {
    igraj: { id: 'btnPractice', opis: opis(saved), klik: () => { audio.unlock(); const cfg = readForm($('#pracCard')); S.save('dirka:practice', cfg); startPractice(cfg); }, nastavitve: { ime: 'Izberi progo in bote', panel: '#pracCard' } },
    nacini: [{ nacin: 'prijatelji', opis: 'Dirka za 2–8 igralcev, soba s kodo.', panel: '#pPrijatelji' }],
  });
  $('#pracCard').onchange = () => { const cfg = readForm($('#pracCard')); S.save('dirka:practice', cfg); meni.igraj({ opis: opis(cfg) }); };
  wireDevice($('#menu'));
}
const trackOf = id => TRACKS.find(t => t.id === id) || TRACKS[0];

/* ------------------------------------------------------------ nastavitve */

function formHtml(s) {
  const opt = (v, cur, label) => `<option value="${esc(v)}" ${String(v) === String(cur) ? 'selected' : ''}>${esc(label)}</option>`;
  return `<div class="ru-form">
    <label>Način<select class="mg-select" name="mode">${Object.entries(LG.MODES).map(([k, n]) => opt(k, s.mode, n)).join('')}</select></label>
    <label>Proga<select class="mg-select" name="track">${opt('random', s.track, '🎲 Naključna')}${opt('turnir', s.track, '🏆 Turnir (3 proge)')}${TRACKS.map(T => opt(T.id, s.track, T.name)).join('')}</select></label>
    <label>Krogi (krožne proge)<select class="mg-select" name="laps">${opt(1, s.laps, '1 krog')}${opt(2, s.laps, '2 kroga')}</select></label>
    <label>Boti<select class="mg-select" name="bots">${[0, 1, 2, 3, 4, 5, 6, 7].map(v => opt(v, s.bots, v)).join('')}</select></label>
    <label>Težavnost botov<select class="mg-select" name="botLevel">${Object.entries(BOT_LEVELS).map(([k, n]) => opt(k, s.botLevel, n)).join('')}</select></label>
    <label class="mg-check"><input type="checkbox" name="dash" ${s.dash ? 'checked' : ''}> ⚡ Sunek (časi ne štejejo za lestvico)</label>
  </div>`;
}
function readForm(el) {
  const v = n => el.querySelector(`[name=${n}]`);
  return LG.sanitizeCfg({ mode: v('mode').value, track: v('track').value, laps: +v('laps').value, bots: +v('bots').value, botLevel: +v('botLevel').value, dash: v('dash').checked }, IDS);
}

const deviceHtml = () => `<div class="ru-form" data-device>
    <label>Kamera<select class="mg-select" name="calm"><option value="0">Obrača se s progo</option><option value="1" ${settings.calm ? 'selected' : ''}>Mirna (stalna smer)</option></select></label>
    <label>Kakovost<select class="mg-select" name="quality"><option value="auto">Samodejno</option>${QUALITY_ORDER.map(k => `<option value="${k}" ${settings.quality === k ? 'selected' : ''}>${QUALITY[k].name}</option>`).join('')}</select></label>
    ${input?.isTouch ? `<label>Upravljanje<select class="mg-select" name="touch"><option value="stick">Palica</option><option value="tilt" ${settings.touch === 'tilt' ? 'selected' : ''}>Nagib telefona</option></select></label>` : ''}
  </div>`;
function wireDevice(root) {
  const el = root.querySelector('[data-device]');
  if (!el) return;
  el.onchange = async e => {
    const { name, value } = e.target;
    if (name === 'calm') settings.calm = value === '1';
    if (name === 'quality') { settings.quality = value; if (renderer) renderer.setQuality(wantQuality()); }
    if (name === 'touch') {
      settings.touch = value;
      if (value === 'tilt' && !(await input.enableTilt())) { settings.touch = e.target.value = 'stick'; ui.toast('Nagib ni na voljo ali ni dovoljen.', { icon: '📱' }); }
      input.touchMode = settings.touch;
    }
    saveSettings();
  };
}

function startPractice(cfg) {
  room = null; lastCfg = cfg;
  hostStart(cfg, [{ id: ME, nickname: hub.profile?.nickname || 'Jaz', avatar: hub.profile?.avatar, equipped: hub.profile?.equipped || {} }], true);
}

/* ===================================================================== */
/*  Soba in lobby                                                        */
/* ===================================================================== */

async function createRoom() {
  audio.unlock();
  try { enterRoom(await hub.createRoom({ maxPlayers: 10, settings: { ...LG.DEFAULT_CFG }, isPublic: true })); }
  catch (e) { ui.toast(e.message, { icon: '⚠️' }); }
}

async function joinRoom(code) {
  audio.unlock();
  try { enterRoom(await hub.joinRoom(code)); }
  catch (e) {
    if (e.code === 'wrong_game') {
      const g = (await hub.games()).find(x => x.id === e.game);
      if (g) { const l = hub.link(g.path); location.href = l + (l.includes('?') ? '&' : '?') + 'room=' + encodeURIComponent(code); return; }
    }
    const m = { room_full: 'Soba je polna.', room_started: 'Igra v tej sobi se je že začela.', room_not_found: 'Soba s to kodo ne obstaja.' }[e.code] || e.message;
    await ui.modal({ title: 'Ne gre', html: `<p>${esc(m)}</p>` });
    try { const u = new URL(location.href); u.searchParams.delete('room'); history.replaceState(null, '', u); } catch { /* */ }
    showMenu();
  }
}

/** req: prosim ostale za njihov hello · lost: sem host brez stanja igre (osvežena stran) */
const hello = (req = 0) => net.send('hello', { sk: mySkin, tv: isTV ? 1 : 0, req, lost: req && room?.isHost && !sess ? 1 : 0 });

function enterRoom(r) {
  room = r;
  for (const [type, list] of handlers) r.on(type, (payload, from) => { if (room === r) list.forEach(f => f(payload, from)); });
  r.onPlayers(() => { if (!$('#lobby').classList.contains('mg-hidden')) renderLobbySide(); });
  r.onStart(cfg => {
    lastCfg = LG.sanitizeCfg(cfg, IDS);
    document.querySelectorAll('.mg-modal-back').forEach(x => x.remove());
    if (r.isHost) {
      r.setStatus('lobby').catch(() => {});   // soba ostane odprta: kdor pride med igro, gleda do naslednje dirke
      hostStart(lastCfg, r.players);
    } else { lobbyView?.destroy(); lobbyView = null; show('play'); msg('Pripravljam progo …', 99); }
  });
  r.on('hostChanged', ({ hostId }) => {
    if (sess && hostId !== ME) ui.toast('Novi host: ' + (r.players.find(x => x.id === hostId)?.nickname || '?'), { icon: '👑' });
    if (hostId === ME) becomeHost();
    else if (sess?.host) sess.host = false;
  });
  r.on('kicked', () => { room = null; ui.toast('Host te je odstranil iz sobe.', { icon: '🚪' }); showMenu(); });
  hello(1);
  showLobby();
}

function showLobby() {
  if (sess && sess.phase !== 'over') return;
  stopSession();
  show('lobby');
  lobbyView?.destroy();
  lobbyView = ui.lobby($('#lobbyMain'), room, {
    minPlayers: 1, title: 'Hrčkova dirka — lobby',
    onLeave: () => { room = null; showMenu(); },
    settingsForm: el => {
      el.innerHTML = formHtml(LG.sanitizeCfg(lastCfg || room?.settings, IDS));
      return () => (lastCfg = readForm(el));
    },
  });
  renderLobbySide();
}

function renderLobbySide() {
  const el = $('#lobbySide');
  if (!el || !room) return;
  const tv = room.players.filter(p => (p.id === ME ? isTV : peers.get(p.id)?.tv)).length;
  el.innerHTML = `<section class="mg-card mg-stack">
      <h2 class="mg-title" style="margin:0">Ta naprava</h2>
      <p class="mg-small mg-muted">${isTV ? '<b>📺 Samo zaslon (TV)</b>: ta naprava ne dirka — kamera sledi vodilni skupini.' : 'Dirkaš s svojo kroglo. Na TV-ju ali prenosniku lahko izbereš »Samo zaslon«.'}</p>
      <button class="mg-btn mg-btn--ghost ru-tvbtn ${isTV ? 'on' : ''}" id="btnTv" type="button">${isTV ? '📱 Dirkam tudi jaz' : '📺 Samo zaslon (TV)'}</button>
      ${tv ? `<p class="mg-small mg-muted">Zasloni (TV) v sobi: ${tv}</p>` : ''}
      ${deviceHtml()}
    </section>
    <section class="mg-card mg-stack mg-small">
      <b>Kontrole</b><span class="mg-muted">PC: WASD/puščice ali miška, preslednica = sunek, R = nazaj na točko · telefon: palica ali nagib</span>
      <b>Turnir</b><span class="mg-muted">3 proge, točke ${LG.POINTS.join('-')}; vodilni začne zadnji</span>
    </section>`;
  $('#btnTv').onclick = () => {
    isTV = !isTV;
    isTV = hub.setTvView(isTV);   // stikalo velja za zavihek; ?tv=1 je naprava (hub.device)
    hello(0);
    renderLobbySide();
  };
  wireDevice(el);
}

/* ------------------------------------------------------------ sporočila */

function wireNet() {
  onMsg('hello', (p, from) => {
    if (!p || typeof p !== 'object') return;
    peers.set(from, { sk: sanitizeSkin(p.sk), tv: !!p.tv });
    if (p.req && from !== ME) hello(0);
    if (!$('#lobby').classList.contains('mg-hidden')) renderLobbySide();
    if (!sess || from === ME) return;
    if (sess.host) sendFull();
    // host je osvežil stran in nima več igre: vrnem mu jo
    else if (p.lost && from === room?.hostId && sess.R) net.send('back', { to: from, f: fullState() });
    if (sess.roster.some(r => r.id === from)) sess.slotsDirty = true;
  });
  onMsg('back', (p, from) => { if (from !== ME && p?.to === ME && !sess && room?.isHost) { onFull(p.f); becomeHost(); } });
  onMsg('full', (p, from) => { if (from !== ME && !sess?.host && (from === room?.hostId || !sess)) onFull(p); });
  onMsg('in', (p, from) => {
    if (!sess?.host || from === ME || !sess.bump || !p) return;
    sess.inputs.set(from, decodeInput(p));
    const c = carOf(from), r = p.r | 0;
    if (!c) return;
    if (c.resetN == null) c.resetN = r;
    else if (c.resetN !== r) { c.resetN = r; if (sess.phase === 'race') RC.dropCar(sess.R, c); }
  });
  onMsg('pos', (p, from) => {
    if (!sess?.R || sess.bump || from === ME) return;
    const c = carOf(from);
    const d = c && unpackCars(p, sess.gid, sess.race, sess.roster.length);
    if (d && d.i.length === 1 && d.i[0] === c.i) takeCars(d);   // vsak le svojo kroglo
  });
  onMsg('snap', (p, from) => {
    if (!sess?.R || sess.host || from === ME) return;
    const d = unpackCars(p, sess.gid, sess.race, sess.roster.length);
    if (!d) return;
    if (!sess.bump) d.i.forEach((i, k) => { if (!sess.R.cars[i].bot) d.balls[k] = null; });   // v ghostih host vozi le bote
    takeCars(d);
    if (sess.bump) onBumpSnap(d);
  });
  onMsg('fin', (p, from) => {
    if (!sess?.host || sess.bump || p?.g !== sess.gid || p.r !== sess.race || from === ME) return;
    const c = carOf(from);
    if (!c || c.finT != null) return;
    const why = RC.acceptFinish(sess.R, c.i, { t: +p.t, falls: p.f, risk: p.k });
    if (why && !sess.rej.includes(from)) sess.rej.push(from);
    sendFull();
    noteFinish(c);
  });
  onMsg('resync', (p, from) => {
    if (!sess?.host || from === ME) return;
    net.send('evs', { to: from, g: sess.gid, ev: sess.log.since(p?.from | 0) });
    sendFull();
  });
  onMsg('evs', p => { if (sess && !sess.host && p?.to === ME && p.g === sess.gid) for (const e of sess.sink.accept(p.ev)) onEvent(e); });
}

/** Prejete krogle → izris (interpolacija) in dirka (vrstni red). */
function takeCars(d) {
  const now = nowS(), s = sess;
  d.i.forEach((i, k) => {
    const ball = d.balls[k], c = s.R.cars[i];
    if (!ball || simulates(c)) return;
    s.remote.push(i, d.t, ball, now);
    const fell = applyCar(s.R, i, ball, d.pr[k]);
    if (s.bump) return;   // v trkih pridejo dogodki od hosta
    if (fell) onEvent({ type: 'fall', p: i, x: ball.x, z: ball.z });
    if (ball.dash && !c.wasDash) onEvent({ type: 'dash', p: i });
    c.wasDash = ball.dash;
  });
}

let resyncAt = 0;
function onBumpSnap(d) {
  const s = sess, now = nowS();
  for (const e of s.sink.accept(d.ev)) onEvent(e);
  if (s.sink.gap && now - resyncAt > 1) { resyncAt = now; net.send('resync', { from: s.sink.q }); }
  const k = d.i.indexOf(myIndex());
  if (k < 0 || !s.my) return;
  const auth = d.balls[k];
  if (auth.st !== 'alive' || s.R.cars[d.i[k]].finT != null) { s.my = null; return; }
  const lag = Math.max(0, Math.min(0.25, (s.remote.cars[d.i[k]].clock.now(now) ?? d.t) - d.t));
  correct(s.my, auth, lag);
  s.my.dashCd = Math.min(s.my.dashCd, auth.dashCd + 0.05);
}

/* ===================================================================== */
/*  Seja                                                                 */
/* ===================================================================== */

function newSession(o) {
  return {
    gid: o.gid, host: !!o.host, practice: !!o.practice, cfg: o.cfg, bump: o.cfg.mode === 'bump', roster: o.roster, tracks: o.tracks,
    race: 0, phase: 'count', rounds: [], slots: {}, rej: [], startAt: 0, endAt: 0,
    R: null, remote: null, my: null, inputs: new Map(), log: new EventLog(0), sink: new EventSink(),
    absent: new Map(), slotsDirty: true, snapAt: 0, fullAt: 0, posAt: 0, finAt: 0, seq: 0, inAt: 0, inLast: null,
    watch: null, noted: new Set(), finishAt: null, cut: true, cam: null, countTimer: 0, submitted: new Set(), lowFor: 0,
  };
}
function stopSession() {
  if (sess) clearTimeout(sess.countTimer);
  sess = null;
  $('#overlay').classList.add('mg-hidden');
  $('#finish').classList.remove('on');
  audio.stopMusic();
}
const inRoster = () => !!sess && !isTV && sess.roster.some(r => r.id === ME);
const myIndex = () => (sess && !isTV ? sess.roster.findIndex(r => r.id === ME) : -1);
const carOf = id => sess?.R?.cars[sess.roster.findIndex(r => r.id === id)] || null;
const colorOf = r => PALETTE[(r.ci ?? 0) % PALETTE.length];
const nameHtml = i => { const r = sess?.roster[i]; return r ? `<b style="color:${colorOf(r)}">${esc(r.name)}</b>` : '?'; };
/** Ali ta naprava simulira to kroglo? */
const simulates = c => (sess.bump ? sess.host : (c.id === ME && !isTV) || (sess.host && !!c.bot));
const humansOf = s => s.roster.filter(r => !r.bot).length;

/* ------------------------------------------------------------ host: začetek igre in dirke */

const tvIds = () => new Set([...peers].filter(([id, p]) => p.tv && id !== ME).map(([id]) => id).concat(isTV ? [ME] : []));
const rosterOf = (p, ci) => ({ id: p.id, name: p.nickname || 'Igralec', bot: 0, ci, avatar: p.avatar, equipped: p.equipped || {} });

function hostStart(cfgIn, players, practice = false) {
  const cfg = LG.sanitizeCfg(cfgIn, IDS), tv = tvIds();
  const roster = (players || []).filter(p => practice || !tv.has(p.id)).slice(0, RC.RACE.MAX).map(rosterOf);
  for (let k = 0; k < cfg.bots && roster.length < RC.RACE.MAX; k++) roster.push({ id: 'bot-' + k, name: botName(k), bot: cfg.botLevel, ci: roster.length, avatar: { emoji: '🤖', color: '#8a8c99' }, equipped: {} });
  if (!roster.length) {
    ui.toast('Nihče ne dirka — dodaj bote ali izklopi »Samo zaslon«.', { icon: '⚠️', duration: 4000 });
    if (sess) sess.phase = 'over';
    showLobby();
    return;
  }
  if (practice) isTV = false;
  lobbyView?.destroy(); lobbyView = null;
  stopSession();
  const gid = (room?.code || 'vadba') + '-' + Date.now().toString(36);
  sess = newSession({ gid, host: true, practice, cfg, roster, tracks: LG.pickTracks(cfg, IDS, rng(gid), S.load('dirka:last', null)) });
  overShown = null;
  show('play');
  hostRace();
}

function hostRace() {
  const s = sess;
  // kdor je prišel med turnirjem, dirka od naslednje proge (dokler je prostor)
  if (room) {
    const tv = tvIds();
    for (const p of room.players) {
      if (s.roster.length >= RC.RACE.MAX) break;
      if (!tv.has(p.id) && !s.roster.some(r => r.id === p.id)) s.roster.push(rosterOf(p, s.roster.length));
    }
  }
  const n = s.race + 1;
  s.slots = LG.startSlots(s.roster.map(r => r.id), s.rounds, rng(s.gid + ':mreza:' + n));
  setupRace(n);
  s.startAt = nowS() + COUNT;
  if (room) for (const c of s.R.cars) if (!c.bot && !room.players.some(p => p.id === c.id)) c.out = true;
  enterPhase('count');
  sendFull();
}

/** Pripravi dirko (host in klienti enako). */
function setupRace(n) {
  const s = sess;
  s.race = n;
  const T = trackOf(s.tracks[n - 1]);
  s.R = RC.createRace({
    track: T, roster: s.roster.map(r => ({ id: r.id, bot: r.bot, slot: s.slots[r.id] })), laps: s.cfg.laps, dash: s.cfg.dash, collide: s.bump, seed: s.gid + ':' + n,
  });
  s.remote = new Remote(s.roster.length);
  s.watch = new LG.OvertakeWatch();
  s.rej = []; s.my = null; s.inputs = new Map(); s.noted = new Set(); s.finishAt = null; s.cut = true; s.cam = null;
  S.save('dirka:last', T.id);
  $('#feed').innerHTML = ''; $('#finish').classList.remove('on');
  if (ensureEngine()) {
    renderer.load(TR.raceLevel(T), s.R.w, mySkin, { geo: s.R.G });
    s.slotsDirty = true;
  }
}

/* ------------------------------------------------------------ polno stanje */

function fullState() {
  const s = sess, now = nowS();
  return {
    v: 1, gid: s.gid, cfg: s.cfg, roster: s.roster, tracks: s.tracks, race: s.race, slots: s.slots, phase: s.phase, rounds: s.rounds, rej: s.rej,
    left: Math.round((s.endAt - now) * 1000), clock: Math.round((now - s.startAt) * 1000), evq: s.host ? s.log.seq : s.sink.q || 0,
    S: RC.saveRace(s.R),
  };
}
function sendFull() {
  if (!sess?.host || !room || !sess.R) return;
  sess.fullAt = nowS();
  net.send('full', fullState());
}

function onFull(f) {
  if (!f || f.v !== 1 || !Array.isArray(f.roster) || !Array.isArray(f.tracks) || !Array.isArray(f.S?.cars)) return;
  const now = nowS();
  if (!sess || sess.gid !== f.gid) {
    stopSession();
    document.querySelectorAll('.mg-modal-back').forEach(x => x.remove());
    sess = newSession({ gid: f.gid, host: false, cfg: LG.sanitizeCfg(f.cfg, IDS), roster: f.roster, tracks: f.tracks });
    sess.sink.reset(f.evq);
    overShown = null;
    lobbyView?.destroy(); lobbyView = null;
    show('play');
  }
  const s = sess;
  s.rounds = f.rounds; s.tracks = f.tracks;
  if (s.race !== f.race) {
    s.roster = f.roster; s.slots = f.slots;
    setupRace(f.race);
    // gradnja proge traja: čas, ko je paket prišel, je `now` od prej
    s.startAt = now - f.clock / 1000;
    if (f.phase === 'count') enterPhase('count');
    else joinRunning(f);
  } else if (f.phase === 'count' && s.phase === 'count') s.startAt = Math.min(s.startAt, now - f.clock / 1000);   // paket z manj zamude = točnejši start
  s.rej = f.rej || [];
  // časi in odsotnost: odloča host
  f.S.cars.forEach((o, i) => {
    const c = s.R.cars[i];
    if (!c) return;
    if (!simulates(c)) {
      if (s.remote.cars[i].at < 0 && f.phase !== 'count') RC.loadCar(c, o);
      c.out = !!o.out; c.risk = o.risk | 0; c.falls = Math.max(c.falls, o.falls | 0);
      if (o.fin != null && c.finT == null) { c.finT = +o.fin; c.st = 'fin'; }
      noteFinish(c);
    } else if (o.fin != null) c.sent = true;
    c.place = o.place | 0;
  });
  s.R.over = !!f.S.over; s.R.photo = !!f.S.photo;
  if (f.phase === 'between' || f.phase === 'over') s.endAt = now + f.left / 1000;
  if (f.phase !== s.phase && !(f.phase === 'count' && s.phase === 'race')) enterPhase(f.phase);
}

/** Prihod v tekočo dirko (osvežena stran): svojo kroglo nadaljujem z zadnje kontrolne točke. */
function joinRunning(f) {
  const s = sess, R = s.R;
  for (const [i, o] of f.S.cars.entries()) if (o.fin != null) s.noted.add(i);   // stari cilji niso novica
  if (f.phase !== 'race') return;
  RC.skipTo(R, Math.max(0, nowS() - s.startAt));
  const c = carOf(ME);
  if (!c || isTV || s.bump) return;
  RC.loadCar(c, f.S.cars[c.i]);
  c.out = false;
  if (c.st === 'fin') { s.finishAt = nowS(); s.submitted.add(s.race); } else { RC.respawnCar(R, c); R.ev.length = 0; }
}

/* ------------------------------------------------------------ prenos hosta */

function becomeHost() {
  const s = sess;
  if (!s || s.host || !s.R) return;
  const now = nowS();
  if (s.bump && s.phase === 'race') {
    // simulacija se nadaljuje iz zadnjega posnetka
    const c = carOf(ME);
    if (s.my && c) for (const k of ['x', 'y', 'z', 'vx', 'vy', 'vz']) c.b[k] = s.my[k];
    s.startAt = now - s.R.t;
  }
  s.my = null;
  s.host = true;
  s.log = new EventLog(s.sink.q || 0);
  s.inputs = new Map();
  for (const c of s.R.cars) { c.drive = null; c.aimed = false; c.dashN = null; c.resetN = null; }
  if (s.phase === 'between') s.endAt = Math.max(s.endAt, now + 3);
  ui.toast('Dirko zdaj vodiš ti.', { icon: '👑' });
  sendFull();
  if (s.phase === 'between') renderBetween();
}

/* ===================================================================== */
/*  Zanka                                                                */
/* ===================================================================== */

function localInput() {
  if (!input || !renderer || !inRoster()) return { x: 0, z: 0, d: dashCount };
  input.enabled = !document.querySelector('.mg-modal-back');
  const [x, z] = input.world(renderer.view.yaw);
  return { x, z, d: dashCount };
}

function tick(now) {
  const s = sess, R = s?.R;
  if (!R) return;
  if (s.phase === 'count' && now >= s.startAt) enterPhase('race');
  if (s.phase === 'race') {
    if (s.bump && !s.host) bumpClient(now);
    else simulate(now);
    if (!s.bump) sendGhost(now);
    else if (s.host && room && now - s.snapAt >= 1 / NET.SNAP_HZ - 0.004) {
      s.snapAt = now;
      net.send('snap', packCars(R, R.cars.map(c => c.i), { g: s.gid, r: s.race, seq: ++s.seq, ev: s.log.take() }));
    }
    if (s.host) {
      if (room && now - s.fullAt > NET.FULL_MS / 1000) absentees(now);
      if (RC.referee(R)) { hostEndRace(now); return; }
    }
  } else if (s.phase === 'between') {
    const sec = Math.ceil(s.endAt - now);
    if (sec !== s.shownSec) { s.shownSec = sec; renderBetween(); }
    if (s.host && now >= s.endAt) { hostRace(); return; }
  }
  if (s.host && room && now - s.fullAt > NET.FULL_MS / 1000) sendFull();
}

/** Simulacija mojih krogel (ghosti: svoja + pri hostu boti; trki pri hostu: vse) do ure dirke. */
function simulate(now) {
  const s = sess, R = s.R;
  let goal = now - s.startAt;
  if (goal - R.t > NET.SKIP) {
    // zavihek je spal: v ghostih ura teče naprej, v trkih dirka pri vseh počaka
    if (s.bump) { goal = R.t + NET.SKIP; s.startAt = now - goal; } else RC.skipTo(R, goal - 0.5);
  }
  if (inRoster()) s.inputs.set(ME, localInput());
  while (R.t + STEP <= goal) {
    if (s.host) for (const c of R.cars) if (c.bot && c.st === 'run') s.inputs.set(c.id, botInput(R, c));
    RC.stepRace(R, s.inputs, s.bump ? null : simulates);
    if (R.ev.length) {
      for (const e of R.ev) onEvent(s.bump ? s.log.push(e) : e);
      R.ev.length = 0;
    }
  }
}

function sendGhost(now) {
  const s = sess, R = s.R;
  if (!room) return;
  const c = carOf(ME);
  if (c && !isTV) {
    if (now - s.posAt >= 1 / (c.finT != null ? 2 : posHz(humansOf(s))) - 0.004) { s.posAt = now; net.send('pos', packCars(R, [c.i], { g: s.gid, r: s.race, seq: ++s.seq })); }
    if (c.finT != null && !s.host && !c.sent && !s.rej.includes(ME) && now - s.finAt > NET.FIN_MS / 1000) {
      s.finAt = now;
      net.send('fin', { g: s.gid, r: s.race, t: Math.round(c.finT * 1000) / 1000, f: c.falls, k: c.risk });
    }
  }
  const bots = s.host ? R.cars.filter(x => x.bot).map(x => x.i) : [];
  if (bots.length && now - s.snapAt >= 0.1) { s.snapAt = now; net.send('snap', packCars(R, bots, { g: s.gid, r: s.race, seq: ++s.seq })); }
}

/** Trki, klient: svet teče po uri hosta, svojo kroglo napovedujem, vhod pošiljam. */
function bumpClient(now) {
  const s = sess, R = s.R, w = R.w, mi = myIndex();
  const c = R.cars[mi], inp = localInput();
  if (c && room) {
    const q = { ...encodeInput(0, inp.x, inp.z, inp.d), r: resetCount }, L = s.inLast, ms = (now - s.inAt) * 1000;
    const changed = !L || q.x !== L.x || q.z !== L.z || q.d !== L.d || q.r !== L.r;
    if ((changed && ms >= NET.IN_MS) || ms >= NET.IN_IDLE_MS) { net.send('in', q); s.inLast = q; s.inAt = now; }
  }
  const ht = s.remote.cars.find(x => x.at >= 0)?.clock.now(now);
  if (ht == null) return;
  if (ht - w.t > 1.5 || ht < w.t - 1) { w.t = Math.max(0, ht - STEP); advanceWorld(w); }
  if (c && c.st === 'run' && !s.my && s.remote.cars[mi].at >= 0) {
    s.my = makeBody(w, c.b.x, c.b.z);
    Object.assign(s.my, { x: c.b.x, y: c.b.y, z: c.b.z, vx: c.b.vx, vy: c.b.vy, vz: c.b.vz, yaw: c.b.yaw, dashCd: c.b.dashCd, dashT: 0, id: mi });
  }
  for (let n = 0; w.t + STEP <= ht && n < 60; n++) {
    advanceWorld(w);
    if (s.my) { stepBody(w, s.my, inp.x, inp.z, []); tickDash(s.my, STEP); if (s.my.y < w.killY) s.my = null; }
  }
  R.t = w.t;
}

/** Odsotni igralci: takoj brez vhoda, po 20 s umaknjeni iz dirke (ob vrnitvi spet zraven). */
function absentees(now) {
  const s = sess, here = new Set(room.players.map(p => p.id));
  for (const c of s.R.cars) {
    if (c.bot || c.id === ME) continue;
    if (here.has(c.id)) { s.absent.delete(c.id); c.out = false; continue; }
    s.inputs.delete(c.id);
    if (!s.absent.has(c.id)) s.absent.set(c.id, now);
    if (now - s.absent.get(c.id) > NET.ABSENT_MS / 1000 && !c.out && c.finT == null) { c.out = true; feed(`${nameHtml(c.i)}: brez povezave`); }
  }
}

function hostEndRace(now) {
  const s = sess, R = s.R;
  if (s.bump && room) net.send('snap', packCars(R, R.cars.map(c => c.i), { g: s.gid, r: s.race, seq: ++s.seq, ev: s.log.take() }));
  s.rounds = [...s.rounds, { track: R.T.id, laps: R.laps, photo: R.photo, res: RC.resultOf(R) }];
  s.endAt = now + BETWEEN;
  enterPhase(s.race < s.tracks.length ? 'between' : 'over');
  sendFull();
}

/* ------------------------------------------------------------ dogodki */

function noteFinish(c) {
  const s = sess;
  if (c.finT == null || s.noted.has(c.i)) return;
  s.noted.add(c.i);
  if (c.i === myIndex()) {
    const place = RC.standings(s.R).indexOf(c.i) + 1;
    s.finishAt = nowS();
    const el = $('#finish');
    el.innerHTML = `<b>${place}. mesto</b><span>${LG.fmtTime(c.finT)}</span>`;
    el.classList.add('on');
    setTimeout(() => el.classList.remove('on'), 3600);
    audio.play(place === 1 ? 'win' : 'goal'); vibrate(120);
    if (!s.cfg.dash && !s.submitted.has(s.race) && c.finT >= TR.devTime(s.R.T, s.R.laps) * RC.RACE.MIN_FRAC) {
      s.submitted.add(s.race);
      hub.submitScore(Math.round(c.finT * 1000), { seed: TR.boardSeed(s.R.T.id, s.R.laps), meta: { mode: s.cfg.mode, players: humansOf(s) } }).catch(e => console.warn(e));
    }
  }
  feed(`🏁 ${nameHtml(c.i)}: ${LG.fmtTime(c.finT)}`);
}

function onEvent(e) {
  const s = sess, R = s?.R, c = R?.cars[e.p];
  if (!R || (!c && e.type !== 'bonk')) return;
  const mi = myIndex(), mine = mi >= 0 && e.p === mi, col = i => colorOf(s.roster[i]);
  const near = i => { const b = R.cars[i]?.b, f = renderer?.focus; return !!b && !!f && Math.hypot(b.x - f.x, b.z - f.z) < 16; };
  switch (e.type) {
    case 'fall':
      feed(LG.fallText(e.p * 3 + c.falls + s.race, nameHtml(e.p)));
      if (near(e.p)) renderer.fallFx(e.x, e.z, col(e.p));
      if (mine) { audio.play('padec'); vibrate(90); msg('Padec! <small>nazaj na kontrolno točko …</small>', 1.2); }
      break;
    case 'respawn': if (mine) { audio.play('respawn'); s.cut = true; } break;
    case 'cp': if (mine) audio.play('checkpoint'); break;
    case 'lap': if (mine) { audio.play('checkpoint'); msg(e.k === R.laps ? 'Zadnji krog!' : `${e.k}. krog`, 1.5); } break;
    case 'fin': if (c.finT == null) { c.finT = e.t / 1000; c.st = 'fin'; } noteFinish(c); break;
    case 'dash': if (near(e.p)) { if (mine || s.bump) audio.play('dash'); renderer.dashFx(c.b.x, c.b.y, c.b.z, col(e.p)); } break;
    case 'bonk': if (near(e.a)) { audio.play('bonk', e.v); renderer.hitFx(e.x, e.y, e.z, e.v); if ((e.a === mi || e.b === mi) && e.v > 3) vibrate(Math.min(50, 12 + e.v * 3)); } break;
    case 'spring': if (near(e.p)) { audio.play('spring'); if (e.k >= 0) renderer.springFired(renderer.L.springs[e.k]); } break;
    case 'hammer': case 'bumper': if (near(e.p)) audio.play(e.type); break;
  }
}
function vibrate(ms) { try { if (navigator.userActivation?.hasBeenActive && !reduced()) navigator.vibrate?.(ms); } catch { /* */ } }

/* ------------------------------------------------------------ faze */

function enterPhase(phase) {
  const s = sess, T = s.R.T;
  s.phase = phase;
  if (phase !== 'between') $('#overlay').classList.add('mg-hidden');
  if (phase === 'count') {
    msg(`${s.tracks.length > 1 ? `Dirka ${s.race}/${s.tracks.length}: ` : ''}${esc(T.name)}<small>${esc(T.desc)}${s.R.laps > 1 ? ` · ${s.R.laps} kroga` : ''}</small>`, 2.6);
    clearTimeout(s.countTimer);
    s.countTimer = setTimeout(() => { if (sess === s && s.phase === 'count') ui.countdown(3, { go: 'GREMO!', step: 800 }); }, Math.max(0, (s.startAt - nowS() - 2.4) * 1000));
    audio.setTempo(124); audio.unlock(); audio.startMusic(1, T.theme);
  } else if (phase === 'race') {
    msg('');
    if (nowS() - s.startAt < 1) audio.play('go');
    if (!inRoster() && !isTV) msg('Opazuješ <small>v naslednji dirki si zraven</small>', 4);
  } else if (phase === 'between') { s.shownSec = null; msg(''); renderBetween(); }
  else if (phase === 'over') { msg(''); gameOver(); }
}

const whoHtml = id => { const r = sess.roster.find(x => x.id === id); return r ? ui.who({ nickname: r.name, avatar: r.avatar || { emoji: '🐹', color: colorOf(r) }, equipped: r.equipped || {} }, 'sm', { link: false }) : '?'; };
const resText = x => (x.t != null ? LG.fmtTime(x.t) : `${x.pct} % proge`);

function renderBetween() {
  const s = sess, ov = $('#overlay');
  const last = s?.phase === 'between' && s.rounds.at(-1);
  if (!last) return;
  const st = LG.seriesStandings(s.rounds), sec = Math.max(0, Math.ceil(s.endAt - nowS()));
  ov.classList.remove('mg-hidden');
  ov.innerHTML = `<div class="mg-card ru-panel">
    <h2 class="mg-title">${esc(trackOf(last.track).name)} — ${s.rounds.length}/${s.tracks.length}</h2>
    ${last.photo ? '<p class="mg-center">📸 <b>Foto finiš!</b></p>' : ''}
    <table class="mg-table"><tbody>${st.map((t, i) => {
      const x = last.res.find(r => r.id === t.id);
      return `<tr class="${t.id === ME ? 'mg-me' : ''}"><td class="mg-rank">${i + 1}.</td><td>${whoHtml(t.id)}</td><td class="mg-num mg-small">${x ? `${x.place}. · ${resText(x)}` : ''}</td><td class="mg-num"><b>${t.pts} t</b> <small class="mg-muted">+${x ? LG.POINTS[x.place - 1] : 0}</small></td></tr>`;
    }).join('')}</tbody></table>
    <p class="mg-center mg-muted">Naslednja: <b>${esc(trackOf(s.tracks[s.race]).name)}</b> čez ${sec} s. Vodilni začne zadnji.</p>
    ${s.host ? '<button class="mg-btn mg-btn--primary" type="button" id="btnNext">Naprej zdaj</button>' : ''}</div>`;
  const b = ov.querySelector('#btnNext');
  if (b) b.onclick = () => { if (sess === s && s.host && s.phase === 'between') hostRace(); };
}

async function gameOver() {
  const s = sess;
  if (overShown === s.gid) return;
  overShown = s.gid;
  const last = s.rounds.at(-1);
  if (!last) return;
  const cup = s.tracks.length > 1, st = LG.seriesStandings(s.rounds);
  const order = cup ? st.map(t => t.id) : last.res.map(x => x.id);
  const place = order.indexOf(ME) + 1, player = place > 0 && !isTV, humans = humansOf(s);
  const xp = LG.xpFor({ humans, place });
  if (player) rewards(s, place, humans, xp);
  // še kratek pogled na cilj, preden pride tabela
  await new Promise(r => setTimeout(r, 1600));
  if (sess !== s) return;
  audio.stopMusic();
  const list = order.map((id, i) => {
    const r = s.roster.find(x => x.id === id) || { name: '?' }, x = last.res.find(q => q.id === id);
    return { id, nickname: r.name, avatar: r.avatar || { emoji: '🐹', color: colorOf(r) }, equipped: r.equipped || {}, scoreText: cup ? `${st[i].pts} t` : resText(x), xp: id === ME && player ? xp : 0 };
  });
  const names = s.rounds.map(r => esc(trackOf(r.track).name) + (r.laps > 1 ? ` (${r.laps} kroga)` : '')).join(' → ');
  const v = await ui.results(list, {
    title: player ? (place === 1 ? 'Zmaga! 🏁' : `${place}. mesto`) : 'Konec dirke',
    extraHtml: `${last.photo ? '<p class="mg-center">📸 <b>Foto finiš!</b> Manj kot 0,05 s razlike.</p>' : ''}<p class="mg-center mg-small mg-muted">${names}</p>
      ${s.rej.includes(ME) ? '<p class="mg-center mg-small">Tvoj čas ni bil priznan (nemogoče hiter).</p>' : ''}
      ${room ? '<p class="mg-center"><button class="mg-btn mg-btn--ghost mg-btn--small" type="button" data-act="lobby">⚙️ Nazaj v lobby</button></p>' : ''}`,
    again: s.practice ? 'Še enkrat' : room?.isHost ? 'Revanša' : 'Počakaj na revanšo',
  });
  if (v !== 'again' || sess !== s) return;
  if (s.practice) startPractice(lastCfg);
  else if (room && !room.left) {
    if (room.isHost) await room.start(lastCfg || s.cfg);
    else ui.toast('Ko host začne revanšo, se dirka začne sama.', { icon: '⏳' });
  }
}
document.addEventListener('click', e => {
  if (!e.target.closest?.('[data-act=lobby]') || !room) return;
  document.querySelectorAll('.mg-modal-back').forEach(x => x.remove());
  showLobby();
});

/** Nagrade (enkrat na igro): reportGame, XP, dogodki nalog, dosežki. */
async function rewards(s, place, humans, xp) {
  const won = place === 1 && humans >= 2;
  const fin = s.rounds.filter(r => r.res.some(x => x.id === ME && x.t != null)).length;
  try {
    await hub.reportGame({ won, players: humans, score: place });
    await hub.awardXp(xp, GAME);
    if (fin) await hub.reportEvent('dirka:cilj', 1, { times: fin });
    if (place <= 3 && s.roster.length >= 4) await hub.reportEvent('dirka:oder', 1);
    if (won) await hub.reportEvent('dirka:zmaga', 1);
  } catch (e) { console.warn(e); }
  for (const key of LG.achievementsOf({ rounds: s.rounds, me: ME, humans })) {
    const a = ACH.find(x => x.key === key);
    if (!a || myAch.has(key)) continue;
    myAch.add(key);
    hub.unlock(key, { title: a.title, icon: a.icon });
  }
}

/* ===================================================================== */
/*  Kontrole, pogled, HUD                                                */
/* ===================================================================== */

const playing = () => !$('#play').classList.contains('mg-hidden') && !document.querySelector('.mg-modal-back');

function wireControls() {
  input = new Input($('#play'), { stickEl: $('#stick'), knobEl: $('#knob') });
  input.touchMode = settings.touch;
  // nagib iz prejšnjega obiska: dovoljenje (iOS) je mogoče dobiti šele ob dotiku
  if (settings.touch === 'tilt') addEventListener('pointerdown', () => input.enableTilt().then(ok => { if (!ok) input.touchMode = settings.touch = 'stick'; }), { once: true });
  $('#btnDash').addEventListener('pointerdown', e => { e.preventDefault(); doDash(); });
  addEventListener('keydown', e => {
    if (!playing() || e.repeat || /^(INPUT|SELECT)$/.test(e.target?.tagName)) return;
    if (['Space', 'ShiftLeft', 'ShiftRight'].includes(e.code)) { e.preventDefault(); doDash(); }
    if (e.code === 'KeyR' && !e.ctrlKey && !e.metaKey) doReset();
  });
  $('#cv').addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' && (e.button === 0 || e.button === 2)) doDash(); });
  $('#cv').addEventListener('contextmenu', e => e.preventDefault());
  $('#btnReset').onclick = () => { doReset(); $('#btnReset').blur(); };
  const mute = () => { $('#btnMute').textContent = settings.sfx || settings.music ? '🔊' : '🔇'; };
  $('#btnMute').onclick = () => {
    const on = !(settings.sfx || settings.music);
    settings.sfx = settings.music = on; saveSettings();
    audio.setSfx(on); audio.setMusic(on); if (on) audio.startMusic(1, sess?.R?.T.theme);
    mute();
  };
  mute();
  $('#btnExit').onclick = async () => {
    if (!(await ui.confirm('Zapustim dirko?'))) return;
    if (room) { await room.leave(); room = null; }
    showMenu();
  };
}

function doDash() {
  if (!sess || !inRoster() || !sess.cfg.dash || sess.phase !== 'race') return;
  dashCount++;
  if (sess.my && renderer) { const [x, z] = input.world(renderer.view.yaw); if (dash(sess.my, x, z)) sess.my.dashCd = RC.RACE.DASH_CD; }   // napoved
}
function doReset() {
  const c = carOf(ME);
  if (!c || isTV || sess.phase !== 'race' || c.st !== 'run') return;
  if (simulates(c)) RC.dropCar(sess.R, c);
  else resetCount++;
}

const wantQuality = () => { const q = QS.get('q'); return q && QUALITY[q] ? q : QUALITY[settings.quality] ? settings.quality : detectQuality(); };
function ensureEngine() {
  if (renderer || engineFailed) return !!renderer;
  const scenery = S.load('krogla:settings', {}).scenery || 'full';   // okolica proge: nastavitev Krogle
  const make = quality => new RaceRenderer($('#cv'), { quality, scenery, shake: true, onLost: () => ui.toast('Grafika je bila ponastavljena — kakovost: Nizka.', { icon: '⚙️' }) });
  try { renderer = make(wantQuality()); }
  catch {
    try { renderer = make('low'); }
    catch (e) { console.warn(e); engineFailed = true; ui.toast('Ta naprava ne podpira 3D grafike (WebGL).', { icon: '⚠️', duration: 5000 }); return false; }
  }
  addEventListener('resize', () => renderer.resize());
  return true;
}

function buildSlots() {
  const s = sess;
  s.slotsDirty = false;
  document.body.classList.toggle('ru-tv', !inRoster());
  // prosojni so le tuji hrčki v ghostih pri igralcu; na TV-ju so vsi polni
  const ghosts = !s.bump && inRoster();
  renderer.setSlots(s.roster.map(r => ({ color: colorOf(r), name: r.name, skin: skinFor(r), me: r.id === ME && !isTV, ghost: ghosts && r.id !== ME })));
}

const VIEW_ST = { run: 'alive', fin: 'alive', fall: 'dead' };
function viewBalls(now) {
  const s = sess, R = s.R;
  return R.cars.map(c => {
    const own = { x: c.b.x, y: c.b.y, z: c.b.z, vx: c.b.vx, vy: c.b.vy, vz: c.b.vz, yaw: c.b.yaw, st: c.out && c.finT == null ? 'out' : VIEW_ST[c.st], inv: c.inv > 0, dash: c.b.dashT > 0 };
    if (simulates(c)) return own;
    const b = s.remote.sample(c.i, now, s.bump ? NET.DELAY : NET.DELAY_POS);
    if (!b) return own;
    if (c.i === myIndex() && s.my && b.st === 'alive') { const m = s.my; return { ...b, x: m.x, y: m.y, z: m.z, vx: m.vx, vy: m.vy, vz: m.vz, yaw: m.yaw }; }
    return b;
  });
}

/** Na kaj gleda kamera: moja krogla, po cilju in na TV-ju vodilna skupina. */
function focusOf(balls, order, now, dt) {
  const s = sess, R = s.R, M = R.G.main, mi = myIndex(), narrow = renderer.camera.aspect < 0.8;
  const mine = mi >= 0 && (s.finishAt == null || now - s.finishAt < 3.5 || !R.cars.some(c => c.finT == null && !c.out));
  // smer proge malo pred kroglo (glavna pot: na razcepu se kamera ne zasuka vstran)
  const dirAt = m => { let x = 0, z = 0; for (const d of [0.5, 2.5, 4.5, 6.5]) { const p = routeAt(M, Math.min(M.cum[M.n - 1], m + d)); x += p.tx; z += p.tz; } return yawOf(x, z); };
  let f;
  if (mine) {
    const b = balls[mi];
    f = { x: b.x, y: b.y, z: b.z, vx: b.vx, vz: b.vz, dead: b.st === 'dead', yaw: dirAt(R.cars[mi].s), zoom: narrow ? 1.12 : 1.2, key: 'me' };
  } else {
    const grp = leadGroup(R, order).filter(i => balls[i]?.st === 'alive');
    if (!grp.length) return s.cam ? { ...s.cam, cut: false, vx: 0, vz: 0 } : null;
    let x = 0, y = 0, z = 0, wsum = 0, far = 0;
    grp.forEach((i, k) => { const wt = k ? 1 : 2; x += balls[i].x * wt; y += balls[i].y * wt; z += balls[i].z * wt; wsum += wt; });
    x /= wsum; y /= wsum; z /= wsum;
    for (const i of grp) far = Math.max(far, Math.hypot(balls[i].x - x, balls[i].z - z));
    f = { x, y, z, vx: 0, vz: 0, dead: false, yaw: dirAt(R.cars[grp[0]].s), zoom: Math.min(2.3, 1.35 + far * 0.09), turn: 1, key: 'tv' };
    // skupina se menja: tarča se premakne gladko
    if (s.cam?.key === 'tv' && !s.cut) { const k = Math.min(1, dt * 3); for (const a of ['x', 'y', 'z']) f[a] = s.cam[a] + (f[a] - s.cam[a]) * k; }
  }
  f.cut = !s.cam || Math.hypot(f.x - s.cam.x, f.z - s.cam.z) > (s.cut ? 6 : 12);   // velik skok: kamera se prestavi, ne drsi
  s.cut = false;
  s.cam = f;
  return f;
}

let last = performance.now(), fpsAcc = 0, fpsN = 0, hudAt = 0;
function frame(ms) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, Math.max(0, (ms - last) / 1000)), now = nowS();
  last = ms;
  if (!sess?.R || $('#play').classList.contains('mg-hidden')) return;
  tick(now);
  const s = sess;
  if (!s?.R || !renderer) return;
  if (s.slotsDirty) buildSlots();
  const balls = viewBalls(now), order = RC.standings(s.R), mi = myIndex();
  renderer.calm = settings.calm;
  const focus = focusOf(balls, order, now, dt);
  renderer.setCheckpoint(mi >= 0 ? s.R.cars[mi].cp : -2);
  renderer.renderArena(s.R.w, balls, dt, { focus });
  if (mi >= 0) { const p = renderer.project(balls[mi].x, balls[mi].y, balls[mi].z); input.setBall(p.x, p.y); }
  if (now - hudAt > 0.1) { hudAt = now; hud(order, now); }
  fpsAcc += dt; fpsN++;
  if (fpsAcc >= 1) {
    const fps = fpsN / fpsAcc;
    fpsAcc = fpsN = 0;
    $('#fps').classList.toggle('mg-hidden', !DEV);
    if (DEV) $('#fps').textContent = `${Math.round(fps)} fps · ${QUALITY[renderer.qualityKey].name}`;
    if (settings.quality === 'auto' && !QS.get('q') && s.phase === 'race' && !document.hidden) {
      s.lowFor = fps < 45 ? s.lowFor + 1 : 0;
      const i = QUALITY_ORDER.indexOf(renderer.qualityKey);
      if (s.lowFor >= 3 && i < QUALITY_ORDER.length - 1) { renderer.setQuality(QUALITY_ORDER[i + 1]); s.slotsDirty = true; s.lowFor = 0; }
    }
  }
}

function hud(order, now) {
  const s = sess, R = s.R, mi = myIndex(), me = R.cars[mi] || null;
  const el = $('#hPlace'), place = order.indexOf(mi) + 1;
  el.className = 'di-place' + (place === 1 ? ' p1' : '');
  el.innerHTML = me ? `${place}.<small>/${order.length}</small>` : isTV ? '📺' : '👀';
  const clock = s.phase === 'count' ? 0 : s.phase === 'race' ? (s.bump ? R.t : now - s.startAt) : R.t;
  $('#hClock').textContent = LG.fmtClock(me?.finT ?? clock);
  const lead = me || R.cars[order[0]], first = R.cars[order[0]];
  $('#hLap').textContent = R.laps > 1 ? `Krog ${Math.min(R.laps, lead.lap + 1)}/${R.laps}` : '';
  $('#hTrack').textContent = (s.tracks.length > 1 ? `${s.race}/${s.tracks.length} · ` : '') + R.T.name;
  const gap = (c, k) => {
    if (c.finT != null) return k ? '+' + (c.finT - first.finT).toFixed(1) + ' s' : '🏁';
    if (c.out) return '✕';
    if (first.finT != null) return Math.floor(RC.progress(R, c) / TR.raceLength(R.G, R.laps) * 100) + ' %';
    const d = Math.round(RC.progress(R, first) - RC.progress(R, c));
    return d > 0 ? `−${d} m` : '';
  };
  $('#board').innerHTML = order.map((i, k) => {
    const c = R.cars[i], r = s.roster[i];
    return `<div class="row ${i === mi ? 'me' : ''} ${c.out && c.finT == null ? 'gone' : ''} ${c.finT != null ? 'done' : ''}"><span class="pl">${k + 1}</span><span class="dot" style="background:${colorOf(r)}"></span><span class="nm">${esc(r.name)}</span><span class="sc">${gap(c, k)}</span></div>`;
  }).join('');
  if (s.phase === 'race' && R.t > 4) {   // gneča na startu ni novica
    // prehitevanja: igralcu njegova in boj za vodstvo (vsa bi zasula zaslon)
    const racing = order.filter(i => R.cars[i].finT == null);
    for (const [a, b] of s.watch.update(racing, now)) if (a === mi || b === mi || racing[0] === a) feed(`${nameHtml(a)} je pred ${nameHtml(b)}`);
    if (first.finT != null && me && me.finT == null) { const left = Math.ceil(first.finT + RC.RACE.AFTER_FIRST - clock); if (left >= 0) msg(`<small>Še ${left} s do konca</small>`, 0.4); }
  }
  // puščica do naslednje kontrolne točke (vzdolž proge)
  const go = !!me && me.finT == null && s.phase !== 'over';
  $('#arrow').classList.toggle('mg-hidden', !go);
  if (go) {
    const next = R.G.cps.find(x => x > me.s + 1.5) ?? R.G.finish, p = routeAt(R.G.main, Math.min(R.G.finish + 3, me.s + 6)), b = s.my || me.b;
    const dx = p.x - b.x, dz = p.z - b.z, y = renderer.view.yaw;
    const right = dx * Math.cos(y) - dz * Math.sin(y), fwd = -dx * Math.sin(y) - dz * Math.cos(y);
    $('#arrow').style.setProperty('--a', Math.round(Math.atan2(right, fwd) * 180 / Math.PI) + 'deg');
    $('#arrowM').textContent = (next >= R.G.finish - 0.5 && me.lap + 1 >= R.laps ? '🏁 ' : '') + Math.max(0, Math.round(next - me.s)) + ' m';
  }
  // kontrole
  const touch = input.isTouch && !!me, btn = $('#btnDash');
  $('#stick').classList.toggle('mg-hidden', !touch || settings.touch === 'tilt');
  btn.classList.toggle('mg-hidden', !touch || !s.cfg.dash);
  $('#btnReset').classList.toggle('mg-hidden', !me);
  const cd = (s.my || me?.b)?.dashCd || 0;
  btn.style.setProperty('--cd', String(1 - Math.min(1, cd / RC.RACE.DASH_CD)));
  btn.classList.toggle('cool', cd > 0.05);
}

let msgTimer = null;
function msg(html, sec = 1.5) {
  const el = $('#msg');
  if (html) el.innerHTML = html;
  el.classList.toggle('on', !!html);
  clearTimeout(msgTimer);
  if (html && sec < 90) msgTimer = setTimeout(() => el.classList.remove('on'), sec * 1000);
}
function feed(html) {
  const el = $('#feed'), d = document.createElement('div');
  d.innerHTML = html;
  el.prepend(d);
  while (el.children.length > 4) el.lastElementChild.remove();
  setTimeout(() => d.classList.add('out'), 4500);
  setTimeout(() => d.remove(), 5100);
}

// skrit zavihek: requestAnimationFrame miruje, dirka teče naprej s časovnikom
setInterval(() => { if (document.hidden && sess?.R && !$('#play').classList.contains('mg-hidden')) tick(nowS()); }, 50);

main();
