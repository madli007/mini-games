/* =====================================================================
   MINI GAMES — skupni UI gradniki (glava, lobby, lestvica, toast, modal,
   odštevanje, končni zaslon). Uvozi prek hub.js:
     import { hub, ui } from '../../shared/hub.js';
   ===================================================================== */

import { hub } from './hub.js';
import {
  esc, level as levelOf, validateNickname, AVATAR_EMOJIS, AVATAR_COLORS, randomAvatar,
} from './util.js';
import { item as catalogItem } from './cosmetics.js';
import { fmtCoins } from './economy.js';
import { applyTheme, loadArt, artUrl } from './themes.js';

const QR_LIB = 'https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/+esm';

let artGuard = false;   // poslušalec za slike, ki se ne naložijo (ui.loadArt)

/** Ustvari element iz HTML niza. */
function h(html) {
  const t = document.createElement('template');
  t.innerHTML = html.trim();
  return t.content.firstElementChild;
}

/** Ali je objekt »igralec« (profil, vrstica lestvice, igralec v sobi) in ne le avatar? */
function isPerson(p) {
  return !!p && typeof p === 'object' && ('nickname' in p || 'equipped' in p || ('avatar' in p && typeof p.avatar === 'object'));
}

/** Opremljen predmet v slotu (samo, če se vrsta ujema). */
function eqItem(p, slot) {
  const id = isPerson(p) ? p.equipped?.[slot] : null;
  const it = id ? catalogItem(id) : null;
  return it && it.kind === slot ? it : null;
}

/**
 * HTML avatarja z opremljeno kozmetiko (okvir, ozadje, emoji).
 * @param {Object} p igralec ({ avatar, equipped }) ali samo avatar ({ emoji, color })
 * @param {''|'sm'|'lg'|'xl'} [size]
 */
function avatarHtml(p, size = '') {
  const a = (isPerson(p) ? p.avatar : p) || { emoji: '❔', color: '#888' };
  const em = eqItem(p, 'emoji')?.value || a.emoji || '❔';
  const bg = eqItem(p, 'bg');
  const fr = eqItem(p, 'frame');
  const cls = ['mg-avatar', size && 'mg-avatar--' + size, fr && 'mgc-' + fr.id, fr && 'mgc-frame', bg && 'mg-avatar--bg', bg?.anim && 'mgc-anim-bg']
    .filter(Boolean).join(' ');
  const style = `--c:${esc(a.color || '#888')}${bg ? ';--bgi:' + esc(bg.value) : ''}`;
  return `<span class="${cls}" style="${style}">${esc(em)}</span>`;
}

/** HTML vzdevka z opremljeno barvo. */
function nameHtml(p) {
  const n = eqItem(p, 'name');
  return `<b class="mg-name${n ? ' mgc-' + n.id : ''}">${esc(p?.nickname || '???')}</b>`;
}

let toastWrap = null;

export const ui = {
  /** Vstavi ui.css, če ga stran še nima. */
  _ensureCss() {
    if (typeof document === 'undefined') return;
    // cosmetics.css mora biti ZA ui.css (povozi osnovni .mg-avatar)
    const links = [...document.querySelectorAll('link[rel=stylesheet]')];
    let after = null;
    for (const file of ['./ui.css', './cosmetics.css']) {
      const href = new URL(file, import.meta.url).href;
      let l = links.find(x => x.href === href);
      if (!l) {
        l = document.createElement('link');
        l.rel = 'stylesheet';
        l.href = href;
        if (after) after.after(l); else document.head.appendChild(l);
      }
      after = l;
    }
  },

  /**
   * HTML avatarja z opremljeno kozmetiko (okvir, ozadje, emoji).
   * p: igralec ({ avatar, equipped }) ali samo avatar ({ emoji, color }); size: '' | 'sm' | 'lg' | 'xl'
   */
  avatar: avatarHtml,

  /** HTML vzdevka z opremljeno barvo vzdevka. */
  name: nameHtml,

  /**
   * HTML »avatar + vzdevek« z opremljeno kozmetiko (okvir, ozadje, barva vzdevka, značka, naslov).
   * Uporablja se povsod (glava, lobby, lestvice, rezultati), zato se kozmetika vidi v vseh igrah.
   * @param {{nickname:string, avatar:Object, equipped?:Object}} p
   * @param {''|'sm'|'lg'} [size]
   * @param {{title?:boolean, link?:boolean}} [opt] title: false = brez naslova pod vzdevkom
   *   link: povezava na javni profil (profile.html?id=…), kadar ima p id (ali user_id). Privzeto vklopljena,
   *   razen med igro v sobi (hub.room) — tam bi klik zapustil igro. link: false = nikoli.
   */
  who(p, size = 'sm', { title = true, link = true } = {}) {
    // naprava (TV): brez kozmetike in povezave na profil (p.device v room.players, p.kind iz profila)
    if (p?.device || p?.kind === 'naprava') {
      return `<span class="mg-who mg-who--tv" title="${esc(p?.nickname || 'TV')} — skupni zaslon">${avatarHtml({ avatar: { emoji: '📺', color: '#4de1ff' } }, size)}<span class="mg-who__txt"><span class="mg-who__line"><b>📺 TV</b></span></span></span>`;
    }
    const badge = eqItem(p, 'badge');
    const t = title ? eqItem(p, 'title') : null;
    const inner = `${avatarHtml(p, size)}<span class="mg-who__txt"><span class="mg-who__line">${nameHtml(p)}${badge ? `<span class="mg-who__badge" title="${esc(badge.name)}">${esc(badge.value)}</span>` : ''}</span>${t ? `<small class="mg-who__title mgc-${esc(t.id)}">${esc(t.value)}</small>` : ''}</span>`;
    const href = link && !(hub.room && !hub.room.left) ? profileHref(p) : null;
    return href
      ? `<a class="mg-who mg-who--link" href="${esc(href)}" title="Profil: ${esc(p?.nickname || '')}">${inner}</a>`
      : `<span class="mg-who">${inner}</span>`;
  },

  /** Povezava na javni profil igralca (p.id ali p.user_id) ali null. */
  profileHref: p => profileHref(p),

  /**
   * Naslovna slika igre čez cel element (starš: position: relative; barva v --gc); pod sliko je emoji kot rezerva.
   * @param {{id:string, icon:string}} g vnos iz games.json · @param {Object} art rezultat ui.loadArt()
   */
  gameArt(g, art, { eager = false } = {}) {
    const url = artUrl(art, g.id);
    const icon = /\.(svg|png)$/i.test(g.icon) ? `<img src="${esc(hub.link(g.icon))}" alt="">` : esc(g.icon);
    return `<span class="gart" aria-hidden="true"><span class="gart__emoji">${icon}</span>${url
      ? `<img class="gart__img" src="${esc(url)}" alt="" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="sync" width="768" height="432">` : ''}</span>`;
  },
  /** Seznam naslovnih slik; slika, ki se ne naloži, se odstrani (pod njo je emoji). */
  loadArt() {
    if (!artGuard) {
      artGuard = true;
      document.addEventListener('error', e => { if (e.target instanceof HTMLImageElement && e.target.classList.contains('gart__img')) e.target.remove(); }, true);
    }
    return loadArt();
  },

  /** Oblikovan znesek kovancev (1.240). */
  coins: fmtCoins,

  /** Escape za HTML. */
  esc,

  /* ------------------------------ glava ------------------------------ */

  /**
   * Zgornja vrstica: »← Hub«, ime igre, profil (avatar, vzdevek, nivo). Klik na profil odpre urejanje.
   * @param {{title:string, back?:string|false, parent?:HTMLElement, join?:boolean, chip?:'edit'|'profile'}} opt
   *   back: povezava za gumb (privzeto hub) · join: majhno polje »koda sobe« (dashboard, trgovina, profil;
   *   el.joinRoom(koda) pridruži programsko) · chip: 'profile' = klik na avatar odpre profil (privzeto urejanje)
   * @returns {HTMLElement}
   */
  header({ title, back, parent = document.body, join = false, chip: chipMode = 'edit' } = {}) {
    if (hub.gameId) applyTheme(hub.gameId);
    const href = back === false ? null : (back || hub.link(''));
    const el = h(`<header class="mg-header">
      ${href ? `<a class="mg-btn mg-btn--ghost mg-btn--small mg-header__back" href="${esc(href)}">← Hub</a>` : ''}
      <div class="mg-header__title">${esc(title || '')}</div>
      <span class="mg-offline mg-hidden" title="">Offline</span>
      ${join ? JOIN_HTML : ''}
      <a class="mg-coin-chip mg-hidden" href="${esc(hub.link('shop.html'))}" title="Kovanci — odpri trgovino" aria-label="Kovanci, odpri trgovino"></a>
      <button class="mg-profile-chip" type="button" aria-label="${chipMode === 'profile' ? 'Moj profil' : 'Uredi profil'}"></button>
    </header>`);
    const chip = el.querySelector('.mg-profile-chip');
    const coin = el.querySelector('.mg-coin-chip');
    const off = el.querySelector('.mg-offline');
    chip.addEventListener('click', () => {
      if (hub.guest) ui.guestModal();
      else if (hub.device) ui.deviceModal();
      else if (chipMode === 'profile' && hub.profile) location.href = hub.link('profile.html');
      else ui.profileModal();
    });
    if (join) setupJoin(el);
    const render = p => {
      if (hub.guest || hub.device) {
        coin.classList.add('mg-hidden');
        if (hub.offline && hub.device) { off.classList.remove('mg-hidden'); off.title = 'Offline način: ' + (hub.offlineReason || ''); }
        chip.innerHTML = hub.device
          ? `${avatarHtml({ avatar: { emoji: '📺', color: '#4de1ff' } })}<span class="mg-profile-chip__info"><span class="mg-profile-chip__name">TV</span><span class="mg-profile-chip__lvl">samo zaslon</span></span>`
          : `${avatarHtml({ avatar: { emoji: '👤', color: '#9aa4b2' } })}<span class="mg-profile-chip__info"><span class="mg-profile-chip__name">Gost</span></span>`;
        chip.title = hub.device ? `Naprava ${p?.nickname || ''}: skupni zaslon, brez vzdevka in točk` : 'Igraš kot gost';
        return;
      }
      if (hub.offline) {
        off.classList.remove('mg-hidden');
        off.title = 'Offline način: podatki so shranjeni samo v tem brskalniku. ' + (hub.offlineReason || '');
      }
      coin.classList.toggle('mg-hidden', !p);
      if (!p) { chip.innerHTML = '<span class="mg-profile-chip__name">Profil</span>'; return; }
      const prev = coin.dataset.n;
      coin.innerHTML = `<span aria-hidden="true">🪙</span><b>${fmtCoins(p.coins)}</b>`;
      coin.dataset.n = String(p.coins || 0);
      if (prev != null && prev !== coin.dataset.n) { coin.classList.remove('mg-bump'); void coin.offsetWidth; coin.classList.add('mg-bump'); }
      const lv = levelOf(p.xp);
      chip.innerHTML = `${avatarHtml(p)}<span class="mg-profile-chip__info">
        <span class="mg-profile-chip__name">${nameHtml(p)}</span>
        <span class="mg-profile-chip__lvl">NIV ${lv.level}</span>
        <span class="mg-xpbar"><i style="width:${(lv.progress * 100).toFixed(1)}%"></i></span></span>`;
      chip.title = `${p.xp} XP · nivo ${lv.level} (${lv.current}/${lv.next})`;
    };
    render(hub.profile);
    hub.onProfile(render);
    parent.prepend(el);
    // gost: diskreten trak pod glavo (»Ustvari profil« → pravi adapter in obstoječe okno za vzdevek)
    if (hub.guest) {
      const bar = h(`<div class="mg-guestbar" role="note"><span>Igraš kot gost — rezultati se ne shranjujejo</span> · <button type="button" class="mg-guestbar__go">Ustvari profil</button></div>`);
      bar.querySelector('button').addEventListener('click', () => hub.switchRole(null));
      el.after(bar);
    }
    return el;
  },

  /* ------------------------------ toast ------------------------------ */

  /**
   * Kratko obvestilo na dnu zaslona.
   * @param {string} text
   * @param {{icon?:string, duration?:number}} [opt]
   */
  toast(text, { icon = '', duration = 2600, href = '', action = null } = {}) {
    if (typeof document === 'undefined') return;
    if (!toastWrap || !toastWrap.isConnected) {
      toastWrap = h('<div class="mg-toasts" role="status" aria-live="polite"></div>');
      document.body.appendChild(toastWrap);
    }
    // href: klikljiv toast (v igri se odpre v novem zavihku, da igra teče naprej)
    const open = href ? `a href="${esc(href)}"${hub.gameId ? ' target="_blank" rel="noopener"' : ''}` : 'div';
    const t = h(`<${open} class="mg-toast${href ? ' mg-toast--link' : ''}">${icon ? `<span class="mg-toast__icon">${esc(icon)}</span>` : ''}<span>${esc(text)}</span>${href ? '<span class="mg-toast__go" aria-hidden="true">→</span>' : ''}</${href ? 'a' : 'div'}>`);
    // action: { label, onClick } → gumb v toastu (toast se ob kliku zapre)
    if (action) {
      const b = h(`<button type="button" class="mg-btn mg-btn--small mg-toast__btn">${esc(action.label)}</button>`);
      b.onclick = () => { t.remove(); action.onClick(); };
      t.appendChild(b);
    }
    toastWrap.appendChild(t);
    setTimeout(() => { t.classList.add('mg-out'); setTimeout(() => t.remove(), 320); }, duration);
  },

  /* ------------------------------ modal ------------------------------ */

  /**
   * Modalno okno. Vrne obljubo z vrednostjo izbranega gumba (ali null ob zaprtju).
   * @param {{title?:string, html?:string, content?:HTMLElement, actions?:{label:string, value?:any, kind?:'primary'|'ghost'|'danger'|'pink'|'cyan'|'green', close?:boolean}[], dismissible?:boolean, wide?:boolean, onOpen?:(el:HTMLElement, close:(v:any)=>void)=>void}} opt
   *   close:false → gumb ne zapre okna (uporabi onOpen za lastno logiko)
   * @returns {Promise<any>}
   */
  modal({ title = '', html = '', content = null, actions = [{ label: 'V redu', value: true, kind: 'primary' }], dismissible = true, wide = false, onOpen } = {}) {
    return new Promise(resolve => {
      const back = h(`<div class="mg-modal-back"><div class="mg-modal ${wide ? 'mg-modal--wide' : ''}" role="dialog" aria-modal="true">
        ${title ? `<h2 class="mg-modal__title">${esc(title)}</h2>` : ''}
        <div class="mg-modal__body">${html}</div>
        <div class="mg-modal__actions"></div></div></div>`);
      const box = back.querySelector('.mg-modal');
      if (content) box.querySelector('.mg-modal__body').appendChild(content);
      const close = v => {
        back.remove();
        document.removeEventListener('keydown', onKey);
        resolve(v);
      };
      const onKey = e => { if (e.key === 'Escape' && dismissible) close(null); };
      const bar = box.querySelector('.mg-modal__actions');
      if (!actions.length) bar.remove();
      for (const a of actions) {
        const b = h(`<button type="button" class="mg-btn mg-btn--${a.kind || 'ghost'}">${esc(a.label)}</button>`);
        b.dataset.value = JSON.stringify(a.value ?? null);
        if (a.close !== false) b.addEventListener('click', () => close(a.value ?? null));
        bar.appendChild(b);
      }
      if (dismissible) back.addEventListener('pointerdown', e => { if (e.target === back) close(null); });
      document.addEventListener('keydown', onKey);
      document.body.appendChild(back);
      onOpen?.(box, close);
      (box.querySelector('input, .mg-btn--primary') || box.querySelector('button'))?.focus({ preventScroll: true });
    });
  },

  /** Potrditveno okno. @returns {Promise<boolean>} */
  async confirm(text, { title = 'Potrditev', yes = 'Da', no = 'Prekliči', danger = false } = {}) {
    return !!(await ui.modal({ title, html: `<p>${esc(text)}</p>`, actions: [{ label: no, value: false }, { label: yes, value: true, kind: danger ? 'danger' : 'primary' }] }));
  },

  /* -------------------------- urejanje profila -------------------------- */

  /**
   * Okno za vzdevek in avatar. required: brez zapiranja, dokler profil ni shranjen.
   * @param {{required?:boolean}} [opt]
   */
  profileModal({ required = false, prenos = null } = {}) {
    if (hub.guest) return ui.guestModal();
    if (hub.device) return ui.deviceModal();
    const cur = hub.profile;
    let avatar = { ...(cur?.avatar || randomAvatar()) };
    const eq = { ...(cur?.equipped || {}) };   // opremljen premium emoji/ozadje povozi osnovnega
    const touched = new Set();
    const pv = () => ({ avatar, equipped: eq });
    const backend = hub.backend;
    const canEmail = backend?.kind === 'supabase' && typeof backend.linkEmail === 'function';
    const html = `
      <div class="mg-stack">
        ${prenos && !cur ? '<button type="button" class="mg-btn mg-btn--cyan" id="prenesiStari">Že imaš profil? Prenesi ga s kodo ali e-pošto</button>' : ''}
        <div class="mg-row" style="justify-content:center"><span class="mg-pv">${avatarHtml(pv(), 'lg')}</span></div>
        <div class="mg-field"><label class="mg-label" for="mgNick">Vzdevek</label>
          <input id="mgNick" class="mg-input" maxlength="16" autocomplete="nickname" placeholder="2–16 znakov" value="${esc(cur?.nickname || '')}"></div>
        <div class="mg-field"><span class="mg-label">Avatar</span>
          <div class="mg-emoji-grid">${AVATAR_EMOJIS.map(e => `<button type="button" data-e="${e}" aria-pressed="${e === avatar.emoji}">${e}</button>`).join('')}</div></div>
        <div class="mg-field"><span class="mg-label">Barva</span>
          <div class="mg-color-grid">${AVATAR_COLORS.map(c => `<button type="button" data-c="${c}" style="background:${c}" aria-label="Barva ${c}" aria-pressed="${c === avatar.color}"></button>`).join('')}</div></div>
        ${cur ? `<a class="mg-btn mg-btn--ghost mg-btn--small" href="${esc(hub.link('shop.html#moje'))}">🎨 Okvirji, naslovi in ostala kozmetika → Trgovina</a>` : ''}
        <div class="mg-error" id="mgErr"></div>
        ${!cur ? `<div class="mg-roles">
          <button type="button" class="mg-btn mg-btn--ghost mg-btn--small" id="mgAsGuest" title="Brez vzdevka; rezultati se ne shranjujejo">Igraj kot gost</button>
          <button type="button" class="mg-btn mg-btn--ghost mg-btn--small" id="mgAsTv" title="Skupni zaslon (miza, semafor, trak dirke) — nikoli igralec">📺 Ta naprava je samo zaslon</button></div>` : ''}
        ${hub.offline ? `<p class="mg-small mg-muted">Offline način: profil je shranjen samo v tem brskalniku.${backend?.isGuest ? ' Ta zavihek ima <b>gostujoči profil</b> (za testiranje multiplayerja v več zavihkih).' : ''}</p>` : ''}
        ${canEmail && cur ? `<details class="mg-small"><summary class="mg-muted" style="cursor:pointer">Shrani profil za drugo napravo (email)</summary>
          <div class="mg-stack" style="margin-top:8px">
            <p class="mg-muted" style="margin:0">${backend.email ? `Profil je povezan z <b>${esc(backend.email)}</b>.` : 'Poveži profil z emailom. Dobiš povezavo za potrditev, nato se lahko z istim emailom prijaviš na drugi napravi.'}</p>
            <div class="mg-row"><input id="mgEmail" class="mg-input" type="email" placeholder="ime@primer.si" style="flex:1;min-width:180px">
              <button type="button" class="mg-btn mg-btn--cyan mg-btn--small" id="mgLink">Poveži</button>
              <button type="button" class="mg-btn mg-btn--ghost mg-btn--small" id="mgLogin" title="Prijava v že shranjen profil">Prijava</button></div>
            <div class="mg-small" id="mgEmailMsg"></div></div></details>` : ''}
        ${canEmail && !cur ? `<details class="mg-small"><summary class="mg-muted" style="cursor:pointer">Že imaš profil? Prijavi se z emailom</summary>
          <div class="mg-stack" style="margin-top:8px">
            <p class="mg-muted" style="margin:0">Vpiši email, s katerim si shranil profil. Dobiš povezavo za prijavo — novega vzdevka ne potrebuješ.</p>
            <div class="mg-row"><input id="mgEmail" class="mg-input" type="email" autocomplete="email" placeholder="ime@primer.si" style="flex:1;min-width:180px">
              <button type="button" class="mg-btn mg-btn--cyan mg-btn--small" id="mgLogin">Prijava</button></div>
            <div class="mg-small" id="mgEmailMsg"></div></div></details>` : ''}
      </div>`;
    return ui.modal({
      title: cur ? 'Tvoj profil' : 'Kdo igra?',
      html,
      dismissible: !required,
      actions: [
        ...(required ? [] : [{ label: 'Prekliči', value: null }]),
        { label: 'Shrani', kind: 'primary', close: false, value: 'save' },
      ],
      onOpen(box, close) {
        box.querySelector('#prenesiStari')?.addEventListener('click', prenos);
        const nick = box.querySelector('#mgNick');
        const err = box.querySelector('#mgErr');
        const pv = box.querySelector('.mg-pv');
        const sync = () => {
          pv.innerHTML = avatarHtml({ avatar, equipped: eq }, 'lg');
          box.querySelectorAll('[data-e]').forEach(b => b.setAttribute('aria-pressed', b.dataset.e === avatar.emoji));
          box.querySelectorAll('[data-c]').forEach(b => b.setAttribute('aria-pressed', b.dataset.c === avatar.color));
        };
        box.addEventListener('click', e => {
          const b = e.target.closest('button');
          if (!b) return;
          if (b.dataset.e) { avatar.emoji = b.dataset.e; delete eq.emoji; touched.add('emoji'); sync(); }
          if (b.dataset.c) { avatar.color = b.dataset.c; delete eq.bg; touched.add('bg'); sync(); }
        });
        const save = async () => {
          const msg = validateNickname(nick.value);
          if (msg) { err.textContent = msg; nick.focus(); return; }
          err.textContent = '';
          try {
            let p = await hub.updateProfile({ nickname: nick.value, avatar });
            // izbira osnovnega emojija/barve sname premium emoji/ozadje
            for (const slot of touched) if (cur?.equipped?.[slot]) { try { await hub.equip(slot, null); } catch { /* ignore */ } }
            p = hub.profile;
            close(p);
            ui.toast(cur ? 'Profil shranjen.' : `Živjo, ${p.nickname}!`, { icon: p.avatar.emoji });
          } catch (e) {
            err.textContent = e.code === 'nickname_taken' ? 'Ta vzdevek je že zaseden. Izberi drugega.' : (e.message || 'Napaka pri shranjevanju.');
          }
        };
        box.querySelector('.mg-modal__actions .mg-btn--primary').addEventListener('click', save);
        nick.addEventListener('keydown', e => { if (e.key === 'Enter') save(); });
        const emailMsg = box.querySelector('#mgEmailMsg');
        const email = box.querySelector('#mgEmail');
        const doEmail = async fn => {
          const v = email.value.trim();
          if (!/^\S+@\S+\.\S+$/.test(v)) { emailMsg.textContent = 'Vpiši veljaven email.'; return; }
          emailMsg.textContent = 'Pošiljam …';
          try { await fn(v); emailMsg.textContent = 'Preveri pošto in klikni povezavo.'; } catch (e) { emailMsg.textContent = 'Napaka: ' + e.message; }
        };
        box.querySelector('#mgAsGuest')?.addEventListener('click', () => hub.switchRole('gost'));
        box.querySelector('#mgAsTv')?.addEventListener('click', () => hub.switchRole('naprava'));
        box.querySelector('#mgLink')?.addEventListener('click', () => doEmail(v => backend.linkEmail(v)));
        box.querySelector('#mgLogin')?.addEventListener('click', () => doEmail(v => backend.signInWithEmail(v)));
      },
    });
  },

  /** Okno gosta: kaj pomeni in »Ustvari profil«. */
  async guestModal() {
    const v = await ui.modal({
      title: 'Igraš kot gost',
      html: `<p>Trening in preizkus brez vzdevka. Rezultati, XP in dosežki ostanejo le v tem zavihku (ločeno od profila) in se ne shranjujejo na strežnik.</p>
        <p class="mg-small mg-muted">Za kovance, naloge, trgovino in igro v sobi ustvari profil. Napredek gosta se ne prenese (namenoma).</p>`,
      actions: [{ label: 'Ostani gost', value: null }, { label: 'Ustvari profil', value: 'profile', kind: 'primary' }],
    });
    if (v === 'profile') hub.switchRole(null);
    return null;
  },

  /** Gost poskuša ustvariti sobo ali se pridružiti: izbira vzdevka ali TV. */
  async guestRoomModal() {
    const v = await ui.modal({
      title: 'Za igro v sobi izberi vzdevek ali odpri kot TV',
      html: '<p>Gost ne more biti igralec v sobi — drugi ne bi vedeli, kdo je. Izberi vzdevek ali to napravo uporabi kot skupni zaslon (TV).</p>',
      actions: [{ label: 'Prekliči', value: null }, { label: '📺 Odpri kot TV', value: 'tv', kind: 'cyan' }, { label: 'Izberi vzdevek', value: 'profile', kind: 'primary' }],
    });
    if (v === 'profile') hub.switchRole(null);
    if (v === 'tv') hub.switchRole('naprava');
  },

  /** Okno naprave (TV): izhod iz vloge zaslona. */
  async deviceModal() {
    const v = await ui.modal({
      title: '📺 Ta naprava je samo zaslon',
      html: `<p>${esc(hub.profile?.nickname || 'TV')} je skupni zaslon: kaže mizo, semafor ali trak dirke, v sobi nikoli ne zaseda sedeža in nima XP, kovancev ali mest na lestvicah.</p>`,
      actions: [{ label: 'V redu', value: null, kind: 'primary' }, { label: 'Igram na tej napravi', value: 'player' }],
    });
    if (v === 'player') hub.switchRole(null);
    return null;
  },

  /* --------------------------- odštevanje ---------------------------- */

  /**
   * Veliko odštevanje čez zaslon (3, 2, 1, START).
   * @param {number} [from]
   * @param {{go?:string, step?:number}} [opt]
   * @returns {Promise<void>}
   */
  countdown(from = 3, { go = 'START', step = 800 } = {}) {
    return new Promise(resolve => {
      const el = h('<div class="mg-countdown" aria-live="assertive"></div>');
      document.body.appendChild(el);
      let n = from;
      const show = txt => { el.innerHTML = `<span>${esc(txt)}</span>`; };
      const next = () => {
        if (n > 0) { show(String(n)); n--; setTimeout(next, step); }
        else if (go) { show(go); setTimeout(() => { el.remove(); resolve(); }, step * 0.7); go = null; }
        else { el.remove(); resolve(); }
      };
      next();
    });
  },

  /* ---------------------------- lestvica ----------------------------- */

  /**
   * Lestvica z zavihki obdobij.
   * @param {HTMLElement} container
   * @param {{game?:string, seed?:string|null, period?:'all'|'today'|'week', periods?:('all'|'today'|'week')[]|false,
   *          order?:'asc'|'desc', limit?:number, format?:(score:number)=>string, title?:string, tabs?:{label:string, seed?:string|null, period?:string, format?:(score:number)=>string}[]}} [opt]
   *   tabs: lastni zavihki (npr. [{label:'Danes', seed: hub.dailySeed()}, {label:'Vseh časov'}]) — povozi periods
   *   onRow: (vrstica, tr, zavihek) => …  klik na vrstico (npr. izbira ghosta); rowHint: (vrstica, zavihek) => HTML za konec vrstice
   *   nameHint: (vrstica, zavihek) => HTML takoj za imenom (npr. grb igralca v Herodlu)
   * @returns {{refresh:()=>Promise<void>, el:HTMLElement}}
   */
  leaderboard(container, { game = hub.gameId, seed = null, period = 'all', periods = ['today', 'week', 'all'], order = hub.scoreOrder,
    limit = 10, format = s => s.toLocaleString('sl-SI'), title = 'Lestvica', tabs = null, onRow = null, rowHint = null, nameHint = null } = {}) {
    const LABEL = { today: 'Danes', week: 'Teden', all: 'Vseh časov' };
    const tabList = tabs || (periods ? periods.map(p => ({ label: LABEL[p], period: p, seed })) : [{ label: '', period, seed }]);
    let active = tabs ? 0 : Math.max(0, tabList.findIndex(t => (t.period || 'all') === period && (t.seed ?? null) === (seed ?? null)));
    const el = h(`<div class="mg-board">
      ${title ? `<h2 class="mg-title">${esc(title)}</h2>` : ''}
      ${tabList.length > 1 ? `<div class="mg-tabs" role="tablist">${tabList.map((t, i) => `<button class="mg-tab" role="tab" data-i="${i}">${esc(t.label)}</button>`).join('')}</div>` : ''}
      <div class="mg-board__body"><div class="mg-empty"><span class="mg-spin"></span></div></div></div>`);
    container.replaceChildren(el);
    const body = el.querySelector('.mg-board__body');
    const refresh = async () => {
      el.querySelectorAll('.mg-tab').forEach(b => b.setAttribute('aria-selected', +b.dataset.i === active));
      const t = tabList[active];
      try {
        const rows = await hub.getLeaderboard({ game, seed: t.seed ?? null, period: t.period || 'all', order: t.order || order, limit });
        lastRows = rows;
        body.innerHTML = rows.length
          ? `<table class="mg-table"><tbody>${rows.map((r, i) => `<tr class="${r.user_id === hub.userId ? 'mg-me' : ''}${onRow ? ' mg-click' : ''}" data-i="${i}"${onRow ? ' tabindex="0" role="button"' : ''}>
              <td class="mg-rank">${i + 1}.</td><td>${ui.who(r, 'sm', { link: !onRow })}${nameHint ? nameHint(r, t) : ''}</td><td class="mg-num">${esc((t.format || format)(r.score))}${rowHint ? rowHint(r, t) : ''}</td></tr>`).join('')}</tbody></table>`
          : '<div class="mg-empty">Še ni rezultatov. Bodi prvi!</div>';
      } catch (e) {
        body.innerHTML = `<div class="mg-empty">Lestvice ni bilo mogoče naložiti.</div>`;
        console.warn(e);
      }
    };
    let lastRows = [];
    el.addEventListener('click', e => {
      const b = e.target.closest('.mg-tab');
      if (b) { active = +b.dataset.i; refresh(); return; }
      const tr = onRow && e.target.closest('tr[data-i]');
      if (tr && lastRows[+tr.dataset.i]) onRow(lastRows[+tr.dataset.i], tr, tabList[active]);
    });
    el.addEventListener('keydown', e => {
      const tr = onRow && (e.key === 'Enter' || e.key === ' ') && e.target.closest('tr[data-i]');
      if (tr && lastRows[+tr.dataset.i]) { e.preventDefault(); onRow(lastRows[+tr.dataset.i], tr, tabList[active]); }
    });
    refresh();
    return { refresh, el };
  },

  /* ------------------------------ lobby ------------------------------ */

  /**
   * Zaslon lobbyja: velika koda, QR, povezava, igralci, »Pripravljen«, »Začni« (host).
   * @param {HTMLElement} container
   * @param {import('./room.js').Room} room
   * @param {{minPlayers?:number, title?:string, onStart?:(settings:Object)=>void, onLeave?:()=>void,
   *          settingsForm?:(el:HTMLElement, room:import('./room.js').Room)=>(()=>Object), requireReady?:boolean}} [opt]
   *   settingsForm: nariše nastavitve v el (samo pri hostu) in vrne funkcijo, ki vrne nastavitve ob začetku
   *   requireReady: vsi morajo biti pripravljeni (privzeto false: host lahko začne, ko je dovolj igralcev)
   *   watch: gumb »👀 Gledam / 🎮 Igram« (room.setWatching; gledalec ni sedež), onWatch(on) ob preklopu
   *   maxSeats: največ igralcev za izpis »n/max«, če ima soba več mest zaradi gledalcev
   * @returns {{destroy:()=>void, el:HTMLElement}}
   */
  lobby(container, room, { minPlayers = 2, title = 'Lobby', onStart, onLeave, settingsForm, requireReady = false, tvDevice = false, watch = false, onWatch, maxSeats = 0 } = {}) {
    const url = joinUrl(room.code);
    const el = h(`<div class="mg-lobby">
      <section class="mg-card mg-card--glow mg-stack">
        <h2 class="mg-title">${esc(title)}</h2>
        <div class="mg-center mg-muted">Koda sobe</div>
        <div class="mg-lobby__code" aria-label="Koda sobe">${esc(room.code)}</div>
        <div class="mg-lobby__share">
          <div class="mg-qr" aria-label="QR koda za pridružitev"><span class="mg-spin"></span></div>
          <div class="mg-stack" style="min-width:180px;flex:1;max-width:320px">
            <div class="mg-muted mg-small">Skeniraj QR ali odpri povezavo. Na dashboardu lahko vpišeš kodo.</div>
            <button type="button" class="mg-btn mg-btn--cyan mg-btn--small mg-copy">Kopiraj povezavo</button>
            <div class="mg-small mg-muted" style="word-break:break-all">${esc(url)}</div>
          </div>
        </div>
      </section>
      <section class="mg-card mg-stack">
        <div class="mg-row mg-row--between"><h2 class="mg-title" style="margin:0">Igralci</h2><span class="mg-badge mg-count"></span></div>
        <ul class="mg-players"></ul>
        <div class="mg-settings"></div>
        <div class="mg-lobby__hint mg-muted mg-small mg-center"></div>
        ${watch && !hub.device ? '<button type="button" class="mg-btn mg-btn--ghost mg-btn--small mg-lobby__watch" title="Ne sedeš za mizo, le gledaš (in pošiljaš emote iz publike)">👀 Gledam</button>' : ''}
        ${tvDevice && !hub.device ? `<button type="button" class="mg-btn mg-btn--ghost mg-btn--small mg-lobby__tv" title="Zapusti sobo kot igralec in se vrni kot skupni zaslon (brez sedeža)">📺 Ta naprava je samo zaslon</button>` : ''}
        <div class="mg-row">
          <button type="button" class="mg-btn mg-btn--ghost mg-leave">Zapusti</button>
          <span class="mg-spacer"></span>
          <button type="button" class="mg-btn mg-btn--green mg-ready">Pripravljen</button>
          <button type="button" class="mg-btn mg-btn--primary mg-btn--big mg-start mg-hidden">Začni</button>
        </div>
      </section></div>`);
    container.replaceChildren(el);
    const list = el.querySelector('.mg-players');
    const count = el.querySelector('.mg-count');
    const hint = el.querySelector('.mg-lobby__hint');
    const readyBtn = el.querySelector('.mg-ready');
    const startBtn = el.querySelector('.mg-start');
    const settingsEl = el.querySelector('.mg-settings');
    let readSettings = null;

    renderQr(el.querySelector('.mg-qr'), url);
    el.querySelector('.mg-copy').addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(url); ui.toast('Povezava kopirana.', { icon: '📋' }); }
      catch { ui.modal({ title: 'Povezava', html: `<input class="mg-input" readonly value="${esc(url)}" onfocus="this.select()">` }); }
    });

    const render = players => {
      const seats = players.filter(p => !p.device && !p.watching);   // naprave (TV) in gledalci niso sedež
      const nWatch = players.filter(p => p.watching).length;
      count.textContent = `${seats.length}/${maxSeats || room.maxPlayers}${players.some(p => p.device) ? ' · 📺' : ''}${nWatch ? ` · 👀 ${nWatch}` : ''}`;
      // posodobi samo spremenjene vrstice (da animacija ne utripa)
      const want = players.map(p => [p.id, `${ui.who(p, 'sm', { link: false })}
        ${p.isHost ? '<span class="mg-badge mg-badge--yellow">Host</span>' : ''}
        ${p.device ? '' : p.watching ? '<span class="mg-badge mg-badge--cyan">👀 Gleda</span>' : p.ready ? '<span class="mg-badge mg-badge--green">Pripravljen</span>' : '<span class="mg-badge">Čaka</span>'}
        ${room.isHost && p.id !== hub.userId ? `<button class="mg-btn mg-btn--ghost mg-btn--small" data-kick="${esc(p.id)}" title="Odstrani" aria-label="Odstrani igralca">✕</button>` : ''}`]);
      const existing = new Map([...list.children].map(li => [li.dataset.id, li]));
      want.forEach(([id, html], i) => {
        let li = existing.get(id);
        if (!li) { li = document.createElement('li'); li.dataset.id = id; }
        existing.delete(id);
        if (li.dataset.html !== html) { li.innerHTML = html; li.dataset.html = html; }
        li.className = id === hub.userId ? 'mg-me' : '';
        if (list.children[i] !== li) list.insertBefore(li, list.children[i] || null);
      });
      existing.forEach(li => li.remove());
      readyBtn.textContent = room.ready ? 'Nisem pripravljen' : 'Pripravljen';
      readyBtn.classList.toggle('mg-btn--green', !room.ready);
      readyBtn.classList.toggle('mg-btn--ghost', room.ready);
      startBtn.classList.toggle('mg-hidden', !room.isHost);
      readyBtn.classList.toggle('mg-hidden', !!hub.device || !!room.watching);   // TV in gledalec nista igralca
      const wb = el.querySelector('.mg-lobby__watch');
      if (wb) wb.textContent = room.watching ? '🎮 Igram' : '👀 Gledam';
      const enough = seats.length >= minPlayers;
      const allReady = seats.filter(p => !p.isHost).every(p => p.ready);
      const can = enough && (!requireReady || allReady);
      startBtn.disabled = !can;
      if (!enough) hint.textContent = `Čakam igralce … (vsaj ${minPlayers})`;
      else if (room.isHost) hint.textContent = allReady ? 'Vsi so pripravljeni. Začni!' : (requireReady ? 'Čakam, da so vsi pripravljeni.' : 'Lahko začneš, ko želiš.');
      else hint.textContent = 'Čakam, da host začne igro.';
      // nastavitve samo pri hostu
      if (room.isHost && settingsForm && !readSettings) readSettings = settingsForm(settingsEl, room);
      if (!room.isHost && readSettings) { settingsEl.innerHTML = ''; readSettings = null; }
    };

    list.addEventListener('click', e => {
      const b = e.target.closest('[data-kick]');
      if (b) room.kick(b.dataset.kick);
    });
    readyBtn.addEventListener('click', () => room.setReady(!room.ready));
    el.querySelector('.mg-lobby__watch')?.addEventListener('click', async () => { await room.setWatching(!room.watching); render(room.players); onWatch?.(room.watching); });
    startBtn.addEventListener('click', async () => {
      startBtn.disabled = true;
      await room.start(readSettings ? readSettings() : room.settings);
    });
    el.querySelector('.mg-lobby__tv')?.addEventListener('click', async () => {
      const code = room.code;
      await room.leave();
      const u = new URL(location.href);
      u.searchParams.set('room', code);
      history.replaceState(null, '', u);
      hub.switchRole('naprava');
    });
    el.querySelector('.mg-leave').addEventListener('click', async () => {
      await room.leave();
      onLeave ? onLeave() : (location.href = location.pathname);
    });

    const offs = [
      room.onPlayers(render),
      room.on('hostChanged', ({ hostId }) => {
        render(room.players);
        if (hostId === hub.userId) ui.toast('Zdaj si ti host.', { icon: '👑' });
      }),
      room.onStart(s => onStart?.(s)),
    ];
    return { el, destroy: () => offs.forEach(f => f()) };
  },

  /* ---------------------------- rezultati ---------------------------- */

  /**
   * Končni zaslon s stopničkami.
   * @param {{id:string, nickname:string, avatar:Object, score?:number, scoreText?:string, xp?:number}[]} players
   *   urejeni od zmagovalca naprej
   * @param {{title?:string, again?:string|false, hub?:boolean, exit?:string, extraHtml?:string}} [opt]
   *   exit: napis neobveznega gumba za izhod iz igre (vrne 'exit')
   * @returns {Promise<'again'|'exit'|'hub'|null>}
   */
  results(players, { title = 'Rezultati', again = 'Še enkrat', hub: showHub = true, exit = '', extraHtml = '', onOpen = null } = {}) {
    const top = players.slice(0, 3);
    const order = [top[1], top[0], top[2]].map((p, i) => p ? { p, place: [2, 1, 3][i] } : null).filter(Boolean);
    const scoreOf = p => p.scoreText ?? (p.score != null ? p.score.toLocaleString('sl-SI') : '');
    const html = `
      <div class="mg-podium">${order.map(({ p, place }) => `<div class="mg-podium__col">
        ${avatarHtml(p, 'lg')}<div class="mg-podium__name">${nameHtml(p)}${eqItem(p, 'badge') ? ` <span class="mg-who__badge">${esc(eqItem(p, 'badge').value)}</span>` : ''}</div>
        ${eqItem(p, 'title') ? `<div class="mg-who__title mgc-${esc(eqItem(p, 'title').id)}">${esc(eqItem(p, 'title').value)}</div>` : ''}
        <div class="mg-podium__score">${esc(scoreOf(p))}</div>
        <div class="mg-podium__block mg-podium__block--${place}">${place}</div></div>`).join('')}</div>
      ${players.length > 3 ? `<table class="mg-table"><tbody>${players.slice(3).map((p, i) => `<tr class="${p.id === hub.userId ? 'mg-me' : ''}">
        <td class="mg-rank">${i + 4}.</td><td>${ui.who(p, 'sm', { link: false })}</td><td class="mg-num">${esc(scoreOf(p))}</td></tr>`).join('')}</tbody></table>` : ''}
      ${(() => { const me = players.find(p => p.id === hub.userId); return me?.xp ? `<p class="mg-center mg-xp-gain">+${me.xp} XP</p>` : ''; })()}
      ${extraHtml}`;
    const fx = eqItem(players[0], 'win');
    return ui.modal({
      title, html, wide: true, dismissible: false,
      onOpen: (box, close) => { if (fx) ui.winFx(fx.value); onOpen?.(box, close); },
      actions: [
        ...(showHub ? [{ label: '← Hub', value: 'hub' }] : []),
        ...(exit ? [{ label: exit, value: 'exit' }] : []),
        ...(again ? [{ label: again, value: 'again', kind: 'primary' }] : []),
      ],
    }).then(v => {
      if (v === 'hub') location.href = hub.link('');
      return v;
    });
  },
};

/** Ali uporabnik želi manj gibanja? */
function reducedMotion() {
  try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; }
}

const FX_COLORS = ['#ffd23f', '#ff4fd8', '#4de1ff', '#39ff88', '#ff8a1f', '#a78bfa'];

/**
 * Učinek ob zmagi čez zaslon (konfeti, ognjemet, pikselni dež, zvezdice, GG).
 * Pri prefers-reduced-motion pokaže le kratek miren napis.
 * @param {'confetti'|'fireworks'|'pixelrain'|'stars'|'gg'|'snow'|'coins'} kind
 * @param {{duration?:number}} [opt]
 */
ui.winFx = function winFx(kind, { duration = 3600 } = {}) {
  if (typeof document === 'undefined' || !kind) return;
  const el = h(`<div class="mgfx mgfx--${esc(kind)}" aria-hidden="true"></div>`);
  const rnd = (a, b) => a + Math.random() * (b - a);
  const col = () => FX_COLORS[Math.floor(Math.random() * FX_COLORS.length)];
  if (reducedMotion()) {
    el.classList.add('mgfx--still');
    el.innerHTML = `<div class="mgfx__label">${kind === 'gg' ? 'GG' : kind === 'snow' ? '❄️' : kind === 'coins' ? '🪙' : '🏆'}</div>`;
  } else if (kind === 'snow') {
    let html = '';
    for (let i = 0; i < 46; i++) {
      html += `<i style="left:${rnd(0, 100).toFixed(1)}%;--d:${rnd(0, 1.6).toFixed(2)}s;--t:${rnd(2.4, 3.6).toFixed(2)}s;--r:${rnd(-200, 200).toFixed(0)}deg;--x:${rnd(-80, 80).toFixed(0)}px;font-size:${rnd(12, 28).toFixed(0)}px">${Math.random() < 0.7 ? '❄' : '❅'}</i>`;
    }
    el.innerHTML = html;
  } else if (kind === 'coins') {
    let html = '';
    for (let i = 0; i < 60; i++) {
      html += `<i style="left:${rnd(0, 100).toFixed(1)}%;--d:${rnd(0, 1.4).toFixed(2)}s;--t:${rnd(1.2, 2.2).toFixed(2)}s;--r:${rnd(-90, 90).toFixed(0)}deg;--x:${rnd(-40, 40).toFixed(0)}px;--s:${rnd(14, 28).toFixed(0)}px"></i>`;
    }
    el.innerHTML = html;
  } else if (kind === 'confetti' || kind === 'pixelrain' || kind === 'stars') {
    const n = kind === 'pixelrain' ? 90 : kind === 'stars' ? 34 : 70;
    let html = '';
    for (let i = 0; i < n; i++) {
      const style = `left:${rnd(0, 100).toFixed(1)}%;--d:${rnd(0, 1.2).toFixed(2)}s;--t:${rnd(kind === 'pixelrain' ? 0.9 : 1.6, kind === 'pixelrain' ? 1.8 : 3).toFixed(2)}s;--r:${rnd(-540, 540).toFixed(0)}deg;--x:${rnd(-60, 60).toFixed(0)}px;--fc:${col()}`;
      html += kind === 'stars' ? `<i style="${style};font-size:${rnd(14, 30).toFixed(0)}px">${Math.random() < 0.5 ? '⭐' : '✨'}</i>` : `<i style="${style}"></i>`;
    }
    el.innerHTML = html;
  } else if (kind === 'fireworks') {
    let html = '';
    for (let b = 0; b < 6; b++) {
      const c = col();
      html += `<div class="mgfx__burst" style="left:${rnd(15, 85).toFixed(0)}%;top:${rnd(12, 55).toFixed(0)}%;--d:${(b * 0.45).toFixed(2)}s;--fc:${c}">`;
      for (let k = 0; k < 18; k++) html += `<i style="--a:${(k * 20).toFixed(0)}deg"></i>`;
      html += '</div>';
    }
    el.innerHTML = html;
  } else if (kind === 'gg') {
    el.innerHTML = '<div class="mgfx__gg">GG</div>';
  }
  document.body.appendChild(el);
  setTimeout(() => el.remove(), reducedMotion() ? 1800 : duration);
};

/** Povezava za pridružitev sobi (ohrani ?igralec ne — vsak ima svojega). */
function joinUrl(code) {
  const u = new URL(location.href);
  u.search = '';
  u.hash = '';
  if (new URLSearchParams(location.search).get('offline') === '1') u.searchParams.set('offline', '1');
  u.searchParams.set('room', code);
  return u.href;
}

async function renderQr(el, text) {
  try {
    const mod = await import(/* @vite-ignore */ QR_LIB);
    const qrcode = mod.default || mod;
    const qr = qrcode(0, 'M');
    qr.addData(text);
    qr.make();
    el.innerHTML = qr.createSvgTag({ cellSize: 4, margin: 0, scalable: true });
  } catch (e) {
    el.innerHTML = '<span style="color:#000;font:700 12px sans-serif;text-align:center">QR ni na voljo</span>';
    console.warn('QR:', e.message);
  }
}

/** Povezava na javni profil (p.id ali p.user_id) ali null. */
function profileHref(p) {
  const id = p && typeof p === 'object' ? (p.id || p.user_id) : null;
  if (!id || typeof id !== 'string') return null;
  try { return hub.link('profile.html?id=' + encodeURIComponent(id)); } catch { return null; }
}

/* ------------------------------------------------ polje »koda sobe« v glavi */
const JOIN_HTML = `<form class="mg-join" autocomplete="off" aria-label="Pridruži se sobi s kodo">
  <button type="button" class="mg-join__toggle" aria-label="Pridruži se s kodo" title="Pridruži se s kodo">🔑</button>
  <span class="mg-join__box">
    <input class="mg-input mg-input--code mg-join__input" maxlength="4" inputmode="text" autocapitalize="characters"
      spellcheck="false" placeholder="KODA" aria-label="Koda sobe (4 znaki)">
    <button class="mg-btn mg-btn--primary mg-btn--small mg-join__go" type="submit" aria-label="Vstopi v sobo">→</button>
  </span>
  <span class="mg-join__err" role="alert"></span>
</form>`;

/** Validacija kode sobe: null = v redu, sicer sporočilo za igralca. */
export function joinCodeError(code) {
  if (/^[A-HJ-NP-Z2-9]{4}$/.test(code)) return null;
  return /[01IO]/.test(code) ? 'Koda nima črk O, I ali številk 0, 1.' : 'Koda ima 4 znake.';
}

function setupJoin(el) {
  const form = el.querySelector('.mg-join');
  const input = form.querySelector('.mg-join__input');
  const err = form.querySelector('.mg-join__err');
  const go = form.querySelector('.mg-join__go');
  const say = msg => { err.textContent = msg || ''; form.classList.toggle('has-err', !!msg); };
  form.querySelector('.mg-join__toggle').addEventListener('click', () => {
    form.classList.toggle('is-open');
    if (form.classList.contains('is-open')) input.focus();
  });
  input.addEventListener('input', () => {
    input.value = input.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4);
    say('');
  });
  input.addEventListener('blur', () => { if (!input.value) setTimeout(() => say(''), 150); });
  const joinRoom = async raw => {
    const code = String(raw || '').trim().toUpperCase();
    input.value = code;
    const bad = joinCodeError(code);
    if (bad) { form.classList.add('is-open'); say(bad); input.focus(); return; }
    form.classList.add('is-open');
    say('Iščem sobo …');
    go.disabled = true;
    try {
      const r = await hub.findRoom(code);
      if (!r) { say('Soba s to kodo ne obstaja.'); return; }
      const games = await hub.games();
      const g = games.find(x => x.id === r.game);
      if (!g || g.status !== 'live') { say('Ta igra še ni na voljo.'); return; }
      if (r.status === 'finished') { say('Igra v tej sobi je že končana.'); return; }
      const u = new URL(hub.link(g.path));
      u.searchParams.set('room', r.code);
      location.href = u.href;
    } catch (ex) {
      say('Napaka: ' + (ex.message || ex));
    } finally {
      go.disabled = false;
    }
  };
  form.addEventListener('submit', e => { e.preventDefault(); joinRoom(input.value); });
  el.joinRoom = joinRoom;
}
