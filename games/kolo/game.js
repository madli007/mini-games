/* =====================================================================
   KAMNITO KOLO — vstop: hub, meni, načini (Pot čez 3 svetove, Nadaljuj od odseka, Moderna vožnja, Dnevna proga,
   Vadba, Dirka v živo — mp.js), nagrade, napredek online, ghosti (moj / prijatelj / z lestvice, objava prek
   hub.saveGhost), retro predvajalnik posnetkov z lestvice, ?replay=zadnji|dnevni|<koda>, ?demo=1, ?debug=1.
   ===================================================================== */
import { hub, ui } from '../../shared/hub.js';
import { postaviMeni } from '../../shared/meni.js';
import * as S from '../../shared/storage.js';
import { applyCrt, loadingStripes, reducedMotion } from '../../shared/retro/crt.js';
import { play } from './engine.js';
import { createInput } from './input.js';
import { IN, simGoto, worldOf, runSections } from './sim.js';
import * as A from './audio.js';
import { startCloud, NSEC } from './cloud.js';
import { SECTIONS } from './sections/index.js';
import { W, H, HUD_H, ROUND } from './balance.js';
import { xpFor, dailyBoard, dailyBoardPoints, framesToMs, fmtTime, GHOST_BEAT_DAY } from './score.js';
import { fromCode, toCode, VERSIONS, MAX_GHOST, toB64, fromB64, validGhost, validReplay, MAX_GHOST_B64 } from './replay.js';
import { ACH, drawTitle, renderAch, renderSections, resultsHtml, renderDebug, fmt } from './ui-game.js';
import { skinOf } from './skins.js';
import { C } from '../../shared/retro/palette.js';
import { WORLD_NAMES } from './draw2.js';
import { initMp, inRoom } from './mp.js';

const GAME = 'kolo';
const Q = new URLSearchParams(location.search);
const DEBUG = Q.get('debug') === '1', RACE_BOT = DEBUG && Q.get('bot') === '1', DEMO = Q.get('demo') === '1', REPLAY = Q.get('replay');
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
const opt = {
  sound: true, crt: true, tape: true, swap: false, ghost: true, ghostFriend: true, ghostBoard: false, picks: {},
  ...(S.load(OPT_KEY, {}) || {}),
};
const saveOpt = () => S.save(OPT_KEY, opt);
A.setMuted(!opt.sound);
const mySkin = () => skinOf(hub.profile?.equipped);

let have = new Set();
async function unlock(k) {
  if (have.has(k)) return;
  have.add(k);
  const a = ACH.find(x => x.key === k);
  if (a) await hub.unlock(k, { title: a.title, icon: a.icon });
}

const LABELS = { pot: 'Pot', nadaljuj: 'Nadaljuj', moderna: 'Moderna vožnja', dnevna: 'Dnevni izziv', vadba: 'Trening', dirka: 'Dirka v živo' };
const msShow = v => fmtTime(v);
const farText = v => { const r = Math.floor(v / 100), n = v % 100; return `${r}. krog · svet ${worldOf(n)} · odsek ${n}`; };

/* ------------------------------------------------------------ meni */
let titleRaf = 0;
function animateTitle() {
  cancelAnimationFrame(titleRaf);
  let f = 0;
  const tick = () => { drawTitle($('#titleCv'), f++, REDUCED); if (!REDUCED) titleRaf = requestAnimationFrame(tick); };
  tick();
}

const secOptions = (reach, sel, mark = true) => SECTIONS.map(S2 => `${(S2.n - 1) % 6 === 0 ? `<optgroup label="Svet ${worldOf(S2.n)}: ${WORLD_NAMES[worldOf(S2.n) - 1].toLowerCase()}">` : ''}<option value="${S2.n}" ${S2.n > reach ? 'disabled' : ''} ${S2.n === sel ? 'selected' : ''}>${S2.n}. ${S2.name}${S2.boss ? ' (šef)' : ''}${S2.n > reach ? ' 🔒' : mark && get('ghost' + S2.n, null) ? ' 👻' : ''}</option>${S2.n % 6 === 0 ? '</optgroup>' : ''}`).join('');

const meni = postaviMeni($('#nacini'), {
  igraj: { id: 'btnPot', opis: '', klik: () => { A.sfx('click'); playPot(); }, pod: '#farInfo' },
  nacini: [
    { nacin: 'dnevni', opis: 'Vsi imajo danes isto progo, približno 3 minute.', panel: '#pDnevni' },
    { nacin: 'nadaljuj', ime: 'Nadaljuj od odseka', opis: 'Od odklenjenega odseka naprej, ne šteje na lestvico.', panel: '#pNadaljuj' },
    { nacin: 'poseben', id: 'btnModern', ikona: '⏱️', ime: 'Moderna vožnja', opis: 'Neskončno življenj, meri se čas vseh 18 odsekov. Napaka: 3 s kazni.', klik: () => { A.sfx('click'); playModern(); } },
    { nacin: 'prijatelji', opis: 'Dirka v živo, 2–10 igralcev na isti progi.', panel: '#pDirka' },
    { nacin: 'trening', opis: 'Katerikoli odklenjen odsek, tudi počasneje. Ne šteje na lestvico.', panel: '#pTrening' },
  ],
});
async function renderMenu() {
  const reach = get('reach', 1), best = get('best', 0), modern = get('modern', null), far = get('far', null);
  meni.igraj({ opis: `18 odsekov v treh svetovih, 3 življenja${best ? ` · rekord ${fmt(best)}` : ''}` });
  meni.stanje('btnModern', modern ? `najboljši čas ${fmtTime(framesToMs(modern.t))}` : '');
  meni.stanje('nadaljuj', reach > 1 ? `odklenjenih ${Math.min(reach, NSEC)} od ${NSEC} odsekov` : 'najprej končaj 1. odsek');
  $('#contSec').innerHTML = secOptions(reach, Math.min(reach, NSEC), false);
  $('#btnCont').disabled = reach <= 1;
  $('#btnCont').textContent = reach > 1 ? 'Nadaljuj od izbranega odseka' : 'Nadaljuj (najprej končaj 1. odsek)';
  $('#farInfo').textContent = far ? `Najdlje: ${farText(far.r * 100 + far.n)}` : '';
  const day = hub.dailySeed(), d = get('daily', null);
  const played = d && d.day === day;
  $('#dailyState').textContent = played ? (d.done ? `danes ${fmt(d.score)}` : 'poskus porabljen') : 'prvi poskus šteje';
  meni.stanje('dnevni', $('#dailyState').textContent, !played);
  $('#btnDaily').textContent = played ? 'Ponovi za trening' : 'Začni dnevni izziv';
  const rep = get('dayrep', null);
  $('#dailyInfo').innerHTML = rep?.rep ? `<a href="?replay=dnevni${hub.offline ? '&offline=1' : ''}">▶ Posnetek dnevnega teka (${fmt(rep.score)} točk, ${rep.day})</a>` : '';
  $('#prSec').innerHTML = secOptions(reach, Math.min(reach, NSEC));
  for (const [id, k] of [['optSound', 'sound'], ['optCrt', 'crt'], ['optTape', 'tape'], ['optSwap', 'swap'], ['optGhost', 'ghost'], ['optGhostF', 'ghostFriend'], ['optGhostB', 'ghostBoard']]) $('#' + id).checked = !!opt[k];
  renderPicks();
  have = new Set((await hub.getAchievements()).map(a => a.key));
  renderAch($('#achList'), have);
  renderSections($('#secStats'), get('secs', {}), { runs: 0, meters: 0, sections: 0, bosses: 0, ...get('stats', {}) }, reach, get('boss', false), modern, get('fin', null));
}

function renderPicks() {
  const picks = Object.entries(opt.picks || {});
  $('#ghostPicks').innerHTML = picks.length
    ? `Izbrani z lestvice: ${picks.map(([n, p]) => `<button type="button" class="mg-chip" data-n="${n}" title="Odstrani">${n}. ${ui.esc(p.nickname)} ✕</button>`).join(' ')}`
    : 'Na lestvici odseka klikni igralca in izberi »Ghost«.';
  for (const b of $('#ghostPicks').querySelectorAll('[data-n]')) b.onclick = () => { delete opt.picks[b.dataset.n]; saveOpt(); renderPicks(); };
}

let boardView = null;
function renderBoard() {
  boardView = ui.leaderboard($('#board'), {
    title: 'Lestvica',
    tabs: [
      { label: 'Pot', seed: 'pot', period: 'all' },
      { label: 'Najdlje', seed: 'najdlje', period: 'all', format: farText },
      { label: 'Dnevna', seed: hub.dailySeed(), period: 'today', format: v => fmt(dailyBoardPoints(v)) + ' točk' },
      { label: 'Moderna', seed: 'moderna', period: 'all', order: 'asc', format: msShow },
      ...SECTIONS.map(S2 => ({ label: String(S2.n), seed: 'odsek:' + S2.n, period: 'all', order: 'asc', format: msShow })),
    ],
    format: v => fmt(v) + ' točk',
    onRow: (row, tr, tab) => boardRow(row, tab),
    rowHint: (row, tab) => (/^(odsek:\d+|\d{4}-\d{2}-\d{2})$/.test(tab?.seed || '') ? ' ▶' : ''),
  });
}

/** Klik na vrstico lestvice: posnetek (retro predvajalnik) ali izbira ghosta za odsek. */
async function boardRow(row, tab) {
  const seed = tab?.seed || '';
  const m = /^odsek:(\d+)$/.exec(seed);
  const level = m ? seed : /^\d{4}-\d{2}-\d{2}$/.test(seed) ? 'dnevna:' + seed : null;
  if (!level) return ui.toast('Za to lestvico ni posnetkov — izberi lestvico odseka ali dnevno.', { icon: '🎞️' });
  let g = null;
  try { g = await hub.getGhost({ level, userId: row.user_id }); } catch { /* brez povezave */ }
  const data = g && fromB64(g.data);
  if (!data) return ui.toast(`${row.nickname || 'Igralec'} za to progo nima objavljenega posnetka.`, { icon: '👻' });
  const acts = [{ label: 'Predvajaj', value: 'play', kind: 'primary' }];
  if (m && row.user_id !== hub.userId) acts.unshift({ label: 'Izberi za ghosta', value: 'pick' });
  const v = await ui.modal({ title: `Posnetek: ${ui.esc(row.nickname || '')}`, html: `<p>${m ? `Odsek ${m[1]}` : 'Dnevni izziv'} · ${m ? fmtTime(g.time_ms) : fmt(g.time_ms) + ' točk'}</p>`, actions: acts });
  if (v === 'pick') { opt.picks[m[1]] = { user_id: row.user_id, nickname: row.nickname || '?' }; opt.ghostBoard = true; saveOpt(); renderMenu(); ui.toast('Ghost izbran za odsek ' + m[1] + '.', { icon: '👻' }); return; }
  if (v !== 'play') return;
  await watchRecording(data, { name: row.nickname || '?', skin: skinOf(row.equipped) });
  showMenu();
}

function showScreen(id) {
  for (const k of ['menu', 'play', 'mp']) $('#' + k).classList.toggle('mg-hidden', k !== id);
  if (id !== 'play') document.body.classList.remove('kl-playing');
}
function showMenu() {
  if (inRoom()) return;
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
  const side = !$('#klStrip').classList.contains('mg-hidden') && !land && innerWidth > 900 ? 230 : 0;
  const aw = Math.max(W, (land ? innerWidth - 2 * 110 : ($('#wrap').clientWidth || innerWidth) - side) - (land ? 8 : 4));
  const strip = !$('#klStrip').classList.contains('mg-hidden') && !side ? 90 : 0;
  const ah = Math.max(H, innerHeight - Math.max(land ? 4 : 40, top) - (touch && !land ? 100 : 0) - (land ? 6 : 28) - strip - ($('#repCtl').classList.contains('mg-hidden') ? 0 : 36));
  const border = innerWidth <= 700 || land ? 6 : 16;
  const k = Math.max(1, Math.floor(Math.min((aw - border) * dpr / W, (ah - border) * dpr / (H + HUD_H))));
  const css = v => (v * k / dpr) + 'px';
  $('#cv').style.width = css(W); $('#cv').style.height = css(H);
  $('#hud').style.width = css(W); $('#hud').style.height = css(HUD_H);
}
addEventListener('resize', () => { if (!$('#play').classList.contains('mg-hidden')) fit(); });

let ctrl = null, input = null;

/* ------------------------------------------------------------ ghosti: moj, prijatelj, z lestvice */
const ghostCache = new Map();        // 'odsek:n' → [{ rep, name, mark, skin, who, frames, user }]
const rivals = () => new Map((get('rivals', []) || []).map(r => [r.id, r.name]));
function rememberRival(id, name) {
  if (!id || id === hub.userId) return;
  const list = (get('rivals', []) || []).filter(r => r.id !== id);
  list.push({ id, name: String(name || '').slice(0, 24) });
  set('rivals', list.slice(-30));
}

/** Naloži ghoste prijatelja in igralca z lestvice za odsek n (omrežje; predpomnjeno za ta tek). */
async function loadGhosts(n) {
  const level = 'odsek:' + n, out = [];
  if (!opt.ghostFriend && !opt.ghostBoard) return out;
  let rows = [];
  try { rows = await hub.getGhosts({ level, limit: 50 }); } catch { return out; }
  const fetch = async (row, who, mark) => {
    try {
      const g = await hub.getGhost({ level, userId: row.user_id });
      const rep = g && fromB64(g.data);
      if (rep && validGhost(rep) && rep.n === n) out.push({ rep, name: row.nickname || '?', mark, skin: skinOf(row.equipped), who, frames: rep.frames, user: row.user_id });
    } catch { /* brez povezave */ }
  };
  if (opt.ghostFriend) {
    const fr = rivals();
    const best = rows.find(r => r.user_id !== hub.userId && fr.has(r.user_id));
    if (best) await fetch(best, 'friend', C.lgreen);
  }
  if (opt.ghostBoard) {
    const pick = opt.picks?.[n];
    const row = (pick && rows.find(r => r.user_id === pick.user_id)) || (!pick && rows.find(r => r.user_id !== hub.userId && !out.some(o => o.user === r.user_id)));
    if (row && !out.some(o => o.user === row.user_id)) await fetch(row, 'board', C.yellow);
  }
  return out;
}
async function prefetchGhosts(list) {
  for (const n of list) {
    if (ghostCache.has(n)) continue;
    ghostCache.set(n, []);
    ghostCache.set(n, await loadGhosts(n));
  }
}
/** Ghosti za odsek n med tekom (do 3). */
function ghostsFor(n) {
  const list = [];
  const mine = opt.ghost ? get('ghost' + n, null) : null;
  if (mine) list.push({ rep: mine, name: 'TI', mark: C.lgrey, skin: mySkin(), who: 'me', frames: mine.frames });
  for (const g of ghostCache.get(n) || []) list.push(g);
  return list.slice(0, 3);
}

/**
 * Začni tek. mode: 'pot' | 'nadaljuj' | 'moderna' | 'dnevna' | 'vadba' | 'dirka'; o: { start, seed, inf, slow, bot, replay,
 * debug, god, scope, rivals, resume, onStep, onStart, runGhosts, recording, setup … }
 */
async function start(mode, o = {}) {
  A.unlock();
  cancelAnimationFrame(titleRaf);
  showScreen('play');
  document.body.classList.add('kl-playing');
  scrollTo(0, 0);
  $('#modeLbl').textContent = o.recording ? 'Posnetek · ' + o.recording : o.replay ? 'Posnetek' : o.bot ? 'Demo' : o.debug ? 'Debug · ' + LABELS[mode] : LABELS[mode] + (mode === 'nadaljuj' ? ` od ${o.start}` : '') + (o.dailyRetry ? ' (trening)' : '');
  $('#repCtl').classList.toggle('mg-hidden', !o.replay && !o.bot);
  $('#btnSkipBoss').classList.toggle('mg-hidden', !o.replay || !runSections(mode, o.start || 1, String(o.seed ?? ''), o.scope).some(x => x.boss));
  $('#klStrip').classList.toggle('mg-hidden', !o.race);
  $('#klStrip').innerHTML = '';
  $('#btnQuit').textContent = o.race ? 'Odstopi' : 'Prekini';
  applyCrt($('#stage'), { crt: opt.crt }, 'kl');
  $('#btnMute').textContent = opt.sound ? '🔊' : '🔇';
  fit();
  if (!o.replay && !o.bot && !o.debug && !o.race && mode !== 'dnevna') {
    const first = mode === 'vadba' || mode === 'nadaljuj' ? o.start || 1 : 1;
    const loading = prefetchGhosts([first]);
    if (opt.tape) await Promise.all([loadingStripes($('#border'), 900), loading]); else await loading;
    const rest = mode === 'vadba' ? [] : SECTIONS.map(S2 => S2.n).filter(n => n > first);
    prefetchGhosts(rest);
  } else if (opt.tape && !o.race) await loadingStripes($('#border'), 900);
  if (opt.sound && !o.silent && !o.race) A.playSong('title');
  input = createInput({ buttons: { [IN.SLOW]: $('#bSlow'), [IN.FAST]: $('#bFast'), [IN.JUMP]: $('#bJump'), [IN.DUCK]: $('#bDuck') } });
  const live = { secStart: 0, beats: [] };
  o.onStart?.();
  ctrl = play({
    canvas: $('#cv'), hud: $('#hud'), seed: o.seed, mode, start: o.start || 1, inf: !!o.inf, god: !!o.god, skipTo: o.skipTo ?? null,
    scope: o.scope, rep: o.rep || null, resume: o.resume || null, setup: o.setup || null,
    input: input.mask, replay: o.replay || null, bot: !!o.bot || (o.race && RACE_BOT), sound: opt.sound && !o.silent,
    reduced: REDUCED, hitboxes: !!o.hitboxes, arcs: !!o.arcs, speed: o.speed || (o.slow ? 0.75 : 1), best: get('best', 0),
    label: o.label ?? (o.replay ? 'POSNETEK' : o.bot ? 'DEMO' : ''),
    skin: o.skin || mySkin(), noAutoPause: !!o.race,
    ghostsFor: o.replay || o.bot || o.debug || o.race ? null : ghostsFor,
    runGhosts: o.runGhosts || null, rivals: o.rivals || null, ghostLabel: o.race ? '' : undefined,
    onStep: o.onStep || null,
    onEvent: (ev, s) => { liveEvent(ev, s, o, live, mode); o.onEvent?.(ev, s); },
    onSection: (rec, srep, s) => onSection(rec, srep, s, mode, o, live),
  });
  if (DEBUG) window.__kl = ctrl;   // ?debug=1: pregled stanja v konzoli
  const res = await ctrl.promise;
  ctrl = null;
  input.destroy(); input = null;
  A.stopSong();
  res.live = live;
  return res;
}

/** Dosežki in dogodki med igro (le pravi teki). */
function liveEvent(ev, s, o, live) {
  if (o.replay || o.bot || o.debug) return;
  if (ev.t === 'bossDown') {
    const kind = s.boss?.kind;
    if (kind === 'grabez') unlock('zar');
    if (kind === 'mrazoklun') unlock('mrazoklun');
    if (kind === 'gnezdo') { unlock('koncni-zar'); live.finale = true; }
  }
  if (ev.t === 'map') hub.reportEvent('kolo:world', 1).catch(() => {});
  if (ev.t === 'ending') {
    hub.reportEvent('kolo:finale', 1).catch(() => {});
    if (ev.round >= 2) unlock('drugi-krog');
    const fin = { mraz: false, zar: false, rounds: 0, ...get('fin', {}) };
    set('fin', { ...fin, zar: true, rounds: Math.max(fin.rounds, ev.round) });
  }
}

/** Konec odseka: najboljši čas, točke, ghost (lokalno in objava), premagani ghosti, dosežki (le pravi teki). */
function onSection(rec, srep, s, mode, o, live) {
  const pts = s.score - live.secStart;
  live.secStart = s.score;
  if (o.replay || o.bot || o.debug || mode === 'dnevna' || mode === 'dirka') return;
  const n = rec.n;
  if (n === 1) unlock('prvi-metri');
  if (rec.clean) {
    if (n === 2) unlock('zelvji-most');
    if (n === 4) unlock('skozi-temo');
    if (n === 5) unlock('ubezal');
    if (n === 8) unlock('drsalec');
    if (n === 15) unlock('tarzan');
  }
  if (rec.bossKind === 'mrazoklun' && rec.boss) {
    set('fin', { mraz: true, zar: false, rounds: 0, ...get('fin', {}), mraz: true });
    if (rec.bossClean) unlock('zalet');
  }
  if (rec.noBrake) unlock('brez-zavore');
  const secs = { ...get('secs', {}) };
  const cur = secs[n] || { t: 0, s: 0, c: false };
  const ranked = (mode === 'pot' || mode === 'nadaljuj') && s.round === 1;
  secs[n] = { t: rec.clean && ranked ? (cur.t ? Math.min(cur.t, rec.frames) : rec.frames) : cur.t, s: Math.max(cur.s, pts), c: cur.c || rec.clean };
  set('secs', secs);
  if (rec.clean && ranked) hub.submitScore(framesToMs(rec.frames), { seed: 'odsek:' + n, meta: { pts } }).catch(() => {});
  // ghost: najboljši čist tek odseka (v 1. krogu; ovire v 2. krogu tečejo hitreje)
  if (rec.clean && s.round === 1 && srep.inputs.length <= MAX_GHOST) {
    const g = get('ghost' + n, null);
    if (!g || srep.frames < g.frames) set('ghost' + n, srep);
    const data = toB64(srep);
    if (data.length <= MAX_GHOST_B64) hub.saveGhost({ level: 'odsek:' + n, timeMs: framesToMs(srep.frames), data }).catch(() => {});
  }
  // premagan ghost prijatelja (čist tek, hitreje od njegovega posnetka)
  if (rec.clean && s.round === 1) {
    for (const g of ghostCache.get(n) || []) if (g.who === 'friend' && rec.frames < g.frames) { live.beats.push(n); unlock('lovec-ghostov'); break; }
  }
}

async function pauseMenu() {
  if (!ctrl || ctrl.sim.over || ctrl.sim.mode === 'dirka') return;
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
  const n = Math.max(1, Math.min(NSEC, +$('#contSec').value || get('reach', 1), get('reach', 1)));
  const res = await start('nadaljuj', { seed: rid('nad'), start: n });
  await finishRun('nadaljuj', res, { start: n });
}
async function playModern() { const res = await start('moderna', { seed: rid('mod') }); await finishRun('moderna', res, {}); }
async function playDaily() {
  const day = hub.dailySeed(), d = get('daily', null);
  const first = !(d && d.day === day);
  if (first) set('daily', { day, done: false, score: 0, frames: 0 });   // poskus je porabljen ob začetku (velja na vseh napravah)
  // ghost dnevne proge: moj posnetek (če ga imam) teče vzporedno
  const mine = get('dayrep', null);
  const runGhosts = opt.ghost && mine?.day === day && mine.rep ? [{ rep: mine.rep, name: 'TI', mark: C.lgrey, skin: mySkin() }] : null;
  const res = await start('dnevna', { seed: day, dailyRetry: !first, runGhosts });
  await finishRun('dnevna', res, { first, day });
}
async function playPractice(n, slow, inf) {
  const res = await start('vadba', { seed: rid('vadba'), start: n, slow, inf });
  await finishRun('vadba', res, { start: n, slow, inf });
}

/** Ghosti prijateljev, premagani danes (XP največ GHOST_BEAT_DAY na dan, zapis online). */
function countBeats(beats) {
  if (!beats.length) return 0;
  const day = hub.dailySeed(), cur = get('beat', null);
  const used = cur && cur.day === day ? cur.n : 0;
  const n = Math.max(0, Math.min(GHOST_BEAT_DAY - used, beats.length));
  set('beat', { day, n: used + beats.length });
  return n;
}

/** Napredek, nagrade, lestvice, rezultati. */
async function finishRun(mode, res, ctx) {
  const s = res.sim, sum = res.summary, score = s.score, live = res.live || { beats: [] };
  S.save(`${GAME}:last:${uid()}`, res.rep);   // zadnji posnetek (lokalno, ?replay=zadnji)
  const multi = mode === 'pot' || mode === 'nadaljuj' || mode === 'moderna';
  if (mode !== 'vadba' && mode !== 'dnevna') {
    const top = Math.min(NSEC, Math.max(sum.section, ...sum.log.map(l => Math.min(NSEC, l.n + 1))));
    set('reach', Math.max(get('reach', 1), top));
  }
  if (multi) {
    const far = get('far', null), now = { r: sum.round, n: sum.round > 1 || s.won ? sum.section : sum.section };
    if (!far || now.r > far.r || (now.r === far.r && now.n > far.n)) {
      set('far', now);
      hub.submitScore(now.r * 100 + now.n, { seed: 'najdlje', meta: { round: now.r, section: now.n, world: worldOf(now.n) } }).catch(() => {});
    }
  }
  if (sum.bosses.includes('grabez') && mode !== 'dnevna') set('boss', true);
  const st = { runs: 0, meters: 0, sections: 0, bosses: 0, ...get('stats', {}) };
  st.runs++; st.meters += sum.meters; st.sections += sum.sectionsDone; st.bosses += sum.bosses.length;
  set('stats', st);
  if (st.meters >= 100000) await unlock('kolar');
  if (sum.fruits >= 10) await unlock('sadjar');

  let xp = 0, extra = '';
  const beats = countBeats(live.beats || []);
  if (mode === 'vadba') {
    extra = '<p class="mg-center mg-small mg-muted">Trening: brez lestvice in kovancev (najboljši čas in ghost odseka se vseeno shranita).</p>';
    if (beats) ({ granted: xp } = await hub.awardXp(xpFor({ sections: 0, ghostBeats: beats }) - 10, 'kamnito kolo: premagan ghost'));
  } else if (mode === 'dnevna' && !ctx.first) {
    extra = '<p class="mg-center mg-small mg-muted">Danes si dnevno progo že odpeljal — ta poskus je bil trening (ne šteje za lestvico).</p>';
  } else {
    const daily = mode === 'dnevna';
    const won = daily ? s.won : sum.sectionsDone >= 1;
    if (daily) {
      set('daily', { day: ctx.day, done: true, score, frames: sum.frames });
      if (s.won) await unlock('dnevni');
      const prev = get('dayrep', null);
      if (JSON.stringify(res.rep).length <= 9000 && (!prev || prev.day !== ctx.day || score > prev.score)) set('dayrep', { day: ctx.day, score, rep: res.rep });
      await hub.submitScore(dailyBoard(score, sum.frames), { seed: ctx.day, meta: { score, frames: sum.frames, sections: sum.sectionsDone } });
      const data = toB64(res.rep);
      if (score > 0 && data.length <= MAX_GHOST_B64) hub.saveGhost({ level: 'dnevna:' + ctx.day, timeMs: score, data, order: 'desc' }).catch(() => {});
    } else if (mode === 'pot') {
      await hub.submitScore(score, { seed: 'pot', meta: { section: sum.section, sections: sum.sectionsDone, falls: sum.falls, round: sum.round } });
      if (score > get('best', 0)) set('best', score);
      if (sum.endings > 0 && sum.falls === 0) await unlock('cista-pot');
    } else if (mode === 'moderna' && s.won) {
      const ms = framesToMs(sum.frames);
      await hub.submitScore(ms, { seed: 'moderna', meta: { falls: sum.falls } });
      const m = get('modern', null);
      if (!m || sum.frames < m.t) set('modern', { t: sum.frames, falls: sum.falls });
    }
    const bosses = sum.bosses.filter(b => b === 'grabez' || b === 'mrazoklun').length;
    ({ granted: xp } = await hub.awardXp(xpFor({ sections: sum.sectionsDone, bosses, daily: daily && s.won, finale: !!live.finale, ghostBeats: beats }),
      daily ? 'kamnito kolo: dnevna proga' : 'kamnito kolo'));
    (async () => {
      await hub.reportGame({ won, players: 1, score, daily });
      if (sum.sectionsDone) await hub.reportEvent('kolo:section', 1, { times: Math.min(100, sum.sectionsDone) });
      if (sum.bosses.length) await hub.reportEvent('kolo:boss', 1, { times: sum.bosses.length });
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
    else if (mode === 'moderna') extra = s.won ? `<p class="mg-center">Skupni čas <b>${fmtTime(framesToMs(sum.frames))}</b> · padcev <b>${sum.falls}</b></p>` : '<p class="mg-center mg-small mg-muted">Moderna vožnja šteje za lestvico, ko prevoziš vseh 18 odsekov.</p>';
    if (mode === 'pot' && sum.round > 1) extra += `<p class="mg-center">Dosežen <b>${sum.round}. krog</b> (ovire hitreje, točke ×${ROUND.points}).</p>`;
  }
  if (beats) {
    extra += `<p class="mg-center">👻 Premagal si ghosta prijatelja (${beats}×, +${10 * beats} XP).</p>`;
    hub.reportEvent('kolo:ghost-beat', 1, { times: beats }).catch(() => {});
  }
  const title = mode === 'vadba' ? 'Trening' : mode === 'dnevna' ? 'Dnevni izziv' : sum.endings > 0 ? 'Žar je spet doma — Pot je prevožena!' : s.won ? (mode === 'moderna' ? 'Moderna vožnja končana!' : 'Proga prevožena!') : 'Konec vožnje';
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
/** Retro predvajalnik posnetka z lestvice: odsek (ghost) ali dnevni tek; ×1/×2, preskok do šefa. */
async function watchRecording(data, { name, skin }) {
  if (data.mode) {
    if (!validReplay(data)) return ui.toast('Posnetek ni veljaven.', { icon: '⚠️' });
    return start(data.mode, { rep: data, seed: data.seed, start: data.start, inf: data.inf, replay: data.inputs, recording: name, label: name.toUpperCase(), skin, silent: false });
  }
  if (!validGhost(data)) return ui.toast('Posnetek ni veljaven.', { icon: '⚠️' });
  return start('vadba', { seed: 'ghost', start: data.n, inf: true, replay: data.inputs, recording: name, label: name.toUpperCase(), skin });
}

/** Retro predvajalnik: code = 'zadnji' | 'dnevni' | koda | objekt posnetka. */
async function playReplay(code) {
  let rep = null;
  if (code && typeof code === 'object') rep = code;
  else if (code === 'zadnji') rep = S.load(`${GAME}:last:${uid()}`, null);
  else if (code === 'dnevni') rep = get('dayrep', null)?.rep || null;
  else rep = fromCode(code);
  if (rep && !VERSIONS.includes(rep.v)) rep = null;
  if (!rep) { await ui.modal({ title: 'Posnetek', html: '<p>Posnetka ni (ali ni veljaven).</p>' }); return showMenu(); }
  const res = await start(rep.mode, { rep, seed: rep.seed, start: rep.start, inf: rep.inf, replay: rep.inputs });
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

/** Debug posebnosti: zemljevid po odseku 6/12, zaključna sekvenca, 2. krog. */
const SPECIAL = {
  // zemljevid je le med svetovoma: po 6. (izbran odsek < 12) ali po 12. odseku
  map: n => s => { simGoto(s, (n || 1) >= 12 ? 11 : 5); s.phase = 'map'; s.pt = 0; },
  ending: () => s => { simGoto(s, 17); s.phase = 'ending'; s.pt = 0; s.bosses.push('gnezdo'); },
  round2: n => s => { s.round = 2; s.tmul = Math.min(ROUND.cap, 100 + ROUND.step); s.pmul = ROUND.points; simGoto(s, Math.max(0, (n || 1) - 1)); },
};
async function playDebug(o) {
  const setup = o.special ? SPECIAL[o.special](o.start) : null;
  const mode = o.special ? 'pot' : o.mode;
  const res = await start(mode, { ...o, debug: true, setup });
  await ui.modal({ title: 'Debug tek', html: resultsHtml(res.summary, `<p class="mg-center">${fmt(res.sim.score)} točk · ${res.sim.frame} sličic</p>`) });
  showMenu();
}

/* ------------------------------------------------------------ dogodki */
$('#btnCont').addEventListener('click', () => { A.sfx('click'); playContinue(); });
$('#btnDaily').addEventListener('click', () => { A.sfx('click'); playDaily(); });
$('#btnPractice').addEventListener('click', () => {
  const n = +$('#prSec').value || 1;
  if (n > get('reach', 1)) return ui.toast('Ta odsek moraš najprej doseči na Poti.', { icon: '🔒' });
  playPractice(n, $('#prSlow').checked, $('#prInf').checked);
});
for (const [id, k] of [['optSound', 'sound'], ['optCrt', 'crt'], ['optTape', 'tape'], ['optSwap', 'swap'], ['optGhost', 'ghost'], ['optGhostF', 'ghostFriend'], ['optGhostB', 'ghostBoard']]) {
  $('#' + id).addEventListener('change', e => { opt[k] = e.target.checked; if (k === 'sound') A.setMuted(!opt.sound); if (k.startsWith('ghost')) ghostCache.clear(); saveOpt(); });
}
$('#btnMute').addEventListener('click', () => {
  opt.sound = !opt.sound; saveOpt(); A.setMuted(!opt.sound); A.unlock();
  $('#btnMute').textContent = opt.sound ? '🔊' : '🔇';
  if (opt.sound && ctrl && !ctrl.paused && (ctrl.sim.phase === 'ride' || ctrl.sim.phase === 'boss')) A.playSong(ctrl.sim.boss ? 'boss' : A.rideSong(ctrl.sim.sec.theme));
});
$('#btnPause').addEventListener('click', pauseMenu);
document.addEventListener('visibilitychange', () => {
  if (document.hidden && ctrl && !ctrl.sim.over && ctrl.sim.mode !== 'dirka' && !document.querySelector('.mg-modal-back')) pauseMenu();
});
for (const b of document.querySelectorAll('#repCtl [data-speed]')) b.addEventListener('click', () => {
  ctrl?.setSpeed?.(+b.dataset.speed);
  document.querySelectorAll('#repCtl [data-speed]').forEach(x => x.setAttribute('aria-pressed', x === b));
});
$('#btnSkipBoss').addEventListener('click', () => {
  if (!ctrl) return;
  const s0 = ctrl.sim;
  const target = s0.secs.findIndex((x, i) => i >= s0.si && x.boss);
  if (target < 0) return ui.toast('Na tej progi ni šefa.', { icon: '🦖' });
  ctrl.fastForward(s => s.phase === 'boss' || s.si > target);
});
$('#btnQuit').addEventListener('click', async () => {
  if (!ctrl) return;
  const race = ctrl.sim.mode === 'dirka';
  if (!race) { ctrl.pause(); input?.setActive(false); }
  const ok = await ui.confirm(race ? 'Odstopiš iz dirke?' : 'Prekineš vožnjo? Točke do zdaj se štejejo.', { danger: true });
  if (!ctrl) return;
  input?.setActive(true);
  if (ok) ctrl.quit(); else if (!race) ctrl.resume();
});
addEventListener('keydown', e => {
  if ((e.code === 'Escape' || e.code === 'KeyP') && ctrl && !document.querySelector('.mg-modal-back')) { e.preventDefault(); pauseMenu(); }
});

/* ------------------------------------------------------------ zagon */
const joined = initMp({
  start, showMenu, showScreen, fmt, resultsHtml, skinOf, unlock, rememberRival,
  reach: () => get('reach', 1),
  xp: o => xpFor(o),
});
if (DEBUG) renderDebug($('#debugCard'), o => playDebug(o));
if (REPLAY) playReplay(REPLAY);
else if (DEMO) playDemo();
else if (!joined) showMenu();
