/* VRAŽJA GOSTILNA — mini/pladenj.js: »S pladnja!« — potegni in spusti, da se vrček zapodi; pladenj se manjša, zadnji zmaga. */
import { COOL, R, TIME } from '../engine/tray.js';
import { letter } from '../view/util.js';
import { pullStage } from './poteg.js';

export default {
  id: 'pladenj',
  title: 'S pladnja!',
  how: 'Povleci kamorkoli po zaslonu v smer, kamor naj se zapodi <b>tvoj vrček</b> (z belim obročem), in spusti. Daljši poteg je močnejši. Izrini druge, pladenj pa se manjša!',
  again: 'Pladenj je padel z mize, še enkrat!',
  pad: 'Pladenj glej na TV-ju, vleci po telefonu.',
  async run(ctx) {
    const { players, me: seat, sound } = ctx;
    const T = pullStage(ctx, { title: 'S pladnja!', label: 'Pladenj', key: 'vrazja-gostilna:pladenj-na-telefonu', show: 'Pokaži pladenj tudi tukaj', hide: 'Skrij pladenj' }), { g } = T;
    let w = null, me = null, last = 0, shake = 0;          // w = svet, kot ga vidim zdaj; me = moj vrček ali null (samo gledam)
    const sparks = [], falls = {};
    const drawPad = () => T.drawPad({ alive: me?.alive, ready: me?.alive && me.cool <= 0 && w.t >= 0, charge: me ? 1 - me.cool / COOL : 0, text: !me ? 'Glej TV' : !me.alive ? 'Padec! Glej TV.' : undefined });
    const draw = dt => {
      const { W, H, S } = T;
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
      if (T.aim && me?.alive) T.arrow(me.x * S, me.y * S, me.cool <= 0);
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
        T.info.textContent = !me || me.alive ? `${Math.max(0, Math.ceil(TIME - Math.max(0, w.t)))} s` : 'Padec!';
        T.sync();
        if (T.pad()) drawPad(); else draw(dt);
        first = false;
        return false;                                      // konec razglasi sodnik
    });
  },
};
