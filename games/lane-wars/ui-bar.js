// LANE WARS — ui-bar.js: gumbi enot, vrste, stolpov, nove dobe in posebnega napada, izbira stolpa ter zgornja vrstica in bližnjice na tipkovnici.
import { RULES as R, UNITS, TRAITS, ERAS, BEATS, G, TPS } from './balance.js';
import { unitOf, towerOf, specialOf, ruleOf } from './mods.js';
import { pressure } from './sim.js';
import { check, specialWait } from './commands.js';
import { sign } from './sprites.js';

const $ = (id) => document.getElementById(id);
const html = (el, s) => { if (el._h !== s) { el._h = s; el.innerHTML = s; } };
const cls = (el, name, on) => el.classList.toggle(name, !!on);
export const clock = (t) => `${Math.floor(t / TPS / 60)}:${String(Math.floor(t / TPS) % 60).padStart(2, '0')}`;

/** order(ukaz) pošlje ukaz moje strani; keys() pove, ali tipke zdaj veljajo; pause() preklopi pavzo. */
export function createBar({ order, keys, pause, side = 0 }) {
  let st = null, era = -1, slot = -1;
  const me = () => st.sides[side];
  const unitAt = (n) => order({ t: 'train', u: ERAS[me().era].units[n] });

  /** Mesto za stolp: zaklenjeno → dokup, sicer izbira stolpa ali prodaja. */
  function slotAct(i) {
    if (!st) return;
    if (i >= me().slots) { pick(-1); order({ t: 'buySlot' }); } else pick(slot === i ? -1 : i);
  }
  function pick(i) { slot = i; cls($('pick'), 'on', i >= 0); if (i >= 0) drawPick(); }
  function choose(n) {
    const w = me().towers[slot];
    if (w ? n === 0 : n < 2) order(w ? { t: 'sell', slot } : { t: 'tower', slot, k: ERAS[me().era].towers[n] });
    pick(-1);
  }
  function drawPick() {
    const s = me(), w = s.towers[slot];
    const head = w ? `<button data-n="0">Prodaj: ${towerOf(s, w.k).name}<small><strong>🪙 +${Math.floor(towerOf(s, w.k).cost * R.sell / 100)}</strong></small></button><span></span>`
      : ERAS[s.era].towers.map((k, n) => { const d = towerOf(s, k); return `<button data-n="${n}" class="${s.gold < d.cost * G ? 'no' : ''}">${d.name} <strong>🪙 ${d.cost}</strong><small>${d.area ? 'počasen, škoda na območju' : 'hiter, ena tarča'} · ${d.dmg} na strel</small></button>`; }).join('');
    html($('pick'), head + '<button data-n="9" aria-label="Zapri">✕</button>');
  }

  const click = (id, f) => $(id).addEventListener('click', (e) => { const b = e.target.closest('button'); if (b && st) f(+b.dataset.n); });
  click('units', unitAt); click('queue', (n) => order({ t: 'cancel', slot: n })); click('pick', choose);
  for (const i of [0, 1, 2]) $('t' + i).onclick = () => slotAct(i);
  $('evolve').onclick = () => order({ t: 'evolve' });
  $('special').onclick = () => order({ t: 'special' });
  addEventListener('keydown', (e) => {
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || !st || !keys()) return;
    const k = e.key.toLowerCase(), n = '1234'.indexOf(k);
    const map = { q: () => slotAct(0), w: () => slotAct(1), e: () => slotAct(2), r: $('evolve').onclick, ' ': $('special').onclick, p: pause, escape: () => pick(-1) };
    if (k.length === 1 && n >= 0) { e.preventDefault(); if (slot >= 0) choose(n); else unitAt(n); } else if (map[k]) { e.preventDefault(); map[k](); }
  });

  function update(state) {
    st = state;
    const s = me(), foe = st.sides[1 - side], E = ERAS[s.era], gold = Math.floor(s.gold / G), xp = Math.floor(s.xp / G), press = pressure(st.t);
    [s, foe].forEach((x, i) => { $('hp' + i).style.width = 100 * x.base / x.maxBase + '%'; html($('hpt' + i), `${x.base} / ${x.maxBase} · ${ERAS[x.era].name}`); });
    html($('clock'), clock(st.t) + (press ? `<small>zaostritev ${press}</small>` : '')); cls($('clock'), 'hot', press);
    const n = { pehota: 0, strelec: 0, oklep: 0 }; for (const u of foe.units) n[UNITS[u.u].cls]++;
    html($('foeArmy'), '<b>Njegovi:</b> ' + Object.entries(n).map(([k, v]) => `<span>${sign(k, '#ff6b5e')}${v}</span>`).join(''));
    html($('gold'), `🪙 ${gold}`); html($('xp'), `✨ ${xp}`);
    html($('queue'), s.queue.map((q, i) => { const d = unitOf(s, q.u); return `<button data-n="${i}" aria-label="Prekliči: ${d.name}">${sign(d.cls, d.elite ? '#ffd45e' : '#4da3ff')}${i ? '' : `<em style="width:${Math.round(20 * (1 - q.left / d.build)) * 5}%"></em>`}</button>`; }).join(''));
    if (era !== s.era) {
      era = s.era; pick(-1);
      html($('units'), E.units.map((u, i) => { const d = unitOf(s, u), tr = Object.keys(d.traits || {}).map((t) => TRAITS[t]).join(' '); return `<button data-n="${i}"><span>${sign(d.cls, d.elite ? '#ffd45e' : '#4da3ff')}</span>${d.name}<strong>${d.cost}</strong><small>${tr ? tr + ' ' : ''}×1,5 ${sign(BEATS[d.cls], '#b9c1d0')}</small></button>`; }).join(''));
    }
    [...$('units').children].forEach((b, i) => cls(b, 'no', check(st, { t: 'train', side, u: E.units[i] })));
    const cheap = Math.min(...E.towers.map((k) => towerOf(s, k).cost));
    for (const i of [0, 1, 2]) {
      const b = $('t' + i), w = s.towers[i], open = i < s.slots;
      html(b, !open ? `<span>🔒 Mesto</span><small>🪙 ${R.slotCost[i]}</small>` : w ? `<span>${towerOf(s, w.k).name}</span><small>stoji</small>` : `<span>Postavi stolp</span><small>od 🪙 ${cheap}</small>`);
      cls(b, 'no', i > s.slots || (!open && check(st, { t: 'buySlot', side })) || (open && !w && gold < cheap));
    }
    if (slot >= 0) drawPick();
    const fill = (v) => `<em style="width:${Math.max(0, Math.min(20, Math.floor(20 * v))) * 5}%"></em>`, wait = Math.ceil(specialWait(st, side) / TPS);
    html($('evolve'), E.next ? `${fill(xp / E.next)}<span>Nova doba</span><small>✨ ${E.next}</small>` : '<span>Zadnja doba</span>');
    html($('special'), `${fill(1 - wait * TPS / ruleOf(s, 'specialCd'))}<span>${specialOf(s, E.special).name}</span><small>${wait > 0 ? wait + ' s' : 'pripravljeno'}</small>`);
    for (const t of ['evolve', 'special']) { const no = check(st, { t, side }); cls($(t), 'no', no); cls($(t), 'go', !no); }
  }
  return { update, reset() { era = -1; pick(-1); } };
}
