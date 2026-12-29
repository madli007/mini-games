/* =====================================================================
   HERODLE — Vadba ♾️ (prompt 42): neomejeno naključnih ugank, LOKALNO
   (logic.compare / stepGuess + hints.js), brez Supabase RPC-jev za lik.

   Uporabi obstoječe module načinov po poti arhiva (ctx.archive = { …, practice: true }),
   shramba je store.practiceView() (trenutna uganka v practice-cur).
   Ne šteje za lestvico, niz, dnevno statistiko in popolni dan; šteje za Herodex (🥉), naloge
   (herodle:practice) in XP (3 na rešeno, največ 30 na dan).
   Lik se ne ponovi v zadnjih 20 ugankah istega načina (practice-recent).
   ===================================================================== */
import * as C from './collection.js';
import { compare, cmpOpts, poolLabel, modeLabel, isHintMode, FAME_LABEL, POOLS, isNewMode, hintEntry, opisPool, silhouettePool, isPuzzleMode, PUZZLE_MODES, modeIcon, ODDONE_MODE_ID, TIMELINE_MODE_ID, MEGA_MODE_ID } from './logic.js';
import * as G from './groups.js';
import * as O from './oddone.js';
import * as T from './timeline.js';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const MODE_META = { klasika: { icon: '🧩', label: 'Klasika' }, emoji: { icon: '😶‍🌫️', label: 'Emoji' }, kostum: { icon: '🎨', label: 'Kostum' }, dosje: { icon: '🗂️', label: 'Dosje' }, opis: { icon: '💬', label: 'Opis' }, silhueta: { icon: '👤', label: 'Silhueta' }, skupine: { icon: '👥', label: 'Skupine' } };
/** Uganke brez lika dneva: opis naključne uganke in generator iz seeda vadbe. */
const PUZZLE_TXT = { [G.MODE_ID]: 'naključna mreža 16 likov', [G.MEGA_ID]: '5×5, naključna mreža 25 likov', [ODDONE_MODE_ID]: '5 naključnih rund', [TIMELINE_MODE_ID]: '5 naključnih likov (strip ali MCU)' };
export function practicePuzzle(mode, heroes, seed, date) {
  if (mode === ODDONE_MODE_ID) return O.generate(heroes, seed, date);
  if (mode === TIMELINE_MODE_ID) return T.generate(heroes, seed, date, { key: seed.charCodeAt(seed.length - 1) % 2 ? 'mcu' : 'comic' });
  return G.generate(heroes, seed, date, mode);
}
const DEF = { mode: 'klasika', pool: 'klasika', fame: 0, onlyNew: false };

/**
 * @param {{hub, ui, store, heroes, byId, herodex, unlock, modes:any[], klasika:any, today:()=>string,
 *          ctxFor:()=>object, mountPuzzle:(mod, ctx, bannerHtml:string, bind:(el:HTMLElement)=>void)=>void, exit:()=>void}} host
 */
export function createPractice(host) {
  const { hub, ui, store, heroes, byId, herodex } = host;

  const cfgOf = () => ({ ...DEF, ...(store.getSettings().practice || {}) });
  // prompt 67: podatki Opisa in Silhuete (dinamično) in njuna bazena
  let extra = null;
  async function ensureExtra() {
    if (!extra) {
      const [{ DESCRIPTIONS }, { SIL }] = await Promise.all([import('./descriptions.js'), import('./silhouettes.js')]);
      extra = { DESCRIPTIONS, SIL, allow: { opis: new Set(opisPool(heroes, DESCRIPTIONS)), silhueta: new Set(silhouettePool(heroes, SIL)) } };
    }
    return extra;
  }
  const allowFor = cfg => (isNewMode(cfg.mode) && extra ? extra.allow[cfg.mode] : null);
  const modeKey = cfg => (cfg.mode === 'klasika' ? cfg.pool : cfg.mode);
  const isPuzzle = cfg => isPuzzleMode(cfg.mode);
  const cfgText = cfg => isPuzzle(cfg) ? `${modeIcon(cfg.mode)} ${modeLabel(cfg.mode)} · ${PUZZLE_TXT[cfg.mode]}` : `${MODE_META[cfg.mode].icon} ${MODE_META[cfg.mode].label} · ${esc(poolLabel(cfg.pool))} · ${+cfg.fame ? '🌶️'.repeat(+cfg.fame) : '🌶️ vse'}${cfg.onlyNew ? ' · samo neodkriti' : ''}`;

  /** Okno z izbiro načina, bazena, prepoznavnosti in »samo neodkriti«. */
  async function openSetup() {
    try { await ensureExtra(); } catch (e) { console.warn('[herodle] vadba', e); }
    const cur = store.practiceCurrent();
    const unfinished = cur && !cur.done && (byId.has(cur.heroId) || (isPuzzleMode(cur.cfg?.mode) && cur.seed));
    const c = cfgOf();
    const counter = store.practiceCounter();
    const xpToday = counter?.day === host.today() ? counter.xp | 0 : 0;
    const solvedToday = counter?.day === host.today() ? counter.solved | 0 : 0;
    const v = await ui.modal({
      title: '♾️ Vadba',
      html: `<div class="hd-prac mg-stack">
        <p class="mg-small mg-muted">Neomejeno naključnih ugank. Ne šteje za lestvico, niz in statistiko — šteje pa za 📖 Herodex (🥉), naloge in XP
          (${C.XP_PRACTICE} na rešeno, največ ${C.XP_PRACTICE_DAY} na dan · danes ${xpToday}/${C.XP_PRACTICE_DAY} XP, rešenih ${solvedToday}).</p>
        <div><span class="mg-label">Način</span><div class="hd-prac__opts" data-g="mode">${C.PRACTICE_MODES.map(m => `<button type="button" class="hd-prac__opt" data-v="${m}" aria-pressed="${c.mode === m}"><span aria-hidden="true">${MODE_META[m].icon}</span> ${esc(MODE_META[m].label)}</button>`).join('')}
          ${PUZZLE_MODES.map(m => `<button type="button" class="hd-prac__opt" data-v="${m.id}" aria-pressed="${c.mode === m.id}"><span aria-hidden="true">${m.icon}</span> ${esc(m.label)}${m.id === MEGA_MODE_ID ? ' 5×5' : ''}</button>`).join('')}</div></div>
        <div><span class="mg-label">Bazen</span><div class="hd-prac__opts" data-g="pool">${POOLS.map(p => `<button type="button" class="hd-prac__opt" data-v="${p.id}" aria-pressed="${c.pool === p.id}">${esc(p.label)}</button>`).join('')}</div></div>
        <div><span class="mg-label">Prepoznavnost</span><div class="hd-prac__opts" data-g="fame">${[0, 1, 2, 3].map(x => `<button type="button" class="hd-prac__opt" data-v="${x}" aria-pressed="${+c.fame === x}">${x ? `${'🌶️'.repeat(x)} <small>${esc(FAME_LABEL[x])}</small>` : 'Vse'}</button>`).join('')}</div></div>
        <label class="mg-check"><input type="checkbox" id="pracNew" ${c.onlyNew ? 'checked' : ''}><span>📖 <b>Samo neodkriti iz Herodexa</b></span></label>
        <p class="mg-small mg-muted hd-prac__n" aria-live="polite"></p>
      </div>`,
      actions: [
        { label: 'Zapri', value: null },
        ...(unfinished ? [{ label: '↩ Nadaljuj trenutno', value: 'resume' }] : []),
        { label: '♾️ Nova uganka', value: 'new', kind: 'primary' },
      ],
      onOpen: box => {
        const count = () => {
          if (isPuzzle(c)) { box.querySelector('.hd-prac__n').textContent = `${modeLabel(c.mode)}: ${PUZZLE_TXT[c.mode]}` + ' (bazen, prepoznavnost in »samo neodkriti« ne veljajo).'; return; }
          const { list } = C.practiceCandidates(heroes, { ...c, coll: herodex.collection(), recent: [], allow: allowFor(c) });
          box.querySelector('.hd-prac__n').textContent = list.length ? `Na voljo ${list.length} likov.` : 'S temi nastavitvami ni nobenega lika — izberi drugače.';
        };
        box.querySelectorAll('.hd-prac__opts[data-g] .hd-prac__opt[data-v]').forEach(b => b.addEventListener('click', () => {
          const g = b.parentElement.dataset.g;
          c[g] = g === 'fame' ? +b.dataset.v : b.dataset.v;
          b.parentElement.querySelectorAll('.hd-prac__opt').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
          count();
        }));
        box.querySelector('#pracNew').addEventListener('change', e => { c.onlyNew = e.target.checked; count(); });
        count();
      },
    });
    if (v === 'resume') { mount(cur); return; }
    if (v !== 'new') return;
    store.setSettings({ practice: { mode: c.mode, pool: c.pool, fame: +c.fame, onlyNew: !!c.onlyNew } });
    await start(cfgOf());
  }

  /** Nova uganka s trenutnimi nastavitvami. */
  async function start(cfg = cfgOf()) {
    if (isPuzzle(cfg)) {
      const seed = `vadba:${Date.now().toString(36)}:${Math.random().toString(36).slice(2, 10)}`;
      const cur = { cfg, heroId: null, seed, date: host.today(), game: null, done: false, at: Date.now() };
      store.setPracticeCurrent(cur);
      await mount(cur);
      return;
    }
    const key = modeKey(cfg);
    const recent = store.practiceRecent();
    if (isNewMode(cfg.mode)) await ensureExtra();
    const { list, relaxed } = C.practiceCandidates(heroes, { ...cfg, coll: herodex.collection(), recent: recent[key] || [], allow: allowFor(cfg) });
    const hero = C.pickPractice(list);
    if (!hero) {
      ui.toast(cfg.onlyNew ? 'V tem izboru so vsi liki že odkriti — izklopi »Samo neodkriti«.' : 'S temi nastavitvami ni nobenega lika.', { icon: '♾️', duration: 4000 });
      openSetup();
      return;
    }
    if (relaxed) ui.toast('Vse like tega izbora si nedavno že imel — prihaja najstarejši.', { icon: '♾️' });
    store.setPracticeRecent(C.pushRecent(recent, key, hero.id));
    const cur = { cfg, heroId: hero.id, game: null, done: false, at: Date.now() };
    store.setPracticeCurrent(cur);
    await mount(cur);
  }

  /** Odpri uganko vadbe (novo ali nadaljevano) prek modula načina. */
  async function mount(cur) {
    const cfg = { ...DEF, ...cur.cfg };
    const hero = byId.get(cur.heroId);
    if (!hero && !(isPuzzle(cfg) && cur.seed)) { store.setPracticeCurrent(null); return start(cfg); }
    const date = host.today();
    const view = store.practiceView();
    const base = { ...host.ctxFor(), store: view, date };
    const onFinish = r => finished(r);
    const onNext = () => start(cfgOf());
    let mod, c;
    if (isPuzzle(cfg)) {
      const puzzle = practicePuzzle(cfg.mode, heroes, cur.seed, cur.date || date);
      mod = host.modes.find(m => m.id === cfg.mode);
      c = { ...base, archive: { date, mode: cfg.mode, puzzle, practice: true, onFinish, onNext } };
    } else if (isHintMode(cfg.mode)) {
      const { HINTS } = await import('./hints.js');
      const x = isNewMode(cfg.mode) ? await ensureExtra() : {};
      mod = host.modes.find(m => m.id === cfg.mode);
      c = { ...base, archive: { date, mode: cfg.mode, heroId: hero.id, entry: hintEntry(cfg.mode, hero.id, { HINTS, ...x }), hero, practice: true, onFinish, onNext } };
    } else {
      mod = host.klasika;
      const local = {
        async check(m, _d, id) {
          const g = byId.get(id);
          const res = compare(g, hero, cmpOpts(m));
          return g.id === hero.id ? { solved: true, result: res, heroId: hero.id } : { solved: false, result: res };
        },
        async giveUp() { return hero.id; },
      };
      c = { ...base, daily: local, archive: { date, mode: cfg.pool, practice: true, onFinish, onNext } };
    }
    const banner = `<div class="hd-archbar hd-pracbar"><span>♾️ <b>Vadba</b> · ${cfgText(cfg)}</span>
      <span class="hd-pracbar__btns"><button type="button" class="mg-btn mg-btn--small mg-btn--cyan" data-p="new">♾️ Nova uganka</button>
      <button type="button" class="mg-btn mg-btn--small mg-btn--ghost" data-p="set" aria-label="Nastavitve vadbe" title="Nastavitve vadbe">⚙️</button>
      <button type="button" class="mg-btn mg-btn--small mg-btn--ghost" data-p="back">← Današnje uganke</button></span></div>`;
    host.mountPuzzle(mod, c, banner, el => {
      el.querySelector('[data-p="new"]').addEventListener('click', () => start(cfgOf()));
      el.querySelector('[data-p="set"]').addEventListener('click', openSetup);
      el.querySelector('[data-p="back"]').addEventListener('click', host.exit);
    });
  }

  /** Konec uganke v vadbi: Herodex, XP z dnevno mejo, naloge, reportGame (daily: false). */
  async function finished({ solved, attempts, found, seen }) {
    const cur = store.practiceCurrent();
    if (!cur || cur.done) return;
    store.setPracticeCurrent({ ...cur, done: true });
    const cfg = { ...DEF, ...cur.cfg };
    const today = host.today();
    try {
      if (isPuzzle(cfg) && !G.isGroupsMode(cfg.mode)) {
        // Vsiljivec, Trak: liki so le 👁️ videni
        for (const id of seen || []) herodex.record(id, { t: C.TIER.SEEN, d: today, m: cfg.mode, n: null, src: 'vadba' });
      } else if (isPuzzle(cfg)) {
        // vsaka najdena skupina doda svoje like kot 🥉
        const done = found || [];
        for (const g of done) for (const id of g.ids || []) herodex.record(id, { t: C.TIER.BRONZE, d: today, m: cfg.mode, n: null, src: 'vadba' });
      } else herodex.record(cur.heroId, { t: solved ? C.TIER.BRONZE : C.TIER.SEEN, d: today, m: modeKey(cfg), n: attempts || null, src: 'vadba' });
      await hub.reportGame({ won: !!solved, players: 1, score: solved ? attempts : null, daily: false });
      if (!solved) return;
      await host.onHero?.(cur.heroId);   // sezona: lik teme
      const { grant, state } = C.practiceXp(store.practiceCounter(), today);
      store.setPracticeCounter(state);
      if (grant) await hub.awardXp(grant, 'herodle: vadba');
      else ui.toast(`Dnevna meja XP vadbe (${C.XP_PRACTICE_DAY}) je dosežena — naloge in Herodex še štejejo.`, { icon: '♾️', duration: 3500 });
      await hub.reportEvent('herodle:practice', 1);
      if (state.solved >= 10) await host.unlock('vadba-10');
    } catch (e) { console.warn('[herodle] vadba', e); }
  }

  return { openSetup, start, mount, label: modeLabel };
}
