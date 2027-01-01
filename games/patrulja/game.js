/* =====================================================================
   LETALSKA PATRULJA — vstop: hub, meni, načini (Kampanja, Nadaljuj od nivoja, Dnevni nivo, Vadba), nagrade,
   napredek online, posnetek (?replay=zadnji|dnevni|<koda>), ?demo=1 (bot igra), ?debug=1.
   ===================================================================== */
import { hub, ui } from '../../shared/hub.js';
import { postaviMeni } from '../../shared/meni.js';
import * as S from '../../shared/storage.js';
import { applyCrt, loadingStripes, reducedMotion } from '../../shared/retro/crt.js';
import { play } from './engine.js';
import { createInput } from './input.js';
import * as A from './audio.js';
import { startCloud, farValue, MAXL } from './cloud.js';
import { LEVELS } from './levels/index.js';
import { W, H } from './balance.js';
import { xpFor } from './score.js';
import { fromCode, toCode, MAX_CODE, VERSION } from './replay.js';
import { ACH, drawTitle, renderAch, renderLevels, resultsHtml, renderDebug, fmt } from './ui-game.js';
import { PANEL_W } from './draw.js';
import { skinOf } from './skins.js';
import { initMp } from './mp.js';

const GAME = 'patrulja';
const Q = new URLSearchParams(location.search);
const DEBUG = Q.get('debug') === '1', DEMO = Q.get('demo') === '1', REPLAY = Q.get('replay');
const $ = s => document.querySelector(s);
const REDUCED = reducedMotion();

await hub.init({ gameId: GAME });
ui.header({ title: 'Letalska patrulja' });
await startCloud(hub);

/* ------------------------------------------------------------ stanje (lokalno = predpomnilnik, online prek cloud.js) */
const uid = () => hub.userId || 'anon';
const key = k => `${GAME}:${k}:${uid()}`;
const get = (k, d) => S.load(key(k), d) ?? d;
const set = (k, v) => S.save(key(k), v);
const OPT_KEY = `${GAME}:opt`;
const opt = { sound: true, crt: true, tape: true, sens: 1.2, ...(S.load(OPT_KEY, {}) || {}) };
const saveOpt = () => S.save(OPT_KEY, opt);
A.setMuted(!opt.sound);

let have = new Set();
async function unlock(k) {
  if (have.has(k)) return;
  have.add(k);
  const a = ACH.find(x => x.key === k);
  await hub.unlock(k, { title: a.title, icon: a.icon });
}

/** Dnevna lestvica: točke so vedno večkratnik 50 → ostanek kodira odstotek (enake točke → višji odstotek). */
const dailyBoardScore = (score, pct) => score + Math.min(49, Math.floor(pct / 2.05));
const dailyShow = v => fmt(v - (v % 50)) + ' točk';
/** Lestvica »Najdlje«: vrednost = (krog − 1) · 16 + nivo. */
const farShow = v => { const r = Math.floor((v - 1) / MAXL) + 1, l = ((v - 1) % MAXL) + 1; return `krog ${r} · nivo ${l}`; };
const myEquip = () => hub.profile?.equipped || null;

/* ------------------------------------------------------------ meni */
let titleRaf = 0;
function animateTitle() {
  cancelAnimationFrame(titleRaf);
  let f = 0;
  const tick = () => { drawTitle($('#titleCv'), f++, REDUCED); if (!REDUCED) titleRaf = requestAnimationFrame(tick); };
  tick();
}

const meni = postaviMeni($('#nacini'), {
  igraj: { id: 'btnCamp', opis: '', klik: () => { A.sfx('click'); playCampaign(); }, pod: '#igrajPod' },
  nacini: [
    { nacin: 'dnevni', opis: 'Vsi imajo danes isti nivo, 90 sekund in šef.', panel: '#pDnevni' },
    { nacin: 'nadaljuj', id: 'btnCont', klik: () => { A.sfx('click'); playContinue(); } },
    { nacin: 'prijatelji', opis: 'Skupaj proti armadi, dvoboj ali tekma do 10 igralcev.', panel: '#pSkupaj' },
    { nacin: 'trening', opis: 'Katerikoli odklenjen nivo. Ne šteje na lestvico.', panel: '#pTrening' },
  ],
});
async function renderMenu() {
  const reach = get('reach', 1), best = get('best', 0), far = get('far', null);
  meni.igraj({ opis: `16 nivojev zapored, 3 letala${best ? ` · rekord ${fmt(best)}` : ''}` });
  $('#campFar').textContent = far ? `Najdlje: ${farShow(farValue(far))}` : '';
  const crep = get('camprep', null);
  $('#campRep').innerHTML = crep?.rep ? `<a href="?replay=kampanja${hub.offline ? '&offline=1' : ''}">▶ Posnetek najboljše kampanje (${fmt(crep.score)} točk)</a>` : '';
  meni.stanje('btnCont', reach > 1 ? `nivo ${Math.min(reach, MAXL)}` : 'najprej končaj 1. nivo');
  $('#btnCont').disabled = reach <= 1;
  const day = hub.dailySeed(), d = get('daily', null);
  const played = d && d.day === day;
  $('#dailyState').textContent = played ? (d.done ? `danes ${fmt(d.score)}` : 'poskus porabljen') : 'prvi poskus šteje';
  meni.stanje('dnevni', $('#dailyState').textContent, !played);
  $('#btnDaily').textContent = played ? 'Ponovi za trening' : 'Začni dnevni izziv';
  const rep = get('replay', null);
  $('#dailyInfo').innerHTML = rep?.rep ? `<a href="?replay=dnevni${hub.offline ? '&offline=1' : ''}">▶ Posnetek najboljšega dnevnega teka (${fmt(rep.score)} točk, ${rep.day})</a>` : '';
  $('#prLevel').innerHTML = LEVELS.map(L => `<option value="${L.n}" ${L.n > reach ? 'disabled' : ''}>${L.n}. ${L.name}${L.boss ? ' (šef)' : ''}${L.n > reach ? ' 🔒' : ''}</option>`).join('');
  $('#prLevel').value = String(Math.min(reach, MAXL));
  $('#optSound').checked = opt.sound; $('#optCrt').checked = opt.crt; $('#optTape').checked = opt.tape;
  $('#optSens').value = opt.sens; $('#sensOut').textContent = Number(opt.sens).toFixed(1);
  have = new Set((await hub.getAchievements()).map(a => a.key));
  renderAch($('#achList'), have);
  renderLevels($('#levelStats'), get('levels', {}), { runs: 0, kills: 0, levels: 0, bosses: 0, ...get('stats', {}) }, reach);
}

let boardView = null, boardTab = 0;
/** Ghost (posnetek) za zavihek lestvice: 0 = dnevni, 1 = kampanja. */
const ghostLevel = i => (i === 0 ? 'dnevni:' + hub.dailySeed() : i === 1 ? 'kampanja' : null);
function renderBoard() {
  boardView = ui.leaderboard($('#board'), {
    title: 'Lestvica',
    tabs: [
      { label: 'Dnevni', seed: hub.dailySeed(), period: 'today', format: dailyShow },
      { label: 'Kampanja', seed: 'kampanja', period: 'all' },
      { label: 'Najdlje', seed: 'najdlje', period: 'all', format: farShow },
      { label: 'Co-op', seed: 'coop', period: 'all' },
      ...LEVELS.map(L => ({ label: String(L.n), seed: 'nivo:' + L.n, period: 'all' })),
    ],
    format: s => fmt(s) + ' točk',
    rowHint: () => (ghostLevel(boardTab) ? ' ▶' : ''),
    onRow: row => playGhost(ghostLevel(boardTab), row),
  });
  // ui.leaderboard ne pove aktivnega zavihka → sledimo kliku (pred njegovim osveževanjem)
  $('#board').addEventListener('click', e => { const b = e.target.closest('.mg-tab'); if (b) boardTab = +b.dataset.i; }, true);
}

/** Klik na vrstico dnevne/kampanjske lestvice: predvajaj ghost tega igralca. */
async function playGhost(level, row) {
  if (!level) return ui.toast('Posnetki so na lestvicah Dnevni in Kampanja.', { icon: 'ℹ️' });
  let g = null;
  try { g = await hub.getGhost({ level, userId: row.user_id }); } catch { /* */ }
  const rep = g?.data ? fromCode(g.data) : null;
  if (!rep) return ui.toast(`${row.nickname || 'Igralec'} nima shranjenega posnetka${level === 'kampanja' ? ' (ali je bil tek predolg)' : ''}.`, { icon: '📼' });
  return playReplay(rep, { who: row });
}

function showScreen(id) {
  for (const k of ['menu', 'play', 'mp']) $('#' + k).classList.toggle('mg-hidden', k !== id);
  if (id !== 'play') document.body.classList.remove('pt-playing');
}
function showMenu() {
  showScreen('menu');
  animateTitle();
  renderMenu();
  if (!boardView) renderBoard(); else boardView.refresh?.();
}

/* ------------------------------------------------------------ igralno polje: celoštevilsko merilo */
const narrow = () => innerWidth <= 700;
function fit() {
  const dpr = window.devicePixelRatio || 1;
  const land = matchMedia('(orientation: landscape) and (max-height: 520px)').matches;   // telefon ležeče: polje s ploščo čez vso višino, SALTO desno
  const nar = narrow() && !land;
  const touchbar = !land && matchMedia('(hover: none), (pointer: coarse)').matches ? 90 : 0;
  const top = $('#wrap').getBoundingClientRect().top;
  const aw = Math.max(160, ($('#wrap').clientWidth || innerWidth) - (nar ? 0 : 24));
  const ah = Math.max(224, land ? innerHeight - 12 : innerHeight - Math.max(40, top) - touchbar - (nar ? 16 : 24));
  const fw = nar ? W : W + PANEL_W + 16 / 1, fh = nar ? H + 12 : H + 16 / 1;
  const k = Math.max(1, Math.floor(Math.min(aw * dpr / fw, ah * dpr / fh)));
  const css = v => (v * k / dpr) + 'px';
  $('#cv').style.width = css(W); $('#cv').style.height = css(H);
  $('#panel').style.width = css(PANEL_W); $('#panel').style.height = css(H);
  $('#hud').style.width = css(W); $('#hud').style.height = css(12);
}
addEventListener('resize', () => { if (!$('#play').classList.contains('mg-hidden')) fit(); });

let ctrl = null, input = null, cur = null;

/**
 * Začni tek. mode: 'campaign' | 'continue' | 'daily' | 'practice'; o: { level, seed, infLoops, bot, replay, debug, god, … }
 * Večigralsko (mp.js): o.mp ('coop'|'duel'|'race'), o.mpLabel, o.engine (dodatne možnosti za engine.play),
 * o.runner (namesto play, npr. guestPlay), o.onCtrl(ctrl), o.mpPause(on), o.side (lestvica ob igri), o.onStart().
 */
async function start(mode, o = {}) {
  A.unlock();
  cancelAnimationFrame(titleRaf);
  showScreen('play');
  document.body.classList.add('pt-playing');
  scrollTo(0, 0);
  cur = o;
  const labels = { campaign: 'Kampanja', continue: `Od nivoja ${o.level}`, daily: 'Dnevni izziv', practice: 'Trening' };
  $('#modeLbl').textContent = o.mpLabel || (o.replay ? 'Posnetek' + (o.who ? ' · ' + o.who.nickname : '') : o.bot ? 'Demo' : o.debug ? 'Debug · ' + labels[mode] : labels[mode] + (o.dailyRetry ? ' (trening)' : ''));
  $('#mpSide').classList.toggle('mg-hidden', !o.side);
  $('#mpSide').innerHTML = '';
  $('#repCtl').classList.toggle('mg-hidden', !o.replay);
  applyCrt($('#stage'), { crt: opt.crt }, 'pt');
  $('#btnMute').textContent = opt.sound ? '🔊' : '🔇';
  fit();
  o.onStart?.();
  if (opt.tape && !o.mp) await loadingStripes($('#border'), 900);
  if (opt.sound && !o.silent) A.playSong('title');
  const me = o.engine?.me | 0;
  input = createInput({ zone: $('#wrap'), canvas: $('#cv'), loopBtn: $('#btnLoop'), sens: opt.sens, me });
  const skins = o.engine?.skins || [o.replaySkin || skinOf(o.replay ? null : myEquip())];
  ctrl = (o.runner || play)({
    canvas: $('#cv'), panels: { side: $('#panel'), top: $('#hud') }, panelLayout: () => (narrow() ? 'top' : 'side'),
    seed: o.seed, mode, level: o.level || 1, infLoops: !!o.infLoops, god: !!o.god, skipTo: o.skipTo ?? null,
    input: input.mask, replay: o.replay || null, bot: !!o.bot, touch: () => !!input?.touch,
    reduced: REDUCED, hitboxes: !!o.hitboxes, paths: !!o.paths, speed: o.speed || 1, best: get('best', 0),
    label: o.replay ? 'POSNETEK' : o.bot ? 'DEMO' : '', sound: opt.sound && !o.silent,
    onEvent: (ev, s) => liveEvent(ev, s, o),
    ...(o.engine || {}), skins,
  });
  o.onCtrl?.(ctrl);
  if (DEBUG) window.__pt = ctrl;   // ?debug=1: pregled stanja v konzoli
  const res = await ctrl.promise;
  ctrl = null; cur = null;
  input.destroy(); input = null;
  A.stopSong();
  $('#mpSide').classList.add('mg-hidden');
  return res;
}

/** Dosežki med igro (le pravi teki). */
function liveEvent(ev, s, o) {
  if (o.replay || o.bot || o.debug) return;
  if (ev.t === 'squad' && (ev.who ?? 0) === (o.engine?.me | 0)) unlock('eskadrilja');
  if (ev.t === 'rescue' && ev.by === (o.engine?.me | 0) && o.mp === 'coop') unlock('resitelj');
  if (ev.t === 'landing') {
    const r = ev.rec;
    if (r.n === 1) unlock('prvi-let');
    if (r.pct >= 100 && r.total > 0) unlock('ostrostrelec');
    if (r.hits === 0) unlock('nedotaknjen');
    if ((r.n === 4 || r.n === 8 || r.n === 12 || r.n === 16) && r.loopsUsed === 0) unlock('brez-salta');
    if (r.bossKilled && r.boss === 'velikan') unlock('velikan');
    if (r.bossKilled && r.boss === 'trdnjava') unlock('trdnjava');
    if (r.bossKilled && r.boss === 'orel') unlock('morski-orel');
  }
  if (ev.t === 'round' && o.mp !== 'coop') unlock('drugi-krog');
}

async function pauseMenu() {
  if (!ctrl || ctrl.sim.over) return;
  ctrl.pause(); input?.setActive(false);
  cur?.mpPause?.(true);
  const v = await ui.modal({ title: 'Premor', html: `<p>Igra stoji${cur?.mp === 'coop' ? ' (za oba)' : ''}. Puščice / WASD let, preslednica strel, K salto.</p>`,
    actions: [{ label: cur?.mp === 'coop' && !cur?.mpPause ? 'Zapusti co-op' : 'Prekini tek', value: 'quit' }, { label: 'Nadaljuj', value: 'go', kind: 'primary' }] });
  if (!ctrl) return;
  input?.setActive(true);
  cur?.mpPause?.(false);
  if (v === 'quit') ctrl.quit(); else ctrl.resume();
}

/* ------------------------------------------------------------ načini */
const rid = p => p + ':' + Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36);

async function playCampaign() {
  const res = await start('campaign', { seed: rid('kamp'), level: 1 });
  await finishRun('campaign', res, {});
}
async function playContinue() {
  const level = Math.max(1, Math.min(MAXL, get('reach', 1)));
  const res = await start('continue', { seed: rid('nad'), level });
  await finishRun('continue', res, { level });
}
async function playDaily() {
  const day = hub.dailySeed(), d = get('daily', null);
  const first = !(d && d.day === day);
  if (first) set('daily', { day, done: false, score: 0, pct: 0 });   // poskus je porabljen ob začetku (velja na vseh napravah)
  const res = await start('daily', { seed: day, dailyRetry: !first });
  await finishRun('daily', res, { first, day });
}
async function playPractice(level, infLoops) {
  const res = await start('practice', { seed: rid('vadba'), level, infLoops });
  await finishRun('practice', res, { level, infLoops });
}

/** Objavi posnetek kot ghost (»več je bolje«: timeMs = točke; strežnik obdrži boljšega). */
function saveGhost(level, score, rep) {
  const data = toCode(rep);
  if (data.length > MAX_CODE || score <= 0) return;
  hub.saveGhost({ level, timeMs: score, data, order: 'desc' }).catch(e => console.warn('ghost:', e.message));
}

/** Napredek, nagrade, lestvice, rezultati. */
async function finishRun(mode, res, ctx) {
  const s = res.sim, sum = res.summary, score = s.score;
  S.save(`${GAME}:last:${uid()}`, res.rep);   // zadnji posnetek (lokalno, ?replay=zadnji)
  // napredek (online): doseženi nivo, najboljši po nivoju, šefi, statistika
  if (mode === 'campaign' || mode === 'continue') {
    const top = sum.log.reduce((a, l) => Math.max(a, l.n + 1), sum.level || 1);
    set('reach', Math.max(get('reach', 1), Math.min(MAXL, top)));
  }
  if (mode !== 'daily') {
    const lv = { ...get('levels', {}) };
    for (const l of sum.log) if (l.n) lv[l.n] = { s: Math.max(lv[l.n]?.s || 0, l.points), p: Math.max(lv[l.n]?.p || 0, l.pct) };
    set('levels', lv);
  }
  const bosses = sum.bosses.filter(b => ['velikan', 'trdnjava', 'orel', 'finale'].includes(b));
  if (bosses.length) set('bosses', [...new Set([...get('bosses', []), ...bosses])]);
  const st = { runs: 0, kills: 0, levels: 0, bosses: 0, ...get('stats', {}) };
  st.runs++; st.kills += sum.kills; st.levels += sum.levelsDone; st.bosses += bosses.length;
  set('stats', st);
  if (st.kills >= 1000) await unlock('as');
  if (sum.finale && mode !== 'practice') await unlock('finale');
  if (sum.round >= 2 && (mode === 'campaign' || mode === 'continue')) await unlock('drugi-krog');

  let xp = 0, extra = '';
  if (mode === 'practice') {
    extra = '<p class="mg-center mg-small mg-muted">Trening: brez lestvice in kovancev.</p>';
  } else if (mode === 'daily' && !ctx.first) {
    extra = '<p class="mg-center mg-small mg-muted">Danes si dnevni nivo že odigral — ta poskus je bil trening (ne šteje za lestvico).</p>';
  } else {
    const daily = mode === 'daily';
    const won = sum.levelsDone >= 1;
    if (daily) {
      set('daily', { day: ctx.day, done: true, score, pct: sum.pct });
      if (won) await unlock('dnevni');
      const prev = get('replay', null);
      if (!prev || prev.day !== ctx.day || score > prev.score) set('replay', { day: ctx.day, score, rep: res.rep });
      await hub.submitScore(dailyBoardScore(score, sum.pct), { seed: ctx.day, meta: { score, pct: sum.pct, frames: s.frame } });
      saveGhost('dnevni:' + ctx.day, score, res.rep);
    } else {
      if (mode === 'campaign') {
        await hub.submitScore(score, { seed: 'kampanja', meta: { level: sum.level, round: sum.round, levels: sum.levelsDone, pct: sum.pct } });
        if (score > get('best', 0)) set('best', score);
        // posnetek najboljše kampanje (le če je pod mejo velikosti ghosta)
        const code = toCode(res.rep);
        if (code.length <= MAX_CODE && score > (get('camprep', null)?.score || 0)) { set('camprep', { score, rep: res.rep }); saveGhost('kampanja', score, res.rep); }
      }
      // najdlje (krog + nivo): kampanja in »nadaljuj« (doseženi nivo, ne nujno končan)
      const far = { round: sum.round || 1, level: sum.level || 1 };
      if (farValue(far) > farValue(get('far', null))) set('far', far);
      if (mode === 'campaign') await hub.submitScore(farValue(far), { seed: 'najdlje', meta: far });
      for (const l of sum.log) if (l.n) await hub.submitScore(l.points, { seed: 'nivo:' + l.n, meta: { pct: l.pct, hits: l.hits } });
    }
    ({ granted: xp } = await hub.awardXp(xpFor({ levels: sum.levelsDone, bosses: bosses.length, daily: daily && won, finale: !!sum.finale }),
      daily ? 'letalska patrulja: dnevni nivo' : 'letalska patrulja'));
    const bestPct = sum.log.reduce((a, l) => Math.max(a, l.pct), 0);
    (async () => {
      await hub.reportGame({ won, players: 1, score, daily });
      for (let k = sum.kills; k > 0; k -= 100) await hub.reportEvent('patrulja:kill', 1, { times: Math.min(100, k) });
      await hub.reportEvent('patrulja:level', sum.level || 0);
      if (sum.levelsDone) await hub.reportEvent('patrulja:landed', 1, { times: Math.min(100, sum.levelsDone) });
      for (const b of bosses) await hub.reportEvent('patrulja:boss', 1);
      if (sum.finale) await hub.reportEvent('patrulja:finale', 1);
      if (sum.perfect) await hub.reportEvent('patrulja:perfect', 1, { times: sum.perfect });
      if (sum.log.length) await hub.reportEvent('patrulja:pct', bestPct);
      await hub.reportEvent('patrulja:score', score);
    })().catch(e => console.warn('reportGame:', e.message));
    if (daily) {
      try {
        const top = await hub.getLeaderboard({ seed: ctx.day, limit: 100, period: 'today' });
        const rank = top.findIndex(x => x.user_id === hub.userId) + 1;
        if (rank) extra = `<p class="mg-center">Danes si <b>${rank}.</b> od ${top.length}.</p>`;
      } catch { /* brez lestvice */ }
    } else if (mode === 'continue') extra = '<p class="mg-center mg-small mg-muted">»Nadaljuj od nivoja« ne gre na lestvico kampanje — šteje pa za lestvice posameznih nivojev.</p>';
  }
  const title = mode === 'practice' ? 'Trening' : mode === 'daily' ? 'Dnevni izziv' : s.won ? 'Kampanja končana!' : 'Konec igre';
  const v = await ui.results([{ ...(hub.profile || {}), id: hub.userId, score, scoreText: fmt(score) + ' točk', xp }], {
    title, again: 'Še enkrat', extraHtml: resultsHtml(sum, extra),
  });
  if (v === 'again') {
    if (mode === 'campaign') return playCampaign();
    if (mode === 'continue') return playContinue();
    if (mode === 'daily') return playDaily();
    return playPractice(ctx.level, ctx.infLoops);
  }
  showMenu();
}

/* ------------------------------------------------------------ posnetek, demo, debug */
/** Retro predvajalnik: code = 'zadnji' | 'dnevni' | 'kampanja' | koda | objekt posnetka; o.who = igralec z lestvice (oprema). */
async function playReplay(code, o = {}) {
  let rep = null;
  if (code && typeof code === 'object') rep = code;
  else if (code === 'zadnji') rep = S.load(`${GAME}:last:${uid()}`, null);
  else if (code === 'dnevni') rep = get('replay', null)?.rep || null;
  else if (code === 'kampanja') rep = get('camprep', null)?.rep || null;
  else rep = fromCode(code);
  if (rep && rep.v !== VERSION) rep = null;
  if (!rep) { await ui.modal({ title: 'Posnetek', html: '<p>Posnetka ni (ali ni veljaven — posnetki pred 2. delom igre se ne predvajajo več).</p>' }); return showMenu(); }
  const own = !o.who || o.who.user_id === hub.userId;
  const res = await start(rep.mode, { seed: rep.seed, level: rep.level, infLoops: rep.inf, replay: rep.inputs, who: o.who,
    replaySkin: skinOf(own ? myEquip() : o.who.equipped) });
  const same = res.sim.score === rep.score;
  const v = await ui.modal({
    title: 'Posnetek predvajan',
    html: `<p>Rezultat predvajanja: <b>${fmt(res.sim.score)} točk</b> (shranjeno: ${fmt(rep.score)}) — ${same ? 'ujema se ✓' : 'NE ujema se ✗'}.</p>
      <p class="mg-small mg-muted">Povezava za deljenje: <input class="mg-input" readonly value="${location.origin + location.pathname}?replay=${toCode(rep)}" style="width:100%"></p>`,
    actions: [{ label: 'Še enkrat', value: 'again' }, { label: 'Meni', value: 'menu', kind: 'primary' }],
  });
  if (v === 'again') return playReplay(code, o);
  history.replaceState(null, '', location.pathname + (hub.offline ? '?offline=1' : ''));
  showMenu();
}

async function playDemo() {
  for (;;) {
    const res = await start('campaign', { seed: rid('demo'), level: 1, bot: true, silent: true });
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
$('#btnDaily').addEventListener('click', () => { A.sfx('click'); playDaily(); });
$('#btnPractice').addEventListener('click', () => {
  const n = +$('#prLevel').value || 1;
  if (n > get('reach', 1)) return ui.toast('Ta nivo moraš najprej doseči v kampanji.', { icon: '🔒' });
  playPractice(n, $('#prInf').checked);
});
$('#optSound').addEventListener('change', e => { opt.sound = e.target.checked; A.setMuted(!opt.sound); saveOpt(); });
$('#optCrt').addEventListener('change', e => { opt.crt = e.target.checked; saveOpt(); });
$('#optTape').addEventListener('change', e => { opt.tape = e.target.checked; saveOpt(); });
$('#optSens').addEventListener('input', e => { opt.sens = +e.target.value; $('#sensOut').textContent = opt.sens.toFixed(1); saveOpt(); });
$('#btnMute').addEventListener('click', () => {
  opt.sound = !opt.sound; saveOpt(); A.setMuted(!opt.sound); A.unlock();
  $('#btnMute').textContent = opt.sound ? '🔊' : '🔇';
  if (opt.sound && ctrl && ['play', 'dead', 'boss'].includes(ctrl.sim.phase)) A.playSong(ctrl.sim.boss ? 'boss' : 'march');
});
$('#btnPause').addEventListener('click', pauseMenu);
document.addEventListener('visibilitychange', () => {
  // večigralsko: igra teče naprej tudi v ozadju (co-op host poganja simulacijo za oba)
  if (document.hidden && ctrl && !cur?.mp && !ctrl.sim.over && !document.querySelector('.mg-modal-back')) pauseMenu();
});
/* predvajalnik: hitrost ×1/×2 in preskok na šefa */
for (const b of document.querySelectorAll('#repCtl [data-speed]')) b.addEventListener('click', () => {
  ctrl?.setSpeed?.(+b.dataset.speed);
  document.querySelectorAll('#repCtl [data-speed]').forEach(x => x.setAttribute('aria-pressed', x === b));
});
$('#repBoss').addEventListener('click', () => ctrl?.skipToBoss?.());
$('#btnQuit').addEventListener('click', async () => {
  if (!ctrl) return;
  ctrl.pause(); input?.setActive(false);
  const ok = await ui.confirm('Prekineš tek? Točke do zdaj se štejejo.', { danger: true });
  if (!ctrl) return;
  input?.setActive(true);
  if (ok) ctrl.quit(); else ctrl.resume();
});
addEventListener('keydown', e => {
  if ((e.code === 'Escape' || e.code === 'KeyP') && ctrl && !document.querySelector('.mg-modal-back')) { e.preventDefault(); pauseMenu(); }
});

/* ------------------------------------------------------------ zagon */
if (DEBUG) renderDebug($('#debugCard'), o => playDebug(o));
const mpEnv = { start, showMenu, showScreen, reach: () => get('reach', 1), xpFor, unlock, fmt, resultsHtml, rid };
const joined = initMp(mpEnv, { autoJoin: !REPLAY && !DEMO });
if (REPLAY) playReplay(REPLAY);
else if (DEMO) playDemo();
else if (!joined) showMenu();
