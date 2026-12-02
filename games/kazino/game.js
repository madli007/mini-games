/* =====================================================================
   KAZINO — predsoba in avtomat. Izid vedno izračuna strežnik (kazino_spin);
   ta datoteka ga samo prikaže. Brez offline načina (namenoma).
   ===================================================================== */
import { hub, ui } from '../../shared/hub.js';
import * as S from '../../shared/storage.js';
import { MACHINES, machine } from './machines/index.js';
import { winTier, isFree } from './engine/core.js';
import { Reels } from './render/reels.js';
import { THEMES, DEFS } from './render/themes.js';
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

/* ------------------------------------------------------------------ zasloni */

function show(id) {
  for (const s of ['msg', 'lobby', 'machine']) $('#' + s).classList.toggle('mg-hidden', s !== id);
  $('#top').classList.toggle('mg-hidden', id === 'msg');
  $('#btnLobby').classList.toggle('mg-hidden', id !== 'machine');
  window.scrollTo({ top: 0 });
}

function message(icon, title, text, retry = false) {
  $('#msg').innerHTML = `<div class="big">${icon}</div><h1 class="mg-title">${esc(title)}</h1><p class="mg-muted">${esc(text)}</p>
    ${retry ? '<button class="mg-btn mg-btn--primary" id="btnRetry">Poskusi znova</button>' : ''}`;
  $('#btnRetry')?.addEventListener('click', () => location.reload());
  show('msg');
}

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

/* ------------------------------------------------------------------ predsoba */

function renderLobby() {
  const st = srv.stats || {};
  $('#mName').textContent = 'Avtomati';
  $('#cards').innerHTML = MACHINES.map(m => `<button type="button" class="kz-card" data-m="${m.id}">
      <svg viewBox="0 0 100 100" aria-hidden="true"><defs>${DEFS.replace(/id="kz/g, 'id="kl')}</defs>${THEMES[m.theme].symbols[m.cfg.wild].replace(/#kz/g, '#kl')}</svg>
      <span><b>${esc(m.name)}</b>${esc(m.desc)}<br>
      ${isFree(srv.states[m.id]) ? `<span class="mg-badge mg-badge--pink">▶ Brezplačni vrtljaji: ${srv.states[m.id].freeSpins.left}</span>` : `<span class="mg-badge mg-badge--yellow">${m.cfg.lines.length} linij · ${m.cfg.cols}×${m.cfg.rows}</span>`}</span></button>`).join('')
    + '<div class="kz-card kz-card--soon"><div class="q">❔</div><span><b>Kmalu …</b>Nov avtomat je v izdelavi.</span></div>';
  const row = (l, v) => `<div><span>${l}</span><b>${v}</b></div>`;
  $('#stats').innerHTML = row('Vrtljaji', fmt(st.spins)) + row('Brezplačni vrtljaji', fmt(st.free_spins))
    + row('Največji dobitek', fmt(st.biggest_win)) + row('Največji množitelj', '×' + Number(st.biggest_mult || 0).toLocaleString('sl-SI'))
    + row('Skupaj vloženo', fmt(st.wagered)) + row('Skupaj dobljeno', fmt(st.won))
    + row('Najboljši brezplačni', fmt(st.biggest_free));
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
  const saved = S.load('kazino:bet', 10);
  bet = m.cfg.bets.includes(saved) ? saved : m.cfg.bets[0];
  show('machine');
  sync();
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
    : '<span class="tag">3 zlati rogovi odprejo brezplačne vrtljaje</span>';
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
  $('#btnSound').textContent = sound.muted ? '🔇' : '🔊';
}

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
    if (shown < bet) { ui.toast(shown < M.cfg.bets[0] ? 'Zmanjkalo je žetonov. Jutri dobiš nove.' : 'Premalo žetonov za ta vložek.', { icon: '🎰' }); sync(); return; }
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

  await celebrate(r, free, ev('scatter')[0]);
  setChips(r.chips);
  rewards(r, ev);

  const start = ev('freeStart')[0], end = ev('freeEnd')[0];
  if (start) {
    auto = 0;
    sound.play('free');
    await overlay({ title: 'Brezplačni vrtljaji', n: start.spins, text: 'Vsak dobitek poveča množitelj (do ×10). Zlatorogi ostanejo na mestu.', button: 'Začni' });
  }
  for (const e of ev('retrigger')) { sound.play('free'); ui.toast(`Še ${e.spins} brezplačnih vrtljajev!`, { icon: '📯' }); }
  if (end) {
    sound.play(winTier(end.won / 10)?.id || 'win');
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
  const tier = winTier(r.units / 10);
  const mult = r.mult > 1 ? ` (×${r.mult})` : '';
  $('#win').innerHTML = `<span>Dobitek${mult}: <b>${fmt(r.win)}</b></span>`;
  if (tier) {
    sound.play(tier.id);
    await sleep(fast ? 250 : 700);
    await overlay({ title: tier.name, n: 0, count: r.win, text: `×${num1(r.units)} vložka`, cls: 'kz-overlay--' + tier.id, autoMs: { big: 2600, mega: 3800, epic: 5200 }[tier.id] * (fast ? 0.6 : 1) });
  } else {
    sound.play('win');
    await countUp($('#win b'), r.win, fast ? 200 : 600);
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
    if (r.stats.spins === 1 || r.stats.spins % REPORT_EVERY === 0) hub.unlock('prvi-vrtljaj', { title: 'Prvi vrtljaj', icon: '🎰' });
    if (r.stats.spins % REPORT_EVERY === 0) {
      hub.reportGame({ won: false, players: 1 });
      hub.awardXp(5, 'kazino: 25 vrtljajev');
    }
  }
  if (ev('freeStart').length) hub.unlock('brezplacni', { title: 'Zlati rog', icon: '📯' });
  if (ev('freeEnd').length) hub.awardXp(25, 'kazino: brezplačni vrtljaji');
}

/* ------------------------------------------------------------------ pravila */

function rules() {
  const { cfg, names } = M;
  const fs = cfg.features.find(f => f.type === 'freeSpins');
  const val = u => fmt(u * bet / 10);
  const pays = cfg.pays.map((p, s) => (p.length ? `<div>${Reels.icon(s)}<span><b>${esc(names[s])}</b><br>${p.map((u, n) => (u ? `${n}× <b>${val(u)}</b>` : '')).filter(Boolean).reverse().join('<br>')}</span></div>` : '')).reverse().join('');
  const lines = cfg.lines.map((l, i) => `<span>${i + 1}<i style="grid-template-columns:repeat(${cfg.cols},1fr)">${Array.from({ length: cfg.rows * cfg.cols }, (_, k) => `<u class="${l[k % cfg.cols] === Math.floor(k / cfg.cols) ? 'on' : ''}"></u>`).join('')}</i></span>`).join('');
  return ui.modal({
    title: M.name, wide: true, html: `<div class="mg-stack">
      <p style="margin:0">Izplačila v žetonih pri vložku <b>${fmt(bet)}</b>. Enaki simboli v vrsti od leve na eni od ${cfg.lines.length} linij. Dobitki linij se seštejejo.</p>
      <div class="kz-pay">${pays}
        <div>${Reels.icon(cfg.wild)}<span><b>${esc(names[cfg.wild])} (wild)</b><br>Na kolutih 2–4. Razširi se čez cel kolut in nadomesti vse razen zlatega roga.</span></div>
        <div>${Reels.icon(cfg.scatter)}<span><b>${esc(names[cfg.scatter])}</b><br>${[3, 4, 5].map(n => `${n}× <b>${val(fs.pays[n])}</b> in ${fs.awards[n]} vrtljajev`).join('<br>')}</span></div></div>
      <div><b>Brezplačni vrtljaji</b><ul style="margin:4px 0">
        <li>Vložek ostane tisti, ki je sprožil funkcijo.</li>
        <li>Množitelj se začne pri ×1 in po vsakem dobitku zraste za 1, do ×${fs.maxMult}.</li>
        <li>Zlatorogi ostanejo na mestu do konca.</li>
        <li>3 ali več zlatih rogov doda še ${fs.retrigger} vrtljajev.</li>
        <li>Trakovi so drugačni kot v osnovni igri. Največ ${fmt(fs.maxWin / 10)}× vložek v eni funkciji.</li></ul></div>
      <div><b>Linije</b><div class="kz-linemap">${lines}</div></div>
      <p class="mg-small mg-muted" style="margin:0">Izid izžreba strežnik. Dolgoročno avtomat vrne približno 95–96 % vložkov. Žetoni nimajo denarne vrednosti.</p></div>`,
  });
}

/* ------------------------------------------------------------------ zagon */

async function reload() {
  try {
    srv = await hub.kazinoState();
    setChips(srv.chips);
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
  if (hub.offline) { message('🔌', 'Kazino deluje samo s povezavo', 'Žetone in izide hrani strežnik, zato offline način tu ni na voljo.'); return; }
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
    show('lobby');
  });
  $('#btnSpin').addEventListener('click', press);
  $('#betDown').addEventListener('click', () => step(-1));
  $('#betUp').addEventListener('click', () => step(1));
  $('#btnFast').addEventListener('click', () => { fast = !fast; S.save('kazino:fast', fast); sync(); });
  $('#btnInfo').addEventListener('click', rules);
  $('#btnSound').addEventListener('click', () => { $('#btnSound').textContent = sound.toggle() ? '🔇' : '🔊'; sound.unlock(); });
  $('#btnAuto').addEventListener('click', async () => {
    if (busy || auto) return;
    const n = await ui.modal({
      title: 'Samodejno vrtenje', html: '<p>Ustavi se ob brezplačnih vrtljajih, velikem dobitku ali ko zmanjka žetonov.</p>',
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
  show('lobby');
}

main().catch(e => { console.error(e); message('⚠️', 'Napaka', 'Kazina ni bilo mogoče naložiti.', true); });
