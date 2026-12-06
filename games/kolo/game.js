/* =====================================================================
   KAMNITO KOLO — vstop: hub, meni, načini (Pot, Nadaljuj od odseka, Moderna vožnja, Dnevna proga, Vadba),
   nagrade, napredek online, ghost, posnetek (?replay=zadnji|dnevni|<koda>), ?demo=1 (bot vozi), ?debug=1.
   ===================================================================== */
import { hub, ui } from '../../shared/hub.js';
import * as S from '../../shared/storage.js';
import { applyCrt, loadingStripes, reducedMotion } from '../../shared/retro/crt.js';
import { play } from './engine.js';
import { createInput } from './input.js';
import { IN } from './sim.js';
import * as A from './audio.js';
import { startCloud, NSEC } from './cloud.js';
import { SECTIONS } from './sections/index.js';
import { W, H, HUD_H, METER } from './balance.js';
import { xpFor, dailyBoard, dailyBoardPoints, framesToMs, fmtTime } from './score.js';
import { fromCode, toCode, VERSION, MAX_GHOST } from './replay.js';
import { ACH, drawTitle, renderAch, renderSections, resultsHtml, renderDebug, fmt } from './ui-game.js';

const GAME = 'kolo';
const Q = new URLSearchParams(location.search);
const DEBUG = Q.get('debug') === '1', DEMO = Q.get('demo') === '1', REPLAY = Q.get('replay');
const $ = s => document.querySelector(s);
const REDUCED = reducedMotion();

await hub.init({ gameId: GAME });
ui.header({ title: 'Kamnito kolo' });
await startCloud(hub);

/* ------------------------------------------------------------ stanje (lokalno = predpomnilnik, online prek cloud.js) */
const uid = () => hub.userId || 'anon';
const key = k => `${GAME}:${k}:${uid()}`;
const get = (k, d) => S.load(key(k), d) ?? d;
const set = (k, v) => S.save(key(k), v);
const OPT_KEY = `${GAME}:opt`;
const opt = { sound: true, crt: true, tape: true, swap: false, ghost: true, ...(S.load(OPT_KEY, {}) || {}) };
const saveOpt = () => S.save(OPT_KEY, opt);
A.setMuted(!opt.sound);

let have = new Set();
async function unlock(k) {
  if (have.has(k)) return;
  have.add(k);
  const a = ACH.find(x => x.key === k);
  await hub.unlock(k, { title: a.title, icon: a.icon });
}

const LABELS = { pot: 'Pot', nadaljuj: 'Nadaljuj', moderna: 'Moderna vožnja', dnevna: 'Dnevna proga', vadba: 'Vadba' };
const msShow = v => fmtTime(v);

/* ------------------------------------------------------------ meni */
let titleRaf = 0;
function animateTitle() {
  cancelAnimationFrame(titleRaf);
  let f = 0;
  const tick = () => { drawTitle($('#titleCv'), f++, REDUCED); if (!REDUCED) titleRaf = requestAnimationFrame(tick); };
  tick();
}

async function renderMenu() {
  const reach = get('reach', 1), best = get('best', 0), modern = get('modern', null);
  $('#potBest').textContent = best ? `rekord ${fmt(best)}` : '';
  $('#modernBest').textContent = modern ? fmtTime(framesToMs(modern.t)) : '';
  $('#btnCont').textContent = reach > 1 ? `Nadaljuj od odseka ${reach}` : 'Nadaljuj od odseka (najprej končaj 1. odsek)';
  $('#btnCont').disabled = reach <= 1;
  const day = hub.dailySeed(), d = get('daily', null);
  const played = d && d.day === day;
  $('#dailyState').textContent = played ? (d.done ? `danes ${fmt(d.score)}` : 'poskus porabljen') : 'prvi poskus šteje';
  $('#btnDaily').textContent = played ? 'Vadi dnevno progo' : 'Dnevna proga';
  const rep = get('dayrep', null);
  $('#dailyInfo').innerHTML = rep?.rep ? `<a href="?replay=dnevni${hub.offline ? '&offline=1' : ''}">▶ Posnetek dnevnega teka (${fmt(rep.score)} točk, ${rep.day})</a>` : '';
  $('#prSec').innerHTML = SECTIONS.map(S2 => `<option value="${S2.n}" ${S2.n > reach ? 'disabled' : ''}>${S2.n}. ${S2.name}${S2.boss ? ' (šef)' : ''}${S2.n > reach ? ' 🔒' : get('ghost' + S2.n, null) ? ' 👻' : ''}</option>`).join('');
  $('#prSec').value = String(Math.min(reach, NSEC));
  $('#optSound').checked = opt.sound; $('#optCrt').checked = opt.crt; $('#optTape').checked = opt.tape; $('#optSwap').checked = opt.swap; $('#optGhost').checked = opt.ghost;
  have = new Set((await hub.getAchievements()).map(a => a.key));
  renderAch($('#achList'), have);
  renderSections($('#secStats'), get('secs', {}), { runs: 0, meters: 0, sections: 0, bosses: 0, ...get('stats', {}) }, reach, get('boss', false), modern);
}

let boardView = null;
function renderBoard() {
  boardView = ui.leaderboard($('#board'), {
    title: 'Lestvica',
    tabs: [
      { label: 'Pot', seed: 'pot', period: 'all' },
      { label: 'Dnevna', seed: hub.dailySeed(), period: 'today', format: v => fmt(dailyBoardPoints(v)) + ' točk' },
      { label: 'Moderna', seed: 'moderna', period: 'all', order: 'asc', format: msShow },
      ...SECTIONS.map(S2 => ({ label: String(S2.n), seed: 'odsek:' + S2.n, period: 'all', order: 'asc', format: msShow })),
    ],
    format: v => fmt(v) + ' točk',
  });
}

function showScreen(id) {
  for (const k of ['menu', 'play']) $('#' + k).classList.toggle('mg-hidden', k !== id);
  if (id !== 'play') document.body.classList.remove('kl-playing');
}
function showMenu() {
  showScreen('menu');
  animateTitle();
  renderMenu();
  if (!boardView) renderBoard(); else boardView.refresh?.();
}

/* ------------------------------------------------------------ igralno polje: celoštevilsko merilo */
const isTouch = () => matchMedia('(hover: none), (pointer: coarse)').matches;
function fit() {
  const touch = isTouch(), land = touch && innerWidth > innerHeight;
  document.body.classList.toggle('kl-touch', touch);
  document.body.classList.toggle('kl-land', land);
  document.body.classList.toggle('kl-swap', !!opt.swap);
  const dpr = window.devicePixelRatio || 1;
  const top = $('#wrap').getBoundingClientRect().top + scrollY;
  const aw = Math.max(W, (land ? innerWidth - 2 * 110 : ($('#wrap').clientWidth || innerWidth)) - (land ? 8 : 4));
  const ah = Math.max(H, innerHeight - Math.max(land ? 4 : 40, top) - (touch && !land ? 100 : 0) - (land ? 6 : 28) - ($('#repCtl').classList.contains('mg-hidden') ? 0 : 36));
  const border = innerWidth <= 700 || land ? 6 : 16;
  const k = Math.max(1, Math.floor(Math.min((aw - border) * dpr / W, (ah - border) * dpr / (H + HUD_H))));
  const css = v => (v * k / dpr) + 'px';
  $('#cv').style.width = css(W); $('#cv').style.height = css(H);
  $('#hud').style.width = css(W); $('#hud').style.height = css(HUD_H);
}
addEventListener('resize', () => { if (!$('#play').classList.contains('mg-hidden')) fit(); });

let ctrl = null, input = null;

/** Posnetek odseka (ghost) za odsek n, če je vklopljen. */
const ghostFor = n => (opt.ghost ? get('ghost' + n, null) : null);

/**
 * Začni tek. mode: 'pot' | 'nadaljuj' | 'moderna' | 'dnevna' | 'vadba'; o: { start, seed, inf, slow, bot, replay, debug, god, … }
 */
async function start(mode, o = {}) {
  A.unlock();
  cancelAnimationFrame(titleRaf);
  showScreen('play');
  document.body.classList.add('kl-playing');
  scrollTo(0, 0);
  $('#modeLbl').textContent = o.replay ? 'Posnetek' : o.bot ? 'Demo' : o.debug ? 'Debug · ' + LABELS[mode] : LABELS[mode] + (mode === 'nadaljuj' ? ` od ${o.start}` : '') + (o.dailyRetry ? ' (vadba)' : '');
  $('#repCtl').classList.toggle('mg-hidden', !o.replay && !o.bot);
  applyCrt($('#stage'), { crt: opt.crt }, 'kl');
  $('#btnMute').textContent = opt.sound ? '🔊' : '🔇';
  fit();
  if (opt.tape) await loadingStripes($('#border'), 900);
  if (opt.sound && !o.silent) A.playSong('title');
  input = createInput({ buttons: { [IN.SLOW]: $('#bSlow'), [IN.FAST]: $('#bFast'), [IN.JUMP]: $('#bJump'), [IN.DUCK]: $('#bDuck') } });
  const live = { secStart: 0 };
  ctrl = play({
    canvas: $('#cv'), hud: $('#hud'), seed: o.seed, mode, start: o.start || 1, inf: !!o.inf, god: !!o.god, skipTo: o.skipTo ?? null,
    input: input.mask, replay: o.replay || null, bot: !!o.bot, sound: opt.sound && !o.silent,
    reduced: REDUCED, hitboxes: !!o.hitboxes, arcs: !!o.arcs, speed: o.speed || (o.slow ? 0.75 : 1), best: get('best', 0),
    label: o.replay ? 'POSNETEK' : o.bot ? 'DEMO' : '',
    ghostFor: o.replay || o.bot || o.debug ? null : ghostFor,
    onEvent: (ev, s) => liveEvent(ev, s, o, live),
    onSection: (rec, srep, s) => onSection(rec, srep, s, mode, o, live),
  });
  if (DEBUG) window.__kl = ctrl;   // ?debug=1: pregled stanja v konzoli
  const res = await ctrl.promise;
  ctrl = null;
  input.destroy(); input = null;
  A.stopSong();
  return res;
}

/** Dosežki med igro (le pravi teki). */
function liveEvent(ev, s, o) {
  if (o.replay || o.bot || o.debug) return;
  if (ev.t === 'bossDown') unlock('zar');
}

/** Konec odseka: najboljši čas, točke, ghost, dosežki (le pravi teki). */
function onSection(rec, srep, s, mode, o, live) {
  const pts = s.score - live.secStart;
  live.secStart = s.score;
  if (o.replay || o.bot || o.debug || mode === 'dnevna') return;
  const n = rec.n;
  if (n === 1) unlock('prvi-metri');
  if (rec.clean) {
    if (n === 2) unlock('zelvji-most');
    if (n === 4) unlock('skozi-temo');
    if (n === 5) unlock('ubezal');
  }
  if (rec.noBrake) unlock('brez-zavore');
  const secs = { ...get('secs', {}) };
  const cur = secs[n] || { t: 0, s: 0, c: false };
  const ranked = mode === 'pot' || mode === 'nadaljuj';
  secs[n] = { t: rec.clean && ranked ? (cur.t ? Math.min(cur.t, rec.frames) : rec.frames) : cur.t, s: Math.max(cur.s, pts), c: cur.c || rec.clean };
  set('secs', secs);
  if (rec.clean && ranked) hub.submitScore(framesToMs(rec.frames), { seed: 'odsek:' + n, meta: { pts } }).catch(() => {});
  // ghost: najboljši čist tek odseka (Pot, Nadaljuj, Moderna ali Vadba)
  if (rec.clean && srep.inputs.length <= MAX_GHOST) {
    const g = get('ghost' + n, null);
    if (!g || srep.frames < g.frames) set('ghost' + n, srep);
  }
}

async function pauseMenu() {
  if (!ctrl || ctrl.sim.over) return;
  ctrl.pause(); input?.setActive(false);
  const v = await ui.modal({ title: 'Premor', html: '<p>Igra stoji. → hitreje, ← zavora, ↑ skok, ↓ sklon.</p>',
    actions: [{ label: 'Prekini tek', value: 'quit' }, { label: 'Nadaljuj', value: 'go', kind: 'primary' }] });
  if (!ctrl) return;
  input?.setActive(true);
  if (v === 'quit') ctrl.quit(); else ctrl.resume();
}

/* ------------------------------------------------------------ načini */
const rid = p => p + ':' + Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36);

async function playPot() { const res = await start('pot', { seed: rid('pot') }); await finishRun('pot', res, {}); }
async function playContinue() {
  const n = Math.max(1, Math.min(NSEC, get('reach', 1)));
  const res = await start('nadaljuj', { seed: rid('nad'), start: n });
  await finishRun('nadaljuj', res, { start: n });
}
async function playModern() { const res = await start('moderna', { seed: rid('mod') }); await finishRun('moderna', res, {}); }
async function playDaily() {
  const day = hub.dailySeed(), d = get('daily', null);
  const first = !(d && d.day === day);
  if (first) set('daily', { day, done: false, score: 0, frames: 0 });   // poskus je porabljen ob začetku (velja na vseh napravah)
  const res = await start('dnevna', { seed: day, dailyRetry: !first });
  await finishRun('dnevna', res, { first, day });
}
async function playPractice(n, slow, inf) {
  const res = await start('vadba', { seed: rid('vadba'), start: n, slow, inf });
  await finishRun('vadba', res, { start: n, slow, inf });
}

/** Napredek, nagrade, lestvice, rezultati. */
async function finishRun(mode, res, ctx) {
  const s = res.sim, sum = res.summary, score = s.score;
  S.save(`${GAME}:last:${uid()}`, res.rep);   // zadnji posnetek (lokalno, ?replay=zadnji)
  if (mode !== 'vadba') {
    const top = Math.min(NSEC, Math.max(sum.section, ...sum.log.map(l => Math.min(NSEC, l.n + 1))));
    if (mode !== 'dnevna') set('reach', Math.max(get('reach', 1), top));
  }
  if (sum.boss && mode !== 'dnevna') set('boss', true);
  const st = { runs: 0, meters: 0, sections: 0, bosses: 0, ...get('stats', {}) };
  st.runs++; st.meters += sum.meters; st.sections += sum.sectionsDone; st.bosses += sum.boss ? 1 : 0;
  set('stats', st);
  if (st.meters >= 100000) await unlock('kolar');
  if (sum.fruits >= 10) await unlock('sadjar');

  let xp = 0, extra = '';
  if (mode === 'vadba') {
    extra = '<p class="mg-center mg-small mg-muted">Vadba: brez lestvice in kovancev (najboljši čas in ghost odseka se vseeno shranita).</p>';
  } else if (mode === 'dnevna' && !ctx.first) {
    extra = '<p class="mg-center mg-small mg-muted">Danes si dnevno progo že odpeljal — ta poskus je bil vadba (ne šteje za lestvico).</p>';
  } else {
    const daily = mode === 'dnevna';
    const won = daily ? s.won : sum.sectionsDone >= 1;
    if (daily) {
      set('daily', { day: ctx.day, done: true, score, frames: sum.frames });
      if (s.won) await unlock('dnevni');
      const prev = get('dayrep', null);
      if (JSON.stringify(res.rep).length <= 9000 && (!prev || prev.day !== ctx.day || score > prev.score)) set('dayrep', { day: ctx.day, score, rep: res.rep });
      await hub.submitScore(dailyBoard(score, sum.frames), { seed: ctx.day, meta: { score, frames: sum.frames, sections: sum.sectionsDone } });
    } else if (mode === 'pot') {
      await hub.submitScore(score, { seed: 'pot', meta: { section: sum.section, sections: sum.sectionsDone, falls: sum.falls } });
      if (score > get('best', 0)) set('best', score);
      if (s.won && sum.falls === 0) await unlock('cista-pot');
    } else if (mode === 'moderna' && s.won) {
      const ms = framesToMs(sum.frames);
      await hub.submitScore(ms, { seed: 'moderna', meta: { falls: sum.falls } });
      const m = get('modern', null);
      if (!m || sum.frames < m.t) set('modern', { t: sum.frames, falls: sum.falls });
    }
    ({ granted: xp } = await hub.awardXp(xpFor({ sections: sum.sectionsDone, boss: sum.boss, daily: daily && s.won }),
      daily ? 'kamnito kolo: dnevna proga' : 'kamnito kolo'));
    (async () => {
      await hub.reportGame({ won, players: 1, score, daily });
      if (sum.sectionsDone) await hub.reportEvent('kolo:section', 1, { times: Math.min(100, sum.sectionsDone) });
      if (sum.boss) await hub.reportEvent('kolo:boss', 1);
      const clean = sum.log.filter(l => l.clean).length;
      if (clean) await hub.reportEvent('kolo:clean', 1, { times: Math.min(100, clean) });
      const hm = Math.floor(sum.meters / 100);
      if (hm) await hub.reportEvent('kolo:meters', 100, { times: Math.min(100, hm) });
      await hub.reportEvent('kolo:score', score);
    })().catch(e => console.warn('reportGame:', e.message));
    if (daily) {
      try {
        const top = await hub.getLeaderboard({ seed: ctx.day, limit: 100, period: 'today' });
        const rank = top.findIndex(x => x.user_id === hub.userId) + 1;
        if (rank) extra = `<p class="mg-center">Danes si <b>${rank}.</b> od ${top.length}.</p>`;
      } catch { /* brez lestvice */ }
    } else if (mode === 'nadaljuj') extra = '<p class="mg-center mg-small mg-muted">»Nadaljuj od odseka« ne gre na lestvico Poti — šteje pa za lestvice posameznih odsekov.</p>';
    else if (mode === 'moderna') extra = s.won ? `<p class="mg-center">Skupni čas <b>${fmtTime(framesToMs(sum.frames))}</b> · padcev <b>${sum.falls}</b></p>` : '<p class="mg-center mg-small mg-muted">Moderna vožnja šteje za lestvico, ko prevoziš vseh 6 odsekov.</p>';
  }
  const title = mode === 'vadba' ? 'Vadba' : mode === 'dnevna' ? 'Dnevna proga' : s.won ? (mode === 'moderna' ? 'Moderna vožnja končana!' : 'Žar je spet doma!') : 'Konec vožnje';
  const v = await ui.results([{ ...(hub.profile || {}), id: hub.userId, score, scoreText: mode === 'moderna' && s.won ? fmtTime(framesToMs(sum.frames)) : fmt(score) + ' točk', xp }], {
    title, again: 'Še enkrat', extraHtml: resultsHtml(sum, extra),
  });
  if (v === 'again') {
    if (mode === 'pot') return playPot();
    if (mode === 'nadaljuj') return playContinue();
    if (mode === 'moderna') return playModern();
    if (mode === 'dnevna') return playDaily();
    return playPractice(ctx.start, ctx.slow, ctx.inf);
  }
  showMenu();
}

/* ------------------------------------------------------------ posnetek, demo, debug */
/** Retro predvajalnik: code = 'zadnji' | 'dnevni' | koda | objekt posnetka. */
async function playReplay(code) {
  let rep = null;
  if (code && typeof code === 'object') rep = code;
  else if (code === 'zadnji') rep = S.load(`${GAME}:last:${uid()}`, null);
  else if (code === 'dnevni') rep = get('dayrep', null)?.rep || null;
  else rep = fromCode(code);
  if (rep && rep.v !== VERSION) rep = null;
  if (!rep) { await ui.modal({ title: 'Posnetek', html: '<p>Posnetka ni (ali ni veljaven).</p>' }); return showMenu(); }
  const res = await start(rep.mode, { seed: rep.seed, start: rep.start, inf: rep.inf, replay: rep.inputs });
  const same = res.sim.score === rep.score;
  const v = await ui.modal({
    title: 'Posnetek predvajan',
    html: `<p>Rezultat predvajanja: <b>${fmt(res.sim.score)} točk</b> (shranjeno: ${fmt(rep.score)}) — ${same ? 'ujema se ✓' : 'NE ujema se ✗'}.</p>
      <p class="mg-small mg-muted">Povezava za deljenje: <input class="mg-input" readonly value="${location.origin + location.pathname}?replay=${toCode(rep)}" style="width:100%"></p>`,
    actions: [{ label: 'Še enkrat', value: 'again' }, { label: 'Meni', value: 'menu', kind: 'primary' }],
  });
  if (v === 'again') return playReplay(code);
  history.replaceState(null, '', location.pathname + (hub.offline ? '?offline=1' : ''));
  showMenu();
}

async function playDemo() {
  const n = +Q.get('odsek') || 0;   // ?demo=1&odsek=N: bot vozi le odsek N (preizkus)
  for (;;) {
    const res = await start(n ? 'vadba' : 'pot', { seed: rid('demo'), start: n || 1, inf: !!n, bot: true, silent: true });
    if (res.quit) break;
  }
  showMenu();
}

async function playDebug(o) {
  const res = await start(o.mode, { ...o, debug: true });
  await ui.modal({ title: 'Debug tek', html: resultsHtml(res.summary, `<p class="mg-center">${fmt(res.sim.score)} točk · ${res.sim.frame} sličic</p>`) });
  showMenu();
}

/* ------------------------------------------------------------ dogodki */
$('#btnPot').addEventListener('click', () => { A.sfx('click'); playPot(); });
$('#btnCont').addEventListener('click', () => { A.sfx('click'); playContinue(); });
$('#btnModern').addEventListener('click', () => { A.sfx('click'); playModern(); });
$('#btnDaily').addEventListener('click', () => { A.sfx('click'); playDaily(); });
$('#btnPractice').addEventListener('click', () => {
  const n = +$('#prSec').value || 1;
  if (n > get('reach', 1)) return ui.toast('Ta odsek moraš najprej doseči na Poti.', { icon: '🔒' });
  playPractice(n, $('#prSlow').checked, $('#prInf').checked);
});
$('#optSound').addEventListener('change', e => { opt.sound = e.target.checked; A.setMuted(!opt.sound); saveOpt(); });
$('#optCrt').addEventListener('change', e => { opt.crt = e.target.checked; saveOpt(); });
$('#optTape').addEventListener('change', e => { opt.tape = e.target.checked; saveOpt(); });
$('#optSwap').addEventListener('change', e => { opt.swap = e.target.checked; saveOpt(); });
$('#optGhost').addEventListener('change', e => { opt.ghost = e.target.checked; saveOpt(); });
$('#btnMute').addEventListener('click', () => {
  opt.sound = !opt.sound; saveOpt(); A.setMuted(!opt.sound); A.unlock();
  $('#btnMute').textContent = opt.sound ? '🔊' : '🔇';
  if (opt.sound && ctrl && !ctrl.paused && (ctrl.sim.phase === 'ride' || ctrl.sim.phase === 'boss')) A.playSong(ctrl.sim.boss ? 'boss' : A.rideSong(ctrl.sim.sec.theme));
});
$('#btnPause').addEventListener('click', pauseMenu);
document.addEventListener('visibilitychange', () => {
  if (document.hidden && ctrl && !ctrl.sim.over && !document.querySelector('.mg-modal-back')) pauseMenu();
});
for (const b of document.querySelectorAll('#repCtl [data-speed]')) b.addEventListener('click', () => {
  ctrl?.setSpeed?.(+b.dataset.speed);
  document.querySelectorAll('#repCtl [data-speed]').forEach(x => x.setAttribute('aria-pressed', x === b));
});
$('#btnQuit').addEventListener('click', async () => {
  if (!ctrl) return;
  ctrl.pause(); input?.setActive(false);
  const ok = await ui.confirm('Prekineš vožnjo? Točke do zdaj se štejejo.', { danger: true });
  if (!ctrl) return;
  input?.setActive(true);
  if (ok) ctrl.quit(); else ctrl.resume();
});
addEventListener('keydown', e => {
  if ((e.code === 'Escape' || e.code === 'KeyP') && ctrl && !document.querySelector('.mg-modal-back')) { e.preventDefault(); pauseMenu(); }
});

/* ------------------------------------------------------------ zagon */
if (DEBUG) renderDebug($('#debugCard'), o => playDebug(o));
void METER;
if (REPLAY) playReplay(REPLAY);
else if (DEMO) playDemo();
else showMenu();
