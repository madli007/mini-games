/* VRAŽJA GOSTILNA — mini/poteg.js: skupen oder iger na poteg (»S pladnja!«, »Mačka v kleti«, »Cekin na tarčo«, »Zamašek v gol«, »Kotaljenje sodov«): platno, vnos povleci in spusti (ali tipke), puščica in ploščad na telefonu ob TV-ju. */
import * as storage from '../../../shared/storage.js';
import { TV_LIMIT } from '../net/roles.js';
import { letter } from '../view/util.js';
import { headHTML } from './frame.js';

const D = { ArrowUp: [0, -1], w: [0, -1], ArrowDown: [0, 1], s: [0, 1], ArrowLeft: [-1, 0], a: [-1, 0], ArrowRight: [1, 0], d: [1, 0] };

/**
 * Postavi oder v ctx.box. zoom = delež manjše stranice za enoto sveta ali [delež širine, delež višine], key = ključ nastavitve »pokaži tudi na telefonu«, show in hide = napisa tega gumba.
 * Vrne { g, info, W, H, S (px na enoto), aim (trenutni poteg ali null), pad() (ali telefon kaže samo ploščad), sync() (vsako sličico: gumb in velikost), arrow(…), drawPad(…) }.
 * top = HTML pod naslovom (npr. točke).
 */
export function pullStage(ctx, { title, label, zoom = 0.45, key: SHOW, show, hide, top = '' }) {
  const { box, players, me: seat, sound, signal } = ctx;
  box.innerHTML = `<div class="stage">${headHTML(title)}${top}<canvas aria-label="${label}"></canvas><button class="btn tray" hidden></button></div>`;
  // krmilnik: samo ploščad za poteg; igra je tudi na telefonu, če slika na TV-ju preveč zamuja ali če igralec tako želi
  const late = ctx.delay() > TV_LIMIT, tray = box.querySelector('.tray'), cv = box.querySelector('canvas'), g = cv.getContext('2d'), keys = new Set();
  let own = storage.load(SHOW, false) === true, drag = null;
  const T = { g, info: box.querySelector('[data-n]'), W: 0, H: 0, S: 0, aim: null };
  tray.addEventListener('click', () => { own = !own; storage.save(SHOW, own); }, { signal });
  const size = () => { const d = Math.min(2, devicePixelRatio || 1), r = cv.getBoundingClientRect(); T.W = r.width; T.H = r.height; cv.width = T.W * d; cv.height = T.H * d; g.setTransform(d, 0, 0, d, 0, 0); T.S = Array.isArray(zoom) ? Math.min(T.W * zoom[0], T.H * zoom[1]) : Math.min(T.W, T.H) * zoom; };
  size();
  addEventListener('resize', size, { signal });
  const vec = e => { const full = Math.min(130, T.S * 0.9), x = e.clientX - drag.x, y = e.clientY - drag.y, m = Math.max(1, Math.hypot(x, y) / full); return { x: x / m / full, y: y / m / full }; };
  const fire = v => { if (v && ctx.push(v.x, v.y)) sound.own.play('korak', 0.6, 0.7); };
  if (seat >= 0) {
    cv.addEventListener('pointerdown', e => { if (drag) return; drag = { x: e.clientX, y: e.clientY, id: e.pointerId }; T.aim = null; try { cv.setPointerCapture(e.pointerId); } catch { /* že spuščen */ } }, { signal });
    cv.addEventListener('pointermove', e => { if (drag?.id === e.pointerId) T.aim = vec(e); }, { signal });
    cv.addEventListener('pointerup', e => { if (drag?.id !== e.pointerId) return; const v = vec(e); drag = null; T.aim = null; fire(v); }, { signal });
    cv.addEventListener('pointercancel', () => { drag = null; T.aim = null; }, { signal });
    addEventListener('keydown', e => {
      if (D[e.key]) { e.preventDefault(); keys.add(e.key); } else if (e.key === ' ' && !e.repeat && !e.target.closest?.('button')) { e.preventDefault(); fire(T.aim); }
      if (keys.size) { const v = [...keys].reduce((a, k) => [a[0] + D[k][0], a[1] + D[k][1]], [0, 0]), l = Math.hypot(...v); if (l) T.aim = { x: v[0] / l * 0.9, y: v[1] / l * 0.9 }; }
    }, { signal });
    addEventListener('keyup', e => keys.delete(e.key), { signal });
  }
  T.pad = () => ctx.screen === 'krmilnik' && !late && !own;
  T.sync = () => {
    const off = ctx.screen !== 'krmilnik' || late;
    if (tray.hidden !== off) { tray.hidden = off; size(); }
    if (!tray.hidden) { const t = own ? hide : show; if (tray.textContent !== t) { tray.textContent = t; size(); } }
  };
  T.arrow = (x, y, on) => {
    const { aim, S } = T, l = Math.hypot(aim.x, aim.y), tx = x + aim.x * S, ty = y + aim.y * S;
    if (l > 0.05) { g.strokeStyle = g.fillStyle = on ? `hsl(${50 - l * 50} 95% 45%)` : '#5558'; g.lineWidth = 7; g.beginPath(); g.moveTo(x, y); g.lineTo(tx, ty); g.stroke(); const a = Math.atan2(aim.y, aim.x); g.beginPath(); g.moveTo(tx + Math.cos(a) * 16, ty + Math.sin(a) * 16); g.lineTo(tx + Math.cos(a + 2.2) * 13, ty + Math.sin(a + 2.2) * 13); g.lineTo(tx + Math.cos(a - 2.2) * 13, ty + Math.sin(a - 2.2) * 13); g.fill(); }
  };
  /** Ploščad za poteg: moj lik v sredini, obroč se polni do naslednjega poteza (charge 0–1); text = napis pod njim, goal = smer cilja (kot). */
  T.drawPad = ({ alive, ready, charge, text, goal = null }) => {
    const { W, H, S, aim } = T, r = S * 0.24;
    g.clearRect(0, 0, W, H);
    g.save();
    g.translate(W / 2, H / 2);
    g.fillStyle = '#0004'; g.strokeStyle = ready ? '#fff9' : '#fff3'; g.lineWidth = 4; g.beginPath(); g.arc(0, 0, S, 0, 7); g.fill(); g.stroke();
    g.globalAlpha = alive ? 1 : 0.35;
    g.strokeStyle = '#fff3'; g.lineWidth = 12; g.beginPath(); g.arc(0, 0, r + 14, 0, 7); g.stroke();
    if (alive) { g.strokeStyle = ready ? '#8dff8a' : '#fff'; g.beginPath(); g.arc(0, 0, r + 14, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * charge); g.stroke(); }
    g.fillStyle = players[seat].color; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill();
    g.fillStyle = '#fff8e6'; g.beginPath(); g.arc(0, 0, r * 0.74, 0, 7); g.fill();
    g.fillStyle = '#2a160c'; g.font = `800 ${r}px system-ui`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(letter(players[seat].name), 0, 2);
    if (goal != null && alive) { g.font = `${S * 0.2}px system-ui`; g.fillText('🎯', Math.cos(goal) * S * 0.86, Math.sin(goal) * S * 0.86); }
    if (aim && alive) T.arrow(0, 0, ready);
    g.fillStyle = '#f8e9cd'; g.font = '700 18px system-ui'; g.fillText(text ?? (aim ? '' : 'Povleci in spusti'), 0, S * 0.72);
    g.restore();
  };
  return T;
}
