/* MINI GAMES — letni povzetek »Tvoje leto v mini igrah« (zgodba čez cel zaslon).
   Klik/tap desno = naprej, levo = nazaj, puščice na tipkovnici, držanje = pavza, samodejno naprej po ~6 s.
   Podatki: hub.getYearRecap / getGroupRecap (SQL year_recap / group_recap ali offline shared/recap.js).
   ?leto=2026 · testni datum ?datum=… samo z ?offline=1 · ?offline=1&debug=1 = umetni lokalni podatki. */
import { hub, ui } from './shared/hub.js';
import * as S from './shared/storage.js';
import { buildSlides, cardData, drawCard, recapYearFor, fmtNum } from './shared/recap.js';

const $ = s => document.querySelector(s);
const esc = ui.esc;
const SLIDE_MS = 6000;
const HOLD_MS = 280;
const reduced = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; } };
const param = n => { try { return new URLSearchParams(location.search).get(n); } catch { return null; } };

let slides = [];
let idx = 0;
let elapsed = 0;       // ms na trenutnem diapozitivu
let paused = false;
let last = 0;
let done = false;      // ogled do konca (nagrada enkrat na nalaganje)
let recap = null;
let games = [];

/* ---------------------------------------------------------------- izris */

function bars() {
  $('#bars').innerHTML = slides.map((_, i) => `<span class="recap-bar"><i data-bar="${i}"></i></span>`).join('');
}

function setBars() {
  document.querySelectorAll('[data-bar]').forEach(el => {
    const i = +el.dataset.bar;
    const p = i < idx ? 1 : i > idx ? 0 : Math.min(1, elapsed / SLIDE_MS);
    el.style.transform = `scaleX(${p})`;
  });
}

function peopleHtml(list) {
  if (!list?.length) return '';
  return `<div class="recap-people">${list.map(p => `<div class="recap-person">${ui.avatar(p, 'lg')}
    <div class="recap-person__txt"><b>${ui.name(p)}</b>${p.label ? `<small>${esc(p.label)}</small>` : ''}</div></div>`).join('')}</div>`;
}

function itemsHtml(items) {
  if (!items?.length) return '';
  return `<ol class="recap-items">${items.map(it => `<li>
    ${it.rank ? `<span class="recap-items__rank">${esc(it.rank)}</span>` : ''}<span class="recap-items__icon">${esc(it.icon || '')}</span>
    <span class="recap-items__label">${esc(it.label)}</span><span class="recap-items__val">${esc(it.value || '')}</span></li>`).join('')}</ol>`;
}

function slideHtml(s) {
  const intro = s.id === 'intro' && s.people?.[0];
  return `<div class="recap-slide__in">
    ${intro ? `<div class="recap-hero-av">${ui.avatar(s.people[0], 'xl')}</div>` : ''}
    <h1 class="recap-title">${esc(s.title)}</h1>
    ${s.big || intro ? `<div class="recap-big ${s.big.length > 14 ? 'recap-big--long' : ''}" data-big>${intro ? ui.name(s.people[0]) : esc(s.big)}</div>` : ''}
    ${s.sub ? `<p class="recap-sub">${esc(s.sub)}</p>` : ''}
    ${s.id !== 'intro' ? peopleHtml(s.people) : ''}
    ${itemsHtml(s.items)}
    ${s.id === 'outro' ? outroHtml() : ''}
    ${s.note ? `<span class="recap-note">${esc(s.note)}</span>` : ''}
  </div>`;
}

function outroHtml() {
  const canShare = !!navigator.share;
  return `<div class="recap-card-wrap"><canvas class="recap-card" id="card" width="1080" height="1920" aria-label="Kartica z mojim letom"></canvas></div>
    <div class="recap-actions">
      <button class="mg-btn mg-btn--primary" type="button" data-act="save">💾 Shrani sliko</button>
      ${canShare ? '<button class="mg-btn mg-btn--pink" type="button" data-act="share">📤 Deli</button>' : ''}
      <button class="mg-btn mg-btn--ghost" type="button" data-act="again">↺ Znova</button>
    </div>`;
}

/** Animacija štetja številke v .recap-big (spoštuje prefers-reduced-motion). */
function countUp(el, s) {
  if (!s.count || reduced()) return;
  const target = s.count;
  const txt = fmtNum(target);
  if (!s.big.includes(txt)) return;
  const [pre, post] = [s.big.slice(0, s.big.indexOf(txt)), s.big.slice(s.big.indexOf(txt) + txt.length)];
  const t0 = performance.now(), dur = Math.min(1400, 500 + target * 4);
  const step = now => {
    const k = Math.min(1, (now - t0) / dur);
    const v = Math.round(target * (1 - Math.pow(1 - k, 3)));
    el.textContent = pre + fmtNum(v) + post;
    if (k < 1 && el.isConnected) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
  // varovalka: če brskalnik ustavi requestAnimationFrame (skrit zavihek), naj ostane prava številka
  setTimeout(() => { if (el.isConnected) el.textContent = s.big; }, dur + 150);
}

function show(i) {
  idx = Math.max(0, Math.min(slides.length - 1, i));
  elapsed = 0;
  const s = slides[idx];
  const stage = $('#stage');
  stage.innerHTML = `<section class="recap-slide is-on" data-id="${esc(s.id)}" aria-label="${esc(s.title)}">${slideHtml(s)}</section>`;
  $('#recap').style.setProperty('--rc', s.color || '#ffd23f');
  const big = stage.querySelector('[data-big]');
  if (s.id !== 'intro') countUp(big, s);
  setBars();
  if (s.id === 'outro') onOutro();
}

const next = () => { if (idx < slides.length - 1) show(idx + 1); };
const prev = () => show(idx - 1);

/** Časovnik (setInterval, ne requestAnimationFrame — teče tudi v oknu brez izrisa; v skritem zavihku stoji). */
function tick() {
  const now = performance.now();
  const dt = last ? Math.min(250, now - last) : 0;
  last = now;
  if (!paused && slides.length && idx < slides.length - 1 && document.visibilityState === 'visible') {
    elapsed += dt;
    if (elapsed >= SLIDE_MS) next(); else setBars();
  }
}

/* ------------------------------------------------------- konec: kartica */

let cardCanvas = null;
function onOutro() {
  cardCanvas = $('#card');
  try { drawCard(cardCanvas, cardData(recap, games, hub.profile)); } catch (e) { console.warn('kartica:', e); }
  if (!done) { done = true; reward(); }
}

async function reward() {
  if (!hub.profile || !recap || (recap.games || 0) < 1) return;
  await hub.unlock('pogled-nazaj', { game: 'hub', title: 'Pogled nazaj', icon: '🎁' });
  const id = `badge-letnik-${recap.year}`;
  const shop = await hub.getShop().catch(() => null);
  const it = shop?.items.find(x => x.id === id);
  if (it && !it.owned && !it.locked) {
    try {
      await hub.buy(id);
      ui.toast(`Nova značka: ${it.name} (${it.value})`, { icon: '🎁', duration: 3500 });
    } catch (e) { if (e.code !== 'owned') console.warn('letnik:', e.message); }
  }
}

function cardBlob() {
  return new Promise(res => cardCanvas?.toBlob ? cardCanvas.toBlob(b => res(b), 'image/png') : res(null));
}

async function act(name) {
  const file = `moje-leto-${recap?.year || ''}.png`;
  if (name === 'again') { show(0); return; }
  const blob = await cardBlob();
  if (!blob) { ui.toast('Slike ni bilo mogoče pripraviti.', { icon: '⚠️' }); return; }
  if (name === 'save') {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = file;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  } else if (name === 'share') {
    const f = new File([blob], file, { type: 'image/png' });
    const data = { title: `Moje leto ${recap.year} v mini igrah`, text: `Moje leto ${recap.year} v mini igrah 🎮` };
    try {
      if (navigator.canShare?.({ files: [f] })) await navigator.share({ ...data, files: [f] });
      else await navigator.share({ ...data, url: hub.link('') });
    } catch (e) { if (e.name !== 'AbortError') ui.toast('Deljenje ni uspelo.', { icon: '⚠️' }); }
  }
}

/* ----------------------------------------------------------- upravljanje */

function setupInput() {
  let downAt = 0, holdT = null;
  const hold = () => { paused = true; $('#recap').classList.add('is-paused'); };
  const release = () => { clearTimeout(holdT); const wasHold = paused && Date.now() - downAt >= HOLD_MS; paused = false; $('#recap').classList.remove('is-paused'); return wasHold; };
  for (const [sel, fn] of [['#prev', prev], ['#next', next]]) {
    const b = $(sel);
    b.addEventListener('pointerdown', e => { downAt = Date.now(); clearTimeout(holdT); holdT = setTimeout(hold, HOLD_MS); b.setPointerCapture?.(e.pointerId); });
    b.addEventListener('pointerup', () => { if (!release()) fn(); });
    b.addEventListener('pointercancel', () => release());
    b.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fn(); } });
    b.addEventListener('contextmenu', e => e.preventDefault());
  }
  document.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight') { e.preventDefault(); next(); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); prev(); }
    else if (e.key === 'Escape') location.href = hub.link('');
    else if (e.key === ' ' && e.target === document.body) { e.preventDefault(); paused = !paused; $('#recap').classList.toggle('is-paused', paused); }
  });
  $('#stage').addEventListener('click', e => {
    const b = e.target.closest('[data-act]');
    if (b) act(b.dataset.act);
  });
}

/* ------------------------------------------------- testni podatki (debug) */

async function seedDebug() {
  const { seedRecapFixture } = await import('./tests/recap-fixture.js');
  const year = +hub.today().slice(0, 4);
  seedRecapFixture(S, hub.userId, year, { profiles: true });
  await hub.refreshProfile?.();
}

/* -------------------------------------------------------------- zagon */

async function main() {
  await hub.init();
  $('#close').href = hub.link('');
  if (hub.offline && param('debug') === '1' && param('seed') !== '0') await seedDebug();
  const today = hub.today();
  const qy = +param('leto');
  const year = Number.isInteger(qy) && qy >= 2020 && qy <= 2100 ? qy : (recapYearFor(today) ?? +today.slice(0, 4));
  try { games = await hub.games(); } catch { games = []; }
  let group;
  [recap, group] = await Promise.all([hub.getYearRecap({ year }), hub.getGroupRecap({ year })]);
  if (!recap) {
    $('#stage').innerHTML = `<section class="recap-slide is-on"><div class="recap-slide__in">
      <h1 class="recap-title">Tvoje leto ${year}</h1><p class="recap-sub">Povzetka zdaj ni bilo mogoče naložiti. Poskusi znova kasneje.</p>
      <a class="mg-btn mg-btn--primary" href="${esc(hub.link(''))}">← Nazaj v hub</a></div></section>`;
    return;
  }
  slides = buildSlides(recap, group, games, { profile: hub.profile });
  bars();
  setupInput();
  show(0);
  setInterval(tick, 50);
  // za teste in posnetke zaslona: ?diapozitiv=N
  const n = +param('diapozitiv');
  if (Number.isInteger(n) && n > 0) show(n);
  window.__recap = { slides, show, recap, group };
}

main();
