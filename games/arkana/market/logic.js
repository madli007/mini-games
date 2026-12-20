/* =====================================================================
   ARKANA — menjava in tržnica: konfiguracija (en vir za klienta in strežnik) in čista logika (prompt 76).
   tools/arkana-sql.mjs zapiše MARKET v public.arkana_config 'market'; strežnik (supabase/games/arkana.sql,
   razdelek MENJAVA IN TRŽNICA) preveri vse sam — klient le prikazuje in vnaprej opozori.
   ===================================================================== */
import { FINISHES } from '../cards/packs.js';

/** Pravila gospodarstva med igralci. Cene v iskrah ✦; provizija v odstotkih (izgine — odtok valute). */
export const MARKET = {
  fee: 5,                                   // % od cene, najmanj 1 ✦, zaokroženo navzgor
  price: {                                  // meje cene oglasa za osnovno različico [od, do]
    navadna: [5, 200],
    redka: [10, 600],
    super: [30, 2000],
    ultra: [100, 8000],
  },
  finishMult: { osnovna: 1, ultimativna: 3, duh: 5 },   // različice: meje × faktor
  listingDays: 7,
  listingsMax: 20,                          // odprtih oglasov na igralca
  offerDays: 3,
  offerMaxCards: 10,                        // kart na stran ponudbe
  offerMaxIskre: 2000,                      // isker na stran ponudbe (menjava ni kanal za prenos isker)
  offersOpenMax: 20,                        // odprtih ponudb, ki sem jih poslal
  actionsPerMin: 30,                        // dejanja menjave/tržnice na minuto
  buysPerDay: 50,
  sets: ['zora', 'mrak'],                           // karte kampanje (nagrade šefov) se ne menjajo in ne prodajajo
  messages: {
    pozdrav: 'Živjo! Kaj praviš na tole?',
    posteno: 'Mislim, da je pošteno.',
    album: 'Ta karta mi manjka v albumu.',
    deck: 'Potrebujem jo za svoj deck.',
    zadnja: 'To je moja zadnja ponudba.',
    hvala: 'Hvala!',
  },
};

export const MSG_KEYS = Object.keys(MARKET.messages);

/** Meje cene za karto: [od, do] v ✦. */
export function priceBounds(rarity, finish = 'osnovna') {
  const b = MARKET.price[rarity];
  const m = MARKET.finishMult[finish];
  if (!b || !m) return null;
  return [b[0] * m, b[1] * m];
}

/** Provizija (= SQL: greatest(1, ceil(cena × fee / 100))). */
export const feeOf = price => Math.max(1, Math.ceil((price * MARKET.fee) / 100));
/** Koliko dobi prodajalec. */
export const netOf = price => price - feeOf(price);

/** Ali se karta lahko menja ali prodaja (komplet). */
export const tradable = card => !!card && MARKET.sets.includes(card.set || 'zora');

/** Napaka cene ali null. */
export function priceError(price, rarity, finish = 'osnovna') {
  const b = priceBounds(rarity, finish);
  if (!b) return 'bad_card';
  if (!Number.isInteger(price)) return 'bad_price';
  if (price < b[0] || price > b[1]) return 'bad_price';
  return null;
}

/** Združi postavke (ista karta + različica) in odstrani prazne: [{ card, finish, qty }] urejeno. */
export function mergeItems(items) {
  const m = new Map();
  for (const it of items || []) {
    if (!it || !(it.qty > 0)) continue;
    const k = it.card + '|' + (it.finish || 'osnovna');
    m.set(k, (m.get(k) || 0) + it.qty);
  }
  return [...m].map(([k, qty]) => { const [card, finish] = k.split('|'); return { card, finish, qty }; })
    .sort((a, b) => (a.card < b.card ? -1 : a.card > b.card ? 1 : a.finish < b.finish ? -1 : a.finish > b.finish ? 1 : 0));
}
export const itemCount = items => (items || []).reduce((a, x) => a + (x.qty | 0), 0);

/** Koliko izvodov (karta, različica) ima zbirka [{ card, finish, qty }]. */
export const qtyOf = (coll, card, finish) => (coll || []).filter(r => r.card === card && r.finish === finish).reduce((a, r) => a + r.qty, 0);

/**
 * Veljavnost ponudbe na klientu (strežnik preveri enako + lastništvo ob sprejemu).
 * o: { give, giveIskre, want, wantIskre, msg } · mine / theirs: zbirki · iskre: moje iskre · card(id) → karta
 * Vrne seznam napak (kode) — prazen = veljavna.
 */
export function offerErrors(o, { mine = [], theirs = [], iskre = 0, card = () => null } = {}) {
  const err = [];
  const give = mergeItems(o.give), want = mergeItems(o.want);
  const gi = o.giveIskre | 0, wi = o.wantIskre | 0;
  if (!give.length && !want.length) err.push('empty_offer');
  if (itemCount(give) > MARKET.offerMaxCards || itemCount(want) > MARKET.offerMaxCards) err.push('too_many_cards');
  if (gi < 0 || wi < 0 || gi > MARKET.offerMaxIskre || wi > MARKET.offerMaxIskre || !Number.isInteger(o.giveIskre || 0) || !Number.isInteger(o.wantIskre || 0)) err.push('bad_iskre');
  if (gi > iskre) err.push('not_enough_iskre');
  if (o.msg != null && !MSG_KEYS.includes(o.msg)) err.push('bad_msg');
  for (const it of [...give, ...want]) {
    if (!FINISHES.includes(it.finish) || !tradable(card(it.card))) { err.push('not_tradable'); break; }
  }
  if (give.some(it => qtyOf(mine, it.card, it.finish) < it.qty)) err.push('not_owned');
  if (want.some(it => qtyOf(theirs, it.card, it.finish) < it.qty)) err.push('target_missing');
  return [...new Set(err)];
}

/**
 * Kateri moji decki (iz zbirke) postanejo neveljavni, če iz zbirke odidejo karte `out` ([{ card, finish, qty }]).
 * decks: [{ id, name, cards: [id …], own }] · vrne [{ deck, missing: [{ id, need, have }] }]
 */
export function deckImpact(decks, coll, out) {
  const after = {};
  for (const r of coll || []) after[r.card] = (after[r.card] || 0) + r.qty;
  const before = { ...after };
  for (const it of out || []) after[it.card] = (after[it.card] || 0) - it.qty;
  const res = [];
  for (const d of decks || []) {
    if (!d.own) continue;
    const need = {};
    for (const id of d.cards) need[id] = (need[id] || 0) + 1;
    const missing = Object.entries(need)
      .filter(([id, n]) => (after[id] || 0) < n && (after[id] || 0) < (before[id] || 0))
      .map(([id, n]) => ({ id, need: n, have: Math.max(0, after[id] || 0) }));
    if (missing.length) res.push({ deck: d, missing });
  }
  return res;
}

/* ------------------------------------------------------------ cene */
const DAY = 864e5;
const dayKey = t => new Date(t).toISOString().slice(0, 10);

/**
 * prices: [[card, finish, 'YYYY-MM-DD', n, sum], …] (dnevni povzetki prodaj s strežnika, 30 dni)
 * Vrne { avg7, n7, n30, series: [{ day, avg|null, n }] (30 dni, najstarejši prvi) } za eno karto in različico.
 */
export function priceStats(prices, card, finish, now = Date.now()) {
  const rows = (prices || []).filter(p => p[0] === card && p[1] === finish);
  const by = new Map(rows.map(p => [p[2], p]));
  const series = [];
  let s7 = 0, n7 = 0, n30 = 0;
  for (let i = 29; i >= 0; i--) {
    const day = dayKey(now - i * DAY);
    const p = by.get(day);
    const n = p ? p[3] : 0, sum = p ? p[4] : 0;
    series.push({ day, n, avg: n ? sum / n : null });
    n30 += n;
    if (i < 7) { n7 += n; s7 += sum; }
  }
  return { avg7: n7 ? Math.round(s7 / n7) : null, n7, n30, series };
}

/** Najnižja odprta cena za (karta, različica) ali null. listings: [{ card, finish, price }] */
export function lowestPrice(listings, card, finish) {
  let m = null;
  for (const l of listings || []) if (l.card === card && (finish == null || l.finish === finish) && (m == null || l.price < m)) m = l.price;
  return m;
}

/** Mini graf cen (SVG, 30 dni): črta povprečij dni s prodajo, pike, brez osi. */
export function sparkSVG(series, { w = 120, h = 32 } = {}) {
  const pts = series.map((s, i) => [i, s.avg]).filter(p => p[1] != null);
  if (!pts.length) return `<svg class="ak-pspark" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-label="Ni prodaj v zadnjih 30 dneh"><line x1="0" y1="${h - 2}" x2="${w}" y2="${h - 2}" stroke="currentColor" stroke-opacity=".25" stroke-dasharray="3 3"/></svg>`;
  const vs = pts.map(p => p[1]);
  const lo = Math.min(...vs), hi = Math.max(...vs);
  const X = i => 2 + (i / 29) * (w - 4);
  const Y = v => (hi === lo ? h / 2 : 3 + (1 - (v - lo) / (hi - lo)) * (h - 6));
  const d = pts.map((p, k) => `${k ? 'L' : 'M'}${X(p[0]).toFixed(1)} ${Y(p[1]).toFixed(1)}`).join(' ');
  return `<svg class="ak-pspark" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="Cene zadnjih 30 dni: od ${Math.round(lo)} do ${Math.round(hi)} ✦"><line x1="0" y1="${h - 1}" x2="${w}" y2="${h - 1}" stroke="currentColor" stroke-opacity=".2" stroke-dasharray="3 3"/><path d="${d}" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>${pts.map(p => `<circle cx="${X(p[0]).toFixed(1)}" cy="${Y(p[1]).toFixed(1)}" r="${pts.length > 1 ? 1.8 : 3}" fill="currentColor"/>`).join('')}</svg>`;
}

/* ------------------------------------------------------------ iskanje */
/**
 * Filtri tržnice. rows: [{ card, finish, price, created_at, … }] · card(id) → karta · owned: { id: število }
 * f: { q, set, rar, fin, el, type, missing, sort: 'price'|'-price'|'new'|'old' }
 */
export function filterListings(rows, f = {}, { card = () => null, owned = {} } = {}) {
  const q = (f.q || '').trim().toLowerCase();
  const out = (rows || []).filter(l => {
    const c = card(l.card);
    if (!c) return false;
    if (q && !c.name.toLowerCase().includes(q)) return false;
    if (f.set && (c.set || 'zora') !== f.set) return false;
    if (f.rar && c.rarity !== f.rar) return false;
    if (f.fin && l.finish !== f.fin) return false;
    if (f.el && c.element !== f.el) return false;
    if (f.type && c.type !== f.type) return false;
    if (f.missing && (owned[l.card] || 0) > 0) return false;
    return true;
  });
  const t = l => Date.parse(l.created_at) || 0;
  const cmp = {
    price: (a, b) => a.price - b.price || t(b) - t(a),
    '-price': (a, b) => b.price - a.price || t(b) - t(a),
    new: (a, b) => t(b) - t(a),
    old: (a, b) => t(a) - t(b),
  }[f.sort || 'price'] || ((a, b) => a.price - b.price);
  return out.sort(cmp);
}

/** Pošta: kaj je novega zame (za toaste in značko). me = moj id. */
export function mailItems(st, me) {
  const out = [];
  for (const o of st?.offers || []) {
    if (o.seen) continue;
    if (o.to === me && o.status === 'open') out.push({ kind: 'offer', o });
    else if (o.from === me && o.status !== 'open') out.push({ kind: 'offer-' + o.status, o });
  }
  for (const l of st?.listings || []) {
    if (l.seen || l.status === 'open' || l.status === 'cancelled') continue;
    out.push({ kind: 'listing-' + l.status, l });
  }
  return out;
}
