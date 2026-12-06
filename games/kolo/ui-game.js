/* =====================================================================
   KAMNITO KOLO — DOM: naslovna slika, dosežki, tabela odsekov, rezultati, debug kartica.
   ===================================================================== */
import { C } from '../../shared/retro/palette.js';
import { drawText } from '../../shared/retro/font.js';
import { rect, disc, hashN } from '../../shared/retro/gfx.js';
import { drawKremen } from './draw.js';
import { SECTIONS } from './sections/index.js';
import * as BAL from './balance.js';
import { fmtTime, framesToMs } from './score.js';
import { WORLD_NAMES } from './draw2.js';

const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const fmt = n => Number(n || 0).toLocaleString('sl-SI');

export const ACH = [
  { key: 'prvi-metri', title: 'Prvi metri', icon: '🪨', desc: 'Končaj 1. odsek (Gozdna pot)' },
  { key: 'zelvji-most', title: 'Želvji most', icon: '🐢', desc: 'Prevozi Reko želv brez napake' },
  { key: 'skozi-temo', title: 'Skozi temo', icon: '🔦', desc: 'Prevozi Jamo brez napake' },
  { key: 'ubezal', title: 'Ubežal', icon: '🏃', desc: 'Prevozi Pobočje brez napake (valeči kamni)' },
  { key: 'zar', title: 'Žar je doma', icon: '🔥', desc: 'Premagaj Grabeža in vrni žar' },
  { key: 'brez-zavore', title: 'Brez zavore', icon: '⏩', desc: 'Končaj odsek, ne da bi pritisnil zavoro' },
  { key: 'cista-pot', title: 'Čista pot', icon: '✨', desc: 'Prevozi vseh 18 odsekov Poti brez izgube življenja' },
  { key: 'dnevni', title: 'Dnevna proga', icon: '📅', desc: 'Končaj dnevno progo' },
  { key: 'kolar', title: 'Kolar', icon: '🛞', desc: 'Prevozi 100 km skupaj' },
  { key: 'sadjar', title: 'Nabiralec', icon: '🍒', desc: 'V enem teku poberi 10 sadežev' },
  { key: 'mrazoklun', title: 'Ledeni prelaz', icon: '🧊', desc: 'Preženi Mrazokluna (konec 2. sveta)' },
  { key: 'zalet', title: 'Zalet', icon: '💥', desc: 'Razbij vse 3 Mrazoklunove stene v prvem poskusu' },
  { key: 'drsalec', title: 'Drsalec', icon: '⛸️', desc: 'Prevozi Zamrznjeno jezero brez napake' },
  { key: 'tarzan', title: 'Tarzan iz kamene dobe', icon: '🌿', desc: 'Prevozi Liane brez napake' },
  { key: 'koncni-zar', title: 'Končni žar', icon: '🔥', desc: 'Ujemi žar na Grabeževem vrhu (konec Poti)' },
  { key: 'drugi-krog', title: 'Drugi krog', icon: '🔁', desc: 'Prevozi tudi 2. krog Poti' },
  { key: 'zmagovalec-dirke', title: 'Zmagovalec dirke', icon: '🏁', desc: 'Zmagaj v dirki v živo z vsaj 3 igralci' },
  { key: 'lovec-ghostov', title: 'Lovec na ghoste', icon: '👻', desc: 'Na odseku premagaj ghosta prijatelja' },
];

/** Naslovna slika (pikselna): gore, gozd, Kremen na kamnitem kolesu. */
export function drawTitle(cv, f = 0, reduced = false) {
  const ctx = cv.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  const w = cv.width, h = cv.height;
  rect(ctx, C.blue, 0, 0, w, 24); rect(ctx, C.lblue, 0, 24, w, 30); rect(ctx, C.cyan, 0, 54, w, h - 54);
  for (let x = 0; x < w; x += 4) { const n = hashN(Math.floor(x / 40)), m = hashN(Math.floor(x / 40) + 1), t = (x % 40) / 40; rect(ctx, C.purple, x, Math.round(70 - (n * (1 - t) + m * t) * 30), 4, 40); }
  for (let i = 0; i < 9; i++) { const x = i * 40 + 6; rect(ctx, C.brown, x + 6, 58, 3, 24); disc(ctx, C.green, x + 7, 56, 9); }
  rect(ctx, C.lgreen, 0, 82, w, 2); rect(ctx, C.brown, 0, 84, w, h - 84);
  for (let x = 0; x < w; x += 7) rect(ctx, C.orange, x + Math.round(hashN(x) * 5), 88 + Math.round(hashN(x + 3) * 8), 2, 1);
  drawText(ctx, 'KAMNITO', 10, 8, C.yellow, { scale: 2, shadow: C.black });
  drawText(ctx, 'KOLO', 10, 26, C.yellow, { scale: 2, shadow: C.black });
  drawText(ctx, 'KREMEN PO SLEDEH GRABEŽA — 3 SVETOVI', 10, 46, C.white, { shadow: C.black });
  const kx = reduced ? 230 : 40 + ((f * 1.2) % (w + 40)) - 20;
  drawKremen(ctx, kx, 84, { x: reduced ? 0 : f * 1.2 * 64, air: 0, duck: 0 }, f);
  // kamen ob poti
  rect(ctx, C.grey, 280, 78, 10, 6); rect(ctx, C.lgrey, 282, 77, 5, 2);
}

export function renderAch(el, have) {
  el.innerHTML = ACH.map(a => `<div class="kl-ach__i ${have.has(a.key) ? 'is-on' : ''}" title="${esc(a.desc)}">
    <span style="font-size:22px">${a.icon}</span><div><b>${esc(a.title)}</b><small>${esc(a.desc)}</small></div></div>`).join('');
}

/** Tabela odsekov: najboljši čas brez napake, točke + statistika. */
export function renderSections(el, secs, stats, reach, boss, modern, fin = null) {
  el.innerHTML = `<table class="mg-table kl-sec"><thead><tr><th>#</th><th>Odsek</th><th class="mg-num">Čas</th><th class="mg-num">Točke</th></tr></thead><tbody>${SECTIONS.map(S => {
    const x = secs[S.n], open = S.n <= reach;
    const head = (S.n - 1) % 6 === 0 ? `<tr class="kl-world"><td colspan="4">Svet ${(S.n + 5) / 6 | 0}: ${esc(WORLD_NAMES[(S.n - 1) / 6 | 0].toLowerCase())}</td></tr>` : '';
    return `${head}<tr class="${open ? '' : 'kl-locked'}"><td>${S.n}.</td><td>${esc(S.name)}${S.boss ? ' ★' : ''}${open ? '' : ' 🔒'}${x?.c ? ' ✨' : ''}</td>
      <td class="mg-num">${x?.t ? fmtTime(framesToMs(x.t)) : '—'}</td><td class="mg-num">${x?.s ? fmt(x.s) : ''}</td></tr>`;
  }).join('')}</tbody></table>
  <p class="mg-small mg-muted" style="margin:8px 0 0">Tekov: ${fmt(stats.runs)} · prevoženo: ${fmt(Math.floor(stats.meters / 100) / 10)} km · odsekov: ${fmt(stats.sections)} · Grabež: ${boss ? 'premagan 🔥' : 'še ne'}${fin?.mraz ? ' · Mrazoklun pregnan 🧊' : ''}${fin?.zar ? ` · končni žar 🔥 (krogov: ${fin.rounds})` : ''}${modern ? ` · moderna: ${fmtTime(framesToMs(modern.t))} (${modern.falls} padcev)` : ''}</p>`;
}

/** Dodatni HTML za ui.results. */
export function resultsHtml(sum, extra = '') {
  const lv = sum.log.map(l => `<tr><td>${l.n}. ${esc(l.name)}</td><td class="mg-num">${fmtTime(framesToMs(l.frames))}</td><td class="mg-num">${l.clean ? '✨' : l.deaths + '×'}</td><td class="mg-num">+${fmt(l.sum)}</td></tr>`).join('');
  return `<div class="mg-stack" style="gap:6px">
    <p class="mg-center" style="margin:0">Odsek <b>${sum.section}</b> · končanih <b>${sum.sectionsDone}</b> · čas <b>${fmtTime(framesToMs(sum.frames))}</b> · padci <b>${sum.falls}</b> · ovir <b>${sum.passed}</b>${sum.fruits ? ` · sadežev <b>${sum.fruits}</b>` : ''}</p>
    ${lv ? `<table class="mg-table"><thead><tr><th>Odsek</th><th class="mg-num">Čas</th><th class="mg-num">Napake</th><th class="mg-num">Bonus</th></tr></thead><tbody>${lv}</tbody></table>` : ''}
    ${extra}</div>`;
}

/* ------------------------------------------------------------ ?debug=1 */
const SLIDERS = [
  ['Skok: trajanje (sl.)', BAL.JUMP, 'frames', 30, 60, 2], ['Skok: višina (px)', BAL.JUMP, 'height', 18, 40, 1],
  ['Sl. na tleh pred skokom', BAL.JUMP, 'minGround', 0, 12, 1], ['Buffer skoka (sl.)', BAL.JUMP, 'buffer', 0, 10, 1],
  ['Pospešek', BAL.SPEED, 'accel', 1, 8, 1], ['Klanec ±', BAL.SPEED, 'slope', 0, 48, 4],
  ['Valeči kamen: hitrost', BAL.OBS.boulder, 'speed', 100, 200, 4], ['Valeči kamen: zamik', BAL.OBS.boulder, 'behind', 80, 260, 10],
  ['Grabež: napad', BAL.BOSS, 'charge', 32, 128, 8], ['Grabež: tek (sl.)', BAL.BOSS, 'run', 100, 320, 10],
  ['Led: zamik zavore (sl.)', BAL.ICE, 'brakeDelay', 0, 30, 1], ['Zalet (sl. na 5.)', BAL.ZALET, 'frames', 20, 120, 5],
  ['Liana: največji kot', BAL.LIANA, 'maxDeg', 40, 85, 1], ['Gejzir: let (sl.)', BAL.LIFT, 'frames', 50, 110, 2],
  ['Mrazoklun: razdalja stene', BAL.MRAZ, 'wallDist', 250, 600, 10], ['Gnezdo: napad', BAL.NEST, 'charge', 48, 128, 8],
  ['2. krog: pospešek ovir %', BAL.ROUND, 'step', 0, 40, 5],
];

/** Debug: odsek in položaj (preskok na šefa), hitrost ×0,5/×1/×2, nesmrtnost, hitboxi, loki skoka, seme, balance.js. */
export function renderDebug(el, onPlay) {
  el.classList.remove('mg-hidden');
  el.innerHTML = `<h2 class="mg-title" style="margin:0">Debug</h2>
    <div class="mg-row" style="flex-wrap:wrap;gap:8px">
      <select class="mg-select" id="dbSec">${SECTIONS.map(S => `<option value="${S.n}">${S.n}. ${esc(S.name)} (${S.length} px)</option>`).join('')}<option value="0">Dnevna proga</option></select>
      <label class="mg-small">Položaj <input class="mg-input" id="dbAt" type="number" min="0" max="20000" step="100" value="0" style="width:90px"> px</label>
      <select class="mg-select" id="dbSpeed"><option value="0.5">×0,5</option><option value="1" selected>×1</option><option value="2">×2</option></select>
      <input class="mg-input" id="dbSeed" value="debug" aria-label="Seme" style="width:120px">
      <label class="mg-check"><input type="checkbox" id="dbGod"> <span>Nesmrtnost</span></label>
      <label class="mg-check"><input type="checkbox" id="dbBox"> <span>Hitboxi</span></label>
      <label class="mg-check"><input type="checkbox" id="dbArc" checked> <span>Loki skoka</span></label>
      <button class="mg-btn mg-btn--cyan" id="dbPlay">Igraj</button>
      <button class="mg-btn" id="dbBoss">Na šefa</button>
      <button class="mg-btn" id="dbBot">Bot igra</button>
      <button class="mg-btn" id="dbMap">Zemljevid (po odseku)</button>
      <button class="mg-btn" id="dbEnd">Zaključek + špica</button>
      <button class="mg-btn" id="dbRound">2. krog (od odseka)</button>
    </div>
    <p class="mg-small" style="margin:0">Dolžina skoka po stopnjah: ${[1, 2, 3, 4, 5].map(g => `${g} → ${BAL.jumpLength(g)} px`).join(' · ')}</p>
    <div class="kl-dbg">${SLIDERS.map(([label, , k, min, max, step], i) => `<label>${esc(label)}<input type="range" min="${min}" max="${max}" step="${step}" data-i="${i}"><output id="dbo${i}"></output></label>`).join('')}</div>
    <p class="mg-small mg-muted" style="margin:0">Drsniki spremenijo <code>balance.js</code> v pomnilniku. Debug teki ne dajejo nagrad.</p>`;
  for (const inp of el.querySelectorAll('input[type=range]')) {
    const [, obj, k] = SLIDERS[+inp.dataset.i];
    inp.value = obj[k];
    const out = el.querySelector('#dbo' + inp.dataset.i);
    out.textContent = obj[k];
    inp.addEventListener('input', () => { obj[k] = +inp.value; out.textContent = inp.value; });
  }
  const get = () => {
    const n = +el.querySelector('#dbSec').value;
    const at = +el.querySelector('#dbAt').value || 0;
    return {
      mode: n ? 'vadba' : 'dnevna', start: n || 1, speed: +el.querySelector('#dbSpeed').value, seed: el.querySelector('#dbSeed').value || 'debug',
      god: el.querySelector('#dbGod').checked, hitboxes: el.querySelector('#dbBox').checked, arcs: el.querySelector('#dbArc').checked,
      skipTo: at > 0 ? at : null, inf: true,
    };
  };
  el.querySelector('#dbPlay').onclick = () => onPlay(get());
  el.querySelector('#dbBoss').onclick = () => onPlay({ ...get(), skipTo: 99999 });
  el.querySelector('#dbBot').onclick = () => onPlay({ ...get(), bot: true });
  el.querySelector('#dbMap').onclick = () => onPlay({ ...get(), special: 'map', skipTo: null });
  el.querySelector('#dbEnd').onclick = () => onPlay({ ...get(), special: 'ending', skipTo: null });
  el.querySelector('#dbRound').onclick = () => onPlay({ ...get(), special: 'round2', skipTo: null });
}
