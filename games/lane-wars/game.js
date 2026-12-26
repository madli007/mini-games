// LANE WARS — game.js: vstop (hub, meni, izbira težavnosti in osebnosti), zanka s pavzo in ×1/×2, kratki zvoki, konec igre.
// Naslov: ?ai=napadalec|zbiralec|stolpar&tezavnost=lahko|srednje|tezko začne takoj · ?debug=1 orodja za preizkušanje. V hub še ne oddaja (faza 04).
import { hub, ui } from '../../shared/hub.js';
import * as S from '../../shared/storage.js';
import { UNITS, TOWERS, SPECIALS, ERAS, G, TPS } from './balance.js';
import { createState, step, hashState } from './sim.js';
import { check } from './commands.js';
import { createAi, PERSONAS, LEVELS } from './ai.js';
import { createView } from './render.js';
import { createBar, clock } from './ui-bar.js';
import { sign } from './sprites.js';

const $ = (id) => document.getElementById(id), Q = new URLSearchParams(location.search), DEBUG = Q.get('debug') === '1';
const CATCH_UP = 10000;                              // po skritem zavihku nadoknadi največ toliko ms, nato počaka na igralca
const pickOf = (o, k, d) => (Object.hasOwn(o, k) ? k : d);
const saved = S.load('lane-wars:nastavitve', {}) || {};
const set = { level: pickOf(LEVELS, saved.level, 'lahko'), persona: pickOf(PERSONAS, saved.persona, 'zbiralec'), muted: !!saved.muted, speed: saved.speed === 2 ? 2 : 1 };
const store = () => S.save('lane-wars:nastavitve', { ...set, speed: Math.min(2, set.speed) });
const view = createView($('cv'));
let st = null, ai = null, pending = [], paused = true, acc = 0, lastT = 0, causes = {}, sent = {};

// ---------- zvok (začasen, pravi pride v fazi 03) ----------
let ac = null, lastHit = 0;
function tone(f0, f1, dur, vol, kind = 'square') {
  if (set.muted || !ac) return;
  const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain();
  o.type = kind; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(ac.destination); o.start(t); o.stop(t + dur);
}
const wake = () => { try { ac ||= new AudioContext(); if (ac.state === 'suspended') ac.resume(); } catch { /* brez zvoka */ } };
addEventListener('pointerdown', wake); addEventListener('keydown', wake);

// ---------- ukazi in gumbi ----------
let msgT = 0;
function say(s, stay = false) { $('msg').textContent = s; $('msg').classList.add('on'); clearTimeout(msgT); if (!stay) msgT = setTimeout(() => $('msg').classList.remove('on'), 1300); }
function order(c) {
  if (!st || st.over || paused) return;
  c.side = 0;
  const why = check(st, c);
  if (why) say(why); else pending.push(c);
}
const playing = () => st && !st.over && !$('over').classList.contains('on');
function pause(on = !paused, text = 'Pavza') {
  if (!playing()) return;
  paused = on; $('pause').textContent = on ? '▶' : '⏸';
  if (on) say(text, true); else $('msg').classList.remove('on');
}
const bar = createBar({ order, keys: playing, pause: () => pause() });
const labels = () => { $('speed').textContent = '×' + set.speed; $('sound').textContent = set.muted ? '🔇' : '🔊'; };
$('pause').onclick = () => pause();
$('speed').onclick = () => { set.speed = set.speed === 1 ? 2 : set.speed === 2 && DEBUG ? 4 : 1; labels(); store(); };
$('sound').onclick = () => { set.muted = !set.muted; labels(); store(); };
labels();

// ---------- dogodki ----------
const nameOf = (k) => (UNITS[k] || TOWERS[k] || SPECIALS[k]).name;
function count(evs) {
  for (const e of evs) {
    if (e.e === 'spawn' && e.side === 0) sent[e.u] = (sent[e.u] || 0) + 1;
    if (e.e === 'death' && e.side === 0) causes[e.by] = (causes[e.by] || 0) + 1;
  }
}
function react(evs) {
  for (const e of evs) {
    if (e.e === 'hit' && performance.now() - lastHit > 70) { lastHit = performance.now(); if (e.strong || e.charge) tone(260, 90, 0.09, 0.05); else tone(170, 80, 0.06, 0.025); }
    if (e.e === 'evolve') { tone(260, 780, 0.5, 0.09, 'triangle'); say((e.side ? 'Nasprotnikova nova doba: ' : 'Nova doba: ') + ERAS[e.era].name.toLowerCase()); }
    if (e.e === 'special') { tone(120, 45, 0.6, 0.1, 'sawtooth'); say((e.side ? 'Nasprotnik: ' : '') + SPECIALS[e.k].name + '!'); }
    if (e.e === 'death') {
      const why = e.charge ? 'zalet' : e.strong ? '×1,5' : '', d = document.createElement('div'); d.className = e.side ? 'theirs' : 'mine';
      d.innerHTML = `${e.side ? 'njegov' : 'tvoj'} ${nameOf(e.u).toLowerCase()} ✖ ${nameOf(e.by).toLowerCase()} ${why ? `<b>${why}</b>` : ''}`;
      $('feed').append(d); while ($('feed').children.length > 4) $('feed').firstChild.remove();
    }
  }
}

// ---------- zanka ----------
function frame(now) {
  requestAnimationFrame(frame);
  if (!st) return;
  const gone = now - lastT, dt = Math.min(CATCH_UP, gone); lastT = now;
  if (!paused && !st.over) {
    acc += dt * set.speed;
    let left = Math.floor(acc * TPS / 1000);
    acc -= left * 1000 / TPS;
    while (left-- > 0 && !st.over) {
      view.before(st);
      const cmds = pending.concat(ai.think(st)); pending = [];
      const evs = step(st, cmds);
      count(evs);
      if (left < 5) { view.events(evs, now); react(evs); }                      // nadoknada zadnje korake pokaže, prejšnjih ne
    }
    bar.update(st);
    if (st.over) finish(); else if (gone > CATCH_UP) pause(true, 'Igra te je počakala. Nadaljuj z ▶');
    if (DEBUG) debugInfo();
  }
  view.draw(st, st.over ? 1 : Math.min(1, acc * TPS / 1000), now);
}

// ---------- zasloni ----------
const screen = (on) => { $('over').classList.toggle('on', !!on); document.body.classList.toggle('lw-menu', on === 'menu'); };
function start() {
  store();
  const seed = 1 + Math.floor(Math.random() * 1e6);
  st = createState({ seed }); ai = createAi(1, set.persona, set.level, seed);
  pending = []; acc = 0; causes = {}; sent = {}; paused = false; $('feed').textContent = ''; $('pause').textContent = '⏸'; $('msg').classList.remove('on');
  $('foeName').textContent = `${PERSONAS[set.persona].name} · ${LEVELS[set.level].name.toLowerCase()}`;
  view.reset(); bar.reset(); screen(false); bar.update(st);
}
const list = (o) => Object.entries(o).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${nameOf(k).toLowerCase()} ${n}`).join(', ') || '—';
const opts = (o, kind) => `<div class="opts">${Object.entries(o).map(([k, a]) => `<button data-${kind}="${k}" aria-pressed="${set[kind] === k}">${a.name}</button>`).join('')}</div><p class="hint">${o[set[kind]].desc}</p>`;
function menu() {
  $('card').innerHTML = `<h1>Lane wars skozi dobe</h1>
    <p>Podri nasprotnikovo bazo. Enote korakajo in se bijejo same, spredaj vedno prva v koloni. Ti izbiraš enote, stolpe na bazi, trenutek za posebni napad in kdaj varčevati 🪙.</p>
    <p>${sign('pehota')} pehota premaga ${sign('oklep')} oklep, ta ${sign('strelec')} strelca, strelec pa pehoto. Izkušnje ✨ odprejo <b>novo dobo</b>, pet jih je.</p>
    <h2>Težavnost</h2>${opts(LEVELS, 'level')}<h2>Nasprotnik</h2>${opts(PERSONAS, 'persona')}<button class="go" data-go="1">Začni</button>
    <p class="hint">Po stezi se premikaš z vlečenjem, dvojni dotik spet sledi boju. Tipke: 1–4 enote, Q W E stolpi, R nova doba, preslednica posebni napad, P pavza.</p>`;
  screen('menu');
}
function finish() {
  const a = st.sides[0].stats, b = st.sides[1].stats, w = st.winner, eras = (s) => s.evolveAt.map(clock).join(', ') || '—';
  const row = (n, x, y) => `<tr><td>${n}</td><td>${x}</td><td>${y}</td></tr>`;
  tone(w === 0 ? 330 : 220, w === 0 ? 880 : 70, 0.8, 0.1, 'triangle');
  $('card').innerHTML = `<h1>${w === 0 ? 'Zmaga!' : w === 1 ? 'Poraz' : 'Neodločeno'}</h1><p>${st.reason === 'cas' ? 'Čas je potekel, odloča delež baze' : 'Baza je padla'} · ${clock(st.t)} · ${$('foeName').textContent}</p>
    <table><tr><th></th><th>Ti</th><th>On</th></tr>${row('Doba', st.sides[0].era + 1, st.sides[1].era + 1)}${row('Uničene enote', a.kills, b.kills)}${row('Škoda bazi', a.baseDmg, b.baseDmg)}${row('Porabljeno zlato', a.spent, b.spent)}${row('Nove dobe ob', eras(a), eras(b))}${row('Posebni napadi', a.specials, b.specials)}</table>
    <p><b>Poslal si:</b> ${list(sent)}</p><p><b>Tvoje enote so padle zaradi:</b> ${list(causes)}</p>
    <button class="go" data-go="1">Še enkrat</button><button data-menu="1">Drug nasprotnik</button>`;
  screen(true);
}
$('card').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return; b.blur();
  if (b.dataset.go) start(); else if (b.dataset.menu) menu();
  else for (const k of ['level', 'persona']) if (b.dataset[k]) { set[k] = b.dataset[k]; const y = $('card').scrollTop; menu(); $('card').scrollTop = y; }
});

// ---------- ?debug=1 ----------
let info = null;
function debugInfo() {
  info.textContent = `t ${st.t} · seme ${st.seed} · hash ${hashState(st)}\n` + st.sides.map((s, i) => `${i ? 'on' : 'ti'}: doba ${s.era + 1}, 🪙 ${Math.floor(s.gold / G)}, ✨ ${Math.floor(s.xp / G)}, enot ${s.units.length}, vrsta ${s.queue.length}, stolpi ${s.towers.map((w) => w?.k || '–').join(' ')}`).join('\n');
}
if (DEBUG) {
  const add = (name, f) => { const b = document.createElement('button'); b.textContent = name; b.onclick = () => { if (st && !st.over) f(); b.blur(); }; $('debug').append(b); };
  const evolve = (side) => { const s = st.sides[side], next = ERAS[s.era].next; if (next) { s.xp = Math.max(s.xp, next * G); pending.push({ t: 'evolve', side }); } };
  add('×4', () => { set.speed = 4; labels(); }); add('+1000 🪙', () => { st.sides[0].gold += 1000 * G; }); add('Doba', () => evolve(0)); add('Njegova doba', () => evolve(1)); add('Napad', () => { st.sides[0].specialAt = -1e6; });
  add('Stanje', () => console.log(JSON.stringify(st)));
  info = document.createElement('pre'); $('debug').append(info); $('debug').classList.add('on');
  window.LW = { get st() { return st; }, order };
}

// ---------- vstop ----------
const direct = Object.hasOwn(PERSONAS, Q.get('ai') || '');
if (direct) { set.persona = Q.get('ai'); set.level = pickOf(LEVELS, Q.get('tezavnost'), set.level); }
start();
if (!direct) { paused = true; menu(); }
requestAnimationFrame((t) => { lastT = t; frame(t); });
await hub.init({ gameId: 'lane-wars', requireProfile: false });
ui.header({ title: 'Lane wars', parent: document.body });
