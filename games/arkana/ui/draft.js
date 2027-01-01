/* =====================================================================
   ARKANA — miza drafta (zaslon): moj paketek, izbrane karte po ravneh, števec elementov, kdo še izbira; TV vidi le krog
   igralcev in paketkov, brez kart. Samo prikaz: pogled (viewOf ali arkana_draft_state) pride od zunaj prek update().
   Uporabljata ga ui/draft-solo.js (trening) in ui/sealed.js (soba).
   ===================================================================== */
import { DRAFT, ELEMENTS, dirOf, elementCounts } from '../draft/logic.js';
import { CARD, cardHTML, elIcon, esc, textOf } from './card.js';
import { typeLine, RARITY_NAME, plural } from '../engine/describe.js';
import * as SND from '../sound.js';

const mmss = ms => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const GROUPS = [['1–2', d => d.type === 'bitje' && d.level <= 2], ['3', d => d.type === 'bitje' && d.level === 3], ['4', d => d.type === 'bitje' && d.level === 4],
  ['5+', d => d.type === 'bitje' && d.level >= 5], ['Uroki', d => d.type === 'urok'], ['Zanke', d => d.type === 'zanka']];
const cardsText = n => plural(n, ['karta', 'karti', 'karte', 'kart']);

/**
 * o: { root (element), name(id) → besedilo, who(id) → HTML, me: id | null, title, tv (samo krog brez kart),
 *      pick(no, id) → Promise (nov pogled pride prek update), leave() | null }
 * Vrne { update(pogled), expired() → čas je potekel, destroy(), el }.
 */
export function draftTable(o) {
  let v = null, sel = null, deadline = null, shownNo = -1, busy = false, lastTap = 0, sentAuto = -1;
  o.root.innerHTML = `<section class="ak-screen ak-draft${o.tv ? ' ak-draft--tv' : ' mg-container'}">
    <header class="ak-draft__head"><div><h2 class="mg-title">${esc(o.title || 'Draft')}</h2><p data-info></p></div><span class="ak-timer" data-clock hidden></span></header>
    <ol class="ak-draft__seats" data-seats aria-label="Igralci za mizo"></ol>
    ${o.tv ? '<div class="ak-draft__mid" data-mid></div>' : `
    <div class="ak-draft__pack" data-pack></div>
    <div class="ak-draft__bar" data-bar></div>
    <div class="ak-draft__mine"><div class="ak-draft__els" data-els></div><div class="ak-draft__cols" data-cols></div></div>`}
    ${o.leave ? '<button class="mg-btn mg-btn--ghost mg-btn--small" data-leave>Zapusti draft</button>' : ''}
  </section>`;
  const el = o.root.querySelector('.ak-draft'), $ = s => el.querySelector(s);

  function seats() {
    const r = Math.min(DRAFT.packs - 1, Math.floor(v.no / DRAFT.size)), d = dirOf(r), n = v.seats.length;
    // krog začne pri meni; puščica kaže, komu paketek podam
    const from = v.seat >= 0 ? v.seat : 0;
    $('[data-seats]').innerHTML = v.seats.map((_, i) => v.seats[(from + i) % n]).map(s => `<li class="${s.id === o.me ? 'is-me' : ''}${s.picked ? ' is-ok' : ''}${s.away ? ' is-away' : ''}">
      <span class="ak-draft__who">${o.who(s.id)}</span><span class="ak-draft__st">${v.done ? '✓' : s.bot ? '🤖' : s.away ? '💤 igra bot' : s.picked ? '✓ izbral' : '… izbira'}</span></li>`)
      .join(`<li class="ak-draft__dir" aria-hidden="true">${d > 0 ? '›' : '‹'}</li>`);
    $('[data-info]').innerHTML = v.done ? 'Draft je končan.' : `Paketek <b>${r + 1}/${DRAFT.packs}</b> · izbira <b>${(v.no % DRAFT.size) + 1}/${DRAFT.size}</b>${v.seat >= 0 ? ` · podaš naprej: <b>${esc(o.name(v.seats[(v.seat + d + n) % n].id))}</b>` : ''}`;
  }

  function bar() {
    const B = $('[data-bar]');
    if (v.done || !v.pack) { B.innerHTML = ''; return; }
    if (v.chosen) { B.innerHTML = `<p><b>${esc(CARD[v.chosen].name)}</b> je tvoja. Čakam: ${esc(v.seats.filter(s => !s.picked).map(s => o.name(s.id)).join(', ') || 'naslednji paketek')} …</p>`; return; }
    const d = sel && CARD[sel];
    if (!d) { B.innerHTML = '<p class="mg-muted">Tapni karto za pregled, dvakrat tapni, da jo vzameš.</p>'; return; }
    const t = textOf(d);
    B.innerHTML = `<div class="ak-draft__desc"><b>${esc(d.name)}</b> <small>${esc(typeLine(d))}${d.type === 'bitje' ? ` · raven ${d.level} · ${d.atk}/${d.def}` : ''} · ${RARITY_NAME[d.rarity]}</small>
      <span>${esc([t.keywords.length ? t.keywords.join(' · ') + '.' : '', ...t.lines].filter(Boolean).join(' ') || d.flavor || '')}</span></div>
      <button class="mg-btn mg-btn--pink" data-take ${busy ? 'disabled' : ''}>Vzemi</button>`;
  }

  function mine() {
    const ids = (v.picks || []).map(c => c.id), cnt = elementCounts(v.picks || []);
    $('[data-els]').innerHTML = `<b>${ids.length} ${cardsText(ids.length)}</b>` + ELEMENTS.map((e, i) => `<span class="${cnt[i] ? '' : 'is-0'}" title="${e}">${elIcon(e)}${cnt[i]}</span>`).join('');
    $('[data-cols]').innerHTML = GROUPS.map(([name, f]) => {
      const cs = ids.filter(id => f(CARD[id])).sort((a, b) => (CARD[a].element || '').localeCompare(CARD[b].element || '') || a.localeCompare(b));
      return `<div class="ak-draft__col"><small>${name} <b>${cs.length}</b></small>${cs.map(id => `<div title="${esc(CARD[id].name)}">${cardHTML(CARD[id], { size: 's' })}</div>`).join('')}</div>`;
    }).join('');
  }

  function pack(fresh) {
    const P = $('[data-pack]');
    if (fresh) {
      const cards = (v.pack || []).slice().reverse();   // najredkejše spredaj
      P.innerHTML = cards.map((c, i) => `<button type="button" class="ak-draft__card" data-c="${c.id}" style="animation-delay:${i * 30}ms" aria-label="${esc(CARD[c.id].name)}">${cardHTML(CARD[c.id], { size: 'm', finish: c.f })}</button>`).join('');
      if (v.pack) SND.play(v.no % DRAFT.size === 0 ? 'tear' : 'flip');
      if (v.no % DRAFT.size === 0 && cards.some(c => c.r === 'ultra')) setTimeout(() => SND.play('reveal-ultra'), 350);
    }
    P.classList.toggle('is-locked', !!v.chosen);
    P.querySelectorAll('[data-c]').forEach(b => { b.classList.toggle('is-on', b.dataset.c === (v.chosen || sel)); });
  }

  /** TV: krog paketkov med igralci (koliko kart je še v njih), nikoli katere. */
  function mid() {
    const n = v.seats.length;
    $('[data-mid]').innerHTML = `<div class="ak-draft__ring" style="--n:${n}">${v.seats.map((s, i) => {
      const a = (i / n) * 2 * Math.PI - Math.PI / 2;
      return `<div class="ak-draft__spot${s.picked ? ' is-ok' : ''}" style="left:${50 + 41 * Math.cos(a)}%;top:${50 + 38 * Math.sin(a)}%"><span class="ak-draft__pk">${v.done ? '✓' : `🎴 ${v.left}`}</span><b>${esc(o.name(s.id))}</b><small>${v.done ? '' : s.bot ? '🤖 bot' : s.away ? '💤 igra bot' : s.picked ? '✓ izbral' : '… izbira'}</small></div>`;
    }).join('')}<div class="ak-draft__core"><span>${v.done ? '🎁' : dirOf(Math.floor(v.no / DRAFT.size)) > 0 ? '↻' : '↺'}</span><b>${v.done ? 'Draft je končan' : `${v.no}/${DRAFT.packs * DRAFT.size}`}</b></div></div>`;
  }

  async function take(id) {
    if (busy || !v || v.done || v.chosen || !v.pack?.some(c => c.id === id)) return;
    busy = true;
    const no = v.no;
    sel = id; pack(false); bar();
    SND.play('set');
    try { await o.pick(no, id); }
    catch (e) { SND.play('error'); o.error?.(e); }
    finally { busy = false; if (v && !v.done) bar(); }
  }

  el.addEventListener('click', e => {
    const c = e.target.closest('[data-c]');
    if (e.target.closest('[data-leave]')) { SND.play('click'); o.leave(); return; }
    if (e.target.closest('[data-take]')) { take(sel); return; }
    if (!c || v.chosen || busy) return;
    const now = Date.now(), again = sel === c.dataset.c && now - lastTap < 450;
    lastTap = now;
    if (again) { take(sel); return; }
    sel = c.dataset.c;
    SND.play('select');
    pack(false); bar();
  });

  const clock = setInterval(() => {
    const K = $('[data-clock]');
    if (!v || deadline == null) { K.hidden = true; return; }
    const ms = deadline - Date.now();
    K.hidden = false;
    K.textContent = `⏱ ${mmss(ms)}`;
    K.classList.toggle('is-low', ms < 8000);
    // tik pred iztekom vzemi označeno karto (sicer bi jo izbral bot)
    if (ms < 1500 && sel && !v.chosen && !busy && sentAuto !== v.no) { sentAuto = v.no; take(sel); }
  }, 250);

  return {
    el,
    update(nv) {
      if (v && nv.no < v.no) return;   // zakasnel odgovor
      v = nv;
      deadline = v.ms == null ? null : Date.now() + v.ms;
      const fresh = v.no !== shownNo || v.done;
      if (fresh) { sel = null; shownNo = v.no; }
      seats();
      if (o.tv) mid(); else { pack(fresh); bar(); if (fresh) mine(); }
    },
    view: () => v,
    expired: () => deadline != null && Date.now() > deadline + 150,
    destroy() { clearInterval(clock); },
  };
}
