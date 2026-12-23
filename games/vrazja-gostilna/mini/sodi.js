/* VRAŽJA GOSTILNA — mini/sodi.js: »Kotaljenje sodov« — vodilni z vrha hodnika kotali sode, drugi se umikajo; vse na poteg in spust. */
import { AFTER, REST, ROLLER, RUN, TIME, W as WIDE, aimOf, endOf, rolled } from '../engine/sodi.js';
import { letter } from '../view/util.js';
import { pullStage } from './poteg.js';

const TEAMS = [{ name: 'Gostje', icon: '🏃', color: '#8be36b', win: 'Gostje preživijo!', role: 'Ti si <b>gost</b>: umikaj se sodom do konca!' }, { name: 'Sodar', icon: '🛢️', color: '#ff7a45', win: 'Sodar podre vse!', role: 'Ti si <b>sodar</b>: povleci navzdol, daljši poteg je hitrejši sod. Podri vse!' }];
export default {
  id: 'sodi',
  title: 'Kotaljenje sodov',
  how: `<b>Sodar</b> (trenutno vodilni) z vrha hodnika kotali sode, ki se odbijajo od sten. <b>Gostje</b> se umikajo: povleci v smer skoka in spusti. Koga sod zadene, izpade. Sodar mora podreti vse v ${TIME} sekundah, po prvem zadetku pa ima le še ${AFTER} sekund.`,
  again: 'Sodi so se zagozdili, še enkrat!',
  pad: 'Hodnik glej na TV-ju, vleci po telefonu.',
  teams: TEAMS,
  show: v => (v ? 'zmaga' : 'poraz'),
  async run(ctx) {
    const { players, me: seat, sound, sides } = ctx, boss = seat >= 0 && sides[seat] === ROLLER;
    const T = pullStage(ctx, { title: 'Kotaljenje sodov', label: 'Hodnik s sodi', zoom: [0.58, 0.475], key: 'vrazja-gostilna:hodnik-na-telefonu', show: 'Pokaži hodnik tudi tukaj', hide: 'Skrij hodnik' }), { g } = T;
    let w = null, me = null, last = 0;
    const pops = [];
    const circle = (x, y, r, fill) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = fill; g.fill(); };
    const text = (t, x, y, px, fill, line = null) => { g.font = `800 ${px}px system-ui`; g.textAlign = 'center'; g.textBaseline = 'middle'; if (line) { g.lineWidth = px * 0.2; g.strokeStyle = line; g.strokeText(t, x, y); } g.fillStyle = fill; g.fillText(t, x, y); };
    function barrel(s, lead) {
      const { S } = T, q = rolled(s, lead, w.lv.r), x = q.x * S, y = q.y * S, r = w.lv.r * S;
      if (q.y > 1 + w.lv.r) return;
      circle(x + 4, y + 6, r, '#0006'); circle(x, y, r, '#2a160c'); circle(x, y, r * 0.93, '#a8652f');
      g.save(); g.translate(x, y); g.rotate(q.y * 7);
      g.strokeStyle = '#5b3216'; g.lineWidth = r * 0.09;
      for (const k of [-0.45, 0, 0.45]) { const h = Math.sqrt(1 - k * k) * r * 0.85; g.beginPath(); g.moveTo(k * r, -h); g.lineTo(k * r, h); g.stroke(); }
      g.strokeStyle = '#c9ccd1'; g.lineWidth = r * 0.13; g.beginPath(); g.arc(0, 0, r * 0.72, 0, 7); g.stroke();
      g.restore();
    }
    function figure(b) {
      const { S } = T, tv = ctx.screen === 'tv', x = b.x * S, y = b.y * S, r = (b.side === ROLLER ? 0.1 : RUN) * S, p = players[b.id];
      circle(x + 2, y + 4, r, '#0006');
      circle(x, y, r, b.side === ROLLER ? TEAMS[1].color : '#1b0e07'); circle(x, y, r * 0.86, p.color); circle(x, y, r * 0.62, '#fff8e6');
      text(letter(p.name), x, y + 1, r, '#2a160c');
      if (b.side === ROLLER) for (const s of [-1, 1]) { g.fillStyle = '#ffcf6b'; g.strokeStyle = '#1b0e07'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x + s * r * 0.35, y - r * 0.85); g.lineTo(x + s * r * 0.95, y - r * 1.4); g.lineTo(x + s * r * 0.85, y - r * 0.5); g.closePath(); g.fill(); g.stroke(); }
      if (tv || b.side === ROLLER) { const px = tv ? Math.max(22, S * 0.06) : 13, left = b.side === ROLLER; if (left) { g.save(); g.translate(r * 1.4, 0); g.textAlign = 'left'; } text(tv ? p.name : 'SODAR', left ? x + px * 1.8 : x, left ? y : y + r + px * 0.75, px, left ? '#ffb38f' : '#fff', '#1b0e07'); if (left) g.restore(); }
      if (b === me) { const rest = b.side === ROLLER ? w.lv.cool : REST; g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.arc(x, y, r + 5, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(0, Math.min(1, 1 - b.cool / rest))); g.stroke(); }
    }
    /** Kam bo šel sod: pot z odboji. */
    function path() {
      const { S } = T, v = aimOf(w.lv, T.aim.x, T.aim.y), from = { x: me.x, y: me.y, ...v };
      g.setLineDash([8, 8]); g.strokeStyle = me.cool <= 0 ? '#ffe27a' : '#fff6'; g.lineWidth = 4; g.beginPath(); g.moveTo(me.x * S, me.y * S);
      for (let t = 0.04; t < 0.95 / v.vy; t += 0.04) { const q = rolled(from, t, w.lv.r); g.lineTo(q.x * S, q.y * S); }
      g.stroke(); g.setLineDash([]);
      text(v.vy > (w.lv.v[0] + w.lv.v[1]) / 2 ? 'hitro' : 'počasi', me.x * S - S * 0.32, me.y * S, 14, '#ffe27a', '#1b0e07');
    }
    function draw() {
      const { W, H, S } = T, x = WIDE * S;
      g.clearRect(0, 0, W, H);
      g.save(); g.translate(W / 2, H / 2);
      g.fillStyle = '#5a4a44'; g.fillRect(-x, -S, x * 2, S * 2);
      g.strokeStyle = '#4b3d38'; g.lineWidth = 2;
      for (let k = -4; k <= 5; k++) { g.beginPath(); g.moveTo(-x, k * S / 5); g.lineTo(x, k * S / 5); for (let j = -2; j <= 2; j++) { const q = (j + (k & 1 ? 0.5 : 0)) * x / 2.5; if (Math.abs(q) < x) { g.moveTo(q, (k - 1) * S / 5); g.lineTo(q, k * S / 5); } } g.stroke(); }
      g.fillStyle = '#0005'; g.fillRect(-x, -S, x * 2, S * 0.24);
      g.strokeStyle = '#8a5a30'; g.lineWidth = 8; g.beginPath(); g.moveTo(-x - 4, -S); g.lineTo(-x - 4, S); g.moveTo(x + 4, -S); g.lineTo(x + 4, S); g.stroke();
      g.save(); g.beginPath(); g.rect(-x, -S, x * 2, S * 2); g.clip();
      for (const b of w.figs) if (b.alive && b.side !== ROLLER) figure(b);
      // moj lik je napovedan, sodi pa se kotalijo enakomerno: pokažem jih ob istem času, da vidim, čemu se res umikam
      for (const s of w.barrels) barrel(s, w.lead || 0);
      g.restore();
      if (w.figs[w.boss].alive) figure(w.figs[w.boss]);
      if (T.aim && me?.alive) { if (boss) path(); else T.arrow(me.x * S, me.y * S, me.cool <= 0); }
      for (const p of pops) { g.globalAlpha = Math.min(1, p.l * 2); text('Tresk!', p.x * S, (p.y - (1 - p.l) * 0.12) * S, Math.max(16, S * 0.08), '#ff9a7a', '#1b0e07'); }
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
        if (e.type === 'sod') sound.play('les', 0.4, 0.7);
        if (e.type === 'zadet') { const s = e.id === seat ? sound.own : sound; s.play('trk', 0.9, 0.6); s.play('les', 0.7, 0.9); pops.push({ x: e.x, y: e.y, l: 1 }); if (e.id === seat) navigator.vibrate?.(160); }
      }
      for (let i = pops.length - 1; i >= 0; i--) { pops[i].l -= dt * 1.2; if (pops[i].l <= 0) pops.splice(i, 1); }
      const left = w.figs.filter(b => b.alive && b.side !== ROLLER).length;
      T.info.textContent = `🏃 ${left} · ${Math.max(0, Math.ceil(endOf(w) - Math.max(0, w.t)))} s`;
      T.sync();
      if (T.pad()) T.drawPad({ alive: me?.alive, ready: me?.alive && me.cool <= 0 && w.t >= 0, charge: me ? Math.max(0, Math.min(1, 1 - me.cool / (boss ? w.lv.cool : REST))) : 0, text: !me ? 'Glej TV' : !me.alive ? 'Sod te je podrl! Navijaj za druge.' : T.aim ? '' : boss ? '🛢️ Povleci navzdol in spusti' : '🏃 Umikaj se sodom!' });
      else draw();
      return false;                                        // konec razglasi sodnik
    });
  },
};
