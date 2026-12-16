/* =====================================================================
   HERODLE — način Skupine 👥 (prompt 43): 16 likov razvrsti v 4 skrite skupine po 4.
   Izberi 4 žetone in potrdi. Pravilno → skupina se zaklene v vrstico z imenom in barvo
   težavnosti. Napačno → izguba enega od 4 življenj (»Ena manjka!«, če so 3 od 4 pravilni);
   isti napačni izbor drugič ne stane življenja. Po 4 napakah igra razkrije vse skupine.
   Rezultat = število napak (0–4, manj je bolje), pri enakem odloči čas oddaje.

   Vmesnik kot ostali načini (README). Vir resnice:
     • dnevno: ctx.daily.groups* (online strežnik — rešitev pred koncem NI na odjemalcu)
     • arhiv / vadba: ctx.archive = { date, mode: 'skupine', puzzle, onFinish, practice?, onNext? } (lokalno, groups.step)
   Stanje (store, ključ g:skupine:<datum>): { guesses (= tries), tries, found[], mistakes, wrong, solved, lost,
   all (vse skupine po koncu), order (vrstni red mreže), sent (poskus brez odziva), reported, startedAt, ms }.
   ===================================================================== */
import * as G from '../groups.js';
import { puzzleNumber, dayLevel, levelText } from '../logic.js';
import { heroCard } from '../bonus.js';
import { shareOut, powFx, countdown, reduced } from '../share.js';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const ID = G.MODE_ID;

export const id = ID, label = G.META.label, icon = G.META.icon;
export const isSolved = (st, d) => !!st.loadGame(ID, d).solved;
export const isDone = (st, d) => { const g = st.loadGame(ID, d); return !!(g.solved || g.lost); };
export const currentPool = () => ID;

let root = null, ctx = null, game = null, date = null, store = null, gen = 0, busy = false, timers = [];
let tiles = null;        // vseh 16 id-jev (vrstni red s strežnika / iz uganke)
let sel = [];            // izbrani id-ji
let note = '';           // komentar pod mrežo

const fresh = () => ({ ...G.freshGame(), guesses: [], wrong: 0, order: null });
const finished = () => !!(game.solved || game.lost);
const save = () => { game.guesses = game.tries; game.wrong = game.mistakes; store.saveGame(ID, date, game); };

/* ---------------------------------------------------------------- vir resnice */
function engine() {
  const a = ctx.archive;
  if (a?.puzzle) {
    return {
      async today() { return { tiles: a.puzzle.tiles }; },
      async state() {
        return { found: game.found, tries: game.tries, mistakes: game.mistakes, solved: game.solved, lost: game.lost, ...(finished() ? { groups: a.puzzle.groups } : {}) };
      },
      async check(ids) {
        const st = { ...G.freshGame(), found: game.found, tries: game.tries, mistakes: game.mistakes, solved: game.solved, lost: game.lost };
        const r = G.step(a.puzzle, st, ids);
        if (r.kind === 'finished' || r.kind === 'invalid') throw Object.assign(new Error('Neveljaven izbor.'), { code: r.kind });
        const s = r.state;
        return { kind: r.kind, oneAway: !!r.oneAway, group: r.group, found: s.found, tries: s.tries, mistakes: s.mistakes, solved: s.solved, lost: s.lost, ...(s.all ? { groups: s.all } : {}) };
      },
    };
  }
  return {
    today: () => ctx.daily.groupsToday(date),
    state: () => ctx.daily.groupsState(date),
    check: ids => ctx.daily.groupsCheck(date, ids),
  };
}

/* ---------------------------------------------------------------- vmesnik */
export function mount(el, c) {
  root = el; ctx = c; gen++;
  date = ctx.archive?.date || ctx.date;
  store = ctx.store;
  const g = store.loadGame(ID, date);
  game = { ...fresh(), ...g, found: g.found || [], tries: g.tries || [], mistakes: g.mistakes | 0 };
  tiles = ctx.archive?.puzzle?.tiles || (Array.isArray(game.order) && game.order.length === 16 ? game.order : null);
  sel = []; note = ''; busy = false;
  root.addEventListener('click', onCardClick);
  render();
  sync(gen);
}

export function unmount() {
  gen++;
  root?.removeEventListener('click', onCardClick);
  timers.forEach(clearTimeout); timers = [];
  if (root) root.innerHTML = '';
  root = null;
}

/** Uskladi s strežnikom (osvežitev, druga naprava): najdene skupine, napake, konec. */
async function sync(g) {
  const en = engine();
  let t, s;
  try { [t, s] = await Promise.all([en.today(), en.state()]); } catch (e) {
    if (g !== gen || !root) return;
    if (!tiles) root.querySelector('#grBoard').innerHTML = `<div class="hd-empty">${esc(e.message || 'Uganke ni bilo mogoče naložiti.')}</div>`;
    return;
  }
  if (g !== gen || !root) return;
  if (!tiles || tiles.length !== 16 || t.tiles.some(x => !tiles.includes(x))) tiles = t.tiles.slice();
  const wasDone = finished();
  game.found = s.found || [];
  game.mistakes = Math.max(game.mistakes | 0, s.mistakes | 0);
  if ((s.tries?.length || 0) >= game.tries.length) game.tries = s.tries || [];
  game.solved = !!s.solved; game.lost = !!s.lost;
  if (s.groups) game.all = s.groups;
  if (!game.order) game.order = tiles.slice();
  if (!game.startedAt && !finished()) game.startedAt = Date.now();
  sel = sel.filter(i => !game.found.some(x => x.ids.includes(i)));
  // moj zadnji poskus, katerega odziv se je izgubil (slaba povezava, osvežitev): rezultat vseeno oddaj
  const last = game.tries[game.tries.length - 1];
  if (game.sent && last && G.keyOf(last) === game.sent && finished() && !wasDone && !game.reported && !ctx.archive) {
    game.sent = null;
    save();
    render();
    await (game.solved ? win() : lose());
    return;
  }
  if (finished() && !wasDone && !game.reported && !ctx.archive) {
    // končano na drugi napravi: zapiši statistiko, brez ponovne nagrade
    game.reported = true;
    store.recordDay(ID, date, { solved: game.solved, attempts: game.mistakes, gaveUp: false, lost: game.lost });
    ctx.onChange();
  }
  save();
  render();
}

/* ---------------------------------------------------------------- izris */
const hero = id => ctx.byId.get(id);
const hearts = () => Array.from({ length: G.LIVES }, (_, i) => `<span class="hd-gr__heart${i < G.LIVES - game.mistakes ? '' : ' off'}" aria-hidden="true">${i < G.LIVES - game.mistakes ? '❤️' : '🖤'}</span>`).join('');

function rowHtml(g, fresh = false) {
  const lv = G.LEVELS[g.level];
  return `<div class="hd-gr__row ${lv.cls}${fresh ? ' new' : ''}" role="listitem">
    <div class="hd-gr__rowhead"><b>${esc(g.label)}</b><span class="hd-gr__lv">${lv.sq} ${esc(lv.label)}</span></div>
    <div class="hd-gr__names">${g.ids.map(i => { const h = hero(i); return `<button type="button" class="hd-gr__name" data-card="${esc(i)}" style="--c:${h?.color || '#888'}">${esc(h?.name || i)}</button>`; }).join('')}</div>
  </div>`;
}

function render(freshRow = null) {
  if (!root) return;
  timers.forEach(clearTimeout); timers = [];
  const prac = !!ctx.archive?.practice;
  const lvl = !prac && levelText(date);
  root.innerHTML = `<div class="hd-mode hd-gr">
    <div class="hd-status">
      <span class="hd-status__no">${prac ? '♾️' : '#' + puzzleNumber(date)}</span>
      <span class="hd-status__pool"><span aria-hidden="true">${icon}</span> ${prac ? 'Vadba · ' : ''}${esc(label)}</span>
      <span class="mg-spacer"></span>
      ${lvl ? `<span class="hd-level hd-level--${dayLevel(date)}" title="Težavnost dneva (po dnevu v tednu)">${esc(lvl)}</span>` : ''}
      <span class="hd-gr__hearts" aria-label="Življenja: ${G.LIVES - game.mistakes} od ${G.LIVES}">${hearts()}</span>
    </div>
    <p class="hd-hm__intro">Razvrsti 16 likov v <b>4 skrite skupine po 4</b>. Izberi štiri in potrdi — imaš 4 življenja.</p>
    <div class="hd-gr__rows" id="grRows" role="list" aria-label="Najdene skupine"></div>
    <div id="grBoard" aria-live="polite"></div>
    <div class="hd-comment" id="hdComment" aria-live="polite">${esc(note)}</div>
    <div class="hd-gr__btns" id="grBtns"></div>
    <div id="hdEnd"></div>
  </div>`;
  renderRows(freshRow);
  renderBoard();
  if (finished()) showEnd();
}

function renderRows(freshRow) {
  const el = root.querySelector('#grRows');
  const shown = finished() && game.all ? [...game.found, ...game.all.filter(g => !game.found.some(f => G.keyOf(f.ids) === G.keyOf(g.ids)))] : game.found;
  el.innerHTML = shown.map(g => rowHtml(g, freshRow && g.label === freshRow.label && !reduced())).join('');
}

function renderBoard() {
  const el = root.querySelector('#grBoard');
  const btns = root.querySelector('#grBtns');
  if (!tiles) { el.innerHTML = '<div class="hd-hm__loading mg-muted">Mešam junake …</div>'; btns.innerHTML = ''; return; }
  if (finished()) { el.innerHTML = ''; btns.innerHTML = ''; return; }
  const done = new Set(game.found.flatMap(g => g.ids));
  const order = (game.order || tiles).filter(x => tiles.includes(x) && !done.has(x));
  el.innerHTML = `<div class="hd-gr__grid" role="group" aria-label="Liki (izberi 4)">${order.map(i => {
    const h = hero(i);
    const on = sel.includes(i);
    return `<button type="button" class="hd-gtile${on ? ' on' : ''}" data-id="${esc(i)}" aria-pressed="${on}" style="--c:${h?.color || '#888'}"><span class="hd-gtile__n">${esc(h?.name || i)}</span></button>`;
  }).join('')}</div>`;
  btns.innerHTML = `<button type="button" class="mg-btn mg-btn--ghost" data-a="shuffle">🔀 Premešaj</button>
    <button type="button" class="mg-btn mg-btn--ghost" data-a="clear" ${sel.length ? '' : 'disabled'}>✖ Počisti</button>
    <button type="button" class="mg-btn mg-btn--primary" data-a="submit" ${sel.length === G.GROUP_SIZE && !busy ? '' : 'disabled'}>✔ Potrdi${sel.length ? ` (${sel.length}/4)` : ''}</button>`;
  el.querySelectorAll('.hd-gtile').forEach(b => b.addEventListener('click', () => toggle(b.dataset.id)));
  btns.querySelector('[data-a="shuffle"]').addEventListener('click', shuffle);
  btns.querySelector('[data-a="clear"]').addEventListener('click', () => { sel = []; renderBoard(); });
  btns.querySelector('[data-a="submit"]').addEventListener('click', submit);
}

function toggle(i) {
  if (busy || finished()) return;
  if (sel.includes(i)) sel = sel.filter(x => x !== i);
  else if (sel.length < G.GROUP_SIZE) { sel = [...sel, i]; ctx.sound.tick?.('y'); }
  else return;
  renderBoard();
  root.querySelector(`.hd-gtile[data-id="${CSS.escape(i)}"]`)?.focus();
}

function shuffle() {
  if (busy || finished()) return;
  const o = (game.order || tiles).slice();
  for (let k = o.length - 1; k > 0; k--) { const j = Math.floor(Math.random() * (k + 1)); [o[k], o[j]] = [o[j], o[k]]; }
  game.order = o;
  save();
  ctx.sound.whoosh?.();
  renderBoard();
}

function setNote(t) { note = t; const el = root?.querySelector('#hdComment'); if (el) el.textContent = t; }

/* ---------------------------------------------------------------- poskus */
async function submit() {
  if (busy || finished() || sel.length !== G.GROUP_SIZE) return;
  const ids = sel.slice();
  if (game.tries.some(t => G.keyOf(t) === G.keyOf(ids))) { setNote('To si že poskusil — ne stane življenja.'); ctx.sound.buzz(); return; }
  busy = true;
  renderBoard();
  game.sent = G.keyOf(ids);
  save();
  const g = gen;
  let r;
  try { r = await engine().check(ids); } catch (e) {
    if (g !== gen || !root) return;
    ctx.ui.toast(e.message || 'Napaka pri preverjanju.', { icon: '⚠️' });
    await sync(g);   // morda je strežnik poskus zapisal, a se je odziv izgubil
    if (g !== gen || !root) return;
    busy = false;
    if (!finished()) renderBoard();
    return;
  }
  if (g !== gen || !root) return;   // način je zaprt: poskus je zapisan, ob vrnitvi ga prevzame sync
  busy = false;
  game.sent = null;
  if (r.kind === 'repeat') { setNote('To si že poskusil — ne stane življenja.'); ctx.sound.buzz(); renderBoard(); return; }
  game.found = r.found; game.tries = r.tries; game.mistakes = r.mistakes; game.solved = r.solved; game.lost = r.lost;
  if (r.groups) game.all = r.groups;
  save();
  if (r.kind === 'correct') {
    sel = [];
    ctx.sound.ding();
    setNote(r.solved ? '' : ['Zadetek! Skupina je zaklenjena.', 'BAM! Ta četverica drži.', 'Točno! Naprej.'][game.found.length % 3]);
    render(r.group);
    if (r.solved) await win();
    return;
  }
  ctx.sound.buzz();
  setNote(r.lost ? 'Življenj je zmanjkalo. Takole so bile skupine:' : r.oneAway ? 'Ena manjka!' : ['Ne, to ni skupina.', 'Mimo! Poglej še enkrat.', 'Hm, ti štirje nimajo nič skupnega.'][game.mistakes % 3]);
  if (r.lost) { render(); await lose(); return; }
  renderBoard();
  const grid = root.querySelector('.hd-gr__grid');
  if (grid && !reduced()) { grid.classList.add('shake'); timers.push(setTimeout(() => grid.classList.remove('shake'), 450)); }
  const hb = root.querySelector('.hd-gr__hearts');
  if (hb) { hb.innerHTML = hearts(); hb.setAttribute('aria-label', `Življenja: ${G.LIVES - game.mistakes} od ${G.LIVES}`); }
}

/* ---------------------------------------------------------------- konec */
async function win() {
  ctx.sound.fanfare();
  powFx('POW!');
  ctx.ui.winFx?.('confetti');
  game.ms = game.startedAt ? Date.now() - game.startedAt : null;
  if (!ctx.archive) store.recordDay(ID, date, { solved: true, attempts: game.mistakes, gaveUp: false });
  if (!game.reported) { game.reported = true; save(); report(true); }
  await sleep(reduced() ? 100 : 700);
  if (!root) return;
  showEnd();
  ctx.onChange();
}

async function lose() {
  if (!ctx.archive) store.recordDay(ID, date, { solved: false, attempts: game.mistakes, gaveUp: false, lost: true });
  if (!game.reported) { game.reported = true; save(); report(false); }
  showEnd();
  ctx.onChange();
}

async function report(solved) {
  const { hub } = ctx;
  const n = game.mistakes;
  if (ctx.archive) { ctx.archive.onFinish({ mode: ID, solved, attempts: n, found: game.found }); return; }
  if (!solved) { hub.reportGame({ won: false, players: 1, daily: true }).catch(e => console.warn(e)); return; }
  try {
    await hub.submitScore(n, { seed: `${date}:${ID}`, meta: { mode: ID, ms: game.ms } });
    await hub.awardXp(G.xpFor({ solved: true, mistakes: n }), 'herodle: skupine');
    hub.reportGame({ won: true, players: 1, score: n, daily: true })
      .then(() => hub.reportEvent('herodle:mode', 1))
      .then(() => hub.reportEvent('herodle:groups', 1))
      .then(() => n === 0 && hub.reportEvent('herodle:groups-clean', 1))
      .catch(e => console.warn('[herodle] reportGame', e));
    await ctx.unlock('prvi-junak');
    if (n === 0) await ctx.unlock('brez-napake');
    if (game.found[0]?.level === 4) await ctx.unlock('kozmicna-prva');
    const days = Object.values(store.statsDays(ID)).filter(r => r?.solved).length;
    if (days >= 10) await ctx.unlock('skupinar');
    await ctx.onSolved?.({ mode: ID, heroId: null, attempts: n, game });
    await ctx.afterSolve?.();
  } catch (e) { console.warn('[herodle] skupine report', e); }
  ctx.onChange();
}

function showEnd() {
  const el = root?.querySelector('#hdEnd');
  if (!el) return;
  const groups = game.all || game.found;
  const next = ctx.archive ? null : ctx.nextMode?.(ID);
  const n = game.mistakes;
  const title = game.solved
    ? (n === 0 ? 'Brezhibno! Vse skupine <b>brez napake</b>.' : `Rešeno z <b>${n}</b> ${n === 1 ? 'napako' : 'napakami'}.`)
    : 'Življenj je zmanjkalo. Rešitev je zgoraj.';
  el.innerHTML = `<section class="hd-endcard ${game.solved ? 'ok' : 'lost'}">
    <div class="hd-end__title">${title}</div>
    <div class="hd-gr__share" aria-label="Poskusi">${G.shareRows(game.tries, groups).map(r => `<div>${r}</div>`).join('')}</div>
    <p class="mg-small mg-muted">Klikni ime lika v skupini za njegov dosje.</p>
    ${ctx.archive ? '' : '<div class="hd-end__next">Nova uganka čez <b class="hd-cd">--:--:--</b></div>'}
    <div class="hd-end__btns">
      ${ctx.archive?.practice ? '<button type="button" class="mg-btn mg-btn--primary" data-act="practice">♾️ Nova uganka</button>'
        : '<button type="button" class="mg-btn mg-btn--primary" data-act="share">📤 Deli rezultat</button>'}
      ${ctx.archive ? '' : '<button type="button" class="mg-btn mg-btn--cyan" data-act="stats">📊 Statistika</button>'}
      ${next ? `<button type="button" class="mg-btn mg-btn--ghost" data-act="next">Naslednji način → ${next.icon} ${esc(next.label)}</button>` : ''}
      ${!ctx.archive && ctx.shareAll ? '<button type="button" class="mg-btn mg-btn--ghost" data-act="all">📋 Deli vse današnje</button>' : ''}
    </div>
  </section>`;
  const cd = el.querySelector('.hd-cd');
  if (cd) countdown(cd, ctx.util, timers);
  el.querySelector('[data-act="practice"]')?.addEventListener('click', () => { window.scrollTo({ top: 0, behavior: 'smooth' }); ctx.archive.onNext(); });
  el.querySelector('[data-act="share"]')?.addEventListener('click', () => shareOut(ctx.ui, G.shareText({
    date, solved: !!game.solved, mistakes: n, tries: game.tries, groups, archive: !!ctx.archive,
  })));
  el.querySelector('[data-act="stats"]')?.addEventListener('click', () => ctx.openStats(ID));
  el.querySelector('[data-act="next"]')?.addEventListener('click', () => { ctx.goMode(next.id); window.scrollTo({ top: 0, behavior: 'smooth' }); });
  el.querySelector('[data-act="all"]')?.addEventListener('click', () => ctx.shareAll());
}

/** Klik na ime lika v najdeni/razkriti skupini → kartica »Dosje razkrit«. */
function onCardClick(e) {
  const b = e.target.closest('[data-card]');
  if (!b || !root?.contains(b)) return;
  const h = hero(b.dataset.card);
  if (h) ctx.ui.modal({ title: h.name, html: heroCard(h, ctx.byId), actions: [{ label: 'Zapri', value: null }] });
}

/** Stanje za »Deli vse današnje« (main.js). */
export function shareState(st, d) {
  const g = st.loadGame(ID, d);
  if (!(g.solved || g.lost)) return null;
  return { solved: !!g.solved, mistakes: g.mistakes | 0 };
}
