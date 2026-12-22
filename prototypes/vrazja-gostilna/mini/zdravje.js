/* VRAŽJA GOSTILNA — mini/zdravje.js: »Na zdravje!« — tapni samo ob pravem vzkliku, lažni te stane točko. */
import { CALLS, REAL, WINDOW, botFooled, botReact, callPoints, makeCall } from '../rules/skill.js';
import { devilSVG } from '../view/devil.js';
import { scoresHTML, wait } from './frame.js';

export default {
  title: 'Na zdravje!',
  how: 'Tapni, ko vrag zavpije <b>NA ZDRAVJE!</b> Rad se zlaže: kdor trči prezgodaj, izgubi točko. Najhitrejši dobi 3.',
  show: v => `${v} t.`,
  async run({ box, names, rand, skills, auto, sound, count }) {
    const sum = names.map(() => 0);
    box.innerHTML = `<div class="stage"><header><span>Na zdravje!</span><span data-n></span></header>${scoresHTML(names, sum)}<div class="toast" tabindex="0" role="button" aria-label="Trči"><div class="hero"></div><div class="shout"></div></div></div>`;
    const pad = box.querySelector('.toast'), hero = box.querySelector('.hero'), shout = box.querySelector('.shout');
    const face = (mood, text, cls = '') => { hero.innerHTML = devilSVG(mood); shout.textContent = text; shout.className = 'shout ' + cls; };
    face('sly', 'Pripravi se …');
    pad.focus({ preventScroll: true });
    await count();
    let live = null;                                    // { real: čas pravega vzklika, times }
    const tap = () => {
      if (!live || live.times[0] != null) return;
      live.times[0] = live.real ? performance.now() - live.real : -1;
      if (live.real) sound.play('cin', 0.7);
      else { sound.tone(160, 0.3, { type: 'sawtooth', to: 70 }); pad.classList.add('shake'); shout.classList.add('bad'); shout.textContent = 'PREZGODAJ!'; navigator.vibrate?.(80); }
    };
    const key = e => { if (e.repeat || (e.key !== ' ' && e.key !== 'Enter')) return; e.preventDefault(); tap(); };
    if (!auto) { pad.addEventListener('pointerdown', tap); addEventListener('keydown', key); }
    for (let i = 0; i < CALLS; i++) {
      box.querySelector('[data-n]').textContent = `${i + 1} / ${CALLS}`;
      pad.classList.remove('shake');
      const c = makeCall(rand, i), bots = names.map((_, j) => ({ fooled: c.fakes.length > 0 && botFooled(skills[j], rand), ms: botReact(skills[j], rand) }));
      live = { real: 0, times: names.map(() => null) };
      face('sly', '…');
      for (const f of c.fakes) {
        await wait(f.wait);
        if (live.times[0] !== -1) face('shout', f.text, 'fake');
        sound.tone(300 + rand() * 80, 0.16, { type: 'square', gain: 0.07 });
        await wait(620);
        if (live.times[0] !== -1) face('sly', '…');
      }
      await wait(c.wait);
      const early = live.times[0] === -1;
      face('shout', REAL, 'real');
      sound.play('zvon', 0.6);
      live.real = performance.now();
      bots.forEach((b, j) => { if (j || auto) live.times[j] = b.fooled ? -1 : b.ms; });
      if (!early) { const end = performance.now() + WINDOW; while (live.times[0] == null && performance.now() < end) await wait(16); }
      if (live.times[0] == null) live.times[0] = Infinity;
      await wait(500);
      const t = live.times, pts = callPoints(t);
      live = null;
      pts.forEach((p, j) => { sum[j] += p; box.querySelector(`[data-v="${j}"]`).textContent = sum[j]; });
      face(pts[0] === 3 ? 'angry' : 'laugh', t[0] === -1 ? 'Prezgodaj! −1' : t[0] === Infinity ? 'Prepozno!' : `${Math.round(t[0])} ms · +${pts[0]}`, pts[0] > 0 ? 'real' : 'bad');
      const liars = names.filter((_, j) => j && t[j] === -1);
      if (liars.length) shout.textContent += ` (prezgodaj: ${liars.join(', ')})`;
      await wait(auto ? 100 : 1500);
    }
    removeEventListener('keydown', key);
    return sum;
  },
};
