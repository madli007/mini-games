/* =====================================================================
   ARKANA — urejanje decka: peskovnik (vse karte) ali »moj deck« iz zbirke (owned: karta → število izvodov)
   openDeckbuilder(root, { deck, onSave(deck), onBack, ui, owned })
   deck: { id, name, cards: [id] }
   ===================================================================== */
import { ALL_CARDS, CARD, SETS } from '../cards/index.js';
import { cardHTML, esc, elIcon, keywordHelp } from './card.js';
import { RARITY_NAME, typeLine } from '../engine/describe.js';
import { DEFAULT_RULES, checkDeck } from '../engine/game.js';
import { PRESETS } from '../decks/presets.js';
import { encodeDeck, decodeDeck } from '../cloud.js';
import { ELEMENTS } from '../engine/vocab.js';
import * as SND from '../sound.js';
import { missingFor } from '../cards/packs.js';

const R = DEFAULT_RULES;
const ORDER = { bitje: 0, urok: 1, zanka: 2 };
const sortCards = (a, b) => ORDER[a.type] - ORDER[b.type] || (a.level || 0) - (b.level || 0) || a.name.localeCompare(b.name, 'sl');

/** Opozorila za deck (ne preprečijo shranjevanja, le igranje če je neveljaven). */
export function deckWarnings(cards) {
  const w = [];
  const n = cards.length;
  if (n < R.deckMin) w.push(`Premalo kart: ${n}/${R.deckMin}.`);
  if (n > R.deckMax) w.push(`Preveč kart: ${n}/${R.deckMax}.`);
  const defs = cards.map(id => CARD[id]);
  const cr = defs.filter(d => d.type === 'bitje');
  if (n && cr.length < n * 0.45) w.push(`Malo bitij (${cr.length}). Priporočeno vsaj polovica decka.`);
  const low = cr.filter(d => d.level <= 4).length;
  if (cr.length && low < cr.length * 0.6) w.push('Premalo bitij do ravni 4 — brez njih ne boš imel česa darovati.');
  const high = cr.filter(d => d.level >= 7).length;
  if (high > 4) w.push(`Veliko bitij ravni 7+ (${high}). Pogosto bodo obtičala v roki.`);
  const counts = {};
  for (const id of cards) counts[id] = (counts[id] || 0) + 1;
  for (const [id, c] of Object.entries(counts)) {
    const d = CARD[id];
    if (d.keywords?.includes('edinstvena') && c > 1) w.push(`${d.name} je edinstvena: v decku je lahko le ena.`);
  }
  return w;
}

export function maxCopies(id) { return CARD[id]?.keywords?.includes('edinstvena') ? 1 : R.copies; }

/** Opozorila za deck iz zbirke: kaj manjka (karta razstavljena, prodana …). */
export function ownWarnings(cards, owned) {
  return missingFor(cards, owned).map(m => `Manjka ${CARD[m.id]?.name || m.id}: v decku ${m.need}, v zbirki ${m.have}.`);
}

export function openDeckbuilder(root, { deck, onSave, onBack, ui, owned = null }) {
  const own = !!owned;
  const have = id => (owned ? owned[id] || 0 : Infinity);
  const st = { name: deck.name || 'Moj deck', cards: deck.cards.slice(), f: { q: '', type: '', el: '', lv: '', rar: '', own: own ? 'have' : '' }, dirty: false };
  root.innerHTML = `<section class="ak-screen">
    <div class="mg-row" style="justify-content:space-between;flex-wrap:wrap;gap:8px">
      <button class="mg-btn mg-btn--ghost mg-btn--small" data-back>← Decki</button>
      <input class="mg-input" data-name maxlength="32" value="${esc(st.name)}" aria-label="Ime decka" style="flex:1;min-width:140px;max-width:300px">
      <span class="mg-small ${own ? 'ak-ok' : 'mg-muted'}">${own ? '📗 Moj deck — samo karte iz zbirke' : '🧪 Peskovnik — vse karte, samo za trening'}</span>
    </div>
    <div class="ak-db">
      <div class="mg-stack" style="gap:10px">
        <div class="ak-db__filters">
          <input class="mg-input" data-f="q" placeholder="Išči ime ali besedilo …" aria-label="Iskanje">
          <select class="mg-select" data-f="type" aria-label="Vrsta"><option value="">Vse vrste</option><option value="bitje">Bitja</option><option value="urok">Uroki</option><option value="zanka">Zanke</option></select>
          <select class="mg-select" data-f="el" aria-label="Element"><option value="">Vsi elementi</option>${ELEMENTS.map(e => `<option>${e}</option>`).join('')}</select>
          <select class="mg-select" data-f="set" aria-label="Komplet"><option value="">Vsi kompleti</option>${Object.entries(SETS).map(([k, s]) => `<option value="${k}">${s.icon} ${esc(s.name)}</option>`).join('')}</select>
          <select class="mg-select" data-f="lv" aria-label="Raven"><option value="">Vse ravni</option><option value="1-2">Raven 1–2</option><option value="3-4">Raven 3–4</option><option value="5-6">Raven 5–6</option><option value="7-10">Raven 7+</option></select>
          <select class="mg-select" data-f="rar" aria-label="Redkost"><option value="">Vse redkosti</option>${Object.entries(RARITY_NAME).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select>
          ${own ? '<select class="mg-select" data-f="own" aria-label="Lastništvo"><option value="have">Samo moje karte</option><option value="">Vse karte</option></select>' : ''}
        </div>
        <p class="mg-small mg-muted" style="margin:0">Tapni karto za podrobnosti in dodajanje. Dolg pritisk ali desni klik doda karto takoj.</p>
        <div class="ak-grid" data-grid></div>
      </div>
      <aside class="ak-deck mg-card">
        <div class="mg-row" style="justify-content:space-between"><b data-count></b><span class="mg-small mg-muted" data-mix></span></div>
        <div class="ak-curve" data-curve aria-label="Krivulja ravni"></div>
        <div style="height:14px"></div>
        <div data-warn></div>
        <div class="ak-deck__list" data-list></div>
        <div class="mg-row" style="gap:6px;flex-wrap:wrap">
          <button class="mg-btn mg-btn--green mg-btn--small" data-save>💾 Shrani</button>
          <button class="mg-btn mg-btn--ghost mg-btn--small" data-copy>Kopiraj predlogo</button>
          <button class="mg-btn mg-btn--ghost mg-btn--small" data-export>Izvozi</button>
          <button class="mg-btn mg-btn--ghost mg-btn--small" data-import>Uvozi</button>
          <button class="mg-btn mg-btn--ghost mg-btn--small" data-clear>Počisti</button>
        </div>
      </aside>
    </div>
  </section>`;
  const $ = s => root.querySelector(s);

  const count = id => st.cards.filter(x => x === id).length;
  const add = id => {
    if (count(id) >= maxCopies(id)) { SND.play('error'); ui.toast(`Največ ${maxCopies(id)}× ${CARD[id].name}.`); return; }
    if (count(id) >= have(id)) { SND.play('error'); ui.toast(have(id) ? `V zbirki imaš le ${have(id)}× ${CARD[id].name}.` : `${CARD[id].name} še nimaš — poišči jo v paketkih ali jo izdelaj v albumu.`); return; }
    if (st.cards.length >= R.deckMax) { SND.play('error'); ui.toast(`Deck ima lahko največ ${R.deckMax} kart.`); return; }
    st.cards.push(id); st.dirty = true; SND.play('place', { gain: 0.6 }); renderDeck(); renderGrid();
  };
  const remove = id => {
    const i = st.cards.lastIndexOf(id);
    if (i < 0) return;
    st.cards.splice(i, 1); st.dirty = true; SND.play('select'); renderDeck(); renderGrid();
  };

  function filtered() {
    const f = st.f, q = f.q.trim().toLowerCase();
    return ALL_CARDS.filter(c => {
      if (f.type && c.type !== f.type) return false;
      if (f.el && c.element !== f.el) return false;
      if (f.rar && c.rarity !== f.rar) return false;
      if (f.set && c.set !== f.set) return false;
      if (f.own === 'have' && !have(c.id)) return false;
      if (f.lv) { const [a, b] = f.lv.split('-').map(Number); if (c.type !== 'bitje' || c.level < a || c.level > b) return false; }
      if (q) {
        const txt = `${c.name} ${c.flavor || ''} ${typeLine(c)}`.toLowerCase();
        if (!txt.includes(q)) return false;
      }
      return true;
    }).sort(sortCards);
  }

  function renderGrid() {
    const list = filtered();
    $('[data-grid]').innerHTML = list.length ? list.map(c => {
      const n = count(c.id);
      const h = have(c.id);
      return `<div class="ak-cell" data-id="${c.id}">${n ? `<span class="ak-count">${n}</span>` : ''}${cardHTML(c, { size: 'm', cls: own && !h ? 'ak-unowned' : '' })}${own ? `<span class="ak-own ${h ? '' : 'zero'}">imaš ${Math.min(h, 99)}</span>` : ''}</div>`;
    }).join('') : '<p class="mg-muted">Nobena karta ne ustreza filtrom.</p>';
  }

  function renderDeck() {
    const n = st.cards.length;
    $('[data-count]').textContent = `${n} / ${R.deckMin}–${R.deckMax} kart`;
    $('[data-count]').style.color = n >= R.deckMin && n <= R.deckMax ? 'var(--mg-green)' : 'var(--mg-orange)';
    const defs = st.cards.map(id => CARD[id]);
    const cr = defs.filter(d => d.type === 'bitje').length, sp = defs.filter(d => d.type === 'urok').length, tr = defs.filter(d => d.type === 'zanka').length;
    $('[data-mix]').textContent = `${cr} bitij · ${sp} urokov · ${tr} zank`;
    const curve = [1, 2, 3, 4, 5, 6, 7, 8].map(l => defs.filter(d => d.type === 'bitje' && (l === 8 ? d.level >= 8 : d.level === l)).length);
    const mx = Math.max(1, ...curve);
    $('[data-curve]').innerHTML = curve.map((c, i) => `<div style="height:${(c / mx) * 100}%"><b>${c || ''}</b><span>${i === 7 ? '8+' : i + 1}</span></div>`).join('');
    const w = [...(own ? ownWarnings(st.cards, owned) : []), ...deckWarnings(st.cards)];
    $('[data-warn]').innerHTML = w.length ? w.map(x => `<p class="ak-warn">⚠ ${esc(x)}</p>`).join('') : '<p class="ak-ok">✓ Deck je pripravljen za dvoboj.</p>';
    const groups = {};
    for (const id of st.cards) groups[id] = (groups[id] || 0) + 1;
    const ids = Object.keys(groups).sort((a, b) => sortCards(CARD[a], CARD[b]));
    $('[data-list]').innerHTML = ids.length ? ids.map(id => {
      const c = CARD[id];
      return `<button class="ak-deck__row" data-rm="${id}" title="Odstrani eno"><span class="ak-chip-el ak-bg-${c.type === 'bitje' ? c.element : 'null'}">${elIcon(c.type === 'bitje' ? c.element : c.type)}</span><span>${esc(c.name)}</span><span class="mg-small mg-muted">${c.level ? 'R' + c.level : c.type === 'urok' ? 'urok' : 'zanka'}</span><span class="n">×${groups[id]}</span></button>`;
    }).join('') : '<p class="mg-muted mg-small">Deck je prazen. Dodaj karte z leve ali kopiraj predlogo.</p>';
  }

  async function details(id) {
    const c = CARD[id];
    const v = await ui.modal({
      title: '', wide: true,
      html: `<div class="ak-preview">${cardHTML(c, { size: 'l' })}<div class="ak-preview__side">
        <p class="mg-small mg-muted" style="margin:0">${esc(typeLine(c))} · ${RARITY_NAME[c.rarity]}${c.level ? ` · raven ${c.level}` : ''}</p>
        ${keywordHelp(c).map(k => `<p class="ak-kwhelp"><b>${esc(k.name)}</b> — ${esc(k.help)}</p>`).join('')}
        <p>V decku: <b>${count(id)}</b> / ${maxCopies(id)}${own ? ` · v zbirki: <b>${have(id)}</b>` : ''}</p></div></div>`,
      actions: [{ label: '+ Dodaj', value: 'add', kind: 'green' }, ...(count(id) ? [{ label: '− Odstrani', value: 'rm', kind: 'danger' }] : []), { label: 'Zapri', value: null }],
    });
    if (v === 'add') add(id);
    if (v === 'rm') remove(id);
  }

  // dogodki
  root.querySelector('[data-grid]').addEventListener('click', e => { const c = e.target.closest('[data-id]'); if (c) details(c.dataset.id); });
  root.querySelector('[data-grid]').addEventListener('contextmenu', e => { const c = e.target.closest('[data-id]'); if (c) { e.preventDefault(); add(c.dataset.id); } });
  let press = null;
  root.querySelector('[data-grid]').addEventListener('pointerdown', e => {
    const c = e.target.closest('[data-id]');
    if (!c || e.pointerType === 'mouse') return;
    press = setTimeout(() => { press = 'done'; add(c.dataset.id); }, 480);
  });
  const cancel = () => { if (press && press !== 'done') clearTimeout(press); };
  root.querySelector('[data-grid]').addEventListener('pointerup', cancel);
  root.querySelector('[data-grid]').addEventListener('pointercancel', cancel);
  root.querySelector('[data-grid]').addEventListener('click', e => { if (press === 'done') { e.stopImmediatePropagation(); press = null; } }, true);
  root.querySelector('[data-list]').addEventListener('click', e => { const b = e.target.closest('[data-rm]'); if (b) remove(b.dataset.rm); });
  root.querySelectorAll('[data-f]').forEach(el => el.addEventListener('input', () => { st.f[el.dataset.f] = el.value; renderGrid(); }));
  $('[data-name]').addEventListener('input', e => { st.name = e.target.value; st.dirty = true; });
  $('[data-save]').onclick = () => {
    const name = st.name.trim() || 'Moj deck';
    onSave({ ...deck, name, cards: st.cards.slice() });
    st.dirty = false;
    const miss = own ? missingFor(st.cards, owned) : [];
    if (miss.length) ui.modal({ title: 'Deck shranjen — manjkajo karte', html: `<p>Ta deck uporablja karte, ki jih v zbirki nimaš (dovolj). Dokler jih ne dobiš, ga lahko igraš le v treningu kot peskovnik.</p>${ownWarnings(st.cards, owned).map(x => `<p class="ak-warn">⚠ ${esc(x)}</p>`).join('')}` });
    else ui.toast(checkDeck(st.cards).ok ? 'Deck shranjen.' : 'Deck shranjen (še ni veljaven za dvoboj).', { icon: '💾' });
  };
  $('[data-copy]').onclick = async () => {
    const v = await ui.modal({ title: 'Kopiraj predlogo', html: '<p>Trenutne karte zamenja izbrani prednastavljeni deck.</p>', actions: [...PRESETS.map(p => ({ label: `${p.icon} ${p.name}`, value: p.id })), { label: 'Prekliči', value: null }] });
    if (!v) return;
    const p = PRESETS.find(x => x.id === v);
    st.cards = p.list.slice(); st.dirty = true;
    if (!st.name.trim() || st.name === 'Moj deck') { st.name = p.name + ' (kopija)'; $('[data-name]').value = st.name; }
    renderDeck(); renderGrid();
  };
  $('[data-export]').onclick = async () => {
    const code = encodeDeck(st.name, st.cards);
    let copied = false;
    try { await navigator.clipboard.writeText(code); copied = true; } catch { /* ni dovoljenja */ }
    await ui.modal({ title: 'Koda decka', html: `<p>${copied ? 'Koda je kopirana v odložišče.' : 'Kopiraj kodo:'} Prijatelj jo prilepi pri »Uvozi«.</p><textarea class="mg-input" rows="4" readonly style="width:100%;font-family:monospace;font-size:12px">${esc(code)}</textarea>` });
  };
  $('[data-import]').onclick = async () => {
    let txt = '';
    const v = await ui.modal({
      title: 'Uvozi deck', html: '<p>Prilepi kodo decka (začne se z AK1.).</p><textarea class="mg-input" rows="4" data-code style="width:100%;font-family:monospace;font-size:12px"></textarea>',
      actions: [{ label: 'Uvozi', value: true, kind: 'green' }, { label: 'Prekliči', value: null }],
      onOpen: box => { const t = box.querySelector('[data-code]'); t.focus(); t.addEventListener('input', () => { txt = t.value; }); },
    });
    if (!v) return;
    const d = decodeDeck(txt);
    if (!d) { ui.toast('Koda ni veljavna.', { icon: '⚠' }); return; }
    st.cards = d.cards; st.name = d.name || st.name; $('[data-name]').value = st.name; st.dirty = true;
    renderDeck(); renderGrid();
    ui.toast(`Uvoženih ${d.cards.length} kart.`);
  };
  $('[data-clear]').onclick = async () => {
    if (!st.cards.length || await ui.confirm('Odstranim vse karte iz decka?', { yes: 'Počisti', danger: true })) { st.cards = []; st.dirty = true; renderDeck(); renderGrid(); }
  };
  $('[data-back]').onclick = async () => {
    if (st.dirty && !(await ui.confirm('Neshranjene spremembe bodo izgubljene. Zapustim urejanje?', { yes: 'Zapusti', danger: true }))) return;
    onBack();
  };
  renderGrid();
  renderDeck();
}
