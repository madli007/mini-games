/* MINI GAMES — dashboard */
import { hub, ui, util, economy as E, cosmetics as K, advent as A, achievements as AC } from './shared/hub.js';
import { recapYearFor } from './shared/recap.js';
import * as S from './shared/storage.js';

const $ = s => document.querySelector(s);
const esc = ui.esc;
const MODE = { single: 'Solo', realtime: 'V živo', turn: 'Potezno', async: 'Asinhrono' };
const TAG = { party: 'Party', daily: 'Dnevni izziv', strategija: 'Strategija', arkada: 'Arkada', rekordi: 'Rekordi', akcija: 'Akcija', hitrost: 'Hitrost', sezona: 'Sezona', kazino: 'Kazino', sreča: 'Sreča' };
const TAG_COLOR = { party: 'pink', daily: 'cyan', rekordi: 'yellow' };

let games = [];
let filter = 'all';
let boardTab = 'xp';
let headerEl = null;
let achProg = null;   // napredek dosežkov (katalog) za vrstico »jaz«

const gameById = id => games.find(g => g.id === id);
const gameHref = (g, room) => {
  const u = new URL(hub.link(g.path));
  if (room) u.searchParams.set('room', room);
  return u.href;
};
const icon = g => /\.(svg|png)$/i.test(g.icon) ? `<img src="${esc(g.icon)}" alt="">` : esc(g.icon);

/* Naslovne slike iger (shared/themes.js). Pod sliko je vedno emoji: ostane viden brez slike ali ob napaki nalaganja. */
const HUB_ART = await ui.loadArt();
const gameArt = (g, eager = false) => ui.gameArt(g, HUB_ART, { eager });
const playersText = g => (g.players.min === g.players.max ? `${g.players.min}` : `${g.players.min}–${g.players.max}`);
/** Igra »samo s povezavo« (Kazino) brez strežnika. */
const needsNet = g => !!(g.online && hub.offline);
const gameDesc = g => (needsNet(g) ? `${g.name} deluje samo s povezavo${hub.guest ? ' in profilom.' : '.'}` : g.description);

/* --------------------------------------------------------------- glava */
function header() {
  const el = ui.header({ title: '', back: false, join: true, chip: 'profile' });
  headerEl = el;
  const prenos = document.createElement('button');
  prenos.id = 'prenosProfila';
  prenos.className = 'mg-btn mg-btn--cyan mg-btn--small';
  prenos.hidden = true;
  prenos.onclick = moveModal;
  el.querySelector('.mg-join').before(prenos);
  el.querySelector('.mg-header__title').innerHTML = '<a class="dash-logo" href="./"><b>MINI</b><i>GAMES</i></a>';
  // indikator odprtih sob ob polju za kodo (skok do razdelka lobbyjev)
  const rooms = document.createElement('a');
  rooms.className = 'mg-badge mg-badge--green mg-header__rooms mg-hidden';
  rooms.href = '#lobbiesCard';
  rooms.id = 'roomsChip';
  el.querySelector('.mg-join').before(rooms);
  const off = el.querySelector('.mg-offline');
  off.textContent = 'Offline';
  off.addEventListener('click', () => ui.modal({
    title: 'Offline način',
    html: `<p>Hub trenutno ne uporablja strežnika. ${esc(hub.offlineReason || '')}</p>
      <ul class="mg-small">
        <li>Profil, XP, lestvice in dosežki so shranjeni <b>samo v tem brskalniku</b>.</li>
        <li>Multiplayer deluje <b>med zavihki istega brskalnika</b> (vsak nov zavihek dobi gostujoči profil).</li>
        <li>Ko je strežnik spet dosegljiv, osveži stran.</li>
      </ul>`,
  }));
}

/* --------------------------------------------------------------- jaz */
function renderMe(p) {
  const el = $('#meCard');
  const banner = K.item(p?.equipped?.banner);
  el.style.setProperty('--bni', banner?.kind === 'banner' ? banner.value : '');
  el.classList.toggle('mgc-anim-bg', !!banner?.anim);
  el.classList.toggle('dash-me--banner', !!banner);
  if (!p) { el.innerHTML = '<button class="mg-btn mg-btn--primary" id="mkProfile">Ustvari profil</button>'; $('#mkProfile').onclick = () => ui.profileModal(); return; }
  // gost / naprava (prompt 104): brez kovancev, nalog, trgovine in profila
  if (hub.guest || hub.device) {
    el.innerHTML = `<span class="dash-me__av">${ui.avatar(p, 'lg')}</span>
      <div class="dash-me__info"><div class="dash-me__name">${hub.guest ? 'Gost' : '📺 TV'}</div>
        <div class="mg-small mg-muted">${hub.guest ? 'Za kovance in trgovino ustvari profil. Rezultati gosta se ne shranjujejo.' : 'Ta naprava je samo zaslon: brez vzdevka, XP in kovancev; v sobi ni igralec.'}</div></div>
      <div class="dash-me__actions"><button class="mg-btn mg-btn--primary mg-btn--small" id="mkProfile">${hub.guest ? 'Ustvari profil' : 'Igram na tej napravi'}</button></div>`;
    $('#mkProfile').onclick = () => hub.switchRole(null);
    return;
  }
  const lv = hub.level(p.xp);
  const title = K.item(p.equipped?.title);
  const badge = K.item(p.equipped?.badge);
  const streakOn = p.streak > 0 && p.streak_day && (p.streak_day === hub.dailySeed() || p.streak_day === E.addDays(hub.dailySeed(), -1));
  const prof = hub.link('profile.html');
  el.innerHTML = `<a class="dash-me__av" href="${esc(prof)}" title="Moj profil" aria-label="Moj profil">${ui.avatar(p, 'lg')}</a>
    <div class="dash-me__info">
      <a class="dash-me__name" href="${esc(prof)}">${ui.name(p)}${badge?.kind === 'badge' ? ` <span class="mg-who__badge">${esc(badge.value)}</span>` : ''}
        ${title?.kind === 'title' ? `<span class="mg-who__title mgc-${esc(title.id)}">${esc(title.value)}</span>` : ''}</a>
      <div class="dash-me__lvlrow"><span class="dash-me__lvl">NIV ${lv.level}</span>
        <span class="mg-xpbar" title="${lv.current}/${lv.next} XP do naslednjega nivoja (${p.xp.toLocaleString('sl-SI')} XP)"><i style="width:${(lv.progress * 100).toFixed(1)}%"></i></span>
        <span class="mg-small mg-muted dash-me__next">${lv.next - lv.current} XP do niv. ${lv.level + 1}</span></div>
      <div class="dash-me__stats mg-small">
        <a class="dash-me__coins" href="${esc(hub.link('shop.html'))}" title="Trgovina">🪙 <b>${ui.coins(p.coins)}</b></a>
        ${streakOn ? `<span title="Zaporedni dnevi igranja">🔥 ${esc(util.plural(p.streak, 'dan', 'dneva', 'dnevi', 'dni'))}</span>` : '<span class="mg-muted" title="Odigraj igro in začni niz">🔥 niz 0</span>'}
        <a class="dash-me__ach" href="${esc(hub.link('profile.html#dosezki'))}" title="Dosežki na profilu">🏆 Dosežki ${achProg ? `${achProg.unlocked}/${achProg.total}` : '…'} →</a>
      </div>
    </div>
    <div class="dash-me__actions">
      <a class="mg-btn mg-btn--primary mg-btn--small" href="${esc(hub.link('shop.html'))}">Trgovina</a>
      <a class="mg-btn mg-btn--ghost mg-btn--small" href="${esc(prof)}">Profil</a>
    </div>`;
}

/** Napredek dosežkov (katalog) — za povezavo »🏆 Dosežki x/y« v vrstici »jaz«. */
async function loadAch() {
  if (!hub.profile) { achProg = null; return; }
  try {
    const rows = await hub.getAchievements({ game: null });
    achProg = AC.progress(rows, { order: games.filter(g => g.status === 'live').map(g => g.id) });
  } catch (e) { console.warn(e); achProg = null; }
  renderMe(hub.profile);
}

/* --------------------------------------------------------------- naloge */
const TIER = { e: 'Lahka', m: 'Srednja', h: 'Težka', w1: 'Teden', w2: 'Teden' };

function questRow(q) {
  const pct = Math.round((q.progress / q.target) * 100);
  const state = q.claimed
    ? '<span class="mg-badge mg-badge--green">✓ Prevzeto</span>'
    : q.done
      ? `<button class="mg-btn mg-btn--primary mg-btn--small mg-pulse" data-claim="${esc(q.id)}">Prevzemi</button>`
      : `<span class="mg-small mg-muted">${q.progress}/${q.target}</span>`;
  return `<div class="dash-quest ${q.done ? 'is-done' : ''} ${q.claimed ? 'is-claimed' : ''}">
    <span class="dash-quest__tier dash-quest__tier--${esc(q.slot)}">${TIER[q.slot]}</span>
    <div class="dash-quest__main">
      <div class="dash-quest__text">${esc(q.text)}</div>
      <div class="mg-xpbar dash-quest__bar"><i style="width:${pct}%"></i></div>
    </div>
    <span class="dash-quest__reward">+${q.reward} 🪙</span>
    <span class="dash-quest__state">${state}</span>
  </div>`;
}

let questsBusy = false;
async function renderQuests() {
  const el = $('#quests');
  if (hub.guest || hub.device) {
    setToday('quests', null);
    el.innerHTML = `<p class="mg-small mg-muted" style="margin:0">${hub.guest ? 'Naloge in kovanci so na voljo s profilom. <button type="button" class="mg-btn mg-btn--ghost mg-btn--small" id="qMk">Ustvari profil</button>' : 'Naprava (TV) nima nalog.'}</p>`;
    el.querySelector('#qMk')?.addEventListener('click', () => hub.switchRole(null));
    return;
  }
  if (questsBusy) return;
  questsBusy = true;
  try {
    const qs = await hub.getQuests();
    const daily = qs.filter(q => q.period.startsWith('d:'));
    const weekly = qs.filter(q => q.period.startsWith('w:'));
    const all3 = daily.length === 3 && daily.every(q => q.claimed);
    const doneN = list => list.filter(q => q.done || q.claimed).length;
    const claimable = qs.filter(q => q.done && !q.claimed);
    const open = questsOpen();
    const reward = claimable.reduce((s, q) => s + q.reward, 0);
    setToday('quests', !hub.profile ? null : claimable.length
      ? { icon: '🎁', title: `+${reward} 🪙`, text: 'Prevzemi', href: '#questsCard', hot: true }
      : { icon: '🎯', title: `Naloge ${doneN(daily)}/${daily.length}`, text: all3 ? 'Dnevne so opravljene' : 'Dnevne naloge', href: '#questsCard' });
    // strnjen pogled: povzetek + »Prevzemi« takoj, ko je kaj za prevzeti; razpri za seznam
    el.innerHTML = `<div class="dash-qsum">
        <span class="dash-qsum__txt"><b>Dnevne ${doneN(daily)}/${daily.length}</b> · <b>Tedenske ${doneN(weekly)}/${weekly.length}</b>
          ${all3 ? '<span class="mg-badge mg-badge--green">✓ bonus</span>' : ''}</span>
        ${claimable.length ? `<button class="mg-btn mg-btn--primary mg-btn--small mg-pulse" data-claim-all>Prevzemi${claimable.length > 1 ? ` (${claimable.length})` : ''} +${reward} 🪙</button>` : ''}
        <button class="mg-btn mg-btn--ghost mg-btn--small dash-qsum__tog" data-qtoggle aria-expanded="${open}">${open ? 'Skrij ▴' : 'Razpri ▾'}</button>
      </div>
      <div class="dash-qlist ${open ? '' : 'mg-hidden'}">
      ${daily.map(questRow).join('')}
      <div class="dash-quest-bonus ${all3 ? 'is-done' : ''}">${all3 ? '✓' : '🎁'} Vse 3 dnevne naloge: <b>+${E.COINS.ALL_DAILY_BONUS} 🪙</b> bonus</div>
      <h3 class="dash-quests__sub">Tedenske naloge <span class="mg-small mg-muted">· nove v ponedeljek</span></h3>
      ${weekly.map(questRow).join('')}</div>
      ${hub.profile ? '' : '<p class="mg-small mg-muted">Ustvari profil, da se ti napredek beleži.</p>'}`;
  } catch (e) {
    el.innerHTML = '<div class="mg-empty">Nalog ni bilo mogoče naložiti.</div>';
    console.warn(e);
  } finally {
    questsBusy = false;
  }
}

/** Ali je seznam nalog razprt (lokalna nastavitev). */
const questsOpen = () => S.load('dash:questsOpen', false) === true;

function setupQuests() {
  $('#quests').addEventListener('click', async e => {
    if (e.target.closest('[data-qtoggle]')) { S.save('dash:questsOpen', !questsOpen()); renderQuests(); return; }
    const all = e.target.closest('[data-claim-all]');
    const b = e.target.closest('[data-claim]');
    if (!all && !b) return;
    (all || b).disabled = true;
    try {
      const ids = all ? (await hub.getQuests()).filter(q => q.done && !q.claimed).map(q => q.id) : [b.dataset.claim];
      let granted = 0, bonus = 0;
      for (const id of ids) {
        const r = await hub.claimQuest(id);
        granted += r.granted || 0;
        bonus += r.bonus || 0;
      }
      if (ids.length) ui.toast(`+${granted} 🪙${bonus ? ` (vključno z bonusom +${bonus})` : ''}`, { icon: '🪙' });
    } catch (ex) {
      ui.toast(ex.message || 'Napaka', { icon: '⚠️' });
    }
    renderQuests();
  });
  hub.onQuests(renderQuests);
  // odštevanje do ljubljanske polnoči
  let day = hub.dailySeed();
  const tick = () => {
    const start = util.dayStart(new Date());
    const next = util.dayStart(new Date(start.getTime() + 30 * 3600e3));
    const ms = Math.max(0, next - Date.now());
    const hh = Math.floor(ms / 3600e3), mm = Math.floor((ms % 3600e3) / 60e3);
    $('#questTimer').textContent = `⏳ nove čez ${hh} h ${String(mm).padStart(2, '0')} min`;
    if (hub.dailySeed() !== day) { day = hub.dailySeed(); renderHero(); renderQuests(); renderAdvent(); renderRecapBanner(); }
  };
  tick();
  setInterval(tick, 20000);
}

/* --------------------------------------------------------------- adventni koledar */
// 1.–24. 12. (do 26. 12. povzetek, v novembru napovednik). Logika: shared/advent.js, hub.getAdvent / claimAdvent.
const ADV_GRID = A.gridOrder();
const MONTH_DAY = d => `${d}. decembra`;
let adv = null;
let advBusy = false;

function reducedMotion() {
  try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; }
}

/** Predogled nagrade mejnika (badge, ozadje, okvir, naslov + učinek). */
function milestonePreview(m) {
  const p = hub.profile || { nickname: 'Ti', avatar: { emoji: '🙂', color: '#4de1ff' }, equipped: {} };
  return m.items.map(id => {
    const it = K.item(id);
    if (!it) return '';
    switch (it.kind) {
      case 'badge': return `<span class="adv-ms__ic" title="${esc(it.name)}">${esc(it.value)}</span>`;
      case 'bg': return `<span class="adv-ms__pv">${ui.avatar({ avatar: p.avatar, equipped: { bg: it.id } }, 'sm')}</span>`;
      case 'frame': return `<span class="adv-ms__pv">${ui.avatar({ avatar: p.avatar, equipped: { frame: it.id } }, 'sm')}</span>`;
      case 'title': return `<span class="mg-who__title adv-ms__title">${esc(it.value)}</span>`;
      case 'win': return `<span class="adv-ms__ic" title="${esc(it.name)}">❄️</span>`;
      default: return '';
    }
  }).join('');
}

function doorHtml(d) {
  const g = d.game ? gameById(d.game) : null;
  const label = {
    locked: `${d.day}. december — še zaprto`,
    open: `${d.day}. december — današnji izziv`,
    done: `${d.day}. december — izziv opravljen, prevzemi nagrado`,
    claimed: `${d.day}. december — odprto`,
    missed: `${d.day}. december — zamujeno`,
  }[d.state];
  const inside = d.state === 'claimed'
    ? `<span class="adv-door__in">${g ? icon(g) : '🎁'}<small>✓</small></span>`
    : d.state === 'missed' ? '<span class="adv-door__in adv-door__in--missed">zamujeno</span>'
      : `<span class="adv-door__in">${d.state === 'done' ? '🎁' : g ? icon(g) : ''}</span>`;
  return `<button type="button" class="adv-door adv-door--${d.state}" data-day="${d.day}" aria-label="${esc(label)}">
    ${inside}
    <span class="adv-door__leaf" aria-hidden="true"><b>${d.day}</b>${d.state === 'done' ? '<i>🎁</i>' : d.state === 'locked' ? '<i>🔒</i>' : d.state === 'missed' ? '<i>zamujeno</i>' : ''}</span>
  </button>`;
}

async function renderAdvent() {
  const el = $('#adventCard');
  if (advBusy) return;
  advBusy = true;
  try {
    adv = await hub.getAdvent();
  } catch (e) {
    console.warn('advent:', e);
    adv = null;
  } finally {
    advBusy = false;
  }
  setToday('advent', null);
  if (!adv || adv.phase === 'hidden' || hub.guest || hub.device) { el.classList.add('mg-hidden'); el.innerHTML = ''; return; }
  el.classList.remove('mg-hidden');
  if (adv.phase === 'soon') {
    el.classList.add('adv--soon');
    el.innerHTML = `<div class="adv-soon"><span class="adv-soon__tree" aria-hidden="true">🎄</span>
      <div><h2 class="mg-title" id="advTitle" style="margin:0">Adventni koledar</h2>
      <p class="mg-small mg-muted" style="margin:4px 0 0">Od 1. decembra vsak dan novo okence z mini izzivom v eni od iger —
      kovanci za izziv in božična kozmetika, ki je drugače ni mogoče dobiti.</p></div></div>`;
    return;
  }
  el.classList.remove('adv--soon');
  const by = new Map(adv.days.map(d => [d.day, d]));
  const today = adv.day ? by.get(adv.day) : null;
  if (hub.profile && today && (today.state === 'open' || today.state === 'done')) {
    const done = today.state === 'done';
    setToday('advent', { icon: '🎄', title: `Okence ${adv.day}`, text: done ? `Prevzemi +${today.coins} 🪙` : gameById(today.game)?.name || 'Današnji izziv', href: '#adventCard', hot: done });
  }
  const ms = adv.milestones.map(m => `<div class="adv-ms ${m.reached ? 'is-reached' : ''}">
      <div class="adv-ms__prev">${milestonePreview(m)}</div>
      <div class="adv-ms__txt"><b>${m.n} okenc</b><span class="mg-small mg-muted">${m.reached ? '✓ odklenjeno' : `še ${m.left}`}</span></div>
    </div>`).join('');
  const foot = adv.phase === 'active'
    ? `<p class="mg-small mg-muted adv-foot">${adv.friends > 0
      ? `👥 Prijatelji, ki so danes že odprli okence: <b>${adv.friends}</b>`
      : '👥 Danes še nihče od prijateljev ni odprl okenca — bodi prvi!'}
      · Zamujenih okenc ni mogoče odpreti za nazaj.</p>`
    : `<p class="mg-small mg-muted adv-foot">Koledar je zaključen — odprl si <b>${adv.opened}/24</b> okenc. Vesele praznike! 🎅</p>`;
  el.innerHTML = `<div class="mg-row mg-row--between">
      <h2 class="mg-title" id="advTitle" style="margin:0"><span class="adv-title__tree" aria-hidden="true">🎄</span>Adventni koledar</h2>
      <span class="mg-badge mg-badge--green" title="Odprta (prevzeta) okenca">${adv.opened}/24 odprtih</span>
    </div>
    ${today && today.state !== 'claimed' ? `<p class="mg-small adv-today">Danes (${esc(MONTH_DAY(adv.day))}): <b>${esc(today.text || '')}</b> · +${today.coins} 🪙</p>` : ''}
    <div class="adv-grid">${ADV_GRID.map(n => doorHtml(by.get(n))).join('')}</div>
    <div class="adv-ms-row" aria-label="Mejniki: božična kozmetika">${ms}</div>
    ${foot}`;
}

async function openAdventDay(day, btn) {
  const d = adv?.days.find(x => x.day === day);
  if (!d) return;
  if (d.state === 'locked') { ui.toast(`To okence se odpre ${MONTH_DAY(day)}.`, { icon: '🔒' }); return; }
  if (d.state === 'missed') { ui.toast('To okence je zamujeno — zamujenih okenc ni mogoče odpreti za nazaj.', { icon: '⏰', duration: 3500 }); return; }
  if (!hub.profile) { ui.profileModal(); return; }
  const g = d.game ? gameById(d.game) : null;
  if ((d.state === 'open' || d.state === 'done') && !btn.classList.contains('is-opening') && !reducedMotion()) {
    btn.classList.add('is-opening');
    await new Promise(r => setTimeout(r, 520));
  }
  const pct = Math.round((d.progress / d.target) * 100);
  const status = d.state === 'claimed' ? '<span class="mg-badge mg-badge--green">✓ Prevzeto</span>'
    : d.state === 'done' ? '<span class="mg-badge mg-badge--yellow">Opravljeno — prevzemi nagrado!</span>'
      : `<span class="mg-small mg-muted">Napredek ${d.progress}/${d.target}</span>`;
  const actions = [{ label: 'Zapri', value: null, kind: 'ghost' }];
  if (g && d.state !== 'claimed') actions.push({ label: '▶ Igraj', value: 'play', kind: d.state === 'done' ? 'cyan' : 'primary' });
  if (d.state === 'done') actions.push({ label: `Prevzemi +${d.coins} 🪙`, value: 'claim', kind: 'primary' });
  const v = await ui.modal({
    title: `${day}. december`,
    html: `<div class="adv-modal">
      <div class="adv-modal__game">${g ? `<span class="adv-modal__icon">${icon(g)}</span> <b>${esc(g.name)}</b>` : ''}</div>
      <p class="adv-modal__text">${esc(d.text || '')}</p>
      <div class="mg-xpbar"><i style="width:${pct}%"></i></div>
      <div class="mg-row mg-row--between adv-modal__meta">${status}<span class="dash-quest__reward">+${d.coins} 🪙</span></div>
      ${d.state === 'open' ? '<p class="mg-small mg-muted">Napredek se beleži sam, ko igraš. Okence velja do polnoči.</p>' : ''}
    </div>`,
    actions,
  });
  btn.classList.remove('is-opening');
  if (v === 'play' && g) { location.href = gameHref(g); return; }
  if (v === 'claim') {
    try {
      const r = await hub.claimAdvent(day);
      ui.winFx('snow', { duration: 3800 });
      ui.toast(`+${r.granted} 🪙 · odprtih okenc: ${r.opened}/24`, { icon: '🎄', duration: 3500 });
    } catch (ex) {
      ui.toast(ex.message || 'Napaka', { icon: '⚠️' });
    }
    renderAdvent();
  }
}

function setupAdvent() {
  $('#adventCard').addEventListener('click', e => {
    const b = e.target.closest('.adv-door');
    if (b) openAdventDay(+b.dataset.day, b);
  });
  hub.onAdvent(renderAdvent);
}

/* --------------------------------------------------------------- koda */
// Polje za kodo je v skupni glavi (ui.header({ join: true })); ?room=KODA na dashboardu → takoj v pravo igro.
function setupJoin() {
  const fromUrl = hub.roomFromUrl();
  if (fromUrl && headerEl?.joinRoom) headerEl.joinRoom(fromUrl);
}

/* --------------------------------------------------------------- lobbyji */
// Razdelek se pokaže samo, ko obstaja vsaj ena soba; v glavi ob kodi indikator »● 2 sobi«.
function showLobbies(n) {
  $('#lobbiesCard').classList.toggle('mg-hidden', !n);
  const chip = $('#roomsChip');
  if (!chip) return;
  chip.classList.toggle('mg-hidden', !n);
  const label = util.plural(n, 'soba', 'sobi', 'sobe', 'sob');
  // na telefonu samo »● 2« (beseda skrita s CSS), da glava ostane v eni vrstici
  chip.innerHTML = `● ${n}<span class="mg-header__rooms-w"> ${esc(label.replace(/^\d+\s*/, ''))}</span>`;
  chip.title = `Odprte sobe (${label}) — skoči do seznama`;
}

async function renderLobbies() {
  const el = $('#lobbies');
  try {
    const list = (await hub.listLobbies()).filter(l => gameById(l.game)?.status === 'live');
    showLobbies(list.length);
    if (!list.length) { el.innerHTML = ''; return; }
    el.innerHTML = list.map(l => {
      const g = gameById(l.game);
      const full = l.players >= l.max_players;
      return `<div class="dash-lobby">
        <span class="dash-lobby__icon">${icon(g)}</span>
        <span class="dash-lobby__info"><b>${esc(g.name)}</b>
          <span class="mg-small mg-muted">${ui.avatar({ avatar: l.host_avatar, equipped: l.host_equipped }, 'sm')} ${esc(l.host_nickname)} · ${l.players}/${l.max_players}</span>
          <span class="dash-lobby__code">${esc(l.code)}</span></span>
        <a class="mg-btn mg-btn--green mg-btn--small" ${full ? 'aria-disabled="true"' : `href="${esc(gameHref(g, l.code))}"`}>${full ? 'Polna' : 'Pridruži se'}</a>
      </div>`;
    }).join('');
  } catch (e) {
    showLobbies(0);
    console.warn(e);
  }
}

/* --------------------------------------------------------------- izbrane igre na vrhu */
// Velika slika: zadnja igrana igra (play_log, zadnjih 60 dni), sicer igra dneva. Ob njej dve manjši:
// igra dneva in predzadnja igrana; brez dnevnika iger še dva predloga.

/** Igre dneva: vsak dan (ljubljanski) druga, za vse enaka; naslednje v seznamu so predlogi. */
function dayGames() {
  const pool = games.filter(g => g.status === 'live' && !g.online);
  if (!pool.length) return [];
  const n = Math.floor(Date.parse(hub.dailySeed()) / 864e5) || 0;
  return [...new Set([0, 5, 11, 1, 2].map(k => pool[(n + k) % pool.length]))];
}

async function recentGames() {
  if (!hub.profile) return [];
  const out = [];
  try {
    const log = await hub.getPlayLog({ from: E.addDays(hub.dailySeed(), -60) });
    for (let i = log.length - 1; i >= 0 && out.length < 3; i--) {
      const g = gameById(log[i].game);
      if (g?.status === 'live' && !needsNet(g) && !out.includes(g)) out.push(g);
    }
  } catch (e) { console.warn('play_log:', e.message); }
  return out;
}

const heroCard = ({ g, label }, big) => `<a class="hero ${big ? 'hero--big' : 'hero--side'}" href="${esc(gameHref(g))}" style="--gc:${esc(g.color || '#ffd23f')}">
    ${gameArt(g, true)}
    <span class="hero__body">
      <span class="hero__label">${esc(label)}</span>
      <span class="hero__name">${esc(g.name)}</span>
      ${big ? `<span class="hero__desc">${esc(g.description)}</span>
      <span class="hero__row"><span class="mg-btn mg-btn--primary">▶\uFE0E Igraj</span><span class="hero__meta">👥 ${playersText(g)} · ${MODE[g.mode]}</span></span>` : ''}
    </span>
  </a>`;

let heroRun = 0;
async function renderHero() {
  const run = ++heroRun;
  const recent = await recentGames();
  if (run !== heroRun) return;   // medtem se je zamenjal profil
  const [day, ...tips] = dayGames();
  const picks = [];
  const add = (g, label) => { if (g && picks.length < 3 && !picks.some(p => p.g === g)) picks.push({ g, label }); };
  add(recent[0], 'Nadaljuj z igranjem');
  add(day, 'Igra dneva');
  add(recent[1], 'Nazadnje igrano');
  add(recent[2], 'Nazadnje igrano');
  tips.forEach(g => add(g, 'Poskusi tudi'));
  const el = $('#hero');
  el.classList.toggle('mg-hidden', !picks.length);
  el.innerHTML = picks.map((p, i) => heroCard(p, i === 0)).join('');
}

/* --------------------------------------------------------------- danes */
// Kratek trak pod izbranimi igrami: kaj danes še čaka (okence, naloge). Vir sta renderAdvent in renderQuests.
const todayItems = { advent: null, quests: null };
function setToday(key, item) {
  todayItems[key] = item;
  const list = Object.values(todayItems).filter(Boolean);
  const el = $('#today');
  el.classList.toggle('mg-hidden', !list.length);
  el.innerHTML = list.map(t => `<a class="dash-today__i ${t.hot ? 'is-hot' : ''}" href="${t.href}"><span class="dash-today__ic" aria-hidden="true">${t.icon}</span><span class="dash-today__t"><b>${esc(t.title)}</b><small>${esc(t.text)}</small></span></a>`).join('');
}

/* --------------------------------------------------------------- igre */
function matches(g) {
  switch (filter) {
    case 'solo': return g.players.min === 1;
    case 'multi': return g.players.max > 1;
    case 'party': return g.tags.includes('party');
    case 'daily': return g.tags.includes('daily');
    default: return true;
  }
}

function gameTile(g) {
  const live = g.status === 'live';
  const net = needsNet(g);
  const daily = g.tags.includes('daily');
  const tag = live ? 'a' : 'div';
  return `<${tag} class="dash-game ${live ? '' : 'dash-game--soon'} ${net ? 'dash-game--net' : ''}" style="--gc:${esc(g.color || '#ffd23f')}" ${live ? `href="${esc(gameHref(g))}"` : ''}>
    ${gameArt(g)}
    <span class="dash-game__body">
      <span class="dash-game__name">${esc(g.name)}</span>
      <span class="dash-game__desc">${esc(gameDesc(g))}</span>
      <span class="dash-game__meta">${net ? '<span>🔌 Samo s povezavo</span>' : `<span>👥 ${playersText(g)}</span><span>${MODE[g.mode]}</span>${daily ? '<span class="dash-game__daily" title="Dnevni izziv">📅<i> Dnevni izziv</i></span>' : ''}`}</span>
    </span>
  </${tag}>`;
}

function renderGames() {
  const list = games.filter(matches);
  const live = list.filter(g => g.status === 'live');
  const soon = list.filter(g => g.status !== 'live');
  $('#games').innerHTML = live.length ? live.map(gameTile).join('') : '<div class="mg-empty">Ni iger za ta filter.</div>';
  $('#soon').classList.toggle('mg-hidden', !soon.length);
  $('#soonN').textContent = soon.length;
  $('#soonGames').innerHTML = soon.map(gameTile).join('');
}

/* --------------------------------------------------------------- lestvica */
async function renderBoard() {
  const el = $('#board');
  document.querySelectorAll('#boardTabs .mg-tab').forEach(b => b.setAttribute('aria-selected', b.dataset.b === boardTab));
  el.innerHTML = '<div class="mg-empty"><span class="mg-spin"></span></div>';
  try {
    if (boardTab === 'xp') {
      const rows = await hub.topXp(10);
      el.innerHTML = rows.length ? `<table class="mg-table"><tbody>${rows.map((r, i) => `<tr class="${r.id === hub.userId ? 'mg-me' : ''}">
        <td class="mg-rank">${i + 1}.</td><td>${ui.who(r)}</td>
        <td class="mg-small mg-muted">niv ${hub.level(r.xp).level}</td><td class="mg-num">${r.xp.toLocaleString('sl-SI')} XP</td></tr>`).join('')}</tbody></table>`
        : '<div class="mg-empty">Še nihče nima XP.</div>';
    } else {
      const seed = hub.dailySeed();
      const daily = games.filter(g => g.status === 'live' && g.tags.includes('daily'));
      const rows = await Promise.all(daily.map(async g => ({
        g, top: (await hub.getLeaderboard({ game: g.id, seed, limit: 1, order: g.scoreOrder || 'desc' }))[0],
      })));
      el.innerHTML = `<p class="mg-small mg-muted" style="margin-top:0">Izziv dneva ${esc(seed.split('-').reverse().join('. '))}</p>
        <table class="mg-table"><tbody>${rows.map(({ g, top }) => `<tr>
          <td style="width:2em">${icon(g)}</td><td><b>${esc(g.name)}</b></td>
          <td>${top ? ui.who(top) : '<span class="mg-muted">še nihče</span>'}</td>
          <td class="mg-num">${top ? esc(top.score.toLocaleString('sl-SI') + (g.scoreUnit ? ' ' + g.scoreUnit : '')) : ''}</td></tr>`).join('')}</tbody></table>`;
    }
  } catch (e) {
    el.innerHTML = '<div class="mg-empty">Lestvice ni bilo mogoče naložiti.</div>';
    console.warn(e);
  }
}


/* --------------------------------------------------------------- selitev portala */
// Kodo izda obstoječi profil na starem portalu. Na novem jo sprejme samo prazna seja.
const stariPortal = location.origin === 'https://madli007.github.io' && location.pathname.startsWith('/mini-games/');
const noviPortal = location.origin === 'https://miniigre.si';
const predogled = () => hub.offline && new URLSearchParams(location.search).get('selitev') === '1';

let ciljPripravljen = false;
async function preveriCiljSelitve() {
  if (!stariPortal || hub.offline) return;
  try {
    const odgovor = await fetch('https://miniigre.si/shared/prenos.js', {
      method: 'HEAD', credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-store', redirect: 'error'
    });
    ciljPripravljen = odgovor.ok && odgovor.headers.get('X-Mini-Games') === 'prenos';
  } catch { ciljPripravljen = false; }
  renderMoveBanner();
}

function renderMoveBanner() {
  const el = $('#moveBanner');
  const gumb = $('#prenosProfila');
  const splet = !hub.guest && !hub.device && ((!hub.offline && ((stariPortal && ciljPripravljen) || noviPortal)) || predogled());
  const star = stariPortal || predogled();
  const pokazi = splet && star && !!hub.profile;
  gumb.hidden = !splet || (star ? !hub.profile : !!hub.profile);
  gumb.textContent = hub.backend.user?.email && hub.profile ? 'Novi portal' : 'Prenos';
  gumb.title = hub.backend.user?.email && hub.profile ? 'Odpri miniigre.si' : 'Prenesi profil';
  gumb.setAttribute('aria-label', gumb.title);
  el.classList.toggle('mg-hidden', !pokazi);
  if (!pokazi) return;
  const povezan = !!hub.backend.user?.email;
  el.innerHTML = `<span class="dash-recap__gift" aria-hidden="true">📦</span>
    <span class="dash-recap__txt"><b>Mini Games se seli na miniigre.si</b>
    <small>${povezan ? 'Na novem naslovu se prijavi s potrjeno e-pošto.' : 'Obdrži vzdevek, XP, kovance in spletni napredek. Izberi e-pošto ali enkratno kodo.'}</small></span>
    <span class="mg-btn mg-btn--primary mg-btn--small">${povezan ? 'Odpri novi portal' : 'Prenesi profil'}</span>`;
}

async function moveModal() {
  const oddaja = !!hub.profile;
  const backend = hub.backend;
  if (oddaja && backend.user?.email) {
    location.assign('https://miniigre.si/');
    return;
  }
  const preklic = new AbortController();
  const cakaPosto = oddaja && !!backend.user?.new_email;
  const uvod = oddaja
    ? 'Na miniigre.si lahko nadaljuješ z istim profilom. Pri e-pošti ostane profil dostopen na obeh naslovih.'
    : 'Že igraš na starem portalu? Prijavi se s potrjeno e-pošto ali uporabi kodo za prenos brez e-pošte.';
  const navodilo = oddaja
    ? 'Zapri druge zavihke Mini Games. Po potrditvi se prijava preseli na novi naslov. Kode ne deli z nikomer.'
    : 'Na starem portalu v brskalniku s svojim profilom izberi Prenos profila in ustvari kodo. Vnesi samo svojo kodo.';
  await ui.modal({
    title: 'Prenesi profil',
    html: `<div class="mg-stack selitev">
      <p>${uvod}</p>
      <details ${cakaPosto ? '' : 'open'}><summary>Enkratna koda</summary>
        <div class="mg-stack">
          <p class="mg-small mg-muted">${navodilo}</p>
          ${oddaja ? '' : '<label class="mg-label" for="vnosKode">Koda za prenos profila</label><input id="vnosKode" class="mg-input" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="48" placeholder="Prilepi kodo s starega portala">'}
          <button type="button" class="mg-btn mg-btn--primary" id="zacniPrenos">${oddaja ? 'Ustvari kodo' : 'Prevzemi profil'}</button>
          <div class="mg-stack" id="izidPrenosa" role="status"></div>
        </div>
      </details>
      <details id="posta" ${cakaPosto ? 'open' : ''}><summary>${oddaja ? 'Poveži e-pošto' : 'Prijava z e-pošto'}</summary>
        <div class="mg-stack">
          <p class="mg-small mg-muted">${oddaja ? 'Potrdi naslov v prejetem sporočilu. Nato na miniigre.si izberi prijavo z isto e-pošto.' : 'Poslali ti bomo povezavo za prijavo v obstoječi profil.'}</p>
          <label class="mg-label" for="mvEmail">E-pošta</label>
          <input id="mvEmail" class="mg-input" type="email" required autocomplete="email" placeholder="ime@primer.si" value="${esc(backend.user?.new_email || '')}">
          <button type="button" class="mg-btn mg-btn--cyan" id="mvSend">Pošlji povezavo</button>
          <div class="mg-small" id="mvMsg" role="status"></div>
        </div>
      </details>
      <a class="mg-small" target="_blank" rel="noopener noreferrer" href="${oddaja ? 'https://miniigre.si/' : 'https://madli007.github.io/mini-games/'}">${oddaja ? 'Odpri miniigre.si' : 'Odpri stari portal'} ↗</a>
    </div>`,
    actions: [{ label: 'Zapri', value: null }],
    onOpen(box) {
      const q = s => box.querySelector(s);
      const zacetek = q('#zacniPrenos'), izid = q('#izidPrenosa'), vnos = q('#vnosKode');
      const posta = q('#mvEmail'), poslji = q('#mvSend'), sporocilo = q('#mvMsg');
      function obvesti(opis, podatki = {}) {
        if (preklic.signal.aborted) return;
        izid.replaceChildren();
        const p = document.createElement('p');
        p.textContent = opis;
        izid.append(p);
        if (podatki.koda || podatki.stevilka) {
          const prikaz = document.createElement('code');
          prikaz.textContent = podatki.koda || podatki.stevilka;
          izid.append(prikaz);
          if (podatki.koda && navigator.clipboard) {
            const kopiraj = document.createElement('button');
            kopiraj.className = 'mg-btn mg-btn--ghost mg-btn--small';
            kopiraj.textContent = 'Kopiraj kodo';
            kopiraj.onclick = async () => {
              try { await navigator.clipboard.writeText(podatki.koda); kopiraj.textContent = 'Kopirano'; }
              catch { kopiraj.textContent = 'Označi kodo in jo kopiraj'; }
            };
            izid.append(kopiraj);
          }
          if (podatki.potrdi) {
            const potrdi = document.createElement('button');
            potrdi.className = 'mg-btn mg-btn--primary';
            potrdi.textContent = 'Oznaki se ujemata · prenesi';
            potrdi.onclick = () => { potrdi.disabled = true; potrdi.textContent = 'Prenašam …'; podatki.potrdi(); };
            izid.append(potrdi);
          }
        } else {
          zacetek.disabled = false;
          poslji.disabled = false;
          if (vnos) vnos.disabled = false;
        }
      }
      zacetek.onclick = async () => {
        if (hub.offline) return obvesti('Prenos je na voljo samo za spletne profile.');
        if (oddaja && backend.user?.new_email) return obvesti('Potrdi že poslano e-pošto in se prijavi z njo.');
        zacetek.disabled = poslji.disabled = true;
        if (vnos) vnos.disabled = true;
        izid.textContent = 'Povezujem …';
        try {
          const { prenos, novaKoda } = await import('./shared/prenos.js');
          await prenos({ backend, koda: oddaja ? novaKoda() : vnos.value, oddaja, obvesti, signal: preklic.signal });
        } catch (e) {
          obvesti(e.message?.startsWith('Preveri kodo.') ? e.message : 'Preveri povezavo in profil. Poskusi znova ali uporabi e-pošto.');
        }
      };
      poslji.onclick = async () => {
        if (!posta.reportValidity()) return;
        if (hub.offline) { sporocilo.textContent = 'Za e-pošto potrebuješ povezavo.'; return; }
        poslji.disabled = zacetek.disabled = true;
        sporocilo.textContent = 'Pošiljam …';
        try {
          if (oddaja) await backend.linkEmail(posta.value.trim());
          else await backend.signInWithEmail(posta.value.trim());
          sporocilo.textContent = 'Preveri pošto in odpri povezavo v sporočilu.';
        } catch {
          sporocilo.textContent = 'Pošiljanje ni uspelo. Preveri naslov in poskusi pozneje.';
          zacetek.disabled = false;
        }
        poslji.disabled = false;
      };
      posta.onkeydown = e => { if (e.key === 'Enter') poslji.click(); };
      if (vnos) vnos.onkeydown = e => { if (e.key === 'Enter') zacetek.click(); };
    }
  });
  preklic.abort();
}

/* --------------------------------------------------------------- letni povzetek */
// Od 26. 12. do 15. 1. pasica »Tvoje leto … je pripravljeno« → recap.html (testno: ?offline=1&datum=2026-12-27).
function renderRecapBanner() {
  const el = $('#recapBanner');
  const year = hub.profile ? recapYearFor(hub.today()) : null;
  el.classList.toggle('mg-hidden', !year);
  if (!year) return;
  const u = new URL(hub.link('recap.html'));
  u.searchParams.set('leto', year);
  el.href = u.href;
  el.innerHTML = `<span class="dash-recap__gift" aria-hidden="true">🎁</span>
    <span class="dash-recap__txt"><b>Tvoje leto ${year} je pripravljeno</b>
    <small>Igre, rekordi, nizi, soigralci in skupni pregled družbe.</small></span>
    <span class="mg-btn mg-btn--primary mg-btn--small">Poglej →</span>`;
}

/* --------------------------------------------------------------- zagon */
async function main() {
  try { games = await hub.games(); } catch (e) { console.error('games.json:', e); games = []; }
  renderGames();
  await hub.init({ requireProfile: false });
  if (hub.offline) renderGames();   // igre »samo s povezavo« pokažejo obvestilo
  header();
  renderMoveBanner();
  setupJoin();
  setupQuests();
  setupAdvent();
  let lastUid = null;
  preveriCiljSelitve();
  $('#moveBanner').addEventListener('click', moveModal);
  hub.onProfile(p => { renderMe(p); renderMoveBanner(); if ((p?.id || null) !== lastUid) { lastUid = p?.id || null; loadAch(); renderHero(); renderQuests(); renderAdvent(); renderRecapBanner(); } });
  if (!hub.profile) {
    if (stariPortal && new URLSearchParams(location.search).has('preneseno')) {
      history.replaceState(null, '', './');
      await ui.modal({ title: 'Profil je prenesen', html: '<p>Nadaljuj na miniigre.si v oknu, kjer si vnesel kodo. Ta zavihek lahko zapreš.</p>', actions: [{ label: 'Na starem portalu začni znova' }] });
    }
    renderMe(null);
    renderHero();
    renderQuests();
    renderAdvent();
    ui.profileModal({ required: true, prenos: noviPortal && !hub.offline && !hub.guest && !hub.device ? moveModal : null }).then(() => { renderBoard(); loadAch(); });
  }
  renderBoard();
  renderLobbies();
  let t = null;
  hub.onLobbiesChange(() => { clearTimeout(t); t = setTimeout(renderLobbies, 250); });
  setInterval(() => { if (document.visibilityState === 'visible') renderLobbies(); }, 15000);

  document.getElementById('filters').addEventListener('click', e => {
    const b = e.target.closest('.mg-tab');
    if (!b) return;
    filter = b.dataset.f;
    document.querySelectorAll('#filters .mg-tab').forEach(x => x.setAttribute('aria-selected', x === b));
    renderGames();
  });
  document.getElementById('boardTabs').addEventListener('click', e => {
    const b = e.target.closest('.mg-tab');
    if (b) { boardTab = b.dataset.b; renderBoard(); }
  });
}

main();
