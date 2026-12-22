/* VRAŽJA GOSTILNA — mini/pivo.js: »Toči do črte« — drži za točenje, spusti pri črti; čez rob je nič točk. */
import { POURS, botPour, level, makePour, pourScore, timeTo } from '../rules/skill.js';
import { scoresHTML, wait } from './frame.js';

export default {
  title: 'Toči do črte',
  how: 'Drži gumb, da pivo teče, in spusti točno pri <b>rdeči črti</b>. Natočiš enkrat, pipa pa je vsakič hitrejša. Če teče čez rob, dobiš nič.',
  show: v => `${v} t.`,
  async run({ box, names, rand, skills, auto, colors, sound, count }) {
    const sum = names.map(() => 0);
    box.innerHTML = `<div class="stage"><header><span>Toči do črte</span><span data-n></span></header>${scoresHTML(names, sum)}<div class="mugs">${names.map((n, i) => `<div class="mug" data-m="${i}"><b data-r>&nbsp;</b><div class="glass" style="border-color:${colors[i]}"><div class="line"></div><div class="beer"></div></div>${n}</div>`).join('')}</div><button class="btn main hold">Drži in toči</button></div>`;
    const mugs = [...box.querySelectorAll('.mug')], hold = box.querySelector('.hold');
    for (let i = 0; i < POURS; i++) {
      box.querySelector('[data-n]').textContent = `${i + 1} / ${POURS}`;
      const p = makePour(rand, i);
      mugs.forEach(m => { m.classList.remove('over'); m.querySelector('.line').style.bottom = p.target * 100 + '%'; m.querySelector('.beer').style.height = 0; m.querySelector('[data-r]').innerHTML = '&nbsp;'; });
      if (i === 0) await count();
      const stop = skills.map(k => botPour(p, k, rand)), y = names.map(() => 0);
      let from = 0, done = auto, pour = null;
      hold.textContent = 'Drži in toči';
      const down = e => { e.preventDefault?.(); if (from || done) return; from = performance.now(); pour = sound.pour(); hold.textContent = 'Spusti pri črti!'; try { hold.setPointerCapture(e.pointerId); } catch { /* tipka */ } };
      const up = () => { if (!from || done) return; y[0] = Math.min(1.02, level(p, (performance.now() - from) / 1000)); done = true; pour?.stop(); };
      const kd = e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (!e.repeat) down(e); } }, ku = e => { if (e.key === ' ' || e.key === 'Enter') up(); };
      hold.addEventListener('pointerdown', down);
      for (const n of ['pointerup', 'pointercancel']) hold.addEventListener(n, up);
      addEventListener('keydown', kd); addEventListener('keyup', ku); addEventListener('blur', up);
      const t0 = performance.now(), botEnd = Math.max(...stop.map(v => timeTo(p, Math.min(1.02, v))));
      const paint = () => mugs.forEach((m, j) => { m.querySelector('.beer').style.height = Math.min(1, y[j]) * 100 + '%'; m.classList.toggle('over', y[j] > 1); });
      await new Promise(res => {
        const tick = now => {
          const t = (now - t0) / 1000;
          for (let j = auto ? 0 : 1; j < names.length; j++) y[j] = Math.min(level(p, Math.max(0, t)), stop[j], 1.02);
          if (from && !done) { y[0] = Math.min(1.02, level(p, Math.max(0, (now - from) / 1000))); pour?.level(y[0]); if (y[0] > 1) { done = true; pour?.stop(); sound.play('les', 0.6); } }
          if (!from && t > 12) done = true;             // kdor ne toči, ostane praznih rok
          paint();
          if (done && t > botEnd + 0.1) res(); else requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      });
      for (const [n, f] of [['keydown', kd], ['keyup', ku], ['blur', up]]) removeEventListener(n, f);
      hold.removeEventListener('pointerdown', down);
      for (const n of ['pointerup', 'pointercancel']) hold.removeEventListener(n, up);
      y.forEach((v, j) => { const s = pourScore(p, v); sum[j] += s; mugs[j].querySelector('[data-r]').textContent = v > 1 ? 'Čez rob!' : '+' + s; box.querySelector(`[data-v="${j}"]`).textContent = sum[j]; });
      hold.textContent = y[0] > 1 ? 'Čez rob!' : pourScore(p, y[0]) >= 90 ? 'Mojstrsko!' : '…';
      sound.play('cin', 0.6);
      await wait(auto ? 100 : 1700);
    }
    return sum;
  },
};
