/* VRAŽJA GOSTILNA — view/board.js: plošča v SVG (miza, sveče, poti s smerjo, klet, most, sod, ključ, vrčki do 8 gostov) in animacije na njej. */
import { BRIDGES, NODES, edges } from '../engine/board.js';
import { fieldCoins } from '../engine/game.js';
import { COLORS, esc, letter } from './util.js';

const $ = id => document.getElementById(id);
const SIGN = { pult: '⌂', plus: '+3', minus: '−3', stava: '?', dvoboj: '⚔', pivo: '🍺' };
const CELLAR = [17, 18, 19];
const f = v => +v.toFixed(2);
let at = [], keyAt = -1;                                   // polje vsakega vrčka in ključa

/* ------------------------------------------------------------ risbe */
export const mugSVG = (c, ch = '') => `<ellipse cx=".6" cy="3.7" rx="4" ry="1.1" fill="#0004"/><path d="M2.6-1.6h1.6q1.3 0 1.3 1.6T4.2 1.8H2.6" fill="none" stroke="#2a160c" stroke-width="1.9"/><path d="M2.6-1.6h1.6q1.3 0 1.3 1.6T4.2 1.8H2.6" fill="none" stroke="${c}" stroke-width=".8"/><rect x="-2.9" y="-3" width="5.8" height="6.4" rx=".9" fill="${c}" stroke="#2a160c" stroke-width=".6"/><rect x="-2.3" y="-2.4" width="1" height="5.2" rx=".5" fill="#fff" opacity=".45"/><path d="M-3.3-2.6q0-2 1.9-1.7Q0-5.8 1.3-4.3q2.2-.2 2 1.7z" fill="#fffaf0" stroke="#2a160c" stroke-width=".5"/><text y=".7" style="font-size:4.4px" fill="#2a160c">${esc(ch)}</text>`;
const candle = (x, y, d) => `<g transform="translate(${x} ${y})"><circle r="15" fill="url(#cg)" class="glow" style="animation-delay:${d}s"/><ellipse cy="3.4" rx="4.4" ry="1.6" fill="#1a0d06" opacity=".6"/><ellipse cy="2.8" rx="3.7" ry="1.4" fill="#b98a35" stroke="#2a160c" stroke-width=".4"/><path d="M-1.7-2.4h3.4v5q-1.7.9-3.4 0z" fill="#fff3d2" stroke="#8a6a3a" stroke-width=".35"/><path d="M-1.7-2.4q.4 2.6 1 .4z" fill="#e2cfa0"/><path class="flame" style="animation-delay:${d}s" d="M0-7.4q2.2 2.9.9 4.5-.9.9-1.8 0Q-2-4.6 0-7.4z" fill="#ffb52e"/><path d="M0-5.4q1 1.5.4 2.3-.4.4-.8 0Q-.9-4 0-5.4z" fill="#fff6c9"/></g>`;
const mid = ([a, b], k = 0.5) => ({ x: NODES[a].x + (NODES[b].x - NODES[a].x) * k, y: NODES[a].y + (NODES[b].y - NODES[a].y) * k });
const len = ([a, b]) => Math.hypot(NODES[b].x - NODES[a].x, NODES[b].y - NODES[a].y);
const deg = ([a, b]) => Math.atan2(NODES[b].y - NODES[a].y, NODES[b].x - NODES[a].x) * 180 / Math.PI;
const line = (e, cls) => { const g = 4.6 / len(e), p = mid(e, g), q = mid(e, 1 - g); return `<path class="${cls}" d="M${f(p.x)} ${f(p.y)}L${f(q.x)} ${f(q.y)}"/>`; };
/** Puščice v smeri hoje; na daljši poti sta dve. */
const arrows = (e, back) => (len(e) > 17 ? [0.42, 0.62] : [0.52]).map(k => { const p = mid(e, k); return `<path class="arrow" d="M-1.5-1.9L1.5 0-1.5 1.9-.6 0z" transform="translate(${f(p.x)} ${f(p.y)}) rotate(${f(deg(e) + (back ? 180 : 0))})"/>`; }).join('');
function bridge(e) {
  const l = len(e) - 8.4, h = l / 2, p = mid(e), n = Math.round(l / 1.9);
  return `<g transform="translate(${f(p.x)} ${f(p.y)}) rotate(${f(deg(e))})"><rect x="${f(-h)}" y="-1.6" width="${f(l)}" height="6" rx="1" fill="#0005"/><rect x="${f(-h)}" y="-2.7" width="${f(l)}" height="5.4" fill="#b98042"/>${Array.from({ length: n + 1 }, (_, i) => `<path d="M${f(-h + i * l / n)}-2.7v5.4" stroke="#6b3f1d" stroke-width=".45"/>`).join('')}<path d="M${f(-h - 0.6)}-3h${f(l + 1.2)}M${f(-h - 0.6)} 3h${f(l + 1.2)}" stroke="#4f2b12" stroke-width="1.1" stroke-linecap="round"/>${[-h, h].map(x => [-3, 3].map(y => `<circle cx="${f(x)}" cy="${y}" r="1.1" fill="#d9a463" stroke="#3a1f0d" stroke-width=".4"/>`).join('')).join('')}</g>`;
}
const barrel = e => { const p = mid(e); return `<g transform="translate(${f(p.x)} ${f(p.y)})"><ellipse cx=".6" cy="4.6" rx="4.6" ry="1.4" fill="#0005"/><path d="M-3-4.4h6q1.8 4.4 0 8.8h-6q-1.8-4.4 0-8.8z" fill="#9a5c2a" stroke="#2a160c" stroke-width=".7"/><path d="M-1-4.4q-.7 4.4 0 8.8M1-4.4q.7 4.4 0 8.8" fill="none" stroke="#5f3414" stroke-width=".4"/><path d="M-3.6-2.2h7.2M-3.6 2.2h7.2" stroke="#2f2f38" stroke-width="1.1"/><path d="M-1.9-1.9L1.9 1.9M1.9-1.9L-1.9 1.9" stroke="#ff5b3f" stroke-width="1.3" stroke-linecap="round"/></g>`; };
const KEY = `<g class="rays"><path d="${Array.from({ length: 8 }, (_, i) => { const a = i * Math.PI / 4, b = a + 0.2; return `M0 0L${f(Math.cos(a - 0.2) * 8.5)} ${f(Math.sin(a - 0.2) * 8.5)}L${f(Math.cos(b) * 8.5)} ${f(Math.sin(b) * 8.5)}z`; }).join('')}" fill="#ffe36b" opacity=".55"/></g><path d="M-2 4.4h4L0 7.4z" fill="#c8321f"/><circle r="5.1" fill="#fff6cf" stroke="#c8321f" stroke-width="1.1"/><g transform="rotate(-38) scale(1.18)"><circle cx="-1.9" r="1.45" fill="none" stroke="#a8740c" stroke-width="1.05"/><path d="M-.4 0h3.5M2-.1v1.7M3.1-.1v1.3" fill="none" stroke="#a8740c" stroke-width="1.05"/></g>`;
const brick = Array.from({ length: 5 }, (_, r) => Array.from({ length: 11 }, (_, c) => `<rect x="${f(27 + c * 6 + (r % 2) * 3)}" y="${f(39 + r * 5.4)}" width="5.2" height="4.6" rx=".7"/>`).join('')).join('');

/** Nariše vso ploščo; s = stanje partije. */
export function drawBoard(s) {
  at = s.players.map(p => p.pos);
  $('board').innerHTML = `<defs>
  <radialGradient id="pg" cx=".5" cy=".42" r=".75"><stop offset="0" stop-color="#fbeec9"/><stop offset=".7" stop-color="#e3c78d"/><stop offset="1" stop-color="#b98f52"/></radialGradient>
  <radialGradient id="cg"><stop offset="0" stop-color="#ffd36b" stop-opacity=".75"/><stop offset=".45" stop-color="#ff9d2e" stop-opacity=".22"/><stop offset="1" stop-color="#ff9d2e" stop-opacity="0"/></radialGradient>
  <linearGradient id="wg" x2="0" y2="1"><stop offset="0" stop-color="#7a4726"/><stop offset="1" stop-color="#4a2813"/></linearGradient>
  <linearGradient id="ck" x2="0" y2="1"><stop offset="0" stop-color="#3b3447"/><stop offset="1" stop-color="#221c2c"/></linearGradient>
  <radialGradient id="vg" cx=".5" cy=".45" r=".72"><stop offset=".62" stop-color="#1a0b04" stop-opacity="0"/><stop offset="1" stop-color="#1a0b04" stop-opacity=".5"/></radialGradient>
  <clipPath id="cc"><path d="M80 40q3 6-1 13-10 3-20 7-14 4-25 7-9-1-7-10 2-7 11-8 9-3 17-5 12-5 25-4z"/></clipPath></defs>
  <rect x=".5" y="1.5" width="99" height="90" rx="5" fill="#1c0d06"/><rect x=".5" y="-4.5" width="99" height="93.5" rx="5" fill="url(#wg)" stroke="#2a160c"/>
  <path d="M1 14h98M1 32.500h98M1 51h98M1 69.500h98" stroke="#3a1e0d" stroke-width=".7"/><path d="M14 23q18-3 34 0t40-1M9 61q22 3 44 0t38 1M20 4q20 2 44-1" fill="none" stroke="#3a1e0d" stroke-width=".3" opacity=".7"/>
  <path d="M4 5Q30 1 52 3t44 1q2.500 40 0 81-46 2-92 0Q2 44 4 5z" transform="translate(.8 1.800)" fill="#0006"/>
  <path d="M4 3Q30-1 52 1t44 1q2.500 42 0 83-46 2-92 0Q2 43 4 3z" fill="url(#pg)" stroke="#94693a" stroke-width=".6"/>
  <circle cx="64" cy="67" r="4.500" fill="none" stroke="#b98a4c" stroke-width=".9" opacity=".35"/>
  <text x="37" y="40.500" style="font:italic 700 5px Georgia,serif" fill="#8c1d10" opacity=".8">Vražja gostilna</text>
  <g><path d="M80 40q3 6-1 13-10 3-20 7-14 4-25 7-9-1-7-10 2-7 11-8 9-3 17-5 12-5 25-4z" fill="url(#ck)" stroke="#5f5470" stroke-width="1"/><g clip-path="url(#cc)" fill="#4d4460" opacity=".55">${brick}</g><path d="M80 40q3 6-1 13-10 3-20 7-14 4-25 7-9-1-7-10 2-7 11-8 9-3 17-5 12-5 25-4z" fill="none" stroke="#120d18" stroke-width="1.600" opacity=".5"/><text x="65" y="46" style="font:italic 700 3.400px Georgia,serif" fill="#cbb8e6" transform="rotate(-14 65 46)">klet</text></g>
  <g id="edges"></g>${NODES.map((n, i) => `<g class="node${CELLAR.includes(i) ? ' deep' : ''}"><circle cx="${n.x + 0.4}" cy="${n.y + 1.1}" r="5.200" fill="#0005"/><circle id="nd${i}" class="t t-${n.t}" cx="${n.x}" cy="${n.y}" r="5"/><path d="M${n.x - 3.4} ${n.y - 2.2}a4.100 4.100 0 0 1 6.800 0" fill="none" stroke="#fff" stroke-width=".8" stroke-linecap="round" opacity=".45"/><text id="sg${i}" x="${n.x}" y="${n.y + 0.2}" ${n.t === 'pult' ? 'style="font-size:8px"' : ''} fill="${n.t === 'pult' || n.t === 'pivo' ? '#2a160c' : '#fff'}">${SIGN[n.t]}</text></g>`).join('')}
  ${candle(7.5, 11, 0)}${candle(94, 85, -0.7)}<rect x=".5" y="-4.500" width="99" height="93.500" rx="5" fill="url(#vg)" pointer-events="none"/>
  <g id="barrel"></g><g id="pieces">${s.players.map(p => `<g class="piece" id="pc${p.id}"><g><circle class="ring" r="5.600"/>${mugSVG(COLORS[p.id], letter(p.name))}</g></g>`).join('')}</g>
  <g id="key"><g>${KEY}</g></g><g id="picks"></g><g id="pops"></g>`;
  sync(s);
}
export function drawLinks(s) {
  const b = BRIDGES[s.bridge], all = edges(s), back = s.rule === 'rikverc', deep = e => CELLAR.includes(e[0]) && CELLAR.includes(e[1]);
  $('edges').innerHTML = all.filter(e => e !== b).map(e => line(e, 'road') + line(e, 'path' + (deep(e) ? ' deep' : ''))).join('') + bridge(b) + `<g class="${back ? 'back' : ''}">${all.map(e => arrows(e, back)).join('')}</g>`;
  $('barrel').innerHTML = s.barrel ? barrel(s.barrel) : '';
  NODES.forEach((n, i) => {                                // Obrnjena gostilna: polja pokažejo, kar res prinesejo
    const d = fieldCoins(s, n.t);
    if (!d) return;
    $('sg' + i).textContent = d > 0 ? SIGN.plus : SIGN.minus;
    $('nd' + i).setAttribute('class', `t t-${d > 0 ? 'plus' : 'minus'}`);
  });
}

/* ------------------------------------------------------------ vrčki in ključ */
/** Razpored k vrčkov okoli polja: [{ x, y, z }]; oznaka polja ostane vidna, ob ključu so vsi spodaj. */
export function slots(k, withKey = false) {
  const z = k <= 2 ? 1 : k <= 4 ? 0.88 : k <= 6 ? 0.76 : 0.66, gap = 7.6 * z;
  const top = withKey || k <= 3 ? k : Math.ceil(k / 2);
  const rows = withKey ? (k <= 4 ? [k] : [Math.ceil(k / 2), Math.floor(k / 2)]) : [top, k - top].filter(Boolean);
  const y = withKey ? [6.2, 6.2 + 8.4 * z] : [-5.4, 6.2];
  return rows.flatMap((n, r) => Array.from({ length: n }, (_, i) => ({ x: (i - (n - 1) / 2) * gap, y: y[r], z })));
}
const move = (el, x, y, z = 1) => { el.style.transform = `translate(${f(x)}px, ${f(y)}px) scale(${z})`; };
function arrange() {
  for (const n of new Set(at)) {
    const ids = at.flatMap((v, i) => (v === n ? [i] : [])), sl = slots(ids.length, n === keyAt);
    const wide = Math.max(...sl.map(o => Math.abs(o.x) + 4 * o.z)), x = Math.max(wide + 1, Math.min(99 - wide, NODES[n].x));
    ids.forEach((id, k) => move($('pc' + id), x + sl[k].x, NODES[n].y + sl[k].y, sl[k].z));
  }
  if (keyAt >= 0) move($('key'), NODES[keyAt].x, NODES[keyAt].y - 9.4);
}
export const placeKey = n => { keyAt = n; arrange(); };
export function hop(id, n) {
  const el = $('pc' + id);
  el.classList.remove('hop'); void el.getBoundingClientRect(); el.classList.add('hop');
  at[id] = n;
  arrange();
}
export function setTurn(id) {
  document.querySelectorAll('.piece').forEach(e => e.classList.toggle('turn', e.id === 'pc' + id));
  if (id >= 0 && $('pieces').lastChild !== $('pc' + id)) $('pieces').append($('pc' + id));
}
export function sync(s) { drawLinks(s); at = s.players.map(p => p.pos); placeKey(s.chest); }
/** Hitrost prehodov (1 = običajno). */
export const setPace = k => $('board').style.setProperty('--pace', k);

/* ------------------------------------------------------------ napisi, izbire, kocka */
/** Lebdeč napis nad poljem. */
export function pop(n, text, good) {
  const t = document.createElementNS('http://www.w3.org/2000/svg', 'text');
  t.setAttribute('class', 'pop'); t.setAttribute('x', Math.max(12, Math.min(88, NODES[n].x))); t.setAttribute('y', Math.max(14, NODES[n].y - 7)); t.setAttribute('fill', good ? '#2f7d22' : '#c8321f'); t.textContent = text;
  $('pops').append(t);
  setTimeout(() => t.remove(), 1100);
}
/** Predmet (znak) poleti s polja na polje: nakup, uporaba proti drugemu. */
export function fly(from, to, icon, ms = 700) {
  const t = document.createElementNS('http://www.w3.org/2000/svg', 'text'), a = NODES[from], b = NODES[to], up = Math.min(a.y, b.y) - 14;
  t.setAttribute('class', 'fly'); t.textContent = icon;
  $('pops').append(t);
  const at = (x, y, k) => `translate(${f(x)}px, ${f(y)}px) scale(${k})`;
  t.animate([{ transform: at(a.x, a.y - 7, 0.5) }, { transform: at((a.x + b.x) / 2, Math.max(4, up), 1.5) }, { transform: at(b.x, b.y - 7, 1) }], { duration: ms, easing: 'ease-in-out', fill: 'forwards' });
  setTimeout(() => t.remove(), ms + 250);
}
/** Tapljive oznake A, B, C na poljih (številka) ali poteh ([od, do]); brez onPick so samo za gledanje (TV). */
export function showPicks(list, onPick = () => {}) {
  $('picks').innerHTML = list.map((o, i) => { const p = Array.isArray(o.at) ? mid(o.at) : NODES[o.at]; return `<g class="pick" data-i="${i}"><circle class="hit" cx="${p.x}" cy="${p.y}" r="8"/><circle class="dot" cx="${p.x}" cy="${p.y}" r="5.4"/><text x="${p.x}" y="${p.y + 0.2}">${o.mark}</text></g>`; }).join('');
  $('picks').onclick = e => { const g = e.target.closest('.pick'); if (g) onPick(+g.dataset.i); };
}
export const hidePicks = () => { $('picks').innerHTML = ''; };
const PIPS = [[4], [0, 8], [0, 4, 8], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]];
export const dieHTML = (v, bad = false) => `<div class="die${bad ? ' bad' : ''}" role="img" aria-label="${v}">${Array.from({ length: 9 }, (_, i) => `<i class="${PIPS[v - 1].includes(i) ? '' : 'no'}"></i>`).join('')}</div>`;
