/* =====================================================================
   HERODLE — Herodex 📖: zbirka vseh likov (prompt 42).

   - lik je ODKRIT (🥉), ko ga uganeš kjer koli (dnevni način, arhiv, vadba); 🥈 v dnevnem načinu,
     🥇 v dnevnem načinu v največ 3 poskusih (Dosje: 2 namiga). Predan / izgubljen lik je le VIDEN.
   - ob prvem zagonu (in ob vsaki spremembi) se zbirka dopolni iz shranjene zgodovine (store.historyEntries),
     zato igralec ne začne z 0 in nobena pot do rešitve ne potrebuje posebnega klica
   - lokalno: herodle:<obseg>:herodex (shared/storage.js); online: tabela herodle_collection
     (branje svojih vrstic, pisanje SAMO prek RPC herodle_collect, stopnja se lahko le zviša)
   - mejniki 25 / 50 / 100 / 150 / vsi → kovanci (hub.awardCoins, 'herodle-herodex'), +25 XP, dosežki
   Čista logika je v collection.js.
   ===================================================================== */
import * as C from './collection.js';
import { TEAMS, FAME_LABEL } from './logic.js';
import { token } from './search.js';
import { heroCard, enrichCards } from './bonus.js';
import * as S from '../../shared/storage.js';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const missing = e => /herodle_collection|herodle_collect|42P01|42883|PGRST20[25]/.test(`${e?.code} ${e?.message}`);

let env = null;          // { hub, ui, store, heroes, byId, unlock }
let coll = {};
let known = new Set();
let cloud = null;        // supabase client
const pending = new Map();
let pushTimer = null;
const listeners = new Set();

/** Trenutna zbirka (samo za branje). */
export const collection = () => coll;
export const onChange = cb => { listeners.add(cb); return () => listeners.delete(cb); };
const emit = () => listeners.forEach(cb => { try { cb(coll); } catch { /* ignore */ } });

/**
 * Zagon: naloži lokalno zbirko, dopolni iz zgodovine, online prenese in združi s strežnikom.
 * @param {{hub:any, ui:any, store:any, heroes:any[], byId:Map, unlock:(k:string)=>any}} o
 */
export async function init(o) {
  env = o;
  known = new Set(o.heroes.map(h => h.id));
  coll = o.store.loadHerodex() || {};
  for (const id of Object.keys(coll)) if (!known.has(id)) delete coll[id];
  scan({ silent: true });
  if (o.hub.mode === 'supabase' && o.hub.backend?.client && o.hub.userId) {
    cloud = o.hub.backend.client;
    await Promise.race([pull().catch(e => console.warn('[herodle] herodex', e)), new Promise(r => setTimeout(r, 4000))]);
    addEventListener('pagehide', () => { push(); });
  }
  await milestones();
}

/** Prenesi zbirko s strežnika, združi in pošlji, kar strežniku manjka. */
export async function pull() {
  if (!cloud) return;
  const { data, error } = await cloud.from('herodle_collection').select('hero_id,tier,first_at,source,detail').limit(2000);
  if (error) {
    console.warn('[herodle] Herodex s strežnika:', error.message);
    if (missing(error)) cloud = null;
    return;
  }
  const remote = {};
  for (const r of data || []) {
    if (!known.has(r.hero_id)) continue;
    const d = r.detail || {};
    remote[r.hero_id] = { t: r.tier | 0, at: r.first_at || null, d: d.d || null, m: d.m || null, n: d.n ?? null, src: r.source || null };
  }
  const merged = C.mergeCollections(coll, remote);
  for (const [id, e] of Object.entries(merged)) {
    const r = remote[id];
    if (!r || e.t > r.t || (e.at && r.at && e.at < r.at)) pending.set(id, e);
  }
  const changed = JSON.stringify(merged) !== JSON.stringify(coll);
  coll = merged;
  if (changed) { env.store.saveHerodex(coll); emit(); }
  await push();
}

function queue(id) {
  if (!cloud) return;
  pending.set(id, coll[id]);
  clearTimeout(pushTimer);
  pushTimer = setTimeout(push, 800);
}

/** Pošlji čakajoče vnose prek RPC herodle_collect (po 400). */
export async function push() {
  clearTimeout(pushTimer);
  if (!cloud || !pending.size) return;
  const items = [...pending].map(([h, e]) => ({ h, t: e.t, at: e.at, src: e.src, d: e.d, m: e.m, n: e.n }));
  pending.clear();
  for (let i = 0; i < items.length; i += 400) {
    const chunk = items.slice(i, i + 400);
    const { error } = await cloud.rpc('herodle_collect', { p_items: chunk });
    if (error) {
      console.warn('[herodle] Herodex na strežnik:', error.message);
      if (missing(error)) { cloud = null; return; }
      for (const x of items.slice(i)) if (!pending.has(x.h)) pending.set(x.h, coll[x.h]);
      return;
    }
  }
}

/**
 * Dopolni zbirko iz shranjene zgodovine (dnevi + arhiv).
 * @param {{silent?:boolean}} o silent: brez obvestil in nalog (zagon, prenos z druge naprave)
 */
export function scan({ silent = false } = {}) {
  if (!env) return [];
  const changes = [];
  for (const { heroId, ev } of C.historyEvents(env.store.historyEntries(), known)) {
    const r = C.applyEvent(coll, heroId, ev);
    if (r.coll === coll) continue;
    coll = r.coll;
    if (r.change) changes.push({ heroId, change: r.change, entry: r.entry });
    queue(heroId);
  }
  if (changes.length || !env.store.loadHerodex()) env.store.saveHerodex(coll);
  if (changes.length) { emit(); if (!silent) announce(changes); }
  return changes;
}

/**
 * Zabeleži dogodek, ki ga ni v zgodovini (vadba, kasneje dvoboj).
 * @param {string} heroId
 * @param {{t:number, d:string, m:string, n?:number, src:string}} ev
 */
export function record(heroId, ev) {
  if (!env || !known.has(heroId)) return null;
  const r = C.applyEvent(coll, heroId, ev);
  if (r.coll === coll) return null;
  coll = r.coll;
  env.store.saveHerodex(coll);
  queue(heroId);
  emit();
  if (r.change) announce([{ heroId, change: r.change, entry: r.entry }]);
  return r.change;
}

function announce(changes) {
  const { hub, ui, byId } = env;
  const fresh = changes.filter(c => c.change === 'new');
  const up = changes.filter(c => c.change === 'up');
  if (fresh.length) {
    hub.reportEvent('herodle:herodex-new', 1, { times: fresh.length }).catch(() => {});
    const h = byId.get(fresh[0].heroId);
    ui.toast(fresh.length === 1 ? `📖 Nov lik v Herodexu: ${h?.name || ''} ${C.TIER_ICON[fresh[0].entry.t]}` : `📖 ${fresh.length} novi liki v Herodexu`, { duration: 3200 });
  } else if (up.length) {
    const h = byId.get(up[0].heroId);
    ui.toast(`${C.TIER_ICON[up[0].entry.t]} ${h?.name || ''}: višja stopnja v Herodexu`, { duration: 2800 });
  }
  milestones();
}

let msBusy = null;
let goldDone = false;
/** Nagradi dosežene mejnike (po enkrat) in »Zlato ekipo«. */
export function milestones() {
  if (msBusy) return msBusy;
  msBusy = (async () => {
    const { hub, ui, store, heroes, unlock } = env;
    const found = C.foundCount(coll);
    for (const m of C.newMilestones(found, heroes.length, store.herodexMilestones())) {
      if (!store.markHerodexMilestone(m.key)) continue;
      try {
        await hub.awardCoins(Math.min(100, m.coins), 'herodle-herodex', `herodex-${m.key}`);
        await hub.awardXp(C.XP_MILESTONE, 'herodle: herodex');
        if (m.ach) await unlock(m.ach);
      } catch (e) { console.warn('[herodle] mejnik', e); }
      ui.toast(`📖 Herodex: ${m.at ? `${m.at} likov` : 'vsi liki'}! +${m.coins} 🪙 · +${C.XP_MILESTONE} XP`, { duration: 4500 });
    }
    if (!goldDone && C.goldTeams(coll, heroes).length) { goldDone = true; try { await unlock('zlata-ekipa'); } catch { /* ignore */ } }
  })().finally(() => { msBusy = null; });
  return msBusy;
}

/* ------------------------------------------------------------------ prikaz */

const UNI_COLOR = { Marvel: '#e23636', DC: '#0476f2' };
const FILTERS_KEY = 'herodle:herodex-filters';   // nastavitev prikaza (lokalno je dovoljeno)

function cardHtml({ hero: h, entry: e, known: k }, pal) {
  if (!k) {
    return `<div class="hdx-card is-unknown" style="--c:${UNI_COLOR[h.universe]}" aria-label="Neodkrit lik · ${esc(h.universe)}">
      <span class="hdx-card__pal hdx-card__pal--none" aria-hidden="true"></span>
      <span class="hdx-card__q" aria-hidden="true">?</span><b class="hdx-card__name">???</b><small>${esc(h.universe)}</small></div>`;
  }
  const p = pal?.[h.id]?.palette || [h.color];
  const found = C.isFound(e);
  return `<button type="button" class="hdx-card ${found ? `t-${e.t}` : 'is-seen'}" data-id="${esc(h.id)}" style="--c:${h.color}"
      aria-label="${esc(h.name)} · ${found ? C.TIER_LABEL[e.t] : 'viden, še ni uganjen'}">
    <span class="hdx-card__pal" aria-hidden="true">${p.map((c, i) => `<i style="--c:${c};--f:${i === 0 ? 3 : 1}"></i>`).join('')}</span>
    ${token(h)}<b class="hdx-card__name">${esc(h.name)}</b><small>${esc(h.universe)}</small>
    <span class="hdx-card__tier" aria-hidden="true">${found ? C.TIER_ICON[e.t] : '👁️'}</span></button>`;
}

async function friendsHtml() {
  const { hub, ui, store } = env;
  try {
    let rows = [];
    if (cloud) {
      const { data, error } = await cloud.rpc('herodle_herodex_counts');
      if (error) throw error;
      const list = (Array.isArray(data) ? data : []).filter(r => r.user_id !== hub.userId).slice(0, 6);
      if (list.length) {
        const { data: ps } = await cloud.from('profiles').select('id,nickname,avatar,equipped').in('id', list.map(r => r.user_id));
        const by = new Map((ps || []).map(p => [p.id, p]));
        rows = list.map(r => ({ p: by.get(r.user_id), n: r.n })).filter(r => r.p);
      }
    } else if (hub.offline) {
      const profiles = S.load('db:profiles', {}) || {};
      rows = store.localHerodexCounts().filter(r => r.userId !== hub.userId && r.n > 0)
        .sort((a, b) => b.n - a.n).slice(0, 6).map(r => ({ p: profiles[r.userId] || { nickname: 'Igralec', avatar: null }, n: r.n }));
    }
    if (!rows.length) return '<span class="mg-muted">Prijatelji še nimajo zbirke.</span>';
    return `<span class="hdx-fr__l">Prijatelji:</span> ${rows.map(r => `<span class="hdx-fr">${ui.who(r.p, 'sm', { title: false })}<b>${r.n}</b></span>`).join('')}`;
  } catch (e) {
    console.warn('[herodle] prijatelji Herodex', e);
    return '<span class="mg-muted">Primerjava s prijatelji trenutno ni na voljo.</span>';
  }
}

/** Odpri Herodex (okno). */
export async function open() {
  if (!env) return;
  const { ui, heroes, byId } = env;
  scan({ silent: false });
  let f = { q: '', universe: '', team: '', medium: '', fame: '', stage: 'all', ...(S.load(FILTERS_KEY, {}) || {}) };
  f.q = '';
  let pal = null;
  const st = () => C.collectionStats(coll, heroes);
  const done = new Set(env.store.herodexMilestones());

  const headHtml = s => `<div class="hdx-top">
      <div class="hdx-prog"><div class="hdx-prog__n"><b>${s.found}</b><span>/ ${s.total}</span></div>
        <div class="hdx-prog__bar" role="progressbar" aria-valuemin="0" aria-valuemax="${s.total}" aria-valuenow="${s.found}" aria-label="Odkritih likov"><i style="width:${s.pct}%"></i></div>
        <div class="hdx-prog__pct">${s.pct} % zbirke · 🥇 ${s.gold}</div></div>
      <div class="hdx-uni">${Object.entries(s.byUniverse).map(([u, x]) => `<span class="hdx-uni__i" style="--c:${UNI_COLOR[u]}">${esc(u)} <b>${x.n}/${x.of}</b></span>`).join('')}</div>
      <ol class="hdx-ms" aria-label="Mejniki">${C.MILESTONES.map(m => {
        const at = C.milestoneAt(m, s.total), ok = s.found >= at || done.has(m.key);
        return `<li class="${ok ? 'ok' : ''}" title="${m.at ? `${m.at} likov` : 'vsi liki'}: +${m.coins} 🪙, +${C.XP_MILESTONE} XP"><b>${m.at ?? 'vsi'}</b><small>${m.coins} 🪙</small></li>`;
      }).join('')}</ol>
      <div class="hdx-friends mg-small" id="hdxFriends"><span class="mg-muted">Prijatelji …</span></div>
    </div>
    <details class="hdx-teams"><summary>Ekipe (${s.byTeam.filter(t => t.n === t.of).length} popolnih)</summary>
      <div class="hdx-teams__l">${s.byTeam.map(t => `<button type="button" class="hdx-team${t.n === t.of ? ' full' : ''}" data-team="${esc(t.team)}">${esc(t.team)} <b>${t.n}/${t.of}</b></button>`).join('')}</div></details>`;

  const filtersHtml = () => `<div class="hdx-filters">
      <input class="mg-input hdx-q" type="search" placeholder="Išči odkrite like …" aria-label="Iskanje" value="${esc(f.q)}">
      <select class="mg-input" data-f="universe" aria-label="Univerzum"><option value="">🌌 vsi</option><option>Marvel</option><option>DC</option></select>
      <select class="mg-input" data-f="team" aria-label="Ekipa"><option value="">👥 vse</option>${TEAMS.map(t => `<option>${esc(t)}</option>`).join('')}</select>
      <select class="mg-input" data-f="medium" aria-label="MCU / medij"><option value="">🎬 MCU: vse</option>${C.MEDIUM_FILTERS.map(m => `<option value="${m.id}">${esc(m.label)}</option>`).join('')}</select>
      <select class="mg-input" data-f="fame" aria-label="Prepoznavnost"><option value="">🌶️ vse</option>${[1, 2, 3].map(x => `<option value="${x}">${'🌶️'.repeat(x)} ${esc(FAME_LABEL[x])}</option>`).join('')}</select>
      <div class="mg-tabs hdx-stage" role="tablist" aria-label="Stopnja">${[['all', 'Vse'], ['found', 'Odkriti'], ['missing', 'Manjka']].map(([v, l]) => `<button type="button" class="mg-tab" role="tab" data-stage="${v}" aria-selected="${f.stage === v}">${l}</button>`).join('')}</div>
    </div>`;

  await ui.modal({
    title: '📖 Herodex',
    wide: true,
    html: `<div class="hdx"><div class="hdx-head"></div>${filtersHtml()}<div class="hdx-note mg-small mg-muted" aria-live="polite"></div><div class="hdx-grid"></div>
      <div class="hdx-detail" hidden></div></div>`,
    actions: [{ label: 'Zapri', value: null }],
    onOpen: box => {
      const $ = s => box.querySelector(s);
      const drawHead = () => {
        $('.hdx-head').innerHTML = headHtml(st());
        $('.hdx-head').querySelectorAll('[data-team]').forEach(b => b.addEventListener('click', () => {
          f.team = f.team === b.dataset.team ? '' : b.dataset.team;
          syncInputs(); drawGrid();
        }));
        friendsHtml().then(h => { const el = box.querySelector('#hdxFriends'); if (el) el.innerHTML = h; });
      };
      const syncInputs = () => {
        box.querySelectorAll('select[data-f]').forEach(s => { s.value = String(f[s.dataset.f] || ''); });
        box.querySelectorAll('[data-stage]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.stage === f.stage)));
        S.save(FILTERS_KEY, { ...f, q: '' });
      };
      const drawGrid = () => {
        const r = C.filterHerodex(heroes, coll, f);
        const empty = !C.foundCount(coll) && !Object.keys(coll).length;
        const note = [];
        if (empty) note.push('Herodex je še prazen — reši dnevno uganko, arhiv ali vadbo ♾️ in prvi lik bo tu.');
        if (r.hidden) note.push(`+ ${r.hidden} neodkritih likov ustreza filtru (neodkriti pokažejo samo univerzum).`);
        if (!r.cards.length && !r.hidden && !empty) note.push('Noben lik ne ustreza filtru.');
        $('.hdx-note').textContent = note.join(' ');
        $('.hdx-grid').innerHTML = r.cards.map(c => cardHtml(c, pal)).join('');
      };
      const showDetail = id => {
        const h = byId.get(id), e = coll[id];
        if (!h || !e) return;
        const d = $('.hdx-detail');
        d.innerHTML = `<button type="button" class="mg-btn mg-btn--ghost mg-btn--small hdx-back">← Nazaj na zbirko</button>
          <p class="hdx-line"><span class="hdx-line__t">${C.isFound(e) ? C.TIER_ICON[e.t] : '👁️'}</span> ${esc(C.entryLine(e))}</p>
          ${heroCard(h, byId)}`;
        d.hidden = false;
        enrichCards(d);
        $('.hdx-grid').hidden = true; $('.hdx-filters').hidden = true; $('.hdx-head').hidden = true; $('.hdx-note').hidden = true;
        d.querySelector('.hdx-back').addEventListener('click', hideDetail);
        d.querySelector('.hdx-back').focus({ preventScroll: true });
        box.scrollTop = 0; box.querySelector('.mg-modal__body')?.scrollTo?.(0, 0);
      };
      const hideDetail = () => {
        $('.hdx-detail').hidden = true; $('.hdx-detail').innerHTML = '';
        $('.hdx-grid').hidden = false; $('.hdx-filters').hidden = false; $('.hdx-head').hidden = false; $('.hdx-note').hidden = false;
      };
      drawHead(); syncInputs(); drawGrid();
      box.querySelector('.hdx-q').addEventListener('input', e => { f.q = e.target.value; drawGrid(); });
      box.querySelectorAll('select[data-f]').forEach(s => s.addEventListener('change', () => { f[s.dataset.f] = s.value; syncInputs(); drawGrid(); }));
      box.querySelectorAll('[data-stage]').forEach(b => b.addEventListener('click', () => { f.stage = b.dataset.stage; syncInputs(); drawGrid(); }));
      $('.hdx-grid').addEventListener('click', e => { const b = e.target.closest('[data-id]'); if (b) showDetail(b.dataset.id); });
      // palete kostumov (hints.js se naloži šele zdaj — kot pri kartici lika)
      import('./hints.js').then(m => { pal = m.HINTS; if (box.isConnected) drawGrid(); }).catch(() => {});
    },
  });
}

/** Kratek povzetek za pomoč / statistiko. */
export function summary() {
  const s = C.collectionStats(coll, env?.heroes || []);
  return { found: s.found, total: s.total, pct: s.pct, gold: s.gold };
}

