/* =====================================================================
   POT V SVETIŠČE — vstop: hub, meni, načini (Pustolovščina, Dnevni izziv, Trening), nagrade, posnetek,
   ?debug=1 (drsniki), ?demo=1 (bot igra), ?replay=zadnji|dnevni|<koda> (predvajanje posnetka).
   ===================================================================== */
import { hub, ui } from '../../shared/hub.js';
import { postaviMeni } from '../../shared/meni.js';
import * as S from '../../shared/storage.js';
import { play } from './engine.js';
import { createInput } from './input.js';
import { applyCrt, loadingStripes, reducedMotion } from '../../shared/retro/crt.js';
import * as A from './audio.js';
import { startCloud, unlockedIds, doneIds } from './cloud.js';
import { TRIALS, CLASSIC } from './trials/index.js';
import { opremaIz } from './oprema.js';
import { BRIDGE_FAST, FPS } from './balance.js';
import { xpFor } from './score.js';
import { fromCode, toCode } from './replay.js';
import { ACH, drawTitle, renderHeroPick, renderAch, renderFails, resultsHtml, renderDebug, fmt } from './ui-game.js';

const GAME = 'svetisce';
const Q = new URLSearchParams(location.search);
const DEBUG = Q.get('debug') === '1', DEMO = Q.get('demo') === '1', REPLAY = Q.get('replay');
const $ = s => document.querySelector(s);
const REDUCED = reducedMotion();

await hub.init({ gameId: GAME });
ui.header({ title: 'Pot v svetišče' });
await startCloud(hub);

/* ------------------------------------------------------------ stanje (lokalno = predpomnilnik, online prek cloud.js) */
const uid = () => hub.userId || 'anon';
const key = k => `${GAME}:${k}:${uid()}`;
const get = (k, d) => S.load(key(k), d) ?? d;
const set = (k, v) => S.save(key(k), v);
const OPT_KEY = `${GAME}:opt`;
const opt = { sound: true, crt: true, curve: false, hero: 'a', ...(S.load(OPT_KEY, {}) || {}) };
const saveOpt = () => S.save(OPT_KEY, opt);
A.setMuted(!opt.sound);

/** Moja oprema iz trgovine (samo videz). */
const gear = () => opremaIz(hub.profile?.equipped);
const unlocked = () => unlockedIds(get('reach', 0), get('seen', []));
const opravljene = () => doneIds({ reach: get('reach', 0), practice: get('practice', []), done: get('done', []) });
/** Zapis iz 1. dela še nima seznama opravljenih: takrat je bil vsak končan krog klasična pot. */
function prenesiOpravljene() {
  if (get('done', null)) return;
  set('done', doneIds({ reach: get('reach', 0), rounds: get('stats', {})?.rounds | 0, practice: get('practice', []) }));
}

const achDef = k => ACH.find(a => a.key === k);
let have = new Set();
async function unlock(k) {
  if (have.has(k)) return;
  have.add(k);
  await hub.unlock(k, { title: achDef(k).title, icon: achDef(k).icon });
}

/* ------------------------------------------------------------ meni */
let titleRaf = 0;
function animateTitle() {
  cancelAnimationFrame(titleRaf);
  let f = 0;
  const cv = $('#titleCv'), g = gear();
  const tick = () => { drawTitle(cv, f++, REDUCED, opt.hero, g); if (!REDUCED) titleRaf = requestAnimationFrame(tick); };
  tick();
}

const meni = postaviMeni($('#nacini'), {
  igraj: { id: 'btnAdv', opis: '', klik: () => { A.sfx('click'); playAdventure(); } },
  nacini: [
    { nacin: 'dnevni', opis: 'Vsi imajo danes iste pasti in ritme.', panel: '#pDnevni' },
    { nacin: 'trening', opis: 'Katerakoli že dosežena preizkušnja. Ne šteje na lestvico.', panel: '#pTrening' },
  ],
});
async function renderMenu() {
  prenesiOpravljene();
  const open = unlocked(), maxRound = get('round', 1), best = get('best', 0);
  meni.igraj({ opis: `Sedem preizkušenj na krog, 3 življenja${best ? ` · rekord ${fmt(best)}` : ''}` });
  // dnevni pohod
  const day = hub.dailySeed(), d = get('daily', null);
  const playedToday = d && d.day === day;
  $('#dailyState').textContent = playedToday ? (d.done ? `danes ${fmt(d.score)}` : 'poskus porabljen') : 'prvi poskus šteje';
  meni.stanje('dnevni', $('#dailyState').textContent, !playedToday);
  $('#btnDaily').textContent = playedToday ? 'Ponovi za trening' : 'Začni dnevni izziv';
  const rep = get('replay', null);
  $('#dailyInfo').innerHTML = rep?.rep ? `<a href="?replay=dnevni${hub.offline ? '&offline=1' : ''}">▶ Posnetek najboljšega pohoda (${fmt(rep.score)} točk, ${rep.day})</a>` : '';
  // vadba: dosežene preizkušnje in krogi
  $('#prTrial').innerHTML = TRIALS.map((m, i) => { const zaklep = !open.includes(m.id); return `<option value="${i}" ${zaklep ? 'disabled' : ''}>${i + 1}. ${m.name}${zaklep ? ' 🔒' : ''}</option>`; }).join('');
  $('#prDone').textContent = `Opravljene: ${opravljene().length} od ${TRIALS.length}`;
  $('#prRound').innerHTML = Array.from({ length: Math.min(9, maxRound) }, (_, i) => `<option value="${i + 1}">${i + 1}. krog${i ? ` (hitreje)` : ''}</option>`).join('');
  // nastavitve
  const pick = id => { opt.hero = id; saveOpt(); renderHeroPick($('#heroPick'), opt.hero, pick, gear()); animateTitle(); };
  renderHeroPick($('#heroPick'), opt.hero, pick, gear());
  $('#shopLink').href = `../../shop.html${hub.offline ? '?offline=1' : ''}#igre:svetisce`;
  $('#optSound').checked = opt.sound; $('#optCrt').checked = opt.crt; $('#optCurve').checked = opt.curve;
  // dosežki in statistika
  have = new Set((await hub.getAchievements()).map(a => a.key));
  renderAch($('#achList'), have);
  renderFails($('#failStats'), get('fails', {}), { runs: 0, trials: 0, rounds: 0, clean: 0, ...get('stats', {}) });
}

let boardView = null;
function renderBoard() {
  boardView = ui.leaderboard($('#board'), {
    title: 'Lestvica',
    tabs: [{ label: 'Dnevni izziv', seed: hub.dailySeed(), period: 'today' }, { label: 'Pustolovščina', seed: 'pustolovscina', period: 'all' }],
    format: s => fmt(s) + ' točk',
  });
}

function showMenu() {
  document.body.classList.remove('sv-playing');
  $('#play').classList.add('mg-hidden');
  $('#menu').classList.remove('mg-hidden');
  animateTitle();
  renderMenu();
  if (!boardView) renderBoard(); else boardView.refresh?.();
}

/* ------------------------------------------------------------ igralno polje */
function fit() {
  const dpr = window.devicePixelRatio || 1;
  const wrap = $('#wrap');
  const narrow = innerWidth <= 700, land = matchMedia('(orientation: landscape) and (max-height: 520px)').matches;
  const padW = land ? 2 * 100 : 0, padH = narrow && !land ? 110 : 0;
  const aw = Math.max(320, (wrap.clientWidth || innerWidth) - padW - 24);
  const top = $('#play').getBoundingClientRect().top + scrollY;
  const ah = Math.max(200, land ? innerHeight - 14 : innerHeight - Math.min(top, 140) - 60 - padH);
  const k = Math.max(1, Math.floor(Math.min(aw * dpr / 320, ah * dpr / 200)));
  const cv = $('#cv');
  cv.style.width = (320 * k / dpr) + 'px';
  cv.style.height = (200 * k / dpr) + 'px';
}
addEventListener('resize', () => { if (!$('#play').classList.contains('mg-hidden')) fit(); });

let ctrl = null, input = null;

/**
 * Začni tek. mode: 'adventure' | 'daily' | 'practice'; o: { trial, round, seed, bot, replay, debug }
 */
async function start(mode, o = {}) {
  A.unlock();
  cancelAnimationFrame(titleRaf);
  $('#menu').classList.add('mg-hidden');
  $('#play').classList.remove('mg-hidden');
  document.body.classList.add('sv-playing');
  scrollTo(0, 0);
  const labels = { adventure: 'Pustolovščina', daily: 'Dnevni izziv', practice: 'Trening' };
  $('#modeLbl').textContent = o.replay ? 'Posnetek' : o.bot ? 'Demo' : o.debug ? 'Debug · ' + labels[mode] : labels[mode] + (o.dailyRetry ? ' (trening)' : '');
  applyCrt($('#stage'), opt);
  $('#btnMute').textContent = opt.sound ? '🔊' : '🔇';
  fit();
  await loadingStripes($('#border'), 1000);
  if (opt.sound && !o.silent) A.playSong('title');
  input = createInput({ buttons: [...document.querySelectorAll('.sv-key')] });
  ctrl = play({
    canvas: $('#cv'), seed: o.seed, mode, round: o.round || 1, trial: o.trial || 0,
    input: input.mask, replay: o.replay || null, bot: !!o.bot,
    v: o.v, gear: gear(), hero: opt.hero, reduced: REDUCED, hitboxes: !!o.hitboxes, god: !!o.god, speed: o.speed || 1,
    label: o.replay ? 'POSNETEK' : o.bot ? 'DEMO' : '', sound: opt.sound,
    onEvent: (ev, r) => liveEvent(ev, r, o),
  });
  const res = await ctrl.promise;
  ctrl = null;
  input.destroy(); input = null;
  A.stopSong();
  return res;
}

/** Dosežki med igro (le pravi teki). */
const runFlags = { bridgeFast: false, memory: false, clean: 0, third: false };
function liveEvent(ev, r, o) {
  if (o.replay || o.bot || o.debug) return;
  if (ev.t === 'clear' && ev.id === 'most' && ev.frames < BRIDGE_FAST * FPS) runFlags.bridgeFast = true;
  if (ev.t === 'clear' && ev.id === 'vrata' && ev.round >= 3 && ev.clean) runFlags.memory = true;
  if (ev.t === 'round' && ev.clean) { runFlags.clean++; if (ev.round >= 3) runFlags.third = true; }
}

async function pauseMenu() {
  if (!ctrl || ctrl.run.over) return;
  ctrl.pause(); input?.setActive(false);
  const v = await ui.modal({ title: 'Pavza', html: '<p>Igra stoji. Tipke: ← → hoja, ↑ skok, ↓ počep.</p>',
    actions: [{ label: 'Prekini tek', value: 'quit' }, { label: 'Nadaljuj', value: 'go', kind: 'primary' }] });
  if (!ctrl) return;
  input?.setActive(true);
  if (v === 'quit') ctrl.quit(); else ctrl.resume();
}

/* ------------------------------------------------------------ načini */
async function playAdventure() {
  Object.assign(runFlags, { bridgeFast: false, memory: false, clean: 0, third: false });
  const seed = 'pust:' + Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36);
  const res = await start('adventure', { seed });
  await finishRun('adventure', res, { seed });
}

async function playDaily() {
  Object.assign(runFlags, { bridgeFast: false, memory: false, clean: 0, third: false });
  const day = hub.dailySeed();
  const d = get('daily', null);
  const first = !(d && d.day === day);
  if (first) set('daily', { day, done: false, score: 0, frames: 0, clean: false });   // poskus je porabljen ob začetku
  const res = await start('daily', { seed: day, dailyRetry: !first });
  await finishRun('daily', res, { first, day });
}

async function playPractice(trial, round) {
  Object.assign(runFlags, { bridgeFast: false, memory: false, clean: 0, third: false });
  const seed = 'vadba:' + Date.now().toString(36);
  const res = await start('practice', { seed, trial, round });
  await finishRun('practice', res, { trial, round });
}

/** Nagrade, napredek, lestvica, rezultati. */
async function finishRun(mode, res, ctx) {
  const r = res.run, score = r.score;
  S.save(`${GAME}:last:${uid()}`, res.rep);   // zadnji posnetek (lokalno, ?replay=zadnji)
  // napredek (online)
  // doseg klasične poti šteje samo v Pustolovščini (1. krog); nabor dnevnega pohoda je premešan, zato velja `seen`
  if (mode !== 'practice') {
    if (mode === 'adventure') set('reach', Math.max(get('reach', 0), r.roundsDone >= 1 ? CLASSIC.length - 1 : r.pos));
    set('seen', [...new Set([...get('seen', []), ...r.seen])]);
    set('round', Math.max(get('round', 1), r.round));
  }
  const fails = { ...get('fails', {}) };
  for (const [id, n] of Object.entries(r.deaths)) fails[id] = (fails[id] | 0) + n;
  set('fails', fails);
  const st = { runs: 0, trials: 0, rounds: 0, clean: 0, ...get('stats', {}) };
  st.runs++; st.trials += r.cleared; st.rounds += r.roundsDone; st.clean += runFlags.clean;
  set('stats', st);

  // dosežki
  if (r.cleared >= 1) await unlock('pot');
  if (r.roundsDone >= 1 || r.log.some(l => l.id === 'vrata')) await unlock('vrata');
  if (mode !== 'practice' && r.round >= 2) await unlock('drugi-krog');
  if (runFlags.clean > 0) await unlock('brez-napake');
  if (runFlags.bridgeFast) await unlock('most-hitro');
  if (runFlags.memory) await unlock('spomin');
  if (runFlags.third) await unlock('tretji-cist');
  set('done', [...new Set([...opravljene(), ...r.log.map(l => l.id)])]);
  if (opravljene().length >= TRIALS.length) await unlock('vse-11');

  let xp = 0, extra = '', counted = false;
  if (mode === 'practice') {
    const k = `${TRIALS[ctx.trial].id}:${ctx.round}`;
    const done = get('practice', []);
    if (r.won && !done.includes(k)) {
      set('practice', [...done, k]);
      ({ granted: xp } = await hub.awardXp(10, 'pot v svetišče: vadba'));
      extra = '<p class="mg-center mg-small">Prvič opravljeno na tej hitrosti: +10 XP.</p>';
    } else extra = '<p class="mg-center mg-small mg-muted">Trening: brez lestvice in kovancev.</p>';
  } else if (mode === 'daily' && !ctx.first) {
    extra = '<p class="mg-center mg-small mg-muted">Danes si dnevni pohod že odigral — ta poskus je bil trening (ne šteje za lestvico).</p>';
  } else {
    counted = true;
    const daily = mode === 'daily';
    const won = r.roundsDone >= 1;
    if (daily) {
      const clean = won && Object.keys(r.deaths).length === 0;
      set('daily', { day: ctx.day, done: true, score, frames: r.frame, clean });
      if (won) await unlock('dnevni');
      const prev = get('replay', null);
      if (!prev || score > prev.score) set('replay', { day: ctx.day, score, rep: res.rep });
      await hub.submitScore(score, { seed: ctx.day, meta: { frames: r.frame, round: r.round, cleared: r.cleared, deaths: r.deaths } });
    } else {
      await hub.submitScore(score, { seed: 'pustolovscina', meta: { round: r.round, cleared: r.cleared, frames: r.frame } });
    }
    if (score > get('best', 0)) set('best', score);
    ({ granted: xp } = await hub.awardXp(xpFor({ trials: r.cleared, rounds: r.roundsDone, daily: daily && won }), daily ? 'pot v svetišče: dnevni pohod' : 'pot v svetišče: pustolovščina'));
    hub.reportGame({ won, players: 1, score, daily })
      .then(() => r.cleared && hub.reportEvent('svetisce:trial', 1, { times: Math.min(100, r.cleared) }))
      .then(() => hub.reportEvent('svetisce:run', r.cleared))
      .then(() => hub.reportEvent('svetisce:round', r.round))
      .then(() => runFlags.clean && hub.reportEvent('svetisce:clean', 1, { times: runFlags.clean }))
      .then(() => hub.reportEvent('svetisce:score', score))
      .then(() => daily && won && Object.keys(r.deaths).length === 0 && hub.reportEvent('svetisce:daily-clean'))
      .catch(e => console.warn('reportGame:', e.message));
    if (daily) {
      try {
        const top = await hub.getLeaderboard({ seed: ctx.day, limit: 100, period: 'today' });
        const rank = top.findIndex(x => x.user_id === hub.userId) + 1;
        if (rank) extra = `<p class="mg-center">Danes si <b>${rank}.</b> od ${top.length}.</p>`;
      } catch { /* brez lestvice */ }
    }
  }
  const title = mode === 'practice' ? (r.won ? 'Trening: opravljeno' : 'Trening') : mode === 'daily' ? 'Dnevni izziv' : 'Konec pustolovščine';
  const v = await ui.results([{ ...(hub.profile || {}), id: hub.userId, score, scoreText: fmt(score) + ' točk', xp }], {
    title, again: 'Še enkrat', extraHtml: resultsHtml(r, extra + (counted ? '' : '')),
  });
  if (v === 'again') {
    if (mode === 'adventure') return playAdventure();
    if (mode === 'daily') return playDaily();
    return playPractice(ctx.trial, ctx.round);
  }
  showMenu();
}

/* ------------------------------------------------------------ posnetek, demo, debug */
async function playReplay(code) {
  let rep = null;
  if (code === 'zadnji') rep = S.load(`${GAME}:last:${uid()}`, null);
  else if (code === 'dnevni') rep = get('replay', null)?.rep || null;
  else rep = fromCode(code);
  if (!rep) { await ui.modal({ title: 'Posnetek', html: '<p>Posnetka ni (ali ni veljaven).</p>' }); return showMenu(); }
  const res = await start(rep.mode, { seed: rep.seed, round: rep.round, trial: rep.trial, replay: rep.inputs, v: rep.v });
  const same = res.run.score === rep.score;
  const v = await ui.modal({
    title: 'Posnetek predvajan',
    html: `<p>Rezultat predvajanja: <b>${fmt(res.run.score)} točk</b> (shranjeno: ${fmt(rep.score)}) — ${same ? 'ujema se ✓' : 'NE ujema se ✗'}.</p>
      <p class="mg-small mg-muted">Povezava za deljenje: <input class="mg-input" readonly value="${location.origin + location.pathname}?replay=${toCode(rep)}" style="width:100%"></p>`,
    actions: [{ label: 'Še enkrat', value: 'again' }, { label: 'Meni', value: 'menu', kind: 'primary' }],
  });
  if (v === 'again') return playReplay(code);
  history.replaceState(null, '', location.pathname + (hub.offline ? '?offline=1' : ''));
  showMenu();
}

async function playDemo() {
  for (;;) {
    const res = await start('adventure', { seed: 'demo:' + Date.now().toString(36), bot: true, silent: true });
    if (res.quit) break;
  }
  showMenu();
}

async function playDebug(o) {
  const res = await start(o.mode, { ...o, debug: true });
  await ui.modal({ title: 'Debug tek', html: resultsHtml(res.run, `<p class="mg-center">${fmt(res.run.score)} točk · ${res.run.frame} sličic</p>`) });
  showMenu();
}

/* ------------------------------------------------------------ dogodki */
$('#btnDaily').addEventListener('click', () => { A.sfx('click'); playDaily(); });
$('#btnPractice').addEventListener('click', () => {
  const t = +$('#prTrial').value || 0, rr = +$('#prRound').value || 1;
  if (!unlocked().includes(TRIALS[t].id)) return ui.toast('To preizkušnjo moraš najprej doseči v Pustolovščini ali dnevnem pohodu.', { icon: '🔒' });
  playPractice(t, rr);
});
$('#optSound').addEventListener('change', e => { opt.sound = e.target.checked; A.setMuted(!opt.sound); saveOpt(); });
$('#optCrt').addEventListener('change', e => { opt.crt = e.target.checked; saveOpt(); });
$('#optCurve').addEventListener('change', e => { opt.curve = e.target.checked; saveOpt(); });
$('#btnMute').addEventListener('click', () => {
  opt.sound = !opt.sound; saveOpt(); A.setMuted(!opt.sound); A.unlock();
  $('#btnMute').textContent = opt.sound ? '🔊' : '🔇';
  if (opt.sound && ctrl && ctrl.run.phase === 'play') A.playSong('trial');
});
$('#btnPause').addEventListener('click', pauseMenu);
// skrit zavihek: engine sam ustavi igro, tu pokažemo meni z »Nadaljuj«
document.addEventListener('visibilitychange', () => {
  if (document.hidden && ctrl && !ctrl.run.over && !document.querySelector('.mg-modal-back')) pauseMenu();
});
$('#btnQuit').addEventListener('click', async () => {
  if (!ctrl) return;
  ctrl.pause(); input?.setActive(false);
  const ok = await ui.confirm('Prekineš tek? Točke do zdaj se štejejo.', { danger: true });
  if (!ctrl) return;
  input?.setActive(true);
  if (ok) ctrl.quit(); else ctrl.resume();
});
addEventListener('keydown', e => {
  if (e.code === 'Escape' && ctrl && !document.querySelector('.mg-modal-back')) { e.preventDefault(); pauseMenu(); }
});

/* ------------------------------------------------------------ zagon */
if (DEBUG) renderDebug($('#debugCard'), o => playDebug(o));
if (REPLAY) playReplay(REPLAY);
else if (DEMO) playDemo();
else showMenu();
