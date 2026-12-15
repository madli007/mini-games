/* =====================================================================
   ALU OBRAMBA — ui-game.js: vse nad igralnim poljem — izbira strojev, mojster
   Jože, HUD (ingoti, kartice, merilec valov), povzetek ob koncu in debug plošča.
   Zasloni menija: ui-menu.js.
   ===================================================================== */
import { ui } from '../../shared/hub.js';
import { UNITS } from './units.js';
import { ENEMIES } from './enemies.js';
import { enemiesIn } from './level.js';
import { cardBlocked, progressOf } from './sim.js';
import { thumb } from './art.js';
import { paintIngot } from './render/hall.js';
import { LETTERS } from './letters.js';
import { node, th, fillThumbs, stars, num, infoModal } from './ui-menu.js';

const esc = ui.esc;
const $ = s => document.querySelector(s);

/** Izbira strojev pred nivojem. → Promise<string[] | null> (null = nazaj) */
export function loadout(el, { level, allowed, slots, pick, goal, title }) {
  return new Promise(resolve => {
    let sel = pick.filter(u => allowed.includes(u)).slice(0, slots);
    const foes = enemiesIn(level);
    el.innerHTML = `<div class="ao-load"><header><h2 class="mg-title">${esc(title)}</h2>${goal ? `<p>★ Cilj: ${esc(goal)}</p>` : ''}</header>
      <div class="ao-load__foes"><b>Danes pridejo</b><div>${foes.map(k => `<button type="button" data-info="${k}" title="${esc(ENEMIES[k].name)}" aria-label="${esc(ENEMIES[k].name)}">${th(k, 44)}</button>`).join('')}</div></div>
      <div class="ao-load__slots" id="ldSlots"></div>
      <div class="ao-load__grid">${allowed.map(u => `<button type="button" data-u="${u}" aria-pressed="false">${th(u, 56)}<b>${esc(UNITS[u].name)}</b><small>${UNITS[u].cost}</small></button>`).join('')}</div>
      <footer><button class="mg-btn" type="button" id="ldBack">← Nazaj</button><span id="ldDesc"></span><button class="mg-btn mg-btn--primary" type="button" id="ldGo">Na izmeno ▶︎</button></footer></div>`;
    el.classList.remove('mg-hidden');
    fillThumbs(el);
    const done = v => { el.classList.add('mg-hidden'); el.innerHTML = ''; resolve(v); };
    const say = t => { el.querySelector('#ldDesc').textContent = t; };
    const sync = last => {
      const box = el.querySelector('#ldSlots');
      box.innerHTML = Array.from({ length: slots }, (_, i) => (sel[i] ? `<button type="button" data-out="${sel[i]}" aria-label="Odstrani ${esc(UNITS[sel[i]].name)}">${th(sel[i], 42)}</button>` : '<i></i>')).join('');
      fillThumbs(box);
      box.querySelectorAll('[data-out]').forEach(b => b.addEventListener('click', () => { sel = sel.filter(u => u !== b.dataset.out); sync(); }));
      el.querySelectorAll('[data-u]').forEach(b => { b.setAttribute('aria-pressed', sel.includes(b.dataset.u)); b.classList.toggle('full', sel.length >= slots && !sel.includes(b.dataset.u)); });
      say(last ? UNITS[last].desc : `Izbranih ${sel.length} od ${slots}`);
      el.querySelector('#ldGo').disabled = !sel.length;
    };
    el.querySelectorAll('[data-u]').forEach(b => b.addEventListener('click', () => {
      const u = b.dataset.u;
      if (sel.includes(u)) { sel = sel.filter(x => x !== u); sync(); }
      else if (sel.length < slots) { sel = [...sel, u]; sync(u); }
      else say('Vse reže so polne. Najprej kaj odstrani.');
    }));
    el.querySelectorAll('[data-info]').forEach(b => b.addEventListener('click', () => infoModal(b.dataset.info, [level])));
    el.querySelector('#ldBack').addEventListener('click', () => done(null));
    el.querySelector('#ldGo').addEventListener('click', () => done(sel));
    sync();
  });
}

/** Mojster Jože: vrstice druga za drugo. → Promise<'ok' | 'nikoli'> */
export function joze(el, lines) {
  return new Promise(resolve => {
    let i = 0;
    el.innerHTML = `<div class="ao-joze" role="dialog" aria-label="Mojster Jože">${th('joze', 120)}<div class="ao-joze__b"><b>Mojster Jože</b><p id="jzTxt"></p><div><button type="button" class="ao-joze__no" id="jzNo">Ne kaži več</button><button type="button" class="mg-btn mg-btn--primary" id="jzOk"></button></div></div></div>`;
    el.classList.remove('mg-hidden');
    fillThumbs(el);
    const done = v => { window.removeEventListener('keydown', key, true); el.classList.add('mg-hidden'); el.innerHTML = ''; resolve(v); };
    const show = () => { el.querySelector('#jzTxt').textContent = lines[i]; el.querySelector('#jzOk').textContent = i < lines.length - 1 ? 'Naprej' : 'Na delo!'; };
    const nextLine = () => { if (++i >= lines.length) done('ok'); else show(); };
    const key = e => { if (e.key === 'Enter' && e.target.tagName !== 'BUTTON') { e.stopPropagation(); nextLine(); } else if (e.key === 'Escape') { e.stopPropagation(); done('ok'); } };
    el.querySelector('#jzOk').addEventListener('click', nextLine);
    el.querySelector('#jzNo').addEventListener('click', () => done('nikoli'));
    window.addEventListener('keydown', key, true);
    show();
  });
}

/* ------------------------------------------------------------ HUD */

export class Hud {
  constructor(input) { this.input = input; this.key = null; this.last = {}; this.cards = []; }

  start(st, name) {
    this.key = null; this.last = {};
    const c = $('#ingIcon').getContext('2d');
    c.clearRect(0, 0, 80, 48); paintIngot(c, 40, 25, 66);
    $('#progName').textContent = name;
    $('#progMarks').innerHTML = st.waves.filter(w => w.big).map(w => `<s style="left:${(w.t / st.total * 100).toFixed(1)}%"></s>`).join('');
    $('#progHead').replaceChildren(thumb('rjavec', 28));
    $('#hudIng').classList.toggle('mg-hidden', !!st.L.belt);
    $('#cards').classList.toggle('ao-cards--belt', !!st.L.belt);
    this.update(st);
    $('#cards').scrollLeft = 0;
  }

  build(st) {
    const box = $('#cards'), belt = !!st.L.belt, ids = belt ? st.belt : st.cards.map(k => k.u);
    box.replaceChildren(...ids.map((u, i) => {
      const b = node(`<button type="button" class="ao-card" aria-label="${esc(UNITS[u].name)}${belt ? '' : `, cena ${UNITS[u].cost}`}" title="${esc(UNITS[u].name)}"><i class="ao-card__cd"></i><kbd>${(i + 1) % 10}</kbd>${belt ? '' : `<b>${UNITS[u].cost}</b>`}</button>`);
      b.prepend(thumb(u, 54));
      b.addEventListener('pointerdown', e => this.input.cardDown(i, e));
      b.addEventListener('dragstart', e => e.preventDefault());
      b.addEventListener('click', () => { if (!this.input.skipClick) this.input.pick(i); });
      return b;
    }));
    this.cards = [...box.children].map(b => ({ b, cd: b.querySelector('.ao-card__cd'), q: -1, off: null }));
  }

  update(st) {
    const L = this.last, ids = (st.L.belt ? st.belt : st.cards.map(k => k.u)).join();
    if (ids !== this.key) { this.key = ids; this.build(st); this.sel(); }
    if (!st.L.belt) st.cards.forEach((k, i) => {
      const o = this.cards[i], q = k.cd > 0 ? Math.ceil(k.cd / k.max * 50) / 50 : 0, off = !!cardBlocked(st, k);
      if (q !== o.q) { o.q = q; o.cd.style.transform = `scaleY(${q})`; }
      if (off !== o.off) { o.off = off; o.b.classList.toggle('off', off); }
    });
    const ing = st.L.endless ? '∞' : String(st.ingots);
    if (ing !== L.ing) { L.ing = ing; $('#ingN').textContent = ing; }
    const p = Math.round(progressOf(st) * 500) / 5;
    if (p !== L.p) { L.p = p; $('#progBar').style.width = p + '%'; $('#progHead').style.left = p + '%'; }
  }
  /** Oznaka izbrane kartice in odstranjevalca. */
  sel() {
    this.cards.forEach((o, i) => o.b.classList.toggle('sel', this.input.sel?.i === i));
    $('#btnRemove').classList.toggle('sel', this.input.remove);
  }
  flash(el, cls) { if (!el) return; el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); }
  shake(why) { this.flash(why === 'ingoti' ? $('#hudIng') : this.cards[this.input.sel?.i]?.b, 'shake'); }
  bump() { this.flash($('#hudIng'), 'bump'); }
  counter() { const b = $('#hudIng').getBoundingClientRect(); return b.width ? { x: b.left + 24, y: b.top + b.height / 2 } : { x: 30, y: 30 }; }
}

/* ------------------------------------------------------------ konec nivoja */

/** Dodatni del okna z rezultati (ui.results → extraHtml). */
export function resultHtml(res, { mode, goal, gain = 0, unit = null, letter = null, best = 0, record = false, first = false, reason = '', kills = 0 }) {
  const w = res.why, li = (ok, t) => `<li class="${ok ? 'ok' : ''}">${t}</li>`;
  const foot = mode === 'dnevni' ? (first ? 'Prvi poskus je vpisan na dnevno lestvico.' : `Vadba. Tvoj najboljši rezultat danes: ${num(best)}.`) : mode === 'kampanja' ? (record ? 'Nov rekord nivoja!' : `Rekord nivoja: ${num(best)}`) : '';
  return `<div class="ao-res">${res.won
    ? `<div class="ao-res__stars">${stars(res.stars)}</div><ul>${li(true, 'Hala je ubranjena')}${li(w.mowers, 'Vsi viličarji so ostali na mestu')}${li(w.third, `Brez izgubljenega stroja${goal ? ` ali: ${esc(goal)}` : ''}`)}</ul>`
    : `<p class="ao-res__lost">${reason === 'varovani' ? 'Preveč strojev je padlo, luči so ugasnile.' : 'Rjavec je prišel do glavnega stikala.'} Uničenih rjavcev: ${kills}.</p>`}
    ${unit ? `<div class="ao-res__new">${th(unit, 96)}<div><small>Nov stroj</small><b>${esc(UNITS[unit].name)}</b><p>${esc(UNITS[unit].desc)}</p></div></div>` : ''}
    ${letter ? `<p class="ao-res__letter">✉️ Prispelo je pismo <b>${esc(LETTERS[letter].title)}</b>. Preberi ga v Priročniku.</p>` : ''}
    ${gain ? `<p class="ao-res__bolts">+${gain} 🔩</p>` : ''}
    ${mode === 'peskovnik' ? '<p class="mg-muted mg-center">Peskovnik: brez točk in nagrad.</p>' : `<dl>${res.parts.filter(p => p[1]).map(([a, b]) => `<dt>${esc(a)}</dt><dd>${b > 0 && res.won ? '+' : ''}${num(b)}</dd>`).join('')}</dl>${foot ? `<p class="mg-small mg-muted mg-center">${foot}</p>` : ''}`}</div>`;
}
export const fillResult = () => document.querySelectorAll('.ao-res').forEach(fillThumbs);

/* ------------------------------------------------------------ debug */

export function debugPanel(el, o) {
  el.innerHTML = `<b>Debug</b><label>Hitrost <output id="dbS">×1</output><input id="dbSp" type="range" min="0.25" max="10" step="0.25" value="1"></label>
    <label><input id="dbE" type="checkbox"> neskončni ingoti</label><label><input id="dbH" type="checkbox"> HP in hitboxi</label>
    <label>Rjavec <select id="dbK">${Object.keys(ENEMIES).map(k => `<option>${k}</option>`).join('')}</select></label>
    <div id="dbR">${[1, 2, 3, 4, 5].map(r => `<button type="button" data-r="${r - 1}">${r}</button>`).join('')}</div>
    <div><button type="button" id="dbW">Preskoči val</button><button type="button" id="dbX">Polna mreža + 40</button><button type="button" id="dbV">Zmaga</button></div>`;
  el.classList.remove('mg-hidden');
  const q = s => el.querySelector(s);
  q('#dbSp').addEventListener('input', e => { o.speed(+e.target.value); q('#dbS').textContent = '×' + e.target.value; });
  q('#dbE').addEventListener('change', e => o.endless(e.target.checked));
  q('#dbH').addEventListener('change', e => o.boxes(e.target.checked));
  q('#dbR').addEventListener('click', e => { if (e.target.dataset.r) o.spawn(q('#dbK').value, +e.target.dataset.r); });
  q('#dbW').addEventListener('click', o.skip);
  q('#dbX').addEventListener('click', o.stress);
  q('#dbV').addEventListener('click', o.win);
}
