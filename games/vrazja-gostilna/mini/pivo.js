/* VRAŽJA GOSTILNA — mini/pivo.js: »Toči do črte« — drži za točenje, spusti pri črti; čez rob je nič točk. */
import { OVER, POURS, POUR_WAIT, level, poursOf, timeTo } from '../engine/skill.js';
import { LOGIC } from '../engine/minis.js';
import { LIVE } from '../engine/tempo.js';
import { esc } from '../view/util.js';
import { headHTML, scoresHTML } from './frame.js';

export default {
  id: 'pivo',
  title: 'Toči do črte',
  how: 'Drži gumb, da pivo teče, in spusti točno pri <b>rdeči črti</b>. Natočiš enkrat, pipa pa je vsakič hitrejša. Če teče čez rob, dobiš nič.',
  show: v => `${v} t.`,
  async run(ctx) {
    const { box, players, seed, sound, signal, speed, sum } = ctx, pours = poursOf(seed), me = ctx.playing ? ctx.me : -1;
    const mug = (p, i) => `<div class="mug${i === me ? ' me' : ''}" data-m="${i}"><b data-r>&nbsp;</b><div class="glass" style="border-color:${p.color}"><div class="line"></div><div class="beer"></div></div><span>${esc(p.name)}</span></div>`;
    const rest = players.map((p, i) => (i === me ? '' : mug(p, i))).join(''), n = players.length - (me >= 0 ? 1 : 0);
    box.innerHTML = `<div class="stage">${headHTML('Toči do črte')}${scoresHTML(players, sum, ctx.me)}<div class="mugs${me < 0 ? ' all' : ''}">${me >= 0 ? mug(players[me], me) : ''}<div class="rest${n > 3 ? ' two' : ''}" style="--k:${n > 3 ? Math.ceil(n / 2) : n}">${rest}</div></div>${me >= 0 ? '<button class="btn main hold">Drži in toči</button>' : ''}</div>`;
    const mugs = players.map((_, i) => box.querySelector(`[data-m="${i}"]`)), hold = box.querySelector('.hold');
    const label = t => { if (hold) hold.textContent = t; }, fill = (j, y) => { mugs[j].querySelector('.beer').style.height = Math.min(1, y) * 100 + '%'; mugs[j].classList.toggle('over', y > 1); };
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
    for (let i = ctx.from; i < POURS; i++) {
      p = pours[i];
      box.querySelector('[data-n]').textContent = `${i + 1} / ${POURS}`;
      mugs.forEach((m, j) => { m.classList.remove('show'); fill(j, 0); m.querySelector('.line').style.bottom = p.target * 100 + '%'; m.querySelector('[data-r]').innerHTML = '&nbsp;'; });
      label('Drži in toči');
      if (i === 0) await ctx.count();
      // boti so znani iz semena, ljudi pokažemo na koncu kroga
      const bots = players.map((q, j) => (ctx.human(j) ? 0 : LOGIC.pivo.bot(seed, i, j, ctx.skills[j]))), botEnd = Math.max(0, ...bots.map(v => (v > 0 ? timeTo(p, v) : 0)));
      players.forEach((_, j) => { if (j !== me && ctx.human(j)) mugs[j].querySelector('[data-r]').textContent = '…'; });
      const { all, points } = await ctx.round(i, async ({ loop }) => {
        const t0 = performance.now(), on = me >= 0 && ctx.playing;
        from = 0; mine = 0; done = !on; pour = null;
        await loop(now => {
          const t = Math.max(0, now - t0) / 1000 * speed;
          bots.forEach((v, j) => { if (!ctx.human(j)) fill(j, Math.min(level(p, t), v)); });
          if (from && !done) {
            mine = Math.min(OVER, level(p, Math.max(0, now - from) / 1000));
            pour?.level(mine);
            if (mine > 1) { done = true; pour?.stop(); sound.own.play('les', 0.6); }
          }
          if (!from && t > POUR_WAIT / 1000) done = true;    // kdor ne toči, ostane praznih rok
          if (on) fill(me, mine);
          return done && (on || t > botEnd + 0.1);
        });
        if (on) label(mine > 1 ? 'Čez rob!' : 'Čakam druge …');
        return on ? mine : null;
      });
      done = true; pour?.stop();
      all.forEach((v, j) => {
        if (v == null) { mugs[j].querySelector('[data-r]').textContent = 'izpadel'; return; }
        sum[j] += points[j];
        mugs[j].classList.toggle('show', j !== me);
        fill(j, v);
        mugs[j].querySelector('[data-r]').textContent = v > 1 ? 'Čez rob!' : '+' + points[j];
        box.querySelector(`[data-v="${j}"]`).textContent = sum[j];
      });
      if (me >= 0) label(all[me] > 1 ? 'Čez rob!' : points[me] >= 90 ? 'Mojstrsko!' : '…');
      sound.play('cin', 0.6);
      await ctx.wait(LIVE.reveal);
    }
  },
};
