/* OPTIKOVA HIŠA — menu.js: začetni zaslon (nadaljuj, sobe, pravila, nastavitve) in okno ob koncu sobe. */
import { ui } from '../../../shared/hub.js';
import { CAMPAIGN, ROOMS, unlocked } from '../rooms/index.js';
import { hintCount, starsFor } from '../engine/room.js';

export const mmss = ms => `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}`;
export const starsHTML = n => `<span class="oh-stars" role="img" aria-label="Zvezdice: ${n} od 3">${'★'.repeat(n)}<i>${'★'.repeat(3 - n)}</i></span>`;

/** o: { progress, run (soba v teku ali null), test (id preizkusne sobe iz naslova), settings: { muted, calm } } */
export function drawMenu(el, { progress, run, test, settings }) {
  const extra = Object.values(ROOMS).filter(r => r.test && (r.id === test || r.id === run?.room || !CAMPAIGN.some(c => ROOMS[c.id])));
  const row = ({ id, name }, i) => {
    const best = progress.rooms[id], can = unlocked(id, progress.rooms), why = ROOMS[id] ? 'Zaklenjena' : 'V pripravi';
    return `<li><button class="oh-room" data-room="${id}" ${can ? '' : 'disabled'}><span class="oh-n">${i === null ? '•' : i + 1}</span><b>${ui.esc(name)}</b>
      <span>${best ? `${starsHTML(best.stars)} <small>${mmss(best.ms)}</small>` : `<small>${can ? 'Nerešena' : why}</small>`}</span></button></li>`;
  };
  el.innerHTML = `
    <section class="mg-card mg-card--glow mg-cover oh-hero"><div><h1 class="mg-title">Optikova hiša</h1>
      <p>Stari optik Vid je izginil in za sabo zaklenil hišo. Ostala so štiri stekla in vsako pokaže isto sobo drugače.</p></div>
      ${run ? `<button class="mg-btn mg-btn--primary mg-btn--big" data-do="resume">Nadaljuj: ${ui.esc(ROOMS[run.room].name)} · ${mmss(run.ms)}</button>` : ''}</section>
    <section class="mg-card"><h2>Sobe</h2><ul class="oh-rooms">${CAMPAIGN.map(row).join('')}${extra.map(r => row(r, null)).join('')}</ul></section>
    <section class="mg-card"><h2>Kako se igra</h2><ul class="oh-rules">
      <li>Sobo vrtiš s potegom, z dvema prstoma jo približaš. Dotik predmeta ga pokaže od blizu.</li>
      <li>Vsako steklo pokaže nekaj, česar druga ne. Večina ugank potrebuje vsaj dve.</li>
      <li>»Pripni« shrani pogled v beležko, da papirja ne rabiš.</li>
      <li>Čas se samo meri. Zvezdice so odvisne od namigov: brez njih tri, z največ dvema dve.</li>
      <li class="oh-keys">Tipke: 1–4 stekla, puščice in Enter ključavnica, P pripni, B beležka, N namig, Esc nazaj.</li></ul></section>
    <section class="mg-card"><h2>Nastavitve</h2>
      <label class="mg-check"><input type="checkbox" data-set="sound" ${settings.muted ? '' : 'checked'}> Zvok</label>
      <label class="mg-check"><input type="checkbox" data-set="calm" ${settings.calm ? 'checked' : ''}> Manj gibanja</label></section>`;
}

/** Konec sobe; vrne 'next' | 'again' | 'shuffle' | null (na začetek). */
export function finishModal(room, state, ms, next) {
  const n = hintCount(state);
  return ui.modal({
    title: 'Vrata so odprta', dismissible: false,
    html: `<div class="oh-end">${starsHTML(starsFor(n))}<dl><dt>Čas</dt><dd>${mmss(ms)}</dd><dt>Namigi</dt><dd>${n}</dd></dl></div>`,
    actions: [{ label: 'Še enkrat', value: 'again' }, ...(room.test ? [{ label: 'Druge šifre', value: 'shuffle' }] : []), { label: 'Naprej', value: next ? 'next' : null, kind: 'primary' }],
  });
}
