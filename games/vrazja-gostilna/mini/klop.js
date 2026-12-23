/* VRAŽJA GOSTILNA — mini/klop.js: »Potegni klop!« — ekipi vlečeta klop; tapni, ko se krog zapre. Krog je samo na telefonu, TV kaže klop. */
import { BEATS, PULLS, beatAt, beatsOf, benchAt, hitPower, pullPower } from '../engine/klop.js';
import { LIVE } from '../engine/tempo.js';
import { esc, letter } from '../view/util.js';
import { headHTML } from './frame.js';

const TEAMS = [{ name: 'Levi', icon: '◀', color: '#4aa8ff', win: 'Levi potegnejo klop!' }, { name: 'Desni', icon: '▶', color: '#ff9238', win: 'Desni potegnejo klop!' }];
export default {
  id: 'klop',
  title: 'Potegni klop!',
  how: 'Ekipi vlečeta klop vsaka na svojo stran. Tapni točno takrat, ko se <b>krog zapre</b>: bliže ko si, močneje potegneš. Štirje potegi, vsak je hitrejši. Divje tapkanje ne pomaga.',
  pad: 'Tapkaj po telefonu, klop glej na TV-ju.',
  teams: TEAMS,
  show: v => `${v.toFixed(0)} t.`,
  async run(ctx) {
    const { box, players, me, seed, sound, signal, speed, sum, sides } = ctx, mySide = me >= 0 ? sides[me] : -1, seat = me >= 0;
    const team = v => `<div class="team${v === mySide ? ' mine' : ''}" style="--t:${TEAMS[v].color}"><b>${v ? '' : '◀ '}${TEAMS[v].name}${v ? ' ▶' : ''}</b><span class="pts" data-p="${v}"></span><ul>${players.map((p, i) => (sides[i] === v ? `<li class="${i === me ? 'me' : ''}" style="--c:${p.color}">${esc(p.name)}</li>` : '')).join('')}</ul></div>`;
    const heads = v => players.map((p, i) => (sides[i] === v ? `<i style="--c:${p.color}">${letter(p.name)}</i>` : '')).join('');
    box.innerHTML = `<div class="stage klop">${headHTML('Potegni klop!')}<div class="teams">${team(0)}${team(1)}</div>
      <div class="track"><s></s><div class="bench"><span class="pull">${heads(0)}</span><svg viewBox="0 0 120 34" aria-hidden="true"><path d="M14 14l-7 19M106 14l7 19M30 14l-3 19M90 14l3 19" stroke="#7a4520" stroke-width="6" stroke-linecap="round"/><rect x="2" y="4" width="116" height="13" rx="5" fill="#a8652f" stroke="#2a160c" stroke-width="2.500"/><path d="M12 9h50M72 12h34" stroke="#d99a58" stroke-width="2" stroke-linecap="round"/></svg><span class="pull">${heads(1)}</span></div></div>
      <p class="tell" role="status"></p>${seat ? `<div class="beat" tabindex="0" role="button" aria-label="Potegni" style="--t:${TEAMS[mySide].color}"><div class="hoop"><i></i><b>Tapni!</b></div><div class="dots">${'<i></i>'.repeat(BEATS)}</div></div>` : ''}</div>`;
    const bench = box.querySelector('.bench'), tell = box.querySelector('.tell'), pad = box.querySelector('.beat'), ring = pad?.querySelector('.hoop i'), word = pad?.querySelector('.hoop b'), dots = pad ? [...pad.querySelectorAll('.dots i')] : [];
    const place = () => { bench.style.left = `${50 + benchAt(sum, sides) * 26}%`; [0, 1].forEach(v => { box.querySelector(`[data-p="${v}"]`).textContent = Math.round(sum[sides.indexOf(v)]); }); };
    let beats = null, taps = [], from = 0, live = false;
    const tap = at => {
      if (!live) return;
      const t = at - from, k = beatAt(beats, t);
      if (k < 0 || dots[k].dataset.p) return;               // šteje prvi tap v oknu udarca
      taps.push(t);
      const d = t - beats.at[k], p = hitPower(d);
      dots[k].dataset.p = p; dots[k].style.setProperty('--p', p / 100);
      word.textContent = p >= 90 ? 'Močno!' : p >= 45 ? (d < 0 ? 'Malo prej' : 'Malo pozno') : d < 0 ? 'Prezgodaj!' : 'Prepozno!';
      pad.classList.remove('hit'); void pad.offsetWidth; pad.classList.add('hit');
      sound.own.play(p >= 45 ? 'trk' : 'korak', 0.3 + p / 200, 0.8 + p / 300); if (p >= 90) navigator.vibrate?.(25);
    };
    if (pad) {
      pad.addEventListener('pointerdown', e => { e.preventDefault(); tap(e.timeStamp); }, { signal });
      addEventListener('keydown', e => { if (e.repeat || (e.key !== ' ' && e.key !== 'Enter') || e.target.closest?.('button')) return; e.preventDefault(); tap(e.timeStamp); }, { signal });
      pad.focus({ preventScroll: true });
    }
    place();
    tell.textContent = seat ? `Ti vlečeš ${mySide ? 'desno ▶' : '◀ levo'}` : '';
    for (let i = ctx.from; i < PULLS; i++) {
      box.querySelector('[data-n]').textContent = `Poteg ${i + 1} / ${PULLS}`;
      dots.forEach(d => { delete d.dataset.p; d.style.setProperty('--p', 0); });
      if (word) word.textContent = 'Tapni!';
      if (i === 0) await ctx.count();
      const { all, points } = await ctx.round(i, async ({ loop }) => {
        const on = seat && ctx.playing, t0 = performance.now(), end = 1;
        beats = beatsOf(seed, i); taps = []; from = t0; live = on;
        const last = beats.at[BEATS - 1] + beats.gap / 2;
        let k = 0, rung = 0;
        bench.classList.add('pulling');
        if (!on) tell.textContent = ctx.screen === 'tv' ? 'Vlecite na telefonih!' : 'Vlečejo …';
        await loop(now => {
          const t = (now - t0) * speed;
          while (k < BEATS && t > beats.at[k] + beats.gap / 2) k++;
          if (on && k < BEATS) {
            const left = (beats.at[k] - t) / beats.gap;      // 1 = krog je široko odprt, 0 = zaprt
            ring.style.transform = `scale(${Math.max(end, 1 + Math.min(1, left) * 1.35)})`;
            ring.style.opacity = left > 1 ? 0 : 1; pad.classList.toggle('now', Math.abs(left) < 0.09);
            if (rung <= k && t >= beats.at[k]) { rung = k + 1; sound.own.tone(k === BEATS - 1 ? 620 : 470, 0.07, { gain: 0.1 }); }
          }
          return t >= last;
        }).finally(() => { live = false; });
        ring && (ring.style.opacity = 0); pad?.classList.remove('now');
        return on ? pullPower(beats, taps) : null;
      });
      live = false; bench.classList.remove('pulling');
      points.forEach((p, j) => { sum[j] = Math.round((sum[j] + p) * 10) / 10; });
      place();
      const a = Math.round(points[sides.indexOf(0)]), b = Math.round(points[sides.indexOf(1)]), mine = seat && all[me] != null && ctx.human(me) ? ` · ti ${Math.round(all[me])}` : '';
      tell.textContent = `${a === b ? 'Izenačen poteg' : a > b ? '◀ Levi močneje' : 'Desni močneje ▶'}: ${a} : ${b}${mine}`;
      sound.play('les', 0.6, 0.9); sound.tone(120, 0.45, { type: 'sawtooth', gain: 0.07, to: 85 });
      await ctx.wait(LIVE.reveal);
    }
  },
};
