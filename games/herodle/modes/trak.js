/* =====================================================================
   HERODLE — način Časovni trak ⏳ (prompt 68): razvrsti 5 likov od najstarejšega do najnovejšega.
   Povleci (pointer events, tudi dotik) ali gumba ▲▼. 3 poskusi; zelena mesta se zaklenejo.

   Vir resnice: dnevno ctx.daily.puzzle* (online strežnik), arhiv / vadba ctx.archive.puzzle (timeline.step).
   Stanje (g:trak:<datum>): { tries, colors, guesses (= tries), wrong, solved, lost, ids (rešitev šele po koncu),
   key, order (trenutna razvrstitev), seen (→ Herodex 👁️), startedAt, ms, reported }.
   ===================================================================== */
import * as T from '../timeline.js';
import { dayLevel } from '../logic.js';
import { token } from '../search.js';
import { powFx, reduced } from '../share.js';
import { fmtMs } from '../oddone.js';
import { esc, statusHtml, startHtml, nameBtn, onCardClick, renderEnd } from './puzzle-end.js';

const ID = T.MODE_ID;
export const id = ID, label = T.META.label, icon = T.META.icon;
export const isSolved = (st, d) => !!st.loadGame(ID, d).solved;
export const isDone = (st, d) => { const g = st.loadGame(ID, d); return !!(g.solved || g.lost); };
export const currentPool = () => ID;

let root = null, ctx = null, game = null, date = null, store = null, gen = 0, busy = false, timers = [], drag = null, note = '';
const onClick = e => onCardClick(ctx, e);
const finished = () => !!(game.solved || game.lost);
const save = () => { game.guesses = game.tries; game.wrong = game.solved ? game.tries.length - 1 : game.tries.length; store.saveGame(ID, date, game); };

function engine() {
  const a = ctx.archive;
  if (a?.puzzle) {
    const out = s => ({ tries: s.tries, colors: s.colors, solved: s.solved, lost: s.lost, ...(s.solved || s.lost ? { ids: a.puzzle.ids } : {}) });
    return {
      async today() { return { tiles: a.puzzle.tiles, key: a.puzzle.key }; },
      async state() { return out(game); },
      async check(order) {
        const r = T.step(a.puzzle, game, order);
        if (r.kind === 'finished' || r.kind === 'invalid') throw Object.assign(new Error('Neveljavna razvrstitev.'), { code: r.kind });
        return { kind: r.kind, ...out(r.state) };
      },
    };
  }
  return {
    today: () => ctx.daily.puzzleToday(ID, date),
    state: () => ctx.daily.puzzleState(ID, date),
    check: order => ctx.daily.puzzleCheck(ID, date, order),
  };
}

export function mount(el, c) {
  root = el; ctx = c; gen++;
  date = ctx.archive?.date || ctx.date;
  store = ctx.store;
  game = { ...T.freshGame(), ...store.loadGame(ID, date) };
  if (ctx.archive?.puzzle && !game.order) { game.order = ctx.archive.puzzle.tiles.slice(); game.key = ctx.archive.puzzle.key; }
  busy = false; drag = null; note = '';
  root.addEventListener('click', onClick);
  render();
  sync(gen);
}

export function unmount() {
  gen++;
  root?.removeEventListener('click', onClick);
  timers.forEach(clearTimeout); timers = [];
  if (root) root.innerHTML = '';
  root = null;
}

function apply(s) {
  game.tries = s.tries; game.colors = s.colors; game.solved = !!s.solved; game.lost = !!s.lost;
  if (s.ids) game.ids = s.ids;
  if (game.solved) game.seen = s.ids || game.order;
}

async function sync(g) {
  const en = engine();
  let t, s;
  try { [t, s] = await Promise.all([en.today(), en.state()]); } catch (e) {
    if (g !== gen || !root) return;
    if (!game.order) root.querySelector('#tlBoard').innerHTML = `<div class="hd-empty">${esc(e.message || 'Uganke ni bilo mogoče naložiti.')}</div>`;
    return;
  }
  if (g !== gen || !root || busy || drag) return;
  const snap = () => JSON.stringify([game.order, game.tries, game.key]);
  const before = snap();
  const wasDone = finished();
  game.key = t.key;
  const more = s.tries.length > game.tries.length;
  if (s.tries.length >= game.tries.length) apply(s);
  if (!game.order || game.order.length !== T.SIZE || game.order.some(i => !t.tiles.includes(i))) game.order = t.tiles.slice();
  if (more) game.order = game.tries[game.tries.length - 1].slice();   // poskus z druge naprave: zaklenjena mesta
  // moj zadnji poskus, katerega odziv se je izgubil (slaba povezava, osvežitev): rezultat vseeno oddaj
  const mine = !!game.sent && game.tries[game.tries.length - 1]?.join() === game.sent;
  if (mine && finished() && !wasDone && !game.reported && !ctx.archive) { game.sent = null; finish(); return; }
  if (finished() && !wasDone && !game.reported && !ctx.archive) {
    game.reported = true;
    store.recordDay(ID, date, record());
    ctx.onChange();
  }
  save();
  if (before !== snap()) render();
}

const record = () => ({ solved: game.solved, attempts: game.tries.length, gaveUp: false, lost: game.lost });

/* ---------------------------------------------------------------- izris */
const K = () => T.KEYS[game.key];
const locked = () => T.lockedIdx(game.colors);
const freeIdx = () => { const l = locked(); return game.order.map((_, i) => i).filter(i => !l.includes(i)); };
const started = () => !!game.startedAt || game.tries.length > 0;

function render() {
  if (!root) return;
  timers.forEach(clearTimeout); timers = [];
  const left = T.TRIES - game.tries.length;
  const hearts = `<span class="hd-gr__hearts" role="img" aria-label="Preostali poskusi: ${left} od ${T.TRIES}">${Array.from({ length: T.TRIES }, (_, i) => `<span class="hd-gr__heart${i < left ? '' : ' off'}">⏳</span>`).join('')}</span>`;
  root.innerHTML = `<div class="hd-mode hd-gr hd-tl">
    ${statusHtml(ctx, date, T.META, 'Časovni trak', finished() ? '' : hearts)}
    ${game.key ? `<p class="hd-tl__key">${K().icon} Merilo dneva: <b>${esc(K().label)}</b></p>` : ''}
    <div id="tlBoard"></div>
    <div class="hd-comment" id="hdComment" aria-live="polite">${esc(note)}</div>
    <div class="hd-gr__btns" id="tlBtns"></div><div id="hdEnd"></div></div>`;
  const el = root.querySelector('#tlBoard');
  if (!game.order || !game.key) { el.innerHTML = '<div class="hd-hm__loading mg-muted">Navijam uro …</div>'; return; }
  if (finished()) { showEnd(); return; }
  if (!started()) {
    el.innerHTML = startHtml(icon, '<p>Razvrsti <b>5 likov</b> od najstarejšega do najnovejšega. Imaš <b>3 poskuse</b>: 🟩 pravo mesto (se zaklene), 🟨 eno mesto stran, ⬛ dlje.</p>');
    el.querySelector('[data-a="start"]').addEventListener('click', () => { game.startedAt = Date.now(); save(); render(); });
    return;
  }
  el.innerHTML = `${game.colors.length ? `<div class="hd-gr__share hd-tl__hist" aria-label="Prejšnji poskusi">${T.shareRows(game.colors).map(r => `<div>${r}</div>`).join('')}</div>` : ''}
    <div class="hd-tl__cap">▲ najstarejši</div><ol class="hd-order" id="tlList"></ol><div class="hd-tl__cap">▼ najnovejši</div>`;
  bindList(el.querySelector('#tlList'));
  drawList();
  root.querySelector('#tlBtns').innerHTML = '<button type="button" class="mg-btn mg-btn--primary mg-btn--big" data-a="submit">✔ Potrdi</button>';
  root.querySelector('[data-a="submit"]').addEventListener('click', submit);
}

function itemHtml(i, k, free, mark) {
  const h = ctx.byId.get(i), lk = !free.includes(k);
  const btn = (d, txt, sym, off) => `<button type="button" data-k="${k}" data-d="${d}" aria-label="${esc(h.name)}: ${txt}" ${off || busy ? 'disabled' : ''}>${sym}</button>`;
  return `<li class="hd-order__item${lk ? ' right locked' : ''}${drag?.id === i ? ' drag' : ''}" data-id="${esc(i)}" data-k="${k}">
    <span class="hd-order__grip" aria-hidden="true">${lk ? '🔒' : '⠿'}</span>${token(h, 'sm')}<span class="hd-order__name">${esc(h.name)}</span>
    ${lk ? '<span class="mg-small">na mestu</span>'
      : `${mark ? `<span class="hd-tl__m" title="${mark === 'y' ? 'prej eno mesto stran' : 'prej dlje'}">${mark === 'y' ? '🟨' : '⬛'}</span>` : ''}
        <span class="hd-order__btns">${btn(-1, 'višje (starejši)', '▲', k === free[0])}${btn(1, 'nižje (novejši)', '▼', k === free[free.length - 1])}</span>`}</li>`;
}

function drawList() {
  const ol = root?.querySelector('#tlList');
  if (!ol) return;
  const free = freeIdx();
  const n = game.tries.length;
  ol.innerHTML = game.order.map((i, k) => itemHtml(i, k, free, n ? game.colors[n - 1][game.tries[n - 1].indexOf(i)] : null)).join('');
}

function bindList(ol) {
  ol.addEventListener('click', e => {
    const b = e.target.closest('button[data-d]');
    if (!b || busy) return;
    const free = freeIdx(), k = +b.dataset.k, to = free[free.indexOf(k) + (+b.dataset.d)];
    if (to == null) return;
    const hero = game.order[k];
    game.order = T.moveItem(game.order, locked(), k, to);
    ctx.sound.tick?.('y');
    save();
    drawList();
    const li = ol.querySelector(`[data-id="${CSS.escape(hero)}"]`);
    (li.querySelector(`button[data-d="${b.dataset.d}"]:not(:disabled)`) || li.querySelector('button:not(:disabled)'))?.focus();
  });
  ol.addEventListener('pointerdown', e => {
    const li = e.target.closest('.hd-order__item');
    if (!li || busy || drag || li.classList.contains('locked') || e.target.closest('button') || (e.pointerType === 'mouse' && e.button !== 0)) return;
    drag = { id: li.dataset.id, pid: e.pointerId };
    try { ol.setPointerCapture(e.pointerId); } catch { /* ignore */ }
    e.preventDefault();
    drawList();
  });
  ol.addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.pid) return;
    const over = [...ol.children].find(x => { const r = x.getBoundingClientRect(); return e.clientY >= r.top && e.clientY <= r.bottom; });
    if (!over || over.dataset.id === drag.id) return;
    const next = T.moveItem(game.order, locked(), game.order.indexOf(drag.id), +over.dataset.k);
    if (next === game.order) return;
    game.order = next;
    ctx.sound.tick?.('y');
    drawList();
  });
  const end = e => { if (!drag || e.pointerId !== drag.pid) return; drag = null; save(); drawList(); };
  ol.addEventListener('pointerup', end);
  ol.addEventListener('pointercancel', end);
}

/* ---------------------------------------------------------------- poskus */
const REPEAT = 'To razvrstitev si že poskusil — ne stane poskusa.';
async function submit() {
  if (busy || finished()) return;
  drag = null;
  const order = game.order.slice();
  if (game.tries.some(t => t.join() === order.join())) { setNote(REPEAT); ctx.sound.buzz(); return; }
  busy = true;
  root.querySelector('[data-a="submit"]').disabled = true;
  drawList();
  game.sent = order.join();
  save();
  const g = gen;
  let r;
  try { r = await engine().check(order); } catch (e) {
    if (g !== gen || !root) return;
    busy = false;
    ctx.ui.toast(e.message || 'Napaka pri preverjanju.', { icon: '⚠️' });
    await sync(gen);
    if (g === gen && root) render();
    return;
  }
  if (g !== gen || !root) return;
  busy = false;
  game.sent = null;
  apply(r);
  if (r.kind === 'repeat') note = REPEAT;
  else if (finished()) { note = ''; finish(); return; } else {
    ctx.sound.whoosh?.();
    const ok = locked().length;
    note = `${ok ? `Na pravem mestu: ${ok}.` : 'Še nobeden ni na svojem mestu.'} ${T.TRIES - game.tries.length === 1 ? 'Še zadnji poskus!' : 'Še dva poskusa.'}`;
  }
  save();
  render();
}

function setNote(t) { note = t; const el = root?.querySelector('#hdComment'); if (el) el.textContent = t; }

/* ---------------------------------------------------------------- konec */
function finish() {
  game.ms = game.startedAt ? Date.now() - game.startedAt : null;
  if (game.solved) { ctx.sound.fanfare(); powFx('POW!'); ctx.ui.winFx?.('confetti'); } else ctx.sound.buzz();
  if (!ctx.archive) store.recordDay(ID, date, record());
  const first = !game.reported;
  game.reported = true;
  save();
  render();
  ctx.onChange();
  if (first) report();
}

async function report() {
  const { hub } = ctx;
  const n = game.tries.length, solved = game.solved;
  if (ctx.archive) { ctx.archive.onFinish({ mode: ID, solved, attempts: n, seen: game.seen }); return; }
  try {
    const score = T.scoreOf({ solved, tries: n });
    await hub.submitScore(score, { seed: `${date}:${ID}`, meta: { mode: ID, ms: game.ms, key: game.key } });
    if (solved) await hub.awardXp(T.xpFor({ solved, tries: n, hardDay: dayLevel(date) === 3 }), 'herodle: trak');
    hub.reportGame({ won: solved, players: 1, score, daily: true })
      .then(() => solved && hub.reportEvent('herodle:mode', 1))
      .then(() => solved && n === 1 && hub.reportEvent('herodle:timeline-first', 1))
      .catch(e => console.warn('[herodle] reportGame', e));
    if (solved) {
      await ctx.unlock('prvi-junak');
      if (n === 1) await ctx.unlock('zgodovinar');
      await ctx.onSolved?.({ mode: ID, heroId: null, attempts: n, game });
      await ctx.afterSolve?.();
    }
  } catch (e) { console.warn('[herodle] trak report', e); }
  ctx.onChange();
}

function showEnd() {
  const ids = game.ids || game.order, n = game.tries.length;
  const last = game.tries[n - 1] || [];
  root.querySelector('#tlBoard').innerHTML = `<ol class="hd-tl__years${reduced() ? '' : ' anim'}">${ids.map((i, k) => `<li class="${last[k] === i ? 'ok' : 'no'}" style="--i:${k}"><b>${T.yearOf(ctx.byId.get(i), game.key)}</b>${nameBtn(ctx, i)}</li>`).join('')}</ol>`;
  renderEnd(root.querySelector('#hdEnd'), {
    ctx, id: ID, ok: game.solved, timers,
    title: game.solved ? `${n === 1 ? 'Zgodovinar! Razvrščeno <b>v prvem poskusu</b>' : `Razvrščeno v <b>${n}.</b> poskusu`}${game.ms ? ` · ${fmtMs(game.ms)}` : ''}` : 'Čas je ušel. Pravi vrstni red je zgoraj.',
    rows: T.shareRows(game.colors),
    text: T.shareText({ date, solved: game.solved, colors: game.colors, key: game.key, archive: !!ctx.archive }),
    hint: 'Klikni ime lika za njegov dosje.',
  });
}

/** Stanje za »Deli vse današnje« (main.js). */
export function shareState(st, d) {
  const g = st.loadGame(ID, d);
  return g.solved || g.lost ? [T.shareLine(g), ...T.shareRows(g.colors)].join('\n') : null;
}
