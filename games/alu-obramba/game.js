/* =====================================================================
   ALU OBRAMBA — game.js: vstop. Hub (profil, XP, dosežki, lestvica, naloge),
   meni, potek nivoja (izbira strojev → mojster → igra → rezultati), premori Preživetja, zanka
   s fiksnim korakom 30 Hz. Pravila: sim.js; napredek: progress.js + cloud.js.
   URL: ?nivo=<uuid ali koda L…> (nivo igralca: objavljen ali zapisan v povezavi), ?debug=1 (plošča), ?demo=1 (igra avtopilot), ?nivo=1-5 | n1-5 | mini-trak | zaboj-3 | obrat-2 | prezivetje-kanal | dnevni (z debug ali demo),
        ?seed=…&hala=1&valovi=10&tez=normalna&rjavci=celada,vedro&ingoti=150 (prosta igra), ?offline=1.
   ===================================================================== */
import { hub, ui } from '../../shared/hub.js';
import * as S from '../../shared/storage.js';
import { B } from './balance.js';
import { UNITS, UNIT_IDS, UP_IDS } from './units.js';
import { ENEMIES, ENEMY_IDS } from './enemies.js';
import { loadIndex, allowedUnits, goalText, normalizeLevel, TERRAINS } from './level.js';
import { createState, step, addUnit, addEnemy, canPlaceAt, needsBase, hashState, survived, nextRound, viewFor } from './sim.js';
import { initMp, renderHome, finished as mpFinished, leave as mpLeave, inRoom, EMOTES, COLORS } from './mp.js';
import { resultOf } from './score.js';
import { dailyLevel, freeLevel, MODS } from './daily.js';
import { overtimeLevel, survivalLevel, miniLevel, MINIS, MINI_IDS, SURV_WORLDS, packRun, unpackRun } from './modes.js';
import { CRATES, REVERSE, puzzleLevel, crateEndless, reverseEndless } from './puzzles.js';
import { hintFor } from './hints.js';
import { createAutopilot, chooseLoadout } from './autopilot.js';
import { newProgress, sanitize, unlockedUnits, isOpen, overOpen, miniOpen, survOpen, puzzleOpen, puzzleSet, allDone, slotsOf, starsTotal, worldDone, bolts, buy, recordLevel, recordDaily, recordFree, recordDeep, recordSurvival, saveRun, noShooters, CARDS } from './progress.js';
import { progKey, startCloud } from './cloud.js';
import { unitsFor, playState, toSim, cleanLevel } from './custom.js';
import { Recorder } from './replay.js';
import { weekSeed, weeklyLevel } from './teden.js';
import { startDrafts } from './drafts.js';
import { createCommunity, levelSeed } from './community.js';
import { Renderer, TILT, gearOf } from './render.js';
import { Input } from './input.js';
import { Audio } from './audio.js';
import { setStyle, preload, whenLoaded, repaintThumbs } from './art.js';
import { renderMenu, ACH, num, th, fillThumbs } from './ui-menu.js';
import { Hud, loadout, joze, brief, story, resultHtml, fillResult, debugPanel } from './ui-game.js';

const $ = s => document.querySelector(s);
const qs = new URLSearchParams(location.search);
const DEBUG = qs.has('debug'), DEMO = qs.has('demo');

await hub.init({ gameId: 'alu-obramba', scoreOrder: 'desc' });
ui.header({ title: 'Alu obramba' });

let worlds = [], coopLevels = [];
const loadCoop = async () => { const get = async f => { const r = await fetch('levels/coop/' + f, { cache: 'no-cache' }); if (!r.ok) throw new Error(`${f}: ${r.status}`); return r.json(); }; return Promise.all((await get('index.json')).levels.map(get)); };
try { [worlds, coopLevels] = await Promise.all([loadIndex('levels/'), loadCoop(), startCloud(hub).ready, startDrafts(hub).ready]); }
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
  free = { ...freeDef, seed: qs.get('seed').slice(0, 24), world: n('hala', 1, 1, 5), waves: n('valovi', 10, 5, 40), start: n('ingoti', 150, 0, 1000), diff: B.diff[qs.get('tez')] ? qs.get('tez') : 'normalna', endless: qs.get('neskoncno') === '1', pool, link: pool };
}

/* ===================================================================== */
/*  Meni                                                                 */
/* ===================================================================== */

let view = 'home', book = 'stroji', over = false, ach = new Set();
const BOUGHT = { slot: () => `Zdaj imaš ${slotsOf(prog)} rež.`, helper: () => 'Vajenec je nastopil službo.', fast: () => 'Vajenec je dobil superge.', start: () => `Vsaka izmena se začne s ${B.perks.start} ingoti več.` };
const hasRun = () => prog.run.st;

const on = {
  go: v => { audio.unlock(); audio.click(); if (v === 'daily') daily(); else showMenu(v); },
  level: i => { audio.unlock(); if (over && view === 'karta') { if (overOpen(prog, levels, i)) startLevel(overtimeLevel(levels[i]), { mode: 'nadure', ctx: { i } }); } else if (isOpen(prog, levels, i)) startLevel(levels[i], { mode: 'kampanja' }); },
  over: v => { over = v; audio.click(); showMenu('karta', true); },
  surv: w => { audio.unlock(); survival(w); },
  mini: id => { audio.unlock(); if (miniOpen(prog, MINIS.find(g => g.id === id))) startLevel(miniLevel(id), { mode: 'mini', ctx: { id } }); },
  puzzle: (kind, i) => { audio.unlock(); startPuzzle(kind, i); },
  story: async () => { audio.click(); await showStory(); showMenu('knjiga'); },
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
    try { save(buy(prog, levels, id)); audio.unlockUnit(); ui.toast(BOUGHT[id] ? BOUGHT[id]() : UNITS[id] ? `${UNITS[id].name}: kartica je v izbiri strojev.` : CARDS[id] ? 'Kartice so dobile nov videz.' : 'Viličar je prebarvan.', { icon: '🔩' }); }
    catch (e) { ui.toast(e.code === 'bolts' ? 'Premalo vijakov.' : e.code === 'locked' ? 'Najprej odkleni osnovni stroj.' : 'To že imaš.', { icon: '🔩' }); }
    showMenu('sklad', true);
  },
  skin: id => { save({ ...prog, skin: id }); audio.click(); showMenu('sklad', true); },
  card: id => { save({ ...prog, card: id }); audio.click(); showMenu('sklad', true); },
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

/** Preživetje: w = teren, 0 = nadaljuj shranjeno izmeno. */
async function survival(w) {
  if (!w) { if (hasRun()) startLevel(null, { mode: 'prezivetje', ctx: { world: hasRun().w, seed: hasRun().seed, resume: true } }); return; }
  if (!survOpen(prog, w)) return;
  if (hasRun()) {
    const waves = hasRun().round * B.surv.chunk;
    const v = await ui.modal({ title: 'Imaš shranjeno izmeno', html: `<p style="margin:0">${TERRAINS[hasRun().w].name}, ${waves} valov. Če začneš znova, se ta izmena konča in se vpiše kot rezultat.</p>`, actions: [{ label: 'Začni novo', value: 'new' }, { label: 'Nadaljuj staro', value: 'old', kind: 'primary' }] });
    if (v === 'old') { survival(0); return; }
    if (v !== 'new') return;
    const old = hasRun();
    save(recordSurvival(prog, old.w, waves, { won: false, kills: 0, bolts: 0 }));
    hub.submitScore(waves, { seed: TERRAINS[old.w].id, meta: { konec: 'predano' } });
  }
  const seed = Math.random().toString(36).slice(2, 10);
  startLevel(survivalLevel(w, 0, seed), { mode: 'prezivetje', ctx: { world: w, seed } });
}
/** Uganka: i = mesto v naboru, -1 = naslednja v neskončnem načinu (enaka za vse igralce). */
function startPuzzle(kind, i) {
  const set = puzzleSet(kind);
  if (i >= 0) { if (puzzleOpen(prog, kind, i)) startLevel(set[i], { mode: 'uganka', ctx: { kind, i } }); return; }
  if (!allDone(prog, 'puz', set.map(l => l.id))) return;
  const n = (prog.deep[kind] || 0) + 1;
  startLevel((kind === 'obrat' ? reverseEndless : crateEndless)(n, 'skupno'), { mode: 'uganka', ctx: { kind, n } });
}
async function showStory() {
  $('#menu').classList.add('mg-hidden'); $('#play').classList.remove('mg-hidden'); $('#prize').classList.add('mg-hidden'); banner('');
  document.body.style.overflow = 'hidden';
  preload(5);
  await story($('#over'), hub.profile?.nickname || 'Delavec');
}

/** Pokaži #menu brez izrisa menija (lobby, izbira kart v sobi). */
function toMenu() {
  stopLoop(); run = null; audio.music(false); netOff();
  $('#play').classList.add('mg-hidden'); $('#menu').classList.remove('mg-hidden'); $('#over').classList.add('mg-hidden');
  document.body.style.overflow = '';
}
async function showMenu(v = 'home', keep = false) {
  if (run?.net && inRoom()) mpLeave();
  toMenu();
  view = v;
  community.closeEditor();
  if (v === 'nivoji' || v === 'urednik') { if (v === 'nivoji') community.list($('#menu')); else community.showEditor($('#menu')); window.scrollTo({ top: 0 }); return; }
  if (v === 'skupaj') { renderHome($('#menu')); window.scrollTo({ top: 0 }); return; }
  if (v === 'home') ach = new Set((await hub.getAchievements()).map(a => a.key));
  if (run || view !== v) return;                       // medtem se je začel nivo
  const day = hub.dailySeed();
  const y = scrollY;
  renderMenu($('#menu'), v, { worlds, levels, prog, ach, set, day, free, book, over }, on);
  if (v === 'izzivi') ui.leaderboard($('#survBoard'), { title: 'Preživetje: najdaljše izmene', format: s => num(s) + ' valov', tabs: SURV_WORLDS.map(w => ({ label: TERRAINS[w].name, seed: TERRAINS[w].id })) });
  if (v === 'home') ui.leaderboard($('#board'), { title: 'Dnevna lestvica', format: s => num(s) + ' točk', tabs: [{ label: 'Danes', seed: day }, { label: 'Teden', period: 'week' }, { label: 'Vseh časov' }] });
  window.scrollTo({ top: keep ? y : 0 });
}

/** Nivoji igralcev: seznam, urejevalnik, objava, tedenska izmena. */
const community = createCommunity({
  start: (D, o) => { audio.unlock(); startLevel(toSim(D), { ...o, ctx: { ...o.ctx, D } }); },
  startWeekly: wk => { audio.unlock(); startLevel(weeklyLevel(wk), { mode: 'teden', ctx: { week: wk } }); },
  showMenu: v => showMenu(v), unlock: k => unlock(k), marks: () => prog.comm,
});

/* ===================================================================== */
/*  Igra                                                                 */
/* ===================================================================== */

const renderer = new Renderer($('#cv'));
let run = null, raf = 0, lastT = 0, debugSpeed = 0;
let artTimer = 0;
whenLoaded(() => { clearTimeout(artTimer); artTimer = setTimeout(() => { renderer.invalidate(); repaintThumbs(); community.repaint(); }, 60); });
preload(1);

const input = new Input($('#cv'), {
  state: () => run?.view || run?.st, view: () => renderer.view, dropPos: d => renderer.dropPos(d),
  send: c => { if (!run) return; if (run.net) run.net.cmd(c); else if (!run.ap) run.cmds.push(c); },
  onPause: () => pause(), onSpeed: () => nextSpeed(), onAny: () => audio.unlock(),
  onSelect: s => { hud.sel(); if (s) audio.select(); tip(); },
  active: () => !!run && run.started && !run.paused && !run.ended && !run.rest && !(run.net && (run.me < 0 || run.net.paused)),
});
const hud = new Hud(input);

$('#btnPause').addEventListener('click', () => pause());
$('#btnRemove').addEventListener('click', () => { if (run?.started) { input.toggleRemove(); audio.select(); } });
$('#btnRepair').addEventListener('click', () => { if (run?.started) { input.toggleRepair(); audio.select(); } });
$('#btnStart').addEventListener('click', () => { if (run?.started && !run.ap) input.h.send({ t: 'zacni' }); });
$('#btnSpeed').addEventListener('click', () => nextSpeed());
function nextSpeed() { set.speed = set.speed % 3 + 1; S.save('alu-obramba:set', set); $('#btnSpeed').textContent = '×' + set.speed; audio.click(); }
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { if (run?.started && !run.ended && !run.paused && !run.net) pause(); audio.ctx?.suspend(); }
  else audio.ctx?.resume();
});
addEventListener('resize', () => { if (run) layout(); });

/** Prostor za HUD → pogled. */
function layout() {
  const w = innerWidth, h = innerHeight, portrait = h > w * 1.05;
  $('#play').classList.toggle('ao-play--portrait', portrait);      // pred merjenjem HUD-a
  const b = $('#hud').getBoundingClientRect();
  const bottom = portrait ? 34 : h < 480 ? 20 : 40, boss = run?.st.L.boss ? (h < 480 ? 12 : 26) : 0;
  renderer.tilt = run?.st.L.roof ? TILT : 0;
  renderer.rows = run?.st.L.size || 5;
  renderer.resize({ top: Math.max(b.bottom, 56) + boss + (portrait ? 6 : h < 480 ? 14 : h * (renderer.tilt ? 0.07 : 0.1)), bottom, left: 6, right: 6 });
  renderer.counter = hud.counter();
}

const levelName = (L, mode) => ({ dnevni: 'Dnevni izziv', kampanja: `${L.id} ${L.name}`, nadure: `⏰ ${L.src || L.id} ${L.name}`, prosta: `Prosta igra · ${free.seed}`, peskovnik: `Peskovnik · ${free.seed}` }[mode] || L.name);
const HOME = { poskus: 'urednik', skupnost: 'nivoji', teden: 'nivoji', kampanja: 'karta', nadure: 'karta', prosta: 'prosta', peskovnik: 'prosta', dnevni: 'home' };
const menuOf = mode => HOME[mode] || 'izzivi';
/** Seme valov; Preživetje ima seme na krog. */
const roundSeed = (L, ctx, round) => `${L.id}:${ctx.seed}:${round}`;

/**
 * @param {any} level surov nivo  @param {{mode:'kampanja'|'nadure'|'dnevni'|'prosta'|'peskovnik'|'prezivetje'|'mini'|'uganka'|'poskus'|'skupnost'|'teden', cards?:string[], ctx?:any}} o
 *   ctx: { i } nivo Nadurnega dela · { id } mini-igra · { kind, i | n } uganka · { world, seed, resume } Preživetje
 *        { D } zapis nivoja igralca (custom.js), zraven { key } osnutek · { id, mine } objavljen nivo · { week } tedenska izmena
 */
async function startLevel(level, { mode, cards = null, ctx = {} } = {}) {
  stopLoop();
  const saved = ctx.resume ? hasRun() : null;
  if (saved) level = survivalLevel(saved.w, saved.round, saved.seed);
  const D = ctx.D || null, gen = !D && !!ctx.week;           // gen: sestavljena tedenska izmena
  if (D) level = toSim(D);
  const unlocked = gen ? UNIT_IDS : DEMO && mode !== 'dnevni' ? demoUnits(level) : unlockedUnits(prog, levels);
  const need = mode !== 'prosta' && mode !== 'peskovnik' ? [] : { 3: ['splav'], 5: ['nosilec', 'zerjav'] }[level.world] || [];       // povezava prijatelja na še zaklenjen teren
  const allowed = D ? unitsFor(D) : allowedUnits(level, [...unlocked, ...need]), slots = D ? cleanLevel(D).slots : mode === 'dnevni' || gen ? 8 : slotsOf(prog), perk = !D && !gen && mode !== 'dnevni' && mode !== 'uganka';
  const seed = mode === 'dnevni' ? hub.dailySeed() : mode === 'prosta' || mode === 'peskovnik' ? free.seed : mode === 'prezivetje' ? roundSeed(level, ctx, 0) : level.id;
  const opts = { allowed, slots, helper: perk && prog.buy.helper, fast: perk && prog.buy.fast, bonus: perk && prog.buy.start ? B.perks.start : 0 };
  const st = saved ? nextRound(unpackRun(saved, opts), level, roundSeed(level, ctx, saved.round)) : D ? playState(D) : createState(level, { ...opts, seed });
  const r = run = { st, level, mode, seed, ctx, rest: false, cmds: [], acc: 0, started: false, paused: false, ended: false, ap: DEMO ? createAutopilot() : null, cheat: false, hints: [], hint: null, rec: D ? new Recorder() : null };
  community.closeEditor();
  $('#menu').classList.add('mg-hidden'); $('#play').classList.remove('mg-hidden');
  document.body.style.overflow = 'hidden';
  $('#over').classList.add('mg-hidden'); $('#prize').classList.add('mg-hidden'); $('#cv').classList.remove('ao-lost');
  if (mode === 'prosta' || mode === 'peskovnik') set.speed = free.fast ? 2 : 1;
  $('#btnSpeed').textContent = '×' + set.speed;
  preload(level.world);
  input.reset(); renderer.load(); renderer.skin = prog.skin; renderer.gear = gearOf(hub.profile?.equipped);
  $('#cards').className = 'ao-cards ao-cards--' + prog.card;
  audio.hall(level.boss ? 'sef' : level.world);
  hud.start(st, levelName(level, mode));
  layout(); startLoop(); banner(''); tip('');
  if (DEBUG) setupDebug();

  if (mode === 'dnevni' && !r.ap && !ctx.again) {
    const ok = await brief($('#over'), { level, terrain: TERRAINS[level.world].name, mod: MODS[level.mod], goal: goalText(st.L.goal), first: !prog.daily[seed], best: prog.daily[seed]?.b || 0 });
    if (run !== r) return;
    if (!ok) { showMenu('home'); return; }
  }
  if (st.phase === 'izbira' && !r.ap) {
    let pick = cards;
    if (!pick) {
      if (allowed.length <= slots && mode === 'kampanja') pick = allowed;     // ni kaj izbirati
      else {
        pick = await choose(r, saved ? { title: `Premor po ${st.round * B.surv.chunk} valovih`, note: REST } : {});
        if (run !== r) return;
        if (!pick) { showMenu(menuOf(mode)); return; }
      }
    }
    r.cards = pick;
    if (r.rec) r.rec.play(st, [{ t: 'izberi', u: pick }]); else step(st, [{ t: 'izberi', u: pick }]);
    hud.update(st); layout();
  }
  const lines = mode === 'dnevni' || saved ? [] : st.L.text;
  if (set.joze && lines.length && !r.ap && !cards && !ctx.again) {
    const v = await joze($('#over'), lines, ctx.kind === 'obrat' ? 'oksid' : 'joze');
    if (run !== r) return;
    if (v === 'nikoli') { set.joze = false; S.save('alu-obramba:set', set); ui.toast('Jože bo tiho. Vklopiš ga v nastavitvah.', { icon: '🤐' }); }
  }
  r.started = true; lastT = performance.now();
  audio.fast = false; audio.music(true);
  if (st.L.goal) banner(`★ ${goalText(st.L.goal)}`, 3500, 'mala');
  if (mode === 'kampanja') queueHint(r, { t: 'start' });
  tip();
}
const REST = 'Stroji ostanejo. Izberi kartice za naslednjih pet valov.';
/** Izbira kartic: zadnja izbira, prosta mesta dopolni predlog za ta nivo. → stroji ali null */
async function choose(r, { title, note, back } = {}) {
  const { st, level, mode } = r, allowed = st.allowed, slots = st.slots;
  const start = [...new Set([...(level.locked || []), ...prog.pick.filter(u => allowed.includes(u) && !UNITS[u].base), ...chooseLoadout(level, allowed, slots)])];
  const must = start.filter(u => UNITS[u].base);                          // podloga mora biti v predlogu
  const pick = await loadout($('#over'), { level, allowed, slots, pick: [...new Set([...(level.locked || []), ...must, ...start])].slice(0, slots), goal: goalText(st.L.goal), title: title || levelName(level, mode), note, back });
  if (pick && run === r && !r.rec) save({ ...prog, pick: [...pick, ...prog.pick.filter(u => !allowed.includes(u))].slice(0, 10) });
  return pick;
}
/** Premor v Preživetju: shrani, izbira novih kartic, naslednjih pet valov. */
async function rest(r) {
  r.rest = true; input.reset(); hud.sel(); audio.music(false);
  const st = r.st, { world, seed } = r.ctx, real = !r.cheat && !r.ap;
  if (real) save(saveRun(prog, packRun(st, world, seed)));
  banner(`${st.round * B.surv.chunk} valov preživetih!`, 0, 'zmaga');
  await new Promise(go => setTimeout(go, 1500));
  if (run !== r) return;
  banner('');
  const L = survivalLevel(world, st.round, seed);
  nextRound(st, L, roundSeed(L, r.ctx, st.round));
  r.level = L;
  if (!r.ap) {
    const pick = await choose(r, { title: `Premor po ${st.round * B.surv.chunk} valovih`, note: REST, back: 'Shrani in končaj' });
    if (run !== r) return;
    if (!pick) { if (real) ui.toast('Izmena je shranjena. Nadaljuješ jo v Izzivih.', { icon: '💾' }); showMenu('izzivi'); return; }
    step(st, [{ t: 'izberi', u: pick }]);
  }
  hud.start(st, levelName(L, r.mode)); layout();
  r.rest = false; r.acc = 0; lastT = performance.now(); audio.fast = false; audio.music(true);
}
/** Demo: stroji, ki bi bili ob tem nivoju odklenjeni. */
function demoUnits(level) {
  const i = levels.findIndex(L => L.id === (level.src || level.id));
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
  if (r.ap || ['peskovnik', 'uganka', 'mini', 'poskus'].includes(r.mode)) return;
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
  if (!t && force == null && st && run.started && !run.ended && !run.ap) {
    const L = st.L;
    if (st.phase === 'priprava') t = st.stats.nPlaced ? '' : 'Postavi vse stroje, nato pritisni Začni.';
    else if (L.reverse && !st.stats.sent) t = input.sel ? 'Zdaj tapni vrsto, po kateri naj gre.' : 'Izberi rjavca zgoraj.';
    else if (st.crates && st.crates.length === L.crates.length) t = 'Tapni zaboj, da ga razbiješ.';
    else if (st.crates && !st.units.length && st.belt.length) t = input.sel ? 'Tapni prosto polje v tej vrsti.' : 'Izberi stroj na traku zgoraj.';
    else if (L.bowl && !st.stats.nPlaced) t = input.sel ? 'Tapni polje v prvih treh stolpcih.' : 'Izberi kolut na traku.';
  }
  if (!t && force == null && run?.hint && !run.ended) t = run.hint.text;
  if (input.repair) t = 'Tapni načet stroj. Popravil je malo.';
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
  if (r.net) { frameAt = performance.now(); r.bgAt = frameAt; netTick(r, dt); return; }
  const st = r.st, live = r.started && !r.paused && !r.rest && !st.over, evs = [];
  if (live) {
    r.acc += dt * (debugSpeed || set.speed) * st.L.rate;
    let n = 0;
    while (r.acc >= B.dt && n < 40) {
      r.acc -= B.dt; n++;
      renderer.before(st);
      stepRun(r, evs);
      if (st.over || st.phase === 'premor') { r.acc = 0; break; }
    }
    if (n >= 40) r.acc = 0;
  }
  if (evs.length) react(r, evs);
  if (live && !st.over) runHints(r, dt);
  renderer.frame(st, r.paused ? 0 : dt, live ? r.acc / B.dt : 1, { sel: st.L.reverse ? null : input.sel?.u, send: !!st.L.reverse && !!input.sel, remove: input.remove, repair: input.repair, hover: input.hover, ghost: input.ghost });
  hud.update(st);
  if (DEBUG) $('#fps').textContent = `${Math.round(renderer.fps)} FPS · izris ${renderer.ms.toFixed(1)} ms\nrjavci ${st.enemies.length} · stroji ${st.units.length} · korak ${st.step} · val ${st.wi}/${st.waves.length}`;
  if (st.phase === 'premor' && !r.rest) rest(r);
  if (st.over && !r.ended) ending(r);
}

function stepRun(r, evs) {
  const cmds = r.ap ? r.ap(r.st) : r.cmds;
  if (!r.ap) r.cmds = [];
  if (r.rec) r.rec.play(r.st, cmds); else step(r.st, cmds);
  for (const e of r.st.events) evs.push(e);
}

const WHY = { ingoti: 'Premalo ingotov', hladi: 'Kartica se še ohlaja', rja: 'Premalo rje', splav: 'Na vodo najprej postavi plavajočo paleto', nosilec: 'Na streho najprej postavi nosilec', popravila: 'Popravil je zmanjkalo' };
/** Dogodki → efekti, zvok, HUD. */
function react(r, evs) {
  if (evs.length > 400) evs.splice(0, evs.length - 400);
  if (r.net) { const me = r.me; evs = evs.filter(e => !(e.p != null && e.p !== me && (e.t === 'napaka' || e.t === 'postavljen' || e.t === 'pobran' || e.t === 'popravljen'))); if (!evs.length) return; }
  renderer.events(evs); audio.events(evs);
  for (const e of evs) queueHint(r, e);
  for (const e of evs) switch (e.t) {
    case 'postavljen': if (input.sel) input.clear(); break;
    case 'napaka': hud.shake(e.why); if (WHY[e.why]) banner(WHY[e.why], 1300, 'mala'); else if (e.why === 'nadgradnja' && input.sel) banner(`Postavi na: ${UNITS[UNITS[input.sel.u].over].name}`, 1600, 'mala'); break;
    case 'zacetek': $('#btnStart').classList.add('mg-hidden'); input.clear(); banner('Srečno!', 1200, 'mala'); break;
    case 'popravljen': if (!r.st.repairs) input.clear(); break;
    case 'preobremenjen': banner('Kolos se je preobremenil! Dvojna škoda.', 2600, 'mala'); break;
    case 'prihod': if (e.k === 'kolos') banner('Rjasti kolos!', 3000, 'val'); break;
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
  const st = r.st, wrong = !!st.L.reverse;
  if (st.vs) {
    const winB = st.over.won, mine = r.me < 0 ? null : (winB ? 'b' : 'k') === r.side;
    if (mine === false) $('#cv').classList.add('ao-lost');
    banner(r.me < 0 ? (winB ? 'Branilec je zmagal!' : 'Korozija je zmagala!') : mine ? 'Zmaga!' : 'Poraz', 0, mine === false ? 'poraz' : 'zmaga');
    setTimeout(() => finish(r), 2600);
    return;
  }
  const won = st.over.won;
  if (r.net && !won) { $('#cv').classList.add('ao-lost'); banner('Rjavci so ustavili proizvodnjo', 0, 'poraz'); setTimeout(() => finish(r), 2200); return; }
  if (won) {
    // zadnji uničeni rjavec izpusti nagrado, ki prileti na sredino
    const firstWin = r.mode === 'kampanja' && !prog.levels[r.level.id]?.s;
    const u = firstWin ? [].concat(r.level.reward?.unit || [])[0] : null;
    const p = renderer.view.pos(st.last.x, st.last.r), el = $('#prize');
    el.innerHTML = u ? th(u, 120) : '<span>🔩</span>'; fillThumbs(el);
    el.style.setProperty('--x', p.x + 'px'); el.style.setProperty('--y', p.y + 'px');
    el.classList.remove('mg-hidden', 'fly'); void el.offsetWidth; el.classList.add('fly');
    banner(wrong ? 'Linija je prebita!' : st.crates ? 'Skladišče je čisto!' : st.L.boss ? 'Kolos je razpadel!' : 'Hala je ubranjena!', 0, 'zmaga');
  } else {
    $('#cv').classList.add('ao-lost');
    banner({ varovani: 'Luči so ugasnile', rja: 'Rje je zmanjkalo', cas: 'Ingotov je premalo' }[st.over.reason] || 'Rjavci so ustavili proizvodnjo', 0, 'poraz');
  }
  setTimeout(() => finish(r), won ? 2400 : 2200);
}

async function pause() {
  const r = run;
  if (r?.net) { netMenu(r); return; }
  if (!r || !r.started || r.paused || r.ended || r.rest) return;
  r.paused = true; audio.music(false);
  const v = await ui.modal({
    title: 'Pavza', html: `<p class="mg-muted" style="margin:0">${ui.esc(levelName(r.level, r.mode))}. ${r.mode === 'prezivetje' ? `${hasRun() ? 'Izmena je shranjena od zadnjega premora.' : 'Shrani se šele ob prvem premoru, po petih valovih.'}` : 'Rjavci čakajo v vrsti.'}</p>
      <div class="ao-set ao-set--pause"><label class="ao-range"><b class="ao-lbl">Glasba</b><input type="range" min="0" max="1" step="0.05" value="${set.music}" data-k="music"></label><label class="ao-range"><b class="ao-lbl">Učinki</b><input type="range" min="0" max="1" step="0.05" value="${set.sfx}" data-k="sfx"></label></div>`,
    onOpen: box => (box?.querySelectorAll ? box : document).querySelectorAll('.ao-set--pause [data-k]').forEach(i => i.addEventListener('input', () => on.set({ [i.dataset.k]: +i.value }))),
    actions: [{ label: 'Izhod', value: 'menu' }, ...(r.mode === 'prezivetje' ? [] : [{ label: 'Znova', value: 'again' }]), { label: 'Nadaljuj', value: 'go', kind: 'primary' }],
  });
  if (run !== r) return;
  if (v === 'menu') { showMenu(menuOf(r.mode)); return; }
  if (v === 'again') { startLevel(r.level, { mode: r.mode, cards: r.cards, ctx: { ...r.ctx, again: true } }); return; }
  r.paused = false; lastT = performance.now(); audio.unlock(); audio.music(true);
}

/* ===================================================================== */
/*  Konec nivoja: napredek, XP, dosežki, hub                             */
/* ===================================================================== */

const unlock = key => { const a = ACH.find(x => x.key === key); return hub.unlock(key, { title: a.title, icon: a.icon }); };

async function finish(r) {
  if (r !== run) return;
  banner('');
  if (r.net) { $('#prize').classList.add('mg-hidden'); mpFinished(r); return; }
  const st = r.st, res = resultOf(st), won = res.won, s = st.stats;
  const mode = r.cheat || r.ap ? 'peskovnik' : r.mode, D = r.ctx.D;
  const quiet = mode === 'poskus' || (mode === 'skupnost' && (!r.ctx.id || r.ctx.mine));     // preizkus, nivo iz povezave ali svoj nivo: brez nagrad
  const rec = { won, stars: res.stars, score: res.score, bolts: D || mode === 'teden' ? 0 : s.bolts, seen: Object.keys(s.seen), kills: s.nKills, by: s.kills, placed: D ? {} : s.placed };
  const before = prog, had = bolts(prog, levels);
  let first = false, best = 0, record = false, xp = 0, waves = 0, fresh = false, note = '';
  const KEY = { kampanja: 'levels', nadure: 'over', mini: 'minis', uganka: 'puz' };

  if (mode === 'uganka' && r.ctx.n) { fresh = won; save(recordDeep(prog, r.ctx.kind, r.ctx.n, rec)); }
  else if (KEY[mode]) {
    const key = KEY[mode], id = mode === 'nadure' ? r.level.src : mode === 'mini' ? r.ctx.id : r.level.id, prev = prog[key][id];
    fresh = won && !prev?.s;
    save(recordLevel(prog, id, rec, key));
    record = !!prev && res.score > prev.b;
    best = Math.max(prev?.b || 0, res.score);
  } else if (mode === 'dnevni') {
    first = !prog.daily[r.seed];
    save(recordDaily(prog, r.seed, rec));
    best = prog.daily[r.seed].b;
    if (first) hub.submitScore(res.score, { seed: r.seed, meta: { stars: res.stars, won } });
  } else if (mode === 'poskus') {
    if (won) community.proven(r.ctx.key, D, r.rec.proof(st), Math.round(st.step / B.hz));
    note = won ? 'Zmaga je posneta. Nivo lahko objaviš.' : 'Za objavo ga moraš enkrat ubraniti.';
  } else if (mode === 'skupnost' && quiet) note = r.ctx.mine ? 'Tvoj nivo: brez točk in nagrad.' : 'Nivo iz povezave: brez točk in nagrad.';
  else if (mode === 'skupnost' || mode === 'teden') {
    const key = (r.ctx.id || '').slice(0, 8), prev = prog.comm[key];
    save(key && !r.ctx.mine ? recordLevel(prog, key, rec, 'comm') : recordFree(prog, rec));
    record = !!prev && res.score > prev.b; best = Math.max(prev?.b || 0, res.score);
    if (r.ctx.id) hub.levelResult(r.ctx.id, won);
    if (mode === 'teden') { note = 'Na lestvici tedna šteje tvoj najboljši rezultat.'; hub.submitScore(res.score, { seed: weekSeed(r.ctx.week), meta: { stars: res.stars, won } }); }
    if (won && r.ctx.id && !r.ctx.mine) hub.submitScore(res.score, { seed: levelSeed(r.ctx.id), meta: { stars: res.stars } });
  } else if (mode === 'prosta') save(recordFree(prog, rec));
  else if (mode === 'prezivetje') {
    const id = TERRAINS[r.ctx.world].id, prev = prog.surv[id] || 0;
    waves = survived(st); record = waves > prev; best = Math.max(prev, waves);
    save(recordSurvival(prog, r.ctx.world, waves, rec));
    if (waves) hub.submitScore(waves, { seed: id, meta: { rjavci: s.nKills } });
  }

  const gain = Math.max(0, bolts(prog, levels) - had);
  const units = mode === 'kampanja' ? unlockedUnits(prog, levels).filter(u => !unlockedUnits(before, levels).includes(u)) : [];
  const letter = mode === 'kampanja' && won && !before.levels[r.level.id]?.s ? r.level.reward?.letter : null;

  if (mode !== 'peskovnik' && !quiet && (mode === 'skupnost' || mode === 'teden')) {
    xp = Math.round((15 + (won ? 25 : 0) + (res.stars === 3 ? 15 : 0)) * Math.min(1, st.waves.length / 8));      // kratki nivoji dajo manj
    hub.awardXp(xp, mode === 'teden' ? 'tedenska izmena' : 'nivo igralca');
    hub.reportGame({ won, players: 1, score: res.score });
    hub.reportEvent('alu-obramba:' + mode, 1);
    if (Object.values(prog.comm).filter(v => v.s > 0).length >= 10) unlock('skupnost-10');
  } else if (mode !== 'peskovnik' && !quiet) {
    xp = mode === 'prezivetje' ? Math.min(130, 10 + waves * 3) : mode === 'uganka' ? (won ? (fresh ? 30 : 15) : 5) : 15 + (won ? 25 : 0) + (res.stars === 3 ? 15 : 0) + (mode === 'dnevni' && first ? 40 : 0);
    hub.awardXp(xp, { dnevni: 'dnevni izziv', prosta: 'prosta igra', prezivetje: 'preživetje', mini: 'mini-igra', uganka: 'uganka' }[mode] || 'nivo ' + r.level.id);
    if (prog.levels['1-1']?.s) unlock('prva-izmena');
    if (worldDone(prog, worlds[0])) unlock('livarna');
    if (worldDone(prog, worlds[1])) unlock('nocna-izmena');
    if (worldDone(prog, worlds[2])) unlock('kanal');
    if (worldDone(prog, worlds[3])) unlock('dimna-hala');
    if (worldDone(prog, worlds[4])) unlock('streha');
    const real = won && mode !== 'uganka' && mode !== 'mini';
    if (real && s.mowersUsed === 0) unlock('brez-vilicarja');
    if (real && !st.L.belt && Object.keys(s.placed).filter(u => !UNITS[u].base).length <= 2) unlock('varcno');
    if (real && mode !== 'prosta' && noShooters(s.placed)) unlock('brez-strela');
    if (won && s.kills.kolos) unlock('kolos');
    if (allDone(prog, 'over', levels.map(L => L.id))) unlock('nadurno');
    if (allDone(prog, 'minis', MINI_IDS)) unlock('mini-vse');
    if (allDone(prog, 'puz', CRATES.map(L => L.id))) unlock('uganke-vse');
    if (allDone(prog, 'puz', REVERSE.map(L => L.id))) unlock('obrnjena');
    if (UP_IDS.every(u => prog.stats.placed[u])) unlock('nadgradnja');
    if (waves >= 20) unlock('prezivetje-20');
    if (waves >= 50) unlock('prezivetje-50');
    if (s.kills.velikan) unlock('velikan');
    if (starsTotal(prog) >= 20) unlock('zvezdice-20');
    if (unlockedUnits(prog, levels).length === UNIT_IDS.length && prog.seenE.length === ENEMY_IDS.length) unlock('prirocnik');
    if (mode === 'dnevni' && res.stars === 3) unlock('dnevni-3');

    hub.reportGame({ won: mode === 'prezivetje' ? waves >= 10 : won, players: 1, score: mode === 'prezivetje' ? waves : res.score, daily: mode === 'dnevni' });
    if (won && mode !== 'uganka') hub.reportEvent('alu-obramba:win', 1);
    if (mode === 'mini') hub.reportEvent('alu-obramba:mini', 1);
    if (mode === 'prezivetje') hub.reportEvent('alu-obramba:surv', waves);
    if (res.stars) hub.reportEvent('alu-obramba:stars', res.stars);
    if (s.nKills) hub.reportEvent('alu-obramba:kills', 1, { times: Math.min(100, s.nKills) });
    if (st.wi) hub.reportEvent('alu-obramba:waves', 1, { times: Math.min(100, st.wi) });
    if (mode === 'dnevni') hub.reportEvent('alu-obramba:daily-stars', res.stars);
  }

  let next = null;                                        // () => začni naslednjega
  const at = levels.findIndex(L => L.id === (r.level.src || r.level.id)), after = levels[at + 1];
  if (won && after && mode === 'kampanja') next = () => startLevel(after, { mode: 'kampanja' });
  if (won && after && mode === 'nadure') next = () => startLevel(overtimeLevel(after), { mode: 'nadure', ctx: { i: at + 1 } });
  if (won && mode === 'uganka') { const { kind, i, n } = r.ctx; if (n) next = () => startPuzzle(kind, -1); else if (i < 8) next = () => startPuzzle(kind, i + 1); else next = () => startPuzzle(kind, -1); }
  if (units.length) audio.unlockUnit();
  if (mode === 'kampanja' && fresh && at === levels.length - 1) { await showStory(); if (r !== run) return; }
  const me = { ...(hub.profile || { nickname: 'Jaz', avatar: { emoji: '🏭', color: '#9fb4c7' } }), id: hub.userId, scoreText: mode === 'peskovnik' ? (won ? 'Zmaga' : 'Poraz') : mode === 'prezivetje' ? `${waves} valov` : num(res.score) + ' točk', xp };
  const p = ui.results([me], {
    title: mode === 'prezivetje' ? 'Konec izmene' : won ? (mode === 'dnevni' ? 'Dnevni izziv uspel!' : mode === 'uganka' ? 'Uganka rešena!' : mode === 'poskus' ? 'Nivo je ubranjen!' : 'Izmena uspela!') : st.L.reverse ? 'Linija je zdržala' : 'Proizvodnja stoji',
    again: next ? 'Naslednji ▶\uFE0E' : 'Ponovi', exit: { karta: 'Zemljevid', urednik: 'Urejevalnik', nivoji: 'Nivoji' }[menuOf(r.mode)] || 'Meni',
    extraHtml: resultHtml(res, { mode, goal: goalText(st.L.goal), gain, units, letter, best, record, first, waves, reverse: !!st.L.reverse, puzzle: !!st.crates, reason: st.over.reason, kills: s.nKills, note }),
  });
  fillResult();
  const v = await p;
  if (r !== run) return;
  $('#prize').classList.add('mg-hidden');
  if (v === 'again') { if (next) next(); else if (r.mode === 'prezivetje') survival(r.ctx.world); else startLevel(r.level, { mode: r.mode, cards: won ? null : r.cards, ctx: { ...r.ctx, again: true } }); }
  else if (v !== 'hub') showMenu(menuOf(r.mode));
}

/* ===================================================================== */
/*  Več igralcev (mp.js, session.js)                                     */
/* ===================================================================== */

/** Začni igro v živo (soba ali versus proti botu). */
function startNet({ session, me, colors, tv, kind, side, title, names, solo = false }) {
  stopLoop();
  session.speed = () => debugSpeed || 1;                  // ?debug=1: hitrost iz plošče (samo host, gostje nadoknadijo)
  if (DEBUG) setupDebug();
  const st = session.st;
  const r = run = { st, level: st.L, mode: 'mp', seed: '', ctx: {}, rest: false, cmds: [], acc: 0, started: true, paused: false, ended: false, ap: null, cheat: false, hints: [], hint: null,
    net: session, me, side, kind, tv, solo, names, view: viewFor(st, Math.max(0, me)) };
  $('#menu').classList.add('mg-hidden'); $('#play').classList.remove('mg-hidden');
  document.body.style.overflow = 'hidden';
  $('#over').classList.add('mg-hidden'); $('#prize').classList.add('mg-hidden'); $('#cv').classList.remove('ao-lost');
  set.speed = 1; $('#btnSpeed').textContent = '×1';
  preload(st.L.world);
  input.reset(); renderer.load(); renderer.skin = prog.skin; renderer.gear = gearOf(hub.profile?.equipped);
  renderer.mp = { gear: (names || []).map((p, i) => (i === me ? renderer.gear : gearOf(p?.equipped))), me, colors: colors || COLORS, cursors: session.cursors, shared: !!st.mp?.shared, focus: false };
  $('#cards').className = 'ao-cards ao-cards--' + prog.card;
  $('#play').classList.toggle('ao-play--spec', me < 0);
  $('#play').classList.toggle('ao-play--tv', !!tv);
  netBar(r);
  audio.hall(st.L.world);
  hud.start(r.view, title);
  layout(); startLoop(); banner(st.vs ? (me < 0 ? 'Branilec proti koroziji' : side === 'b' ? 'Brani halo! Razbij tri rjaste sode.' : 'Pošlji rjavce do vrat v treh vrstah!') : 'Skupna izmena se začne!', 3000, 'mala'); tip('');
  lastT = performance.now();
  audio.fast = false; audio.music(true);
}
function netOff() {
  renderer.mp = null;
  $('#mpBar')?.classList.add('mg-hidden');
  $('#play').classList.remove('ao-play--spec', 'ao-play--tv');
}
let netStepFrom = -1, frameAt = 0;
/** Skrit zavihek: rAF stoji, igra z drugimi mora teči naprej (host je ura za vse). Brskalnik časovnik duši na ~1/s, zato do 300 korakov naenkrat. */
setInterval(() => {
  const r = run;
  if (!r?.net || performance.now() - frameAt < 400) return;
  const now = performance.now(), dt = Math.min(10, (now - (r.bgAt || now)) / 1000), evs = [];
  r.bgAt = now;
  r.net.tick(dt, evs, 300);
  if (r.net.st) r.st = r.net.st;
  if (r.st?.over && !r.ended) ending(r);
}, 250);
function netTick(r, dt) {
  const s = r.net, evs = [];
  if (s.ready) {
    renderer.before(s.st);
    s.tick(dt, evs);
    if (r.st !== s.st) { r.st = s.st; input.reset(); hud.start(viewFor(r.st, Math.max(0, r.me)), $('#progName').textContent); layout(); }
  } else s.tick(dt, evs);
  const st = r.st;
  r.view = viewFor(st, Math.max(0, r.me));
  if (evs.some(e => e.t === 'krog')) { hud.start(r.view, `Co-op Preživetje · ${st.round * B.surv.chunk} valov`); layout(); banner(`${st.round * B.surv.chunk} valov preživetih!`, 2500, 'zmaga'); }
  if (st.phase === 'premor' && netStepFrom !== st.round) { netStepFrom = st.round; banner(`Premor: ${B.coop.rest} s do naslednjih valov`, B.coop.rest * 1000, 'mala'); }
  if (evs.length) react(r, evs);
  renderer.mp.shared = !!st.mp?.shared;
  renderer.frame(r.view, s.paused ? 0 : dt, 1, { sel: input.sel?.u, send: r.side === 'k' && !!input.sel, remove: input.remove, repair: input.repair, hover: input.hover, ghost: input.ghost });
  hud.update(r.view);
  s.cursor(input.hover, input.sel?.u);
  const w = $('#mpWait'), txt = s.paused ? `⏸ Pavza (ostane ${3 - s.pauses})` : s.waiting || '';
  if (w.textContent !== txt) { w.textContent = txt; w.classList.toggle('mg-hidden', !txt); }
  if (st.over && !r.ended) ending(r);
}
/** Vrstica z emoti, darilom, pavzo in pogledom. */
function netBar(r) {
  const bar = $('#mpBar');
  const coop = r.kind === 'coop' && r.me >= 0 && !r.net.st.mp?.shared && r.net.st.mp?.n > 1;
  bar.innerHTML = `${r.solo ? '' : EMOTES.map(e => `<button type="button" data-emo="${e}" aria-label="Emot ${e}">${e}</button>`).join('')}
    ${coop ? `<button type="button" data-gift title="Podari ${B.gift} ingotov" aria-label="Podari ingote">🎁</button>` : ''}
    ${r.me >= 0 && !r.tv ? '<button type="button" data-focus title="Moje vrste / cela hala" aria-label="Preklopi pogled">👁</button>' : ''}`;
  bar.classList.toggle('mg-hidden', !bar.innerHTML.trim());
  bar.querySelectorAll('[data-emo]').forEach(b => { b.onclick = () => r.net.emote(b.dataset.emo); });
  bar.querySelector('[data-focus]')?.addEventListener('click', () => { renderer.mp.focus = !renderer.mp.focus; renderer.invalidate(); });
  bar.querySelector('[data-gift]')?.addEventListener('click', () => gift(r));
}
async function gift(r) {
  const others = r.names.map((p, i) => ({ p, i })).filter(x => x.i !== r.me);
  const v = others.length === 1 ? others[0].i : await ui.modal({ title: `Podari ${B.gift} ingotov`, html: '<p class="mg-muted" style="margin:0">Komu?</p>', actions: others.map(x => ({ label: x.p.nickname, value: x.i })) });
  if (v == null || run !== r) return;
  r.net.cmd({ t: 'podari', to: v });
}
/** Emot nad halo: ime in znak, 3 s. */
function emote(from, e, seat) {
  const box = $('#mpEmo'), p = run?.names?.[seat] || { nickname: '' };
  const d = document.createElement('div');
  d.className = 'ao-emo'; d.style.setProperty('--c', COLORS[seat] || '#fff');
  d.innerHTML = `<span>${e}</span><b>${ui.esc(p.nickname || '')}</b>`;
  box.append(d);
  setTimeout(() => d.remove(), 3000);
  while (box.children.length > 5) box.firstChild.remove();
}
function netPause(on) { if (run?.net) { run.paused = false; if (on) audio.music(false); else audio.music(true); } }
/** Meni med igro z drugimi: pavza (prošnja), izhod. */
async function netMenu(r) {
  const s = r.net;
  if (r.solo) {
    s.paused = true; audio.music(false);
    const v = await ui.modal({ title: 'Pavza', html: '<p class="mg-muted" style="margin:0">Bot čaka.</p>', actions: [{ label: 'Predaj in izhod', value: 'menu' }, { label: 'Nadaljuj', value: 'go', kind: 'primary' }] });
    if (run !== r) return;
    if (v === 'menu') { showMenu('skupaj'); return; }
    s.paused = false; audio.music(true); return;
  }
  const left = 3 - s.pauses;
  const v = await ui.modal({
    title: 'Igra z drugimi', html: `<p class="mg-muted" style="margin:0">${s.paused ? 'Igra je v pavzi.' : `Pavzo potrdi host. Ostane jih še ${left}.`}${s.ping ? ` Zamik: ${s.ping} ms.` : ''}</p>`,
    actions: [{ label: 'Zapusti igro', value: 'leave' }, ...(s.paused ? [{ label: 'Nadaljuj', value: 'resume', kind: 'primary' }] : left > 0 && r.me >= 0 ? [{ label: s.isHost ? 'Pavza' : 'Prosi za pavzo', value: 'pause', kind: 'primary' }] : []), { label: 'Zapri', value: null }],
  });
  if (run !== r) return;
  if (v === 'leave') { if (await ui.confirm('Res zapustiš igro? Tvoje vrste prevzame bot.', { danger: true })) { await mpLeave(); showMenu('skupaj'); } }
  else if (v === 'pause') s.requestPause(true);
  else if (v === 'resume') s.requestPause(false);
}

/* ===================================================================== */
/*  Debug                                                                */
/* ===================================================================== */

/** Polna mreža strojev in 40 rjavcev (merjenje FPS); vsi skoraj neuničljivi. */
function stress() {
  const st = run.st; run.cheat = true;
  const ids = ['celica', 'stiskalnica', 'dvojna', 'ventilator', 'robot', 'magnet', 'skarje', 'trak', 'paleta'];
  for (const r of st.L.rows) for (let c = 0; c < B.cols; c++) {
    if (needsBase(st, r, c, ids[c])) { const b = st.L.roof ? 'nosilec' : 'splav'; if (canPlaceAt(st, r, c, b)) addUnit(st, b, r, c); }
    if (canPlaceAt(st, r, c, ids[c])) addUnit(st, ids[c], r, c).hp = 1e7;
  }
  const ks = ENEMY_IDS.filter(k => k !== 'kopac' && k !== 'kolos' && k !== 'valjar');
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
  for (let i = 0; i < n && !r.st.over && r.st.phase !== 'premor'; i++) { const cmds = ap ? ap(r.st) : []; if (r.rec) r.rec.play(r.st, cmds); else step(r.st, cmds); }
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
/** Nivo po id-ju (debug, demo). → [nivo, možnosti] */
function byId(id) {
  if (id === 'dnevni') return [dailyLevel(hub.dailySeed()), { mode: 'dnevni' }];
  if (/^n\d/.test(id)) { const i = levels.findIndex(L => 'n' + L.id === id); if (i >= 0) return [overtimeLevel(levels[i]), { mode: 'nadure', ctx: { i } }]; }
  if (id.startsWith('mini-') && MINI_IDS.includes(id.slice(5))) return [miniLevel(id.slice(5)), { mode: 'mini', ctx: { id: id.slice(5) } }];
  const z = puzzleLevel(id);
  if (z) { const kind = id.startsWith('obrat') ? 'obrat' : 'zaboji'; return [z, { mode: 'uganka', ctx: { kind, i: puzzleSet(kind).indexOf(z) } }]; }
  const w = SURV_WORLDS.find(k => id === 'prezivetje-' + TERRAINS[k].id);
  if (w) return [survivalLevel(w, 0, 'debug'), { mode: 'prezivetje', ctx: { world: w, seed: 'debug' } }];
  return [levels.find(L => L.id === id) || levels[0], { mode: 'kampanja' }];
}
if (DEBUG) window.aluDebug = { get net() { return run?.net; }, advance, byId, open: id => startLevel(...byId(id)), showStory, showMenu, on, pump, bench, stress, startLevel, community, levels, hashState, normalizeLevel, UNITS, ENEMIES, get run() { return run; }, get prog() { return prog; }, set prog(p) { save(sanitize(p)); }, renderer, input, audio };

/* ===================================================================== */

const want = qs.get('nivo');
const inMp = initMp({
  startNet, showMenu, toMenu, levels, coopLevels, prog: () => prog, save, unlocked: () => unlockedUnits(prog, levels), slots: () => slotsOf(prog), unlock, netPause, emote,
  loadSet: k => S.load(k, null), saveSet: (k, v) => S.save(k, v),
});
if (inMp) { /* soba iz ?room= */ }
else if ((DEMO || DEBUG) && want && !/^L[zj]|^[0-9a-f]{8}-/.test(want)) startLevel(...byId(want));
else if (want && await community.openLink(want)) { /* nivo igralca iz povezave */ }
else if (DEMO) startLevel(levels[6], { mode: 'kampanja' });
else showMenu(qs.get('seed') ? 'prosta' : qs.get('skupaj') ? 'skupaj' : 'home');
