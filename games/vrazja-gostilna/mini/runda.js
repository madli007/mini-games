/* VRAŽJA GOSTILNA — mini/runda.js: »Še eno rundo?« — račun na hišo raste, vrag pa lahko vsak hip zaloputne vrata; pravočasno tapni »Grem domov«. */
import { NIGHTS, SHOW, SHUT, STAYED, billAt, botNight, nightOf, nightTimes } from '../engine/runda.js';
import { devilHTML } from '../view/devil.js';
import { headHTML, scoresHTML } from './frame.js';

/** Znaki pred vrati; na pogled ni jasno, kateri je pravi. */
const SIGNS = [['angry', 'Vrag pogleda proti vratom …'], ['sly', 'Tečaji zaškripajo …'], ['shout', 'Vrag vstane od mize …']];
const DOOR = '<svg viewBox="0 0 120 160" aria-hidden="true"><rect x="4" y="4" width="112" height="156" rx="8" fill="#5b3216"/><rect x="16" y="16" width="88" height="144" fill="#26406b"/><circle cx="82" cy="40" r="11" fill="#ffe9a8"/><path d="M16 160V118q22-16 44-6t44-8v56z" fill="#1c5a3a"/><path d="M50 160q4-24 20-38l8 4q-10 16-8 34z" fill="#c9a26a"/><g class="krilo"><rect x="16" y="16" width="88" height="144" fill="#8c4f22"/><path d="M38 16v144M60 16v144M82 16v144" stroke="#5b3216" stroke-width="3"/><path d="M16 46h88M16 126h88" stroke="#2a160c" stroke-width="7"/><circle cx="93" cy="90" r="5" fill="#e9b949"/></g></svg>';
export default {
  id: 'runda',
  title: 'Še eno rundo?',
  how: 'Vrag časti in račun raste. Tapni <b>Grem domov</b>, da odneseš znesek na računu. Ko vrag <b>zaloputne vrata</b>, ostanejo vsi, ki so še notri, brez vsega. Včasih se prej izda, včasih pa samo straši. Štirje krogi, zadnji šteje dvojno.',
  pad: 'Račun glej kjerkoli, domov greš na telefonu.',
  show: v => `${v} t.`,
  async run(ctx) {
    const { box, players, me, seed, sound, signal, sum } = ctx, seat = me >= 0;
    box.innerHTML = `<div class="stage runda">${headHTML('Še eno rundo?')}${scoresHTML(players, sum, me)}<div class="prizor"><div class="vrag"></div><div class="racun"><small>Na računu</small><b>0</b><i></i></div><div class="duri">${DOOR}</div></div>
      <p class="tell" role="status"></p>${seat ? '<button type="button" class="domov" disabled>Grem domov</button>' : ''}</div>`;
    const $ = s => box.querySelector(s), tell = $('.tell'), bill = $('.racun b'), note = $('.racun i'), devil = $('.vrag'), door = $('.duri'), go = $('.domov'), chip = j => $(`[data-v="${j}"]`).parentNode;
    let leave = () => {}, mood = '';
    const face = m => { if (m !== mood) { mood = m; devil.innerHTML = devilHTML(m); } };
    face('laugh');
    if (go) {
      go.addEventListener('pointerdown', e => { e.preventDefault(); leave(e.timeStamp); }, { signal });
      go.addEventListener('click', e => leave(e.timeStamp), { signal });           // tipkovnica in bralniki zaslona; po dotiku je odhod že zapisan
      addEventListener('keydown', e => { if (e.repeat || (e.key !== ' ' && e.key !== 'Enter') || e.target.closest?.('button')) return; e.preventDefault(); leave(e.timeStamp); }, { signal });
    }
    for (let i = ctx.from; i < NIGHTS; i++) {
      const { slam, signs } = nightOf(seed, i), twice = nightTimes(i) > 1, bots = players.map((_, j) => (ctx.human(j) ? null : botNight(seed, i, j, ctx.skills[j], players.length)));
      let t = 0, shut = false, left = null, shown = -1, sign = -1, hush = 0;
      const show = v => { const n = billAt(v) * nightTimes(i); if (n === shown) return; shown = n; bill.textContent = n; };
      const bang = () => { shut = true; door.classList.add('shut'); face('laugh'); sound.play('les', 1, 0.55); sound.tone(90, 0.4, { type: 'square', gain: 0.12, to: 40 }); sound.laugh(); };
      $('[data-n]').textContent = `Krog ${i + 1} / ${NIGHTS}${twice ? ' · dvojno!' : ''}`;
      door.classList.remove('shut'); box.querySelector('.stage').classList.remove('konec'); note.textContent = ''; face('laugh'); show(0);
      players.forEach((_, j) => chip(j).classList.remove('chose', 'caught'));
      tell.textContent = twice ? 'Zadnji krog šteje dvojno!' : '';
      if (go) { go.disabled = true; go.textContent = 'Grem domov'; }
      if (i === ctx.from && !ctx.from) await ctx.count();
      const { all, points } = await ctx.round(i, ({ loop }) => new Promise((res, rej) => {
        const on = seat && ctx.playing, t0 = performance.now() - (i === ctx.from && ctx.late > 1000 ? ctx.late / ctx.speed : 0);
        if (go) go.disabled = !on;
        if (!on) res(null);
        leave = at => {
          const ms = Math.round((at - t0) * ctx.speed);
          if (!on || left != null || shut || ms < 1 || ms >= slam) return;
          left = ms; go.disabled = true; go.textContent = `Odneseš ${billAt(ms) * nightTimes(i)}`;
          chip(me).classList.add('chose'); sound.own.play('cekini', 0.7); navigator.vibrate?.(30);
          res(ms);                                         // krog teče naprej, dokler ga sodnik ne zapre
        };
        loop(now => {
          t = Math.min(slam, (now - t0) * ctx.speed);
          const got = ctx.got(), tv = ctx.screen === 'tv', out = players.map((_, j) => (j === me && on ? left != null : bots[j] == null ? got.includes(j) : bots[j] !== STAYED && t >= bots[j]));
          show(t);
          if (!shut) players.forEach((_, j) => chip(j).classList.toggle('chose', out[j]));
          // TV zamuja, zato ne kaže ne znakov ne vrat, dokler sodnik kroga ne zapre
          if (!tv && !shut) {
            const k = signs.findLastIndex(s => s.t <= t);
            if (k > sign) { sign = k; hush = signs[k].t + 900; face(SIGNS[signs[k].kind][0]); tell.textContent = SIGNS[signs[k].kind][1]; sound.own.tone(210, 0.35, { type: 'sawtooth', gain: 0.05, to: 150 }); }
            if (t > hush) { face('laugh'); hush = Infinity; }
            if (hush === Infinity || sign < 0) tell.textContent = left != null ? 'Na varnem. Kdo si upa ostati?' : on ? 'Še eno rundo?' : 'Kdo bo ostal predolgo?';
            if (t >= slam) { bang(); if (go) go.disabled = true; tell.textContent = on && left == null ? 'Tresk! Ostaneš brez vsega.' : 'Tresk! Vrata so zaprta.'; if (on && left == null) navigator.vibrate?.(200); }
          } else if (tv) tell.textContent = 'Na telefonu tapnite »Grem domov«, preden vrag zapre vrata!';
          if (on && left == null && (now - t0) * ctx.speed >= slam + SHUT) res(STAYED);
          return false;
        }).catch(rej);
      }));
      leave = () => {};
      if (go) go.disabled = true;
      // vsi so odšli ali pa je sodnik krog zaprl prej: pokaži, kdaj bi se vrata zaprla
      const began = performance.now(), from = t;
      if (!shut) tell.textContent = left != null ? 'Na varnem. Kdaj se zaprejo vrata?' : 'Kdaj se zaprejo vrata?';
      if (!shut) await ctx.loop(now => { const f = Math.min(1, (now - began) * ctx.speed / 700); t = from + (slam - from) * f; show(t); return f >= 1; });
      if (!shut) bang();
      box.querySelector('.stage').classList.add('konec');
      points.forEach((p, j) => { sum[j] += p; $(`[data-v="${j}"]`).innerHTML = `${sum[j]}<small>${all[j] == null ? '' : p ? `+${p}` : '✕'}</small>`; chip(j).classList.toggle('chose', p > 0); chip(j).classList.toggle('caught', !p); });
      const best = Math.max(...points), who = players.filter((_, j) => points[j] === best).map(p => p.name), mine = seat && ctx.human(me) && all[me] != null;
      note.textContent = `Vrata po ${(slam / 1000).toFixed(1).replace('.', ',')} s`;
      tell.textContent = mine ? (points[me] ? (points[me] === best ? `Najboljši odhod: +${best}` : `Odneseš ${points[me]}, največ ${who[0]}: ${best}`) : 'Tresk! Ostaneš brez vsega.') : best ? `Največ odnese ${who[0]}: +${best}` : 'Vsi so ostali notri!';
      await ctx.wait(Math.max(0, SHOW - (performance.now() - began) * ctx.speed));
    }
  },
};
