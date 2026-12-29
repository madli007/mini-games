/* MINI GAMES — trgovina in garderoba (shop.html) */
import { hub, ui, util, cosmetics as K, economy as E } from './shared/hub.js';

const $ = s => document.querySelector(s);
const esc = ui.esc;
const TABS = [...K.SLOTS, 'igre', 'kazino', 'moje'];
const TAB_LABEL = { ...K.SLOT_LABEL, igre: 'Za igre', kazino: 'Kazino', moje: 'Moje' };
const TAB_ICON = { frame: '🖼️', emoji: '😎', bg: '🎨', name: '✍️', title: '🏷️', badge: '🎖️', win: '🎉', banner: '🚩', igre: '🎮', kazino: '🎰', moje: '👕' };
const GAMES = Object.keys(K.GAME_SLOTS);
/** Privzeti videz skakalca (kot DEFAULT_SKIN v games/skoki/render/jumper.js) za predogled opreme. */
const SK_BASE = { suit: '#e63946', suit2: '#ffffff', helmet: '#ffd23f', skis: '#1d3557', skiTip: '#ffd23f', flag: '' };
const WIN_ICON = { confetti: '🎊', fireworks: '🎆', pixelrain: '🟪', stars: '⭐', gg: 'GG', snow: '❄️', coins: '🪙' };

let ART = {};             // naslovne slike iger (ui.loadArt)
let shop = null;          // hub.getShop()
let tab = 'frame';
let rarity = 'all';
let gameF = 'all', slotF = 'all';   // filtra v zavihku »Za igre«
const isChips = it => K.currencyOf(it) === 'chips';
const isIskre = it => K.currencyOf(it) === 'iskre';
const cur = it => ({ chips: '🎰', iskre: '✦' }[K.currencyOf(it)] || '🪙');
/** Koliko imam valute, v kateri se predmet plača (žetoni in iskre: null = samo s povezavo). */
const balance = it => (isChips(it) ? shop.chips : isIskre(it) ? shop.iskre : hub.coins);
const ONLINE_ONLY = { chips: 'Kazino deluje samo s povezavo', iskre: 'Iskre ✦ so samo s povezavo' };
const slotKey = it => (it.kind === 'game' ? it.game + '.' + it.slot : it.kind);
const slotOne = it => (it.kind === 'game' ? (K.GAME_SLOT_ONE[it.slot] || it.slot) + ' · ' + (K.GAME_NAMES[it.game] || it.game) : K.SLOT_ONE[it.kind]);

/* ------------------------------------------------------------ pomožne */

/** Moj profil (ali privzet za predogled). */
function me() {
  return hub.profile || { nickname: 'Ti', avatar: { emoji: '🙂', color: '#ffd23f' }, equipped: {}, coins: 0 };
}

/** Profil z eno zamenjano opremo (predogled »na mojem avatarju«). */
function withItem(it) {
  const p = me();
  return { ...p, equipped: { ...(p.equipped || {}), [it.kind]: it.id } };
}

/** Vzdevek + značka + naslov (brez avatarja). */
function nameBlock(p) {
  const badge = K.item(p.equipped?.badge), title = K.item(p.equipped?.title);
  return `<div class="shop-hero__who">
    <div class="shop-hero__name">${ui.name(p)}${badge?.kind === 'badge' ? ` <span class="mg-who__badge">${esc(badge.value)}</span>` : ''}</div>
    ${title?.kind === 'title' ? `<div class="mg-who__title mgc-${esc(title.id)}">${esc(title.value)}</div>` : ''}</div>`;
}

/** Predogled predmeta na mojem avatarju. */
function previewHtml(it, big = false) {
  const p = withItem(it);
  switch (it.kind) {
    case 'frame': case 'emoji': case 'bg':
      return `<div class="shop-pv">${ui.avatar(p, big ? 'xl' : 'lg')}</div>`;
    case 'name': case 'title': case 'badge':
      return `<div class="shop-pv shop-pv--who">${ui.who(p, big ? 'lg' : '', { link: false })}</div>`;
    case 'win':
      return `<div class="shop-pv shop-pv--win"><span class="shop-pv__fx">${esc(WIN_ICON[it.value] || '🎉')}</span>
        <button type="button" class="mg-btn mg-btn--ghost mg-btn--small" data-fx="${esc(it.value)}">▶ Predogled</button></div>`;
    case 'banner':
      return `<div class="shop-pv shop-pv--banner ${it.anim ? 'mgc-anim-bg' : ''}" style="--bni:${esc(it.value)}">${ui.who(p, big ? 'lg' : '', { link: false })}</div>`;
    case 'game':
      return gamePreview(it, big);
    default:
      return '';
  }
}

let aluTece = false;
/** Kovinarja ali pokal nariše igra sama (games/aluminijada/view/oprema.js); gibljiva predmeta se vrtita, dokler sta na strani. */
async function oziviAluminijado() {
  if (aluTece) return; aluTece = true;
  const mirno = matchMedia('(prefers-reduced-motion: reduce)').matches;
  try {
    const { predogled } = await import('./games/aluminijada/view/oprema.js');
    for (let t = performance.now(); ;) {
      const vsi = [...document.querySelectorAll('canvas[data-alu]')], novi = vsi.filter(c => !c.dataset.ok || (!mirno && K.item(c.dataset.alu)?.anim));
      for (const c of novi) { predogled(c, K.item(c.dataset.alu), null, c.dataset.ok ? (performance.now() - t) / 1000 : 0); c.dataset.ok = 1; }
      if (!vsi.length || !vsi.some(c => !mirno && K.item(c.dataset.alu)?.anim)) break;
      await new Promise(r => setTimeout(r, 60));
    }
  } catch (e) { console.warn('predogled Aluminijade:', e); } finally { aluTece = false; }
}

let obrambaTece = false;
/** Košček hale Alu obrambe nariše igra sama (games/alu-obramba/oprema.js); gibljejo se zastave in izstrelki na zaslonu. */
async function oziviObrambo() {
  if (obrambaTece) return; obrambaTece = true;
  const mirno = matchMedia('(prefers-reduced-motion: reduce)').matches;
  try {
    const { predogled } = await import('./games/alu-obramba/oprema.js');
    for (const t = performance.now(); ;) {
      const vsi = [...document.querySelectorAll('canvas[data-obr]')], ms = performance.now() - t;
      for (const c of vsi) {
        const it = K.item(c.dataset.obr), r = c.getBoundingClientRect();
        if (c.dataset.ok && (mirno || (!it.anim && +c.dataset.ok < ms - 400 && ms > 4000) || r.bottom < 0 || r.top > innerHeight)) continue;      // mirne slike se osvežujejo le, dokler se nalagajo ilustracije
        await predogled(c, it, mirno ? 0 : ms + 1); c.dataset.ok = Math.round(ms) + 1;
      }
      if (!vsi.length || (mirno && ms > 4000)) break;
      await new Promise(r => setTimeout(r, 60));
    }
  } catch (e) { console.warn('predogled Alu obrambe:', e); } finally { obrambaTece = false; }
}

let laneTece = false;
/** Bazo s praporjem ali učinkom nove dobe nariše igra sama (games/lane-wars/oprema.js); giblje se samo, kar je na zaslonu. */
async function oziviLaneWars() {
  if (laneTece) return; laneTece = true;
  const mirno = matchMedia('(prefers-reduced-motion: reduce)').matches;
  try {
    const { predogled } = await import('./games/lane-wars/oprema.js');
    for (const t = performance.now(); ;) {
      const vsi = [...document.querySelectorAll('canvas[data-lane]')];
      for (const c of vsi) {
        if (c.dataset.ok) { const r = c.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) continue; }
        predogled(c, K.item(c.dataset.lane), mirno ? 0 : performance.now() - t + 1); c.dataset.ok = 1;
      }
      if (!vsi.length || mirno) break;
      await new Promise(r => setTimeout(r, 60));
    }
  } catch (e) { console.warn('predogled Lane wars:', e); } finally { laneTece = false; }
}

let gnecaTece = false;
/** Top ali tekače v kostumu nariše igra sama (games/gneca/oprema.js); slike mirujejo. */
async function oziviGneco() {
  if (gnecaTece) return; gnecaTece = true;
  try {
    const { predogled } = await import('./games/gneca/oprema.js');
    await new Promise(r => setTimeout(r, 0));     // kartice so takrat že v strani
    for (const c of document.querySelectorAll('canvas[data-gneca]:not([data-ok])')) { predogled(c, K.item(c.dataset.gneca)); c.dataset.ok = 1; }
  } catch (e) { console.warn('predogled Gneče:', e); } finally { gnecaTece = false; }
}

let svetisceTece = false;
/** Iskalca v opremi, zaslon ali sled nariše igra sama (games/svetisce/oprema.js); slike mirujejo. */
async function oziviSvetisce() {
  if (svetisceTece) return; svetisceTece = true;
  try {
    const { predogled } = await import('./games/svetisce/oprema.js');
    await new Promise(r => setTimeout(r, 0));     // kartice so takrat že v strani
    for (const c of document.querySelectorAll('canvas[data-svetisce]:not([data-ok])')) { predogled(c, K.item(c.dataset.svetisce)); c.dataset.ok = 1; }
  } catch (e) { console.warn('predogled Poti v svetišče:', e); } finally { svetisceTece = false; }
}

/** Predogled predmeta za igro: skakalec z mojo opremo in tem predmetom (Smučarski skoki). */
function gamePreview(it, big = false) {
  if (it.game === 'aluminijada') { oziviAluminijado(); return `<div class="shop-pv shop-pv--game" role="img" aria-label="Predogled: ${esc(it.name)}"><canvas data-alu="${esc(it.id)}" width="${big ? 440 : 300}" height="${big ? 264 : 180}" style="width:${big ? 220 : 150}px;height:${big ? 132 : 90}px" aria-hidden="true"></canvas></div>`; }
  if (it.game === 'alu-obramba') { oziviObrambo(); return `<div class="shop-pv shop-pv--game" role="img" aria-label="Predogled: ${esc(it.name)}"><canvas data-obr="${esc(it.id)}" width="${big ? 440 : 300}" height="${big ? 264 : 180}" style="width:${big ? 220 : 150}px;max-width:100%;aspect-ratio:5/3" aria-hidden="true"></canvas></div>`; }
  if (it.game === 'lane-wars') { oziviLaneWars(); return `<div class="shop-pv shop-pv--game" role="img" aria-label="Predogled: ${esc(it.name)}"><canvas data-lane="${esc(it.id)}" width="${big ? 440 : 300}" height="${big ? 264 : 180}" style="width:${big ? 220 : 150}px;max-width:100%;aspect-ratio:5/3" aria-hidden="true"></canvas></div>`; }
  if (it.game === 'gneca') { oziviGneco(); return `<div class="shop-pv shop-pv--game" role="img" aria-label="Predogled: ${esc(it.name)}"><canvas data-gneca="${esc(it.id)}" width="${big ? 440 : 300}" height="${big ? 264 : 180}" style="width:${big ? 220 : 150}px;max-width:100%;aspect-ratio:5/3" aria-hidden="true"></canvas></div>`; }
  if (it.game === 'svetisce') { oziviSvetisce(); return `<div class="shop-pv shop-pv--game" role="img" aria-label="Predogled: ${esc(it.name)}"><canvas data-svetisce="${esc(it.id)}" width="${big ? 500 : 300}" height="${big ? 300 : 180}" style="width:${big ? 220 : 150}px;max-width:100%;aspect-ratio:5/3;image-rendering:pixelated;border-radius:8px" aria-hidden="true"></canvas></div>`; }
  if (it.game !== 'skoki') {
    // splošen predogled: value.swatch (CSS ozadje) in value.icon (npr. teme in razkritja Herodla)
    const v = it.value || {};
    return `<div class="shop-pv${v.swatch ? ' shop-pv--swatch' : ''}"${v.swatch ? ` style="background:${esc(v.swatch)}"` : ''}><span class="shop-pv__fx">${esc(v.icon || K.GAME_ICONS[it.game] || '🎮')}</span></div>`;
  }
  const s = { ...SK_BASE };
  const put = x => {
    if (!x) return;
    const v = x.value;
    if (x.slot === 'suit') { s.suit = v.suit; s.suit2 = v.suit2; }
    if (x.slot === 'helmet') s.helmet = v.helmet;
    if (x.slot === 'skis') { s.skis = v.skis; s.skiTip = v.skiTip; }
    if (x.slot === 'flag') s.flag = v.emoji;
  };
  for (const sl of K.GAME_SLOTS.skoki) put(K.gameItemOf(me().equipped, 'skoki', sl));
  put(it);
  const w = big ? 220 : 150, id = 'sky-' + esc(it.id) + (big ? '-b' : '');
  return `<div class="shop-pv shop-pv--game" role="img" aria-label="Predogled: ${esc(it.name)}"><svg viewBox="0 0 150 90" width="${w}" height="${Math.round(w * 0.6)}" aria-hidden="true">
    <defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1b2a6e"/><stop offset="1" stop-color="#4d8fd6"/></linearGradient></defs>
    <rect width="150" height="90" rx="10" fill="url(#${id})"/>
    <path d="M0 78 Q75 58 150 70 L150 90 L0 90Z" fill="#e9f4ff"/>
    <g transform="rotate(-14 75 45)">
      <g transform="rotate(-10 75 60)"><rect x="20" y="58" width="104" height="4" rx="2" fill="${esc(s.skis)}"/><rect x="118" y="58" width="9" height="4" rx="2" fill="${esc(s.skiTip)}"/></g>
      <g transform="rotate(-3 75 66)"><rect x="24" y="64" width="104" height="4" rx="2" fill="${esc(s.skis)}"/><rect x="122" y="64" width="9" height="4" rx="2" fill="${esc(s.skiTip)}"/></g>
      <path d="M48 57 L96 40 L100 47 L54 64Z" fill="${esc(s.suit)}"/>
      <path d="M60 53 L93 41 L94 44 L61 56Z" fill="${esc(s.suit2)}"/>
      <circle cx="104" cy="39" r="8" fill="${esc(s.helmet)}"/><rect x="105" y="37" width="8" height="4" rx="2" fill="#ff7a1a"/>
    </g>${s.flag ? `<text x="140" y="20" font-size="16" text-anchor="end">${esc(s.flag)}</text>` : ''}</svg></div>`;
}

/** Gumb/stanje predmeta. */
function actionHtml(it) {
  if (it.equipped) return `<button type="button" class="mg-btn mg-btn--ghost mg-btn--small mg-btn--block" data-unequip="${esc(slotKey(it))}">✓ Opremljeno · sneži</button>`;
  if (it.owned) return `<button type="button" class="mg-btn mg-btn--green mg-btn--small mg-btn--block" data-equip="${esc(it.id)}">Opremi</button>`;
  if (it.locked) return `<button type="button" class="mg-btn mg-btn--ghost mg-btn--small mg-btn--block" disabled>🔒 ${esc(it.reason)}</button>`;
  if (it.price === 0) return `<button type="button" class="mg-btn mg-btn--cyan mg-btn--small mg-btn--block" data-buy="${esc(it.id)}">Odkleni</button>`;
  if (balance(it) === null) return `<button type="button" class="mg-btn mg-btn--ghost mg-btn--small mg-btn--block" disabled>${hub.offline || hub.profile ? ONLINE_ONLY[K.currencyOf(it)] : 'Najprej izberi vzdevek'}</button>`;
  const poor = it.priceToday > balance(it);
  return `<button type="button" class="mg-btn ${poor ? 'mg-btn--ghost' : 'mg-btn--primary'} mg-btn--small mg-btn--block" data-buy="${esc(it.id)}">Kupi · ${ui.coins(it.priceToday)} ${cur(it)}</button>`;
}

function priceHtml(it) {
  if (it.price === 0) return `<span class="shop-price">${it.unlock?.free ? 'Brezplačno' : 'Odklep'}</span>`;
  return `<span class="shop-price">${it.offer ? `<s>${ui.coins(it.price)}</s> ` : ''}<b>${ui.coins(it.priceToday)}</b> ${cur(it)}</span>`;
}

function cardHtml(it) {
  const condText = K.checkUnlock(it.unlock, { level: 0, achievements: [], streak: 0 }).reason || '';
  const cond = it.unlock && !it.unlock.free && !it.owned
    ? (it.locked
      ? `<span class="shop-cond">${esc(condText)}${it.price ? ' + nakup' : ''}</span>`
      : `<span class="shop-cond shop-cond--ok">✓ Pogoj izpolnjen</span>`)
    : '';
  return `<article class="shop-item mg-rar-${esc(it.rarity)} ${it.owned ? 'is-owned' : ''} ${it.equipped ? 'is-equipped' : ''} ${it.locked && !it.owned ? 'is-locked' : ''}" data-id="${esc(it.id)}">
    ${it.offer ? '<span class="shop-item__deal">−25 %</span>' : ''}
    ${previewHtml(it)}
    <div class="shop-item__body">
      <div class="shop-item__name">${esc(it.name)}</div>
      <div class="shop-item__meta"><span class="shop-rar">${esc(K.RARITY_LABEL[it.rarity])}${it.kind === 'game' ? ' · ' + esc(K.GAME_SLOT_ONE[it.slot] || '') : ''}</span>${priceHtml(it)}</div>
      <div class="shop-item__desc mg-small mg-muted">${esc(it.desc)}</div>
      ${cond}
    </div>
    ${actionHtml(it)}
  </article>`;
}

/* ------------------------------------------------------------ izris */

function renderHero() {
  const p = me();
  const banner = K.item(p.equipped?.banner);
  const st = shop?.state || {};
  const ownedCount = shop ? shop.items.filter(i => i.owned && !i.free).length : 0;
  const paid = shop ? shop.items.filter(i => !i.free).length : 0;
  $('#hero').innerHTML = `<div class="shop-hero__banner ${banner?.anim ? 'mgc-anim-bg' : ''}" style="--bni:${banner?.kind === 'banner' ? esc(banner.value) : 'none'}">
      ${ui.avatar(p, 'xl')}
      ${nameBlock(p)}
    </div>
    <div class="shop-hero__stats">
      <div class="shop-hero__lbl">Na voljo imaš</div>
      <div class="shop-hero__coins"><span title="Kovanci">🪙 <b>${ui.coins(hub.coins)}</b></span>${shop?.chips != null ? `<span class="shop-hero__chips" title="Žetoni">🎰 <b>${ui.coins(shop.chips)}</b></span>` : ''}${shop?.iskre ? `<span class="shop-hero__chips" title="Iskre (Arkana)">✦ <b>${ui.coins(shop.iskre)}</b></span>` : ''}</div>
      <div class="mg-small mg-muted">Nivo ${st.level || 1} · niz ${st.streak || 0} · v lasti ${ownedCount}/${paid}</div>
      <div class="mg-small mg-muted">Kovance služiš z igranjem, nalogami, nivoji in dosežki (z igranjem največ ${E.COINS.PLAY_PER_DAY} na dan, naloge so izvzete). <a href="${esc(hub.link(''))}">Naloge →</a></div>
    </div>`;
}

function renderOffer() {
  const items = shop.offer.map(id => shop.items.find(i => i.id === id)).filter(Boolean);
  $('#offer').innerHTML = items.map(cardHtml).join('');
}

function renderTabs() {
  const count = t => {
    const list = shop.items.filter(i => inTab(i, t)), have = list.filter(i => i.owned).length;
    return t === 'moje' ? String(have) : `${have}/${list.length}`;
  };
  $('#tabs').innerHTML = TABS.map(t => `<button class="shop-cat${t === 'moje' ? ' shop-cat--mine' : ''}" role="tab" data-tab="${t}" aria-selected="${t === tab}">
    <span class="shop-cat__ic" aria-hidden="true">${TAB_ICON[t]}</span><b>${esc(TAB_LABEL[t])}</b><small title="V lasti">${count(t)}</small></button>`).join('');
  const gameChips = tab !== 'igre' ? '' : `<div class="shop-games">${['all', ...GAMES].map(g => `<button type="button" class="shop-game" data-gf="${g}" aria-pressed="${g === gameF}">${ui.gameArt({ id: g, icon: g === 'all' ? '🎮' : K.GAME_ICONS[g] || '🎮' }, ART)}<b>${g === 'all' ? 'Vse igre' : esc(K.GAME_NAMES[g] || g)}</b></button>`).join('')}</div>
    ${gameF !== 'all' ? `<span class="shop-chipsep">Kos:</span>${['all', ...K.GAME_SLOTS[gameF]].map(x => `<button type="button" class="shop-chip" data-sf="${x}" aria-pressed="${x === slotF}">${x === 'all' ? 'Vse' : esc(K.GAME_SLOT_LABEL[x] || x)}</button>`).join('')}` : ''}<span class="shop-chipsep">Redkost:</span>`;
  $('#filters').innerHTML = tab === 'moje' ? '' : gameChips + ['all', ...K.RARITIES].map(r => `<button type="button" class="shop-chip ${r === 'all' ? '' : 'mg-rar-' + r}" data-rar="${r}" aria-pressed="${r === rarity}">${r === 'all' ? 'Vse' : esc(K.RARITY_LABEL[r])}</button>`).join('');
}

/** Ali predmet spada v zavihek (brez filtrov). */
function inTab(i, t) {
  if (t === 'moje') return i.owned;
  if (t === 'igre') return i.kind === 'game';
  if (t === 'kazino') return isChips(i);
  return i.kind === t && !isChips(i);
}

function renderPanel() {
  if (tab === 'moje') return renderWardrobe();
  const inGame = i => tab !== 'igre' || ((gameF === 'all' || i.game === gameF) && (slotF === 'all' || i.slot === slotF));
  const list = shop.items.filter(i => inTab(i, tab) && inGame(i) && (rarity === 'all' || i.rarity === rarity))
    .sort((a, b) => (tab === 'igre' ? (K.GAME_SLOTS[a.game].indexOf(a.slot) - K.GAME_SLOTS[b.game].indexOf(b.slot)) : 0) || (tab === 'kazino' ? a.price - b.price : 0) || K.RARITIES.indexOf(a.rarity) - K.RARITIES.indexOf(b.rarity) || a.price - b.price || (a.name < b.name ? -1 : 1));
  const intro = tab === 'igre' ? '<p class="mg-small mg-muted shop-gamesnote">Predmeti, ki se vidijo <b>v sami igri</b> — tudi drugim igralcem, v ghostih in replayih. Samo videz: fizika in pravila so za vse enaki. Predmete s ceno v iskrah ✦ plačaš z iskrami iz Arkane (ne s kovanci).</p>'
    : tab === 'kazino' ? `<p class="mg-small mg-muted shop-gamesnote">Predmeti, ki se kupijo <b>samo z žetoni 🎰</b>. ${shop.chips === null ? 'Kazino deluje samo s povezavo.' : `Žetone dobiš v <a href="${esc(hub.link('games/kazino/'))}">Kazinu</a>.`} Žetonov ni mogoče zamenjati v kovance.</p>` : '';
  $('#panel').innerHTML = list.length
    ? `${intro}<div class="shop-grid">${list.map(cardHtml).join('')}</div>`
    : '<div class="mg-empty">Ni predmetov za ta filter.</div>';
}

/** Garderoba: vse, kar imam, po slotih. */
function renderWardrobe() {
  const p = me();
  const rows = K.SLOTS.map(slot => {
    const mine = shop.items.filter(i => i.kind === slot && i.owned);
    const cur = K.item(p.equipped?.[slot]);
    return `<section class="shop-ward__slot">
      <div class="mg-row mg-row--between"><h3>${esc(K.SLOT_LABEL[slot])}</h3>
        ${cur ? `<button type="button" class="mg-btn mg-btn--ghost mg-btn--small" data-unequip="${slot}">Sneži</button>` : '<span class="mg-small mg-muted">nič opremljeno</span>'}</div>
      ${mine.length ? `<div class="shop-ward__list">${mine.map(it => `<button type="button" class="shop-ward__item mg-rar-${esc(it.rarity)}" ${it.equipped ? `data-unequip="${slot}" aria-pressed="true"` : `data-equip="${esc(it.id)}" aria-pressed="false"`} title="${esc(it.desc)}">
          ${wardThumb(it)}<span>${esc(it.name)}</span></button>`).join('')}</div>`
        : `<div class="mg-small mg-muted">Še nimaš ničesar. <button type="button" class="shop-link" data-tab="${slot}">V trgovino →</button></div>`}
    </section>`;
  }).join('');
  const gameRows = GAMES.map(g => {
    const mineG = shop.items.filter(i => i.kind === 'game' && i.game === g && i.owned);
    return `<section class="shop-ward__slot"><div class="mg-row mg-row--between"><h3>${esc((K.GAME_ICONS[g] || '') + ' ' + (K.GAME_NAMES[g] || g))}</h3></div>
      ${mineG.length ? `<div class="shop-ward__list">${mineG.map(it => `<button type="button" class="shop-ward__item mg-rar-${esc(it.rarity)}" ${it.equipped ? `data-unequip="${esc(slotKey(it))}" aria-pressed="true"` : `data-equip="${esc(it.id)}" aria-pressed="false"`} title="${esc(it.desc)}">
          <span class="shop-ward__ic">${esc(it.value?.emoji || it.value?.icon || '🎽')}</span><span>${esc(it.name)} <small class="mg-muted">${esc(K.GAME_SLOT_ONE[it.slot] || '')}</small></span></button>`).join('')}</div>`
        : `<div class="mg-small mg-muted">Še nimaš opreme za to igro. <button type="button" class="shop-link" data-tab="igre">Za igre →</button></div>`}</section>`;
  }).join('');
  const banner = K.item(p.equipped?.banner);
  $('#panel').innerHTML = `<div class="shop-ward">
    <div class="mg-card shop-ward__pv ${banner?.anim ? 'mgc-anim-bg' : ''}" style="--bni:${banner?.kind === 'banner' ? esc(banner.value) : 'none'}">
      ${ui.avatar(p, 'xl')}
      ${nameBlock(p)}
      ${p.equipped?.win ? `<button type="button" class="mg-btn mg-btn--ghost mg-btn--small" data-fx="${esc(K.item(p.equipped.win)?.value || '')}">▶ Moj učinek ob zmagi</button>` : ''}
      <p class="mg-small mg-muted" style="margin:0">Tako te vidijo drugi: v glavi, lobbyju, na lestvicah in stopničkah.</p>
    </div>
    <div class="shop-ward__slots">${rows}${gameRows}</div></div>`;
}

function wardThumb(it) {
  if (['frame', 'emoji', 'bg'].includes(it.kind)) return ui.avatar(withItem(it), 'sm');
  if (it.kind === 'badge') return `<span class="shop-ward__ic">${esc(it.value)}</span>`;
  if (it.kind === 'win') return `<span class="shop-ward__ic">${esc(WIN_ICON[it.value] || '🎉')}</span>`;
  if (it.kind === 'banner') return `<span class="shop-ward__ban" style="--bni:${esc(it.value)}"></span>`;
  if (it.kind === 'name') return `<b class="mgc-${esc(it.id)} shop-ward__ic">Aa</b>`;
  return '<span class="shop-ward__ic">🏷️</span>';
}

function renderAll() {
  renderHero();
  renderOffer();
  renderTabs();
  renderPanel();
}

async function reload() {
  shop = await hub.getShop();
  if (shop.refill > 0) ui.toast(`Dnevni žetoni: +${ui.coins(shop.refill)}`, { icon: '🎰' });
  renderAll();
}

/* ------------------------------------------------------------ dejanja */

async function buy(id) {
  const it = shop.items.find(i => i.id === id);
  if (!it) return;
  if (!hub.profile) { await ui.profileModal({ required: true }); return reload(); }
  const have = balance(it);
  if (have === null) { ui.toast(ONLINE_ONLY[K.currencyOf(it)] + '.', { icon: cur(it) }); return; }
  if (it.price > 0 && it.priceToday > have) {
    ui.toast(`Premalo ${isChips(it) ? 'žetonov' : isIskre(it) ? 'isker' : 'kovancev'} — manjka še ${ui.coins(it.priceToday - have)} ${cur(it)}.`, { icon: cur(it) });
    return;
  }
  const ok = await ui.modal({
    title: it.price === 0 ? 'Odkleni predmet' : 'Potrdi nakup',
    html: `<div class="shop-confirm mg-rar-${esc(it.rarity)}">${previewHtml(it, true)}
      <div class="shop-item__name">${esc(it.name)}</div>
      <div class="shop-rar">${esc(K.RARITY_LABEL[it.rarity])} · ${esc(slotOne(it))}</div>
      <p class="mg-muted">${esc(it.desc)}</p>
      ${it.price ? `<p>Cena: <b>${ui.coins(it.priceToday)} ${cur(it)}</b>${it.offer ? ` <s class="mg-muted">${ui.coins(it.price)}</s>` : ''} · po nakupu ti ostane <b>${ui.coins(have - it.priceToday)} ${cur(it)}</b></p>` : ''}</div>`,
    actions: [{ label: 'Prekliči', value: false }, { label: it.price ? `Kupi · ${ui.coins(it.priceToday)} ${cur(it)}` : 'Odkleni', value: true, kind: 'primary' }],
    onOpen: box => box.querySelector('[data-fx]')?.addEventListener('click', e => ui.winFx(e.currentTarget.dataset.fx)),
  });
  if (!ok) return;
  try {
    await hub.buy(id);
  } catch (e) {
    const msg = { not_enough_coins: 'Premalo kovancev.', not_enough_chips: 'Premalo žetonov.', not_enough_iskre: 'Premalo isker.', locked: 'Predmet je zaklenjen.', owned: 'Ta predmet že imaš.', unavailable: 'Predmet ni na voljo.' }[e.code] || e.message;
    ui.toast(msg, { icon: '⚠️' });
    return reload();
  }
  await reload();
  const card = document.querySelector(`.shop-item[data-id="${CSS.escape(id)}"]`);
  card?.classList.add('shop-item--bought');
  ui.winFx('stars', { duration: 2200 });
  const eq = await ui.modal({
    title: it.price ? 'Kupljeno!' : 'Odklenjeno!',
    html: `<div class="shop-confirm shop-confirm--yay mg-rar-${esc(it.rarity)}">${previewHtml(it, true)}<div class="shop-item__name">${esc(it.name)}</div></div>`,
    actions: [{ label: 'Kasneje', value: false }, { label: 'Opremi zdaj', value: true, kind: 'green' }],
  });
  if (eq) await equip(id);
}

async function equip(id) {
  const it = K.item(id);
  try {
    await hub.equip(slotKey(it), id);
    ui.toast(`Opremljeno: ${it.name}`, { icon: '✨' });
  } catch (e) {
    ui.toast(e.message || 'Napaka', { icon: '⚠️' });
  }
  await reload();
}

async function unequip(slot) {
  try {
    await hub.equip(slot, null);
    const gs = /^([a-z0-9-]+)\.([a-z]+)$/.exec(slot);
    ui.toast(`Snel si: ${gs ? K.GAME_SLOT_ONE[gs[2]] || gs[2] : K.SLOT_ONE[slot]}`, { icon: '👕' });
  } catch (e) {
    ui.toast(e.message || 'Napaka', { icon: '⚠️' });
  }
  await reload();
}

function setTab(t) {
  tab = TABS.includes(t) ? t : 'frame';
  try { history.replaceState(null, '', '#' + tab); } catch { /* ignore */ }
  renderTabs();
  renderPanel();
}

function offerTimer() {
  const start = util.dayStart(new Date());
  const next = util.dayStart(new Date(start.getTime() + 30 * 3600e3));
  const ms = Math.max(0, next - Date.now());
  $('#offerTimer').textContent = `⏳ nova čez ${Math.floor(ms / 3600e3)} h ${String(Math.floor((ms % 3600e3) / 60e3)).padStart(2, '0')} min`;
}

/* ------------------------------------------------------------ zagon */

async function main() {
  ART = await ui.loadArt();
  await hub.init({ requireProfile: false });
  ui.header({ title: 'Trgovina', join: true, chip: 'profile' });
  // gost in naprava (prompt 104) nimata kovancev in trgovine
  if (hub.guest || hub.device) {
    document.querySelector('main').innerHTML = `<section class="mg-card mg-stack mg-center"><h2 class="mg-title">Trgovina</h2>
      <p>${hub.guest ? 'Za kovance in trgovino ustvari profil.' : 'Naprava (TV) nima kovancev in kozmetike.'}</p>
      <div><button type="button" class="mg-btn mg-btn--primary" id="mkProfile">${hub.guest ? 'Ustvari profil' : 'Igram na tej napravi'}</button></div></section>`;
    document.getElementById('mkProfile').onclick = () => hub.switchRole(null);
    return;
  }
  // #igre:aluminijada odpre zavihek »Za igre« s filtrom na igro
  const [h, igra] = location.hash.slice(1).split(':');
  if (TABS.includes(h)) tab = h;
  if (h === 'igre' && GAMES.includes(igra)) gameF = igra;
  await reload();
  if (!hub.profile) ui.profileModal({ required: true }).then(reload);

  document.body.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b || b.disabled) return;
    if (b.dataset.tab) setTab(b.dataset.tab);
    else if (b.dataset.rar) { rarity = b.dataset.rar; renderTabs(); renderPanel(); }
    else if (b.dataset.gf) { gameF = b.dataset.gf; slotF = 'all'; renderTabs(); renderPanel(); }
    else if (b.dataset.sf) { slotF = b.dataset.sf; renderTabs(); renderPanel(); }
    else if (b.dataset.buy) buy(b.dataset.buy);
    else if (b.dataset.equip) equip(b.dataset.equip);
    else if (b.dataset.unequip) unequip(b.dataset.unequip);
    else if (b.dataset.fx && !b.closest('.mg-modal')) ui.winFx(b.dataset.fx);
  });
  let lastDay = hub.dailySeed();
  offerTimer();
  setInterval(() => {
    offerTimer();
    if (hub.dailySeed() !== lastDay) { lastDay = hub.dailySeed(); reload(); }
  }, 20000);
  hub.onProfile(() => { if (shop) renderHero(); });
  window.addEventListener('hashchange', () => {
    const t = location.hash.slice(1);
    if (TABS.includes(t) && t !== tab) setTab(t);
  });
}

main();
