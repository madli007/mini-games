/* =====================================================================
   HERODLE — skupno ogrodje Skupin 👥 (4×4, prompt 43) in Mega 🧩 (5×5 ob nedeljah, prompt 69); oblika iz groups.FORMATS.
   Izberi 4 (5) žetonov in potrdi. Pravilno → skupina se zaklene v vrstico z imenom in barvo
   težavnosti. Napačno → izguba enega življenja (»Ena manjka!«, če manjka le eden);
   isti napačni izbor drugič ne stane življenja. Ko življenj zmanjka, igra razkrije vse skupine.
   Namig 💡 razkrije ime najlažje nenajdene skupine in stane 1 življenje (= 1 napaka).
   Po koncu: razlaga zavajajočih skupin, »Zakaj?«, prijava 🚩 in »Prijatelji danes« (groups-day.js).
   Rezultat = število napak (manj je bolje), pri enakem odloči čas oddaje.

   Vmesnik kot ostali načini (README). Vir resnice:
     • dnevno: ctx.daily.groups* (online strežnik — rešitev pred koncem NI na odjemalcu)
     • arhiv / vadba: ctx.archive = { date, mode, puzzle, onFinish, practice?, onNext? } (lokalno, groups.step)
   Stanje (store, ključ g:<način>:<datum>): { guesses (= tries), tries, found[], hints[], mistakes, wrong, solved, lost,
   all (vse skupine po koncu), order (vrstni red mreže), sent (poskus brez odziva), reported, startedAt, ms }.
   ===================================================================== */
import * as G from '../groups.js';
import { puzzleNumber, dayLevel, levelText, isSunday, lastSunday, daysToSunday, addDays, fmtDate } from '../logic.js';
import { heroCard } from '../bonus.js';
import { shareOut, powFx, countdown, reduced } from '../share.js';
import { renderGroupsDay } from '../groups-day.js';
import { openReport } from '../report.js';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const WORD = { 4: 'četverica', 5: 'peterica' };
const hintMark = h => `${G.LEVELS[h.level].sq} ${esc(h.label)}`;

/** Način za eno obliko uganke ('skupine' ali 'skupine-mega') z vmesnikom kot ostali načini. */
export function createGroupsMode(ID) {
  const F = G.formatOf(ID), MEGA = ID === G.MEGA_ID;
  const { label, icon } = F;
  const LIVES = F.lives, SIZE = F.size, TILES = F.size * F.count;
  const isSolved = (st, d) => !!st.loadGame(ID, d).solved;
  const isDone = (st, d) => { const g = st.loadGame(ID, d); return !!(g.solved || g.lost); };
  const currentPool = () => ID;

  let root = null, ctx = null, game = null, date = null, store = null, gen = 0, busy = false, timers = [];
  let tiles = null;        // vsi id-ji (vrstni red s strežnika / iz uganke)
  let sel = [];            // izbrani id-ji
  let note = '';           // komentar pod mrežo
  let day = null;          // podatki plošče »Prijatelji danes« (kdo je skupino našel prvi)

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
          return { found: game.found, tries: game.tries, mistakes: game.mistakes, hints: game.hints, solved: game.solved, lost: game.lost, ...(finished() ? { groups: a.puzzle.groups } : {}) };
        },
        async check(ids) {
          const st = { ...G.freshGame(), found: game.found, tries: game.tries, hints: game.hints, mistakes: game.mistakes, solved: game.solved, lost: game.lost };
          const r = ids === 'hint' ? G.hintStep(a.puzzle, st) : G.step(a.puzzle, st, ids);
          if (r.kind === 'no_hint') throw Object.assign(new Error('Namig ni več mogoč.'), { code: r.kind });
          if (r.kind === 'finished' || r.kind === 'invalid') throw Object.assign(new Error('Neveljaven izbor.'), { code: r.kind });
          const s = r.state;
          return { kind: r.kind, oneAway: !!r.oneAway, group: r.group, hint: r.hint, found: s.found, tries: s.tries, hints: s.hints, mistakes: s.mistakes, solved: s.solved, lost: s.lost, ...(s.all ? { groups: s.all } : {}) };
        },
      };
    }
    return {
      today: () => ctx.daily.groupsToday(date, ID),
      state: () => ctx.daily.groupsState(date, ID),
      check: ids => (ids === 'hint' ? ctx.daily.groupsHint(date, ID) : ctx.daily.groupsCheck(date, ids, ID)),
    };
  }

  /* ---------------------------------------------------------------- vmesnik */
  function mount(el, c) {
    root = el; ctx = c; gen++;
    date = ctx.archive?.date || ctx.date;
    store = ctx.store;
    day = null;
    if (MEGA && !ctx.archive && !isSunday(date)) { root.addEventListener('click', onCardClick); renderWait(); return; }
    const g = store.loadGame(ID, date);
    game = { ...fresh(), ...g, found: g.found || [], tries: g.tries || [], hints: g.hints || [], mistakes: g.mistakes | 0 };
    tiles = ctx.archive?.puzzle?.tiles || (Array.isArray(game.order) && game.order.length === TILES ? game.order : null);
    sel = []; note = ''; busy = false;
    root.addEventListener('click', onCardClick);
    render();
    sync(gen);
  }

  function unmount() {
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
    if (!tiles || tiles.length !== TILES || t.tiles.some(x => !tiles.includes(x))) tiles = t.tiles.slice();
    const wasDone = finished();
    game.found = s.found || [];
    game.mistakes = Math.max(game.mistakes | 0, s.mistakes | 0);
    if ((s.tries?.length || 0) >= game.tries.length) game.tries = s.tries || [];
    game.solved = !!s.solved; game.lost = !!s.lost;
    if ((s.hints?.length || 0) >= game.hints.length) game.hints = s.hints || [];
    if (s.foundAt) game.foundAt = s.foundAt;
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
      store.recordDay(ID, date, { solved: game.solved, attempts: game.mistakes, hints: game.hints.length, gaveUp: false, lost: game.lost });
      ctx.onChange();
    }
    save();
    render();
  }

  /* ---------------------------------------------------------------- izris */
  const hero = id => ctx.byId.get(id);
  const hearts = () => Array.from({ length: LIVES }, (_, i) => `<span class="hd-gr__heart${i < LIVES - game.mistakes ? '' : ' off'}" aria-hidden="true">${i < LIVES - game.mistakes ? '❤️' : '🖤'}</span>`).join('');

  /** Med tednom: odštevanje do nedelje in zadnja nedelja iz arhiva. */
  function renderWait() {
    const next = addDays(date, daysToSunday(date)), last = lastSunday(date), n = daysToSunday(date);
    const st = store.loadGame(ID, last), arch = store.loadArchive(ID, last);
    const done = st.solved || arch.solved;
    root.innerHTML = `<div class="hd-mode hd-gr hd-gr--mega">
      <div class="hd-status"><span class="hd-status__pool"><span aria-hidden="true">${icon}</span> Nedeljski mega izziv</span></div>
      <section class="hd-endcard hd-gr__wait">
        <div class="hd-end__title">25 likov, 5 skupin, 5 življenj</div>
        <p>Nov mega izziv pride v nedeljo, ${esc(fmtDate(next))} (${n === 1 ? 'jutri' : `čez ${n} dni`}).</p>
        <div class="hd-end__next">Začne se čez <b class="hd-cd">--:--:--</b></div>
        <div class="hd-end__btns"><button type="button" class="mg-btn mg-btn--primary" data-act="last">📅 Mega zadnje nedelje (${esc(fmtDate(last).replace(/ \d{4}$/, ''))})${done ? ' ✓' : ''}</button></div>
      </section></div>`;
    countdown(root.querySelector('.hd-cd'), ctx.util, timers, n - 1);
    root.querySelector('[data-act="last"]').addEventListener('click', () => ctx.openArchive(ID, last));
  }

  /** Razlaga, »Zakaj?«, 🥇 in 🚩 pod skupino (samo po koncu). */
  function extraHtml(g) {
    if (!finished() || !game.all) return '';
    const cat = G.categoryOf(g, ctx.heroes);
    const ex = why().find(x => x.group === cat?.id);
    const first = day?.first?.find(x => x.level === g.level);
    const sent = x => (game.reports || []).includes(x.level);
    const rep = canReport() ? `<button type="button" class="hd-gr__mini" data-rep="${g.level}" ${sent(g) ? 'disabled' : ''}>${sent(g) ? '🚩 Prijavljeno' : '🚩 Prijavi'}</button>` : '';
    return `${first ? `<div class="hd-gr__first">🥇 Prvi: ${first.name ? `<b>${esc(first.name)}</b>` : 'nekdo, ki še igra'}</div>` : ''}
      ${ex ? `<p class="hd-gr__ex">🔎 ${esc(ex.text)}</p>` : ''}
      <div class="hd-gr__minis">${cat ? `<button type="button" class="hd-gr__mini" data-why="${g.level}">Zakaj?</button>` : ''}${rep}</div>`;
  }
  let whyMemo = null;
  function why() {
    if (whyMemo?.all !== game.all) whyMemo = { all: game.all, list: G.explain({ tiles: game.all.flatMap(g => g.ids), groups: game.all }, ctx.heroes) };
    return whyMemo.list;
  }
  /** Prijava le online in le za uganko, ki jo je igralec končal kot dnevno (tudi pri ogledu v arhivu). */
  const canReport = () => !ctx.hub.offline && ctx.hub.mode === 'supabase' && (!ctx.archive || !!game.fromDaily);

  function openWhy(g) {
    const w = G.whyGroup(g, ctx.heroes);
    ctx.ui.modal({ title: `${G.LEVELS[g.level].sq} ${g.label}`, html: `<p>${w.curated ? 'Skupina je sestavljena ročno.' : 'Podatki likov, po katerih je sestavljena skupina:'}</p>
      <ul class="hd-gr__why">${w.members.map(m => `<li><b>${esc(m.name)}</b> <span>${esc(m.fact)}</span></li>`).join('')}</ul>`, actions: [{ label: 'Zapri', value: null }] });
  }

  function rowHtml(g, fresh = false) {
    const lv = G.LEVELS[g.level];
    return `<div class="hd-gr__row ${lv.cls}${fresh ? ' new' : ''}" role="listitem">
      <div class="hd-gr__rowhead"><b>${esc(g.label)}</b><span class="hd-gr__lv">${lv.sq} ${esc(lv.label)}</span></div>
      <div class="hd-gr__names">${g.ids.map(i => { const h = hero(i); return `<button type="button" class="hd-gr__name" data-card="${esc(i)}" style="--c:${h?.color || '#888'}">${esc(h?.name || i)}</button>`; }).join('')}</div>${extraHtml(g)}
    </div>`;
  }

  function render(freshRow = null) {
    if (!root) return;
    timers.forEach(clearTimeout); timers = [];
    const prac = !!ctx.archive?.practice;
    const lvl = !prac && levelText(date);
    root.innerHTML = `<div class="hd-mode hd-gr${MEGA ? ' hd-gr--mega' : ''}">
      <div class="hd-status">
        <span class="hd-status__no">${prac ? '♾️' : '#' + puzzleNumber(date)}</span>
        <span class="hd-status__pool"><span aria-hidden="true">${icon}</span> ${prac ? 'Vadba · ' : ''}${esc(label)}</span>
        <span class="mg-spacer"></span>
        ${lvl ? `<span class="hd-level hd-level--${dayLevel(date)}" title="Težavnost dneva (po dnevu v tednu)">${esc(lvl)}</span>` : ''}
        <span class="hd-gr__hearts" aria-label="Življenja: ${LIVES - game.mistakes} od ${LIVES}">${hearts()}</span>
      </div>
      <p class="hd-hm__intro">${MEGA ? 'Razvrsti 25 likov v <b>5 skritih skupin po 5</b>. Izberi pet in potrdi — imaš 5 življenj.' : 'Razvrsti 16 likov v <b>4 skrite skupine po 4</b>. Izberi štiri in potrdi — imaš 4 življenja.'}</p>
      <div class="hd-gr__rows" id="grRows" role="list" aria-label="Najdene skupine"></div>
      <div class="hd-gr__seek" id="grSeek" aria-live="polite"></div>
      <div id="grBoard" aria-live="polite"></div>
      <div class="hd-comment" id="hdComment" aria-live="polite">${esc(note)}</div>
      <div class="hd-gr__btns" id="grBtns"></div>
      <div id="hdEnd"></div>
    </div>`;
    renderRows(freshRow);
    renderSeek();
    renderBoard();
    if (finished()) showEnd();
  }

  /** Razkrita imena skupin, ki še niso najdene. */
  function renderSeek() {
    const el = root.querySelector('#grSeek');
    const list = finished() ? [] : game.hints.filter(h => !game.found.some(g => g.level === h.level));
    el.innerHTML = list.map(h => `<span class="hd-gr__want ${G.LEVELS[h.level].cls}">💡 Iščeš: <b>${hintMark(h)}</b></span>`).join('');
  }

  function renderRows(freshRow) {
    const el = root.querySelector('#grRows');
    if (!el) return;
    const shown = finished() && game.all ? [...game.found, ...game.all.filter(g => !game.found.some(f => G.keyOf(f.ids) === G.keyOf(g.ids)))] : game.found;
    el.innerHTML = shown.map(g => rowHtml(g, freshRow && g.label === freshRow.label && !reduced())).join('');
    const of = b => shown.find(g => g.level === +b);
    el.querySelectorAll('[data-why]').forEach(b => b.addEventListener('click', () => openWhy(of(b.dataset.why))));
    el.querySelectorAll('[data-rep]').forEach(b => b.addEventListener('click', () => openReport({ ctx, mode: ID, date, group: of(b.dataset.rep), all: game.all, done: () => { game.reports = [...(game.reports || []), +b.dataset.rep]; save(); renderRows(); } })));
  }

  function renderBoard() {
    const el = root.querySelector('#grBoard');
    const btns = root.querySelector('#grBtns');
    if (!tiles) { el.innerHTML = '<div class="hd-hm__loading mg-muted">Mešam junake …</div>'; btns.innerHTML = ''; return; }
    if (finished()) { el.innerHTML = ''; btns.innerHTML = ''; return; }
    const done = new Set(game.found.flatMap(g => g.ids));
    const order = (game.order || tiles).filter(x => tiles.includes(x) && !done.has(x));
    el.innerHTML = `<div class="hd-gr__grid" role="group" aria-label="Liki (izberi ${SIZE})">${order.map(i => {
      const h = hero(i);
      const on = sel.includes(i);
      return `<button type="button" class="hd-gtile${on ? ' on' : ''}" data-id="${esc(i)}" aria-pressed="${on}" style="--c:${h?.color || '#888'}"><span class="hd-gtile__n">${esc(h?.name || i)}</span></button>`;
    }).join('')}</div>`;
    btns.innerHTML = `<button type="button" class="mg-btn mg-btn--ghost" data-a="shuffle">🔀 Premešaj</button>
      <button type="button" class="mg-btn mg-btn--ghost" data-a="hint" ${G.canHint(ID, game) && !busy ? '' : 'disabled'} title="Razkrije ime najlažje nenajdene skupine, stane 1 življenje">💡 Namig${F.hints > 1 ? ` (${F.hints - game.hints.length})` : ''}</button>
      <button type="button" class="mg-btn mg-btn--ghost" data-a="clear" ${sel.length ? '' : 'disabled'}>✖ Počisti</button>
      <button type="button" class="mg-btn mg-btn--primary" data-a="submit" ${sel.length === SIZE && !busy ? '' : 'disabled'}>✔ Potrdi${sel.length ? ` (${sel.length}/${SIZE})` : ''}</button>`;
    el.querySelectorAll('.hd-gtile').forEach(b => b.addEventListener('click', () => toggle(b.dataset.id)));
    btns.querySelector('[data-a="shuffle"]').addEventListener('click', shuffle);
    btns.querySelector('[data-a="hint"]').addEventListener('click', takeHint);
    btns.querySelector('[data-a="clear"]').addEventListener('click', () => { sel = []; renderBoard(); });
    btns.querySelector('[data-a="submit"]').addEventListener('click', submit);
  }

  function toggle(i) {
    if (busy || finished()) return;
    if (sel.includes(i)) sel = sel.filter(x => x !== i);
    else if (sel.length < SIZE) { sel = [...sel, i]; ctx.sound.tick?.('y'); }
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

  /* ---------------------------------------------------------------- namig */
  async function takeHint() {
    if (busy || finished() || !G.canHint(ID, game)) return;
    const g = gen;
    const ok = await ctx.ui.confirm('Izveš ime najlažje skupine, ki je še nisi našel.', { title: 'Porabi 1 ❤️?', yes: '💡 Porabi', no: 'Ne' });
    if (!ok || g !== gen || !root || busy || !G.canHint(ID, game)) return;
    busy = true;
    renderBoard();
    let r;
    try { r = await engine().check('hint'); } catch (e) {
      if (g !== gen || !root) return;
      ctx.ui.toast(e.message || 'Namiga ni bilo mogoče dobiti.', { icon: '⚠️' });
      await sync(g);
      if (g !== gen || !root) return;
      busy = false;
      if (!finished()) renderBoard();
      return;
    }
    if (g !== gen || !root) return;
    busy = false;
    game.hints = r.hints; game.mistakes = r.mistakes;
    save();
    ctx.sound.whoosh?.();
    note = 'Namig je na mizi, eno življenje manj.';
    render();
  }

  /* ---------------------------------------------------------------- poskus */
  async function submit() {
    if (busy || finished() || sel.length !== SIZE) return;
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
    game.found = r.found; game.tries = r.tries; game.hints = r.hints || game.hints; game.mistakes = r.mistakes; game.solved = r.solved; game.lost = r.lost;
    if (r.foundAt) game.foundAt = r.foundAt;
    if (r.groups) game.all = r.groups;
    save();
    if (r.kind === 'correct') {
      sel = [];
      ctx.sound.ding();
      setNote(r.solved ? '' : ['Zadetek! Skupina je zaklenjena.', `BAM! Ta ${WORD[SIZE]} drži.`, 'Točno! Naprej.'][game.found.length % 3]);
      render(r.group);
      if (r.solved) await win();
      return;
    }
    ctx.sound.buzz();
    setNote(r.lost ? 'Življenj je zmanjkalo. Takole so bile skupine:' : r.oneAway ? 'Ena manjka!' : ['Ne, to ni skupina.', 'Mimo! Poglej še enkrat.', 'Hm, ti nimajo nič skupnega.'][game.mistakes % 3]);
    if (r.lost) { render(); await lose(); return; }
    renderBoard();
    const grid = root.querySelector('.hd-gr__grid');
    if (grid && !reduced()) { grid.classList.add('shake'); timers.push(setTimeout(() => grid.classList.remove('shake'), 450)); }
    const hb = root.querySelector('.hd-gr__hearts');
    if (hb) { hb.innerHTML = hearts(); hb.setAttribute('aria-label', `Življenja: ${LIVES - game.mistakes} od ${LIVES}`); }
  }

  /* ---------------------------------------------------------------- konec */
  async function win() {
    ctx.sound.fanfare();
    powFx('POW!');
    ctx.ui.winFx?.('confetti');
    game.ms = game.startedAt ? Date.now() - game.startedAt : null;
    if (!ctx.archive) store.recordDay(ID, date, { solved: true, attempts: game.mistakes, hints: game.hints.length, gaveUp: false });
    if (!game.reported) { game.reported = true; save(); report(true); }
    await sleep(reduced() ? 100 : 700);
    if (!root) return;
    showEnd();
    ctx.onChange();
  }

  async function lose() {
    if (!ctx.archive) store.recordDay(ID, date, { solved: false, attempts: game.mistakes, hints: game.hints.length, gaveUp: false, lost: true });
    if (!game.reported) { game.reported = true; save(); report(false); }
    showEnd();
    ctx.onChange();
  }

  async function report(solved) {
    const { hub } = ctx;
    const n = game.mistakes, nohint = !game.hints.length;
    if (ctx.archive) { ctx.archive.onFinish({ mode: ID, solved, attempts: n, found: game.found }); return; }
    if (!solved) { hub.reportGame({ won: false, players: 1, daily: true }).catch(e => console.warn(e)); return; }
    try {
      await hub.submitScore(n, { seed: `${date}:${ID}`, meta: { mode: ID, ms: game.ms } });
      await hub.awardXp(G.xpFor({ solved: true, mistakes: n }, ID), MEGA ? 'herodle: mega' : 'herodle: skupine');
      hub.reportGame({ won: true, players: 1, score: n, daily: true })
        .then(() => hub.reportEvent('herodle:mode', 1))
        .then(() => hub.reportEvent(MEGA ? 'herodle:groups-mega' : 'herodle:groups', 1))
        .then(() => !MEGA && n === 0 && hub.reportEvent('herodle:groups-clean', 1))
        .then(() => !MEGA && nohint && hub.reportEvent('herodle:groups-nohint', 1))
        .catch(e => console.warn('[herodle] reportGame', e));
      await ctx.unlock('prvi-junak');
      if (MEGA) {
        await ctx.unlock('mega');
        if (n === 0 && nohint) await ctx.unlock('mega-brez-napake');
      } else {
        if (n === 0 && nohint) await ctx.unlock('brez-napake');
        if (game.found[0]?.level === 4) await ctx.unlock('kozmicna-prva');
        const days = Object.values(store.statsDays(ID)).filter(r => r?.solved).length;
        if (days >= 10) await ctx.unlock('skupinar');
      }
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
      <div class="hd-gr__share" aria-label="Poskusi">${G.shareRows(game.tries, groups, game.hints).map(r => `<div>${r}</div>`).join('')}</div>
      <p class="mg-small mg-muted">${game.hints.length ? `Namigov: ${game.hints.length} 💡 (vsak šteje kot napaka). ` : ''}Klikni ime lika v skupini za njegov dosje.</p>
      ${ctx.archive ? '' : `<div class="hd-end__next">${MEGA ? 'Nov mega izziv čez' : 'Nova uganka čez'} <b class="hd-cd">--:--:--</b></div>`}
      <div class="hd-end__btns">
        ${ctx.archive?.practice ? '<button type="button" class="mg-btn mg-btn--primary" data-act="practice">♾️ Nova uganka</button>'
          : '<button type="button" class="mg-btn mg-btn--primary" data-act="share">📤 Deli rezultat</button>'}
        ${ctx.archive ? '' : '<button type="button" class="mg-btn mg-btn--cyan" data-act="stats">📊 Statistika</button>'}
        ${next ? `<button type="button" class="mg-btn mg-btn--ghost" data-act="next">Naslednji način → ${next.icon} ${esc(next.label)}</button>` : ''}
        ${!ctx.archive && ctx.shareAll ? '<button type="button" class="mg-btn mg-btn--ghost" data-act="all">📋 Deli vse današnje</button>' : ''}
      </div>
    </section>${ctx.archive?.practice ? '' : '<section class="hd-panel hd-gd" id="grDay"></section>'}`;
    renderRows();
    renderGroupsDay(el.querySelector('#grDay'), { ...ctx, mode: ID, date, today: ctx.today || ctx.date, onData: d => { if (root) { day = d; renderRows(); } } });
    const cd = el.querySelector('.hd-cd');
    if (cd) countdown(cd, ctx.util, timers, MEGA ? 6 : 0);
    el.querySelector('[data-act="practice"]')?.addEventListener('click', () => { window.scrollTo({ top: 0, behavior: 'smooth' }); ctx.archive.onNext(); });
    el.querySelector('[data-act="share"]')?.addEventListener('click', () => shareOut(ctx.ui, G.shareText({
      date, solved: !!game.solved, mistakes: n, tries: game.tries, groups, hints: game.hints, mode: ID, archive: !!ctx.archive,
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
  function shareState(st, d) {
    const g = st.loadGame(ID, d);
    if (!(g.solved || g.lost)) return null;
    return { solved: !!g.solved, mistakes: g.mistakes | 0, hints: g.hints || [], mode: ID };
  }

  return { id: ID, label, icon, isSolved, isDone, currentPool, mount, unmount, shareState };
}
