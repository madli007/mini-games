/* =====================================================================
   ARKANA — paketki: trgovina (iskre, varovalka, verjetnosti, menjava), obred odpiranja, povzetek.
   Žreb je že opravljen na strežniku, preden se obred začne (karte so v zbirki; osvežitev sredi obreda ničesar
   ne izgubi — povzetek se znova odpre iz »Zadnji paketek«).
   ===================================================================== */
import { cardHTML, backHTML, esc, CARD } from './card.js';
import { PACKS, ECONOMY, oddsTable, surplus, RARITIES } from '../cards/packs.js';
import { RARITY_NAME } from '../engine/describe.js';
import { col, applyState, unopened, pity, errText } from '../collection.js';
import { tiltHTML, attachTilt } from './tilt.js';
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
export function packHTML(cls = '') {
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
  const n = unopened();
  return `<div class="ak-wallet" data-wallet><span class="ak-iskre" title="Iskre — valuta Arkane">✦ ${fmt(st.iskre)}</span><span class="ak-prah" title="Prah za izdelavo kart">◇ ${fmt(st.prah)} prahu</span>${n ? `<span title="Neodprti paketki">🎴 ${n} neodprt${n === 1 ? '' : n === 2 ? 'a' : n <= 4 ? 'i' : 'ih'}</span>` : ''}</div>`;
}

export function pityText(set = 'zora') {
  const left = PACKS[set].pity - pity(set);
  return left <= 1 ? 'Naslednji paketek ima <b>zagotovo ultra redko</b> karto.' : `Ultra redka najkasneje čez <b>${left}</b> paketkov.`;
}

/** Tabela verjetnosti (pravilo poštenosti). */
export function oddsModal(ui) {
  const t = oddsTable();
  return ui.modal({
    title: 'Verjetnosti — Zora arkan', wide: true,
    html: `<p class="mg-muted">Žreb opravi strežnik; te številke so ista konfiguracija, ki jo uporablja.</p>
      <div style="overflow-x:auto"><table class="ak-odds"><thead><tr><th>Reža</th>${RARITIES.map(r => `<th>${RARITY_NAME[r]}</th>`).join('')}</tr></thead>
      <tbody>${t.rows.map(r => `<tr><td>${esc(r.slot)}</td>${r.odds.map(o => `<td>${o}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
      <p><b>Različice</b> (za vsako karto posebej): <i>ultimativna</i> ${t.perCard.ultimativna} (≈ 1 na 40 paketkov), <i>duh</i> ${t.perCard.duh} — samo super in ultra redke (≈ 1 na 300 paketkov).</p>
      <p><b>Varovalka sreče:</b> najkasneje vsak ${t.pity}. paketek vsebuje ultra redko karto (zlata reža). Števec se ponastavi ob vsaki ultra.</p>
      <p class="mg-small mg-muted">V enem paketku se karta ne ponovi. Karte so razvrščene po redkosti, najboljša je zadnja.</p>`,
  });
}

/* ------------------------------------------------------------ trgovina */
/**
 * ctx: { hub, ui, root, onBack, onOpened(res), onDismantled(n), onExchanged() }
 */
export function shopScreen(ctx) {
  const { hub, ui, root } = ctx;
  const P = PACKS.zora;
  const render = () => {
    const st = col.st;
    const n = unopened();
    const cost5 = Math.max(0, 5 - n) * P.price;
    const can1 = n > 0 || st.iskre >= P.price, can5 = st.iskre >= cost5;
    const ex = st.exchange || {}, tr = st.training || {};
    root.innerHTML = `<section class="ak-screen mg-container ak-shopscr">
      <div class="mg-row" style="justify-content:space-between;flex-wrap:wrap;gap:8px"><div class="mg-row"><button class="mg-btn mg-btn--ghost mg-btn--small" data-back>← Meni</button><h2 class="ak-h2" style="margin:0">Paketki</h2></div>${walletHTML()}</div>
      <div class="mg-card ak-shop">
        ${packHTML(n ? 'is-hint' : '')}
        <div class="ak-shop__side">
          <h3 class="ak-h3" style="margin:0">Zora arkan</h3>
          <p class="mg-muted" style="margin:0">9 kart: 7 navadnih, reža »redka ali boljša« in zlata reža z večjo možnostjo za super in ultra redke. Vsaka karta je lahko tudi <i>ultimativna</i> ali <i>duh</i>.</p>
          <p class="ak-pity">${pityText()}</p>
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
        • Menjava kovancev: ${ex.coins ?? 20} 🪙 → ${ex.iskre ?? 50} ✦ (še <b>${ex.left ?? 0}/${ex.per_day ?? 3}</b> danes)</p>
        <p class="mg-small mg-muted" style="margin:0">Isker ni mogoče zamenjati nazaj v kovance.</p>
        <div><button class="mg-btn mg-btn--green mg-btn--small" data-ex ${ex.left > 0 && hub.coins >= (ex.coins ?? 20) ? '' : 'disabled'}>Zamenjaj ${ex.coins ?? 20} 🪙 → ${ex.iskre ?? 50} ✦</button></div>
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
    if (b.dataset.odds != null) { oddsModal(ui); return; }
    if (b.dataset.last != null) { await summary(col.st.last.map(p => ({ source: p.source, cards: p.cards })), { ...ctx, fromLog: true }); render(); return; }
    if (b.dataset.ex != null) {
      busy = true;
      try {
        applyState(await hub.arkana('exchange'));
        ui.toast(`+${col.st.exchange?.iskre ?? 50} ✦`, { icon: '✦' });
        ctx.onExchanged?.();
      } catch (err) { SND.play('error'); ui.toast(errText(err), { icon: '⚠' }); }
      busy = false;
      render();
      return;
    }
    if (b.dataset.open) {
      busy = true;
      b.disabled = true;
      let res;
      try { res = await hub.arkana('open_pack', { p_set: 'zora', p_count: +b.dataset.open }); }
      catch (err) { busy = false; SND.play('error'); ui.toast(errText(err), { icon: '⚠' }); render(); return; }
      applyState(res);
      col.st.last = res.opened.map(p => ({ source: p.source, cards: p.cards }));
      try { await ctx.onOpened?.(res); } catch (err) { console.warn('[arkana] po odpiranju', err); }
      await ritual(res.opened, ctx);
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

function moment(c) {
  return new Promise(res => {
    const duh = c.f === 'duh';
    const m = document.createElement('div');
    m.className = 'ak-moment';
    m.style.setProperty('--gl', duh ? '#ffffff' : c.f === 'ultimativna' ? '#ffe9a0' : '#ffd23f');
    m.innerHTML = `<h2>${duh ? '✧ DUH — najredkejša različica! ✧' : c.r === 'ultra' ? '✦ ULTRA REDKA! ✦' : 'Ultimativna!'}</h2>${tiltHTML(cardHTML(CARD[c.id], { size: 'l', finish: c.f }))}<p class="ak-ritual__hint">${esc(CARD[c.id].name)}${c.new === 'card' ? ' · NOVA' : ''} — tapni za nadaljevanje</p>`;
    document.body.appendChild(m);
    attachTilt(m.querySelector('.ak-tilt'));
    sparks(m.querySelector('.ak-card'), duh ? 'duh' : 'ultra', 40);
    const close = () => { m.remove(); res(); };
    setTimeout(() => m.addEventListener('click', close, { once: true }), 350);
  });
}

/** Obred za seznam paketkov [{ source, cards: [{ id, r, f, new }] }]. */
export function ritual(packs, ctx) {
  return new Promise(resolve => {
    const ov = document.createElement('div');
    ov.className = 'ak-ritual';
    document.body.appendChild(ov);
    document.body.style.overflow = 'hidden';
    let i = 0, skip = false;
    const done = async () => {
      ov.remove();
      document.body.style.overflow = '';
      await summary(packs, ctx);
      resolve();
    };
    const bar = () => `<div class="ak-ritual__bar"><span>Paketek ${i + 1} / ${packs.length}</span>${packs.length > 1 ? '<button class="mg-btn mg-btn--ghost mg-btn--small" data-skip>Preskoči na povzetek ⏭</button>' : ''}</div>`;
    const wireSkip = () => ov.querySelector('[data-skip]')?.addEventListener('click', () => { skip = true; SND.play('click'); done(); });

    function showPack() {
      const cards = packs[i].cards;
      const b = bestOf(cards);
      ov.innerHTML = `${bar()}${packHTML(`glow-${b} ${RANK[b] >= 2 || b === 'duh' ? 'is-hint' : ''}`)}<p class="ak-ritual__hint">Povleci čez vrh ovitka ali tapni, da ga odpreš.</p>`;
      wireSkip();
      const pk = ov.querySelector('[data-pack]');
      const line = pk.querySelector('.ak-pack__tear');
      let sx = null, torn = false;
      const tear = () => {
        if (torn) return;
        torn = true;
        SND.play('tear');
        line.style.width = '100%';
        pk.classList.add('is-torn');
        setTimeout(() => pk.classList.add('is-gone'), reduced() ? 50 : 420);
        setTimeout(() => { if (!skip) deal(cards); }, reduced() ? 120 : 800);
      };
      pk.addEventListener('pointerdown', e => { sx = e.clientX; pk.setPointerCapture?.(e.pointerId); });
      pk.addEventListener('pointermove', e => {
        if (sx == null || torn) return;
        const r = pk.getBoundingClientRect();
        const f = Math.abs(e.clientX - sx) / r.width;
        line.style.width = Math.min(100, f * 140) + '%';
        if (f > 0.55) tear();
      });
      pk.addEventListener('pointerup', e => { if (sx != null && Math.abs(e.clientX - sx) < 12) tear(); sx = null; });
      pk.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') tear(); });
      pk.tabIndex = 0;
    }

    function deal(cards) {
      SND.play('fan');
      ov.innerHTML = `${bar()}<p class="ak-ritual__hint" data-hint>Tapni karto, da jo obrneš.</p>
        <div class="ak-fan">${cards.map((c, j) => `<div class="ak-flip r-${c.r} f-${c.f || 'osnovna'}" style="--i:${j}" data-j="${j}" role="button" tabindex="0" aria-label="Obrni karto ${j + 1}">
          ${backHTML({ size: 'm', cls: 'ak-back' })}${cardHTML(CARD[c.id], { size: 'm', finish: c.f, cls: 'ak-face' })}
          ${c.new === 'card' ? '<span class="ak-badge">NOVO</span>' : c.new === 'finish' ? '<span class="ak-badge fin">Nova različica</span>' : ''}</div>`).join('')}</div>
        <div class="mg-row" style="gap:8px;justify-content:center" data-act><button class="mg-btn mg-btn--cyan" data-all>Odpri vse</button></div>`;
      wireSkip();
      const els = [...ov.querySelectorAll('.ak-flip')];
      const opened = new Set();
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
            await sleep(950);
            el.classList.remove('is-tense');
          }
          el.classList.add('is-open');
          SND.play('flip');
          if (c.f === 'duh') SND.play('reveal-duh');
          else if (c.r === 'ultra') SND.play('reveal-ultra');
          else if (c.r === 'super' || c.f === 'ultimativna') SND.play('reveal-super');
          else if (c.r === 'redka') SND.play('reveal-redka');
          const kind = c.f === 'duh' ? 'duh' : c.r;
          if (RANK[c.r] >= 1 || c.f !== 'osnovna') sparks(el, kind, { redka: 8, super: 18, ultra: 30, duh: 40 }[kind] || 10);
          if (c.r === 'ultra' || c.f && c.f !== 'osnovna') { await sleep(reduced() ? 50 : 450); await moment(c); }
          if (opened.size === cards.length) finish();
        });
        return queue;
      };
      const finish = () => {
        const act = ov.querySelector('[data-act]');
        ov.querySelector('[data-hint]').textContent = 'Vse karte so v tvoji zbirki.';
        act.innerHTML = i < packs.length - 1
          ? '<button class="mg-btn mg-btn--pink" data-next>Naslednji paketek ▶</button><button class="mg-btn mg-btn--ghost" data-sum>Povzetek</button>'
          : '<button class="mg-btn mg-btn--pink" data-sum>Povzetek</button>';
        act.querySelector('[data-next]')?.addEventListener('click', () => { i++; SND.play('click'); showPack(); });
        act.querySelector('[data-sum]').addEventListener('click', () => { SND.play('click'); done(); });
      };
      ov.querySelector('.ak-fan').addEventListener('click', e => { const el = e.target.closest('.ak-flip'); if (el) flip(+el.dataset.j); });
      ov.querySelector('.ak-fan').addEventListener('keydown', e => { const el = e.target.closest('.ak-flip'); if (el && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); flip(+el.dataset.j); } });
      ov.querySelector('[data-all]').addEventListener('click', e => {
        e.currentTarget.disabled = true;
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
  const sur = surplus(col.coll, rarityOf);
  const v = await ui.modal({
    title: ctx.fromLog ? 'Zadnji paketek' : packs.length > 1 ? `Povzetek: ${packs.length} paketkov` : 'Povzetek paketka', wide: true,
    html: `<div class="ak-sum">
      <p class="mg-muted" style="margin:0 0 8px">${all.length} kart${ctx.fromLog ? '' : ` · <b>${nNew}</b> novih`} · redke ${cnt('redka')} · super ${cnt('super')} · ultra ${cnt('ultra')}${all.some(c => c.f && c.f !== 'osnovna') ? ` · različice ${all.filter(c => c.f && c.f !== 'osnovna').length}` : ''}</p>
      <div class="ak-grid">${list.map(g => `<div class="ak-cell">${g.n > 1 ? `<span class="ak-count">×${g.n}</span>` : ''}${cardHTML(CARD[g.id], { size: 'm', finish: g.f })}${g.isNew === 'card' ? '<span class="ak-tag">NOVO</span>' : g.isNew === 'finish' ? '<span class="ak-tag fin">Nova različica</span>' : ''}</div>`).join('')}</div>
      <p class="mg-small" style="margin:12px 0 0">${sur.items.length ? `V zbirki imaš <b>${sur.items.reduce((a, x) => a + x.qty, 0)}</b> odvečnih kart (nad 3 izvode osnovne različice) za <b>${sur.dust} ◇</b> prahu.` : 'Odvečnih kart (nad 3 izvode) nimaš.'}</p>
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
