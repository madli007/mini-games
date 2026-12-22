/* Optikova hiša (prototip) — game.js: poveže pravila, sobo, leče in vmesnik. Rešitev pozna samo rules/; tukaj se predvajajo dogodki. */
import { PAUSE_MS, applyAction, inventory, makeRoom, stage } from './rules/room.js';
import { STEPS, clockText, hintsFor } from './rules/puzzles.js';
import { LENS, MODES, createLenses } from './view/lenses.js';
import { createCamera } from './view/camera.js';
import { buildScene } from './view/scene.js';
import { createInput } from './view/closeup.js';
import { createNotes } from './view/notes.js';
import * as sound from './view/sound.js';

const $ = id => document.getElementById(id), q = new URLSearchParams(location.search);
const seed = q.get('seed') || 'optik-1', cv = $('cv'), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const session = { get: k => { try { return sessionStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { sessionStorage.setItem(k, v); } catch { /* ni nujno */ } } };
sound.setMuted(session.get('optik:tiho') === '1');

let state = makeRoom(seed), dirty = true, busy = false, leaving = false, ring = -1;
const S = buildScene(state.data), C = createCamera(), L = createLenses(cv, S.scene, C.cam, S.onMode);
C.calm = L.calm = calm;
const stats = { t0: performance.now(), at: {}, lenses: 0, hints: 0, traceSeen: 0 };
const notes = createNotes($('notes'), (n, open) => { $('nNotes').textContent = n; $('bNotes').setAttribute('aria-pressed', open); refit(); });

/* ---------- majhne animacije ---------- */
const anims = new Set();
function anim(ms, f, done) { anims.add({ t: performance.now(), ms: calm ? 1 : ms, f, done }); }
const wait = ms => new Promise(r => setTimeout(r, ms));
const io = k => (k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2);
const wheel = state.drawer.wheels.map(v => ({ v, to: v, drag: 0 }));
const clock = { v: state.clock.time, to: state.clock.time };

function sync() {                                     // vidnost predmetov po stanju
  S.crankItem.visible = state.crank === 'predal'; S.crankIn.visible = state.crank === 'ura';
  S.keyItem.visible = state.key === 'sef'; S.keyIn.visible = state.key === 'vrata';
  S.trace.visible = state.door.unlocked;
  S.lamps.forEach((l, i) => { l.on.visible = i < state.safe.input.length; l.off.visible = !l.on.visible; });
  dirty = true;
}
sync();
wheel.forEach((w, i) => S.wheelTo(i, w.v)); S.setClock(clock.v);

/* ---------- vmesnik ---------- */
let sayT = 0;
function say(text, ms = 3200) { $('say').textContent = text; $('say').classList.add('on'); clearTimeout(sayT); sayT = setTimeout(() => $('say').classList.remove('on'), ms); }
const esc = s => String(s).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
const ITEMS = { rocica: '🔧 Ročica', kljuc: '🗝️ Ključ' };
$('lenses').innerHTML = MODES.slice(1).map((m, i) => `<button class="lens" data-m="${m}" aria-pressed="false" title="Tipka ${i + 1}" style="--c:${LENS[m].color}"><svg viewBox="0 0 24 24" aria-hidden="true">${LENS[m].icon}</svg>${LENS[m].name}</button>`).join('');

function acts() {
  const id = C.focus?.id, now = performance.now(), b = (t, text, main = true, off = false) => `<button data-act="${t}" class="${main ? 'main' : ''}" ${off ? 'disabled' : ''}>${text}</button>`;
  const left = p => Math.ceil((state.until[p] - now) / 1000), hold = (p, t, text) => (left(p) > 0 ? b(t, `Premor ${left(p)} s`, true, true) : b(t, text));
  let h = '';
  if (id === 'predal') h = !state.drawer.open ? hold('predal', 'pull', 'Potegni predal') : state.crank === 'predal' ? b('takeCrank', 'Vzemi ročico') : '';
  if (id === 'ura') h = state.clock.open ? '<span class="note">Ura teče.</span>' : state.crank === 'ura'
    ? `${b('min-', '−5', false)}<span class="read">${clockText(state.clock.time)}</span>${b('min+', '+5', false)}${hold('ura', 'start', 'Poženi uro')}` : state.crank === 'inv' ? b('insertCrank', 'Vstavi ročico') : '';
  if (id === 'sef') h = !state.clock.open ? '<span class="note">Plošča se ne premakne.</span>' : state.safe.open ? (state.key === 'sef' ? b('takeKey', 'Vzemi ključ') : '') : left('sef') > 0 ? `<span class="note">Premor ${left('sef')} s</span>` : '';
  if (id === 'vrata') h = state.door.open || leaving ? '' : state.door.unlocked ? b('door', 'Pritisni kljuko') : state.key === 'inv' ? b('door', 'Odkleni') : '<span class="note">Zaklenjeno.</span>';
  if (id === 'vitrina') h = '<span class="note">Stari okvirji, naprodaj že leta.</span>';
  if ($('acts').innerHTML !== h) $('acts').innerHTML = h;
  if (Object.values(state.until).some(u => u > now)) { clearTimeout(acts.t); acts.t = setTimeout(acts, 250); }
}
function hud() {
  acts();
  $('bBack').hidden = !C.focus;
  $('inv').innerHTML = inventory(state).map(i => `<span>${ITEMS[i]}</span>`).join('');
}

/* ---------- leče ---------- */
let idleT = setTimeout(() => { if (!stats.lenses) { say('Spodaj so štiri stekla. Poglej skozi katero.', 6000); $('lenses').classList.add('call'); } }, 20000);
function setLens(m, auto = false) {
  if (leaving && !auto) return;
  const next = L.mode === m ? 'oko' : m, now = performance.now();
  if (next === L.mode) return;
  sound.unlock();
  if (!auto) { stats.lenses++; clearTimeout(idleT); $('lenses').classList.remove('call'); navigator.vibrate?.(8); }
  dim();
  L.set(next, now); sound.lensSound(next);
  document.querySelectorAll('.lens').forEach(b => b.setAttribute('aria-pressed', b.dataset.m === next));
  dirty = true;
}

/* ---------- pogledi ---------- */
const spot = id => S.spots.find(s => s.id === id);
const dim = () => S.spots.forEach(s => { s.sparkle.visible = false; });
async function enter(id) {
  if (busy || C.focus?.id === id) return;
  dim();
  sound.unlock();
  C.go(id === 'predal' && state.drawer.open ? S.drawerOpen : spot(id).view, performance.now());
  ring = -1; S.ringAt(null); hud(); refit();
  if ((id === 'ura' && state.crank === 'inv') || (id === 'vrata' && state.key === 'inv')) {          // predmet se uporabi sam
    await wait(calm ? 50 : 700);
    if (C.focus?.id === id && !busy) act(id === 'ura' ? { t: 'insertCrank' } : { t: 'door' });
  }
}
function back() { if (!C.focus || busy) return; C.go(null, performance.now()); ring = -1; S.ringAt(null); hud(); refit(); }

/* ---------- dejanja in dogodki ---------- */
function act(a) {
  if (busy) return;
  sound.unlock();
  if (a.t === 'min-' || a.t === 'min+') a = { t: 'setTime', time: state.clock.time + (a.t === 'min+' ? 1 : -1) };
  if (a.t === 'touchClock') { if (state.crank === 'inv') a = { t: 'insertCrank' }; else if (state.crank === 'predal') a = { t: 'start' }; else return; }
  if (a.t === 'door') { if (!state.door.unlocked) a = { t: 'unlock' }; else return void leave(); }
  const r = applyAction(state, { ...a, at: performance.now() });
  state = r.state;
  sync();
  for (const e of r.events) EV[e.t]?.(e, a);
  hud();
}
const MISSING = { rocica: 'Kazalca se ne premakneta. Pod številčnico je prazna luknja za ročico.', kljuc: 'Zaklenjeno. Ključavnica čaka na ključ.' };
const EV = {
  wheel({ i }, a) { wheel[i].to += a.d; sound.play('wheel', { gain: 0.8, rate: 0.9 + i * 0.06 }); },
  time() { const d = (((state.clock.time - clock.to) % STEPS) + STEPS * 1.5) % STEPS - STEPS / 2; clock.to += d; sound.play('tick', { rate: 0.9 }); },
  missing({ item }) { say(MISSING[item]); sound.play('wrong'); },
  take({ item }) { sound.play('take'); say(item === 'rocica' ? 'Ročica za navijanje.' : 'Ključ izhodnih vrat.'); },
  use({ item }) {
    sound.play('metal', { gain: 0.7, rate: item === 'rocica' ? 1.3 : 1.7 });
    if (item === 'rocica') { S.crankIn.scale.setScalar(0.01); anim(350, k => S.crankIn.scale.setScalar(0.8 * (0.01 + 0.99 * io(k)))); } else {
      S.keyIn.rotation.y = 0; anim(500, k => { S.keyIn.rotation.y = io(k) * 1.5; });
      setTimeout(() => { sound.play('step', { gain: 0.45, rate: 0.8 }); setTimeout(() => sound.play('step', { gain: 0.28, rate: 0.75 }), 480); }, 900);
    }
  },
  key({ k }) { sound.play('key', { gain: 0.8 }); const g = S.keys[k]; anim(160, t => { g.position.z = 0.03 - 0.014 * Math.sin(t * Math.PI); }); },
  bell() { sound.play('bell'); shake(S.safeDoor, 0.004); say('Zvonec. Vnos je izbrisan.', 1800); },
  wrong({ id, n }) {
    sound.play('wrong');
    if (id === 'predal') { anim(260, k => { S.drawer.position.z = 0.3 + 0.012 * Math.sin(k * Math.PI * 3) * (1 - k); }); if (n < 3) say('Predal se ne da.', 1500); }
    if (id === 'ura') { ticks(3); if (n < 3) say('Ura nekajkrat tiktakne in obstane.', 1900); }
    if (id === 'sef') { shake(S.safeDoor, 0.006); if (n < 3) say('Napačna šifra.', 1500); }
  },
  pause() { say(`Trije napačni poskusi. Premor ${PAUSE_MS / 1000} sekund.`, 2600); },
  paused() { sound.play('tick'); },
  solved({ id }) { stats.at[id] = performance.now(); SOLVED[id](); },
};
function shake(o, d) { const x = o.position.x; anim(280, k => { o.position.x = x + d * Math.sin(k * 28) * (1 - k); }, () => { o.position.x = x; }); }
function ticks(n) { for (let i = 0; i < n; i++) setTimeout(() => sound.play('tick', { rate: i % 2 ? 0.85 : 1 }), i * 260); anim(n * 260, k => spin(0.012 * (1 - k))); }
const spin = d => S.gears.forEach(g => { g.rotation.z += d * g.userData.rate * 0.1; });
let running = false;

const SOLVED = {
  predal() { sound.play('wood'); sound.play('slide'); setTimeout(() => sound.play('good'), 350); anim(750, k => { S.drawer.position.z = 0.3 + 0.36 * io(k); }, S.shadows); if (C.focus?.id === 'predal') C.go(S.drawerOpen, performance.now(), 800); },
  async ura() {
    busy = true; running = true; spot('sef').name = 'Sef'; ticks(6); sound.play('good');
    await wait(calm ? 200 : 900);
    C.go(spot('sef').view, performance.now(), 700); hud(); dirty = true;
    await wait(calm ? 50 : 650);
    sound.play('slide'); sound.play('wood', { gain: 0.6 });
    anim(1000, k => { S.panel.position.y = -0.93 * io(k); }, () => { S.shadows(); busy = false; hud(); });
  },
  sef() { sound.play('metal'); setTimeout(() => sound.play('good'), 300); anim(900, k => { S.safeDoor.rotation.y = -1.95 * io(k); }, S.shadows); },
};

/** Kljuka: preden se vrata odprejo, jo igralec vidi skozi toploto (če je še ni). */
async function leave() {
  busy = leaving = true; hud();
  if (stats.traceSeen < 500) { if (L.mode !== 'toplota') setLens('toplota', true); await wait(2300); }
  stats.end = performance.now();
  state = applyAction(state, { t: 'openDoor' }).state;
  sound.play('metal', { rate: 0.8, gain: 0.5 });
  anim(220, k => { S.lever.rotation.z = 0.5 * io(k); });
  await wait(calm ? 50 : 260);
  if (L.mode !== 'oko') setLens(L.mode, true);
  sound.play('wood', { rate: 0.7 }); anim(1300, k => { S.door.rotation.y = -1.25 * io(k); }, S.shadows);
  await wait(calm ? 300 : 1500);
  sound.play('end'); finish();
}

/* ---------- okna ---------- */
function modal(html) { $('modal').innerHTML = `<div class="card" role="dialog" aria-modal="true">${html}</div>`; $('modal').hidden = false; $('modal').querySelector('button')?.focus({ preventScroll: true }); }
const closeModal = () => { $('modal').hidden = true; };
function hintSheet() {
  const id = stage(state), n = state.hints[id], all = hintsFor(id, state.data, state);
  modal(`<h2>Namig</h2>${n ? `<ol>${all.slice(0, n).map(t => `<li>${esc(t)}</li>`).join('')}</ol>` : '<p>Namigi so trije: kam poglej, kako je povezano in rešitev.</p>'}
    <div class="row"><button data-m="close">Zapri</button>${n < 3 ? `<button class="main" data-m="hint">${n === 2 ? 'Pokaži rešitev' : `Pokaži ${n + 1}. namig`}</button>` : ''}</div>`);
}
const mmss = ms => `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}`;
function finish() {
  const a = stats.at, end = stats.end;
  modal(`<h2>Vrata so odprta</h2><dl><dt>Čas</dt><dd>${mmss(end - stats.t0)}</dd>
    <dt class="sub">predal</dt><dd>${mmss(a.predal - stats.t0)}</dd><dt class="sub">ura</dt><dd>${mmss(a.ura - a.predal)}</dd><dt class="sub">sef</dt><dd>${mmss(a.sef - a.ura)}</dd><dt class="sub">vrata</dt><dd>${mmss(end - a.sef)}</dd>
    <dt>Namigi</dt><dd>${stats.hints}</dd><dt>Menjave leč</dt><dd>${stats.lenses}</dd></dl>
    <div class="row"><button class="main" data-m="new">Ista soba, druge šifre</button><button data-m="again">Še enkrat</button></div>`);
}
$('modal').addEventListener('click', e => {
  const m = e.target.closest('button')?.dataset.m;
  if (m === 'hint') { act({ t: 'hint' }); stats.hints++; hintSheet(); }
  if (m === 'close' || (e.target === $('modal') && stage(state) !== 'konec')) closeModal();
  if (m === 'again') location.reload();
  if (m === 'new') { q.set('seed', Math.floor(Math.random() * 1e6)); location.search = q; }
});

/* ---------- gumbi in tipke ---------- */
const free = () => ({ top: C.focus && !$('notes').hidden && innerWidth < 760 ? $('notes').getBoundingClientRect().bottom + 4 : $('top').offsetHeight + 4, bottom: $('bottom').offsetHeight + 4 });
function pin() {
  if (busy) return;
  if (notes.full) { say('Beležka je polna. Izbriši katero od slik.'); return; }
  C.update(performance.now(), true); L.frame(performance.now() + 1e4, true);                 // čista slika brez stekla na poti
  const f = free();
  let x = 0, y = f.top, w = cv.clientWidth, h = cv.clientHeight - f.top - f.bottom;
  if (C.focus) {                                                       // samo predmet, ne cel zaslon
    const k = Math.min((w * 0.97) / C.focus.w, h / C.focus.h), a = Math.min(w, C.focus.w * k * 1.05), b = Math.min(h, C.focus.h * k * 1.05);
    x = (w - a) / 2; y += (h - b) / 2; w = a; h = b;
  }
  notes.pin(cv, { x, y, w, h }, L.mode, C.focus ? spot(C.focus.id).name : 'Soba');
  sound.unlock(); sound.play('pin'); say('Pripeto v beležko.', 1200); dirty = true;
}
$('lenses').addEventListener('click', e => { const b = e.target.closest('.lens'); if (b) setLens(b.dataset.m); });
$('acts').addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (b) act({ t: b.dataset.act }); });
$('bBack').onclick = back; $('bPin').onclick = pin; $('bNotes').onclick = () => notes.toggle(); $('bHint').onclick = () => { if (!busy && stage(state) !== 'konec') hintSheet(); };
const speaker = () => { $('bSound').textContent = sound.isMuted() ? '🔇' : '🔊'; $('bSound').setAttribute('aria-label', sound.isMuted() ? 'Vklopi zvok' : 'Izklopi zvok'); };
$('bSound').onclick = () => { sound.setMuted(!sound.isMuted()); session.set('optik:tiho', sound.isMuted() ? '1' : '0'); speaker(); sound.unlock(); };
speaker();
S.spots.forEach(s => { const b = document.createElement('button'); b.textContent = s.name; b.onclick = () => { enter(s.id); b.blur(); }; $('spots').append(b); });

addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (!$('modal').hidden) { if (e.key === 'Escape' && stage(state) !== 'konec') closeModal(); return; }
  const k = e.key, id = C.focus?.id, onButton = document.activeElement?.tagName === 'BUTTON';
  if (/^[1-4]$/.test(k)) setLens(MODES[+k]);
  else if (k === 'Escape') { if (notes.open) notes.toggle(false); else back(); } else if (k === 'p' || k === 'P') pin();
  else if (k === 'b' || k === 'B') notes.toggle(); else if (k === 'n' || k === 'N') $('bHint').click();
  else if (k.startsWith('Arrow')) {
    e.preventDefault();
    const dx = (k === 'ArrowRight') - (k === 'ArrowLeft'), dy = (k === 'ArrowDown') - (k === 'ArrowUp');
    if (!id) { C.drag(-dx * 14, dy * 12); C.orbit.vaz = 0; } else if (id === 'predal' && !state.drawer.open) {
      if (ring < 0) ring = 0; else ring = (ring + dx + 4) % 4;
      if (dy) act({ t: 'wheel', i: ring, d: dy });
      S.ringAt('predal', ring);
    } else if (id === 'ura') { if (dx || dy) act({ t: dx > 0 || dy < 0 ? 'min+' : 'min-' }); } else if (id === 'sef' && state.clock.open && !state.safe.open) {
      ring = ring < 0 ? 4 : ((Math.floor(ring / 3) + dy + 3) % 3) * 3 + ((ring % 3) + dx + 3) % 3; S.ringAt('sef', ring);
    }
    dirty = true;
  } else if ((k === 'Enter' || k === ' ') && !onButton) {
    e.preventDefault();
    if (id === 'sef' && ring >= 0 && !state.safe.open) act({ t: 'key', k: ring }); else $('acts').querySelector('.main:not(:disabled)')?.click();
  }
});

/* ---------- zanka ---------- */
const input = createInput(cv, C, S, { act, enter, busy: () => busy, state: () => state, wheelDrag(i, v) { wheel[i].drag = v; dirty = true; } });
function resize() { const f = free(); L.resize(innerWidth, innerHeight); C.resize(innerWidth, innerHeight, f.top, f.bottom); dirty = true; }
/** Odprta beležka na telefonu zavzame vrh zaslona, zato se pogled od blizu umakne podnjo. */
function refit() { const f = free(); C.resize(innerWidth, innerHeight, f.top, f.bottom, true); dirty = true; }
addEventListener('resize', resize);
resize(); hud();
S.onMode('oko'); L.warm(); S.shadows();

const meter = q.has('fps') ? { n: 0, t: performance.now(), el: document.body.appendChild(Object.assign(document.createElement('p'), { style: 'position:fixed;left:8px;top:56px;margin:0;font:700 14px monospace;color:#0f0;background:#000' })) } : null;
let seen = 0;
function loop(now) {
  requestAnimationFrame(loop);
  const dt = Math.min(50, now - (loop.last || now)); loop.last = now;
  for (const a of anims) { const k = Math.min(1, Math.max(0, (performance.now() - a.t) / a.ms)); a.f(k); dirty = true; if (k >= 1) { anims.delete(a); a.done?.(); } }
  wheel.forEach((w, i) => { const g = w.to + w.drag, d = g - w.v; if (d) { w.v = Math.abs(d) < 0.004 || calm ? g : w.v + d * Math.min(1, dt * 0.022); S.wheelTo(i, w.v); dirty = true; } });
  { const d = clock.to - clock.v; if (d) { clock.v = Math.abs(d) < 0.02 || calm ? clock.to : clock.v + d * Math.min(1, dt * 0.025); S.setClock(clock.v); dirty = true; } }
  if (running && C.focus?.id === 'ura' && L.mode === 'rentgen' && !calm) { spin(0.004 * dt); dirty = true; }
  if (C.update(now, input.held)) { dirty = true; S.cutWalls(C.cam.position); }
  if (L.mode === 'toplota' && state.door.unlocked && C.focus?.id === 'vrata' && !C.flying) stats.traceSeen += now - (seen || now);
  seen = now;
  if (L.frame(now, dirty || !!meter)) dirty = false;
  if (meter) { meter.n++; if (now - meter.t > 1000) { meter.el.textContent = `${Math.round(meter.n * 1000 / (now - meter.t))} sl/s · ${L.renderer.info.render.calls}`; meter.n = 0; meter.t = now; } }
}
requestAnimationFrame(loop);
$('load').classList.add('off');

/* ob vstopu se predmeti enkrat narahlo zasvetijo */
S.spots.forEach((s, i) => setTimeout(() => {
  if (L.mode !== 'oko' || C.focus || calm) return;
  s.sparkle.visible = true; anim(1700, k => { s.sparkle.material.opacity = 0.42 * Math.sin(k * Math.PI) ** 2; }, () => { s.sparkle.visible = false; });
}, 900 + i * 260));
