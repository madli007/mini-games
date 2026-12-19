/* Nočna straža (prototip) — vnos, potek bitke in povezava pravil s prikazom.
   ?seed=…  ponovi bitko, ?postavitev=A|B|C  izbere postavitev. */
import * as storage from '../../shared/storage.js';
import { DIRS, foes, heroes, unitAt, unitById } from './rules/board.js';
import { MOVE, PLAYS, SWAPS, applyAction, createBattle, forecast, moveActions, preview } from './rules/battle.js';
import { CARDS, HEROES, cardActions, cardBlock } from './rules/cards.js';
import { FOES, trace } from './rules/enemies.js';
import { loadArt } from './view/art.js';
import { Board } from './view/board.js';
import { Fx } from './view/fx.js';
import { cardInfo, renderHand } from './view/hand.js';
import * as sound from './view/sound.js';

const $ = id => document.getElementById(id);
const KEY = 'nocna-straza-proto:bitka';
const ARROW = ['↑', '→', '↓', '←'];
const query = new URLSearchParams(location.search);

const board = new Board($('cv'), await loadArt());
const fx = new Fx(() => board.draw());
board.fx = fx;

let s, seed, layout, past = [], busy = false, number = Number(storage.load(KEY, 0)) || 0;
/* izbira: card → (first) → target → act; hero = premik; focus = razlaga sovražnika */
let sel = {};

const nameOf = u => (u.side === 'hero' ? HEROES[u.kind].short : FOES[u.kind].name);

/* -------------------------------------------------------------- bitka */
function start(newSeed, newLayout = query.get('postavitev')) {
  seed = newSeed ?? String(1 + Math.floor(Math.random() * 999999));
  layout = newLayout?.toUpperCase();
  number++;
  storage.save(KEY, number);
  s = createBattle({ seed, layout });
  past = []; sel = {};
  fx.vis.clear(); fx.parts = []; fx.sync(s);
  board.state = s;
  $('modal').hidden = true;
  refresh();
  banner(`Bitka št. ${number}`, 'you');
}

async function act(a) {
  if (busy) return;
  const { state, events } = applyAction(s, a);
  if (a.t === 'card' || a.t === 'move') past.push(s); else past = [];
  busy = true; sel = {}; fx.fast = 1;
  if (a.t === 'card') sound.play('card');
  refresh();
  if (a.t === 'card') $('hand').querySelector(`[data-card=${a.card}]`)?.classList.add('on');
  await fx.play(events);
  s = state; board.state = s; busy = false; fx.fast = 1;
  fx.sync(s);
  refresh();
  if (s.phase !== 'player') finish();
}

function undo() {
  if (busy || !past.length) return;
  s = past.pop(); sel = {}; board.state = s;
  fx.sync(s); sound.play('click'); refresh();
}

/* ------------------------------------------------------------- izbira */
const uniq = list => [...new Map(list.map(a => [`${a.x},${a.y}`, { x: a.x, y: a.y }])).values()];

function pickCard(id) {
  if (busy) return;
  sound.unlock();
  sel = sel.card === id ? {} : { card: id };
  sound.play(sel.card && cardBlock(s, id) ? 'error' : 'card');
  if (sel.card && !cardBlock(s, id)) {
    sel.options = cardActions(s, id);
    if (sel.options.length === 1) setAct(sel.options[0]);   // ena sama možnost: takoj predogled
  }
  refresh();
}

/** Pokaži predogled izbranega dejanja. */
function setAct(a) {
  sel.target = a.x2 == null ? { x: a.x, y: a.y } : sel.target;
  sel.act = a; sel.pv = preview(s, a);
}

/** Možnosti za trenutno tarčo. */
function forTarget(t) {
  const swap = CARDS[sel.card].kind === 'swap';
  return sel.options.filter(a => (a.x === t.x && a.y === t.y) || (swap && a.x2 === t.x && a.y2 === t.y));
}
/** Kam je zdaj mogoče pritisniti kot na tarčo. */
function targets() {
  if (!sel.options) return [];
  if (CARDS[sel.card].kind !== 'swap') return uniq(sel.options);
  const all = sel.options.flatMap(a => [{ x: a.x, y: a.y }, { x: a.x2, y: a.y2 }]);
  return uniq(all);
}

function pickTarget(t) {
  sound.play('click');
  if (CARDS[sel.card].kind === 'swap') {
    const f = sel.first;
    if (f && !(f.x === t.x && f.y === t.y)) {
      const a = sel.options.find(o => (o.x === f.x && o.y === f.y && o.x2 === t.x && o.y2 === t.y) || (o.x === t.x && o.y === t.y && o.x2 === f.x && o.y2 === f.y));
      if (a) { sel.target = t; setAct(a); return; }
    }
    sel.first = sel.target = t; sel.act = sel.pv = null;
    return;
  }
  const opts = forTarget(t);
  sel.target = t; sel.act = sel.pv = null;
  if (opts.length === 1) setAct(opts[0]);
}

function cancel() { sel = {}; refresh(); }

/* --------------------------------------------------------------- dotik */
const local = e => { const r = $('cv').getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
/** Najbližja od podanih točk (figure merimo na sredini telesa, prazna polja na sredini polja). */
function nearest(p, list, where, limit) {
  let best = null, bd = limit;
  for (const t of list) { const c = where(t), d = Math.hypot((p.x - c.x) / board.p.cw, (p.y - c.y) / board.p.ch); if (d < bd) { bd = d; best = t; } }
  return best;
}
/** Tarča pod prstom: najprej polje pod prstom, nato najbližja figura, da sosednja figura ne prestreže dotika. */
function hitTarget(p, list, limit = 0.8) {
  const tile = board.p.tile(p.x, p.y), { body, point } = board.p;
  const near = nearest(p, list, t => { const a = body(t.x, t.y), b = point(t.x, t.y); return { x: a.x, y: (a.y + b.y) / 2 }; }, limit);
  return near || list.find(t => tile && t.x === tile.x && t.y === tile.y) || null;
}

let drag = null;
$('cv').addEventListener('pointerdown', e => {
  sound.unlock();
  if (busy) { fx.fast = 3.2; return; }
  const p = local(e);
  try { $('cv').setPointerCapture(e.pointerId); } catch { /* posneman dogodek */ }
  drag = { p, moved: false, target: sel.options && !arrowAt(p) ? hitTarget(p, targets()) : null };
});
$('cv').addEventListener('pointermove', e => {
  if (!drag?.target || busy || CARDS[sel.card]?.kind === 'swap') return;
  const p = local(e), dx = p.x - drag.p.x, dy = p.y - drag.p.y;
  if (Math.hypot(dx, dy) < board.p.cw * 0.38) return;
  drag.moved = true;
  const dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : dy > 0 ? 2 : 0;
  const opts = forTarget(drag.target), a = opts.find(o => o.dir === dir);
  if (a && a !== sel.act) { setAct(a); sound.play('click'); refresh(); }
  else if (!a && sel.target !== drag.target) { sel.target = drag.target; if (!sel.act) refresh(); }
});
$('cv').addEventListener('pointerup', e => { const d = drag; drag = null; if (d && !busy && !d.moved) tap(local(e)); });
$('cv').addEventListener('pointercancel', () => { drag = null; });

const arrowAt = p => { let b = null, bd = 1.35; for (const a of board.ui.arrows || []) { const d = Math.hypot(p.x - a.x, p.y - a.y) / a.r; if (d < bd) { bd = d; b = a; } } return b; };

function tap(p) {
  if (s.phase !== 'player') return;
  if (sel.options) {
    const arrow = arrowAt(p);
    if (arrow) {
      const a = forTarget(sel.target).find(o => o.dir === arrow.d);
      if (a && sel.act === a) return void act(a);
      if (a) { setAct(a); sound.play('click'); }
      return refresh();
    }
    const t = hitTarget(p, targets());
    if (t) {
      const again = sel.act && sel.target && t.x === sel.target.x && t.y === sel.target.y;
      if (again && forTarget(t).length === 1) return void act(sel.act);
      pickTarget(t);
      return refresh();
    }
    const miss = hitTarget(p, [...s.units.filter(v => !v.down), ...s.objs.filter(o => o.type === 'barrel')], 0.7);
    if (miss) {   // zgrešena tarča: karta ostane izbrana, povemo zakaj
      sel.act = sel.pv = sel.target = sel.first = null;
      sel.note = `${miss.type ? 'Sod' : nameOf(miss)}: s to karto ga ne dosežeš.`.replace(/^(Mora|Vila)(.*)ga ne/, '$1$2je ne');
      sound.play('error');
      refresh();
      sel.note = null;
      return;
    }
    return cancel();
  }
  if (sel.hero) {
    const to = board.p.tile(p.x, p.y), a = to && moveActions(s, unitById(s, sel.hero)).find(m => m.x === to.x && m.y === to.y);
    if (a) { sound.play('click'); return void act(a); }
  }
  const u = hitTarget(p, s.units.filter(v => !v.down), 0.8), was = sel;
  sel = {};
  if (u && u.id !== (was.hero || was.focus)) { if (u.side === 'hero') sel.hero = u.id; else sel.focus = u.id; sound.play('click'); }
  refresh();
}

addEventListener('keydown', e => {
  if (!$('modal').hidden) return;
  if (e.key === 'Escape') cancel();
  else if (e.key === 'Enter' && sel.act && e.target.tagName !== 'BUTTON') act(sel.act);
  else if (/^[1-5]$/.test(e.key) && s.hand[e.key - 1]) pickCard(s.hand[e.key - 1]);
  else if (e.key.startsWith('Arrow') && sel.target && sel.options) {
    const a = forTarget(sel.target).find(o => o.dir === ['ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowLeft'].indexOf(e.key));
    if (a) { if (a === sel.act) act(a); else { setAct(a); refresh(); } }
  }
});

/* ------------------------------------------------------------- besedila */
const losses = (a, b) => heroes(a).map(h => ({ h, n: h.hp - unitById(b, h.id).hp })).filter(q => q.n > 0);

function foeText(u) {
  const k = FOES[u.kind], i = u.intent;
  let t = `<b>${k.name}</b> ♥${u.hp}/${u.max}${k.heavy ? ' · <em>težek</em>: poriv −1' : ''}. `;
  if (u.dizzy) return `${t}Omotičen: to potezo ne napade.`;
  if (!i) return `${t}Zdaj ne napada, najprej se približa.`;
  const tr = trace(s, u, i.dir), hit = tr.hit;
  t += `Napad ${ARROW[i.dir]}: ${k.text}, ${k.dmg} škode. `;
  if (hit?.side) t += `<span class="${hit.side === 'hero' ? 'bad' : 'good'}">Zadene: ${nameOf(hit)}.</span>`;
  else if (hit?.type === 'barrel') t += 'Sproži sod.';
  else if (hit?.type === 'logs') t += 'Zadene hlode.';
  else if (hit?.type === 'well') t += '<span class="good">Padel bo v vodnjak.</span>';
  else t += k.attack === 'charge' && tr.end !== 'free' ? '<span class="good">Trčil bo v oviro.</span>' : '<span class="good">Ne zadene nikogar.</span>';
  return t;
}

/** Izid predogleda: sovražniki, svoji in kdo bo stal na udaru. */
function previewText(pv) {
  const sum = new Map(), dead = new Set(), sunk = new Set(pv.events.filter(e => e.t === 'well').map(e => e.id));
  for (const e of pv.events) { if (e.t === 'dmg') sum.set(e.id, (sum.get(e.id) || 0) + e.n); if (e.t === 'die') dead.add(e.id); }
  const foe = [], own = [];
  for (const id of new Set([...sum.keys(), ...dead])) {
    const u = unitById(s, id), str = `${nameOf(u)} ${sum.has(id) ? `−${sum.get(id)}` : ''}${sunk.has(id) ? ' v vodnjak ' : ''}${dead.has(id) ? '💀' : ''}`;
    (u.side === 'hero' ? own : foe).push(str);
  }
  let t = foe.length ? `<b>${foe.join(', ')}</b>` : '';
  if (own.length) t += `${t ? ' · ' : ''}<span class="bad">⚠ ${own.join(', ')}</span>`;
  if (pv.state.phase === 'won') return `${t} <span class="good">Zmaga!</span>`;
  const next = losses(pv.state, forecast(pv.state).state);
  t += `${t ? '<br>' : ''}${next.length ? `<span class="bad">Nato na udaru: ${next.map(q => `${nameOf(q.h)} −${q.n}`).join(', ')}</span>` : '<span class="good">Nato ni nihče na udaru.</span>'}`;
  return t;
}

function message() {
  if (s.phase !== 'player') return s.phase === 'won' ? '<span class="good">Vas je varna.</span>' : '<span class="bad">Straža je padla.</span>';
  if (sel.act) return previewText(sel.pv);
  if (sel.card) {
    const why = cardBlock(s, sel.card), k = CARDS[sel.card];
    const hint = sel.note ? `<span class="bad">${sel.note}</span>` : why ? `<span class="bad">${why}</span>` : k.kind === 'swap' ? (sel.first ? 'Izberi še drugega.' : 'Izberi prvega.') : sel.target ? 'Izberi smer.' : 'Izberi tarčo.';
    return `${cardInfo(sel.card)} <em>${hint}</em>`;
  }
  if (sel.hero) { const u = unitById(s, sel.hero); return `<b>${HEROES[u.kind].name}</b> ♥${u.hp}/${u.max}. ${s.moves ? `Premakni ga do ${MOVE} polja (zeleno).`.replace('Premakni ga', u.kind === 'vila' ? 'Premakni jo' : 'Premakni ga') : 'Premik je to potezo že porabljen.'}`; }
  if (sel.focus) return foeText(unitById(s, sel.focus));
  const next = losses(s, forecast(s).state);
  return `${next.length ? `<span class="bad">Če zdaj končaš: ${next.map(q => `${nameOf(q.h)} −${q.n}${q.n >= q.h.hp ? '💀' : ''}`).join(', ')}</span>` : '<span class="good">Trenutno ni nihče na udaru.</span>'}<br><span class="dim">${s.plays ? 'Izberi karto ali pritisni na junaka ali bitje.' : s.moves ? 'Ostane ti še premik junaka.' : 'Končaj potezo.'}</span>`;
}

/* --------------------------------------------------------------- izris */
function refresh() {
  const ready = s.phase === 'player' && !busy;
  document.body.classList.toggle('busy', busy);
  $('turn').textContent = `Poteza ${s.turn}`;
  $('star').textContent = `★ ${s.star}`;
  $('left').textContent = `💀 ${foes(s).length + s.late.length}`;
  const n = (v, max, label) => `<span class="${v ? '' : 'zero'}">${label} <b>${v}/${max}</b></span>`;
  $('res').innerHTML = `${n(s.plays, PLAYS, 'Karte')}${n(s.swaps, SWAPS, 'Menjave')}${n(s.moves, 1, 'Premik')}`;
  $('bUndo').disabled = !ready || !past.length;
  $('bEnd').disabled = !ready;
  $('bEnd').classList.toggle('ready', ready && !s.plays);
  renderHand($('hand'), s, sel.card, pickCard);
  if (ready) $('msg').innerHTML = message();
  const acts = [];
  const btn = (label, fn, cls = '') => { const b = document.createElement('button'); b.textContent = label; b.className = cls; b.onclick = fn; acts.push(b); };
  if (ready && sel.act) { btn('Izvedi', () => act(sel.act), 'go'); btn('✕', cancel); }
  else if (ready && sel.card && s.swaps) btn(`↻ Menjaj (${s.swaps})`, () => { sound.play('card'); act({ t: 'swap', card: sel.card }); });
  $('acts').replaceChildren(...acts);

  const dirs = sel.target && sel.options ? [...new Set(forTarget(sel.target).map(a => a.dir).filter(d => d != null))] : [];
  board.ui = {
    busy, pv: sel.pv, target: sel.target, hero: sel.hero, focus: sel.focus, dir: sel.act?.dir,
    targets: sel.pv ? [] : targets(),
    cells: sel.hero ? moveActions(s, unitById(s, sel.hero)) : [],
    arrows: dirs.length ? board.arrowSpots(sel.target, dirs) : null,
  };
}

function banner(text, cls) {
  const b = $('banner');
  b.textContent = text; b.className = '';
  void b.offsetWidth;
  b.className = `on ${cls}`;
}
fx.onBanner = banner;
fx.onStar = e => { const el = $('star'); el.textContent = `★ ${e.star}`; el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); };

function modal(html, wire) { $('modal').innerHTML = `<div class="box">${html}</div>`; $('modal').hidden = false; wire($('modal')); $('modal').querySelector('.big').focus(); }

function help(first) {
  modal(`<h1>Nočna straža</h1><p class="sub">Prototip ene bitke. Premagaj vseh 11 bitij.</p>
    <ol><li><b>Karta → tarča → smer.</b> Predogled pokaže natančen izid, »Izvedi« ga potrdi.</li>
    <li><b>Porivaj</b> v skale, rob, sode, hlode, vodnjak in drug v drugega. Takšna zmaga da še ★.</li>
    <li><b>Rdeče oznake</b> so napovedani napadi. Smer se ne spremeni, tudi če bitje porineš.</li>
    <li>Na potezo imaš <b>3 karte, 2 menjavi in 1 premik</b>. Močne karte stanejo ★.</li></ol>
    <button class="big">${first ? 'Začni bitko' : 'Nazaj v bitko'}</button>${first ? '' : `<p class="sub" style="margin:12px 0 0">Bitka št. ${number} · seme ${seed} · postavitev ${s.layout}</p>`}`,
  m => { m.querySelector('.big').onclick = () => { sound.unlock(); if (first) start(query.get('seed') ?? undefined); else m.hidden = true; }; });
}

function finish() {
  const won = s.phase === 'won', t = s.stats;
  sound.play(won ? 'win' : 'lose');
  setTimeout(() => modal(`<h1>${won ? 'Vas je varna!' : 'Straža je padla'}</h1><p class="sub">Bitka št. ${number} · seme ${seed} · postavitev ${s.layout}</p>
    <dl><dt>Potez</dt><dd>${s.turn}</dd><dt>Premagani z okoljem</dt><dd>${t.env}</dd><dt>Premagani z udarci</dt><dd>${t.hit}</dd>
    ${t.own ? `<dt>Premagali so se med sabo</dt><dd>${t.own}</dd>` : ''}<dt>Najdaljši domino</dt><dd>${t.domino ? `${t.domino + 1} v vrsti` : '–'}</dd><dt>Največja škoda z enim porivanjem</dt><dd>${t.best}</dd></dl>
    <button class="big">Še ena bitka</button><button class="small">Ista bitka</button>`,
  m => { m.querySelector('.big').onclick = () => start(); m.querySelector('.small').onclick = () => start(seed, s.layout); }), won ? 250 : 500);
}

/* ---------------------------------------------------------------- gumbi */
$('bUndo').onclick = undo;
$('bEnd').onclick = () => { sound.unlock(); act({ t: 'end' }); };
$('bHelp').onclick = () => { if (!busy) help(false); };
$('bSound').onclick = () => { sound.setMuted(!sound.isMuted()); $('bSound').textContent = sound.isMuted() ? '🔇' : '🔊'; };
const viewLabel = () => { $('bView').innerHTML = `<span>Pogled: </span>${board.mode === 'slant' ? 'poševno' : 'od zgoraj'}`; };
$('bView').onclick = () => { board.mode = board.mode === 'slant' ? 'top' : 'slant'; viewLabel(); board.resize(); if (!busy) refresh(); };
viewLabel();
board.resize();
new ResizeObserver(() => { board.resize(); if (s && !busy) refresh(); }).observe($('field'));

/* za preizkus v konzoli */
globalThis.nocna = { get state() { return s; }, get busy() { return busy; }, act, board, fx, start };

if (number === 0) { s = createBattle({ seed: query.get('seed') ?? 1, layout: query.get('postavitev')?.toUpperCase() }); board.state = s; fx.sync(s); refresh(); help(true); } else start(query.get('seed') ?? undefined);
