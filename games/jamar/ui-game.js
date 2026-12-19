/* =====================================================================
   JAMAR — deli menija in rezultatov (HTML): kartice nivojev, dosežki, tabela teka, ?debug=1.
   ===================================================================== */
import { ui } from '../../shared/hub.js';
import { gameAch } from '../../shared/achievements.js';
import { B, DEFAULTS, LETTERS, resetBalance } from './balance.js';
import { bits } from './sim.js';
import { fmtTime, framesToMs, MEDALS, MEDAL_ICON } from './score.js';

const esc = ui.esc;
export const ACH = gameAch('jamar');
export const fmt = n => Math.floor(n).toLocaleString('sl-SI');

export function renderAch(el, have) {
  el.innerHTML = ACH.map(a => `<div class="jm-ach__i ${have.has(a.key) ? 'is-on' : ''}" title="${esc(a.desc)}"><span>${a.icon}</span><div><b>${esc(a.title)}</b><small>${esc(a.desc)}</small></div></div>`).join('');
}

/** Kartice nivojev; levels: [{ id, name, par, secrets, n }], rec: { id: zapis }, reach: koliko jih je odklenjenih. */
export function renderLevels(el, levels, rec, reach, hasGhost) {
  el.innerHTML = levels.map((L, i) => {
    const r = rec[L.id], open = i < reach;
    return `<div class="jm-lv ${open ? '' : 'is-locked'}">
      <div class="jm-lv__h"><span class="mg-badge">${L.id}</span><b>${esc(L.name)}</b><span class="jm-lv__m" title="${r?.m ? MEDALS[r.m - 1] : 'še brez medalje'}">${open ? (r?.m ? MEDAL_ICON[MEDALS[r.m - 1]] : '') + (r?.f ? '💯' : '') : '🔒'}</span></div>
      <div class="jm-lv__s"><span>⏱ ${r?.t ? fmtTime(framesToMs(r.t)) : '–'}</span><span>★ ${r?.s ? fmt(r.s) : '–'}</span><span>🥈 ${L.par.silver} s · 🥇 ${L.par.gold} s</span></div>
      <div class="jm-lv__s"><span>Skrivnosti ${bits(r?.x || 0)}/${L.secrets}</span><span class="jm-lt" aria-label="Najdene črke: ${bits(r?.l || 0)} od 5">${LETTERS.split('').map((c, k) => `<i class="${(r?.l || 0) & (1 << k) ? 'on' : ''}">${c}</i>`).join('')}</span></div>
      <div class="jm-lv__b"><button class="mg-btn mg-btn--small" data-lv="${L.id}" ${open ? '' : 'disabled'}>Igraj</button>${hasGhost(L.id) ? `<button class="mg-btn mg-btn--ghost mg-btn--small" data-rep="${L.id}" aria-label="Predvajaj moj najhitrejši tek">▶ Posnetek</button>` : ''}</div>
    </div>`;
  }).join('');
}

/** Primerjava časov z ghosti ob cilju. */
export function ghostTable(ghosts, frames) {
  if (!ghosts.length) return '';
  const rows = [...ghosts.map(g => ({ n: g.who === 'me' ? 'Moj prejšnji tek' : g.name, f: g.rep.frames, c: g.color })), { n: 'Ta tek', f: frames, me: true }].sort((a, b) => a.f - b.f);
  return `<table class="mg-table jm-res"><tbody>${rows.map((r, i) => `<tr class="${r.me ? 'mg-me' : ''}"><td class="mg-rank">${i + 1}.</td><td>${r.me ? '🏏' : '👻'} <span${r.c ? ` style="color:${r.c}"` : ''}>${esc(r.n)}</span></td><td class="mg-num">${fmtTime(framesToMs(r.f))}</td></tr>`).join('')}</tbody></table>`;
}
/** Tabela odigranih nivojev enega teka. */
export function resultsHtml(list, extra = '') {
  return `${extra}<table class="mg-table jm-res"><thead><tr><th>Nivo</th><th class="mg-num">Hrana</th><th class="mg-num">Čas</th><th class="mg-num">Skriv.</th><th class="mg-num">Črke</th><th></th></tr></thead><tbody>${list.map(r => `<tr>
    <td>${r.round === 2 ? '<b>2.</b> ' : ''}${esc(r.name)}</td><td class="mg-num">${r.bonus ? r.food : `${r.food}/${r.quota}`}</td><td class="mg-num">${r.bonus ? '–' : fmtTime(framesToMs(r.frames))}</td>
    <td class="mg-num">${r.bonus ? '–' : `${r.secretsN}/${r.secretsAll}`}</td><td class="mg-num">${r.bonus ? '–' : `${r.lettersN}/5`}</td>
    <td>${r.won ? (MEDAL_ICON[r.medal] || '✓') + (r.full ? '💯' : '') : '✗'}</td></tr>`).join('')}</tbody></table>`;
}

const SLIDERS = [['runMax', 'Najvišja hitrost', 60, 180, 2], ['runAcc', 'Pospešek', 2, 24, 1], ['runFric', 'Drsenje (zaviranje)', 2, 40, 1], ['runTurn', 'Obrat', 4, 48, 1], ['airAcc', 'Nadzor v zraku', 1, 16, 1], ['jumpV', 'Odriv', 220, 460, 5], ['jumpCut', 'Rez skoka', 80, 340, 5], ['gravUp', 'Težnost gor', 6, 28, 1], ['gravDown', 'Težnost dol', 8, 36, 1], ['fallMax', 'Najhitrejši padec', 200, 600, 8], ['coyote', 'Coyote (sličice)', 0, 14, 1], ['buffer', 'Buffer (sličice)', 0, 14, 1], ['climbUp', 'Plezanje gor', 30, 140, 2], ['swingWind', 'Zamah: zagon', 1, 12, 1], ['swingAct', 'Zamah: aktivno', 2, 14, 1], ['swingRec', 'Zamah: povratek', 1, 20, 1], ['clubW', 'Domet kija', 8, 40, 1], ['pogoV', 'Odboj kija', 180, 480, 5], ['iframes', 'Neranljivost', 10, 120, 5]];

/** ?debug=1: nivo in mesto, hitrost, nesmrtnost, hitboxi, mreža, loki skoka, drsniki za balance.js. */
export function renderDebug(el, levels, onPlay) {
  el.classList.remove('mg-hidden');
  const chk = (id, t, on) => `<label class="mg-check"><input type="checkbox" id="${id}" ${on ? 'checked' : ''}> <span>${t}</span></label>`;
  el.innerHTML = `<h2 class="mg-title" style="margin:0">Debug</h2>
    <div class="mg-row" style="flex-wrap:wrap;gap:8px">
      <select class="mg-select" id="dbLv" style="width:auto">${levels.map(L => `<option value="${L.id}">${L.id} ${esc(L.name)} (${L.w} × ${L.h})</option>`).join('')}</select>
      <label class="mg-small">x <input class="mg-input" id="dbX" type="number" min="0" style="width:80px" placeholder="start"></label>
      <label class="mg-small">y <input class="mg-input" id="dbY" type="number" min="0" style="width:80px"></label>
      <select class="mg-select" id="dbSpeed" style="width:auto"><option value="0.5">×0,5</option><option value="1" selected>×1</option><option value="2">×2</option></select>
      ${chk('dbGod', 'Nesmrtnost', 1)}${chk('dbBox', 'Hitboxi', 1)}${chk('dbGrid', 'Mreža')}${chk('dbArc', 'Loki skoka')}${chk('dbQuota', 'Polna kvota')}${chk('dbR2', '2. krog')}${chk('dbUp', 'Vse nadgradnje')}
      <label class="mg-small">dan <input class="mg-input" id="dbDay" type="date" style="width:150px"></label>
      <button class="mg-btn mg-btn--cyan" id="dbPlay">Igraj</button><button class="mg-btn" id="dbBoss">Na šefa</button><button class="mg-btn" id="dbDemo">Skriptna rešitev</button><button class="mg-btn mg-btn--ghost" id="dbTrade">Menjalec (+500 🍖)</button>
      <select class="mg-select" id="dbStory" style="width:auto" aria-label="Prizor zgodbe"><option value="">Zgodba …</option>${['uvod', 'jama', 'led', 'vulkan', 'brlog', 'konec+spica', 'drugi', 'zmaga2'].map(k => `<option>${k}</option>`).join('')}</select>
    </div>
    <div class="jm-dbg">${SLIDERS.map(([k, t, a, b, st]) => `<label>${t}<input type="range" min="${a}" max="${b}" step="${st}" data-k="${k}"><output id="dbo-${k}"></output></label>`).join('')}</div>
    <div class="mg-row"><button class="mg-btn mg-btn--small" id="dbCopy">Kopiraj kot JSON</button><button class="mg-btn mg-btn--ghost mg-btn--small" id="dbReset">Privzete vrednosti</button></div>
    <p class="mg-small mg-muted" style="margin:0">x, y sta ploščici. Drsniki spremenijo <code>balance.js</code> samo v pomnilniku in samo za debug teke; ti ne dajejo nagrad in zapisov.</p>`;
  const $ = s => el.querySelector(s), sel = { ...DEFAULTS };
  const paint = () => { for (const i of el.querySelectorAll('[data-k]')) { i.value = sel[i.dataset.k]; $('#dbo-' + i.dataset.k).textContent = sel[i.dataset.k]; } };
  for (const i of el.querySelectorAll('[data-k]')) i.oninput = () => { sel[i.dataset.k] = +i.value; $('#dbo-' + i.dataset.k).textContent = i.value; };
  paint();
  $('#dbReset').onclick = () => { Object.assign(sel, DEFAULTS); resetBalance(); paint(); };
  $('#dbCopy').onclick = async () => {
    const t = JSON.stringify(sel, null, 1);
    try { await navigator.clipboard.writeText(t); ui.toast('Kopirano.', { icon: '📋' }); } catch { ui.modal({ title: 'balance.js', html: `<textarea class="mg-input" rows="14" style="width:100%">${esc(t)}</textarea>` }); }
  };
  const go = o => {
    Object.assign(B, sel);
    const num = id => ($(id).value === '' ? null : +$(id).value);
    onPlay({ id: $('#dbLv').value, x: num('#dbX'), y: num('#dbY'), speed: +$('#dbSpeed').value, god: $('#dbGod').checked, quota: $('#dbQuota').checked, round: $('#dbR2').checked ? 2 : 1, up: $('#dbUp').checked, day: $('#dbDay').value, debug: { hitboxes: $('#dbBox').checked, grid: $('#dbGrid').checked, arcs: $('#dbArc').checked }, ...o });
  };
  $('#dbPlay').onclick = () => go({});
  $('#dbBoss').onclick = () => go({ boss: true });
  $('#dbDemo').onclick = () => go({ demo: true });
  $('#dbTrade').onclick = () => go({ trader: true });
  $('#dbStory').onchange = e => { const k = e.target.value; e.target.value = ''; if (k) go({ story: k }); };
}
