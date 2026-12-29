/* =====================================================================
   ARKANA — paketki: trgovina (iskre, varovalka, verjetnosti), obred odpiranja, povzetek.
   Žreb je že opravljen na strežniku, preden se obred začne (karte so v zbirki; osvežitev sredi obreda ničesar
   ne izgubi — povzetek se znova odpre iz »Zadnji paketek«).
   Obred ima dva izgleda: 3D paketek v WebGL (ui/pack3d.js) s kartami, ki imajo debelino (HTML, CSS 3D), ali ovitek in karte s CSS.
   Potek, vrstni red in časovniki so skupni; če 3D med odpiranjem odpove, se nadaljuje ovitek s CSS na istem mestu.
   ===================================================================== */
import { cardHTML, backHTML, esc, CARD } from './card.js';
import { PACKS, ECONOMY, oddsTable, packConfig, surplus, RARITIES } from '../cards/packs.js';
import { SETS } from '../cards/index.js';
import { RARITY_NAME } from '../engine/describe.js';
import { col, applyState, unopened, unopenedAll, pity, errText } from '../collection.js';
import { tiltHTML, attachTilt } from './tilt.js';
import { elementOf } from './fx.js';
import { loadFx } from './fx-settings.js';
import { createPack3d, zoneOf, newTear, tearStart, tearMove, tearFront, tearDone } from './pack3d.js';
import * as SND from '../sound.js';

const RANK = { navadna: 0, redka: 1, super: 2, ultra: 3 };
const FRANK = { osnovna: 0, ultimativna: 2, duh: 4 };
const score = c => RANK[c.r] + FRANK[c.f || 'osnovna'];
const reduced = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const rarityOf = id => CARD[id]?.rarity || 'navadna';
const fmt = n => Number(n || 0).toLocaleString('sl-SI');
/** Najboljša stvar v paketku (namig na ovitku): duh, ultra, super, redka. */
export function bestOf(cards) {
  if (cards.some(c => c.f === 'duh')) return 'duh';
  return cards.reduce((b, c) => (RANK[c.r] > RANK[b] ? c.r : b), 'navadna');
}
const special = c => RANK[c.r] >= 2 || (c.f && c.f !== 'osnovna');

/** Ovitek paketka (lasten motiv: lunin krog z vozlom, zvezde). */
export function packHTML(cls = '', set = 'zora') {
  if (set === 'mrak') return `<div class="ak-pack ak-pack--mrak ${cls}" data-pack>
    <svg viewBox="0 0 100 160" aria-hidden="true">
      ${[[16, 28], [84, 34], [30, 16], [70, 20], [88, 62], [12, 58]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${i % 2 ? 1 : 1.5}" fill="#e8ffe0" opacity=".75"/>`).join('')}
      <circle cx="50" cy="60" r="25" fill="#d8f0d0" opacity=".16"/><circle cx="50" cy="60" r="25" fill="none" stroke="#c8ecd0" stroke-width="1.8"/>
      <path d="M46 64c-3-8 2-13 5-20 1 6 7 9 7 17a9 9 0 0 1-9 9c-5 0-7-3-7-6 2 2 3 2 4 0z" fill="#c8ffd8" stroke="#2f7a5a" stroke-width="1.4"/>
      <path d="M8 112q12-5 24 0t24 0 24 0 16 0M4 100q14-6 28 0t28 0 32 0" fill="none" stroke="#bfe0d8" stroke-width="1.8" opacity=".6"/>
      ${[[12, 46], [18, 60], [25, 40], [76, 42], [83, 62], [90, 48]].map(([x, h], i) => `<path d="M${x} 118 q0 ${-h * 0.6} ${i % 2 ? 3 : -3} ${-h}" stroke="#7a9a5a" stroke-width="1.8" fill="none"/><path d="M${x + (i % 2 ? 3 : -3)} ${118 - h} v-8" stroke="#c89a5a" stroke-width="4" stroke-linecap="round"/>`).join('')}
    </svg>
    <div class="ak-pack__top"></div><div class="ak-pack__tear"></div>
    <div class="ak-pack__title">MRAK NAD BARJEM</div><div class="ak-pack__sub">9 kart · komplet 2</div>
  </div>`;
  return `<div class="ak-pack ${cls}" data-pack>
    <svg viewBox="0 0 100 160" aria-hidden="true">
      ${[[14, 30], [84, 26], [22, 120], [80, 110], [50, 18], [10, 80], [90, 72]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${i % 2 ? 1.1 : 1.6}" fill="#ffe9b0" opacity=".8"/>`).join('')}
      <circle cx="50" cy="68" r="26" fill="none" stroke="#e8d8ff" stroke-width="2"/>
      <path d="M50 42a26 26 0 0 1 0 52a18 18 0 0 0 0-52z" fill="#e8d8ff" opacity=".85"/>
      <path d="M39 57c7 5 15 5 22 0M39 79c7-5 15-5 22 0M39 57c-5 7-5 15 0 22M61 57c5 7 5 15 0 22" fill="none" stroke="#ffd36b" stroke-width="2" stroke-linecap="round"/>
      <circle cx="50" cy="68" r="3.6" fill="#ffd36b"/>
    </svg>
    <div class="ak-pack__top"></div><div class="ak-pack__tear"></div>
    <div class="ak-pack__title">ZORA ARKAN</div><div class="ak-pack__sub">9 kart · komplet 1</div>
  </div>`;
}

export function walletHTML() {
  const st = col.st;
  const n = unopenedAll();
  return `<div class="ak-wallet" data-wallet><span class="ak-iskre" title="Iskre — valuta Arkane">✦ ${fmt(st.iskre)}</span><span class="ak-prah" title="Prah za izdelavo kart">◇ ${fmt(st.prah)} prahu</span>${n ? `<span title="Neodprti paketki">🎴 ${n} neodprt${n === 1 ? '' : n === 2 ? 'a' : n <= 4 ? 'i' : 'ih'}</span>` : ''}</div>`;
}

export function pityText(set = 'zora') {
  const left = PACKS[set].pity - pity(set);
  return left <= 1 ? 'Naslednji paketek ima <b>zagotovo ultra redko</b> karto.' : `Ultra redka najkasneje čez <b>${left}</b> paketkov.`;
}

/** Tabela verjetnosti (pravilo poštenosti). */
export function oddsModal(ui, set = 'zora') {
  const t = oddsTable(packConfig(set));
  return ui.modal({
    title: `Verjetnosti — ${PACKS[set].name}`, wide: true,
    html: `<p class="mg-muted">Žreb opravi strežnik; te številke so ista konfiguracija, ki jo uporablja.</p>
      <div style="overflow-x:auto"><table class="ak-odds"><thead><tr><th>Reža</th>${RARITIES.map(r => `<th>${RARITY_NAME[r]}</th>`).join('')}</tr></thead>
      <tbody>${t.rows.map(r => `<tr><td>${esc(r.slot)}</td>${r.odds.map(o => `<td>${o}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
      <p><b>Različice</b> (za vsako karto posebej): <i>ultimativna</i> ${t.perCard.ultimativna} (≈ 1 na 40 paketkov), <i>duh</i> ${t.perCard.duh} — samo super in ultra redke (≈ 1 na 300 paketkov).</p>
      <p><b>Varovalka sreče:</b> najkasneje vsak ${t.pity}. paketek vsebuje ultra redko karto (zlata reža). Števec se ponastavi ob vsaki ultra; vsak komplet ima svojega.</p>
      <p class="mg-small mg-muted">V enem paketku se karta ne ponovi. Karte so razvrščene po redkosti, najboljša je zadnja.</p>`,
  });
}

/* ------------------------------------------------------------ trgovina */
/**
 * ctx: { hub, ui, root, onBack, onOpened(res), onDismantled(n) }
 */
let lastSet = 'zora';
export function shopScreen(ctx) {
  const { hub, ui, root } = ctx;
  let set = lastSet;
  const render = () => {
    const P = PACKS[set];
    const st = col.st;
    const n = unopened(set);
    const cost5 = Math.max(0, 5 - n) * P.price;
    const can1 = n > 0 || st.iskre >= P.price, can5 = st.iskre >= cost5;
    const tr = st.training || {};
    root.innerHTML = `<section class="ak-screen mg-container ak-shopscr">
      <div class="mg-row" style="justify-content:space-between;flex-wrap:wrap;gap:8px"><div class="mg-row"><button class="mg-btn mg-btn--ghost mg-btn--small" data-back>← Meni</button><h2 class="ak-h2" style="margin:0">Paketki</h2></div>${walletHTML()}</div>
      <div class="mg-row" style="gap:6px;flex-wrap:wrap" role="tablist" aria-label="Komplet">${Object.values(PACKS).map(p => `<button class="mg-btn mg-btn--small ${p.id === set ? 'mg-btn--primary' : 'mg-btn--ghost'}" data-set="${p.id}" role="tab" aria-selected="${p.id === set}">${SETS[p.id].icon} ${esc(p.name)}${unopened(p.id) ? ` · ${unopened(p.id)}` : ''}</button>`).join('')}</div>
      <div class="mg-card ak-shop">
        ${packHTML(n ? 'is-hint' : '', set)}
        <div class="ak-shop__side">
          <h3 class="ak-h3" style="margin:0">${esc(P.name)}</h3>
          ${set === 'mrak' ? '<p class="mg-small" style="margin:0">2. komplet: 80 kart z Barja, Cerkniškega jezera in Slivnice. Novi rodovi Coprnica, Mrčes in Rastje, novi sposobnosti <b>Zveza</b> in <b>Prebujenje</b>.</p>' : ''}
          <p class="mg-muted" style="margin:0">9 kart: 7 navadnih, reža »redka ali boljša« in zlata reža z večjo možnostjo za super in ultra redke. Vsaka karta je lahko tudi <i>ultimativna</i> ali <i>duh</i>.</p>
          <p class="ak-pity">${pityText(set)}</p>
          <button class="mg-btn mg-btn--pink mg-btn--big" data-open="1" ${can1 ? '' : 'disabled'}>🎴 Odpri paketek<small>${n ? `neodprt paketek (${n})` : `${P.price} ✦`}</small></button>
          <button class="mg-btn mg-btn--cyan" data-open="5" ${can5 ? '' : 'disabled'}>Odpri 5 paketkov · ${cost5 ? `${cost5} ✦` : 'neodprti'}${n && n < 5 ? ` + ${n} neodprt${n === 1 ? '' : 'i'}` : ''}</button>
          <div class="mg-row" style="gap:6px;flex-wrap:wrap">
            <button class="mg-btn mg-btn--ghost mg-btn--small" data-odds>📊 Verjetnosti</button>
            <button class="mg-btn mg-btn--ghost mg-btn--small" data-last ${st.last?.length ? '' : 'disabled'}>🕘 Zadnji paketek</button>
          </div>
        </div>
      </div>
      <div class="mg-card mg-stack" style="gap:8px">
        <h3 class="ak-h3" style="margin:0">Kako dobim iskre ✦</h3>
        <p class="mg-small" style="margin:0">• Dnevna nagrada ob prvem obisku dneva: <b>${ECONOMY.daily} ✦</b><br>
        • Zmaga v treningu: Vajenec ${ECONOMY.training.vajenec}, Vešč ${ECONOMY.training.vesc}, Mojster ${ECONOMY.training.mojster} ✦ (še <b>${tr.left ?? 0}/${tr.per_day ?? 5}</b> nagrajenih zmag danes)<br>
        • Kampanja: prve zmage, nove zvezdice, ponovne zmage in skrinje</p>
        <p class="mg-small mg-muted" style="margin:0">Iskre so valuta samo za Arkano — ne menjajo se s kovanci 🪙.</p>
      </div>
    </section>`;
    root.querySelector('.ak-shopscr').addEventListener('click', onClick);
  };
  let busy = false;
  async function onClick(e) {
    const b = e.target.closest('button');
    if (!b || busy) return;
    SND.unlock(); SND.play('click');
    if (b.dataset.back != null) { ctx.onBack(); return; }
    if (b.dataset.set) { set = lastSet = b.dataset.set; render(); return; }
    if (b.dataset.odds != null) { oddsModal(ui, set); return; }
    if (b.dataset.last != null) { await summary(col.st.last.map(p => ({ source: p.source, cards: p.cards })), { ...ctx, fromLog: true }); render(); return; }
    if (b.dataset.open) {
      busy = true;
      b.disabled = true;
      let res;
      try { res = await hub.arkana('open_pack', { p_set: set, p_count: +b.dataset.open }); }
      catch (err) { busy = false; SND.play('error'); ui.toast(errText(err), { icon: '⚠' }); render(); return; }
      applyState(res);
      col.st.last = res.opened.map(p => ({ source: p.source, cards: p.cards }));
      try { await ctx.onOpened?.(res); } catch (err) { console.warn('[arkana] po odpiranju', err); }
      await ritual(res.opened, ctx);
      ctx.onRitualDone?.();
      busy = false;
      render();
    }
  }
  render();
}

/* ------------------------------------------------------------ obred */
function sparks(el, rarity, n) {
  if (reduced() || !el) return;
  const r = el.getBoundingClientRect();
  const c = { redka: '#e6edf5', super: '#6fd0ff', ultra: '#ffd23f', duh: '#ffffff' }[rarity] || '#fff';
  for (let i = 0; i < n; i++) {
    const s = document.createElement('i');
    s.className = 'ak-spark';
    const a = Math.random() * Math.PI * 2, d = 60 + Math.random() * 110;
    s.style.cssText = `left:${r.left + r.width / 2}px;top:${r.top + r.height / 2}px;--c:${c};--dx:${Math.cos(a) * d}px;--dy:${Math.sin(a) * d}px;animation-delay:${Math.random() * 120}ms`;
    document.body.appendChild(s);
    setTimeout(() => s.remove(), 1200);
  }
}

/** Karta z debelino za CSS 3D: hrbet, plasti roba, lice. */
const solidHTML = (back, face) => `<div class="ak-solid">${back}${[-2, -1, 0, 1, 2].map(k => `<i class="ak-edge" style="--k:${k}"></i>`).join('')}${face}</div>`;
const isKey = e => e.key === 'Enter' || e.key === ' ';

/** Trenutek za ultra redko karto ali različico; fx + from = karta prileti iz pahljače v svetlobi svojega elementa. */
function moment(c, fx = null, from = null) {
  return new Promise(res => {
    const duh = c.f === 'duh', rich = !!fx && !fx.gone;
    const m = document.createElement('div');
    m.className = `ak-moment${rich ? ' ak-moment--3d' : ''}`;
    m.style.setProperty('--gl', duh ? '#ffffff' : c.f === 'ultimativna' ? '#ffe9a0' : '#ffd23f');
    const face = cardHTML(CARD[c.id], { size: 'l', finish: c.f, cls: rich ? 'ak-face' : '' });
    m.innerHTML = `<h2>${duh ? '✧ DUH — najredkejša različica! ✧' : c.r === 'ultra' ? '✦ ULTRA REDKA! ✦' : 'Ultimativna!'}</h2>${tiltHTML(rich ? solidHTML(backHTML({ size: 'l', cls: 'ak-back' }), face) : face)}<p class="ak-ritual__hint">${esc(CARD[c.id].name)}${c.new === 'card' ? ' · NOVA' : ''} — tapni za nadaljevanje</p>`;
    m.tabIndex = -1;
    m.setAttribute('role', 'button');
    document.body.appendChild(m);
    const wrap = m.querySelector('.ak-tilt'), solid = m.querySelector('.ak-solid'), prev = document.activeElement;
    m.focus({ preventScroll: true });
    if (rich) {
      const A = from.getBoundingClientRect(), B = wrap.getBoundingClientRect();
      solid.style.setProperty('--dx', `${A.left + A.width / 2 - B.left - B.width / 2}px`);
      solid.style.setProperty('--dy', `${A.top + A.height / 2 - B.top - B.height / 2}px`);
      solid.style.setProperty('--sc', (A.width / B.width).toFixed(3));
      solid.classList.add('is-flying');
      m.prepend(fx.cv);                                  // svetloba žari izza karte, besedilo ostane ostro
      fx.glory(wrap, elementOf(CARD[c.id]), { big: duh || c.r === 'ultra' });
      solid.addEventListener('animationend', () => { solid.classList.remove('is-flying'); attachTilt(wrap, { max: 20, targets: [solid, solid.querySelector('.ak-face')] }); sparks(solid, duh ? 'duh' : 'ultra', 24); }, { once: true });
    } else {
      attachTilt(wrap);
      sparks(m.querySelector('.ak-card'), duh ? 'duh' : 'ultra', 40);
    }
    const close = () => { if (rich && !fx.gone) document.body.appendChild(fx.cv); m.remove(); prev?.focus?.({ preventScroll: true }); res(); };
    const key = e => { if (isKey(e) || e.key === 'Escape') { e.preventDefault(); if (!e.repeat) { m.removeEventListener('keydown', key); close(); } } };
    setTimeout(() => { m.addEventListener('click', close, { once: true }); m.addEventListener('keydown', key); }, rich ? 1100 : 350);
  });
}

/** Obred za seznam paketkov [{ source, cards: [{ id, r, f, new }] }]. */
export function ritual(packs, ctx) {
  return new Promise(resolve => {
    const ov = document.createElement('div');
    ov.className = 'ak-ritual';
    document.body.appendChild(ov);
    document.body.style.overflow = 'hidden';
    let i = 0, skip = false, byKey = false;
    let onLost = null;                                   // kaj storiti, če 3D odpove med tem korakom
    const fx = createPack3d(loadFx(), reduced());
    if (fx) fx.onGone = () => onLost?.();
    const rich = () => !!fx && !fx.gone;
    const done = async () => {
      if (!ov.isConnected) return;
      onLost = null;
      fx?.dispose();
      ov.remove();
      document.body.style.overflow = '';
      await summary(packs, ctx);
      resolve();
    };
    const bar = () => `<div class="ak-ritual__bar"><span>Paketek ${i + 1} / ${packs.length}</span>${packs.length > 1 ? '<button class="mg-btn mg-btn--ghost mg-btn--small" data-skip>Preskoči na povzetek ⏭</button>' : ''}</div>`;
    const wireSkip = () => ov.querySelector('[data-skip]')?.addEventListener('click', () => { skip = true; SND.play('click'); done(); });

    function showPack() {
      const cards = packs[i].cards;
      const b = bestOf(cards), set = CARD[cards[0].id]?.set;
      ov.classList.toggle('is-3d', rich());
      ov.innerHTML = `${bar()}${packHTML(`glow-${b} ${RANK[b] >= 2 || b === 'duh' ? 'is-hint' : ''}`, set)}<p class="ak-ritual__hint">Povleci čez vrh ovitka ali tapni, da ga odpreš.${rich() ? '<br>Povleci nižje, da ga obrneš.' : ''}</p>`;
      wireSkip();
      const pk = ov.querySelector('[data-pack]');
      const line = pk.querySelector('.ak-pack__tear');
      let sx = null, sy = 0, px = 0, py = 0, moved = 0, zone = '', torn = false, solid = false, T = newTear(), snd = 0;
      pk.tabIndex = 0;
      pk.setAttribute('role', 'button');
      pk.setAttribute('aria-label', 'Odpri paketek');
      if (byKey) pk.focus({ preventScroll: true });
      /* 3D prevzame, ko je pripravljen in se odpiranje še ni začelo; do takrat (največ 0,7 s skrit) in ob težavi velja ovitek s CSS */
      if (rich()) {
        pk.classList.add('is-wait');
        setTimeout(() => pk.classList.remove('is-wait'), 700);
        fx.show(pk, set, () => pk.isConnected && !torn && sx == null).then(ok => {
          if (!ok || torn) return;
          solid = true;
          pk.classList.add('is-gl');
          fx.release();
        });
      }
      onLost = () => { solid = false; pk.classList.remove('is-gl', 'is-wait'); line.style.width = tearFront(T) * 100 + '%'; if (torn) pk.classList.add('is-torn'); };
      const tear = (dir = 1) => {
        if (torn) return;
        torn = true;
        SND.play('tear');
        line.style.width = '100%';
        if (solid) fx.finish(dir);
        else pk.classList.add('is-torn');
        setTimeout(() => { if (!solid) pk.classList.add('is-gone'); }, reduced() ? 50 : 420);
        setTimeout(() => { if (!skip) deal(cards); }, reduced() ? 120 : 800);
      };
      const at = e => { const r = pk.getBoundingClientRect(); return { u: (e.clientX - r.left) / r.width, v: (e.clientY - r.top) / r.height, w: r.width }; };
      pk.addEventListener('pointerdown', e => {
        if (sx != null || e.button) return;              // drugi prst ali druga tipka
        const p = at(e);
        sx = px = e.clientX; sy = py = e.clientY; moved = 0; byKey = false;
        zone = solid ? zoneOf(p.v) : 'css';
        if (zone === 'trgaj') T = tearStart(T, p.u);
        try { pk.setPointerCapture(e.pointerId); } catch { /* kazalca ni več */ }
      });
      pk.addEventListener('pointermove', e => {
        const p = at(e);
        if (torn) return;
        if (sx == null) { if (solid && e.pointerType === 'mouse') fx.hover(p.u * 2 - 1, p.v * 2 - 1); return; }
        moved = Math.max(moved, Math.hypot(e.clientX - sx, e.clientY - sy));
        if (zone === 'css' || !solid) {
          const f = Math.abs(e.clientX - sx) / p.w;
          line.style.width = Math.min(100, f * 140) + '%';
          if (f > 0.55) tear(e.clientX < sx ? -1 : 1);
        } else if (zone === 'trgaj') {
          T = tearMove(T, p.u);
          fx.tear(T, p.u);
          if (tearFront(T) > snd + 0.24) { snd = tearFront(T); SND.play('tear', { gain: 0.3, rate: 1.5 }); }
          if (tearDone(T)) tear(T.drag.dir || 1);
        } else fx.turn((e.clientX - px) / p.w, (e.clientY - py) / p.w);
        px = e.clientX; py = e.clientY;
      });
      const up = e => {
        if (sx == null) return;
        sx = null;
        if (torn) return;
        if (e.type === 'pointerup' && (moved < 12 || (zone === 'trgaj' && tearDone(T, true)))) tear(T.drag?.dir || (T.r > T.l ? -1 : 1));
        else if (solid) fx.release();
        else line.style.width = '0';
      };
      pk.addEventListener('pointerup', up);
      pk.addEventListener('pointercancel', up);
      pk.addEventListener('pointerleave', () => { if (sx == null && solid && !torn) fx.release(); });
      pk.addEventListener('keydown', e => { if (isKey(e)) { e.preventDefault(); byKey = true; tear(); } });
    }

    const faceOf = c => cardHTML(CARD[c.id], { size: 'm', finish: c.f, cls: 'ak-face' });
    function deal(cards) {
      const solid = rich(), from = ov.querySelector('[data-pack]')?.getBoundingClientRect();
      onLost = null;
      SND.play('fan');
      ov.innerHTML = `${bar()}<p class="ak-ritual__hint" data-hint>Tapni karto, da jo obrneš.</p>
        <div class="ak-fan${solid ? ' ak-fan--3d' : ''}">${cards.map((c, j) => `<div class="ak-flip r-${c.r} f-${c.f || 'osnovna'}" style="--i:${j}" data-j="${j}" role="button" tabindex="0" aria-label="Obrni karto ${j + 1}">
          ${solid ? solidHTML(backHTML({ size: 'm', cls: 'ak-back' }), faceOf(c)) : backHTML({ size: 'm', cls: 'ak-back' }) + faceOf(c)}
          ${c.new === 'card' ? '<span class="ak-badge">NOVO</span>' : c.new === 'finish' ? '<span class="ak-badge fin">Nova različica</span>' : ''}</div>`).join('')}</div>
        <div class="mg-row" style="gap:8px;justify-content:center" data-act><button class="mg-btn mg-btn--cyan" data-all>Odpri vse</button></div>`;
      wireSkip();
      const els = [...ov.querySelectorAll('.ak-flip')];
      if (solid) {                                       // karte izletijo iz odprtine paketka na svoja mesta
        const x = from ? from.left + from.width / 2 : innerWidth / 2, y = from ? from.top + from.height * 0.5 : innerHeight / 2;
        const pos = els.map(el => el.getBoundingClientRect());
        els.forEach((el, j) => {
          const r = pos[j];
          el.style.setProperty('--dx', `${x - r.left - r.width / 2}px`);
          el.style.setProperty('--dy', `${y - r.top - r.height / 2}px`);
          el.style.setProperty('--up', `${-(from ? from.height * 0.62 : 180)}px`);
          el.style.setProperty('--tw', `${((j * 37) % 50) - 25}deg`);
        });
        ov.querySelector('.ak-fan').classList.add('is-fly');
        setTimeout(() => fx.leave(), 780);
      }
      if (byKey) els[0].focus({ preventScroll: true });
      const opened = new Set();
      let shown = 0;                                     // do konca obrnjene (»Odpri vse« jih v opened doda takoj)
      let queue = Promise.resolve();
      const last = cards.length - 1;
      const flip = j => {
        if (opened.has(j)) return queue;
        opened.add(j);
        queue = queue.then(async () => {
          const el = els[j], c = cards[j];
          if (skip) return;
          if (j === last && special(c) && !reduced()) {
            el.style.setProperty('--gl', { super: '#6fd0ff', ultra: '#ffd23f' }[c.r] || '#fff');
            el.classList.add('is-tense');
            await sleep(solid ? 1250 : 950);
            if (skip) return;
            el.classList.remove('is-tense');
          }
          el.classList.add('is-open');
          if (solid && (RANK[c.r] >= 1 || (c.f && c.f !== 'osnovna'))) {
            const body = el.querySelector('.ak-solid');
            body.addEventListener('animationend', e => { if (e.animationName !== 'ak-turn' || !el.isConnected) return; body.classList.add('is-still'); attachTilt(el, { max: 9 + RANK[c.r] * 4, targets: [body, body.querySelector('.ak-face')] }); });
            if (RANK[c.r] >= 2) fx.spark(el, elementOf(CARD[c.id]), c.r === 'ultra' ? 60 : 34);
          }
          SND.play('flip');
          if (c.f === 'duh') SND.play('reveal-duh');
          else if (c.r === 'ultra') SND.play('reveal-ultra');
          else if (c.r === 'super' || c.f === 'ultimativna') SND.play('reveal-super');
          else if (c.r === 'redka') SND.play('reveal-redka');
          const kind = c.f === 'duh' ? 'duh' : c.r;
          if (RANK[c.r] >= 1 || c.f !== 'osnovna') sparks(el, kind, { redka: 8, super: 18, ultra: 30, duh: 40 }[kind] || 10);
          if (c.r === 'ultra' || c.f && c.f !== 'osnovna') { await sleep(reduced() ? 50 : solid ? 700 : 450); if (skip) return; await moment(c, solid ? fx : null, el); }
          if (++shown === cards.length) finish();
        });
        return queue;
      };
      const finish = () => {
        const act = ov.querySelector('[data-act]');
        ov.querySelector('[data-hint]').textContent = ctx.demo ? 'Testni paketek: karte se ne shranijo.' : 'Vse karte so v tvoji zbirki.';
        act.innerHTML = i < packs.length - 1
          ? '<button class="mg-btn mg-btn--pink" data-next>Naslednji paketek ▶</button><button class="mg-btn mg-btn--ghost" data-sum>Povzetek</button>'
          : '<button class="mg-btn mg-btn--pink" data-sum>Povzetek</button>';
        act.querySelector('[data-next]')?.addEventListener('click', () => { i++; SND.play('click'); showPack(); });
        act.querySelector('[data-sum]').addEventListener('click', () => { SND.play('click'); done(); });
        if (byKey) act.querySelector('button').focus({ preventScroll: true });
      };
      ov.querySelector('.ak-fan').addEventListener('click', e => { const el = e.target.closest('.ak-flip'); if (el) { if (e.detail) byKey = false; flip(+el.dataset.j); } });
      ov.querySelector('.ak-fan').addEventListener('keydown', e => { const el = e.target.closest('.ak-flip'); if (el && isKey(e)) { e.preventDefault(); byKey = true; flip(+el.dataset.j); } });
      ov.querySelector('[data-all]').addEventListener('click', e => {
        e.currentTarget.disabled = true;
        byKey = !e.detail;
        cards.forEach((_, j) => { if (!opened.has(j)) { flip(j); queue = queue.then(() => sleep(reduced() ? 0 : 160)); } });
      });
    }
    showPack();
  });
}

/* ------------------------------------------------------------ povzetek */
/** Povzetek odprtih paketkov: nove (NOVO), podvojene (×n), »Razstavi odvečne«. */
export async function summary(packs, ctx) {
  const { hub, ui } = ctx;
  const groups = new Map();
  for (const p of packs) for (const c of p.cards) {
    const k = c.id + '|' + (c.f || 'osnovna');
    const g = groups.get(k) || { ...c, f: c.f || 'osnovna', n: 0, isNew: null };
    g.n++;
    if (c.new && !g.isNew) g.isNew = c.new;
    groups.set(k, g);
  }
  const list = [...groups.values()].sort((a, b) => score(b) - score(a) || (CARD[a.id].name).localeCompare(CARD[b.id].name, 'sl'));
  const all = packs.flatMap(p => p.cards);
  const nNew = list.filter(g => g.isNew === 'card').length;
  const cnt = r => all.filter(c => c.r === r).length;
  const sur = ctx.demo ? { items: [], dust: 0 } : surplus(col.coll, rarityOf);
  const v = await ui.modal({
    title: ctx.fromLog ? 'Zadnji paketek' : packs.length > 1 ? `Povzetek: ${packs.length} paketkov` : 'Povzetek paketka', wide: true,
    html: `<div class="ak-sum">
      <p class="mg-muted" style="margin:0 0 8px">${all.length} kart${ctx.fromLog || ctx.demo ? '' : ` · <b>${nNew}</b> novih`} · redke ${cnt('redka')} · super ${cnt('super')} · ultra ${cnt('ultra')}${all.some(c => c.f && c.f !== 'osnovna') ? ` · različice ${all.filter(c => c.f && c.f !== 'osnovna').length}` : ''}</p>
      <div class="ak-grid">${list.map(g => `<div class="ak-cell">${g.n > 1 ? `<span class="ak-count">×${g.n}</span>` : ''}${cardHTML(CARD[g.id], { size: 'm', finish: g.f })}${g.isNew === 'card' ? '<span class="ak-tag">NOVO</span>' : g.isNew === 'finish' ? '<span class="ak-tag fin">Nova različica</span>' : ''}</div>`).join('')}</div>
      <p class="mg-small" style="margin:12px 0 0">${ctx.demo ? 'Testni paketek: karte se ne shranijo.' : sur.items.length ? `V zbirki imaš <b>${sur.items.reduce((a, x) => a + x.qty, 0)}</b> odvečnih kart (nad 3 izvode osnovne različice) za <b>${sur.dust} ◇</b> prahu.` : 'Odvečnih kart (nad 3 izvode) nimaš.'}</p>
    </div>`,
    actions: [...(sur.items.length ? [{ label: `Razstavi odvečne (+${sur.dust} ◇)`, value: 'dust', kind: 'danger' }] : []), { label: 'Zapri', value: null, kind: 'primary' }],
  });
  if (v === 'dust') await dismantleSurplus(ctx);
}

/** Razstavi vse odvečne (nad 3 izvode, različice ostanejo). */
export async function dismantleSurplus(ctx, { keepFinishes = true } = {}) {
  const { hub, ui } = ctx;
  const sur = surplus(col.coll, rarityOf, { keepFinishes });
  if (!sur.items.length) { ui.toast('Odvečnih kart ni.'); return null; }
  const n = sur.items.reduce((a, x) => a + x.qty, 0);
  if (!(await ui.confirm(`Razstavim ${n} odvečnih kart za ${sur.dust} ◇ prahu? Od vsake karte ostanejo 3 izvodi${keepFinishes ? ', različice ostanejo' : ''}.`, { yes: 'Razstavi', danger: true }))) return null;
  try {
    const r = await hub.arkana('dismantle', { p_items: sur.items });
    applyState(r);
    SND.play('dust');
    ui.toast(`Razstavljenih ${r.count} kart · +${r.gained} ◇`, { icon: '◇' });
    await ctx.onDismantled?.(r.count);
    return r;
  } catch (err) { SND.play('error'); ui.toast(errText(err), { icon: '⚠' }); return null; }
}
