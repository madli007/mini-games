/* MINI GAMES — javni profil igralca (profile.html?id=<uuid>; brez id = moj profil)
   Vizitka, statistika (RPC public_profile), dosežki po igrah (katalog shared/achievements.js) in rekordi. */
import { hub, ui, util, economy as E, cosmetics as K, achievements as AC } from './shared/hub.js';

const $ = s => document.querySelector(s);
const esc = ui.esc;
const TABS = [['pregled', 'Pregled'], ['dosezki', 'Dosežki'], ['rekordi', 'Rekordi']];
const FILTERS = [['all', 'Vsi'], ['on', 'Odklenjeni'], ['off', 'Manjkajoči']];
const REWARDS = AC.rewardsIndex([...K.CATALOG, ...K.GAME_ITEMS]);
const fmtDate = d => { try { return new Date(d).toLocaleDateString('sl-SI'); } catch { return ''; } };
const fmtDay = d => (d ? d.split('-').reverse().map(Number).join('. ') : '');
const num = n => (Number(n) || 0).toLocaleString('sl-SI');

let games = [];
let ART = {};             // naslovne slike iger (ui.loadArt)
let view = null;          // { p, stats, rows, mine, own, prog }
let tab = 'pregled';
let filter = 'all';

const gameById = id => games.find(g => g.id === id);
const icon = g => (g && /\.(svg|png)$/i.test(g.icon) ? `<img src="${esc(g.icon)}" alt="">` : esc(g?.icon || '🎮'));
const gameName = id => (id === 'hub' ? 'Splošno' : gameById(id)?.name || id);
const gameIcon = id => (id === 'hub' ? '⭐' : icon(gameById(id)));

/* ------------------------------------------------------------ zagon */
async function main() {
  try { games = await hub.games(); } catch (e) { console.error('games.json:', e); games = []; }
  ART = await ui.loadArt();
  await hub.init({ requireProfile: false });
  ui.header({ title: 'Profil', join: true, chip: 'profile' });
  const q = new URLSearchParams(location.search).get('id');
  const want = TABS.some(t => t[0] === location.hash.slice(1)) ? location.hash.slice(1) : 'pregled';
  tab = want;
  const id = q && /^[A-Za-z0-9_-]{1,64}$/.test(q) ? q : q ? '' : hub.userId;
  if (!q && (!hub.profile || hub.guest || hub.device)) { renderNoProfile(); return; }   // gost / TV nimata javnega profila
  await load(id);
  let lastXp = hub.profile?.xp;
  hub.onProfile(p => { if (view?.own && p && (p.xp !== lastXp || p.equipped !== view.p.equipped)) { lastXp = p.xp; view.p = p; renderCard(); } });
  addEventListener('hashchange', () => {
    const h = location.hash.slice(1);
    if (TABS.some(t => t[0] === h) && h !== tab) { tab = h; renderTabs(); }
  });
}

function renderNoProfile() {
  $('#main').innerHTML = `<section class="mg-card pf-empty">
    <p>Še nimaš profila. Izberi vzdevek in avatar — profil bodo lahko videli tudi prijatelji.</p>
    <button class="mg-btn mg-btn--primary" id="mk">Ustvari profil</button>
    <a class="mg-btn mg-btn--ghost" href="${esc(hub.link(''))}">← Nazaj na hub</a></section>`;
  $('#mk').onclick = async () => { const p = await ui.profileModal({ required: false }); if (p) load(hub.userId); };
}

function renderMissing() {
  document.title = 'Profil ni najden · MINI GAMES';
  $('#main').innerHTML = `<section class="mg-card pf-empty">
    <div class="pf-empty__ic" aria-hidden="true">🕵️</div>
    <h1 class="mg-title">Profila ni</h1>
    <p class="mg-muted">Igralca s to povezavo ne najdemo. Morda je povezava napačna ali je profil izbrisan${hub.offline ? ' (v offline načinu so vidni le profili iz tega brskalnika)' : ''}.</p>
    <a class="mg-btn mg-btn--primary" href="${esc(hub.link(''))}">← Nazaj na hub</a></section>`;
}

async function load(id) {
  $('#main').innerHTML = '<div class="mg-empty"><span class="mg-spin"></span></div>';
  if (!id) { renderMissing(); return; }
  const own = id === hub.userId;
  const [{ profile, stats }, rows, mine] = await Promise.all([
    hub.getPublicProfile(id),
    hub.getAchievements({ game: null, userId: id }).catch(e => { console.warn(e); return []; }),
    !own && hub.profile ? hub.getAchievements({ game: null }).catch(() => []) : Promise.resolve(null),
  ]);
  if (!profile) { renderMissing(); return; }
  const live = games.filter(g => g.status === 'live').map(g => g.id);
  view = {
    p: own && hub.profile ? hub.profile : profile, stats, rows, own,
    mine: mine ? new Set(mine.map(a => a.game + ':' + a.key)) : null,
    prog: AC.progress(rows, { order: live }),
    holders: new Map((stats?.ach_stats || []).map(s => [s.game + ':' + s.key, s.holders])),
  };
  document.title = `${profile.nickname} · Profil · MINI GAMES`;
  $('#main').innerHTML = `<section class="mg-card pf-card mg-banner" id="card"></section>
    <div class="mg-tabs pf-tabs" role="tablist" id="tabs">${TABS.map(([k, l]) => `<button class="mg-tab" role="tab" data-t="${k}" id="tab-${k}" aria-controls="panel">${l}</button>`).join('')}</div>
    <section id="panel" role="tabpanel"></section>`;
  $('#tabs').addEventListener('click', e => {
    const b = e.target.closest('[data-t]');
    if (!b) return;
    tab = b.dataset.t;
    try { history.replaceState(null, '', '#' + tab); } catch { /* ignore */ }
    renderTabs();
  });
  $('#panel').addEventListener('click', onPanelClick);
  renderCard();
  renderTabs();
}

/* ------------------------------------------------------------ vizitka */
function streakNow(p) {
  return p.streak > 0 && p.streak_day && (p.streak_day === hub.dailySeed() || p.streak_day === E.addDays(hub.dailySeed(), -1)) ? p.streak : 0;
}

function renderCard() {
  const { p, own } = view;
  const el = $('#card');
  const banner = K.item(p.equipped?.banner);
  el.style.setProperty('--bni', banner?.kind === 'banner' ? banner.value : '');
  el.classList.toggle('mgc-anim-bg', !!banner?.anim);
  el.classList.toggle('pf-card--banner', banner?.kind === 'banner');
  // brez pasice: slika najljubše igre (ali igre z najboljšim mestom)
  const fav = banner?.kind === 'banner' ? null : gameById(view.stats?.fav_game?.game) || gameById(view.stats?.records?.[0]?.game);
  el.classList.toggle('pf-card--art', !!fav);
  el.style.setProperty('--gc', fav?.color || '');
  const lv = hub.level(p.xp || 0);
  const title = K.item(p.equipped?.title);
  const badge = K.item(p.equipped?.badge);
  const st = streakNow(p);
  el.innerHTML = `${fav ? ui.gameArt(fav, ART, { eager: true }) : ''}<div class="pf-card__av">${ui.avatar(p, 'xl')}</div>
    <div class="pf-card__info">
      <h1 class="pf-card__name">${ui.name(p)}${badge?.kind === 'badge' ? ` <span class="mg-who__badge" title="${esc(badge.name)}">${esc(badge.value)}</span>` : ''}</h1>
      ${title?.kind === 'title' ? `<div class="mg-who__title mgc-${esc(title.id)}">${esc(title.value)}</div>` : ''}
      <div class="pf-card__lvl">NIVO ${lv.level} · ${num(p.xp)} XP</div>
      <div class="mg-xpbar pf-card__xp" title="${lv.current}/${lv.next} XP do naslednjega nivoja"><i style="width:${(lv.progress * 100).toFixed(1)}%"></i></div>
      <div class="pf-card__meta mg-small">
        <span title="Zaporedni dnevi igranja">🔥 ${st ? esc(util.plural(st, 'dan', 'dneva', 'dnevi', 'dni')) : 'niz 0'}</span>
        <span class="mg-muted" title="Najdaljši niz dni">najdaljši ${esc(util.plural(Math.max(p.best_streak || 0, st), 'dan', 'dneva', 'dnevi', 'dni'))}</span>
        ${p.created_at ? `<span class="mg-muted">član od ${esc(fmtDate(p.created_at))}</span>` : ''}
      </div>
    </div>
    ${own ? `<div class="pf-card__actions">
      <button class="mg-btn mg-btn--primary mg-btn--small" type="button" id="edit">✏️ Uredi profil</button>
      <a class="mg-btn mg-btn--cyan mg-btn--small" href="${esc(hub.link('shop.html#moje'))}">🎨 Garderoba</a></div>` : ''}`;
  el.querySelector('#edit')?.addEventListener('click', () => ui.profileModal());
}

/* ------------------------------------------------------------ zavihki */
function renderTabs() {
  document.querySelectorAll('#tabs [data-t]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.t === tab)));
  $('#panel').setAttribute('aria-labelledby', 'tab-' + tab);
  ({ pregled: renderOverview, dosezki: renderAch, rekordi: renderRecords })[tab]();
}

function onPanelClick(e) {
  const go = e.target.closest('[data-go]');
  if (go) { tab = go.dataset.go; try { history.replaceState(null, '', '#' + tab); } catch { /* ignore */ } renderTabs(); scrollTo({ top: 0, behavior: 'smooth' }); return; }
  const f = e.target.closest('[data-f]');
  if (f) { filter = f.dataset.f; renderAch(); }
}

/* ------------------------------------------------------------ pregled */
function stat(ic, value, label, sub = '', go = '') {
  const tag = go ? `button type="button" data-go="${go}"` : 'div';
  return `<${tag} class="pf-stat${go ? ' pf-stat--go' : ''}"><span class="pf-stat__ic" aria-hidden="true">${ic}</span>
    <span class="pf-stat__v">${value}</span><span class="pf-stat__l">${esc(label)}</span>${sub ? `<span class="pf-stat__s">${sub}</span>` : ''}</${go ? 'button' : 'div'}>`;
}

function renderOverview() {
  const { p, stats, prog, own } = view;
  const fav = stats?.fav_game;
  const tiles = [
    stats ? stat('🎮', num(stats.games), 'odigranih iger', stats.log_start ? `od ${esc(fmtDay(stats.log_start))}` : '') : '',
    stats ? stat('📅', num(stats.days_played), 'dni igranja') : '',
    fav ? stat(gameIcon(fav.game), esc(gameName(fav.game)), 'najljubša igra', esc(util.plural(fav.n, 'igra', 'igri', 'igre', 'iger'))) : '',
    stat('🏆', `${prog.unlocked}<small> / ${prog.total}</small>`, 'dosežkov', '', 'dosezki'),
    stats ? stat('🎨', num(stats.items), 'predmetov kozmetike') : '',
    own ? stat('🪙', ui.coins(p.coins || 0), 'kovancev', '<span class="mg-muted">vidiš samo ti</span>') : '',
    stat('🔥', num(Math.max(p.best_streak || 0, streakNow(p))), 'najdaljši niz dni'),
  ].join('');
  const recent = [...view.rows].sort((a, b) => (a.unlocked_at < b.unlocked_at ? 1 : -1)).slice(0, 6);
  const top = (stats?.records || []).filter(r => gameById(r.game)).slice(0, 3);
  $('#panel').innerHTML = `<div class="pf-stats">${tiles}</div>
    ${stats ? '' : '<p class="mg-small mg-muted">Statistike iger ni bilo mogoče naložiti.</p>'}
    <div class="pf-cols">
      <section class="mg-card pf-sec">
        <div class="mg-row mg-row--between"><h2 class="mg-title pf-h">Zadnji dosežki</h2><button class="mg-btn mg-btn--ghost mg-btn--small" data-go="dosezki">Vsi →</button></div>
        ${recent.length ? `<div class="pf-recent">${recent.map(a => {
          const d = AC.def(a.game, a.key);
          return `<div class="pf-recent__i"><span class="pf-recent__ic">${esc(d?.icon || a.icon || '🏆')}</span>
            <span class="pf-recent__t"><b>${esc(d?.title || a.title || a.key)}</b><small class="mg-muted">${gameIcon(a.game)} ${esc(gameName(a.game))} · ${esc(fmtDate(a.unlocked_at))}</small></span></div>`;
        }).join('')}</div>` : `<div class="mg-empty">${own ? 'Še nimaš dosežkov. Zaigraj kaj!' : 'Še nima dosežkov.'}</div>`}
      </section>
      <section class="mg-card pf-sec">
        <div class="mg-row mg-row--between"><h2 class="mg-title pf-h">Najboljša mesta</h2><button class="mg-btn mg-btn--ghost mg-btn--small" data-go="rekordi">Vsi →</button></div>
        ${top.length ? recordTiles(top) : `<div class="mg-empty">${stats ? 'Še ni rezultatov na lestvicah.' : 'Ni podatkov.'}</div>`}
      </section>
    </div>`;
}

/* ------------------------------------------------------------ rekordi */
const MEDAL = ['🥇', '🥈', '🥉'];
function fmtScore(g, v) {
  const unit = g?.scoreUnit ? ' ' + g.scoreUnit : '';
  return num(v) + unit;
}

/** Rekordi kot ploščice s sliko igre: rezultat in mesto na lestvici vseh časov. */
function recordTiles(list) {
  return `<div class="pf-recs">${list.map(r => {
    const g = gameById(r.game);
    return `<a class="pf-rec" href="${esc(hub.link(g.path))}" style="--gc:${esc(g.color || '#ffd23f')}">${ui.gameArt(g, ART)}
      <span class="pf-rec__rk${r.rank <= 3 ? ' is-top' : ''}" title="Mesto na lestvici vseh časov (najboljši rezultat vsakega igralca)">${r.rank <= 3 ? MEDAL[r.rank - 1] + ' ' : ''}${r.rank}.<small> / ${r.total}</small></span>
      <span class="pf-rec__b"><b class="pf-rec__n">${esc(g.name)}</b><span class="pf-rec__v">${esc(fmtScore(g, r.best))}</span></span></a>`;
  }).join('')}</div>`;
}

function renderRecords() {
  const { stats } = view;
  const order = games.map(g => g.id);
  const list = (stats?.records || []).filter(r => gameById(r.game))
    .sort((a, b) => order.indexOf(a.game) - order.indexOf(b.game));
  $('#panel').innerHTML = `<section class="mg-card pf-sec">
    <h2 class="mg-title pf-h">Rekordi po igrah</h2>
    <p class="mg-small mg-muted">Najboljši rezultat v vsaki igri (vse lestvice igre skupaj) in mesto med vsemi igralci.</p>
    ${!stats ? '<div class="mg-empty">Rekordov ni bilo mogoče naložiti.</div>'
      : list.length ? recordTiles(list) : '<div class="mg-empty">Še ni rezultatov na lestvicah.</div>'}
  </section>`;
}

/* ------------------------------------------------------------ dosežki */
const viewer = () => hub.profile || { avatar: { emoji: '🙂', color: '#4de1ff' }, equipped: {} };

function rewardHtml(game, key) {
  const items = REWARDS.get(game + ':' + key);
  if (!items) return '';
  return items.map(it => {
    let pv = '';
    if (it.kind === 'frame' || it.kind === 'bg' || it.kind === 'emoji') pv = ui.avatar({ avatar: viewer().avatar, equipped: { [it.kind]: it.id } }, 'sm');
    else if (it.kind === 'badge') pv = `<span class="pf-rw__ic">${esc(it.value)}</span>`;
    else if (it.kind === 'banner') pv = `<span class="pf-rw__sw" style="background:${esc(it.value)}"></span>`;
    else if (it.kind === 'game') pv = `<span class="pf-rw__ic">${esc(it.value?.icon || it.value?.emoji || K.GAME_ICONS[it.game] || '🎮')}</span>`;
    else if (it.kind === 'title') pv = '<span class="pf-rw__ic">🏷️</span>';
    else if (it.kind === 'win') pv = '<span class="pf-rw__ic">🎉</span>';
    const one = it.kind === 'game' ? (K.GAME_SLOT_ONE[it.slot] || it.slot) : (K.SLOT_ONE[it.kind] || it.kind);
    return `<span class="pf-rw" title="Odklene ${esc(one)}: ${esc(it.name)}">${pv}<span>→ ${esc(one)} ${esc(it.name)}</span></span>`;
  }).join('');
}

function tile(a) {
  const hidden = a.hidden && !a.unlocked;
  const k = a.game + ':' + a.key;
  const h = view.holders.get(k);
  const players = view.stats?.players || 0;
  const rare = a.unlocked && h && players > 1 ? Math.max(1, Math.round((h / players) * 100)) : null;
  const both = view.mine && view.mine.has(k);
  return `<div class="pf-ach ${a.unlocked ? 'is-on' : 'is-off'}${hidden ? ' is-hidden' : ''}">
    <span class="pf-ach__ic" aria-hidden="true">${hidden ? '❔' : esc(a.icon)}${a.unlocked ? '' : '<i>🔒</i>'}</span>
    <span class="pf-ach__txt">
      <b class="pf-ach__t">${hidden ? '???' : esc(a.title)}</b>
      <span class="pf-ach__d">${hidden ? 'Skrit dosežek — odkrij ga sam.' : esc(a.desc)}</span>
      <span class="pf-ach__meta">${a.unlocked ? `<span>✓ ${esc(fmtDate(a.at))}</span>` : '<span class="mg-muted">zaklenjeno</span>'}
        ${rare != null ? `<span class="pf-ach__rare" title="Delež igralcev s tem dosežkom">${rare} % igralcev</span>` : ''}
        ${both ? '<span class="pf-ach__both" title="Ta dosežek imaš tudi ti">✓ tudi ti</span>' : ''}</span>
      ${hidden ? '' : rewardHtml(a.game, a.key)}
    </span></div>`;
}

function extraTile(x) {
  return `<div class="pf-ach is-on pf-ach--extra"><span class="pf-ach__ic" aria-hidden="true">${esc(x.icon)}</span>
    <span class="pf-ach__txt"><b class="pf-ach__t">${esc(x.title)}</b><span class="pf-ach__meta"><span>✓ ${esc(fmtDate(x.at))}</span></span></span></div>`;
}

function renderAch() {
  const { prog, own } = view;
  const keep = it => (filter === 'all' || (filter === 'on') === it.unlocked);
  const pct = prog.total ? (prog.unlocked / prog.total) * 100 : 0;
  const groups = prog.byGame.map(g => {
    const cats = g.cats.map(c => ({ ...c, items: c.items.filter(keep) })).filter(c => c.items.length);
    const extra = filter === 'off' ? [] : g.extra;
    if (!cats.length && !extra.length) return '';
    const gp = g.total ? (g.unlocked / g.total) * 100 : 0;
    const single = g.cats.length === 1;
    const extraBy = new Map();
    for (const x of extra) { if (!extraBy.has(x.label)) extraBy.set(x.label, []); extraBy.get(x.label).push(x); }
    return `<details class="pf-grp${g.unlocked === g.total && g.total ? ' is-done' : ''}" ${g.unlocked > 0 || filter === 'on' ? 'open' : ''} style="--gc:${esc(gameById(g.game)?.color || '#ffd23f')}">
      <summary class="pf-grp__head">${gameById(g.game) ? ui.gameArt(gameById(g.game), ART) : ''}
        <span class="pf-grp__ic">${gameIcon(g.game)}</span>
        <span class="pf-grp__name">${esc(gameName(g.game))}</span>
        <span class="pf-grp__n">${g.unlocked} / ${g.total}</span>
        <span class="mg-xpbar pf-grp__bar"><i style="width:${gp.toFixed(1)}%"></i></span>
      </summary>
      ${cats.map(c => `${single ? '' : `<h3 class="pf-cat">${esc(c.label)}</h3>`}<div class="pf-achs">${c.items.map(tile).join('')}</div>`).join('')}
      ${[...extraBy].map(([label, xs]) => `<h3 class="pf-cat">${esc(label)} <small class="mg-muted">· ne štejejo v skupno</small></h3><div class="pf-achs">${xs.map(extraTile).join('')}</div>`).join('')}
    </details>`;
  }).join('');
  const other = filter === 'off' || !prog.other.length ? '' : `<details class="pf-grp" open>
    <summary class="pf-grp__head"><span class="pf-grp__ic">📦</span><span class="pf-grp__name">Ostalo</span><span class="pf-grp__n">${prog.other.length}</span></summary>
    <div class="pf-achs">${prog.other.map(extraTile).join('')}</div></details>`;
  $('#panel').innerHTML = `<section class="mg-card pf-sum">
      <div class="pf-sum__top">
        <span class="pf-sum__n"><b>${prog.unlocked}</b> / ${prog.total}</span>
        <span class="mg-muted">${own ? 'tvojih' : 'odklenjenih'} dosežkov · ${Math.round(pct)} %</span>
      </div>
      <div class="mg-xpbar pf-sum__bar"><i style="width:${pct.toFixed(1)}%"></i></div>
      <div class="mg-tabs pf-filters" role="group" aria-label="Filter dosežkov">${FILTERS.map(([k, l]) => `<button class="mg-tab" type="button" data-f="${k}" aria-pressed="${k === filter}" aria-selected="${k === filter}">${l}</button>`).join('')}</div>
      ${view.mine ? '<p class="mg-small mg-muted" style="margin:0">»✓ tudi ti« = dosežek imaš tudi ti.</p>' : ''}
    </section>
    <div class="pf-groups">${groups || '<div class="mg-empty">Ni dosežkov za ta filter.</div>'}${other}</div>`;
}

main();
