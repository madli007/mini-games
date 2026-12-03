/* =====================================================================
   MOTORIST — game.js: meni, vožnja (zanka, HUD, pavza), rezultat, ghosti, lestvice in hub.
   Razvojni parametri: ?debug=1 (drsniki, Poligon) · ?track=<id> (takoj odpri progo) · ?record=1 (izvoz posnetka vnosov)
                       ?bot=1[&fast=N] (vozi posneti vnos proge; rezultat se ne shrani) · ?q=ultra|high|medium|low
   ===================================================================== */
import { hub, ui, util } from '../../shared/hub.js';
import * as S from '../../shared/storage.js';
import { detectQuality } from '../krogla/render.js';
import { MAX_STEPS, PHYS_VERSION } from './config.js';
import { loadTracks, packInput, unpackInput, encodeRoute, decodeRoute } from './track.js';
import { loadPlanck, createRun, step, reset, telemetry } from './physics.js';
import * as R from './rules.js';
import { BikeRecorder, unpack, player, MAX_DATA } from './ghost.js';
import { View } from './view.js';
import { Input } from './input.js';
import { Sound } from './sound.js';
import { lookOf } from './themes.js';
import { startCloud } from './cloud.js';

const GAME = 'motorist';
const $ = s => document.querySelector(s);
const esc = ui.esc;
const QS = new URLSearchParams(location.search);
const DEBUG = QS.get('debug') === '1', RECORD = QS.get('record') === '1', BOT = QS.get('bot') === '1';
const FAST = BOT ? Math.max(1, Math.min(8, parseInt(QS.get('fast') || '1', 10) || 1)) : 1;
const TOUCH = matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 1;
const DEV_ID = 'poligon';

const settings = Object.assign({ sound: true, shake: true, quality: 'auto', ghost: 'mine', tilt: false, fps: false, touch: 'auto', hints: true }, S.load('motorist:settings', {}));
const saveSettings = () => S.save('motorist:settings', settings);

/* ------------------------------------------------------------ stanje */

let SETS = [], TRACKS = [], planck = null, view = null, input = null, debug = null, devCfg = null;
let best = {}, medals = {}, clean = {}, myAch = new Set(), boards = [];
let picked = null;                   // ghost, izbran na lestvici: { id, nickname, time_ms, data }
let play = null;                     // trenutna vožnja
const sound = new Sound();
const uk = k => `motorist:u:${hub.userId}:${k}`;
const trackById = id => TRACKS.find(t => t.id === id);
const setIds = n => TRACKS.filter(t => t.set === n && t.id !== DEV_ID).map(t => t.id);
const official = () => !BOT && !devCfg && play?.track.id !== DEV_ID;

async function boot() {
  await hub.init({ gameId: GAME, scoreOrder: 'asc' });
  await startCloud(hub);             // napredek: strežnik ↔ lokalno, pred branjem
  ui.header({ title: 'Motorist' });
  try {
    const base = new URL('./tracks/', import.meta.url);
    const L = await loadTracks(base);
    SETS = L.sets; TRACKS = L.tracks;
    if (DEBUG || QS.get('track') === DEV_ID) TRACKS.push(await fetch(new URL('poligon.json', base), { cache: 'no-cache' }).then(r => r.json()));
  } catch (e) {
    console.error(e);
    $('#menu').innerHTML = '<div class="mg-card mg-empty">Prog ni bilo mogoče naložiti.</div>';
    return;
  }
  best = S.load(uk('best'), {}); medals = S.load(uk('medals'), {}); clean = S.load(uk('clean'), {});
  try { myAch = new Set((await hub.getAchievements()).map(a => a.key)); } catch { /* offline */ }
  sound.on = settings.sound;
  if (DEBUG) {
    const { Debug } = await import('./debug.js');
    debug = new Debug(cfg => { devCfg = cfg; if (play) Object.assign(play.run.P, debug?.cfg || cfg || {}); });
  }
  const unlock = () => sound.unlock();
  addEventListener('pointerdown', unlock, { passive: true });
  addEventListener('keydown', unlock, { passive: true });
  // za preverjanje v brskalniku
  if (DEBUG || BOT || RECORD) window.motorist = { get play() { return play; }, get view() { return view; }, get input() { return input; }, frame: ts => frame(ts), TRACKS };
  loadPlanck().then(p => { planck = p; }).catch(() => {});
  showMenu();
  const t = trackById(QS.get('track'));
  if (t) startTrack(t.id);
}

async function unlock(k) {
  if (myAch.has(k)) return;
  const a = R.ACH.find(q => q.key === k);
  myAch.add(k);
  await hub.unlock(k, { title: a.title, icon: a.icon });
}

/* ===================================================================== */
/*  Meni                                                                 */
/* ===================================================================== */

const medalOf = id => R.MEDALS[medals[id] || 0];
const unlocked = () => new Set(R.unlockedSets(SETS.map(s => ({ n: s.n, ids: setIds(s.n) })), medals));
const total = n => R.setTotal(setIds(n), best);

function showMenu(v = 'main', id) {
  stopPlay();
  boards.forEach(b => b?.destroy?.()); boards = [];
  $('#menu').innerHTML = v === 'track' ? trackHtml(id) : v === 'settings' ? settingsHtml() : mainHtml();
  if (v === 'track') bindTrack(id);
  else if (v === 'settings') bindSettings();
  else bindMain();
  scrollTo(0, 0);
}

function mainHtml() {
  const open = unlocked(), golds = TRACKS.filter(t => medals[t.id] === 3).length;
  const card = t => {
    const locked = t.set && !open.has(t.set), m = medals[t.id] || 0, lk = lookOf(t);
    return `<button class="mo-track ${locked ? 'locked' : ''}" data-id="${t.id}" style="--c:${lk.edge}" ${locked ? 'aria-disabled="true"' : ''}>
      <span class="mo-track__n">${lk.icon} ${esc(lk.name)}</span><b>${esc(t.name)}</b><span class="mo-track__m">${locked ? '🔒' : best[t.id] ? R.MEDAL_ICON[R.MEDALS[m]] : ''}</span>
      <span class="mo-track__t">${best[t.id] ? R.fmt(best[t.id]) : locked ? 'zaklenjeno' : 'še ni prevožena'}</span></button>`;
  };
  return `<div class="mo-hero"><div class="mo-hero__icon" aria-hidden="true">🏍️</div><div><h1>Motorist</h1>
    <p class="mg-muted">Pripelji do cilja brez padca. Vsaka napaka doda 5 sekund.</p></div></div>
  <div class="mo-row"><span class="mg-badge">🥇 ${golds} / ${TRACKS.filter(t => t.id !== DEV_ID).length}</span><button class="mg-btn mg-btn--small" data-act="settings">⚙️ Nastavitve</button></div>
  ${SETS.map(s => {
    const ids = setIds(s.n), tot = total(s.n), prev = SETS.find(q => q.n === s.n - 1);
    const need = prev ? Math.max(0, R.UNLOCK_NEED - setIds(prev.n).filter(i => (medals[i] || 0) >= 1).length) : 0;
    return `<div class="mo-sethead"><h2>Sklop ${s.n}: ${esc(s.name)}</h2><span class="mg-muted">${open.has(s.n) ? (tot ? `Skupni čas ${R.fmt(tot)}` : `Prevoženih ${ids.filter(i => best[i]).length} od ${ids.length}`) : `🔒 Manjka še bron na ${need} ${util.pluralWord(need, 'progi', 'progah', 'progah', 'progah')} sklopa ${s.n - 1}`}</span></div>
      <div class="mo-tracks">${ids.map(i => card(trackById(i))).join('')}</div>`;
  }).join('')}
  ${DEBUG ? `<div class="mo-sethead"><h2>Razvoj</h2></div><div class="mo-tracks">${trackById(DEV_ID) ? card(trackById(DEV_ID)) : ''}</div>` : ''}
  <div class="mo-sethead"><h2>Lestvica sklopa</h2><span class="mg-muted">Vsota najboljših rezultatov vseh prog sklopa</span></div>
  <div class="mg-card" id="setBoard"></div>`;
}
function bindMain() {
  const m = $('#menu');
  m.onclick = e => {
    const c = e.target.closest('.mo-track'), a = e.target.closest('[data-act]')?.dataset.act;
    if (a === 'settings') return showMenu('settings');
    if (!c) return;
    if (c.classList.contains('locked')) { ui.toast(`Najprej osvoji bron na ${R.UNLOCK_NEED} progah prejšnjega sklopa.`, { icon: '🔒' }); return; }
    sound.play('click', 0.5);
    showMenu('track', c.dataset.id);
  };
  boards.push(ui.leaderboard($('#setBoard'), { title: '', format: R.fmt, order: 'asc', tabs: SETS.map(s => ({ label: `Sklop ${s.n}`, seed: R.setSeed(s.n) })) }));
}

function trackHtml(id) {
  const t = trackById(id), lk = lookOf(t), m = medals[id] || 0, dev = id === DEV_ID;
  return `<button class="mg-btn mg-btn--small" data-act="back">← Proge</button>
  <div class="mo-detail" style="margin-top:12px"><div class="mg-card">
    <div><span class="mg-muted">${lk.icon} ${esc(lk.name)}</span><h2 style="margin:2px 0">${esc(t.name)}</h2><p class="mg-muted" style="margin:0">${esc(t.desc || '')}</p></div>
    ${dev ? '' : `<div class="mo-medals"><div class="${m === 3 ? 'have' : ''}">🥇<b>${R.fmt(t.medals.gold)}</b><small>brez napake</small></div><div class="${m === 2 ? 'have' : ''}">🥈<b>${R.fmt(t.medals.silver)}</b><small>največ 2 napaki</small></div><div class="${m === 1 ? 'have' : ''}">🥉<b>${R.fmt(t.medals.bronze)}</b><small>samo čas</small></div></div>
    <div>Tvoj rekord: <b>${best[id] ? R.fmt(best[id]) : '—'}</b> ${best[id] ? R.MEDAL_ICON[medalOf(id)] : ''}</div>
    <div><div class="mg-muted" style="margin-bottom:6px">👻 Ghost</div><div class="mo-seg" id="gSeg">${[['none', 'Brez'], ['mine', 'Moj'], ['best', 'Najboljši']].map(([k, n]) => `<button data-g="${k}" aria-pressed="${settings.ghost === k && !picked}">${n}</button>`).join('')}</div>
    <p class="mo-kbd" id="gSel" style="margin-top:6px">Klikni vrstico na lestvici za ghost tega igralca.</p></div>`}
    <button class="mg-btn mg-btn--green mg-btn--big mg-btn--block" data-act="ride">Vozi!</button>
    <p class="mo-kbd">${TOUCH ? 'Levi palec: nagib. Desni palec: plin in zavora.' : '↑ plin · ↓ zavora · ← → nagib · R nazaj na točko · Enter znova · Esc pavza'}</p>
  </div>${dev ? '' : '<div class="mg-card" id="board"></div>'}</div>`;
}
function bindTrack(id) {
  if (picked?.id !== id) picked = null;
  const m = $('#menu');
  m.onclick = e => {
    const a = e.target.closest('[data-act]')?.dataset.act, g = e.target.closest('[data-g]')?.dataset.g;
    if (a === 'back') showMenu();
    if (a === 'ride') startTrack(id);
    if (g) {
      settings.ghost = g; saveSettings(); picked = null;
      m.querySelectorAll('[data-g]').forEach(b => b.setAttribute('aria-pressed', b.dataset.g === g));
      $('#gSel').textContent = 'Klikni vrstico na lestvici za ghost tega igralca.';
    }
  };
  if (id === DEV_ID) return;
  const seed = R.boardSeed(id);
  boards.push(ui.leaderboard($('#board'), {
    title: 'Lestvica proge', format: R.fmt, order: 'asc',
    tabs: [{ label: 'Vseh časov', seed }, { label: 'Teden', seed, period: 'week' }, { label: 'Danes', seed, period: 'today' }],
    rowHint: () => ' <span title="Izberi ghosta" aria-hidden="true">👻</span>',
    onRow: async (row, tr) => {
      let g = null;
      try { g = await hub.getGhost({ level: id, userId: row.user_id }); } catch { /* brez povezave */ }
      if (!g) { ui.toast(`${row.nickname} za to progo nima ghosta.`, { icon: '👻' }); return; }
      picked = { id, nickname: row.nickname, time_ms: g.time_ms, data: g.data };
      document.querySelectorAll('#board tr').forEach(x => x.classList.toggle('mg-sel', x === tr));
      m.querySelectorAll('[data-g]').forEach(b => b.setAttribute('aria-pressed', 'false'));
      $('#gSel').textContent = `Izbran ghost: ${row.nickname} (${R.fmt(g.time_ms)})`;
    },
  }));
}

function settingsHtml() {
  const c = (k, n) => `<label><span>${n}</span><input type="checkbox" data-s="${k}" ${settings[k] ? 'checked' : ''}></label>`;
  return `<button class="mg-btn mg-btn--small" data-act="back">← Proge</button><div class="mg-card mo-settings" style="margin-top:12px;max-width:520px"><h2>Nastavitve</h2>
    ${c('sound', 'Zvok')}${c('shake', 'Tresenje kamere')}${c('hints', 'Namigi ob vožnji')}${c('fps', 'Pokaži število sličic (FPS)')}
    <label><span>Kakovost slike</span><select class="mg-input" data-s="quality" style="width:auto">${[['auto', 'Samodejno'], ['ultra', 'Ultra'], ['high', 'Visoka'], ['medium', 'Srednja'], ['low', 'Nizka']].map(([k, n]) => `<option value="${k}" ${settings.quality === k ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
    <label><span>Gumbi na zaslonu</span><select class="mg-input" data-s="touch" style="width:auto">${[['auto', 'Samodejno'], ['on', 'Vedno'], ['off', 'Nikoli']].map(([k, n]) => `<option value="${k}" ${settings.touch === k ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
    <label><span>Nagibanje telefona namesto gumbov za nagib</span><input type="checkbox" data-s="tilt" ${settings.tilt ? 'checked' : ''}></label>
    <p class="mo-kbd">Tipkovnica: ↑ / W plin, ↓ / S zavora, ← / A nagib nazaj, → / D nagib naprej, R nazaj na kontrolno točko (napaka), Enter ali Backspace proga od začetka, Esc / P pavza. Deluje tudi igralni plošček: desni sprožilec plin, levi zavora, leva palica nagib.</p></div>`;
}
function bindSettings() {
  const m = $('#menu');
  m.onclick = e => { if (e.target.closest('[data-act="back"]')) showMenu(); };
  m.onchange = async e => {
    const k = e.target.dataset.s;
    if (!k) return;
    settings[k] = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    if (k === 'tilt' && settings.tilt) {
      ensureInput();
      if (!await input.enableTilt()) { settings.tilt = false; e.target.checked = false; ui.toast('Nagibanje ni na voljo.', { icon: '⚠️' }); }
    } else if (k === 'tilt' && input) input.tilt.on = false;
    if (k === 'quality' && view) { view.dispose(); view = null; const c = $('#cv'), n = c.cloneNode(false); c.replaceWith(n); }
    if (k === 'sound') sound.set(settings.sound);
    saveSettings();
  };
}

/* ===================================================================== */
/*  Vožnja                                                               */
/* ===================================================================== */

function ensureInput() {
  if (input) return;
  input = new Input({ buttons: [...document.querySelectorAll('[data-in]')], onAction: action });
  $('#btnPause').onclick = () => action('pause');
  $('#btnMute').onclick = () => { settings.sound = !settings.sound; saveSettings(); sound.set(settings.sound); $('#btnMute').textContent = settings.sound ? '🔊' : '🔇'; };
  $('#btnR').addEventListener('pointerdown', e => { e.preventDefault(); action('reset'); });
  addEventListener('resize', () => view && play && view.resize());
  document.addEventListener('visibilitychange', () => { if (document.hidden && play?.state === 'ride') pause(); });
  for (const n of ['touchstart', 'touchmove']) $('#play').addEventListener(n, e => { if (!e.target.closest('.mo-overlay,.mo-btn')) e.preventDefault(); }, { passive: false });
}

/** Naloži izbranega ghosta (lokalni → strežnik). Vožnja nanj ne čaka. */
async function loadGhost(p) {
  const id = p.track.id;
  if (id === DEV_ID) return;
  let data = null, kind = settings.ghost, name = 'ghost';
  try {
    if (picked?.id === id) { data = picked.data; kind = 'picked'; name = picked.nickname; }
    else if (kind === 'mine') { data = S.load(uk('ghost:' + id), null) || (await hub.getGhost({ level: id, userId: hub.userId }))?.data; name = 'tvoj rekord'; }
    else if (kind === 'best') { const top = (await hub.getGhosts({ level: id, limit: 1 }))[0]; if (top) { data = (await hub.getGhost({ level: id, userId: top.user_id }))?.data; name = top.nickname; } }
    if (!data || play !== p) return;
    const g = player(unpack(data), kind);
    p.ghost = { ...g, name }; view.setGhost(g);
  } catch (e) { console.info('Motorist: ghosta ni bilo mogoče naložiti.', e?.message || e); }
}

async function startTrack(id) {
  const track = trackById(id);
  stopPlay();
  $('#loader').classList.remove('mg-hidden');
  await new Promise(r => setTimeout(r, 30));
  try { planck ||= await loadPlanck(); } catch {
    $('#loader').classList.add('mg-hidden');
    ui.toast('Fizikalne knjižnice ni bilo mogoče naložiti. Preveri povezavo in poskusi znova.', { icon: '⚠️' });
    return;
  }
  ensureInput();
  $('#play').classList.remove('mg-hidden');
  document.body.style.overflow = 'hidden';
  try {
    if (!view) view = new View($('#cv'), { quality: QS.get('q') || (settings.quality === 'auto' ? detectQuality() : settings.quality), shake: settings.shake });
    view.opts.shake = settings.shake;
    view.setGhost(null);
    view.load(track);
    view.resize();
  } catch (e) {
    console.error(e);
    $('#loader').classList.add('mg-hidden'); $('#play').classList.add('mg-hidden'); document.body.style.overflow = '';
    ui.toast('Igra potrebuje WebGL. Vklopi strojno pospeševanje ali poskusi drug brskalnik.', { icon: '⚠️' });
    return;
  }
  $('#play').classList.toggle('mo-touchon', settings.touch === 'on' || (settings.touch === 'auto' && TOUCH));
  $('#btnMute').textContent = settings.sound ? '🔊' : '🔇';
  $('#hTrack').textContent = track.name;
  play = { track, state: 'ride', raf: 0, last: 0, slow: 0, fpsT: 0, fpsN: 0, ghost: null };
  newRun();
  loadGhost(play);
  if (settings.tilt) { input.calibrate(); input.tilt.on ||= true; }
  input.clear(); input.on = true;
  $('#loader').classList.add('mg-hidden');
  play.raf = requestAnimationFrame(frame);
}

/** Proga od začetka. */
function newRun() {
  const p = play;
  p.run = createRun(p.track, debug ? debug.cfg : null, planck);
  p.rec = new BikeRecorder(); p.codes = []; p.acc = 0; p.waiting = true; p.falls = 0; p.splitT = 0; p.done = 0; p.inp = { throttle: 0, brake: 0, lean: 0 }; p.lastV = 0;
  p.botCodes = BOT && p.track.route ? decodeRoute(p.track.route) : null;
  p.state = 'ride'; p.last = 0;
  view.cam.init = false;
  if (p.ghost) view.setGhost(p.ghost);
  $('#hSplit').textContent = '';
  $('#overlay').classList.add('mg-hidden');
  msg('');
  hud(true);
  hint();
}

function action(a) {
  if (!play || play.state === 'done') return false;
  if (a === 'pause') { play.state === 'pause' ? resume() : pause(); return; }
  if (play.state === 'pause') return false;
  if (a === 'restart') { input.clear(); newRun(); }
  if (a === 'reset' && !play.waiting && !play.run.finished) { reset(play.run); drain(); }
}

function pause() {
  play.state = 'pause'; sound.quiet(); input.clear();
  const o = $('#overlay');
  o.innerHTML = `<div class="mg-card"><h2 style="margin:0">Pavza</h2><p class="mg-muted" style="margin:0">${esc(play.track.name)}</p>
    <button class="mg-btn mg-btn--green mg-btn--block" data-o="go">Nadaljuj</button><button class="mg-btn mg-btn--block" data-o="again">Od začetka</button><button class="mg-btn mg-btn--block" data-o="menu">← Meni</button>
    <p class="mo-kbd">↑ plin · ↓ zavora · ← → nagib · R nazaj na točko (napaka)</p></div>`;
  o.classList.remove('mg-hidden');
  o.querySelector('[data-o="go"]').focus();
  o.onclick = e => { const k = e.target.closest('[data-o]')?.dataset.o; if (k === 'go') resume(); if (k === 'again') newRun(); if (k === 'menu') showMenu('track', play.track.id); };
}
function resume() { play.state = 'ride'; play.last = 0; $('#overlay').classList.add('mg-hidden'); input.clear(); }

function stopPlay() {
  if (play) cancelAnimationFrame(play.raf);
  play = null;
  if (input) { input.on = false; input.clear(); }
  sound.quiet();
  view?.setGhost(null);
  $('#play').classList.add('mg-hidden');
  $('#overlay').classList.add('mg-hidden');
  document.body.style.overflow = '';
}

let msgTimer = 0;
function msg(t, ms = 900) { const m = $('#msg'); clearTimeout(msgTimer); m.textContent = t; m.classList.toggle('show', !!t); if (t && ms) msgTimer = setTimeout(() => m.classList.remove('show'), ms); }

/** Namigi na prvi progi (dokler je igralec ne prevozi). */
const HINTS = TOUCH ? [
  [-99, 'Drži ▲ za plin. Motor sam drži ravnotežje na ravnem.'], [22, 'Pred oviro se s ⟲ nagni nazaj in dvigni prednje kolo.'],
  [60, 'V zraku z ⟲ in ⟳ obračaš motor. Pristani na obe kolesi.'], [110, 'V strm klanec se nagni naprej z ⟳. Če padeš, se vrneš na zadnjo zastavico.'],
] : [
  [-99, 'Drži ↑ za plin. Motor sam drži ravnotežje na ravnem.'], [22, 'Pred oviro pritisni ← in dvigni prednje kolo.'],
  [60, 'V zraku z ← in → obračaš motor. Pristani na obe kolesi.'], [110, 'V strm klanec se nagni naprej z →. Če padeš, se vrneš na zadnjo zastavico. R te vrne takoj.'],
];
function hint() {
  const el = $('#hint'), p = play;
  if (!settings.hints || p.track.id !== TRACKS[0].id || best[p.track.id]) { el.classList.add('mg-hidden'); return; }
  const x = telemetry(p.run).x, h = HINTS.findLastIndex(q => x >= q[0]);
  const show = p.waiting || x < HINTS[h][0] + 20 || h === 0 && x < 15;
  el.classList.toggle('mg-hidden', !show);
  if (el.textContent !== HINTS[h][1]) el.textContent = HINTS[h][1];
}

/* ------------------------------------------------------------ zanka */

function frame(ts) {
  const p = play;
  if (!p) return;
  p.raf = requestAnimationFrame(frame);
  if (p.state === 'pause') return;
  const dt = p.last ? Math.max(0, Math.min(0.1, (ts - p.last) / 1000)) : 0;
  p.last = ts;
  const run = p.run;
  if (p.state === 'ride') {
    const inp = input.read();
    p.inp = inp;
    if (p.waiting && (p.botCodes || inp.throttle || inp.brake || inp.lean)) { p.waiting = false; if (!p.botCodes && (inp.throttle || inp.lean)) msg('Gremo!', 600); }
    if (!p.waiting) {
      p.acc += dt * FAST;
      let n = 0;
      while (p.acc >= run.dt && n < MAX_STEPS * FAST) { tick(inp); p.acc -= run.dt; n++; }
      if (p.acc >= run.dt) p.acc = 0;          // prepočasna naprava: raje upočasni kot preskakuj
    }
    drain();
  } else if (p.state === 'done') {             // po cilju motor zavira, kamera in konfeti tečejo
    p.acc = Math.min(p.acc + dt, 0.07);
    while (p.acc >= run.dt) { step(run, { throttle: 0, brake: 1, lean: 0 }); p.acc -= run.dt; }
    run.events.length = 0;
  }
  const m = telemetry(run);
  if (p.state === 'ride') sound.engine(m.rpm, p.inp.throttle && !run.crashed, m.scrape); else sound.engine(0, 0, 0);
  view.render(run, run.finished || p.waiting ? 0 : p.acc, dt, { ghostT: p.run.finished ? run.finishTime : run.t, riding: p.state === 'ride' && !p.waiting });
  hud();
  hint();
  debug?.update(run);
  quality(dt);
}

function tick(inp) {
  const p = play, run = p.run;
  if (run.finished) return;
  const c = p.botCodes ? (p.botCodes[run.steps] ?? packInput({ throttle: 1, brake: 0, lean: 0 })) : packInput(inp);
  if (RECORD) p.codes.push(c);
  p.rec.sample(run);
  step(run, unpackInput(c));
}

function drain() {
  const p = play, run = p.run;
  for (const e of run.events) {
    const medal = e.type === 'finish' ? R.medalFor(p.track, run.finishTime * 1000, run.faults) : null;
    view.event(e, run); sound.event(e, medal);
    if (e.type === 'crash' && !e.quiet) { p.falls++; msg(e.why === 'prepad' ? 'V prepad! +5 s' : 'Padec! +5 s'); if (p.falls >= 10 && official()) unlock('ragdoll'); }
    if (e.type === 'crash' && e.quiet) msg('Nazaj na točko · +5 s');
    if (e.type === 'checkpoint') split(e.i);
    if (e.type === 'salto') { msg('Salto!'); if (official()) unlock('salto'); }
    if (e.type === 'finish') finish();
  }
  run.events.length = 0;
  if (run.bestWheelie >= 5 && official()) unlock('wheelie');
}

/** Razlika do ghosta na kontrolni točki (čas vožnje brez kazni). */
function split(i) {
  const p = play, el = $('#hSplit'), t = p.run.t;
  const gt = p.ghost?.timeAt(p.track.checkpoints[i].x);
  if (gt != null) { const d = (t - gt) * 1000; el.textContent = R.fmtDiff(d); el.className = 'mo-split ' + (d <= 0 ? 'good' : 'bad'); }
  else { el.textContent = 'Kontrolna točka ' + (i + 1); el.className = 'mo-split info'; }
  p.splitT = t + 3;
}

let hudLast = '';
function hud(force) {
  const p = play, run = p.run, m = telemetry(run);
  const t = run.finished ? run.finishTime : run.t, cps = p.track.checkpoints.length;
  const key = `${Math.floor(t * 100)}|${run.faults}|${run.cp}|${Math.round(m.speed * 3.6)}`;
  if (key === hudLast && !force) return;
  hudLast = key;
  $('#hTime').textContent = R.fmt(t * 1000);
  $('#hFaults').textContent = TOUCH ? `✖ ${run.faults}` : `Napake ${run.faults}`; $('#hFaults').classList.toggle('bad', run.faults > 0);
  $('#hCp').textContent = `🚩 ${run.cp + 1}/${cps}`;
  $('#hSpeed').textContent = `${Math.round(m.speed * 3.6)} km/h`;
  if (p.splitT && t > p.splitT) { p.splitT = 0; $('#hSplit').textContent = ''; }
}

/** Samodejno znižanje kakovosti ob nizkem številu sličic. */
function quality(dt) {
  const p = play;
  if (!dt) return;
  p.fpsT += dt; p.fpsN++;
  if (p.fpsT < 1) return;
  const fps = p.fpsN / p.fpsT;
  p.fpsT = p.fpsN = 0;
  $('#fps').classList.toggle('mg-hidden', !settings.fps && !DEBUG);
  $('#fps').textContent = `${Math.round(fps)} FPS · ${view.key}`;
  if (settings.quality !== 'auto' || QS.get('q') || document.hidden) return;
  p.slow = fps < 42 ? p.slow + 1 : Math.max(0, p.slow - 1);
  if (p.slow >= 4) { p.slow = -4; const k = view.lower(); if (k) ui.toast('Slika je prilagojena hitrosti naprave.', { icon: '⚙️' }); }
}

/* ------------------------------------------------------------ cilj */

async function finish() {
  const p = play, run = p.run, id = p.track.id;
  p.state = 'done';
  input.clear();
  const ms = Math.round(run.finishTime * 1000), score = R.scoreOf(ms, run.faults), medal = R.medalFor(p.track, ms, run.faults), rank = R.medalRank(medal);
  const prev = best[id], record = official() && (!prev || score < prev), oldRank = medals[id] || 0;
  msg(record && prev ? 'Nov rekord!' : 'Cilj!', 1600);
  if (RECORD) exportRoute(p);
  let xp = 0;
  if (official()) {
    const before = unlocked();
    p.rec.sample({ ...run, t: run.t + 1 });       // zadnja sličica v cilju
    if (record) {
      best = { ...S.load(uk('best'), {}), [id]: score }; S.save(uk('best'), best);
      const data = p.rec.data();
      if (data.length <= MAX_DATA) { S.save(uk('ghost:' + id), data); hub.saveGhost({ level: id, timeMs: score, data })?.catch?.(() => {}); }
    }
    if (rank > oldRank) { medals = { ...S.load(uk('medals'), {}), [id]: rank }; S.save(uk('medals'), medals); }
    if (!run.faults && !clean[id]) { clean = { ...clean, [id]: 1 }; S.save(uk('clean'), clean); }
    hub.submitScore(score, { seed: R.boardSeed(id), meta: { faults: run.faults, time: ms, medal, phys: PHYS_VERSION } });
    const tot = total(p.track.set);
    if (record && tot) hub.submitScore(tot, { seed: R.setSeed(p.track.set), meta: { set: p.track.set } });
    hub.reportEvent('motorist:proga', 1);
    if (!run.faults) hub.reportEvent('motorist:brez-padca', 1);
    if (medal === 'gold') hub.reportEvent('motorist:zlato', 1);
    hub.reportGame({ won: rank >= 1, players: 1, score, daily: false });
    xp = await giveXp(id, medal);
    unlock('prva-proga');
    if (p.track.set === 2 && !run.faults) unlock('brez-padca');
    if (p.track.theme === 'tovarna' && medal === 'gold') unlock('tovarna');
    if (setIds(1).every(i => medals[i] === 3)) unlock('zlati-sklop');
    const opened = [...unlocked()].find(n => !before.has(n));
    if (opened) ui.toast(`Odklenjen je sklop ${opened}!`, { icon: '🔓' });
  }
  await new Promise(r => setTimeout(r, 1500));
  if (play !== p || p.state !== 'done') return;
  sound.quiet();
  showResult(p, { ms, score, medal, record, prev, xp });
}

async function giveXp(id, medal) {
  const day = hub.dailySeed(), key = /^d{4}-d{2}-d{2}$/.test(day) ? day : new Date().toISOString().slice(0, 10);
  let x = S.load(uk('xp'), null);
  if (!x || x.day !== key) x = { day: key, by: {} };
  const want = R.xpFor(medal, x.by[id] || 0);
  if (!want) return 0;
  x = { day: key, by: { ...x.by, [id]: (x.by[id] || 0) + want } };
  S.save(uk('xp'), x);
  try { return (await hub.awardXp(want, 'motorist: proga'))?.granted || 0; } catch { return 0; }
}

function showResult(p, { ms, score, medal, record, prev, xp }) {
  const f = p.run.faults, t = p.track, ids = TRACKS.filter(q => q.id !== DEV_ID).map(q => q.id);
  const next = ids[ids.indexOf(t.id) + 1], canNext = t.id !== DEV_ID && next && unlocked().has(trackById(next).set);
  const goal = medal === 'gold' ? '' : medal === 'silver' ? `Za zlato: ${R.fmt(t.medals.gold)} brez napake` : medal === 'bronze' ? `Za srebro: ${R.fmt(t.medals.silver)} in največ 2 napaki` : `Za bron: ${R.fmt(t.medals.bronze)}`;
  const o = $('#overlay');
  o.innerHTML = `<div class="mg-card mg-center"><div style="font-size:52px;line-height:1">${R.MEDAL_ICON[medal]}</div>
    <h2 style="margin:0">${esc(t.name)}</h2><p style="margin:0;font-size:19px"><b>Padci: ${f} · Čas ${R.fmt(ms)} · ${R.MEDAL_NAME[medal]}</b></p>
    <div style="font-size:15px" class="mg-muted">Rezultat</div><div class="mo-clock" style="align-self:center">${R.fmt(score)}</div>
    ${record ? `<div style="color:var(--mg-green)"><b>${prev ? `Nov rekord! (${R.fmtDiff(score - prev)} s)` : 'Prvi čas na tej progi!'}</b></div>` : prev ? `<div class="mg-muted">Rekord ${R.fmt(prev)} (${R.fmtDiff(score - prev)} s)</div>` : ''}
    ${goal ? `<div class="mg-muted">${goal}</div>` : ''}${xp ? `<div>+${xp} XP</div>` : ''}${official() ? '' : '<div class="mg-muted">Razvojna vožnja: rezultat se ne shrani.</div>'}
    <button class="mg-btn mg-btn--green mg-btn--block" data-o="again">Še enkrat</button>${canNext ? '<button class="mg-btn mg-btn--block" data-o="next">Naslednja proga →</button>' : ''}<button class="mg-btn mg-btn--block" data-o="menu">Lestvica in ghost</button><button class="mg-btn mg-btn--block" data-o="main">← Proge</button></div>`;
  o.classList.remove('mg-hidden');
  o.querySelector('[data-o]').focus();
  o.onclick = e => {
    const k = e.target.closest('[data-o]')?.dataset.o;
    if (k === 'again') { newRun(); loadGhost(p); }
    if (k === 'next') startTrack(next);
    if (k === 'menu') showMenu('track', t.id);
    if (k === 'main') showMenu();
  };
}

/** ?record=1: posnetek vnosov za tools/motorist-tracks.mjs (polje »route«). */
function exportRoute(p) {
  const out = JSON.stringify({ id: p.track.id, phys: PHYS_VERSION, dev: Math.round(p.run.finishTime * 1000), faults: p.run.faults, route: encodeRoute(p.codes) });
  console.info('[motorist] route', out);
  try { navigator.clipboard?.writeText(out).catch(() => {}); } catch { /* ni dovoljenja */ }
  ui.toast('Posnetek vnosov je v odložišču in v konzoli.', { icon: '⏺️' });
}

boot();
