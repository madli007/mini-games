/* VRAŽJA GOSTILNA — mini/zdravje.js: »Na zdravje!« — tapni samo ob pravem vzkliku, lažni te stane točko. */
import { CALLS, EARLY, FAKE_MS, LATE, REAL, WINDOW, callsOf } from '../engine/skill.js';
import { LOGIC } from '../engine/minis.js';
import { LIVE } from '../engine/tempo.js';
import { devilHTML } from '../view/devil.js';
import { esc } from '../view/util.js';
import { headHTML, scoresHTML } from './frame.js';

export default {
  id: 'zdravje',
  title: 'Na zdravje!',
  how: 'Tapni, ko vrag zavpije <b>NA ZDRAVJE!</b> Rad se zlaže: kdor trči prezgodaj, izgubi točko. Hitrejši dobi več.',
  show: v => `${v} t.`,
  async run(ctx) {
    const { box, players, me, seed, sound, signal } = ctx, { sum } = ctx, calls = callsOf(seed), clean = LOGIC.zdravje.clean;
    box.innerHTML = `<div class="stage">${headHTML('Na zdravje!')}${scoresHTML(players, sum, me)}<div class="toast" tabindex="0" role="button" aria-label="Trči"><div class="hero"></div><div class="shout"></div></div></div>`;
    const pad = box.querySelector('.toast'), hero = box.querySelector('.hero'), shout = box.querySelector('.shout');
    const face = (mood, text, cls = '') => { hero.innerHTML = devilHTML(mood); shout.textContent = text; shout.className = 'shout ' + cls; };
    let live = false, real = 0, mine = null;               // real = trenutek pravega vzklika, mine = moj čas
    const tap = at => {
      if (!live || mine != null) return;
      mine = real ? clean(Math.max(0, at - real)) : EARLY;
      if (mine !== EARLY) sound.own.play('cin', 0.7);
      else { sound.own.tone(160, 0.3, { type: 'sawtooth', to: 70 }); pad.classList.add('shake'); face('laugh', 'PREZGODAJ!', 'bad'); navigator.vibrate?.(80); }
    };
    pad.addEventListener('pointerdown', e => tap(e.timeStamp), { signal });
    addEventListener('keydown', e => { if (e.repeat || (e.key !== ' ' && e.key !== 'Enter') || e.target.closest?.('button')) return; e.preventDefault(); tap(e.timeStamp); }, { signal });
    const tv = ctx.screen === 'tv';                         // TV zamuja, zato pravega in lažnega vzklika nikoli ne pokaže
    face('sly', tv ? 'Glejte telefone!' : 'Pripravi se …');
    pad.focus({ preventScroll: true });
    if (!ctx.from) await ctx.count();
    for (let i = ctx.from; i < CALLS; i++) {
      const c = calls[i];
      box.querySelector('[data-n]').textContent = `${i + 1} / ${CALLS}`;
      const { all, points } = await ctx.round(i, async ({ wait }) => {
        if (tv) { face('sly', ''); return null; }
        const on = ctx.playing;
        pad.classList.remove('shake');
        real = 0; mine = null; live = on;
        face('sly', '…');
        for (const f of c.fakes) {
          await wait(f.wait);
          if (mine !== EARLY) face('shout', f.text, 'fake');
          sound.tone(340, 0.16, { type: 'square', gain: 0.07 });
          await wait(FAKE_MS);
          if (mine !== EARLY) face('sly', '…');
        }
        await wait(c.wait);
        if (mine === EARLY) { await wait(300); return mine; }
        face('shout', REAL, 'real');
        sound.play('zvon', 0.6);
        real = performance.now();
        if (!on) return null;
        while (mine == null && performance.now() < real + WINDOW) await wait(16);
        live = false;
        mine ??= LATE;
        if (mine !== EARLY) face('sly', mine === LATE ? 'Prepozno!' : `${mine} ms`, mine === LATE ? 'bad' : 'real');
        return mine;
      });
      live = false;
      points.forEach((p, j) => { sum[j] += all[j] == null ? 0 : p; box.querySelector(`[data-v="${j}"]`).textContent = sum[j]; });
      const time = t => (t == null || t < 0 ? LATE : t), best = all.reduce((b, t, j) => (time(t) < time(all[b]) ? j : b), 0), my = me >= 0 && ctx.human(me) ? all[me] : null;
      if (tv) {
        face('laugh', '');
        shout.innerHTML = `<ol class="times">${players.map((_, j) => j).sort((a, b) => time(all[a]) - time(all[b])).map(j => `<li style="--c:${players[j].color}"><span>${esc(players[j].name)}</span><b>${all[j] == null ? 'izpadel' : all[j] === EARLY ? 'prezgodaj' : all[j] === LATE ? 'prepozno' : `${all[j]} ms`}</b></li>`).join('')}</ol>`;
        sound.play('cin', 0.6);
        await ctx.wait(LIVE.reveal);
        continue;
      }
      if (my == null) face('laugh', time(all[best]) === LATE ? 'Nihče!' : `${players[best].name}: ${all[best]} ms`, 'real');
      else face(best === me && points[me] > 0 ? 'angry' : 'laugh', my === EARLY ? 'Prezgodaj! −1' : my === LATE ? 'Prepozno!' : `${my} ms · +${points[me]}`, points[me] > 0 ? 'real' : 'bad');
      const liars = players.filter((_, j) => j !== me && all[j] === EARLY).map(p => p.name), first = my != null && best !== me && time(all[best]) < LATE ? `najhitrejši: ${players[best].name}, ${all[best]} ms` : '';
      const small = [first, liars.length ? `prezgodaj: ${liars.length > 3 ? `${liars.slice(0, 2).join(', ')} in še ${liars.length - 2}` : liars.join(', ')}` : ''].filter(Boolean);
      if (small.length) shout.innerHTML += `<small>${small.map(esc).join('<br>')}</small>`;
      await ctx.wait(LIVE.reveal);
    }
  },
};
