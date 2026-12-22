/* VRAŽJA GOSTILNA — mini/frame.js: okvir mini iger (razlaga, odštevanje, igra, vrstni red). Mini igra = { title, how, run(ctx) → točke }. */
import { placesOf } from '../rules/game.js';
import { STYLE } from '../rules/bots.js';
import { COLORS } from '../view/board.js';
import { devilSVG } from '../view/devil.js';
import * as sound from '../view/sound.js';
import zdravje from './zdravje.js';
import pivo from './pivo.js';
import pladenj from './pladenj.js';

export const GAMES = { zdravje, pivo, pladenj };
const box = document.getElementById('mini');
export const wait = ms => new Promise(r => setTimeout(r, ms));
export const scoresHTML = (names, vals) => `<div class="scores">${names.map((n, i) => `<div style="--c:${COLORS[i]}">${n}<b data-v="${i}">${vals[i]}</b></div>`).join('')}</div>`;

/** Odigra mini igro in vrne mesta. auto = namesto človeka igra bot (samodejni preizkus). */
export async function runMini(id, { names, auto = false, note = '' }) {
  const g = GAMES[id];
  box.hidden = false;
  box.innerHTML = `<div class="card"><div class="hero">${devilSVG('laugh')}</div><h2>${g.title}</h2><p>${g.how}</p>${note ? `<p><b>${note}</b></p>` : ''}<button class="btn main" data-go>Začni</button></div>`;
  const go = box.querySelector('[data-go]');
  go.focus({ preventScroll: true });
  if (auto) await wait(300); else await new Promise(r => go.addEventListener('click', r, { once: true }));
  sound.unlock();
  const ctx = { box, names, auto, rand: Math.random, sound, colors: COLORS, skills: STYLE.map(s => s.skill), count: auto ? async () => {} : count };
  const scores = await g.run(ctx), places = placesOf(scores);
  sound.play(places[0] === 1 ? 'zmaga' : 'cin', 0.5);
  const order = names.map((_, i) => i).sort((a, b) => places[a] - places[b]);
  box.innerHTML = `<div class="card"><h2>${g.title}</h2><ul class="rank">${order.map(i => `<li style="--c:${COLORS[i]}"><b>${places[i]}.</b><span>${names[i]}</span><span>${g.show ? g.show(scores[i]) : ''}</span></li>`).join('')}</ul><button class="btn main" data-go>Nazaj na ploščo</button></div>`;
  const next = box.querySelector('[data-go]');
  next.focus({ preventScroll: true });
  if (auto) await wait(300); else await new Promise(r => next.addEventListener('click', r, { once: true }));
  box.hidden = true;
  box.innerHTML = '';
  return places;
}
async function count() {
  const el = document.createElement('div');
  el.className = 'count';
  box.append(el);
  for (const n of [3, 2, 1]) { el.textContent = n; sound.tone(440, 0.1); await wait(600); }
  sound.tone(880, 0.25);
  el.remove();
}
