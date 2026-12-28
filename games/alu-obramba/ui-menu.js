/* =====================================================================
   ALU OBRAMBA — ui-menu.js: zasloni menija (glavni meni, zemljevid tovarne,
   izzivi, skladišče, priročnik, prosta igra, nastavitve). Brez logike igre.
   ===================================================================== */
import { ui } from '../../shared/hub.js';
import { gameAch } from '../../shared/achievements.js';
import { B } from './balance.js';
import { UNITS, UNIT_IDS, UP_IDS } from './units.js';
import { ENEMIES, ENEMY_IDS } from './enemies.js';
import { enemiesIn, TERRAINS } from './level.js';
import { MINIS, SURV_WORLDS } from './modes.js';
import { thumb } from './art.js';
import { LETTERS } from './letters.js';
import { SKINS, CARDS, SURV_AFTER, PUZ_AFTER, unlockedUnits, isOpen, overOpen, miniOpen, survOpen, puzzleOpen, puzzleSet, allDone, starsTotal, slotsOf, bolts, priceOf, worldDone, lettersOf } from './progress.js';

const esc = ui.esc;
export const num = n => Math.round(n).toLocaleString('sl-SI');
export const ACH = gameAch('alu-obramba');
export const stars = (n, of = 3) => `<span class="ao-stars" role="img" aria-label="${n} od ${of} zvezdic">${Array.from({ length: of }, (_, i) => `<i class="${i < n ? 'on' : ''}">★</i>`).join('')}</span>`;
export const node = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
/** Mesto za sličico; fillThumbs(el) vanj vstavi platno. */
export const th = (id, sz = 64, o = {}) => `<span class="ao-th" data-th="${id}" data-sz="${sz}" ${o.dark ? 'data-dark="1"' : ''} ${o.skin ? `data-skin="${o.skin}"` : ''}></span>`;
export function fillThumbs(el) {
  el.querySelectorAll('[data-th]').forEach(s => s.replaceChildren(thumb(s.dataset.th, +(s.dataset.sz || 64), { shadow: !!s.dataset.dark, skin: s.dataset.skin })));
}
const back = t => `<div class="ao-top"><button class="mg-btn mg-btn--small ao-back" data-go="home" type="button">← Meni</button><h1 class="mg-title">${t}</h1></div>`;

/**
 * @param {HTMLElement} el  @param {string} view home | karta | izzivi | sklad | knjiga | prosta | nast
 * @param {any} m { worlds, levels, prog, ach, set, day, free, book, over }  (over: zemljevid kaže Nadurno delo)
 * @param {Record<string, Function>} on go, level, free, freeSave, share, buy, skin, card, set, book, over, surv, mini, puzzle, story
 */
export function renderMenu(el, view, m, on) {
  el.innerHTML = `<div class="mg-stack ao-view ao-view--${view}">${VIEWS[view](m)}</div>`;
  fillThumbs(el);
  el.querySelectorAll('[data-go]').forEach(b => b.addEventListener('click', () => on.go(b.dataset.go)));
  el.querySelectorAll('[data-lv]').forEach(b => b.addEventListener('click', () => on.level(+b.dataset.lv)));
  BIND[view]?.(el, m, on);
}

const VIEWS = {
  home(m) {
    const p = m.prog, U = unlockedUnits(p, m.levels), d = p.daily[m.day];
    const last = m.levels[m.levels.length - 1], end = p.levels[last.id]?.s > 0, records = Math.max(0, ...Object.values(p.surv));
    const nxt = m.levels.findIndex((L, i) => isOpen(p, m.levels, i) && !p.levels[L.id]?.s);
    const tile = (go, icon, name, sub, cls = '', lock = '') => `<button class="ao-tile ${cls}" type="button" data-go="${go}" ${lock ? 'disabled' : ''}><span class="ao-tile__ic">${icon}</span><b>${name}</b><small>${lock || sub}</small></button>`;
    return `
    <section class="ao-hero">
      <div class="ao-hero__art">${th('stiskalnica', 108)}${th('celica', 84)}<span class="ao-hero__gap"></span>${th('rjavec', 84)}${th('vedro', 100)}</div>
      <div class="ao-hero__txt"><h1 class="mg-title">Alu obramba <button class="ao-gear" type="button" data-go="nast" aria-label="Nastavitve" title="Nastavitve">⚙️</button></h1><p>Rjavci lezejo v halo. Postavi stroje po vrstah, pobiraj ingote in ne spusti nikogar do vrat.</p>
        <div class="ao-purse"><span title="Vijaki">🔩 <b>${num(bolts(p, m.levels))}</b></span><span title="Zvezdice">★ <b>${starsTotal(p)}/${m.levels.length * 3}</b></span></div></div>
      ${nxt >= 0 ? `<button class="mg-btn mg-btn--primary mg-btn--big" type="button" data-lv="${nxt}">▶︎ ${nxt === 0 ? 'Začni prvo izmeno' : `Nadaljuj: ${esc(m.levels[nxt].id)} ${esc(m.levels[nxt].name)}`}</button>` : '<button class="mg-btn mg-btn--primary mg-btn--big" type="button" data-go="karta">★ Lovi manjkajoče zvezdice</button>'}
    </section>
    <div class="ao-tiles">
      ${tile('karta', '🗺️', 'Kampanja', end ? 'Odprto je Nadurno delo' : 'Zemljevid tovarne')}
      ${tile('daily', '📅', 'Dnevni izziv', d ? `Danes: ${num(d.f)} točk` : 'Prvi poskus šteje', d ? '' : 'ao-tile--hot')}
      ${tile('izzivi', '🏆', 'Izzivi', records ? `Preživetje: ${records} valov` : 'Preživetje, mini-igre, uganke')}
      ${tile('nivoji', '🛠️', 'Nivoji', 'Urejevalnik in tedenska izmena')}
      ${tile('skupaj', '👥', 'Z prijatelji', 'Skupna izmena in versus', 'ao-tile--mp')}
      ${tile('prosta', '♾️', 'Prosta igra', 'Sestavi svojo izmeno', '', U.includes('celica') || m.free.link ? '' : 'Odpre se po nivoju 1-1')}
      ${tile('sklad', '🧰', 'Skladišče', 'Nadgradnje in videz')}
      ${tile('knjiga', '📖', 'Priročnik', `${U.length + p.seenE.length}/${UNIT_IDS.length + ENEMY_IDS.length} odkritih`)}
    </div>
    <div class="ao-cols"><div class="mg-card" id="board"></div>
      <div class="mg-card"><h2 class="mg-title">Dosežki</h2><div class="ao-ach">${ACH.map(a => `<div class="${m.ach.has(a.key) ? '' : 'locked'}"><span>${a.icon}</span><div><b>${esc(a.title)}</b><small>${esc(a.desc)}</small></div></div>`).join('')}</div></div></div>`;
  },

  karta(m) {
    const p = m.prog, can = overOpen(p, m.levels), over = m.over && can, rec = over ? p.over : p.levels;
    let i = -1;
    const pick = can ? `<div class="mg-tabs" role="tablist"><button class="mg-tab" type="button" role="tab" data-over="0" aria-selected="${!over}">Kampanja</button><button class="mg-tab" type="button" role="tab" data-over="1" aria-selected="${!!over}">⏰ Nadurno delo</button></div>${over ? '<p class="ao-lead">Isti nivoji, trši rjavci, dva stroja izbere tovarna. Vijakov je za polovico več, zvezdice se štejejo posebej.</p>' : ''}` : '';
    return back('Zemljevid tovarne') + pick + m.worlds.map(w => {
      const st = w.levels.reduce((s, L) => s + (rec[L.id]?.s || 0), 0);
      return `<section class="ao-world ao-world--${w.id}"><header><h2 class="mg-title">${w.id}. ${esc(w.name)}</h2><span>${esc(w.sub)}</span><b>★ ${st}/${w.levels.length * 3}</b></header>
      <ol class="ao-line">${w.levels.map((L, k) => {
        i++;
        const open = over ? overOpen(p, m.levels, i) : isOpen(p, m.levels, i), r = rec[L.id], now = open && !r?.s;
        const rew = over ? null : [].concat(L.reward?.unit || [])[0];
        return `<li class="${open ? '' : 'lock'} ${now ? 'now' : ''} ${r?.s ? 'done' : ''}"><button type="button" data-lv="${i}" ${open ? '' : 'disabled'} aria-label="Nivo ${L.id} ${esc(L.name)}${open ? '' : ', zaklenjen'}" title="${esc(open ? L.name : 'Zaklenjeno')}${r?.b ? ' · rekord ' + num(r.b) : ''}">
          <span class="ao-st">${open ? (L.special ? ({ trak: '📦', sef: '🤖' }[L.special] || '🛟') : k + 1) : '🔒'}${rew && now ? `<span class="ao-st__rew">${th(rew, 30)}</span>` : ''}</span>
          <span class="ao-line__n">${open ? esc(L.name) : ''}</span>${stars(r?.s || 0)}</button></li>`;
      }).join('')}</ol></section>`;
    }).join('') + (can ? '' : '<p class="ao-soon">Ko ubraniš streho, se odpre Nadurno delo.</p>');
  },

  izzivi(m) {
    const p = m.prog, run = p.run.st, name = id => { const L = m.levels.find(x => x.id === id); return `${id}${L ? ' ' + esc(L.name) : ''}`; };
    const lock = id => `<small class="ao-lock">🔒 Po nivoju ${name(id)}</small>`;
    const puz = (kind, icon, title, desc) => {
      const list = puzzleSet(kind), open = puzzleOpen(p, kind, 0), deep = allDone(p, 'puz', list.map(l => l.id)), n = p.deep[kind] || 0;
      return `<div class="mg-card ao-puz"><h3>${icon} ${title}</h3><p>${desc}</p>${open ? `<div class="ao-puz__row">${list.map((l, i) => { const o = puzzleOpen(p, kind, i), r = p.puz[l.id]; return `<button type="button" data-puz="${kind}:${i}" ${o ? '' : 'disabled'} class="${r?.s ? 'done' : o ? 'now' : 'lock'}" aria-label="Uganka ${i + 1} ${esc(l.name)}" title="${esc(l.name)}"><b>${o ? i + 1 : '🔒'}</b>${stars(r?.s || 0)}</button>`; }).join('')}</div><button class="mg-btn ${deep ? 'mg-btn--primary' : ''}" type="button" data-puz="${kind}:deep" ${deep ? '' : 'disabled'}>∞ ${deep ? `Brez konca: ${n + 1}. uganka` : 'Brez konca: reši vseh devet'}</button>` : lock(PUZ_AFTER[kind])}</div>`;
    };
    return back('Izzivi') + `<section class="ao-sec"><h2 class="mg-title">Preživetje</h2><p>Valovi ne nehajo prihajati. Na vsakih pet je premor: stroji ostanejo, kartice izbereš na novo. Ob premoru se izmena shrani.</p>
      ${run ? `<button class="mg-btn mg-btn--primary mg-btn--big ao-resume" type="button" data-surv="resume">▶︎ Nadaljuj: ${TERRAINS[run.w].name}, ${run.round * B.surv.chunk} valov</button>` : ''}
      <div class="ao-surv">${SURV_WORLDS.map(w => { const o = survOpen(p, w), T = TERRAINS[w]; return `<button type="button" class="ao-world--${w} ${o ? '' : 'lock'}" data-surv="${w}" ${o ? '' : 'disabled'}><span class="ao-surv__pic">${th({ 1: 'velikan', 3: 'plavalec', 4: 'skrivac', 5: 'vzmetnik' }[w], 72, { dark: !o })}</span><b>${T.name}</b>${o ? `<small>${p.surv[T.id] ? `Rekord: ${p.surv[T.id]} valov` : 'Še brez rekorda'}</small>` : lock(SURV_AFTER[w])}</button>`; }).join('')}</div></section>
      <section class="ao-sec"><h2 class="mg-title">Mini-igre</h2><div class="ao-minis">${MINIS.map(g => { const o = miniOpen(p, g), r = p.minis[g.id]; return `<button type="button" data-mini="${g.id}" ${o ? '' : 'disabled'} class="${o ? '' : 'lock'}"><span>${g.icon}</span><div><b>${g.name}</b><small>${esc(g.desc)}</small>${o ? stars(r?.s || 0) : lock(g.after)}</div></button>`; }).join('')}</div></section>
      <section class="ao-sec"><h2 class="mg-title">Uganke</h2><div class="ao-cols">${puz('zaboji', '📦', 'Razbij zaboje', 'V zabojih so stroji in rjavci. Kar prileti ven, postavi. Vsi zaboji morajo biti razbiti, hala pa cela.')}${puz('obrat', '🦠', 'Obrnjena izmena', 'Nocoj delaš za Oksida. Za rjo pošiljaj rjavce in v vsaki vrsti enega spravi do levega roba.')}</div></section>
      <div class="mg-card" id="survBoard"></div>`;
  },

  sklad(m) {
    const p = m.prog, have = bolts(p, m.levels);
    const btn = (id, cost) => `<button class="mg-btn ${have >= cost ? 'mg-btn--primary' : ''}" type="button" data-buy="${id}" ${have >= cost ? '' : 'disabled'}>🔩 ${cost}</button>`;
    const sl = priceOf(p, 'slot'), hp = priceOf(p, 'helper'), U = unlockedUnits(p, m.levels);
    const row = (icon, name, desc, id, own) => { const c = priceOf(p, id); return `<div><span class="ao-shop__ic">${icon}</span><div><b>${name}</b><small>${desc}</small></div>${c == null ? `<em>${own}</em>` : btn(id, c)}</div>`; };
    return back('Skladišče') + `<p class="ao-lead">Imaš <b>🔩 ${num(have)}</b>. Vijake dobiš za zmage, zvezdice, dnevni izziv in včasih iz rjavca.</p>
    <div class="mg-card ao-shop">
      <div><span class="ao-shop__ic">🗄️</span><div><b>Dodatna reža</b><small>Pred nivojem vzameš en stroj več. Zdaj ${slotsOf(p)}, največ 10.</small></div>${sl == null ? '<em>Vse kupljeno</em>' : btn('slot', sl)}</div>
      <div><span class="ao-shop__ic">🤏</span><div><b>Pomočnik za pobiranje</b><small>Vajenec sam pobere vsak ingot, ki leži 3 sekunde.</small></div>${hp == null ? '<em>Na izmeni</em>' : btn('helper', hp)}</div>
      ${row('⏱️', 'Hitrejši pomočnik', `Vajenec pobere ingot že po ${String(B.perks.fastHelper).replace('.', ',')} sekunde.${p.buy.helper ? '' : ' Potrebuješ še pomočnika.'}`, 'fast', 'Teče')}
      ${row('🪙', 'Predplačilo', `Vsako izmeno začneš s ${B.perks.start} ingoti več.`, 'start', 'Vpisano')}
      <p class="mg-small mg-muted">Izboljšave ne veljajo v dnevnem izzivu.</p>
    </div>
    <div class="mg-card"><h2 class="mg-title">Nadgradnje strojev</h2><p class="mg-small mg-muted">Nova kartica. Med igro jo postaviš na že postavljen osnovni stroj.</p>
      <div class="ao-ups">${UP_IDS.map(u => { const c = priceOf(p, u), o = U.includes(UNITS[u].over); return `<div class="${c == null ? 'on' : ''}"><button type="button" class="ao-ups__pic" data-info="${u}" aria-label="${esc(UNITS[u].name)}, podrobnosti">${th(u, 76, { dark: !o })}</button><div><b>${esc(UNITS[u].name)}</b><small>Na: ${esc(UNITS[UNITS[u].over].name)}</small>${c == null ? '<em>Odklenjeno</em>' : o ? btn(u, c) : '<small class="ao-lock">🔒 Najprej odkleni osnovni stroj</small>'}</div></div>`; }).join('')}</div></div>
    <div class="mg-card"><h2 class="mg-title">Viličarji</h2><p class="mg-small mg-muted">Samo videz. Vsi peljejo enako hitro.</p>
      <div class="ao-skins">${Object.entries(SKINS).map(([id, s]) => { const c = priceOf(p, id), own = id === 'rumen' || c == null; return `<div class="${p.skin === id ? 'on' : ''}">${th('vilicar', 84, { skin: id })}<b>${s.name}</b>${p.skin === id ? '<em>V uporabi</em>' : own ? `<button class="mg-btn" type="button" data-skin-use="${id}">Uporabi</button>` : btn(id, c)}</div>`; }).join('')}</div></div>
    <div class="mg-card"><h2 class="mg-title">Videz kartic</h2><div class="ao-skins ao-cardskins">${Object.entries(CARDS).map(([id, s]) => { const c = priceOf(p, id), own = id === 'navadna' || c == null; return `<div class="${p.card === id ? 'on' : ''}"><div class="ao-cards ao-cards--${id}"><span class="ao-card">${th('stiskalnica', 54)}<b>100</b></span></div><b>${s.name}</b>${p.card === id ? '<em>V uporabi</em>' : own ? `<button class="mg-btn" type="button" data-card-use="${id}">Uporabi</button>` : btn(id, c)}</div>`; }).join('')}</div></div>`;
  },

  knjiga(m) {
    const p = m.prog, U = unlockedUnits(p, m.levels), tab = m.book || 'stroji', L = lettersOf(p, m.levels);
    const tabs = [['stroji', `Stroji ${U.length}/${UNIT_IDS.length}`], ['rjavci', `Rjavci ${p.seenE.length}/${ENEMY_IDS.length}`], ['pisma', `Pisma ${L.length}/${Object.keys(LETTERS).length}`], ['stat', 'Statistika']];
    const fin = p.levels[m.levels[m.levels.length - 1].id]?.s > 0;
    const grid = tab === 'stat' ? statHtml(p, m) : tab === 'pisma'
      ? `${fin ? '<button class="mg-btn" type="button" data-story="1">🎬 Še enkrat poglej konec</button>' : ''}<div class="ao-letters">${Object.entries(LETTERS).map(([id, l]) => (L.includes(id) ? `<article><h3>${esc(l.title)}</h3><p>${esc(l.text)}</p><footer>${esc(l.sign)}</footer></article>` : '<article class="lock"><p>To pismo še ni prispelo.</p></article>')).join('')}</div>`
      : `<div class="ao-book">${(tab === 'stroji' ? UNIT_IDS : ENEMY_IDS).map(id => {
        const on = (tab === 'stroji' ? U : p.seenE).includes(id), d = UNITS[id] || ENEMIES[id];
        return `<button type="button" ${on ? `data-info="${id}"` : 'disabled'} class="${on ? '' : 'lock'}">${th(id, 76, { dark: !on })}<b>${on ? esc(d.name) : '???'}</b></button>`;
      }).join('')}</div>`;
    return back('Priročnik') + `<div class="mg-tabs" role="tablist">${tabs.map(([k, n]) => `<button class="mg-tab" type="button" role="tab" aria-selected="${k === tab}" data-tab="${k}">${n}</button>`).join('')}</div>${grid}`;
  },

  prosta(m) {
    const f = m.free, pool = ENEMY_IDS.filter(k => k !== 'vodja' && k !== 'rjavec' && k !== 'kolos' && (m.prog.seenE.includes(k) || f.link?.includes(k)));
    const open = w => w === 1 || worldDone(m.prog, m.worlds[w - 2]) || (f.link && f.world === w);
    const seg = (name, opts, v) => `<div class="ao-seg" role="radiogroup">${opts.map(([k, t, dis]) => `<label class="${dis ? 'dis' : ''}"><input type="radio" name="${name}" value="${k}" ${String(k) === String(v) ? 'checked' : ''} ${dis ? 'disabled' : ''}><span>${t}</span></label>`).join('')}</div>`;
    return back('Prosta igra') + `<form class="mg-card ao-free" id="freeForm">
      <div><b class="ao-lbl">Hala</b>${seg('world', Object.entries(TERRAINS).map(([w, T]) => [+w, open(+w) ? T.name : '🔒 ' + T.name, !open(+w)]), f.world)}</div>
      <div><b class="ao-lbl">Težavnost</b>${seg('diff', Object.entries(B.diff).map(([k, d]) => [k, d.name]), f.diff)}</div>
      <label class="ao-range"><b class="ao-lbl">Valovi <output id="oW">${f.waves}</output></b><input type="range" name="waves" min="5" max="40" step="5" value="${f.waves}"></label>
      <label class="ao-range"><b class="ao-lbl">Začetni ingoti <output id="oS">${f.start}</output></b><input type="range" name="start" min="50" max="1000" step="50" value="${f.start}"></label>
      <div><b class="ao-lbl">Kdo pride poleg navadnih rjavcev</b><div class="ao-pool">${pool.map(k => `<label><input type="checkbox" name="pool" value="${k}" ${f.pool.includes(k) ? 'checked' : ''}>${th(k, 52)}<span>${esc(ENEMIES[k].name)}</span></label>`).join('') || '<p class="mg-muted">Druge vrste se pojavijo tukaj, ko jih srečaš v kampanji.</p>'}</div></div>
      <label class="mg-check"><input type="checkbox" name="endless" ${f.endless ? 'checked' : ''}> Neskončni ingoti (peskovnik, brez točk in nagrad)</label>
      <label class="mg-check"><input type="checkbox" name="fast" ${f.fast ? 'checked' : ''}> Začni s hitrostjo ×2</label>
      <div class="ao-seed"><label class="mg-field"><span class="mg-label">Seme izmene</span><input class="mg-input" name="seed" maxlength="24" autocomplete="off" value="${esc(f.seed)}"></label><button class="mg-btn" type="button" id="btnDice" aria-label="Novo seme">🎲</button><button class="mg-btn" type="button" id="btnShare">🔗 Kopiraj povezavo</button></div>
      <button class="mg-btn mg-btn--primary mg-btn--big" type="submit">▶︎ Začni izmeno</button></form>`;
  },

  nast(m) {
    const s = m.set;
    return back('Nastavitve') + `<div class="mg-card ao-set">
      <label class="ao-range"><b class="ao-lbl">Glasba</b><input type="range" id="sMus" min="0" max="1" step="0.05" value="${s.music}"></label>
      <label class="ao-range"><b class="ao-lbl">Učinki</b><input type="range" id="sSfx" min="0" max="1" step="0.05" value="${s.sfx}"></label>
      <label class="mg-check"><input type="checkbox" id="sMute" ${s.mute ? 'checked' : ''}> Utišaj vse</label>
      <label class="mg-field"><b class="ao-lbl">Grafika</b><select class="mg-select" id="sGfx"><option value="slike" ${s.gfx === 'slike' ? 'selected' : ''}>Ilustracije</option><option value="klasicna" ${s.gfx === 'klasicna' ? 'selected' : ''}>Klasična</option></select></label>
      <label class="mg-check"><input type="checkbox" id="sJoze" ${s.joze ? 'checked' : ''}> Mojster Jože pred nivojem kaj pove</label>
    </div>
    <div class="mg-card ao-help"><h2 class="mg-title">Kontrole</h2><p>Tapni kartico, nato polje. Z miško lahko kartico tudi potegneš na polje. Čez ingote samo potegni.</p>
      <p><kbd class="mg-kbd">1</kbd>–<kbd class="mg-kbd">9</kbd>, <kbd class="mg-kbd">0</kbd> kartice · <kbd class="mg-kbd">R</kbd> odstranjevalec · <kbd class="mg-kbd">T</kbd> popravilo · <kbd class="mg-kbd">F</kbd> hitrost · <kbd class="mg-kbd">P</kbd> ali <kbd class="mg-kbd">Esc</kbd> pavza</p></div>`;
  },
};

/** Statistika: števci iz napredka, uničeni po vrstah, najljubši stroj. */
function statHtml(p, m) {
  const by = Object.entries(p.stats.by).sort((a, b) => b[1] - a[1]), placed = Object.entries(p.stats.placed).sort((a, b) => b[1] - a[1]), fav = placed[0];
  const sv = Object.entries(p.surv).sort((a, b) => b[1] - a[1])[0], max = by[0]?.[1] || 1;
  const T = sv && Object.values(TERRAINS).find(t => t.id === sv[0]), won = k => Object.values(p[k]).filter(v => v.s > 0).length;
  const box = (n, t) => `<div><b>${n}</b><small>${t}</small></div>`;
  return `<div class="ao-stat">${box(num(p.stats.games), 'odigranih izmen')}${box(num(p.stats.kills), 'uničenih rjavcev')}${box(num(placed.reduce((s, x) => s + x[1], 0)), 'postavljenih strojev')}${box(sv ? sv[1] : '–', sv ? `valov, najdaljše preživetje (${T.name})` : 'najdaljše preživetje')}${box(`${won('levels')}/${m.levels.length}`, 'nivojev kampanje')}${box(`${won('over')}/${m.levels.length}`, 'nivojev Nadurnega dela')}${box(`${won('minis')}/${MINIS.length}`, 'mini-iger')}${box(`${won('puz')}/18`, 'ugank')}</div>
    ${fav ? `<div class="mg-card ao-fav">${th(fav[0], 96)}<div><small>Najljubši stroj</small><b>${esc(UNITS[fav[0]].name)}</b><p>Postavljen ${num(fav[1])}-krat. Takoj za njim: ${placed.slice(1, 4).map(([u, n]) => `${esc(UNITS[u].name)} (${num(n)})`).join(', ') || 'nihče'}.</p></div></div>` : ''}
    <div class="mg-card"><h2 class="mg-title">Uničeni po vrstah</h2>${by.length ? `<div class="ao-kills">${by.map(([k, n]) => `<div>${th(k, 40)}<span>${esc(ENEMIES[k].name)}</span><i><u style="width:${Math.max(2, n / max * 100)}%"></u></i><b>${num(n)}</b></div>`).join('')}</div>` : '<p class="mg-muted">Števci po vrstah tečejo od te različice naprej.</p>'}</div>`;
}

const BIND = {
  karta(el, m, on) { el.querySelectorAll('[data-over]').forEach(b => b.addEventListener('click', () => on.over(b.dataset.over === '1'))); },
  izzivi(el, m, on) {
    el.querySelectorAll('[data-surv]').forEach(b => b.addEventListener('click', () => on.surv(b.dataset.surv === 'resume' ? 0 : +b.dataset.surv)));
    el.querySelectorAll('[data-mini]').forEach(b => b.addEventListener('click', () => on.mini(b.dataset.mini)));
    el.querySelectorAll('[data-puz]').forEach(b => b.addEventListener('click', () => { const [k, i] = b.dataset.puz.split(':'); on.puzzle(k, i === 'deep' ? -1 : +i); }));
  },
  sklad(el, m, on) {
    el.querySelectorAll('[data-info]').forEach(b => b.addEventListener('click', () => infoModal(b.dataset.info, m.levels)));
    el.querySelectorAll('[data-card-use]').forEach(b => b.addEventListener('click', () => on.card(b.dataset.cardUse)));
    el.querySelectorAll('[data-buy]').forEach(b => b.addEventListener('click', () => on.buy(b.dataset.buy)));
    el.querySelectorAll('[data-skin-use]').forEach(b => b.addEventListener('click', () => on.skin(b.dataset.skinUse)));
  },
  knjiga(el, m, on) {
    el.querySelector('[data-story]')?.addEventListener('click', () => on.story());
    el.querySelectorAll('[data-tab]').forEach(b => b.addEventListener('click', () => on.book(b.dataset.tab)));
    el.querySelectorAll('[data-info]').forEach(b => b.addEventListener('click', () => infoModal(b.dataset.info, m.levels)));
  },
  prosta(el, m, on) {
    const f = el.querySelector('#freeForm');
    const read = () => {
      const d = new FormData(f);
      return { world: +d.get('world') || 1, diff: d.get('diff') || 'normalna', waves: +d.get('waves'), start: +d.get('start'), pool: d.getAll('pool'), endless: d.has('endless'), fast: d.has('fast'), seed: String(d.get('seed') || '').trim() || 'izmena' };
    };
    f.addEventListener('input', () => { el.querySelector('#oW').textContent = f.elements.waves.value; el.querySelector('#oS').textContent = f.elements.start.value; on.freeSave(read()); });
    el.querySelector('#btnDice').addEventListener('click', () => { f.elements.seed.value = Math.random().toString(36).slice(2, 8); on.freeSave(read()); });
    el.querySelector('#btnShare').addEventListener('click', () => on.share(read()));
    f.addEventListener('submit', e => { e.preventDefault(); on.free(read()); });
  },
  nast(el, m, on) {
    const at = (s, ev, fn) => el.querySelector(s).addEventListener(ev, e => on.set(fn(e.target)));
    at('#sMus', 'input', t => ({ music: +t.value })); at('#sSfx', 'input', t => ({ sfx: +t.value }));
    at('#sMute', 'change', t => ({ mute: t.checked })); at('#sGfx', 'change', t => ({ gfx: t.value })); at('#sJoze', 'change', t => ({ joze: t.checked }));
  },
};

/* ------------------------------------------------------------ priročnik: podrobnosti */

const word = (v, t) => t.find(([n]) => v <= n)[1];
export function infoModal(id, levels) {
  const u = UNITS[id], e = ENEMIES[id], rows = [], dec = n => String(n).replace('.', ',');
  if (u) {
    rows.push(['Cena', u.cost ? `${u.cost} ingotov` : 'zastonj'], ['Vzdržljivost', num(u.hp)], ['Ohlajanje kartice', `${u.cd} s`]);
    if (u.dps) rows.push(['Škoda', `${u.dps} na sekundo`]);
    else if (u.dmg) rows.push(['Škoda', u.rate ? `${u.dmg * (u.burst || 1)} vsakih ${dec(u.rate)} s` : num(u.dmg)]);
    if (u.range) rows.push(['Doseg', `${u.range} ${u.range < 5 ? 'polja' : 'polj'}`]);
    if (u.night) rows.push(['Izmena', 'samo nočna']);
    if (u.up) rows.push(['Leteči', 'zadene jih']);
    const L = levels.find(l => [].concat(l.reward?.unit || []).includes(id));
    if (u.over) rows.push(['Postavi na', UNITS[u.over].name]);
    rows.push(['Odklene se', u.up2 ? 'v skladišču' : L ? `po nivoju ${L.id}` : 'na začetku']);
  } else {
    rows.push(['Vzdržljivost', num(e.hp)]);
    if (e.armor) rows.push(['Oprema', `zdrži ${num(e.armor)}, magnet jo sname`]);
    rows.push(['Hitrost', word(e.speed, [[0.15, 'zelo počasen'], [0.2, 'počasen'], [0.3, 'srednje hiter'], [9, 'hiter']])], ['Škoda', e.smash || id === 'valjar' ? 'en udarec, en stroj' : !e.bite ? 'strojev ne grize' : e.acid ? `kislina, ${e.acid} na brizg` : `${e.bite} na sekundo`]);
    const L = levels.filter(l => enemiesIn(l).includes(id)).map(l => l.id);
    if (levels.length > 1 && L.length) rows.push(['Pojavi se', L.length > 6 ? `od nivoja ${L[0]} naprej` : `${L.length === 1 ? 'nivo' : 'nivoji'} ${L.join(', ')}`]);
  }
  const d = u || e;
  const el = node(`<div class="ao-info">${th(id, 132)}<div><p>${esc(d.desc)}</p><dl>${rows.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl><p class="ao-note">${esc(d.note)}<small>mojster Jože</small></p></div></div>`);
  fillThumbs(el);
  return ui.modal({ title: d.name, content: el, wide: true, actions: [{ label: 'Zapri', value: true, kind: 'primary' }] });
}
