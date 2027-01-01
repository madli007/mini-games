/* =====================================================================
   MOTORIST — game.js: meni, vožnja (zanka, HUD, pavza), rezultat, ghosti, lestvice in hub.
   Razvojni parametri: ?debug=1 (drsniki, Poligon) · ?track=<id> (takoj odpri progo) · ?record=1 (izvoz posnetka vnosov)
                       ?bot=1[&fast=N] (vozi posneti vnos proge; rezultat se ne shrani) · ?q=ultra|high|medium|low
   Povezave: ?custom=<podatki> (deljena proga) · ?community=1 (proge skupnosti) · ?seme=…&gv=… (naključna proga, generate.js)
   ===================================================================== */
import { hub, ui, util } from '../../shared/hub.js';
import { postaviMeni } from '../../shared/meni.js';
import * as S from '../../shared/storage.js';
import { detectQuality } from '../krogla/render.js';
import { MAX_STEPS, PHYS_VERSION } from './config.js';
import { loadTracks, packInput, unpackInput, encodeRoute, decodeRoute } from './track.js';
import { loadPlanck, createRun, step, withReverse, reset, telemetry, resumeAt } from './physics.js';
import * as R from './rules.js';
import { BikeRecorder, unpack, player, MAX_DATA } from './ghost.js';
import { View } from './view.js';
import { Input } from './input.js';
import { Sound } from './sound.js';
import { lookOf } from './themes.js';
import { startCloud } from './cloud.js';
import * as DY from './daily.js';
import * as C from './cups.js';
import * as ED from './editor/model.js';
import * as D from './editor/drafts.js';
import { decodeTrack } from './editor/share.js';
import * as G from './generate.js';
import * as GU from './genui.js';
import { ForkTracker, routeLabel, routeKey, allRoutesDone } from './forks.js';
import * as LIVE from './live.js';
import * as SN from './season.js';
import { colorsOf, trailOf } from './gear.js';

const GAME = 'motorist';
const $ = s => document.querySelector(s);
const esc = ui.esc;
const QS = new URLSearchParams(location.search);
const DEBUG = QS.get('debug') === '1', RECORD = QS.get('record') === '1', BOT = QS.get('bot') === '1';
const FAST = BOT ? Math.max(1, Math.min(8, parseInt(QS.get('fast') || '1', 10) || 1)) : 1;
const TOUCH = matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 1;
const DEV_ID = 'poligon';

const settings = Object.assign({ sound: true, music: true, shake: true, quality: 'auto', ghost: 'mine', tilt: false, fps: false, touch: 'auto', hints: true }, S.load('motorist:settings', {}));
const saveSettings = () => S.save('motorist:settings', settings);

/* ------------------------------------------------------------ stanje */

let SETS = [], TRACKS = [], POOL = [], CUPS = { cups: [] }, cup = null, weekly = null, planck = null, view = null, input = null, debug = null, devCfg = null;
let best = {}, medals = {}, clean = {}, myAch = new Set(), boards = [];
let picked = null;                   // ghost, izbran na lestvici: { id, nickname, time_ms, data }
let play = null;                     // trenutna vožnja
const sound = new Sound();
const uk = k => `motorist:u:${hub.userId}:${k}`;
const trackById = id => TRACKS.find(t => t.id === id);
const setIds = n => TRACKS.filter(t => t.set === n && t.id !== DEV_ID).map(t => t.id);
/** Vožnja šteje (ni bot, drsniki ali Poligon). */
const counts = () => !BOT && !devCfg && play?.track.id !== DEV_ID;
const official = () => counts() && play.mode.kind === 'official';
const offlineQ = /[?&]offline=1/.test(location.search) ? '?offline=1' : '';
const editorUrl = k => 'editor.html' + offlineQ + (k ? (offlineQ ? '&' : '?') + 'draft=' + k : '');

async function boot() {
  await hub.init({ gameId: GAME, scoreOrder: 'asc' });
  await startCloud(hub);             // napredek: strežnik ↔ lokalno, pred branjem
  ui.header({ title: 'Motorist' });
  try {
    const base = new URL('./tracks/', import.meta.url);
    const L = await loadTracks(base);
    SETS = L.sets; TRACKS = L.tracks;
    POOL = await fetch(new URL('daily.json', base), { cache: 'no-cache' }).then(r => r.json()).catch(() => []);
    CUPS = await fetch(new URL('cups.json', base), { cache: 'no-cache' }).then(r => r.json()).catch(() => ({ cups: [] }));
    if (DEBUG || QS.get('track') === DEV_ID) TRACKS.push(await fetch(new URL('poligon.json', base), { cache: 'no-cache' }).then(r => r.json()));
  } catch (e) {
    console.error(e);
    $('#menu').innerHTML = '<div class="mg-card mg-empty">Prog ni bilo mogoče naložiti.</div>';
    return;
  }
  best = S.load(uk('best'), {}); medals = S.load(uk('medals'), {}); clean = S.load(uk('clean'), {});
  try { myAch = new Set((await hub.getAchievements()).map(a => a.key)); } catch { /* offline */ }
  sound.on = settings.sound; sound.music = settings.music;
  if (DEBUG) {
    const { Debug } = await import('./debug.js');
    debug = new Debug(cfg => { devCfg = cfg; if (play) Object.assign(play.run.P, debug?.cfg || cfg || {}); });
  }
  const unlock = () => sound.unlock();
  addEventListener('pointerdown', unlock, { passive: true });
  addEventListener('keydown', unlock, { passive: true });
  // za preverjanje v brskalniku
  if (DEBUG || BOT || RECORD || QS.has('dev')) window.motorist = { get play() { return play; }, get cup() { return cup; }, get view() { return view; }, get input() { return input; }, frame: ts => frame(ts), TRACKS };
  loadPlanck().then(p => { planck = p; }).catch(() => {});
  LIVE.init({
    TRACKS, POOL, trackById, officialTracks, dailyNow, getWeekly, commTrack, startRide, stopPlay, showMenu, msg, sound, TOUCH,
    unlock: k => unlock(k), play: () => play, view: () => view,
    resume: (p, e) => { resumeAt(p.run, e); p.waiting = false; p.rec = new BikeRecorder(); view.cam.init = false; hud(true); },
  });
  if (LIVE.fromUrl()) { showMenu('live'); LIVE.joinRoom(LIVE.fromUrl()); }
  else if (QS.get('custom')) await openShared(QS.get('custom'));
  else if (QS.get('seme')) openSeed();
  else if (QS.get('community')) showMenu('community');
  else showMenu();
  lateAch();
  seasonChampion();
  cupAbandoned();
  addEventListener('beforeunload', e => { if (cup && !cup.over) { e.preventDefault(); e.returnValue = ''; } });
  const t = trackById(QS.get('track'));
  if (t) startTrack(t.id);
}

async function unlock(k) {
  if (myAch.has(k)) return;
  const a = [...R.ACH, ...C.ACH].find(q => q.key === k);
  myAch.add(k);
  await hub.unlock(k, { title: a.title, icon: a.icon });
}

/* ===================================================================== */
/*  Meni                                                                 */
/* ===================================================================== */

const medalOf = id => R.MEDALS[medals[id] || 0];
const unlocked = () => new Set(R.unlockedSets(SETS.map(s => ({ n: s.n, ids: setIds(s.n), after: s.after })), medals));
const total = n => R.setTotal(setIds(n), best);

function showMenu(v = 'main', id) {
  stopPlay();
  boards.forEach(b => b?.destroy?.()); boards = [];
  const m = $('#menu');
  m.onclick = m.onchange = null;
  if (VIEWS[v]) { VIEWS[v](m, id); scrollTo(0, 0); return; }
  $('#menu').innerHTML = v === 'track' ? trackHtml(id) : v === 'settings' ? settingsHtml() : mainHtml();
  if (v === 'track') bindTrack(id);
  else if (v === 'settings') bindSettings();
  else bindMain();
  scrollTo(0, 0);
}

function mainHtml() {
  const open = unlocked();
  const card = t => {
    const locked = t.set && !open.has(t.set), m = medals[t.id] || 0, lk = lookOf(t);
    return `<button class="mo-track ${locked ? 'locked' : ''}" data-id="${t.id}" style="--c:${lk.edge}" ${locked ? 'aria-disabled="true"' : ''}>
      <span class="mo-track__n">${lk.icon} ${esc(lk.name)}</span><b>${esc(t.name)}</b><span class="mo-track__m">${locked ? '🔒' : best[t.id] ? R.MEDAL_ICON[R.MEDALS[m]] : ''}</span>
      <span class="mo-track__t">${best[t.id] ? R.fmt(best[t.id]) : locked ? 'zaklenjeno' : 'še ni prevožena'}</span></button>`;
  };
  return `<div class="mo-hero mg-card mg-card--glow mg-cover"><div class="mo-hero__icon mg-cover__icon" aria-hidden="true">🏍️</div><div><h1 class="mg-title">Motorist</h1>
    <p class="mg-muted">Pripelji do cilja brez padca. Vsaka napaka doda 5 sekund.</p></div></div>
  <div id="nacini"></div>
  <div class="mo-row"><button class="mg-btn mg-btn--small" data-act="settings">⚙️ Nastavitve</button></div>
  <div class="mg-card mg-nacin__panel" id="pProge" hidden>
  ${SETS.map(s => {
    const ids = setIds(s.n), tot = total(s.n), from = s.after ?? s.n - 1, prev = SETS.find(q => q.n === from);
    const need = prev ? Math.max(0, R.UNLOCK_NEED - setIds(prev.n).filter(i => (medals[i] || 0) >= 1).length) : 0;
    return `<div class="mo-sethead"><h2>Sklop ${s.n}: ${esc(s.name)}</h2><span class="mg-muted">${open.has(s.n) ? (tot ? `Skupni čas ${R.fmt(tot)}` : `Prevoženih ${ids.filter(i => best[i]).length} od ${ids.length}`) : need ? `🔒 Manjka še bron na ${need} ${util.pluralWord(need, 'progi', 'progah', 'progah', 'progah')} sklopa ${from}` : `🔒 Najprej odkleni sklop ${from}`}</span></div>
      <div class="mo-tracks">${ids.map(i => card(trackById(i))).join('')}</div>`;
  }).join('')}
  </div>
  ${DEBUG ? `<div class="mo-sethead"><h2>Razvoj</h2></div><div class="mo-tracks">${trackById(DEV_ID) ? card(trackById(DEV_ID)) : ''}</div>` : ''}
  <div class="mo-sethead"><h2>Lestvica sklopa</h2><span class="mg-muted">Vsota najboljših rezultatov vseh prog sklopa</span></div>
  <div class="mg-card" id="setBoard"></div>`;
}
/** Naslednja proga za »Igraj«: prva odprta brez medalje, nato prva brez zlata, sicer zadnja. */
function naslednjaProga() {
  const open = unlocked(), vse = SETS.flatMap(s => (open.has(s.n) ? setIds(s.n) : []));
  return trackById(vse.find(i => !medals[i]) || vse.find(i => medals[i] < 3) || vse.at(-1));
}
let meni = null;
function bindMain() {
  const m = $('#menu'), t = naslednjaProga(), proge = TRACKS.filter(q => q.id !== DEV_ID), pojdi = (v, id) => () => { sound.play('click', 0.5); showMenu(v, id); };
  meni = postaviMeni($('#nacini'), {
    igraj: { id: 'btnIgraj', opis: `${t.name}, sklop ${t.set}${best[t.id] ? ` · tvoj čas ${R.fmt(best[t.id])}` : ', še ni prevožena'}`, klik: () => { sound.play('click', 0.5); startTrack(t.id); } },
    nacini: [
      { nacin: 'dnevni', opis: 'Vsak dan nova proga, enaka za vse.', klik: pojdi('daily') },
      { nacin: 'tedenski', opis: 'Ena proga do nedelje, šteje najboljši čas.', klik: pojdi('week') },
      { nacin: 'nivoji', ime: 'Izberi progo', opis: 'Vse proge po sklopih, medalje in ghosti.', panel: '#pProge', stanje: `🥇 ${proge.filter(q => medals[q.id] === 3).length} od ${proge.length}` },
      { nacin: 'turnir', klik: pojdi('cups'), stanje: cupSummary() },
      { nacin: 'pokal', ime: 'Sezona', opis: 'Mesečni pokal, vsak teden nove proge.', klik: pojdi('season'), stanje: seasonCard() },
      { nacin: 'prijatelji', opis: 'Dirka v živo do 10 igralcev, soba s kodo.', klik: pojdi('live') },
      { nacin: 'poseben', id: 'nakljucna', ikona: '🎲', ime: 'Naključna proga', opis: 'Vsakič nova, dolžino in težavnost izbereš.', stanje: G.optsLabel(GU.loadOpts()), klik: pojdi('random') },
      { nacin: 'skupnost', klik: pojdi('community') },
      { nacin: 'urejevalnik', klik: () => { location.href = editorUrl(); } },
    ],
  });
  m.onclick = e => {
    const c = e.target.closest('.mo-track'), a = e.target.closest('[data-act]')?.dataset.act;
    if (a) return showMenu(a);
    if (!c) return;
    if (c.classList.contains('locked')) { const s = SETS.find(q => q.n === trackById(c.dataset.id)?.set); ui.toast(`Najprej osvoji bron na ${R.UNLOCK_NEED} progah sklopa ${s?.after ?? (s?.n || 2) - 1}.`, { icon: '🔒' }); return; }
    sound.play('click', 0.5);
    showMenu('track', c.dataset.id);
  };
  fillCards();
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
    <p class="mo-kbd">${TOUCH ? 'Levi palec: nagib. Desni palec: plin in zavora. Ko stojiš, zavora pelje nazaj.' : '↑ plin · ↓ zavora, stoje nazaj · ← → nagib · R nazaj na točko · Enter znova · Esc pavza'}</p>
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
      picked = { id, nickname: row.nickname, time_ms: g.time_ms, data: g.data, equipped: row.equipped };
      document.querySelectorAll('#board tr').forEach(x => x.classList.toggle('mg-sel', x === tr));
      m.querySelectorAll('[data-g]').forEach(b => b.setAttribute('aria-pressed', 'false'));
      $('#gSel').textContent = `Izbran ghost: ${row.nickname} (${R.fmt(g.time_ms)})`;
    },
  }));
}

function settingsHtml() {
  const c = (k, n) => `<label><span>${n}</span><input type="checkbox" data-s="${k}" ${settings[k] ? 'checked' : ''}></label>`;
  return `<button class="mg-btn mg-btn--small" data-act="back">← Proge</button><div class="mg-card mo-settings" style="margin-top:12px;max-width:520px"><h2>Nastavitve</h2>
    ${c('sound', 'Zvok')}${c('music', 'Glasba med vožnjo')}${c('shake', 'Tresenje kamere')}${c('hints', 'Namigi ob vožnji')}${c('fps', 'Pokaži število sličic (FPS)')}
    <label><span>Kakovost slike</span><select class="mg-input" data-s="quality" style="width:auto">${[['auto', 'Samodejno'], ['ultra', 'Ultra'], ['high', 'Visoka'], ['medium', 'Srednja'], ['low', 'Nizka']].map(([k, n]) => `<option value="${k}" ${settings.quality === k ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
    <label><span>Gumbi na zaslonu</span><select class="mg-input" data-s="touch" style="width:auto">${[['auto', 'Samodejno'], ['on', 'Vedno'], ['off', 'Nikoli']].map(([k, n]) => `<option value="${k}" ${settings.touch === k ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
    <label><span>Nagibanje telefona namesto gumbov za nagib</span><input type="checkbox" data-s="tilt" ${settings.tilt ? 'checked' : ''}></label>
    <p class="mo-kbd">Tipkovnica: ↑ / W plin, ↓ / S zavora (ko stojiš, jo pritisni še enkrat za vzvratno), ← / A nagib nazaj, → / D nagib naprej, R nazaj na kontrolno točko (napaka), Enter ali Backspace proga od začetka, Esc / P pavza. Deluje tudi igralni plošček: desni sprožilec plin, levi zavora, leva palica nagib.</p></div>`;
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
    if (k === 'music') sound.setMusic(settings.music);
    saveSettings();
  };
}

/* ===================================================================== */
/*  Vožnja                                                               */
/* ===================================================================== */

function soundButtons() { $('#btnMute').textContent = settings.sound ? '🔊' : '🔇'; $('#btnMusic').setAttribute('aria-pressed', String(settings.music)); }

function ensureInput() {
  if (input) return;
  input = new Input({ buttons: [...document.querySelectorAll('[data-in]')], onAction: action });
  $('#btnPause').onclick = () => action('pause');
  $('#btnMute').onclick = () => { settings.sound = !settings.sound; saveSettings(); sound.set(settings.sound); soundButtons(); };
  $('#btnMusic').onclick = () => { settings.music = !settings.music; saveSettings(); sound.setMusic(settings.music); soundButtons(); };
  $('#btnR').addEventListener('pointerdown', e => { e.preventDefault(); action('reset'); });
  addEventListener('resize', () => view && play && view.resize());
  document.addEventListener('visibilitychange', () => { if (document.hidden && play?.state === 'ride' && play.mode.kind !== 'race') pause(); });
  for (const n of ['touchstart', 'touchmove']) $('#play').addEventListener(n, e => { if (!e.target.closest('.mo-overlay,.mo-btn')) e.preventDefault(); }, { passive: false });
}

/** Naloži izbranega ghosta (lokalni → strežnik). Vožnja nanj ne čaka. */
async function loadGhost(p) {
  const id = p.ghostKey;
  if (!id) return;
  let data = null, kind = settings.ghost, name = 'ghost';
  try {
    let eq = null;
    if (picked?.id === id) { data = picked.data; kind = 'picked'; name = picked.nickname; eq = picked.equipped; }
    else if (kind === 'mine') { data = S.load(uk('ghost:' + id), null) || (await hub.getGhost({ level: id, userId: hub.userId }))?.data; name = 'tvoj rekord'; eq = hub.profile?.equipped; }
    else if (kind === 'best') { const top = (await hub.getGhosts({ level: id, limit: 1 }))[0]; if (top) { data = (await hub.getGhost({ level: id, userId: top.user_id }))?.data; name = top.nickname; eq = top.equipped; } }
    if (!data || play !== p) return;
    const g = player(unpack(data), kind);
    if (eq?.games?.motorist && Object.keys(eq.games.motorist).length) g.colors = colorsOf(eq);   // ghost v barvah opreme lastnika
    p.ghost = { ...g, name }; view.setGhost(g);
  } catch (e) { console.info('Motorist: ghosta ni bilo mogoče naložiti.', e?.message || e); }
}

const startTrack = id => startRide(trackById(id), { kind: 'official' });
/** mode: { kind: 'official' | 'community' | 'custom' | 'daily', row?, key?, day?, first?, week?, back: [pogled, id] } */
async function startRide(track, mode) {
  stopPlay(true);
  $('#loader').classList.remove('mg-hidden');
  await new Promise(r => setTimeout(r, 30));
  try { planck ||= await loadPlanck(); } catch {
    sound.playMusic(null);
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
    view.setRivals(null);
    view.hideSelf(false);
    view.load(track, colorsOf(hub.profile?.equipped));
    view.setTrail(trailOf(hub.profile?.equipped));
    view.resize();
  } catch (e) {
    console.error(e);
    sound.playMusic(null);
    $('#loader').classList.add('mg-hidden'); $('#play').classList.add('mg-hidden'); document.body.style.overflow = '';
    ui.toast('Igra potrebuje WebGL. Vklopi strojno pospeševanje ali poskusi drug brskalnik.', { icon: '⚠️' });
    return;
  }
  $('#play').classList.toggle('mo-touchon', settings.touch === 'on' || (settings.touch === 'auto' && TOUCH));
  soundButtons();
  $('#hTrack').textContent = track.name;
  $('#play').classList.remove('mo-live', 'mo-tv');
  const ghostKey = (mode.kind === 'official' || mode.kind === 'cup') && track.id !== DEV_ID ? track.id : mode.kind === 'community' ? R.customSeed(mode.row.id) : null;
  $('#hCup').classList.toggle('mg-hidden', mode.kind !== 'cup');
  play = { track, mode, ghostKey, state: 'ride', raf: 0, last: 0, slow: 0, fpsT: 0, fpsN: 0, ghost: null };
  newRun();
  sound.playMusic(track); sound.duck(false);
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
  p.forks = p.track.forks?.length ? new ForkTracker(p.track) : null;
  p.state = 'ride'; p.last = 0; sound.duck(false);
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
  if (play.mode.kind === 'race') {
    if (a === 'pause') { if ($('#overlay').classList.contains('mg-hidden')) LIVE.pause(play); else $('#overlay').classList.add('mg-hidden'); return; }
    if (a === 'restart') { ui.toast('V dirki proge ni mogoče začeti znova. R te vrne na kontrolno točko (napaka).', { icon: '🏁' }); return; }
  }
  if (a === 'pause') { play.state === 'pause' ? resume() : pause(); return; }
  if (play.state === 'pause') return false;
  if (a === 'restart') {
    if (play.mode.kind === 'cup') { ui.toast('V turnirju proge ni mogoče začeti znova. R te vrne na kontrolno točko (napaka).', { icon: '🏆' }); return; }
    if (firstTry()) { ui.toast('Šteje prvi poskus. R te vrne na kontrolno točko.', { icon: '☀️' }); return; }
    input.clear(); newRun();
  }
  if (a === 'reset' && !play.waiting && !play.run.finished) { reset(play.run); drain(); }
}

/** Dnevni poskus, ki šteje, že teče. */
const firstTry = () => play?.mode.kind === 'daily' && play.mode.first && !play.waiting && !play.run.finished;
const goBack = p => (p.mode.back ? showMenu(...p.mode.back) : showMenu('track', p.track.id));

function pause() {
  play.state = 'pause'; sound.quiet(); sound.duck(true); input.clear();
  const o = $('#overlay');
  if (play.mode.kind === 'cup') {
    o.innerHTML = `<div class="mg-card"><h2 style="margin:0">Pavza</h2><p class="mg-muted" style="margin:0">${cup.c.icon} ${esc(cup.c.name)} · proga ${cup.run.idx + 1}/${cup.run.ids.length}: ${esc(play.track.name)}</p>
      <button class="mg-btn mg-btn--green mg-btn--block" data-o="go">Nadaljuj</button><button class="mg-btn mg-btn--block" data-o="quit">Končaj turnir</button>
      <p class="mg-muted" style="margin:0">Proge v turnirju ni mogoče začeti znova. Če odideš, je turnir končan.</p><p class="mo-kbd">↑ plin · ↓ zavora, stoje nazaj · ← → nagib · R nazaj na točko (napaka)</p></div>`;
    o.classList.remove('mg-hidden');
    o.querySelector('[data-o="go"]').focus();
    o.onclick = async e => { const k = e.target.closest('[data-o]')?.dataset.o; if (k === 'go') resume(); if (k === 'quit' && await cupQuit()) cupEnd('left'); };
    return;
  }
  o.innerHTML = `<div class="mg-card"><h2 style="margin:0">Pavza</h2><p class="mg-muted" style="margin:0">${esc(play.track.name)}</p>
    <button class="mg-btn mg-btn--green mg-btn--block" data-o="go">Nadaljuj</button>${firstTry() ? '<p class="mg-muted" style="margin:0">To je tvoj poskus za današnjo lestvico. Če odideš, se konča brez časa.</p>' : '<button class="mg-btn mg-btn--block" data-o="again">Od začetka</button>'}<button class="mg-btn mg-btn--block" data-o="menu">${firstTry() ? 'Končaj poskus' : '← Meni'}</button>
    <p class="mo-kbd">↑ plin · ↓ zavora, stoje nazaj · ← → nagib · R nazaj na točko (napaka)</p></div>`;
  o.classList.remove('mg-hidden');
  o.querySelector('[data-o="go"]').focus();
  o.onclick = e => { const k = e.target.closest('[data-o]')?.dataset.o; if (k === 'go') resume(); if (k === 'again') newRun(); if (k === 'menu') goBack(play); };
}
function resume() { play.state = 'ride'; sound.duck(false); play.last = 0; $('#overlay').classList.add('mg-hidden'); input.clear(); }

/** music: naslednja vožnja sledi takoj, glasba naj teče naprej. */
function stopPlay(music = false) {
  if (play) cancelAnimationFrame(play.raf);
  play = null;
  if (input) { input.on = false; input.clear(); }
  sound.quiet();
  if (music !== true) sound.playMusic(null);
  view?.setGhost(null);
  view?.setRivals(null);
  view?.hideSelf(false);
  $('#play').classList.remove('mo-live', 'mo-tv');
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
  if (!settings.hints || p.mode.kind === 'race' || p.track.id !== TRACKS[0].id || best[p.track.id]) { el.classList.add('mg-hidden'); return; }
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
  const L = p.mode.kind === 'race' ? LIVE.frame(p, dt) : null;
  if (p.state === 'ride') {
    const inp = L?.block ? { throttle: 0, brake: 0, lean: 0 } : input.read();
    p.inp = inp;
    if (L) { if (p.waiting && L.go) { p.waiting = false; p.acc = 0; } }
    else if (p.waiting && (p.botCodes || inp.throttle || inp.brake || inp.lean)) { p.waiting = false; if (firstTry() && counts()) saveDaily(p.mode.day, 0); if (!p.botCodes && (inp.throttle || inp.lean)) msg('Gremo!', 600); }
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
  if (p.state === 'ride') sound.engine(m.rpm, (p.inp.throttle || run.rev) && !run.crashed, m.scrape); else sound.engine(0, 0, 0);
  view.render(run, run.finished || p.waiting ? 0 : p.acc, dt, { ghostT: p.run.finished ? run.finishTime : run.t, riding: p.state === 'ride' && !p.waiting, rivalT: L ? L.rivalT : null, focus: L?.focus || null });
  hud();
  hint();
  debug?.update(run);
  quality(dt);
}

function tick(inp) {
  const p = play, run = p.run;
  if (run.finished) return;
  const c = p.botCodes ? (p.botCodes[run.steps] ?? packInput({ throttle: 1, brake: 0, lean: 0 })) : packInput(withReverse(run, inp));
  if (RECORD) p.codes.push(c);
  p.rec.sample(run);
  step(run, unpackInput(c));
  if (p.mode.kind === 'race') LIVE.tick(p);
  if (p.forks && !run.crashed) { const q = run.W.bike.chassis.getPosition(); for (const e of p.forks.update(q.x, q.y)) routeMsg(e); }
}

/** Napis ob izbiri poti razcepa (v vrstici za razliko do ghosta). */
function routeMsg(e) {
  const p = play, r = p.track.forks[e.fork].routes[e.route], el = $('#hSplit');
  el.textContent = (e.first ? '' : 'Zdaj ') + routeLabel(r); el.className = 'mo-split info';
  p.splitT = p.run.t + 3;
}

function drain() {
  const p = play, run = p.run;
  for (const e of run.events) {
    if (p.state === 'done' && p.mode.kind === 'cup' && cup?.over) break;
    const medal = e.type === 'finish' ? R.medalFor(p.track, run.finishTime * 1000, run.faults) : null;
    view.event(e, run); sound.event(e, medal);
    if (e.type === 'crash' && !e.quiet) { p.falls++; msg(e.why === 'prepad' ? 'V prepad! +5 s' : 'Padec! +5 s'); if (p.falls >= 10 && counts()) unlock('ragdoll'); }
    if (e.type === 'crash' && e.quiet) msg('Nazaj na točko · +5 s');
    if (p.mode.kind === 'race') LIVE.event(p, e);
    if (e.type === 'crash' && p.mode.kind === 'cup' && C.overByFaults(cup.c, cup.run, run.faults)) { cupLost(p); break; }
    if (e.type === 'checkpoint') split(e.i);
    if (e.type === 'salto') { msg('Salto!'); if (counts()) unlock('salto'); }
    if (e.type === 'finish') { if (p.mode.kind === 'race') LIVE.finished(p); else finish(); }
  }
  run.events.length = 0;
  if (run.bestWheelie >= 5 && counts()) unlock('wheelie');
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
  if (p.mode.kind === 'cup' && cup) {
    const cur = !run.finished && cup.run.ids[cup.run.idx] === p.track.id;   // po cilju je proga že v rezultatih
    const left = C.faultsLeft(cup.c, cup.run, cur ? run.faults : 0), sum = C.totalOf(cup.run) + (cur ? R.scoreOf(t * 1000, run.faults) : 0);
    $('#hCup').textContent = `${cup.c.icon} ${cur ? cup.run.idx + 1 : cup.run.idx}/${cup.run.ids.length} · Σ ${R.fmt(sum)}${left === Infinity ? '' : ` · še ${Math.max(0, left)} ${util.pluralWord(Math.max(0, left), 'napaka', 'napaki', 'napake', 'napak')}`}`;
    $('#hCup').title = `${cup.c.name}: skupni rezultat in preostale napake`;
  }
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
  if (play.mode.kind === 'cup') return finishCupTrack(play);
  const p = play, run = p.run, id = p.mode.kind === 'official' ? p.track.id : p.ghostKey || (p.mode.kind === 'custom' ? 'own:' + ED.trackHash(p.track) : 'daily:' + p.mode.day);
  p.state = 'done';
  input.clear();
  const ms = Math.round(run.finishTime * 1000), score = R.scoreOf(ms, run.faults), medal = R.medalFor(p.track, ms, run.faults), rank = R.medalRank(medal);
  const prev = best[id], record = counts() && p.mode.kind !== 'daily' && (!prev || score < prev), oldRank = medals[id] || 0;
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
    if (p.track.set === 4 && medal === 'gold') unlock('ekstrem');
    if (p.track.theme === 'tovarna' && medal === 'gold') unlock('tovarna');
    if (setIds(1).every(i => medals[i] === 3)) unlock('zlati-sklop');
    if (p.forks) routesDone(p, medal);
    const s5 = setIds(5);
    if (s5.length && s5.every(i => medals[i] === 3)) unlock('zlati-razcepi');
    if (p.mode.week) hub.submitScore(score, { seed: DY.weekSeed(p.mode.week), meta: { track: id } });
    seasonSubmit({ track: id, week: p.mode.week }, score, { faults: run.faults, time: ms, track: id });
    const opened = [...unlocked()].find(n => !before.has(n));
    if (opened) ui.toast(`Odklenjen je sklop ${opened}!`, { icon: '🔓' });
  }
  else if (counts()) xp = await finishOther(p, { id, ms, score, medal, rank, record });
  await new Promise(r => setTimeout(r, 1500));
  if (play !== p || p.state !== 'done') return;
  sound.quiet();
  showResult(p, { ms, score, medal, record, prev, xp });
}

/** Prevožene poti razcepov (napredek online) in dosežki razcepov. Šteje le pot, na kateri je motor ostal. */
function routesDone(p, medal) {
  const T = p.track, st = p.forks.state();
  const mine = st.flatMap((s, k) => (s.clean ? [routeKey(T.id, k, T.forks[k].routes[s.first].id)] : []));
  const done = new Set(S.load(uk('routes'), []));
  if (mine.some(k => !done.has(k))) { mine.forEach(k => done.add(k)); S.save(uk('routes'), [...done]); }
  if (allRoutesDone(T, done)) unlock('vsaka-pot');
  const s5 = TRACKS.filter(t => t.set === 5 && t.forks?.length);
  if (s5.length && s5.every(t => allRoutesDone(t, done))) unlock('raziskovalec');
  if (medal === 'gold' && st.some((s, k) => s.clean && T.forks[k].routes[s.first].id === 'C')) unlock('bliznjica');
  if (T.set === 5 && !p.run.faults && st.every(s => s.clean && s.first === 0)) unlock('zgornja-pot');
}
/** Primerjava poti na koncu: »Razcep 1: tvoja pot B · bot po A 38,2 s · po B 41,0 s«. */
function routesHtml(p) {
  if (!p.forks) return '';
  const sec = ms => (ms / 1000).toFixed(1).replace('.', ',') + ' s', st = p.forks.state(), many = st.length > 1;
  return `<div class="mo-routes">${p.track.forks.map((f, k) => {
    const s = st[k], r = f.routes[s.cur];
    const you = r ? `${many ? 'tvoja pot' : 'Tvoj čas po poti'} ${r.id}${r.name ? ` (${esc(r.name)})` : ''}${s.clean ? '' : ` · začel po ${f.routes[s.first].id}`}` : 'Pot ni zaznana';
    const bot = f.routes.some(q => q.dev) ? ` · bot ${f.routes.map(q => `po ${q.id} ${sec(q.dev)}`).join(' · ')}` : '';
    return `<div>${many ? `Razcep ${k + 1}: ` : ''}${you}${bot}</div>`;
  }).join('')}</div>`;
}

/** Cilj proge skupnosti, lastne ali dnevne proge. @returns XP */
async function finishOther(p, { id, ms, score, medal, rank, record }) {
  const { mode, run } = p, meta = { faults: run.faults, time: ms, medal, phys: PHYS_VERSION };
  if (mode.kind === 'daily') {
    const first = mode.first;
    p.counted = first;
    mode.first = false;
    if (first) {
      saveDaily(mode.day, score);
      hub.submitScore(score, { seed: DY.dailySeedOf(mode.day), meta });
      if (DY.dailyStreak(dailyDays(), mode.day) >= 7) unlock('dnevni-niz');
    }
    hub.reportGame({ won: rank >= 1, players: 1, score, daily: first });
    return giveXp('dnevna', medal);
  }
  if (record) { best = { ...S.load(uk('best'), {}), [id]: score }; S.save(uk('best'), best); }
  if (mode.random) randomDone(p);
  if (mode.kind === 'custom') return 0;         // lastna (tudi naključna) proga: brez lestvice, kovancev in XP
  const mine = mode.row.user_id === hub.userId;
  if (record) {
    p.rec.sample({ ...run, t: run.t + 1 });
    const data = p.rec.data();
    if (data.length <= MAX_DATA) { S.save(uk('ghost:' + id), data); hub.saveGhost({ level: id, timeMs: score, data })?.catch?.(() => {}); }
  }
  hub.submitScore(score, { seed: R.customSeed(mode.row.id), meta });
  if (mode.week) { hub.submitScore(score, { seed: DY.weekSeed(mode.week), meta: { track: id } }); seasonSubmit({ week: mode.week }, score, { faults: run.faults, time: ms, track: id }); }
  hub.reportGame({ won: rank >= 1, players: 1, score, daily: false });
  if (mine) return 0;
  hub.levelPlayed(mode.row.id);
  hub.reportEvent('motorist:skupnost', 1);
  return giveXp('skupnost', medal);              // skupna dnevna meja za vse proge skupnosti
}

async function giveXp(id, medal) {
  const day = hub.dailySeed(), key = day;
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
  const next = ids[ids.indexOf(t.id) + 1], canNext = p.mode.kind === 'official' && t.id !== DEV_ID && next && unlocked().has(trackById(next).set);
  const goal = medal === 'gold' ? '' : medal === 'silver' ? `Za zlato: ${R.fmt(t.medals.gold)} brez napake` : medal === 'bronze' ? `Za srebro: ${R.fmt(t.medals.silver)} in največ 2 napaki` : `Za bron: ${R.fmt(t.medals.bronze)}`;
  const o = $('#overlay');
  o.innerHTML = `<div class="mg-card mg-center"><div style="font-size:52px;line-height:1">${R.MEDAL_ICON[medal]}</div>
    <h2 style="margin:0">${esc(t.name)}</h2><p style="margin:0;font-size:19px"><b>Padci: ${f} · Čas ${R.fmt(ms)} · ${R.MEDAL_NAME[medal]}</b></p>
    <div style="font-size:15px" class="mg-muted">Rezultat</div><div class="mo-clock" style="align-self:center">${R.fmt(score)}</div>
    ${record ? `<div style="color:var(--mg-green)"><b>${prev ? `Nov rekord! (${R.fmtDiff(score - prev)} s)` : 'Prvi čas na tej progi!'}</b></div>` : prev ? `<div class="mg-muted">Rekord ${R.fmt(prev)} (${R.fmtDiff(score - prev)} s)</div>` : ''}
    ${routesHtml(p)}${goal ? `<div class="mg-muted">${goal}</div>` : ''}${xp ? `<div>+${xp} XP</div>` : ''}${p.mode.kind === 'daily' ? `<div class="mg-muted">${p.counted ? 'Čas šteje za današnjo lestvico.' : 'Trening: za lestvico šteje le prvi poskus.'}</div>` : p.mode.kind === 'custom' ? `<div class="mg-muted">${p.mode.random ? 'Naključna proga' : 'Lastna proga'}: brez lestvice.</div>` : ''}${counts() ? '' : '<div class="mg-muted">Razvojna vožnja: rezultat se ne shrani.</div>'}
    <button class="mg-btn mg-btn--green mg-btn--block" data-o="again">Še enkrat</button>${canNext ? '<button class="mg-btn mg-btn--block" data-o="next">Naslednja proga →</button>' : ''}${p.mode.random ? '<button class="mg-btn mg-btn--block" data-o="rnd">🎲 Še ena</button><div class="mo-row"><button class="mg-btn" style="flex:1" data-o="edit">✏️ Uredi</button><button class="mg-btn" style="flex:1" data-o="share">🔗 Deli</button></div>' : ''}<button class="mg-btn mg-btn--block" data-o="menu">${p.mode.random ? '🎲 Nastavitve' : p.mode.kind === 'custom' ? 'O progi' : 'Lestvica'}</button><button class="mg-btn mg-btn--block" data-o="main">← Proge</button></div>`;
  o.classList.remove('mg-hidden');
  o.querySelector('[data-o]').focus();
  o.onclick = e => {
    const k = e.target.closest('[data-o]')?.dataset.o;
    if (k === 'again') { newRun(); loadGhost(p); }
    if (k === 'next') startTrack(next);
    if (k === 'menu') goBack(p);
    if (k === 'main') showMenu();
    if (k === 'rnd') newRandom({ ...p.mode.random.opts, seed: '' });
    if (k === 'edit') editRandom(p.track, p.run.finished ? ms : 0);
    if (k === 'share') GU.shareLink(p.mode.random.opts, p.mode.random.dev, BASE);
  };
}

/** ?record=1: posnetek vnosov za tools/motorist-tracks.mjs (polje »route«). */
function exportRoute(p) {
  const out = JSON.stringify({ id: p.track.id, phys: PHYS_VERSION, dev: Math.round(p.run.finishTime * 1000), faults: p.run.faults, route: encodeRoute(p.codes) });
  console.info('[motorist] route', out);
  try { navigator.clipboard?.writeText(out).catch(() => {}); } catch { /* ni dovoljenja */ }
  ui.toast('Posnetek vnosov je v odložišču in v konzoli.', { icon: '⏺️' });
}

/* ===================================================================== */
/*  Dnevna proga, proga tedna, proge skupnosti                           */
/* ===================================================================== */

const today = () => hub.dailySeed();
const dailyDays = () => S.load(uk('daily'), {});
function saveDaily(day, v) { const d = dailyDays(); if (d[day] > 0) return; S.save(uk('daily'), DY.trimDays({ ...d, [day]: v })); }
const dailyNow = () => DY.dailyTrack(today(), POOL, TRACKS.filter(t => t.set >= 1 && t.set <= 2));
const thisWeek = () => DY.weekOf(today());

/** Proga tedna: { week, T, row | null }. Ob napaki strežnika vrže (da se lestvice ne pomešajo). */
async function getWeekly() {
  const week = thisWeek();
  if (weekly?.week === week) return weekly;
  const id = await hub.weeklyLevel(), row = id ? await hub.getLevel(id) : null;
  let T = null;
  if (row) { try { T = commTrack(row); } catch (e) { console.warn('Motorist: proga tedna ni veljavna.', e.message); } }
  return (weekly = T ? { week, T, row } : { week, T: DY.weeklyOfficial(week, TRACKS), row: null });
}
/** Vrstica proge skupnosti → preverjena proga z medaljami. Vrže, če proga ni veljavna. */
function commTrack(row) {
  const T = ED.sanitizeTrack(row.data);
  return { ...T, name: row.name, set: 0, dev: row.dev_ms, medals: R.medalsFromDev(row.dev_ms) };
}

async function fillCards() {
  const d = dailyDays()[today()], m = meni;           // ob vrnitvi v meni nastane nov; star se ne dotika ničesar vidnega
  const me = d > 0 ? 'tvoj čas ' + R.fmt(d) : d === 0 ? 'poskus je porabljen' : 'prvi poskus šteje', nov = d == null;
  m.stanje('dnevni', me, nov);
  hub.getLeaderboard({ seed: DY.dailySeedOf(today()), limit: 1 }).then(r => { if (r[0]) m.stanje('dnevni', `${me} · najboljši ${r[0].nickname} ${R.fmt(r[0].score)}`, nov); }).catch(() => {});
  try { const k = await getWeekly(), b = await hub.getMyBest({ seed: DY.weekSeed(k.week) }); m.stanje('tedenski', k.T.name + (b ? ' · tvoj čas ' + R.fmt(b) : ''), !b); } catch { m.stanje('tedenski', 'trenutno ni na voljo'); }
}
/** Dosežki, ki jih vidimo šele kasneje: priljubljena proga in zmaga na progi prejšnjega tedna. */
async function lateAch() {
  if (!hub.profile) return;
  try { if (!myAch.has('priljubljena') && (await hub.listLevels({ userId: hub.userId })).some(r => r.plays >= 5)) unlock('priljubljena'); } catch { /* brez povezave */ }
  try {
    if (myAch.has('tedenski')) return;
    const last = DY.weekOf(new Date(Date.parse(today() + 'T12:00:00Z') - 7 * 864e5).toISOString().slice(0, 10));
    const top = await hub.getLeaderboard({ seed: DY.weekSeed(last), limit: 2 });
    if (top.length > 1 && top[0].user_id === hub.userId) unlock('tedenski');
  } catch { /* brez povezave */ }
}

const medalRow = T => `<div class="mo-medals"><div>🥇<b>${R.fmt(T.medals.gold)}</b><small>brez napake</small></div><div>🥈<b>${R.fmt(T.medals.silver)}</b><small>največ 2 napaki</small></div><div>🥉<b>${R.fmt(T.medals.bronze)}</b><small>samo čas</small></div></div>`;
const backBtn = (n = '← Proge', to = 'main') => `<button class="mg-btn mg-btn--small" data-act="${to}">${n}</button>`;
const board = (title, seed) => { const el = $('#board'); if (el) boards.push(ui.leaderboard(el, { title, format: R.fmt, order: 'asc', tabs: [{ label: title, seed }] })); };
const info = (T, sub) => { const lk = lookOf(T); return `<div><span class="mg-muted">${lk.icon} ${esc(lk.name)} · ${ED.trackLen(T)} m</span><h2 style="margin:2px 0">${esc(T.name)}</h2><p class="mg-muted" style="margin:0">${esc(sub)}</p></div>`; };
const RIDE = '<button class="mg-btn mg-btn--green mg-btn--big mg-btn--block" data-act="ride">Vozi!</button>';
let commTab = 'new', commDiff = 0;

const VIEWS = {
  daily(m) {
    const day = today(), T = dailyNow(), d = dailyDays()[day], first = d === undefined, streak = DY.dailyStreak(dailyDays(), day);
    m.innerHTML = `${backBtn()}<div class="mo-detail" style="margin-top:12px"><div class="mg-card">${info({ ...T, name: 'Dnevni izziv' }, 'Ista proga za vse. Šteje prvi poskus, nato lahko treniraš.')}${medalRow(T)}
      <div>${d > 0 ? `Tvoj prvi poskus: <b>${R.fmt(d)}</b>` : first ? 'Danes še nisi vozil.' : 'Današnji poskus je končan brez časa.'}</div>${streak ? `<div>🔥 Niz: ${streak} ${util.pluralWord(streak, 'dan', 'dneva', 'dnevi', 'dni')}</div>` : ''}
      <button class="mg-btn mg-btn--green mg-btn--big mg-btn--block" data-act="ride">${first ? 'Vozi (šteje)!' : 'Trening'}</button></div><div class="mg-card" id="board"></div></div>`;
    m.onclick = e => { const a = e.target.closest('[data-act]')?.dataset.act; if (a === 'main') showMenu(); if (a === 'ride') startRide(T, { kind: 'daily', day, first: dailyDays()[day] === undefined, back: ['daily'] }); };
    board('Lestvica dneva', DY.dailySeedOf(day));
  },
  async week(m) {
    m.innerHTML = backBtn() + '<div class="mg-empty"><span class="mg-spin"></span></div>';
    m.onclick = e => { if (e.target.closest('[data-act="main"]')) showMenu(); };
    const tag = m.firstElementChild;
    let k;
    try { k = await getWeekly(); } catch (e) { console.warn(e); if (tag.isConnected) m.querySelector('.mg-empty').textContent = 'Proge tedna trenutno ni mogoče naložiti. Preveri povezavo.'; return; }
    if (!tag.isConnected) return;
    m.innerHTML = `${backBtn()}<div class="mo-detail" style="margin-top:12px"><div class="mg-card"><span class="mg-badge">📅 Proga tedna ${esc(k.week)}</span>${info(k.T, k.row ? '' : 'Uradna proga')}${k.row ? `<div>Avtor: ${ui.who(k.row)}</div>` : ''}${medalRow(k.T)}${RIDE}</div><div class="mg-card" id="board"></div></div>`;
    m.onclick = e => { const a = e.target.closest('[data-act]')?.dataset.act; if (a === 'main') showMenu(); if (a === 'ride') startRide(k.T, k.row ? { kind: 'community', row: k.row, week: k.week, back: ['week'] } : { kind: 'official', week: k.week, back: ['week'] }); };
    board('Lestvica tedna', DY.weekSeed(k.week));
  },
  async community(m) {
    const seg = (list, cur, at) => `<div class="mo-seg">${list.map(([k, n]) => `<button data-${at}="${k}" aria-pressed="${k === cur}">${n}</button>`).join('')}</div>`;
    m.innerHTML = `<div class="mo-row">${backBtn()}<a class="mg-btn mg-btn--small" href="${editorUrl()}">✏️ Urejevalnik</a></div><h2>🌍 Proge skupnosti</h2>
      ${seg([['new', 'Najnovejše'], ['popular', 'Najbolj igrane'], ['likes', 'Všečne'], ['mine', 'Moje objave'], ['drafts', 'Moji osnutki']], commTab, 'tab')}
      ${commTab === 'drafts' ? '' : `<div style="margin-top:8px">${seg([[0, 'Vse'], [1, 'Lahke'], [2, 'Srednje'], [3, 'Težke']], commDiff, 'diff')}</div>`}
      <div class="mo-tracks" id="list" style="margin-top:12px"><div class="mg-empty"><span class="mg-spin"></span></div></div>`;
    m.onclick = e => {
      const q = e.target.closest('[data-act],[data-tab],[data-diff],[data-row],[data-own]')?.dataset;
      if (!q) return;
      if (q.act === 'main') showMenu();
      if (q.tab) { commTab = q.tab; showMenu('community'); }
      if (q.diff !== undefined) { commDiff = +q.diff; showMenu('community'); }
      if (q.row) showMenu('comm', q.row);
      if (q.own) showMenu('own', q.own);
    };
    const el = $('#list'), empty = t => { el.innerHTML = `<p class="mg-empty" style="grid-column:1/-1">${t}</p>`; };
    const card = (at, id, theme, top, name, sub, foot) => { const lk = lookOf({ theme }); return `<button class="mo-track" data-${at}="${id}" style="--c:${lk.edge}"><span class="mo-track__n">${lk.icon} ${top}</span><b>${esc(name)}</b><span>${sub}</span><span class="mo-track__t">${foot}</span></button>`; };
    if (commTab === 'drafts') {
      const l = D.listDrafts();
      if (!l.length) return empty('Še nimaš osnutkov. Odpri urejevalnik in nariši progo.');
      el.innerHTML = l.map(d => card('own', esc(d.key), d.T.theme, ED.trackLen(d.T) + ' m', d.T.name || 'Brez imena', '', D.isVerified(d) ? '✔ prevožena ' + R.fmt(d.verified.time) : 'še ni prevožena')).join('');
      return;
    }
    let rows;
    try { rows = await hub.listLevels({ sort: commTab === 'mine' ? 'new' : commTab, limit: 100, userId: commTab === 'mine' ? hub.userId : null, extra: ['theme', 'likes'] }); } catch (e) { console.warn(e); if (el.isConnected) empty('Prog ni bilo mogoče naložiti. Preveri povezavo.'); return; }
    if (!el.isConnected) return;
    rows = rows.filter(r => !commDiff || ED.difficulty(r.width, r.dev_ms) === commDiff);
    if (!rows.length) return empty(commDiff ? 'Ni prog te težavnosti.' : commTab === 'mine' ? 'Nisi še objavil nobene proge.' : 'Še ni objavljenih prog. Bodi prvi!');
    el.innerHTML = rows.map(r => { const b = best[R.customSeed(r.id)]; return card('row', r.id, r.theme, `${r.width} m · ${ED.DIFF_NAME[ED.difficulty(r.width, r.dev_ms)]}`, r.name, ui.who(r, 'sm', { link: false }), `▶ ${r.plays} · 💛 ${r.likes || 0}${b ? ' · moj ' + R.fmt(b) : ''}`); }).join('');
  },
  async comm(m, id) {
    m.innerHTML = backBtn('← Proge skupnosti', 'list') + '<div class="mg-empty"><span class="mg-spin"></span></div>';
    const tag = m.firstElementChild, fail = t => { if (tag.isConnected) m.querySelector('.mg-empty').textContent = t; };
    m.onclick = e => { if (e.target.closest('[data-act="list"]')) showMenu('community'); };
    let row, T, likes = [];
    try { row = await hub.getLevel(id); if (!row) return fail('Te proge ni več.'); T = commTrack(row); likes = await hub.myLikes(); } catch (e) { console.warn(e); return fail(e.message || 'Proge ni bilo mogoče naložiti.'); }
    if (!tag.isConnected) return;
    const mine = row.user_id === hub.userId, key = R.customSeed(id);
    let liked = likes.includes(id);
    if (picked?.id !== key) picked = null;
    m.innerHTML = `${backBtn('← Proge skupnosti', 'list')}<div class="mo-detail" style="margin-top:12px"><div class="mg-card">${info(T, T.desc)}<div>Avtor: ${ui.who(row)} · ▶ ${row.plays} · čas avtorja ${R.fmt(row.dev_ms)}</div>${medalRow(T)}
      <div>Tvoj rekord: <b>${best[key] ? R.fmt(best[key]) : '—'}</b></div><div class="mg-muted">👻 Ghost</div><div class="mo-seg">${[['none', 'Brez'], ['mine', 'Moj'], ['best', 'Najboljši']].map(([k, n]) => `<button data-g="${k}" aria-pressed="${settings.ghost === k}">${n}</button>`).join('')}</div>${RIDE}
      <div class="mo-row">${mine ? '<button class="mg-btn mg-btn--small mg-btn--danger" data-act="rm">Umakni objavo</button>' : `<button class="mg-btn mg-btn--small" data-act="like" aria-pressed="${liked}">${liked ? '💛 Všeč mi je' : '🤍 Všečkaj'}</button>`}</div></div><div class="mg-card" id="board"></div></div>`;
    m.onclick = async e => {
      const b = e.target.closest('[data-act],[data-g]'), a = b?.dataset.act;
      if (b?.dataset.g) { settings.ghost = b.dataset.g; saveSettings(); m.querySelectorAll('[data-g]').forEach(q => q.setAttribute('aria-pressed', q === b)); }
      if (a === 'list') showMenu('community');
      if (a === 'ride') startRide(T, { kind: 'community', row, back: ['comm', id] });
      if (a === 'like') { const n = await hub.likeLevel(id, !liked); if (n == null) return ui.toast('Všečka ni bilo mogoče shraniti.', { icon: '⚠️' }); liked = !liked; b.textContent = liked ? '💛 Všeč mi je' : '🤍 Všečkaj'; b.setAttribute('aria-pressed', liked); }
      if (a === 'rm' && await ui.confirm('Umaknem objavo? Njena lestvica ne bo več dosegljiva.', { danger: true, yes: 'Umakni' })) {
        try { if (!await hub.deleteLevel(id)) throw new Error('Proge tekočega tedna ni mogoče umakniti do ponedeljka.'); ui.toast('Objava je umaknjena.', { icon: '🗑️' }); showMenu('community'); } catch (er) { ui.toast(er.message, { icon: '⚠️' }); }
      }
    };
    board('Lestvica proge', key);
  },
  own(m, key) { const d = D.getDraft(key); if (!d) return showMenu('community'); ownView(m, { ...d.T }, key); },
};
let shared = null;
VIEWS.shared = m => ownView(m, shared, null);

/** Lastna ali s povezavo deljena proga. */
function ownView(m, T, key) {
  const errs = ED.check(T), b = best['own:' + ED.trackHash(T)];
  const dev = key ? D.getDraft(key)?.verified : null, medals = T.medals || R.medalsFromDev(dev?.time || ED.trackLen(T) / 6 * 1000);
  const R0 = { ...T, set: 0, medals };
  m.innerHTML = `${backBtn(key ? '← Moji osnutki' : '← Proge', key ? 'list' : 'main')}<div class="mo-detail" style="margin-top:12px"><div class="mg-card">${info(T, T.desc || '')}<div>Tvoj rekord: <b>${b ? R.fmt(b) : '—'}</b></div>
    ${errs.length ? `<p>⚠️ ${esc(errs[0])}</p>` : RIDE}${key ? `<a class="mg-btn mg-btn--block" href="${editorUrl(encodeURIComponent(key))}">✏️ Uredi</a>` : '<button class="mg-btn mg-btn--block" data-act="keep">💾 Shrani med moje osnutke</button>'}</div></div>`;
  m.onclick = e => {
    const a = e.target.closest('[data-act]')?.dataset.act;
    if (a === 'list') { commTab = 'drafts'; showMenu('community'); }
    if (a === 'main') showMenu();
    if (a === 'ride') startRide(R0, { kind: 'custom', back: key ? ['own', key] : ['shared'] });
    if (a === 'keep') { const k = D.newKey(); if (D.saveDraft({ key: k, T })) { ui.toast('Shranjeno med osnutke.', { icon: '💾' }); showMenu('own', k); } else ui.toast('Imaš preveč osnutkov. Najprej katerega izbriši.', { icon: '⚠️' }); }
  };
}
async function openShared(data) {
  try { const u = new URL(location.href); u.searchParams.delete('custom'); history.replaceState(null, '', u.pathname + u.search); } catch { /* ni pomembno */ }
  try { shared = await decodeTrack(data); showMenu('shared'); } catch (e) { showMenu(); ui.modal({ title: 'Proge ni mogoče odpreti', html: `<p>${esc(e.message)}</p>` }); }
}

/* ===================================================================== */
/*  Naključne proge: generate.js (proga), gen-verify.js (bot), genui.js  */
/* ===================================================================== */

const BASE = new URL('./', import.meta.url);
/** Zadnja naključna proga: lokalno le nastavitve s semenom in čas bota; proga se iz njih spet zgradi. */
function lastRandom() {
  const v = S.load('motorist:gen:last', null);
  if (!v || v.gv !== G.GEN_VERSION || !(v.dev > 0) || !v.opts?.seed) return null;
  try { const T = G.generateTrack(v.opts).T; return ED.check(T).length ? null : { T: { ...T, dev: v.dev, medals: R.medalsFromDev(v.dev) }, opts: G.normOpts(v.opts), dev: v.dev }; } catch { return null; }
}
/** r: { T, opts (s semenom), dev } */
function rideRandom(r, back = ['random']) {
  S.save('motorist:gen:last', { gv: G.GEN_VERSION, opts: r.opts, dev: r.dev });
  startRide({ ...r.T, set: 0, dev: r.dev, medals: R.medalsFromDev(r.dev) }, { kind: 'custom', random: { opts: r.opts, dev: r.dev }, back });
}
async function newRandom(opts) {
  const r = await GU.generateWithUi(opts);
  if (r) rideRandom(r);
}
/** Nov osnutek v urejevalniku. time: igralčev čas od starta do cilja (potem lahko objavi). */
function editRandom(T, time) { const k = GU.saveAsDraft(T, time); if (k) location.href = editorUrl(encodeURIComponent(k)); }
/** Cilj naključne proge: dosežka Kockar (10 različnih) in Nemogoče (težavnost 5). */
function randomDone(p) {
  const l = [...new Set([...S.load(uk('rnd'), []), G.randomKey(p.track)])].sort().slice(-50);
  S.save(uk('rnd'), l);
  if (l.length >= 10) unlock('kockar');
  if (p.mode.random.opts.diff === 5) unlock('nemogoce');
}
const randomCard = (r, b, extra = '') => `<div class="mg-card">${extra}${info(r.T, r.T.desc)}${medalRow(r.T)}<div>Tvoj rekord: <b>${b ? R.fmt(b) : '—'}</b> · čas bota ${R.fmt(r.dev)}</div>${RIDE}
  <div class="mo-row"><button class="mg-btn" style="flex:1" data-act="edit">✏️ Uredi</button><button class="mg-btn" style="flex:1" data-act="share">🔗 Deli</button></div></div>`;
const randomClick = (r, m, more = {}) => e => {
  const a = e.target.closest('[data-act]')?.dataset.act;
  if (a === 'main') showMenu();
  if (a === 'ride') rideRandom(r, more.back);
  if (a === 'edit') editRandom(r.T, 0);
  if (a === 'share') GU.shareLink(r.opts, r.dev, BASE);
  more[a]?.();
};

VIEWS.random = m => {
  const o = GU.loadOpts(), last = lastRandom();
  m.innerHTML = `${backBtn()}<div class="mo-detail" style="margin-top:12px"><div class="mg-card">
    <div><span class="mg-muted">🎲 Vsakič nova</span><h2 style="margin:2px 0">Naključna proga</h2><p class="mg-muted" style="margin:0">Generator sestavi novo progo, bot preveri, da je prevozna. Brez lestvice, XP in medalj v karieri; tvoj rekord se shrani.</p></div>
    <button class="mg-btn mg-btn--green mg-btn--big mg-btn--block" data-act="gen">🎲 Nova proga</button>
    <div id="genForm">${GU.formHtml(o)}</div></div>
    ${last ? randomCard(last, best['own:' + ED.trackHash(last.T)], '<span class="mg-badge">Zadnja proga</span>') : ''}</div>`;
  const get = GU.bindForm($('#genForm'), o);
  m.onclick = randomClick(last, m, { back: ['random'], gen: () => newRandom(get()) });
};
let seedTrack = null;
VIEWS.seed = m => {
  const r = seedTrack;
  if (!r) return showMenu('random');
  m.innerHTML = `${backBtn()}<div class="mo-detail" style="margin-top:12px">${randomCard(r, best['own:' + ED.trackHash(r.T)], '<span class="mg-badge">🎲 Naključna proga iz povezave</span>')}
    <div class="mg-card"><p class="mg-muted" style="margin:0">Proga je nastala z generatorjem iz semena ${esc(r.opts.seed)}. Enake nastavitve, a novo seme:</p><button class="mg-btn mg-btn--block" data-act="gen">🎲 Nova s temi nastavitvami</button></div></div>`;
  m.onclick = randomClick(r, m, { back: ['seed'], gen: () => newRandom({ ...r.opts, seed: '' }) });
};
/** ?seme=…: ista proga kot pri prijatelju (ista različica generatorja). */
function openSeed() {
  try { const u = new URL(location.href); for (const k of ['seme', 'gv', 'tez', 'dol', 'tema', 'kt', 'pou', 'brez', 'bot']) u.searchParams.delete(k); history.replaceState(null, '', u.pathname + u.search); } catch { /* ni pomembno */ }
  const fail = t => { showMenu(); ui.modal({ title: 'Proge ni mogoče odpreti', html: `<p>${esc(t)}</p>` }); };
  let L;
  try { L = G.parseLink(QS); } catch (e) { return fail(e.message); }
  const g = G.generateTrack(L.opts), er = ED.check(g.T);
  if (er.length) return fail('Proga iz povezave ni veljavna: ' + er[0]);
  const dev = L.dev || Math.round(ED.trackLen(g.T) / 6 * 1000);
  seedTrack = { T: { ...g.T, dev, medals: R.medalsFromDev(dev) }, opts: g.opts, dev };
  showMenu('seed');
}

/* ===================================================================== */
/*  Turnirji (pokali): tracks/cups.json, pravila v cups.js               */
/* ===================================================================== */

const cupById = id => CUPS.cups.find(c => c.id === id);
const officialTracks = () => TRACKS.filter(t => t.id !== DEV_ID && t.set >= 1);
const cupDone = () => S.load(uk('cupdone'), {});
const cupBests = () => S.load(uk('cupbest'), {});
const cupCtx = () => ({ open: unlocked(), done: cupDone(), medals, setIds });
const cupAccess = c => C.cupAccess(c, CUPS, officialTracks(), cupCtx());
const cupIds = c => C.cupTracks(c, officialTracks(), thisWeek());
/** Shranjen turnir (Maraton), če se proge še ujemajo s pokalom. */
const cupSaved = c => { const v = C.checkSave(S.load(uk('cupsave:' + c.id), null)); return v && !v.gone && v.run.cup === c.id && v.run.ids.join() === cupIds(c).join() ? v.run : null; };
const liveKey = () => uk('cuplive');       // turnir teče (samo lokalno): osvežitev strani = odhod
const valid = () => !BOT && !devCfg;
const cupDiffSel = {};
const sleep = ms => new Promise(r => setTimeout(r, ms));
const minutes = ms => Math.max(1, Math.round(ms / 60000));
const lastOf = a => a?.[a.length - 1];

function cupSummary() {
  const open = CUPS.cups.filter(c => cupAccess(c).ok).length, done = Object.keys(cupDone()).length;
  return `${done ? `Končanih ${done} · ` : ''}odprtih ${open} od ${CUPS.cups.length}`;
}

/** Turnir, ki ga je prekinila osvežitev ali zaprtje strani: XP za končane proge, sporočilo. */
async function cupAbandoned() {
  const v = S.load(liveKey(), null);
  if (!v) return;
  S.remove(liveKey());
  const c = cupById(v.cup);
  if (!c) return;
  ui.toast(`${c.icon} ${c.name} je končan, ker si zapustil stran (proga ${Math.min(v.n, v.done + 1)} od ${v.n}).`, { icon: '🏁', duration: 5000 });
  if (!valid()) return;
  hub.reportGame({ won: false, players: 1, daily: false });
  await cupXp(c, Math.max(0, v.done - (v.xpFrom || 0)), 0);
}

function markLive() {
  S.save(liveKey(), { cup: cup.c.id, diff: cup.run.diff, n: cup.run.ids.length, done: cup.run.results.length, xpFrom: cup.xpFrom });
}

/** Začne turnir (ali nadaljuje shranjenega). */
function startCup(c, diff, saved = null) {
  const run = saved || C.newRun(c, diff, cupIds(c), thisWeek());
  if (c.save) S.save(uk('cupsave:' + c.id), { gone: true, t: Date.now() });   // shranjen se porabi ali zavrže
  cup = { c, run, xpFrom: run.idx, over: false };
  cupNext();
}
function cupNext() {
  markLive();
  startRide(trackById(cup.run.ids[cup.run.idx]), { kind: 'cup', back: ['cup', cup.c.id] });
}
const cupQuit = () => ui.confirm('Končam turnir? Nedokončan turnir ne gre na lestvico.', { title: 'Končaj turnir', danger: true, yes: 'Končaj' });

/** Cilj proge v turnirju: rekord, medalja in ghost proge (če je odklenjena), nato vmesni zaslon ali konec. */
async function finishCupTrack(p) {
  const run = p.run, id = p.track.id;
  p.state = 'done';
  input.clear();
  const ms = Math.round(run.finishTime * 1000), score = R.scoreOf(ms, run.faults), medal = R.medalFor(p.track, ms, run.faults), rank = R.medalRank(medal);
  cup.run = C.addResult(cup.run, { id, ms, faults: run.faults });
  markLive();
  const prev = best[id];
  let record = false;
  if (counts() && unlocked().has(p.track.set)) {
    const before = unlocked();
    record = !prev || score < prev;
    p.rec.sample({ ...run, t: run.t + 1 });
    if (record) {
      best = { ...S.load(uk('best'), {}), [id]: score }; S.save(uk('best'), best);
      const data = p.rec.data();
      if (data.length <= MAX_DATA) { S.save(uk('ghost:' + id), data); hub.saveGhost({ level: id, timeMs: score, data })?.catch?.(() => {}); }
    }
    if (rank > (medals[id] || 0)) { medals = { ...S.load(uk('medals'), {}), [id]: rank }; S.save(uk('medals'), medals); }
    if (!run.faults && !clean[id]) { clean = { ...clean, [id]: 1 }; S.save(uk('clean'), clean); }
    hub.submitScore(score, { seed: R.boardSeed(id), meta: { faults: run.faults, time: ms, medal, phys: PHYS_VERSION, cup: cup.c.id } });
    const tot = total(p.track.set);
    if (record && tot) hub.submitScore(tot, { seed: R.setSeed(p.track.set), meta: { set: p.track.set } });
    unlock('prva-proga');
    if (p.track.set === 2 && !run.faults) unlock('brez-padca');
    if (p.track.set === 4 && medal === 'gold') unlock('ekstrem');
    if (p.track.theme === 'tovarna' && medal === 'gold') unlock('tovarna');
    const opened = [...unlocked()].find(n => !before.has(n));
    if (opened) ui.toast(`Odklenjen je sklop ${opened}!`, { icon: '🔓' });
  }
  if (counts()) {
    hub.reportEvent('motorist:proga', 1);
    if (!run.faults) hub.reportEvent('motorist:brez-padca', 1);
    if (medal === 'gold') hub.reportEvent('motorist:zlato', 1);
  }
  const last = C.finished(cup.run);
  msg(last ? 'Cilj turnirja!' : 'Cilj!', 1400);
  await sleep(1300);
  if (play !== p) return;
  sound.quiet();
  if (last) cupEnd('done');
  else cupBetween(p, { ms, score, medal, record, prev });
}

/** Napak je preveč: turnir je izgubljen. */
async function cupLost(p) {
  p.state = 'done';
  input.clear();
  msg('Zmanjkalo je napak!', 1600);
  cup.over = true;
  await sleep(1400);
  if (play !== p) return;
  sound.quiet();
  cupEnd('lost');
}

/** Vmesni zaslon med progami. */
function cupBetween(p, { ms, score, medal, record, prev }) {
  const { c, run } = cup, n = run.ids.length, tot = C.totalOf(run), next = trackById(run.ids[run.idx]), lk = lookOf(next);
  const mine = cupBests()[C.bestKey(c, run.diff, run.week)], ref = mine?.[run.idx - 1];
  const left = C.faultsLeft(c, run);
  const o = $('#overlay');
  o.innerHTML = `<div class="mg-card mg-center"><span class="mg-badge" style="align-self:center">${c.icon} ${esc(c.name)} · ${C.DIFFS[run.diff].name}</span>
    <div style="font-size:42px;line-height:1">${R.MEDAL_ICON[medal]}</div>
    <h2 style="margin:0">Proga ${run.idx}/${n}: ${esc(p.track.name)}</h2><p style="margin:0"><b>Padci ${p.run.faults} · Čas ${R.fmt(ms)} · ${R.fmt(score)}</b></p>
    ${record ? `<div style="color:var(--mg-green)"><b>${prev ? `Nov rekord proge (${R.fmtDiff(score - prev)} s)` : 'Prvi čas na tej progi!'}</b></div>` : ''}
    <div class="mg-muted">Skupni rezultat</div><div class="mo-clock" style="align-self:center">${R.fmt(tot)}</div>
    ${ref ? `<div class="mo-split ${tot <= ref ? 'good' : 'bad'}" style="position:static">${R.fmtDiff(tot - ref)} s do najboljšega turnirja</div>` : ''}
    <div>${left === Infinity ? 'Napake niso omejene.' : `Preostale napake: <b>${left}</b>`}</div>
    <div class="mg-muted">Naslednja: ${lk.icon} <b>${esc(next.name)}</b> (sklop ${next.set})</div>
    <button class="mg-btn mg-btn--green mg-btn--block" data-o="next">Naprej →</button>
    ${c.save ? '<button class="mg-btn mg-btn--block" data-o="save">💾 Shrani in nadaljuj kasneje</button>' : ''}
    <button class="mg-btn mg-btn--block" data-o="quit">Končaj turnir</button></div>`;
  o.classList.remove('mg-hidden');
  o.querySelector('[data-o]').focus();
  o.onclick = async e => {
    const k = e.target.closest('[data-o]')?.dataset.o;
    if (k === 'next') cupNext();
    if (k === 'save') cupSave();
    if (k === 'quit' && await cupQuit()) cupEnd('left');
  };
}

/** Maraton: shrani med progami (game_saves prek cloud.js). Nadaljevan turnir je »prekinjen« in ne šteje za lestvico. */
async function cupSave() {
  const { c, run } = cup;
  S.save(uk('cupsave:' + c.id), C.saveOf(run, Date.now()));
  S.remove(liveKey());
  if (valid()) await cupXp(c, run.results.length - cup.xpFrom, 0);
  cup = null;
  ui.toast(`${c.name} je shranjen (proga ${run.idx + 1} od ${run.ids.length}).`, { icon: '💾' });
  showMenu('cup', c.id);
}

/** XP za končane proge (dnevna meja na pokal) in enkraten bonus. @returns podeljeni XP */
async function cupXp(c, tracksDone, bonus) {
  let x = S.load(uk('xp'), null);
  const day = hub.dailySeed(), key = 'pokal:' + c.id;
  if (!x || x.day !== day) x = { day, by: {} };
  const want = C.trackXp(tracksDone, x.by[key] || 0);
  if (want) S.save(uk('xp'), { day, by: { ...x.by, [key]: (x.by[key] || 0) + want } });
  if (!want && !bonus) return 0;
  try { return (await hub.awardXp(want + bonus, 'motorist: turnir'))?.granted || 0; } catch { return 0; }
}

/** Konec turnirja: 'done' (vse proge), 'lost' (preveč napak), 'left' (odhod). */
async function cupEnd(reason) {
  const { c, run } = cup, tracks = officialTracks(), done = C.finished(run), diffOk = C.DIFFS[run.diff].unlocks;
  cup.over = true;
  S.remove(liveKey());
  const p = play;
  if (p) { p.state = 'done'; input.clear(); }
  const tot = C.totalOf(run), medal = done ? C.cupMedal(run, tracks) : 'none', rank = C.medalRank(medal);
  const key = C.bestKey(c, run.diff, run.week), prevBest = cupBests()[key];
  let record = false, xp = 0, opened = [];
  if (valid()) {
    const beforeCups = new Set(CUPS.cups.filter(x => cupAccess(x).ok).map(x => x.id));
    let bonus = 0;
    if (done) {
      if (!run.resumed && (!prevBest || tot < lastOf(prevBest))) { record = true; S.save(uk('cupbest'), { ...cupBests(), [key]: C.splits(run) }); }
      if (diffOk && !c.weekly) {
        const d = cupDone();
        bonus = C.bonusXp(c, run.diff, !!d[c.id]);
        if ((d[c.id] || 0) < 1 + rank) S.save(uk('cupdone'), { ...d, [c.id]: 1 + rank });
      }
      let weeks = S.load(uk('cupweeks'), []);
      if (c.weekly && !weeks.includes(run.week)) { weeks = [...weeks, run.week].sort(); S.save(uk('cupweeks'), weeks); }
      if (C.counts(run)) hub.submitScore(tot, { seed: C.cupBoard(c, run.diff, run.week), meta: { time: C.timeOf(run), faults: C.faultsDone(run), medal, tracks: run.ids.length, phys: PHYS_VERSION } });
      hub.reportEvent('motorist:pokal', 1);
      for (const k of C.cupAchievements({ cup: c.id, diff: run.diff, medal, weeks: weeks.length })) unlock(k);
    }
    hub.reportGame({ won: done, players: 1, score: done ? tot : null, daily: false });
    xp = await cupXp(c, run.results.length - cup.xpFrom, bonus);
    opened = CUPS.cups.filter(x => !beforeCups.has(x.id) && cupAccess(x).ok);
  }
  showCupEnd({ reason, medal, record, prevBest, xp, opened });
}

function showCupEnd({ reason, medal, record, prevBest, xp, opened }) {
  const { c, run } = cup, n = run.ids.length, tot = C.totalOf(run);
  const title = reason === 'done' ? `${c.name} končan!` : reason === 'lost' ? 'Zmanjkalo je napak' : 'Turnir je končan';
  const sub = reason === 'done' ? `${C.DIFFS[run.diff].name} · ${R.MEDAL_NAME[medal]}` : `Prišel si do proge ${Math.min(n, run.idx + 1)} od ${n}. Nedokončan turnir ne gre na lestvico.`;
  const rows = run.ids.map((id, i) => {
    const r = run.results[i], t = trackById(id);
    return `<tr${i === run.idx && reason !== 'done' ? ' class="mg-sel"' : ''}><td>${i + 1}.</td><td style="text-align:left">${lookOf(t).icon} ${esc(t.name)}</td><td>${r ? `${r.faults ? `✖${r.faults} ` : ''}${R.fmt(r.score)}` : i === run.idx && reason !== 'done' ? '✖' : '—'}</td></tr>`;
  }).join('');
  const show = $('#play').classList.contains('mg-hidden');
  if (show) { $('#play').classList.remove('mg-hidden'); document.body.style.overflow = 'hidden'; }
  const o = $('#overlay');
  o.innerHTML = `<div class="mg-card mg-center mo-cupend"><div style="font-size:48px;line-height:1">${reason === 'done' ? R.MEDAL_ICON[medal] : '🏁'}</div>
    <h2 style="margin:0">${c.icon} ${esc(title)}</h2><p class="mg-muted" style="margin:0">${sub}</p>
    <table class="mo-cuptab"><tbody>${rows}</tbody></table>
    ${run.results.length ? `<div class="mg-muted">${reason === 'done' ? 'Skupni rezultat' : 'Rezultat končanih prog'} (${C.faultsDone(run)} ${util.pluralWord(C.faultsDone(run), 'napaka', 'napaki', 'napake', 'napak')})</div><div class="mo-clock" style="align-self:center">${R.fmt(tot)}</div>` : ''}
    ${reason === 'done' && record ? `<div style="color:var(--mg-green)"><b>${prevBest ? `Najboljši turnir! (${R.fmtDiff(tot - lastOf(prevBest))} s)` : 'Prvi končan turnir na tej težavnosti!'}</b></div>` : reason === 'done' && prevBest ? `<div class="mg-muted">Najboljši ${R.fmt(lastOf(prevBest))} (${R.fmtDiff(tot - lastOf(prevBest))} s)</div>` : ''}
    ${run.resumed && reason === 'done' ? '<div class="mg-muted">⏸ Prekinjeno: nadaljevan turnir ne šteje za lestvico.</div>' : ''}
    ${reason === 'done' && !C.DIFFS[run.diff].unlocks ? '<div class="mg-muted">Lahka težavnost ne odklene novih turnirjev.</div>' : ''}
    ${opened.length ? `<div>🔓 Odklenjeno: ${opened.map(x => `${x.icon} ${esc(x.name)}`).join(', ')}</div>` : ''}${xp ? `<div>+${xp} XP</div>` : ''}${valid() ? '' : '<div class="mg-muted">Razvojna vožnja: rezultat se ne shrani.</div>'}
    <div id="cupEndBoard" style="text-align:left"></div>
    ${cupAccess(c).ok && C.cupDiffs(c).includes(run.diff) ? '<button class="mg-btn mg-btn--green mg-btn--block" data-o="again">Še enkrat</button>' : ''}<button class="mg-btn mg-btn--block" data-o="cups">← Turnirji</button></div>`;
  o.classList.remove('mg-hidden');
  o.querySelector('[data-o]').focus();
  boards.push(ui.leaderboard($('#cupEndBoard'), { title: 'Lestvica', format: R.fmt, order: 'asc', tabs: [{ label: C.DIFFS[run.diff].name, seed: C.cupBoard(c, run.diff, run.week) }] }));
  o.onclick = e => {
    const k = e.target.closest('[data-o]')?.dataset.o;
    if (k === 'again') startCup(c, run.diff);
    if (k === 'cups') { cup = null; showMenu('cup', c.id); }
  };
}

const medalTimes = (m, silverFaults) => `<div class="mo-medals"><div>🥇<b>${R.fmt(m.gold)}</b><small>brez napake</small></div><div>🥈<b>${R.fmt(m.silver)}</b><small>največ ${silverFaults} ${util.pluralWord(silverFaults, 'napaka', 'napaki', 'napake', 'napak')}</small></div><div>🥉<b>${R.fmt(m.bronze)}</b><small>samo čas</small></div></div>`;

VIEWS.cups = m => {
  cup = null;
  const done = cupDone(), bests = cupBests(), tracks = officialTracks();
  m.innerHTML = `${backBtn()}<h2 style="margin-top:12px">🏆 Turnirji</h2>
    <p class="mg-muted">Več prog zapored, en skupni rezultat: čas + 5 s na napako. Proge ni mogoče začeti znova, napake so omejene. Odklepe štejejo turnirji, končani na Normalni ali Brez napake.</p>
    <div class="mo-tracks">${CUPS.cups.map(c => {
      const a = cupAccess(c), ids = cupIds(c), d = done[c.id], lk = lookOf(trackById(ids[0]));
      const my = C.cupDiffs(c).map(df => lastOf(bests[C.bestKey(c, df, thisWeek())])).filter(Boolean).sort((x, y) => x - y)[0];
      return `<button class="mo-track ${a.ok ? '' : 'locked'}" data-cup="${c.id}" style="--c:${lk.edge}" ${a.ok ? '' : 'aria-disabled="true"'}>
        <span class="mo-track__n">${c.icon} ${ids.length} ${util.pluralWord(ids.length, 'proga', 'progi', 'proge', 'prog')} · ≈ ${minutes(C.approxMs(ids, tracks))} min</span><b>${esc(c.name)}</b>
        <span class="mo-track__m">${a.ok ? d ? R.MEDAL_ICON[R.MEDALS[d - 1]] : '' : '🔒'}</span>
        <span class="mo-track__t">${a.ok ? my ? 'Najboljši ' + R.fmt(my) : c.weekly ? 'Teden ' + thisWeek().slice(6) : d ? 'končan' : 'še ni končan' : '🔒 ' + esc(a.why)}</span></button>`;
    }).join('')}</div>`;
  m.onclick = e => {
    if (e.target.closest('[data-act="main"]')) return showMenu();
    const b = e.target.closest('[data-cup]');
    if (!b) return;
    const c = cupById(b.dataset.cup), a = cupAccess(c);
    if (!a.ok) return ui.toast('Za odklep: ' + a.why + '.', { icon: '🔒' });
    sound.play('click', 0.5);
    showMenu('cup', c.id);
  };
};

VIEWS.cup = (m, id) => {
  cup = null;
  const c = cupById(id);
  if (!c) return showMenu('cups');
  const a = cupAccess(c), tracks = officialTracks(), ids = cupIds(c), week = thisWeek(), diffs = C.cupDiffs(c), bests = cupBests();
  const saved = c.save ? cupSaved(c) : null;
  if (!diffs.includes(cupDiffSel[id])) cupDiffSel[id] = diffs.includes('normalna') ? 'normalna' : diffs[0];
  const sel = cupDiffSel[id], mine = bests[C.bestKey(c, sel, week)], n = ids.length, allow = C.allowedFaults(c, sel, n);
  m.innerHTML = `${backBtn('← Turnirji', 'cups')}<div class="mo-detail" style="margin-top:12px"><div class="mg-card">
    <div><span class="mg-muted">${c.icon} ${n} ${util.pluralWord(n, 'proga', 'progi', 'proge', 'prog')} · ≈ ${minutes(C.approxMs(ids, tracks))} min${c.weekly ? ` · teden ${week.slice(6)}` : ''}</span><h2 style="margin:2px 0">${esc(c.name)}</h2><p class="mg-muted" style="margin:0">${esc(c.desc || '')}</p></div>
    <ol class="mo-cuplist">${ids.map(tid => { const t = trackById(tid), lk = lookOf(t), open = unlocked().has(t.set); return `<li><span>${lk.icon} ${esc(t.name)} <small class="mg-muted">sklop ${t.set}${open ? '' : ' 🔒'}</small></span><span class="mg-muted">${best[tid] ? R.MEDAL_ICON[medalOf(tid)] + ' ' + R.fmt(best[tid]) : ''}</span></li>`; }).join('')}</ol>
    ${medalTimes(C.cupMedalTimes(ids, tracks), Math.ceil(n / 2))}
    <div><div class="mg-muted" style="margin-bottom:6px">Težavnost</div><div class="mo-seg" id="dSeg">${diffs.map(d => `<button data-d="${d}" aria-pressed="${d === sel}">${C.DIFFS[d].name}</button>`).join('')}</div>
      <p class="mo-kbd" style="margin-top:6px">${allow === Infinity ? 'Napake niso omejene. Lahka ne odklene novih turnirjev.' : allow === 0 ? 'Prva napaka (padec ali R) konča turnir.' : `V celem turnirju največ ${allow} ${util.pluralWord(allow, 'napaka', 'napaki', 'napake', 'napak')}.`}</p></div>
    <div>Tvoj najboljši: <b>${mine ? R.fmt(lastOf(mine)) : '—'}</b></div>
    <div><div class="mg-muted" style="margin-bottom:6px">👻 Ghost proge</div><div class="mo-seg" id="gSeg">${[['none', 'Brez'], ['mine', 'Moj'], ['best', 'Najboljši']].map(([k, nm]) => `<button data-g="${k}" aria-pressed="${settings.ghost === k}">${nm}</button>`).join('')}</div></div>
    ${saved ? `<div class="mo-saved">💾 Shranjen ${esc(c.name.toLowerCase())}: ${C.DIFFS[saved.diff].name}, proga ${saved.idx + 1} od ${saved.ids.length}, skupaj ${R.fmt(C.totalOf(saved))}<button class="mg-btn mg-btn--green mg-btn--block" data-act="resume" style="margin-top:8px">Nadaljuj (ne šteje za lestvico)</button></div>` : ''}
    ${a.ok ? `<button class="mg-btn ${saved ? '' : 'mg-btn--green'} mg-btn--big mg-btn--block" data-act="go">${saved ? 'Začni znova' : 'Vozi turnir!'}</button>` : `<p>🔒 Za odklep: ${esc(a.why)}.</p>`}
    <p class="mo-kbd">R te vrne na kontrolno točko in šteje kot napaka. Odhod sredi turnirja ga konča.</p>
  </div><div class="mg-card" id="board"></div></div>`;
  m.onclick = async e => {
    const b = e.target.closest('[data-act],[data-d],[data-g]');
    if (!b) return;
    const q = b.dataset;
    if (q.act === 'cups') return showMenu('cups');
    if (q.d) { cupDiffSel[id] = q.d; return showMenu('cup', id); }
    if (q.g) { settings.ghost = q.g; saveSettings(); m.querySelectorAll('[data-g]').forEach(x => x.setAttribute('aria-pressed', x === b)); return; }
    if (q.act === 'resume' && saved) return startCup(c, saved.diff, saved);
    if (q.act === 'go' && a.ok) {
      if (saved && !await ui.confirm('Začnem znova? Shranjeni turnir se zavrže.', { danger: true, yes: 'Začni znova' })) return;
      startCup(c, sel);
    }
  };
  boards.push(ui.leaderboard($('#board'), { title: 'Lestvica turnirja', format: R.fmt, order: 'asc', tabs: [sel, ...diffs.filter(d => d !== sel)].map(d => ({ label: C.DIFFS[d].name, seed: C.cupBoard(c, d, week) })) }));
};

/* ===================================================================== */
/*  Dirka v živo (live.js) in sezona (season.js)                         */
/* ===================================================================== */

VIEWS.live = m => LIVE.menuView(m);

/** Proge sezone: uradne iz sklopov 1–2 (vsakemu dosegljive brez dolgega odklepanja). */
const seasonTracks = () => officialTracks().filter(t => t.set <= 2).map(t => ({ id: t.id, set: t.set }));
const seasonCal = (season = SN.seasonOf(Date.now())) => SN.calendar(season, seasonTracks());
function seasonCard() {
  try {
    const cal = seasonCal(), w = cal.weeks.find(q => SN.weekState(q, Date.now()) === 'open');
    return w ? `Teden ${w.k}: ${w.stations.filter(s => s.kind === 'track').map(s => trackById(s.track)?.name).join(', ')} + proga tedna` : cal.name;
  } catch { return 'Mesečni pokal'; }
}
/** Rezultat vožnje gre tudi na lestvice odprtih postaj sezone (uradna proga ali proga tedna). */
function seasonSubmit(q, score, meta) {
  try {
    const cal = seasonCal();
    if (cal.season < SN.FIRST_SEASON) return;
    for (const s of SN.openStations(cal, Date.now(), q)) hub.submitScore(score, { seed: s.seed, meta: { ...meta, station: s.id } });
  } catch (e) { console.info('Motorist: sezona', e?.message || e); }
}
/** Lestvice vseh začetih postaj sezone → { postaja: vrstice }. */
async function seasonRows(cal, t = Date.now()) {
  const st = cal.weeks.filter(w => SN.weekState(w, t) !== 'soon').flatMap(w => w.stations);
  const rows = await Promise.all(st.map(s => hub.getLeaderboard({ seed: s.seed, limit: 50 }).catch(() => [])));
  return Object.fromEntries(st.map((s, i) => [s.id, rows[i] || []]));
}
/** Prvak prejšnje sezone: dosežek »prvak-sezone« (in z njim naslov ter čelada v trgovini). Enkrat na mesec. */
async function seasonChampion() {
  if (!hub.profile || myAch.has('prvak-sezone')) return;
  const prev = SN.prevSeason(SN.seasonOf(Date.now()));
  if (prev < SN.FIRST_SEASON || S.load(uk('season-checked'), '') === prev) return;
  try {
    const cal = seasonCal(prev), ch = SN.champion(SN.seasonTable(await seasonRows(cal)));
    S.save(uk('season-checked'), prev);
    if (ch?.user_id === hub.userId) { unlock('prvak-sezone'); ui.toast(`Prvak sezone ${cal.name.replace('Sezona ', '')}!`, { icon: '👑' }); }
  } catch { /* brez povezave: poskusi ob naslednjem zagonu */ }
}

VIEWS.season = async (m, season) => {
  const cur = SN.seasonOf(Date.now());
  season = season && season >= SN.FIRST_SEASON && season <= cur ? season : cur;
  const cal = seasonCal(season), t = Date.now(), open = unlocked();
  const prev = SN.prevSeason(season), next = season < cur ? SN.seasonOf(cal.weeks.at(-1).closes + 864e5) : null;
  let wk = null;
  try { wk = await getWeekly(); } catch { /* brez povezave */ }
  const stName = s => (s.kind === 'track' ? trackById(s.track)?.name || s.track : wk && wk.week === s.week ? `📅 ${wk.T.name}` : '📅 Proga tedna');
  m.innerHTML = `${backBtn()}<div class="mo-row" style="margin-top:12px"><h2 style="margin:0;flex:1">🏆 ${esc(cal.name)}</h2>
      ${prev >= SN.FIRST_SEASON ? `<button class="mg-btn mg-btn--small" data-season="${prev}" aria-label="Prejšnja sezona">◀</button>` : ''}${next ? `<button class="mg-btn mg-btn--small" data-season="${next}" aria-label="Naslednja sezona">▶</button>` : ''}</div>
    <p class="mg-muted">Vsak teden dve uradni progi in proga tedna. Rezultat postaje je tvoja najboljša vožnja v tistem tednu. Točke po mestu: 100, 80, 60, 50, 45 … Prvak meseca dobi naslov in čelado.</p>
    <div class="mo-detail"><div class="mg-stack" id="seasonCal">${cal.weeks.map(w => {
      const state = SN.weekState(w, t);
      return `<div class="mg-card mo-week ${state}"><div class="mo-row"><b>Teden ${w.k}</b><span class="mg-muted">${esc(SN.weekLabel(season, w))}</span><span class="mg-badge ${state === 'open' ? 'mg-badge--green' : ''}">${state === 'open' ? 'odprto' : state === 'done' ? 'končano' : 'kmalu'}</span></div>
        ${w.stations.map(s => { const tr = s.kind === 'track' ? trackById(s.track) : null, lock = tr && !open.has(tr.set);
          return `<div class="mo-station" data-st="${s.id}"><span>${tr ? lookOf(tr).icon + ' ' : ''}${esc(stName(s))}</span><span class="mg-muted" data-my="${s.id}"></span>${state === 'open' && (s.kind === 'week' ? wk?.week === s.week : !lock) ? `<button class="mg-btn mg-btn--small mg-btn--green" data-ride="${s.id}">Vozi</button>` : lock && state === 'open' ? '<span title="Odkleni sklop 2">🔒</span>' : ''}</div>`; }).join('')}</div>`;
    }).join('')}</div>
    <div class="mg-card" id="seasonTable"><div class="mg-empty"><span class="mg-spin"></span></div></div></div>`;
  m.onclick = e => {
    const b = e.target.closest('[data-act],[data-season],[data-ride]');
    if (!b) return;
    if (b.dataset.act === 'main') return showMenu();
    if (b.dataset.season) return showMenu('season', b.dataset.season);
    const s = cal.weeks.flatMap(w => w.stations).find(q => q.id === b.dataset.ride);
    if (s?.kind === 'track') startRide(trackById(s.track), { kind: 'official', back: ['season', season] });
    else if (s && wk) startRide(wk.T, wk.row ? { kind: 'community', row: wk.row, week: wk.week, back: ['season', season] } : { kind: 'official', week: wk.week, back: ['season', season] });
  };
  const tag = m.firstElementChild;
  let rows;
  try { rows = await seasonRows(cal, t); } catch { rows = {}; }
  if (!tag.isConnected) return;
  for (const [id, list] of Object.entries(rows)) {
    const me = SN.stationStandings(list).find(r => r.user_id === hub.userId), el = m.querySelector(`[data-my="${id}"]`);
    if (el) el.textContent = me ? `${me.rank}. · ${R.fmt(me.score)} · ${me.pts} t.` : list.length ? `${list.length} ${util.pluralWord(list.length, 'igralec', 'igralca', 'igralci', 'igralcev')}` : '';
  }
  const tab = SN.seasonTable(rows), done = SN.seasonDone(cal, t), ch = done ? SN.champion(tab) : null, mine = tab.find(r => r.user_id === hub.userId);
  $('#seasonTable').innerHTML = `<h3 style="margin:0 0 6px">Skupna razvrstitev</h3>
    ${ch ? `<div class="mo-champ">👑 Prvak: ${ui.who(ch)} · ${ch.pts} t.</div>` : done && tab.length ? '<p class="mg-muted">Za prvaka morata sodelovati vsaj dva igralca, prvi pa mora biti sam.</p>' : ''}
    ${mine ? `<p>Ti: <b>${mine.rank}.</b> mesto · ${mine.pts} t. · ${mine.starts} ${util.pluralWord(mine.starts, 'postaja', 'postaji', 'postaje', 'postaj')}</p>` : '<p class="mg-muted">Še nimaš točk. Prevozi progo odprte postaje.</p>'}
    ${tab.length ? `<table class="mg-table"><tbody>${tab.slice(0, 30).map(r => `<tr class="${r.user_id === hub.userId ? 'mg-me' : ''}"><td class="mg-rank">${r.rank}.</td><td>${ui.who(r, 'sm')}</td><td class="mg-num"><b>${r.pts}</b></td><td class="mg-num mg-muted">${r.wins ? '🥇' + r.wins : ''}</td></tr>`).join('')}</tbody></table>` : '<p class="mg-empty">Še ni rezultatov.</p>'}`;
};

boot();
