/* =====================================================================
   HERODLE — Herodex 📖: zbirka vseh likov (prompt 42).

   - lik je ODKRIT (🥉), ko ga uganeš kjer koli (dnevni način, arhiv, vadba); 🥈 v dnevnem načinu,
     🥇 v dnevnem načinu v največ 3 poskusih (Dosje: 2 namiga). Predan / izgubljen lik je le VIDEN.
   - ob prvem zagonu (in ob vsaki spremembi) se zbirka dopolni iz shranjene zgodovine (store.historyEntries),
     zato igralec ne začne z 0 in nobena pot do rešitve ne potrebuje posebnega klica
   - lokalno: herodle:<obseg>:herodex (shared/storage.js); online: tabela herodle_collection
     (branje svojih vrstic, pisanje SAMO prek RPC herodle_collect, stopnja se lahko le zviša)
   - mejniki 25 / 50 / 100 / 150 / vsi → kovanci (hub.awardCoins, 'herodle-herodex'), +25 XP, dosežki
   - prompt 70: zgodbe ekip (teams.js) — ekipa je odklenjena, ko so vsi njeni liki vsaj 🥉; animacija
     »📜 Nova zgodba« po uganki, tihi zapis ob zagonu; mejniki zgodb (kovanci 'herodle-zgodbe'), +15 XP na ekipo;
     grb igralca (store 'emblem', RPC herodle_herodex_counts vrne teams + emblem); holo karte za like na 🥇
   Čista logika je v collection.js.
   ===================================================================== */
import * as C from './collection.js';
import { TEAMS, FAME_LABEL } from './logic.js';
import { token } from './search.js';
import { heroCard, enrichCards } from './bonus.js';
import { storyOf } from './teams.js';
import * as holo from './holo.js';
import * as sound from './sound.js';
import { reduced } from './share.js';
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
 * @param {{hub:any, ui:any, store:any, heroes:any[], byId:Map, unlock:(k:string)=>any, onFriends?:()=>void, onNew?:(ids:string[])=>void}} o
 *   onFriends: prijatelji (grbi) so naloženi — npr. osveži lestvico »Prijatelji danes«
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
  ready = true;
  await checkTeams({ silent: true });
  await milestones();
  loadFriends().catch(() => {});
}
let ready = false;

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
  if (changes.length || (!silent && ready)) checkTeams({ silent });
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
  checkTeams({ silent: false });
  return r.change;
}

function announce(changes) {
  const { hub, ui, byId } = env;
  const fresh = changes.filter(c => c.change === 'new');
  const up = changes.filter(c => c.change === 'up');
  if (fresh.length) {
    hub.reportEvent('herodle:herodex-new', 1, { times: fresh.length }).catch(() => {});
    try { env.onNew?.(fresh.map(c => c.heroId)); } catch (e) { console.warn('[herodle] sezona', e); }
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
    // holo karte (prompt 70): vsak dosežek se v seji odklene enkrat
    const ha = C.holoAchievements(coll, heroes).filter(k => !holoDone.has(k));
    ha.forEach(k => holoDone.add(k));
    try {
      if (ha.includes('holo-10')) await unlock('holo-10');
      if (ha.includes('holo-redka')) await unlock('holo-redka');
    } catch { /* ignore */ }
  })().finally(() => { msBusy = null; });
  return msBusy;
}
const holoDone = new Set();

/* ------------------------------------------------------------------ zgodbe ekip (prompt 70) */

const zgodb = n => (n % 100 === 1 ? 'zgodbo ekipe' : n % 100 === 2 ? 'zgodbi ekip' : n % 100 === 3 || n % 100 === 4 ? 'zgodbe ekip' : 'zgodb ekip');
const liki = n => (n % 100 === 1 ? 'lik' : n % 100 === 2 ? 'lika' : n % 100 === 3 || n % 100 === 4 ? 'liki' : 'likov');
const likov = n => (n % 100 === 1 ? 'lik' : n % 100 === 2 ? 'lika' : n % 100 === 3 || n % 100 === 4 ? 'like' : 'likov');
const STORY_LINES = [
  'Vsi člani so v zbirki — arhiv ekipe je odprt!',
  'Ekipa je popolna. Čas je za zgodbo ob tabornem ognju.',
  'Zadnji manjkajoči je padel. Bravo, kronist!',
  'Celotna zasedba zbrana. Kdo prinese kokice?',
];

let teamsBusy = null;
/**
 * Nove odklenjene ekipe: zapis (teams-done), +15 XP na ekipo, dogodek za naloge, animacija ali tih toast,
 * nato mejniki zgodb (kovanci, dosežki). Vsaka ekipa se objavi le enkrat (tudi med napravami — herodle_state).
 * @param {{silent?:boolean}} o silent: zagon / prenos z druge naprave (en toast, brez animacije in naloge)
 */
export function checkTeams({ silent = false } = {}) {
  if (!env || !ready) return Promise.resolve([]);
  const prev = teamsBusy || Promise.resolve();
  teamsBusy = prev.then(async () => {
    const { hub, ui, store, heroes, unlock } = env;
    const unlocked = C.unlockedTeams(coll, heroes);
    const fresh = store.markTeamsDone(unlocked);
    if (fresh.length) {
      try { await hub.awardXp(Math.min(500, C.XP_STORY * fresh.length), 'herodle: zgodbe ekip'); } catch (e) { console.warn('[herodle] zgodbe XP', e); }
      if (silent) {
        ui.toast(fresh.length === 1 ? `📜 Odklenil si zgodbo ekipe ${fresh[0]}` : `📜 Odklenil si ${fresh.length} ${zgodb(fresh.length)}`, { duration: 4500 });
      } else {
        hub.reportEvent('herodle:team-story', 1, { times: fresh.length }).catch(() => {});
        storyFx(fresh[0], fresh.length - 1);
      }
    }
    const total = C.storyTeams(heroes).length;
    for (const m of C.newStoryMilestones(unlocked.length, total, store.teamsMilestones())) {
      if (!store.markTeamsMilestone(m.key)) continue;
      try {
        if (m.coins) await hub.awardCoins(Math.min(100, m.coins), 'herodle-zgodbe', `zgodbe-${m.key}`);
        await unlock(m.ach);
      } catch (e) { console.warn('[herodle] mejnik zgodb', e); }
      if (m.coins) ui.toast(`📜 Zgodbe ekip: ${m.at ? m.at : 'vse'}! +${m.coins} 🪙`, { duration: 4500 });
    }
    return fresh;
  }).catch(e => { console.warn('[herodle] zgodbe', e); return []; });
  return teamsBusy;
}

/** Trenutek odklepa: »📜 Nova zgodba: X« z gumbom »Preberi« (ob reduced-motion brez gibanja). */
function storyFx(team, more = 0) {
  const s = storyOf(team);
  if (!s) return;
  sound.fanfare();
  document.querySelector('.hd-storyfx')?.remove();
  const el = document.createElement('div');
  el.className = 'hd-storyfx' + (reduced() ? ' still' : '');
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-label', `Nova zgodba: ${team}`);
  el.innerHTML = `<div class="hd-storyfx__in" style="--tc:${s.color}">
      <span class="hd-storyfx__emb" aria-hidden="true">${s.emoji}</span>
      <b class="hd-storyfx__t">📜 Nova zgodba: ${esc(team)}</b>
      ${more ? `<small class="hd-storyfx__more">+ še ${more} ${more === 1 ? 'zgodba' : more === 2 ? 'zgodbi' : more < 5 ? 'zgodbe' : 'zgodb'}</small>` : ''}
      <p class="hd-comment hd-storyfx__c">${esc(STORY_LINES[Math.floor(Math.random() * STORY_LINES.length)])}</p>
      <div class="hd-storyfx__btns"><button type="button" class="mg-btn mg-btn--primary" data-act="read">Preberi</button>
        <button type="button" class="mg-btn mg-btn--ghost" data-act="close">Zapri</button></div></div>`;
  document.body.appendChild(el);
  const close = () => el.remove();
  el.querySelector('[data-act="read"]').addEventListener('click', () => { close(); open({ team }); });
  el.querySelector('[data-act="close"]').addEventListener('click', close);
  el.addEventListener('click', e => { if (e.target === el) close(); });
  el.querySelector('[data-act="read"]').focus({ preventScroll: true });
  setTimeout(close, 20000);
}

/* ------------------------------------------------------------------ grb in prijatelji (prompt 70) */

const friendsCache = new Map();   // userId → { n, teams, emblem }
/** Prijatelji z zbirko: online RPC herodle_herodex_counts (n, teams, emblem), offline lokalni profili. */
export async function loadFriends() {
  if (!env) return [];
  const { hub, store, heroes } = env;
  let list = [];
  if (cloud) {
    const { data, error } = await cloud.rpc('herodle_herodex_counts');
    if (error) throw error;
    list = (Array.isArray(data) ? data : []).map(r => ({ userId: r.user_id, n: r.n | 0, teams: r.teams | 0, emblem: typeof r.emblem === 'string' ? r.emblem : null }));
  } else if (hub.offline) {
    const em = store.localEmblems();
    list = [...store.localCollections()].map(([userId, c]) => ({
      userId, n: Object.values(c).filter(C.isFound).length, teams: C.unlockedTeams(c, heroes).length, emblem: em.get(userId) || null,
    }));
  }
  friendsCache.clear();
  for (const r of list) friendsCache.set(r.userId, r);
  try { env.onFriends?.(); } catch { /* ignore */ }
  return list;
}

/** Ekipa grba igralca (sebe bere iz lokalnega stanja). */
export function emblemOf(userId) {
  if (!env) return null;
  const t = userId && userId === env.hub.userId ? env.store.emblem() : friendsCache.get(userId)?.emblem;
  return t && storyOf(t) ? t : null;
}

/** Majhen grb ob imenu (prazno, če ga igralec nima). */
export function emblemHtml(userId) {
  const s = storyOf(emblemOf(userId));
  return s ? ` <span class="hd-embm" style="--tc:${s.color}" title="Grb: ${esc(s.team)}" aria-label="Grb: ${esc(s.team)}">${s.emoji}</span>` : '';
}

/* ------------------------------------------------------------------ holo na kartici »Dosje razkrit« */

let palCache = null;
const palettes = async () => (palCache ||= import('./hints.js').then(m => m.HINTS).catch(() => ({})));

/** Kartice »Dosje razkrit« likov na 🥇 dobijo holo sijaj, redkost in gumb »Deli karto«. */
export async function decorateCards(root = document) {
  if (!env) return;
  const cards = [...root.querySelectorAll('.hd-card:not([data-holo="1"])')];
  if (!cards.length) return;
  const pal = await palettes();
  for (const card of cards) {
    if (card.dataset.holo === '1') continue;   // vzporeden klic je bil hitrejši
    const id = card.querySelector('[data-more]')?.dataset.more;
    const h = env.byId.get(id), e = coll[id];
    if (!h || !C.isHolo(e)) { card.dataset.holo = '0'; continue; }
    card.dataset.holo = '1';
    const r = C.rarityOf(h);
    card.classList.add('hd-holo', `hd-rar-${r}`);
    card.setAttribute('style', `${card.getAttribute('style') || ''};${holo.holoStyle(pal?.[id]?.palette || [h.color])}`);
    card.insertAdjacentHTML('beforeend', `<div class="hd-card__holo"><span class="hd-rar hd-rar--${r}">✨ Holo karta · ${C.rarityStars(r)} ${C.RARITY_LABEL[r]}</span>
      <button type="button" class="mg-btn mg-btn--small hd-sharecard" data-share="${esc(id)}">🖼️ Deli karto</button></div>`);
    card.querySelector('[data-share]').addEventListener('click', ev => { ev.stopPropagation(); shareHero(id); });
    holo.bindHolo(card.parentElement || card);
  }
}

/** Deli holo karto lika (samo 🥇). */
export function shareHero(id) {
  const h = env?.byId.get(id);
  if (!h) return null;
  return holo.shareCard(env.ui, h, coll[id], { emblem: env.store.emblem(), hubName: 'MINI GAMES' });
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
  const gold = C.isHolo(e);
  const r = C.rarityOf(h);
  return `<button type="button" class="hdx-card ${found ? `t-${e.t}` : 'is-seen'}${gold ? ` hd-holo hd-rar-${r}` : ''}" data-id="${esc(h.id)}" style="--c:${h.color};${gold ? holo.holoStyle(p) : ''}"
      aria-label="${esc(h.name)} · ${found ? C.TIER_LABEL[e.t] : 'viden, še ni uganjen'}${gold ? ` · holo karta, ${C.RARITY_LABEL[r]}` : ''}">
    <span class="hdx-card__pal" aria-hidden="true">${p.map((c, i) => `<i style="--c:${c};--f:${i === 0 ? 3 : 1}"></i>`).join('')}</span>
    ${token(h)}<b class="hdx-card__name">${esc(h.name)}</b><small>${gold ? `<span class="hd-rar hd-rar--${r}">${C.rarityStars(r)}</span>` : esc(h.universe)}</small>
    <span class="hdx-card__tier" aria-hidden="true">${found ? C.TIER_ICON[e.t] : '👁️'}</span></button>`;
}

async function friendsHtml() {
  const { hub, ui } = env;
  try {
    const list = (await loadFriends()).filter(r => r.userId !== hub.userId && r.n > 0).sort((a, b) => b.n - a.n).slice(0, 6);
    let rows = [];
    if (cloud && list.length) {
      const { data: ps } = await cloud.from('profiles').select('id,nickname,avatar,equipped').in('id', list.map(r => r.userId));
      const by = new Map((ps || []).map(p => [p.id, p]));
      rows = list.map(r => ({ ...r, p: by.get(r.userId) })).filter(r => r.p);
    } else if (hub.offline) {
      const profiles = S.load('db:profiles', {}) || {};
      rows = list.map(r => ({ ...r, p: profiles[r.userId] || { nickname: 'Igralec', avatar: null } }));
    }
    if (!rows.length) return '<span class="mg-muted">Prijatelji še nimajo zbirke.</span>';
    return `<span class="hdx-fr__l">Prijatelji:</span> ${rows.map(r => `<span class="hdx-fr">${ui.who(r.p, 'sm', { title: false })}${emblemHtml(r.userId)}<b>${r.n}</b>${r.teams ? `<small title="Odklenjene zgodbe ekip">📜${r.teams}</small>` : ''}</span>`).join('')}`;
  } catch (e) {
    console.warn('[herodle] prijatelji Herodex', e);
    return '<span class="mg-muted">Primerjava s prijatelji trenutno ni na voljo.</span>';
  }
}

/** Kartica ekipe v mreži »Zgodbe ekip« (zaklenjena ne izda imen manjkajočih). */
function teamCardHtml(t, mine) {
  const s = storyOf(t.team);
  const pct = t.of ? Math.round(100 * t.n / t.of) : 0;
  const cls = `${t.unlocked ? 'is-open' : 'is-locked'}${t.gold ? ' is-gold' : ''}${mine === t.team ? ' is-mine' : ''}`;
  const hint = t.unlocked ? '📜 Preberi zgodbo' : `Odkrij še ${t.left} ${likov(t.left)}`;
  return `<button type="button" class="hdx-tc ${cls}" data-tc="${esc(t.team)}" style="--tc:${s?.color || '#888'}"
      aria-label="${esc(t.team)}: ${t.n} od ${t.of}${t.unlocked ? ', zgodba odklenjena' : `, zaklenjeno — ${hint.toLowerCase()}`}${t.gold ? ', vsi na 🥇' : ''}">
    <span class="hdx-emb" aria-hidden="true">${s?.emoji || '❔'}</span>
    <b class="hdx-tc__n">${esc(t.team)}</b>
    <span class="hdx-tc__c">${t.n}/${t.of}${mine === t.team ? ' · tvoj grb' : ''}</span>
    <span class="hdx-tc__bar" aria-hidden="true"><i style="width:${pct}%"></i></span>
    <small class="hdx-tc__h">${t.unlocked ? '' : '🔒 '}${hint}</small></button>`;
}

/** Pogled zgodbe odklenjene ekipe: grb, zgodba, dejstva iz podatkov, člani, »Nastavi za moj grb«. */
function storyHtml(t) {
  const { heroes, byId, store } = env;
  const s = storyOf(t.team);
  const f = C.teamFacts(t.team, heroes, byId);
  const mem = C.teamMembers(heroes, t.team).slice().sort((a, b) => a.name.localeCompare(b.name, 'sl'));
  const facts = [
    `👥 ${f.n} ${liki(f.n)} · ${esc(f.universe)}`,
    f.from === f.to ? `📅 Prvi strip: ${f.from}` : `📅 Prvi stripi: ${f.from}–${f.to}`,
    f.universe.includes('Marvel') ? `🎬 V MCU: ${f.mcu} od ${f.n}` : '',
    f.star ? `⭐ Najbolj prepoznaven: ${esc(f.star.name)}` : '',
    f.nemesis ? `⚔️ Skupni nasprotnik: ${esc(f.nemesis.name)} (${f.nemesis.n} ${f.nemesis.n === 2 ? 'člana' : f.nemesis.n < 5 ? 'člani' : 'članov'})` : '',
  ].filter(Boolean);
  const mine = store.emblem() === t.team;
  return `<button type="button" class="mg-btn mg-btn--ghost mg-btn--small hdx-back">← Nazaj na zbirko</button>
    <article class="hdx-story${t.gold ? ' is-gold' : ''}" style="--tc:${s.color}">
      <div class="hdx-story__head"><span class="hdx-emb hdx-emb--lg" aria-hidden="true">${s.emoji}</span>
        <div><h3 class="hdx-story__t">${esc(t.team)}</h3><small>${t.n}/${t.of} odkritih${t.gold ? ' · 🥇 zlata ekipa' : ''}</small></div></div>
      <p class="hdx-story__txt">${s.story.map(esc).join(' ')}</p>
      <ul class="hdx-facts">${facts.map(x => `<li>${x}</li>`).join('')}</ul>
      <h4 class="hdx-story__h">Člani</h4>
      <div class="hdx-mems">${mem.map(h => `<button type="button" class="hdx-mem${C.isHolo(coll[h.id]) ? ' gold' : ''}" data-id="${esc(h.id)}">${token(h, 'sm')}<span>${esc(h.name)}</span><i aria-hidden="true">${C.TIER_ICON[coll[h.id]?.t ?? 0]}</i></button>`).join('')}</div>
      <button type="button" class="mg-btn ${mine ? 'mg-btn--ghost' : 'mg-btn--primary'} hdx-emblem" data-emblem="${esc(t.team)}" aria-pressed="${mine}">${mine ? `✓ Tvoj grb · odstrani` : `${s.emoji} Nastavi za moj grb`}</button>
    </article>`;
}

/**
 * Odpri Herodex (okno).
 * @param {{team?:string}} o team: takoj odpri zgodbo ekipe (gumb »Preberi« po odklepu)
 */
export async function open({ team = null } = {}) {
  if (!env) return;
  const { ui, heroes, byId, store } = env;
  scan({ silent: false });
  let f = { q: '', universe: '', team: '', medium: '', fame: '', stage: 'all', ...(S.load(FILTERS_KEY, {}) || {}) };
  f.q = '';
  let pal = null;
  const st = () => C.collectionStats(coll, heroes);
  const done = new Set(store.herodexMilestones());

  const headHtml = s => {
    const tp = C.teamProgress(coll, heroes);
    const open = tp.filter(t => t.unlocked).length;
    const small = s.byTeam.filter(x => !tp.some(t => t.team === x.team));
    const mine = store.emblem();
    return `<div class="hdx-top">
      <div class="hdx-prog"><div class="hdx-prog__n"><b>${s.found}</b><span>/ ${s.total}</span></div>
        <div class="hdx-prog__bar" role="progressbar" aria-valuemin="0" aria-valuemax="${s.total}" aria-valuenow="${s.found}" aria-label="Odkritih likov"><i style="width:${s.pct}%"></i></div>
        <div class="hdx-prog__pct">${s.pct} % zbirke · ✨ Holo karte <b>${s.gold}/${s.total}</b> · 📜 ${open}/${tp.length}</div></div>
      <div class="hdx-uni">${Object.entries(s.byUniverse).map(([u, x]) => `<span class="hdx-uni__i" style="--c:${UNI_COLOR[u]}">${esc(u)} <b>${x.n}/${x.of}</b></span>`).join('')}</div>
      <ol class="hdx-ms" aria-label="Mejniki">${C.MILESTONES.map(m => {
        const at = C.milestoneAt(m, s.total), ok = s.found >= at || done.has(m.key);
        return `<li class="${ok ? 'ok' : ''}" title="${m.at ? `${m.at} likov` : 'vsi liki'}: +${m.coins} 🪙, +${C.XP_MILESTONE} XP"><b>${m.at ?? 'vsi'}</b><small>${m.coins} 🪙</small></li>`;
      }).join('')}</ol>
      <div class="hdx-friends mg-small" id="hdxFriends"><span class="mg-muted">Prijatelji …</span></div>
    </div>
    <details class="hdx-teams"${S.load('herodle:herodex-teams-open', false) || team ? ' open' : ''}><summary>📜 Zgodbe ekip <b>${open}/${tp.length}</b>${tp.some(t => t.gold) ? ` · 🥇 ${tp.filter(t => t.gold).length}` : ''}</summary>
      <p class="mg-small mg-muted hdx-teams__note">Odkrij vse like ekipe in odkleni njeno zgodbo. Zaklenjeno ekipo izberi, da vidiš njene odkrite člane.</p>
      <div class="hdx-tgrid">${tp.map(t => teamCardHtml(t, mine)).join('')}</div>
      ${small.length ? `<div class="hdx-teams__l"><span class="mg-small mg-muted">Manjše ekipe:</span> ${small.map(t => `<button type="button" class="hdx-team${t.n === t.of ? ' full' : ''}" data-team="${esc(t.team)}">${esc(t.team)} <b>${t.n}/${t.of}</b></button>`).join('')}</div>` : ''}
    </details>`;
  };

  const filtersHtml = () => `<div class="hdx-filters">
      <input class="mg-input hdx-q" type="search" placeholder="Išči odkrite like …" aria-label="Iskanje" value="${esc(f.q)}">
      <select class="mg-input" data-f="universe" aria-label="Univerzum"><option value="">🌌 vsi</option><option>Marvel</option><option>DC</option></select>
      <select class="mg-input" data-f="team" aria-label="Ekipa"><option value="">👥 vse</option>${TEAMS.map(t => `<option>${esc(t)}</option>`).join('')}</select>
      <select class="mg-input" data-f="medium" aria-label="MCU / medij"><option value="">🎬 MCU: vse</option>${C.MEDIUM_FILTERS.map(m => `<option value="${m.id}">${esc(m.label)}</option>`).join('')}</select>
      <select class="mg-input" data-f="fame" aria-label="Prepoznavnost"><option value="">🌶️ vse</option>${[1, 2, 3].map(x => `<option value="${x}">${'🌶️'.repeat(x)} ${esc(FAME_LABEL[x])}</option>`).join('')}</select>
      <div class="mg-tabs hdx-stage" role="tablist" aria-label="Stopnja">${[['all', 'Vse'], ['found', 'Odkriti'], ['missing', 'Manjka'], ['holo', '✨ Holo']].map(([v, l]) => `<button type="button" class="mg-tab" role="tab" data-stage="${v}" aria-selected="${f.stage === v}">${l}</button>`).join('')}</div>
    </div>`;

  await ui.modal({
    title: '📖 Herodex',
    wide: true,
    html: `<div class="hdx"><div class="hdx-head"></div>${filtersHtml()}<div class="hdx-note mg-small mg-muted" aria-live="polite"></div><div class="hdx-grid"></div>
      <div class="hdx-detail" hidden></div></div>`,
    actions: [{ label: 'Zapri', value: null }],
    onOpen: box => {
      const $ = s => box.querySelector(s);
      const views = ['.hdx-grid', '.hdx-filters', '.hdx-head', '.hdx-note'];
      let back = null;   // kam vodi »Nazaj« iz dosjeja (zgodba ekipe ali zbirka)
      const drawHead = () => {
        $('.hdx-head').innerHTML = headHtml(st());
        $('.hdx-head').querySelectorAll('[data-team]').forEach(b => b.addEventListener('click', () => {
          f.team = f.team === b.dataset.team ? '' : b.dataset.team;
          syncInputs(); drawGrid();
        }));
        $('.hdx-head').querySelectorAll('[data-tc]').forEach(b => b.addEventListener('click', () => {
          const t = C.teamProgress(coll, heroes).find(x => x.team === b.dataset.tc);
          if (!t) return;
          if (t.unlocked) { showStory(t.team); return; }
          f.team = t.team; f.stage = 'all';
          syncInputs(); drawGrid();
          $('.hdx-grid').scrollIntoView?.({ behavior: reduced() ? 'auto' : 'smooth', block: 'start' });
        }));
        $('.hdx-head .hdx-teams').addEventListener('toggle', e => S.save('herodle:herodex-teams-open', e.target.open));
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
        if (f.stage === 'holo') note.push(`✨ Holo karte: ${C.holoCount(coll)}/${heroes.length} — lik dobi holo karto, ko ga v dnevnem načinu uganeš v največ 3 poskusih (🥇).`);
        if (r.hidden) note.push(`+ ${r.hidden} neodkritih likov ustreza filtru (neodkriti pokažejo samo univerzum).`);
        if (!r.cards.length && !r.hidden && !empty) note.push(f.stage === 'holo' ? 'Še nimaš holo karte, ki bi ustrezala filtru.' : 'Noben lik ne ustreza filtru.');
        $('.hdx-note').textContent = note.join(' ');
        $('.hdx-grid').innerHTML = r.cards.map(c => cardHtml(c, pal)).join('');
      };
      const showView = html => {
        const d = $('.hdx-detail');
        d.innerHTML = html;
        d.hidden = false;
        views.forEach(s => { $(s).hidden = true; });
        d.querySelector('.hdx-back').focus({ preventScroll: true });
        box.scrollTop = 0; box.querySelector('.mg-modal__body')?.scrollTo?.(0, 0);
        return d;
      };
      const showDetail = (id, from = null) => {
        const h = byId.get(id), e = coll[id];
        if (!h || !e) return;
        back = from;
        const d = showView(`<button type="button" class="mg-btn mg-btn--ghost mg-btn--small hdx-back">← ${from ? `Nazaj na ${esc(from)}` : 'Nazaj na zbirko'}</button>
          <p class="hdx-line"><span class="hdx-line__t">${C.isFound(e) ? C.TIER_ICON[e.t] : '👁️'}</span> ${esc(C.entryLine(e))}</p>
          ${heroCard(h, byId)}`);
        enrichCards(d);
        decorateCards(d);
        d.querySelector('.hdx-back').addEventListener('click', () => (back ? showStory(back) : hideDetail()));
      };
      const showStory = tm => {
        const t = C.teamProgress(coll, heroes).find(x => x.team === tm);
        if (!t || !t.unlocked) return;
        const d = showView(storyHtml(t));
        d.querySelector('.hdx-back').addEventListener('click', hideDetail);
        d.querySelectorAll('.hdx-mem[data-id]').forEach(b => b.addEventListener('click', () => showDetail(b.dataset.id, tm)));
        d.querySelector('[data-emblem]').addEventListener('click', () => {
          const mine = store.emblem() === tm;
          store.setEmblem(mine ? null : tm);
          ui.toast(mine ? 'Grb odstranjen.' : `${storyOf(tm).emoji} ${tm} je zdaj tvoj grb.`, { duration: 2600 });
          emit();
          showStory(tm);
        });
      };
      const hideDetail = () => {
        back = null;
        $('.hdx-detail').hidden = true; $('.hdx-detail').innerHTML = '';
        views.forEach(s => { $(s).hidden = false; });
        drawHead();
      };
      drawHead(); syncInputs(); drawGrid();
      holo.bindHolo(box);
      box.querySelector('.hdx-q').addEventListener('input', e => { f.q = e.target.value; drawGrid(); });
      box.querySelectorAll('select[data-f]').forEach(s => s.addEventListener('change', () => { f[s.dataset.f] = s.value; syncInputs(); drawGrid(); }));
      box.querySelectorAll('[data-stage]').forEach(b => b.addEventListener('click', () => { f.stage = b.dataset.stage; syncInputs(); drawGrid(); }));
      $('.hdx-grid').addEventListener('click', e => { const b = e.target.closest('[data-id]'); if (b) showDetail(b.dataset.id); });
      // palete kostumov (hints.js se naloži šele zdaj — kot pri kartici lika)
      palettes().then(m => { pal = m; if (box.isConnected) drawGrid(); });
      if (team) showStory(team);
    },
  });
}

/** Kratek povzetek za pomoč / statistiko. */
export function summary() {
  const s = C.collectionStats(coll, env?.heroes || []);
  const tp = C.teamProgress(coll, env?.heroes || []);
  return { found: s.found, total: s.total, pct: s.pct, gold: s.gold, teams: tp.filter(t => t.unlocked).length, teamsOf: tp.length };
}

