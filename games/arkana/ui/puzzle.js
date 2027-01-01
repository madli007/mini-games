/* =====================================================================
   ARKANA — uganka dneva (zaslon): ena pripravljena poteza na dan, »zmagaj to potezo«.
   Prvi poskus šteje (rešeno/ne, čas → lestvica s semenom uganka:<dan>), nato vaja brez omejitev in »Pokaži rešitev«.
   Arhiv zadnjih 30 dni (brez lestvice). Deluje brez povezave; napredek gre v game_saves (cloud.js, slot »uganke«).
   Logika, zapis in reševalec: puzzle/logic.js. Nasprotnik se brani z reševalcem (najtrša obramba).
   ===================================================================== */
import { DuelView } from './board.js';
import { CARD } from '../cards/index.js';
import { esc } from './card.js';
import * as P from '../puzzle/logic.js';
import { keys } from '../cloud.js';
import * as S from '../../../shared/storage.js';
import * as SND from '../sound.js';

const LEVEL = { 1: 'Lahka', 2: 'Srednja', 3: 'Težka' };
const dateText = d => new Date(d + 'T12:00:00').toLocaleDateString('sl-SI', { weekday: 'long', day: 'numeric', month: 'long' });
const days = n => `${n} ${n === 1 ? 'dan' : n === 2 ? 'dneva' : 'dni'}`;
const name = x => CARD[x.split('/')[0]].name;

let A = null;
export function initPuzzle(api) { A = api; }
const K = () => keys.puzzle(A.hub.userId || 'anon');
const runKey = () => `arkana:ugrun:${A.hub.userId || 'anon'}`;
const load = () => P.checkPuzzleSave(S.load(K(), null)) || { days: {}, best: 0 };
export const puzzleSeed = day => 'uganka:' + day;

/** Podnapis gumba v meniju. */
export function puzzleBadge() {
  const t = A.hub.dailySeed(), d = load().days[t], n = P.streakOf(load(), t);
  if (!P.puzzleFor(t)) return 'Zmagaj v eni potezi';
  return (d?.r === 1 ? `Rešena ✓ ${P.fmtSec(d.ms / 1000)}` : d?.r === 0 ? 'Danes ni uspelo' : 'Zmagaj v eni potezi') + (n ? ` · 🔥 ${n}` : '');
}

export function puzzleHome() {
  const { hub, ui } = A;
  const today = hub.dailySeed(), z = P.puzzleFor(today), sv = load(), st = sv.days[today], n = P.streakOf(sv, today);
  const arch = P.archiveDays(today);
  A.show(`<section class="ak-screen mg-container ak-puz">
    <div class="mg-row" style="justify-content:space-between;flex-wrap:wrap;gap:8px"><div class="mg-row"><button class="mg-btn mg-btn--ghost mg-btn--small" data-back>← Meni</button><h2 class="ak-h2" style="margin:0">📅 Dnevni izziv: uganka</h2></div>
      <span class="mg-badge mg-badge--gold" title="Zaporedni dnevi, rešeni v prvem poskusu">🔥 Niz: ${days(n)} · najboljši ${sv.best}</span></div>
    <div class="mg-card mg-stack">
      <h3 class="mg-title" style="margin:0">${esc(dateText(today))}</h3>
      ${z ? `<p style="margin:0"><b>Zmagaj v tej potezi.</b> Vse karte so odkrite — vidiš tudi nasprotnikove zanke in obrnjena bitja. Nasprotnik se brani, kar najbolje zna.</p>
      <div class="mg-row" style="gap:6px;flex-wrap:wrap"><span class="mg-badge mg-badge--cyan">${LEVEL[z.lv]}</span><span class="mg-badge">vsaj ${z.len} dejanj</span><span class="mg-badge">nasprotnik: ${z.v} vitalnosti</span></div>
      ${st?.r == null ? `<p class="mg-small mg-muted" style="margin:0">Šteje samo prvi poskus; čas teče od začetka. Potem lahko vadiš, kolikor želiš.</p>
        <button class="mg-btn mg-btn--pink mg-btn--big" data-play>${st ? '▶ Nadaljuj prvi poskus' : '▶ Začni prvi poskus'}</button>`
        : `<p class="${st.r ? 'ak-ok' : 'ak-warn'}" style="margin:0">${st.r ? `Rešeno v prvem poskusu · ${P.fmtSec(st.ms / 1000)}` : 'Prvi poskus ni uspel. Jutri te čaka nova uganka.'}</p>
        <div class="mg-row" style="gap:8px;flex-wrap:wrap"><button class="mg-btn mg-btn--cyan" data-train="${today}">🔁 Vadi</button><button class="mg-btn mg-btn--ghost" data-sol="${today}">💡 Pokaži rešitev</button></div>`}` : '<p class="mg-muted">Za danes ni uganke.</p>'}
    </div>
    <div class="mg-card"><h3 class="mg-title" style="margin:0 0 8px">⏱ Današnja lestvica</h3><p class="mg-small mg-muted" style="margin:0 0 6px">Rešeno v prvem poskusu, najhitrejši prvi.</p><div data-lb></div></div>
    <div class="mg-card mg-stack"><h3 class="mg-title" style="margin:0">🗓 Arhiv</h3>
      ${arch.length ? `<p class="mg-small mg-muted" style="margin:0">Pretekle uganke so za vajo, brez lestvice.</p><div class="ak-arch">${arch.map(d => { const x = sv.days[d]; return `<button class="mg-btn mg-btn--ghost mg-btn--small" data-train="${d}" title="${esc(dateText(d))}">${+d.slice(8)}. ${+d.slice(5, 7)}. ${x?.r === 1 ? '✓' : x?.r === 0 ? '✗' : '·'}</button>`; }).join('')}</div>` : '<p class="mg-small mg-muted" style="margin:0">Arhiv se začne polniti jutri.</p>'}
    </div>
  </section>`);
  const R = A.app.querySelector('.ak-puz');
  ui.leaderboard(R.querySelector('[data-lb]'), { title: null, seed: puzzleSeed(today), period: 'all', periods: ['all'], limit: 10, format: s => P.fmtSec(P.secOf(s)) });
  R.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    SND.unlock(); SND.play('click');
    if (b.dataset.back != null) A.menu();
    if (b.dataset.play != null) play(today, { first: true });
    if (b.dataset.train) play(b.dataset.train, {});
    if (b.dataset.sol) solution(b.dataset.sol);
  });
}

function frame(day, label, buttons) {
  A.show(`<div class="ak-puzbar mg-container"><button class="mg-btn mg-btn--ghost mg-btn--small" data-b="home">← Uganka</button><b>${esc(label)} · ${+day.slice(8)}. ${+day.slice(5, 7)}.</b><span data-clock></span><span style="flex:1"></span>${buttons}</div><div data-duel></div>`);
  return A.app.querySelector('[data-duel]');
}
const ruleText = z => {
  const hid = [...(z.of || []).filter(x => x.endsWith('/x')), ...(z.os || [])].map(name);
  return `Zmagaj v tej potezi!${hid.length ? ` Nasprotnikove nastavljene karte: ${hid.join(', ')}.` : ' Nasprotnik nima obrnjenih kart.'}`;
};
const seats = bot => [
  { deck: [], name: A.hub.profile?.nickname || 'Ti', who: A.ui.who(A.hub.profile || { nickname: 'Ti' }, 'sm', { link: false }), eq: A.hub.profile?.equipped },
  { deck: [], name: 'Nasprotnik', who: '<span style="font-size:20px">🧩</span><b>Nasprotnik</b>', ...(bot ? { bot: 'mojster' } : {}) },
];

function play(day, { first = false, actions = [] }) {
  const z = P.puzzleFor(day);
  const run = first ? S.load(runKey(), null) : null;
  let acts = actions;
  let t0 = Date.now();
  if (first) {
    const sv = load();
    if (sv.days[day]?.r != null) { puzzleHome(); return; }
    if (sv.days[day]) t0 = sv.days[day].t0;
    else { sv.days[day] = { t0 }; S.save(K(), P.checkPuzzleSave(sv)); }
    if (run?.day === day && Array.isArray(run.actions)) acts = run.actions;
  }
  const root = frame(day, first ? 'Prvi poskus' : 'Vaja', first ? '' : '<button class="mg-btn mg-btn--ghost mg-btn--small" data-b="undo">↩ Nazaj</button><button class="mg-btn mg-btn--cyan mg-btn--small" data-b="again">↺ Od začetka</button><button class="mg-btn mg-btn--ghost mg-btn--small" data-b="sol">💡 Rešitev</button>');
  const solver = P.makeSolver();
  let over = false;
  const clock = setInterval(() => { const el = A.app.querySelector('[data-clock]'); if (!el || over) { clearInterval(clock); return; } if (first) el.textContent = `⏱ ${P.fmtSec((Date.now() - t0) / 1000)}`; }, 500);
  const end = async won => {
    if (over) return;
    over = true; clearInterval(clock);
    const ms = Date.now() - t0;
    if (first) { S.remove(runKey()); record(day, won, ms); }
    if (!won) SND.play('lose');
    await new Promise(r => setTimeout(r, 900));
    if (!A.app.contains(root)) return;
    const n = P.streakOf(load(), day);
    const v = await A.ui.modal({
      title: won ? '🧩 Rešeno!' : 'Ni uspelo',
      html: won ? `<p>${first ? `Prvi poskus, čas <b>${P.fmtSec(ms / 1000)}</b>. Niz: ${days(n)}.` : 'Uganka je rešena.'}</p>` : `<p>Nasprotnik je preživel potezo. ${first ? 'Prvi poskus je porabljen — zdaj lahko vadiš ali pogledaš rešitev.' : 'Poskusi drugače.'}</p>`,
      actions: [{ label: won ? 'Naprej' : '↺ Poskusi znova', value: won ? 'home' : 'again', kind: 'green' }, { label: '💡 Rešitev', value: 'sol' }, ...(won ? [] : [{ label: 'Uganka dneva', value: 'home' }])],
    });
    if (!A.app.contains(root)) return;
    if (v === 'again') play(day, {}); else if (v === 'sol') solution(day); else puzzleHome();
  };
  let view;
  try {
    view = new DuelView(root, {
      ui: A.ui, seed: 'uganka', state: P.puzzleState(z, ['Ti', 'Nasprotnik']), players: seats(true), mode: 'uganka', ruleText: ruleText(z), actions: acts, fast: A.settings().fast,
      botAction: s => P.bestMove(s, solver),
      onFast: v => A.saveSettings({ fast: v }),
      onAction: (list, s) => {
        if (first && s.winner == null) S.save(runKey(), { day, actions: list });
        if (s.winner == null && s.turn !== 5) { view.closed = true; end(false); }
      },
      onEnd: r => end(r.won),
    });
    A.setView(view);
    view.start();
  } catch (e) {
    console.warn('[arkana] uganka', e.message);
    S.remove(runKey());
    if (acts.length) { A.setView(null); play(day, { first }); return; }
    puzzleHome(); return;
  }
  A.app.querySelector('.ak-puzbar').addEventListener('click', e => {
    const b = e.target.closest('[data-b]')?.dataset.b;
    if (!b) return;
    SND.play('click');
    if (b === 'home') { over = true; puzzleHome(); }
    if (b === 'again') { over = true; play(day, {}); }
    if (b === 'sol') { over = true; solution(day); }
    if (b === 'undo') {
      const L = view.actions.slice();
      while (L.length && L[L.length - 1].p !== 0) L.pop();
      L.pop();
      over = true;
      play(day, { actions: L });
    }
  });
}

/** Prvi poskus končan: zapis, lestvica, kovanci, XP, naloga, dosežki. */
async function record(day, won, ms) {
  const { hub, unlock } = A;
  const sv = P.finishDay(load(), day, { won, ms });
  S.save(K(), sv);
  if (won) unlock('uganka');
  if (P.streakOf(sv, day) >= 7) unlock('uganka-7');
  try {
    if (won) await hub.submitScore(P.scoreOf(ms), { seed: puzzleSeed(day), meta: { ms: Math.round(ms) } });
    await hub.reportGame({ won, players: 1, daily: true });
    if (won) await hub.reportEvent('arkana:uganka', 1);
    await hub.awardXp(won ? 30 : 10, 'uganka dneva');
  } catch (e) { console.warn('[arkana] uganka hub', e); }
}

/** Predvajaj rešitev (glavna varianta) + zapis po korakih. Na voljo šele po prvem poskusu ali v arhivu. */
function solution(day) {
  const today = A.hub.dailySeed();
  if (day === today && load().days[today]?.r == null) { puzzleHome(); return; }
  const z = P.puzzleFor(day), s0 = P.puzzleState(z);
  const line = P.solutionLine(s0);
  const nm = u => (u === 'direct' ? 'neposredno' : CARD[s0.cards[u]?.id]?.name || '?');
  const step = a => ({
    summon: () => `prikliči ${nm(a.uid)}${a.tributes ? ` (daritev: ${a.tributes.map(nm).join(' + ')})` : ''}`, cast: () => `odigraj ${nm(a.uid)}${a.target ? ' → ' + nm(a.target) : ''}`,
    activate: () => `aktiviraj ${nm(a.uid)}${a.target ? ' → ' + nm(a.target) : ''}`, respond: () => `odzovi se: ${nm(a.uid)}${a.target ? ' → ' + nm(a.target) : ''}`, attack: () => `${nm(a.uid)} napade ${nm(a.target)}`,
    flip: () => `obrni ${nm(a.uid)}`, position: () => `${nm(a.uid)} v napad`, battle: () => 'v boj', pass: () => 'brez odziva',
  }[a.type] || (() => a.type))();
  const root = frame(day, 'Rešitev', '<button class="mg-btn mg-btn--cyan mg-btn--small" data-b="replay">⏪ Predvajaj znova</button><button class="mg-btn mg-btn--pink mg-btn--small" data-b="train">🔁 Vadi</button>');
  const list = document.createElement('ol');
  list.className = 'ak-sol mg-container mg-card';
  list.innerHTML = line.filter(a => !(a.type === 'pass')).map(a => `<li class="${a.p === 0 ? '' : 'mg-muted'}">${a.p === 0 ? '' : 'Nasprotnik: '}${esc(step(a))}</li>`).join('');
  root.after(list);
  const view = new DuelView(root, {
    ui: A.ui, seed: 'uganka', state: s0, players: seats(false), mode: 'replay', ruleText: ruleText(z), actions: line, fast: false,
    onQuit: () => puzzleHome(), onEnd: () => {},
  });
  A.setView(view);
  view.start();
  A.app.querySelector('.ak-puzbar').addEventListener('click', e => {
    const b = e.target.closest('[data-b]')?.dataset.b;
    if (!b) return;
    SND.play('click');
    if (b === 'home') puzzleHome(); if (b === 'replay') solution(day); if (b === 'train') play(day, {});
  });
}
