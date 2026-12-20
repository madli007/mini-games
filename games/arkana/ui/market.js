/* =====================================================================
   ARKANA — tržnica in menjava (prompt 76): zavihki Tržnica · Moji oglasi · Menjava · Pošta · Zgodovina.
   Vse, kar premika karte ali iskre, je RPC (supabase/games/arkana.sql, razdelek MENJAVA IN TRŽNICA); klient prikazuje
   in vnaprej opozori (market/logic.js). Samo online: offline »Deluje samo s povezavo«.
   ===================================================================== */
import { ALL_CARDS, CARD, SETS } from '../cards/index.js';
import { cardHTML, esc } from './card.js';
import { RARITY_NAME, typeLine } from '../engine/describe.js';
import { ELEMENTS } from '../engine/vocab.js';
import { FINISHES, FINISH_NAME, ownedCounts, cardNo } from '../cards/packs.js';
import { col, applyState, errText } from '../collection.js';
import { walletHTML } from './packs.js';
import { tiltHTML, tiltAll } from './tilt.js';
import * as SND from '../sound.js';
import * as S from '../../../shared/storage.js';
import {
  MARKET, MSG_KEYS, priceBounds, feeOf, netOf, tradable, offerErrors, mergeItems, itemCount, qtyOf, deckImpact,
  priceStats, lowestPrice, sparkSVG, filterListings, mailItems,
} from '../market/logic.js';

/** Predpomnilnik tržnice (album: »Na tržnici od X ✦«). */
export const mk = { loaded: false, listings: [], sellers: {}, prices: [], at: 0 };
/** Moje stanje menjave (ponudbe, oglasi, zgodovina) in igralci po id-ju. */
export const ts = { loaded: false, offers: [], listings: [], history: [], trades: [], players: {}, counts: {} };

const FIN_ICON = { osnovna: '', ultimativna: '◈ ', duh: '✧ ' };
const finLabel = f => (f === 'osnovna' ? 'osnovna' : FIN_ICON[f] + FINISH_NAME[f].toLowerCase());
const fmt = n => (n | 0).toLocaleString('sl-SI');
const ago = t => {
  const s = (Date.now() - Date.parse(t)) / 1000;
  return s < 90 ? 'pravkar' : s < 3600 ? `pred ${Math.round(s / 60)} min` : s < 86400 ? `pred ${Math.round(s / 3600)} h` : `pred ${Math.round(s / 86400)} d`;
};
const left = t => {
  const s = (Date.parse(t) - Date.now()) / 1000;
  return s <= 0 ? 'poteklo' : s < 3600 ? `še ${Math.max(1, Math.round(s / 60))} min` : s < 86400 ? `še ${Math.round(s / 3600)} h` : `še ${Math.round(s / 86400)} d`;
};
const ERR = {
  rate_limit: 'Preveč dejanj na minuto — počakaj trenutek.',
  bad_price: 'Cena je izven dovoljenih meja.',
  too_many_listings: `Imaš že ${MARKET.listingsMax} odprtih oglasov.`,
  too_many_offers: `Imaš že ${MARKET.offersOpenMax} odprtih ponudb.`,
  not_tradable: 'Te karte ni mogoče menjati ali prodati (karte kampanje).',
  not_available: 'Oglas ni več na voljo — nekdo je bil hitrejši.',
  own_listing: 'Svojega oglasa ne moreš kupiti.',
  unknown_listing: 'Oglas ne obstaja.',
  unknown_offer: 'Ponudba ne obstaja.',
  not_open: 'Ponudba ni več odprta.',
  target_missing: 'Igralec teh kart (več) nima.',
  empty_offer: 'Ponudba mora vsebovati vsaj eno karto.',
  too_many_cards: `Največ ${MARKET.offerMaxCards} kart na stran.`,
  bad_iskre: `Isker na stran: 0–${MARKET.offerMaxIskre} ✦.`,
  bad_target: 'Izberi drugega igralca.',
  unknown_player: 'Igralec nima zbirke Arkane.',
  daily_limit: `Dosežena je dnevna meja nakupov (${MARKET.buysPerDay}).`,
  not_owned: 'Teh kart (več) nimaš — morda so zaklenjene v ponudbi ali oglasu.',
};
export const mkErr = e => ERR[e?.code] || errText(e);
const playersMap = list => Object.fromEntries((list || []).filter(Boolean).map(p => [p.id, p]));
const who = (ui, id) => { const p = ts.players[id] || mk.sellers[id]; return p ? ui.who(p, 'sm', { link: false }) : '<span class="mg-muted">igralec</span>'; };
const nameOf = id => (ts.players[id] || mk.sellers[id])?.nickname || 'igralec';

/** Naloži tržnico (oglasi, cene). */
export async function loadMarket(hub) {
  const r = await hub.arkana('market');
  mk.listings = r.listings || [];
  mk.sellers = playersMap(r.sellers);
  mk.prices = r.prices || [];
  mk.loaded = true;
  mk.at = Date.now();
  return mk;
}
/** Naloži moje stanje menjave. */
export async function loadTrade(hub) {
  const r = await hub.arkana('trade_state');
  Object.assign(ts, { loaded: true, offers: r.offers || [], listings: r.listings || [], history: r.history || [], trades: r.trades || [], counts: r.counts || {} });
  ts.players = { ...ts.players, ...playersMap(r.players) };
  return ts;
}
/** Število neprebranih v Pošti. */
export const unreadCount = me => mailItems(ts, me).length;

/* ------------------------------------------------------------ obvestila ob vstopu */
const SEEN_KEY = me => `arkana:mail-toast:${me}`;
/**
 * Ob vstopu v igro: toasti za novo pošto (vsak dogodek enkrat na napravo) in dogodki za dosežke/naloge.
 * ctx: { hub, ui, unlock, me } · vrne število neprebranih.
 */
export async function checkMail(ctx) {
  const { hub, ui, me } = ctx;
  try { await loadTrade(hub); } catch (e) { console.warn('[arkana] pošta', e.code || e.message); return 0; }
  const items = mailItems(ts, me);
  const shown = new Set(S.load(SEEN_KEY(me), []) || []);
  const fresh = items.filter(it => !shown.has(mailKey(it)));
  let n = 0;
  for (const it of fresh) {
    if (n++ < 3) setTimeout(() => ui.toast(mailText(it, ui, true), { icon: mailIcon(it), duration: 4200 }), 400 + n * 900);
    shown.add(mailKey(it));
  }
  if (fresh.length) S.save(SEEN_KEY(me), [...shown].slice(-300));
  // menjave in prodaje, ki jih je zaključil nekdo drug (dogodek za naloge enkrat)
  const done = fresh.filter(it => it.kind === 'offer-accepted' || it.kind === 'listing-sold').length;
  if (done) try { await hub.reportEvent('arkana:trade', done); } catch (e) { console.warn('[arkana] hub', e); }
  achievementsFromState(ctx);
  return items.length;
}
const mailKey = it => (it.o ? `o${it.o.id}:${it.o.status}` : `l${it.l.id}:${it.l.status}`);
const mailIcon = it => ({ offer: '📨', 'offer-accepted': '🤝', 'offer-declined': '✖', 'offer-expired': '⌛', 'offer-countered': '↩', 'listing-sold': '💰', 'listing-expired': '⌛' }[it.kind] || '✉');
function mailText(it, ui, plain = false) {
  const nm = id => { const p = ts.players[id]; return p ? (plain ? p.nickname : ui.who(p, 'sm', { link: false })) : 'igralec'; };
  const card = l => `${CARD[l.card]?.name || l.card}${l.finish !== 'osnovna' ? ' (' + finLabel(l.finish) + ')' : ''}`;
  switch (it.kind) {
    case 'offer': return `Nova ponudba od ${nm(it.o.from)}`;
    case 'offer-accepted': return `Ponudba sprejeta: ${nm(it.o.to)}`;
    case 'offer-declined': return `Ponudba zavrnjena: ${nm(it.o.to)}`;
    case 'offer-countered': return `Protiponudba od ${nm(it.o.to)}`;
    case 'offer-expired': return `Ponudba za ${nm(it.o.to)} je potekla — karte so vrnjene`;
    case 'listing-sold': return `Prodano: ${card(it.l)} za ${fmt(it.l.price)} ✦`;
    case 'listing-expired': return `Oglas je potekel: ${card(it.l)} — karta je vrnjena`;
    default: return 'Novo v Pošti';
  }
}
/** Dosežki iz števcev in zgodovine (strežnik je vir). */
// Zaporedno: hkratni vpisi v achievements (sprožilec kovancev zaklene profil) se lahko zaklenejo med sabo.
async function achievementsFromState({ unlock, me }) {
  const c = ts.counts || {};
  const gotDuh = ts.history.some(h => h.side === 'bought' && h.finish === 'duh')
    || ts.trades.some(t => (t.a === me ? t.b_gave : t.a_gave).some(x => x.finish === 'duh'));
  const seq = [];
  if ((c.trades | 0) >= 1) seq.push(() => unlock('prva-menjava'));
  if ((c.sold | 0) >= 1) seq.push(() => unlock('prva-prodaja'));
  if ((c.sold | 0) >= 10) seq.push(() => unlock('trgovec'));
  if (gotDuh) seq.push(() => unlock('zbiratelj-duhov'));
  for (const f of seq) { try { await f(); } catch { /* dosežek ni kritičen */ } }
}

/* ------------------------------------------------------------ prodaja (tudi iz albuma) */
/** Okno »Prodaj«: različica (če jih je več), cena v mejah, provizija, najnižja ponudba in povprečje 7 dni. */
export async function sellDialog(ctx, id) {
  const { hub, ui } = ctx;
  const d = CARD[id];
  if (!tradable(d)) { ui.toast(ERR.not_tradable, { icon: '⚠' }); return null; }
  if (!mk.loaded) try { await loadMarket(hub); } catch { /* cene niso nujne */ }
  const fins = FINISHES.filter(f => qtyOf(col.coll, id, f) > 0);
  if (!fins.length) { ui.toast('Te karte nimaš.', { icon: '⚠' }); return null; }
  let fin = fins[0];
  const sug = f => { const s = priceStats(mk.prices, id, f); const low = lowestPrice(mk.listings, id, f); const [a, b] = priceBounds(d.rarity, f); return Math.min(b, Math.max(a, s.avg7 || low || Math.round(a * 3))); };
  const v = await ui.modal({
    title: `Prodaj: ${d.name}`,
    html: `<div class="ak-sell">
      <div class="ak-sell__card">${cardHTML(d, { size: 'm', finish: fin })}</div>
      <div class="mg-stack" style="gap:8px">
        ${fins.length > 1 ? `<div class="mg-row" style="gap:6px;flex-wrap:wrap">${fins.map(f => `<button class="mg-btn mg-btn--small mg-btn--ghost" data-fin="${f}" aria-pressed="${f === fin}">${esc(finLabel(f))} ×${qtyOf(col.coll, id, f)}</button>`).join('')}</div>` : `<p class="mg-small mg-muted" style="margin:0">Različica: ${esc(finLabel(fin))} · imaš ×${qtyOf(col.coll, id, fin)}</p>`}
        <label class="mg-small">Cena (✦)<input class="mg-input" data-price type="number" inputmode="numeric" min="1" step="1"></label>
        <p class="mg-small mg-muted" data-info style="margin:0"></p>
        <p class="mg-small" data-net style="margin:0"></p>
      </div></div>`,
    actions: [{ label: 'Prekliči', value: null }, { label: 'Objavi oglas', value: 'ok', kind: 'primary', close: false }],
    onOpen: (box, close) => {
      const inp = box.querySelector('[data-price]');
      const upd = () => {
        const [a, b] = priceBounds(d.rarity, fin);
        const s = priceStats(mk.prices, id, fin), low = lowestPrice(mk.listings, id, fin);
        inp.min = a; inp.max = b;
        box.querySelector('[data-info]').innerHTML = `Meje: ${fmt(a)}–${fmt(b)} ✦ (${RARITY_NAME[d.rarity]}${fin !== 'osnovna' ? ', ' + esc(finLabel(fin)) : ''}) · najnižja ponudba: ${low != null ? fmt(low) + ' ✦' : '—'} · povprečje 7 dni: ${s.avg7 != null ? fmt(s.avg7) + ' ✦' : '—'}`;
        const p = Math.round(+inp.value);
        const ok = p >= a && p <= b;
        box.querySelector('[data-net]').innerHTML = ok ? `Dobiš <b>${fmt(netOf(p))} ✦</b> (provizija ${MARKET.fee} % = ${fmt(feeOf(p))} ✦ izgine). Oglas velja ${MARKET.listingDays} dni.` : '<span style="color:var(--mg-red)">Cena je izven meja.</span>';
        box.querySelector('.ak-sell__card').innerHTML = cardHTML(d, { size: 'm', finish: fin });
      };
      inp.value = sug(fin);
      upd();
      inp.addEventListener('input', upd);
      box.addEventListener('click', e => {
        const b = e.target.closest('[data-fin]');
        if (b) { fin = b.dataset.fin; box.querySelectorAll('[data-fin]').forEach(x => x.setAttribute('aria-pressed', x.dataset.fin === fin)); inp.value = sug(fin); upd(); }
      });
      const ok = [...box.querySelectorAll('.mg-modal__actions button')].pop();
      ok.addEventListener('click', () => {
        const p = Math.round(+inp.value);
        const [a, b] = priceBounds(d.rarity, fin);
        if (!(p >= a && p <= b)) { SND.play('error'); return; }
        close({ fin, price: p });
      });
    },
  });
  if (!v || v === 'ok') return null;
  const decks = deckImpact(ctx.loadDecks?.() || [], col.coll, [{ card: id, finish: v.fin, qty: 1 }]);
  if (decks.length && !(await ui.confirm(`Karta je v decku »${decks.map(x => x.deck.name).join('«, »')}« — deck bo neveljaven, dokler je oglas odprt ali če se karta proda. Nadaljujem?`, { yes: 'Objavi', danger: true }))) return null;
  try {
    const r = await hub.arkana('market_list', { p_card: id, p_finish: v.fin, p_price: v.price });
    applyState(r);
    if (r.listing) { mk.listings.push(r.listing); ts.listings.unshift(r.listing); }
    SND.play('place');
    ui.toast(`Oglas objavljen: ${d.name} za ${fmt(v.price)} ✦`, { icon: '🏷' });
    ctx.onChanged?.();
    return r;
  } catch (e) { SND.play('error'); ui.toast(mkErr(e), { icon: '⚠' }); return null; }
}

/* ------------------------------------------------------------ glavni zaslon */
/**
 * ctx: { hub, ui, root, onBack, loadDecks, unlock, onChanged, tab?, me }
 */
export function marketScreen(ctx) {
  const { hub, ui, root } = ctx;
  const me = ctx.me || hub.userId;
  let tab = ctx.tab || 'market';
  const f = { q: '', set: '', rar: '', fin: '', el: '', type: '', missing: false, sort: 'price' };
  let busy = false;

  async function refresh(which = 'both') {
    try {
      await Promise.all([which !== 'trade' ? loadMarket(hub) : null, which !== 'market' ? loadTrade(hub) : null]);
    } catch (e) { ui.toast(mkErr(e), { icon: '⚠' }); }
  }

  function shell(body) {
    const unread = unreadCount(me);
    const TABS = [['market', '🏪 Tržnica'], ['mine', '🏷 Moji oglasi'], ['trade', '🤝 Menjava'], ['mail', `✉ Pošta${unread ? ` <span class="ak-mbadge">${unread}</span>` : ''}`], ['hist', '📜 Zgodovina']];
    root.innerHTML = `<section class="ak-screen mg-container ak-market">
      <div class="mg-row" style="justify-content:space-between;flex-wrap:wrap;gap:8px"><div class="mg-row"><button class="mg-btn mg-btn--ghost mg-btn--small" data-back>← Meni</button><h2 class="ak-h2" style="margin:0">Tržnica</h2></div>${walletHTML()}</div>
      <div class="mg-tabs ak-mtabs" role="tablist">${TABS.map(([k, t]) => `<button class="mg-tab" role="tab" data-tab="${k}" aria-selected="${tab === k}">${t}</button>`).join('')}</div>
      <div data-body>${body}</div>
    </section>`;
    root.querySelector('[data-back]').onclick = () => { SND.play('click'); ctx.onBack(); };
    root.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { SND.play('page'); tab = b.dataset.tab; render(); });
  }

  async function render() {
    if (tab === 'market') return renderMarket();
    if (tab === 'mine') return renderMine();
    if (tab === 'trade') return renderTrade();
    if (tab === 'mail') return renderMail();
    if (tab === 'hist') return renderHist();
  }

  /* ---------------- tržnica */
  function renderMarket() {
    shell(`<div class="ak-db__filters ak-mfilters">
        <input class="mg-input" data-f="q" placeholder="Išči ime …" aria-label="Iskanje" value="${esc(f.q)}">
        <select class="mg-select" data-f="set" aria-label="Komplet"><option value="">Vsi kompleti</option>${MARKET.sets.map(k => `<option value="${k}">${esc(SETS[k].name)}</option>`).join('')}</select>
        <select class="mg-select" data-f="rar" aria-label="Redkost"><option value="">Vse redkosti</option>${Object.entries(RARITY_NAME).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select>
        <select class="mg-select" data-f="fin" aria-label="Različica"><option value="">Vse različice</option>${FINISHES.map(x => `<option value="${x}">${FINISH_NAME[x]}</option>`).join('')}</select>
        <select class="mg-select" data-f="el" aria-label="Element"><option value="">Vsi elementi</option>${ELEMENTS.map(e => `<option>${e}</option>`).join('')}</select>
        <select class="mg-select" data-f="type" aria-label="Vrsta"><option value="">Vse vrste</option><option value="bitje">Bitja</option><option value="urok">Uroki</option><option value="zanka">Zanke</option></select>
        <select class="mg-select" data-f="sort" aria-label="Razvrsti"><option value="price">Najcenejše</option><option value="-price">Najdražje</option><option value="new">Najnovejše</option><option value="old">Kmalu poteče</option></select>
        <label class="mg-row mg-small" style="gap:6px"><input type="checkbox" data-f="missing" ${f.missing ? 'checked' : ''}> Samo karte, ki mi manjkajo</label>
      </div>
      <div class="ak-mlist" data-list><p class="mg-muted"><span class="mg-spin"></span> Nalagam oglase …</p></div>`);
    for (const k of ['set', 'rar', 'fin', 'el', 'type', 'sort']) root.querySelector(`[data-f="${k}"]`).value = f[k];
    root.querySelectorAll('[data-f]').forEach(el => el.addEventListener('input', () => { f[el.dataset.f] = el.type === 'checkbox' ? el.checked : el.value; list(); }));
    root.querySelector('[data-list]').addEventListener('click', onListClick);
    if (!mk.loaded || Date.now() - mk.at > 20000) refresh('market').then(list); else list();
  }
  function list() {
    const box = root.querySelector('[data-list]');
    if (!box) return;
    const rows = filterListings(mk.listings, f, { card: id => CARD[id], owned: ownedCounts(col.coll) });
    box.innerHTML = rows.length ? rows.map(l => listingHTML(l)).join('')
      : `<p class="mg-muted">${mk.listings.length ? 'Noben oglas ne ustreza filtrom.' : 'Na tržnici še ni oglasov. Objavi prvega: »Moji oglasi« → »Nov oglas« ali »Prodaj« v albumu.'}</p>`;
  }
  function listingHTML(l, { mine = false } = {}) {
    const d = CARD[l.card];
    if (!d) return '';
    const s = priceStats(mk.prices, l.card, l.finish);
    const low = lowestPrice(mk.listings, l.card, l.finish);
    const own = l.seller === me;
    const have = ownedCounts(col.coll)[l.card] || 0;
    const status = l.status && l.status !== 'open' ? `<span class="mg-badge ${l.status === 'sold' ? 'mg-badge--green' : ''}">${{ sold: 'Prodano', cancelled: 'Umaknjeno', expired: 'Poteklo' }[l.status]}</span>` : '';
    return `<div class="ak-mrow mg-card" data-lid="${l.id}">
      <div class="ak-mrow__card" data-card="${l.card}" data-fin="${l.finish}">${cardHTML(d, { size: 's', finish: l.finish })}</div>
      <div class="ak-mrow__info">
        <b>${esc(d.name)}</b>${l.finish !== 'osnovna' ? ` <span class="mg-badge mg-badge--${l.finish === 'duh' ? 'cyan' : 'yellow'}">${esc(finLabel(l.finish))}</span>` : ''} ${have ? `<span class="mg-small mg-muted">imaš ×${have}</span>` : '<span class="mg-badge mg-badge--pink">manjka</span>'}
        <div class="mg-small mg-muted">${cardNo(l.card)} · ${RARITY_NAME[d.rarity]} · ${esc(typeLine(d))}</div>
        <div class="mg-small">${mine ? '' : `${who(ui, l.seller)} · `}${l.status === 'open' || !l.status ? left(l.expires_at) : ago(l.closed_at || l.created_at)} ${status}</div>
        <div class="ak-mrow__stats mg-small mg-muted"><span>najnižja ${low != null ? fmt(low) + ' ✦' : '—'}</span><span>Ø 7 dni ${s.avg7 != null ? fmt(s.avg7) + ' ✦' : '—'}</span><span>${s.n30} prodaj (30 d)</span>${sparkSVG(s.series)}</div>
      </div>
      <div class="ak-mrow__buy"><b class="ak-price">${fmt(l.price)} ✦</b>
        ${l.status && l.status !== 'open' ? '' : own ? `<button class="mg-btn mg-btn--small mg-btn--danger" data-cancel="${l.id}">Umakni</button>` : `<button class="mg-btn mg-btn--small mg-btn--green" data-buy="${l.id}" ${(col.st.iskre | 0) < l.price ? 'disabled title="Premalo isker"' : ''}>Kupi</button>`}
      </div></div>`;
  }
  async function onListClick(e) {
    const b = e.target.closest('[data-buy],[data-cancel]');
    if (b) { if (b.dataset.buy) buy(+b.dataset.buy); else cancelListing(+b.dataset.cancel); return; }
    const c = e.target.closest('[data-card]');
    if (c) preview(c.dataset.card, c.dataset.fin);
  }
  async function preview(id, fin) {
    const d = CARD[id];
    const s = priceStats(mk.prices, id, fin);
    const cheap = mk.listings.filter(l => l.card === id && l.finish === fin && l.seller !== me && (!l.status || l.status === 'open')).sort((a, b) => a.price - b.price)[0];
    const v = await ui.modal({ title: '', wide: true, html: `<div class="ak-preview">${tiltHTML(cardHTML(d, { size: 'l', finish: fin }))}<div class="ak-preview__side">
      <p class="mg-small mg-muted" style="margin:0">${cardNo(id)} · ${RARITY_NAME[d.rarity]} · ${esc(finLabel(fin))}</p>
      <p>Najnižja ponudba: <b>${lowestPrice(mk.listings, id, fin) != null ? fmt(lowestPrice(mk.listings, id, fin)) + ' ✦' : '—'}</b><br>Povprečje 7 dni: <b>${s.avg7 != null ? fmt(s.avg7) + ' ✦' : '—'}</b> (${s.n7} prodaj)</p>
      <div class="ak-spark-big">${sparkSVG(s.series, { w: 260, h: 70 })}<small class="mg-muted">Povprečna cena po dnevih, zadnjih 30 dni</small></div>
      <p class="mg-small mg-muted">Imaš ×${ownedCounts(col.coll)[id] || 0}.</p></div></div>`, actions: [{ label: 'Zapri', value: null }, ...(cheap && (col.st.iskre | 0) >= cheap.price ? [{ label: `Kupi za ${fmt(cheap.price)} ✦`, value: 'buy', kind: 'green' }] : [])], onOpen: box => tiltAll(box) });
    if (v === 'buy') buy(cheap.id);
  }
  async function buy(id) {
    if (busy) return;
    const l = mk.listings.find(x => x.id === id);
    if (!l) return;
    const d = CARD[l.card];
    if (!(await ui.confirm(`Kupim ${d.name}${l.finish !== 'osnovna' ? ' (' + finLabel(l.finish) + ')' : ''} za ${fmt(l.price)} ✦? Imaš ${fmt(col.st.iskre)} ✦.`, { title: 'Nakup', yes: `Kupi za ${fmt(l.price)} ✦` }))) return;
    busy = true;
    try {
      const r = await hub.arkana('market_buy', { p_listing: id });
      applyState(r);
      mk.listings = mk.listings.filter(x => x.id !== id);
      SND.play('craft');
      ui.toast(`Kupljeno: ${d.name}`, { icon: '🛒' });
      const unlock = ctx.unlock || (() => {});
      if (l.finish === 'duh') unlock('zbiratelj-duhov');
      ctx.onChanged?.();
      refresh('both').then(() => tab === 'market' && list());
    } catch (e) {
      SND.play('error'); ui.toast(mkErr(e), { icon: '⚠' });
      if (e.code === 'not_available') { mk.listings = mk.listings.filter(x => x.id !== id); }
    } finally { busy = false; render(); }
  }
  async function cancelListing(id) {
    if (busy) return;
    busy = true;
    try {
      const r = await hub.arkana('market_cancel', { p_listing: id });
      applyState(r);
      mk.listings = mk.listings.filter(x => x.id !== id);
      ts.listings = ts.listings.map(x => (x.id === id ? r.listing : x));
      SND.play('page');
      ui.toast('Oglas umaknjen, karta je spet v zbirki.', { icon: '🏷' });
      ctx.onChanged?.();
    } catch (e) { SND.play('error'); ui.toast(mkErr(e), { icon: '⚠' }); } finally { busy = false; render(); }
  }

  /* ---------------- moji oglasi */
  function renderMine() {
    const open = ts.listings.filter(l => l.status === 'open');
    const closed = ts.listings.filter(l => l.status !== 'open');
    shell(`<div class="mg-row" style="justify-content:space-between;flex-wrap:wrap;gap:8px"><p class="mg-small mg-muted" style="margin:0">${open.length}/${MARKET.listingsMax} odprtih · oglas velja ${MARKET.listingDays} dni · provizija ${MARKET.fee} %</p><button class="mg-btn mg-btn--primary mg-btn--small" data-new>+ Nov oglas</button></div>
      <div class="ak-mlist" data-list>${open.length ? open.map(l => listingHTML(l, { mine: true })).join('') : '<p class="mg-muted">Nimaš odprtih oglasov.</p>'}
      ${closed.length ? `<h3 class="ak-h3">Zaključeni (30 dni)</h3>${closed.slice(0, 30).map(l => listingHTML(l, { mine: true })).join('')}` : ''}</div>`);
    root.querySelector('[data-list]').addEventListener('click', onListClick);
    root.querySelector('[data-new]').onclick = async () => {
      const id = await pickOwnCard();
      if (id && await sellDialog({ ...ctx, onChanged: ctx.onChanged }, id)) { await refresh('both'); render(); }
    };
    if (!ts.loaded) refresh('trade').then(render);
  }
  async function pickOwnCard() {
    const counts = ownedCounts(col.coll);
    const cards = ALL_CARDS.filter(d => tradable(d) && counts[d.id]);
    return ui.modal({
      title: 'Kaj prodaš?', wide: true,
      html: `<input class="mg-input" data-q placeholder="Išči ime …" style="margin-bottom:8px"><div class="ak-grid ak-pickgrid" data-g>${cards.map(d => `<div class="ak-cell" data-id="${d.id}" data-name="${esc(d.name.toLowerCase())}">${cardHTML(d, { size: 's', finish: bestFin(d.id) })}<span class="ak-own">×${counts[d.id]}</span></div>`).join('')}</div>`,
      actions: [{ label: 'Prekliči', value: null }],
      onOpen: (box, close) => {
        box.querySelector('[data-q]').addEventListener('input', e => { const q = e.target.value.toLowerCase(); box.querySelectorAll('[data-name]').forEach(c => { c.hidden = !c.dataset.name.includes(q); }); });
        box.querySelector('[data-g]').addEventListener('click', e => { const c = e.target.closest('[data-id]'); if (c) close(c.dataset.id); });
      },
    });
  }
  const bestFin = id => (qtyOf(col.coll, id, 'duh') ? 'duh' : qtyOf(col.coll, id, 'ultimativna') ? 'ultimativna' : 'osnovna');

  /* ---------------- menjava */
  function renderTrade() {
    const inc = ts.offers.filter(o => o.status === 'open' && o.to === me);
    const out = ts.offers.filter(o => o.status === 'open' && o.from === me);
    shell(`<div class="mg-row" style="justify-content:space-between;flex-wrap:wrap;gap:8px"><p class="mg-small mg-muted" style="margin:0">Ponudba velja ${MARKET.offerDays} dni. Tvoje ponujene karte in iskre so zaklenjene, dokler ponudba ni zaključena.</p><button class="mg-btn mg-btn--primary mg-btn--small" data-new>+ Nova ponudba</button></div>
      <h3 class="ak-h3">Prejete (${inc.length})</h3><div class="mg-stack" data-ol>${inc.length ? inc.map(offerHTML).join('') : '<p class="mg-muted">Ni odprtih ponudb zate.</p>'}</div>
      <h3 class="ak-h3">Poslane (${out.length})</h3><div class="mg-stack" data-ol>${out.length ? out.map(offerHTML).join('') : '<p class="mg-muted">Ni odprtih poslanih ponudb.</p>'}</div>`);
    root.querySelectorAll('[data-ol]').forEach(x => x.addEventListener('click', onOfferClick));
    root.querySelector('[data-new]').onclick = () => newOffer();
    if (!ts.loaded) refresh('trade').then(render);
  }
  const itemsHTML = (items, iskre) => `<div class="ak-oitems">${(items || []).map(it => CARD[it.card] ? `<div class="ak-oitem" title="${esc(CARD[it.card].name)} · ${esc(finLabel(it.finish))}">${cardHTML(CARD[it.card], { size: 's', finish: it.finish })}${it.qty > 1 ? `<span class="ak-own">×${it.qty}</span>` : ''}</div>` : '').join('')}${iskre ? `<div class="ak-oiskre">✦ ${fmt(iskre)}</div>` : ''}${!(items || []).length && !iskre ? '<span class="mg-muted mg-small">nič</span>' : ''}</div>`;
  function offerHTML(o) {
    const mineOut = o.from === me;
    const other = mineOut ? o.to : o.from;
    const st = { open: left(o.expires_at), accepted: 'Sprejeta', declined: 'Zavrnjena', cancelled: 'Preklicana', expired: 'Potekla', countered: 'Protiponudba' }[o.status];
    return `<div class="mg-card ak-offer ${o.seen ? '' : 'ak-unseen'}" data-oid="${o.id}">
      <div class="mg-row" style="justify-content:space-between;flex-wrap:wrap;gap:6px"><span>${mineOut ? 'Za' : 'Od'} ${who(ui, other)}</span><span class="mg-small mg-muted">${ago(o.created_at)} · ${st}</span></div>
      ${o.msg && MARKET.messages[o.msg] ? `<p class="ak-omsg">„${esc(MARKET.messages[o.msg])}“</p>` : ''}
      <div class="ak-oside"><small>${mineOut ? 'Daš' : 'Dobiš'}</small>${itemsHTML(o.give, o.give_iskre)}</div>
      <div class="ak-oside"><small>${mineOut ? 'Dobiš' : 'Daš'}</small>${itemsHTML(o.want, o.want_iskre)}</div>
      ${o.status === 'open' ? `<div class="mg-row" style="gap:6px;flex-wrap:wrap;justify-content:flex-end">${mineOut ? `<button class="mg-btn mg-btn--small mg-btn--danger" data-act="cancel">Prekliči</button>`
        : `<button class="mg-btn mg-btn--small mg-btn--ghost" data-act="decline">Zavrni</button><button class="mg-btn mg-btn--small mg-btn--cyan" data-act="counter">Protiponudba</button><button class="mg-btn mg-btn--small mg-btn--green" data-act="accept">Sprejmi</button>`}</div>` : ''}
    </div>`;
  }
  async function onOfferClick(e) {
    const b = e.target.closest('[data-act]');
    if (!b || busy) return;
    const o = ts.offers.find(x => x.id === +b.closest('[data-oid]').dataset.oid);
    if (!o) return;
    const act = b.dataset.act;
    if (act === 'counter') { newOffer({ to: o.from, parent: o, give: o.want, want: o.give, giveIskre: o.want_iskre, wantIskre: o.give_iskre }); return; }
    if (act === 'accept') {
      const lost = deckImpact(ctx.loadDecks?.() || [], col.coll, o.want);
      const warn = lost.length ? ` Pozor: neveljavni postanejo decki ${lost.map(x => `»${x.deck.name}« (manjka ${x.missing.map(m => CARD[m.id]?.name).join(', ')})`).join('; ')}.` : '';
      if (!(await ui.confirm(`Sprejmem menjavo?${warn}`, { title: 'Sprejmi ponudbo', yes: 'Sprejmi', danger: !!lost.length }))) return;
    }
    if (act === 'decline' && !(await ui.confirm('Zavrnem ponudbo? Karte se vrnejo pošiljatelju.', { yes: 'Zavrni', danger: true }))) return;
    if (act === 'cancel' && !(await ui.confirm('Prekličem ponudbo? Karte in iskre se vrnejo v tvojo zbirko.', { yes: 'Prekliči ponudbo', danger: true }))) return;
    busy = true;
    try {
      const r = await hub.arkana('trade_' + act, { p_offer: o.id });
      applyState(r);
      if (act === 'accept') {
        SND.play('win');
        ui.toast('Menjava sprejeta!', { icon: '🤝' });
        const duh = (o.give || []).some(x => x.finish === 'duh');
        const unlock = ctx.unlock || (() => {});
        Promise.resolve(unlock('prva-menjava')).then(() => duh && unlock('zbiratelj-duhov')).catch(() => {});   // zaporedno (glej achievementsFromState)
        try { await hub.reportEvent('arkana:trade', 1); } catch (er) { console.warn('[arkana] hub', er); }
      } else { SND.play('page'); ui.toast(act === 'cancel' ? 'Ponudba preklicana.' : 'Ponudba zavrnjena.', { icon: '✖' }); }
      ctx.onChanged?.();
      await refresh('trade');
    } catch (err) { SND.play('error'); ui.toast(mkErr(err), { icon: '⚠' }); await refresh('trade'); } finally { busy = false; render(); }
  }

  /** Izbira igralca in sestavljanje ponudbe. pre: { to, parent, give, want, giveIskre, wantIskre } */
  async function newOffer(pre = {}) {
    let to = pre.to;
    if (!to) {
      let list = [];
      try { list = await hub.arkana('traders'); } catch (e) { ui.toast(mkErr(e), { icon: '⚠' }); return; }
      to = await ui.modal({
        title: 'Komu pošlješ ponudbo?',
        html: list.length ? `<div class="mg-stack" style="gap:6px">${list.map(p => `<button class="mg-btn mg-btn--ghost" data-pid="${esc(p.id)}" style="justify-content:space-between">${ui.who(p, 'sm', { link: false })}<small class="mg-muted">${p.cards} kart</small></button>`).join('')}</div>` : '<p class="mg-muted">Drugi igralci še nimajo zbirke Arkane.</p>',
        actions: [{ label: 'Prekliči', value: null }],
        onOpen: (box, close) => box.addEventListener('click', e => { const b = e.target.closest('[data-pid]'); if (b) close(b.dataset.pid); }),
      });
      if (!to) return;
      ts.players = { ...ts.players, ...playersMap(list) };
    }
    let theirs;
    try {
      const r = await hub.arkana('album', { p_user: to });
      theirs = (r.collection || []).map(([card, finish, qty]) => ({ card, finish, qty }));
      ts.players[to] = r.player;
    } catch (e) { ui.toast(mkErr(e), { icon: '⚠' }); return; }
    composer({ to, theirs, parent: pre.parent || null, give: mergeItems(pre.give), want: mergeItems(pre.want), giveIskre: pre.giveIskre | 0, wantIskre: pre.wantIskre | 0, msg: pre.parent ? 'zadnja' : 'pozdrav' });
  }

  function composer(o) {
    let side = 'want';
    let q = '';
    const mine = col.coll;
    const avail = s => (s === 'give' ? mine : o.theirs).filter(r => tradable(CARD[r.card]));
    const inOffer = (s, card, fin) => (o[s].find(x => x.card === card && x.finish === fin)?.qty | 0);
    const add = (s, card, fin, d) => {
      const have = qtyOf(s === 'give' ? mine : o.theirs, card, fin);
      const cur = inOffer(s, card, fin);
      const n = Math.max(0, Math.min(have, cur + d));
      if (d > 0 && itemCount(o[s]) >= MARKET.offerMaxCards) { ui.toast(ERR.too_many_cards, { icon: '⚠' }); return; }
      o[s] = mergeItems([...o[s].filter(x => !(x.card === card && x.finish === fin)), { card, finish: fin, qty: n }]);
      SND.play('select');
      draw();
    };
    // Napake in gumb Pošlji: osveži se ob vsakem vnosu isker brez ponovnega izrisa (sicer blur → izris pojé klik na gumb).
    const statusHTML = () => {
      const errs = offerErrors({ give: o.give, want: o.want, giveIskre: o.giveIskre, wantIskre: o.wantIskre, msg: o.msg }, { mine, theirs: o.theirs, iskre: (col.st.iskre | 0), card: id => CARD[id] });
      return `${errs.length ? `<div class="ak-warn">${errs.map(c => esc(ERR[c] || errText({ code: c }))).join(' · ')}</div>` : ''}
        <button class="mg-btn mg-btn--pink mg-btn--block" data-send ${errs.length ? 'disabled' : ''}>📨 Pošlji ${o.parent ? 'protiponudbo' : 'ponudbo'}</button>`;
    };
    const status = () => { const st = root.querySelector('[data-st]'); if (!st) return; st.innerHTML = statusHTML(); st.querySelector('[data-send]').onclick = send; };
    const draw = () => {
      const lost = deckImpact(ctx.loadDecks?.() || [], mine, o.give);
      const rows = avail(side).filter(r => !q || CARD[r.card].name.toLowerCase().includes(q))
        .sort((a, b) => (CARD[a.card].set === CARD[b.card].set ? 0 : 1) || cardNo(a.card).localeCompare(cardNo(b.card)));
      const myCounts = ownedCounts(mine);
      shell(`<div class="ak-compose">
        <div class="mg-row" style="justify-content:space-between;flex-wrap:wrap;gap:8px"><span>${o.parent ? 'Protiponudba za' : 'Ponudba za'} ${who(ui, o.to)}</span><button class="mg-btn mg-btn--ghost mg-btn--small" data-x>✕ Opusti</button></div>
        <div class="ak-cmp-sides">
          <div class="mg-card ak-cmp-side ${side === 'give' ? 'ak-on' : ''}" data-side="give"><b>Dam</b> <small class="mg-muted">${itemCount(o.give)}/${MARKET.offerMaxCards}</small>${itemsHTML(o.give, 0)}
            <label class="mg-small">+ iskre ✦ <input class="mg-input ak-iskre-in" data-isk="giveIskre" type="number" inputmode="numeric" min="0" max="${MARKET.offerMaxIskre}" value="${o.giveIskre}"></label></div>
          <div class="mg-card ak-cmp-side ${side === 'want' ? 'ak-on' : ''}" data-side="want"><b>Želim</b> <small class="mg-muted">${itemCount(o.want)}/${MARKET.offerMaxCards}</small>${itemsHTML(o.want, 0)}
            <label class="mg-small">+ iskre ✦ <input class="mg-input ak-iskre-in" data-isk="wantIskre" type="number" inputmode="numeric" min="0" max="${MARKET.offerMaxIskre}" value="${o.wantIskre}"></label></div>
        </div>
        <label class="mg-small">Sporočilo <select class="mg-select" data-msg>${MSG_KEYS.map(k => `<option value="${k}" ${o.msg === k ? 'selected' : ''}>${esc(MARKET.messages[k])}</option>`).join('')}</select></label>
        ${lost.length ? `<div class="ak-warn">⚠ Menjava vzame karte iz decka: ${lost.map(x => `<b>${esc(x.deck.name)}</b> (manjka ${x.missing.map(m => esc(CARD[m.id]?.name || m.id)).join(', ')})`).join('; ')} — deck postane neveljaven.</div>` : ''}
        <div class="ak-cmp-st" data-st>${statusHTML()}</div>
        <div class="mg-tabs" style="margin:4px 0"><button class="mg-tab" data-pick="give" aria-selected="${side === 'give'}">Moja zbirka</button><button class="mg-tab" data-pick="want" aria-selected="${side === 'want'}">Zbirka: ${esc(nameOf(o.to))}</button></div>
        <input class="mg-input" data-q placeholder="Išči ime …" value="${esc(q)}">
        <div class="ak-grid ak-pickgrid" data-g>${rows.map(r => {
          const n = inOffer(side, r.card, r.finish);
          return `<div class="ak-cell ${n ? 'ak-picked' : ''}" data-card="${r.card}" data-fin="${r.finish}">${cardHTML(CARD[r.card], { size: 's', finish: r.finish })}<span class="ak-own">${n ? n + '/' : '×'}${r.qty}</span>${side === 'want' && !myCounts[r.card] ? '<span class="ak-reward-hint">manjka mi</span>' : ''}${n ? '<button class="ak-minus" data-minus aria-label="Odstrani">−</button>' : ''}</div>`;
        }).join('') || '<p class="mg-muted">Ni kart za menjavo.</p>'}</div>
      </div>`);
      const R = root;
      R.querySelector('[data-x]').onclick = () => { tab = 'trade'; render(); };
      R.querySelectorAll('[data-pick]').forEach(b => b.onclick = () => { side = b.dataset.pick; draw(); });
      R.querySelectorAll('[data-side]').forEach(b => b.addEventListener('click', e => { if (e.target.closest('input')) return; const it = e.target.closest('.ak-oitem'); if (it) { /* tap na karto v ponudbi: odstrani en izvod */ const idx = [...it.parentNode.querySelectorAll('.ak-oitem')].indexOf(it); const x = o[b.dataset.side][idx]; if (x) add(b.dataset.side, x.card, x.finish, -1); return; } side = b.dataset.side; draw(); }));
      R.querySelectorAll('[data-isk]').forEach(inp => inp.addEventListener('input', () => { o[inp.dataset.isk] = Math.max(0, Math.round(+inp.value || 0)); status(); }));
      R.querySelector('[data-msg]').onchange = e => { o.msg = e.target.value; };
      const qi = R.querySelector('[data-q]');
      qi.addEventListener('input', () => { q = qi.value.toLowerCase(); const pos = qi.selectionStart; draw(); const n = root.querySelector('[data-q]'); n.focus(); n.setSelectionRange(pos, pos); });
      R.querySelector('[data-g]').addEventListener('click', e => {
        const c = e.target.closest('[data-card]');
        if (!c) return;
        add(side, c.dataset.card, c.dataset.fin, e.target.closest('[data-minus]') ? -1 : 1);
      });
      R.querySelector('[data-send]').onclick = send;
    };
    async function send() {
      if (busy) return;
      const lost = deckImpact(ctx.loadDecks?.() || [], mine, o.give);
      if (lost.length && !(await ui.confirm(`Ponujene karte se zaklenejo in deck${lost.length > 1 ? 'i' : ''} ${lost.map(x => '»' + x.deck.name + '«').join(', ')} ne bo${lost.length > 1 ? 'do' : ''} veljaven. Pošljem?`, { yes: 'Pošlji', danger: true }))) return;
      busy = true;
      try {
        const r = await hub.arkana('trade_offer', { p_to: o.to, p_give: o.give, p_give_iskre: o.giveIskre, p_want: o.want, p_want_iskre: o.wantIskre, p_msg: o.msg, p_parent: o.parent ? o.parent.id : null });
        applyState(r);
        SND.play('set');
        ui.toast(o.parent ? 'Protiponudba poslana.' : 'Ponudba poslana.', { icon: '📨' });
        ctx.onChanged?.();
        await refresh('trade');
        tab = 'trade';
      } catch (e) { SND.play('error'); ui.toast(mkErr(e), { icon: '⚠' }); } finally { busy = false; tab === 'trade' ? render() : draw(); }
    }
    draw();
  }

  /* ---------------- pošta */
  async function renderMail() {
    if (!ts.loaded) await refresh('trade');
    const closed = ts.offers.filter(o => o.status !== 'open' || o.to === me);
    const items = [
      ...closed.map(o => ({ t: o.closed_at || o.created_at, html: mailOfferHTML(o), seen: o.seen })),
      ...ts.listings.filter(l => l.status === 'sold' || l.status === 'expired').map(l => ({ t: l.closed_at, html: mailListingHTML(l), seen: l.seen })),
    ].sort((a, b) => Date.parse(b.t) - Date.parse(a.t));
    shell(`<p class="mg-small mg-muted" style="margin:0 0 6px">Zaprte in prejete ponudbe, prodani in potečeni oglasi (30 dni).</p>
      <div class="mg-stack ak-mail">${items.length ? items.map(x => `<div class="mg-card ak-mailrow ${x.seen ? '' : 'ak-unseen'}">${x.html}</div>`).join('') : '<p class="mg-muted">Pošta je prazna.</p>'}</div>`);
    root.querySelectorAll('[data-goto-trade]').forEach(b => b.onclick = () => { tab = 'trade'; render(); });
    if (unreadCount(me)) {
      try { await hub.arkana('mail_seen'); } catch (e) { console.warn('[arkana] pošta', e); }
      for (const o of ts.offers) o.seen = true;
      for (const l of ts.listings) l.seen = true;
      ctx.onChanged?.();
      setTimeout(() => { const b = root.querySelector('[data-tab="mail"] .ak-mbadge'); b?.remove(); }, 1500);
    }
  }
  function mailOfferHTML(o) {
    const it = { kind: o.to === me && o.status === 'open' ? 'offer' : o.from === me ? 'offer-' + o.status : 'offer-in-' + o.status, o };
    const txt = it.kind.startsWith('offer-in-')
      ? `${{ accepted: 'Sprejeta ponudba od', declined: 'Zavrnjena ponudba od', expired: 'Potekla ponudba od', countered: 'Odgovor s protiponudbo na ponudbo od', cancelled: 'Preklicana ponudba od' }[o.status] || ''} ${who(ui, o.from)}`
      : mailText(it, ui);
    return `<div class="mg-row" style="justify-content:space-between;flex-wrap:wrap;gap:6px"><span>${mailIcon(it)} ${txt}</span><small class="mg-muted">${ago(o.closed_at || o.created_at)}</small></div>
      <div class="ak-oline">${itemsHTML(o.give, o.give_iskre)}<span>⇄</span>${itemsHTML(o.want, o.want_iskre)}</div>
      ${o.status === 'open' ? '<button class="mg-btn mg-btn--small mg-btn--cyan" data-goto-trade>Odpri v Menjavi</button>' : ''}`;
  }
  function mailListingHTML(l) {
    const it = { kind: 'listing-' + l.status, l };
    return `<div class="mg-row" style="justify-content:space-between;flex-wrap:wrap;gap:6px"><span>${mailIcon(it)} ${mailText(it, ui)}${l.status === 'sold' ? ` · na račun ${fmt(netOf(l.price))} ✦` : ''}</span><small class="mg-muted">${ago(l.closed_at)}</small></div>`;
  }

  /* ---------------- zgodovina */
  async function renderHist() {
    if (!ts.loaded) await refresh('trade');
    const sold = ts.history.filter(h => h.side === 'sold'), bought = ts.history.filter(h => h.side === 'bought');
    const sum = a => a.reduce((x, h) => x + h.price, 0);
    shell(`<div class="ak-histsum mg-card"><div><small>Prodano</small><b>${sold.length}</b><span class="mg-small">${fmt(sum(sold) - sold.reduce((x, h) => x + h.fee, 0))} ✦ prejeto</span></div>
      <div><small>Kupljeno</small><b>${bought.length}</b><span class="mg-small">${fmt(sum(bought))} ✦ plačano</span></div>
      <div><small>Provizija</small><b>${fmt(sold.reduce((x, h) => x + h.fee, 0))} ✦</b><span class="mg-small">${MARKET.fee} % ob prodaji</span></div>
      <div><small>Menjave</small><b>${ts.trades.length}</b><span class="mg-small">zadnjih 100</span></div></div>
      <div class="mg-stack" style="gap:6px">${ts.history.map(h => `<div class="mg-card ak-histrow"><span>${h.side === 'sold' ? '💰 Prodano' : '🛒 Kupljeno'}: <b>${esc(CARD[h.card]?.name || h.card)}</b>${h.finish !== 'osnovna' ? ` (${esc(finLabel(h.finish))})` : ''} ${h.side === 'sold' ? '→' : 'od'} ${who(ui, h.other)}</span><span>${fmt(h.price)} ✦${h.side === 'sold' ? ` <small class="mg-muted">− ${fmt(h.fee)} ✦ provizija</small>` : ''} <small class="mg-muted">· ${ago(h.at)}</small></span></div>`).join('')}
      ${ts.trades.map(t => { const a = t.a === me; return `<div class="mg-card ak-histrow"><span>🤝 Menjava z ${who(ui, a ? t.b : t.a)} <small class="mg-muted">${ago(t.at)}</small></span><div class="ak-oline">${itemsHTML(a ? t.a_gave : t.b_gave, a ? t.a_iskre : t.b_iskre)}<span>→</span>${itemsHTML(a ? t.b_gave : t.a_gave, a ? t.b_iskre : t.a_iskre)}</div></div>`; }).join('')}
      ${!ts.history.length && !ts.trades.length ? '<p class="mg-muted">Še ni nakupov, prodaj ali menjav.</p>' : ''}</div>`);
  }

  render();
  if (!ts.loaded) refresh('trade').then(() => { if (tab !== 'market') render(); else { const b = root.querySelector('[data-tab="mail"]'); if (b && unreadCount(me)) b.innerHTML = `✉ Pošta <span class="ak-mbadge">${unreadCount(me)}</span>`; } });
}
