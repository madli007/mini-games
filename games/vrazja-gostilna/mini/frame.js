/* VRAŽJA GOSTILNA — mini/frame.js: okvir mini iger (razlaga, odštevanje, igra, vrstni red).
   Mini igra izvozi { id, kind, title, how, show, run(ctx) → točke }; kind: 'vzporedna' (vsak meri pri sebi) ali 'skupna' (ena simulacija).
   ctx = { box, players: [{ name, color, skill }], me (sedež igralca ali −1), seed, sound, signal, fast, wait(ms), loop(tick), count() }. */
import { placesOf } from '../engine/game.js';
import { NEUTRAL } from '../engine/bots.js';
import { devilSVG } from '../view/devil.js';
import { COLORS, click, esc, loop, wait } from '../view/util.js';
import * as sound from '../view/sound.js';
import zdravje from './zdravje.js';
import pivo from './pivo.js';
import pladenj from './pladenj.js';

export const GAMES = Object.fromEntries([zdravje, pivo, pladenj].map(g => [g.id, g]));

/** Tabela točk nad igro; vrednost sedeža i je v [data-v="i"]. */
export const scoresHTML = (players, vals, me) => `<div class="scores">${players.map((p, i) => `<div class="${i === me ? 'me' : ''}" style="--c:${p.color}"><span>${esc(p.name)}</span><b data-v="${i}">${vals[i]}</b></div>`).join('')}</div>`;
export const headHTML = title => `<header><span>${title}</span><span data-n></span><button class="ic" data-quit aria-label="Zapusti mini igro">✕</button></header>`;

const rankHTML = (players, places, me, text) => `<ul class="rank">${players.map((_, i) => i).sort((a, b) => places[a] - places[b]).map(i => `<li class="${i === me ? 'me' : ''}" style="--c:${COLORS[i]}"><b>${places[i]}.</b><span>${esc(players[i].name)}</span><span>${text(i)}</span></li>`).join('')}</ul>`;
/** Razglasitev mest v sobi: ms na zaslonu, brez gumba. */
export async function showPlaces(title, players, places, me, ms, signal) {
  const box = document.getElementById('mini');
  box.innerHTML = `<div class="card"><h2>${title}</h2>${rankHTML(players, places, me, () => '')}</div>`;
  box.hidden = false;
  sound.play(places[me] === 1 ? 'zmaga' : 'cin', 0.5);
  try { await wait(ms, signal); } finally { box.hidden = true; box.innerHTML = ''; }
}

/**
 * Odigra mini igro in vrne { scores, places }. players: [{ name, bot }], me = sedež človeka (−1 = sami boti), fast = samodejni preizkus.
 * board = false: brez končne lestvice (v sobi mesta razglasi host, showPlaces).
 * onQuit: klic ob ✕ (igra se prekine šele, ko klicatelj sproži signal).
 */
export async function runMini(id, { players, me = -1, seed, note = '', next = 'Nazaj na ploščo', fast = false, board = true, signal, onQuit }) {
  const g = GAMES[id], box = document.getElementById('mini');
  const own = new AbortController(), stop = () => own.abort();            // pospravi poslušalce tudi po rednem koncu
  signal.addEventListener('abort', stop, { once: true });
  const list = players.map((p, i) => ({ name: p.name, color: COLORS[i], skill: (p.bot || NEUTRAL).skill }));
  const pause = ms => wait(fast ? ms * 0.05 : ms, own.signal);
  const press = async sel => { const b = box.querySelector(sel); b.focus({ preventScroll: true }); await (fast ? pause(300) : click(b, own.signal)); };
  const ctx = { box, players: list, me, seed, sound, signal: own.signal, fast, wait: pause, loop: tick => loop(own.signal, tick), count: () => count(box, pause) };
  box.addEventListener('click', e => { if (e.target.closest('[data-quit]')) onQuit?.(); }, { signal: own.signal });
  box.hidden = false;
  try {
    box.innerHTML = `<div class="card"><button class="ic x" data-quit aria-label="Zapusti mini igro">✕</button><div class="hero">${devilSVG('laugh')}</div><h2>${g.title}</h2><p>${g.how}</p>${note ? `<p><b>${note}</b></p>` : ''}<button class="btn main" data-go>Začni</button></div>`;
    await press('[data-go]');
    sound.unlock();
    const scores = await g.run(ctx), places = placesOf(scores);
    sound.play(places[me] === 1 ? 'zmaga' : 'cin', 0.5);
    if (!board) return { scores, places };
    box.innerHTML = `<div class="card"><h2>${g.title}</h2>${rankHTML(list, places, me, i => (g.show ? g.show(scores[i]) : ''))}<button class="btn main" data-go>${next}</button></div>`;
    await press('[data-go]');
    return { scores, places };
  } finally {
    signal.removeEventListener('abort', stop);
    own.abort();
    box.hidden = true;
    box.innerHTML = '';
  }
}
async function count(box, pause) {
  const el = document.createElement('div');
  el.className = 'count';
  box.append(el);
  for (const n of [3, 2, 1]) { el.textContent = n; sound.tone(440, 0.1); await pause(600); }
  sound.tone(880, 0.25);
  el.remove();
}
