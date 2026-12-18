/* =====================================================================
   JAMAR — vstop: hub, meni, načini (Pot, Nadaljuj od nivoja, Izbira nivoja, Vadba), zgodba, nagrade, napredek online,
   ?replay=zadnji|<nivo>|<koda>, ?demo=<nivo>, ?debug=1.
   ===================================================================== */
import { hub, ui } from '../../shared/hub.js';
import * as S from '../../shared/storage.js';
import { applyCrt, reducedMotion } from '../../shared/retro/crt.js';
import { play } from './play.js';
import { createInput } from './input.js';
import { IN, carryOf } from './sim.js';
import { T, at } from './engine/physics.js';
import { CLIMB } from './engine/tiles.js';
import { W, H, HUD_H, FPS, resetBalance } from './balance.js';
import { startCloud } from './cloud.js';
import { fromCode, toCode, validReplay } from './replay.js';
import { compileCmd } from './bot.js';
import { xpFor, framesToMs, fmtTime, recordOf, mergeRecord } from './score.js';
import { STORY, drawBoot, drawTitle, BOOT } from './overlay.js';
import { ACH, fmt, renderAch, renderDebug, renderLevels, resultsHtml } from './ui-game.js';
import * as A from './audio.js';

const GAME = 'jamar';
const Q = new URLSearchParams(location.search);
const DEBUG = Q.get('debug') === '1', DEMO = Q.get('demo'), REPLAY = Q.get('replay');
const $ = s => document.querySelector(s);
const REDUCED = reducedMotion();

await hub.init({ gameId: GAME });
ui.header({ title: 'Jamar' });
const json = async f => (await fetch(`levels/${f}.json`, { cache: 'no-cache' })).json();
const INDEX = await json('index');
const LV = Object.fromEntries(await Promise.all(INDEX.levels.map(async id => [id, await json(id)])));
await startCloud(hub);

/** Vrstni red: ORDER = vsi (z bonus sobo), MAIN = nivoji, ki štejejo za napredek. */
const ORDER = INDEX.levels, MAIN = ORDER.filter(id => !LV[id].bonus);
const INFO = MAIN.map(id => ({ id, name: LV[id].name, par: LV[id].par, secrets: LV[id].entities.filter(e => e.type === 'skrivnost').length }));

/* ------------------------------------------------------------ stanje (lokalno = predpomnilnik, online prek cloud.js) */
const uid = () => hub.userId || 'anon';
const key = k => `${GAME}:${k}:${uid()}`;
const get = (k, d) => S.load(key(k), d) ?? d;
const set = (k, v) => S.save(key(k), v);
const reach = () => Math.max(1, Math.min(MAIN.length, get('reach', 1)));
const opt = { sound: true, crt: false, dos: true, upJump: false, swap: false, ghost: true, ...(S.load(`${GAME}:opt`, {}) || {}) };
const saveOpt = () => S.save(`${GAME}:opt`, opt);
A.setMuted(!opt.sound);

let have = new Set();
async function unlock(k) {
  if (have.has(k)) return;
  have.add(k);
  const a = ACH.find(x => x.key === k);
  if (a) await hub.unlock(k, { title: a.title, icon: a.icon }).catch(() => {});
}
const report = (name, v = 1, o) => hub.reportEvent(`${GAME}:${name}`, v, o).catch(() => {});
const LABELS = { pot: 'Pot', nadaljuj: 'Nadaljuj', nivo: 'Izbira nivoja', vadba: 'Vadba' };

/* ------------------------------------------------------------ meni */
let titleRaf = 0;
function animateTitle() {
  cancelAnimationFrame(titleRaf);
  const c = $('#titleCv').getContext('2d');
  c.imageSmoothingEnabled = false;
  let f = 0;
  const tick = () => { drawTitle(c, f++, REDUCED); if (!REDUCED) titleRaf = requestAnimationFrame(tick); };
  tick();
}
const options = n => INFO.map((L, i) => `<option value="${L.id}" ${i >= n ? 'disabled' : ''} ${i === n - 1 ? 'selected' : ''}>${L.id} ${ui.esc(L.name)}${i >= n ? ' 🔒' : ''}</option>`).join('');
const OPTS = [['optSound', 'sound'], ['optCrt', 'crt'], ['optDos', 'dos'], ['optUpJump', 'upJump'], ['optSwap', 'swap'], ['optGhost', 'ghost']];
async function renderMenu() {
  const n = reach(), best = get('best', 0), z = get('zaloga', { in: 0, out: 0 }), st = { runs: 0, kills: 0, pieces: 0, secrets: 0, ...get('stats', {}) };
  $('#potBest').textContent = best ? `rekord ${fmt(best)}` : '';
  $('#contSel').innerHTML = options(n); $('#prSel').innerHTML = options(n);
  $('#btnCont').disabled = n <= 1;
  $('#btnCont').textContent = n > 1 ? 'Nadaljuj od nivoja (0 točk, brez lestvice)' : 'Nadaljuj (najprej končaj 1-1)';
  $('#foodStore').textContent = `🍖 ${fmt(z.in - z.out)}`;
  $('#stats').innerHTML = `Lovov <b>${fmt(st.runs)}</b> · premlatenih <b>${fmt(st.kills)}</b> · pobrane hrane <b>${fmt(st.pieces)}</b> · skrivnosti <b>${fmt(st.secrets)}</b>`;
  renderLevels($('#levels'), INFO, get('lv', {}), n, id => !!get('ghost:' + id, null));
  for (const [id, k] of OPTS) $('#' + id).checked = !!opt[k];
  try { have = new Set((await hub.getAchievements()).map(a => a.key)); } catch { /* brez povezave */ }
  renderAch($('#achList'), have);
}
let board = null;
function renderBoard() {
  const pts = v => fmt(v) + ' točk';
  board = ui.leaderboard($('#board'), {
    title: 'Lestvica', format: pts,
    tabs: [{ label: 'Pot', seed: 'pot', period: 'all' },
      ...INFO.map(L => ({ label: `⏱ ${L.id}`, seed: 'nivo:' + L.id, period: 'all', order: 'asc', format: v => fmtTime(v) })),
      ...INFO.map(L => ({ label: `★ ${L.id}`, seed: 'tocke:' + L.id, period: 'all', format: pts }))],
  });
}
function showScreen(id) {
  for (const k of ['menu', 'play']) $('#' + k).classList.toggle('mg-hidden', k !== id);
  document.body.classList.toggle('jm-playing', id === 'play');
}
function showMenu() {
  A.stopSong();
  showScreen('menu');
  animateTitle();
  renderMenu();
  if (!board) renderBoard(); else board.refresh?.();
}

/* ------------------------------------------------------------ igralno polje: celoštevilsko merilo v fizičnih pikslih */
const isTouch = () => matchMedia('(hover: none), (pointer: coarse)').matches || (DEBUG && Q.get('dotik') === '1');
function fit() {
  const touch = isTouch(), land = touch && innerWidth > innerHeight;
  document.body.classList.toggle('jm-touch', touch);
  document.body.classList.toggle('jm-land', land);
  document.body.classList.toggle('jm-swap', !!opt.swap);
  const dpr = window.devicePixelRatio || 1, top = $('#wrap').getBoundingClientRect().top + scrollY;
  const border = innerWidth <= 700 || land ? 6 : 16;
  const aw = land ? innerWidth - 2 * 70 : $('#wrap').clientWidth || innerWidth;      // ležeče smejo gumbi rahlo prekriti rob slike
  const ah = innerHeight - Math.max(land ? 4 : 40, top) - (touch && !land ? 230 : 0) - (land ? 4 : 24) - (land || $('#repCtl').classList.contains('mg-hidden') ? 0 : 36);
  const k = Math.max(1, Math.floor(Math.min(((aw - border) * dpr) / W, ((ah - border) * dpr) / (H + HUD_H))));
  const css = v => (v * k) / dpr + 'px';
  $('#cv').style.width = css(W); $('#cv').style.height = css(H);
  $('#hud').style.width = css(W); $('#hud').style.height = css(HUD_H);
}
addEventListener('resize', () => { if (!$('#play').classList.contains('mg-hidden')) fit(); });

let ctrl = null, input = null, scene = null;
const HINTS = { 'SKOK: PRESLEDNICA': 'SKOK: ZELENI GUMB', 'UDAREC: X': 'UDAREC: RDEČI GUMB' };

function enterPlay(label, rep = false) {
  A.unlock();
  cancelAnimationFrame(titleRaf);
  showScreen('play');
  scrollTo(0, 0);
  $('#modeLbl').textContent = label;
  $('#repCtl').classList.toggle('mg-hidden', !rep);
  applyCrt($('#stage'), { crt: opt.crt }, 'jm');
  $('#btnMute').textContent = opt.sound ? '🔊' : '🔇';
  fit();
}
/** Slike brez igre (zgodba, zagon iz DOS-a): konec sam od sebe ali ob tipki / dotiku. */
function runScene(list, song) {
  if (song && opt.sound) A.playSong(song);
  const c = $('#cv').getContext('2d'), h = $('#hud').getContext('2d');
  c.imageSmoothingEnabled = h.imageSmoothingEnabled = false;
  h.fillStyle = '#000'; h.fillRect(0, 0, W, HUD_H);
  return new Promise(done => {
    let i = 0, f = 0, raf = 0, last = 0, acc = 0;
    const end = () => { cancelAnimationFrame(raf); removeEventListener('keydown', key); $('#wrap').removeEventListener('pointerdown', next); scene = null; done(); };
    const next = () => { f = 0; if (++i >= list.length) end(); };
    const key = e => { if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return; e.preventDefault(); if (e.code === 'Escape') end(); else next(); };
    addEventListener('keydown', key); $('#wrap').addEventListener('pointerdown', next);
    scene = { end };
    const tick = now => {
      raf = requestAnimationFrame(tick);
      acc += Math.min(0.1, last ? (now - last) / 1000 : 0) * 60; last = now;
      while (acc >= 1) { acc--; if (++f >= list[i][0]) { next(); if (!scene) return; } }
      list[i][1](c, REDUCED ? list[i][0] - 1 : f);
    };
    raf = requestAnimationFrame(tick);
  });
}

/**
 * Odigraj en nivo. o: { mode: 'pot'|'nivo'|'vadba', label, carry, god, speed, rep, masks, ghosts, debug, setup, pure } — pure: pravi tek (dosežki).
 */
async function level(id, o) {
  const real = !o.rep && !o.masks && !o.debug && o.mode !== 'vadba';
  if (!o.debug) resetBalance();
  enterPlay(o.label, !!(o.rep || o.masks));
  for (const b of document.querySelectorAll('#repCtl [data-speed]')) b.setAttribute('aria-pressed', b.dataset.speed === '1');
  const near = () => { const p = ctrl?.sim.p, g = ctrl?.sim.grid; return !!p && (p.st === 'pleza' || [0, -T, -T * 2].some(d => at(g, p.x, p.y - 1 + d) & CLIMB)); };
  input = createInput({ buttons: { [IN.LEFT]: $('#bLeft'), [IN.RIGHT]: $('#bRight'), [IN.UP]: $('#bUp'), [IN.DOWN]: $('#bDown'), [IN.JUMP]: $('#bJump'), [IN.ATTACK]: $('#bHit') }, upJump: () => opt.upJump, climb: near });
  ctrl = play({
    canvas: $('#cv'), hud: $('#hud'), level: LV[id], mode: o.mode, carry: o.carry, god: o.god, input: input.mask, rep: o.rep, replay: o.rep?.inputs, masks: o.masks,
    sound: opt.sound, reduced: REDUCED, speed: o.speed || 1, ghosts: o.ghosts, debug: o.debug, setup: o.setup, label: o.mark || '', hints: isTouch() ? HINTS : null,
    onEvent: real ? liveEvent : null,
  });
  if (DEBUG) window.__jm = ctrl;       // ?debug=1: pregled stanja v konzoli
  const res = await ctrl.promise;
  ctrl = null;
  input.destroy(); input = null;
  A.stopSong();
  return res;
}
/** Dosežki med igro (le pravi teki). */
function liveEvent(ev, s) {
  if (ev.t === 'bossDown') { if (s.boss?.kind === 'rilec') unlock('rilec'); if (s.boss?.kind === 'godrnjac') unlock('godrnjac'); report('boss'); }
  if (ev.t === 'pogo' && ev.n >= 5) unlock('pogo');
  if (ev.t === 'food' && ev.combo >= 8) unlock('niz');
  if (ev.t === 'item' && ev.k === 'zob') unlock('zlati-zob');
  if (ev.t === 'secret') report('secret');
}

/** Konec nivoja (končan ali ne): napredek, medalje, lestvice, posnetek, dosežki. */
function saveLevel(res, mode) {
  const m = res.summary, id = m.id, won = m.won;
  const st = { runs: 0, kills: 0, pieces: 0, secrets: 0, ...get('stats', {}) };
  set('stats', { ...st, kills: st.kills + m.kills, pieces: st.pieces + m.pieces, secrets: st.secrets + m.secretsN });
  if (won && m.reserve) { const z = { in: 0, out: 0, ...get('zaloga', {}) }; set('zaloga', { ...z, in: z.in + m.reserve }); }
  if (m.bonus) return;
  const lv = get('lv', {});
  set('lv', { ...lv, [id]: mergeRecord(lv[id], recordOf(m)) });
  if (!won) return;
  const i = MAIN.indexOf(id);
  set('reach', Math.max(get('reach', 1), Math.min(MAIN.length, i + 2)));
  hub.submitScore(framesToMs(m.frames), { seed: 'nivo:' + id, meta: { medal: m.medal } }).catch(() => {});
  hub.submitScore(m.gained, { seed: 'tocke:' + id, meta: { secrets: m.secretsN } }).catch(() => {});
  if (mode === 'nivo' && validReplay(res.rep)) { const g = get('ghost:' + id, null); if (!g || g.h !== res.rep.h || res.rep.frames < g.frames) set('ghost:' + id, res.rep); }
  report('level');
  if (m.lettersN === 5) report('letters');
  if (id === '1-1') unlock('prvi-lov');
  if (m.food >= m.quota * 2) unlock('polna-shramba');
  if (m.secretsN === m.secretsAll) unlock('iskalec');
  if (m.lettersN === 5) unlock('jamar');
  if (m.clean) unlock('brez-praske');
  if (MAIN.every(k => get('lv', {})[k]?.f)) unlock('100');
}

/** Nagrade po teku (enkrat na tek, ne na nivo). */
async function reward(list, score, mode) {
  const done = list.filter(m => m.won && !m.bonus), st = { runs: 0, ...get('stats', {}) };
  set('stats', { ...st, runs: st.runs + 1 });
  const xp = xpFor({ levels: done.length, bosses: list.filter(m => m.boss).length, full: done.filter(m => m.full).length });
  hub.awardXp(xp, 'Jamar').catch(() => {});
  const pieces = list.reduce((n, m) => n + m.pieces, 0), tens = Math.floor(((S.load(key('ostanek'), 0) || 0) + pieces) / 10);
  S.save(key('ostanek'), ((S.load(key('ostanek'), 0) || 0) + pieces) % 10);       // naloga šteje po 10 kosov
  if (tens) report('food', 1, { times: tens });
  report('score', score);
  hub.reportGame({ won: done.length > 0, players: 1, score, daily: false }).catch(() => {});
  if (mode === 'pot' && score > 0) { set('best', Math.max(get('best', 0), score)); await hub.submitScore(score, { seed: 'pot', meta: { level: list.at(-1)?.id, levels: done.length } }).catch(() => {}); }
  return xp;
}

/* ------------------------------------------------------------ načini */
const bootScene = () => (opt.dos && !REDUCED ? [[BOOT.length * 9 + 40, drawBoot]] : []);
let booted = false;

async function runPot(from = null) {
  const mode = from ? 'nadaljuj' : 'pot', list = [], reps = [];
  let i = from ? ORDER.indexOf(from) : 0, carry = null, res = null;
  enterPlay(LABELS[mode]);
  if (!booted) { booted = true; const b = bootScene(); if (b.length) await runScene(b); }
  if (!from) await runScene(STORY.uvod, 'naslov');
  for (; i < ORDER.length; i++) {
    const id = ORDER[i];
    if (id === '2-1' && !from) await runScene(STORY.jama, 'naslov');
    res = await level(id, { mode: 'pot', label: `${LABELS[mode]} · ${LV[id].bonus ? 'bonus' : id}`, carry });
    saveLevel(res, mode);
    list.push(res.summary); reps.push(res.rep);
    if (!res.summary.won) break;
    carry = carryOf(res.sim);
  }
  S.save(`${GAME}:last:${uid()}`, reps);
  const end = i >= ORDER.length, score = res.sim.score;
  if (end) await runScene(STORY.konec, 'naslov');
  const xp = await reward(list, score, mode);
  const extra = end ? '<p class="mg-center">🍖 Vas ima spet kaj jesti. <b>Nadaljevanje sledi …</b></p>' : mode === 'nadaljuj' ? '<p class="mg-center mg-small mg-muted">»Nadaljuj od nivoja« ne gre na lestvico Poti — šteje pa za nivoje.</p>' : '';
  const v = await ui.results([{ ...(hub.profile || {}), id: hub.userId, score, scoreText: fmt(score) + ' točk', xp }], { title: end ? '1. del Poti je končan!' : 'Konec lova', again: 'Še enkrat', extraHtml: resultsHtml(list, extra) });
  return v === 'again' ? runPot(from) : showMenu();
}
async function runLevel(id) {
  const g = opt.ghost ? get('ghost:' + id, null) : null;
  const res = await level(id, { mode: 'nivo', label: `Nivo ${id}`, ghosts: g ? [g] : [] });
  const m = res.summary;
  S.save(`${GAME}:last:${uid()}`, [res.rep]);
  saveLevel(res, 'nivo');
  const xp = await reward([m], m.score, 'nivo'), next = MAIN[MAIN.indexOf(id) + 1];
  const faster = m.won && g && m.frames < g.frames ? `<p class="mg-center">👻 Hitrejši od svojega ghosta za <b>${fmtTime(framesToMs(g.frames - m.frames))}</b>!</p>` : '';
  const v = await ui.results([{ ...(hub.profile || {}), id: hub.userId, score: m.score, scoreText: m.won ? fmtTime(framesToMs(m.frames)) : fmt(m.score) + ' točk', xp }], {
    title: m.won ? `${id} je končan!` : 'Lov prekinjen', again: 'Še enkrat', extraHtml: resultsHtml([m], faster + (m.won && next ? `<p class="mg-center mg-small mg-muted">Odklenjen: ${next} ${ui.esc(LV[next].name)}</p>` : '')),
  });
  return v === 'again' ? runLevel(id) : showMenu();
}
async function runPractice(id) {
  const res = await level(id, { mode: 'vadba', god: true, speed: 0.75, label: `Vadba · ${id}`, mark: 'VADBA' });
  const v = await ui.modal({ title: 'Vadba', html: resultsHtml([res.summary]), actions: [{ label: 'Še enkrat', value: 'again' }, { label: 'Meni', value: 'menu', kind: 'primary' }] });
  return v === 'again' ? runPractice(id) : showMenu();
}
/** code: 'zadnji' | id nivoja | koda. Pot je zaporedje posnetkov. */
async function runReplay(code) {
  const raw = code === 'zadnji' ? S.load(`${GAME}:last:${uid()}`, null) : LV[code] ? get('ghost:' + code, null) : fromCode(code);
  const reps = (Array.isArray(raw) ? raw : [raw]).filter(r => validReplay(r) && LV[r.id]);
  if (!reps.length) { await ui.modal({ title: 'Posnetek', html: '<p>Posnetka ni (ali ni veljaven).</p>' }); return showMenu(); }
  let html = '';
  for (const rep of reps) {
    const res = await level(rep.id, { rep, mode: rep.mode, label: `Posnetek · ${rep.id}`, mark: 'POSNETEK' });
    if (res.quit && res.sim.frame < rep.frames / 2) break;
    const url = `${location.origin + location.pathname}?replay=${toCode(rep)}`;
    html += `<p><b>${rep.id}</b>: ${fmt(res.sim.score)} točk (shranjeno ${fmt(rep.score)}) — ${res.sim.score === rep.score ? 'ujema se ✓' : 'ne ujema se ✗ (nivo se je spremenil)'}</p><input class="mg-input" readonly aria-label="Povezava za deljenje" value="${url}" style="width:100%">`;
  }
  const v = await ui.modal({ title: 'Posnetek', html: html || '<p>Predvajanje prekinjeno.</p>', actions: [{ label: 'Še enkrat', value: 'again' }, { label: 'Meni', value: 'menu', kind: 'primary' }] });
  if (v === 'again') return runReplay(code);
  history.replaceState(null, '', location.pathname + (hub.offline ? '?offline=1' : ''));
  showMenu();
}
async function runDemo(id, debug) {
  if (!LV[id]) { ui.toast('Nivoja ' + id + ' ni.', { icon: '⚠️' }); return showMenu(); }
  const sol = (await import(`./solutions/${id}.js`)).default;
  const res = await level(id, { mode: 'nivo', masks: compileCmd(sol.cmd), label: `Demo · ${id}`, mark: 'DEMO', debug });
  if (!res.quit || res.summary.won) await ui.modal({ title: `Rešitev ${id}`, html: resultsHtml([res.summary], `<p>${fmt(res.sim.score)} točk — ${res.sim.score === sol.score ? 'ujema se ✓' : 'NE ujema se ✗'}</p>`) });
  showMenu();
}
async function runDebug(o) {
  if (o.demo) return runDemo(o.id, o.debug);
  const setup = s => {
    const A0 = s.L.boss?.A;
    if (o.boss && A0) { s.p.x = (A0.x0 - 3) * T; s.p.y = A0.y1 * T; s.food = s.L.quota; } else if (o.x != null) { s.p.x = o.x * T + T / 2; if (o.y != null) s.p.y = (o.y + 1) * T; }
    if (o.quota) s.food = s.L.quota;
    s.time = 600 * FPS;
  };
  const res = await level(o.id, { mode: 'nivo', god: o.god, speed: o.speed, debug: o.debug, setup, label: `Debug · ${o.id}`, mark: 'DEBUG' });
  resetBalance();
  await ui.modal({ title: 'Debug tek', html: resultsHtml([res.summary], `<p>${fmt(res.sim.score)} točk · ${res.sim.frame} sličic</p>`) });
  showMenu();
}

/* ------------------------------------------------------------ dogodki */
const click = (id, f) => $(id).addEventListener('click', () => { A.unlock(); A.sfx('click'); f(); });
click('#btnPot', () => runPot());
click('#btnCont', () => runPot($('#contSel').value));
click('#btnPractice', () => runPractice($('#prSel').value));
$('#levels').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (b?.dataset.lv) runLevel(b.dataset.lv); else if (b?.dataset.rep) runReplay(b.dataset.rep);
});
for (const [id, k] of OPTS) $('#' + id).addEventListener('change', e => { opt[k] = e.target.checked; if (k === 'sound') A.setMuted(!opt.sound); saveOpt(); });
$('#btnMute').addEventListener('click', () => {
  opt.sound = !opt.sound; saveOpt(); A.unlock(); A.setMuted(!opt.sound);
  $('#btnMute').textContent = opt.sound ? '🔊' : '🔇';
  if (opt.sound && ctrl && !ctrl.paused) ctrl.music();
});
const modalOpen = () => !!document.querySelector('.mg-modal-back');
async function pauseMenu() {
  if (!ctrl || ctrl.sim.over || modalOpen()) return;
  ctrl.pause(); input?.setActive(false);
  const v = await ui.modal({ title: 'Premor', html: '<p>Jamar počiva na kiju.</p>', actions: [{ label: 'Prekini lov', value: 'quit' }, { label: 'Nadaljuj', value: 'go', kind: 'primary' }] });
  if (!ctrl) return;
  input?.setActive(true);
  if (v === 'quit') ctrl.quit(); else ctrl.resume();
}
$('#btnPause').addEventListener('click', pauseMenu);
$('#btnQuit').addEventListener('click', async () => {
  if (scene) return scene.end();
  if (!ctrl || modalOpen()) return;
  ctrl.pause(); input?.setActive(false);
  const ok = await ui.confirm('Prekineš lov? Dosedanje točke se štejejo.', { danger: true });
  if (!ctrl) return;
  input?.setActive(true);
  if (ok) ctrl.quit(); else ctrl.resume();
});
document.addEventListener('visibilitychange', () => { if (document.hidden) pauseMenu(); });
for (const b of document.querySelectorAll('#repCtl [data-speed]')) b.addEventListener('click', () => {
  ctrl?.setSpeed(+b.dataset.speed);
  for (const x of document.querySelectorAll('#repCtl [data-speed]')) x.setAttribute('aria-pressed', x === b);
});
addEventListener('keydown', e => { if ((e.code === 'Escape' || e.code === 'KeyP') && ctrl && !modalOpen()) { e.preventDefault(); pauseMenu(); } });

/* ------------------------------------------------------------ zagon */
if (DEBUG) renderDebug($('#debugCard'), ORDER.map(id => ({ id, name: LV[id].name, w: LV[id].w, h: LV[id].h })), runDebug);
if (REPLAY) runReplay(REPLAY);
else if (DEMO) runDemo(DEMO);
else showMenu();
