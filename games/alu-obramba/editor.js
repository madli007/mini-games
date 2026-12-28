/* =====================================================================
   ALU OBRAMBA — editor.js: urejevalnik nivojev (zavihki Teren, Valovi, Pravila, Objava). Samo zaslon:
   zapis, preverjanje in avtopilot so v custom.js, osnutki v drafts.js, objava v community.js.
   Dotik: tapni orodje, nato polje oziroma časovnico; rjavce in valove se da po časovnici tudi vleči.
   ===================================================================== */
import { ui } from '../../shared/hub.js';
import { B } from './balance.js';
import { UNITS, UNIT_IDS } from './units.js';
import { ENEMIES } from './enemies.js';
import { GOALS, TERRAINS, normalizeLevel, allowedUnits } from './level.js';
import { MODS } from './daily.js';
import { parseItem } from './waves.js';
import { cleanLevel, problems, nameProblem, rowsFor, toSim, randomWaves, probe, FOES, GOAL_N, LIMITS, TAGS, DIFFS } from './custom.js';
import { provenBy } from './drafts.js';
import { makeView } from './render/view.js';
import { paintBackground, paintHeap } from './render/hall.js';
import { hall, sprite, paintSprite, preload } from './art.js';
import { th, fillThumbs } from './ui-menu.js';

const esc = ui.esc, PX = innerWidth < 640 ? 3.4 : 5, LANE = 46, STEP = 36;
export const clock = t => `${Math.floor(t / 60)}:${String(Math.round(t) % 60).padStart(2, '0')}`;
const TABS = [['teren', 'Teren'], ['valovi', 'Valovi'], ['pravila', 'Pravila'], ['objava', 'Objava']];
const GOAL_TXT = { kinds: 'Največ vrst strojev', units: 'Največ strojev', ingots: 'Ostane vsaj ingotov', time: 'Zmaga v sekundah', noOnce: 'Brez termita in kalupa' };
const FIELD = [['brisi', '🧽', 'Radirka'], ['kup', 'heap', 'Kup ostružkov'], ['rja', '🟤', 'Rja (izgine po minuti)'], ['zaprto', '🚧', 'Zaklenjeno polje'], ['voda', '🌊', 'Voda (cela vrsta)']];
const keep = { tab: 'teren', tool: 'kup', foe: 'rjavec', wave: 0, scroll: 0, frac: 1 };       // izbira preživi preizkus nivoja

/**
 * @param {HTMLElement} el
 * @param {{ draft: { key:string, L:any, pf?:any, pub?:any }, save:(L:any)=>void, back:()=>void, play:(L:any)=>void, link:(L:any)=>void, publish:(L:any)=>Promise<void> }} o
 * @returns {{ repaint:()=>void, close:()=>void }}
 */
export function openEditor(el, o) {
  let L = cleanLevel(o.draft.L), undo = [], probing = null, saveT = 0, dead = false;
  const S = keep, $ = s => el.querySelector(s);
  const flush = () => { if (!saveT) return; clearTimeout(saveT); saveT = 0; o.save(L); };
  const store = () => { clearTimeout(saveT); saveT = setTimeout(flush, 350); };
  /** Sprememba nivoja: fn spremeni kopijo; prejšnje stanje gre v razveljavi. */
  function edit(fn, draw = true) {
    const before = JSON.stringify(L), next = JSON.parse(before);
    fn(next);
    L = cleanLevel(next);
    if (JSON.stringify(L) === before) return;
    undo.push(before); if (undo.length > 60) undo.shift();
    probing = null; store();
    if (draw) body(); else status();
  }

  el.innerHTML = `<div class="ao-view ae">
    <div class="ao-top"><button class="mg-btn mg-btn--small ao-back" type="button" id="aeBack">← Nivoji</button><h1 class="mg-title" id="aeTitle"></h1><button class="mg-btn mg-btn--small ae-undo" type="button" id="aeUndo" aria-label="Razveljavi" title="Razveljavi">↶</button></div>
    <div class="mg-tabs ae-tabs" role="tablist">${TABS.map(([k, n]) => `<button class="mg-tab" type="button" role="tab" data-tab="${k}">${n}</button>`).join('')}</div>
    <div id="aeBody" class="ae-body"></div>
    <div class="ae-bar"><div id="aeErr" role="status"></div><button class="mg-btn mg-btn--primary" type="button" id="aePlay">▶︎ Preizkusi</button></div></div>`;
  $('#aeBack').onclick = () => { flush(); o.back(); };
  $('#aeUndo').onclick = () => { const p = undo.pop(); if (!p) return; L = cleanLevel(JSON.parse(p)); store(); body(); };
  $('#aePlay').onclick = () => { flush(); o.play(L); };
  el.querySelectorAll('[data-tab]').forEach(b => { b.onclick = () => { S.tab = b.dataset.tab; body(); }; });

  function status() {
    const p = problems(L);
    $('#aeTitle').textContent = L.name || 'Nov nivo';
    $('#aeUndo').disabled = !undo.length;
    $('#aePlay').disabled = !!p.length;
    $('#aeErr').innerHTML = p.length ? `<b>Popravi:</b> ${esc(p[0])}${p.length > 1 ? ` <small>(in še ${p.length - 1})</small>` : ''}` : provenBy(L, o.draft.pf) ? '<b class="ok">✔ Zmaga je posneta.</b>' : 'Nivo je pripravljen za preizkus.';
    $('#aeErr').classList.toggle('bad', !!p.length);
    return p;
  }
  function body() {
    if (dead) return;
    const y = scrollY;
    if ($('#aeTime')) S.scroll = $('#aeTime').scrollLeft;
    el.querySelectorAll('[data-tab]').forEach(b => b.setAttribute('aria-selected', b.dataset.tab === S.tab));
    const box = $('#aeBody');
    box.innerHTML = HTML[S.tab](); fillThumbs(box); BIND[S.tab](box); status();
    scrollTo(0, y);
  }

  /* ------------------------------------------------------------ skupni gradniki */

  const seg = (name, opts, v) => `<div class="ao-seg" role="radiogroup">${opts.map(([k, t]) => `<label><input type="radio" name="${name}" value="${k}" ${String(k) === String(v) ? 'checked' : ''}><span>${t}</span></label>`).join('')}</div>`;
  const stepper = (id, v, label) => `<span class="ae-step" role="group" aria-label="${label}"><button type="button" data-dec="${id}" aria-label="Manj">−</button><b>${v}</b><button type="button" data-inc="${id}" aria-label="Več">＋</button></span>`;
  const onSeg = (box, name, fn) => box.querySelectorAll(`[name="${name}"]`).forEach(i => i.addEventListener('change', () => fn(i.value)));
  const onStep = (box, id, fn) => { box.querySelector(`[data-dec="${id}"]`)?.addEventListener('click', () => fn(-1)); box.querySelector(`[data-inc="${id}"]`)?.addEventListener('click', () => fn(1)); };
  const chip = (id, on, name, attr) => `<button type="button" class="ae-chip ${on ? 'on' : ''}" ${attr}="${id}" aria-pressed="${on}" aria-label="${esc(name)}" title="${esc(name)}">${th(id, 46)}</button>`;

  const HTML = {
    /* ---------------------------------------------------------- teren */
    teren() {
      const units = allowedUnits({ ...toSim(L), ban: [], given: null }, UNIT_IDS), isUnit = UNITS[S.tool];
      return `<div class="mg-card ae-row"><div class="ae-grow ae-world"><b class="ao-lbl">Hala</b>${seg('world', Object.entries(TERRAINS).map(([w, T]) => [w, T.name]), L.world)}</div>
        <div><b class="ao-lbl">Vrste</b>${stepper('rows', L.rows.length, 'Število vrst')}</div></div>
      <div class="mg-card"><div class="ae-pal" role="toolbar" aria-label="Orodja">${FIELD.filter(f => f[0] !== 'voda' || L.world !== 5).map(([k, ic, n]) => `<button type="button" class="ae-chip ${S.tool === k ? 'on' : ''}" data-tool="${k}" aria-pressed="${S.tool === k}" aria-label="${n}" title="${n}">${ic === 'heap' ? '<canvas id="aeHeap" width="92" height="92"></canvas>' : `<i>${ic}</i>`}</button>`).join('')}<span class="ae-sep"></span>${units.map(u => chip(u, S.tool === u, UNITS[u].name, 'data-tool')).join('')}</div>
        <p class="ae-hint">${isUnit ? `<b>${esc(UNITS[S.tool].name)}</b> stoji na polju že na začetku.` : esc(FIELD.find(f => f[0] === S.tool)?.[2] || '') + '. Tapni polje; še en tap ga pobriše.'}</p>
        ${isUnit ? seg('frac', [[1, 'Cel'], [0.6, 'Načet'], [0.3, 'Poškodovan']], S.frac) : ''}
        <canvas id="aeField" class="ae-field" aria-label="Tloris hale"></canvas></div>`;
    },
    /* ---------------------------------------------------------- valovi */
    valovi() {
      S.wave = Math.max(0, Math.min(S.wave, L.waves.length - 1));
      const W = L.waves, end = Math.max(180, (W[W.length - 1]?.t || 0) + 60), w = W[S.wave], lanes = [...L.rows, 0];
      const items = W.flatMap((v, wi) => { const at = {}; return v.e.map((s, i) => { const it = parseItem(s), r = it.r + 1, k = at[r] = (at[r] ?? -1) + 1, y = lanes.indexOf(r); return y < 0 ? '' : `<button type="button" class="ae-it ${wi === S.wave ? 'on' : ''}" data-it="${wi}:${i}" style="left:${v.t * PX + k * STEP}px;top:${y * LANE}px" aria-label="${esc(ENEMIES[it.k].name)}, ${it.n}, ${clock(v.t)}">${th(it.k, 40)}${it.n > 1 ? `<b>${it.n}</b>` : ''}</button>`; }); }).join('');
      return `<div class="mg-card"><div class="ae-pal" role="toolbar" aria-label="Rjavci">${FOES.map(k => chip(k, S.foe === k, ENEMIES[k].name, 'data-foe')).join('')}</div>
        <p class="ae-hint"><b>${esc(ENEMIES[S.foe].name)}</b>: tapni časovnico (vrsta in čas). Rjavce in številke valov lahko vlečeš.</p>
        <div class="ae-tl"><div class="ae-names"><span class="ae-n0">Gostota</span><span class="ae-n1">Val</span>${lanes.map(r => `<span>${r ? `${L.water.includes(r) ? '🌊' : ''}${L.rows.indexOf(r) + 1}. vrsta` : 'Naključna'}</span>`).join('')}</div>
          <div class="ae-time" id="aeTime"><div style="width:${end * PX}px"><canvas id="aeDens" width="${end * PX}" height="40"></canvas>
            <div class="ae-heads">${Array.from({ length: Math.floor(end / 30) + 1 }, (_, i) => `<small style="left:${i * 30 * PX}px">${clock(i * 30)}</small>`).join('')}${W.map((v, i) => `<button type="button" class="${i === S.wave ? 'on' : ''} ${v.big ? 'big' : ''}" data-wave="${i}" style="left:${v.t * PX}px" aria-label="Val ${i + 1} ob ${clock(v.t)}">${i + 1}${v.big ? '⚑' : ''}${v.pool ? '🎲' : ''}</button>`).join('')}</div>
            <div class="ae-lanes" id="aeLanes" style="height:${lanes.length * LANE}px">${lanes.map((r, i) => `<i class="${L.water.includes(r) ? 'wet' : r ? '' : 'any'}" style="top:${i * LANE}px"></i>`).join('')}${W.map(v => `<u class="${v.big ? 'big' : ''}" style="left:${v.t * PX}px"></u>`).join('')}${items}</div></div></div></div>
        <div class="ae-row"><button class="mg-btn mg-btn--small" type="button" id="aeRand">🎲 Sestavi valove iz nabora</button><button class="mg-btn mg-btn--small" type="button" id="aeAdd">＋ Nov val</button></div></div>
      ${w ? `<div class="mg-card ae-wave"><div class="ae-row"><h2 class="mg-title">Val ${S.wave + 1}</h2>${stepper('t', clock(w.t), 'Čas vala')}<span class="ae-grow"></span><button class="mg-btn mg-btn--small" type="button" id="aeCopy">⧉ Kopiraj</button><button class="mg-btn mg-btn--small mg-btn--danger" type="button" id="aeDel">Izbriši</button></div>
        <label class="mg-check"><input type="checkbox" id="aeBig" ${w.big ? 'checked' : ''}> Velik val (opozorilo in vodja vala na čelu)</label>
        ${w.e.map((s, i) => { const it = parseItem(s); return `<div class="ae-foe">${th(it.k, 40)}<span>${esc(ENEMIES[it.k].name)}</span>${it.k === 'kolos' ? '' : `<select class="mg-select" data-row="${i}" aria-label="Vrsta"><option value="0">Naključna vrsta</option>${L.rows.map((r, n) => `<option value="${r}" ${it.r + 1 === r ? 'selected' : ''}>${n + 1}. vrsta</option>`).join('')}</select>${stepper('n' + i, it.n, 'Koliko')}`}<button type="button" class="ae-x" data-rm="${i}" aria-label="Odstrani">✕</button></div>`; }).join('')}
        <div class="ae-row"><b>Naključni del</b>${stepper('pts', w.pts || 0, 'Skupna teža naključnega dela')}<small class="mg-muted">Skupna teža. Rjavec šteje 1, celada 2, velikan 8 ali več.</small></div>
        ${w.pts ? `<div class="ae-pal ae-pal--wrap">${FOES.filter(k => k !== 'kolos').map(k => chip(k, w.pool.includes(k), ENEMIES[k].name, 'data-pool')).join('')}</div>` : ''}</div>` : '<div class="mg-card mg-muted">Tapni časovnico in dodaj prvi val.</div>'}`;
    },
    /* ---------------------------------------------------------- pravila */
    pravila() {
      const kind = L.given ? 'fiksen' : L.ban.length || S.ban ? 'prepoved' : 'vsi', all = allowedUnits({ ...toSim({ ...L, given: null, ban: [], mod: '' }) }, UNIT_IDS), g = L.goal, gn = g && GOAL_N[g.type];
      return `<div class="mg-card ao-free"><label class="ao-range"><b class="ao-lbl">Začetni ingoti <output id="aeS">${L.start}</output></b><input type="range" id="aeStart" min="0" max="1000" step="25" value="${Math.min(1000, L.start)}"></label>
        <label class="mg-check"><input type="checkbox" id="aeSky" ${L.sky ? 'checked' : ''}> Ingoti padajo tudi s stropa</label>
        <label class="mg-check"><input type="checkbox" id="aeMow" ${L.noMowers ? '' : 'checked'}> Viličarji varujejo vrata</label></div>
      <div class="mg-card"><b class="ao-lbl">Stroji</b>${seg('kind', [['vsi', 'Izbira igralec'], ['prepoved', 'Nekateri prepovedani'], ['fiksen', 'Določen nabor']], kind)}
        ${kind === 'vsi' ? '' : `<p class="ae-hint">${kind === 'fiksen' ? 'Označeni stroji so edine kartice (največ 10).' : 'Označeni stroji so prepovedani.'}</p><div class="ae-pal ae-pal--wrap">${all.map(u => chip(u, (L.given || L.ban).includes(u), UNITS[u].name, 'data-unit')).join('')}</div>`}
        ${kind === 'fiksen' ? '' : `<div class="ae-row"><b>Število rež</b>${stepper('slots', L.slots, 'Število rež')}</div>`}</div>
      <div class="mg-card ae-two"><label class="mg-field"><b class="ao-lbl">Modifikator</b><select class="mg-select" id="aeMod"><option value="">Brez</option>${Object.entries(MODS).map(([k, m]) => `<option value="${k}" ${L.mod === k ? 'selected' : ''}>${m.icon} ${esc(m.name)}</option>`).join('')}</select><small class="mg-muted">${esc(MODS[L.mod]?.desc || 'Enaki kot v dnevnem izzivu.')}</small></label>
        <div><label class="mg-field"><b class="ao-lbl">Tretja zvezdica</b><select class="mg-select" id="aeGoal"><option value="">Brez izgubljenega stroja</option>${Object.entries(GOAL_TXT).filter(([k]) => GOALS[k]).map(([k, t]) => `<option value="${k}" ${g?.type === k ? 'selected' : ''}>${t}</option>`).join('')}</select></label>${gn ? stepper('goal', g.n, 'Vrednost cilja') : ''}</div>
        <label class="mg-field"><b class="ao-lbl">Seme naključnih vrst</b><input class="mg-input" id="aeSeed" maxlength="24" autocomplete="off" value="${esc(L.seed)}"><small class="mg-muted">Isto seme, iste vrste in isti naključni rjavci.</small></label></div>`;
    },
    /* ---------------------------------------------------------- objava */
    objava() {
      const ok = provenBy(L, o.draft.pf), same = o.draft.pub && ok;
      return `<div class="mg-card ao-free"><label class="mg-field"><span class="mg-label">Ime nivoja</span><input class="mg-input" id="aeName" maxlength="${LIMITS.name}" autocomplete="off" value="${esc(L.name)}"></label>
        <label class="mg-field"><span class="mg-label">Opis</span><textarea class="mg-input ae-desc" id="aeDesc" rows="2" maxlength="${LIMITS.desc}">${esc(L.desc)}</textarea></label>
        <div><b class="ao-lbl">Težavnost po tvoji oceni</b>${seg('diff', DIFFS.map((d, i) => [i, d]).slice(1), L.diff)}</div>
        <div><b class="ao-lbl">Oznake (največ ${LIMITS.tags})</b><div class="ae-tags">${TAGS.map(t => `<button type="button" class="${L.tags.includes(t) ? 'on' : ''}" data-tag="${t}" aria-pressed="${L.tags.includes(t)}">${t}</button>`).join('')}</div></div></div>
      <div class="mg-card"><h2 class="mg-title">Zmore avtopilot?</h2><p class="mg-muted">Avtopilot nivo poskusi do šestkrat z različnimi stroji. Če izgubi, je nivo morda težek, ni pa nujno nemogoč.</p><div class="ae-row"><button class="mg-btn" type="button" id="aeProbe">🤖 Preveri</button><span id="aeProbeOut" role="status"></span></div></div>
      <div class="mg-card"><h2 class="mg-title">Objava</h2><ol class="ae-steps"><li class="${ok ? 'ok' : ''}">${ok ? `Nivo si dokazano ubranil (${clock(o.draft.pf.sec || 0)}).` : 'Najprej ga sam ubrani: pritisni Preizkusi in zmagaj. Po vsaki spremembi terena, valov ali pravil je potrebna nova zmaga.'}</li><li class="${nameProblem(L) ? '' : 'ok'}">${nameProblem(L) || 'Ime je v redu.'}</li>${same ? '<li class="ok">Nivo je že objavljen. Nova objava posodobi ime, opis in oznake.</li>' : ''}</ol>
        <div class="ae-row"><button class="mg-btn mg-btn--primary" type="button" id="aePub">🌍 ${same ? 'Posodobi objavo' : 'Objavi'}</button><button class="mg-btn" type="button" id="aeLink">🔗 Povezava do nivoja</button></div><p class="mg-small mg-muted">Povezava deluje tudi brez objave in brez interneta: ves nivo je zapisan v njej.</p></div>`;
    },
  };

  /* ------------------------------------------------------------ teren: platno */

  let view = null;
  function paintField() {
    const cv = $('#aeField');
    if (!cv) return;
    const w = cv.clientWidth, h = Math.round(w < 560 ? w * 1.5 : w * 0.56), k = Math.min(2, devicePixelRatio || 1), N = normalizeLevel(toSim(L));
    cv.style.height = h + 'px';
    if (cv.width !== Math.round(w * k)) { cv.width = Math.round(w * k); cv.height = Math.round(h * k); }
    const c = cv.getContext('2d');
    c.setTransform(k, 0, 0, k, 0, 0);
    view = makeView(w, h, { top: 10, bottom: 10, left: 6, right: 6 }, 0, L.size);
    paintBackground(c, view, N, hall(L.world));
    const at = (r, col) => view.pos(col - 0.5, r - 1), s = view.size;
    for (const [r, col] of L.rust) rustSpot(c, at(r, col), s);
    for (const [r, col] of L.heaps) { const p = at(r, col); paintHeap(c, p.x, p.y, s * 0.9, 3); }
    for (const [u, r, col, f] of L.pre) {
      const p = at(r, col), base = L.world === 5 ? 'nosilec' : L.water.includes(r) ? 'splav' : null;
      if (base && base !== u) paintSprite(c, sprite(base), p.x - s / 2, p.y - s / 2, s);
      paintSprite(c, sprite(u), p.x - s / 2, p.y - s / 2, s);
      if (f) { c.fillStyle = '#0c1226'; c.fillRect(p.x - s * 0.36, p.y + s * 0.36, s * 0.72, 7); c.fillStyle = f > 0.5 ? '#f2b632' : '#e0503f'; c.fillRect(p.x - s * 0.36 + 1, p.y + s * 0.36 + 1, (s * 0.72 - 2) * f, 5); }
    }
  }
  function useTool(r, c, first) {
    const same = p => p[0] === r && p[1] === c, unit = UNITS[S.tool];
    if (S.tool === 'voda') { if (first) edit(d => { d.water = d.water.includes(r) ? d.water.filter(x => x !== r) : [...d.water, r]; }); return; }
    const key = { kup: 'heaps', rja: 'rust', zaprto: 'closed' }[S.tool];
    const old = unit ? L.pre.find(p => p[1] === r && p[2] === c) : key && L[key].find(same);
    if (first) useTool.wipe = S.tool === 'brisi' || (unit ? old?.[0] === S.tool && (old[3] || 1) === S.frac : !!old);
    edit(d => {
      for (const q of ['heaps', 'rust', 'closed']) d[q] = d[q].filter(p => !same(p));
      d.pre = d.pre.filter(p => !(p[1] === r && p[2] === c));
      if (useTool.wipe) return;
      if (unit) d.pre.push(S.frac < 1 ? [S.tool, r, c, S.frac] : [S.tool, r, c]); else if (key) d[key].push([r, c]);
    }, false);
    paintField();
  }

  /* ------------------------------------------------------------ valovi: časovnica */

  const itemStr = (k, n, r) => `${k}${n > 1 ? '*' + n : ''}${r > 0 ? ':' + r : ''}`;
  /** Točka na časovnici → čas: blizu obstoječega vala se mu pridruži, sicer na 5 s. */
  function timeAt(x, skip = -1) {
    for (let i = L.waves.length - 1; i >= 0; i--) { const v = L.waves[i], a = v.t * PX; if (i !== skip && x >= a - 12 && x <= a + Math.max(50, (v.e.length + 1) * STEP)) return v.t; }
    return Math.max(5, Math.min(LIMITS.time, Math.round(x / PX / 5) * 5));
  }
  const waveOf = (d, t) => { let v = d.waves.find(q => q.t === t); if (!v) d.waves.push(v = { t, e: [] }); return v; };
  const focus = t => { S.wave = Math.max(0, L.waves.findIndex(v => v.t === t)); body(); };
  function addFoe(k, t, r, n = 1) { edit(d => { waveOf(d, t).e.push(itemStr(k, n, r)); }, false); focus(t); }
  const freeTime = (d, t) => { while (d.some(v => v.t === t) && t < LIMITS.time) t += 5; return t; };

  /** Vlečenje po časovnici; tap (premik < 6 px) pokliče tap(). */
  function drag(btn, { tap, drop, move }) {
    btn.addEventListener('pointerdown', e => {
      if (e.button) return;
      e.preventDefault(); e.stopPropagation();
      try { btn.setPointerCapture(e.pointerId); } catch { /* sintetičen dogodek */ }
      const x0 = e.clientX, y0 = e.clientY; let far = false;
      const mv = q => { if (!far && Math.hypot(q.clientX - x0, q.clientY - y0) < 6) return; far = true; btn.classList.add('drag'); btn.style.transform = `translate(${q.clientX - x0}px, ${move === 'x' ? 0 : q.clientY - y0}px)`; };
      const up = q => { btn.removeEventListener('pointermove', mv); btn.removeEventListener('pointerup', up); btn.removeEventListener('pointercancel', up); btn.classList.remove('drag'); btn.style.transform = ''; if (q.type === 'pointercancel') return; if (far) drop(q, q.clientX - x0); else tap(); };
      btn.addEventListener('pointermove', mv); btn.addEventListener('pointerup', up); btn.addEventListener('pointercancel', up);
    });
    btn.addEventListener('click', e => { if (!e.detail) tap(); });        // tipkovnica
  }
  function density() {
    const cv = $('#aeDens'), c = cv.getContext('2d'), sum = L.waves.map(v => v.e.reduce((s, q) => { const it = parseItem(q); return s + it.n * (B.enemies[it.k].pts || 1); }, (v.pts || 0) + (v.big ? 2 : 0)));
    const max = Math.max(12, ...sum);
    c.clearRect(0, 0, cv.width, 40);
    L.waves.forEach((v, i) => { const h = Math.max(2, sum[i] / max * 34); c.fillStyle = v.big ? '#f2b632' : '#c9653a'; c.beginPath(); c.roundRect(v.t * PX, 40 - h, 26, h, [4, 4, 0, 0]); c.fill(); c.fillStyle = '#e6eefb'; c.font = '700 12px system-ui'; c.fillText(sum[i], v.t * PX + 30, 38); });
  }
  async function askRandom() {
    const pool = new Set(L.waves.flatMap(v => [...v.e.map(s => parseItem(s).k), ...(v.pool || [])]).filter(k => !['kolos', 'vodja', 'rjavec'].includes(k)));
    const box = document.createElement('div');
    box.className = 'ao-free';
    box.innerHTML = `<p class="mg-muted" style="margin:0">Zamenja vse valove. Dobiš jih enako kot v prosti igri: vedno težji, vsak peti je velik.</p><label class="ao-range"><b class="ao-lbl">Valovi <output>10</output></b><input type="range" id="rN" min="3" max="30" value="10"></label>
      <div><b class="ao-lbl">Moč</b>${seg('rL', [[0.7, 'Nizka'], [1, 'Srednja'], [1.5, 'Visoka'], [2.2, 'Peklenska']], 1)}</div>
      <div><b class="ao-lbl">Kdo pride poleg navadnih rjavcev</b><div class="ae-pal ae-pal--wrap">${FOES.filter(k => !['kolos', 'vodja', 'rjavec'].includes(k) && (!ENEMIES[k].water || L.water.length)).map(k => chip(k, pool.has(k), ENEMIES[k].name, 'data-pk')).join('')}</div></div>
      <label class="mg-field"><span class="mg-label">Seme</span><input class="mg-input" id="rS" maxlength="24" value="${Math.random().toString(36).slice(2, 8)}"></label>`;
    fillThumbs(box);
    box.querySelector('#rN').oninput = e => { box.querySelector('output').textContent = e.target.value; };
    box.querySelectorAll('[data-pk]').forEach(b => { b.onclick = () => { const on = b.classList.toggle('on'); b.setAttribute('aria-pressed', on); }; });
    if (!await ui.modal({ title: 'Sestavi valove', content: box, wide: true, actions: [{ label: 'Prekliči', value: false }, { label: 'Sestavi', value: true, kind: 'primary' }] })) return;
    const seed = box.querySelector('#rS').value || 'izmena';
    S.wave = 0;
    edit(d => { d.seed = seed; d.waves = randomWaves({ seed, n: +box.querySelector('#rN').value, level: +box.querySelector('[name="rL"]:checked').value, pool: [...box.querySelectorAll('[data-pk].on')].map(b => b.dataset.pk) }); });
  }

  /* ------------------------------------------------------------ dogodki po zavihkih */

  const BIND = {
    teren(box) {
      preload(L.world);
      const hp = box.querySelector('#aeHeap'); if (hp) paintHeap(hp.getContext('2d'), 46, 46, 84, 3);
      onSeg(box, 'world', v => edit(d => { d.world = +v; d.water = TERRAINS[v].water && d.rows.length === 5 ? [...TERRAINS[v].water] : v === '5' ? [] : d.water; d.sky = !TERRAINS[v].night; }));
      onSeg(box, 'frac', v => { S.frac = +v; });
      onStep(box, 'rows', s => edit(d => {
        const n = Math.max(1, Math.min(B.maxRows, d.rows.length + s)), was = d.rows;
        Object.assign(d, rowsFor(n));
        const map = r => d.rows[was.indexOf(r)] || 0;                           // stvari ostanejo v »isti« vrsti po vrstnem redu
        d.water = d.water.map(map).filter(Boolean);
        for (const k of ['heaps', 'rust', 'closed']) d[k] = d[k].map(([r, c]) => [map(r), c]).filter(p => p[0]);
        d.pre = d.pre.map(([u, r, ...q]) => [u, map(r), ...q]).filter(p => p[1]);
        for (const w of d.waves) w.e = w.e.map(q => { const it = parseItem(q); return itemStr(it.k, it.n, it.r < 0 ? 0 : map(it.r + 1)); });
      }));
      box.querySelectorAll('[data-tool]').forEach(b => { b.onclick = () => { S.tool = b.dataset.tool; const x = box.querySelector('.ae-pal').scrollLeft; body(); $('.ae-pal').scrollLeft = x; }; });
      const cv = box.querySelector('#aeField'); let last = '';
      const hit = (e, first) => {
        const q = cv.getBoundingClientRect(), p = view?.pick(e.clientX - q.left, e.clientY - q.top), id = p && p.r + ',' + p.c;
        if (!p || !L.rows.includes(p.r + 1) || (!first && id === last)) return;
        last = id; useTool(p.r + 1, p.c + 1, first);
      };
      cv.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') { hit(e, true); try { cv.setPointerCapture(e.pointerId); } catch { /* sintetičen dogodek */ } } });
      cv.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' && e.buttons & 1) hit(e, false); });
      cv.addEventListener('click', e => { if (e.pointerType !== 'mouse') hit(e, true); });   // na dotik samo tap, da se stran lahko pomika
      paintField();
    },
    valovi(box) {
      const time = box.querySelector('#aeTime'), lanesEl = box.querySelector('#aeLanes'), lanes = [...L.rows, 0];
      time.scrollLeft = S.scroll; density();
      const laneAt = y => lanes[Math.max(0, Math.min(lanes.length - 1, Math.floor((y - lanesEl.getBoundingClientRect().top) / LANE)))], xAt = x => x - lanesEl.getBoundingClientRect().left;
      box.querySelectorAll('[data-foe]').forEach(b => { b.onclick = () => { S.foe = b.dataset.foe; const x = box.querySelector('.ae-pal').scrollLeft; body(); $('.ae-pal').scrollLeft = x; }; });
      lanesEl.addEventListener('click', e => { if (e.target.closest('[data-it]')) return; addFoe(S.foe, timeAt(xAt(e.clientX)), laneAt(e.clientY)); });
      box.querySelectorAll('[data-it]').forEach(b => {
        const [wi, i] = b.dataset.it.split(':').map(Number);
        drag(b, { tap: () => { S.wave = wi; body(); }, drop: (e, dx) => {
          const it = parseItem(L.waves[wi].e[i]), r = laneAt(e.clientY), near = Math.abs(dx) < 20, t = near ? L.waves[wi].t : timeAt(xAt(e.clientX) - 20, L.waves[wi].e.length === 1 ? wi : -1);
          edit(d => { const from = d.waves[wi]; from.e.splice(i, 1); waveOf(d, t).e.push(itemStr(it.k, it.n, r)); if (!from.e.length && !from.pool && !from.big) d.waves = d.waves.filter(v => v !== from); }, false);
          focus(t);
        } });
      });
      box.querySelectorAll('[data-wave]').forEach(b => {
        const wi = +b.dataset.wave;
        drag(b, { move: 'x', tap: () => { S.wave = wi; body(); }, drop: (e, dx) => {
          let t = Math.max(1, Math.min(LIMITS.time, Math.round((L.waves[wi].t + dx / PX) / 5) * 5 || 5));
          edit(d => { t = freeTime(d.waves.filter((_, i) => i !== wi), t); d.waves[wi].t = t; }, false); focus(t);
        } });
      });
      const W = fn => edit(d => fn(d.waves[S.wave]));
      box.querySelector('#aeRand').onclick = askRandom;
      const last = () => L.waves[L.waves.length - 1]?.t || 5, add = v => { if (L.waves.length >= LIMITS.waves) { ui.toast(`Največ ${LIMITS.waves} valov.`); return; } edit(d => { d.waves.push(v); }, false); focus(v.t); const q = $('#aeTime'); q.scrollLeft = v.t * PX - q.clientWidth / 2; };
      box.querySelector('#aeAdd').onclick = () => add({ t: Math.min(LIMITS.time, last() + 20), e: [S.foe === 'kolos' ? 'rjavec' : S.foe] });
      box.querySelector('#aeCopy')?.addEventListener('click', () => { const v = L.waves[S.wave]; add({ ...JSON.parse(JSON.stringify(v)), t: freeTime(L.waves, Math.min(LIMITS.time, v.t + 20)) }); });
      box.querySelector('#aeDel')?.addEventListener('click', () => { const i = S.wave; S.wave = Math.max(0, i - 1); edit(d => { d.waves.splice(i, 1); }); });
      box.querySelector('#aeBig')?.addEventListener('change', e => W(v => { v.big = e.target.checked; }));
      onStep(box, 't', s => { const i = S.wave; let t = L.waves[i].t + 5 * s; while (L.waves.some((v, q) => q !== i && v.t === t)) t += 5 * s; if (t < 1 || t > LIMITS.time) return; edit(d => { d.waves[i].t = t; }, false); focus(t); });
      onStep(box, 'pts', s => W(v => { v.pts = Math.max(0, (v.pts || 0) + s); if (v.pts) v.pool = v.pool || ['rjavec']; else { delete v.pool; delete v.pts; } }));
      box.querySelectorAll('[data-pool]').forEach(b => { b.onclick = () => W(v => { const k = b.dataset.pool; v.pool = v.pool.includes(k) ? v.pool.filter(x => x !== k) : [...v.pool, k]; if (!v.pool.length) v.pool = [k]; }); });
      (L.waves[S.wave]?.e || []).forEach((q, i) => {
        const it = parseItem(q), put = (n, r) => W(v => { v.e[i] = itemStr(it.k, n, r); });
        onStep(box, 'n' + i, s => { if (it.n + s >= 1) put(it.n + s, it.r + 1); });
        box.querySelector(`[data-row="${i}"]`)?.addEventListener('change', e => put(it.n, +e.target.value));
        box.querySelector(`[data-rm="${i}"]`).onclick = () => W(v => { v.e.splice(i, 1); });
      });
    },
    pravila(box) {
      const st = box.querySelector('#aeStart');
      st.oninput = () => { box.querySelector('#aeS').textContent = st.value; }; st.onchange = () => edit(d => { d.start = +st.value; });
      box.querySelector('#aeSky').onchange = e => edit(d => { d.sky = e.target.checked; });
      box.querySelector('#aeMow').onchange = e => edit(d => { d.noMowers = !e.target.checked; });
      onSeg(box, 'kind', v => { S.ban = v === 'prepoved'; edit(d => { d.given = v === 'fiksen' ? ['stiskalnica', 'celica'] : null; d.ban = []; }); body(); });
      box.querySelectorAll('[data-unit]').forEach(b => { b.onclick = () => edit(d => { const k = d.given ? 'given' : 'ban', u = b.dataset.unit; d[k] = d[k].includes(u) ? d[k].filter(x => x !== u) : [...d[k], u]; }); });
      onStep(box, 'slots', s => edit(d => { d.slots = Math.max(1, Math.min(LIMITS.slots, d.slots + s)); }));
      box.querySelector('#aeMod').onchange = e => edit(d => { d.mod = e.target.value; });
      box.querySelector('#aeGoal').onchange = e => edit(d => { d.goal = e.target.value ? { type: e.target.value } : null; });
      onStep(box, 'goal', s => edit(d => { const q = GOAL_N[d.goal.type]; d.goal.n = Math.max(q[1], Math.min(q[2], d.goal.n + s * q[3])); }));
      box.querySelector('#aeSeed').onchange = e => edit(d => { d.seed = e.target.value; });
    },
    objava(box) {
      box.querySelector('#aeName').onchange = e => edit(d => { d.name = e.target.value; });
      box.querySelector('#aeDesc').onchange = e => edit(d => { d.desc = e.target.value; });
      onSeg(box, 'diff', v => edit(d => { d.diff = +v; }));
      box.querySelectorAll('[data-tag]').forEach(b => { b.onclick = () => { const t = b.dataset.tag, on = L.tags.includes(t); if (!on && L.tags.length >= LIMITS.tags) { ui.toast(`Največ ${LIMITS.tags} oznake.`); return; } edit(d => { d.tags = on ? d.tags.filter(x => x !== t) : [...d.tags, t]; }); }; });
      box.querySelector('#aeProbe').onclick = runProbe;
      box.querySelector('#aeLink').onclick = () => { flush(); o.link(L); };
      box.querySelector('#aePub').onclick = async e => {
        const why = problems(L)[0] || nameProblem(L) || (provenBy(L, o.draft.pf) ? '' : 'Najprej nivo sam ubrani (Preizkusi).');
        if (why) { ui.toast(why, { icon: '✋' }); return; }
        flush(); e.target.disabled = true;
        await o.publish(L);
        if (!dead) body();
      };
    },
  };
  /** Avtopilot po kosih, da zaslon ne zmrzne. */
  function runProbe() {
    const out = $('#aeProbeOut'), p = problems(L);
    if (p.length) { out.textContent = p[0]; return; }
    const g = probing = probe(L);
    const go = () => {
      if (dead || probing !== g || !out.isConnected) return;
      const t0 = performance.now(); let q;
      do q = g.next(); while (!q.done && performance.now() - t0 < 24);
      if (!q.done) { out.textContent = `${q.value.i}. poskus od ${q.value.of} … ${Math.min(99, Math.round(q.value.f * 100))} %`; setTimeout(go, 0); return; }
      const r = q.value; probing = null;
      out.innerHTML = r.won ? `<b class="ok">✔ Zmagal v ${r.tries}. poskusu</b> (${clock(r.sec)}${r.mowers ? `, porabljenih viličarjev: ${r.mowers}` : ', brez viličarjev'})` : `<b class="bad">✘ Ni zmagal v ${r.tries} poskusih.</b> Najdlje je prišel do ${r.far}. vala od ${L.waves.length}.`;
    };
    go();
  }
  const onSize = () => paintField();
  addEventListener('resize', onSize);
  body();
  return { repaint: paintField, close() { flush(); dead = true; probing = null; removeEventListener('resize', onSize); } };
}
/** Lisa rje na polju. */
function rustSpot(c, p, s) {
  c.save(); c.translate(p.x, p.y);
  for (const [x, y, r, f] of [[0, 0, 0.3, '#8a4322'], [-0.2, 0.1, 0.17, '#a5522a'], [0.2, -0.1, 0.19, '#b9653a'], [0.06, 0.2, 0.12, '#7a3a1e']]) { c.fillStyle = f; c.globalAlpha = 0.85; c.beginPath(); c.ellipse(x * s, y * s, r * s, r * s * 0.8, 0, 0, 7); c.fill(); }
  c.restore();
}
