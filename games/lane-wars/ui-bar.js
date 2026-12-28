// LANE WARS — ui-bar.js: vmesnik med igro: zgornja vrstica, zlato in izkušnje, gumbi enot z razlogom, vrsta, stolpi, kovačnica in rudnik, nova doba, posebni napad, podatki o enoti in tipkovnica.
import { RULES, UNITS, TRAITS, ERAS, BEATS, BEATEN_BY, G, TPS } from './balance.js';
import { unitOf, unitsOf, towerOf, specialOf, ruleOf, incomeOf, banned, hasNext } from './mods.js';
import { FACTIONS } from './factions.js';
import { pressure } from './sim.js';
import { check, specialWait, mineLate, BAN } from './commands.js';
import { sign, icon, isVehicle, imaSlike } from './sprites.js';
import { OZADJA_IMAGES } from './art/ozadja/img/index.js';
import { KOVANEC, IZKUSNJE, KRONA, KLJUCAVNICA, STOLP, KLADIVO, KRAMP, ZAPRI, POSEBNI, scit, znakDobe, znakLjudstva } from './znaki.js';
import { clock } from './stats.js';
import { laneName } from './maps.js';

const $ = (id) => document.getElementById(id);
const html = (el, s) => { if (el._h !== s) { el._h = s; el.innerHTML = s; } };
const cls = (el, name, on) => el.classList.toggle(name, !!on);
const prop = (el, k, v) => { if (el['_' + k] !== v) { el['_' + k] = v; el.style.setProperty(k, v); } };
const label = (el, s) => { if (el._label !== s) { el._label = s; el.setAttribute('aria-label', s); } };
const CLASS = { pehota: 'pehota', strelec: 'strelec', oklep: 'oklep' };
const BEATS_WHO = { pehota: 'pehoto', strelec: 'strelca', oklep: 'oklep' };
const ABOUT = {
  zalet: () => '<b>Zalet:</b> po dolgem teku je prvi udarec dvojen.', scit: (v) => `<b>Ščit:</b> prestreže ${v} % strelov na enote ob sebi.`, eksplozija: () => '<b>Eksplozija:</b> polovica škode zadene tudi sosede tarče.',
  kritje: (v) => `<b>Kritje:</b> ko stoji, dobi ${v} % manj škode od strelcev.`, polje: (v) => `<b>Polje:</b> ščit ${v} HP se obnovi po 3 s brez zadetka.`, ostro: () => '<b>Ostro oko:</b> najprej meri na strelce.',
  odboj: (v) => `<b>Odboj:</b> napadalcu od blizu vrne ${v} % škode.`, popravilo: (v) => `<b>Popravilo:</b> soborcema ob sebi vsako sekundo vrne ${v} HP.`, mreza: (v) => `<b>Mreža:</b> zadeti je ${(v / TPS).toLocaleString('sl')} s počasnejši, pri hoji in udarcih.`,
  prebod: (v) => `<b>Prebod:</b> strel zadene še naslednjega v koloni (${v} % škode).`, plen: (v) => `<b>Plen:</b> njen uboj prinese še ${v} % cene nasprotnikove enote.`, bes: (v) => `<b>Bes:</b> pod polovico HP udari ${v} % močneje.`,
};
const FORGE = 9, SMITH = ['pehota', 'strelec', 'oklep'];    // FORGE = okno naložb v istem prostoru kot izbira stolpa
const pips = (n, max) => '<i class="on"></i>'.repeat(n) + '<i></i>'.repeat(max - n);
const zapri = `<button data-n="9" class="x" aria-label="Zapri">${ZAPRI}</button>`;
const LONG = 420;                                    // ms za dolg pritisk

/** Sličica stez za enoto v vrsti: izbrana črta je debela in svetla. */
const lanes = (n, l) => `<i class="steze">${Array.from({ length: n }, (_, i) => `<i class="${i === l ? 'on' : ''}"></i>`).join('')}</i>`;

/** steza(±1) izbere stezo više ali niže. order(ukaz) pošlje ukaz moje strani; keys() pove, ali tipke zdaj veljajo; pause() preklopi pavzo. */
export function createBar({ order, keys, pause, steza = () => {}, side = 0 }) {
  let imena = null;                                    // [stran 0, stran 1], kadar gleda nekdo tretji
  let st = null, lastGold = 0, era = -1, slot = -1, press = 0, held = false;
  const me = () => st.sides[side];
  const unitAt = (n) => order({ t: 'train', u: unitsOf(me())[n] });

  /** Mesto za stolp: zaklenjeno → dokup, sicer izbira stolpa ali prodaja. */
  function slotAct(i) {
    if (!st) return;
    if (banned(me(), 'stolpi')) return order({ t: 'buySlot' });          // samo pove razlog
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
    const one = (n, pic, name, lv, costs, sub, why) => {
      const price = lv < costs.length ? (why.startsWith('Rudnik') ? 'prepozno' : `${KOVANEC}${costs[lv]}`) : 'največ';
      return `<button data-n="${n}" class="${why ? 'no' : ''}" aria-label="${name}, stopnja ${lv} od ${costs.length}, ${lv < costs.length ? `${costs[lv]} zlata` : 'največ'}"><span>${pic} ${name}</span><small class="pips">${pips(lv, costs.length)}</small><strong>${price}</strong><small>${sub}</small></button>`;
    };
    html($('pick'), SMITH.map((c, n) => one(n, sign(c), CLASS[c], s.smith[c], smith, `+${ruleOf(s, 'smithGain')} % HP, škoda`, check(st, { t: 'smith', side, cls: c }))).join('')
      + one(3, KRAMP, 'rudnik', s.mine, mine, `+${ruleOf(s, 'mineGain')} zlata/s do 5:00`, check(st, { t: 'mine', side })) + zapri);
  }
  function drawPick() {
    cls($('pick'), 'forge', slot === FORGE); if (slot === FORGE) return drawForge();
    const s = me(), w = s.towers[slot];
    const head = w ? `<button data-n="0"><img src="${icon('tower', w.k)}" alt=""><span>Prodaj: ${towerOf(s, w.k).name}<strong>${KOVANEC}+${Math.floor(towerOf(s, w.k).cost * ruleOf(s, 'sell') / 100)}</strong></span></button><span></span>`
      : ERAS[s.era].towers.map((k, n) => { const d = towerOf(s, k); return `<button data-n="${n}" class="${s.gold < d.cost * G ? 'no' : ''}"><img src="${icon('tower', k)}" alt=""><span>${d.name} <strong>${KOVANEC}${d.cost}</strong><small>${d.area ? 'počasen, na območju' : 'hiter, ena tarča'} · ${d.dmg}</small></span></button>`; }).join('');
    html($('pick'), head + zapri);
  }

  /** Podatki o enoti na dolg pritisk ali desni klik. */
  function info(u) {
    cls($('info'), 'on', u); if (!u) return;
    const d = unitOf(me(), u), tr = Object.entries(d.traits || {}).map(([k, v]) => `<p>${ABOUT[k](v)}</p>`).join('');
    html($('info'), `<button aria-label="Zapri">${ZAPRI}</button><span class="port c-${d.cls}"><img src="${icon('unit', u)}" alt=""></span><div><h3>${sign(d.cls)} ${d.name}</h3><p>${d.faction ? `${znakLjudstva(d.faction)} ${FACTIONS[d.faction].name} · ` : ''}${d.elite ? 'elita · ' : ''}${CLASS[d.cls]} · ${KOVANEC}${d.cost} · izdelava ${(d.build / TPS).toLocaleString('sl')} s</p>
      <p>HP <b>${d.hp}</b> · udarec <b>${d.dmg}</b> na ${(d.cd / TPS).toLocaleString('sl')} s${d.cls === 'strelec' ? ' · strelja čez enoto pred sabo' : ''}</p>
      <p>${sign(BEATS[d.cls], '#8df09a')} premaga ${BEATS_WHO[BEATS[d.cls]]} (×1,5) · ${sign(BEATEN_BY[d.cls], '#ff9a80')} pazi se: ${CLASS[BEATEN_BY[d.cls]]}</p>${tr}</div>`);
  }

  const click = (id, f) => $(id).addEventListener('click', (e) => { const b = e.target.closest('button'); if (b && st) f(+b.dataset.n); });
  click('units', (n) => { if (held) { held = false; return; } info(null); unitAt(n); }); click('queue', (n) => order({ t: 'cancel', slot: n })); click('pick', choose);
  const at = (e) => { const b = e.target.closest('#units button'); return b && st ? unitsOf(me())[+b.dataset.n] : null; };
  $('units').addEventListener('pointerdown', (e) => { held = false; clearTimeout(press); const u = at(e); if (u && e.button === 0) press = setTimeout(() => { held = true; info(u); }, LONG); });
  for (const t of ['pointerup', 'pointercancel', 'pointerleave']) $('units').addEventListener(t, () => clearTimeout(press));
  $('units').addEventListener('contextmenu', (e) => { e.preventDefault(); if (e.pointerType !== 'touch') info(at(e)); });
  $('info').addEventListener('click', () => info(null)); $('cv').addEventListener('pointerdown', () => { info(null); if (slot >= 0) pick(-1); });
  for (const i of [0, 1, 2]) $('t' + i).onclick = () => slotAct(i);
  $('forge').onclick = () => { if (st && banned(me(), 'nalozbe')) order({ t: 'mine' }); else if (st) pick(slot === FORGE ? -1 : FORGE); };
  $('evolve').onclick = () => order({ t: 'evolve' });
  $('special').onclick = () => order({ t: 'special' });
  addEventListener('keydown', (e) => {
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || !st || !keys()) return;
    const k = e.key.toLowerCase(), n = '1234'.indexOf(k);
    const map = { q: () => slotAct(0), w: () => slotAct(1), e: () => slotAct(2), z: () => invest(0), x: () => invest(1), c: () => invest(2), m: () => invest(3), f: $('forge').onclick, r: $('evolve').onclick, ' ': $('special').onclick, p: pause, arrowup: () => steza(-1), arrowdown: () => steza(1), escape: () => pick(-1) };
    if (k.length === 1 && n >= 0) { e.preventDefault(); if (slot >= 0) choose(n); else unitAt(n); } else if (map[k]) { e.preventDefault(); map[k](); }
  });

  /** Kratek razlog, zakaj enote ni mogoče poslati. */
  const short = (why, cost, gold) => (why.startsWith(BAN) ? 'zaprto' : why === 'Premalo zlata' ? `še ${KOVANEC}${Math.ceil(cost - gold)}` : why === 'Vrsta je polna' ? 'vrsta polna' : why === 'Igra je končana' ? '' : why.startsWith('Največ') ? (st.lanes.length > 1 ? why.slice(7) : 'steza polna') : why);

  function update(state) {
    st = state;
    const s = me(), foe = st.sides[1 - side], E = ERAS[s.era], units = unitsOf(s), gold = Math.floor(s.gold / G), xp = Math.floor(s.xp / G), hard = pressure(st.t);
    [s, foe].forEach((x, i) => {
      const b = $('hpb' + i); prop(b, '--v', Math.max(0, x.base / x.maxBase).toFixed(3)); cls(b, 'low', x.base * 4 < x.maxBase);
      html($('hpt' + i), `${x.base}`); html($('em' + i), scit(x.era, i)); label(b, `${imena ? `${imena[i]}, ` : i ? 'Nasprotnikova ' : 'Tvoja '}baza: ${x.base} od ${x.maxBase} HP, ${ERAS[x.era].name}`);
    });
    const soon = RULES.pressureAt - st.t;
    html($('clock'), `<b>${clock(st.t)}</b>` + (hard ? `<small>zaostritev ${hard}${st.t > RULES.end - 1800 ? '<br>konec 10:00' : ''}</small>` : soon < 600 ? `<small>zaostritev čez ${Math.ceil(soon / TPS)} s</small>` : '')); cls($('clock'), 'hot', hard);
    const vojska = (x) => { const n = { pehota: 0, strelec: 0, oklep: 0 }; for (const u of x.units) n[UNITS[u.u].cls]++; return Object.entries(n).map(([k, v]) => `<span class="${v ? '' : 'none'}">${sign(k, '#fff')}${v}</span>`).join(''); }, grb = (x) => (x.faction ? `<b class="lj">${znakLjudstva(x.faction)}${FACTIONS[x.faction].name}</b>` : '');
    if (imena) { html($('foeArmy'), [s, foe].map((x) => `<div>${grb(x)}${vojska(x)}<span>${KOVANEC}${Math.floor(x.gold / G)}</span></div>`).join('')); return; }      // gledalec vidi obe strani, gumbov nima
    html($('foeArmy'), (foe.faction ? `<b class="lj">${znakLjudstva(foe.faction)}${FACTIONS[foe.faction].name}</b>` : '') + vojska(foe));
    if (!$('gold').firstChild) $('gold').innerHTML = `${KOVANEC}<b></b><small></small>`;
    const [coin, sum, rate] = $('gold').children; html(sum, `${gold}`); html(rate, `+${incomeOf(s, st.t)}/s`);
    if (gold - lastGold > 2) { coin.classList.remove('pop'); void coin.getBoundingClientRect(); coin.classList.add('pop'); } lastGold = gold;   // nagrada za uboj, ne redni dohodek
    html($('xp'), `<i></i>${IZKUSNJE}<span>${hasNext(s) ? `${xp} / ${E.next}` : E.next ? 'brez nove dobe' : 'zadnja doba'}</span>`); prop($('xp'), '--v', hasNext(s) ? Math.min(1, xp / E.next).toFixed(2) : '1'); cls($('xp'), 'full', hasNext(s) && xp >= E.next);
    label($('xp'), E.next ? `Izkušnje: ${xp} od ${E.next} do nove dobe` : 'Zadnja doba');
    html($('queue'), Array.from({ length: RULES.queue }, (_, i) => { const x = s.queue[i], d = x && unitOf(s, x.u); return x ? `<button data-n="${i}" class="c-${d.cls}" aria-label="Prekliči: ${d.name}${st.lanes.length > 1 ? `, ${laneName(st.lanes.length, x.lane)} steza` : ''}">${st.lanes.length > 1 ? lanes(st.lanes.length, x.lane) : ''}<img class="${d.elite || isVehicle(x.u) ? 'cel' : ''}" src="${icon('unit', x.u)}" alt=""></button>` : '<span></span>'; }).join(''));
    if (s.queue[0]) prop($('queue'), '--p', Math.round(20 * (1 - s.queue[0].left / unitOf(s, s.queue[0].u).build)) * 5 + '%');
    if (era !== s.era) { era = s.era; $('bar').dataset.doba = era; pick(-1); $('units')._h = null; }
    const oz = imaSlike() && OZADJA_IMAGES[`doba${era + 1}-daljava`]; prop(document.body, '--slika', oz ? `url("${new URL(`art/ozadja/img/${oz.f}?v=${oz.v}`, import.meta.url).href}")` : 'none');   // portreti stojijo pred naslikanim ozadjem dobe
    html($('units'), units.map((u, i) => {
      const d = unitOf(s, u), tr = Object.keys(d.traits || {}).map((t) => TRAITS[t]).join(' ');
      return `<button data-n="${i}" class="c-${d.cls} ${d.elite ? 'elite' : ''}" aria-label="${d.name}, ${CLASS[d.cls]}${d.elite ? ', elita' : ''}, ${d.cost} zlata"><span class="bg"><img class="${d.elite || isVehicle(u) ? 'cel' : ''}" src="${icon('unit', u)}" alt=""><i></i></span><span class="cls">${sign(d.cls, '#fff')}</span>${d.elite ? KRONA : ''}${d.faction ? znakLjudstva(d.faction) : ''}`
        + `<span class="txt"><b>${d.name}</b><small class="ok">${tr ? `<span class="x">${tr} · </span>` : ''}×1,5 ${sign(BEATS[d.cls], '#fff')}</small><small class="why"></small></span><strong>${KOVANEC}${d.cost}</strong></button>`;
    }).join(''));
    [...$('units').children].forEach((b, i) => {
      const cost = unitOf(s, units[i]).cost, why = check(st, { t: 'train', side, u: units[i] }), poor = s.gold < cost * G;
      if (b._poor && !poor) { b.classList.remove('shine'); void b.offsetWidth; b.classList.add('shine'); } b._poor = poor;
      const zaprt = why.startsWith(BAN); cls(b, 'no', why); cls(b, 'zaprt', zaprt); cls(b, 'poor', poor && !zaprt); prop(b.firstChild, '--v', zaprt ? 1 : Math.min(1, Math.floor(20 * s.gold / (cost * G)) / 20)); html(b.querySelector('.why'), why ? short(why, cost, s.gold / G) : '');
    });
    const brezStolpov = banned(s, 'stolpi'), brezNalozb = banned(s, 'nalozbe'), cheap = Math.min(...E.towers.map((k) => towerOf(s, k).cost));
    for (const i of [0, 1, 2]) {
      const b = $('t' + i), w = s.towers[i], open = i < s.slots;
      label(b, `Mesto za stolp ${i + 1}: ${brezStolpov ? 'v tej bitki zaprto' : !open ? `zaklenjeno, ${ruleOf(s, 'slotCost')[i]} zlata` : w ? towerOf(s, w.k).name : 'prazno'}`);
      html(b, brezStolpov ? `${KLJUCAVNICA}<small>zaprto</small>` : !open ? `${KLJUCAVNICA}<small>${KOVANEC}${ruleOf(s, 'slotCost')[i]}</small>` : w ? `<img src="${icon('tower', w.k)}" alt=""><small class="ime">${towerOf(s, w.k).name}</small>` : `${STOLP}<small>${KOVANEC}${cheap}+</small>`);
      cls(b, 'no', brezStolpov || i > s.slots || (!open && check(st, { t: 'buySlot', side })) || (open && !w && gold < cheap)); cls(b, 'sel', slot === i);
    }
    if (slot >= 0) drawPick();
    const lv = Object.values(s.smith).reduce((a, b) => a + b, 0), maxed = lv >= 3 * ruleOf(s, 'smithCost').length && (s.mine >= ruleOf(s, 'mineCost').length || mineLate(st, side));
    html($('forge'), brezNalozb ? `${KLJUCAVNICA}<small>zaprto</small>` : `${KLADIVO}<small>${lv || s.mine ? `${lv} · ${s.mine}` : 'naložbe'}</small>`); cls($('forge'), 'no', brezNalozb || maxed || ![...SMITH.map((c) => ({ t: 'smith', cls: c })), { t: 'mine' }].some((c) => !check(st, { ...c, side }))); cls($('forge'), 'sel', slot === FORGE);
    const fill = (v) => `<em style="width:${Math.max(0, Math.min(20, Math.floor(20 * v))) * 5}%"></em>`, wait = Math.ceil(specialWait(st, side) / TPS);
    html($('evolve'), E.next && !hasNext(s) ? `${KLJUCAVNICA}<span>Nova doba</span><small>zaprto</small>` : E.next ? `${fill(xp / E.next)}${znakDobe(s.era + 1)}<span>Nova doba</span><small>${xp >= E.next ? 'pripravljena' : `še ${E.next - xp}`}</small>` : `${znakDobe(s.era)}<span>Zadnja doba</span><small>vse odprto</small>`);
    html($('special'), banned(s, 'napad') ? `${KLJUCAVNICA}<span>${specialOf(s, E.special).name}</span><small>zaprto</small>` : `${fill(1 - wait * TPS / ruleOf(s, 'specialCd'))}${POSEBNI[E.special]}<span>${specialOf(s, E.special).name}</span><small>${wait > 0 ? `čez ${wait} s` : 'pripravljeno'}</small>`);
    for (const t of ['evolve', 'special']) { const no = check(st, { t, side }); cls($(t), 'no', no); cls($(t), 'go', !no); }
  }
  /** Osvetli gumb iz namiga: ['u', n] = enota, ['t0'] = gumb po id-ju, null = nobeden. */
  function mark(m) { document.querySelectorAll('.lw .mark').forEach((b) => b.classList.remove('mark')); if (m) (m[0] === 'u' ? $('units').children[m[1]] : $(m[0]))?.classList.add('mark'); }
  return { update, mark, /** Imeni strani za gledalca (null = igralec). */ gledalec(l) { imena = l; }, reset() { era = -1; lastGold = 1e9; pick(-1); info(null); held = false; } };
}
