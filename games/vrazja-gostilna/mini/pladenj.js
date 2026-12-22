/* VRAŽJA GOSTILNA — mini/pladenj.js: »S pladnja!« — potegni in spusti, da se vrček zapodi; pladenj se manjša, zadnji zmaga. */
import { COOL, DT, R, TIME, createTray, shove, stepTray, trayBots, trayDone, trayRands, trayScores } from '../engine/tray.js';
import { letter } from '../view/util.js';
import { headHTML } from './frame.js';

export default {
  id: 'pladenj',
  kind: 'skupna',
  title: 'S pladnja!',
  how: 'Povleci kamorkoli po zaslonu v smer, kamor naj se zapodi <b>tvoj vrček</b> (z belim obročem), in spusti. Daljši poteg je močnejši. Izrini druge, pladenj pa se manjša!',
  async run({ box, players, me: seat, seed, sound, signal, wait, loop, count, fast }) {
    box.innerHTML = `<div class="stage">${headHTML('S pladnja!')}<canvas aria-label="Pladenj"></canvas></div>`;
    const cv = box.querySelector('canvas'), g = cv.getContext('2d'), info = box.querySelector('[data-n]');
    const skills = players.map(p => p.skill), rands = trayRands(seed, players.length);
    const w = createTray(players.length, seed), me = w.mugs[seat] || null;           // me = null: samo gledam
    let W, H, S, drag = null, aim = null, acc = 0, last = 0, shake = 0;
    const sparks = [], keys = new Set();
    const size = () => { const d = Math.min(2, devicePixelRatio || 1), r = cv.getBoundingClientRect(); W = r.width; H = r.height; cv.width = W * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0); S = Math.min(W, H) * 0.45; };
    const vec = e => { const x = e.clientX - drag.x, y = e.clientY - drag.y, m = Math.max(1, Math.hypot(x, y) / Math.min(130, S * 0.9)); return { x: x / m / Math.min(130, S * 0.9), y: y / m / Math.min(130, S * 0.9) }; };
    const fire = v => { if (v && shove(w, seat, v.x, v.y)) sound.play('korak', 0.6, 0.7); };
    const kd = e => {
      const D = { ArrowUp: [0, -1], w: [0, -1], ArrowDown: [0, 1], s: [0, 1], ArrowLeft: [-1, 0], a: [-1, 0], ArrowRight: [1, 0], d: [1, 0] };
      if (D[e.key]) { e.preventDefault(); keys.add(e.key); } else if (e.key === ' ' && !e.repeat && !e.target.closest?.('button')) { e.preventDefault(); fire(aim); }
      if (keys.size) { const v = [...keys].reduce((a, k) => [a[0] + D[k][0], a[1] + D[k][1]], [0, 0]), l = Math.hypot(...v); if (l) aim = { x: v[0] / l * 0.9, y: v[1] / l * 0.9 }; }
    };
    const ku = e => keys.delete(e.key);
    size();
    addEventListener('resize', size, { signal });
    if (me) {
      cv.addEventListener('pointerdown', e => { if (drag) return; drag = { x: e.clientX, y: e.clientY, id: e.pointerId }; aim = null; try { cv.setPointerCapture(e.pointerId); } catch { /* že spuščen */ } }, { signal });
      cv.addEventListener('pointermove', e => { if (drag?.id === e.pointerId) aim = vec(e); }, { signal });
      cv.addEventListener('pointerup', e => { if (drag?.id !== e.pointerId) return; const v = vec(e); drag = null; aim = null; fire(v); }, { signal });
      cv.addEventListener('pointercancel', () => { drag = null; aim = null; }, { signal });
      addEventListener('keydown', kd, { signal }); addEventListener('keyup', ku, { signal });
    }
    const draw = () => {
      g.clearRect(0, 0, W, H);
      g.save();
      g.translate(W / 2 + (Math.random() - 0.5) * shake, H / 2 + (Math.random() - 0.5) * shake);
      const disc = (r, c, y = 0) => { g.beginPath(); g.arc(0, y, r, 0, 7); g.fillStyle = c; g.fill(); };
      disc(S * w.radius + 5, '#0008', 12); disc(S * w.radius + 5, '#7d8894'); disc(S * w.radius, '#c3ccd4'); disc(S * w.radius * 0.93, '#aab5bf');
      g.strokeStyle = '#ffffff55'; g.lineWidth = 2;
      for (const k of [0.3, 0.6]) { g.beginPath(); g.arc(0, 0, S * w.radius * k, 0, 7); g.stroke(); }
      for (const m of w.mugs) {
        if (!m.alive) { m.fall = (m.fall ?? 1) * 0.93; if (m.fall < 0.05) continue; m.x += m.vx * 0.016; m.y += m.vy * 0.016; }
        const k = m.alive ? 1 : m.fall, x = m.x * S, y = m.y * S, r = R * S * k;
        g.fillStyle = '#0005'; g.beginPath(); g.arc(x + 3, y + 5, r, 0, 7); g.fill();
        g.strokeStyle = players[m.id].color; g.lineWidth = r * 0.32; g.beginPath(); g.arc(x + r, y, r * 0.42, -1.6, 1.6); g.stroke();
        g.fillStyle = players[m.id].color; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
        g.fillStyle = '#fff8e6'; g.beginPath(); g.arc(x, y, r * 0.74, 0, 7); g.fill();
        g.fillStyle = '#2a160c'; g.font = `800 ${r}px system-ui`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(letter(players[m.id].name), x, y + 1);
        if (m === me && m.alive) { g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.arc(x, y, r + 5, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - m.cool / COOL)); g.stroke(); }
      }
      if (aim && me?.alive) {
        const l = Math.hypot(aim.x, aim.y), x = me.x * S, y = me.y * S, tx = x + aim.x * S, ty = y + aim.y * S;
        if (l > 0.05) { g.strokeStyle = g.fillStyle = me.cool > 0 ? '#5558' : `hsl(${50 - l * 50} 95% 45%)`; g.lineWidth = 7; g.beginPath(); g.moveTo(x, y); g.lineTo(tx, ty); g.stroke(); const a = Math.atan2(aim.y, aim.x); g.beginPath(); g.moveTo(tx + Math.cos(a) * 16, ty + Math.sin(a) * 16); g.lineTo(tx + Math.cos(a + 2.2) * 13, ty + Math.sin(a + 2.2) * 13); g.lineTo(tx + Math.cos(a - 2.2) * 13, ty + Math.sin(a - 2.2) * 13); g.fill(); }
      }
      for (const p of sparks) { g.globalAlpha = p.l; g.fillStyle = '#ffd77a'; g.beginPath(); g.arc(p.x * S, p.y * S, 4 * p.l + 1, 0, 7); g.fill(); }
      g.globalAlpha = 1;
      g.restore();
    };
    draw();
    await count();
    await loop(now => {
        const dt = Math.min(0.05, last ? (now - last) / 1000 : 0) * (fast ? 12 : me && !me.alive ? 1.7 : 1);   // po izpadu teče hitreje
        last = now;
        for (acc += dt; acc >= DT && !trayDone(w); acc -= DT) { trayBots(w, skills, rands, seat); stepTray(w); }
        for (const e of w.events.splice(0)) {
          if (e.type === 'hit') { const p = Math.min(1, e.power / 2); if (p > 0.08) sound.play('trk', 0.15 + p * 0.6, 0.85 + Math.random() * 0.3); shake = Math.max(shake, p * 12); for (let i = 0; i < p * 14; i++) sparks.push({ x: e.x, y: e.y, vx: Math.random() - 0.5, vy: Math.random() - 0.5, l: 1 }); }
          if (e.type === 'fall') { sound.play('les', 0.8, 0.8); if (e.id === seat) navigator.vibrate?.(120); }
        }
        shake *= 0.86;
        for (let i = sparks.length - 1; i >= 0; i--) { const p = sparks[i]; p.x += p.vx * 0.03; p.y += p.vy * 0.03; p.l -= 0.04; if (p.l <= 0) sparks.splice(i, 1); }
        info.textContent = !me || me.alive ? `${Math.max(0, Math.ceil(TIME - w.t))} s` : 'Padec!';
        draw();
        return trayDone(w);
    });
    await wait(700);
    return trayScores(w);
  },
};
