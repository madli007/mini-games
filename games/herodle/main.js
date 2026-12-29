/* =====================================================================
   HERODLE — zagon, zavihki načinov, statistika, nastavitve, pomoč,
   »Prijatelji danes«, arhiv, popolni dan. Načini so ločeni moduli
   (modes/*.js) z enakim vmesnikom; nov način = nov modul + vrstica v MODES.
   ===================================================================== */
import { hub, ui, util } from '../../shared/hub.js';
import { HEROES } from './heroes.js';
import {
  ATTRS, POOLS, POOL_IDS, HINT_MODES, HINT_MODE_IDS, computeStats, pluralPoskus, poolLabel, compare, cmpOpts, isHintMode, modeLabel,
  isPerfectDay, shareAllText, archiveDates, fmtDate, XP_PERFECT, XP_ARCHIVE, puzzleNumber,
  dayLevel, levelText, weekday, LEVELS, DEBUT_ATTR, FILM_ATTR, streaks, EVERY_MODE_IDS,
  isNewMode, modeOnDate, hintEntry, NEW_MODE_IDS, OBA_POGLEDA_MAX, PUZZLE_MODES, PUZZLE_MODE_IDS, isPuzzleMode, modeIcon,
  isUltraDay, ULTRA_LINE, XP_ULTRA, ULTRA_MODES, chiliTag, isSunday, daysToSunday, weekStreaks,
} from './logic.js';
import * as G from './groups.js';
import * as O from './oddone.js';
import * as T from './timeline.js';
import * as daily from './daily.js';
import * as store from './store.js';
import * as sound from './sound.js';
import * as klasika from './modes/klasika.js';
import * as emoji from './modes/emoji.js';
import * as kostum from './modes/kostum.js';
import * as dosje from './modes/dosje.js';
import * as opis from './modes/opis.js';
import * as silhueta from './modes/silhueta.js';
import * as skupine from './modes/skupine.js';
import * as mega from './modes/skupine-mega.js';
import * as vsiljivec from './modes/vsiljivec.js';
import * as trak from './modes/trak.js';
import { token } from './search.js';
import { enrichCards } from './bonus.js';
import { shareOut, reduced } from './share.js';
import { attemptsOf } from './modes/hintmode.js';
import * as herodex from './herodex.js';
import { createPractice } from './practice.js';
import { createDuel } from './duel/duel.js';
import { renderDayStats, weekLine } from './stats-day.js';
import { renderGroupsDay } from './groups-day.js';
import { createSeason } from './season-ui.js';
import { createLeague } from './league-ui.js';
import { gameAch } from '../../shared/achievements.js';

const GAME = 'herodle';
const $ = s => document.querySelector(s);
const esc = ui.esc;

/** Registrirani načini (vrstni red = zavihki in »Naslednji način →«). */
const MODES = [klasika, emoji, kostum, dosje, opis, silhueta, skupine, mega, vsiljivec, trak];
/** Skupini zavihkov: »Ugani lik« (lik dneva) in »Uganke« (Skupine, Vsiljivec, Trak). */
const TAB_GROUPS = [
  { label: 'Ugani lik', modes: [klasika, emoji, kostum, dosje, opis, silhueta] },
  { label: 'Uganke', modes: [skupine, mega, vsiljivec, trak] },
];
/** Načini, ki imajo na dan dnevno uganko (Opis in Silhueta šele od MODES_V3_FROM, Vsiljivec in Trak od MODES_V4_FROM). */
const activeModes = (d = date) => MODES.filter(m => modeOnDate(m.id, d));
/** Načini z zavihkom: dnevni in Mega (med tednom pokaže odštevanje do nedelje). */
const tabModes = (d = date) => MODES.filter(m => m === mega || modeOnDate(m.id, d));
/** Načini popolnega dne (prompt 14; Skupine ga ne spremenijo — popolni dan + Skupine = super dan). */
const PERFECT_MODES = [klasika, emoji, kostum, dosje];

// naslovi, ikone in opisi: shared/achievements.js (katalog dosežkov)
export const ACH = gameAch('herodle');
const unlock = k => { const a = ACH.find(x => x.key === k); return a ? hub.unlock(k, { title: a.title, icon: a.icon }) : null; };

const byId = new Map(HEROES.map(h => [h.id, h]));
let date = null;
let current = null;     // trenutni način
let archive = null;     // { date, mode } ko je odprta arhivska uganka
let friends = null;     // ui.leaderboard
let practice = null;    // createPractice(…)
let duel = null;        // createDuel(…) — moduli načinov so med dvobojem zasedeni
let season = null;      // createSeason(…)
let league = null;      // createLeague(…)
let lastDaily = null;   // zadnji dnevni način (povratek iz arhiva / vadbe)

/* ------------------------------------------------------------------ */

function applySettings() {
  const s = store.getSettings();
  document.body.classList.toggle('hd-contrast', !!s.contrast);
  $('#btnSound').textContent = sound.isMuted() ? '🔇' : '🔊';
  $('#btnSound').setAttribute('aria-label', sound.isMuted() ? 'Vklopi zvok' : 'Utišaj');
}

function renderTabs() {
  const lvl = archive ? '' : levelText(date);
  const wait = !isSunday(date), left = daysToSunday(date);
  const text = m => (m === mega && wait ? `${left} d` : m.label);
  const full = m => (m === mega && wait ? `Mega: nov izziv v nedeljo` : m.label);
  const tab = m => `<button class="hd-tab${m === mega ? ' hd-tab--mega' : ''}${m === mega && wait ? ' is-wait' : ''}" role="tab" data-m="${m.id}" aria-selected="${m === current && !archive}" aria-label="${esc(full(m))}${m.isSolved(store, date) ? ', rešeno' : ''}" title="${esc(full(m))}">
    <span class="hd-tab__i" aria-hidden="true">${m.icon}</span> <span class="hd-tab__t" aria-hidden="true">${esc(text(m))}</span>${m.isSolved(store, date) ? '<i class="ok" aria-hidden="true">✓</i>' : ''}</button>`;
  const groups = TAB_GROUPS.map(g => ({ ...g, modes: g.modes.filter(m => tabModes().includes(m)) })).filter(g => g.modes.length);
  $('#modeTabs').innerHTML = (lvl ? `<span class="hd-level hd-level--${dayLevel(date)} hd-tabs__lvl" title="Težavnost dneva: pon/tor lahko, sre–pet srednje, sob/ned težko">${esc(lvl)}</span>` : '')
    + groups.map(g => `<div class="hd-tgroup hd-tgroup--n${g.modes.length}" role="group" aria-label="${esc(g.label)}"><span class="hd-tgroup__h">${esc(g.label)}</span><div class="hd-tgroup__row">${g.modes.map(tab).join('')}</div></div>`).join('');
  $('#modeTabs').querySelectorAll('.hd-tab').forEach(b => b.addEventListener('click', () => goMode(b.dataset.m)));
}

/** Preklopi na dnevni način (zapre arhiv). */
function goMode(id) {
  const m = tabModes().find(x => x.id === id);
  if (!m || (m === current && !archive)) return;
  if (archive) closeArchiveView(false);
  mountMode(m);
}

const modeDone = (m, d = date) => (m.isDone ? m.isDone(store, d) : POOL_IDS.some(p => klasika.isDone(store, p, d)));

/** Prvi nerešen današnji način za »Naslednji način →« (po vrstnem redu, za trenutnim). */
function nextMode(fromId) {
  const list = activeModes();
  const i = list.findIndex(m => m.id === fromId);
  const order = [...list.slice(i + 1), ...list.slice(0, Math.max(0, i))];
  const m = order.find(x => !modeDone(x));
  return m ? { id: m.id, label: m.label, icon: m.icon } : null;
}

function ctxFor() {
  return {
    hub, ui, util, daily, heroes: HEROES, byId, sound, store, date, today: date, unlock, openArchive: openArchivePuzzle,
    onChange: () => { renderTabs(); refreshSide(); herodex.scan(); season?.refresh(); },
    openStats, showLegend, goMode, nextMode, shareAll, afterSolve, onSolved,
    dayStats: (el, mode) => renderDayStats(el, { hub, store, mode, date, today: date, unlock }),
  };
}

function mountMode(m) {
  current?.unmount();
  current = m;
  lastDaily = m;
  m.mount($('#modeRoot'), ctxFor());
  renderTabs();
  refreshSide();
}

/* ------------------------------------------------------------------ */
/*  Popolni dan in »Deli vse današnje«                                 */
/* ------------------------------------------------------------------ */

function todayStates() {
  const out = {};
  for (const m of EVERY_MODE_IDS) out[m] = store.loadGame(m, date);
  return out;
}

/**
 * Po vsaki rešeni uganki (dnevni ali arhivski): Netflix liki, težak dan, Samo MCU, vikend, Kronist MCU.
 * @param {{mode:string, heroId:string, attempts:number, game?:any, archive?:boolean}} o
 */
async function onSolved({ mode, heroId, attempts, game, archive: arch = false }) {
  try {
    const hero = byId.get(heroId);
    if (hero?.medium === 'netflix' && store.markNetflix(heroId) >= 5) await unlock('netflix-veteran');
    if (!arch) league?.solved(mode);   // ne čaka: lestvica se osveži v ozadju
    await season?.heroSolved(heroId, { extra: arch });
    if (arch) return;
    if (dayLevel(date) === 3) await hub.reportEvent('herodle:hard-day', 1);
    if (mode === 'klasika-mcu') await hub.reportEvent('herodle:mcu-day', 1);
    const w = weekday(date);
    if (POOL_IDS.includes(mode) && (w === 0 || w === 6) && attempts <= 4) await unlock('vikend-junak');
    if (mode === 'klasika-mcu' && game?.guesses?.[0]?.r?.debut === 'g') await unlock('mcu-kronist');
    if (herodleStreak() >= 30) await unlock('niz-30');
    if (isNewMode(mode)) {
      // Pogled in beseda: isti dan Opis in Silhueta, oba v največ 3 poskusih
      const ok = m => { const g = store.loadGame(m, date); return g.solved && !g.gaveUp && attemptsOf(g) <= OBA_POGLEDA_MAX; };
      if (NEW_MODE_IDS.every(ok)) await unlock('oba-pogleda');
    }
  } catch (e) { console.warn('[herodle] onSolved', e); }
}

/** Zaporedni dnevi z vsaj enim rešenim dnevnim načinom (kateri koli način; dosežek niz-30). */
function herodleStreak() {
  const days = new Set(store.solvedDays());
  for (const m of EVERY_MODE_IDS) for (const [d, r] of Object.entries(store.statsDays(m))) if (r?.solved) days.add(d);
  return streaks([...days].sort(), date).current;
}

/** Po vsaki rešeni dnevni uganki: ali je dosežen popolni dan (in super dan = popolni dan + Skupine)? */
async function afterSolve() {
  if (isPerfectDay(todayStates()) && store.markPerfect(date)) {
    perfectFx();
    try {
      await hub.awardXp(XP_PERFECT, 'herodle: popolni dan');
      await hub.reportEvent('herodle:perfect-day', 1);
      await unlock('popolni-dan');
    } catch (e) { console.warn('[herodle] popolni dan', e); }
  }
  if (store.perfectDays().includes(date) && skupine.isSolved(store, date) && store.markSuper(date)) {
    ui.toast(`🌟 Super dan! Popolni dan + Skupine. +${G.XP_SUPER} XP`, { duration: 5000 });
    try {
      await hub.awardXp(G.XP_SUPER, 'herodle: super dan');
      await hub.reportEvent('herodle:super-day', 1);
      await unlock('super-dan');
    } catch (e) { console.warn('[herodle] super dan', e); }
  }
  if (isUltraDay(todayStates(), date) && store.markUltra(date)) {
    dayFx('💎', 'ULTRA DAN!', activeModes().filter(m => ULTRA_MODES.includes(m.id)));
    ui.toast(`💎 Ultra dan! Vsi dnevni načini rešeni. +${XP_ULTRA} XP`, { duration: 6000 });
    try {
      await hub.awardXp(XP_ULTRA, 'herodle: ultra dan');
      await hub.reportEvent('herodle:ultra-day', 1);
      await unlock('ultra-dan');
    } catch (e) { console.warn('[herodle] ultra dan', e); }
  }
}

function perfectFx() {
  ui.toast('🏆 Popolni dan! Klasika, Emoji, Kostum in Dosje rešeni. +20 XP', { duration: 5000 });
  dayFx('🏆', 'POPOLNI DAN!', PERFECT_MODES);
}

/** Praznovanje čez zaslon (popolni in ultra dan). */
function dayFx(cup, title, modes) {
  sound.fanfare();
  ui.winFx?.('stars');
  if (reduced()) return;
  const el = document.createElement('div');
  el.className = 'hd-perfect';
  el.setAttribute('aria-hidden', 'true');
  el.innerHTML = `<div class="hd-perfect__in"><span class="hd-perfect__cup">${cup}</span><b>${title}</b>
    <span class="hd-perfect__row">${modes.map(m => `<i>${m.icon}</i>`).join('')}</span></div>`;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 3200);
}

function shareAll() {
  const st = todayStates();
  const done = g => g.solved || g.gaveUp || g.lost;
  const classic = POOL_IDS.filter(p => done(st[p])).map(p => {
    const g = st[p];
    return { mode: p, results: g.guesses.map(x => x.r), solved: g.solved, gaveUp: g.gaveUp, hard: !!g.hard, stars: g.bonus?.done ? g.bonus.stars : null };
  });
  const hint = HINT_MODE_IDS.filter(m => done(st[m])).map(m => ({ mode: m, attempts: attemptsOf(st[m]), solved: !!st[m].solved, gaveUp: !!st[m].gaveUp, lost: !!st[m].lost }));
  let text = shareAllText({ date, classic, hint, perfect: store.perfectDays().includes(date) });
  const gs = skupine.shareState(store, date);
  if (gs) {
    const line = G.shareLine(gs);
    text = text ? `${text}\n${line}` : `Herodle #${puzzleNumber(date)} · ${line}`;
    if (store.superDays().includes(date)) text += `\n${G.SUPER_LINE}`;
  }
  const ms = mega.shareState(store, date);
  if (ms) { const line = G.shareLine(ms); text = text ? `${text}\n${line}` : `Herodle #${puzzleNumber(date)}${chiliTag(date)} · ${line}`; }
  // prompt 68: Vsiljivec in Trak s kvadratki, ultra dan
  for (const m of [vsiljivec, trak]) {
    const line = m.shareState(store, date);
    if (line) text = text ? `${text}\n${line}` : `Herodle #${puzzleNumber(date)}${chiliTag(date)} · ${line}`;
  }
  if (text && store.ultraDays().includes(date)) text += `\n${ULTRA_LINE}`;
  if (text && league?.shareLine()) text += `\n${league.shareLine()}`;
  if (!text) { ui.toast('Danes še nisi končal nobene uganke.', { icon: '🦸' }); return; }
  shareOut(ui, text, 'Deli vse današnje');
}

/* ------------------------------------------------------------------ */
/*  Arhiv                                                              */
/* ------------------------------------------------------------------ */

const ARCH_COLS = [
  ...POOLS.map(p => ({ id: p.id, icon: '🧩', short: p.short })),
  ...HINT_MODES.map(m => ({ id: m.id, icon: m.icon, short: m.label })),
  ...PUZZLE_MODES.map(m => ({ id: m.id, icon: m.icon, short: m.label })),
];
/** Stolpci arhiva, ki imajo vsaj en dan v izbranem obdobju (Opis in Silhueta šele od MODES_V3_FROM). */
const archCols = dates => ARCH_COLS.filter(c => dates.some(d => modeOnDate(c.id, d)));

/** Stanje uganke za koledar: dnevno ima prednost (tisto ni mogoče ponoviti v arhivu). */
function archState(mode, d) {
  if (!modeOnDate(mode, d)) return { cls: 'na', sym: '', txt: mode === G.MEGA_ID ? 'samo ob nedeljah' : 'način takrat še ni obstajal' };
  const g = store.loadGame(mode, d);
  if (g.solved) return { cls: 'ok', sym: '✓', txt: 'rešeno' };
  if (g.gaveUp) return { cls: 'give', sym: '🏳️', txt: 'predano' };
  if (g.lost) return { cls: 'lost', sym: '✗', txt: 'ni rešeno' };
  const a = store.loadArchive(mode, d);
  if (a.solved) return { cls: 'ok arch', sym: '✓', txt: 'rešeno v arhivu' };
  if (a.gaveUp) return { cls: 'give arch', sym: '🏳️', txt: 'predano v arhivu' };
  if (a.lost) return { cls: 'lost arch', sym: '✗', txt: 'ni rešeno v arhivu' };
  if (a.guesses.length || a.tries?.length || a.startedAt || a.open) return { cls: 'play', sym: '…', txt: 'začeto' };
  return { cls: 'none', sym: '', txt: 'neodigrano' };
}

const daysLabel = n => (n === 1 ? 'Zadnji dan' : n === 2 ? 'Zadnja 2 dneva' : n <= 4 ? `Zadnji ${n} dnevi` : `Zadnjih ${n} dni`);

async function openArchive() {
  const dates = archiveDates(date);
  const cols = archCols(dates);
  await ui.modal({
    title: '📅 Arhiv',
    wide: true,
    html: dates.length ? `<p class="mg-small mg-muted">${daysLabel(dates.length)}. Arhiv ne šteje za lestvico, niz in statistiko — šteje pa za XP (${XP_ARCHIVE} na uganko) in naloge.</p>
      <div class="hd-arch" style="--n:${cols.length}" role="grid" aria-label="Arhiv ugank">
        <div class="hd-arch__row hd-arch__row--head" role="row"><span role="columnheader">Dan</span>${cols.map(c => `<span role="columnheader" title="${esc(modeLabel(c.id))}"><i aria-hidden="true">${c.icon}</i><small>${esc(c.short)}</small></span>`).join('')}</div>
        ${dates.map(d => `<div class="hd-arch__row" role="row"><span class="hd-arch__d" role="rowheader" title="${esc(fmtDate(d))}"><b>#${puzzleNumber(d)}</b><span>${esc(fmtDate(d).replace(/ \d{4}$/, ''))}</span></span>${cols.map(c => {
          const s = archState(c.id, d);
          if (s.cls === 'na') return `<span role="gridcell" class="hd-arch__c na" title="${esc(modeLabel(c.id))}: ${s.txt}" aria-label="${esc(modeLabel(c.id))}, ${esc(fmtDate(d))}: ${s.txt}">·</span>`;
          return `<button type="button" role="gridcell" class="hd-arch__c ${s.cls}" data-d="${d}" data-m="${c.id}" aria-label="${esc(modeLabel(c.id))}, ${esc(fmtDate(d))}: ${s.txt}" title="${esc(modeLabel(c.id))}: ${s.txt}">${s.sym}</button>`;
        }).join('')}</div>`).join('')}
      </div>
      <ul class="hd-arch__leg mg-small mg-muted"><li><span class="hd-arch__c ok">✓</span> rešeno</li><li><span class="hd-arch__c ok arch">✓</span> rešeno v arhivu</li><li><span class="hd-arch__c give">🏳️</span> predano</li><li><span class="hd-arch__c lost">✗</span> ni rešeno</li><li><span class="hd-arch__c none"></span> neodigrano</li></ul>`
      : '<p>Arhiv je še prazen — prva uganka je bila objavljena danes. Jutri bo tu včerajšnji dan.</p>',
    actions: [{ label: 'Zapri', value: null }],
    onOpen: (el, close) => {
      el.querySelectorAll('.hd-arch__c[data-d]').forEach(b => b.addEventListener('click', () => { close(null); openArchivePuzzle(b.dataset.m, b.dataset.d); }));
    },
  });
}

async function openArchivePuzzle(mode, d) {
  if (isPuzzleMode(mode)) return openArchivePuzzleMode(mode, d);
  let heroId;
  try { heroId = await daily.reveal(mode, d); } catch (e) { ui.toast(e.message || 'Arhivske uganke ni bilo mogoče odpreti.', { icon: '⚠️' }); return; }
  const hero = byId.get(heroId);
  if (!hero) { ui.toast('Neznan lik.', { icon: '⚠️' }); return; }
  const view = store.archiveView();
  const base = { ...ctxFor(), store: view, date: d };
  const onFinish = r => archiveFinished(r, d);
  let c, mod;
  if (isHintMode(mode)) {
    const { HINTS } = await import('./hints.js');
    const x = isNewMode(mode) ? { DESCRIPTIONS: (await import('./descriptions.js')).DESCRIPTIONS, SIL: (await import('./silhouettes.js')).SIL } : {};
    mod = MODES.find(m => m.id === mode);
    c = { ...base, archive: { date: d, mode, heroId, entry: hintEntry(mode, heroId, { HINTS, ...x }), hero, onFinish } };
  } else {
    mod = klasika;
    // lokalni »daily« za pretekli dan (zaščita ni potrebna; lik je razkrit z herodle_reveal)
    const local = {
      async check(m, _d, id) {
        const g = byId.get(id);
        const res = compare(g, hero, cmpOpts(m));
        return g.id === hero.id ? { solved: true, result: res, heroId: hero.id } : { solved: false, result: res };
      },
      async giveUp() { return hero.id; },
    };
    c = { ...base, daily: local, archive: { date: d, mode, onFinish } };
  }
  mountPuzzle(mod, c, `<div class="hd-archbar"><span>📅 <b>Arhiv · ${esc(fmtDate(d))}</b> · ${esc(modeLabel(mode))}${view.isDailyDone(mode, d) ? ' · samo pogled (rešeno kot dnevna uganka)' : ''}</span>
    <button type="button" class="mg-btn mg-btn--small mg-btn--ghost" id="archBack">← Današnje uganke</button></div>`,
  el => el.querySelector('#archBack').addEventListener('click', () => closeArchiveView(true)));
}

/** Arhivske Skupine, Vsiljivec, Trak: rešitev preteklega dne (online herodle_reveal, offline javni seed), igra lokalno. */
async function openArchivePuzzleMode(mode, d) {
  let puzzle;
  try { puzzle = G.isGroupsMode(mode) ? await daily.groupsReveal(d, mode) : await daily.puzzleReveal(mode, d); } catch (e) { ui.toast(e.message || 'Arhivske uganke ni bilo mogoče odpreti.', { icon: '⚠️' }); return; }
  const view = store.archiveView();
  const c = { ...ctxFor(), store: view, date: d, archive: { date: d, mode, puzzle: { date: d, ...puzzle }, onFinish: r => archiveFinished(r, d) } };
  mountPuzzle(MODES.find(m => m.id === mode), c, `<div class="hd-archbar"><span>📅 <b>Arhiv · ${esc(fmtDate(d))}</b> · ${modeIcon(mode)} ${esc(modeLabel(mode))}${view.isDailyDone(mode, d) ? ' · samo pogled (rešeno kot dnevna uganka)' : ''}</span>
    <button type="button" class="mg-btn mg-btn--small mg-btn--ghost" id="archBack">← Današnje uganke</button></div>`,
  el => el.querySelector('#archBack').addEventListener('click', () => closeArchiveView(true)));
}

/** Odpri uganko zunaj dnevnih (arhiv, vadba) z modulom načina in pasico nad njo. */
function mountPuzzle(mod, c, bannerHtml, bind) {
  current?.unmount();
  current = mod;
  archive = { date: c.date, mode: c.archive?.mode, practice: !!c.archive?.practice };
  $('#archBanner').innerHTML = bannerHtml;
  bind?.($('#archBanner'));
  mod.mount($('#modeRoot'), c);
  renderTabs();
  refreshSide();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function closeArchiveView(remount) {
  archive = null;
  $('#archBanner').innerHTML = '';
  if (remount) mountMode(lastDaily || klasika);
}

/** Konec arhivske uganke: XP 5 (rešeno), naloge (daily: false), Arhivar. NE lestvica, niz, statistika. */
async function archiveFinished({ mode, solved, attempts, heroId }, d) {
  try {
    await hub.reportGame({ won: !!solved, players: 1, score: solved ? attempts : null, daily: false });
    if (!solved) return;
    const n = store.markArchiveSolved(mode, d);
    await hub.awardXp(XP_ARCHIVE, 'herodle: arhiv');
    await hub.reportEvent('herodle:archive', 1);
    if (n >= 10) await unlock('arhivar');
    if (heroId) await onSolved({ mode, heroId, attempts, archive: true });
  } catch (e) { console.warn('[herodle] arhiv', e); }
}

/* ------------------------------------------------------------------ */
/*  Stranski panel: prijatelji danes + legenda                         */
/* ------------------------------------------------------------------ */

const fmtTries = s => `${s} ${pluralPoskus(s)}`;
const fmtMistakes = s => (s === 0 ? '0 napak 💎' : `${s} ${s === 1 ? 'napaka' : s === 2 ? 'napaki' : 'napake'}`);
const boardTabs = () => [
  { label: 'Danes', seed: `${date}:klasika` },
  { label: 'MCU', seed: `${date}:klasika-mcu` },
  { label: 'DC', seed: `${date}:klasika-dc` },
  ...HINT_MODES.map(m => ({ label: `${m.icon} ${m.label}`, seed: `${date}:${m.id}` })),
  { label: `${G.META.icon} ${G.META.label}`, seed: `${date}:${G.MODE_ID}`, format: fmtMistakes },
  ...(isSunday(date) ? [{ label: '👥 Mega', seed: `${date}:${G.MEGA_ID}`, format: fmtMistakes }] : []),
  ...(modeOnDate(O.MODE_ID, date) ? [
    { label: `${O.META.icon} ${O.META.label}`, seed: `${date}:${O.MODE_ID}`, format: O.fmtScore },
    { label: `${T.META.icon} ${T.META.label}`, seed: `${date}:${T.MODE_ID}`, format: T.fmtScore }] : []),
  { label: 'Ta teden', period: 'week', format: s => (s >= 1000 ? O.fmtScore(s) : fmtTries(s)) },
];
const anyLabel = p => (isHintMode(p) || isPuzzleMode(p) ? modeLabel(p) : poolLabel(p));

/** Grb in krona ob imenu. */
const nameHint = uid => herodex.emblemHtml(uid) + (league?.crownHtml(uid) || '');

function refreshSide() {
  const pool = (!archive && current?.currentPool?.()) || 'klasika';
  if (!friends) {
    friends = ui.leaderboard($('#friends'), { title: '', order: 'asc', format: fmtTries, limit: 10, tabs: boardTabs(), nameHint: r => nameHint(r.user_id) });
  } else friends.refresh();
  miniHist($('#friendsHist'), pool);
  $('#sideLegendPanel').hidden = isHintMode(pool) || isPuzzleMode(pool);
}

/** Koliko poskusov so danes rabili ostali (brez razkritja lika). */
async function miniHist(el, pool) {
  if (!modeOnDate(pool, date)) { el.innerHTML = ''; return; }   // Mega med tednom
  try {
    const rows = await hub.getLeaderboard({ seed: `${date}:${pool}`, limit: 100, order: 'asc' });
    if (!rows.length) { el.innerHTML = `<p class="mg-small mg-muted">Danes v načinu ${esc(anyLabel(pool))} še nihče ni rešil. Bodi prvi!</p>`; return; }
    if (isPuzzleMode(pool)) { el.innerHTML = puzzleHist(pool, rows); return; }
    const b = Array(7).fill(0);   // 1,2,3,4,5,6–9,10+
    for (const r of rows) b[r.score <= 5 ? r.score - 1 : r.score <= 9 ? 5 : 6]++;
    const max = Math.max(...b);
    const lab = ['1', '2', '3', '4', '5', '6–9', '10+'];
    const mine = rows.find(r => r.user_id === hub.userId)?.score;
    const mineB = mine == null ? -1 : mine <= 5 ? mine - 1 : mine <= 9 ? 5 : 6;
    el.innerHTML = `<div class="hd-mini" aria-label="Porazdelitev poskusov danes">${b.map((n, i) => `<div class="hd-mini__col${i === mineB ? ' me' : ''}">
      <span class="hd-mini__n">${n || ''}</span><i style="height:${max ? Math.max(4, Math.round(56 * n / max)) : 4}px"></i><span>${lab[i]}</span></div>`).join('')}</div>
      <p class="mg-small mg-muted mg-center">${rows.length} ${rows.length === 1 ? 'igralec je' : 'igralcev je'} danes rešil${rows.length === 1 ? '' : 'o'} · ${esc(anyLabel(pool))}</p>`;
  } catch { el.innerHTML = ''; }
}

/** Porazdelitev rezultatov uganke med današnjimi igralci: Skupine napake 0–3, Vsiljivec pravilni 0–5, Trak poskusi 1–3 in ✗. */
const PUZZLE_HIST = {
  [G.MODE_ID]: { labels: ['0', '1', '2', '3'], of: s => s, what: 'napake v Skupinah', verb: 'rešil' },
  [G.MEGA_ID]: { labels: ['0', '1', '2', '3', '4'], of: s => s, what: 'napake v Mega', verb: 'rešil' },
  [O.MODE_ID]: { labels: ['0', '1', '2', '3', '4', '5'], of: s => O.decodeScore(s).correct, what: 'pravilni v Vsiljivcu', verb: 'odigral' },
  [T.MODE_ID]: { labels: ['1', '2', '3', '✗'], of: s => s - 1, what: 'poskusi v Časovnem traku', verb: 'odigral' },
};
function puzzleHist(mode, rows) {
  const h = PUZZLE_HIST[mode];
  const b = h.labels.map(() => 0);
  for (const r of rows) { const i = h.of(r.score); if (i in b) b[i]++; }
  const max = Math.max(1, ...b);
  const me = rows.find(r => r.user_id === hub.userId);
  const mine = me ? h.of(me.score) : -1;
  return `<div class="hd-mini" aria-label="Porazdelitev danes: ${h.what}">${b.map((n, i) => `<div class="hd-mini__col${i === mine ? ' me' : ''}">
    <span class="hd-mini__n">${n || ''}</span><i style="height:${Math.max(4, Math.round(56 * n / max))}px"></i><span>${h.labels[i]}</span></div>`).join('')}</div>
    <p class="mg-small mg-muted mg-center">${rows.length} ${rows.length === 1 ? 'igralec je' : 'igralcev je'} danes ${h.verb}${rows.length === 1 ? '' : 'o'} · ${h.what}</p>`;
}

function legendHtml() {
  return `<ul class="hd-legend">
    <li><span class="hd-cell c-g mini"><i class="sym">✓</i></span> pravilno</li>
    <li><span class="hd-cell c-y mini"><i class="sym">≈</i></span> delno / blizu (±10 let)</li>
    <li><span class="hd-cell c-r mini"><i class="sym">✗</i></span> narobe</li>
    <li><b class="hd-arr up">↑</b><b class="hd-arr down">↓</b> skriti lik je kasnejši / zgodnejši</li>
  </ul>`;
}

const LEGEND = {
  universe: 'Marvel ali DC. Zeleno = isti univerzum.',
  team: 'Zeleno = ista glavna ekipa (»Brez« = brez ekipe). Rumeno = ujema se katera koli ekipa lika (+N pomeni, da jih ima več).',
  species: 'Človek, bog, polbog, vesoljec, atlantid, eternal, android, mutant, simbiot, inhuman, demon …',
  origin: 'Od kod moči: tehnologija, božanski, nesreča, magija, rojen, zelišče, trening, serum, kozmično, brez. Zeleno = vsi izvori enaki, rumeno = vsaj eden.',
  gender: 'M, Ž ali drugo.',
  year: 'Leto prvega stripa. Zeleno = točno, rumeno = največ 10 let razlike. Puščica ↑ = skriti lik je kasnejši, ↓ = zgodnejši.',
  side: 'Junak, zlobec ali antijunak.',
  debut: 'Samo MCU: leto prvega nastopa v MCU (film, serija Disney+ ali Netflix). Zeleno = isto leto, rumeno = največ 2 leti razlike, puščica kot pri prvem stripu. V tem bazenu ni stolpca Univerzum (vedno je Marvel).',
  film: 'Samo DC: leto prvega celovečernega kino filma z likom (igranega ali animiranega). ✗ = lik še ni bil v filmu (oba ✗ = zeleno). Zeleno = isto leto, rumeno = največ 2 leti razlike, puščica kot pri prvem stripu. V tem bazenu ni stolpca Univerzum (vedno je DC).',
};

const MCU_RULE = 'V MCU je lik, ki se je kot igrani ali animirani lik (ne le omemba) pojavil v filmu Marvel Studios, v seriji Marvel Studios na Disney+ (tudi What If…?) ali v Netflixovih serijah Defenders (Daredevil, Jessica Jones, Luke Cage, Iron Fist, The Punisher). Ne štejejo serije ABC, Sonyjevi filmi brez Marvel Studios in Foxovi X-Men — razen če je lik pozneje nastopil tudi pri Marvel Studios (npr. Wolverine v Deadpool & Wolverine).';

function showLegend(focus) {
  ui.modal({
    title: 'Legenda',
    html: `${legendHtml()}<dl class="hd-legdl">${[...ATTRS, DEBUT_ATTR, FILM_ATTR].map(a => `<div class="${a.key === focus ? 'focus' : ''}"><dt>${a.icon} ${esc(a.label)}</dt><dd>${esc(LEGEND[a.key])}</dd></div>`).join('')}</dl><p class="mg-small mg-muted"><b>Kdo je v Samo MCU?</b> ${esc(MCU_RULE)}</p>`,
  });
}

/* ------------------------------------------------------------------ */
/*  Statistika                                                         */
/* ------------------------------------------------------------------ */

const STAT_TABS = [...POOLS.map(p => ({ id: p.id, label: p.label })), ...HINT_MODES.map(m => ({ id: m.id, label: `${m.icon} ${m.label}` })),
  ...PUZZLE_MODES.map(m => ({ id: m.id, label: `${m.icon} ${m.label}` }))];

/** Statistika Skupin in Mega: napake namesto poskusov (✗ = nerešeno), namigi, dan vseh igralcev in prijatelji. Mega ima tedenski niz. */
function drawGroupStats(el, s, mode) {
  const isMega = mode === G.MEGA_ID, { lives } = G.formatOf(mode);
  const days = store.statsDays(mode);
  const recs = Object.entries(days).filter(([d, r]) => d <= date && r);
  const solved = recs.filter(([, r]) => r.solved);
  const st = isMega ? weekStreaks(solved.map(([d]) => d), date) : s;
  const labels = [...Array(lives).keys(), '✗'];
  const hist = Array(lives + 1).fill(0);
  for (const [, r] of recs) hist[r.solved ? Math.min(lives - 1, Math.max(0, r.attempts | 0)) : lives]++;
  const hinted = recs.length ? Math.round(100 * recs.filter(([, r]) => r.hints > 0).length / recs.length) : 0;
  const max = Math.max(1, ...hist);
  const today = days[date] ? (days[date].solved ? days[date].attempts | 0 : lives) : -1;
  const avg = solved.length ? Math.round(10 * solved.reduce((a, [, r]) => a + (r.attempts | 0), 0) / solved.length) / 10 : '—';
  el.querySelector('.hd-stats__body').innerHTML = `
    <div class="hd-nums hd-nums--3">
      <div><b>${s.played}</b><span>odigrano</span></div>
      <div><b>${s.pct}%</b><span>rešenih</span></div>
      <div><b>${st.current}</b><span>${isMega ? 'nedelj zapored 🔥' : 'niz 🔥'}</span></div>
      <div><b>${st.best}</b><span>najdaljši niz</span></div>
      <div><b>${avg}</b><span>povprečje napak</span></div>
      <div><b>${hinted}%</b><span>z namigom 💡</span></div>
    </div>
    <h3 class="hd-sub">Napake do rešitve</h3>
    <div class="hd-hist">${hist.map((n, i) => `<div class="hd-hist__row${today === i ? ' today' : ''}"><span>${labels[i]}</span><i style="width:${Math.max(6, Math.round(100 * n / max))}%"><b>${n}</b></i></div>`).join('')}</div>
    ${modeOnDate(mode, date) ? '<h3 class="hd-sub">Danes vsi igralci</h3><div class="hd-ds hd-stats__day"></div><div class="hd-gd" id="stGroupsDay" hidden></div>' : ''}
    <p class="mg-small mg-muted">${isMega ? 'Mega šteje samo ob nedeljah: za popolni, super in ultra dan ni potreben.' : `Super dni (popolni dan + Skupine): <b>${store.superDays().length}</b> · dni z rešenimi Skupinami: <b>${solved.length}</b>`}</p>`;
  if (!modeOnDate(mode, date)) return;
  renderDayStats(el.querySelector('.hd-stats__day'), { hub, store, mode, date, today: date, unlock });
  if (store.isDailyDone(mode, date)) renderGroupsDay(el.querySelector('#stGroupsDay'), { hub, ui, store, mode, date, today: date, unlock });
}

/** Statistika Vsiljivca (pravilni 0–5, povprečni čas) in Traka (poskusi 1–3, ✗). */
function drawV4Stats(el, s, mode) {
  const odd = mode === O.MODE_ID;
  const recs = Object.entries(store.statsDays(mode)).filter(([d, r]) => d <= date && r);
  const bucket = r => (odd ? r.attempts | 0 : r.solved ? (r.attempts | 0) - 1 : T.TRIES);
  const labels = odd ? ['0', '1', '2', '3', '4', '5'] : ['1', '2', '3', '✗'];
  const hist = labels.map((_, i) => recs.filter(([, r]) => bucket(r) === i).length);
  const max = Math.max(1, ...hist);
  const mine = store.statsDays(mode)[date];
  const today = mine ? bucket(mine) : -1;
  const list = odd ? recs : recs.filter(([, r]) => r.solved);
  const avg = list.length ? String(Math.round(10 * list.reduce((a, [, r]) => a + (r.attempts | 0), 0) / list.length) / 10).replace('.', ',') : '—';
  const times = recs.map(([, r]) => r.ms | 0).filter(x => x > 0);
  el.querySelector('.hd-stats__body').innerHTML = `
    <div class="hd-nums">
      <div><b>${s.played}</b><span>odigrano</span></div>
      <div><b>${s.pct}%</b><span>${odd ? 'z vsaj 4/5' : 'rešenih'}</span></div>
      <div><b>${s.current}</b><span>niz 🔥</span></div>
      <div><b>${s.best}</b><span>najdaljši niz</span></div>
      <div><b>${avg}</b><span>${odd ? 'povprečno pravilnih' : 'povprečje poskusov'}</span></div>
      ${odd ? `<div><b>${times.length ? O.fmtMs(times.reduce((a, x) => a + x, 0) / times.length) : '—'}</b><span>povprečni čas</span></div>` : ''}
    </div>
    <h3 class="hd-sub">${odd ? 'Pravilni odgovori' : 'Poskusi do rešitve'}</h3>
    <div class="hd-hist">${hist.map((n, i) => `<div class="hd-hist__row${today === i ? ' today' : ''}"><span>${labels[i]}</span><i style="width:${Math.max(6, Math.round(100 * n / max))}%"><b>${n}</b></i></div>`).join('')}</div>
    <h3 class="hd-sub">Danes vsi igralci</h3><div class="hd-ds hd-stats__day"></div>
    <p class="mg-small mg-muted">Ultra dni (vsi dnevni načini): <b>${store.ultraDays().length}</b></p>`;
  if (modeOnDate(mode, date)) renderDayStats(el.querySelector('.hd-stats__day'), { hub, store, mode, date, today: date, unlock });
}

async function openStats(pool = current?.currentPool?.() || 'klasika') {
  let active = pool;
  const draw = el => {
    const s = computeStats(store.statsDays(active), date);
    const max = Math.max(1, ...s.hist);
    el.querySelector('.hd-stats__tabs').innerHTML = STAT_TABS.map(p => `<button class="mg-tab" data-p="${p.id}" aria-selected="${p.id === active}">${esc(p.label)}</button>`).join('');
    const rows = active === 'dosje' ? 6 : active === 'opis' ? 5 : 10;
    if (isPuzzleMode(active)) { if (G.isGroupsMode(active)) drawGroupStats(el, s, active); else drawV4Stats(el, s, active); el.querySelectorAll('.hd-stats__tabs .mg-tab').forEach(b => b.addEventListener('click', () => { active = b.dataset.p; draw(el); })); return; }
    el.querySelector('.hd-stats__body').innerHTML = `
      <div class="hd-nums">
        <div><b>${s.played}</b><span>odigrano</span></div>
        <div><b>${s.pct}%</b><span>rešenih</span></div>
        <div><b>${s.current}</b><span>niz 🔥</span></div>
        <div><b>${s.best}</b><span>najdaljši niz</span></div>
        <div><b>${s.avg ?? '—'}</b><span>povprečje</span></div>
      </div>
      <h3 class="hd-sub">Poskusi do rešitve</h3>
      <div class="hd-hist">${s.hist.slice(0, rows).map((n, i) => `<div class="hd-hist__row${s.todayBucket === i + 1 ? ' today' : ''}">
        <span>${i === 9 ? '10+' : i + 1}</span><i style="width:${Math.max(6, Math.round(100 * n / max))}%"><b>${n}</b></i></div>`).join('')}</div>
      <h3 class="hd-sub">Povprečje poskusov po težavnosti</h3>
      <div class="hd-nums hd-nums--3">${[1, 2, 3].map(l => `<div><b>${s.byLevel[l].avg ?? '—'}</b><span>${LEVELS[l].chili} ${LEVELS[l].label}${s.byLevel[l].n ? ` · ${s.byLevel[l].n}×` : ''}</span></div>`).join('')}</div>
      <h3 class="hd-sub">Danes vsi igralci</h3><div class="hd-ds hd-stats__day"></div>
      ${weekLine(store, date) ? `<p class="mg-small">📈 ${weekLine(store, date)}</p>` : ''}
      <p class="mg-small mg-muted">Popolnih dni: <b>${store.perfectDays().length}</b> · rešenih v arhivu: <b>${store.archiveSolved().length}</b> · likov iz Netflixa: <b>${store.netflixSolved().length}</b> · 📖 Herodex: <b>${herodex.summary().found}/${herodex.summary().total}</b> · 📜 zgodbe ekip: <b>${herodex.summary().teams}/${herodex.summary().teamsOf}</b> · ✨ holo kart: <b>${herodex.summary().gold}</b></p>`;
    renderDayStats(el.querySelector('.hd-stats__day'), { hub, store, mode: active, date, today: date, unlock });
    el.querySelectorAll('.hd-stats__tabs .mg-tab').forEach(b => b.addEventListener('click', () => { active = b.dataset.p; draw(el); }));
  };
  const mine = new Set((await hub.getAchievements().catch(() => [])).map(a => a.key));
  await ui.modal({
    title: 'Statistika',
    wide: true,
    html: `<div class="hd-stats"><div class="mg-tabs hd-stats__tabs" role="tablist"></div><div class="hd-stats__body"></div>
      <h3 class="hd-sub">Prijatelji danes</h3><div class="hd-stats__board"></div>
      <h3 class="hd-sub">Dosežki</h3><div class="hd-ach">${ACH.map(a => `<div class="hd-ach__item ${mine.has(a.key) ? '' : 'locked'}"><span>${a.icon}</span><div><b>${esc(a.title)}</b><small>${esc(a.desc)}</small></div></div>`).join('')}</div></div>`,
    onOpen: el => {
      draw(el);
      ui.leaderboard(el.querySelector('.hd-stats__board'), { title: '', order: 'asc', format: fmtTries, tabs: boardTabs(), nameHint: r => nameHint(r.user_id) });
    },
  });
}

/* ------------------------------------------------------------------ */
/*  Nastavitve in pomoč                                                */
/* ------------------------------------------------------------------ */

async function openSettings() {
  const s = store.getSettings();
  const r = { hard: !!s.hard, contrast: !!s.contrast, sound: !sound.isMuted() };
  const started = POOLS.some(p => store.loadGame(p.id, date).guesses.length && !store.loadGame(p.id, date).solved && !store.loadGame(p.id, date).gaveUp);
  const v = await ui.modal({
    title: 'Nastavitve',
    html: `<div class="mg-stack">
      <label class="mg-check"><input type="checkbox" id="setHard" ${s.hard ? 'checked' : ''} ${started ? 'disabled' : ''}>
        <span>💀 <b>Težki način</b> (Klasika) — vsak poskus mora upoštevati vse zelene namige.${started ? '<br><small class="mg-muted">Spremeniš ga lahko le pred prvim poskusom dneva (v bazenu, ki ga igraš).</small>' : ''}</span></label>
      <label class="mg-check"><input type="checkbox" id="setContrast" ${s.contrast ? 'checked' : ''}>
        <span>🎨 <b>Visok kontrast</b> — oranžno (pravilno) in modro (delno).</span></label>
      <label class="mg-check"><input type="checkbox" id="setSound" ${sound.isMuted() ? '' : 'checked'}>
        <span>🔊 <b>Zvok</b></span></label>
      <p class="mg-small mg-muted">${hub.offline ? 'Offline način: lik dneva se izračuna v brskalniku.' : 'Lik dneva in namige preverja strežnik — v kodi strani jih ni.'}</p>
    </div>`,
    actions: [{ label: 'Zapri', value: false }, { label: 'Shrani', value: true, kind: 'primary' }],
    onOpen: el => {
      for (const [id, k] of [['#setHard', 'hard'], ['#setContrast', 'contrast'], ['#setSound', 'sound']]) {
        el.querySelector(id).addEventListener('change', e => { r[k] = e.target.checked; });
      }
    },
  });
  if (!v) return;
  store.setSettings({ hard: r.hard, contrast: r.contrast });
  sound.setMuted(!r.sound);
  applySettings();
  if (current && !archive) mountMode(current);
}

function helpHtml() {
  const ex = HEROES.find(h => h.id === 'iron-man'), tg = HEROES.find(h => h.id === 'hawkeye');
  const r = compare(ex, tg);
  const val = { universe: ex.universe, team: 'Avengers', species: ex.species, origin: 'Tehnol.', gender: 'M', year: String(ex.firstComic), side: ex.alignment };
  return `<div class="hd-help">
    <p>Vsak dan je skrit <b>en junak ali zlobec</b> (Marvel ali DC) — za vse igralce isti. Vpiši lik in barve ti povedo, kako blizu si.
    Poskusov je neomejeno, šteje pa vsak.</p>
    <div class="hd-help__ex" aria-label="Primer vrstice">
      <div class="hd-row__who">${token(ex)}<b>${esc(ex.name)}</b></div>
      <div class="hd-row__cells">${ATTRS.map((a, k) => `<div class="hd-cell c-${r[a.key]}" style="--i:${k}"><span class="hd-cell__in"><span class="v-full v-any">${esc(val[a.key])}</span>
        <span class="hd-cell__foot"><i class="sym">${{ g: '✓', y: '≈', r: '✗' }[r[a.key]]}</i>${a.key === 'year' && r.dir ? `<span class="hd-arr ${r.dir}">${r.dir === 'up' ? '↑' : '↓'}</span>` : ''}</span></span></div>`).join('')}</div>
    </div>
    <p class="mg-small mg-muted">Skriti lik je tu nekdo iz Avengers, človek, moški, junak … in njegov prvi strip je izšel kasneje (↑), a v 10 letih (rumeno).</p>
    ${legendHtml()}
    <p>Po zmagi te čaka <b>bonus krog</b> (3 vprašanja za ⭐), potem pa <b>dosje</b> lika. Bazena <b>Samo MCU</b> in <b>Samo DC</b> imata svoj lik, niz in lestvico.</p>
    <p>V bazenu <b>Samo MCU</b> je namesto Univerzuma stolpec <b>🎬 Debi v MCU</b> — leto prvega nastopa v filmu ali seriji (rumeno = ±2 leti). V <b>Samo DC</b> je namesto njega <b>🎞️ Prvi film</b> — leto prvega kino filma z likom, ✗ če ga še ni bilo.</p>
    <p><b>🌶️ Težavnost tedna:</b> ponedeljek in torek so liki, ki jih pozna skoraj vsak (🌶️ lahko), sreda–petek bolj za oboževalce (🌶️🌶️ srednje),
    sobota in nedelja tudi za poznavalce (🌶️🌶️🌶️ težko, +5 XP).</p>
    <h3 class="hd-sub">${modeOnDate('opis', date) ? 'Še pet načinov' : 'Še trije načini'} — vsak s svojim likom dneva</h3>
    <ul class="hd-help__modes">
      <li><b>😶‍🌫️ Emoji</b> — lik v 5 emojijih. Viden je prvi, vsak napačen poskus razkrije naslednjega.</li>
      <li><b>🎨 Kostum</b> — barve kostuma. Po 3 napačnih izveš glavno ekipo, po 5 še simbol.</li>
      <li><b>🗂️ Dosje</b> — 6 tajnih namigov od splošnega do konkretnega. Po 6 napačnih se dosje zapre.</li>
      ${modeOnDate('opis', date) ? `<li><b>💬 Opis</b> — 5 kratkih prizorov in navad lika, od značaja do najbolj znanega prizora. Po 5 napačnih se opis zapre.</li>
      <li><b>👤 Silhueta</b> — obris lika. Po 2 napačnih dobi barve kostuma, po 4 simbol, po 6 izveš še univerzum in ekipo.</li>` : ''}
    </ul>
    <p><b>👥 Skupine</b> — 16 likov razvrsti v 4 skrite skupine po 4 (ekipa, domovina, debi v MCU, »v imenu je ptica« …). Izberi štiri in potrdi.
    Imaš 4 življenja; »Ena manjka!« pomeni, da so trije pravilni. Barva pove težavnost skupine: 🟫 lahka, ⬜ srednja, 🟨 težka, 🟪 kozmična.
    <b>💡 Namig</b> razkrije ime najlažje nenajdene skupine, a stane eno življenje.</p>
    <p><b>🧩 Mega</b> — vsako nedeljo še 25 likov v 5 skupin po 5, s 5 življenji in največ 2 namigoma. Ima svojo lestvico in niz nedelj; za popolni, super in ultra dan ni potreben.</p>
    ${modeOnDate(O.MODE_ID, date) ? `<p><b>🕵️ Vsiljivec</b> — 5 rund po 5 likov: štirje imajo nekaj skupnega, eden ne sodi zraven. En dotik je odgovor. Šteje število pravilnih, nato čas (med razlago stoji).</p>
    <p><b>⏳ Časovni trak</b> — razvrsti 5 likov od najstarejšega do najnovejšega (po prvem stripu ali debiju v MCU, merilo piše zgoraj). Povleci ali uporabi ▲▼. Imaš 3 poskuse: 🟩 pravo mesto, 🟨 eno mesto stran, ⬛ dlje.</p>` : ''}
    <p>Reši Klasiko, Emoji, Kostum in Dosje isti dan za <b>🏆 popolni dan</b>, s Skupinami še za <b>🌟 super dan</b>${modeOnDate(O.MODE_ID, date) ? ', vse dnevne načine (Vsiljivec z vsaj 4/5) pa za <b>💎 ultra dan</b>' : ''}. V <b>📅 arhivu</b> lahko odigraš zamujene dni zadnjega meseca (za XP in naloge, ne za niz).</p>
    <p><b>📖 Herodex</b> je tvoja zbirka vseh junakov: lik odkriješ, ko ga uganeš kjer koli (🥉), v dnevnem načinu dobi 🥈, v največ 3 poskusih 🥇.
    Ko odkriješ vse like ene ekipe, se odklene njena <b>📜 zgodba</b> in grb, ki ga lahko nosiš ob imenu. Lik na 🥇 dobi bleščečo <b>✨ holo karto</b>, ki jo lahko deliš kot sliko.
    V <b>♾️ vadbi</b> ugibaš neomejeno naključnih likov — tudi samo tiste, ki ti v zbirki še manjkajo.</p>
    <p><b>🗓️ Sezona</b>: vsak mesec ima svojo temo. Rešeni načini in liki teme polnijo trak 🥉🥈🥇, na koncu čakata dosežek in okvir za avatar.</p>
    <p><b>🏆 Liga tedna</b>: mesto v lestvici vsakega dnevnega načina prinese točke (1. mesto 10, 2. mesto 8 …). Prvak tedna nosi 👑 ves naslednji teden.</p>
    <p><b>👥 Dvoboj</b>: 2–10 igralcev hkrati ugiba istega naključnega junaka. Ustvari sobo, prijatelji se pridružijo s kodo; veliki zaslon je lahko samo TV.
    Manj poskusov je več točk (10, 7, 5, 3). Na dnevne uganke in nize ne vpliva.</p>
    <p class="mg-small mg-muted">Neuradna fan igra, ni povezana z Marvel ali DC.</p></div>`;
}
const openHelp = () => ui.modal({ title: 'Kako se igra', wide: true, html: helpHtml(), actions: [{ label: 'Gremo!', value: true, kind: 'primary' }] });

/* ------------------------------------------------------------------ */

function watchMidnight() {
  if (daily.isSimulated()) return;
  setInterval(async () => {
    if (hub.dailySeed() === date || duel?.isOpen()) return;
    ui.toast('Nov dan, nov junak!', { icon: '🦸', duration: 4000 });
    await ui.modal({ title: 'Nov dan, nov junak', html: '<p>Polnoč je mimo — pripravljen je nov skriti lik.</p>', actions: [{ label: 'Osveži', value: true, kind: 'primary' }], dismissible: false });
    location.reload();
  }, 20000);
}

/** Ob vrnitvi v zavihek prenesi stanje z drugih naprav; če se je spremenil današnji dan, ponovno izriši. */
function watchCloud() {
  document.addEventListener('visibilitychange', async () => {
    if (document.visibilityState === 'hidden') { store.flush(); return; }
    let changed = [];
    try { changed = await store.pull(); } catch { return; }
    herodex.pull().then(() => herodex.scan({ silent: true })).then(() => season?.refresh()).catch(() => {});
    league?.refresh().catch(() => {});
    if (!changed.some(k => /^g:/.test(k) && k.endsWith(':' + date))) return;
    if (duel?.isOpen()) return;
    if (archive || !current) { renderTabs(); refreshSide(); return; }
    mountMode(current);
  });
}

/** Tema igre in animacija razkritja iz trgovine (predmeta herodle.theme / herodle.reveal; samo videz). */
const THEMES = ['klasika', 'strip', 'noir', 'neon', 'zlata', 'kozmos'];
function applyCosmetics() {
  const th = hub.gameItem('herodle', 'theme')?.value?.theme;
  const t = THEMES.includes(th) ? th : 'klasika';
  for (const x of THEMES) document.body.classList.toggle('hd-theme--' + x, x === t);
  document.body.dataset.hdReveal = hub.gameItem('herodle', 'reveal')?.value?.reveal || 'pow';
}

/** Kartice »Dosje razkrit« dobijo paleto in dejstva (hints.js se naloži šele takrat). */
function watchCards() {
  const run = () => {
    if (document.querySelector('[data-more]:not([data-done])')) enrichCards(document);
    if (document.querySelector('.hd-card:not([data-holo])')) herodex.decorateCards(document);
    season?.tagCards(document);
  };
  herodex.onChange(() => herodex.decorateCards(document));
  new MutationObserver(run).observe(document.body, { childList: true, subtree: true });
  run();
}

async function main() {
  await hub.init({ gameId: GAME, scoreOrder: 'asc' });
  ui.header({ title: 'Herodle' });
  daily.init(hub, HEROES);
  store.setScope(`${hub.mode === 'supabase' ? 'sb' : 'off'}-${hub.userId || 'anon'}`);
  if (hub.mode === 'supabase' && hub.backend?.client) {
    store.attachCloud(hub.backend.client, hub.userId);
    // stanje z drugih naprav; počasno omrežje ne sme blokirati igre
    await Promise.race([store.pull().catch(e => console.warn('[herodle]', e)), new Promise(r => setTimeout(r, 4000))]);
    watchCloud();
  }
  date = daily.today();
  applyCosmetics();
  hub.onProfile?.(applyCosmetics);
  await herodex.init({ hub, ui, store, heroes: HEROES, byId, unlock, onFriends: () => friends?.refresh(), onNew: ids => season?.heroesFound(ids) });
  season = createSeason({ hub, ui, store, heroes: HEROES, herodex, unlock, today: () => date, bar: $('#btnSeason') });
  league = createLeague({ hub, ui, store, unlock, today: () => date, btn: $('#btnLeague'), nameHint, onCrown: () => friends?.refresh() });
  practice = createPractice({
    hub, ui, store, heroes: HEROES, byId, herodex, unlock, modes: MODES, klasika,
    today: () => date, ctxFor, mountPuzzle, exit: () => closeArchiveView(true), onHero: id => season.heroSolved(id, { extra: true }),
  });
  duel = createDuel({
    hub, ui, util, heroes: HEROES, byId, sound, herodex, unlock, showLegend, modes: { klasika, emoji, dosje }, today: () => date,
    onEnter: () => { current?.unmount(); current = null; archive = null; $('#archBanner').innerHTML = ''; },
    onExit: () => mountMode(lastDaily || klasika),
  });
  if (daily.isSimulated()) $('#simBanner').innerHTML = `<div class="hd-sim">🧪 Simuliran datum: <b>${esc(date)}</b> (offline, ?date=)</div>`;
  applySettings();
  $('#btnArchive').addEventListener('click', openArchive);
  $('#btnDuel').addEventListener('click', () => duel.open());
  $('#btnHerodex').addEventListener('click', () => herodex.open());
  $('#btnPractice').addEventListener('click', () => practice.openSetup());
  $('#btnStats').addEventListener('click', () => openStats());
  $('#btnSettings').addEventListener('click', openSettings);
  $('#btnHelp').addEventListener('click', openHelp);
  $('#btnSound').addEventListener('click', () => { sound.setMuted(!sound.isMuted()); applySettings(); sound.unlockAudio(); sound.tick('g'); });
  $('#sideLegend').innerHTML = legendHtml();
  const unlockA = () => sound.unlockAudio();
  window.addEventListener('pointerdown', unlockA, { once: true });
  window.addEventListener('keydown', unlockA, { once: true });
  season.start();
  watchCards();
  const want = new URLSearchParams(location.search).get('nacin');
  const first = tabModes().find(m => m.id === want) || MODES[0];
  watchMidnight();
  if (duel.fromUrl()) { lastDaily = first; return; }      // ?room= ali ?tv=1: naravnost v dvoboj
  mountMode(first);
  if (!store.getSettings().seenHelp) {
    store.setSettings({ seenHelp: true });
    await openHelp();
  }
  await league.start();
}

main().catch(e => {
  console.error(e);
  ui.toast('Herodle se ni naložil: ' + (e.message || e), { icon: '⚠️', duration: 6000 });
});
