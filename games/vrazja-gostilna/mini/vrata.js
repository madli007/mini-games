/* VRAŽJA GOSTILNA — mini/vrata.js: »Kdo je še notri?« — preštej, koliko gostov je po vseh prihodih in odhodih ostalo v gostilni. */
import { COUNT_TIME, DOORS, MOST, visitsOf } from '../engine/vrata.js';
import { revealOf } from '../engine/minis.js';
import { rng } from '../../../shared/util.js';
import { headHTML, scoresHTML } from './frame.js';
import { sceneRound } from './prizor.js';

const COATS = ['#3f8fd8', '#d8574a', '#58a855', '#e0a92e', '#9a6bd0', '#e6e0d2'];
export default {
  id: 'vrata',
  title: 'Kdo je še notri?',
  how: 'Gostje <b>prihajajo z leve</b> in <b>odhajajo na desno</b>, včasih dva hkrati. Na koncu povej, koliko jih je ostalo notri. Trije krogi, vsak hitrejši, v zadnjem pa kdo uide <b>skozi okno</b>! Hitrejši pravilen odgovor je vreden več.',
  pad: 'Vrata glej na TV-ju, število izberi na telefonu.',
  show: v => `${v} t.`,
  async run(ctx) {
    const { box, players, me, seed, sound, signal, sum } = ctx;
    box.innerHTML = `<div class="stage vrata">${headHTML('Kdo je še notri?')}${scoresHTML(players, sum, me)}<canvas aria-label="Vrata gostilne"></canvas><div class="left"><i></i></div><p class="tell" role="status"></p>
      <div class="stevila">${Array.from({ length: MOST + 1 }, (_, n) => `<button type="button" data-g="${n}" disabled>${n}</button>`).join('')}</div></div>`;
    const $ = s => box.querySelector(s), cv = $('canvas'), g = cv.getContext('2d'), tell = $('.tell'), bar = $('.left i'), btns = [...box.querySelectorAll('.stevila button')], chip = j => $(`[data-v="${j}"]`).parentNode;
    let W = 0, H = 0, pick = null, live = false, heard = 0, sign = '', V = null, at = 0;
    const size = () => { const d = Math.min(2, devicePixelRatio || 1), r = cv.getBoundingClientRect(); W = r.width; H = r.height; cv.width = W * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0); if (V) draw(at); };
    /** Gost v dolgem plašču; pokrivalo (klobuk, kapa, ruta) in smer hoje ga ločita tudi brez barve. dir = 1 desno. */
    function guest(x, y, h, v, step) {
      const w = h * 0.36, coat = COATS[v.color], leg = Math.sin(step) * h * 0.11;
      g.lineWidth = Math.max(2, h * 0.035); g.strokeStyle = '#1b0e07'; g.lineJoin = 'round';
      g.beginPath(); g.moveTo(x - h * 0.05, y - h * 0.2); g.lineTo(x - h * 0.05 - leg, y); g.moveTo(x + h * 0.05, y - h * 0.2); g.lineTo(x + h * 0.05 + leg, y); g.lineWidth *= 2; g.stroke(); g.lineWidth /= 2;
      g.fillStyle = coat; g.beginPath(); g.moveTo(x - w * 0.3, y - h * 0.66); g.lineTo(x + w * 0.3, y - h * 0.66); g.lineTo(x + w * 0.55, y - h * 0.14); g.lineTo(x - w * 0.55, y - h * 0.14); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = '#f3c9a0'; g.beginPath(); g.arc(x, y - h * 0.77, h * 0.125, 0, 7); g.fill(); g.stroke();
      g.fillStyle = '#1b0e07'; g.beginPath(); g.arc(x + h * 0.06, y - h * 0.78, h * 0.02, 0, 7); g.fill();
      g.fillStyle = v.look === 1 ? '#f8e9cd' : v.look ? '#c8321f' : '#3a2417'; g.beginPath();
      if (v.look === 0) { g.rect(x - h * 0.2, y - h * 0.87, h * 0.4, h * 0.04); g.rect(x - h * 0.1, y - h, h * 0.2, h * 0.14); }
      else if (v.look === 1) { g.moveTo(x - h * 0.14, y - h * 0.83); g.lineTo(x - h * 0.1, y - h * 1.02); g.lineTo(x + h * 0.14, y - h * 0.83); g.closePath(); }
      else { g.arc(x, y - h * 0.8, h * 0.145, Math.PI * 0.95, Math.PI * 2.05); g.lineTo(x - h * 0.17, y - h * 0.62); g.closePath(); }
      g.fill(); g.stroke();
    }
    function draw(t) {
      at = t;
      const h = Math.min(H * 0.44, W * 0.34), base = Math.min(H * 0.94, H / 2 + h * 1.1), dw = h * 0.72, dh = h * 1.22, hw = Math.min(W * 0.3, h * 1.05), top = base - h * 1.58, winY = top + (base - dh - top) * 0.52;
      g.clearRect(0, 0, W, H);
      g.fillStyle = '#1c2140'; g.fillRect(0, 0, W, H); g.fillStyle = '#4c3a2c'; g.fillRect(0, base - 3, W, H - base + 3);
      g.fillStyle = '#f4e7b8'; g.beginPath(); g.arc(W * 0.14, Math.max(24, top - h * 0.3), h * 0.13, 0, 7); g.fill();
      g.fillStyle = '#5a2414'; g.strokeStyle = '#2a160c'; g.lineWidth = 4; g.beginPath(); g.moveTo(W / 2 - hw * 1.16, top); g.lineTo(W / 2, top - h * 0.5); g.lineTo(W / 2 + hw * 1.16, top); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = '#7a4a28'; g.fillRect(W / 2 - hw, top, hw * 2, base - top); g.strokeStyle = '#2a160c'; g.lineWidth = 4; g.strokeRect(W / 2 - hw, top, hw * 2, base - top);
      g.fillStyle = '#ffd77a'; g.fillRect(W / 2 - dw / 2, base - dh, dw, dh); g.strokeRect(W / 2 - dw / 2, base - dh, dw, dh);
      const ww = hw * 0.36, wx = W / 2 + hw - ww * 0.75, wh = h * 0.42, wy = base - dh * 0.95;
      g.fillStyle = '#ffc55a'; g.fillRect(wx - ww / 2, wy, ww, wh); g.strokeRect(wx - ww / 2, wy, ww, wh); g.beginPath(); g.moveTo(wx, wy); g.lineTo(wx, wy + wh); g.stroke();
      if (sign) { const px = Math.max(22, h * 0.36); g.font = `800 ${px}px Georgia, serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 6; g.strokeStyle = '#1b0e07'; const y = base - dh * 0.5; g.strokeText(sign, W / 2, y); g.fillStyle = '#fff'; g.fillText(sign, W / 2, y); } else { g.font = `700 ${Math.max(13, h * 0.13)}px Georgia, serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#f8e9cd'; g.fillText('Pri vragu', W / 2 - (winY > top + 8 ? 0 : hw * 0.4), Math.max(top + 11, winY)); }
      if (!V) return;
      const far = W / 2 + h * 0.3;
      V.list.forEach((v, k) => {
        const p = (t - v.t) / V.walk;
        if (p <= 0 || p >= 1) return;
        const y = base - (k % 2) * h * 0.07;
        if (v.okno) { const x = wx + p * (W + h * 0.3 - wx), fall = Math.min(1, p / 0.35), sill = wy + wh; guest(x, sill + (base - sill) * fall * fall, h, v, p < 0.35 ? 1.5 : p * 22); if (p < 0.4) { g.font = `800 ${Math.max(15, h * 0.18)}px system-ui`; g.fillStyle = '#ffd77a'; g.textAlign = 'center'; g.fillText('Hop!', Math.min(W - 26, wx + h * 0.35), wy - 6); } return; }
        const x = v.d > 0 ? W / 2 - far * (1 - p) : W / 2 + far * p, edge = v.d > 0 ? 1 - p : p;       // ob pragu se zlije s svetlobo
        g.globalAlpha = Math.min(1, edge * 9); guest(x, y, h, v, p * 16); g.globalAlpha = 1;
      });
    }
    addEventListener('resize', size, { signal });
    const choose = n => { if (!live || pick != null) return; pick = n; live = false; btns.forEach(b => { b.disabled = true; }); btns[n].classList.add('mine'); sound.own.play('korak', 0.7); navigator.vibrate?.(30); };
    $('.stevila').addEventListener('click', e => { const b = e.target.closest('[data-g]'); if (b) choose(+b.dataset.g); }, { signal });
    addEventListener('keydown', e => { if (!e.repeat && /^[0-9]$/.test(e.key)) choose(+e.key); }, { signal });
    for (let i = ctx.from; i < DOORS; i++) {
      const r = rng(`${seed}:kdaj:${i}`), when = players.map(() => 700 + r() * 1700);
      V = visitsOf(seed, i); pick = null; live = false; heard = 0; sign = '';
      $('[data-n]').textContent = `${i + 1} / ${DOORS}`;
      btns.forEach(b => { b.disabled = true; b.className = ''; }); players.forEach((_, j) => chip(j).classList.remove('chose'));
      bar.style.width = '100%'; tell.textContent = i ? 'Gostilna je spet prazna. Štej!' : 'Gostilna je prazna. Štej!';
      size(); draw(0);
      if (i === 0) await ctx.count();
      const { all, points } = await sceneRound(ctx, i, {
        time: V.time, limit: COUNT_TIME, think: j => when[j],
        scene(t) {
          if (ctx.screen === 'krmilnik') { cv.style.visibility = 'hidden'; tell.textContent = '📺 Štej goste na TV-ju!'; return; }
          cv.style.visibility = '';
          for (; heard < V.list.length && V.list[heard].t <= t; heard++) { const v = V.list[heard]; if (v.okno) sound.tone(500, 0.3, { to: 1100 }); else sound.play('korak', 0.6, v.d > 0 ? 1 : 1.25); }
          draw(t);
        },
        open(on) { live = on; if (ctx.screen !== 'krmilnik') { sign = '?'; draw(V.time); } btns.forEach(b => { b.disabled = !on; }); tell.textContent = on ? 'Koliko jih je notri?' : ctx.screen === 'tv' ? 'Koliko jih je notri? Odgovorite na telefonih!' : 'Vsi štejejo na prste …'; sound.tone(880, 0.12); },
        answer(t, done) { bar.style.width = `${Math.max(0, 100 - t / COUNT_TIME * 100)}%`; done.forEach((d, j) => chip(j).classList.toggle('chose', d)); if (pick != null) tell.textContent = `Tvoj odgovor: ${pick}. Čakam druge …`; },
        value: () => (pick == null ? null : [pick]), partial: () => [],
      });
      live = false; bar.style.width = '0'; sign = String(V.count); cv.style.visibility = '';
      draw(V.time);
      btns.forEach((b, n) => { b.disabled = true; b.classList.toggle('right', n === V.count); });
      points.forEach((p, j) => { sum[j] += all[j] == null ? 0 : p; $(`[data-v="${j}"]`).innerHTML = `${sum[j]}<small>reče ${all[j]?.[1] ?? '–'}</small>`; chip(j).classList.remove('chose'); });
      const my = me >= 0 && ctx.human(me) && all[me] ? all[me][1] ?? -9 : null, exact = players.filter((_, j) => all[j]?.[1] === V.count).length;
      tell.textContent = `Notri: ${V.count}. ${my == null ? `Prav jih je imelo ${exact} od ${players.length}.` : my === V.count ? `Točno! +${points[me]}` : points[me] ? `Skoraj! +${points[me]}` : my < 0 ? 'Brez odgovora ni točk.' : 'To pa ni bilo blizu.'}`;
      if (my === V.count) sound.own.play('cekini', 0.6, 1.1); else sound.play('cin', 0.5);
      await ctx.wait(revealOf('vrata'));
    }
  },
};
