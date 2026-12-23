/* VRAŽJA GOSTILNA — view/tv.js: samo za TV: besedilo ob potezi, podelitev od zadnjega do prvega z najboljšimi trenutki, gumbi le ob premiku miške. */
import { ui } from '../../../shared/hub.js';
import { KINDS, marks } from '../engine/marks.js';
import { standings } from '../engine/game.js';
import { ITEMS, shopOf } from '../engine/items.js';
import { best } from '../engine/moments.js';
import { PODIUM } from '../engine/tempo.js';
import { itemHTML } from '../art/pictures.js';
import { devilHTML } from './devil.js';
import * as sound from './sound.js';
import { COLORS, Quit, esc, wait } from './util.js';

/** Kaj izbira igralec na potezi; črke so iste kot na njegovem telefonu. */
export function turnText(s, name) {
  const who = `<b>${esc(name)}</b>`, m = marks(s);
  if (s.phase === 'fork') return `${who} izbira pot: <b>${m.map(o => o.mark).join(' ali ')}</b>`;
  if (s.phase === 'power') return `${who} spreminja ploščo<span class="legend">${Object.entries(KINDS).map(([k, t]) => [t, m.filter(o => o.kind === k).map(o => o.mark).join(' ')]).filter(o => o[1]).map(([t, l]) => `<span>${t} <b>${l}</b></span>`).join('')}</span>`;
  if (s.phase === 'shop') return `${who} izbira pri pultu<span class="legend">${shopOf(s).map(k => `<span>${itemHTML(k, ITEMS[k])} ${ITEMS[k].name} <b>${ITEMS[k].price}</b></span>`).join('')}</span>`;
  if (s.phase === 'roll' && m.length) return `Na potezi: ${who}<span class="legend"><span>${ITEMS.sod.icon} sod lahko zapre <b>${m.map(o => o.mark).join(' ')}</b></span></span>`;
  return s.phase === 'bet' ? `${who} premišljuje o ponudbi` : s.phase === 'duel' ? `${who} izbira nasprotnika` : `Na potezi: ${who}`;
}

/** Podelitev v #over: vrstni red od zadnjega do prvega, nato trenutki. Konča se po PODIUM.stay ali s klikom oziroma tipko. */
export async function podium(s, list, moments, show, signal) {
  const box = document.getElementById('over'), pl = standings(s), order = list.map((_, i) => i).sort((a, b) => pl[a] - pl[b]), top = best(moments);
  box.innerHTML = `<div class="podium"><div class="p-devil">${devilHTML('laugh')}</div><h2>Kdo gre domov?</h2>
    <ul class="rank">${order.map(i => `<li class="hide${pl[i] === 1 ? ' win' : ''}" data-i="${i}" style="--c:${COLORS[i]}"><b>${pl[i]}.</b><span>${ui.who(list[i].who, 'sm', { title: false, link: false })}</span><span>🗝${s.players[i].keys} 🪙${s.players[i].coins}</span></li>`).join('')}</ul>
    <div class="p-best hide">${top.length ? `<h3>Vrag si je zapomnil</h3><ul>${top.map(m => `<li>${m.icon} <span>${esc(m.text)} <small>(krog ${m.round})</small></span></li>`).join('')}</ul>` : ''}<p>Nova runda: vsi se kmalu vrnemo v lobby.</p></div></div>`;
  show('over');
  await wait(PODIUM.first, signal);
  for (const i of order.slice().reverse()) {
    box.querySelector(`[data-i="${i}"]`).classList.remove('hide');
    if (pl[i] === 1) { sound.play('zmaga'); box.querySelector('.p-devil').innerHTML = devilHTML('beaten'); } else sound.play('cin', 0.5);
    await wait(PODIUM.each, signal);
  }
  const won = order.filter(i => pl[i] === 1).map(i => list[i].name);
  box.querySelector('h2').textContent = won.length > 1 ? `Domov gredo: ${won.join(', ')}` : `Domov gre ${won[0]}!`;
  box.querySelector('.p-best').classList.remove('hide');
  await new Promise((res, rej) => {
    const t = setTimeout(res, PODIUM.stay), key = e => { if (e.key === ' ' || e.key === 'Enter') res(); };
    box.addEventListener('click', res, { once: true, signal });
    addEventListener('keydown', key, { signal });
    signal.addEventListener('abort', () => { clearTimeout(t); rej(new Quit()); }, { once: true });
  });
}

/** Na TV-ju so gumbi vidni samo 2,5 s po premiku miške. */
export function mouseButtons() {
  let t = 0;
  addEventListener('pointermove', () => { document.body.classList.add('vg-mouse'); clearTimeout(t); t = setTimeout(() => document.body.classList.remove('vg-mouse'), 2500); });
}
