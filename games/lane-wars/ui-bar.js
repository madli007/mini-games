// LANE WARS — ui-bar.js: vmesnik med igro: zgornja vrstica, zlato in izkušnje, gumbi enot z razlogom, vrsta, stolpi, kovačnica in rudnik, nova doba, posebni napad, podatki o enoti in tipkovnica.
import { RULES, UNITS, TRAITS, ERAS, BEATS, BEATEN_BY, G, TPS } from './balance.js';
import { unitOf, towerOf, specialOf, ruleOf, incomeOf } from './mods.js';
import { pressure } from './sim.js';
import { check, specialWait, mineLate } from './commands.js';
import { sign, icon } from './sprites.js';
import { clock } from './stats.js';

const $ = (id) => document.getElementById(id);
const html = (el, s) => { if (el._h !== s) { el._h = s; el.innerHTML = s; } };
const cls = (el, name, on) => el.classList.toggle(name, !!on);
const CLASS = { pehota: 'pehota', strelec: 'strelec', oklep: 'oklep' };
const BEATS_WHO = { pehota: 'pehoto', strelec: 'strelca', oklep: 'oklep' };
const ABOUT = {
  zalet: () => '<b>Zalet:</b> po dolgem teku je prvi udarec dvojen.', scit: (v) => `<b>Ščit:</b> prestreže ${v} % strelov na enote ob sebi.`, eksplozija: () => '<b>Eksplozija:</b> polovica škode zadene tudi sosede tarče.',
  kritje: (v) => `<b>Kritje:</b> ko stoji, dobi ${v} % manj škode od strelcev.`, polje: (v) => `<b>Polje:</b> ščit ${v} HP se obnovi po 3 s brez zadetka.`, ostro: () => '<b>Ostro oko:</b> najprej meri na strelce.',
};
const FORGE = 9, SMITH = ['pehota', 'strelec', 'oklep'];    // FORGE = okno 🔨 v istem prostoru kot izbira stolpa
const pips = (n, max) => '●'.repeat(n) + '○'.repeat(max - n);
const LONG = 420;                                    // ms za dolg pritisk

/** order(ukaz) pošlje ukaz moje strani; keys() pove, ali tipke zdaj veljajo; pause() preklopi pavzo. */
export function createBar({ order, keys, pause, side = 0 }) {
  let st = null, era = -1, slot = -1, press = 0, held = false;
  const me = () => st.sides[side];
  const unitAt = (n) => order({ t: 'train', u: ERAS[me().era].units[n] });

  /** Mesto za stolp: zaklenjeno → dokup, sicer izbira stolpa ali prodaja. */
  function slotAct(i) {
    if (!st) return;
    if (i >= me().slots) { pick(-1); order({ t: 'buySlot' }); } else pick(slot === i ? -1 : i);
  }
  function pick(i) { slot = i; cls($('pick'), 'on', i >= 0); info(null); if (i >= 0) drawPick(); }
  /** Naložba 0–2 = kovačnica (razred), 3 = rudnik; okno ostane odprto za naslednji nakup. */
  const invest = (n) => order(n === 3 ? { t: 'mine' } : { t: 'smith', cls: SMITH[n] });
  function choose(n) {
    if (slot === FORGE) { if (n < 4) invest(n); else pick(-1); return; }
    const w = me().towers[slot];
    if (w ? n === 0 : n < 2) order(w ? { t: 'sell', slot } : { t: 'tower', slot, k: ERAS[me().era].towers[n] });
    pick(-1);
  }
  function drawForge() {
    const s = me(), smith = ruleOf(s, 'smithCost'), mine = ruleOf(s, 'mineCost');
    const one = (n, pic, name, lv, costs, sub, why) => `<button data-n="${n}" class="${why ? 'no' : ''}"><span>${pic} ${name}</span><small class="pips">${pips(lv, costs.length)}</small><strong>${lv < costs.length ? (why.startsWith('Rudnik') ? 'prepozno' : `🪙 ${costs[lv]}`) : 'največ'}</strong><small>${sub}</small></button>`;
    html($('pick'), SMITH.map((c, n) => one(n, sign(c), CLASS[c], s.smith[c], smith, `+${ruleOf(s, 'smithGain')} % HP, škoda`, check(st, { t: 'smith', side, cls: c }))).join('')
      + one(3, '⛏️', 'rudnik', s.mine, mine, `+${ruleOf(s, 'mineGain')} 🪙/s do 5:00`, check(st, { t: 'mine', side })) + '<button data-n="9" aria-label="Zapri">✕</button>');
  }
  function drawPick() {
    cls($('pick'), 'forge', slot === FORGE); if (slot === FORGE) return drawForge();
    const s = me(), w = s.towers[slot];
    const head = w ? `<button data-n="0"><img src="${icon('tower', w.k)}" alt=""><span>Prodaj: ${towerOf(s, w.k).name}<strong>🪙 +${Math.floor(towerOf(s, w.k).cost * ruleOf(s, 'sell') / 100)}</strong></span></button><span></span>`
      : ERAS[s.era].towers.map((k, n) => { const d = towerOf(s, k); return `<button data-n="${n}" class="${s.gold < d.cost * G ? 'no' : ''}"><img src="${icon('tower', k)}" alt=""><span>${d.name} <strong>🪙 ${d.cost}</strong><small>${d.area ? 'počasen, na območju' : 'hiter, ena tarča'} · ${d.dmg}</small></span></button>`; }).join('');
    html($('pick'), head + '<button data-n="9" aria-label="Zapri">✕</button>');
  }

  /** Podatki o enoti na dolg pritisk ali desni klik. */
  function info(u) {
    cls($('info'), 'on', u); if (!u) return;
    const d = unitOf(me(), u), tr = Object.entries(d.traits || {}).map(([k, v]) => `<p>${ABOUT[k](v)}</p>`).join('');
    html($('info'), `<button aria-label="Zapri">✕</button><img src="${icon('unit', u)}" alt=""><div><h3>${sign(d.cls)} ${d.name}</h3><p>${d.elite ? 'elita · ' : ''}${CLASS[d.cls]} · 🪙 ${d.cost} · izdelava ${(d.build / TPS).toLocaleString('sl')} s</p>
      <p>HP <b>${d.hp}</b> · udarec <b>${d.dmg}</b> na ${(d.cd / TPS).toLocaleString('sl')} s${d.cls === 'strelec' ? ' · strelja čez enoto pred sabo' : ''}</p>
      <p>${sign(BEATS[d.cls], '#8df09a')} premaga ${BEATS_WHO[BEATS[d.cls]]} (×1,5) · ${sign(BEATEN_BY[d.cls], '#ff9a80')} pazi se: ${CLASS[BEATEN_BY[d.cls]]}</p>${tr}</div>`);
  }

  const click = (id, f) => $(id).addEventListener('click', (e) => { const b = e.target.closest('button'); if (b && st) f(+b.dataset.n); });
  click('units', (n) => { if (held) { held = false; return; } info(null); unitAt(n); }); click('queue', (n) => order({ t: 'cancel', slot: n })); click('pick', choose);
  const at = (e) => { const b = e.target.closest('#units button'); return b && st ? ERAS[me().era].units[+b.dataset.n] : null; };
  $('units').addEventListener('pointerdown', (e) => { held = false; clearTimeout(press); const u = at(e); if (u && e.button === 0) press = setTimeout(() => { held = true; info(u); }, LONG); });
  for (const t of ['pointerup', 'pointercancel', 'pointerleave']) $('units').addEventListener(t, () => clearTimeout(press));
  $('units').addEventListener('contextmenu', (e) => { e.preventDefault(); if (e.pointerType !== 'touch') info(at(e)); });
  $('info').addEventListener('click', () => info(null)); $('cv').addEventListener('pointerdown', () => { info(null); if (slot >= 0) pick(-1); });
  for (const i of [0, 1, 2]) $('t' + i).onclick = () => slotAct(i);
  $('forge').onclick = () => { if (st) pick(slot === FORGE ? -1 : FORGE); };
  $('evolve').onclick = () => order({ t: 'evolve' });
  $('special').onclick = () => order({ t: 'special' });
  addEventListener('keydown', (e) => {
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || !st || !keys()) return;
    const k = e.key.toLowerCase(), n = '1234'.indexOf(k);
    const map = { q: () => slotAct(0), w: () => slotAct(1), e: () => slotAct(2), z: () => invest(0), x: () => invest(1), c: () => invest(2), m: () => invest(3), f: $('forge').onclick, r: $('evolve').onclick, ' ': $('special').onclick, p: pause, escape: () => pick(-1) };
    if (k.length === 1 && n >= 0) { e.preventDefault(); if (slot >= 0) choose(n); else unitAt(n); } else if (map[k]) { e.preventDefault(); map[k](); }
  });

  /** Kratek razlog, zakaj enote ni mogoče poslati. */
  const short = (why, cost, gold) => (why === 'Premalo zlata' ? `še 🪙 ${Math.ceil(cost - gold)}` : why === 'Vrsta je polna' ? 'vrsta polna' : why === 'Igra je končana' ? '' : why.startsWith('Največ') ? 'steza polna' : why);

  for (const i of [0, 1, 2]) $('t' + i).setAttribute('aria-label', `Mesto za stolp ${i + 1}`);

  function update(state) {
    st = state;
    const s = me(), foe = st.sides[1 - side], E = ERAS[s.era], gold = Math.floor(s.gold / G), xp = Math.floor(s.xp / G), hard = pressure(st.t);
    [s, foe].forEach((x, i) => { $('hp' + i).style.width = 100 * x.base / x.maxBase + '%'; html($('hpt' + i), `${x.base} HP · ${ERAS[x.era].name}`); cls($('hp' + i).parentNode, 'low', x.base * 4 < x.maxBase); });
    const soon = RULES.pressureAt - st.t;
    html($('clock'), clock(st.t) + (hard ? `<small>zaostritev ${hard}${st.t > RULES.end - 1800 ? ' · konec 10:00' : ''}</small>` : soon < 600 ? `<small>zaostritev čez ${Math.ceil(soon / TPS)} s</small>` : '')); cls($('clock'), 'hot', hard);
    const n = { pehota: 0, strelec: 0, oklep: 0 }; for (const u of foe.units) n[UNITS[u.u].cls]++;
    html($('foeArmy'), '<b>Njegovi:</b> ' + Object.entries(n).map(([k, v]) => `<span class="${v ? '' : 'none'}">${sign(k, '#ff8a75')}${v}</span>`).join(''));
    html($('gold'), `🪙 ${gold}<small>+${incomeOf(s, st.t)}/s</small>`); html($('xp'), `✨ ${E.next ? `${xp}<small>/ ${E.next}</small>` : xp}`);
    const q = s.queue.map((x, i) => { const d = unitOf(s, x.u); return `<button data-n="${i}" aria-label="Prekliči: ${d.name}"><img src="${icon('unit', x.u)}" alt="">${i ? '' : `<em style="width:${Math.round(20 * (1 - x.left / d.build)) * 5}%"></em>`}</button>`; }).join('');
    html($('queue'), q || '<small>vrsta je prazna</small>');
    if (era !== s.era) { era = s.era; pick(-1); $('units')._h = null; }
    {
      html($('units'), E.units.map((u, i) => { const d = unitOf(s, u), tr = Object.keys(d.traits || {}).map((t) => TRAITS[t]).join(' '); return `<button data-n="${i}" class="${d.elite ? 'elite' : ''}" aria-label="${d.name}, ${CLASS[d.cls]}, ${d.cost} zlata"><span class="pic"><img src="${icon('unit', u)}" alt="">${sign(d.cls, d.elite ? '#ffd45e' : '#dff1ff')}</span><b>${d.name}</b><strong>🪙 ${d.cost}</strong><small class="ok">${tr ? `${tr}<span class="x"> · ×1,5</span>` : '×1,5'} ${sign(BEATS[d.cls], '#b9c1d0')}</small><small class="why"></small></button>`; }).join(''));
    }
    [...$('units').children].forEach((b, i) => { const why = check(st, { t: 'train', side, u: E.units[i] }); cls(b, 'no', why); html(b.lastChild, why ? short(why, unitOf(s, E.units[i]).cost, s.gold / G) : ''); });
    const cheap = Math.min(...E.towers.map((k) => towerOf(s, k).cost));
    for (const i of [0, 1, 2]) {
      const b = $('t' + i), w = s.towers[i], open = i < s.slots;
      html(b, !open ? `<span>🔒</span><small>🪙 ${ruleOf(s, 'slotCost')[i]}</small>` : w ? `<img src="${icon('tower', w.k)}" alt=""><small>${towerOf(s, w.k).name}</small>` : `<span>＋ Stolp</span><small>🪙 ${cheap}+</small>`);
      cls(b, 'no', i > s.slots || (!open && check(st, { t: 'buySlot', side })) || (open && !w && gold < cheap)); cls(b, 'sel', slot === i);
    }
    if (slot >= 0) drawPick();
    const lv = Object.values(s.smith).reduce((a, b) => a + b, 0), maxed = lv >= 3 * ruleOf(s, 'smithCost').length && (s.mine >= ruleOf(s, 'mineCost').length || mineLate(st, side));
    html($('forge'), `<span>🔨</span><small>${lv || s.mine ? `${lv ? `⚔${lv}` : ''} ${s.mine ? `⛏${s.mine}` : ''}` : 'naložbe'}</small>`); cls($('forge'), 'no', maxed || ![...SMITH.map((c) => ({ t: 'smith', cls: c })), { t: 'mine' }].some((c) => !check(st, { ...c, side }))); cls($('forge'), 'sel', slot === FORGE);
    const fill = (v) => `<em style="width:${Math.max(0, Math.min(20, Math.floor(20 * v))) * 5}%"></em>`, wait = Math.ceil(specialWait(st, side) / TPS);
    html($('evolve'), E.next ? `${fill(xp / E.next)}<span><span class="em">⏫ </span>Nova doba</span><small>${xp >= E.next ? 'pripravljena' : `še ✨ ${E.next - xp}`}</small>` : '<span>Zadnja doba</span><small>vse odprto</small>');
    html($('special'), `${fill(1 - wait * TPS / ruleOf(s, 'specialCd'))}<span><span class="em">☄️ </span>${specialOf(s, E.special).name}</span><small>${wait > 0 ? `čez ${wait} s` : 'pripravljeno'}</small>`);
    for (const t of ['evolve', 'special']) { const no = check(st, { t, side }); cls($(t), 'no', no); cls($(t), 'go', !no); }
  }
  /** Osvetli gumb iz namiga: ['u', n] = enota, ['t0'] = gumb po id-ju, null = nobeden. */
  function mark(m) { document.querySelectorAll('.lw .mark').forEach((b) => b.classList.remove('mark')); if (m) (m[0] === 'u' ? $('units').children[m[1]] : $(m[0]))?.classList.add('mark'); }
  return { update, mark, reset() { era = -1; pick(-1); info(null); held = false; } };
}
