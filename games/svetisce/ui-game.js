/* =====================================================================
   POT V SVETIŠČE — DOM: naslovna slika, izbira lika, dosežki, statistika napak, rezultati, debug drsniki.
   ===================================================================== */
import { C, PAL } from '../../shared/retro/palette.js';
import { drawText } from '../../shared/retro/font.js';
import { sprite, rect } from '../../shared/retro/gfx.js';
import { HEROES, MASK } from './sprites.js';
import { TRIALS, REASONS } from './trials/index.js';
import * as BAL from './balance.js';

const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const fmt = n => Number(n || 0).toLocaleString('sl-SI');

export const ACH = [
  { key: 'pot', title: 'Na poti', icon: '🥾', desc: 'Končaj prvo preizkušnjo' },
  { key: 'vrata', title: 'Pred vrati', icon: '🗿', desc: 'Končaj vseh 7 preizkušenj' },
  { key: 'drugi-krog', title: 'Pot se ponovi', icon: '🔁', desc: 'Pridi v 2. krog' },
  { key: 'brez-napake', title: 'Brez praske', icon: '✨', desc: 'Končaj krog brez izgubljenega življenja' },
  { key: 'most-hitro', title: 'Lahke noge', icon: '🌉', desc: `Prečkaj most v manj kot ${BAL.BRIDGE_FAST} s` },
  { key: 'spomin', title: 'Spomin kamnitih mask', icon: '🧠', desc: 'Vrata mask v 3. krogu brez napake' },
  { key: 'dnevni', title: 'Dnevni romar', icon: '📅', desc: 'Končaj dnevni pohod' },
];

/** Naslovna slika (pikselna, animirana). */
export function drawTitle(cv, f = 0, reduced = false) {
  const ctx = cv.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  const bands = [[C.blue, 12], [C.purple, 10], [C.lblue, 8], [C.pink, 4], [C.lblue, 20], [C.cyan, 42]];
  let y = 0;
  for (const [c, h] of bands) { rect(ctx, c, 0, y, 320, h); y += h; }
  // piramida
  for (let i = 0; i < 9; i++) rect(ctx, i % 2 ? C.grey : C.lgrey, 200 - i * 0 + i * 6, 96 - (9 - i) * 7, 120 - i * 12, 7);
  ctx.drawImage(sprite('mask-title', MASK, { k: C.black, m: C.yellow, d: C.orange, y: reduced || (f >> 5) % 4 ? C.black : C.white }), 252, 18, 32, 32);
  rect(ctx, C.green, 0, 88, 320, 8); rect(ctx, C.lgreen, 0, 88, 320, 1);
  drawText(ctx, 'POT V SVETIŠČE', 12, 22, C.yellow, { scale: 2, shadow: C.black });
  drawText(ctx, 'SEDEM PREIZKUŠENJ', 14, 46, C.white, { shadow: C.black });
  const hero = HEROES.a;
  const fr = reduced ? 'stand' : ['walk1', 'stand', 'walk2', 'stand'][(f >> 3) & 3];
  const x = reduced ? 40 : 20 + ((f >> 1) % 180);
  ctx.drawImage(sprite('hero-a-' + fr, hero.frames[fr], hero.map), x, 67);
  drawText(ctx, 'PRITISNI NA POT', 14, 58, (f >> 4) & 1 || reduced ? C.lgreen : C.green);
}

/** Izbira lika (dva gumba s sličico). */
export function renderHeroPick(el, current, onPick) {
  el.innerHTML = '';
  for (const [id, def] of Object.entries(HEROES)) {
    const b = document.createElement('button');
    b.type = 'button'; b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', String(id === current));
    const cv = document.createElement('canvas'); cv.width = 16; cv.height = 21;
    cv.getContext('2d').drawImage(sprite('hero-' + id + '-stand', def.frames.stand, def.map), 0, 0);
    const s = document.createElement('span'); s.className = 'mg-small'; s.textContent = def.name;
    b.append(cv, s);
    b.addEventListener('click', () => onPick(id));
    el.append(b);
  }
}

export function renderAch(el, have) {
  el.innerHTML = ACH.map(a => `<div class="sv-ach__i ${have.has(a.key) ? 'is-on' : ''}" title="${esc(a.desc)}">
    <span style="font-size:22px">${a.icon}</span><div><b>${esc(a.title)}</b><small>${esc(a.desc)}</small></div></div>`).join('');
}

export function renderFails(el, fails, stats) {
  const max = Math.max(1, ...TRIALS.map(m => fails[m.id] | 0));
  el.innerHTML = `<table class="sv-fails"><tbody>${TRIALS.map((m, i) => `<tr><td>${i + 1}.</td><td>${esc(m.name)}</td>
    <td style="width:40%"><div class="bar" style="width:${Math.round(100 * (fails[m.id] | 0) / max)}%"></div></td><td class="mg-num">${fails[m.id] | 0}</td></tr>`).join('')}</tbody></table>
    <p class="mg-small mg-muted" style="margin:8px 0 0">Tekov: ${fmt(stats.runs)} · preizkušenj: ${fmt(stats.trials)} · krogov: ${fmt(stats.rounds)} · brez napake: ${fmt(stats.clean)}</p>`;
}

/** Dodatni HTML za ui.results. */
export function resultsHtml(run, extra = '') {
  const died = run.lastDeath;
  const where = died ? `${TRIALS.find(m => m.id === died.id)?.name} (${REASONS[died.reason] || died.reason}, ${died.round}. krog)` : '—';
  const rows = TRIALS.filter(m => run.deaths[m.id]).map(m => `<tr><td>${esc(m.name)}</td><td class="mg-num">${run.deaths[m.id]}</td></tr>`).join('');
  return `<div class="mg-stack" style="gap:6px">
    <p class="mg-center" style="margin:0">Krog <b>${run.round}</b> · opravljenih preizkušenj <b>${run.cleared}</b> · končanih krogov <b>${run.roundsDone}</b></p>
    <p class="mg-center mg-small mg-muted" style="margin:0">Zadnja napaka: ${esc(where)}</p>
    ${rows ? `<table class="mg-table"><thead><tr><th>Napake po preizkušnjah</th><th></th></tr></thead><tbody>${rows}</tbody></table>` : run.cleared ? '<p class="mg-center" style="margin:0">Brez ene same napake! ✨</p>' : ''}
    ${extra}</div>`;
}

/* ------------------------------------------------------------ ?debug=1 */
const SLIDERS = [
  ['Hoja (px/sl.)', BAL.HERO, 'walk', 0.4, 1.6, 0.05], ['Gravitacija', BAL.HERO, 'grav', 0.06, 0.25, 0.005], ['Skok (v0)', BAL.HERO, 'jumpV', 1.5, 4, 0.05],
  ['Hitrost/krog', BAL.ROUND, 'perRound', 0, 0.5, 0.01], ['Največja hitrost', BAL.ROUND, 'maxSpeed', 1, 3, 0.05],
  ['Opozorilo 1. krog', BAL.WARN, 'r1', 12, 60, 1], ['Opozorilo min', BAL.WARN, 'min', 6, 40, 1],
  ['Kopja: hitrost', BAL.T.kopja, 'v', 1, 4, 0.1], ['Kopja: razmik', BAL.T.kopja, 'gap', 30, 160, 2],
  ['Stopnice: hitrost', BAL.T.stopnice, 'v', 0.4, 2, 0.05], ['Stopnice: razmik', BAL.T.stopnice, 'gap', 30, 160, 2], ['Stopnice: veliki', BAL.T.stopnice, 'bigGap', 100, 400, 10],
  ['Most: deska odsotna', BAL.T.most, 'gone', 30, 140, 2], ['Most: ptice', BAL.T.most, 'birdV', 0.6, 3, 0.1],
  ['Reka: hlodi', BAL.T.reka, 'logV', 0.1, 1, 0.05], ['Reka: ribe razmik', BAL.T.reka, 'fishGap', 20, 160, 2],
  ['Dvorišče: razmik', BAL.T.dvorisce, 'gap', 30, 140, 2], ['Dvorišče: kotaljenje', BAL.T.dvorisce, 'rollV', 0.6, 3, 0.1],
  ['Hodnik: bodice gor', BAL.T.hodnik, 'spikeUp', 20, 90, 1], ['Hodnik: rezilo ven', BAL.T.hodnik, 'bladeOut', 20, 90, 1], ['Hodnik: kladivo perioda', BAL.T.hodnik, 'hammerPeriod', 100, 320, 5],
  ['Vrata: prikaz simbola', BAL.T.vrata, 'show', 20, 90, 1],
  ...Object.keys(BAL.TIME).map(k => [`Čas: ${k} (s)`, BAL.TIME, k, 10, 120, 1]),
];

/** Debug kartica: izbira preizkušnje in kroga, hitrost igre, nesmrtnost, hitboxi, seme, drsniki za balance.js. */
export function renderDebug(el, onPlay) {
  el.classList.remove('mg-hidden');
  el.innerHTML = `<h2 class="mg-title" style="margin:0">Debug</h2>
    <div class="mg-row" style="flex-wrap:wrap;gap:8px">
      <select class="mg-select" id="dbTrial">${TRIALS.map((m, i) => `<option value="${i}">${i + 1}. ${esc(m.name)}</option>`).join('')}</select>
      <select class="mg-select" id="dbRound">${[1, 2, 3, 4, 5, 6, 8].map(r => `<option value="${r}">${r}. krog (×${BAL.speedFor(r).toFixed(2)})</option>`).join('')}</select>
      <select class="mg-select" id="dbSpeed"><option value="0.5">×0,5</option><option value="1" selected>×1</option><option value="2">×2</option></select>
      <input class="mg-input" id="dbSeed" value="debug" aria-label="Seme" style="width:120px">
      <label class="mg-check"><input type="checkbox" id="dbGod"> <span>Nesmrtnost</span></label>
      <label class="mg-check"><input type="checkbox" id="dbBox"> <span>Hitboxi</span></label>
      <button class="mg-btn mg-btn--cyan" id="dbPlay">Igraj preizkušnjo</button>
      <button class="mg-btn" id="dbRun">Tek od tu</button>
      <button class="mg-btn" id="dbBot">Bot igra</button>
    </div>
    <div class="sv-dbg">${SLIDERS.map(([label, , k, min, max, step], i) => `<label>${esc(label)}<input type="range" min="${min}" max="${max}" step="${step}" data-i="${i}"><output id="dbo${i}"></output></label>`).join('')}</div>
    <p class="mg-small mg-muted" style="margin:0">Drsniki spremenijo <code>balance.js</code> v pomnilniku (velja od naslednje preizkušnje). Debug teki ne dajejo nagrad.</p>`;
  for (const inp of el.querySelectorAll('input[type=range]')) {
    const [, obj, k] = SLIDERS[+inp.dataset.i];
    inp.value = obj[k];
    const out = el.querySelector('#dbo' + inp.dataset.i);
    out.textContent = obj[k];
    inp.addEventListener('input', () => { obj[k] = +inp.value; out.textContent = inp.value; });
  }
  const get = mode => ({
    mode, trial: +el.querySelector('#dbTrial').value, round: +el.querySelector('#dbRound').value,
    speed: +el.querySelector('#dbSpeed').value, seed: el.querySelector('#dbSeed').value || 'debug',
    god: el.querySelector('#dbGod').checked, hitboxes: el.querySelector('#dbBox').checked,
  });
  el.querySelector('#dbPlay').onclick = () => onPlay(get('practice'));
  el.querySelector('#dbRun').onclick = () => onPlay(get('adventure'));
  el.querySelector('#dbBot').onclick = () => onPlay({ ...get('practice'), bot: true });
}
export { PAL };
