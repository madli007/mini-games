/* VRAŽJA GOSTILNA — mini/pladenj.js: »S pladnja!« — potegni in spusti, da se vrček zapodi; pladenj se manjša, zadnji zmaga. */
import { COOL, R, TIME } from '../engine/tray.js';
import * as storage from '../../../shared/storage.js';
import { TV_LIMIT } from '../net/roles.js';
import { letter } from '../view/util.js';
import { headHTML } from './frame.js';

const SHOW = 'vrazja-gostilna:pladenj-na-telefonu';
export default {
  id: 'pladenj',
  title: 'S pladnja!',
  how: 'Povleci kamorkoli po zaslonu v smer, kamor naj se zapodi <b>tvoj vrček</b> (z belim obročem), in spusti. Daljši poteg je močnejši. Izrini druge, pladenj pa se manjša!',
  pad: 'Pladenj glej na TV-ju, vleci po telefonu.',
  async run(ctx) {
    const { box, players, me: seat, sound, signal } = ctx;
    box.innerHTML = `<div class="stage">${headHTML('S pladnja!')}<canvas aria-label="Pladenj"></canvas><button class="btn tray" hidden></button></div>`;
    // krmilnik: samo ploščad za poteg; pladenj je tudi na telefonu, če slika na TV-ju preveč zamuja ali če igralec tako želi
    const late = ctx.delay() > TV_LIMIT, tray = box.querySelector('.tray');
    let own = storage.load(SHOW, false) === true;
    const pad = () => ctx.screen === 'krmilnik' && !late && !own;
    tray.addEventListener('click', () => { own = !own; storage.save(SHOW, own); }, { signal });
    const cv = box.querySelector('canvas'), g = cv.getContext('2d'), info = box.querySelector('[data-n]');
    let w = null, me = null, W, H, S, drag = null, aim = null, last = 0, shake = 0;      // w = svet, kot ga vidim zdaj; me = moj vrček ali null (samo gledam)
    const sparks = [], keys = new Set(), falls = {};
    const size = () => { const d = Math.min(2, devicePixelRatio || 1), r = cv.getBoundingClientRect(); W = r.width; H = r.height; cv.width = W * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0); S = Math.min(W, H) * 0.45; };
    const vec = e => { const x = e.clientX - drag.x, y = e.clientY - drag.y, m = Math.max(1, Math.hypot(x, y) / Math.min(130, S * 0.9)); return { x: x / m / Math.min(130, S * 0.9), y: y / m / Math.min(130, S * 0.9) }; };
    const fire = v => { if (v && ctx.push(v.x, v.y)) sound.own.play('korak', 0.6, 0.7); };
    const kd = e => {
      const D = { ArrowUp: [0, -1], w: [0, -1], ArrowDown: [0, 1], s: [0, 1], ArrowLeft: [-1, 0], a: [-1, 0], ArrowRight: [1, 0], d: [1, 0] };
      if (D[e.key]) { e.preventDefault(); keys.add(e.key); } else if (e.key === ' ' && !e.repeat && !e.target.closest?.('button')) { e.preventDefault(); fire(aim); }
      if (keys.size) { const v = [...keys].reduce((a, k) => [a[0] + D[k][0], a[1] + D[k][1]], [0, 0]), l = Math.hypot(...v); if (l) aim = { x: v[0] / l * 0.9, y: v[1] / l * 0.9 }; }
    };
    const ku = e => keys.delete(e.key);
    size();
    addEventListener('resize', size, { signal });
    if (seat >= 0) {
      cv.addEventListener('pointerdown', e => { if (drag) return; drag = { x: e.clientX, y: e.clientY, id: e.pointerId }; aim = null; try { cv.setPointerCapture(e.pointerId); } catch { /* že spuščen */ } }, { signal });
      cv.addEventListener('pointermove', e => { if (drag?.id === e.pointerId) aim = vec(e); }, { signal });
      cv.addEventListener('pointerup', e => { if (drag?.id !== e.pointerId) return; const v = vec(e); drag = null; aim = null; fire(v); }, { signal });
      cv.addEventListener('pointercancel', () => { drag = null; aim = null; }, { signal });
      addEventListener('keydown', kd, { signal }); addEventListener('keyup', ku, { signal });
    }
    const arrow = (x, y, on) => {
      const l = Math.hypot(aim.x, aim.y), tx = x + aim.x * S, ty = y + aim.y * S;
      if (l > 0.05) { g.strokeStyle = g.fillStyle = on ? `hsl(${50 - l * 50} 95% 45%)` : '#5558'; g.lineWidth = 7; g.beginPath(); g.moveTo(x, y); g.lineTo(tx, ty); g.stroke(); const a = Math.atan2(aim.y, aim.x); g.beginPath(); g.moveTo(tx + Math.cos(a) * 16, ty + Math.sin(a) * 16); g.lineTo(tx + Math.cos(a + 2.2) * 13, ty + Math.sin(a + 2.2) * 13); g.lineTo(tx + Math.cos(a - 2.2) * 13, ty + Math.sin(a - 2.2) * 13); g.fill(); }
    };
    /** Ploščad za poteg: moj vrček v sredini, obroč se polni do naslednjega sunka. */
    const drawPad = () => {
      const alive = me?.alive, ready = alive && me.cool <= 0 && w.t >= 0, r = S * 0.24, c = players[seat].color;
      g.clearRect(0, 0, W, H);
      g.save();
      g.translate(W / 2, H / 2);
      g.fillStyle = '#0004'; g.strokeStyle = ready ? '#fff9' : '#fff3'; g.lineWidth = 4; g.beginPath(); g.arc(0, 0, S, 0, 7); g.fill(); g.stroke();
      g.globalAlpha = alive ? 1 : 0.35;
      g.strokeStyle = '#fff3'; g.lineWidth = 12; g.beginPath(); g.arc(0, 0, r + 14, 0, 7); g.stroke();
      if (alive) { g.strokeStyle = ready ? '#8dff8a' : '#fff'; g.beginPath(); g.arc(0, 0, r + 14, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - me.cool / COOL)); g.stroke(); }
      g.fillStyle = c; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill();
      g.fillStyle = '#fff8e6'; g.beginPath(); g.arc(0, 0, r * 0.74, 0, 7); g.fill();
      g.fillStyle = '#2a160c'; g.font = `800 ${r}px system-ui`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(letter(players[seat].name), 0, 2);
      if (aim && alive) arrow(0, 0, ready);
      g.fillStyle = '#f8e9cd'; g.font = '700 18px system-ui'; g.fillText(!me ? 'Glej TV' : !alive ? 'Padec! Glej TV.' : aim ? '' : 'Povleci in spusti', 0, S * 0.72);
      g.restore();
    };
    const draw = dt => {
      g.clearRect(0, 0, W, H);
      g.save();
      g.translate(W / 2 + (Math.random() - 0.5) * shake, H / 2 + (Math.random() - 0.5) * shake);
      const disc = (r, c, y = 0) => { g.beginPath(); g.arc(0, y, r, 0, 7); g.fillStyle = c; g.fill(); };
      disc(S * w.radius + 5, '#0008', 12); disc(S * w.radius + 5, '#7d8894'); disc(S * w.radius, '#c3ccd4'); disc(S * w.radius * 0.93, '#aab5bf');
      g.strokeStyle = '#ffffff55'; g.lineWidth = 2;
      for (const k of [0.3, 0.6]) { g.beginPath(); g.arc(0, 0, S * w.radius * k, 0, 7); g.stroke(); }
      for (const m of w.mugs) {
        let f = null;
        if (!m.alive) { f = falls[m.id] ??= { k: first ? 0 : 1, x: m.x, y: m.y }; f.k *= Math.exp(-4.4 * dt); if (f.k < 0.05) continue; f.x += m.vx * dt; f.y += m.vy * dt; }
        const k = f ? f.k : 1, x = (f || m).x * S, y = (f || m).y * S, r = R * S * k;
        g.fillStyle = '#0005'; g.beginPath(); g.arc(x + 3, y + 5, r, 0, 7); g.fill();
        g.strokeStyle = players[m.id].color; g.lineWidth = r * 0.32; g.beginPath(); g.arc(x + r, y, r * 0.42, -1.6, 1.6); g.stroke();
        g.fillStyle = players[m.id].color; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
        g.fillStyle = '#fff8e6'; g.beginPath(); g.arc(x, y, r * 0.74, 0, 7); g.fill();
        g.fillStyle = '#2a160c'; g.font = `800 ${r}px system-ui`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(letter(players[m.id].name), x, y + 1);
        if (ctx.screen === 'tv' && m.alive) { g.font = `700 ${Math.max(24, S * 0.075)}px system-ui`; g.lineWidth = 5; g.strokeStyle = '#2a160c'; g.strokeText(players[m.id].name, x, y + r * 1.75); g.fillStyle = '#fff'; g.fillText(players[m.id].name, x, y + r * 1.75); }
        if (m === me && m.alive) { g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.arc(x, y, r + 5, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - m.cool / COOL)); g.stroke(); }
      }
      if (aim && me?.alive) arrow(me.x * S, me.y * S, me.cool <= 0);
      for (const p of sparks) { g.globalAlpha = p.l; g.fillStyle = '#ffd77a'; g.beginPath(); g.arc(p.x * S, p.y * S, 4 * p.l + 1, 0, 7); g.fill(); }
      g.globalAlpha = 1;
      g.restore();
    };
    let first = true;                                       // kdor pride pozno, že padlih ne vidi padati
    ctx.count().catch(() => {});
    await ctx.loop(now => {
        const dt = last ? Math.min(0.1, (now - last) / 1000) : 0;
        last = now;
        const next = ctx.view();
        if (!next) return false;
        w = next; me = ctx.playing ? w.mugs[seat] : null;
        for (const e of w.events) {
          if (e.type === 'hit') { const p = Math.min(1, e.power / 2); if (p > 0.08) (me?.alive && Math.hypot(e.x - me.x, e.y - me.y) < R * 1.8 ? sound.own : sound).play('trk', 0.15 + p * 0.6, 0.85 + Math.random() * 0.3); shake = Math.max(shake, p * 12); for (let i = 0; i < p * 14; i++) sparks.push({ x: e.x, y: e.y, vx: Math.random() - 0.5, vy: Math.random() - 0.5, l: 1 }); }
          if (e.type === 'fall') { (e.id === seat ? sound.own : sound).play('les', 0.8, 0.8); if (e.id === seat) navigator.vibrate?.(120); }
        }
        shake *= 0.86;
        for (let i = sparks.length - 1; i >= 0; i--) { const p = sparks[i]; p.x += p.vx * 0.03; p.y += p.vy * 0.03; p.l -= 0.04; if (p.l <= 0) sparks.splice(i, 1); }
        info.textContent = !me || me.alive ? `${Math.max(0, Math.ceil(TIME - Math.max(0, w.t)))} s` : 'Padec!';
        const hide = ctx.screen !== 'krmilnik' || late;
        if (tray.hidden !== hide) { tray.hidden = hide; size(); }
        if (!tray.hidden) { const t = own ? 'Skrij pladenj' : 'Pokaži pladenj tudi tukaj'; if (tray.textContent !== t) { tray.textContent = t; size(); } }
        if (pad()) drawPad(); else draw(dt);
        first = false;
        return false;                                      // konec razglasi sodnik
    });
  },
};
