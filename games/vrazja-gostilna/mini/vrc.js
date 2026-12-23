/* VRAŽJA GOSTILNA — mini/vrc.js: »Grabi vrč!« — vsak na skrivaj izbere vrč, vsi se razkrijejo hkrati; enaka izbira se polije. */
import { GRABS, GRAB_MS, GRAB_REVEAL, grabTimes, mugsFor } from '../engine/vrc.js';
import { rng } from '../../../shared/util.js';
import { mugSVG } from '../view/board.js';
import { letter } from '../view/util.js';
import { headHTML, scoresHTML } from './frame.js';

export default {
  id: 'vrc',
  title: 'Grabi vrč!',
  how: n => `Na skrivaj izberi vrč. Dobiš toliko točk, kolikor piše na njem, a samo, če si <b>edini</b>: če ga hočeta dva, se polije. ${n === 2 ? '<b>Zvijača za dva:</b> kdor izbere natanko enega manj od nasprotnika, izpije oba! ' : ''}Zadnji krog šteje dvojno.`,
  pad: 'Vrč izberi na telefonu, razkritje glej na TV-ju.',
  show: v => `${v} t.`,
  async run(ctx) {
    const { box, players, me, seed, sound, signal, speed, sum } = ctx, V = mugsFor(players.length), nums = Array.from({ length: V }, (_, k) => k + 1);
    box.innerHTML = `<div class="stage">${headHTML('Grabi vrč!')}${scoresHTML(players, sum, me)}<div class="vrci" style="--k:${V / 2}">${nums.map(v => `<button type="button" class="vrc" data-g="${v}" aria-label="Vrč ${v}"><svg viewBox="-5 -7 12 12.500" aria-hidden="true">${mugSVG('#e9b949', String(v))}</svg><span class="who"></span><b class="res"></b></button>`).join('')}</div><div class="left"><i></i></div><p class="tell" role="status"></p></div>`;
    const mugs = nums.map(v => box.querySelector(`[data-g="${v}"]`)), tell = box.querySelector('.tell'), bar = box.querySelector('.left i'), chip = j => box.querySelector(`[data-v="${j}"]`).parentNode;
    let pick = null, open = false;
    const grab = v => { if (!open || pick || !mugs[v - 1]) return; pick = v; mugs[v - 1].classList.add('mine'); sound.own.play('korak', 0.7); navigator.vibrate?.(30); };
    box.querySelector('.vrci').addEventListener('click', e => { const b = e.target.closest('[data-g]'); if (b) grab(+b.dataset.g); }, { signal });
    addEventListener('keydown', e => { if (!e.repeat && e.key >= '1' && e.key <= String(V)) grab(+e.key); }, { signal });
    for (let i = ctx.from; i < GRABS; i++) {
      const double = grabTimes(i) > 1, r = rng(`${seed}:kdaj:${i}`), when = players.map(() => 900 + r() * 3500);     // boti se »odločajo«, izbira pa je znana šele na koncu
      box.querySelector('[data-n]').textContent = `${i + 1} / ${GRABS}${double ? ' · dvojno!' : ''}`;
      mugs.forEach(b => { b.className = 'vrc'; b.disabled = true; b.querySelector('.who').innerHTML = b.querySelector('.res').textContent = ''; });
      players.forEach((_, j) => chip(j).classList.remove('chose'));
      bar.style.width = '100%'; tell.textContent = double ? 'Zadnji krog šteje dvojno!' : '';
      if (i === 0) await ctx.count();
      const { all, points } = await ctx.round(i, async ({ loop }) => {
        const on = me >= 0 && ctx.playing, t0 = performance.now();
        pick = null; open = on;
        mugs.forEach(b => { b.disabled = !on; });
        await loop(now => {
          const t = (now - t0) * speed, got = ctx.got();
          bar.style.width = `${Math.max(0, 100 - t / GRAB_MS * 100)}%`;
          players.forEach((_, j) => chip(j).classList.toggle('chose', j === me && on ? !!pick : ctx.human(j) ? got.includes(j) : t > when[j]));
          tell.textContent = !on ? (ctx.screen === 'tv' ? `Izbirajte na telefonih!${double ? ' Šteje dvojno!' : ''}` : 'Vsi izbirajo …') : pick ? 'Izbrano. Čakam druge …' : `Kateri vrč bo samo tvoj?${double ? ' Šteje dvojno!' : ''}`;
          return !!pick || t >= GRAB_MS;
        });
        open = false; mugs.forEach(b => { b.disabled = true; });
        return on ? pick || 0 : null;                       // 0 = brez izbire, brez točk
      });
      open = false; bar.style.width = '0';
      let spilt = 0;
      mugs.forEach((b, k) => {
        const who = players.map((_, j) => j).filter(j => all[j] === k + 1), won = who.find(j => points[j] > 0);
        b.disabled = true; b.classList.toggle('mine', all[me] === k + 1);
        b.classList.add(who.length > 1 ? 'spill' : won != null ? 'got' : who.length ? 'stolen' : 'free');
        b.querySelector('.who').innerHTML = who.map(j => `<i style="--c:${players[j].color}">${letter(players[j].name)}</i>`).join('');
        b.querySelector('.res').textContent = who.length > 1 ? 'Polito!' : won != null ? `+${points[won]}` : who.length ? 'Izpit!' : '';
        if (who.length > 1) spilt++;
      });
      points.forEach((p, j) => { sum[j] += all[j] == null ? 0 : p; box.querySelector(`[data-v="${j}"]`).textContent = sum[j]; chip(j).classList.remove('chose'); });
      const my = me >= 0 && ctx.human(me) ? all[me] : null, best = points.indexOf(Math.max(...points));
      tell.textContent = my == null ? (spilt ? 'Polito! Vrag se smeji.' : `Največ dobi ${players[best].name}: +${points[best]}`) : !my ? 'Brez izbire ni pijače.' : points[me] > my * grabTimes(i) ? `Izpiješ oba! +${points[me]}` : points[me] ? `Samo tvoj! +${points[me]}` : all.filter(v => v === my).length > 1 ? 'Polito! Nihče ne dobi nič.' : 'Nasprotnik je vzel enega manj in izpil oba!';
      if (spilt) { sound.play('les', 0.8, 0.8); sound.laugh(); } else { sound.play('cin', 0.7); sound.tone(660, 0.12, { at: 0.1 }); sound.tone(880, 0.18, { at: 0.22 }); }
      if (my != null) { if (points[me]) sound.own.play('cekini', 0.6, 1.1); else navigator.vibrate?.(90); }
      await ctx.wait(GRAB_REVEAL);
    }
  },
};
