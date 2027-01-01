/* OPTIKOVA HIŠA — menu.js: začetni zaslon (nadaljuj, sobe, pravila, nastavitve) in okno ob koncu sobe. */
import { ui } from '../../../shared/hub.js';
import { postaviMeni } from '../../../shared/meni.js';
import { chapterPic, endPic } from '../art/pictures.js';
import { CAMPAIGN, ROOMS, chapterOf, unlocked } from '../rooms/index.js';
import { SHARDS, countShards, isWhole } from '../rooms/shards.js';
import { choiceOf, hintCount, starsFor } from '../engine/room.js';
import { HINT_MS } from '../daily/attempt.js';
import { LENS } from '../view/lenses.js';

export const mmss = ms => `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}`;
/** Čas do nove dnevne sobe: »5 h 12 min«. */
export const hhmm = ms => { const m = Math.max(1, Math.ceil(ms / 60000)); return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60} min`; };
export const starsHTML = n => `<span class="oh-stars" role="img" aria-label="Zvezdice: ${n} od 3">${'★'.repeat(n)}<i>${'★'.repeat(3 - n)}</i></span>`;

/* Prerez hiše: notranjost sob, streha in klet; zaklenjene sobe so v temi (CSS). */
const INSIDE = {
  trgovina: '<path d="M20 58h62v28H20zM12 53h78v6H12z" fill="#7a4b2c"/><rect x="106" y="18" width="34" height="46" fill="#e4ddc8"/><path d="M112 27h22M114 36h18M116 45h14M118 54h10" stroke="#2a1a12" stroke-width="4"/><circle cx="52" cy="41" r="9" fill="#e0432a" stroke="#c79a45" stroke-width="3"/><path d="M52 50v4" stroke="#c79a45" stroke-width="3"/>',
  delavnica: '<path d="M14 60h70v6H14zM20 66h6v22h-6zM72 66h6v22h-6z" fill="#6b5138"/><circle cx="48" cy="44" r="13" fill="#b9b4aa"/><circle cx="48" cy="44" r="4" fill="#c79a45"/><path d="M96 30h52v5H96z" fill="#8a5a36"/><path d="M102 14h12v16h-12zM121 19h20v11h-20z" fill="#69757b"/><circle cx="122" cy="62" r="15" fill="none" stroke="#c79a45" stroke-width="6" stroke-dasharray="6 4"/>',
  otroska: '<path d="M16 60h58v18H16zM16 44h6v44h-6zM68 54h6v34h-6z" fill="#6b4a5a"/><path d="M98 86c10-14 34-14 44 0M106 78V58h22v20" fill="none" stroke="#8a5a36" stroke-width="5"/><circle cx="96" cy="26" r="9" fill="#8d2f2a"/>',
  jedilnica: '<path d="M24 56h112v7H24zM36 63h6v25h-6zM118 63h6v25h-6z" fill="#7a4b2c"/><path d="M80 0v18M62 26a18 10 0 0 1 36 0z" stroke="#c79a45" stroke-width="3" fill="#c79a45"/><path d="M44 50h14M73 50h14M102 50h14" stroke="#e4ddc8" stroke-width="4"/>',
  temnica: '<path d="M8 22c44 14 98 14 144 0" fill="none" stroke="#b9a98f" stroke-width="2"/><path d="M34 29h20v26H34zM70 32h20v26H70zM106 29h20v26h-20z" fill="#d9cbb2"/><path d="M12 70h136v18H12z" fill="#5c4236"/><path d="M20 62h34v9H20zM63 62h34v9H63zM106 62h34v9h-34z" fill="#7f8d8f"/><circle cx="80" cy="9" r="8" fill="#ff4a30"/>',
  kurilnica: '<rect x="16" y="24" width="50" height="64" rx="16" fill="#59666b"/><rect x="27" y="58" width="28" height="18" rx="3" fill="#ff8a3a"/><path d="M41 24V0M66 40h40V8h48M106 40v26h46" fill="none" stroke="#c79a45" stroke-width="6"/><circle cx="106" cy="40" r="10" fill="#8d2f2a"/><circle cx="134" cy="66" r="8" fill="#8d2f2a"/>',
  klet: '<path d="M14 88V52a22 22 0 0 1 44 0v36zM66 88V52a22 22 0 0 1 44 0v36zM118 88V60a18 18 0 0 1 36 0v28z" fill="#6b4630"/>',
  arhiv: '<path d="M14 12h132v5H14zM14 40h132v5H14zM14 68h132v5H14z" fill="#7a5a3a"/><path d="M22 20h8v20h-8zM36 20h8v20h-8zM58 20h8v20h-8zM88 48h8v20h-8zM102 48h8v20h-8zM124 48h8v20h-8z" fill="#8fb0b8"/>',
  trgovina74: '<path d="M0 0h160v92H0z" fill="#8a4f22"/><path d="M12 0v92M36 0v92M60 0v92M84 0v92M108 0v92M132 0v92M156 0v92" stroke="#a8652c" stroke-width="7"/><path d="M20 58h62v34H20zM12 53h78v6H12z" fill="#b0692f"/><path d="M104 14h42v78h-42z" fill="#7a4522"/><path d="M109 40h14v11h-14zM127 40h14v11h-14zM109 55h14v11h-14zM127 55h14v11h-14zM109 70h14v11h-14zM127 70h14v11h-14z" fill="#d08a42"/><circle cx="52" cy="41" r="9" fill="#e0432a" stroke="#ffd070" stroke-width="3"/><path d="M52 50v4" stroke="#ffd070" stroke-width="3"/>',
  vrt: '<path d="M0 0h160v92H0z" fill="#4f6a48"/><path d="M0 26 80 4l80 22M80 4v88M40 15v77M120 15v77M0 50h160" fill="none" stroke="#a9c0a0" stroke-width="3"/><path d="M14 70h36v18H14zM62 70h36v18H62zM110 70h36v18h-36z" fill="#a8693a"/><path d="M32 70V52M80 70V44M128 70V56" stroke="#2f4a28" stroke-width="4"/><circle cx="32" cy="48" r="9" fill="#e0a83a"/><circle cx="80" cy="40" r="10" fill="#d8624a"/><circle cx="128" cy="52" r="8" fill="#c65a8e"/>',
  observatorij: '<path d="M30 88a50 50 0 0 1 100 0z" fill="#56698a"/><path d="M74 58 118 18l10 11-44 40z" fill="#c79a45"/><path d="M80 66 62 90M84 66l18 24" stroke="#8a5a36" stroke-width="5"/><path d="M24 22h3M52 12h3M140 48h3" stroke="#ffe9b0" stroke-width="3"/>',
  soba12: '<path d="M56 88V22h48v66z" fill="none" stroke="#c9b58c" stroke-width="3" stroke-dasharray="6 6"/><circle cx="94" cy="58" r="3" fill="#c9b58c"/>',
};
/** Prvih osem sob kampanje je hiša danes, zadnje štiri so ista hiša leta 1974. */
const TODAY = 8;
const ROOF74 = '<div class="oh-roof"><svg viewBox="0 0 320 96" aria-hidden="true"><path d="M246 40V8h22v50z" fill="#8a4a32"/><path d="M160 4 316 94H4z" fill="#7a3f28" stroke="#c98a4a" stroke-width="7" stroke-linejoin="round"/><circle cx="160" cy="50" r="13" fill="#ffd98a" stroke="#e0b070" stroke-width="4"/><path d="M147 50h26M160 37v26" stroke="#e0b070" stroke-width="3"/></svg><small>Ista hiša, leto 1974</small></div>';
const ROOF = open => (open ? '<button class="oh-roof lit" data-do="daily" aria-label="Podstrešje, dnevna soba"><svg viewBox="0 0 320 96" aria-hidden="true"><path d="M246 40V8h22v50z" fill="#6a4230"/><path d="M160 4 316 94H4z" fill="#3a281c" stroke="#a06a3c" stroke-width="7" stroke-linejoin="round"/><circle cx="160" cy="48" r="14" fill="#ffd98a" stroke="#c79a45" stroke-width="4"/><path d="M146 48h28M160 34v28" stroke="#c79a45" stroke-width="3"/></svg><small>Podstrešje · dnevna soba</small></button>' : ROOF_SHUT);
const ROOF_SHUT = '<div class="oh-roof"><svg viewBox="0 0 320 96" aria-hidden="true"><path d="M246 40V8h22v50z" fill="#4a2f22"/><path d="M160 4 316 94H4z" fill="#1a1310" stroke="#6d4327" stroke-width="7" stroke-linejoin="round"/><circle cx="160" cy="56" r="13" fill="#0c0908" stroke="#57442f" stroke-width="4"/><path d="M147 56h26M160 43v26" stroke="#57442f" stroke-width="3"/></svg><small>Podstrešje · zaklenjeno</small></div>';

/** Konci, ki jih je igralec že videl, z znakom in imenom; o drugih začetni zaslon ne pove nič. */
const seenEnds = (id, ends) => (ROOMS[id]?.exit.choice || []).filter(c => ends.includes(c.id)).map(c => `<span class="oh-seen" role="img" aria-label="Konec: ${ui.esc(c.name)}" title="${ui.esc(c.name)}">${c.icon}</span>`).join('');
/** Seštevek kampanje: čas, namigi in zvezdice najboljših rešitev. */
export function totals(rooms) {
  const got = CAMPAIGN.map(r => rooms[r.id]).filter(Boolean), sum = k => got.reduce((n, r) => n + r[k], 0);
  return { rooms: got.length, ms: sum('ms'), hints: sum('hints'), stars: sum('stars') };
}

/** Kartica »Prazen okvir«: drobci po hiši in vrnitev v rešene sobe. Pokaže se šele po prvem koncu. */
function frameCard({ rooms, shards }) {
  const n = countShards(shards), whole = isWhole(shards);
  const row = ({ id, line }) => `<li class="${shards.includes(id) ? 'got' : ''}"><span><b>${ui.esc(ROOMS[id].name)}</b><q>${ui.esc(line)}</q></span>${shards.includes(id) ? '<i role="img" aria-label="Drobec je pri tebi">✓</i>' : ''}<button class="mg-btn" data-visit="${id}" ${rooms[id] ? '' : 'disabled'} aria-label="Obišči: ${ui.esc(ROOMS[id].name)}">Obišči</button></li>`;
  return `<section class="mg-card oh-frame"><h2>Prazen okvir <small>${n} od ${SHARDS.length}</small></h2><p>${whole ? 'Peta leča je cela. Okvir čaka.' : 'V okvirju v zadnji sobi še vedno manjka steklo. Drobci so ostali po hiši.'}</p>
    ${whole ? '<button class="mg-btn mg-btn--primary" data-do="last">Odpri zadnjo izbiro</button>' : ''}<ul>${SHARDS.map(row).join('')}</ul></section>`;
}

const days = n => `${n} ${n % 100 === 1 ? 'dan' : n % 100 === 2 ? 'dneva' : n % 100 === 3 || n % 100 === 4 ? 'dnevi' : 'dni'}`;
/** Kartica »Podstrešje«: današnja soba, svoj čas, niz dni in čas do nove. */
function dailyCard({ name, run, result, streak, left, board }) {
  return `<section class="mg-card oh-daily" id="pDnevni" hidden><h2>Podstrešje${streak ? ` <small>Niz: ${days(streak)}</small>` : ''}</h2>
    <p>Danes: <b>${ui.esc(name.toLowerCase())}</b>. ${result ? `Tvoj čas je <b>${mmss(result.ms)}</b>${result.hints ? ` (namigi: ${result.hints})` : ''}.` : 'Vsak dan druga soba, za vse enaka. Šteje prvi poskus, vsak namig doda minuto.'}</p>
    <button class="mg-btn ${result ? '' : 'mg-btn--green'}" data-do="daily">${result ? 'Ponovi za trening' : run ? `Nadaljuj · ${mmss(run.ms + hintCount(run.state) * HINT_MS)}` : 'Začni dnevni izziv'}</button>
    <p class="oh-next">Nova soba čez <span data-left>${hhmm(left)}</span></p>
    ${board ? '<details class="oh-board"><summary>Lestvica</summary><div data-board></div></details>' : ''}</section>`;
}
/** Ob prvi dnevni sobi: kaj pokaže katero steklo (igralec jih lahko še ne pozna). */
export const lensIntro = () => ui.modal({
  title: 'Štiri stekla', dismissible: false,
  html: `<ul class="oh-lenses">${[['toplota', 'kar je toplo ali se ga je kdo dotaknil'], ['uv', 'kar je napisano z nevidnim črnilom'], ['rentgen', 'kar je v zaprtih stvareh in za deskami'], ['preteklost', 'kako je bilo tu leta 1974']].map(([l, t]) => `<li style="--c:${LENS[l].color}"><svg viewBox="0 0 24 24" aria-hidden="true">${LENS[l].icon}</svg><span><b>${LENS[l].name}:</b> ${t}</span></li>`).join('')}</ul>`,
  actions: [{ label: 'Začni', value: true, kind: 'primary' }],
});
/** Konec dnevne sobe; result = { ms, hints } tega poskusa, best = zapisani rezultat dneva. */
export const dailyModal = (room, { ms, hints }, { practice, best, streak, onOpen, board }) => ui.modal({
  onOpen,
  title: room.exit.open, dismissible: false,
  html: `<div class="oh-end"><p class="oh-time">${mmss(ms)}</p>${practice ? '<p>Ta poskus se ne zapiše.</p>' : ''}<dl>${hints ? `<dt>Namigi</dt><dd>${hints} (+${hints}:00)</dd>` : '<dt>Namigi</dt><dd>0</dd>'}${best && best.ms !== ms ? `<dt>Današnji čas</dt><dd>${mmss(best.ms)}</dd>` : ''}${streak ? `<dt>Niz</dt><dd>${days(streak)}</dd>` : ''}</dl></div>${board ? '<div class="oh-board" data-board></div>' : ''}`,
  actions: [{ label: 'Na začetek', value: null, kind: 'primary' }],
});

/** o: { progress, run (soba v teku ali null), test (id preizkusne sobe iz naslova), settings: { muted, calm, music, musicTeam, musicVol }, daily: { open, name, run, result, streak, left, board: pokaži lestvico } } */
export function drawMenu(el, { progress, run, test, settings, guest = false, daily }) {
  const extra = Object.values(ROOMS).filter(r => r.test && (r.id === test || r.id === run?.room));
  const back = CAMPAIGN.some(({ id }, i) => i >= TODAY && (unlocked(id, progress.rooms) || run?.room === id));      // po 2. poglavju
  const last = CAMPAIGN.some(({ id }) => ROOMS[id]?.exit.choice && progress.rooms[id]);
  const frame = progress.ends.length ? frameCard(progress) : '';
  /* Prvi gumb je vedno tisto, kar igralec najverjetneje hoče: nadaljuj, sicer prva nerešena soba. */
  const go = !run && CAMPAIGN.find(({ id }) => unlocked(id, progress.rooms) && !progress.rooms[id]);
  /** Soba v prerezu hiše. */
  const cell = ({ id, name }, i) => {
    const best = progress.rooms[id], can = unlocked(id, progress.rooms), now = run?.room === id;
    return `<button class="oh-cell ${can ? 'open' : ''} ${now ? 'now' : ''}" data-room="${id}" style="grid-area:${id}" ${can ? '' : 'disabled'}><svg viewBox="0 0 160 92" aria-hidden="true">${INSIDE[id]}</svg><b>${i + 1}. ${ui.esc(name)}</b>
      ${best ? starsHTML(best.stars) + (ROOMS[id].exit.choice ? `<span class="oh-ends">${seenEnds(id, progress.ends)}</span>` : '') : `<small>${now ? 'V teku' : can ? 'Vstopi' : ROOMS[id] ? '🔒 Zaklenjena' : '🔒 V pripravi'}</small>`}</button>`;
  };
  const row = ({ id, name }, i) => {
    const best = progress.rooms[id], can = unlocked(id, progress.rooms), why = ROOMS[id] ? 'Zaklenjena' : 'V pripravi';
    return `<li><button class="oh-room" data-room="${id}" ${can ? '' : 'disabled'}><span class="oh-n">${i === null ? '•' : i + 1}</span><b>${ui.esc(name)}</b>
      <span>${best ? `${starsHTML(best.stars)} <small>${mmss(best.ms)}</small>` : `<small>${can ? 'Nerešena' : why}</small>`}</span></button></li>`;
  };
  el.innerHTML = `
    <section class="mg-card mg-card--glow mg-cover oh-hero"><div><h1 class="mg-title">Optikova hiša</h1>
      <p>Stari optik Vid je izginil in za sabo zaklenil hišo. Ostala so štiri stekla in vsako pokaže isto sobo drugače.</p></div></section>
    <div id="nacini"></div>
    ${daily.open ? dailyCard(daily) : ''}
    ${back ? `<section class="oh-house oh-1974" aria-label="Prerez hiše leta 1974">${ROOF74}${CAMPAIGN.map((r, i) => (i < TODAY ? '' : cell(r, i))).join('')}</section>` : ''}
    <section class="oh-house" aria-label="Prerez hiše">${ROOF(daily.open)}${CAMPAIGN.slice(0, TODAY).map(cell).join('')}<div class="oh-ground"><small>Klet · z jedilnim dvigalom</small></div></section>
    ${last ? `<section class="mg-card"><h2>Zadnja izbira</h2><p>Vrni se za Vidovo mizo in izberi drugače. Soba ostane rešena.</p><button class="mg-btn" data-do="last">Odpri zadnjo izbiro</button></section>` : ''}
    ${frame}
    ${extra.length ? `<section class="mg-card"><h2>Preizkusne sobe</h2><ul class="oh-rooms">${extra.map(r => row(r, null)).join('')}</ul></section>` : ''}
    <section class="mg-card oh-coop" id="pPrijatelji" hidden><p>Vsak na svoji napravi, stekla so razdeljena: kar vidiš ti, drugi ne vidijo. Povejte si, kaj je v sobi.</p>
      ${guest ? '<p><b>Gost lahko igra samo sam; za skupno sobo potrebuješ vzdevek.</b></p>' : ''}
      <button class="mg-btn mg-btn--green" data-do="create">Ustvari sobo</button>
      <form id="join"><input class="mg-input mg-input--code" id="code" maxlength="4" autocomplete="off" autocapitalize="characters" placeholder="KODA" aria-label="Koda sobe"><button class="mg-btn">Pridruži se</button></form></section>
    <section class="mg-card"><h2>Kako se igra</h2><ul class="oh-rules">
      <li>Sobo vrtiš s potegom, z dvema prstoma jo približaš. Dotik predmeta ga pokaže od blizu.</li>
      <li>Vsako steklo pokaže nekaj, česar druga ne. Večina ugank potrebuje vsaj dve.</li>
      ${progress.rooms.jedilnica ? '<li>Z dvojnim držalom (najdeš ga v kleti) zložiš dve stekli: eno vklopi, drugo drži malo dlje.</li>' : ''}
      <li>»Pripni« shrani pogled v beležko, da papirja ne rabiš.</li>
      <li>Čas se samo meri. Zvezdice so odvisne od namigov: brez njih tri, z največ dvema dve.</li>
      <li>Skupaj: dolg pritisk na predmet ga pokaže ostalim. Dotik tujega stekla predlaga menjavo.</li>
      <li class="oh-keys">Tipke: 1–4 stekla (Shift + številka zloži drugo), puščice in Enter ključavnica, P pripni, B beležka, N namig, K pokaži ostalim, Esc nazaj.</li></ul></section>
    <section class="mg-card"><h2>Nastavitve</h2>
      <label class="mg-check"><input type="checkbox" data-set="sound" ${settings.muted ? '' : 'checked'}> Zvok</label>
      <label class="mg-check"><input type="checkbox" data-set="music" ${settings.music ? 'checked' : ''}> Glasba in ambient</label>
      <label class="mg-check"><input type="checkbox" data-set="musicTeam" ${settings.musicTeam ? 'checked' : ''}> Glasba in ambient tudi v skupni igri</label>
      <label class="oh-vol">Glasnost glasbe <input type="range" min="0" max="100" step="5" data-set="musicVol" value="${Math.round(settings.musicVol * 100)}"></label>
      <label class="mg-check"><input type="checkbox" data-set="calm" ${settings.calm ? 'checked' : ''}> Manj gibanja</label></section>`;
  postaviMeni(el.querySelector('#nacini'), {
    igraj: run ? { ime: 'Nadaljuj', opis: `${ROOMS[run.room].name} · ${mmss(run.ms)}`, podatki: { do: 'resume' } }
      : go ? { opis: `Soba: ${go.name}`, podatki: { room: go.id } } : daily.open ? { opis: 'Današnja soba na podstrešju', podatki: { do: 'daily' } } : null,
    nacini: [
      daily.open && { nacin: 'dnevni', opis: 'Podstrešje: vsak dan druga soba, za vse enaka.', panel: '#pDnevni', stanje: daily.result ? `danes ${mmss(daily.result.ms)}` : daily.run ? 'v teku' : 'prvi poskus šteje', novo: !daily.result },
      { nacin: 'prijatelji', opis: '2–4 igralci, vsak vidi skozi drugo steklo.', panel: '#pPrijatelji' },
    ],
  });
}

/** Konec sobe; vrne 'next' | 'again' | 'shuffle' | 'last' | null (na začetek). all = rešene sobe kampanje za povzetek ob koncu, replay = ponovljena zadnja izbira, mixed = premešane šifre, shards = pobrani drobci. */
export function finishModal(room, state, ms, next, { coop = false, all = {}, replay = false, shards = 0, mixed = false } = {}) {
  const note = mixed ? '<p>Premešana soba. Zvezdice kampanje ostanejo, kot so.</p>' : '';
  const n = hintCount(state), end = choiceOf(room, state.end, state);
  if (end) {
    const t = totals(all), dl = list => `<dl>${list.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl>`;
    return ui.modal({
      title: end.name, dismissible: false,
      html: `<div class="oh-end">${endPic(end.id)}<p class="oh-sign" aria-hidden="true">${end.icon}</p><p>${ui.esc(end.text)}</p>${replay ? '' : `${starsHTML(starsFor(n))}${dl([['Čas te sobe', mmss(ms)], ['Namigi', n]])}${note}`}
        ${t.rooms ? `<h3>Kampanja</h3>${dl([['Rešene sobe', `${t.rooms} od ${CAMPAIGN.length}`], ['Čas', mmss(t.ms)], ['Namigi', t.hints], ['Zvezdice', `${t.stars} od ${3 * CAMPAIGN.length}`], ...(shards ? [['Drobci', `${shards} od ${SHARDS.length}`]] : [])])}` : ''}</div>`,
      actions: coop ? [{ label: 'Naprej', value: null, kind: 'primary' }] : [...(mixed ? [{ label: 'Premešaj', value: 'shuffle' }] : []), ...(all[room.id] ? [{ label: 'Zadnja izbira', value: 'last' }] : []), { label: 'Na začetek', value: null, kind: 'primary' }],
    });
  }
  return ui.modal({
    title: room.chapter?.title || room.exit.open || 'Vrata so odprta', dismissible: false,
    html: `<div class="oh-end">${room.chapter ? `${chapterPic(chapterOf(room.id))}<p>${ui.esc(room.chapter.text)}</p>` : ''}${starsHTML(starsFor(n))}<dl><dt>Čas</dt><dd>${mmss(ms)}</dd><dt>Namigi</dt><dd>${n}</dd></dl>${note}</div>`,
    actions: coop ? [{ label: 'Naprej', value: null, kind: 'primary' }] : [{ label: 'Še enkrat', value: 'again' }, ...(room.test ? [{ label: 'Druge šifre', value: 'shuffle' }] : mixed ? [{ label: 'Premešaj', value: 'shuffle' }] : []), { label: 'Naprej', value: next ? 'next' : null, kind: 'primary' }],
  });
}
