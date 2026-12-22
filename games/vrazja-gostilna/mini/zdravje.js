/* VRAŽJA GOSTILNA — mini/zdravje.js: »Na zdravje!« — tapni samo ob pravem vzkliku, lažni te stane točko. */
import { CALLS, EARLY, LATE, REAL, WINDOW, callPoints, callsOf, times } from '../engine/skill.js';
import { devilSVG } from '../view/devil.js';
import { esc } from '../view/util.js';
import { headHTML, scoresHTML } from './frame.js';

export default {
  id: 'zdravje',
  kind: 'vzporedna',
  title: 'Na zdravje!',
  how: 'Tapni, ko vrag zavpije <b>NA ZDRAVJE!</b> Rad se zlaže: kdor trči prezgodaj, izgubi točko. Hitrejši dobi več.',
  show: v => `${v} t.`,
  async run({ box, players, me, seed, sound, signal, wait, count, fast }) {
    const sum = players.map(() => 0), skills = players.map(p => p.skill), calls = callsOf(seed);
    box.innerHTML = `<div class="stage">${headHTML('Na zdravje!')}${scoresHTML(players, sum, me)}<div class="toast" tabindex="0" role="button" aria-label="Trči"><div class="hero"></div><div class="shout"></div></div></div>`;
    const pad = box.querySelector('.toast'), hero = box.querySelector('.hero'), shout = box.querySelector('.shout');
    const face = (mood, text, cls = '') => { hero.innerHTML = devilSVG(mood); shout.textContent = text; shout.className = 'shout ' + cls; };
    face('sly', 'Pripravi se …');
    pad.focus({ preventScroll: true });
    await count();
    let live = false, real = 0, mine = null;               // real = trenutek pravega vzklika, mine = moj čas
    const tap = at => {
      if (!live || mine != null) return;
      mine = real ? Math.max(0, at - real) : EARLY;
      if (real) sound.play('cin', 0.7);
      else { sound.tone(160, 0.3, { type: 'sawtooth', to: 70 }); pad.classList.add('shake'); face('laugh', 'PREZGODAJ!', 'bad'); navigator.vibrate?.(80); }
    };
    if (me >= 0) {
      pad.addEventListener('pointerdown', e => tap(e.timeStamp), { signal });
      addEventListener('keydown', e => { if (e.repeat || (e.key !== ' ' && e.key !== 'Enter') || e.target.closest?.('button')) return; e.preventDefault(); tap(e.timeStamp); }, { signal });
    }
    for (let i = 0; i < CALLS; i++) {
      const c = calls[i];
      box.querySelector('[data-n]').textContent = `${i + 1} / ${CALLS}`;
      pad.classList.remove('shake');
      real = 0; mine = null; live = true;
      face('sly', '…');
      for (const f of c.fakes) {
        await wait(f.wait);
        if (mine !== EARLY) face('shout', f.text, 'fake');
        sound.tone(340, 0.16, { type: 'square', gain: 0.07 });
        await wait(620);
        if (mine !== EARLY) face('sly', '…');
      }
      await wait(c.wait);
      const early = mine === EARLY;
      face('shout', REAL, 'real');
      sound.play('zvon', 0.6);
      real = performance.now();
      if (me >= 0 && !early) { while (mine == null && performance.now() < real + WINDOW) await wait(fast ? 300 : 16); } else await wait(700);
      live = false;
      mine ??= LATE;
      await wait(500);
      const all = times(seed, i, c, skills, me, mine), pts = callPoints(all);
      pts.forEach((p, j) => { sum[j] += p; box.querySelector(`[data-v="${j}"]`).textContent = sum[j]; });
      const best = all.reduce((b, t, j) => (t >= 0 && t < (all[b] >= 0 ? all[b] : LATE) ? j : b), 0);
      if (me < 0) face('laugh', `${players[best].name}: ${Math.round(all[best])} ms`, 'real');
      else face(best === me && pts[me] > 0 ? 'angry' : 'laugh', mine === EARLY ? 'Prezgodaj! −1' : mine === LATE ? 'Prepozno!' : `${Math.round(mine)} ms · +${pts[me]}`, pts[me] > 0 ? 'real' : 'bad');
      const liars = players.filter((_, j) => j !== me && all[j] === EARLY).map(p => p.name);
      if (liars.length) shout.innerHTML += `<small>prezgodaj: ${esc(liars.length > 3 ? `${liars.slice(0, 2).join(', ')} in še ${liars.length - 2}` : liars.join(', '))}</small>`;
      await wait(1500);
    }
    return sum;
  },
};
