/* VRAŽJA GOSTILNA — mini/misi.js: »Mačka v kleti« — ena mačka lovi, miši kradejo sir in ga nosijo v luknji. Premikanje je poteg in spust kot na pladnju. */
import { CAT, COOLS, HOLE, RAD, TIME } from '../engine/misi.js';
import { letter } from '../view/util.js';
import { pullStage } from './poteg.js';

const TEAMS = [{ name: 'Miši', icon: '🐭', color: '#c9b8a4', win: 'Miši zmagajo!', role: 'Ti si <b>miš</b>: poberi sir in ga odnesi v luknjo. S sirom si počasnejša!' }, { name: 'Mačka', icon: '🐱', color: '#ff7a45', win: 'Mačka zmaga!', role: 'Ti si <b>mačka</b>: polovi vse miši, preden odnesejo sir!' }];
export default {
  id: 'misi',
  title: 'Mačka v kleti',
  how: 'Povleci v smer skoka in spusti. <b>Mačka</b> (trenutno vodilni) lovi, <b>miši</b> nosijo sir v luknji v kotih. Miši zmagajo, če odnesejo dovolj sira ali če katera preživi 35 sekund. Sodi so ovire.',
  again: 'V kleti je zmanjkalo luči, še enkrat!',
  pad: 'Klet glej na TV-ju, vleci po telefonu.',
  teams: TEAMS,
  show: v => (v ? 'zmaga' : 'poraz'),
  async run(ctx) {
    const { players, me: seat, sound, sides } = ctx, cat = seat >= 0 && sides[seat] === CAT;
    const T = pullStage(ctx, { title: 'Mačka v kleti', label: 'Klet z mačko in mišmi', zoom: 0.485, key: 'vrazja-gostilna:klet-na-telefonu', show: 'Pokaži klet tudi tukaj', hide: 'Skrij klet' }), { g } = T;
    let w = null, me = null, last = 0;
    const pops = [], face = {};
    const circle = (x, y, r, fill) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = fill; g.fill(); };
    const text = (t, x, y, px, fill = '#2a160c') => { g.font = `800 ${px}px system-ui`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = fill; g.fillText(t, x, y); };
    const cheese = (x, y, r) => { g.fillStyle = '#ffcf3f'; g.strokeStyle = '#7a4a10'; g.lineWidth = Math.max(1.5, r * 0.14); g.beginPath(); g.moveTo(x - r, y + r * 0.6); g.lineTo(x + r, y + r * 0.6); g.lineTo(x + r, y - r * 0.1); g.lineTo(x - r * 0.5, y - r * 0.8); g.closePath(); g.fill(); g.stroke(); circle(x - r * 0.1, y + r * 0.1, r * 0.17, '#c98a1a'); circle(x + r * 0.5, y + r * 0.3, r * 0.13, '#c98a1a'); };
    /** Miš: okrogla z ušesi in repom; mačka: večja, koničasta ušesa in brki. Črka in barva sta igralčevi. */
    function figure(b) {
      const { S } = T, x = b.x * S, y = b.y * S, r = RAD[b.side] * S, c = players[b.id].color, v = Math.hypot(b.vx, b.vy);
      if (v > 0.08) face[b.id] = Math.atan2(b.vy, b.vx);
      const a = face[b.id] ?? -Math.PI / 2;
      circle(x + 2, y + 4, r, '#0006');
      g.save(); g.translate(x, y); g.rotate(a + Math.PI / 2);
      g.strokeStyle = '#1b0e07'; g.lineWidth = Math.max(1.5, r * 0.12);
      if (b.side === CAT) {
        g.fillStyle = '#ff7a45';
        for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * r * 0.95, -r * 0.3); g.lineTo(s * r * 0.8, -r * 1.5); g.lineTo(s * r * 0.15, -r * 0.9); g.closePath(); g.fill(); g.stroke(); }
        g.lineWidth = r * 0.28; g.strokeStyle = '#ff7a45'; g.beginPath(); g.moveTo(0, r * 0.9); g.quadraticCurveTo(r * 0.9, r * 1.4, r * 0.4, r * 2); g.stroke();
      } else {
        g.fillStyle = '#c9b8a4';
        for (const s of [-1, 1]) { g.beginPath(); g.arc(s * r * 0.72, -r * 0.7, r * 0.48, 0, 7); g.fill(); g.stroke(); }
        g.lineWidth = r * 0.16; g.strokeStyle = '#e8a9a0'; g.beginPath(); g.moveTo(0, r * 0.9); g.quadraticCurveTo(-r * 0.7, r * 1.5, r * 0.2, r * 2); g.stroke();
      }
      g.restore();
      circle(x, y, r, b.side === CAT ? '#ff7a45' : '#c9b8a4');
      circle(x, y, r * 0.82, c); circle(x, y, r * 0.6, '#fff8e6');
      text(letter(players[b.id].name), x, y + 1, r * 0.95);
      if (b.side === CAT) { g.strokeStyle = '#fff8e6'; g.lineWidth = 1.5; for (const s of [-1, 1]) for (const k of [-0.15, 0.15]) { g.beginPath(); g.moveTo(x + s * r * 0.95, y + k * r); g.lineTo(x + s * r * 1.55, y + k * r * 2.6); g.stroke(); } }
      if (b.has >= 0) cheese(x, y - r * 1.55, r * 0.75);
      if (ctx.screen === 'tv' || (b.side === CAT && !cat)) { const px = ctx.screen === 'tv' ? Math.max(22, S * 0.062) : 13, n = ctx.screen === 'tv' ? players[b.id].name : 'MAČKA'; g.lineWidth = 4; g.strokeStyle = '#1b0e07'; g.font = `800 ${px}px system-ui`; g.strokeText(n, x, y + r + px * 0.75); text(n, x, y + r + px * 0.75, px, b.side === CAT ? '#ffb38f' : '#fff'); }
      if (b === me) { g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.arc(x, y, r + 6, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(0, 1 - b.cool / COOLS[b.side])); g.stroke(); }
    }
    function draw() {
      const { W, H, S } = T;
      g.clearRect(0, 0, W, H);
      g.save(); g.translate(W / 2, H / 2);
      g.fillStyle = '#4b4350'; g.fillRect(-S, -S, S * 2, S * 2);
      g.strokeStyle = '#3c3542'; g.lineWidth = 2;
      for (let k = -4; k <= 4; k++) { g.beginPath(); g.moveTo(-S, k * S / 4.5); g.lineTo(S, k * S / 4.5); g.moveTo(k * S / 4.5, -S); g.lineTo(k * S / 4.5, S); g.stroke(); }
      g.save(); g.beginPath(); g.rect(-S, -S, S * 2, S * 2); g.clip();
      for (const [x, y] of w.holes) { circle(x * S, y * S, HOLE * S, '#c9b8a4'); circle(x * S, y * S, HOLE * S * 0.82, '#120a0c'); text('🧀', x * S, y * S, HOLE * S * 0.7); }
      g.restore();
      g.strokeStyle = '#8a5a30'; g.lineWidth = 6; g.strokeRect(-S, -S, S * 2, S * 2);
      w.cheese.forEach((c, k) => { if (w.left[k]) cheese(c.x * S, c.y * S, S * 0.05); });
      for (const b of w.barrels) { const x = b.x * S, y = b.y * S, r = b.r * S; circle(x + 3, y + 5, r, '#0006'); circle(x, y, r, '#2a160c'); circle(x, y, r * 0.92, '#8c5a2b'); circle(x, y, r * 0.72, '#a8703a'); g.strokeStyle = '#6d411c'; g.lineWidth = 2; for (const k of [-0.35, 0, 0.35]) { const h = Math.sqrt(1 - k * k) * r * 0.7; g.beginPath(); g.moveTo(x + k * r, y - h); g.lineTo(x + k * r, y + h); g.stroke(); } }
      for (const b of w.figs) if (b.alive && b.side !== CAT) figure(b);
      if (w.figs[w.cat].alive) figure(w.figs[w.cat]);
      if (T.aim && me?.alive) T.arrow(me.x * S, me.y * S, me.cool <= 0);
      for (const p of pops) { g.globalAlpha = Math.min(1, p.l * 2); text(p.t, p.x * S, (p.y - (1 - p.l) * 0.12) * S, Math.max(16, S * 0.075), p.c); }
      g.globalAlpha = 1;
      g.restore();
    }
    ctx.count().catch(() => {});
    await ctx.loop(now => {
      const dt = last ? Math.min(0.1, (now - last) / 1000) : 0;
      last = now;
      const next = ctx.view();
      if (!next) return false;
      w = next; me = ctx.playing ? w.figs[seat] : null;
      for (const e of w.events) {
        const own = e.id === seat, s = own ? sound.own : sound;
        if (e.type === 'ujet') { s.play('trk', 0.8, 0.7); s.tone(620, 0.3, { type: 'sawtooth', gain: 0.05, to: 340 }); s.tone(900, 0.25, { to: 300, gain: 0.12 }); pops.push({ x: e.x, y: e.y, l: 1, t: 'Hop!', c: '#ff9a7a' }); if (own) navigator.vibrate?.(140); }
        if (e.type === 'sir') { s.play('korak', 0.5, 1.4); s.tone(1500, 0.07, { to: 1900, gain: 0.05 }); }
        if (e.type === 'odnesen') { s.play('cekini', 0.6, 1.2); pops.push({ x: e.x * 0.9, y: e.y * 0.9, l: 1, t: '+1', c: '#ffe27a' }); if (own) navigator.vibrate?.(40); }
      }
      for (let i = pops.length - 1; i >= 0; i--) { pops[i].l -= dt * 1.2; if (pops[i].l <= 0) pops.splice(i, 1); }
      const left = w.figs.filter(b => b.alive && b.side !== CAT).length;
      T.info.textContent = `🧀 ${w.stolen}/${w.need} · 🐭 ${left} · ${Math.max(0, Math.ceil(TIME - Math.max(0, w.t)))} s`;
      T.sync();
      if (T.pad()) T.drawPad({ alive: me?.alive, ready: me?.alive && me.cool <= 0 && w.t >= 0, charge: me ? Math.max(0, 1 - me.cool / COOLS[me.side]) : 0, text: !me ? 'Glej TV' : !me.alive ? (cat ? 'Glej TV' : 'Ujeta! Navijaj za druge.') : T.aim ? '' : cat ? '🐱 Ti si mačka: lovi!' : me.has >= 0 ? '🧀 Nesi v luknjo!' : '🐭 Ti si miš: po sir!' });
      else draw();
      return false;                                        // konec razglasi sodnik
    });
  },
};
