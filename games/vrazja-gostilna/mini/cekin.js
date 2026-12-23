/* VRAŽJA GOSTILNA — mini/cekin.js: »Cekin na tarčo« — trikrat zadrsaj cekin proti sredini mize; štejejo vsi, ki na koncu ležijo na tarči. */
import { R, RINGS, THROW, WAVES, cekinScores, coinPoints } from '../engine/cekin.js';
import { letter } from '../view/util.js';
import { scoresHTML } from './frame.js';
import { pullStage } from './poteg.js';

export default {
  id: 'cekin',
  title: 'Cekin na tarčo',
  how: 'Povleci proti tarči in spusti: daljši poteg zadrsa <b>cekin</b> dlje. Vsi mečete hkrati, trikrat, za vsak met je 5 sekund. Na koncu štejejo vsi tvoji cekini na tarči: <b>5, 3 ali 1</b>. Tuje lahko izrineš, čez rob mize pa ni nič.',
  again: 'Nekdo je stresel mizo, še enkrat!',
  pad: 'Mizo glej na TV-ju, vleci po telefonu.',
  show: v => `${Math.floor(v)} t.`,
  async run(ctx) {
    const { players, me: seat, sound, box } = ctx;
    const T = pullStage(ctx, { title: 'Cekin na tarčo', label: 'Miza s tarčo', zoom: 0.47, key: 'vrazja-gostilna:cekin-na-telefonu', show: 'Pokaži mizo tudi tukaj', hide: 'Skrij mizo', top: scoresHTML(players, players.map(() => 0), seat) }), { g } = T;
    let w = null, me = null, last = 0, was = null, held = null, wave = -1;
    const falls = [], vals = players.map((_, j) => box.querySelector(`[data-v="${j}"]`));
    const disc = (r, c, x = 0, y = 0) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = c; g.fill(); };
    function coin(c, x, y, k = 1) {
      const { S } = T, r = R * S * k, p = players[c.id];
      disc(r, '#0006', x + 2, y + 3); disc(r, '#1b0e07', x, y); disc(r * 0.9, p.color, x, y); disc(r * 0.62, '#fff8e6', x, y);
      g.fillStyle = '#2a160c'; g.font = `800 ${r * 1.05}px system-ui`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(letter(p.name), x, y + 0.5);
      if (c.id === seat) { g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.arc(x, y, r + 2.5, 0, 7); g.stroke(); }
    }
    function draw(dt) {
      const { W, H, S } = T;
      g.clearRect(0, 0, W, H);
      g.save(); g.translate(W / 2, H / 2);
      disc(S * 1.05, '#0008', 0, 8); disc(S * 1.05, '#4a2612'); disc(S, '#a8703a');
      g.strokeStyle = '#8c5a2b'; g.lineWidth = 2;
      for (const k of [-0.6, -0.2, 0.2, 0.6]) { const h = Math.sqrt(1 - k * k) * S; g.beginPath(); g.moveTo(k * S, -h); g.lineTo(k * S, h); g.stroke(); }
      [...RINGS].reverse().forEach(([r], k) => { disc(r * S, ['#f4e3c0', '#d9503a', '#ffcf3f'][k]); g.strokeStyle = '#2a160c'; g.lineWidth = 1.5; g.stroke(); });
      g.font = `800 ${Math.max(11, S * 0.07)}px system-ui`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#2a160c';
      RINGS.forEach(([r, p], k) => g.fillText(p, 0, k ? (r + RINGS[k - 1][0]) / 2 * S : 0));
      for (const c of w.coins) if (c.k <= w.wave && (c.st === 1 || (c.st === 0 && c.k === w.wave)) && !(c === me && me.k !== w.wave)) coin(c, c.x * S, c.y * S);
      if (me && me.k !== w.wave && held) coin(held, held.x * S, held.y * S);          // napoved je že v novem valu, slika še v starem
      if (ctx.screen === 'tv' && w.open) for (const c of w.coins) if (c.k === w.wave && c.st === 0) { const px = Math.max(20, S * 0.062); g.font = `700 ${px}px system-ui`; g.textAlign = c.x < -0.3 ? 'right' : c.x > 0.3 ? 'left' : 'center'; g.lineWidth = 5; g.strokeStyle = '#1b0e07'; const x = c.x * S * 1.24, y = c.y * S * 1.13; g.strokeText(players[c.id].name, x, y); g.fillStyle = '#fff'; g.fillText(players[c.id].name, x, y); }
      for (let i = falls.length - 1; i >= 0; i--) { const f = falls[i]; f.l -= dt * 2.2; if (f.l <= 0) { falls.splice(i, 1); continue; } f.x += f.vx * dt; f.y += f.vy * dt; g.globalAlpha = f.l; coin(f, f.x * S, f.y * S, f.l); g.globalAlpha = 1; }
      if (T.aim && me?.cool === 0 && me.st === 0) T.arrow(me.x * S, me.y * S, true);
      g.restore();
    }
    ctx.count().catch(() => {});
    await ctx.loop(now => {
      const dt = last ? Math.min(0.1, (now - last) / 1000) : 0;
      last = now;
      const next = ctx.view();
      if (!next) return false;
      w = next; me = ctx.playing ? w.coins[w.wave * players.length + seat] : null;      // iz napovedi, zato je lahko že cekin naslednjega vala
      for (const e of w.events) if (e.type === 'trk') sound.play('trk', 0.2 + Math.min(1, e.power / 2) * 0.6, 1.2 + Math.random() * 0.3);
      if (was) w.coins.forEach((c, j) => { const o = was[j]; if (c.st === 2 && o.st === 1) { falls.push({ ...c, x: o.x, y: o.y, vx: o.vx || o.x, vy: o.vy || o.y, l: 1 }); const own = c.id === seat; (own ? sound.own : sound).play('les', 0.6, 1.3); if (own) navigator.vibrate?.(90); } });
      was = w.coins.map(({ st, x, y, vx, vy }) => ({ st, x, y, vx, vy }));
      if (me && me.k === w.wave && me.st === 1) held = { ...me };
      if (w.wave !== wave) { if (wave >= 0) sound.play('cin', 0.5, 1.2); wave = w.wave; }
      const pts = cekinScores(w).map(Math.floor);
      vals.forEach((el, j) => { if (el.textContent !== String(pts[j])) el.textContent = pts[j]; });
      const left = Math.max(0, Math.ceil(THROW - Math.max(0, w.t - w.at))), can = me?.cool === 0 && me.st === 0;
      T.info.textContent = `Met ${w.wave + 1} / ${WAVES}${w.open ? ` · ${left} s` : ''}`;
      T.sync();
      if (T.pad()) T.drawPad({ alive: !!me, ready: can && w.t >= 0, charge: can ? 1 : 0, goal: me ? Math.atan2(-me.y, -me.x) : null, text: !me ? 'Glej TV' : can ? (T.aim ? '' : 'Povleci proti 🎯') : me.st === 1 && coinPoints(me) ? `Na tarči: ${coinPoints(me)}` : 'Čakaj na naslednji met' });
      else draw(dt);
      return false;                                          // konec razglasi sodnik
    });
  },
};
