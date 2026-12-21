/* =====================================================================
   KAMNITO KOLO — dirka z ghosti v živo (2–10 igralcev, sobe huba, room.send). Logika: race.js.
   Host izbere progo (odsek, svet ali dnevna proga) v lobbyju; po odštevanju vsi vozijo isto progo
   (vsak svojo deterministično simulacijo), drugi so prosojni ghosti z imenom (12 Hz + interpolacija).
   Ob strani je trak napredka; host s ?tv=1 je samo zaslon (velik trak in ime vodilnega).
   Padec = zadnja kontrolna točka + 3 s kazni. Osvežitev med dirko: nadaljuješ na zadnji kontrolni točki
   (s kaznijo) ali gledaš. Host preveri nemogoče čase in objavi rezultate; prenos hosta (hostChanged) je varen,
   ker vsi prejemajo vsa sporočila in lahko rezultate objavi kdorkoli, ki postane host.
   game.js poda env: { start, showMenu, showScreen, reach, unlock, fmt, resultsHtml, skinOf, xp }.
   ===================================================================== */
import { hub, ui } from '../../shared/hub.js';
import * as S from '../../shared/storage.js';
import { SECTIONS } from './sections/index.js';
import { dailyWorld } from './daily.js';
import { WORLD_NAMES } from './draw2.js';
import { MARK_COLORS } from './skins.js';
import { PAL } from '../../shared/retro/palette.js';
import {
  SEND_EVERY, STALE_MS, Interp, encodeSt, decodeSt, decodeFin, kOf, standings, resultRows, possible,
  raceTrack, resumePoint, checkpointOf,
} from './race.js';
import { fmtTime, framesToMs } from './score.js';

const Q = new URLSearchParams(location.search);
let env = null, room = null, lobbyView = null, busy = false;
let isTV = hub.tvView();
const $ = s => document.querySelector(s);
const esc = s => ui.esc(String(s ?? ''));

const known = new Map();
const remember = () => { for (const p of room?.players || []) known.set(p.id, p); };
const who = id => known.get(id) || (id === hub.userId ? { id, ...(hub.profile || {}) } : { id, nickname: '?' });
const equipOf = id => (id === hub.userId ? hub.profile?.equipped : who(id).equipped) || null;
const resumeKey = () => `kolo:race:${room?.code}:${hub.userId}`;

export function initMp(e, { autoJoin = true } = {}) {
  env = e;
  $('#btnRace').onclick = () => createRoom();
  $('#joinForm').onsubmit = ev => { ev.preventDefault(); const c = $('#joinCode').value.trim(); if (c) joinRoom(c); };
  const code = autoJoin ? hub.roomFromUrl() : null;
  if (code) { joinRoom(code); return true; }
  return false;
}
export const inRoom = () => !!room;

/** Ime proge za nastavitve. */
export function scopeName(scope, seed) {
  const m = /^(odsek|svet):(\d+)$/.exec(scope || '');
  if (m && m[1] === 'odsek') { const S2 = SECTIONS[+m[2] - 1]; return S2 ? `Odsek ${S2.n}. ${S2.name}` : 'Odsek'; }
  if (m && m[1] === 'svet') return `Svet ${m[2]}: ${WORLD_NAMES[+m[2] - 1]?.toLowerCase() || ''} (6 odsekov)`;
  const w = dailyWorld(seed || hub.dailySeed());
  return `Dnevna proga (${WORLD_NAMES[w - 1].toLowerCase()})`;
}

/* ------------------------------------------------------------ soba */
async function createRoom() {
  try {
    const r = await hub.createRoom({ maxPlayers: 10, settings: { mp: 'dirka', scope: 'odsek:1' }, isPublic: true });
    enterRoom(r);
  } catch (e) { ui.toast(e.message, { icon: '⚠️' }); }
}

async function joinRoom(code) {
  try {
    enterRoom(await hub.joinRoom(code));
  } catch (e) {
    if (e.code === 'wrong_game') {
      const g = (await hub.games()).find(x => x.id === e.game);
      if (g) { const l = hub.link(g.path); location.href = l + (l.includes('?') ? '&' : '?') + 'room=' + encodeURIComponent(code); return; }
    }
    const msg = { room_full: 'Soba je polna.', room_started: 'Dirka v tej sobi se je že začela.', room_not_found: 'Soba s to kodo ne obstaja.' }[e.code] || e.message;
    await ui.modal({ title: 'Ne gre', html: `<p>${esc(msg)}</p>` });
    clearRoomUrl();
    env.showMenu();
  }
}

function clearRoomUrl() {
  try { const u = new URL(location.href); u.searchParams.delete('room'); history.replaceState(null, '', u); } catch { /* */ }
}

function enterRoom(r) {
  room = r;
  remember();
  r.onPlayers(remember);
  r.onStart(settings => { if (!busy) begin(settings); });
  r.on('kicked', () => { room = null; ui.toast('Host te je odstranil iz sobe.', { icon: '🚪' }); env.showMenu(); });
  const st = r.settings || {};
  if (r.status === 'playing' && st.mp === 'dirka' && (st.roster || []).length) {
    // osvežitev med dirko: nadaljuj na zadnji kontrolni točki (s kaznijo) ali glej
    return begin(st, true);
  }
  showLobby();
}

function showLobby() {
  if (!room) return env.showMenu();
  env.showScreen('mp');
  $('#mpPlay').classList.add('mg-hidden');
  $('#mpLobby').classList.remove('mg-hidden');
  lobbyView?.destroy();
  lobbyView = ui.lobby($('#mpLobby'), room, {
    minPlayers: 2 + (isTV && room.isHost && !hub.device ? 1 : 0), title: 'Kamnito kolo — dirka v živo', tvDevice: true,   // lobby šteje le sedeže (brez naprav)
    onLeave: () => { room = null; lobbyView?.destroy(); lobbyView = null; clearRoomUrl(); env.showMenu(); },
    settingsForm: el => settingsForm(el),
  });
  const side = document.createElement('section');
  side.className = 'mg-card mg-stack mg-small';
  side.innerHTML = `<b>Dirka z ghosti</b><span class="mg-muted">Vsi vozijo isto progo hkrati, drugi so prosojni ghosti z imeni (brez trkov).
    Padec = zadnja kontrolna točka + 3 s kazni. Zmaga, kdor prvi pripelje do cilja. Ob strani je trak napredka.</span>
    ${room.isHost ? `<label class="mg-check"><input type="checkbox" id="mpTvChk" ${isTV ? 'checked' : ''}> <span>📺 Ta naprava je samo zaslon (TV) — velik trak, host ne vozi</span></label>` : ''}`;
  $('#mpLobby .mg-lobby').append(side);
  const chk = side.querySelector('#mpTvChk');
  if (chk) chk.onchange = () => {
    isTV = chk.checked;
    isTV = hub.setTvView(isTV);   // stikalo velja za zavihek; ?tv=1 je naprava (hub.device)
    showLobby();
  };
}

function settingsForm(el) {
  const reach = env.reach();
  const cur = room.settings?.scope || 'odsek:1';
  const secs = SECTIONS.map(S2 => `<option value="odsek:${S2.n}" ${S2.n > reach ? 'disabled' : ''} ${cur === 'odsek:' + S2.n ? 'selected' : ''}>Odsek ${S2.n}. ${esc(S2.name)}${S2.boss ? ' (šef)' : ''}${S2.n > reach ? ' 🔒' : ''}</option>`).join('');
  const worlds = [1, 2, 3].map(w => `<option value="svet:${w}" ${(w - 1) * 6 + 1 > reach ? 'disabled' : ''} ${cur === 'svet:' + w ? 'selected' : ''}>Svet ${w}: ${esc(WORLD_NAMES[w - 1].toLowerCase())} (6 odsekov)${(w - 1) * 6 + 1 > reach ? ' 🔒' : ''}</option>`).join('');
  el.innerHTML = `<label class="mg-field"><span class="mg-label">Proga (odklenjeni odseki hosta)</span>
    <select class="mg-select" id="mpScope"><option value="dnevna" ${cur === 'dnevna' ? 'selected' : ''}>Dnevna proga (~3 min)</option>
    <optgroup label="Sveti">${worlds}</optgroup><optgroup label="Odseki">${secs}</optgroup></select></label>`;
  return () => {
    const scope = el.querySelector('#mpScope').value || 'odsek:1';
    const tv = isTV && room.isHost ? hub.userId : null;
    const roster = room.seatPlayers().map(p => p.id).filter(id => id !== tv);   // naprave (TV) ne vozijo
    return { mp: 'dirka', scope, seed: scope === 'dnevna' ? hub.dailySeed() : 'dirka', roster, tv, at: Date.now() };
  };
}

/* ------------------------------------------------------------ dirka */
async function begin(st, rejoin = false) {
  busy = true;
  remember();
  lobbyView?.destroy(); lobbyView = null;
  document.querySelectorAll('.mg-modal-back').forEach(x => x.remove());
  try { await runRace(st, rejoin); } catch (e) { console.error(e); ui.toast('Napaka v dirki: ' + e.message, { icon: '⚠️' }); }
  finally { busy = false; }
  if (!room) return env.showMenu();
  showLobby();
}

async function runRace(st, rejoin) {
  const roster = (st.roster || []).slice(0, 10), secs = raceTrack(st);
  const total = secs.reduce((a, s) => a + s.length, 0);
  const status = new Map();       // id → { p, t, fl, done, bad, gone, at, sid }
  const interp = new Map();
  const offs = [];
  const now = () => performance.now();
  const marks = new Map(roster.map((id, i) => [id, MARK_COLORS[i % MARK_COLORS.length]]));
  const skins = new Map(roster.map(id => [id, env.skinOf(equipOf(id))]));
  for (const id of roster) { status.set(id, { p: 0, t: 0, fl: 0, done: 0, bad: 0, gone: 0, at: now() }); interp.set(id, new Interp()); }
  let published = null;
  offs.push(room.on('kl:st', (p, from) => {
    if (!roster.includes(from) || from === hub.userId) return;
    const q = decodeSt(p);
    if (!q) return;
    interp.get(from).push(q, now());
    const cur = status.get(from);
    if (!cur.done) status.set(from, { ...cur, p: q.p, t: q.t, fl: q.fl, at: now(), sid: q.sid });
  }));
  offs.push(room.on('kl:fin', (p, from) => {
    if (!roster.includes(from)) return;
    const q = decodeFin(p);
    if (!q) return;
    status.set(from, { ...status.get(from), t: q.t, fl: q.fl, p: total, done: 1, bad: possible(q.t, secs) ? 0 : 1, gone: 0, at: now() });
    // zamudnik (bil je »odšel«, npr. telefon v ozadju) le pripelje: host rezultate objavi znova
    if (room?.isHost && published?.find(x => x.id === from)?.dnf) { published = null; publish(); }
  }));
  offs.push(room.on('kl:res', (p, from) => { if (from === room.hostId && p && Array.isArray(p.rows)) published = p.rows; }));
  offs.push(room.on('hostChanged', () => ui.toast(room.isHost ? 'Host je odšel — zdaj vodiš dirko ti.' : 'Nov host dirke.', { icon: '👑' })));
  const gone = id => id !== hub.userId && (!room.players.some(p => p.id === id) || now() - (status.get(id)?.at || 0) > STALE_MS);
  const refreshGone = () => { for (const id of roster) { if (id === hub.userId) continue; const c = status.get(id); if (!c.done && gone(id) !== !!c.gone) status.set(id, { ...c, gone: gone(id) ? 1 : 0 }); } };
  const allDone = () => { refreshGone(); return roster.every(id => status.get(id)?.done || status.get(id)?.gone); };
  const publish = () => {
    if (!room?.isHost || published) return;
    published = resultRows(roster, status, secs);
    room.send('kl:res', { rows: published });
    room.setStatus('lobby').catch(() => {});
  };
  try {
    const plays = roster.includes(hub.userId) && st.tv !== hub.userId;
    let res = null;
    if (plays) {
      const saved = rejoin ? resumePoint(S.load(resumeKey(), null)?.at === st.at ? S.load(resumeKey(), null) : null, secs.length) : null;
      if (rejoin && !saved) {
        ui.toast('Dirka že teče — gledaš.', { icon: '👀' });
        status.set(hub.userId, { ...status.get(hub.userId), gone: 1 });   // ne vozi več: ne čakaj nase
      } else {
        if (saved) ui.toast('Nadaljuješ na zadnji kontrolni točki (+3 s kazni).', { icon: '↩️' });
        else await ui.countdown(3, { go: 'NAPREJ!' });
        let i = 0;
        const save = s => S.save(resumeKey(), { ...checkpointOf(s), at: st.at });
        const strip = () => renderStrip($('#klStrip'), roster, status, total, marks, false);
        let stripT = 0, saved0 = false;
        res = await env.start('dirka', {
          seed: st.seed, scope: st.scope, race: true, resume: saved, label: '',
          rivals: () => roster.filter(id => id !== hub.userId).map(id => {
            const q = interp.get(id).at(now());
            if (!q || q.ph === 1 || status.get(id).done || status.get(id).gone) return null;
            return { k: kOf(q), secId: q.sid, name: who(id).nickname || '?', mark: marks.get(id), skin: skins.get(id), alpha: 0.5 };
          }).filter(Boolean),
          onStep: s => {
            if (!saved0) { saved0 = true; save(s); }   // osvežitev pred 1. kontrolno točko: nadaljuj z začetka
            if (s.frame % SEND_EVERY === 0) room?.send('kl:st', encodeSt(s, ++i));
            const me = status.get(hub.userId);
            const pr = encodeSt(s, i);
            status.set(hub.userId, { ...me, p: pr.p, t: pr.t, fl: pr.fl, at: now(), sid: pr.sid });
            if (now() - stripT > 200) { stripT = now(); strip(); }
          },
          onEvent: (ev, s) => { if (ev.t === 'cp' || ev.t === 'intro') save(s); },
          onStart: strip,
        });
        const sim = res.sim;
        if (sim.won && !res.quit) {
          room?.send('kl:fin', { t: sim.total, fl: sim.falls, p: total });
          status.set(hub.userId, { ...status.get(hub.userId), t: sim.total, fl: sim.falls, p: total, done: 1, bad: possible(sim.total, secs) ? 0 : 1 });
        } else status.set(hub.userId, { ...status.get(hub.userId), gone: 1 });
        S.remove(resumeKey());
      }
    } else if (st.tv !== hub.userId) ui.toast('V tej dirki ne voziš — gledaš.', { icon: '👀' });
    if (!allDone()) await watchView(roster, status, total, marks, st, allDone, publish, plays && res ? (res.quit ? 'Prekinil si — čakam ostale' : 'CILJ! Čakam, da pripeljejo ostali') : '📺 Dirka v živo');
    publish();
    const mine = published?.find(x => x.id === hub.userId);
    const rows = published && !(mine?.dnf && status.get(hub.userId)?.done) ? published : resultRows(roster, status, secs);
    if (res) await finishRace(st, res, roster, rows);
    else await showResults(st, rows, undefined);
  } finally { offs.forEach(f => f()); }
}

/** Trak napredka (ob strani med vožnjo; velik na TV). */
function renderStrip(el, roster, status, total, marks, big) {
  if (!el) return;
  const rows = standings(roster, status);
  el.innerHTML = `<ol class="kl-strip ${big ? 'kl-strip--big' : ''}">${rows.map(r => {
    const pc = Math.max(0, Math.min(100, Math.round(100 * (r.done ? 1 : r.p / Math.max(1, total)))));
    const col = PAL[marks.get(r.id)] || '#fff';
    return `<li class="${r.id === hub.userId ? 'mg-me' : ''} ${r.done ? 'is-done' : ''} ${r.gone ? 'is-gone' : ''}">
      <span class="kl-strip__r">${r.place}.</span><span class="kl-strip__w">${ui.who(who(r.id))}</span>
      <span class="kl-strip__t">${r.done ? (r.bad ? '⛔' : fmtTime(framesToMs(r.t))) : r.gone ? 'odšel' : pc + ' %'}${r.fl ? ` · ${r.fl}✖` : ''}</span>
      <span class="kl-strip__bar"><i style="width:${pc}%;background:${col}"></i></span></li>`;
  }).join('')}</ol>`;
}

/** Gledanje (TV, čakanje na ostale): velik trak in ime vodilnega, dokler vsi ne končajo. */
function watchView(roster, status, total, marks, st, allDone, publish, title) {
  env.showScreen('mp');
  $('#mpLobby').classList.add('mg-hidden');
  const el = $('#mpPlay');
  el.classList.remove('mg-hidden');
  return new Promise(resolve => {
    const draw = () => {
      const lead = standings(roster, status)[0];
      el.innerHTML = `<section class="mg-card mg-stack kl-tv">
        <h2 class="mg-title" style="margin:0">${esc(title)}</h2>
        <div class="mg-muted">${esc(scopeName(st.scope, st.seed))} · koda sobe <b>${esc(room?.code)}</b></div>
        ${lead ? `<div class="kl-tv__lead">${lead.done ? 'Zmagovalec' : 'Vodi'}: ${ui.who(who(lead.id))}</div>` : ''}
        <div id="klTvStrip"></div></section>`;
      renderStrip($('#klTvStrip'), roster, status, total, marks, true);
    };
    draw();
    const iv = setInterval(() => { draw(); if (!room || allDone()) { clearInterval(iv); resolve(); } }, 400);
  });
}

async function finishRace(st, res, roster, rows) {
  const sim = res.sim, me = rows.find(r => r.id === hub.userId);
  const winner = rows[0] && !rows[0].dnf && !rows[0].bad ? rows[0].id : null;
  const iWon = winner === hub.userId && roster.length >= 2;
  let xp = 0;
  try {
    ({ granted: xp } = await hub.awardXp(env.xp({ sections: sim.sectionsDone, boss: false, raceWin: iWon }), 'kamnito kolo: dirka'));
    await hub.reportGame({ won: iWon, players: roster.length, score: sim.score });
    if (iWon) await hub.reportEvent('kolo:race-win', 1);
    if (iWon && roster.length >= 3) await env.unlock('zmagovalec-dirke');
    for (const id of roster) if (id !== hub.userId) env.rememberRival?.(id, who(id).nickname);
  } catch (e) { console.warn('dirka nagrade:', e.message); }
  const extra = me ? `<p class="mg-center">Tvoj čas <b>${me.dnf ? '—' : fmtTime(framesToMs(me.t))}</b> · padci <b>${me.fl}</b>${me.bad ? ' · ⛔ nemogoč čas' : ''}</p>` : '';
  await showResults(st, rows, xp, env.resultsHtml(res.summary, extra));
}

async function showResults(st, rows, myXp, extraHtml = '') {
  const list = rows.map(r => ({
    ...who(r.id), id: r.id, score: r.dnf ? 0 : -r.t,
    scoreText: r.bad ? '⛔ neveljaven' : r.dnf ? 'ni končal' : `${fmtTime(framesToMs(r.t))} · ${r.fl} ✖`,
    xp: r.id === hub.userId ? myXp : undefined,
  }));
  await ui.results(list, { title: `Dirka — ${scopeName(st.scope, st.seed)}`, again: 'Nazaj v lobby', extraHtml });
}
