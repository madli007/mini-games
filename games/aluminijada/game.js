/* ALUMINIJADA — game.js: vstop in meni (dva obrata na eni napravi). URL: ?debug=1 drsniki, trki, preskok poteze; ?offline=1. */
import { hub, ui } from '../../shared/hub.js';
import * as S from '../../shared/storage.js';
import { OBRATI, OBRAT } from './data/obrati.js';
import { B, B0 } from './data/balance.js';
import { KAKOVOST, VRSTNI } from './view/kakovost.js';

const $ = s => document.querySelector(s), DEBUG = new URLSearchParams(location.search).has('debug');
await hub.init({ gameId: 'aluminijada' });
ui.header({ title: 'Aluminijada' });

const saved = S.load('aluminijada:nastavitve', {}) || {};
const set = { a: OBRAT[saved.a] ? saved.a : 'llt', b: OBRAT[saved.b] ? saved.b : 'pcp', units: [1, 2, 3, 4].includes(saved.units) ? saved.units : 3, tTurn: [30, 45, 60].includes(saved.tTurn) ? saved.tTurn : 45, zvok: saved.zvok !== false, kakovost: KAKOVOST[saved.kakovost] ? saved.kakovost : 'samo' };
const shrani = () => S.save('aluminijada:nastavitve', set);
if (set.a === set.b) set.b = OBRATI.find(o => o.id !== set.a).id;
let game = null;

function menu() {
  game?.destroy(); game = null;
  document.body.classList.remove('al-on'); $('#play').classList.add('mg-hidden'); $('#menu').classList.remove('mg-hidden');
  const team = k => `<div class="al-pick" role="radiogroup" aria-label="Obrat ${k === 'a' ? 1 : 2}">${OBRATI.map(o => `<button type="button" role="radio" aria-checked="${set[k] === o.id}" data-k="${k}" data-v="${o.id}" style="--c:${o.barva}" ${set[k === 'a' ? 'b' : 'a'] === o.id ? 'disabled' : ''} title="${ui.esc(o.polno)}: ${ui.esc(o.opis)}"><span aria-hidden="true">${o.znak}</span> ${ui.esc(o.ime)}</button>`).join('')}</div>`;
  const opt = (k, list, f) => `<div class="mg-tabs">${list.map(v => `<button type="button" class="mg-tab" aria-selected="${set[k] === v}" data-k="${k}" data-v="${v}">${f(v)}</button>`).join('')}</div>`;
  $('#menu').innerHTML = `
    <section class="mg-card mg-card--glow al-hero"><h1 class="mg-title">Aluminijada</h1><p>Letne igre med obrati. Pomeri, upoštevaj veter in razstreli tla pod nasprotniki. Kdor pade v vodo, je izločen.</p></section>
    <section class="mg-card"><h2 class="mg-title">Dva na eni napravi</h2>
      <div class="mg-grid mg-grid--2"><div><span class="mg-label">1. ekipa</span>${team('a')}</div><div><span class="mg-label">2. ekipa</span>${team('b')}</div></div>
      <div class="mg-grid mg-grid--2"><div><span class="mg-label">Kovinarjev na ekipo</span>${opt('units', [1, 2, 3, 4], v => v)}</div><div><span class="mg-label">Čas poteze</span>${opt('tTurn', [30, 45, 60], v => v + ' s')}</div></div>
      <div><span class="mg-label">Kakovost slike</span>${opt('kakovost', ['samo', ...VRSTNI], v => (v === 'samo' ? 'Samodejno' : KAKOVOST[v].ime))}</div>
      <button type="button" class="mg-btn mg-btn--primary mg-btn--big mg-btn--block" id="go">Začni tekmo</button></section>
    <section class="mg-card"><h2 class="mg-title">Upravljanje</h2>
      <div class="mg-grid mg-grid--2 al-help"><div><b>Tipkovnica in miška</b><ul><li><kbd>A</kbd> <kbd>D</kbd> ali <kbd>←</kbd> <kbd>→</kbd> hoja</li><li><kbd>Enter</kbd> ali <kbd>W</kbd> skok, dvakrat visok skok</li><li><kbd>↑</kbd> <kbd>↓</kbd> ali miška: namerjanje</li><li>drži <kbd>preslednico</kbd> za moč in spusti</li><li>ali z miško potegni v smer strela, nato klikni</li><li><kbd>Q</kbd> ali desni klik: orožje, <kbd>T</kbd>: vžigalnik</li><li>kolesce in vlečenje z desnim gumbom: pogled</li></ul></div>
      <div><b>Telefon</b><ul><li>gumbi levo: hoja in skok</li><li>potegni po polju: smer in moč strela</li><li>▲ ▼ in + −: fina nastavitev, nato »Ogenj«</li><li>dva prsta: pogled in povečava</li></ul><b>Kljuka (vrv)</b><ul><li>← → niha, ↑ ↓ krajša in daljša, skok spusti</li><li>do 5 pripetij zapored, dokler se ne dotakneš tal</li></ul></div></div></section>`;
  $('#go').addEventListener('click', start);
}
$('#menu').addEventListener('click', e => {
  const b = e.target.closest('[data-k]'); if (!b) return;
  const { k, v } = b.dataset; set[k] = k === 'units' || k === 'tTurn' ? +v : v;
  shrani(); const y = scrollY; menu(); scrollTo(0, y);
});

let nalaga = false;
async function start() {
  if (nalaga) return;
  nalaga = true;
  const go = $('#go'); if (go) { go.disabled = true; go.textContent = 'Pripravljam bojišče …'; }
  let Tekma;
  // Three.js pride s CDN šele ob začetku tekme, zato meni dela tudi brez njega
  try { ({ Tekma } = await import('./play/tekma.js')); } catch (e) { console.error(e); }
  nalaga = false;
  if (!Tekma) { ui.toast('Prikaza ni bilo mogoče naložiti. Preveri povezavo in osveži stran.'); if (go) { go.disabled = false; go.textContent = 'Začni tekmo'; } return; }
  game?.destroy(); game = null;
  document.body.classList.add('al-on'); $('#menu').classList.add('mg-hidden'); $('#play').classList.remove('mg-hidden');
  try {
    game = new Tekma({ map: 'm1', teams: [set.a, set.b], units: set.units, tTurn: set.tTurn, seed: DEBUG ? new URLSearchParams(location.search).get('seme') || 'debug' : crypto.getRandomValues(new Uint32Array(1))[0] }, { exit: menu, again: start, nastavi: (k, v) => { set[k] = v; shrani(); } }, { debug: DEBUG, zvok: set.zvok, kakovost: set.kakovost });
  } catch (e) { console.error(e); menu(); ui.toast('Ta naprava ne podpira prikaza WebGL.'); return; }
  if (DEBUG) { debugPanel(); window.alu = game; }
}

/** ?debug=1: drsniki za fiziko (spremenijo B v živo), preskok poteze. */
function debugPanel() {
  const el = $('#debug'), R = { walk: [20, 120], g: [200, 800], jumpV: [120, 300], jumpVx: [20, 140], highV: [150, 360], airA: [0, 400], ropeSwing: [60, 700], ropeReel: [40, 300], ropeV: [200, 800], ropeMax: [120, 500], windA: [0, 30], knockBounce: [0, 0.8] };
  el.classList.remove('mg-hidden');
  el.innerHTML = `<details><summary>Fizika</summary>${Object.entries(R).map(([k, [a, b]]) => `<label>${k} <output>${B[k]}</output><input type="range" min="${a}" max="${b}" step="${b <= 1 ? 0.01 : 1}" value="${B[k]}" data-b="${k}"></label>`).join('')}<button type="button" data-a="skip">Preskoči potezo</button><button type="button" data-a="reset">Ponastavi</button><button type="button" data-a="copy">Izpiši spremembe</button></details>`;
  el.oninput = e => { const k = e.target.dataset.b; B[k] = +e.target.value; e.target.previousElementSibling.textContent = e.target.value; };
  el.onclick = e => {
    const a = e.target.dataset.a;
    if (a === 'skip') game.vnos.cmd({ k: 'konec' });
    if (a === 'reset') { Object.assign(B, B0); debugPanel(); }
    if (a === 'copy') console.log(JSON.stringify(Object.fromEntries(Object.entries(B).filter(([k, v]) => v !== B0[k]))));
  };
}
menu();
