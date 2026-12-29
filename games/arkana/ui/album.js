/* =====================================================================
   ARKANA — album: vse karte kompleta po številki (001/090) + razdelek »Kampanja« (K1/7, nagrade šefov),
   manjkajoče kot temne silhuete z imenom,
   napredek po kompletu, redkosti in različicah, pregled karte z »Izdelaj« / »Razstavi«.
   Zavihek »Zgodbe« (ui/zgodbe.js) deluje tudi brez povezave; takrat album pokaže samo njega.
   Album prijatelja je samo za branje (zbirke so berljive vsem prijavljenim).
   ===================================================================== */
import { ALL_CARDS, CARD, SETS } from '../cards/index.js';
import { cardHTML, esc, textOf } from './card.js';
import { RARITY_NAME, typeLine } from '../engine/describe.js';
import { ELEMENTS } from '../engine/vocab.js';
import { cardNo, craftCost, dustValue, albumProgress, ownedCounts, surplus, FINISHES, FINISH_NAME, DUST } from '../cards/packs.js';
import { col, applyState, errText } from '../collection.js';
import { tiltHTML, tiltAll } from './tilt.js';
import { dismantleSurplus, walletHTML } from './packs.js';
import * as SND from '../sound.js';
import { NODES } from '../campaign/data.js';
import { zgodbaGumb, zgodbeMreza, zgodbeStevec } from './zgodbe.js';
import { mk, loadMarket, sellDialog } from './market.js';
import { lowestPrice, tradable } from '../market/logic.js';

/** Kje se dobi karta kampanje (ime nasprotnika, ki jo podari). */
const FROM = Object.fromEntries(NODES.flatMap(n => (n.reward?.cards || []).map(c => [c, n])));

const pct = ([a, b]) => (b ? Math.round((100 * a) / b) : 0);
const best = rows => (rows.some(r => r.finish === 'duh') ? 'duh' : rows.some(r => r.finish === 'ultimativna') ? 'ultimativna' : 'osnovna');

/**
 * ctx: { hub, ui, root, onBack, other: { player, coll } | null, onChanged(kind, res) }
 */
export function albumScreen(ctx) {
  const { hub, ui, root } = ctx;
  const mine = !ctx.other;
  const f = { q: '', type: '', el: '', rar: '', have: '', set: mine && !col.online ? 'zgodbe' : ctx.set || 'zora' };   // set: zora | mrak | kampanja | zgodbe
  const coll = () => (mine ? col.coll : ctx.other.coll);

  const storyTab = () => { const [a, b] = zgodbeStevec(); return mine ? `<button class="mg-btn mg-btn--small ${f.set === 'zgodbe' ? 'mg-btn--primary' : 'mg-btn--ghost'}" data-set="zgodbe" role="tab" aria-selected="${f.set === 'zgodbe'}">📖 Zgodbe <small>${a}/${b}</small></button>` : ''; };
  const setTab = k => { const p = albumProgress(coll(), SETS[k].cards).all; return `<button class="mg-btn mg-btn--small ${f.set === k ? 'mg-btn--primary' : 'mg-btn--ghost'}" data-set="${k}" role="tab" aria-selected="${f.set === k}">${SETS[k].icon} ${esc(SETS[k].name)} <small>${p[0]}/${p[1]}</small></button>`; };
  function wireTabs() {
    root.querySelectorAll('[data-set]').forEach(b => { b.onclick = () => { SND.play('page'); f.set = b.dataset.set; ctx.set = f.set; render(); }; });
    root.querySelector('[data-back]').onclick = () => { SND.play('click'); ctx.onBack(); };
  }
  function renderStories() {
    root.innerHTML = `<section class="ak-screen mg-container ak-albumscr">
      <div class="mg-row"><button class="mg-btn mg-btn--ghost mg-btn--small" data-back>← Meni</button><h2 class="ak-h2" style="margin:0">Album</h2></div>
      <div class="mg-row" style="gap:6px;flex-wrap:wrap" role="tablist" aria-label="Komplet">${col.online ? Object.keys(SETS).map(setTab).join('') : ''}${storyTab()}</div>
      ${col.online ? '' : '<p class="mg-small mg-muted" style="margin:0">Zbirka kart deluje samo s povezavo, zgodbe pa lahko bereš in odklepaš tudi brez nje.</p>'}
      <div data-stories></div></section>`;
    wireTabs();
    zgodbeMreza(root.querySelector('[data-stories]'));
  }

  function render() {
    if (f.set === 'zgodbe') { renderStories(); return; }
    const c = coll();
    const pr = albumProgress(c, SETS[f.set].cards);
    const who = mine ? '' : `<div class="mg-row" style="gap:8px;align-items:center">Album igralca ${ui.who(ctx.other.player, 'sm', { link: false })}</div>`;
    root.innerHTML = `<section class="ak-screen mg-container ak-albumscr">
      <div class="mg-row" style="justify-content:space-between;flex-wrap:wrap;gap:8px"><div class="mg-row"><button class="mg-btn mg-btn--ghost mg-btn--small" data-back>← ${mine ? 'Meni' : 'Moj album'}</button><h2 class="ak-h2" style="margin:0">Album</h2></div>${mine ? walletHTML() : who}</div>
      <div class="mg-card mg-stack" style="gap:8px">
        <div class="mg-row" style="gap:6px;flex-wrap:wrap" role="tablist" aria-label="Komplet">${Object.keys(SETS).map(setTab).join('')}${storyTab()}</div>
        <div class="mg-row" style="justify-content:space-between;flex-wrap:wrap"><b>${esc(SETS[f.set].name)}: ${pr.all[0]}/${pr.all[1]} kart (${pct(pr.all)} %)</b><span class="mg-small mg-muted">◈ ultimativne: ${pr.ultimativna} · ✧ duh: ${pr.duh}</span></div>
        <div class="ak-pbar"><i style="width:${pct(pr.all)}%"></i></div>
        <div class="ak-prog">${['navadna', 'redka', 'super', 'ultra'].filter(r => pr[r][1]).map(r => `<div><small>${RARITY_NAME[r]}: ${pr[r][0]}/${pr[r][1]}</small><div class="ak-pbar"><i style="width:${pct(pr[r])}%"></i></div></div>`).join('')}</div>
      </div>
      <div class="ak-db__filters">
        <input class="mg-input" data-f="q" placeholder="Išči ime …" aria-label="Iskanje" value="${esc(f.q)}">
        <select class="mg-select" data-f="type" aria-label="Vrsta"><option value="">Vse vrste</option><option value="bitje">Bitja</option><option value="urok">Uroki</option><option value="zanka">Zanke</option></select>
        <select class="mg-select" data-f="el" aria-label="Element"><option value="">Vsi elementi</option>${ELEMENTS.map(e => `<option>${e}</option>`).join('')}</select>
        <select class="mg-select" data-f="rar" aria-label="Redkost"><option value="">Vse redkosti</option>${Object.entries(RARITY_NAME).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select>
        <select class="mg-select" data-f="have" aria-label="Lastništvo"><option value="">Vse karte</option><option value="have">Imam</option><option value="miss">Manjkajoče</option><option value="dupe">Odvečne (nad 3)</option><option value="fin">Različice</option></select>
      </div>
      ${mine ? `<div class="mg-row" style="gap:6px;flex-wrap:wrap">
        <button class="mg-btn mg-btn--danger mg-btn--small" data-surplus>Razstavi odvečne</button>
        <button class="mg-btn mg-btn--ghost mg-btn--small" data-friend>👥 Poglej album prijatelja</button>
      </div>` : ''}
      <div class="ak-grid ak-album" data-grid></div>
    </section>`;
    for (const k of ['type', 'el', 'rar', 'have']) root.querySelector(`[data-f="${k}"]`).value = f[k];
    grid();
    root.querySelectorAll('[data-f]').forEach(el => el.addEventListener('input', () => { f[el.dataset.f] = el.value; grid(); }));
    wireTabs();
    root.querySelector('[data-grid]').addEventListener('click', e => { const el = e.target.closest('[data-id]'); if (el) { SND.play('page'); detail(el.dataset.id); } });
    root.querySelector('[data-surplus]')?.addEventListener('click', async () => { const r = await dismantleSurplus(ctx); if (r) { ctx.onChanged?.('dismantle', r); render(); } });
    root.querySelector('[data-friend]')?.addEventListener('click', pickFriend);
  }

  function grid() {
    const c = coll();
    const counts = ownedCounts(c);
    const q = f.q.trim().toLowerCase();
    const list = ALL_CARDS.filter(d => {
      const n = counts[d.id] || 0;
      if (d.set !== f.set) return false;
      if (f.type && d.type !== f.type) return false;
      if (f.el && d.element !== f.el) return false;
      if (f.rar && d.rarity !== f.rar) return false;
      if (f.have === 'have' && !n) return false;
      if (f.have === 'miss' && n) return false;
      if (f.have === 'dupe' && n <= DUST.keep) return false;
      if (f.have === 'fin' && !c.some(r => r.card === d.id && r.finish !== 'osnovna')) return false;
      if (q && !d.name.toLowerCase().includes(q)) return false;
      return true;
    });
    const cell = d => {
      const rows = c.filter(r => r.card === d.id);
      const n = counts[d.id] || 0;
      const hint = !n && d.set === 'kampanja' && FROM[d.id] ? `<span class="ak-reward-hint">${FROM[d.id].boss ? '👑 Nagrada šefa' : 'Nagrada'}: ${esc(FROM[d.id].name)}</span>` : '';
      return `<div class="ak-cell" data-id="${d.id}">${cardHTML(d, { size: 'm', finish: n ? best(rows) : null, missing: !n })}${hint}${n ? `<span class="ak-own">×${n}</span>` : ''}<span class="ak-no">${cardNo(d.id)}</span></div>`;
    };
    root.querySelector('[data-grid]').innerHTML = list.length ? (f.set === 'kampanja' ? '<p class="mg-small mg-muted" style="grid-column:1/-1;margin:0">Ekskluzivne karte: samo kot nagrada šefov in nasprotnikov v kampanji.</p>' : '') + list.map(cell).join('')
      : '<p class="mg-muted">Nobena karta ne ustreza filtrom.</p>';
  }

  async function detail(id) {
    const d = CARD[id];
    const rows = coll().filter(r => r.card === id);
    const n = rows.reduce((a, r) => a + r.qty, 0);
    const cost = craftCost(d.rarity);
    const t = textOf(d);
    const finishes = FINISHES.filter(fi => rows.some(r => r.finish === fi));
    const show = n ? best(rows) : null;
    const prah = col.st.prah | 0;
    const actions = [];
    const low = mk.loaded ? lowestPrice(mk.listings, id, null) : null;
    if (mine && n && tradable(d)) actions.push({ label: 'Prodaj', value: 'sell', kind: 'primary' });
    if (mine) {
      if (cost != null && n < DUST.craftMax) actions.push({ label: `Izdelaj (${cost} ◇)`, value: 'craft', kind: 'green' });
      for (const r of rows) actions.push({ label: `Razstavi 1 ${r.finish === 'osnovna' ? '' : FINISH_NAME[r.finish].toLowerCase() + ' '}(+${dustValue(d.rarity, r.finish)} ◇)`, value: 'd:' + r.finish, kind: 'danger' });
    }
    actions.push({ label: 'Zapri', value: null });
    const v = await ui.modal({
      title: '', wide: true,
      html: `<div class="ak-preview">${tiltHTML(cardHTML(d, { size: 'l', finish: show, missing: !n }))}<div class="ak-preview__side">
        <p class="mg-small mg-muted" style="margin:0">${cardNo(id)} · ${esc(typeLine(d))} · ${RARITY_NAME[d.rarity]}</p>
        ${n ? t.lines.map(l => `<p class="ak-kwhelp">${esc(l)}</p>`).join('') : `<p class="ak-kwhelp">Te karte še nimaš.${d.set === 'kampanja' && FROM[id] ? ` Dobiš jo v kampanji: ${FROM[id].boss ? 'nagrada šefa' : 'nagrada nasprotnika'} ${esc(FROM[id].name)}.` : ''}</p>`}
        ${mine ? zgodbaGumb(id) : ''}
        ${low != null ? `<p class="mg-small" style="margin:0">🏪 Na tržnici od <b>${low} ✦</b></p>` : ''}
        <div class="ak-vars">${FINISHES.map(fi => { const r = rows.find(x => x.finish === fi); return `<div><span>${fi === 'osnovna' ? 'Osnovna' : fi === 'ultimativna' ? '◈ Ultimativna' : '✧ Duh'}</span><b>${r ? '×' + r.qty : '—'}</b></div>`; }).join('')}</div>
        ${mine ? `<p class="mg-small mg-muted" style="margin:0">${cost == null ? (d.set === 'kampanja' ? 'Kart kampanje ni mogoče izdelati in jih ni v paketkih.' : 'Super in ultra redkih kart ni mogoče izdelati — najdeš jih le v paketkih.') : n >= DUST.craftMax ? `Imaš ${n} izvode — izdelaš lahko do ${DUST.craftMax}.` : `Izdelava: ${cost} ◇ (imaš ${prah} ◇).`}</p>` : ''}
      </div></div>`,
      actions,
      onOpen: box => tiltAll(box),
    });
    if (!v) return;
    if (v === 'sell') { if (await sellDialog(ctx, id)) { ctx.onChanged?.('sell'); render(); } return; }
    try {
      let r;
      if (v === 'craft') {
        r = await hub.arkana('craft', { p_card: id });
        SND.play('craft');
        ui.toast(`Izdelano: ${d.name}`, { icon: '◇' });
      } else if (v.startsWith('d:')) {
        const fin = v.slice(2);
        if (fin !== 'osnovna' && !(await ui.confirm(`Razstavim različico ${FINISH_NAME[fin].toLowerCase()} karte ${d.name}? Različice ni mogoče izdelati.`, { yes: 'Razstavi', danger: true }))) return;
        r = await hub.arkana('dismantle', { p_items: [{ card: id, finish: fin, qty: 1 }] });
        SND.play('dust');
        ui.toast(`+${r.gained} ◇ prahu`, { icon: '◇' });
      }
      applyState(r);
      ctx.onChanged?.(v === 'craft' ? 'craft' : 'dismantle', r);
      render();
      detail(id);
    } catch (err) { SND.play('error'); ui.toast(errText(err), { icon: '⚠' }); }
  }

  async function pickFriend() {
    let list = [];
    try { list = (await hub.topXp(60)).filter(p => p.id !== hub.userId); } catch (e) { ui.toast(errText(e), { icon: '⚠' }); return; }
    const chosen = await ui.modal({
      title: 'Album prijatelja',
      html: list.length ? `<p class="mg-muted" style="margin:0 0 6px">Izberi igralca — album si lahko le ogledaš.</p><div class="mg-stack" style="gap:6px">${list.map(p => `<button class="mg-btn mg-btn--ghost" data-pid="${esc(p.id)}" style="justify-content:flex-start">${ui.who(p, 'sm', { link: false })}</button>`).join('')}</div>` : '<p class="mg-muted">Ni drugih igralcev.</p>',
      actions: [{ label: 'Zapri', value: null }],
      onOpen: (box, close) => box.addEventListener('click', e => { const b = e.target.closest('[data-pid]'); if (b) close(b.dataset.pid); }),
    });
    if (chosen) openFriend(chosen);
  }

  async function openFriend(id) {
    try {
      const r = await hub.arkana('album', { p_user: id });
      albumScreen({ ...ctx, other: { player: r.player, coll: (r.collection || []).map(([card, finish, qty]) => ({ card, finish, qty })) }, onBack: () => albumScreen({ ...ctx, other: null }) });
    } catch (e) { ui.toast(errText(e), { icon: '⚠' }); }
  }
  render();
  if (mine && !mk.loaded) loadMarket(hub).catch(() => {});
}
