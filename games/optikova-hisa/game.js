/* OPTIKOVA HIŠA — game.js: zagon, začetni zaslon, odpiranje in nadaljevanje sob, shranjevanje.
   ?soba=preizkus|vzorec  preizkusna soba naravnost · ?seme=…  drugo seme · ?meri=1  sličice na sekundo in pomnilnik */
import { hub, ui } from '../../shared/hub.js';
import * as storage from '../../shared/storage.js';
import { hintCount, makeState, restoreState, starsFor } from './engine/room.js';
import { ROOMS, nextRoom, unlocked } from './rooms/index.js';
import { EMPTY, checkProgress, checkRun, progressKey, roomKey, startCloud, withResult } from './cloud.js';
import { createHud } from './ui/hud.js';
import { drawMenu, finishModal } from './ui/menu.js';
import { loadNotes, saveNotes } from './ui/notes.js';
import { createPlayer } from './view/play.js';
import * as sound from './view/sound.js';

const $ = id => document.getElementById(id), q = new URLSearchParams(location.search), SET = 'optikova-hisa:nastavitve';
const test = ROOMS[q.get('soba')]?.test ? q.get('soba') : null, reduced = matchMedia('(prefers-reduced-motion: reduce)');
const settings = { muted: false, calm: reduced.matches, ...storage.load(SET, {}) };
let player = null, cloud = null, rev = 0, gone = false, pins = 0, saveT = 0;

/* ---------- shranjevanje ---------- */
const uid = () => hub.userId || 'jaz';
const progress = () => checkProgress(storage.load(progressKey(uid()), null)) || EMPTY;
const saved = () => checkRun(storage.load(roomKey(uid()), null)) || null;
/** Soba v teku, ki jo ta različica igre zna nadaljevati; sicer null (pokvarjen zapis ali druga različica → soba se začne znova). */
function running() {
  const run = saved(), room = run && !run.gone && ROOMS[run.room], state = room && restoreState(room, run.state);
  return state && !state.done ? { ...run, state } : null;
}
const gameId = state => `${state.room}:${state.seed}`;
function write() {
  clearTimeout(saveT); saveT = 0;
  if (gone || !player?.room) return;
  storage.save(roomKey(uid()), { rev: ++rev, room: player.room.id, state: player.state, ms: player.elapsed(), pins });
}
const save = now => { if (now) write(); else if (!saveT) saveT = setTimeout(write, 500); };
const leaving = () => { if (!$('play').hidden && !gone) { write(); cloud?.flush(); } };
document.addEventListener('visibilitychange', () => { if (document.hidden) leaving(); });
addEventListener('pagehide', leaving);

/* ---------- zasloni ---------- */
function show(play) {
  $('menu').hidden = play; $('play').hidden = !play;
  document.body.classList.toggle('oh-play', play);
  if (!play) scrollTo(0, 0);
}
function menu() {
  if (!$('play').hidden && player?.room) { player.stop(); clearTimeout(saveT); saveT = 0; }
  gone = true; show(false);
  drawMenu($('menu'), { progress: progress(), run: running(), test, settings });
}
$('menu').addEventListener('click', async e => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.do === 'resume') return void resume();
  const id = b.dataset.room, run = running();
  if (!id || !unlocked(id, progress().rooms)) return;
  if (run?.room === id) {
    const a = await ui.modal({ title: ROOMS[id].name, html: '<p>V tej sobi že imaš začeto igro.</p>', actions: [{ label: 'Začni znova', value: 'new' }, { label: 'Nadaljuj', value: 'go', kind: 'primary' }] });
    if (a === 'go') resume(); else if (a) begin(id);
  } else if (!run || await ui.confirm(`Začeta igra (${ROOMS[run.room].name}) se bo izbrisala.`, { title: 'Nova soba', yes: 'Začni' })) begin(id);
});
$('menu').addEventListener('change', e => {
  const k = e.target.dataset.set;
  if (k === 'sound') settings.muted = !e.target.checked; else if (k === 'calm') settings.calm = e.target.checked; else return;
  apply(); storage.save(SET, settings);
});
function apply() { sound.setMuted(settings.muted); if (player) { player.calm = settings.calm; player.hud.sound(settings.muted); } }

/* ---------- soba ---------- */
function ensure() {
  if (player) return;
  player = createPlayer($('cv'), createHud, {
    save, quit: () => { if (!player.state.done) { write(); cloud?.flush(); menu(); } },
    sound() { settings.muted = !settings.muted; apply(); storage.save(SET, settings); sound.unlock(); },
    notes(list) { pins = list.length; saveNotes(uid(), gameId(player.state), list); save(false); },
    /** Rešitev se zapiše takoj, še preden se predvajajo vrata. */
    solved() {
      const s = player.state, n = hintCount(s);
      clearTimeout(saveT); saveT = 0; gone = true;
      storage.save(progressKey(uid()), withResult(progress(), s.room, { stars: starsFor(n), hints: n, ms: player.elapsed() }));
      storage.save(roomKey(uid()), { rev: ++rev, gone: true });
      saveNotes(uid(), '', []);
    },
    async done() {
      const { room, state } = player, next = nextRoom(room.id), a = await finishModal(room, state, player.elapsed(), next);
      if (a === 'next') begin(next); else if (a === 'again') begin(room.id, state.seed); else if (a === 'shuffle') begin(room.id, String(Math.floor(Math.random() * 1e6))); else menu();
    },
  });
  apply();
  if (q.get('meri')) meter();
}
async function openRoom(id, state, ms) {
  $('load').hidden = false; $('load').textContent = 'Odpiram sobo …';
  try {
    const { build } = await import(`./view/rooms/${id}.js`);
    ensure(); show(true);
    await new Promise(r => setTimeout(r, 30));                       // napis se izriše, preden gradnja sobe zasede nit
    player.start(ROOMS[id], build, state, ms);
    gone = false;
    $('load').hidden = true;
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
  if ($('play').hidden) return void ($('menu').hidden || menu());
  if (!names.includes('soba') || gone || (saved()?.rev || 0) <= rev) return;
  menu(); ui.toast('Soba se je nadaljevala na drugi napravi.', { icon: '📱', duration: 5000 });
}
function meter() {
  const el = document.body.appendChild(Object.assign(document.createElement('p'), { id: 'meter' }));
  setInterval(() => { const m = player.L.renderer.info.memory; el.textContent = `${player.stats.frames} sl/s · ${m.geometries} geo · ${m.textures} tex`; player.stats.frames = 0; }, 1000);
}
window.__optik = () => player;                                       // za preizkus v konzoli

/* ---------- zagon ---------- */
apply();
await hub.init({ gameId: 'optikova-hisa' });
ui.header({ title: 'Optikova hiša' });
cloud = startCloud(hub, remote);
await cloud.ready;
rev = saved()?.rev || 0;
$('load').hidden = true;
if (test) { if (running()?.room === test && !q.get('seme')) await resume(); else await begin(test); } else menu();
