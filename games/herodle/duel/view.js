/* =====================================================================
   HERODLE — dvoboj: HTML gradniki (brez stanja in omrežja).
   Nikjer imen likov drugih igralcev: le barve in število odprtih namigov.
   ===================================================================== */
import { plural } from '../../../shared/util.js';
import { POOLS, poolLabel, pluralPoskus } from '../logic.js';
import { token } from '../search.js';
import { heroCard } from '../bonus.js';
import { DUEL_MODES, ROUNDS, LIMITS, limitText, modeOf, openHints, isFinished, inRound, standings, fmtSec, participants } from './logic.js';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const points = n => plural(n, 'točka', 'točki', 'točke', 'točk');

/** Nastavitve: host izbira, ostali gledajo (v živo). */
export function cfgPanel(cfg, edit) {
  const seg = (key, label, opts) => `<div class="hd-dl__set"><span class="mg-label">${label}</span><div class="hd-prac__opts" role="group" aria-label="${label}">${opts.map(([v, t]) =>
    `<button type="button" class="hd-prac__opt" data-k="${key}" data-v="${v}" aria-pressed="${String(cfg[key]) === String(v)}"${edit ? '' : ' disabled'}>${t}</button>`).join('')}</div></div>`;
  return `<h2 class="hd-h">Nastavitve dvoboja</h2>
    ${seg('mode', 'Način', DUEL_MODES.map(m => [m.id, `<span aria-hidden="true">${m.icon}</span> ${esc(m.label)}`]))}
    ${seg('pool', 'Liki', POOLS.map(p => [p.id, esc(p.label)]))}
    ${seg('rounds', 'Število rund', ROUNDS.map(n => [n, n]))}
    ${seg('limit', 'Čas za rundo', LIMITS.map(l => [l, limitText(l)]))}
    ${edit ? '' : '<p class="mg-small mg-muted">Nastavitve izbira host.</p>'}`;
}

export const statusText = p => {
  if (p?.solved) return `✓ uganil v ${p.guesses}`;
  if (p?.gaveUp) return '🏳️ obupal';
  if (p?.lost) return '✗ ni uganil';
  return p?.guesses ? `${p.guesses} ${pluralPoskus(p.guesses)}` : 'razmišlja …';
};

/** Mini mreža: Klasika = barvne vrstice, Emoji/Dosje = kvadratki in odprti namigi. */
export function miniGrid(cfg, p, max) {
  const rs = p?.results || [];
  const row = r => `<span class="hd-mg__row">${[...r].map(c => `<i class="c-${c}"></i>`).join('')}</span>`;
  if (cfg.mode !== 'klasika') {
    return `<div class="hd-mg hd-mg--hint"><span class="hd-mg__hint" title="Odprti namigi">💡 ${openHints(cfg, p)}</span>${row(rs.slice(-10))}</div>`;
  }
  const cut = Math.max(0, rs.length - max);
  const n = rs.length ? [...rs.at(-1)].filter(c => c === 'g').length : 0;
  return `<div class="hd-mg" role="img" aria-label="${rs.length ? `Zadnji poskus: ${n} pravilnih od ${rs.at(-1).length}` : 'Še brez poskusov'}">${cut ? `<span class="hd-mg__more">+${cut}</span>` : ''}${rs.slice(-max).map(row).join('')}</div>`;
}

/** Kartice igralcev (vrstica na telefonu, velika mreža na TV-ju). who(id) → igralec s kozmetiko. */
export function playerCards(G, { ui, me, who, tv }) {
  const list = standings(G).sort((a, b) => (b.id === me) - (a.id === me));
  return list.map(s => {
    const plays = s.player.from <= G.round, p = G.prog[s.id];
    const cls = s.player.left ? 'left' : p?.solved ? 'ok' : isFinished(p) ? 'no' : '';
    return `<article class="hd-pc ${cls}${s.id === me ? ' me' : ''}">
      <div class="hd-pc__top">${ui.who(who(s.id), tv ? '' : 'sm', { title: false, link: false })}<b class="hd-pc__pts" title="Točke">${s.pts}</b></div>
      ${miniGrid(G.cfg, plays ? p : null, tv ? 7 : 4)}
      <div class="hd-pc__st">${s.player.left ? 'odšel' : !plays ? 'od naslednje runde' : G.phase === 'count' ? 'pripravljen' : statusText(p)}</div>
    </article>`;
  }).join('');
}

/** Lestvica (med rundami in na koncu). last: prikaži zadnjo rundo. */
export function table(G, { ui, me, who, last = true }) {
  const h = last ? G.hist.at(-1) : null;
  return `<table class="mg-table hd-dl__table"><thead><tr><th></th><th>Igralec</th>${h ? '<th class="mg-num">Runda</th><th class="mg-num">+</th>' : '<th class="mg-num">Rešenih</th>'}<th class="mg-num">Točke</th></tr></thead><tbody>${standings(G).map(s => {
    const r = h?.r[s.id];
    return `<tr class="${s.id === me ? 'mg-me' : ''}${s.player.left ? ' left' : ''}"><td class="mg-rank">${s.rank}.</td>
      <td>${ui.who(who(s.id), 'sm', { title: false, link: false })}${s.player.left ? ' <span class="mg-badge">odšel</span>' : ''}</td>
      ${h ? `<td class="mg-num">${!r ? '—' : r.s ? `${r.g} ${pluralPoskus(r.g)}<small> ${fmtSec(r.ms)}</small>` : '✗'}</td><td class="mg-num hd-dl__plus">${r?.p ? '+' + r.p : r ? '0' : ''}</td>` : `<td class="mg-num">${s.solved}/${G.hist.length}</td>`}
      <td class="mg-num"><b>${s.pts}</b></td></tr>`;
  }).join('')}</tbody></table>`;
}

export const revealHero = (hero, byId) => `<div class="hd-dl__hero">${heroCard(hero, byId)}</div>`;

export const awardsHtml = (list, { ui, who }) => (list.length ? `<div class="hd-aw">${list.map(a => `<div class="hd-aw__i"><span class="hd-aw__ic" aria-hidden="true">${a.icon}</span><div><b>${esc(a.title)}</b>
  <div class="hd-aw__who">${a.ids.map(id => ui.who(who(id), 'sm', { title: false, link: false })).join('')}</div><small>${esc(a.text)}</small></div></div>`).join('')}</div>` : '');

/** Kaj igralec vidi po svoji zadnji potezi, dokler drugi še igrajo (brez razkritja pri neuspehu). */
export function ownEnd(game, byId) {
  const n = game.guesses.length, hero = game.solved ? byId.get(game.heroId) : null;
  return `<section class="hd-endcard ${game.solved ? 'ok' : 'lost'}">
    <div class="hd-end__title">${game.solved ? `Uganil si v <b>${n}</b>!` : game.gaveUp ? 'Obupal si to rundo.' : 'Namigov je zmanjkalo.'}</div>
    ${hero ? `<div class="hd-end__hero">${token(hero, 'lg')}<b>${esc(hero.name)}</b></div>` : ''}
    <p class="mg-center mg-muted">${game.solved ? 'Ne izdaj ga! ' : 'Lik se razkrije ob koncu runde. '}Čakamo še ostale …</p></section>`;
}

export const roundTitle = G => `<b>Runda ${G.round}/${G.cfg.rounds}</b> <span>${modeOf(G.cfg).icon} ${esc(modeOf(G.cfg).label)} · ${esc(poolLabel(G.cfg.pool))}</span>`;
export const doneCount = G => {
  const l = inRound(G).filter(p => !p.left);
  return `${l.filter(p => isFinished(G.prog[p.id])).length}/${l.length}`;
};
export const resultRows = (G, who, xp, me) => participants(G).map(s => {
  const p = who(s.id);
  return { id: s.id, nickname: p.nickname, avatar: p.avatar, equipped: p.equipped || {}, scoreText: points(s.pts), xp: s.id === me ? xp : 0 };
});

/** Vstopni zaslon dvoboja. */
export function startScreen({ tv }) {
  return `<section class="hd-panel hd-dl__start">
    <h2 class="hd-status__no">Dvoboj 👥</h2>
    <p>2–10 igralcev hkrati ugiba <b>istega skritega junaka</b>, vsak na svojem telefonu. Manj poskusov je več točk (10, 7, 5, 3), pri enakem številu odloči čas.</p>
    <label class="mg-check"><input type="checkbox" id="dlTv" ${tv ? 'checked' : ''}><span>📺 <b>Ta zaslon je samo TV</b> (prikaz za vse, brez ugibanja)</span></label>
    <button type="button" class="mg-btn mg-btn--primary mg-btn--big mg-btn--block" id="dlCreate">Ustvari sobo</button>
    <form class="hd-dl__join" id="dlJoin" autocomplete="off">
      <input class="mg-input mg-input--code" id="dlCode" maxlength="4" autocapitalize="characters" spellcheck="false" placeholder="KODA" aria-label="Koda sobe (4 znaki)">
      <button class="mg-btn mg-btn--cyan" type="submit">Pridruži se</button>
    </form>
    <p class="mg-small mg-muted">Dvoboj ne vpliva na dnevne uganke, nize in lestvico.</p>
    <button type="button" class="mg-btn mg-btn--ghost mg-btn--small" id="dlBack">← Dnevne uganke</button>
  </section>`;
}
