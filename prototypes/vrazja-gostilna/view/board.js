/* VRAŽJA GOSTILNA — view/board.js: plošča v SVG (poti, most, sod, ključ, vrčki gostov) in animacije na njej. */
import { BRIDGES, NODES, edges } from '../rules/board.js';
export const COLORS = ['#ffd23f', '#4de1ff', '#ff7fc0', '#8be36b'];
const $ = id => document.getElementById(id);
const SIGN = { pult: '⌂', plus: '+3', minus: '−3', stava: '?', dvoboj: '⚔', pivo: '🍺' };
const OFF = [[-3.1, -4.2], [3.1, -4.2], [-3.1, 1.6], [3.1, 1.6]];
export const mugSVG = (c, letter = '') => `<path d="M2.6-1.6h1.6q1.3 0 1.3 1.6T4.2 1.8H2.6" fill="none" stroke="#2a160c" stroke-width="1"/><rect x="-2.9" y="-3" width="5.8" height="6.4" rx=".8" fill="${c}" stroke="#2a160c" stroke-width=".6"/><path d="M-3.3-2.6q0-2 1.9-1.7Q0-5.8 1.3-4.3q2.2-.2 2 1.7z" fill="#fffaf0" stroke="#2a160c" stroke-width=".5"/><text y=".7" style="font-size:3.8px" fill="#2a160c">${letter}</text>`;
const mid = ([a, b], k = 0.5) => ({ x: NODES[a].x + (NODES[b].x - NODES[a].x) * k, y: NODES[a].y + (NODES[b].y - NODES[a].y) * k });
const ln = ([a, b], cls) => { const p = mid([a, b], 0.13), q = mid([a, b], 0.87); return `<path class="${cls}" d="M${p.x} ${p.y}L${q.x} ${q.y}"/>`; };
const move = (el, x, y) => { el.style.transform = `translate(${x}px, ${y}px)`; };

export function drawBoard(s) {
  $('board').innerHTML = `<defs><radialGradient id="pg"><stop offset="0" stop-color="#f7e6bb"/><stop offset="1" stop-color="#d9b97c"/></radialGradient></defs>
  <rect x=".5" y=".5" width="99" height="87" rx="4" fill="#5b321b" stroke="#2a160c"/><path d="M1 22h98M1 44h98M1 66h98" stroke="#3f210f" stroke-width=".5"/>
  <path d="M3 5Q30 1 52 3t44 1q2 40 0 80-46 2-92 0Q1 44 3 5z" fill="url(#pg)" stroke="#a37b45" stroke-width=".6"/>
  <circle cx="47" cy="68" r="7" fill="none" stroke="#b98a4c" stroke-width="1.2" opacity=".45"/><circle cx="24" cy="46" r="6" fill="none" stroke="#b98a4c" stroke-width="1" opacity=".35"/>
  <text x="42" y="43" style="font:italic 700 4.4px Georgia,serif" fill="#8c1d10" opacity=".75">Vražja gostilna</text>
  <g id="edges"></g>${NODES.map((n, i) => `<g class="node"><circle class="t-${n.t}" cx="${n.x}" cy="${n.y}" r="5"/><text x="${n.x}" y="${n.y + 0.2}" fill="${n.t === 'pult' || n.t === 'pivo' ? '#2a160c' : '#fff'}">${SIGN[n.t]}</text></g>`).join('')}
  <g id="barrel"></g><g id="pieces">${s.players.map(p => `<g class="piece" id="pc${p.id}"><g><circle class="ring" r="5.4"/>${mugSVG(COLORS[p.id], p.name[0])}</g></g>`).join('')}</g>
  <g id="key"><g><circle r="5.2" cy="-8" fill="#fff3c4" stroke="#c8321f" stroke-width="1"/><path d="M-2.6-8a1.7 1.7 0 1 1 .01.1M.7-8h3M2.5-8v1.7M3.6-8v1.3" fill="none" stroke="#a8740c" stroke-width="1.1"/><path d="M-1.6-3.2h3.2L0-.6z" fill="#c8321f"/></g></g><g id="picks"></g><g id="pops"></g>`;
  sync(s);
}
export function drawLinks(s) {
  const b = BRIDGES[s.bridge];
  $('edges').innerHTML = edges(s).filter(e => e !== b).map(e => ln(e, 'path')).join('') + ln(b, 'bridge') + ln(b, 'bridge2') + edges(s).map(e => { const a = mid(e, 0.55), r = Math.atan2(NODES[e[1]].y - NODES[e[0]].y, NODES[e[1]].x - NODES[e[0]].x) * 180 / Math.PI + (s.rule === 'rikverc' ? 180 : 0); return `<path d="M-1-1.4L1.2 0-1 1.4" transform="translate(${a.x} ${a.y}) rotate(${r})" fill="none" stroke="#5b321b" stroke-width=".9"/>`; }).join('');
  if (s.barrel) { const p = mid(s.barrel); $('barrel').innerHTML = `<g transform="translate(${p.x} ${p.y})"><rect x="-3.6" y="-4.2" width="7.2" height="8.4" rx="2" fill="#8d5426" stroke="#2a160c" stroke-width=".7"/><path d="M-3.6-1.9h7.2M-3.6 1.9h7.2" stroke="#2a160c" stroke-width="1"/></g>`; } else $('barrel').innerHTML = '';
}
export const placePiece = (id, n) => move($('pc' + id), NODES[n].x + OFF[id][0], NODES[n].y + OFF[id][1]);
export const placeKey = n => move($('key'), NODES[n].x, NODES[n].y - 2);
export function hop(id, n) { const el = $('pc' + id); el.classList.remove('hop'); void el.getBoundingClientRect(); el.classList.add('hop'); placePiece(id, n); }
export function setTurn(id) { document.querySelectorAll('.piece').forEach(e => e.classList.toggle('turn', e.id === 'pc' + id)); if (id >= 0) $('pieces').append($('pc' + id)); }
export function sync(s) { drawLinks(s); s.players.forEach(p => placePiece(p.id, p.pos)); placeKey(s.chest); }
/** Lebdeč napis nad poljem. */
export function pop(n, text, good) {
  const t = document.createElementNS('http://www.w3.org/2000/svg', 'text');
  t.setAttribute('class', 'pop'); t.setAttribute('x', Math.max(12, Math.min(88, NODES[n].x))); t.setAttribute('y', Math.max(14, NODES[n].y - 7)); t.setAttribute('fill', good ? '#2f7d22' : '#c8321f'); t.textContent = text;
  $('pops').append(t);
  setTimeout(() => t.remove(), 1100);
}
/** Tapljive oznake A, B, C na poljih (številka) ali poteh ([od, do]). */
export function showPicks(list, onPick) {
  $('picks').innerHTML = list.map((o, i) => { const p = Array.isArray(o.at) ? mid(o.at) : NODES[o.at]; return `<g class="pick" data-i="${i}"><circle cx="${p.x}" cy="${p.y}" r="5.4"/><text x="${p.x}" y="${p.y + 0.2}">${o.mark}</text></g>`; }).join('');
  $('picks').onclick = e => { const g = e.target.closest('.pick'); if (g) onPick(+g.dataset.i); };
}
export const hidePicks = () => { $('picks').innerHTML = ''; };
const PIPS = [[4], [0, 8], [0, 4, 8], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]];
export const dieHTML = (v, bad = false) => `<div class="die${bad ? ' bad' : ''}" role="img" aria-label="${v}">${Array.from({ length: 9 }, (_, i) => `<i class="${PIPS[v - 1].includes(i) ? '' : 'no'}"></i>`).join('')}</div>`;
