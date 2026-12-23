/* VRAŽJA GOSTILNA — mini/narocilo.js: »Naročilo!« — zapomni si, kaj omizje naroča, in natipkaj v istem vrstnem redu. */
import { FOOD, LENGTHS, ORDERS, TAP, dishAt, ordersOf, prefix, sceneTime, typeTime } from '../engine/narocilo.js';
import { revealOf } from '../engine/minis.js';
import { rng } from '../../../shared/util.js';
import { headHTML, scoresHTML } from './frame.js';
import { sceneRound } from './prizor.js';

export default {
  id: 'narocilo',
  title: 'Naročilo!',
  how: 'Omizje naroča, natakar si zapomni: glej, kaj se zvrsti, in nato <b>natipkaj v istem vrstnem redu</b>. Štirikrat, vsakič ena jed več. Točke so za pravilni začetek, za celo naročilo še dodatek za hitrost.',
  pad: 'Naročilo glej na TV-ju, natipkaj ga na telefonu.',
  show: v => `${v} t.`,
  async run(ctx) {
    const { box, players, me, seed, sound, signal, sum } = ctx, orders = ordersOf(seed), dish = k => `<span class="dish">${FOOD[k].icon}</span>`;
    box.innerHTML = `<div class="stage narocilo">${headHTML('Naročilo!')}${scoresHTML(players, sum, me)}<div class="oblak"><b></b><small></small></div><div class="listek" aria-label="Moj listek"></div><div class="left"><i></i></div><p class="tell" role="status"></p>
      <div class="jedi">${FOOD.map((f, k) => `<button type="button" class="jed" data-f="${k}" disabled><span>${f.icon}</span>${f.name}</button>`).join('')}</div></div>`;
    const $ = s => box.querySelector(s), big = $('.oblak b'), under = $('.oblak small'), slip = $('.listek'), tell = $('.tell'), bar = $('.left i'), btns = [...box.querySelectorAll('.jed')], chip = j => $(`[data-v="${j}"]`).parentNode;
    let order = [], typed = [], live = false, last = 0, shown = null;
    const slots = () => { slip.innerHTML = order.map((v, k) => (k < typed.length ? `<i class="${typed[k] === v ? 'ok' : 'bad'}">${dish(typed[k])}</i>` : '<i></i>')).join(''); };
    const tap = k => {
      const now = performance.now();
      if (!live || now - last < TAP) return;
      last = now; typed.push(k); slots();
      const right = order[typed.length - 1] === k;
      if (right) sound.own.tone(520 + typed.length * 90, 0.09); else { sound.own.play('les', 0.6); navigator.vibrate?.(90); }
      if (!right || typed.length === order.length) { live = false; btns.forEach(b => { b.disabled = true; }); }
    };
    const press = k => { const b = btns[k]; tap(k); b.classList.add('hit'); setTimeout(() => b.classList.remove('hit'), 120); };
    $('.jedi').addEventListener('pointerdown', e => { const b = e.target.closest('.jed'); if (b && !b.disabled) { e.preventDefault(); press(+b.dataset.f); } }, { signal });
    $('.jedi').addEventListener('click', e => { const b = e.target.closest('.jed'); if (b && e.detail === 0) press(+b.dataset.f); }, { signal });      // tipkovnica in bralnik zaslona
    addEventListener('keydown', e => { if (!e.repeat && e.key >= '1' && e.key <= String(FOOD.length)) press(+e.key - 1); }, { signal });
    for (let i = ctx.from; i < ORDERS; i++) {
      const r = rng(`${seed}:kdaj:${i}`), when = players.map(() => 1300 + r() * typeTime(i) * 0.5);
      order = orders[i]; typed = []; live = false; shown = null;
      $('[data-n]').textContent = `${i + 1} / ${ORDERS}`;
      players.forEach((_, j) => chip(j).classList.remove('chose'));
      btns.forEach(b => { b.disabled = true; }); slip.innerHTML = order.map(() => '<i></i>').join(''); slip.classList.remove('all');
      bar.style.width = '100%'; big.textContent = ''; under.textContent = `Jedi: ${LENGTHS[i]}`; tell.textContent = 'Poslušaj naročilo …';
      if (i === 0) await ctx.count();
      const { all, points } = await sceneRound(ctx, i, {
        time: sceneTime(i), limit: typeTime(i), think: j => when[j],
        scene(t) {
          const k = dishAt(i, t), key = `${ctx.screen === 'krmilnik'}:${k}`;
          if (key === shown) return;
          shown = key;
          if (ctx.screen === 'krmilnik') { big.textContent = '📺'; under.textContent = 'Naročilo glej na TV-ju'; return; }
          big.innerHTML = k < 0 ? '' : dish(order[k]); under.textContent = k < 0 ? '' : FOOD[order[k]].name;
          if (k >= 0) sound.tone(380 + order[k] * 70, 0.12);
        },
        open(on) { live = on; last = 0; big.textContent = '✍️'; under.textContent = ''; btns.forEach(b => { b.disabled = !on; }); tell.textContent = on ? 'Kaj so naročili? Po vrsti!' : ctx.screen === 'tv' ? 'Natipkajte na telefonih!' : 'Vsi tipkajo …'; sound.tone(880, 0.12); },
        answer(t, done) { bar.style.width = `${Math.max(0, 100 - t / typeTime(i) * 100)}%`; done.forEach((d, j) => chip(j).classList.toggle('chose', d)); if (done[me] && typed.length) tell.textContent = prefix(order, typed) === order.length ? 'Vse prav! Čakam druge …' : 'Napačna jed. Čakam druge …'; },
        value: () => (typed.length && !live ? typed : null), partial: () => typed,
      });
      live = false; btns.forEach(b => { b.disabled = true; }); bar.style.width = '0';
      slip.innerHTML = order.map(v => `<i class="ok">${dish(v)}</i>`).join(''); slip.classList.add('all');
      big.textContent = '🧾'; under.textContent = 'Naročili so:';
      points.forEach((p, j) => { sum[j] += all[j] == null ? 0 : p; $(`[data-v="${j}"]`).innerHTML = `${sum[j]}<small>${all[j] == null ? '' : `${prefix(order, all[j].slice(1))}/${order.length}`}</small>`; chip(j).classList.remove('chose'); });
      const mine = me >= 0 && ctx.human(me) && all[me] ? prefix(order, all[me].slice(1)) : null, whole = players.filter((_, j) => all[j] && prefix(order, all[j].slice(1)) === order.length).length;
      tell.textContent = mine == null ? `Celo naročilo: ${whole} od ${players.length}` : mine === order.length ? `Vse prav! +${points[me]}` : mine ? `Pravilnih od začetka: ${mine}. +${points[me]}` : 'Gost je dobil nekaj čisto drugega.';
      if (mine === order.length) sound.own.play('cekini', 0.6, 1.1); else sound.play('cin', 0.5);
      await ctx.wait(revealOf('narocilo'));
    }
  },
};
