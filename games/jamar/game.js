/* =====================================================================
   JAMAR — vstop: hub, meni, načini (Pot z 2. krogom, Nadaljuj od nivoja, Izbira nivoja, Trening, Dnevni izziv), zgodba, menjalec,
   ghosti (moj / prijatelj / z lestvice), nagrade, napredek online,
   ?replay=zadnji|dnevni|<nivo>|<koda>, ?demo=<nivo>, ?debug=1.
   ===================================================================== */
import { hub, ui } from '../../shared/hub.js';
import { postaviMeni } from '../../shared/meni.js';
import * as S from '../../shared/storage.js';
import { applyCrt, reducedMotion } from '../../shared/retro/crt.js';
import { play } from './play.js';
import { createInput } from './input.js';
import { IN, carryOf } from './sim.js';
import { T, at } from './engine/physics.js';
import { CLIMB } from './engine/tiles.js';
import { W, H, HUD_H, FPS, resetBalance, UPGRADES, UP_ALL } from './balance.js';
import { levelHash } from './levels.js';
import { startCloud } from './cloud.js';
import { fromCode, toCode, validReplay, asGhost, toB64, fromB64, MAX_GHOST_B64 } from './replay.js';
import { compileCmd } from './bot.js';
import { xpFor, framesToMs, fmtTime, recordOf, mergeRecord, countBeats, dailyBoard, dailyBoardPoints } from './score.js';
import { STORY, STORY_BEFORE, drawBoot, drawTitle, BOOT } from './overlay.js';
import { ACH, fmt, renderAch, renderDebug, renderLevels, resultsHtml, ghostTable } from './ui-game.js';
import { balance, upFor, ranked } from './menjalec.js';
import { openTrader } from './ui-menjalec.js';
import { lookFrom, MARKS } from './looks.js';
import { buildDaily, dailyTheme, THEME_NAMES } from './daily.js';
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
/** Odklenjeni nivoji: zapis »reach« ali naslednji za zadnjim končanim (novi nivoji se odprejo tudi starim igralcem). */
const reach = () => { const lv = get('lv', {}); return Math.max(1, Math.min(MAIN.length, Math.max(get('reach', 1), ...MAIN.map((id, i) => (lv[id]?.t || lv[id]?.m ? i + 2 : 1))))); };
const reach2 = () => Math.min(MAIN.length, get('reach2', 0));
const ups = () => get('up', 0) & UP_ALL, zaloga = () => ({ in: 0, out: 0, ...get('zaloga', {}) });
const opt = { sound: true, crt: false, dos: true, upJump: false, swap: false, ghost: true, ghostFriend: true, ghostBoard: true, withUp: false, picks: {}, ...(S.load(`${GAME}:opt`, {}) || {}) };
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
const LABELS = { pot: 'Pot', nadaljuj: 'Nadaljuj', nivo: 'Izbira nivoja', vadba: 'Trening', dnevni: 'Dnevni izziv' };
const prepHash = j => (j._h ||= levelHash(j));

/* ------------------------------------------------------------ menjalec in dnevni nivo */
const traderState = {
  z: zaloga, up: ups, get equipped() { return hub.profile?.equipped; },
  save(z, up) { set('zaloga', z); set('up', up); },
  onBuy(k, up) { if (up === UP_ALL) unlock('menjalec'); },
};
const trader = go => openTrader(traderState, { go, reduced: REDUCED, sfx: A.sfx });
const chunkCache = {}, dayCache = {};
/** Nivo dneva (za vse enak); kosi teme se naložijo šele zdaj. */
async function dailyLevel(day) {
  if (dayCache[day]) return dayCache[day];
  const theme = dailyTheme(day);
  chunkCache[theme] ||= await (await fetch(`chunks/${theme}.json`, { cache: 'no-cache' })).json();
  return (dayCache[day] = buildDaily(day, chunkCache[theme]));
}

/* ------------------------------------------------------------ meni */
let titleRaf = 0;
function animateTitle() {
  cancelAnimationFrame(titleRaf);
  const c = $('#titleCv').getContext('2d');
  c.imageSmoothingEnabled = false;
  let f = 0;
  const look = lookFrom(hub.profile?.equipped, ups()).body;
  const tick = () => { drawTitle(c, f++, REDUCED, look); if (!REDUCED) titleRaf = requestAnimationFrame(tick); };
  tick();
}
const options2 = n => (n ? `<optgroup label="DRUGI LOV">${INFO.slice(0, n).map(L => `<option value="2:${L.id}">2. krog · ${L.id} ${ui.esc(L.name)}</option>`).join('')}</optgroup>` : '');
const options = n => INFO.map((L, i) => `<option value="${L.id}" ${i >= n ? 'disabled' : ''} ${i === n - 1 ? 'selected' : ''}>${L.id} ${ui.esc(L.name)}${i >= n ? ' 🔒' : ''}</option>`).join('');
const OPTS = [['optSound', 'sound'], ['optCrt', 'crt'], ['optDos', 'dos'], ['optUpJump', 'upJump'], ['optSwap', 'swap'], ['optGhost', 'ghost'], ['optGhostF', 'ghostFriend'], ['optGhostB', 'ghostBoard'], ['optUp', 'withUp']];
const meni = postaviMeni($('#nacini'), {
  igraj: { id: 'btnPot', opis: '', klik: () => { A.sfx('click'); runPot(); } },
  nacini: [
    { nacin: 'dnevni', opis: 'Vsak dan nov nivo, enak za vse, brez nadgradenj.', panel: '#pDnevni' },
    { nacin: 'nadaljuj', panel: '#pNadaljuj' },
    { nacin: 'nivoji', opis: 'Posamezen nivo za najkrajši čas, medalje in skrivnosti.', panel: '#pNivoji' },
    { nacin: 'poseben', id: 'menjalec', ikona: '🍖', ime: 'Vaški menjalec', opis: 'Presežek hrane zamenjaj za trajne nadgradnje.', panel: '#pMenjalec' },
    { nacin: 'trening', opis: 'Počasneje in nesmrtno, za spoznavanje nivojev. Ne šteje na lestvico.', panel: '#pTrening' },
  ],
});
async function renderMenu() {
  const n = reach(), best = get('best', 0), up = ups(), st = { runs: 0, kills: 0, pieces: 0, secrets: 0, ...get('stats', {}) };
  meni.igraj({ opis: `Pet dežel, 13 nivojev, 3 življenja${best ? ` · rekord ${fmt(best)}` : ''}` });
  meni.stanje('nadaljuj', n > 1 ? `odklenjenih ${n} od ${INFO.length} nivojev` : 'najprej končaj 1-1');
  $('#contSel').innerHTML = options(n) + options2(reach2()); $('#prSel').innerHTML = options(n);
  $('#btnCont').disabled = n <= 1;
  $('#btnCont').textContent = n > 1 ? 'Nadaljuj od nivoja (0 točk, brez lestvice)' : 'Nadaljuj (najprej končaj 1-1)';
  $('#foodStore').textContent = `🍖 ${fmt(balance(zaloga(), up))}`;
  meni.stanje('menjalec', `v zalogi ${fmt(balance(zaloga(), up))}`);
  $('#upOwned').innerHTML = UPGRADES.map(u => `<span class="${up & u.bit ? 'on' : ''}" title="${ui.esc(u.name)}${up & u.bit ? '' : ` (🍖 ${u.cost})`}">${u.icon}</span>`).join('');
  $('#optUpRow').classList.toggle('mg-hidden', !up);
  const day = hub.dailySeed(), d = get('daily', null), played = d?.day === day, rep = get('dayrep', null);
  $('#dailyTheme').textContent = THEME_NAMES[dailyTheme(day)];
  $('#dailyState').textContent = played ? (d.done ? `danes ${fmt(d.score)}${d.won ? ' ✓' : ''}` : 'poskus porabljen') : 'prvi poskus šteje';
  meni.stanje('dnevni', $('#dailyState').textContent, !played);
  $('#btnDaily').textContent = played ? 'Ponovi za trening' : 'Začni dnevni izziv';
  $('#dailyRep').classList.toggle('mg-hidden', rep?.day !== day);
  renderPicks();
  $('#stats').innerHTML = `Lovov <b>${fmt(st.runs)}</b> · premlatenih <b>${fmt(st.kills)}</b> · pobrane hrane <b>${fmt(st.pieces)}</b> · skrivnosti <b>${fmt(st.secrets)}</b>`;
  renderLevels($('#levels'), INFO, get('lv', {}), n, id => !!get('ghost:' + id, null));
  for (const [id, k] of OPTS) $('#' + id).checked = !!opt[k];
  try { have = new Set((await hub.getAchievements()).map(a => a.key)); } catch { /* brez povezave */ }
  renderAch($('#achList'), have);
}
/** Izbrani igralci z lestvice (ghosti po nivojih). */
function renderPicks() {
  const list = Object.entries(opt.picks || {}).filter(([id]) => LV[id]);
  $('#ghostPicks').innerHTML = list.length ? list.map(([id, p]) => `<button type="button" class="mg-btn mg-btn--ghost mg-btn--small" data-pick="${id}" title="Odstrani ghosta">👻 ${id}: ${ui.esc(p.nickname)} ✕</button>`).join(' ') : 'Na časovni lestvici klikni igralca: predvajaj njegov tek ali ga izberi za ghosta.';
}
$('#ghostPicks').addEventListener('click', e => { const b = e.target.closest('[data-pick]'); if (b) { delete opt.picks[b.dataset.pick]; saveOpt(); renderPicks(); } });
let board = null;
function renderBoard() {
  const pts = v => fmt(v) + ' točk';
  board = ui.leaderboard($('#board'), {
    title: 'Lestvica', format: pts,
    onRow: (row, tr, tab) => boardRow(row, tab),
    tabs: [{ label: 'Pot', seed: 'pot', period: 'all' }, { label: '📅 Dnevni', seed: hub.dailySeed(), period: 'today', format: v => pts(dailyBoardPoints(v)) },
      ...INFO.map(L => ({ label: `⏱ ${L.id}`, seed: 'nivo:' + L.id, period: 'all', order: 'asc', format: v => fmtTime(v) })),
      ...INFO.map(L => ({ label: `★ ${L.id}`, seed: 'tocke:' + L.id, period: 'all', format: pts }))],
  });
}
/** Klik na vrstico lestvice: predvajaj posnetek ali izberi ghosta (časovne lestvice nivojev in dnevni nivo). */
async function boardRow(row, tab) {
  const m = /^nivo:(.+)$/.exec(tab?.seed || ''), day = /^\d{4}-\d{2}-\d{2}$/.test(tab?.seed || '') ? tab.seed : null;
  if (!m && !day) return ui.toast('Posnetke imata časovna lestvica nivoja (⏱) in dnevna lestvica.', { icon: '🎞️' });
  const name = row.nickname || 'Igralec';
  let g = null;
  try { g = await hub.getGhost({ level: m ? `nivo:${m[1]}` : `dnevni:${day}`, userId: row.user_id }); } catch { /* brez povezave */ }
  const rep = g && fromB64(g.data);
  if (!rep) return ui.toast(`${name} tu nima objavljenega posnetka.`, { icon: '👻' });
  const acts = [{ label: 'Predvajaj', value: 'play', kind: 'primary' }];
  if (m && row.user_id !== hub.userId) acts.unshift({ label: 'Izberi za ghosta', value: 'pick' });
  const v = await ui.modal({ title: `Posnetek: ${name}`, html: `<p>${m ? `Nivo ${ui.esc(m[1])} · ${fmtTime(g.time_ms)}` : `Dnevni izziv · ${fmt(g.time_ms)} točk`}</p>`, actions: acts });
  if (v === 'pick') { opt.picks = { ...opt.picks, [m[1]]: { user_id: row.user_id, nickname: name } }; opt.ghostBoard = true; saveOpt(); renderMenu(); ui.toast(`Ghost za ${m[1]}: ${name}.`, { icon: '👻' }); }
  if (v === 'play') { await watch(rep, { name, look: lookFrom(row.equipped) }); showMenu(); }
}
/** Retro predvajalnik enega posnetka. */
async function watch(rep, { name = '', look } = {}) {
  const j = /^dnevni-/.test(rep.id) ? await dailyLevel(rep.id.slice(7)).catch(() => null) : LV[rep.id];
  if (!j || prepHash(j) !== rep.h) { await ui.modal({ title: 'Posnetek', html: '<p>Posnetek je za starejšo različico nivoja.</p>' }); return null; }
  return level(j, { rep, mode: rep.mode, round: rep.round, look, label: `Posnetek · ${name || rep.id}`, mark: name ? name.toUpperCase() : 'POSNETEK' });
}

/* ------------------------------------------------------------ ghosti: moj, najboljši prijatelj, igralec z lestvice */
async function loadGhosts(id) {
  const out = [], lev = `nivo:${id}`, mine = opt.ghost ? get('ghost:' + id, null) : null;
  if (mine) out.push({ rep: mine, name: 'TI', color: MARKS.me, look: lookFrom(hub.profile?.equipped).body, who: 'me' });
  if (!opt.ghostFriend && !(opt.ghostBoard && opt.picks?.[id])) return out;
  let rows = [];
  try { rows = await hub.getGhosts({ level: lev, limit: 50 }); } catch { return out; }
  const add = async (row, who) => {
    if (!row || out.some(g => g.user === row.user_id)) return;
    try {
      const g = await hub.getGhost({ level: lev, userId: row.user_id }), rep = g && fromB64(g.data);
      if (rep?.id === id && rep.h === prepHash(LV[id])) out.push({ rep, name: (row.nickname || '?').toUpperCase().slice(0, 12), color: MARKS[who], look: lookFrom(row.equipped).body, who, user: row.user_id });
    } catch { /* brez povezave */ }
  };
  const others = rows.filter(r => r.user_id !== hub.userId);
  if (opt.ghostFriend) await add(others[0], 'friend');
  if (opt.ghostBoard && opt.picks?.[id]) await add(others.find(r => r.user_id === opt.picks[id].user_id), 'board');
  return out;
}
const within = (p, ms, d) => Promise.race([p, new Promise(r => { setTimeout(() => r(d), ms); })]);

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
 * Odigraj en nivo (id ali JSON). o: { mode: 'pot'|'nivo'|'vadba'|'dnevni', label, carry, up, round, god, speed, rep, masks, ghosts, look, debug, setup,
 * practice: ponovitev dnevnega nivoja (brez dosežkov) }.
 */
async function level(id, o) {
  const real = !o.rep && !o.masks && !o.debug && !o.practice && o.mode !== 'vadba', j = typeof id === 'string' ? LV[id] : id, up = o.rep ? o.rep.up || 0 : o.up || 0;
  const look = o.look || lookFrom(hub.profile?.equipped, up);
  if (!o.debug) resetBalance();
  enterPlay(o.label, !!(o.rep || o.masks));
  for (const b of document.querySelectorAll('#repCtl [data-speed]')) b.setAttribute('aria-pressed', b.dataset.speed === '1');
  const near = () => { const p = ctrl?.sim.p, g = ctrl?.sim.grid; return !!p && (p.st === 'pleza' || [0, -T, -T * 2].some(d => at(g, p.x, p.y - 1 + d) & CLIMB)); };
  input = createInput({ buttons: { [IN.LEFT]: $('#bLeft'), [IN.RIGHT]: $('#bRight'), [IN.UP]: $('#bUp'), [IN.DOWN]: $('#bDown'), [IN.JUMP]: $('#bJump'), [IN.ATTACK]: $('#bHit') }, upJump: () => opt.upJump, climb: near });
  ctrl = play({
    canvas: $('#cv'), hud: $('#hud'), level: j, up, round: o.round || 1, look, mode: o.mode, carry: o.carry, god: o.god, input: input.mask, rep: o.rep, replay: o.rep?.inputs, masks: o.masks,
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
  if (ev.t === 'bossDown') { if (!s.L.daily) BOSS_ACH[ev.kind]?.(); report('boss'); }
  if (ev.t === 'dismount' && ev.clean) unlock('jezdec');
  if (ev.t === 'pogo' && ev.n >= 5) unlock('pogo');
  if (ev.t === 'food' && ev.combo >= 8) unlock('niz');
  if (ev.t === 'item' && ev.k === 'zob') unlock('zlati-zob');
  if (ev.t === 'secret') report('secret');
}

const BOSS_ACH = { rilec: () => unlock('rilec'), godrnjac: () => unlock('godrnjac'), sablozob: () => unlock('sablozob'), ognjerog: () => unlock('ognjerog'), pozeruh: () => unlock('pozeruh') };
/** Konec nivoja (končan ali ne): napredek, medalje, lestvice, posnetek in objava ghosta, dosežki. */
function saveLevel(res, mode) {
  const m = res.summary, id = m.id, won = m.won, fair = ranked(m.up, m.round);
  const st = { runs: 0, kills: 0, pieces: 0, secrets: 0, ...get('stats', {}) };
  set('stats', { ...st, kills: st.kills + m.kills, pieces: st.pieces + m.pieces, secrets: st.secrets + m.secretsN });
  if (won && m.reserve) { const z = zaloga(); set('zaloga', { ...z, in: z.in + m.reserve }); }
  if (m.bonus) return;
  const lv = get('lv', {});
  set('lv', { ...lv, [id]: mergeRecord(lv[id], recordOf(m, fair)) });
  if (!won) return;
  const i = MAIN.indexOf(id);
  set('reach', Math.max(get('reach', 1), Math.min(MAIN.length, i + 2)));
  if (m.round === 2) set('reach2', Math.max(get('reach2', 0), Math.min(MAIN.length, i + 2)));
  if (fair) {
    hub.submitScore(framesToMs(m.frames), { seed: 'nivo:' + id, meta: { medal: m.medal } }).catch(() => {});
    hub.submitScore(m.gained, { seed: 'tocke:' + id, meta: { secrets: m.secretsN } }).catch(() => {});
    const rep = asGhost(res.rep, m.gained), g = get('ghost:' + id, null);
    if (rep && validReplay(rep)) {
      if (!g || g.h !== rep.h || rep.frames < g.frames) set('ghost:' + id, rep);
      const data = toB64(rep);
      if (data.length <= MAX_GHOST_B64) hub.saveGhost({ level: 'nivo:' + id, timeMs: framesToMs(rep.frames), data }).catch(() => {});
    }
  }
  report('level');
  if (m.boss) report('world');
  if (m.boss === 'pozeruh') { report('finale'); if (m.round === 1) set('reach2', Math.max(get('reach2', 0), 1)); }
  if (m.wet > 300 && !m.wetHurt && !m.deaths) unlock('globoko');
  if (m.lettersN === 5) report('letters');
  if (id === '1-1') unlock('prvi-lov');
  if (m.food >= m.quota * 2) unlock('polna-shramba');
  if (m.secretsN === m.secretsAll) unlock('iskalec');
  if (m.lettersN === 5) unlock('jamar');
  if (m.clean) unlock('brez-praske');
  const full = k => get('lv', {})[k]?.f;
  if (MAIN.slice(0, 6).every(full)) unlock('100');
  if (MAIN.every(full)) unlock('100-vse');
}

/** Nagrade po teku (enkrat na tek, ne na nivo). */
async function reward(list, score, mode, { daily = false, ghosts = 0 } = {}) {
  const done = list.filter(m => m.won && !m.bonus), st = { runs: 0, ...get('stats', {}) };
  set('stats', { ...st, runs: st.runs + 1 });
  const xp = xpFor({ levels: done.length, bosses: list.filter(m => m.boss).length, full: done.filter(m => m.full).length, finale: list.filter(m => m.boss === 'pozeruh').length, daily: daily && done.length > 0, ghosts });
  hub.awardXp(xp, 'Jamar').catch(() => {});
  const pieces = list.reduce((n, m) => n + m.pieces, 0), tens = Math.floor(((S.load(key('ostanek'), 0) || 0) + pieces) / 10);
  S.save(key('ostanek'), ((S.load(key('ostanek'), 0) || 0) + pieces) % 10);       // naloga šteje po 10 kosov
  if (tens) report('food', 1, { times: tens });
  report('score', score);
  hub.reportGame({ won: done.length > 0, players: 1, score, daily }).catch(() => {});
  if (mode === 'pot' && score > 0) { set('best', Math.max(get('best', 0), score)); await hub.submitScore(score, { seed: 'pot', meta: { level: list.at(-1)?.id, levels: done.length, round: list.at(-1)?.round || 1 } }).catch(() => {}); }
  return xp;
}

/* ------------------------------------------------------------ načini */
const bootScene = () => (opt.dos && !REDUCED ? [[BOOT.length * 9 + 40, drawBoot]] : []);
let booted = false;

async function runPot(from = null) {
  const mode = from ? 'nadaljuj' : 'pot', list = [], reps = [], [, r0, id0] = /^(?:(2):)?(.+)$/.exec(from || ORDER[0]);
  let i = ORDER.indexOf(id0), round = r0 ? 2 : 1, carry = null, res = null, end = false;
  enterPlay(LABELS[mode]);
  if (!booted) { booted = true; const b = bootScene(); if (b.length) await runScene(b); }
  if (!from) await runScene(STORY.uvod, 'naslov');
  for (;;) {
    const id = ORDER[i], story = round === 1 && STORY_BEFORE[id];
    if (story && (!from || list.length)) { enterPlay(LABELS[mode]); await runScene(STORY[story], 'naslov'); }
    res = await level(id, { mode: 'pot', label: `${LABELS[mode]}${round === 2 ? ' · 2. krog' : ''} · ${LV[id].bonus ? 'bonus' : id}`, carry, up: upFor('pot', ups()), round });
    saveLevel(res, mode);
    list.push(res.summary); reps.push(res.rep);
    if (!res.summary.won) break;
    carry = carryOf(res.sim);
    if (++i < ORDER.length) { if (res.summary.boss) await trader('Naprej na lov'); continue; }
    // Požeruh je premagan: konec zgodbe, špica, nato 2. krog
    enterPlay(LABELS[mode]);
    if (round === 2) { unlock('drugi-lov'); end = true; await runScene(STORY.zmaga2, 'finale'); break; }
    await runScene(STORY.konec, 'finale'); await runScene(STORY.spica, 'finale');
    await trader('V DRUGI LOV');
    enterPlay(LABELS[mode]);
    await runScene(STORY.drugi, 'naslov');
    i = 0; round = 2;
  }
  S.save(`${GAME}:last:${uid()}`, reps);
  const score = res.sim.score, finale = list.some(m => m.boss === 'pozeruh');
  const xp = await reward(list, score, mode);
  const extra = end ? '<p class="mg-center">🏆 <b>DRUGI LOV je končan.</b> Vas Kamnišče ti postavi kip.</p>' : finale ? '<p class="mg-center">🍖 Požeruh je premagan in shramba vrnjena. Prišel si do <b>2. kroga</b>.</p>' : mode === 'nadaljuj' ? '<p class="mg-center mg-small mg-muted">»Nadaljuj od nivoja« ne gre na lestvico Poti — šteje pa za nivoje.</p>' : '';
  const v = await ui.results([{ ...(hub.profile || {}), id: hub.userId, score, scoreText: fmt(score) + ' točk', xp }], { title: end ? 'Mojster lova!' : finale ? 'Shramba je vrnjena!' : 'Konec lova', again: 'Še enkrat', extraHtml: resultsHtml(list, extra) });
  return v === 'again' ? runPot(from) : showMenu();
}
async function runLevel(id) {
  const ghosts = await within(loadGhosts(id), 3500, []), g = get('ghost:' + id, null), up = upFor('nivo', ups(), opt.withUp);
  const res = await level(id, { mode: 'nivo', label: `Nivo ${id}${up ? ' · z nadgradnjami' : ''}`, ghosts, up });
  const m = res.summary, fair = ranked(m.up, m.round);
  S.save(`${GAME}:last:${uid()}`, [res.rep]);
  saveLevel(res, 'nivo');
  // premagani ghosti drugih igralcev (brez nadgradenj)
  const beats = m.won && fair ? ghosts.filter(q => q.who !== 'me' && m.frames < q.rep.frames).length : 0;
  let paid = 0;
  if (beats) { unlock('lovec-ghostov'); hub.reportEvent(`${GAME}:ghost-beat`, 1, { times: beats }).catch(() => {}); const c = countBeats(get('beat', null), hub.dailySeed(), beats); set('beat', c.cur); paid = c.n; }
  const xp = await reward([m], m.score, 'nivo', { ghosts: paid }), next = MAIN[MAIN.indexOf(id) + 1];
  const faster = (up ? '<p class="mg-center mg-small mg-muted">🎒 Z nadgradnjami: ne šteje za lestvice, medalje in ghoste.</p>' : '') + (m.won ? ghostTable(ghosts, m.frames) : '') +
    (m.won && fair && g && g.h === res.rep.h && m.frames < g.frames ? `<p class="mg-center">👻 Hitrejši od svojega najboljšega za <b>${fmtTime(framesToMs(g.frames - m.frames))}</b>!</p>` : '') + (beats ? `<p class="mg-center">👻 Premagan ghost prijatelja${paid ? ` (+${paid * 10} XP)` : ''}!</p>` : '');
  const v = await ui.results([{ ...(hub.profile || {}), id: hub.userId, score: m.score, scoreText: m.won ? fmtTime(framesToMs(m.frames)) : fmt(m.score) + ' točk', xp }], {
    title: m.won ? `${id} je končan!` : 'Lov prekinjen', again: 'Še enkrat', extraHtml: resultsHtml([m], faster + (m.won && next ? `<p class="mg-center mg-small mg-muted">Odklenjen: ${next} ${ui.esc(LV[next].name)}</p>` : '')),
  });
  return v === 'again' ? runLevel(id) : showMenu();
}
async function runPractice(id) {
  const res = await level(id, { mode: 'vadba', god: true, up: upFor('vadba', ups()), speed: 0.75, label: `Trening · ${id}`, mark: 'TRENING' });
  const v = await ui.modal({ title: 'Trening', html: resultsHtml([res.summary]), actions: [{ label: 'Še enkrat', value: 'again' }, { label: 'Meni', value: 'menu', kind: 'primary' }] });
  return v === 'again' ? runPractice(id) : showMenu();
}
/** Dnevni nivo: prvi poskus šteje (zapisan ob začetku, velja na vseh napravah), nadaljnji so vadba. */
async function runDaily() {
  const day = hub.dailySeed(), d = get('daily', null), first = d?.day !== day, mine = get('dayrep', null);
  let j;
  try { j = await dailyLevel(day); } catch (e) { console.warn('dnevni nivo:', e.message); return ui.toast('Dnevnega nivoja ni bilo mogoče naložiti.', { icon: '⚠️' }); }
  if (first) set('daily', { day, done: false, won: false, score: 0, frames: 0 });
  const ghosts = !first && opt.ghost && mine?.day === day ? [{ rep: mine.rep, name: 'TI', color: MARKS.me, look: lookFrom(hub.profile?.equipped).body, who: 'me' }] : [];
  const res = await level(j, { mode: 'dnevni', label: `Dnevni izziv · ${day}${first ? '' : ' · trening'}`, mark: first ? '' : 'TRENING', ghosts, practice: !first });
  const m = res.summary, score = m.score;
  let xp = 0;
  if (first) {
    set('daily', { day, done: true, won: m.won, score, frames: m.frames });
    if (validReplay(res.rep)) set('dayrep', { day, score, rep: res.rep });
    if (m.won) { unlock('dnevni'); if (m.reserve) { const z = zaloga(); set('zaloga', { ...z, in: z.in + m.reserve }); } }
    report('daily');
    if (score > 0) {
      await hub.submitScore(dailyBoard(score, m.frames), { seed: day, meta: { score, frames: m.frames, won: m.won } }).catch(() => {});
      const data = toB64(res.rep);
      if (validReplay(res.rep) && data.length <= MAX_GHOST_B64) hub.saveGhost({ level: 'dnevni:' + day, timeMs: score, data, order: 'desc' }).catch(() => {});
    }
    xp = await reward([m], score, 'dnevni', { daily: true });
  }
  const extra = first ? `<p class="mg-center">${m.won ? '📅 Dnevni nivo je končan!' : 'Poskus je zapisan.'} Jutri te čaka nov.</p>` : '<p class="mg-center mg-small mg-muted">Trening: šteje samo prvi poskus dneva.</p>';
  const v = await ui.results([{ ...(hub.profile || {}), id: hub.userId, score, scoreText: fmt(score) + ' točk', xp }], { title: m.won ? 'Dnevni nivo je končan!' : 'Konec dnevnega lova', again: 'Vadi še enkrat', extraHtml: resultsHtml([m], extra) });
  return v === 'again' ? runDaily() : showMenu();
}
/** code: 'zadnji' | 'dnevni' | id nivoja | koda. Pot je zaporedje posnetkov. */
async function runReplay(code) {
  const raw = code === 'zadnji' ? S.load(`${GAME}:last:${uid()}`, null) : code === 'dnevni' ? get('dayrep', null)?.rep : LV[code] ? get('ghost:' + code, null) : fromCode(code);
  const reps = (Array.isArray(raw) ? raw : [raw]).filter(r => validReplay(r) && (LV[r.id] || /^dnevni-\d{4}-\d{2}-\d{2}$/.test(r.id)));
  if (!reps.length) { await ui.modal({ title: 'Posnetek', html: '<p>Posnetka ni (ali ni veljaven).</p>' }); return showMenu(); }
  let html = '';
  for (const rep of reps) {
    const res = await watch(rep);
    if (!res) continue;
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
  if (o.story) { enterPlay('Zgodba'); for (const k of o.story.split('+')) await runScene(STORY[k], ['konec', 'spica', 'zmaga2'].includes(k) ? 'finale' : 'naslov'); return showMenu(); }
  if (o.trader) { const z = zaloga(); set('zaloga', { ...z, in: z.in + 500 }); await trader(); return renderMenu(); }
  if (o.demo) return runDemo(o.id, o.debug);
  if (o.id === 'dnevni') o.id = await dailyLevel(o.day || hub.dailySeed());
  const setup = s => {
    const A0 = s.L.boss?.A;
    if (o.boss && A0) { s.p.x = (A0.x0 - 3) * T; s.p.y = A0.y1 * T; s.food = s.L.quota; } else if (o.x != null) { s.p.x = o.x * T + T / 2; if (o.y != null) s.p.y = (o.y + 1) * T; }
    if (o.quota) s.food = s.L.quota;
    s.time = 600 * FPS;
  };
  const res = await level(o.id, { mode: 'nivo', god: o.god, speed: o.speed, debug: o.debug, up: o.up ? UP_ALL : 0, round: o.round || 1, setup, label: `Debug · ${o.id.id || o.id}`, mark: 'DEBUG' });
  resetBalance();
  await ui.modal({ title: 'Debug tek', html: resultsHtml([res.summary], `<p>${fmt(res.sim.score)} točk · ${res.sim.frame} sličic</p>`) });
  showMenu();
}

/* ------------------------------------------------------------ dogodki */
const click = (id, f) => $(id).addEventListener('click', () => { A.unlock(); A.sfx('click'); f(); });
click('#btnCont', () => runPot($('#contSel').value));
click('#btnPractice', () => runPractice($('#prSel').value));
click('#btnDaily', () => runDaily());
click('#dailyRep', () => runReplay('dnevni'));
click('#btnTrader', async () => { await trader(); renderMenu(); });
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
$('#repPause').addEventListener('click', () => { if (!ctrl) return; if (ctrl.paused) ctrl.resume(); else ctrl.pause(); $('#repPause').textContent = ctrl.paused ? '▶' : '⏸'; });
$('#repSkip').addEventListener('click', () => ctrl?.skip(600));
for (const b of document.querySelectorAll('#repCtl [data-speed]')) b.addEventListener('click', () => {
  ctrl?.setSpeed(+b.dataset.speed);
  for (const x of document.querySelectorAll('#repCtl [data-speed]')) x.setAttribute('aria-pressed', x === b);
});
addEventListener('keydown', e => { if ((e.code === 'Escape' || e.code === 'KeyP') && ctrl && !modalOpen()) { e.preventDefault(); pauseMenu(); } });

/* ------------------------------------------------------------ zagon */
if (DEBUG) renderDebug($('#debugCard'), [...ORDER.map(id => ({ id, name: LV[id].name, w: LV[id].w, h: LV[id].h })), { id: 'dnevni', name: 'DNEVNI NIVO', w: '–', h: '–' }], runDebug);
if (REPLAY) runReplay(REPLAY);
else if (DEMO) runDemo(DEMO);
else showMenu();
