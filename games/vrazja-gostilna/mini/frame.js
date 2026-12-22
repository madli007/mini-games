/* VRAŽJA GOSTILNA — mini/frame.js: okvir mini iger: razlaga in »Pripravljen«, igra, mesta; sledi stopnjam iz net/mini.js. Isti za sobo in solo.
   Mini igra izvozi { id, title, how, show(točke), run(ctx) } in ima logiko pod istim id v engine/minis.js. run samo prikazuje in bere vnos.
   ctx = { box, players: [{ name, color }], me (sedež ali −1), playing (ali igram; sicer gledam),
     screen ('tv' = skupni zaslon brez vnosa | 'krmilnik' = telefon, igra je na TV-ju | 'oboje'; med igro se lahko spremeni), delay() (ocena zamika na TV-ju, ms), human(i), skills, seed, sound, signal, speed, wait(ms), loop(tick), count() }
   vzporedna: from, sum (točke dosedanjih krogov), round(i, play({ signal, wait, loop }) → rezultat) → { all (null = izpadel), points }
   skupna:    view() → svet ali null, push(x, y) → ali je sunek uspel */
import { NEUTRAL } from '../engine/bots.js';
import { LOGIC, roundPoints, tally } from '../engine/minis.js';
import { LIVE } from '../engine/tempo.js';
import { createMini } from '../net/mini.js';
import { slow, ticker } from '../net/clock.js';
import { devilSVG } from '../view/devil.js';
import { COLORS, Quit, click, esc, loop, wait } from '../view/util.js';
import * as sound from '../view/sound.js';
import zdravje from './zdravje.js';
import pivo from './pivo.js';
import pladenj from './pladenj.js';

export const GAMES = Object.fromEntries([zdravje, pivo, pladenj].map(g => [g.id, g]));

/** Tabela točk nad igro; vrednost sedeža i je v [data-v="i"]. */
export const scoresHTML = (players, vals, me) => `<div class="scores">${players.map((p, i) => `<div class="${i === me ? 'me' : ''}" style="--c:${p.color}"><span>${esc(p.name)}</span><b data-v="${i}">${vals[i]}</b></div>`).join('')}</div>`;
export const headHTML = title => `<header><span>${title}</span><span data-n></span><button class="ic" data-quit aria-label="Zapusti mini igro">✕</button></header>`;
const AGAIN = 'Pladenj je padel z mize, še enkrat!';

const rankHTML = (players, m, me, show) => `<ul class="rank">${players.map((_, i) => i).sort((a, b) => m.places[a] - m.places[b]).map(i => `<li class="${i === me ? 'me' : ''}" style="--c:${COLORS[i]}"><b>${m.places[i]}.</b><span>${esc(players[i].name)}</span><span>${m.out.includes(i) ? 'izpadel' : show ? show(m.scores[i]) : ''}</span></li>`).join('')}</ul>`;

/** Signal, ki se prekine s starševskim ali sam; off() ga odveže. */
function child(parent) {
  const ac = new AbortController(), stop = () => ac.abort();
  if (parent.aborted) stop(); else parent.addEventListener('abort', stop, { once: true });
  return { signal: ac.signal, off() { parent.removeEventListener('abort', stop); ac.abort(); } };
}

/**
 * Prikazuje mini igro (mini = createMini), dokler je sodnik ne zapre; v solo načinu (next = napis gumba) počaka na gumb in vrne mesta.
 * screen() → glej ctx.screen; delay() → ocena zamika na TV-ju.
 * watch(fn) → odjava: klic ob vsaki spremembi stanja. speed > 1 = samodejni preizkus. onQuit: klic ob ✕ (igra se prekine šele s signalom).
 */
export async function showMini(mini, { watch, players, note = '', next = null, speed = 1, signal, onQuit, screen = () => 'oboje', delay = () => 0 }) {
  const box = document.getElementById('mini'), own = child(signal), subs = new Set(), off = watch(() => subs.forEach(f => f()));
  const list = players.map((p, i) => ({ name: p.name, color: COLORS[i] })), me = mini.seat;
  const until = (ok, sig) => new Promise((res, rej) => {
    const f = () => { if (ok()) { subs.delete(f); res(); } };
    subs.add(f); f();
    sig.addEventListener('abort', () => { subs.delete(f); rej(new Quit()); }, { once: true });
    if (sig.aborted) rej(new Quit());
  });
  box.addEventListener('click', e => { if (e.target.closest('[data-quit]')) onQuit?.(); }, { signal: own.signal });
  box.hidden = false;
  const names = l => l.map(i => esc(list[i].name)).join(', ');

  async function intro(g, _m, sig) {
    box.innerHTML = `<div class="card"><button class="ic x" data-quit aria-label="Zapusti mini igro">✕</button><div class="hero">${devilSVG('laugh')}</div><h2>${g.title}</h2><p>${g.how}</p>${screen() === 'krmilnik' && g.pad ? `<p class="wait">${g.pad}</p>` : ''}${note ? `<p><b>${note}</b></p>` : ''}${me >= 0 ? `<button class="btn main" data-go>${next ? 'Začni' : 'Pripravljen'}</button>` : ''}<p class="wait" data-w role="status"></p></div>`;
    const go = box.querySelector('[data-go]'), w = box.querySelector('[data-w]');
    const paint = () => { const left = Math.max(0, Math.ceil((LIVE.ready - mini.since) / 1000)), l = mini.waiting.filter(i => i !== me); w.innerHTML = next ? '' : `${mini.ok || me < 0 ? l.length ? `Čakamo: <b>${names(l)}</b> · ` : '' : ''}Začetek najkasneje čez ${Math.min(left, LIVE.ready / 1000)} s`; };
    go?.focus({ preventScroll: true });
    go?.addEventListener('click', () => { sound.unlock(); go.disabled = true; go.textContent = 'Čakam na druge …'; mini.ready(); paint(); }, { signal: sig });
    while (true) { paint(); await wait(400, sig); }
  }
  async function game(g, m, sig) {
    const L = LOGIC[m.id], again = m.k > 0;
    const ctx = {
      box, players: list, me, seed: m.seed, sound, signal: sig, speed, get playing() { return mini.playing; }, get screen() { return screen(); }, delay, human: i => m.play.includes(i), skills: players.map(p => (p.bot || NEUTRAL).skill),
      wait: ms => wait(ms / speed, sig), loop: tick => loop(sig, tick), count: () => count(box, ms => wait(ms / speed, sig), LIVE.delay - mini.since),
      from: m.round, sum: L.rounds ? tally(m.id, m.seed, m.res, list.length) : null,
      async round(i, play) {
        const st = child(sig), past = () => !mini.m || mini.m.round > i;
        if (!past()) {
          const mine = play({ signal: st.signal, wait: ms => wait(ms / speed, st.signal), loop: tick => loop(st.signal, tick) }).then(x => { if (x != null) mini.submit(i, x); });
          mine.catch(() => {});                              // prekinjen krog ni napaka; druge javi race spodaj
          await Promise.race([mine.then(() => until(past, st.signal)), until(past, st.signal)]).finally(st.off);
        } else st.off();
        if (!mini.m) throw new Quit();
        const all = mini.m.res[i];
        return { all, points: roundPoints(m.id, m.seed, i, all) };
      },
      view: mini.view, push: mini.push,
    };
    const badge = document.createElement('div');
    badge.className = 'badge'; badge.setAttribute('role', 'status');
    const paint = () => { const t = again && mini.since < 3500 ? AGAIN : me >= 0 && !mini.playing && mini.m?.stage === 'igra' ? 'Gledaš do konca mini igre.' : ''; badge.textContent = t; badge.hidden = !t; };
    const run = g.run(ctx);
    box.append(badge); paint();
    const t = setInterval(paint, 500);
    try { await run; await until(() => false, sig); } finally { clearInterval(t); }
  }
  async function places(g, m, sig) {
    sound.play(m.places[me] === 1 ? 'zmaga' : 'cin', 0.5);
    box.innerHTML = `<div class="card"><h2>${g.title}</h2>${rankHTML(list, m, me, g.show)}${next ? `<button class="btn main" data-go>${next}</button>` : ''}</div>`;
    if (!next) { await until(() => false, sig); return; }
    const go = box.querySelector('[data-go]');
    go.focus({ preventScroll: true });
    await (speed > 1 ? wait(300 / speed, sig) : click(go, sig));
    return true;
  }
  try {
    while (mini.m) {
      const m = mini.m, { mid, stage } = m, st = child(own.signal), show = { uvod: intro, igra: game, izid: places }[stage](GAMES[m.id], m, st.signal);
      show.catch(() => {});
      try { if (await Promise.race([show, until(() => mini.m?.mid !== mid || mini.m.stage !== stage, own.signal)])) return m.places; } finally { st.off(); }
    }
    return null;
  } finally { own.off(); off(); box.hidden = true; box.innerHTML = ''; }
}
/** 3, 2, 1; left = ms do začetka (kdor izve pozno, dobi krajše odštevanje). */
async function count(box, pause, left = LIVE.delay) {
  const el = document.createElement('div');
  el.className = 'count';
  box.append(el);
  for (const n of [3, 2, 1]) { if (left < (n - 0.5) * LIVE.delay / 3) continue; el.textContent = n; sound.tone(440, 0.1); await pause(LIVE.delay / 3); }
  sound.tone(880, 0.25);
  el.remove();
}

/**
 * Mini igra na tej napravi proti botom; vrne { places }. players: [{ name, bot }], me = sedež človeka (−1 = sami boti).
 * bad = { lag, loss }: sodnik je na navidezni drugi napravi, da se preizkusi občutek v sobi.
 */
export async function runMini(id, { players, me = -1, seed, note, next = 'Nazaj na ploščo', speed = 1, bad = null, signal, onQuit }) {
  const t0 = performance.now(), now = () => (performance.now() - t0) * speed, subs = new Set(), tell = () => subs.forEach(f => f());
  const skills = () => players.map(p => (p.bot || NEUTRAL).skill), humans = () => (me >= 0 ? [me] : []);
  const make = (lead, seat, send, onChange) => createMini({ now, send, lead: () => lead, seat: () => seat, skills, humans, onChange });
  let mini, host;
  if (!bad) mini = host = make(true, me, () => {}, tell);
  else {
    mini = make(false, me, (type, p) => { const s = JSON.stringify(p); slow(bad, () => host.receive(me, JSON.parse(s))); }, tell);
    host = make(true, -1, (type, p) => { const s = JSON.stringify(p); slow(bad, () => (type === 'pos' ? mini.absorb : mini.take)(JSON.parse(s))); }, () => {});
  }
  host.open({ at: 0, id, seed, since: 0 });
  if (bad) mini.take(JSON.parse(JSON.stringify(host.wire())));
  const ticks = ticker(() => { host.tick(); if (bad) mini.tick(); }, 33);
  try { return { places: await showMini(mini, { watch: f => { subs.add(f); return () => subs.delete(f); }, players, note, next, speed, signal, onQuit }) }; } finally { ticks.stop(); }
}
