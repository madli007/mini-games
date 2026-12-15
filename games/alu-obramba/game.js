/* =====================================================================
   ALU OBRAMBA — game.js: vstop. Hub (profil, XP, dosežki, lestvica, naloge),
   meni, potek nivoja (izbira strojev → mojster → igra → rezultati), zanka
   s fiksnim korakom 30 Hz. Pravila: sim.js; napredek: progress.js + cloud.js.
   URL: ?debug=1 (plošča), ?demo=1 (igra avtopilot), ?nivo=1-5 (z debug ali demo),
        ?seed=…&hala=1&valovi=10&tez=normalna&rjavci=celada,vedro&ingoti=150 (prosta igra), ?offline=1.
   ===================================================================== */
import { hub, ui } from '../../shared/hub.js';
import * as S from '../../shared/storage.js';
import { B } from './balance.js';
import { UNITS, UNIT_IDS } from './units.js';
import { ENEMIES, ENEMY_IDS } from './enemies.js';
import { loadIndex, allowedUnits, goalText, normalizeLevel } from './level.js';
import { createState, step, addUnit, addEnemy, canPlaceAt, hashState } from './sim.js';
import { resultOf } from './score.js';
import { dailyLevel, freeLevel } from './daily.js';
import { hintFor } from './hints.js';
import { createAutopilot, chooseLoadout } from './autopilot.js';
import { newProgress, sanitize, unlockedUnits, isOpen, slotsOf, starsTotal, worldDone, bolts, buy, recordLevel, recordDaily, recordFree } from './progress.js';
import { progKey, startCloud } from './cloud.js';
import { Renderer } from './render.js';
import { Input } from './input.js';
import { Audio } from './audio.js';
import { setStyle, preload, whenLoaded, repaintThumbs } from './art.js';
import { renderMenu, ACH, num, th, fillThumbs } from './ui-menu.js';
import { Hud, loadout, joze, resultHtml, fillResult, debugPanel } from './ui-game.js';

const $ = s => document.querySelector(s);
const qs = new URLSearchParams(location.search);
const DEBUG = qs.has('debug'), DEMO = qs.has('demo');

await hub.init({ gameId: 'alu-obramba', scoreOrder: 'desc' });
ui.header({ title: 'Alu obramba' });

let worlds = [];
try { [worlds] = await Promise.all([loadIndex('levels/'), startCloud(hub).ready]); }
catch (e) { $('#menu').innerHTML = `<div class="mg-card mg-error">Nivojev ni bilo mogoče naložiti: ${ui.esc(e.message)}</div>`; throw e; }
const levels = worlds.flatMap(w => w.levels);

/* ===================================================================== */
/*  Napredek (online prek cloud.js) in lokalne nastavitve                */
/* ===================================================================== */

let prog = sanitize(S.load(progKey(hub.userId), null) || newProgress());
const save = p => { prog = p; S.save(progKey(hub.userId), p); };

const set = { music: 0.5, sfx: 0.8, mute: false, gfx: 'slike', joze: true, speed: 1, ...S.load('alu-obramba:set', {}) };
const audio = new Audio(set);
setStyle(set.gfx);

const freeDef = { world: 1, diff: 'normalna', waves: 10, start: 150, pool: [], endless: false, fast: false, seed: Math.random().toString(36).slice(2, 8) };
let free = { ...freeDef, ...S.load('alu-obramba:prosta', {}) };
if (qs.get('seed')) {
  const pool = (qs.get('rjavci') || '').split(',').filter(k => ENEMY_IDS.includes(k));
  const n = (k, d, a, b) => { const v = parseInt(qs.get(k), 10); return Number.isFinite(v) ? Math.max(a, Math.min(b, v)) : d; };
  free = { ...freeDef, seed: qs.get('seed').slice(0, 24), world: qs.get('hala') === '2' ? 2 : 1, waves: n('valovi', 10, 5, 40), start: n('ingoti', 150, 0, 1000), diff: B.diff[qs.get('tez')] ? qs.get('tez') : 'normalna', endless: qs.get('neskoncno') === '1', pool, link: pool };
}

/* ===================================================================== */
/*  Meni                                                                 */
/* ===================================================================== */

let view = 'home', book = 'stroji', ach = new Set();

const on = {
  go: v => { audio.unlock(); audio.click(); if (v === 'daily') daily(); else showMenu(v); },
  level: i => { audio.unlock(); if (isOpen(prog, levels, i)) startLevel(levels[i], { mode: 'kampanja' }); },
  free: f => { audio.unlock(); free = { ...free, ...f }; S.save('alu-obramba:prosta', { ...f }); startLevel(freeLevel(f), { mode: f.endless ? 'peskovnik' : 'prosta' }); },
  freeSave: f => { free = { ...free, ...f }; S.save('alu-obramba:prosta', { ...f }); },
  share: async f => {
    const q = new URLSearchParams({ seed: f.seed, hala: f.world, valovi: f.waves, tez: f.diff, ingoti: f.start });
    if (f.pool.length) q.set('rjavci', f.pool.join(','));
    if (f.endless) q.set('neskoncno', '1');
    const url = `${location.origin}${location.pathname}?${q}`;
    try { await navigator.clipboard.writeText(url); ui.toast('Povezava je kopirana.', { icon: '🔗' }); }
    catch { ui.modal({ title: 'Povezava', html: `<input class="mg-input" readonly value="${ui.esc(url)}">` }); }
  },
  buy: id => {
    try { save(buy(prog, levels, id)); audio.unlockUnit(); ui.toast(id === 'slot' ? `Zdaj imaš ${slotsOf(prog)} rež.` : id === 'helper' ? 'Vajenec je nastopil službo.' : 'Viličar je prebarvan.', { icon: '🔩' }); }
    catch (e) { ui.toast(e.code === 'bolts' ? 'Premalo vijakov.' : 'To že imaš.', { icon: '🔩' }); }
    showMenu('sklad', true);
  },
  skin: id => { save({ ...prog, skin: id }); audio.click(); showMenu('sklad', true); },
  book: t => { book = t; audio.click(); showMenu('knjiga', true); },
  set: o => {
    Object.assign(set, o); S.save('alu-obramba:set', set); audio.unlock(); audio.apply();
    if (o.gfx) { setStyle(o.gfx); preload(1); renderer.invalidate(); repaintThumbs(); }
    if ('sfx' in o || 'mute' in o) audio.select();
  },
};

/** Dnevni izziv; kdor še ni končal nivoja 1-1, dobi opozorilo (šteje prvi poskus). */
async function daily() {
  const day = hub.dailySeed();
  if (!prog.levels['1-1']?.s && !prog.daily[day]) {
    const v = await ui.modal({
      title: 'Prvič v tovarni?', html: '<p style="margin:0">Dnevni izziv ti da osem strojev brez razlage, na lestvico pa gre le prvi poskus. V nivoju 1-1 ti mojster Jože pokaže osnove.</p>',
      actions: [{ label: 'Vseeno začni', value: 'daily' }, { label: 'Najprej nivo 1-1', value: 'uvod', kind: 'primary' }],
    });
    if (v === 'uvod') { on.level(0); return; }
    if (v !== 'daily') return;
  }
  startLevel(dailyLevel(day), { mode: 'dnevni' });
}

async function showMenu(v = 'home', keep = false) {
  stopLoop(); run = null; audio.music(false);
  view = v;
  $('#play').classList.add('mg-hidden'); $('#menu').classList.remove('mg-hidden');
  document.body.style.overflow = '';
  if (v === 'home') ach = new Set((await hub.getAchievements()).map(a => a.key));
  if (run || view !== v) return;                       // medtem se je začel nivo
  const day = hub.dailySeed();
  const y = scrollY;
  renderMenu($('#menu'), v, { worlds, levels, prog, ach, set, day, free, book }, on);
  if (v === 'home') ui.leaderboard($('#board'), { title: 'Dnevna lestvica', format: s => num(s) + ' točk', tabs: [{ label: 'Danes', seed: day }, { label: 'Teden', period: 'week' }, { label: 'Vseh časov' }] });
  window.scrollTo({ top: keep ? y : 0 });
}

/* ===================================================================== */
/*  Igra                                                                 */
/* ===================================================================== */

const renderer = new Renderer($('#cv'));
let run = null, raf = 0, lastT = 0, debugSpeed = 0;
let artTimer = 0;
whenLoaded(() => { clearTimeout(artTimer); artTimer = setTimeout(() => { renderer.invalidate(); repaintThumbs(); }, 60); });
preload(1);

const input = new Input($('#cv'), {
  state: () => run?.st, view: () => renderer.view, dropPos: d => renderer.dropPos(d),
  send: c => { if (run && !run.ap) run.cmds.push(c); },
  onPause: () => pause(), onSpeed: () => nextSpeed(), onAny: () => audio.unlock(),
  onSelect: s => { hud.sel(); if (s) audio.select(); tip(); },
  active: () => !!run && run.started && !run.paused && !run.ended,
});
const hud = new Hud(input);

$('#btnPause').addEventListener('click', () => pause());
$('#btnRemove').addEventListener('click', () => { if (run?.started) { input.toggleRemove(); audio.select(); } });
$('#btnSpeed').addEventListener('click', () => nextSpeed());
function nextSpeed() { set.speed = set.speed % 3 + 1; S.save('alu-obramba:set', set); $('#btnSpeed').textContent = '×' + set.speed; audio.click(); }
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { if (run?.started && !run.ended && !run.paused) pause(); audio.ctx?.suspend(); }
  else audio.ctx?.resume();
});
addEventListener('resize', () => { if (run) layout(); });

/** Prostor za HUD → pogled. */
function layout() {
  const w = innerWidth, h = innerHeight, portrait = h > w * 1.05;
  $('#play').classList.toggle('ao-play--portrait', portrait);      // pred merjenjem HUD-a
  const b = $('#hud').getBoundingClientRect();
  const bottom = portrait ? 34 : h < 480 ? 20 : 40;
  renderer.resize({ top: Math.max(b.bottom, 56) + (portrait ? 6 : h < 480 ? 14 : h * 0.1), bottom, left: 6, right: 6 });
  renderer.counter = hud.counter();
}

const levelName = (L, mode) => (mode === 'dnevni' ? 'Dnevni izziv' : mode === 'kampanja' ? `${L.id} ${L.name}` : `Prosta igra · ${free.seed}`);

/**
 * @param {any} level surov nivo  @param {{mode:'kampanja'|'dnevni'|'prosta'|'peskovnik', cards?:string[]}} o
 */
async function startLevel(level, { mode, cards = null } = {}) {
  stopLoop();
  const unlocked = DEMO && mode !== 'dnevni' ? demoUnits(level) : unlockedUnits(prog, levels);
  const allowed = allowedUnits(level, unlocked), slots = mode === 'dnevni' ? 8 : slotsOf(prog);
  const seed = mode === 'kampanja' ? level.id : mode === 'dnevni' ? hub.dailySeed() : free.seed;
  const st = createState(level, { seed, allowed, slots, helper: mode !== 'dnevni' && prog.buy.helper });
  const r = run = { st, level, mode, seed, cmds: [], acc: 0, started: false, paused: false, ended: false, ap: DEMO ? createAutopilot() : null, cheat: false, hints: [], hint: null };
  $('#menu').classList.add('mg-hidden'); $('#play').classList.remove('mg-hidden');
  document.body.style.overflow = 'hidden';
  $('#over').classList.add('mg-hidden'); $('#prize').classList.add('mg-hidden'); $('#cv').classList.remove('ao-lost');
  if (mode === 'prosta' || mode === 'peskovnik') set.speed = free.fast ? 2 : 1;
  $('#btnSpeed').textContent = '×' + set.speed;
  preload(level.world);
  input.reset(); renderer.load(); renderer.skin = prog.skin;
  hud.start(st, levelName(level, mode));
  layout(); startLoop(); banner(''); tip('');
  if (DEBUG) setupDebug();

  if (st.phase === 'izbira' && !r.ap) {
    let pick = cards;
    if (!pick) {
      if (allowed.length <= slots && mode === 'kampanja') pick = allowed;     // ni kaj izbirati
      else {
        // zadnja izbira, prosta mesta dopolni predlog za ta nivo
        const start = [...new Set([...prog.pick.filter(u => allowed.includes(u)), ...chooseLoadout(level, allowed, slots)])].slice(0, slots);
        pick = await loadout($('#over'), { level, allowed, slots, pick: start, goal: goalText(st.L.goal), title: levelName(level, mode) });
        if (run !== r) return;
        if (!pick) { showMenu(mode === 'kampanja' ? 'karta' : 'prosta'); return; }
        save({ ...prog, pick: [...pick, ...prog.pick.filter(u => !allowed.includes(u))].slice(0, 10) });
      }
    }
    r.cards = pick;
    step(st, [{ t: 'izberi', u: pick }]);
    hud.update(st); layout();
  }
  const lines = mode === 'dnevni' ? [`Danes: ${level.special.toLowerCase()}. Vsi dobimo istih osem strojev, šteje pa prvi poskus.`] : st.L.text;
  if (set.joze && lines.length && !r.ap && !cards && (mode !== 'dnevni' || !prog.daily[seed])) {
    const v = await joze($('#over'), lines);
    if (run !== r) return;
    if (v === 'nikoli') { set.joze = false; S.save('alu-obramba:set', set); ui.toast('Jože bo tiho. Vklopiš ga v nastavitvah.', { icon: '🤐' }); }
  }
  r.started = true; lastT = performance.now();
  audio.fast = false; audio.music(true);
  if (st.L.goal) banner(`★ ${goalText(st.L.goal)}`, 3500, 'mala');
  if (mode === 'kampanja') queueHint(r, { t: 'start' });
  tip();
}
/** Demo: stroji, ki bi bili ob tem nivoju odklenjeni. */
function demoUnits(level) {
  const i = levels.findIndex(L => L.id === level.id);
  if (i < 0) return UNIT_IDS;
  return ['stiskalnica', ...levels.slice(0, i).flatMap(L => L.reward?.unit || [])];
}

let bannerTimer = 0;
function banner(text, ms = 2500, cls = '') {
  const b = $('#banner');
  clearTimeout(bannerTimer);
  b.className = 'ao-banner ' + (text ? cls : 'mg-hidden');
  b.textContent = text;
  if (text && ms) bannerTimer = setTimeout(() => b.classList.add('mg-hidden'), ms);
}
/** Enkratni namigi (hints.js): čakajo, da se umakneta napis in vodeni namig, nato stojijo 7 s. */
function queueHint(r, e) {
  if (r.ap || r.mode === 'peskovnik') return;
  const h = hintFor(e, [...prog.tips, ...r.hints.map(x => x.id)], r.mode === 'kampanja' ? levels.indexOf(r.level) : -1);
  if (h) r.hints.push(h);
}
function runHints(r, dt) {
  if (r.hint) { if ((r.hint.left -= dt) <= 0) { r.hint = null; tip(); } return; }
  if (!r.hints.length || !$('#tip').classList.contains('mg-hidden') || !$('#banner').classList.contains('mg-hidden')) return;
  const h = r.hints.shift();
  r.hint = { text: h.text, left: 7 };
  save({ ...prog, tips: [...new Set([...prog.tips, h.id])].sort() });
  tip();
}
/** Namig v prvih nivojih (kaj je naslednji dotik). */
function tip(force) {
  const el = $('#tip'), st = run?.st;
  let t = '';
  if (force == null && st && run.started && !run.ended && !run.ap && run.mode === 'kampanja' && run.level.id === '1-1' && !prog.levels['1-1']?.s) {
    if (input.sel) t = 'Zdaj tapni zeleno polje.';
    else if (st.stats.nPlaced === 0) t = 'Tapni kartico stiskalnice zgoraj.';
    else if (st.drops.length && !st.stats.collected) t = 'Tapni ingot, da ga pobereš.';
  }
  if (!t && force == null && run?.hint && !run.ended) t = run.hint.text;
  if (input.remove) t = 'Tapni stroj, ki ga želiš odstraniti (brez vračila).';
  if (el.textContent !== t) { el.textContent = t; el.classList.toggle('mg-hidden', !t); }
}

function startLoop() { stopLoop(); lastT = performance.now(); raf = requestAnimationFrame(tick); }
function stopLoop() { cancelAnimationFrame(raf); raf = 0; }

function tick(t) {
  raf = requestAnimationFrame(tick);
  const dt = Math.min(0.1, Math.max(0, (t - lastT) / 1000));
  lastT = t;
  const r = run;
  if (!r) return;
  const st = r.st, live = r.started && !r.paused && !st.over, evs = [];
  if (live) {
    r.acc += dt * (debugSpeed || set.speed);
    let n = 0;
    while (r.acc >= B.dt && n < 40) {
      r.acc -= B.dt; n++;
      renderer.before(st);
      stepRun(r, evs);
      if (st.over) { r.acc = 0; break; }
    }
    if (n >= 40) r.acc = 0;
  }
  if (evs.length) react(r, evs);
  if (live && !st.over) runHints(r, dt);
  renderer.frame(st, r.paused ? 0 : dt, live ? r.acc / B.dt : 1, { sel: input.sel?.u, remove: input.remove, hover: input.hover, ghost: input.ghost });
  hud.update(st);
  if (DEBUG) $('#fps').textContent = `${Math.round(renderer.fps)} FPS · izris ${renderer.ms.toFixed(1)} ms\nrjavci ${st.enemies.length} · stroji ${st.units.length} · korak ${st.step} · val ${st.wi}/${st.waves.length}`;
  if (st.over && !r.ended) ending(r);
}

function stepRun(r, evs) {
  const cmds = r.ap ? r.ap(r.st) : r.cmds;
  if (!r.ap) r.cmds = [];
  step(r.st, cmds);
  for (const e of r.st.events) evs.push(e);
}

/** Dogodki → efekti, zvok, HUD. */
function react(r, evs) {
  if (evs.length > 400) evs.splice(0, evs.length - 400);
  renderer.events(evs); audio.events(evs);
  for (const e of evs) queueHint(r, e);
  for (const e of evs) switch (e.t) {
    case 'postavljen': if (input.sel) input.clear(); break;
    case 'napaka': hud.shake(e.why); if (e.why === 'ingoti') banner('Premalo ingotov', 900, 'mala'); else if (e.why === 'hladi') banner('Kartica se še ohlaja', 900, 'mala'); break;
    case 'pobran': hud.bump(); break;
    case 'velikval': banner(e.last ? 'Zadnji val!' : 'Prihaja velik val!', 3000, 'val'); break;
    case 'vilicar': banner('Viličar na pomoč!', 1500, 'mala'); break;
    case 'trak': if (input.sel) hud.sel(); break;
    default:
  }
  // kartica na traku se je premaknila: izbira velja za isti stroj
  if (r.st.L.belt && input.sel && r.st.belt[input.sel.i] !== input.sel.u) input.clear();
  tip();
}

async function ending(r) {
  r.ended = true; input.reset(); hud.sel(); tip(); audio.music(false);
  const st = r.st, won = st.over.won;
  if (won) {
    // zadnji uničeni rjavec izpusti nagrado, ki prileti na sredino
    const firstWin = r.mode === 'kampanja' && !prog.levels[r.level.id]?.s;
    const u = firstWin ? [].concat(r.level.reward?.unit || [])[0] : null;
    const p = renderer.view.pos(st.last.x, st.last.r), el = $('#prize');
    el.innerHTML = u ? th(u, 120) : '<span>🔩</span>'; fillThumbs(el);
    el.style.setProperty('--x', p.x + 'px'); el.style.setProperty('--y', p.y + 'px');
    el.classList.remove('mg-hidden', 'fly'); void el.offsetWidth; el.classList.add('fly');
    banner('Hala je ubranjena!', 0, 'zmaga');
  } else {
    $('#cv').classList.add('ao-lost');
    banner(st.over.reason === 'varovani' ? 'Luči so ugasnile' : 'Rjavci so ustavili proizvodnjo', 0, 'poraz');
  }
  setTimeout(() => finish(r), won ? 2400 : 2200);
}

async function pause() {
  const r = run;
  if (!r || !r.started || r.paused || r.ended) return;
  r.paused = true; audio.music(false);
  const v = await ui.modal({
    title: 'Pavza', html: `<p class="mg-muted" style="margin:0">${ui.esc(levelName(r.level, r.mode))}. Rjavci čakajo v vrsti.</p>
      <div class="ao-set ao-set--pause"><label class="ao-range"><b class="ao-lbl">Glasba</b><input type="range" min="0" max="1" step="0.05" value="${set.music}" data-k="music"></label><label class="ao-range"><b class="ao-lbl">Učinki</b><input type="range" min="0" max="1" step="0.05" value="${set.sfx}" data-k="sfx"></label></div>`,
    onOpen: box => (box?.querySelectorAll ? box : document).querySelectorAll('.ao-set--pause [data-k]').forEach(i => i.addEventListener('input', () => on.set({ [i.dataset.k]: +i.value }))),
    actions: [{ label: 'Izhod', value: 'menu' }, { label: 'Znova', value: 'again' }, { label: 'Nadaljuj', value: 'go', kind: 'primary' }],
  });
  if (run !== r) return;
  if (v === 'menu') { showMenu(r.mode === 'kampanja' ? 'karta' : r.mode === 'dnevni' ? 'home' : 'prosta'); return; }
  if (v === 'again') { startLevel(r.level, { mode: r.mode, cards: r.cards }); return; }
  r.paused = false; lastT = performance.now(); audio.unlock(); audio.music(true);
}

/* ===================================================================== */
/*  Konec nivoja: napredek, XP, dosežki, hub                             */
/* ===================================================================== */

const unlock = key => { const a = ACH.find(x => x.key === key); return hub.unlock(key, { title: a.title, icon: a.icon }); };

async function finish(r) {
  if (r !== run) return;
  banner('');
  const st = r.st, res = resultOf(st), won = res.won, s = st.stats;
  const mode = r.cheat || r.ap ? 'peskovnik' : r.mode;
  const rec = { won, stars: res.stars, score: res.score, bolts: s.bolts, seen: Object.keys(s.seen), kills: s.nKills };
  const before = prog, had = bolts(prog, levels);
  let first = false, best = 0, record = false, xp = 0;

  if (mode === 'kampanja') {
    const prev = prog.levels[r.level.id];
    save(recordLevel(prog, r.level.id, rec));
    record = !!prev && res.score > prev.b;
    best = Math.max(prev?.b || 0, res.score);
  } else if (mode === 'dnevni') {
    first = !prog.daily[r.seed];
    save(recordDaily(prog, r.seed, rec));
    best = prog.daily[r.seed].b;
    if (first) hub.submitScore(res.score, { seed: r.seed, meta: { stars: res.stars, won } });
  } else if (mode === 'prosta') save(recordFree(prog, rec));

  const gain = Math.max(0, bolts(prog, levels) - had);
  const unit = mode === 'kampanja' ? unlockedUnits(prog, levels).find(u => !unlockedUnits(before, levels).includes(u)) : null;
  const letter = mode === 'kampanja' && won && !before.levels[r.level.id]?.s ? r.level.reward?.letter : null;

  if (mode !== 'peskovnik') {
    xp = 15 + (won ? 25 : 0) + (res.stars === 3 ? 15 : 0) + (mode === 'dnevni' && first ? 40 : 0);
    hub.awardXp(xp, mode === 'dnevni' ? 'dnevni izziv' : mode === 'prosta' ? 'prosta igra' : 'nivo ' + r.level.id);
    if (prog.levels['1-1']?.s) unlock('prva-izmena');
    if (worldDone(prog, worlds[0])) unlock('livarna');
    if (worldDone(prog, worlds[1])) unlock('nocna-izmena');
    if (won && s.mowersUsed === 0) unlock('brez-vilicarja');
    if (won && !st.L.belt && Object.keys(s.placed).length <= 2) unlock('varcno');
    if (s.kills.velikan) unlock('velikan');
    if (starsTotal(prog) >= 20) unlock('zvezdice-20');
    if (unlockedUnits(prog, levels).length === UNIT_IDS.length && prog.seenE.length === ENEMY_IDS.length) unlock('prirocnik');
    if (mode === 'dnevni' && res.stars === 3) unlock('dnevni-3');

    hub.reportGame({ won, players: 1, score: res.score, daily: mode === 'dnevni' });
    if (won) hub.reportEvent('alu-obramba:win', 1);
    if (res.stars) hub.reportEvent('alu-obramba:stars', res.stars);
    if (s.nKills) hub.reportEvent('alu-obramba:kills', 1, { times: Math.min(100, s.nKills) });
    if (st.wi) hub.reportEvent('alu-obramba:waves', 1, { times: Math.min(100, st.wi) });
    if (mode === 'dnevni') hub.reportEvent('alu-obramba:daily-stars', res.stars);
  }

  let next = null;
  if (mode === 'kampanja' && won) next = levels[levels.findIndex(L => L.id === r.level.id) + 1] || null;
  if (unit) audio.unlockUnit();
  const me = { ...(hub.profile || { nickname: 'Jaz', avatar: { emoji: '🏭', color: '#9fb4c7' } }), id: hub.userId, scoreText: mode === 'peskovnik' ? (won ? 'Zmaga' : 'Poraz') : num(res.score) + ' točk', xp };
  const p = ui.results([me], {
    title: won ? (mode === 'dnevni' ? 'Dnevni izziv uspel!' : 'Izmena uspela!') : 'Proizvodnja stoji',
    again: next ? 'Naslednji ▶\uFE0E' : 'Ponovi', exit: r.mode === 'kampanja' ? 'Zemljevid' : 'Meni',
    extraHtml: resultHtml(res, { mode, goal: goalText(st.L.goal), gain, unit, letter, best, record, first, reason: st.over.reason, kills: s.nKills }),
  });
  fillResult();
  const v = await p;
  if (r !== run) return;
  $('#prize').classList.add('mg-hidden');
  if (v === 'again') { if (next) startLevel(next, { mode: 'kampanja' }); else startLevel(r.level, { mode: r.mode, cards: won ? null : r.cards }); }
  else if (v !== 'hub') showMenu(r.mode === 'kampanja' ? 'karta' : 'home');
}

/* ===================================================================== */
/*  Debug                                                                */
/* ===================================================================== */

/** Polna mreža strojev in 40 rjavcev (merjenje FPS); vsi skoraj neuničljivi. */
function stress() {
  const st = run.st; run.cheat = true;
  const ids = ['celica', 'stiskalnica', 'dvojna', 'ventilator', 'robot', 'magnet', 'skarje', 'trak', 'paleta'];
  for (const r of st.L.rows) for (let c = 0; c < B.cols; c++) if (canPlaceAt(st, r, c)) addUnit(st, ids[c], r, c).hp = 1e7;
  const ks = ENEMY_IDS.filter(k => k !== 'kopac');
  for (let i = st.enemies.length; i < 40; i++) { const e = addEnemy(st, ks[i % ks.length], st.L.rows[i % st.L.rows.length], 4 + (i % 12) * 0.45); e.hp = e.max = 1e7; e.jumped = true; e.thrown = true; }
}
/** Čas izrisa in simulacije na sličico (neodvisno od dušenja rAF). */
function bench(n = 120) {
  const st = run.st, t0 = performance.now();
  for (let i = 0; i < n; i++) { renderer.frame(st, 1 / 60, 1, {}); }
  renderer.c.getImageData(0, 0, 1, 1);
  const t1 = performance.now();
  for (let i = 0; i < n; i++) step(st, []);
  return { izrisMs: +((t1 - t0) / n).toFixed(2), korakMs: +((performance.now() - t1) / n).toFixed(3), rjavci: st.enemies.length, stroji: st.units.length, w: innerWidth, h: innerHeight, dpr: devicePixelRatio };
}
/** Takoj odigraj n korakov (z avtopilotom ali brez vnosa). */
function advance(n = 600, auto = true) {
  const r = run, ap = auto ? r.auto || (r.auto = createAutopilot()) : null;
  r.started = true;
  for (let i = 0; i < n && !r.st.over; i++) step(r.st, ap ? ap(r.st) : []);
  return { korak: r.st.step, konec: r.st.over, val: r.st.wi, ingoti: r.st.ingots };
}
/** Odigraj s sekund po pravi poti zanke (sličice po 1/60 s) — test, ko brskalnik duši rAF. */
function pump(s = 1) { for (let i = 0; i < s * 60 && run && !run.ended; i++) tick(lastT + 1000 / 60); return run && { korak: run.st.step, konec: run.st.over }; }
let dbg = false;
function setupDebug() {
  if (dbg) return;
  dbg = true;
  $('#fps').classList.remove('mg-hidden');
  debugPanel($('#debug'), {
    speed: v => { debugSpeed = v === 1 ? 0 : v; },
    endless: v => { run.cheat = true; run.st.L.endless = v; },
    boxes: v => { renderer.debug = v; },
    spawn: (k, r) => { run.cheat = true; const rows = run.st.L.rows; addEnemy(run.st, k, rows.includes(r) ? r : rows[0]); },
    skip: () => { run.cheat = true; const w = run.st.waves[run.st.wi]; if (w) run.st.clock = Math.max(run.st.clock, w.t - 0.1); },
    stress, win: () => { run.cheat = true; run.st.enemies = []; run.st.queue = []; run.st.wi = run.st.waves.length; },
  });
}
if (DEBUG) window.aluDebug = { advance, pump, bench, stress, startLevel, levels, hashState, normalizeLevel, UNITS, ENEMIES, get run() { return run; }, get prog() { return prog; }, set prog(p) { save(sanitize(p)); }, renderer, input, audio };

/* ===================================================================== */

const want = qs.get('nivo');
if ((DEMO || DEBUG) && want) startLevel(want === 'dnevni' ? dailyLevel(hub.dailySeed()) : levels.find(L => L.id === want) || levels[0], { mode: want === 'dnevni' ? 'dnevni' : 'kampanja' });
else if (DEMO) startLevel(levels[6], { mode: 'kampanja' });
else showMenu(qs.get('seed') ? 'prosta' : 'home');
