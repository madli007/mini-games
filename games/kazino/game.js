/* =====================================================================
   KAZINO — predsoba in avtomat. Izid vedno izračuna strežnik (kazino_spin);
   ta datoteka ga samo prikaže. Brez offline načina (namenoma).
   ===================================================================== */
import { hub, ui } from '../../shared/hub.js';
import * as S from '../../shared/storage.js';
import { MACHINES, machine } from './machines/index.js';
import { winTier, isFree, pendingBonus } from './engine/core.js';
import { Reels } from './render/reels.js';
import { THEMES, DEFS } from './render/themes.js';
import { playBonus } from './render/bonus.js';
import { applyBackgrounds, upgradeIcon, hasArt, artOn, setArtOn } from './render/art.js';
import { sound } from './sound.js';

const $ = s => document.querySelector(s);
const esc = ui.esc, fmt = ui.coins;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const REPORT_EVERY = 25;      // hub.reportGame enkrat na toliko plačanih vrtljajev
const num1 = x => (x / 10).toLocaleString('sl-SI', { maximumFractionDigits: 1 });

let srv = null;               // { chips, stats, machines, states }
let M = null, reels = null;   // odprt avtomat
let bet = 10, busy = false, auto = 0, fast = !!S.load('kazino:fast', false);
let shown = 0, cycle = null;
let pool = 0, lastJackpot = null, poolAnim = 0;   // skupni jackpot

/* ------------------------------------------------------------------ zasloni */

function show(id) {
  for (const s of ['msg', 'lobby', 'machine']) $('#' + s).classList.toggle('mg-hidden', s !== id);
  $('#top').classList.toggle('mg-hidden', id === 'msg');
  $('#btnLobby').classList.toggle('mg-hidden', id !== 'machine');
  $('#top').classList.toggle('kz-top--machine', id === 'machine');
  window.scrollTo({ top: 0 });
  if (id !== 'machine') sound.scene(id === 'lobby' ? 'predsoba' : null);
}

function message(icon, title, text, retry = false) {
  $('#msg').innerHTML = `<div class="big">${icon}</div><h1 class="mg-title">${esc(title)}</h1><p class="mg-muted">${esc(text)}</p>
    ${retry ? '<button class="mg-btn mg-btn--primary" id="btnRetry">Poskusi znova</button>' : ''}`;
  $('#btnRetry')?.addEventListener('click', () => location.reload());
  show('msg');
}

/** Gumb za menjavo: v avtomatu na telefonu samo »+ 🎰«. */
function syncExchange() {
  const x = srv?.exchange, b = $('#btnExchange');
  b.classList.toggle('mg-hidden', !x);
  if (!x) return;
  const label = x.left > 0 ? `Zamenjaj ${fmt(x.coins)} 🪙 → ${fmt(x.chips)} 🎰` : 'Menjave so danes porabljene';
  b.innerHTML = `<span class="kz-ex__short" aria-hidden="true">+ 🎰</span><span class="kz-ex__long">${label}<small>danes še ${x.left} od ${x.per_day}</small></span>`;
  b.setAttribute('aria-label', `${label}, danes še ${x.left} od ${x.per_day}`);
  b.disabled = x.left <= 0 || busy || auto > 0 || !!document.querySelector('.kz-overlay');
}

async function exchange() {
  const x = srv?.exchange;
  if (!x || x.left <= 0 || busy || auto > 0) return;
  if (hub.coins < x.coins) { ui.toast(`Premalo kovancev — manjka še ${fmt(x.coins - hub.coins)} 🪙.`, { icon: '🪙' }); return; }
  const ok = await ui.modal({
    title: 'Menjava kovancev v žetone',
    html: `<p>Zamenjaš <b>${fmt(x.coins)} 🪙</b> za <b>${fmt(x.chips)} 🎰</b>. Imaš ${fmt(hub.coins)} 🪙, danes lahko menjaš še ${x.left}-krat.</p>
      <p class="mg-muted">Žetonov ni mogoče zamenjati nazaj v kovance.</p>`,
    actions: [{ label: 'Prekliči', value: false }, { label: 'Zamenjaj', value: true, kind: 'primary' }],
  });
  if (!ok || busy || auto > 0) return;
  busy = true;
  syncAll();
  try {
    const r = await hub.kazinoExchange();
    srv.chips = r.chips;
    srv.exchange = r.exchange;
    setChips(r.chips);
    sound.play('coins', 0.6);
    ui.toast(`Dobil si ${fmt(x.chips)} žetonov.`, { icon: '🎰' });
  } catch (e) {
    console.warn('kazino_exchange:', e.message);
    ui.toast(e.code === 'error' ? 'Ni povezave s strežnikom.' : e.message, { icon: '⚠️' });
    await reload();                       // menjava je morda uspela: stanje pove strežnik
  }
  busy = false;
  syncAll();
}

function syncAll() { if (M) sync(); else syncExchange(); }

function setChips(n) { shown = n; $('#chips').textContent = fmt(n); }

/** Števec, ki teče (skrit zavihek ga ne ustavi). */
async function countUp(el, to, ms) {
  const t0 = performance.now();
  for (let k = 0; ; k++) {
    const p = Math.min(1, (performance.now() - t0) / ms);
    el.textContent = fmt(to * (1 - (1 - p) ** 2));
    if (p >= 1 || skip.on) break;
    if (k % 3 === 0) sound.play('count');
    await sleep(33);
  }
  el.textContent = fmt(to);
}
const skip = { on: false };

/* ------------------------------------------------------------------ skupni jackpot */

/** Števec bazena teče do nove vrednosti (v predsobi in v glavi avtomata). */
async function setPool(n, animate = true) {
  if (n == null) return;
  const from = pool || n, id = ++poolAnim, t0 = performance.now();
  pool = n;
  for (;;) {
    const p = animate && from !== n ? Math.min(1, (performance.now() - t0) / 900) : 1;
    document.querySelectorAll('.kz-pool').forEach(el => { el.textContent = fmt(Math.round(from + (n - from) * p)); });
    if (p >= 1) return;
    await sleep(40);
    if (id !== poolAnim) return;
  }
}

function ago(iso) {
  const min = Math.max(0, Math.floor((Date.now() - new Date(iso)) / 60000));
  return min < 1 ? 'pravkar' : min < 60 ? `pred ${min} min` : min < 1440 ? `pred ${Math.floor(min / 60)} h` : `pred ${Math.floor(min / 1440)} d`;
}

/** Podatki vedno iz tabele; nov zadetek drugega igralca → obvestilo. */
function applyJackpot(j, notify = true) {
  if (!j) return;
  const fresh = notify && j.last && j.last.id !== lastJackpot?.id && j.last.id > (lastJackpot?.id || 0);
  lastJackpot = j.last;
  if (fresh && j.last.user_id !== hub.userId) {
    ui.toast(`${j.last.nickname} je zadel jackpot: ${fmt(j.last.amount)} žetonov!`, { icon: '💎', duration: 7000 });
    sound.play('jackpot', 0.5);
  }
  setPool(j.pool);
  $('#lastJp').innerHTML = j.last
    ? `<span>Zadnji jackpot:</span> ${ui.who(j.last, 'sm', { title: false, link: false })} <b>${fmt(j.last.amount)} žetonov</b> <span>${ago(j.last.created_at)}</span>`
    : '<span>Jackpota še ni zadel nihče.</span>';
}

async function refreshJackpot() {
  try { applyJackpot(await hub.kazinoJackpot()); } catch (e) { console.warn('kazino_jackpot:', e.message); }
}

/* ------------------------------------------------------------------ lestvica (s strežnika) */

const METRICS = [
  { id: 'win', label: 'Največji dobitek', keys: { week: 'week_win', all: 'win' }, show: v => fmt(v) + ' 🎰' },
  { id: 'mult', label: 'Množitelj', keys: { week: 'week_mult', all: 'mult' }, show: v => '×' + Number(v).toLocaleString('sl-SI') },
  { id: 'chips', label: 'Največ žetonov', keys: { now: 'chips', week: 'week_chips', all: 'max_chips' }, show: v => fmt(v) + ' 🎰' },
];
const PERIODS = { now: 'Zdaj', week: 'Ta teden', all: 'Ves čas' };
const board = { rows: null, metric: 'win', period: 'week' };

async function loadBoard() {
  try { board.rows = await hub.kazinoLeaderboard(); } catch (e) { board.rows = null; console.warn('kazino_leaderboard:', e.message); }
  renderBoard();
}

function renderBoard() {
  const m = METRICS.find(x => x.id === board.metric);
  if (!m.keys[board.period]) board.period = 'week';
  const key = m.keys[board.period];
  const tabs = (list, attr, on) => `<div class="mg-tabs" role="tablist">${list.map(([id, l]) => `<button type="button" class="mg-tab" role="tab" data-${attr}="${id}" aria-selected="${id === on}">${l}</button>`).join('')}</div>`;
  const rows = (board.rows || []).filter(r => +r[key] > 0).sort((a, b) => b[key] - a[key]).slice(0, 10);
  $('#board2').innerHTML = tabs(METRICS.map(x => [x.id, x.label]), 'metric', m.id)
    + tabs(Object.keys(m.keys).map(k => [k, PERIODS[k]]), 'period', board.period)
    + (!board.rows ? '<div class="mg-empty">Lestvice ni bilo mogoče naložiti.</div>'
      : !rows.length ? '<div class="mg-empty">Še ni rezultatov. Bodi prvi!</div>'
      : `<table class="mg-table"><tbody>${rows.map((r, i) => `<tr class="${r.user_id === hub.userId ? 'mg-me' : ''}"><td class="mg-rank">${i + 1}.</td><td>${ui.who(r)}</td><td class="mg-num">${m.show(r[key])}</td></tr>`).join('')}</tbody></table>`);
}

/* ------------------------------------------------------------------ predsoba */

function renderLobby() {
  const st = srv.stats || {};
  $('#mName').textContent = 'Avtomati';
  $('#cards').innerHTML = MACHINES.map(m => `<button type="button" class="kz-card" data-m="${m.id}">
      <svg viewBox="0 0 100 100" aria-hidden="true"><defs>${DEFS.replace(/id="kz/g, 'id="kl')}</defs>${THEMES[m.theme].symbols[m.cfg.wild].replace(/#kz/g, '#kl')}</svg>
      <span><b>${esc(m.name)}</b>${esc(m.desc)}<br>
      ${pendingBonus(srv.states[m.id]) ? '<span class="mg-badge mg-badge--pink">▶ Bonus čaka</span>' : isFree(srv.states[m.id]) ? `<span class="mg-badge mg-badge--pink">▶ Brezplačni vrtljaji: ${srv.states[m.id].freeSpins.left}</span>` : `<span class="mg-badge mg-badge--yellow">${m.cfg.lines.length} linij · ${m.cfg.cols}×${m.cfg.rows}</span>`}</span></button>`).join('')
    + '<div class="kz-card kz-card--soon"><div class="q">❔</div><span><b>Kmalu …</b>Nov avtomat je v izdelavi.</span></div>';
  for (const m of MACHINES) { const svg = $(`.kz-card[data-m="${m.id}"] svg`); if (svg) upgradeIcon(svg, THEMES[m.theme], m.cfg.symbols[m.cfg.wild]); }
  const row = (l, v) => `<div><span>${l}</span><b>${v}</b></div>`;
  $('#stats').innerHTML = row('Vrtljaji', fmt(st.spins)) + row('Brezplačni vrtljaji', fmt(st.free_spins))
    + row('Največji dobitek', fmt(st.biggest_win)) + row('Največji množitelj', '×' + Number(st.biggest_mult || 0).toLocaleString('sl-SI'))
    + row('Skupaj vloženo', fmt(st.wagered)) + row('Skupaj dobljeno', fmt(st.won))
    + row('Najboljši brezplačni', fmt(st.biggest_free)) + row('Bonusi', fmt(st.bonuses)) + row('Jackpoti', fmt(st.jackpots));
}

/* ------------------------------------------------------------------ avtomat */

const state = () => srv.states[M.id] || {};

async function openMachine(id) {
  const m = machine(id);
  if (!m) return;
  if (srv.machines[id] !== m.cfg.v) {
    message('🔄', 'Nova različica', 'Avtomat je bil posodobljen. Osveži stran.', true);
    return;
  }
  M = m;
  clearInterval(cycle);
  $('#mName').textContent = m.name;
  $('#win').innerHTML = `${m.cfg.lines.length} linij, dobitki od leve proti desni`;
  reels = new Reels($('#reels'), m.cfg, m.theme);
  applyBackgrounds($('#board'), THEMES[m.theme]);
  const saved = S.load('kazino:bet', 10);
  bet = m.cfg.bets.includes(saved) ? saved : m.cfg.bets[0];
  show('machine');
  sync();
  if (pendingBonus(state())) {
    busy = true;
    await bonus();
    busy = false;
    sync();
    return;
  }
  if (isFree(state())) {
    const fs = state().freeSpins;
    reels.setSticky(state().stickyWilds);
    await overlay({ title: 'Brezplačni vrtljaji', n: fs.left, text: `Nadaljuj, kjer si ostal. Množitelj ×${fs.mult}.`, button: 'Nadaljuj' });
    spin();
  }
}

/** Osveži kontrole in trak brezplačnih vrtljajev iz stanja. */
function sync() {
  const st = state(), fs = st.freeSpins, free = isFree(st);
  if (free) bet = st.bet;
  $('#bet').textContent = fmt(bet);
  $('#board').classList.toggle('is-free', free);
  reels.mode = free ? 'free' : 'base';
  reels.fast = fast;
  $('#free').innerHTML = free
    ? `<span>Preostalo <b>${fs.left}</b></span><span class="m">Množitelj <b>×${fs.mult}</b></span><span>Skupaj <b>${fmt(fs.won * st.bet / 10)}</b></span>`
    : `<span class="jp">💎 Jackpot <b class="kz-pool">${fmt(pool)}</b></span>`;
  const lock = busy || free || auto > 0;
  $('#betDown').disabled = lock || bet <= M.cfg.bets[0];
  $('#betUp').disabled = lock || bet >= M.cfg.bets.at(-1);
  $('#btnLobby').disabled = busy;
  const b = $('#btnSpin');
  b.disabled = !!document.querySelector('.kz-overlay');
  b.textContent = auto > 0 ? `Ustavi (${auto})` : busy ? 'Hitreje' : free ? 'Vrti (brezplačno)' : 'Vrti';
  b.classList.toggle('mg-btn--pink', auto > 0);
  b.classList.toggle('mg-btn--green', auto <= 0);
  $('#btnAuto').disabled = busy || free || auto > 0;
  $('#btnFast').setAttribute('aria-pressed', fast);
  syncSound();
  sound.scene(free ? 'prosti' : 'igra');
  syncExchange();
}

const SOUND = { vse: ['🔊', 'zvoki in glasba'], ucinki: ['🔉', 'zvoki brez glasbe'], nic: ['🔇', 'brez zvoka'] };
function syncSound() { const [icon, text] = SOUND[sound.mode], b = $('#btnSound'); b.textContent = icon; b.setAttribute('aria-label', 'Zvok: ' + text); b.title = 'Zvok: ' + text; }

/** Zaslon čez avtomat; vrne se ob kliku (ali po auto ms). */
function overlay({ title, n = null, text = '', button = null, cls = '', count = 0, autoMs = 0 }) {
  return new Promise(resolve => {
    const el = document.createElement('div');
    el.className = 'kz-overlay ' + cls;
    el.innerHTML = `<h2>${esc(title)}</h2>${n != null ? `<div class="n">${count ? '0' : esc(String(n))}</div>` : ''}<p>${esc(text)}</p>
      ${button ? `<button type="button" class="mg-btn mg-btn--primary mg-btn--big">${esc(button)}</button>` : ''}`;
    $('#board').appendChild(el);
    let done = false;
    const close = () => { if (done) return; done = true; skip.on = false; el.remove(); sync(); resolve(); };
    sync();
    if (button) el.querySelector('button').addEventListener('click', () => { sound.play('click'); close(); });
    else el.addEventListener('click', () => { if (skip.on || !count) close(); else skip.on = true; });
    el.activate = () => (button ? el.querySelector('button').click() : el.click());
    if (count) countUp(el.querySelector('.n'), count, autoMs ? autoMs * 0.6 : 1200).then(() => { if (autoMs) setTimeout(close, skip.on ? 600 : autoMs * 0.4); });
    else if (autoMs) setTimeout(close, autoMs);
  });
}

/** Bonus z izbiro: zaslon iz stanja, vsak klik je klic strežnika. */
async function bonus() {
  const st = state();
  auto = 0;
  const done = playBonus($('#board'), st.pickBonus, {
    bet: st.bet, sound, onClose: sync,
    async reveal(i) {
      try {
        const r = await hub.kazinoBonusReveal(M.id, i);
        srv.stats = r.stats;
        srv.states[M.id] = r.state;
        srv.chips = r.chips;
        if (r.done) setChips(r.chips);
        bonusRewards(r);
        return r;
      } catch (e) {
        console.warn('kazino_bonus_reveal:', e.message);
        ui.toast(e.code === 'error' ? 'Ni povezave s strežnikom.' : e.message, { icon: '⚠️' });
        // odgovor se je morda izgubil: če se je stanje na strežniku spremenilo, nariši na novo
        const before = JSON.stringify(state());
        return await reload() && JSON.stringify(state()) !== before ? { lost: true } : null;
      }
    },
  });
  sync();
  const r = await done;
  if (r.lost && pendingBonus(state())) return bonus();
}

function bonusRewards(r) {
  if (r.units && r.best) hub.unlock('polna-skrinja');
  if (!r.done) return;
  hub.unlock('bonus');
  hub.reportEvent('kazino:bonus');
  hub.awardXp(25, 'kazino: bonus');
}

async function callSpin() {
  for (let k = 0; ; k++) {
    try { return await hub.kazinoSpin(M.id, bet); } catch (e) {
      if (e.code === 'too_fast' && k < 2) { await sleep(600); continue; }
      throw e;
    }
  }
}

async function spin() {
  if (busy || !M || document.querySelector('.kz-overlay')) return;
  const free = isFree(state());
  if (!free && shown < bet) {
    auto = 0;
    await reload();                       // morda je že nov dan (dnevni dvig)
    if (shown < bet) { ui.toast(shown < M.cfg.bets[0] ? (srv.exchange?.left > 0 ? 'Zmanjkalo je žetonov. Zamenjaj kovance ali počakaj na jutrišnje.' : 'Zmanjkalo je žetonov. Jutri dobiš nove.') : 'Premalo žetonov za ta vložek.', { icon: '🎰' }); sync(); return; }
  }
  busy = true;
  clearInterval(cycle);
  $('#win').innerHTML = '';
  if (!free) { setChips(shown - bet); sound.play('bet'); }
  sound.play('spin');
  const before = reels.grid;
  reels.setSticky(free ? state().stickyWilds : []);
  reels.start();
  sync();

  let r;
  try { r = await callSpin(); } catch (e) {
    console.warn('kazino_spin:', e.message);
    reels.show(before);
    auto = 0;
    await reload();                       // vrtljaj je morda uspel: stanje pove strežnik
    ui.toast(e.code === 'error' ? 'Ni povezave s strežnikom.' : e.message, { icon: '⚠️' });
    busy = false;
    sync();
    return;
  }

  await reels.land(r.raw, {
    onStop(c, sc) { sound.play(sc ? 'scatter' : 'stop', 0.7); },
    onTension() { sound.play('tension'); },
  });
  const ev = t => r.events.filter(e => e.type === t);
  for (const e of ev('expand')) { sound.play('expand'); await reels.expand(e.reel); }
  if (r.cost) srv.stats = r.stats; else srv.stats = { ...srv.stats, ...r.stats };
  srv.chips = r.chips;
  srv.states[M.id] = r.state;
  // prekrivki ostanejo do naslednjega vrtljaja, mreža pod njimi je končna
  reels.grid = r.grid;
  if (r.refill > 0) ui.toast(`Dnevni žetoni: +${fmt(r.refill)}`, { icon: '🎰' });

  await celebrate(r, free, ev('scatter')[0] || ev('bonusStart')[0]);
  if (r.jackpot) {
    auto = 0;
    sound.fanfare('jackpot');
    await overlay({ title: 'Skupni jackpot!', n: 0, count: r.jackpot, text: 'Cel bazen je tvoj!', cls: 'kz-overlay--epic', button: 'Vzemi' });
  }
  setPool(r.pool);
  setChips(r.chips);
  rewards(r, ev);

  if (pendingBonus(r.state)) {
    auto = 0;
    sound.play('free');
    await overlay({ title: 'Bonus!', n: '🧰🧰🧰', text: 'Tri skrinje odprejo Zaklade Triglava.', button: 'Izberi kamne' });
    await bonus();
  }
  const start = ev('freeStart')[0], end = ev('freeEnd')[0];
  if (start) {
    auto = 0;
    sound.play('free');
    await overlay({ title: 'Brezplačni vrtljaji', n: start.spins, text: 'Vsak dobitek poveča množitelj (do ×10). Zlatorogi ostanejo na mestu.', button: 'Začni' });
  }
  for (const e of ev('retrigger')) { sound.play('free'); ui.toast(`Še ${e.spins} brezplačnih vrtljajev!`, { icon: '📯' }); }
  if (end) {
    sound.fanfare(winTier(end.won / 10)?.id || 'win');
    const won = end.won * r.bet / 10;
    await overlay({
      title: end.capped ? 'Najvišji možni dobitek!' : 'Konec brezplačnih', n: won, count: won,
      text: `Skupaj v brezplačnih vrtljajih: ${fmt(won)} (${end.spins} vrtljajev, ×${num1(end.won)})`, button: 'Naprej',
    });
    reels.setSticky([]);
    reels.show(r.grid);
  }
  busy = false;
  if (auto > 0) {
    auto--;
    if (winTier(r.units / 10)) auto = 0;
  }
  sync();
  if (isFree(state()) || auto > 0) {
    await sleep(r.win ? (fast ? 350 : 800) : (fast ? 120 : 300));
    if (!busy && !$('#machine').classList.contains('mg-hidden') && (isFree(state()) || auto > 0)) spin();
  }
}

/** Dobitne linije, števec in stopnja velikega dobitka. */
async function celebrate(r, free, scatter) {
  if (!r.win && !scatter) { if (free) $('#win').textContent = 'Brez dobitka'; return; }
  const cells = scatter?.cells || [];
  reels.highlight(r.lines, cells);
  const tier = winTier(r.units / 10), win = r.win - (r.jackpot || 0);
  if (!win) return;                       // samo skrinje ali jackpot (ima svoj zaslon)
  const mult = r.mult > 1 ? ` (×${r.mult})` : '';
  $('#win').innerHTML = `<span>Dobitek${mult}: <b>${fmt(win)}</b></span>`;
  if (tier) {
    if (r.jackpot) sound.play(tier.id); else sound.fanfare(tier.id);       // ob jackpotu fanfara pripada njemu
    await sleep(fast ? 250 : 700);
    await overlay({ title: tier.name, n: 0, count: win, text: `×${num1(r.units)} vložka`, cls: 'kz-overlay--' + tier.id, autoMs: { big: 2600, mega: 3800, epic: 5200 }[tier.id] * (fast ? 0.6 : 1) });
  } else {
    sound.play('win');
    await countUp($('#win b'), win, fast ? 200 : 600);
  }
  sound.play('coins', 0.6);
  if (r.lines.length > 1) {               // linije kroži, dokler igralec ne zavrti znova
    let i = -1;
    cycle = setInterval(() => { i = i + 1 >= r.lines.length ? -1 : i + 1; reels.highlight(r.lines, cells, i); }, 900);
  }
}

/** XP, naloge in dosežki na podlagi strežniškega izida. */
function rewards(r, ev) {
  if (r.cost) {
    if (r.stats.spins === 1 || r.stats.spins % REPORT_EVERY === 0) hub.unlock('prvi-vrtljaj');
    if (r.stats.spins % REPORT_EVERY === 0) {
      hub.reportGame({ won: false, players: 1 });
      hub.awardXp(5, 'kazino: 25 vrtljajev');
    }
  }
  if (ev('freeStart').length) {
    hub.unlock('brezplacni');
    hub.reportEvent('kazino:free');
  }
  if (r.units >= 400) hub.unlock('mega');
  if (r.mode === 'free' && r.mult >= 10 && r.units > 0) hub.unlock('x10');
  if (r.jackpot) hub.unlock('jackpot');
  if (ev('freeEnd').length) hub.awardXp(25, 'kazino: brezplačni vrtljaji');
}

/* ------------------------------------------------------------------ pravila */

function rules() {
  const { cfg, names } = M;
  const fs = cfg.features.find(f => f.type === 'freeSpins');
  const pb = cfg.features.find(f => f.type === 'pickBonus'), jp = cfg.features.find(f => f.type === 'jackpot');
  const val = u => fmt(u * bet / 10);
  const pays = cfg.pays.map((p, s) => (p.length ? `<div>${Reels.icon(s)}<span><b>${esc(names[s])}</b><br>${p.map((u, n) => (u ? `${n}× <b>${val(u)}</b>` : '')).filter(Boolean).reverse().join('<br>')}</span></div>` : '')).reverse().join('');
  const lines = cfg.lines.map((l, i) => `<span>${i + 1}<i style="grid-template-columns:repeat(${cfg.cols},1fr)">${Array.from({ length: cfg.rows * cfg.cols }, (_, k) => `<u class="${l[k % cfg.cols] === Math.floor(k / cfg.cols) ? 'on' : ''}"></u>`).join('')}</i></span>`).join('');
  return ui.modal({
    title: M.name, wide: true, html: `<div class="mg-stack">
      <p style="margin:0">Izplačila v žetonih pri vložku <b>${fmt(bet)}</b>. Enaki simboli v vrsti od leve na eni od ${cfg.lines.length} linij. Dobitki linij se seštejejo.</p>
      <div class="kz-pay">${pays}
        <div>${Reels.icon(cfg.wild)}<span><b>${esc(names[cfg.wild])} (wild)</b><br>Na kolutih 2–4. Razširi se čez cel kolut in nadomesti vse razen zlatega roga.</span></div>
        <div>${Reels.icon(cfg.scatter)}<span><b>${esc(names[cfg.scatter])}</b><br>${[3, 4, 5].map(n => `${n}× <b>${val(fs.pays[n])}</b> in ${fs.awards[n]} vrtljajev`).join('<br>')}</span></div>
        <div>${Reels.icon(cfg.bonus)}<span><b>${esc(names[cfg.bonus])}</b><br>Na kolutih 1, 3 in 5 hkrati odpre bonus.</span></div></div>
      <div><b>Brezplačni vrtljaji</b><ul style="margin:4px 0">
        <li>Vložek ostane tisti, ki je sprožil funkcijo.</li>
        <li>Množitelj se začne pri ×1 in po vsakem dobitku zraste za 1, do ×${fs.maxMult}.</li>
        <li>Zlatorogi ostanejo na mestu do konca.</li>
        <li>3 ali več zlatih rogov doda še ${fs.retrigger} vrtljajev.</li>
        <li>Trakovi so drugačni kot v osnovni igri. Največ ${fmt(fs.maxWin / 10)}× vložek v eni funkciji.</li></ul></div>
      <div><b>Bonus Zakladi Triglava</b><ul style="margin:4px 0">
        <li>Izbereš ${pb.picks} od ${pb.stones.length} kamnov. Nagrade: ${[...new Set(pb.stones.filter(Boolean))].sort((a, b) => a - b).map(val).join(', ')}.</li>
        <li>En kamen doda izbiro. V brezplačnih vrtljajih bonusa ni.</li>
        <li>Znesek določi strežnik že ob sprožitvi. Kateri kamen izbereš, ga ne spremeni.</li></ul></div>
      <div><b>Skupni jackpot</b><ul style="margin:4px 0">
        <li>${jp.rate} % vsakega plačanega vložka gre v skupni bazen. Začne se pri ${fmt(jp.start)}.</li>
        <li>Zadene lahko vsak plačan vrtljaj. Dvakrat večji vložek ima dvakrat večjo možnost (pri ${fmt(bet)}: približno 1 na ${fmt(Math.round(4294967296 / (bet * jp.perChip) / 1000) * 1000)}).</li></ul></div>
      <div><b>Linije</b><div class="kz-linemap">${lines}</div></div>
      ${hasArt(THEMES[M.theme]) ? `<div class="kz-artset"><b>Grafika</b> <span class="mg-row" role="group" aria-label="Grafika">
        <button type="button" class="mg-btn mg-btn--small" data-art="1" aria-pressed="${artOn()}">Slike</button>
        <button type="button" class="mg-btn mg-btn--small" data-art="0" aria-pressed="${!artOn()}">Klasična</button></span></div>` : ''}
      <p class="mg-small mg-muted" style="margin:0">Izid izžreba strežnik. Dolgoročno avtomat vrne približno 95–96 % vložkov. Žetoni nimajo denarne vrednosti.</p></div>`,
    onOpen: box => box.querySelectorAll('[data-art]').forEach(b => b.addEventListener('click', () => {
      setArtOn(b.dataset.art === '1');
      box.querySelectorAll('[data-art]').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
      reels.applyArt();
      applyBackgrounds($('#board'), THEMES[M.theme]);
    })),
  });
}

/* ------------------------------------------------------------------ zagon */

async function reload() {
  try {
    srv = await hub.kazinoState();
    setChips(srv.chips);
    applyJackpot(srv.jackpot, lastJackpot !== null);
    syncExchange();
    if (srv.refill > 0) ui.toast(`Dnevni žetoni: +${fmt(srv.refill)}`, { icon: '🎰', duration: 4000 });
    return true;
  } catch (e) { console.warn('kazino_state:', e.message); return false; }
}

function step(d) {
  const i = M.cfg.bets.indexOf(bet) + d;
  if (busy || isFree(state()) || auto > 0 || !M.cfg.bets[i]) return;
  bet = M.cfg.bets[i];
  S.save('kazino:bet', bet);
  sound.play('click');
  sync();
}

function press() {
  sound.unlock();
  const o = document.querySelector('.kz-overlay');
  if (o) { o.activate(); return; }
  if (auto > 0) { auto = 0; sync(); return; }
  if (busy) { reels.hurry = true; skip.on = true; setTimeout(() => { skip.on = false; }, 400); return; }
  spin();
}

async function main() {
  await hub.init({ gameId: 'kazino', requireProfile: false });
  ui.header({ title: 'Kazino' });
  if (hub.offline) { message('🔌', 'Kazino deluje samo s povezavo' + (hub.guest ? ' in profilom' : ''), hub.guest ? 'Žetone in izide hrani strežnik, zato kot gost Kazino ni na voljo.' : 'Žetone in izide hrani strežnik, zato offline način tu ni na voljo.'); return; }
  if (hub.device) { message('📺', 'Kazino ni za zaslon', 'Naprava (TV) nima žetonov. Igraj na svojem telefonu.'); return; }
  if (!hub.profile) await ui.profileModal({ required: true });
  if (!await reload()) { message('⚠️', 'Strežnik ni dosegljiv', 'Žetonov ni bilo mogoče naložiti.', true); return; }

  $('#cards').addEventListener('click', e => { const b = e.target.closest('[data-m]'); if (b) { sound.unlock(); openMachine(b.dataset.m); } });
  $('#btnLobby').addEventListener('click', async () => {
    if (busy) return;
    auto = 0;
    clearInterval(cycle);
    document.querySelectorAll('.kz-overlay').forEach(x => x.remove());
    await reload();
    M = null;
    renderLobby();
    loadBoard();
    show('lobby');
  });
  $('#board2').addEventListener('click', e => {
    const b = e.target.closest('.mg-tab');
    if (!b) return;
    if (b.dataset.metric) board.metric = b.dataset.metric; else board.period = b.dataset.period;
    renderBoard();
  });
  $('#btnExchange').addEventListener('click', exchange);
  $('#btnSpin').addEventListener('click', press);
  $('#betDown').addEventListener('click', () => step(-1));
  $('#betUp').addEventListener('click', () => step(1));
  $('#btnFast').addEventListener('click', () => { fast = !fast; S.save('kazino:fast', fast); sync(); });
  $('#btnInfo').addEventListener('click', rules);
  $('#btnSound').addEventListener('click', () => { sound.next(); sound.unlock(); syncSound(); ui.toast('Zvok: ' + SOUND[sound.mode][1], { icon: SOUND[sound.mode][0] }); });
  $('#btnAuto').addEventListener('click', async () => {
    if (busy || auto) return;
    const n = await ui.modal({
      title: 'Samodejno vrtenje', html: '<p>Ustavi se ob brezplačnih vrtljajih, bonusu, jackpotu, velikem dobitku ali ko zmanjka žetonov.</p>',
      actions: [10, 25, 50].map(v => ({ label: String(v), value: v, kind: 'green' })),
    });
    if (!n || busy || !M) return;
    auto = n;
    spin();
  });
  document.addEventListener('keydown', e => {
    if (e.code !== 'Space' || $('#machine').classList.contains('mg-hidden') || document.querySelector('.mg-modal-back')) return;
    e.preventDefault();
    if (!e.repeat) press();
  });
  renderLobby();
  syncSound();
  show('lobby');
  loadBoard();
  hub.onKazinoJackpot(refreshJackpot);
  setInterval(() => { if (!document.hidden) refreshJackpot(); }, 30000);
}

main().catch(e => { console.error(e); message('⚠️', 'Napaka', 'Kazina ni bilo mogoče naložiti.', true); });
