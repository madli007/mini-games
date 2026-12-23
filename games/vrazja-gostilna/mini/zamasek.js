/* VRAŽJA GOSTILNA — mini/zamasek.js: »Zamašek v gol« — ekipi vrčkov s potegom in spustom zbijata zamašek v gol na drugi strani mize. */
import { COOL, CORK, GOAL, H, NEED, R, TIME } from '../engine/zamasek.js';
import { letter } from '../view/util.js';
import { pullStage } from './poteg.js';

const TEAMS = [{ name: 'Modri', icon: '■', color: '#4aa8ff', win: 'Modri zmagajo!', role: 'Ti si v ekipi <b>■ Modri</b>: zbij zamašek v <b>desni&nbsp;gol&nbsp;▶</b>.' }, { name: 'Oranžni', icon: '▲', color: '#ff9238', win: 'Oranžni zmagajo!', role: 'Ti si v ekipi <b>▲ Oranžni</b>: zbij zamašek v <b>◀&nbsp;levi&nbsp;gol</b>.' }];
export default {
  id: 'zamasek',
  title: 'Zamašek v gol',
  how: `Povleci in spusti, da se tvoj vrček zaleti. Skupaj z ekipo zbijte <b>zamašek</b> v gol na nasprotni strani mize. Zmaga, kdor prvi da ${NEED} gole ali vodi po ${TIME} sekundah; ob izenačenju odloči zadnji gol. Manjša ekipa suva močneje.`,
  again: 'Zamašek se je izgubil pod mizo, še enkrat!',
  pad: 'Mizo glej na TV-ju, vleci po telefonu.',
  teams: TEAMS,
  show: v => (v ? 'zmaga' : 'poraz'),
  async run(ctx) {
    const { players, me: seat, sound, sides, box } = ctx, side = seat >= 0 ? sides[seat] : -1;
    const top = `<div class="teams izid">${TEAMS.map((t, v) => `<div class="team${v === side ? ' mine' : ''}" style="--t:${t.color}"><b>${t.icon} ${t.name}${v === side ? ' (ti)' : ''}</b><span class="pts" data-g="${v}">0</span></div>`).join('')}</div>`;
    const T = pullStage(ctx, { title: 'Zamašek v gol', label: 'Miza z dvema goloma in zamaškom', zoom: [0.455, 0.6], key: 'vrazja-gostilna:zamasek-na-telefonu', show: 'Pokaži mizo tudi tukaj', hide: 'Skrij mizo', top }), { g } = T;
    const pts = [0, 1].map(v => box.querySelector(`[data-g="${v}"]`));
    let w = null, me = null, last = 0, shake = 0, cheer = null;
    const circle = (x, y, r, fill) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = fill; g.fill(); };
    const text = (t, x, y, px, fill, line = null) => { g.font = `800 ${px}px system-ui`; g.textAlign = 'center'; g.textBaseline = 'middle'; if (line) { g.lineWidth = px * 0.2; g.strokeStyle = line; g.strokeText(t, x, y); } g.fillStyle = fill; g.fillText(t, x, y); };
    /** Znak ekipe: kvadrat ali trikotnik, zato se strani ločita tudi brez barve. */
    const badge = (v, x, y, r) => { g.fillStyle = TEAMS[v].color; g.strokeStyle = '#1b0e07'; g.lineWidth = 1.5; g.beginPath(); if (v) { g.moveTo(x, y - r * 1.1); g.lineTo(x + r * 1.1, y + r * 0.8); g.lineTo(x - r * 1.1, y + r * 0.8); g.closePath(); } else g.rect(x - r * 0.85, y - r * 0.85, r * 1.7, r * 1.7); g.fill(); g.stroke(); };
    function draw() {
      const { W, H: high, S } = T, tv = ctx.screen === 'tv';
      g.clearRect(0, 0, W, high);
      g.save(); g.translate(W / 2 + (Math.random() - 0.5) * shake, high / 2 + (Math.random() - 0.5) * shake);
      g.fillStyle = '#0007'; g.fillRect(-S - 4, -H * S + 4, S * 2 + 8, H * S * 2 + 8);
      g.fillStyle = '#8c5a2b'; g.fillRect(-S, -H * S, S * 2, H * S * 2);
      g.strokeStyle = '#7a4a20'; g.lineWidth = 2;
      for (let k = -2; k <= 2; k++) { g.beginPath(); g.moveTo(-S, k * H * S / 2.5); g.lineTo(S, k * H * S / 2.5); g.stroke(); }
      g.strokeStyle = '#ffffff40'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, -H * S); g.lineTo(0, H * S); g.stroke(); g.beginPath(); g.arc(0, 0, S * 0.24, 0, 7); g.stroke();
      g.strokeStyle = '#4a2612'; g.lineWidth = 8; g.strokeRect(-S, -H * S, S * 2, H * S * 2);
      for (const v of [0, 1]) {
        const d = v ? 1 : -1, x = v ? S - 4 : -S * 1.09 + 4;
        g.fillStyle = TEAMS[v].color; g.fillRect(x, -GOAL * S, S * 0.09, GOAL * S * 2);
        g.globalAlpha = 0.22; g.fillRect(v ? S * 0.82 : -S, -GOAL * S, S * 0.18, GOAL * S * 2); g.globalAlpha = 1;
        for (const y of [-GOAL, GOAL]) circle(d * S, y * S, 6, '#fff8e6');
        badge(v, d * S * 0.9, 0, S * 0.045);
      }
      for (const m of w.mugs) {
        if (!m.alive) continue;
        const x = m.x * S, y = m.y * S, r = R * S, p = players[m.id];
        circle(x + 3, y + 5, r, '#0005');
        g.strokeStyle = p.color; g.lineWidth = r * 0.3; g.beginPath(); g.arc(x + r, y, r * 0.4, -1.6, 1.6); g.stroke();
        circle(x, y, r, TEAMS[m.side].color); circle(x, y, r * 0.8, p.color); circle(x, y, r * 0.62, '#fff8e6');
        text(letter(p.name), x, y + 1, r * 0.9, '#2a160c');
        badge(m.side, x - r * 0.75, y - r * 0.75, r * 0.3);
        if (m === me) { g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.arc(x, y, r + 5, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(0, 1 - m.cool / COOL)); g.stroke(); }
      }
      if (tv) for (const m of w.mugs) if (m.alive) text(players[m.id].name, m.x * S, (m.y + R * 1.6) * S, Math.max(22, S * 0.055), '#fff', '#1b0e07');
      const c = w.cork, x = c.x * S, y = c.y * S, r = CORK * S;
      circle(x + 4, y + 6, r, '#0006'); circle(x, y, r, '#6d4a22'); circle(x, y, r * 0.92, '#d9ae73'); circle(x, y, r * 0.7, '#e8c793');
      for (const [a, b, q] of [[-0.4, -0.2, 0.08], [0.3, -0.45, 0.06], [0.1, 0.3, 0.1], [-0.25, 0.45, 0.06], [0.5, 0.15, 0.07]]) circle(x + a * r, y + b * r, q * r, '#a87a45');
      if (T.aim && me?.alive) T.arrow(me.x * S, me.y * S, me.cool <= 0);
      if (cheer) { g.globalAlpha = Math.min(1, cheer.l * 2); text(`${TEAMS[cheer.side].icon} GOL!`, 0, -H * S * 0.5, S * 0.26, TEAMS[cheer.side].color, '#1b0e07'); g.globalAlpha = 1; }
      g.restore();
    }
    ctx.count().catch(() => {});
    await ctx.loop(now => {
      const dt = last ? Math.min(0.1, (now - last) / 1000) : 0;
      last = now;
      const next = ctx.view();
      if (!next) return false;
      w = next; me = ctx.playing ? w.mugs[seat] : null;
      for (const e of w.events) {
        if (e.type === 'trk') { const p = Math.min(1, e.power / 2.2); sound.play('trk', 0.15 + p * 0.5, 0.8 + Math.random() * 0.3); shake = Math.max(shake, p * 7); }
        if (e.type === 'gol') { cheer = { side: e.side, l: 1 }; shake = 14; sound.play('zvon', 0.6); sound.play('cekini', 0.5); if (side >= 0) { if (e.side === side) sound.own.tone(660, 0.3, { to: 990 }); else sound.own.tone(300, 0.35, { to: 160 }); navigator.vibrate?.(80); } }
      }
      shake *= 0.86;
      if (cheer && (cheer.l -= dt * 0.8) <= 0) cheer = null;
      pts.forEach((el, v) => { if (el.textContent !== String(w.goals[v])) el.textContent = w.goals[v]; });
      T.info.textContent = `${Math.max(0, Math.ceil(TIME - Math.max(0, w.t)))} s`;
      T.sync();
      if (T.pad()) T.drawPad({ alive: me?.alive, ready: me?.alive && me.cool <= 0 && w.t >= 0, charge: me ? Math.max(0, 1 - me.cool / COOL) : 0, goal: side < 0 ? null : side ? Math.PI : 0, text: !me ? 'Glej TV' : cheer ? `Gol: ${TEAMS[cheer.side].name}!` : T.aim ? '' : `${TEAMS[side].icon} ${side ? '◀ zbijaj v levo' : 'zbijaj v desno ▶'}` });
      else draw();
      return false;                                        // konec razglasi sodnik
    });
  },
};
