/* =====================================================================
   HERODLE — Statistika dneva 📊 (prompt 42): kako so dan odigrali vsi igralci.
   »Danes igralo 14 · uganilo 86 % · povprečje 4,3 poskusa · bil si boljši od 64 %« + histogram.

   Online: RPC herodle_day_stats(p_mode, p_date) vrne SAMO agregate iz herodle_state; za današnji
   dan le igralcu, ki je dan že končal (sicer samo število igralcev — težavnost ne uide).
   Offline: isti agregat (collection.dayStatsAgg) iz lokalnih profilov v tem brskalniku (?igralec=).
   Ob prvem prikazu končanega dne se zabeleži »boljši od povprečja« (store.markDayCmp) za
   tedenski pregled in dosežek nad-povprecjem (7 dni zapored v Klasiki).
   ===================================================================== */
import * as C from './collection.js';
import { POOL_IDS, pluralPoskus, ODDONE_MODE_ID, TIMELINE_MODE_ID } from './logic.js';
import { fmtMs } from './oddone.js';
import { isGroupsMode, onlineFrom, LEVELS } from './groups.js';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const cache = new Map();   // 'mode:date' → { at, data }

const igralo = n => (n % 100 === 1 ? 'igral' : n % 100 === 2 ? 'igrala' : n % 100 === 3 || n % 100 === 4 ? 'igrali' : 'igralo');
const fmtAvg = a => (Number.isInteger(a) ? `${a} ${pluralPoskus(a)}` : `${String(a).replace('.', ',')} poskusa`);

/**
 * Agregati dneva (z oznako vira).
 * @returns {Promise<{data:object|null, source:'online'|'offline'|null, locked:boolean, error?:string}>}
 */
export async function fetchDayStats({ hub, store, mode, date, today }) {
  const k = `${mode}:${date}`;
  const hit = cache.get(k);
  if (hit && Date.now() - hit.at < 60000 && !hit.res.locked) return hit.res;
  let res;
  const client = hub.mode === 'supabase' ? hub.backend?.client : null;
  if (client && isGroupsMode(mode) && date < onlineFrom(mode)) return { data: null, source: null, locked: false };
  if (client) {
    try { await store.flush(); } catch { /* ignore */ }
    const { data, error } = await client.rpc('herodle_day_stats', { p_mode: mode, p_date: date });
    if (error) return { data: null, source: null, locked: false, error: error.message };
    res = { data, source: 'online', locked: !!data?.locked };
  } else if (hub.offline) {
    const games = store.localDayGames(mode, date);
    const mine = store.loadGame(mode, date);
    const agg = C.dayStatsAgg(mode, games);
    const done = !!(mine.solved || mine.gaveUp || mine.lost);
    res = date === today && !done ? { data: { players: agg.players, locked: true }, source: 'offline', locked: true } : { data: agg, source: 'offline', locked: false };
  } else {
    return { data: null, source: null, locked: false };
  }
  cache.set(k, { at: Date.now(), res });
  return res;
}

/** Moj rezultat dne iz shranjenega stanja. */
export function mineOf(store, mode, date) {
  const g = store.loadGame(mode, date);
  return { done: !!(g.solved || g.gaveUp || g.lost), solved: !!(g.solved && !g.gaveUp), attempts: C.gameAttempts(mode, g) };
}

/** HTML vrstice in histograma. */
export function dayStatsHtml(s, mine, { today = true, offline = false, mode = null } = {}) {
  const when = today ? 'Danes' : 'Ta dan';
  if (!s) return '';
  if (s.locked) return `<p class="hd-ds__line">${when} ${igralo(s.players)} <b>${s.players}</b> · porazdelitev vidiš, ko končaš uganko.</p>`;
  if (!s.players) return `<p class="hd-ds__line mg-muted">${when} še nihče ni odigral tega načina.</p>`;
  if (isGroupsMode(mode)) return groupsHtml(s, mine, when, offline);
  const odd = mode === ODDONE_MODE_ID;
  const bt = mine?.done ? (odd ? C.betterThanOddone(s, mine.attempts) : C.betterThan(s, mine)) : null;
  const parts = [`${when} ${igralo(s.players)} <b>${s.players}</b>`];
  if (s.pct != null) parts.push(`uganilo <b>${s.pct} %</b>`);
  if (s.avg != null) parts.push(odd ? `povprečje <b>${String(s.avg).replace('.', ',')} / 5</b>${s.ms ? ` v <b>${esc(fmtMs(s.ms))}</b>` : ''}` : `povprečje <b>${esc(fmtAvg(s.avg))}</b>`);
  if (bt != null) parts.push(`bil si boljši od <b>${bt} %</b>`);
  const hist = mode === TIMELINE_MODE_ID ? s.hist.slice(0, 3) : s.hist;
  const max = Math.max(1, ...hist);
  const mb = odd ? (mine?.done ? mine.attempts : -1) : mine?.solved ? C.bucketOf(mine.attempts) : -1;
  return `<p class="hd-ds__line">${parts.join(' · ')}</p>
    <div class="hd-mini hd-ds__hist" role="img" aria-label="${odd ? 'Porazdelitev pravilnih' : 'Porazdelitev poskusov'} vseh igralcev">${hist.map((n, i) => `<div class="hd-mini__col${i === mb ? ' me' : ''}">
      <span class="hd-mini__n">${n || ''}</span><i style="height:${Math.max(4, Math.round(48 * n / max))}px"></i><span>${odd ? i : i === C.DAY_BUCKETS - 1 ? '10+' : i + 1}</span></div>`).join('')}</div>
    ${offline ? '<p class="mg-small mg-muted">Offline: iz lokalnih profilov v tem brskalniku.</p>' : ''}`;
}

/** Skupine in Mega: napake (zadnji stolpec ✗ = nerešeno) in delež najdb po skupini. */
function groupsHtml(s, mine, when, offline) {
  const bt = mine?.done ? C.betterThanGroups(s, mine) : null;
  const n = s.hist.length - 1, max = Math.max(1, ...s.hist);
  const mb = !mine?.done ? -1 : mine.solved ? mine.attempts : n;
  const parts = [`${when} ${igralo(s.players)} <b>${s.players}</b>`];
  if (s.pct != null) parts.push(`rešilo <b>${s.pct} %</b>`);
  if (s.avg != null) parts.push(`povprečje napak <b>${String(s.avg).replace('.', ',')}</b>`);
  if (s.hinted) parts.push(`z namigom <b>${s.hinted} %</b>`);
  if (bt != null) parts.push(`bil si boljši od <b>${bt} %</b>`);
  return `<p class="hd-ds__line">${parts.join(' · ')}</p>
    <div class="hd-mini hd-ds__hist" style="grid-template-columns:repeat(${n + 1}, 1fr)" role="img" aria-label="Porazdelitev napak vseh igralcev">${s.hist.map((x, i) => `<div class="hd-mini__col${i === mb ? ' me' : ''}">
      <span class="hd-mini__n">${x || ''}</span><i style="height:${Math.max(4, Math.round(48 * x / max))}px"></i><span>${i === n ? '✗' : i}</span></div>`).join('')}</div>
    ${s.finished ? `<p class="hd-ds__line">Skupino so našli: ${s.rates.map((p, i) => `<span class="hd-ds__rate">${LEVELS[i + 1].sq} <b>${p} %</b></span>`).join(' ')}</p>` : ''}
    ${offline ? '<p class="mg-small mg-muted">Offline: iz lokalnih profilov v tem brskalniku.</p>' : ''}`;
}

/**
 * Izriši statistiko dneva v element in zabeleži primerjavo s povprečjem.
 * @param {HTMLElement} el
 * @param {{hub, store, mode:string, date:string, today:string, unlock:(k:string)=>any}} o
 */
export async function renderDayStats(el, o) {
  if (!el) return;
  const { store, mode, date, today, unlock } = o;
  el.innerHTML = '<p class="hd-ds__line mg-muted">Statistika dneva …</p>';
  const r = await fetchDayStats(o);
  if (!el.isConnected) return;
  if (!r.source) { el.innerHTML = r.error ? '<p class="hd-ds__line mg-muted">Statistika dneva trenutno ni na voljo.</p>' : '<p class="hd-ds__line mg-muted">Statistika dneva je na voljo samo online.</p>'; return; }
  const mine = mineOf(store, mode, date);
  el.innerHTML = dayStatsHtml(r.data, mine, { today: date === today, offline: r.source === 'offline', mode });
  if (!mine.done || r.locked || !r.data || isGroupsMode(mode)) return;
  if (r.data.solved < 2 && !(r.data.finished >= 2)) return;   // premalo igralcev za primerjavo
  const cmp = store.markDayCmp(mode, date, C.beatsAverage(r.data, mine, mode));
  if (POOL_IDS.includes(mode) && C.beatStreak(cmp, date) >= 7) {
    try { await unlock('nad-povprecjem'); } catch { /* ignore */ }
  }
}

/** Vrstica tedenskega pregleda (ali prazno). */
export function weekLine(store, today) {
  const n = C.weekBeats(store.dayCmp(), today);
  if (!n) return '';
  return `Ta teden si bil <b>${n}×</b> boljši od povprečja dneva.`;
}
