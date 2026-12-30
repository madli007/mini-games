/* OPTIKOVA HIŠA — game.js: zagon, začetni zaslon, odpiranje in nadaljevanje sob, shranjevanje, dnevna soba na podstrešju.
   ?soba=preizkus|vzorec  preizkusna soba naravnost · ?seme=…  drugo seme · ?meri=1  sličice na sekundo in pomnilnik
   ?room=KODA  skupna soba · ?zamik=120&izguba=5  umetna zakasnitev (ms) in izguba (%) v skupni sobi */
import { hub, ui } from '../../shared/hub.js';
import * as storage from '../../shared/storage.js';
import { LENSES, hintCount, makeState, restoreState, starsFor } from './engine/room.js';
import { beforeExit } from './engine/solver.js';
import { CAMPAIGN, CHAPTERS, ROOMS, chapterOf, fairSeed, isMixed, nextRoom, unlocked } from './rooms/index.js';
import { chapterPic } from './art/pictures.js';
import { createRewards } from './rewards.js';
import { NONE, attemptOf, checkDaily, finishAttempt, keepAttempt, resultOf, score, streakOf } from './daily/attempt.js';
import { roomOfDay } from './daily/index.js';
import { SHARDS, countShards, dataOf, isWhole, shardOf, startSearch } from './rooms/shards.js';
import { EMPTY, checkProgress, checkRun, dailyKey, progressKey, roomKey, startCloud, withEnd, withMixed, withResult, withShard } from './cloud.js';
import { createHud } from './ui/hud.js';
import { dailyModal, drawMenu, finishModal, hhmm, lensIntro, mmss } from './ui/menu.js';
import { loadNotes, saveNotes } from './ui/notes.js';
import { badNet } from '../vrazja-gostilna/net/clock.js';
import { createCoop } from './net/table.js';
import { lensOf } from './view/lenses.js';
import { createPlayer } from './view/play.js';
import * as sound from './view/sound.js';
import * as music from './view/music.js';
import { dayStart } from '../../shared/util.js';

const $ = id => document.getElementById(id), q = new URLSearchParams(location.search), SET = 'optikova-hisa:nastavitve';
const test = ROOMS[q.get('soba')]?.test ? q.get('soba') : null, reduced = matchMedia('(prefers-reduced-motion: reduce)');
const settings = { muted: false, calm: reduced.matches, music: true, musicTeam: false, musicVol: 0.6, ...storage.load(SET, {}) };
/** 'igra' | 'izbira' (ponovljena zadnja izbira) | 'obisk' (rešena soba z drobcem) | 'dnevna' (prvi poskus dneva) | 'vaja' (dnevna soba še enkrat).
    'izbira', 'obisk' in 'vaja' ne shranijo sobe, časa in zvezdic; 'dnevna' ima svoj slot, zato soba kampanje v teku ostane. */
let mode = 'igra', day = '';                                         // day: dan, za katerega šteje dnevna soba v teku
let player = null, cloud = null, rev = 0, dayRev = 0, gone = false, pins = 0, saveT = 0;

/* ---------- shranjevanje ---------- */
const uid = () => hub.userId || 'jaz';
const progress = () => checkProgress(storage.load(progressKey(uid()), null)) || EMPTY;
const saved = () => checkRun(storage.load(roomKey(uid()), null)) || null;
/** Soba v teku, ki jo ta različica igre zna nadaljevati; sicer null (pokvarjen zapis ali druga različica → soba se začne znova). */
function running() {
  const run = saved(), room = run && !run.gone && ROOMS[run.room], state = room && restoreState(room, run.state);
  return state && !state.done ? { ...run, state } : null;
}
/* dnevna soba */
const daily = () => checkDaily(storage.load(dailyKey(uid()), null)) || NONE;
/** Današnji poskus v teku, ki ga ta različica igre zna nadaljevati, ali null. */
function dailyRun(today) {
  const run = attemptOf(daily(), today), { room, seed } = roomOfDay(today), state = run && restoreState(room, run.state);
  return state && !state.done && state.seed === fairSeed(room, seed) ? { ms: run.ms, state } : null;
}
/* nagrade: rewards.js; status igre je iz registra (brez povezave zadnji znani) */
const LIVE = 'optikova-hisa:v-zivo';
let isLive = false;
async function readStatus() { try { isLive = (await hub.games()).some(g => g.id === 'optikova-hisa' && g.status === 'live'); storage.save(LIVE, isLive); } catch { isLive = storage.load(LIVE, false) === true; } }
const rewards = createRewards({ hub, store: storage, live: () => isLive });
/** Dan je končan (enkrat na dan): { day, room, ms (z dodatkom za namige), hints }. */
function onDaily(result) { rewards.give({ mode: 'dnevna', state: player.state, daily: result }); rewards.check(progress(), daily()); }
const yesterday = day => new Date(Date.parse(`${day}T12:00:00Z`) - 864e5).toISOString().slice(0, 10);
/** Lestvica dnevne sobe (sekunde, manj je bolje). */
function board(el, day = hub.today()) { if (el) ui.leaderboard(el, { title: '', order: 'asc', format: s => mmss(s * 1000), tabs: [{ label: day === hub.today() ? 'Danes' : 'Ta dan', seed: day }, { label: day === hub.today() ? 'Včeraj' : 'Dan prej', seed: yesterday(day) }] }); }
const gameId = state => `${state.room}:${state.seed}`;
function write() {
  clearTimeout(saveT); saveT = 0;
  if (gone || !player?.room) return;
  if (mode === 'dnevna') { const v = keepAttempt(daily(), day, player.state, player.elapsed()); if (v) { storage.save(dailyKey(uid()), v); dayRev = v.rev; } return; }
  storage.save(roomKey(uid()), { rev: ++rev, room: player.room.id, state: player.state, ms: player.elapsed(), pins });
}
const save = now => { if (now) write(); else if (!saveT) saveT = setTimeout(write, 500); };
const leaving = () => { if (!$('play').hidden && !gone) { write(); cloud?.flush(); } };
document.addEventListener('visibilitychange', () => { if (document.hidden) leaving(); });
addEventListener('pagehide', leaving);

/* ---------- zasloni ---------- */
/** 'menu' | 'lobby' | 'play' | 'load' (nalagam); zapuščena soba se ustavi. */
function show(name) {
  if (name !== 'play' && !$('play').hidden && player?.room) { player.stop(); clearTimeout(saveT); saveT = 0; }
  if (name !== 'play') gone = true;
  for (const id of ['menu', 'lobby', 'play']) $(id).hidden = id !== name;
  $('load').hidden = name !== 'load';
  document.body.classList.toggle('oh-play', name === 'play');
  if (name !== 'play') { scrollTo(0, 0); if (name !== 'load') music.play(null); }
}
function menu() {
  show('menu');
  const p = progress(), v = daily(), today = hub.today(), { room } = roomOfDay(today);
  shownDay = today;
  drawMenu($('menu'), { progress: p, run: running(), test, settings, guest: hub.guest, daily: { open: unlocked(room.id, p.rooms), name: room.name, run: dailyRun(today), result: resultOf(v, today), streak: streakOf(v, today), left: msToTomorrow(), board: isLive } });
  $('menu').querySelector('details.oh-board')?.addEventListener('toggle', e => { if (e.target.open) board(e.target.querySelector('[data-board]')); }, { once: true });
}
/** Do ljubljanske polnoči; dan ob premiku ure ni dolg 24 ur, zato začetek jutrišnjega dne poiščem od poldneva. */
function msToTomorrow(now = Date.now()) { return dayStart(new Date(dayStart(new Date(now)).getTime() + 36 * 3600e3)).getTime() - now; }
let shownDay = '';
setInterval(() => {                                                   // v meniju teče čas do nove sobe, ob polnoči se zamenja
  if ($('menu').hidden || document.hidden || document.querySelector('.mg-modal-back')) return;
  if (hub.today() !== shownDay) return void menu();
  const el = $('menu').querySelector('[data-left]'); if (el) el.textContent = hhmm(msToTomorrow());
}, 20000);
const coop = createCoop({
  show, menu, openRoom, late: finishTeam, player: () => player, done: () => progress().rooms, seenEnd: () => progress().ends.length > 0, seed: q.get('seme'), bad: badNet(q), lensNames: l => l.map(m => lensOf(m, player?.room?.era).name),
  /** Beležka skupne igre je ločena od solo sobe v teku. */
  async notes(gid, back) { pins = 0; player.hud.notes.set(back ? await loadNotes(notesKey(), gid) : []); },
});
const notesKey = () => (coop.on ? `${uid()}:skupaj` : uid());
$('menu').addEventListener('submit', e => { if (e.target.id !== 'join') return; e.preventDefault(); const code = $('code').value.trim(); if (code) coop.join(code); });
$('menu').addEventListener('click', async e => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.do === 'resume') return void resume();
  if (b.dataset.do === 'last') return void lastChoice();
  if (b.dataset.visit) return void visit(b.dataset.visit);
  if (b.dataset.do === 'daily') return void openDaily();
  if (b.dataset.do === 'create') { b.disabled = true; await coop.create(); b.disabled = false; return; }
  const id = b.dataset.room, run = running();
  if (!id || !unlocked(id, progress().rooms)) return;
  const p = progress(), solved = p.rooms[id] && p.ends.length > 0, mix = solved ? [{ label: 'Premešaj', value: 'mix' }] : [], m = p.mixed[id];
  if (run?.room === id) {
    const a = await ui.modal({ title: ROOMS[id].name, html: `<p>V tej sobi že imaš začeto igro${isMixed(run.state) ? ' s premešanimi šiframi' : ''}.</p>`, actions: [...mix, { label: 'Začni znova', value: 'new' }, { label: 'Nadaljuj', value: 'go', kind: 'primary' }] });
    if (a === 'go') resume(); else if (a === 'mix') shuffled(id); else if (a) begin(id);
  } else if (solved) {
    const a = await ui.modal({ title: ROOMS[id].name, html: `<p><b>Znova</b> ima iste šifre kot prej. <b>Premešaj</b> da sobi nove; rezultat ne spremeni zvezdic kampanje.</p>${m ? `<p>Premešana: ${m.n}-krat rešena, najboljši čas ${mmss(m.ms)}, zvezdice ${m.stars} od 3.</p>` : ''}${run ? `<p>Začeta igra (${ui.esc(ROOMS[run.room].name)}) se bo izbrisala.</p>` : ''}`, actions: [{ label: 'Prekliči', value: null }, { label: 'Znova', value: 'new' }, { label: 'Premešaj', value: 'mix', kind: 'primary' }] });
    if (a === 'mix') shuffled(id); else if (a) begin(id);
  } else if (!run || await ui.confirm(`Začeta igra (${ROOMS[run.room].name}) se bo izbrisala.`, { title: 'Nova soba', yes: 'Začni' })) begin(id);
});
$('menu').addEventListener('change', e => {
  const k = e.target.dataset.set;
  if (k === 'sound') settings.muted = !e.target.checked; else if (k === 'musicVol') settings.musicVol = e.target.value / 100; else if (['calm', 'music', 'musicTeam'].includes(k)) settings[k] = e.target.checked; else return;
  apply(); storage.save(SET, settings);
});
function apply() { sound.setMuted(settings.muted); music.set({ enabled: coop?.on ? settings.musicTeam : settings.music, vol: settings.musicVol }); if (player) { player.calm = settings.calm; player.hud.sound(settings.muted); } }

/* ---------- soba ---------- */
const keep = (p, s) => storage.save(progressKey(uid()), s.end ? withEnd(p, s.end) : p);
/** Napredek z novo rešitvijo. Zvezdice kampanje šteje samo stalno seme sobe (tudi v skupni igri in pri ?seme=). */
const result = (p, s, ms) => { const n = hintCount(s), stars = starsFor(n); return isMixed(s) ? withMixed(p, s.room, { stars, ms }) : withResult(p, s.room, { stars, hints: n, ms }); };
const TEAM = 'optikova-hisa:skupaj-koncano';
/** Skupna soba je rešena: zapis in nagrada enkrat na gid, tudi če konec pride dvakrat ali šele po osvežitvi. Solo soba v teku ostane, kot je. */
function finishTeam(s, ms, gid) {
  coop.finished(s.room);
  if (!coop.seated || storage.load(TEAM, null, 'session') === gid) return;
  storage.save(TEAM, gid, 'session');
  const { rooms } = progress();
  keep(result(progress(), s, ms), s);
  rewards.give({ mode: 'igra', state: s, rooms, players: coop.players, gid }); rewards.check(progress(), daily());
}
/** Držalo stekel iz trgovine (samo videz): barve okvirja in roba zaslona. */
function dress() { const rim = hub.gameItem('optikova-hisa', 'drzalo')?.value?.rim; ['--rim', '--rim-hi', '--rim-lo'].forEach((k, i) => (rim ? $('play').style.setProperty(k, rim[i]) : $('play').style.removeProperty(k))); }
/** Prva soba poglavja se odpre s sliko poglavja; dotik ali tipka jo preskoči. */
async function chapterCard(n) {
  const el = $('load');
  el.innerHTML = `<span>${chapterPic(n)}<small>${n}. poglavje</small><b>${CHAPTERS[n - 1]}</b></span>`; el.classList.add('chapter');
  await new Promise(r => { const end = () => { clearTimeout(t); for (const k of ['pointerdown', 'keydown']) removeEventListener(k, end, true); r(); }, t = setTimeout(end, 2600); for (const k of ['pointerdown', 'keydown']) addEventListener(k, end, true); });
}
function ensure() {
  if (player) return;
  player = createPlayer($('cv'), createHud, {
    save, quit: async () => {
      if (coop.on) {
        if (document.querySelector('.mg-modal-back') || !await ui.confirm('Ostali igrajo naprej, tvoja stekla dobijo oni. V to sobo se do konca ne moreš vrniti.', { title: 'Zapustiš igro?', yes: 'Zapusti', no: 'Ostani', danger: true }) || !coop.on) return;
        coop.leave(); menu(); return;
      }
      if (!player.state.done) { write(); cloud?.flush(); menu(); } },
    sound() { settings.muted = !settings.muted; apply(); storage.save(SET, settings); sound.unlock(); },
    notes(list) { if (mode === 'dnevna') return void saveNotes(`${uid()}:dnevna`, gameId(player.state), list); if (mode !== 'igra') return; pins = list.length; saveNotes(notesKey(), coop.on ? coop.gid : gameId(player.state), list); save(false); },
    home: menu,
    /** Drobec se zapiše takoj. */
    shard(id) { const p = withShard(progress(), id); storage.save(progressKey(uid()), p); cloud?.flush(); rewards.check(p, daily()); return { count: countShards(p.shards), all: SHARDS.length }; },
    fifth: () => isWhole(progress().shards),
    /** Rešitev se zapiše takoj, še preden se predvajajo vrata. */
    solved() {
      const s = player.state;
      clearTimeout(saveT); saveT = 0; gone = true;
      if (mode === 'vaja') return;
      if (mode === 'dnevna') {
        const v = finishAttempt(daily(), day, s, player.elapsed(), Date.now());
        if (!v) return;                                                // medtem ga je končala druga naprava
        storage.save(dailyKey(uid()), v); cloud?.flush(); onDaily({ day, room: s.room, ...score(s, player.elapsed()) });
        return;
      }
      if (mode === 'izbira') { keep(progress(), s); rewards.check(progress(), daily()); return; }          // ponovljena izbira: samo konec, zvezdice in soba v teku ostanejo
      if (coop.on) {                                                 // solo soba v teku ostane, kot je
        finishTeam(s, player.elapsed(), coop.gid);
        return;
      }
      const { rooms } = progress();
      keep(result(progress(), s, player.elapsed()), s);
      storage.save(roomKey(uid()), { rev: ++rev, gone: true });
      saveNotes(uid(), '', []);
      rewards.give({ mode, state: s, rooms, rev }); rewards.check(progress(), daily());
    },
    async done() {
      if (mode === 'dnevna' || mode === 'vaja') { const v = daily(), mine = score(player.state, player.elapsed()); await dailyModal(player.room, mine, { practice: mode === 'vaja', best: resultOf(v, day), streak: streakOf(v, day), board: isLive, async onOpen(box) { const d = day; await Promise.race([rewards.idle(), new Promise(r => setTimeout(r, 4000))]); board(box.querySelector('[data-board]'), d); } }); menu(); return; }
      if (coop.on) { const gid = coop.gid, id = player.room.id; await finishModal(player.room, player.state, player.elapsed(), null, { coop: true, mixed: isMixed(player.state), all: coop.seated ? progress().rooms : {}, shards: coop.seated ? countShards(progress().shards) : 0 }); coop.after(gid, id); return; }
      const { room, state } = player, mixed = mode === 'igra' && !room.test && isMixed(state), next = mixed ? null : nextRoom(room.id), a = await finishModal(room, state, player.elapsed(), next, { all: progress().rooms, replay: mode === 'izbira', mixed, shards: countShards(progress().shards) });
      if (a === 'last') return void lastChoice();
      if (a === 'next') begin(next); else if (a === 'again') begin(room.id, state.seed); else if (a === 'shuffle') shuffled(room.id); else menu();
    },
  });
  apply();
  if (q.get('meri')) meter();
}
/** state je stanje ali funkcija, ki ga vrne tik pred začetkom (co-op se med nalaganjem premika naprej); tour = obisk { room, shard, data, s, tint }. */
async function openRoom(id, state, ms, net = null, tour = null, as = tour ? 'obisk' : 'igra') {
  mode = as;
  const el = $('load'), chapter = as === 'igra' && !net && !ms && !progress().rooms[id] && CAMPAIGN.findIndex(r => r.id === id) % 4 === 0;
  el.hidden = false; el.classList.remove('chapter'); el.textContent = 'Odpiram sobo …';
  try {
    const loading = import(`./view/${ROOMS[id].daily ? 'daily' : 'rooms'}/${id}.js`);
    if (chapter) { loading.catch(() => {}); await chapterCard(chapterOf(id)); }
    const { build } = await loading;
    ensure(); dress(); show('play'); $('load').hidden = false;
    await new Promise(r => setTimeout(r, 30));                       // napis se izriše, preden gradnja sobe zasede nit
    if (net && !coop.on) return false;                                // igralec je medtem zapustil sobo
    player.start(tour?.room || ROOMS[id], build, typeof state === 'function' ? state() : state, ms, net, tour);
    gone = !!net || !!tour || mode === 'vaja';
    $('load').hidden = true;
    apply(); music.play(chapterOf(id) || 1, id);
    return true;
  } catch (e) {
    console.error(e); $('load').hidden = true; menu();
    ui.toast('Sobe ni bilo mogoče odpreti. Preveri povezavo in poskusi znova.', { icon: '⚠️', duration: 5000 });
    return false;
  }
}
async function begin(id, seed = q.get('seme') || ROOMS[id].seed) {
  rev = Math.max(rev, saved()?.rev || 0); pins = 0;
  if (!await openRoom(id, makeState(ROOMS[id], seed), 0)) return;
  player.hud.notes.set([]); saveNotes(uid(), gameId(player.state), []);
  write();
}
/** Ista soba z drugimi šiframi. */
const shuffled = id => begin(id, fairSeed(ROOMS[id], `m${Math.floor(Math.random() * 1e9)}`));
/** Podstrešje: nadaljuje današnji poskus ali ga začne; ko je dan končan, je soba za vajo in se nič ne zapiše. */
async function openDaily() {
  const today = hub.today(), { room, seed: base } = roomOfDay(today), v = daily(), run = dailyRun(today), practice = !!v.last[today] || v.day > today;
  if (!unlocked(room.id, progress().rooms)) return;
  if (!run && !practice && !Object.keys(v.last).length && !v.day) await lensIntro();
  const list = run ? await loadNotes(`${uid()}:dnevna`, gameId(run.state)) : [];
  if (!await openRoom(room.id, run?.state || makeState(room, fairSeed(room, base)), run?.ms || 0, null, null, practice ? 'vaja' : 'dnevna')) return;
  day = today; dayRev = v.rev; player.hud.notes.set(list);
  if (!practice) write();
}
/** Zadnja soba tik pred izbiro. Nič se ne shrani, zato zvezdice, čas in druga soba v teku ostanejo; zapiše se samo videni konec. */
async function lastChoice() {
  const id = Object.keys(progress().rooms).find(k => ROOMS[k]?.exit.choice);
  if (!id || !await openRoom(id, beforeExit(ROOMS[id], ROOMS[id].seed), 0)) return;
  gone = true; mode = 'izbira'; pins = 0;
  player.hud.notes.set([]); player.enter(isWhole(progress().shards) ? ROOMS[id].exit.needs[0] : ROOMS[id].exit.at);
}
const PAIRS = LENSES.flatMap((a, i) => LENSES.slice(i + 1).map(b => [a, b]));
/** Obisk rešene sobe z vsemi štirimi stekli in dvojnim držalom, potem ko je igralec že videl kateri od koncev. Shrani se samo drobec. */
async function visit(id) {
  const shard = shardOf(id), p = progress();
  if (!shard || !p.rooms[id] || !p.ends.length) return;
  const room = { ...ROOMS[id], lenses: [...LENSES], pairs: PAIRS };
  if (!await openRoom(id, () => beforeExit(room, room.seed), 0, null, { room, shard, data: dataOf(shard), s: startSearch(p.shards.includes(id)), tint: SHARDS.indexOf(shard) % 4 })) return;
  pins = 0; player.hud.notes.set([]);
}
async function resume() {
  const run = running();
  if (!run) return menu();
  rev = run.rev; pins = run.pins;
  const list = await loadNotes(uid(), gameId(run.state));
  if (!await openRoom(run.room, run.state, run.ms)) return;
  player.hud.notes.set(list);
  if (run.pins && !list.length) { player.hud.say('Beležka s slikami je ostala na drugi napravi.', 6000); pins = 0; }
}
/** Druga naprava je zapisala novejše stanje: v meniju osveži, v sobi pa prepusti igro njej. */
function remote(names) {
  if (coop.on || !$('lobby').hidden) return;
  if ($('play').hidden) return void ($('menu').hidden || menu());
  if (gone) return;
  if (mode === 'dnevna' ? !names.includes('dnevna') || (daily().rev <= dayRev && !resultOf(daily(), day)) : !names.includes('soba') || (saved()?.rev || 0) <= rev) return;
  gone = true; menu(); ui.toast('Soba se je nadaljevala na drugi napravi.', { icon: '📱', duration: 5000 });
}
function meter() {
  const el = document.body.appendChild(Object.assign(document.createElement('p'), { id: 'meter' }));
  setInterval(() => { const m = player.L.renderer.info.memory; el.textContent = `${player.stats.frames} sl/s · ${m.geometries} geo · ${m.textures} tex`; player.stats.frames = 0; }, 1000);
}
window.__optik = () => player;                                       // za preizkus v konzoli

/* ---------- zagon ---------- */
apply();
/* Odprto okno: ostalo ni dosegljivo s tipko Tab in bralnikom. */
new MutationObserver(() => { const on = !!document.querySelector('body > .mg-modal-back'); for (const id of ['menu', 'lobby', 'play']) $(id).inert = on; }).observe(document.body, { childList: true });
await hub.init({ gameId: 'optikova-hisa', scoreOrder: 'asc' });
ui.header({ title: 'Optikova hiša' });
cloud = startCloud(hub, remote);
await Promise.all([cloud.ready, readStatus()]);
rewards.check(progress(), daily());
rev = saved()?.rev || 0;
$('load').hidden = true;
if (hub.roomFromUrl()) await coop.join(hub.roomFromUrl());
else if (test) { if (running()?.room === test && !q.get('seme')) await resume(); else await begin(test); } else menu();
