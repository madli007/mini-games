/* VRAŽJA GOSTILNA — mini/pivo.js: »Toči do črte« — drži za točenje, spusti pri črti; čez rob je nič točk. */
import { POURS, level, levels, pourScore, poursOf, timeTo } from '../engine/skill.js';
import { esc } from '../view/util.js';
import { headHTML, scoresHTML } from './frame.js';

const OVER = 1.02;                                          // najvišji nivo: malo čez rob
export default {
  id: 'pivo',
  kind: 'vzporedna',
  title: 'Toči do črte',
  how: 'Drži gumb, da pivo teče, in spusti točno pri <b>rdeči črti</b>. Natočiš enkrat, pipa pa je vsakič hitrejša. Če teče čez rob, dobiš nič.',
  show: v => `${v} t.`,
  async run({ box, players, me, seed, sound, signal, wait, loop, count, fast }) {
    const sum = players.map(() => 0), skills = players.map(p => p.skill), pours = poursOf(seed), k = fast ? 12 : 1;
    const mug = (p, i) => `<div class="mug${i === me ? ' me' : ''}" data-m="${i}"><b data-r>&nbsp;</b><div class="glass" style="border-color:${p.color}"><div class="line"></div><div class="beer"></div></div><span>${esc(p.name)}</span></div>`;
    const rest = players.map((p, i) => (i === me ? '' : mug(p, i))).join(''), n = players.length - (me >= 0 ? 1 : 0);
    box.innerHTML = `<div class="stage">${headHTML('Toči do črte')}${scoresHTML(players, sum, me)}<div class="mugs${me < 0 ? ' all' : ''}">${me >= 0 ? mug(players[me], me) : ''}<div class="rest${n > 3 ? ' two' : ''}" style="--k:${n > 3 ? Math.ceil(n / 2) : n}">${rest}</div></div>${me >= 0 ? '<button class="btn main hold">Drži in toči</button>' : ''}</div>`;
    const mugs = players.map((_, i) => box.querySelector(`[data-m="${i}"]`)), hold = box.querySelector('.hold');
    const label = t => { if (hold) hold.textContent = t; };
    let p, from = 0, done = true, mine = 0, pour = null;
    const lift = at => { if (!from || done) return; mine = Math.min(OVER, level(p, Math.max(0, at - from) / 1000)); done = true; pour?.stop(); };
    if (hold) {
      const down = e => { e.preventDefault(); if (from || done) return; from = e.timeStamp; pour = sound.pour(); label('Spusti pri črti!'); if (e.pointerId != null) try { hold.setPointerCapture(e.pointerId); } catch { /* že spuščen */ } };
      const key = e => (e.key === ' ' || e.key === 'Enter') && !e.target.closest?.('[data-quit], .mg-modal');
      hold.addEventListener('pointerdown', down, { signal });
      for (const t of ['pointerup', 'pointercancel']) hold.addEventListener(t, e => lift(e.timeStamp), { signal });
      hold.addEventListener('contextmenu', e => e.preventDefault(), { signal });
      addEventListener('keydown', e => { if (key(e)) { e.preventDefault(); if (!e.repeat) down(e); } }, { signal });
      addEventListener('keyup', e => { if (key(e)) lift(e.timeStamp); }, { signal });
      addEventListener('blur', () => lift(performance.now()), { signal });
      signal.addEventListener('abort', () => pour?.stop(), { once: true });
    }
    for (let i = 0; i < POURS; i++) {
      p = pours[i];
      box.querySelector('[data-n]').textContent = `${i + 1} / ${POURS}`;
      mugs.forEach(m => { m.classList.remove('over'); m.querySelector('.line').style.bottom = p.target * 100 + '%'; m.querySelector('.beer').style.height = 0; m.querySelector('[data-r]').innerHTML = '&nbsp;'; });
      label('Drži in toči');
      if (i === 0) await count();
      const stop = levels(seed, i, p, skills, me, 0), y = players.map(() => 0), t0 = performance.now();
      const botEnd = Math.max(...stop.map(v => (v > 0 ? timeTo(p, Math.min(OVER, v)) : 0)));
      from = 0; mine = 0; done = me < 0; pour = null;
      await loop(now => {
        const t = Math.max(0, now - t0) / 1000 * k;
        for (let j = 0; j < y.length; j++) if (j !== me) y[j] = Math.min(level(p, t), stop[j], OVER);
        if (from && !done) {
          mine = Math.min(OVER, level(p, Math.max(0, now - from) / 1000));
          pour?.level(mine);
          if (mine > 1) { done = true; pour?.stop(); sound.play('les', 0.6); }
        }
        if (!from && t > 12) done = true;                    // kdor ne toči, ostane praznih rok
        if (me >= 0) y[me] = mine;
        mugs.forEach((m, j) => { m.querySelector('.beer').style.height = Math.min(1, y[j]) * 100 + '%'; m.classList.toggle('over', y[j] > 1); });
        return done && t > botEnd + 0.1;
      });
      levels(seed, i, p, skills, me, mine).forEach((v, j) => {
        const s = pourScore(p, v);
        sum[j] += s;
        mugs[j].querySelector('[data-r]').textContent = v > 1 ? 'Čez rob!' : '+' + s;
        box.querySelector(`[data-v="${j}"]`).textContent = sum[j];
      });
      label(mine > 1 ? 'Čez rob!' : pourScore(p, mine) >= 90 ? 'Mojstrsko!' : '…');
      sound.play('cin', 0.6);
      await wait(1700);
    }
    return sum;
  },
};
