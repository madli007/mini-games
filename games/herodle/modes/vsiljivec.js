/* =====================================================================
   HERODLE — način Vsiljivec 🕵️ (prompt 68): 5 rund po 5 likov, en dotik = odgovor.
   Čas runde teče od prikaza do dotika (razlaga vmes ne šteje) in se po osvežitvi NE ponastavi:
   začetek odprte runde je shranjen (game.open = { r, at }).

   Vir resnice: dnevno ctx.daily.puzzle* (online strežnik: pred odgovorom le 5 id-jev na rundo),
   arhiv / vadba ctx.archive.puzzle (lokalno, oddone.step).
   Stanje (g:vsiljivec:<datum>): { answers[{r,id,ok,ms,odd,label,reason}], guesses (= answers), correct, wrong,
   ms, solved (≥ 4/5), lost, rounds (id-ji rund), seen (liki pravilnih rund → Herodex 👁️), open, reported }.
   ===================================================================== */
import * as O from '../oddone.js';
import { dayLevel } from '../logic.js';
import { powFx, reduced } from '../share.js';
import { esc, statusHtml, startHtml, nameBtn, onCardClick, renderEnd } from './puzzle-end.js';

const ID = O.MODE_ID;
const sleep = ms => new Promise(r => setTimeout(r, ms));
export const id = ID, label = O.META.label, icon = O.META.icon;
export const isSolved = (st, d) => !!st.loadGame(ID, d).solved;
export const isDone = (st, d) => { const g = st.loadGame(ID, d); return !!(g.solved || g.lost); };
export const currentPool = () => ID;

let root = null, ctx = null, game = null, date = null, store = null, gen = 0, busy = false, timers = [], clock = null;
let rounds = null;      // [[5 id-jev], …]
let frozen = null;      // čas prvega dotika, če strežnik ni odgovoril (ponovni dotik ne kaznuje)
const onClick = e => onCardClick(ctx, e);
const finished = () => !!(game.solved || game.lost);
const save = () => store.saveGame(ID, date, game);

function setAnswers(list) {
  const s = O.summary(list);
  Object.assign(game, { answers: list, guesses: list, correct: s.correct, wrong: s.wrong, ms: s.ms, solved: s.solved, lost: s.lost,
    seen: rounds ? list.filter(a => a.ok).flatMap(a => rounds[a.r]) : game.seen });
}

function engine() {
  const a = ctx.archive;
  if (a?.puzzle) {
    return {
      async today() { return { rounds: a.puzzle.rounds.map(r => r.ids) }; },
      async state() { return { answers: game.answers }; },
      async check(r, hero, ms) {
        const x = O.step(a.puzzle, game.answers, r, hero, ms);
        if (x.kind !== 'answer') throw Object.assign(new Error('Na to rundo si že odgovoril.'), { code: x.kind });
        return { answer: x.answer, answers: x.answers };
      },
    };
  }
  return {
    today: () => ctx.daily.puzzleToday(ID, date),
    state: () => ctx.daily.puzzleState(ID, date),
    check: (r, hero, ms) => ctx.daily.puzzleCheck(ID, date, { r, id: hero, ms }),
  };
}

export function mount(el, c) {
  root = el; ctx = c; gen++;
  date = ctx.archive?.date || ctx.date;
  store = ctx.store;
  game = { ...O.freshGame(), ...store.loadGame(ID, date) };
  if (!Array.isArray(game.answers)) game.answers = [];
  rounds = ctx.archive?.puzzle ? ctx.archive.puzzle.rounds.map(r => r.ids) : Array.isArray(game.rounds) ? game.rounds : null;
  busy = false; frozen = null;
  root.addEventListener('click', onClick);
  render();
  sync(gen);
}

export function unmount() {
  gen++;
  root?.removeEventListener('click', onClick);
  clearInterval(clock);
  timers.forEach(clearTimeout); timers = [];
  if (root) root.innerHTML = '';
  root = null;
}

async function sync(g) {
  const en = engine();
  let t, s;
  try { [t, s] = await Promise.all([en.today(), en.state()]); } catch (e) {
    if (g !== gen || !root) return;
    if (!rounds) root.querySelector('#odBoard').innerHTML = `<div class="hd-empty">${esc(e.message || 'Uganke ni bilo mogoče naložiti.')}</div>`;
    return;
  }
  if (g !== gen || !root || busy) return;
  const changed = !rounds || JSON.stringify(rounds) !== JSON.stringify(t.rounds) || s.answers.length > game.answers.length;
  rounds = t.rounds;
  game.rounds = rounds;
  const wasDone = finished();
  if (s.answers.length >= game.answers.length) setAnswers(s.answers);
  if (game.open && game.answers.some(a => a.r === game.open.r)) game.open = null;
  // moj zadnji odgovor, katerega odziv se je izgubil (slaba povezava, osvežitev): rezultat vseeno oddaj
  const mine = !!game.sent && game.answers.some(a => a.r === game.sent.r && a.id === game.sent.id);
  if (mine && finished() && !wasDone && !game.reported && !ctx.archive) { game.sent = null; finish(); return; }
  if (finished() && !wasDone && !game.reported && !ctx.archive) {
    game.reported = true;   // končano na drugi napravi: statistika brez ponovne nagrade
    store.recordDay(ID, date, record());
    ctx.onChange();
  }
  save();
  if (changed) render();
}

const record = () => ({ solved: game.solved, attempts: game.correct, gaveUp: false, lost: game.lost, ms: game.ms });

/* ---------------------------------------------------------------- izris */
const nextRound = () => (rounds || []).findIndex((_, r) => !game.answers.some(a => a.r === r));
const dots = () => Array.from({ length: O.ROUNDS }, (_, r) => {
  const a = game.answers.find(x => x.r === r);
  return `<i class="${a ? (a.ok ? 'ok' : 'no') : r === nextRound() ? 'cur' : ''}"></i>`;
}).join('');

function render() {
  if (!root) return;
  clearInterval(clock);
  timers.forEach(clearTimeout); timers = [];
  root.innerHTML = `<div class="hd-mode hd-gr hd-od">
    ${statusHtml(ctx, date, O.META, label, `<span class="hd-od__dots" role="img" aria-label="Pravilnih ${game.correct | 0}, odgovorjenih ${game.answers.length} od ${O.ROUNDS}">${dots()}</span>`)}
    <p class="hd-hm__intro">Štirje liki imajo nekaj skupnega, eden ne sodi zraven. <b>Dotakni se vsiljivca</b> — prvi dotik šteje.</p>
    <div id="odBoard" aria-live="polite"></div><div id="hdEnd"></div></div>`;
  const el = root.querySelector('#odBoard');
  if (!rounds) { el.innerHTML = '<div class="hd-hm__loading mg-muted">Skrivam vsiljivce …</div>'; return; }
  if (finished()) { showEnd(); return; }
  if (game.open) { renderRound(game.open.r); return; }
  const last = game.answers[game.answers.length - 1];
  if (last) { renderAnswer(last); return; }
  el.innerHTML = startHtml(icon, '<p><b>5 rund</b>, vsaka težja. Šteje število pravilnih, pri enakem odloči čas. Čas teče le, ko iščeš — med razlago stoji.</p>');
  el.querySelector('[data-a="start"]').addEventListener('click', () => open(nextRound()));
}

function open(r) {
  if (r < 0) return;
  game.open = { r, at: Date.now() };
  frozen = null;
  save();
  render();
}

function tile(i, cls = '', disabled = false) {
  const h = ctx.byId.get(i);
  return `<button type="button" class="hd-gtile ${cls}" data-id="${esc(i)}" style="--c:${h?.color || '#888'}" ${disabled ? 'disabled' : ''}><span class="hd-gtile__n">${esc(h?.name || i)}</span></button>`;
}
const headHtml = (r, t = '') => `<div class="hd-od__head"><b>Runda ${r + 1}/${O.ROUNDS}</b><span class="hd-od__t"><span aria-hidden="true">⏱️</span> <b>${t}</b></span></div>`;

function renderRound(r) {
  const el = root.querySelector('#odBoard');
  el.removeAttribute('aria-live');   // ura ne sme govoriti vsako sekundo
  el.innerHTML = `${headHtml(r)}<div class="hd-od__grid" role="group" aria-label="Kdo je vsiljivec?">${rounds[r].map(i => tile(i)).join('')}</div>`;
  const t = el.querySelector('.hd-od__t b');
  const tick = () => { if (game.open) t.textContent = O.fmtMs(frozen ?? O.clampMs(Date.now() - game.open.at)); };
  tick();
  clock = setInterval(tick, 500);
  el.querySelectorAll('.hd-gtile').forEach(b => b.addEventListener('click', () => answer(r, b.dataset.id)));
}

async function answer(r, hero) {
  if (busy || finished() || !game.open) return;
  const ms = frozen ?? O.clampMs(Date.now() - game.open.at);
  frozen = ms; busy = true;
  clearInterval(clock);
  ctx.sound.tick?.('y');
  root.querySelectorAll('.hd-od__grid .hd-gtile').forEach(b => { b.disabled = true; b.classList.toggle('on', b.dataset.id === hero); });
  game.sent = { r, id: hero };
  save();
  const g = gen;
  let x;
  try { [x] = await Promise.all([engine().check(r, hero, ms), sleep(reduced() ? 50 : 300)]); } catch (e) {
    if (g !== gen || !root) return;
    busy = false;
    ctx.ui.toast(e.message || 'Napaka pri preverjanju.', { icon: '⚠️' });
    await sync(gen);   // morda je strežnik odgovor zapisal, a se je odziv izgubil
    if (g === gen && root) render();
    return;
  }
  if (g !== gen || !root) return;   // način je zaprt: odgovor je zapisan, ob vrnitvi ga prevzame sync
  busy = false;
  setAnswers(x.answers);
  game.open = null; game.sent = null; frozen = null;
  save();
  if (x.answer.ok) ctx.sound.ding(); else ctx.sound.buzz();
  if (finished()) { finish(); return; }
  render();
  root.querySelector('[data-a="next"]')?.focus({ preventScroll: true });
}

function renderAnswer(a) {
  const el = root.querySelector('#odBoard');
  el.innerHTML = `${headHtml(a.r, O.fmtMs(a.ms))}
    <div class="hd-od__grid done">${rounds[a.r].map(i => tile(i, i === a.odd ? 'odd' : i === a.id ? 'miss' : 'in', true)).join('')}</div>
    <div class="hd-od__why ${a.ok ? 'ok' : 'no'}"><b>${a.ok ? '✓ Pravilno!' : '✗ Ne, vsiljivec je bil drug.'}</b>
      <span class="hd-od__cat">${esc(a.label)}</span><span>${esc(a.reason)}</span></div>
    <div class="hd-gr__btns"><button type="button" class="mg-btn mg-btn--primary mg-btn--big" data-a="next">Naprej →</button></div>`;
  el.querySelector('[data-a="next"]').addEventListener('click', () => open(nextRound()));
}

/* ---------------------------------------------------------------- konec */
function finish() {
  if (game.solved) { ctx.sound.fanfare(); powFx('POW!'); ctx.ui.winFx?.('confetti'); }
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
  const { correct, ms, solved } = game;
  if (ctx.archive) { ctx.archive.onFinish({ mode: ID, solved, attempts: correct, seen: game.seen }); return; }
  try {
    const hardDay = dayLevel(date) === 3;
    await hub.submitScore(O.scoreOf(correct, ms), { seed: `${date}:${ID}`, meta: { mode: ID, correct, ms } });
    const xp = O.xpFor({ correct, hardDay });
    if (xp) await hub.awardXp(xp, 'herodle: vsiljivec');
    hub.reportGame({ won: solved, players: 1, score: O.ROUNDS - correct, daily: true })
      .then(() => hub.reportEvent('herodle:oddone', 1))
      .then(() => solved && hub.reportEvent('herodle:mode', 1))
      .catch(e => console.warn('[herodle] reportGame', e));
    if (correct === O.ROUNDS) {
      await ctx.unlock('jastreb');
      if (ms < O.FLASH_MS) await ctx.unlock('blisk');
    }
    if (solved) {
      await ctx.unlock('prvi-junak');
      await ctx.onSolved?.({ mode: ID, heroId: null, attempts: correct, game });
      await ctx.afterSolve?.();
    }
  } catch (e) { console.warn('[herodle] vsiljivec report', e); }
  ctx.onChange();
}

function showEnd() {
  const c = game.correct;
  root.querySelector('#odBoard').innerHTML = `<ol class="hd-od__list">${game.answers.map(a => `<li class="${a.ok ? 'ok' : 'no'}">
    <div class="hd-od__lh"><b>${a.ok ? '✓' : '✗'} ${esc(a.label)}</b><span>${O.fmtMs(a.ms)}</span></div>
    <div class="hd-gr__names">${(rounds[a.r] || []).map(i => nameBtn(ctx, i, i === a.odd ? 'odd' : i === a.id ? 'miss' : '')).join('')}</div>
    <p>${esc(a.reason)}</p></li>`).join('')}</ol>`;
  renderEnd(root.querySelector('#hdEnd'), {
    ctx, id: ID, ok: game.solved, timers,
    title: `${c === O.ROUNDS ? 'Jastrebje oko! ' : game.solved ? 'Dobro opazovano! ' : 'Vsiljivci so ti ušli. '}<b>${c}/${O.ROUNDS}</b> · ${O.fmtMs(game.ms)}`,
    rows: [O.shareRow(game.answers)],
    text: O.shareText({ date, answers: game.answers, archive: !!ctx.archive }),
    hint: `🕵️ označuje vsiljivca. Klikni ime lika za njegov dosje.${game.solved ? '' : ` Rešeno je z vsaj ${O.PASS} pravilnimi.`}`,
  });
}

/** Stanje za »Deli vse današnje« (main.js). */
export function shareState(st, d) {
  const g = st.loadGame(ID, d);
  return g.solved || g.lost ? `${O.shareLine(g.answers)}\n${O.shareRow(g.answers)}` : null;
}
