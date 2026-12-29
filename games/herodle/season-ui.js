/* =====================================================================
   HERODLE — sezone 🗓️ (prompt 71), prikaz: trak pod zavihki, okno sezone, nagrade stopenj, oznaka »lik teme«.
   Logika je v seasons.js. SP se vsakič izračunajo iz zgodovine (store.historyEntries), shranijo pa se v sinhroniziran
   zapis 'seasons' (obvelja več), da pretekle sezone ostanejo; nagrade so enkratne prek 'season-claimed'.
   ===================================================================== */
import * as SE from './seasons.js';
import { buildCategories } from './groups.js';
import * as sound from './sound.js';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const PARTS = { modes: '✅ rešeni dnevni načini', heroes: '🗓️ uganjeni liki teme', perfect: '🏆 popolni dnevi', groups: '👥 skupine teme', quests: '🎯 naloge sezone' };
const dni = n => (n <= 0 ? 'zadnji dan' : n % 100 === 1 ? `še ${n} dan` : `še ${n} dni`);
const medal = t => SE.TIERS.find(x => x.t === t)?.icon || '—';

/**
 * @param {{hub:any, ui:any, store:any, heroes:any[], herodex:any, unlock:(k:string)=>any, today:()=>string, bar:HTMLElement}} host
 */
export function createSeason({ hub, ui, store, heroes, herodex, unlock, today, bar }) {
  const labels = new Map();   // mesec → imena skupin teme (uganke Skupin povedo le ime, ne id-ja kategorije)
  const groupLabels = month => {
    if (!labels.has(month)) {
      const cats = new Set(SE.THEMES[month - 1].cats);
      labels.set(month, new Set(buildCategories(heroes).filter(c => cats.has(c.id)).map(c => c.label)));
    }
    return labels.get(month);
  };
  const current = () => SE.seasonOf(today());
  const idsOf = s => SE.themeIds(s.month, heroes);
  let last = null;

  function compute(s) {
    return SE.seasonPoints({
      season: s, today: today(), ids: idsOf(s), groupLabels: groupLabels(s.month), entries: store.historyEntries(), perfect: store.perfectDays(),
      hits: store.seasonHits(), fresh: store.seasonNew(), coll: herodex.collection(),
    });
  }

  /** Arhivske uganke tekočega meseca so bile zagotovo rešene v tej sezoni (tudi pred posodobitvijo igre). */
  function backfill(s) {
    const ids = idsOf(s);
    for (const { kind, date, game: g } of store.historyEntries()) {
      if (kind === 'a' && g?.solved && ids.has(g.heroId) && date >= s.from && date <= s.to) store.markSeasonHit(s.id, g.heroId);
    }
  }

  let claiming = Promise.resolve();
  function claim(s, tier) {
    for (const t of SE.dueTiers(s.id, tier, store.seasonClaimed())) {
      if (!store.markSeasonClaimed(`${s.id}:${t.t}`)) continue;
      claiming = claiming.then(async () => {
        try {
          // dnevna meja kovancev (hub) lahko nagrado zmanjša: pokaži, kar je res prišlo
          const got = t.coins ? (await hub.awardCoins(t.coins, 'herodle-sezona', `sezona-${s.id}-${t.t}`)).granted | 0 : 0;
          ui.toast(`${s.emoji} ${s.name}: ${t.icon} ${t.name}!${got ? ` +${got} 🪙` : t.coins ? '' : ' Okvir za avatar te čaka v trgovini.'}`, { duration: 5500 });
          if (t.t === 3) { sound.fanfare(); ui.winFx?.('stars'); await achievements(); }
        } catch (e) { console.warn('[herodle] sezona', e); }
      });
    }
  }
  async function achievements() { for (const k of SE.seasonAchievements(store.seasons())) await unlock(k); }

  function settle(s) {
    const r = compute(s);
    store.saveSeason(s.id, { sp: r.sp, tier: r.tier });
    // shranjena stopnja je lahko višja (druga naprava z daljšo zgodovino)
    const kept = store.seasons()[s.id];
    r.sp = Math.max(r.sp, kept?.sp | 0);
    r.tier = Math.max(r.tier, kept?.tier | 0);
    claim(s, r.tier);
    return r;
  }

  /** Preračunaj tekočo sezono in izriši trak. */
  function refresh() {
    const s = current();
    last = settle(s);
    const next = SE.TIERS.find(x => last.sp < x.at);
    bar.style.setProperty('--sc', s.color);
    bar.innerHTML = `<span class="hd-season__e" aria-hidden="true">${s.emoji}</span>
      <span class="hd-season__m"><span class="hd-season__t"><b>${esc(s.name)}</b><span>${last.sp}/${(next || SE.TIERS[2]).at} SP ${next ? next.icon : '✓'}</span></span>
      ${track(last.sp)}<small>${last.tier ? `${medal(last.tier)} doseženo · ` : ''}${dni(SE.daysLeft(s, today()))}</small></span>`;
    bar.setAttribute('aria-label', `Sezona ${s.name}: ${last.sp} sezonskih točk, ${dni(SE.daysLeft(s, today()))}. Odpri okno sezone.`);
    return last;
  }

  const track = sp => `<span class="hd-track" aria-hidden="true"><i style="width:${Math.min(100, Math.round(100 * sp / SE.GOLD_AT))}%"></i>${SE.TIERS.map(t => `<em class="${sp >= t.at ? 'on' : ''}" style="left:${100 * t.at / SE.GOLD_AT}%">${t.icon}</em>`).join('')}</span>`;

  /** Zagon: dopolni zgodovino, dokončaj prejšnjo sezono (nagrade, zamrznjen rezultat), izriši tekočo. */
  function start() {
    backfill(current());
    const p = SE.prevSeason(current());
    if (p) settle(p);
    refresh();
    bar.hidden = false;
    claiming = claiming.then(achievements).catch(() => {});
  }

  /** Rešen lik (dnevno, arhiv ali vadba): zabeleži lik teme in sporoči nalogo. */
  async function heroSolved(heroId, { extra = false } = {}) {
    const s = current();
    if (!heroId || !idsOf(s).has(heroId)) return;
    if (extra && !store.markSeasonHit(s.id, heroId)) return;
    if (extra) refresh();
    await hub.reportEvent('herodle:season-hero', 1);
  }
  /** Novi liki v Herodexu (naloga »Odkrij 3 nove like teme«). */
  function heroesFound(list) {
    const s = current(), ids = idsOf(s);
    let n = 0;
    for (const id of list) if (ids.has(id) && store.markSeasonNew(s.id, id)) n++;
    if (n) refresh();
  }

  /** Kartice »Dosje razkrit« (samo razkriti liki) dobijo oznako teme. */
  function tagCards(root = document) {
    for (const card of root.querySelectorAll('.hd-card:not([data-season])')) {
      const s = current();
      card.dataset.season = '1';
      if (!idsOf(s).has(card.querySelector('[data-more]')?.dataset.more)) continue;
      card.querySelector('.hd-card__fame')?.insertAdjacentHTML('afterend', `<div class="hd-card__season" style="--sc:${s.color}" title="Sezona: ${esc(s.name)}">🗓️ lik teme ${s.emoji}</div>`);
    }
  }

  function open() {
    const s = current(), r = refresh(), ids = idsOf(s), coll = herodex.collection();
    const got = [...ids].filter(id => coll[id]?.t >= 1).length;
    const claimed = store.seasonClaimed();
    const past = Object.entries(store.seasons()).filter(([id, x]) => id < s.id && x.sp > 0).sort((a, b) => (a[0] < b[0] ? 1 : -1));
    return ui.modal({
      title: `${s.emoji} ${s.name}`,
      wide: true,
      html: `<div class="hd-sw" style="--sc:${s.color}">
        <p class="hd-sw__d">${esc(s.desc)}</p>
        <div class="hd-sw__sp"><b>${r.sp} SP</b><span>${dni(SE.daysLeft(s, today()))}</span></div>
        ${track(r.sp)}
        <ul class="hd-sw__tiers">${SE.TIERS.map(t => `<li class="${r.tier >= t.t ? 'on' : ''}"><i>${t.icon}</i><b>${t.at} SP</b><span>${t.coins ? `${t.coins} 🪙` : `dosežek in okvir ${s.emoji}`}</span>${claimed.includes(`${s.id}:${t.t}`) ? '<small>prevzeto ✓</small>' : ''}</li>`).join('')}</ul>
        <h3 class="hd-sub">Naloge sezone</h3>
        <ul class="hd-sw__q">${r.quests.map(q => `<li class="${q.done ? 'on' : ''}"><span>${q.done ? '✅' : '🎯'} ${esc(q.text)}</span><b>${q.n}/${q.target}</b><small>+${SE.SP.QUEST} SP</small></li>`).join('')}</ul>
        <h3 class="hd-sub">Kako zbiraš točke</h3>
        <ul class="hd-sw__p">${Object.entries(PARTS).map(([k, t]) => `<li><span>${t}</span><b>${r.parts[k]} SP</b></li>`).join('')}</ul>
        <p class="mg-small mg-muted">Rešen dnevni način +${SE.SP.MODE}, uganjen lik teme +${SE.SP.HERO} (tudi arhiv in vadba: vsak lik enkrat, največ ${SE.EXTRA_HERO_MAX}), popolni dan +${SE.SP.PERFECT}, Skupine s skupino teme +${SE.SP.GROUP}.</p>
        <p>📖 Liki teme v tvojem Herodexu: <b>${got}/${ids.size}</b></p>
        ${past.length ? `<h3 class="hd-sub">Pretekle sezone</h3><ul class="hd-sw__p">${past.map(([id, x]) => { const o = SE.seasonOf(`${id}-01`); return `<li><span>${o.emoji} ${esc(o.name)} ${id.slice(0, 4)}</span><b>${medal(x.tier)} ${x.sp} SP</b></li>`; }).join('')}</ul>` : ''}
      </div>`,
      actions: [{ label: 'Zapri', value: null }],
    });
  }
  bar.addEventListener('click', open);

  return { start, refresh, open, heroSolved, heroesFound, tagCards };
}
