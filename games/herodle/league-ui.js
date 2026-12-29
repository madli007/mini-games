/* =====================================================================
   HERODLE — liga tedna 🏆 (prompt 71), prikaz: gumb z mestom, okno (ta / prejšnji teden), »+8 🏆 v Emoji« po rešitvi,
   prvak končanega tedna (nagrada enkrat prek sinhroniziranega 'league-wins'), krona 👑 ob imenu ves naslednji teden.
   Pravila in branje lestvice so v league.js.
   ===================================================================== */
import * as L from './league.js';
import { EVERY_MODE_IDS, modeIcon, modeLabel, addDays, fmtDate } from './logic.js';
import * as sound from './sound.js';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const names = l => (l.length > 1 ? `${l.slice(0, -1).join(', ')} in ${l[l.length - 1]}` : l[0] || '');
const range = w => `${fmtDate(w).replace(/ \d{4}$/, '')} – ${fmtDate(addDays(w, 6))}`;

/**
 * @param {{hub:any, ui:any, store:any, unlock:(k:string)=>any, today:()=>string, btn:HTMLElement, nameHint:(uid:string)=>string, onCrown?:()=>void}} host
 */
export function createLeague({ hub, ui, store, unlock, today, btn, nameHint, onCrown }) {
  const cur = () => L.mondayOf(today());
  const prev = () => addDays(cur(), -7);
  let now = null;             // zadnja lestvica tekočega tedna
  let crowned = new Set();    // prvaki prejšnjega tedna

  function drawBtn() {
    const me = now?.me;
    btn.innerHTML = `<span class="hd-lgb__i" aria-hidden="true">🏆</span><span><b>${me ? `${me.place}. mesto` : 'Liga'}</b><small>${me ? L.tock(me.points) : 'tedna'}</small></span>`;
    btn.setAttribute('aria-label', me ? `Liga tedna: ${me.place}. mesto, ${L.tock(me.points)}` : 'Liga tedna');
  }

  let seq = 0;
  async function refresh() {
    const my = ++seq;
    const lg = await L.fetchLeague(hub, cur(), today());
    if (my === seq) { now = lg; drawBtn(); }
    return lg;
  }

  /** Po rešenem dnevnem načinu (rezultat je že v lestvici): točke za trenutno mesto. */
  async function solved(mode) {
    try {
      const pts = (await refresh()).me?.today?.[mode] | 0;
      if (!pts) return;
      ui.toast(`+${pts} 🏆 v ${modeIcon(mode)} ${modeLabel(mode)}`, { duration: 3000 });
      await hub.reportEvent('herodle:league-points', 1, { times: pts });
    } catch (e) { console.warn('[herodle] liga', e); }
  }

  /** Zagon: krona prejšnjega tedna in nagrade za končane tedne, ki jih igralec še ni videl. */
  async function start() {
    btn.hidden = false;
    drawBtn();
    btn.addEventListener('click', open);
    refresh().catch(e => console.warn('[herodle] liga', e));
    const seen = new Map();
    const week = async w => { if (!seen.has(w)) seen.set(w, await L.fetchLeague(hub, w, today())); return seen.get(w); };
    try {
      if (prev() >= L.LEAGUE_FROM) {
        crowned = new Set(L.champions(await week(prev())));
        if (crowned.size) onCrown?.();
      }
      for (const w of L.unseenWeeks(today(), store.leagueSeen())) {
        const lg = await week(w);
        if (!lg.final) continue;
        store.markLeagueSeen(w);
        await reward(w, lg);
      }
    } catch (e) { console.warn('[herodle] liga', e); }
  }

  async function reward(w, lg) {
    const champs = L.champions(lg);
    if (L.onPodium(lg, hub.userId)) await unlock('liga-oder');
    if (champs.includes(hub.userId)) {
      if (!store.markLeagueWin(w)) return;
      const n = store.leagueWins().length;
      const { granted } = await hub.awardCoins(L.WIN_COINS, 'herodle-liga', `liga-${L.weekId(w)}`);
      for (const k of L.winAchievements(n)) await unlock(k);
      sound.fanfare();
      ui.winFx?.('confetti');
      await ui.modal({
        title: '🏆 Prvak lige',
        html: `<div class="hd-lgwin"><span aria-hidden="true">👑</span><h3>Zmagal si ligo tedna ${L.weekNo(w)}!</h3>
          <p>${L.tock(lg.me.points)} · ${lg.me.wins}× 🥇 med ${lg.players} igralci</p><p>${granted ? `+${granted} 🪙 in krona` : 'Krona'} ob imenu ves ta teden. Skupaj zmag: <b>${n}</b></p></div>`,
        actions: [{ label: 'Zapri', value: null }, { label: 'Poglej lestvico', value: 1, kind: 'primary' }],
      }).then(v => v && open(1));
    } else if (champs.length && w === prev()) {
      ui.toast(`Prvak prejšnjega tedna: ${names(lg.rows.filter(r => r.place === 1).map(r => r.nickname))}`, { icon: '👑', duration: 5000 });
    }
  }

  const crownHtml = uid => (crowned.has(uid) ? ' <span class="hd-crown" title="Prvak lige prejšnjega tedna" aria-label="Prvak lige prejšnjega tedna">👑</span>' : '');

  function table(lg, w) {
    if (!lg.rows.length) return '<div class="mg-empty">Ta teden še nihče nima točk. Reši dnevni način in začni!</div>';
    const row = r => `<li class="${r.user_id === hub.userId ? 'me' : ''}">
      <span class="hd-lg__p">${r.place}.</span><span class="hd-lg__w">${ui.who(r, 'sm')}${nameHint(r.user_id)}</span>
      <span class="hd-lg__n"><b>${r.points}</b><small>${r.wins}× 🥇</small></span>
      <span class="hd-lg__m">${EVERY_MODE_IDS.filter(m => r.modes?.[m]).map(m => `<i title="${esc(modeLabel(m))}: ${L.tock(r.modes[m])}">${modeIcon(m)} ${r.modes[m]}</i>`).join('')}</span></li>`;
    const mine = lg.me && !lg.rows.some(r => r.user_id === lg.me.user_id) ? `<li class="gap">…</li>${row(lg.me)}` : '';
    const champs = w >= L.LEAGUE_FROM ? lg.rows.filter(r => L.champions(lg).includes(r.user_id)).map(r => esc(r.nickname)) : [];
    return `${champs.length ? `<p class="hd-lg__c">👑 ${champs.length > 1 ? 'Prvaki' : 'Prvak'} tedna ${L.weekNo(w)}: <b>${names(champs)}</b></p>` : ''}
      <ol class="hd-lg__l">${lg.rows.map(row).join('')}${mine}</ol>
      ${w >= L.LEAGUE_FROM && lg.players < L.LEAGUE_MIN ? `<p class="mg-small mg-muted">Za prvaka tedna morajo igrati vsaj ${L.LEAGUE_MIN} igralci.</p>` : ''}`;
  }

  function open(tab = 0) {
    let active = tab === 1 ? 1 : 0;
    return ui.modal({
      title: '🏆 Liga tedna',
      wide: true,
      html: `<div class="hd-lg"><div class="mg-tabs" role="tablist"><button type="button" class="mg-tab" role="tab">Ta teden</button><button type="button" class="mg-tab" role="tab">Prejšnji teden</button></div>
        <p class="mg-small mg-muted hd-lg__r"></p><div class="hd-lg__b"></div>
        <p class="mg-small mg-muted">Vsak dnevni način šteje posebej: 1. mesto ${L.LEAGUE_POINTS[0]} točk, nato ${L.LEAGUE_POINTS.slice(1, 6).join(', ')}, 7.–10. mesto 2, vsak drug rešen način 1. Enak rezultat je isto mesto. Ob enakih točkah odloča več 1. mest, nato manj poskusov. Do polnoči se mesta še spreminjajo.</p></div>`,
      actions: [{ label: 'Zapri', value: null }],
      onOpen: el => {
        const tabs = [...el.querySelectorAll('.hd-lg .mg-tab')], body = el.querySelector('.hd-lg__b');
        const draw = async () => {
          const at = active, w = at ? prev() : cur();
          tabs.forEach((b, i) => b.setAttribute('aria-selected', i === at));
          el.querySelector('.hd-lg__r').textContent = `Teden ${L.weekNo(w)} · ${range(w)}`;
          body.innerHTML = '<div class="mg-empty"><span class="mg-spin"></span></div>';
          try {
            const lg = at ? await L.fetchLeague(hub, w, today()) : await refresh();
            if (at === active) body.innerHTML = table(lg, w);
          } catch (e) {
            console.warn('[herodle] liga', e);
            if (at === active) body.innerHTML = '<div class="mg-empty">Lige ni bilo mogoče naložiti.</div>';
          }
        };
        tabs.forEach((b, i) => b.addEventListener('click', () => { active = i; draw(); }));
        draw();
      },
    });
  }

  return { start, refresh, solved, open: () => open(0), crownHtml, shareLine: () => L.shareLine(now?.me) };
}
