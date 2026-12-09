/* =====================================================================
   MOTORIST — editor.js: urejevalnik prog (platno, orodja, lastnosti, osnutki, deljenje, objava).
   ?draft=<ključ> odpre osnutek. Model je v editor/model.js, vožnja v editor/drive.js.
   ===================================================================== */
import { hub, ui } from '../../shared/hub.js';
import * as S from '../../shared/storage.js';
import { THEMES, linePoints, groundY, bounds, loadTracks } from './track.js';
import { LOOK } from './themes.js';
import * as M from './editor/model.js';
import * as D from './editor/drafts.js';
import { encodeTrack, parseTrack, MAX_LINK } from './editor/share.js';
import { View2D, hitObject } from './editor/view2d.js';
import * as R from './rules.js';
import * as GU from './genui.js';
import { DIFFS } from './generate.js';

const $ = s => document.querySelector(s), esc = ui.esc;
const TOOLS = [['select', '✋ Izberi', 'V'], ['point', '＋ Točka', 'P'], ['ground', '⛰️ Nov del', ''], ['island', '▭ Otok', ''], ['ice', '🧊 Led', ''], ['belt', '➡️ Trak', ''], ['plain', '🧽 Navadno', '']];
const MARKS = [['start', '🟢 Start'], ['cp', '🚩 Kontrolna t.'], ['finish', '🏁 Cilj']];
const ICON = { block: '🧱', ramp: '📐', crate: '📦', log: '🪵', seesaw: '⚖️', bridge: '🌉', barrel: '🛢️', lift: '🛗' };
let H, view, key, verified = null, published = null, tool = 'select', sel = null, part = 0, hover = null, pending = null;
let snap = S.load('motorist:editor:snap', true), errs = [], drive = null, beltSpeed = 3;
const T = () => H.cur;
const btn = (k, n, hot) => `<button type="button" data-tool="${k}" ${hot ? `title="Tipka ${hot}"` : ''}>${n}</button>`;

async function boot() {
  await hub.init({ gameId: 'motorist', scoreOrder: 'asc', requireProfile: false });
  if (/[?&]offline=1/.test(location.search)) $('#btnBack').href = 'index.html?offline=1';
  view = new View2D($('#cv2'));
  H = new M.History(M.newTrack());
  const d = D.getDraft(new URLSearchParams(location.search).get('draft') || D.currentKey());
  $('#tools').innerHTML = `<b>Teren</b>${TOOLS.map(t => btn(...t)).join('')}<b>Oznake</b>${MARKS.map(t => btn(...t)).join('')}<b>Objekti</b>${Object.keys(M.NAMES).map(k => btn('o:' + k, `${ICON[k]} ${M.NAMES[k]}`)).join('')}`;
  if (d) openDraft(d); else { key = D.newKey(); fit(); refresh(true); }
  setTool('select');
  bind();
  window.motoristEditor = { get H() { return H; }, get view() { return view; }, get drive() { return drive; } };   // za preverjanje v brskalniku
}
function setTool(t) {
  tool = t; pending = null;
  document.querySelectorAll('[data-tool]').forEach(b => b.setAttribute('aria-pressed', b.dataset.tool === t));
  renderProps(); draw();
}
function openDraft(d) {
  H = new M.History(M.clone(d.T)); key = d.key; verified = d.verified || null; published = d.published || null; sel = null; part = 0;
  fit(); refresh(true);
  D.setCurrent(key);
}
function fit() { view.fit(bounds(T())); draw(); }
function fresh(t) { openDraft({ key: D.newKey(), T: t }); save(); }

/* ------------------------------------------------------------ spremembe in shranjevanje */

function change(t) { if (H.push(t)) refresh(); else draw(); }
let saveTimer = 0;
function refresh(noSave = false) {
  const t = T();
  if (part >= t.terrain.length) part = 0;
  if (sel && ((sel.kind === 'pt' && !t.terrain[sel.k]?.points[sel.i]) || (sel.kind === 'obj' && !t.objects[sel.i]) || (sel.kind === 'cp' && !t.checkpoints[sel.i]))) sel = null;
  errs = M.check(t);
  const hash = M.trackHash(t);
  $('#edName').textContent = t.name || 'Brez imena';
  $('#status').innerHTML = errs.length ? `<span class="bad">⚠ ${esc(errs[0])}${errs.length > 1 ? ` (in še ${errs.length - 1})` : ''}</span>`
    : `<span class="good">✔ Proga je veljavna</span> · ${M.trackLen(t)} m · ${verified?.hash === hash ? `✔ prevožena v ${R.fmt(verified.time)}` : 'še ni prevožena do cilja'}${published ? (published.hash === hash ? ' · 🌍 objavljena' : ' · 🌍 objavljena je starejša različica') : ''}`;
  renderProps(); draw();
  if (!noSave) { $('#edSaved').textContent = '…'; clearTimeout(saveTimer); saveTimer = setTimeout(save, 500); }
}
function save() {
  clearTimeout(saveTimer); saveTimer = 0;
  if (D.saveDraft({ key, T: T(), verified, published })) { D.setCurrent(key); $('#edSaved').textContent = 'shranjeno'; } else {
    $('#edSaved').textContent = 'NI shranjeno';
    ui.toast(`Imaš že ${D.MAX_DRAFTS} osnutkov. Izbriši katerega, da se ta shrani.`, { icon: '⚠️' });
  }
}
const flush = () => { if (saveTimer) save(); };

/* ------------------------------------------------------------ lastnosti */

function renderProps() {
  const t = T(), el = $('#props'), focus = document.activeElement;
  const back = el.contains(focus) && focus.dataset.k;
  const n = (k, name, lo, hi, st, v) => `<label>${name}<input class="mg-input" type="number" data-k="p-${k}" data-p="${k}" min="${lo}" max="${hi}" step="${st}" value="${v}"></label>`;
  let h = '';
  if (sel?.kind === 'obj') {
    const o = t.objects[sel.i];
    h += `<h3>${ICON[o.type]} ${M.NAMES[o.type]}</h3>` + M.PROPS[o.type].map(([k, name, lo, hi, st]) => (lo === 'bool' ? `<label>${name}<input type="checkbox" data-p="${k}" ${M.propOf(o, k) ? 'checked' : ''}></label>` : n(k, name, lo, hi, st, M.propOf(o, k)))).join('')
      + n('x', 'x (m)', -20, M.MAX_LEN, 0.1, o.x) + n('y', 'y (m)', -M.MAX_Y, M.MAX_Y, 0.1, o.y)
      + '<button class="mg-btn mg-btn--small" data-act="ground" type="button">Postavi na tla</button><button class="mg-btn mg-btn--small" data-act="dup" type="button">Podvoji</button><button class="mg-btn mg-btn--small mg-btn--danger" data-act="del" type="button">Izbriši</button>';
  } else if (sel?.kind === 'pt') {
    const p = t.terrain[sel.k].points[sel.i];
    h += `<h3>Točka terena</h3>${n('x', 'x (m)', -20, M.MAX_LEN, 0.1, p[0])}${n('y', 'y (m)', -M.MAX_Y, M.MAX_Y, 0.1, p[1])}<button class="mg-btn mg-btn--small mg-btn--danger" data-act="del" type="button">Izbriši točko</button>`;
  } else if (sel) {
    const m = sel.kind === 'cp' ? t.checkpoints[sel.i] : t[sel.kind];
    h += `<h3>${{ start: 'Start', finish: 'Cilj', cp: 'Kontrolna točka ' + (sel.i + 1) }[sel.kind]}</h3>${n('x', 'x (m)', -20, M.MAX_LEN, 0.1, m.x)}${sel.kind === 'cp' ? '<button class="mg-btn mg-btn--small mg-btn--danger" data-act="del" type="button">Izbriši</button>' : ''}`;
  }
  const p = t.terrain[part];
  if (p) {
    h += `<h3>Del terena ${part + 1} / ${t.terrain.length}</h3><label>Gladka črta<input type="checkbox" data-q="curve" ${p.curve ? 'checked' : ''}></label><label>Lebdeč otok<input type="checkbox" data-q="island" ${p.thick ? 'checked' : ''}></label>
    ${p.thick ? `<label>Debelina<input class="mg-input" type="number" data-q="thick" min="0.2" max="20" step="0.1" value="${p.thick}"></label>` : ''}
    ${t.terrain.length > 1 ? '<button class="mg-btn mg-btn--small" data-act="delpart" type="button">Izbriši ta del</button>' : ''}`;
  }
  h += `<h3>Razcepi</h3><div class="mo-row"><button class="mg-btn mg-btn--small" data-act="fork2" type="button" title="Vstavi razcep z dvema potema na sredini pogleda" aria-label="Vstavi razcep z dvema potema">🔀 Razcep A/B</button><button class="mg-btn mg-btn--small" data-act="fork3" type="button" title="Vstavi razcep s tremi potmi na sredini pogleda" aria-label="Vstavi razcep s tremi potmi">🔀 A/B/C</button></div>`
    + (t.forks || []).map((f, k) => `<p class="mg-muted" style="margin:6px 0 2px">Razcep ${k + 1}: ${Math.round(f.x0)}–${Math.round(f.x1)} m</p>${f.routes.map((r, i) => `<label>Pot ${r.id}<input class="mg-input" data-k="fr-${k}-${i}" data-fr="${k}:${i}" maxlength="24" value="${esc(r.name || '')}" placeholder="ime poti"></label>`).join('')}<button class="mg-btn mg-btn--small" data-delfork="${k}" type="button">Odstrani opis razcepa</button>`).join('');
  if (tool === 'belt') h += `<label>Hitrost traku (m/s)<input class="mg-input" type="number" id="beltSpeed" min="-12" max="12" step="0.5" value="${beltSpeed}"></label>`;
  h += `<h3>Proga</h3><label>Ime<input class="mg-input" data-k="name" data-t="name" maxlength="40" value="${esc(t.name)}"></label>
    <label>Tema<select class="mg-input" data-t="theme">${THEMES.map(k => `<option value="${k}" ${k === t.theme ? 'selected' : ''}>${LOOK[k].icon} ${LOOK[k].name}</option>`).join('')}</select></label>
    <textarea class="mg-input" data-k="desc" data-t="desc" rows="2" maxlength="200" placeholder="Opis proge">${esc(t.desc || '')}</textarea>
    <label>Pripni na mrežo 0,5 m<input type="checkbox" id="snap" ${snap ? 'checked' : ''}></label>`;
  el.innerHTML = h;
  if (back) el.querySelector(`[data-k="${back}"]`)?.focus();
}

function onProp(e) {
  const i = e.target, t = T(), v = i.type === 'checkbox' ? i.checked : i.type === 'number' ? parseFloat(i.value) : i.value;
  if (i.id === 'snap') { snap = v; S.save('motorist:editor:snap', v); return; }
  if (i.type === 'number' && !Number.isFinite(v)) { renderProps(); return; }
  if (i.id === 'beltSpeed') { beltSpeed = v || 3; return; }
  if (i.dataset.fr) { const [f, r] = i.dataset.fr.split(':').map(Number); change(M.setRouteName(t, f, r, v)); return; }
  if (i.dataset.t) { change({ ...M.clone(t), [i.dataset.t]: i.dataset.t === 'name' ? v.trim().slice(0, 40) : v }); return; }
  if (i.dataset.q) { change(M.setPart(t, part, i.dataset.q === 'island' ? { thick: v ? 0.6 : 0 } : { [i.dataset.q]: v })); renderProps(); return; }
  const k = i.dataset.p;
  if (!k || !sel) return;
  if (sel.kind === 'obj') { const o = t.objects[sel.i]; change(k === 'x' ? M.moveObject(t, sel.i, v, o.y) : k === 'y' ? M.moveObject(t, sel.i, o.x, v) : M.setObject(t, sel.i, k, v)); } else if (sel.kind === 'pt') { const q = t.terrain[sel.k].points[sel.i]; change(M.movePoint(t, sel.k, sel.i, k === 'x' ? v : q[0], k === 'y' ? v : q[1])); } else change(M.setMarker(t, sel.kind, v, undefined, sel.i));
  renderProps();
}

/* ------------------------------------------------------------ platno */

const sn = v => (snap ? Math.round(v * 2) / 2 : M.r2(v));
function draw() { view?.draw({ T: T(), sel, part, hover, pending }); }

/** Kaj je pod točko (px). Najprej točke aktivnega dela, oznake, objekti, črte. */
function pick(px, py, touch) {
  const t = T(), [x, y] = view.world(px, py), tol = touch ? 22 : 10;
  const order = t.terrain.map((_, k) => k).sort((a, b) => (b === part) - (a === part));
  for (const k of order) for (let i = 0; i < t.terrain[k].points.length; i++) { const p = t.terrain[k].points[i]; if (Math.hypot(view.sx(p[0]) - px, view.sy(p[1]) - py) < tol) return { kind: 'pt', k, i }; }
  const near = m => { const fx = view.sx(m.x), fy = view.sy(m.y ?? groundY(t, m.x) ?? 0); return px > fx - 8 && px < fx + 24 && py > fy - 62 && py < fy - 8; };
  for (let i = 0; i < t.checkpoints.length; i++) if (near(t.checkpoints[i])) return { kind: 'cp', i };
  if (near(t.start)) return { kind: 'start' };
  if (near(t.finish)) return { kind: 'finish' };
  for (let i = (t.objects || []).length - 1; i >= 0; i--) if (hitObject(t.objects[i], x, y, tol / 2 / view.s)) return { kind: 'obj', i };
  const s = segAt(px, py, tol);
  return s ? { kind: 'seg', ...s } : null;
}
/** Najbližji odsek terena (indeks med krmilnimi točkami). */
function segAt(px, py, tol) {
  let best = null, bd = tol;
  T().terrain.forEach((p, k) => {
    const l = linePoints(p);
    for (let i = 0; i < l.length - 1; i++) {
      const ax = view.sx(l[i][0]), ay = view.sy(l[i][1]), bx = view.sx(l[i + 1][0]), by = view.sy(l[i + 1][1]), L = (bx - ax) ** 2 + (by - ay) ** 2 || 1;
      const u = Math.max(0, Math.min(1, ((px - ax) * (bx - ax) + (py - ay) * (by - ay)) / L)), d = Math.hypot(ax + (bx - ax) * u - px, ay + (by - ay) * u - py);
      if (d >= bd) continue;
      bd = d;
      const x = l[i][0] + (l[i + 1][0] - l[i][0]) * u;
      let j = i;
      if (p.curve) { j = 0; while (j < p.points.length - 2 && p.points[j + 1][0] <= x) j++; }
      best = { k, i: j, x, y: l[i][1] + (l[i + 1][1] - l[i][1]) * u };
    }
  });
  return best;
}

let drag = null, space = false, pinch = null;
const ptrs = new Map();
function bindCanvas() {
  const cv = $('#cv2');
  const pos = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  cv.addEventListener('contextmenu', e => e.preventDefault());
  cv.addEventListener('wheel', e => { e.preventDefault(); const [x, y] = pos(e); view.zoom(x, y, Math.exp(-e.deltaY * 0.0015)); draw(); }, { passive: false });
  cv.addEventListener('dblclick', e => { if (tool !== 'select') return; const [px, py] = pos(e), hit = pick(px, py); if (hit?.kind === 'seg') insertAt(hit); });
  cv.addEventListener('pointerdown', e => {
    document.activeElement?.blur?.();
    const [px, py] = pos(e);
    ptrs.set(e.pointerId, [px, py]);
    try { cv.setPointerCapture(e.pointerId); } catch { /* sintetični dogodek */ }
    if (ptrs.size === 2) {                                  // dva prsta: premik in povečava; začeta operacija se prekliče
      H.cancel(); drag = null; pending = null;
      const [a, b] = [...ptrs.values()];
      pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), c: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] };
      refresh(true); return;
    }
    if (ptrs.size > 2) return;
    if (e.button === 1 || space) { e.preventDefault(); drag = { kind: 'pan', px, py }; return; }
    const touch = e.pointerType === 'touch', hit = pick(px, py, touch);
    if (e.button === 2) { if (hit && hit.kind !== 'seg') { sel = hit; del(); } return; }
    down(px, py, hit, touch);
  });
  cv.addEventListener('pointermove', e => {
    const [px, py] = pos(e);
    if (ptrs.has(e.pointerId)) ptrs.set(e.pointerId, [px, py]);
    if (pinch && ptrs.size >= 2) {
      const [a, b] = [...ptrs.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), c = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      view.x -= (c[0] - pinch.c[0]) / view.s; view.y += (c[1] - pinch.c[1]) / view.s;
      view.zoom(c[0], c[1], d / (pinch.d || 1)); pinch = { d, c }; draw(); return;
    }
    hover = view.world(px, py);
    $('#coords').textContent = `x ${hover[0].toFixed(1)} m · y ${hover[1].toFixed(1)} m`;
    if (drag) move(px, py);
    draw();
  });
  const up = e => {
    ptrs.delete(e.pointerId);
    if (ptrs.size < 2) pinch = null;
    if (!drag) return;
    const d = drag, [px, py] = pos(e); drag = null;
    if (e.type === 'pointercancel') { H.cancel(); pending = null; refresh(true); return; }
    if (d.kind === 'surf') {
      const a = pending[0], b = view.world(px, py)[0]; pending = null;
      change(M.setSurface(T(), d.k, a, b, tool === 'plain' ? null : tool, beltSpeed));
    } else if (d.kind === 'tap') { if (Math.hypot(px - d.px, py - d.py) < 10) act(px, py, d.hit); } else if (H.base) refresh(!H.end());
  };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  cv.addEventListener('pointerleave', () => { hover = null; $('#coords').textContent = ''; draw(); });
}
function down(px, py, hit, touch) {
  const [x, y] = view.world(px, py), t = T();
  if (['ice', 'belt', 'plain'].includes(tool)) {
    const s = segAt(px, py, touch ? 60 : 40);
    if (!s) { ui.toast('Potegni po črti terena.', { icon: '🖌️' }); return; }
    part = s.k; pending = [sn(x), sn(x)]; drag = { kind: 'surf', k: s.k }; return;
  }
  if (hit && hit.kind !== 'seg' && (tool === 'select' || (tool === 'point' && hit.kind === 'pt'))) {
    sel = hit; if (hit.kind === 'pt') part = hit.k;
    const q = hit.kind === 'pt' ? t.terrain[hit.k].points[hit.i] : hit.kind === 'obj' ? [t.objects[hit.i].x, t.objects[hit.i].y] : [(hit.kind === 'cp' ? t.checkpoints[hit.i] : t[hit.kind]).x, y];
    drag = { kind: 'move', hit, dx: q[0] - x, dy: q[1] - y, px, py, on: false };
    renderProps(); draw(); return;
  }
  if (tool === 'select') {
    if (hit) part = hit.k;
    sel = null; drag = { kind: 'pan', px, py };
    renderProps(); draw(); return;
  }
  drag = { kind: 'tap', px, py, hit };
}
function move(px, py) {
  const [x, y] = view.world(px, py);
  if (drag.kind === 'pan') { view.x -= (px - drag.px) / view.s; view.y += (py - drag.py) / view.s; drag.px = px; drag.py = py; } else if (drag.kind === 'surf') pending[1] = x;
  else if (drag.kind === 'move') {
    if (!drag.on && Math.hypot(px - drag.px, py - drag.py) < 4) return;
    if (!drag.on) { drag.on = true; H.begin(); }
    const b = H.base, h = drag.hit, nx = sn(x + drag.dx), ny = sn(y + drag.dy);
    H.preview(h.kind === 'pt' ? M.movePoint(b, h.k, h.i, nx, ny) : h.kind === 'obj' ? M.moveObject(b, h.i, nx, snapObj(b, h.i, nx, y + drag.dy)) : M.setMarker(b, h.kind, nx, y, h.i));
  }
}
/** Objekt se ob premiku prime tal, če je blizu. */
function snapObj(t, i, x, y) {
  const o = t.objects[i], g = groundY(t, x, y + 1.5);
  if (g === null || !snap || ['lift', 'bridge'].includes(o.type)) return M.r2(y);
  const r = M.restY(o, g);
  return Math.abs(r - y) < 0.6 ? r : M.r2(y);
}
/** Klik z orodjem. */
function act(px, py, hit) {
  const [wx, wy] = view.world(px, py), x = sn(wx), y = sn(wy), t = T();
  if (tool === 'point') {
    if (hit?.kind === 'seg') { insertAt(hit); return; }
    change(M.addPoint(t, part, x, y));
    const i = T().terrain[part].points.findIndex(p => p[0] === x && p[1] === y);
    if (i >= 0) sel = { kind: 'pt', k: part, i };
  } else if (tool === 'ground' || tool === 'island') {
    change(M.addPart(t, x, y, tool === 'island')); part = T().terrain.length - 1; setTool('select');
  } else if (['start', 'cp', 'finish'].includes(tool)) {
    const n = M.setMarker(t, tool, x, wy);
    n.checkpoints.sort((a, b) => a.x - b.x);
    change(n);
  } else if (tool.startsWith('o:')) {
    const o = M.makeObject(tool.slice(2), x, y), g = groundY(t, x, wy + 1.5);
    if (g !== null && Math.abs(g - wy) < 3) o.y = M.restY(o, g);
    change(M.addObject(t, o)); sel = { kind: 'obj', i: T().objects.length - 1 };
  }
  renderProps(); draw();
}
/** Razcep iz predloge na sredini pogleda (na navaden teren). */
function addFork(n) {
  const x = sn(view.x), N = M.insertFork(T(), x, n);
  if (!N) { ui.toast('Na sredini pogleda ni navadnega terena. Premakni pogled na ravna tla.', { icon: '🔀' }); return; }
  sel = null; change(N);
  ui.toast(`Razcep s ${n} potmi je vstavljen pri ${x} m. Uredi poti in ga prevozi po vsaki.`, { icon: '🔀' });
}
function insertAt(s) { change(M.insertPoint(T(), s.k, s.i, sn(s.x), M.r2(s.y))); part = s.k; renderProps(); draw(); }
function del() {
  if (!sel) return;
  const s = sel, t = T(); sel = null;
  change(s.kind === 'pt' ? M.deletePoint(t, s.k, s.i) : s.kind === 'obj' ? M.deleteObject(t, s.i) : s.kind === 'cp' ? M.deleteCp(t, s.i) : t);
  renderProps();
}

/* ------------------------------------------------------------ dejanja */

const ACT = {
  undo: () => { if (H.undo()) refresh(); }, redo: () => { if (H.redo()) refresh(); },
  zin: () => { view.zoom(view.w / 2, view.h / 2, 1.3); draw(); }, zout: () => { view.zoom(view.w / 2, view.h / 2, 1 / 1.3); draw(); }, zfit: fit,
  del, test: () => test(false), files, share, publish, help,
  delpart: () => { const k = part; sel = null; part = 0; change(M.deletePart(T(), k)); },
  dup: () => { if (sel?.kind !== 'obj') return; const o = M.clone(T().objects[sel.i]); o.x = M.r2(o.x + 2); change(M.addObject(T(), o)); sel = { kind: 'obj', i: T().objects.length - 1 }; renderProps(); draw(); },
  fork2: () => addFork(2), fork3: () => addFork(3),
  ground: () => { if (sel?.kind !== 'obj') return; const o = T().objects[sel.i], g = groundY(T(), o.x, o.y + 2) ?? groundY(T(), o.x); if (g !== null) change(M.moveObject(T(), sel.i, o.x, M.restY(o, g))); },
};
function bind() {
  bindCanvas();
  $('#tools').onclick = e => { const b = e.target.closest('[data-tool]'); if (b) setTool(b.dataset.tool); };
  $('#props').addEventListener('change', onProp);
  $('#props').addEventListener('click', e => { const b = e.target.closest('[data-delfork]'); if (b) change(M.deleteFork(T(), +b.dataset.delfork)); });
  document.addEventListener('click', e => { const a = e.target.closest('[data-act]')?.dataset.act; if (a && ACT[a]) ACT[a](); });
  new ResizeObserver(() => { view.resize(); draw(); }).observe($('#cv2'));
  addEventListener('pagehide', flush);
  document.addEventListener('visibilitychange', () => document.hidden && flush());
  addEventListener('keyup', e => { if (e.code === 'Space') space = false; });
  addEventListener('keydown', e => {
    if (drive?.isOpen() || document.querySelector('.mg-modal-back') || /^(INPUT|SELECT|TEXTAREA)$/.test(e.target?.tagName)) return;
    const ctrl = e.ctrlKey || e.metaKey;
    if (ctrl && e.code === 'KeyZ') { e.preventDefault(); e.shiftKey ? ACT.redo() : ACT.undo(); } else if (ctrl && e.code === 'KeyY') { e.preventDefault(); ACT.redo(); } else if (ctrl) { /* bližnjice brskalnika */ } else if (e.code === 'Space' && e.target?.tagName !== 'BUTTON') { e.preventDefault(); space = true; } else if (e.code === 'Delete' || e.code === 'Backspace') { e.preventDefault(); del(); } else if (e.code === 'KeyT') { e.preventDefault(); test(e.shiftKey); } else if (e.code === 'KeyV') setTool('select');
    else if (e.code === 'KeyP') setTool('point');
    else if (e.code === 'KeyG') { snap = !snap; S.save('motorist:editor:snap', snap); renderProps(); } else if (e.code === 'Home') fit();
    else if (e.code === 'Escape') { H.cancel(); drag = null; sel = null; setTool('select'); refresh(true); }
  });
}

/** Veljavna, urejena proga ali null (s sporočilom). */
function ready() {
  const t = M.normalize(T()), e = M.check(t);
  if (e.length) { ui.toast('Najprej popravi: ' + e[0], { icon: '⚠️' }); return null; }
  change(t);
  return t;
}

async function test(fromMouse) {
  const from = fromMouse && hover ? x => x.checkpoints.findLastIndex(c => c.x <= hover[0] + 1) : () => -1;
  const t = ready();
  if (!t) return;
  flush();
  const hash = M.trackHash(t), k = key;
  try {
    drive ||= await import('./editor/drive.js');
    await drive.open(t, {
      from: from(t),
      onFinish: ({ ms, data, full }) => {
        if (!full) return 'Vožnja s kontrolne točke ne šteje za objavo.';
        if (k === key && (verified?.hash !== hash || ms < verified.time)) { verified = { hash, time: ms }; S.save('motorist:editor:ghost', { hash, data }); refresh(true); save(); }
        return 'Progo lahko objaviš.';
      },
      onClose: () => { view.resize(); refresh(true); },
    });
  } catch (e) { console.error(e); ui.toast('Vožnje ni bilo mogoče odpreti. Preveri povezavo in WebGL.', { icon: '⚠️' }); }
}

async function files() {
  flush();
  const list = D.listDrafts();
  await ui.modal({
    title: 'Moje proge', wide: true,
    html: `<div class="med-list">${list.map(d => `<div><button type="button" class="mg-btn" data-open="${d.key}">${d.key === key ? '▶ ' : ''}${esc(d.T.name || 'Brez imena')} ${D.isVerified(d) ? '✔' : ''}${d.published ? ' 🌍' : ''}</button><button type="button" class="mg-btn mg-btn--small" data-rm="${d.key}" aria-label="Izbriši osnutek">🗑️</button></div>`).join('') || '<p class="mg-muted">Še ni osnutkov.</p>'}</div>
      <div class="mo-row" style="margin-top:12px"><button type="button" class="mg-btn mg-btn--green" data-f="new">＋ Nova proga</button><button type="button" class="mg-btn" data-f="export">⬇ Izvozi JSON</button><button type="button" class="mg-btn" data-f="import">⬆ Uvozi JSON</button><button type="button" class="mg-btn" data-f="official">Začni iz uradne</button><button type="button" class="mg-btn" data-f="random">🎲 Naključna proga</button></div><input type="file" accept=".json,application/json" hidden>`,
    actions: [{ label: 'Zapri', value: null }],
    onOpen: (box, close) => {
      const inp = box.querySelector('input[type=file]');
      inp.onchange = async () => {
        const f = inp.files[0];
        if (!f) return;
        try { if (f.size > 400000) throw new Error('Datoteka je prevelika.'); fresh(parseTrack(await f.text())); close(null); ui.toast('Proga je uvožena.', { icon: '✅' }); } catch (e) { ui.toast(e.message, { icon: '⚠️' }); }
      };
      box.addEventListener('click', async e => {
        const o = e.target.closest('[data-open]')?.dataset.open, r = e.target.closest('[data-rm]')?.dataset.rm, f = e.target.closest('[data-f]')?.dataset.f;
        if (o) { openDraft(D.getDraft(o)); close(null); }
        if (r && await ui.confirm('Izbrišem osnutek? Tega ni mogoče razveljaviti.', { danger: true, yes: 'Izbriši' })) {
          D.removeDraft(r); close(null);
          if (r === key) { const d = D.listDrafts()[0]; if (d) openDraft(d); else fresh(M.newTrack()); }
          files();
        }
        if (f === 'new') { fresh(M.newTrack()); close(null); }
        if (f === 'export') exportJson();
        if (f === 'import') inp.click();
        if (f === 'official') { close(null); official(); }
        if (f === 'random') { close(null); randomTrack(); }
      });
    },
  });
}
function exportJson() {
  const a = document.createElement('a'), u = URL.createObjectURL(new Blob([JSON.stringify(T(), null, 1)], { type: 'application/json' }));
  a.href = u; a.download = (T().name || 'proga').replace(/[^\p{L}\p{N}-]+/gu, '-') + '.json'; a.click();
  setTimeout(() => URL.revokeObjectURL(u), 5000);
}
/** 🎲 Naključna proga: nastavitve → generator z botom → nov osnutek (obstoječih ne prepiše). */
async function randomTrack() {
  let get = null;
  const v = await ui.modal({
    title: '🎲 Naključna proga', wide: true, html: GU.formHtml(GU.loadOpts()),
    actions: [{ label: 'Prekliči', value: null }, { label: '🎲 Ustvari', value: 'go', kind: 'primary' }],
    onOpen: box => { get = GU.bindForm(box.querySelector('.mo-gen'), GU.loadOpts()); },
  });
  if (v !== 'go' || !get) return;
  const r = await GU.generateWithUi(get());
  if (!r) return;
  fresh({ id: 'moja', ...shape(r.T) });
  ui.toast(`${r.T.name} (${DIFFS[r.opts.diff]}) je nov osnutek. Pred objavo jo prevozi sam.`, { icon: '🎲' });
}
/** Samo polja, ki opisujejo progo (brez medalj in posnetka). */
const shape = ({ name, theme, desc, terrain, objects, start, checkpoints, finish, forks }) => M.clone({ name, theme, desc, terrain, objects, start, checkpoints, finish, ...(forks?.length ? { forks: forks.map(f => ({ ...f, routes: f.routes.map(({ dev, ...r }) => r) })) } : {}) });
async function official() {
  let L;
  try { L = await loadTracks(new URL('./tracks/', import.meta.url)); } catch { ui.toast('Prog ni bilo mogoče naložiti.', { icon: '⚠️' }); return; }
  ui.modal({
    title: 'Kopija uradne proge', actions: [{ label: 'Prekliči', value: null }],
    html: `<div class="med-list">${L.tracks.map((t, i) => `<div><button type="button" class="mg-btn" data-i="${i}">${LOOK[t.theme].icon} ${esc(t.name)}</button></div>`).join('')}</div>`,
    onOpen: (box, close) => box.addEventListener('click', e => {
      const b = e.target.closest('[data-i]');
      if (!b) return;
      const t = L.tracks[+b.dataset.i];
      fresh({ id: 'moja', ...shape(t), name: (t.name + ' (kopija)').slice(0, 40) }); close(null);
    }),
  });
}

async function share() {
  const t = ready();
  if (!t) return;
  const u = new URL('index.html', location.href);
  if (/[?&]offline=1/.test(location.search)) u.searchParams.set('offline', '1');
  u.searchParams.set('custom', await encodeTrack(t));
  const link = u.href;
  if (link.length > MAX_LINK) { ui.toast('Proga je prevelika za povezavo. Uporabi izvoz JSON ali objavo.', { icon: '⚠️' }); return; }
  const v = await ui.modal({ title: 'Povezava do proge', html: `<p>Kdor odpre povezavo, lahko progo takoj prevozi.</p><input class="mg-input" style="width:100%" readonly value="${esc(link)}">`, actions: [{ label: 'Zapri', value: null }, { label: 'Kopiraj', value: 'copy', kind: 'primary' }] });
  if (v !== 'copy') return;
  try { await navigator.clipboard.writeText(link); ui.toast('Povezava je kopirana.', { icon: '🔗' }); } catch { ui.toast('Kopiranje ni uspelo. Označi in kopiraj ročno.', { icon: '⚠️' }); }
}

async function publish() {
  const t = ready();
  if (!t) return;
  const hash = M.trackHash(t);
  if (verified?.hash !== hash) { ui.toast('Pred objavo moraš progo prevoziti od starta do cilja (▶ Preizkusi).', { icon: '🏁' }); return; }
  if (!hub.profile) { await ui.profileModal(); if (!hub.profile) return; }
  const other = published && published.hash !== hash;
  if (!await ui.confirm(`Objavim »${t.name}«? Vidijo jo vsi igralci. Tvoj čas ${R.fmt(verified.time)} določi medalje.${other ? ' Nova različica nadomesti staro objavo in njeno lestvico.' : ''}`, { yes: 'Objavi' })) return;
  try {
    const r = await hub.publishLevel({ name: t.name, hash, data: shape(t), devMs: verified.time, replace: other ? published.id : null });
    published = { id: r.id, hash };
    refresh(true); save();
    const g = S.load('motorist:editor:ghost', null);
    if (g?.hash === hash) hub.saveGhost({ level: 'custom:' + r.id, timeMs: verified.time, data: g.data });
    hub.unlock('urednik');
    ui.toast('Proga je objavljena!', { icon: '🌍' });
  } catch (e) { console.warn(e); ui.toast(e.message || 'Objava ni uspela.', { icon: '⚠️' }); }
}

function help() {
  ui.modal({ title: 'Urejevalnik prog', wide: true, html: `<div class="mg-stack" style="text-align:left">
    <p><b>Teren:</b> vleci točke. Z orodjem »Točka« dodaš novo. Dvojni klik na črto vstavi točko. Desni klik ali Delete briše. Rdeč odsek je strmejši od 40°.</p>
    <p><b>Površine:</b> izberi led ali trak in potegni po terenu.</p>
    <p><b>Objekti:</b> izberi v seznamu in klikni na platno. Lastnosti spremeniš v stranski plošči.</p>
    <p><b>Razcepi:</b> »🔀 Razcep« v stranski plošči vstavi razcep z 2 ali 3 potmi na sredino pogleda (vse za njim se zamakne). Zgornje poti so lebdeči otoki; med nivoji mora ostati vsaj 2,4 m prostora. Črtkane črte kažejo, kako igra zazna posamezno pot. Kontrolne točke ne smejo biti sredi razcepa.</p>
    <p><b>Pogled:</b> kolešček poveča, srednji gumb ali preslednica + vlek premakne. Na telefonu uporabi dva prsta.</p>
    <p><b>Tipke:</b> T preizkus · Shift+T preizkus s kontrolne točke levo od miške · Ctrl+Z / Ctrl+Y razveljavi / uveljavi · V izberi · P točka · G mreža · Home cela proga.</p>
    <p><b>Objava:</b> proga mora biti veljavna in prevožena od starta do cilja. Tvoj čas določi medalje.</p></div>` });
}

boot();
