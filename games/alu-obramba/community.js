/* =====================================================================
   ALU OBRAMBA — community.js: zaslon »Nivoji« (tedenska izmena, osnutki, nivoji skupnosti), objava z dokazom,
   všečki in prijave, povezave ?nivo=…, dosežki avtorjev. Pravila: custom.js, replay.js, teden.js; shramba: drafts.js.
   ===================================================================== */
import { hub, ui } from '../../shared/hub.js';
import { TERRAINS, enemiesIn, goalText } from './level.js';
import { MODS } from './daily.js';
import { ENEMIES } from './enemies.js';
import { cleanLevel, newLevel, problems, levelHash, toSim, DIFFS, TAGS } from './custom.js';
import { verifyProof } from './replay.js';
import { Drafts, MAX_DRAFTS, provenBy } from './drafts.js';
import { encodeLevel, decodeLevel, isCode, isUuid, MAX_LINK } from './share.js';
import { pickWeekly, weekOf, prevWeek, weekSeed, weeklyLevel, daysLeft } from './teden.js';
import { pluralWord } from '../../shared/util.js';
import { openEditor, clock } from './editor.js';
import { th, fillThumbs, num, stars } from './ui-menu.js';

const esc = ui.esc, EXTRA = ['likes', 'wins', 'tries', 'diff', 'tags', 'world'];
const SORTS = [['new', 'Najnovejši'], ['likes', 'Najbolj všečkani'], ['hard', 'Najtežji'], ['drugi', 'Prijatelji'], ['moji', 'Moji']];
export const levelSeed = id => 'custom:' + id;
const valov = n => `${n} ${pluralWord(n, 'val', 'vala', 'valovi', 'valov')}`;
const winShare = r => (r.plays ? Math.round(r.wins / r.plays * 100) : 0);

/** @param {{ start:(D:any, o:any)=>void, startWeekly:(week:string)=>void, showMenu:(v:string)=>void, unlock:(k:string)=>void, marks:()=>any }} g */
export function createCommunity(g) {
  const drafts = new Drafts(hub.userId);
  let sort = 'new', query = '', rows = [], likes = new Set(), key = null, editor = null, week = null;

  /* ------------------------------------------------------------ tedenska izmena */

  /** Izmena tega tedna: { week, day, row?, D? } (brez D = sestavljena iz semena) ali { week, error }. */
  async function weekly() {
    const day = hub.dailySeed(), wk = weekOf(day);
    if (week?.week === wk && !week.error) return week;
    try {
      const id = hub.offline ? pickWeekly(await hub.listLevels({ limit: 200, extra: EXTRA }), day)?.id : await hub.weeklyLevel();
      const row = id ? await hub.getLevel(id, { extra: EXTRA }) : null, D = row && cleanLevel(row.data);
      week = { week: wk, day, ...(D && !problems(D).length ? { row, D } : {}) };
      if (row?.user_id === hub.userId) g.unlock('izbran');
    } catch (e) { console.warn('tedenska izmena:', e.message); week = { week: wk, day, error: true }; }
    return week;
  }
  async function playWeekly() {
    const w = await weekly();
    if (w.error) { ui.toast('Tedenske izmene ni bilo mogoče naložiti. Preveri povezavo.', { icon: '📡' }); week = null; return; }
    if (w.D) g.start(w.D, { mode: 'teden', ctx: { id: w.row.id, week: w.week, mine: w.row.user_id === hub.userId } }); else g.startWeekly(w.week);
  }
  async function weekCard(box) {
    const w = await weekly();
    if (!box.isConnected) return;
    const L = w.D ? toSim(w.D) : weeklyLevel(w.week), n = daysLeft(w.day);
    box.innerHTML = w.error ? '<p>Tedenske izmene ni bilo mogoče naložiti.</p><button class="mg-btn" type="button" id="wkGo">Poskusi znova</button>' : `<header><h2 class="mg-title">Tedenska izmena</h2><small>${n === 1 ? 'Še danes' : `Še ${n} ${n === 2 ? 'dneva' : 'dni'}`}</small></header>
      <div class="ac-foes">${enemiesIn(L).slice(0, 7).map(k => th(k, 44)).join('')}</div>
      <p><b>${esc(w.D ? L.name : TERRAINS[L.world].name)}</b>${w.D ? ` <span class="ac-by">Avtor: ${ui.who(w.row)}</span>` : ` · ${valov(L.waves.length)}${MODS[L.mod] ? ` · ${MODS[L.mod].icon} ${esc(MODS[L.mod].name)}` : ''}`}</p>
      <p class="mg-small">Poskusov je neomejeno, šteje najboljši. ${w.D ? 'Prejšnji teden je dobila največ všečkov.' : 'Prihodnji teden je to lahko tvoj nivo: izbran je najbolj všečkan.'}</p>
      <button class="mg-btn mg-btn--primary mg-btn--big" type="button" id="wkGo">▶︎ Na izmeno</button>`;
    fillThumbs(box);
    box.querySelector('#wkGo').onclick = w.error ? () => { week = null; weekCard(box); } : playWeekly;
  }
  /** Dosežki avtorja: všečki na mojih nivojih in vrh prejšnjega tedna (preverita se ob obisku zaslona). */
  async function honours() {
    try {
      const mine = await hub.listLevels({ userId: hub.userId, extra: EXTRA });
      if (mine.some(r => r.likes >= 10)) g.unlock('priljubljen');
      const top = await hub.getTopScores({ seed: weekSeed(prevWeek(hub.dailySeed())), limit: 1 });
      if (top[0]?.user_id === hub.userId) g.unlock('tedenski-vrh');
    } catch (e) { console.warn('dosežki avtorja:', e.message); }
  }

  /* ------------------------------------------------------------ seznam */

  function list(el) {
    closeEditor();
    const D = drafts.list();
    el.innerHTML = `<div class="mg-stack ao-view ac">
      <div class="ao-top"><button class="mg-btn mg-btn--small ao-back" type="button" id="acBack">← Meni</button><h1 class="mg-title">Nivoji</h1></div>
      <div class="ao-cols"><section class="ac-week" id="acWeek"><span class="mg-spin"></span></section><div class="mg-card" id="acBoard"></div></div>
      <section class="mg-card"><div class="ae-row"><h2 class="mg-title">Moja delavnica</h2><span class="ae-grow"></span><button class="mg-btn mg-btn--primary" type="button" id="acNew">＋ Nov nivo</button></div>
        ${D.length ? `<div class="ac-drafts">${D.map(d => `<div><button type="button" class="ac-open" data-edit="${d.key}"><b>${esc(d.L.name || 'Brez imena')}</b><small>${TERRAINS[d.L.world].name} · ${valov(d.L.waves.length)} · ${provenBy(d.L, d.pf) ? d.pub?.h === levelHash(d.L) ? '🌍 objavljen' : '✔ ubranjen' : 'osnutek'}</small></button><button type="button" class="ae-x" data-del="${d.key}" aria-label="Izbriši osnutek ${esc(d.L.name)}">✕</button></div>`).join('')}</div>` : '<p class="mg-muted">Sestavi halo, valove in pravila, ubrani jo in jo objavi za prijatelje.</p>'}</section>
      <section class="mg-card"><h2 class="mg-title">Nivoji igralcev</h2><div class="mg-tabs" role="tablist">${SORTS.map(([k, n]) => `<button class="mg-tab" type="button" role="tab" data-sort="${k}" aria-selected="${k === sort}">${n}</button>`).join('')}</div>
        <input class="mg-input" type="search" id="acQ" placeholder="Išči po imenu, avtorju ali oznaki" aria-label="Išči nivoje" value="${esc(query)}">
        <div class="ae-tags ac-tags">${TAGS.map(t => `<button type="button" data-qt="${t}" class="${query === t ? 'on' : ''}">${t}</button>`).join('')}</div><div id="acList" class="ac-list"></div></section></div>`;
    const $ = s => el.querySelector(s);
    $('#acBack').onclick = () => g.showMenu('home');
    $('#acNew').onclick = () => { if (D.length >= MAX_DRAFTS) { ui.toast(`Imaš ${MAX_DRAFTS} osnutkov. Najprej kakšnega izbriši.`, { icon: '🗄️' }); return; } edit(Drafts.newKey(), newLevel()); };
    el.querySelectorAll('[data-edit]').forEach(b => { b.onclick = () => edit(b.dataset.edit); });
    el.querySelectorAll('[data-del]').forEach(b => { b.onclick = async () => { if (await ui.confirm('Izbrišem ta osnutek? Objavljen nivo ostane objavljen.', { danger: true, yes: 'Izbriši' })) { drafts.remove(b.dataset.del); list(el); } }; });
    el.querySelectorAll('[data-sort]').forEach(b => { b.onclick = () => { sort = b.dataset.sort; el.querySelectorAll('[data-sort]').forEach(x => x.setAttribute('aria-selected', x === b)); load(el); }; });
    const search = v => { query = v; el.querySelectorAll('[data-qt]').forEach(x => x.classList.toggle('on', x.dataset.qt === query)); show(el); };
    $('#acQ').oninput = e => search(e.target.value.trim());
    el.querySelectorAll('[data-qt]').forEach(b => { b.onclick = () => { const v = query === b.dataset.qt ? '' : b.dataset.qt; $('#acQ').value = v; search(v); }; });
    weekCard($('#acWeek'));
    const day = hub.dailySeed();
    ui.leaderboard($('#acBoard'), { title: 'Lestvica tedna', format: s => num(s) + ' točk', tabs: [{ label: 'Ta teden', seed: weekSeed(weekOf(day)) }, { label: 'Prejšnji', seed: weekSeed(prevWeek(day)) }] });
    load(el); honours();
  }
  async function load(el) {
    const box = el.querySelector('#acList'), want = sort;
    box.innerHTML = '<div class="mg-empty"><span class="mg-spin"></span></div>';
    try {
      const [r, l] = await Promise.all([hub.listLevels({ sort: ['drugi', 'moji'].includes(sort) ? 'new' : sort, limit: 100, extra: EXTRA, userId: sort === 'moji' ? hub.userId : null }), hub.myLikes()]);
      if (want !== sort || !box.isConnected) return;
      rows = sort === 'drugi' ? r.filter(x => x.user_id !== hub.userId) : r; likes = new Set(l);
      show(el);
    } catch (e) { console.warn(e); if (box.isConnected) box.innerHTML = '<div class="mg-empty">Nivojev ni bilo mogoče naložiti.</div>'; }
  }
  function show(el) {
    const box = el.querySelector('#acList'), q = query.toLocaleLowerCase('sl'), done = g.marks();
    const hits = rows.filter(r => !q || [r.name, r.nickname, ...(r.tags || [])].some(s => String(s).toLocaleLowerCase('sl').includes(q)));
    box.innerHTML = hits.length ? hits.map(r => `<article class="ao-world--${r.world}"><button type="button" class="ac-open" data-id="${r.id}"><b>${done[r.id.slice(0, 8)]?.s ? '✔ ' : ''}${esc(r.name)}</b><small>${TERRAINS[r.world]?.name || ''} · ${DIFFS[r.diff] || ''} · ${valov(r.depth)}${(r.tags || []).length ? ' · ' + r.tags.map(esc).join(', ') : ''}</small></button>
      <div class="ac-meta">${ui.who(r)}<span>${r.plays ? `${num(r.plays)} ${pluralWord(r.plays, 'igralec', 'igralca', 'igralci', 'igralcev')}, ${winShare(r)} % zmag` : 'Še nihče ni igral'}</span><button type="button" class="ac-like ${likes.has(r.id) ? 'on' : ''}" data-like="${r.id}" aria-pressed="${likes.has(r.id)}" ${r.user_id === hub.userId ? 'disabled' : ''} aria-label="Všeček">♥ ${r.likes || 0}</button></div></article>`).join('')
      : `<div class="mg-empty">${rows.length ? 'Noben nivo ne ustreza iskanju.' : sort === 'moji' ? 'Nisi še objavil nobenega nivoja.' : 'Tu še ni nivojev. Objavi prvega!'}</div>`;
    box.querySelectorAll('[data-id]').forEach(b => { b.onclick = () => open(b.dataset.id, el); });
    box.querySelectorAll('[data-like]').forEach(b => { b.onclick = async () => { await like(rows.find(r => r.id === b.dataset.like)); if (box.isConnected) show(el); }; });
  }
  async function like(r) {
    const on = !likes.has(r.id), n = await hub.likeLevel(r.id, on);
    if (n == null) { ui.toast('Všečka ni bilo mogoče shraniti. Potrebuješ vzdevek in povezavo.', { icon: '♥' }); return; }
    r.likes = n; if (on) likes.add(r.id); else likes.delete(r.id);
  }

  /* ------------------------------------------------------------ podrobnosti in igranje */

  const about = (D, extra = '') => { const L = toSim(D), foes = enemiesIn(L); return `${D.desc ? `<p>${esc(D.desc)}</p>` : ''}<div class="ac-foes">${foes.map(k => `<span title="${esc(ENEMIES[k].name)}">${th(k, 44)}</span>`).join('')}</div>
    <p>${TERRAINS[D.world].name} · ${DIFFS[D.diff]} · ${valov(D.waves.length)} (${clock(D.waves[D.waves.length - 1].t)})${D.mod ? ` · ${MODS[D.mod].icon} ${esc(MODS[D.mod].name)}` : ''}${D.noMowers ? ' · brez viličarjev' : ''}${D.given ? ` · določen nabor strojev (${D.given.length})` : ` · ${D.slots} ${pluralWord(D.slots, 'reža', 'reži', 'reže', 'rež')}`}</p>${D.goal ? `<p>★ ${esc(goalText(D.goal))}</p>` : ''}${extra}`; };

  async function open(id, el = null) {
    let r;
    try { r = await hub.getLevel(id, { extra: EXTRA }); } catch (e) { console.warn(e); }
    const D = r && cleanLevel(r.data);
    if (!D || problems(D).length) { ui.toast(r ? 'Ta nivo s to različico igre ne deluje.' : 'Tega nivoja ni (več).', { icon: '🚫' }); return false; }
    const mine = r.user_id === hub.userId, proof = verifyProof(D, r.data.proof), my = g.marks()[id.slice(0, 8)];
    const box = document.createElement('div');
    box.innerHTML = `<p class="ac-by">Avtor: ${ui.who(r)}</p>${about(D, `<p class="mg-small">${proof.ok ? `✔ Avtor je zmagal v ${clock(proof.sec)}. Posnetek je preverjen.` : '⚠️ Avtorjeve zmage v tej različici igre ni mogoče ponoviti. Nivo je morda težji, kot je bil.'} ${r.tries ? `Poskusov: ${num(r.tries)}, zmag: ${winShare(r)} % igralcev.` : ''}</p>${my?.s ? `<p>${stars(my.s)} Tvoj rekord: ${num(my.b)}</p>` : ''}`)}
      <div class="ae-row"><button class="mg-btn mg-btn--small" type="button" id="opLink">🔗 Povezava</button>${mine ? '<button class="mg-btn mg-btn--small mg-btn--danger" type="button" id="opDel">Umakni objavo</button>' : '<button class="mg-btn mg-btn--small" type="button" id="opRep">🚩 Prijavi</button>'}</div><div id="opBoard"></div>`;
    fillThumbs(box);
    ui.leaderboard(box.querySelector('#opBoard'), { title: 'Najboljši', periods: null, seed: levelSeed(id), limit: 5, format: s => num(s) + ' točk' });
    box.querySelector('#opLink').onclick = () => copy(url(id));
    box.querySelector('#opRep')?.addEventListener('click', async e => { const b = e.currentTarget; if (!await ui.confirm('Je ime ali opis neprimeren? Po treh prijavah se nivo skrije.', { yes: 'Prijavi', danger: true })) return; ui.toast(await hub.reportLevel(id) ? 'Hvala, prijava je zabeležena.' : 'Ta nivo si že prijavil ali pa ni povezave.', { icon: '🚩' }); b.disabled = true; });
    box.querySelector('#opDel')?.addEventListener('click', async () => {
      if (!await ui.confirm('Umaknem objavo? Všečki in lestvica nivoja izginejo, osnutek ostane.', { yes: 'Umakni', danger: true })) return;
      let ok = false; try { ok = await hub.deleteLevel(id); } catch (e) { console.warn(e); }
      ui.toast(ok === false ? 'Nivoja tedna med tednom ni mogoče umakniti.' : 'Objava je umaknjena.');
      if (ok !== false) { document.querySelector('.mg-modal-back')?.remove(); g.showMenu('nivoji'); }
    });
    const v = await ui.modal({ title: r.name, content: box, wide: true, actions: [{ label: 'Zapri', value: null }, { label: '▶︎ Igraj', value: 'go', kind: 'primary' }] });
    if (v === 'go') g.start(D, { mode: 'skupnost', ctx: { id, mine } });
    return true;
  }
  const url = code => `${location.origin}${location.pathname}?nivo=${code}${new URLSearchParams(location.search).get('offline') === '1' ? '&offline=1' : ''}`;
  async function copy(u) { try { await navigator.clipboard.writeText(u); ui.toast('Povezava je kopirana.', { icon: '🔗' }); } catch { ui.modal({ title: 'Povezava', html: `<input class="mg-input" readonly value="${esc(u)}">` }); } }
  async function link(L) {
    const p = problems(L);
    if (p.length) { ui.toast(p[0], { icon: '✋' }); return; }
    const u = url(await encodeLevel(L));
    if (u.length > MAX_LINK) { ui.toast('Nivo je za povezavo prevelik. Objavi ga ali združi nekaj valov.', { icon: '🔗' }); return; }
    copy(u);
  }
  /** ?nivo=… → true, če je bila to povezava do nivoja igralca. */
  async function openLink(s) {
    if (isUuid(s)) { await g.showMenu('nivoji'); open(s); return true; }
    if (!/^L[zj]/.test(s || '')) return false;
    await g.showMenu('nivoji');
    try {
      if (!isCode(s)) throw new Error('Povezava do nivoja je odrezana ali pokvarjena.');
      const D = await decodeLevel(s), p = problems(D);
      if (p.length) throw new Error('Nivoja v povezavi ni mogoče igrati: ' + p[0]);
      const box = document.createElement('div');
      box.innerHTML = about(D, '<p class="mg-small mg-muted">Nivo iz povezave ni objavljen, zato ne prinese točk in nagrad.</p>'); fillThumbs(box);
      const v = await ui.modal({ title: D.name || 'Nivo brez imena', content: box, wide: true, actions: [{ label: 'Zapri', value: null }, { label: 'Odpri v urejevalniku', value: 'edit' }, { label: '▶︎ Igraj', value: 'go', kind: 'primary' }] });
      if (v === 'go') g.start(D, { mode: 'skupnost', ctx: {} });
      if (v === 'edit') { if (drafts.list().length >= MAX_DRAFTS) ui.toast(`Imaš ${MAX_DRAFTS} osnutkov. Najprej kakšnega izbriši.`); else edit(Drafts.newKey(), D); }
    } catch (e) { ui.modal({ title: 'Povezava ne deluje', html: `<p style="margin:0">${esc(e.message)}</p>` }); }
    return true;
  }

  /* ------------------------------------------------------------ urejevalnik in objava */

  const saveDraft = d => { const r = drafts.put(d.key, d); if (r !== 'ok') ui.toast(r === 'polno' ? `Največ ${MAX_DRAFTS} osnutkov.` : 'Osnutki so preveliki za shrambo. Kakšnega izbriši.', { icon: '🗄️' }); return r === 'ok'; };
  function edit(k, L = null) { if (L && !saveDraft({ key: k, L })) return; key = k; g.showMenu('urednik'); }
  function closeEditor() { editor?.close(); editor = null; }
  function showEditor(el) {
    closeEditor();
    const d = key && drafts.get(key);
    if (!d) { g.showMenu('nivoji'); return; }
    editor = openEditor(el, {
      draft: d, back: () => g.showMenu('nivoji'), link,
      save: L => { d.L = L; saveDraft(d); },
      play: L => { closeEditor(); g.start(L, { mode: 'poskus', ctx: { key: d.key } }); },
      publish: L => publish(d, L),
    });
  }
  async function publish(d, L) {
    if (!hub.profile) { await ui.profileModal(); if (!hub.profile) return; }
    const proof = verifyProof(L, d.pf);                         // posnetek se pred objavo odigra še enkrat
    if (!proof.ok) { ui.toast('Posnetek zmage se ne ujema z nivojem. Ubrani ga še enkrat.', { icon: '✋' }); d.pf = null; saveDraft(d); return; }
    const hash = levelHash(L), { v, n, h, log } = d.pf;
    try {
      const r = await hub.publishLevel({ name: L.name, hash, data: { ...L, proof: { v, n, h, log } }, devMs: Math.max(1000, proof.sec * 1000), replace: d.pub && d.pub.h !== hash ? d.pub.id : null });
      d.pub = { id: r.id, h: hash }; saveDraft(d);
      g.unlock('urednik');
      ui.toast(r.updated ? 'Objava je posodobljena.' : 'Nivo je objavljen!', { icon: '🌍' });
      copy(url(r.id));
    } catch (e) { ui.toast(e.code === 'too_many_levels' ? 'Objavljenih imaš že 20 nivojev. Kakšnega umakni.' : e.code === 'invalid_level' ? 'Strežnik nivoja ni sprejel (ime, valovi ali posnetek).' : e.message || 'Objava ni uspela.', { icon: '✋' }); }
  }
  /** Zmaga v preizkusu: shrani posnetek k osnutku. */
  function proven(k, L, proof, sec) { const d = drafts.get(k); if (!d) return; d.pf = { ...proof, of: levelHash(L), sec }; saveDraft(d); }

  return { list, showEditor, closeEditor, openLink, playWeekly, proven, repaint: () => editor?.repaint(), drafts, edit };
}
