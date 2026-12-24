/* ALUMINIJADA — game.js: vstop — meni (play/meni.js), začetek tekme ali vadbe. URL: ?debug=1 drsniki, trki, preskok poteze; ?offline=1; ?room=KODA; ?zamik=ms&izguba=% slabo omrežje za preizkus sobe. */
import { hub, ui } from '../../shared/hub.js';
import * as S from '../../shared/storage.js';
import { B, B0 } from './data/balance.js';
import { KAKOVOST } from './view/kakovost.js';
import { Meni } from './play/meni.js';
import { drugo, nakljucna } from './play/karta.js';
import { izberiKarto } from './play/nastavitve.js';
import { beri, oznaka } from './data/maps/index.js';
import { createSoba } from './net/soba.js';
import { slaboOmrezje } from './net/ura.js';

const $ = s => document.querySelector(s), DEBUG = new URLSearchParams(location.search).has('debug');
await hub.init({ gameId: 'aluminijada' });
ui.header({ title: 'Aluminijada' });

const saved = S.load('aluminijada:nastavitve', {}) || {};
// starejši zapis (faza 02) je imel samo dva obrata: a in b
const set = { solo: saved.solo || null, tekma: saved.tekma || (saved.a ? { ekipe: [{ obrat: saved.a }, { obrat: saved.b }] } : null), vadba: saved.vadba || null, zvok: saved.zvok !== false, zvokKrm: ['opozorila', 'vse', 'nic'].includes(saved.zvokKrm) ? saved.zvokKrm : 'opozorila', gumbi: saved.gumbi === true, kakovost: KAKOVOST[saved.kakovost] ? saved.kakovost : 'samo' };
const shrani = () => S.save('aluminijada:nastavitve', set);
let game = null, zadnja = null, izbira = 'auto';

const meni = new Meni($('#menu'), { esc: ui.esc, set, shrani, tekma: (cfg, k) => { izbira = k; start(cfg); }, vadba: (cfg, k) => { izbira = k; start(cfg); }, obvesti: t => ui.toast(t), ustvariSobo: () => soba.ustvari(), vSobo: k => soba.pridruzi(k), gost: hub.guest, naprava: hub.device, vloga: v => hub.switchRole(v) });
/** Viden je en sam zaslon: meni, lobby sobe ali igra. */
function zaslon(k) {
  document.body.classList.toggle('al-on', k === 'play'); for (const id of ['menu', 'soba', 'play']) $('#' + id).classList.toggle('mg-hidden', id !== k);
}
// na TV-ju se gumbi lobbyja pokažejo ob premiku miške
if (hub.tvView()) { let t = 0; addEventListener('pointermove', e => { if (!e.movementX && !e.movementY) return; document.body.classList.add('al-mis'); clearTimeout(t); t = setTimeout(() => document.body.classList.remove('al-mis'), 6000); }); }
const nastavi = (k, v) => { set[k] = v; shrani(); };
const soba = createSoba({ el: $('#soba'), zaslon, meni: () => menu(), moznosti: () => ({ zvok: set.zvok, zvokKrm: set.zvokKrm, gumbi: set.gumbi, kakovost: set.kakovost, debug: DEBUG, nastavi }), slabo: slaboOmrezje(new URLSearchParams(location.search)) });
function menu() {
  game?.destroy(); game = null;
  zaslon('menu');
  meni.risi();
}

/** Ponovitev tekme: isto ozemlje ali novo iste izbire. */
function znova(novo) {
  if (!novo || !nakljucna(zadnja.map)) return start(zadnja);
  const r = drugo({ map: izbira }); izbira = r.map;
  return start({ ...zadnja, map: oznaka(beri(izberiKarto(r.map, r.seme, 2, 1)).vrsta, beri(zadnja.map).vel, r.seme) });
}
let nalaga = false;
async function start(cfg) {
  if (nalaga) return;
  nalaga = true; zadnja = cfg;
  const go = $('#go'), napis = go?.textContent; if (go) { go.disabled = true; go.textContent = 'Pripravljam bojišče …'; }
  let Tekma;
  // Three.js pride s CDN šele ob začetku tekme, zato meni dela tudi brez njega
  try { ({ Tekma } = await import('./play/tekma.js')); } catch (e) { console.error(e); }
  nalaga = false;
  if (!Tekma) { ui.toast('Prikaza ni bilo mogoče naložiti. Preveri povezavo in osveži stran.'); if (go) { go.disabled = false; go.textContent = napis; } return; }
  game?.destroy(); game = null;
  zaslon('play');
  try {
    game = new Tekma({ ...cfg, seed: DEBUG ? new URLSearchParams(location.search).get('seme') || 'debug' : crypto.getRandomValues(new Uint32Array(1))[0] }, { exit: menu, again: znova, nastavi }, { debug: DEBUG, zvok: set.zvok, kakovost: set.kakovost });
  } catch (e) { console.error(e); menu(); ui.toast('Tekme ni bilo mogoče začeti. Naprava mora podpirati WebGL.'); return; }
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
const koda = hub.roomFromUrl();
if (koda) soba.pridruzi(koda);
