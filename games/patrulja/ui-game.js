/* =====================================================================
   LETALSKA PATRULJA — DOM: naslovna slika, dosežki, statistika, rezultati, debug kartica.
   ===================================================================== */
import { C } from '../../shared/retro/palette.js';
import { drawText } from '../../shared/retro/font.js';
import { sprite, rect, disc } from '../../shared/retro/gfx.js';
import * as SP from './sprites.js';
import { ENEMIES } from './enemies.js';
import { LEVELS } from './levels/index.js';
import * as BAL from './balance.js';

const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const fmt = n => Number(n || 0).toLocaleString('sl-SI');

export const ACH = [
  { key: 'prvi-let', title: 'Prvi let', icon: '✈️', desc: 'Končaj 1. nivo' },
  { key: 'velikan', title: 'Padec Velikana', icon: '💥', desc: 'Premagaj Velikana' },
  { key: 'trdnjava', title: 'Trdnjava v umiku', icon: '🏰', desc: 'Premagaj Letečo trdnjavo' },
  { key: 'ostrostrelec', title: 'Ostrostrelec', icon: '🎯', desc: '100 % sestreljenih na nivoju' },
  { key: 'nedotaknjen', title: 'Nedotaknjen', icon: '🛡️', desc: 'Končaj nivo brez zadetka' },
  { key: 'brez-salta', title: 'Brez salta', icon: '🧭', desc: 'Končaj šefovski nivo (4., 8., 12. ali 16.) brez salta' },
  { key: 'morski-orel', title: 'Morski orel', icon: '🦅', desc: 'Premagaj Morskega orla' },
  { key: 'finale', title: 'Konec armade', icon: '🏆', desc: 'Premagaj finale in končaj 16. nivo' },
  { key: 'drugi-krog', title: 'Drugi krog', icon: '🔁', desc: 'Začni 2. krog kampanje' },
  { key: 'krilni-par', title: 'Krilni par', icon: '🛩️', desc: 'Končaj nivo v co-opu, ne da bi kdo bil zadet' },
  { key: 'resitelj', title: 'Rešitelj', icon: '🛟', desc: 'V co-opu poberi značko rešitve za soigralca' },
  { key: 'zmagovalec-tekme', title: 'Zmagovalec tekme', icon: '🏁', desc: 'Zmagaj Patruljno tekmo s vsaj 3 igralci' },
  { key: 'eskadrilja', title: 'Eskadrilja', icon: '🛩️', desc: 'Oba spremljevalca in pahljača hkrati' },
  { key: 'dnevni', title: 'Dnevna patrulja', icon: '📅', desc: 'Končaj dnevni nivo' },
  { key: 'as', title: 'As Obalne patrulje', icon: '🏅', desc: '1000 sestrelov skupaj' },
];

/** Naslovna slika (pikselna): morje, otok s svetilnikom, Lastovka in formacija Os. */
export function drawTitle(cv, f = 0, reduced = false) {
  const ctx = cv.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  const w = cv.width, h = cv.height;
  rect(ctx, C.blue, 0, 0, w, h);
  for (let i = 0; i < 30; i++) rect(ctx, C.lblue, (i * 53 + (reduced ? 0 : f >> 1)) % w, (i * 37) % h, 3, 1);
  disc(ctx, C.yellow, 270, 74, 22); disc(ctx, C.green, 270, 74, 19); disc(ctx, C.lgreen, 266, 70, 8);
  rect(ctx, C.white, 270, 54, 3, 14); rect(ctx, C.red, 270, 58, 3, 3); rect(ctx, (f >> 4) & 1 || reduced ? C.yellow : C.orange, 270, 51, 3, 3);
  drawText(ctx, 'LETALSKA', 12, 12, C.yellow, { scale: 2, shadow: C.black });
  drawText(ctx, 'PATRULJA', 12, 32, C.yellow, { scale: 2, shadow: C.black });
  drawText(ctx, 'OBALNA PATRULJA PROTI', 12, 56, C.white, { shadow: C.black });
  drawText(ctx, 'ŠKRLATNI ARMADI', 12, 66, C.white, { shadow: C.black });
  const py = reduced ? 70 : 74 + Math.round(Math.sin(f * 0.05) * 3);
  ctx.drawImage(sprite('pt-lastovka', SP.LASTOVKA, SP.LASTOVKA_MAP), 200, py);
  for (let i = 0; i < 5; i++) ctx.drawImage(sprite('pt-osa:mark', SP.OSA, SP.OSA_MARK), 150 + i * 16, 8 + ((i + (reduced ? 0 : f >> 4)) % 2) * 3);
}

export function renderAch(el, have) {
  el.innerHTML = ACH.map(a => `<div class="pt-ach__i ${have.has(a.key) ? 'is-on' : ''}" title="${esc(a.desc)}">
    <span style="font-size:22px">${a.icon}</span><div><b>${esc(a.title)}</b><small>${esc(a.desc)}</small></div></div>`).join('');
}

/** Tabela najboljših po nivojih + statistika. */
export function renderLevels(el, levels, stats, reach) {
  el.innerHTML = `<table class="mg-table pt-lv"><thead><tr><th>#</th><th>Nivo</th><th class="mg-num">Točke</th><th class="mg-num">%</th></tr></thead><tbody>${LEVELS.map(L => {
    const x = levels[L.n], open = L.n <= reach;
    return `<tr class="${open ? '' : 'pt-locked'}"><td>${L.n}.</td><td>${esc(L.name)}${L.boss ? ' ★' : ''}${open ? '' : ' 🔒'}</td><td class="mg-num">${x ? fmt(x.s) : '—'}</td><td class="mg-num">${x ? x.p + ' %' : ''}</td></tr>`;
  }).join('')}</tbody></table>
  <p class="mg-small mg-muted" style="margin:8px 0 0">Tekov: ${fmt(stats.runs)} · sestrelov: ${fmt(stats.kills)} · nivojev: ${fmt(stats.levels)} · šefov: ${fmt(stats.bosses)}</p>`;
}

/** Dodatni HTML za ui.results: nivo, odstotek, sestreli po tipih, nivoji teka. */
export function resultsHtml(sum, extra = '') {
  const types = Object.keys(ENEMIES).filter(t => sum.byType[t]);
  const rows = types.map(t => `<tr><td>${esc(ENEMIES[t].name)}</td><td class="mg-num">${sum.byType[t]}</td></tr>`).join('');
  const lv = sum.log.map(l => `<tr><td>${l.daily ? 'Dnevni' : l.n + '. ' + esc(l.name)}</td><td class="mg-num">${l.pct} %</td><td class="mg-num">${l.hits ? l.hits + '×' : '✨'}</td></tr>`).join('');
  return `<div class="mg-stack" style="gap:6px">
    <p class="mg-center" style="margin:0">Nivo <b>${sum.level || 'dnevni'}</b> · končanih nivojev <b>${sum.levelsDone}</b> · sestreljenih <b>${sum.pct} %</b></p>
    ${lv ? `<table class="mg-table"><thead><tr><th>Nivo</th><th class="mg-num">Sestreli</th><th class="mg-num">Zadetki</th></tr></thead><tbody>${lv}</tbody></table>` : ''}
    ${rows ? `<table class="mg-table"><thead><tr><th>Sestreli po tipih</th><th></th></tr></thead><tbody>${rows}</tbody></table>` : ''}
    ${extra}</div>`;
}

/* ------------------------------------------------------------ ?debug=1 */
const SLIDERS = [
  ['Hitrost letala', BAL.PLAYER, 'speed', 0.6, 2.5, 0.05], ['Hitrost diag.', BAL.PLAYER, 'diag', 0.4, 2, 0.05], ['Hitbox igralca', BAL.PLAYER, 'hitR', 1, 7, 0.5],
  ['Strel vsakih (sl.)', BAL.SHOT, 'every', 2, 20, 1], ['Največ rafalov', BAL.SHOT, 'maxShots', 1, 12, 1], ['Hitrost strela', BAL.SHOT, 'speed', 2, 9, 0.5],
  ['Sovr. izstrelek', BAL.EBULLET, 'speed', 0.6, 3, 0.05], ['Salto (sl.)', BAL.LOOP, 'frames', 30, 140, 2], ['Saltov na nivo', BAL.LOOP, 'perLevel', 0, 9, 1],
  ['Opozorilo (sl.)', BAL.WARN, 'base', 10, 80, 1], ['Opozorilo min', BAL.WARN, 'min', 10, 60, 1], ['Min. razdalja strela', BAL.FAIR, 'fireMin', 0, 80, 2]
];

/** Debug: nivo, čas v nivoju (preskok na šefa), hitrost ×0,5/×1/×2, nesmrtnost, hitboxi, poti, seme, balance.js. */
export function renderDebug(el, onPlay) {
  el.classList.remove('mg-hidden');
  el.innerHTML = `<h2 class="mg-title" style="margin:0">Debug</h2>
    <div class="mg-row" style="flex-wrap:wrap;gap:8px">
      <select class="mg-select" id="dbLevel">${LEVELS.map(L => `<option value="${L.n}">${L.n}. ${esc(L.name)}${L.boss ? ' (šef)' : ''}</option>`).join('')}<option value="0">Dnevni nivo</option></select>
      <label class="mg-small">Čas v nivoju <input class="mg-input" id="dbAt" type="number" min="0" max="120" value="0" style="width:70px"> s</label>
      <select class="mg-select" id="dbSpeed"><option value="0.5">×0,5</option><option value="1" selected>×1</option><option value="2">×2</option></select>
      <input class="mg-input" id="dbSeed" value="debug" aria-label="Seme" style="width:120px">
      <label class="mg-check"><input type="checkbox" id="dbGod"> <span>Nesmrtnost</span></label>
      <label class="mg-check"><input type="checkbox" id="dbBox"> <span>Hitboxi</span></label>
      <label class="mg-check"><input type="checkbox" id="dbPath"> <span>Poti</span></label>
      <button class="mg-btn mg-btn--cyan" id="dbPlay">Igraj</button>
      <button class="mg-btn" id="dbBoss">Na šefa</button>
      <button class="mg-btn" id="dbBot">Bot igra</button>
    </div>
    <div class="pt-dbg">${SLIDERS.map(([label, , k, min, max, step], i) => `<label>${esc(label)}<input type="range" min="${min}" max="${max}" step="${step}" data-i="${i}"><output id="dbo${i}"></output></label>`).join('')}</div>
    <p class="mg-small mg-muted" style="margin:0">Drsniki spremenijo <code>balance.js</code> v pomnilniku. Debug teki ne dajejo nagrad.</p>`;
  for (const inp of el.querySelectorAll('input[type=range]')) {
    const [, obj, k] = SLIDERS[+inp.dataset.i];
    inp.value = obj[k];
    const out = el.querySelector('#dbo' + inp.dataset.i);
    out.textContent = obj[k];
    inp.addEventListener('input', () => {
      obj[k] = +inp.value;
      out.textContent = inp.value;
    });
  }
  const get = () => {
    const lv = +el.querySelector('#dbLevel').value;
    return {
      mode: lv ? 'practice' : 'daily', level: lv || 1, speed: +el.querySelector('#dbSpeed').value, seed: el.querySelector('#dbSeed').value || 'debug',
      god: el.querySelector('#dbGod').checked, hitboxes: el.querySelector('#dbBox').checked, paths: el.querySelector('#dbPath').checked,
      skipTo: +el.querySelector('#dbAt').value || null,
    };
  };
  el.querySelector('#dbPlay').onclick = () => onPlay(get());
  el.querySelector('#dbBoss').onclick = () => onPlay({ ...get(), skipTo: 999 });
  el.querySelector('#dbBot').onclick = () => onPlay({ ...get(), bot: true });
}
