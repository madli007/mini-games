/* =====================================================================
   ALU OBRAMBA — ui-game.js: vse nad igralnim poljem — izbira strojev, mojster
   Jože, HUD (ingoti, kartice, merilec valov), povzetek ob koncu in debug plošča.
   Zasloni menija: ui-menu.js.
   ===================================================================== */
import { ui } from '../../shared/hub.js';
import { UNITS } from './units.js';
import { ENEMIES } from './enemies.js';
import { enemiesIn } from './level.js';
import { B } from './balance.js';
import { cardBlocked, progressOf, costOf } from './sim.js';
import { thumb, storyUrl } from './art.js';
import { paintIngot } from './render/hall.js';
import { LETTERS } from './letters.js';
import { node, th, fillThumbs, stars, num, infoModal } from './ui-menu.js';

const esc = ui.esc;
const $ = s => document.querySelector(s);
/** Zgradbe korozije (versus). */
export const RIG_NAMES = {
  kotel: { name: 'Rjasti kotel', desc: `Vsakih ${B.vs.rigs.kotel.every} s skuha ${B.vs.rigs.kotel.make} rje. Stoji pred sodom in ga ščiti pred streli.` },
  lijak: { name: 'Lijak rje', desc: `Vsakih ${B.vs.rigs.lijak.every} s pošlje rjavca po svoji vrsti, zastonj.` },
  sod: { name: 'Rjasti sod', desc: 'Tarča branilca. Ko branilec uniči tri, korozija izgubi.' },
};

/** Izbira strojev pred nivojem. → Promise<string[] | null> (null = nazaj) */
/** Kartica za izbiro: stroj, rjavec (versus: cena v rji) ali zgradba korozije. */
export const cardInfo = id => UNITS[id] ? { name: UNITS[id].name, desc: UNITS[id].desc, cost: UNITS[id].cost }
  : RIG_NAMES[id] ? { ...RIG_NAMES[id], cost: B.vs.rigs[id]?.cost ?? 0 }
  : { name: ENEMIES[id]?.name || id, desc: ENEMIES[id]?.desc || '', cost: B.send[id] ?? 0 };
/**
 * Izbira strojev pred nivojem. → Promise<string[] | null> (null = nazaj)
 *   timer: sekunde do samodejne potrditve (več igralcev) · ctl: { finish() } za potrditev od zunaj · foes: false = brez vrstice »Danes pridejo«
 */
export function loadout(el, { level, allowed, slots, pick, goal, title, note = '', back = '← Nazaj', timer = 0, ctl = null, foes: showFoes = true, go = 'Na izmeno ▶︎' }) {
  return new Promise(resolve => {
    const UNITS = new Proxy({}, { get: (_, id) => cardInfo(id) });
    const lock = level.locked || [];
    allowed = [...new Set([...lock, ...allowed])];
    let sel = [...new Set([...lock, ...pick])].filter(u => allowed.includes(u)).slice(0, slots);
    const foes = showFoes ? enemiesIn(level) : [];
    el.innerHTML = `<div class="ao-load"><header><h2 class="mg-title">${esc(title)}${timer ? ' <span class="ao-load__t" id="ldT"></span>' : ''}</h2>${goal ? `<p>★ Cilj: ${esc(goal)}</p>` : ''}${note ? `<p class="ao-load__note">${esc(note)}</p>` : ''}</header>
      <div class="ao-load__foes${foes.length ? '' : ' mg-hidden'}"><b>Danes pridejo</b><div>${foes.map(k => `<button type="button" data-info="${k}" title="${esc(ENEMIES[k].name)}" aria-label="${esc(ENEMIES[k].name)}">${th(k, 44)}</button>`).join('')}</div></div>
      <div class="ao-load__slots" id="ldSlots"></div>
      <div class="ao-load__grid">${allowed.map(u => `<button type="button" data-u="${u}" aria-pressed="false" class="${lock.includes(u) ? 'lock' : ''}">${th(u, 56)}<b>${esc(UNITS[u].name)}</b><small>${lock.includes(u) ? '🔒 ' : ''}${level.costs?.[u] ?? UNITS[u].cost}</small></button>`).join('')}</div>
      <footer>${back ? `<button class="mg-btn" type="button" id="ldBack">${back}</button>` : '<i></i>'}<span id="ldDesc"></span><button class="mg-btn mg-btn--primary" type="button" id="ldGo">${esc(go)}</button></footer></div>`;
    el.classList.remove('mg-hidden');
    fillThumbs(el);
    let tm = 0, ended = false;
    const done = v => { if (ended) return; ended = true; clearInterval(tm); el.classList.add('mg-hidden'); el.innerHTML = ''; resolve(v); };
    if (ctl) ctl.finish = () => done(sel.length ? sel : pick.slice(0, slots));
    if (timer) {
      const end = performance.now() + timer * 1000;
      const t = () => { const s = Math.max(0, Math.ceil((end - performance.now()) / 1000)); const b = el.querySelector('#ldT'); if (b) b.textContent = `⏱ ${s} s`; if (s <= 0) done(sel.length ? sel : pick.slice(0, slots)); };
      tm = setInterval(t, 250); t();
    }
    const say = t => { el.querySelector('#ldDesc').textContent = t; };
    let status = '';   // besedilo, ki se vrne, ko miška zapusti stroj
    const about = u => `${UNITS[u].name} (${level.costs?.[u] ?? UNITS[u].cost}): ${UNITS[u].desc}`;
    const peek = (b, u) => {   // opis že ob prehodu z miško ali fokusu (klik izbiro zamenja)
      b.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') say(about(u())); });
      b.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') say(status); });
      b.addEventListener('focus', () => { if (b.matches(':focus-visible')) say(about(u())); });
      b.addEventListener('blur', () => say(status));
    };
    const move = (from, to) => { if (from === to || to < 0 || to >= sel.length) return; const s = [...sel], [u] = s.splice(from, 1); s.splice(to, 0, u); sel = s; sync(); el.querySelectorAll('#ldSlots [data-out]')[to]?.focus({ preventScroll: true }); };
    const remove = u => { if (lock.includes(u)) { say('Ta stroj je izbrala tovarna.'); return; } sel = sel.filter(x => x !== u); sync(); };
    const sync = last => {
      const box = el.querySelector('#ldSlots');
      box.innerHTML = Array.from({ length: slots }, (_, i) => (sel[i] ? `<button type="button" data-out="${sel[i]}" data-i="${i}" title="Klik: odstrani · vleci ali ←/→: premakni" aria-label="${i + 1}. ${esc(UNITS[sel[i]].name)}: odstrani s klikom, premakni s puščicama"><kbd>${(i + 1) % 10}</kbd>${th(sel[i], 42)}</button>` : '<i></i>')).join('');
      fillThumbs(box);
      box.querySelectorAll('[data-out]').forEach(b => {
        const i = +b.dataset.i;
        peek(b, () => b.dataset.out);
        b.addEventListener('keydown', e => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); move(i, i + (e.key === 'ArrowLeft' ? -1 : 1)); } });
        // vlečenje kot pri seznamu: stroj drsi levo/desno, ostali se mu sproti umikajo; brez premika = klik = odstrani
        b.addEventListener('pointerdown', e => {
          if (e.button) return;
          const btns = [...box.querySelectorAll('[data-out]')], rs = btns.map(c => c.getBoundingClientRect());
          const n = btns.length, step = n > 1 ? rs[1].left - rs[0].left : rs[0].width;
          const x0 = e.clientX, y0 = e.clientY; let drag = false, to = i;
          b.setPointerCapture(e.pointerId);
          const mv = ev => {
            if (!drag && Math.hypot(ev.clientX - x0, ev.clientY - y0) > 6) { if (n < 2) return; drag = true; b.classList.add('drag'); box.classList.add('sorting'); }
            if (!drag) return;
            const dx = Math.max(rs[0].left - rs[i].left, Math.min(rs[n - 1].left - rs[i].left, ev.clientX - x0));
            b.style.transform = `translateX(${dx}px) scale(1.1)`;
            to = Math.max(0, Math.min(n - 1, Math.round(i + dx / step)));
            btns.forEach((c, j) => { if (j !== i) c.style.transform = i < j && j <= to ? `translateX(${-step}px)` : to <= j && j < i ? `translateX(${step}px)` : ''; });
          };
          const up = ev => {
            b.removeEventListener('pointermove', mv); b.removeEventListener('pointerup', up); b.removeEventListener('pointercancel', up);
            if (!drag) { if (ev.type === 'pointerup') remove(b.dataset.out); return; }
            box.classList.remove('sorting'); b.classList.remove('drag'); btns.forEach(c => { c.style.transform = ''; });
            if (to !== i && ev.type === 'pointerup') move(i, to); else say(status);
          };
          b.addEventListener('pointermove', mv); b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up);
        });
        b.addEventListener('click', e => { if (e.detail === 0) remove(b.dataset.out); });   // tipkovnica (Enter/preslednica)
      });
      el.querySelectorAll('[data-u]').forEach(b => { b.setAttribute('aria-pressed', sel.includes(b.dataset.u)); b.classList.toggle('full', sel.length >= slots && !sel.includes(b.dataset.u)); });
      status = `Izbranih ${sel.length} od ${slots}` + (sel.length > 1 ? ' · vrstni red rež = tipke 1–9, vleci za premik' : '');
      say(last ? UNITS[last].desc : status);
      el.querySelector('#ldGo').disabled = !sel.length;
    };
    el.querySelectorAll('[data-u]').forEach(b => peek(b, () => b.dataset.u));
    el.querySelectorAll('[data-u]').forEach(b => b.addEventListener('click', () => {
      const u = b.dataset.u;
      if (lock.includes(u)) say('Ta stroj je izbrala tovarna. ' + UNITS[u].desc);
      else if (sel.includes(u)) { sel = sel.filter(x => x !== u); sync(); }
      else if (sel.length < slots) { sel = [...sel, u]; sync(u); }
      else say('Vse reže so polne. Najprej kaj odstrani.');
    }));
    el.querySelectorAll('[data-info]').forEach(b => b.addEventListener('click', () => infoModal(b.dataset.info, [level])));
    el.querySelector('#ldBack')?.addEventListener('click', () => done(null));
    el.querySelector('#ldGo').addEventListener('click', () => done(sel));
    sync();
  });
}

/** Mojster Jože: vrstice druga za drugo. → Promise<'ok' | 'nikoli'> */
export function joze(el, lines, who = 'joze') {
  return new Promise(resolve => {
    let i = 0;
    el.innerHTML = `<div class="ao-joze ao-joze--${who}" role="dialog" aria-label="${who === 'oksid' ? 'Mojster Oksid' : 'Mojster Jože'}">${th(who, 120)}<div class="ao-joze__b"><b>${who === 'oksid' ? 'Mojster Oksid' : 'Mojster Jože'}</b><p id="jzTxt"></p><div><button type="button" class="ao-joze__no" id="jzNo">Ne kaži več</button><button type="button" class="mg-btn mg-btn--primary" id="jzOk"></button></div></div></div>`;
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
    c.clearRect(0, 0, 80, 48); paintIngot(c, 40, 24, 58);
    $('#progName').textContent = name;
    $('#progMarks').innerHTML = st.waves.filter(w => w.big).map(w => `<s style="left:${(w.t / st.total * 100).toFixed(1)}%"></s>`).join('');
    $('#progHead').replaceChildren(thumb('rjavec', 28));
    const rust = !!st.L.reverse || st.side === 'k';
    $('#hudIng').classList.toggle('mg-hidden', !!st.L.belt);
    $('#hudIng').setAttribute('aria-label', rust ? 'Rja' : 'Ingoti');
    if (rust) { c.clearRect(0, 0, 80, 48); c.fillStyle = '#b5572a'; for (const [x, y, r] of [[28, 28, 13], [48, 24, 15], [40, 34, 10]]) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); } c.fillStyle = '#f0a060'; c.beginPath(); c.arc(44, 19, 5, 0, 7); c.fill(); }
    $('#cards').classList.toggle('ao-cards--belt', !!st.L.belt);
    $('#btnStart').classList.toggle('mg-hidden', st.phase !== 'priprava');
    $('#btnRepair').classList.toggle('mg-hidden', !st.L.repairs);
    $('#btnRemove').classList.toggle('mg-hidden', !!(st.L.reverse || st.L.bowl || st.side === 'k'));
    $('#boss').classList.add('mg-hidden');
    this.boss = false;
    this.update(st);
    $('#cards').scrollLeft = 0;
  }

  build(st) {
    const box = $('#cards'), belt = !!st.L.belt, ids = this.input.list(), D = u => UNITS[u] || ENEMIES[u] || RIG_NAMES[u], cost = u => (st.side === 'k' ? B.send[u] ?? B.vs.rigs[u].cost : st.L.reverse ? B.send[u] : costOf(st, u));
    box.replaceChildren(...ids.map((u, i) => {
      const b = node(`<button type="button" class="ao-card ${B.vs.rigs[u] ? 'ao-card--rig' : ''}" aria-label="${esc(D(u).name)}${belt ? '' : `, cena ${cost(u)}`}" title="${esc(D(u).name)}"><i class="ao-card__cd"></i><kbd>${(i + 1) % 10}</kbd>${belt ? '' : `<b>${cost(u)}</b>`}</button>`);
      b.prepend(thumb(u, 54));
      b.addEventListener('pointerdown', e => this.input.cardDown(i, e));
      b.addEventListener('dragstart', e => e.preventDefault());
      b.addEventListener('click', () => { if (!this.input.skipClick) this.input.pick(i); });
      return b;
    }));
    this.cards = [...box.children].map(b => ({ b, cd: b.querySelector('.ao-card__cd'), q: -1, off: null }));
  }

  update(st) {
    const L = this.last, ids = this.input.list().join() + (st.phase === 'priprava' ? '+' : '');
    if (ids !== this.key) { this.key = ids; this.build(st); this.sel(); }
    if (st.side === 'k') st.foes.forEach((f, i) => { const o = this.cards[i]; if (!o) return; const off = st.rja < (B.send[f.k] ?? B.vs.rigs[f.k].cost), q = f.cd > 0 ? Math.ceil(f.cd / f.max * 50) / 50 : 0; if (off !== o.off) { o.off = off; o.b.classList.toggle('off', off); } if (q !== o.q) { o.q = q; o.cd.style.transform = `scaleY(${q})`; } });
    else if (st.L.reverse) st.L.reverse.cards.forEach((k, i) => { const o = this.cards[i], off = st.rja < B.send[k], q = st.sendT > 0 ? Math.ceil(st.sendT / (B.reverse.cd * B.hz) * 10) / 10 : 0; if (off !== o.off) { o.off = off; o.b.classList.toggle('off', off); } if (q !== o.q) { o.q = q; o.cd.style.transform = `scaleY(${q})`; } });
    else if (!st.L.belt) st.cards.forEach((k, i) => {
      const o = this.cards[i], q = k.cd > 0 ? Math.ceil(k.cd / k.max * 50) / 50 : 0, off = !!cardBlocked(st, k);
      if (q !== o.q) { o.q = q; o.cd.style.transform = `scaleY(${q})`; }
      if (off !== o.off) { o.off = off; o.b.classList.toggle('off', off); }
    });
    const ing = st.L.reverse || st.side === 'k' ? String(st.rja) : st.L.endless ? '∞' : String(st.ingots);
    if (ing !== L.ing) { L.ing = ing; $('#ingN').textContent = ing; }
    const p = Math.round(progressOf(st) * 500) / 5;
    if (p !== L.p) { L.p = p; $('#progBar').style.width = p + '%'; $('#progHead').style.left = p + '%'; }
    if (st.L.repairs && st.repairs !== L.rep) { L.rep = st.repairs; $('#btnRepair i').textContent = st.repairs; }
    if (st.L.boss) {
      const e = st.enemies.find(x => x.k === 'kolos');
      if (!!e !== this.boss) { this.boss = !!e; $('#boss').classList.toggle('mg-hidden', !e); }
      if (e) { const h = Math.round(e.hp / e.max * 1000) / 10; if (h !== L.boss) { L.boss = h; $('#boss i').style.width = h + '%'; $('#boss').setAttribute('aria-valuenow', Math.round(h)); } $('#boss').classList.toggle('open', e.open > 0); }
    }
  }
  /** Oznaka izbrane kartice in odstranjevalca. */
  sel() {
    this.cards.forEach((o, i) => o.b.classList.toggle('sel', this.input.sel?.i === i));
    $('#btnRemove').classList.toggle('sel', this.input.remove);
    $('#btnRepair').classList.toggle('sel', this.input.repair);
  }
  flash(el, cls) { if (!el) return; el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); }
  shake(why) { this.flash(why === 'ingoti' || why === 'rja' ? $('#hudIng') : this.cards[this.input.sel?.i]?.b, 'shake'); }
  bump() { this.flash($('#hudIng'), 'bump'); }
  counter() { const b = $('#hudIng').getBoundingClientRect(); return b.width ? { x: b.left + 24, y: b.top + b.height / 2 } : { x: 30, y: 30 }; }
}

/* ------------------------------------------------------------ konec nivoja */

const LOST = { vdor: 'Rjavec je prišel do glavnega stikala.', varovani: 'Preveč strojev je padlo, luči so ugasnile.', rja: 'Zmanjkalo je rje, linija pa še stoji.', cas: 'Rjavcev je zmanjkalo, ingotov pa je premalo.' };
/** Dodatni del okna z rezultati (ui.results → extraHtml). */
export function resultHtml(res, { mode, goal, gain = 0, units = [], letter = null, best = 0, record = false, first = false, reason = '', kills = 0, stats = null, waves = 0, reverse = false, puzzle = false, note = '' }) {
  const w = res.why, li = (ok, t) => `<li class="${ok ? 'ok' : ''}">${t}</li>`;
  if (mode === 'prezivetje') return `<div class="ao-res"><p class="ao-res__waves"><b>${waves}</b> ${waves === 1 ? 'preživet val' : waves === 2 ? 'preživeta valova' : waves === 3 || waves === 4 ? 'preživeti valovi' : 'preživetih valov'}</p><p class="mg-center">${record ? 'Nov rekord tega terena!' : `Tvoj rekord: ${best}`}</p><p class="ao-res__lost">Uničenih rjavcev: ${num(kills)}.</p>${gain ? `<p class="ao-res__bolts">+${gain} 🔩</p>` : ''}</div>`;
  const foot = note || (mode === 'dnevni' ? (first ? 'Prvi poskus je vpisan na dnevno lestvico.' : `Vadba. Tvoj najboljši rezultat danes: ${num(best)}.`) : best ? (record ? 'Nov rekord!' : `Tvoj rekord: ${num(best)}`) : '');
  return `<div class="ao-res">${res.won
    ? `<div class="ao-res__stars">${stars(res.stars)}</div><ul>${reverse ? li(true, 'Linija je prebita v vseh vrstah') + li(w.mowers, `Ostala je vsaj ${Math.round(B.reverse.star2 * 100)} % rje`) + li(w.third, `Ostala je vsaj ${Math.round(B.reverse.star3 * 100)} % rje`) : li(true, puzzle ? 'Vsi zaboji so razbiti' : 'Hala je ubranjena') + li(w.mowers, 'Vsi viličarji so ostali na mestu') + li(w.third, `Brez izgubljenega stroja${goal ? ` ali: ${esc(goal)}` : ''}`)}</ul>`
    : `<p class="ao-res__lost">${LOST[reason] || LOST.vdor} Uničenih rjavcev: ${kills}.</p>`}
    ${units.map(u => `<div class="ao-res__new">${th(u, 96)}<div><small>Nov stroj</small><b>${esc(UNITS[u].name)}</b><p>${esc(UNITS[u].desc)}</p></div></div>`).join('')}
    ${letter ? `<p class="ao-res__letter">✉️ Prispelo je pismo <b>${esc(LETTERS[letter].title)}</b>. Preberi ga v Priročniku.</p>` : ''}
    ${gain ? `<p class="ao-res__bolts">+${gain} 🔩</p>` : ''}
    ${mode === 'peskovnik' ? '<p class="mg-muted mg-center">Peskovnik: brez točk in nagrad.</p>' : `<dl>${res.parts.filter(p => p[1]).map(([a, b]) => `<dt>${esc(a)}</dt><dd>${b > 0 && res.won ? '+' : ''}${num(b)}</dd>`).join('')}</dl>${foot ? `<p class="mg-small mg-muted mg-center">${foot}</p>` : ''}`}</div>`;
}
export const fillResult = () => document.querySelectorAll('.ao-res').forEach(fillThumbs);

/* ------------------------------------------------------------ dnevni izziv, konec kampanje */

/** Kaj čaka danes: teren, modifikator, rjavci in kartice. → Promise<boolean> */
export function brief(el, { level, terrain, mod, goal, first, best }) {
  return new Promise(resolve => {
    el.innerHTML = `<div class="ao-load ao-brief" role="dialog" aria-label="Dnevni izziv"><header><h2 class="mg-title">Dnevni izziv</h2><p>${esc(terrain)} · ${esc(level.special)}</p></header>
      ${mod ? `<div class="ao-brief__mod"><span>${mod.icon}</span><div><b>${esc(mod.name)}</b><p>${esc(mod.desc)}</p></div></div>` : ''}
      <div class="ao-load__foes"><b>Danes pridejo</b><div>${enemiesIn(level).map(k => `<button type="button" data-info="${k}" aria-label="${esc(ENEMIES[k].name)}">${th(k, 44)}</button>`).join('')}</div></div>
      <div class="ao-load__foes ao-brief__cards"><b>Tvoji stroji</b><div>${level.given.map(u => `<button type="button" data-info="${u}" aria-label="${esc(UNITS[u].name)}">${th(u, 44)}</button>`).join('')}</div></div>
      ${goal ? `<p>★ Cilj: ${esc(goal)}</p>` : ''}<p>${first ? 'Vsi dobimo isto izmeno. Na lestvico gre <b>prvi poskus</b>.' : `Današnji prvi poskus je že vpisan. To je vadba, tvoj najboljši rezultat je ${num(best)}.`}</p>
      <footer><button class="mg-btn" type="button" id="brBack">← Nazaj</button><span></span><button class="mg-btn mg-btn--primary" type="button" id="brGo">Na izmeno ▶︎</button></footer></div>`;
    el.classList.remove('mg-hidden'); fillThumbs(el);
    const done = v => { el.classList.add('mg-hidden'); el.innerHTML = ''; resolve(v); };
    el.querySelectorAll('[data-info]').forEach(b => b.addEventListener('click', () => infoModal(b.dataset.info, [level])));
    el.querySelector('#brBack').addEventListener('click', () => done(false));
    el.querySelector('#brGo').addEventListener('click', () => done(true));
  });
}

const SLIDES = [
  ['konec-1', 'Kolos se sesede', 'Streha utihne. Tri tone vzmeti, cevi in en kavni avtomat iz leta 1987 ležijo na kupu. Rjavci se spogledajo in se odločijo, da imajo doma opravke.', ['velikan', 'rjavec', 'mali', 'rjavec']],
  ['konec-2', 'Oksid v žlebu', 'Mojstra Oksida najdejo v strešnem žlebu. Na glavi ima vzmet, v roki pa bel robček. »Jože,« reče, »a je ponudba za službo še odprta?«', ['oksid', 'strelovod', 'joze']],
  ['konec-3', 'Nova služba', 'Je. Za metlo. Rjavci se izkažejo kot odlični pometači, saj prah poznajo od blizu. Oksid vodi evidenco in prvič v življenju pospravi za sabo.', ['rjavec', 'oksid', 'celada', 'vrtinec']],
  ['konec-4', 'Malica', 'Ob koncu izmene je na paleti burek, okoli nje pa vsi, ki so ta teden kaj postavili, prestavili ali pojedli. Peči brnijo. Tovarna stoji.', ['celica', 'joze', 'stiskalnica', 'oksid', 'ventilator']],
];
/** Konec kampanje: diapozitivi, mojstrov zapis in zasluge. → Promise */
export function story(el, name) {
  return new Promise(resolve => {
    let i = 0;
    const total = SLIDES.length + 2;
    const done = () => { window.removeEventListener('keydown', key, true); el.classList.add('mg-hidden'); el.innerHTML = ''; resolve(); };
    const go = d => { i += d; if (i >= total) done(); else { i = Math.max(0, i); show(); } };
    const key = e => { if (e.key === 'ArrowRight' || (e.key === 'Enter' && e.target.tagName !== 'BUTTON')) { e.stopPropagation(); go(1); } else if (e.key === 'ArrowLeft') { e.stopPropagation(); go(-1); } else if (e.key === 'Escape') { e.stopPropagation(); done(); } };
    const show = () => {
      const s = SLIDES[i];
      let body;
      if (s) {
        const url = storyUrl(s[0]);
        body = `<div class="ao-story__pic ao-story__pic--${i + 1}">${s[3].map((u, k) => th(u, k % 2 ? 84 : 112)).join('')}${url ? `<img src="${url}" alt="">` : ''}</div><h2 class="mg-title">${s[1]}</h2><p>${s[2]}</p>`;
      } else if (i === SLIDES.length) body = `<article class="ao-story__note"><h3>Listek na omarici</h3><p>${esc(name)}, petdeset izmen. Izgubili smo tri malice, eno rokavico in nobene hale. Učil sem že mnoge, ampak nihče ni tako lepo postavil palete.</p><p>Jutri pridi prej. Nadure so že vpisane.</p><footer>mojster Jože</footer></article>`;
      else body = `<div class="ao-story__cred"><h2 class="mg-title">Alu obramba</h2><dl><dt>Na izmeni</dt><dd>${esc(name)} in prijatelji</dd><dt>Mojster</dt><dd>Jože</dd><dt>Nadloga</dt><dd>Mojster Oksid in rjavci</dd><dt>Zvoki</dt><dd>Kenney: Impact Sounds, Interface Sounds, Music Jingles (CC0)</dd><dt>Slike</dt><dd>OpenAI GPT Image prek Codexa, rezervna grafika iz kode</dd><dt>Glasba</dt><dd>sintetizator v brskalniku in pet motivov hal</dd><dt>Burek</dt><dd>iz pekarne za vogalom</dd></dl><p>Hvala za igro. Odklenilo se je Nadurno delo.</p></div>`;
      el.innerHTML = `<div class="ao-story" role="dialog" aria-label="Konec zgodbe">${body}<footer><button class="mg-btn" type="button" id="sBack" ${i ? '' : 'disabled'}>←</button><span>${i + 1} / ${total}</span><button class="mg-btn mg-btn--primary" type="button" id="sNext">${i < total - 1 ? 'Naprej' : 'Konec'}</button></footer></div>`;
      fillThumbs(el);
      el.querySelector('img')?.addEventListener('error', e => e.target.remove());
      el.querySelector('#sBack').addEventListener('click', () => go(-1));
      el.querySelector('#sNext').addEventListener('click', () => go(1));
      el.querySelector('#sNext').focus({ preventScroll: true });
    };
    el.classList.remove('mg-hidden');
    window.addEventListener('keydown', key, true);
    show();
  });
}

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
