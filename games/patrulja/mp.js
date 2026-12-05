/* =====================================================================
   LETALSKA PATRULJA — večigralski načini v živo (sobe huba, room.send):
     • Co-op (2): host-authoritative (coop.js + net.js), prenos hosta, ponovna povezava, premor za oba.
     • Dvoboj (2): isti seed, vsak igra zase; nasprotnikov rezultat/odstotek/življenja 3 Hz + radar s položajem.
     • Patruljna tekma (3–10): isti nivo, lestvica v živo ob strani; host s ?tv=1 je samo zaslon (velika lestvica).
   Sporočila tekmovalnih načinov: 'pt:st' { sc, pct, lv, x, y, al, done, lvl } (3 Hz in ob koncu).
   game.js poda env: { start, showMenu, showScreen, reach, xpFor, unlock, fmt, resultsHtml, rid }.
   ===================================================================== */
import { hub, ui } from '../../shared/hub.js';
import { COOP } from './balance.js';
import { hostHooks, guestPlay, slotOf } from './coop.js';
import { setAway } from './sim.js';
import { skinOf, skinsFor } from './skins.js';
import { LEVELS } from './levels/index.js';

const Q = new URLSearchParams(location.search);
const KINDS = {
  coop: { title: 'Co-op patrulja', max: 2, min: 2, label: 'Co-op' },
  duel: { title: 'Dvoboj', max: 2, min: 2, label: 'Dvoboj' },
  race: { title: 'Patruljna tekma', max: 10, min: 3, label: 'Patruljna tekma' },
};
const ST_EVERY = 20;           // 60 / 20 = 3 Hz
const STALE_MS = 15000;        // brez novic toliko časa → igralec šteje za končanega

let env = null, room = null, lobbyView = null, busy = false;
const $ = s => document.querySelector(s);
const esc = s => ui.esc(String(s ?? ''));
let isTV = Q.get('tv') === '1';

/** Ime in oprema igralca (tudi tistih, ki so medtem odšli). */
const known = new Map();
const remember = () => { for (const p of room?.players || []) known.set(p.id, p); };
const who = id => known.get(id) || (id === hub.userId ? { id, ...(hub.profile || {}) } : { id, nickname: '?' });
const equipOf = id => (id === hub.userId ? hub.profile?.equipped : who(id).equipped) || null;

export function initMp(e, { autoJoin = true } = {}) {
  env = e;
  $('#btnCoop').onclick = () => createRoom('coop');
  $('#btnDuel').onclick = () => createRoom('duel');
  $('#btnRace').onclick = () => createRoom('race');
  $('#joinForm').onsubmit = ev => { ev.preventDefault(); const c = $('#joinCode').value.trim(); if (c) joinRoom(c); };
  const code = autoJoin ? hub.roomFromUrl() : null;
  if (code) { joinRoom(code); return true; }
  return false;
}
export const inRoom = () => !!room;

/* ------------------------------------------------------------ soba */
async function createRoom(kind) {
  try {
    const r = await hub.createRoom({ maxPlayers: KINDS[kind].max, settings: { mp: kind, level: 1 }, isPublic: true });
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
    const msg = { room_full: 'Soba je polna.', room_started: 'Igra v tej sobi se je že začela.', room_not_found: 'Soba s to kodo ne obstaja.' }[e.code] || e.message;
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
  // osvežitev med igro: co-op gost se vrne v isto letalo (zahteva celotno stanje); tekmovalni načini → čakanje
  if (r.status === 'playing' && st.mp === 'coop' && slotOf(st.slots || [], hub.userId) >= 0 && !r.isHost) return begin(st, true);
  // host po osvežitvi nima več stanja igre (gost ga je medtem prevzel ali pa sta oba odšla) → nazaj v lobby
  if (r.status === 'playing' && r.isHost) r.setStatus('lobby').catch(() => {});
  else if (r.status === 'playing') ui.toast('Igra v tej sobi že teče — počakaj na naslednjo.', { icon: '⏳' });
  showLobby();
}

function kindOf() { return KINDS[room?.settings?.mp] ? room.settings.mp : 'coop'; }

function showLobby() {
  if (!room) return env.showMenu();
  env.showScreen('mp');
  $('#mpPlay').classList.add('mg-hidden');
  $('#mpLobby').classList.remove('mg-hidden');
  lobbyView?.destroy();
  const kind = kindOf(), K = KINDS[kind];
  lobbyView = ui.lobby($('#mpLobby'), room, {
    minPlayers: K.min + (kind === 'race' && isTV && room.isHost ? 1 : 0), title: 'Letalska patrulja — ' + K.title,
    onLeave: () => { room = null; lobbyView?.destroy(); lobbyView = null; clearRoomUrl(); env.showMenu(); },
    settingsForm: el => settingsForm(el, kind),
  });
  const side = document.createElement('section');
  side.className = 'mg-card mg-stack mg-small';
  side.innerHTML = {
    coop: '<b>Co-op</b><span class="mg-muted">Dve letali, skupne točke (lestvica »Co-op«). Vsak ima svoja življenja in salte. Kdor izgubi vsa, gleda — vrne se, ko drugi pobere značko <b>R</b> (rešitev) ali na začetku naslednjega nivoja. Nadgradnje dobi, kdor pobere značko.</span>',
    duel: '<b>Dvoboj</b><span class="mg-muted">Isti nivo in isti valovi za oba. Zgoraj desno je radar z nasprotnikom, ob strani njegov rezultat. Zmaga več točk.</span>',
    race: `<b>Patruljna tekma</b><span class="mg-muted">Vsi letijo isti nivo hkrati; ob strani je lestvica v živo. Kdor izgubi vsa letala, gleda.</span>
      ${room.isHost ? `<label class="mg-check"><input type="checkbox" id="mpTvChk" ${isTV ? 'checked' : ''}> <span>📺 Ta naprava je samo zaslon (TV) — velika lestvica, host ne igra</span></label>` : ''}`,
  }[kind];
  $('#mpLobby .mg-lobby').append(side);
  const chk = side.querySelector('#mpTvChk');
  if (chk) chk.onchange = () => {
    isTV = chk.checked;
    try { const u = new URL(location.href); if (isTV) u.searchParams.set('tv', '1'); else u.searchParams.delete('tv'); history.replaceState(null, '', u); } catch { /* */ }
    showLobby();
  };
}

function settingsForm(el, kind) {
  const reach = env.reach();
  const cur = room.settings?.level ?? 1;
  const opts = LEVELS.map(L => `<option value="${L.n}" ${L.n > reach ? 'disabled' : ''} ${L.n === cur ? 'selected' : ''}>${kind === 'coop' ? 'Od nivoja ' : ''}${L.n}. ${esc(L.name)}${L.boss ? ' (šef)' : ''}${L.n > reach ? ' 🔒' : ''}</option>`).join('');
  el.innerHTML = `<label class="mg-field"><span class="mg-label">${kind === 'coop' ? 'Kampanja (odklenjeni nivoji hosta)' : 'Nivo (vsi isti seed)'}</span>
    <select class="mg-select" id="mpLevel"><option value="0" ${cur === 0 ? 'selected' : ''}>Dnevni nivo</option>${opts}</select></label>`;
  return () => {
    const level = +el.querySelector('#mpLevel').value || 0;
    const ids = room.players.map(p => p.id);
    const tv = kind === 'race' && isTV && room.isHost ? hub.userId : null;
    const roster = ids.filter(id => id !== tv);
    return { mp: kind, level, seed: level ? env.rid(kind) : hub.dailySeed(), slots: roster.slice(0, 2), roster, tv, at: Date.now() };
  };
}

/* ------------------------------------------------------------ začetek */
async function begin(st, rejoin = false) {
  busy = true;
  remember();
  lobbyView?.destroy(); lobbyView = null;
  document.querySelectorAll('.mg-modal-back').forEach(x => x.remove());
  try {
    if (st.mp === 'coop') await runCoop(st, rejoin);
    else await runVersus(st);
  } catch (e) {
    console.error(e);
    ui.toast('Napaka v igri: ' + e.message, { icon: '⚠️' });
  } finally {
    busy = false;
  }
  if (!room) return env.showMenu();
  if (room.isHost) room.setStatus('lobby').catch(() => {});
  showLobby();
}

const modeOf = st => (st.level ? 'continue' : 'daily');

/* ------------------------------------------------------------ co-op */
async function runCoop(st, rejoin) {
  const slots = st.slots;
  const me = slotOf(slots, hub.userId);
  if (me < 0) { ui.toast('V tej igri nimaš letala — počakaj na naslednjo.', { icon: '👀' }); return; }
  const skins = skinsFor(slots.map(equipOf));
  let res = null;
  if (room.isHost && !rejoin) res = await hostCoop(st, me, skins, null);
  else {
    res = await env.start(modeOf(st), {
      seed: st.seed, level: st.level || 1, mpLabel: 'Co-op · gost', mp: 'coop',
      engine: { me, skins },
      runner: o => guestPlay({ ...o, room, myId: hub.userId, me, slots, onPause: on => ui.toast(on ? 'Soigralec je ustavil igro.' : 'Igra teče naprej.', { icon: on ? '⏸' : '▶' }) }),
    });
    if (res.promote) {
      ui.toast('Host je odšel — zdaj vodiš igro ti.', { icon: '👑' });
      if (res.state) res = await hostCoop(st, me, skins, res.state);
      else res = null;
    } else if (res.quit) { await leave(); return; }
  }
  if (!res) return;
  await finishCoop(st, res, me, slots);
}

async function hostCoop(st, me, skins, state) {
  let ctl = null;
  const hooks = hostHooks({
    room, myId: hub.userId, slots: st.slots, me,
    onPause: on => {
      if (!ctl) return;
      if (on) { ctl.pause(); ui.toast('Soigralec je ustavil igro.', { icon: '⏸' }); } else ctl.resume();
    },
  });
  if (state) for (let i = 0; i < st.slots.length; i++) if (i !== me && !room.players.some(p => p.id === st.slots[i])) setAway(state, i, true);
  const hitMul = st.slots.map((_, i) => (i === 0 ? 1 : COOP.guestHit));
  try {
    const res = await env.start(modeOf(st), {
      seed: st.seed, level: st.level || 1, mp: 'coop', mpLabel: 'Co-op',
      engine: { players: 2, hitMul, masks: hooks.masks, onStep: hooks.onStep, state, me, skins, background: true, noAutoPause: true },
      onCtrl: c => { ctl = c; },
      mpPause: on => room.send('pt:pause', { on }),
    });
    hooks.onStep(res.sim);   // zadnji posnetek (konec) za gosta
    return res;
  } finally { hooks.destroy(); }
}

async function finishCoop(st, res, me, slots) {
  const sum = res.summary, team = sum.score;
  const mine = sum.players?.[me]?.score ?? 0;
  const won = sum.levelsDone >= 1;
  const bosses = sum.bosses.filter(b => ['velikan', 'trdnjava', 'orel', 'finale'].includes(b));
  // nagrade kot solo (XP), co-op lestvica = skupne točke
  let xp = 0;
  try {
    await hub.submitScore(team, { seed: 'coop', meta: { level: sum.level, round: sum.round, levels: sum.levelsDone, mine } });
    ({ granted: xp } = await hub.awardXp(env.xpFor({ levels: sum.levelsDone, bosses: bosses.length, finale: !!sum.finale }), 'letalska patrulja: co-op'));
    await hub.reportGame({ won, players: 2, score: mine });
    if (won) await hub.reportEvent('patrulja:coop', 1, { times: Math.min(100, sum.levelsDone) });
    if (sum.finale) await hub.reportEvent('patrulja:finale', 1);
    if (sum.coopClean > 0) await env.unlock('krilni-par');
    if ((sum.rescuedBy?.[me] || 0) > 0) await env.unlock('resitelj');
    if (sum.finale) await env.unlock('finale');
    if (bosses.includes('orel')) await env.unlock('morski-orel');
  } catch (e) { console.warn('co-op nagrade:', e.message); }
  const rows = slots.map((id, i) => ({ ...who(id), id, score: sum.players?.[i]?.score ?? 0, xp: id === hub.userId ? xp : undefined }))
    .sort((a, b) => b.score - a.score).map(p => ({ ...p, scoreText: env.fmt(p.score) + ' točk' }));
  const extra = `<p class="mg-center">Skupaj: <b>${env.fmt(team)} točk</b> · rešitev: ${sum.rescues || 0}${sum.coopClean ? ` · nivojev brez zadetka: ${sum.coopClean}` : ''}</p>`;
  await ui.results(rows, { title: won ? 'Patrulja je pristala!' : 'Konec co-opa', again: 'Nazaj v lobby', extraHtml: env.resultsHtml(sum, extra) });
}

async function leave() {
  try { await room?.leave(); } catch { /* */ }
  room = null;
  clearRoomUrl();
}

/* ------------------------------------------------------------ dvoboj in tekma */
async function runVersus(st) {
  const kind = st.mp, roster = st.roster || [];
  const status = new Map();     // id → { sc, pct, lv, x, y, al, done, lvl, at }
  const offs = [];
  const now = () => performance.now();
  for (const id of roster) status.set(id, { sc: 0, pct: 0, lv: 3, done: 0, at: now() });
  let drawT = 0;
  const redraw = () => { if (now() - drawT > 200) { drawT = now(); renderBoard(kind, roster, status, st); } };
  offs.push(room.on('pt:st', (p, from) => {
    if (!roster.includes(from) || !p || typeof p !== 'object') return;
    status.set(from, { ...p, at: now() });
    redraw();
  }));
  offs.push(room.onPlayers(() => redraw()));
  const gone = id => !room.players.some(p => p.id === id) || now() - (status.get(id)?.at || 0) > STALE_MS;
  const allDone = () => roster.every(id => status.get(id)?.done || gone(id));
  try {
    if (st.tv === hub.userId) {
      await tvView(kind, roster, status, st, allDone);
    } else if (roster.includes(hub.userId)) {
      const opp = roster.find(id => id !== hub.userId);
      const oppSkin = skinOf(equipOf(opp));
      const send = (s, done = 0) => {
        const p = s.ps[0];
        const sm = { sc: s.score, pct: s.lv.total ? Math.floor(100 * s.lv.kills / s.lv.total) : 0, lv: Math.max(0, p.lives), x: Math.round(p.x), y: Math.round(p.y), al: p.alive ? 1 : 0, done, lvl: s.levels[s.li] === 'daily' ? 0 : s.levels[s.li] };
        room.send('pt:st', sm);
      };
      const res = await env.start(st.level ? 'practice' : 'daily', {
        seed: st.seed, level: st.level || 1, mp: kind, mpLabel: KINDS[kind].label, side: true,
        engine: {
          background: true, noAutoPause: true,
          onStep: s => { if (s.frame % ST_EVERY === 0) send(s); },
          radar: kind === 'duel' ? () => { const o = status.get(opp); return o ? [{ x: o.al ? o.x : null, y: o.y, over: !!o.done, skin: oppSkin }] : []; } : null,
        },
        onStart: () => renderBoard(kind, roster, status, st),
      });
      send(res.sim, 1);
      status.set(hub.userId, { ...status.get(hub.userId), sc: res.sim.score, done: 1, at: now() });
      if (!allDone()) await waitView(kind, roster, status, st, allDone, res.quit);
      await finishVersus(st, res, roster, status);
      return;
    } else {
      ui.toast('V tej igri ne letiš — gledaš lestvico.', { icon: '👀' });
      await tvView(kind, roster, status, st, allDone);
    }
    await resultsOnly(st, roster, status);
  } finally { offs.forEach(f => f()); }
}

/** Urejeni igralci za lestvico (rezultat, nato odstotek). */
function standings(roster, status) {
  return roster.map(id => ({ id, ...who(id), ...(status.get(id) || {}) })).sort((a, b) => (b.sc || 0) - (a.sc || 0) || (b.pct || 0) - (a.pct || 0));
}

function boardHtml(kind, roster, status, big = false) {
  const rows = standings(roster, status);
  return `<ol class="pt-mpb ${big ? 'pt-mpb--big' : ''}">${rows.map((p, i) => `<li class="${p.id === hub.userId ? 'mg-me' : ''} ${p.done ? 'is-done' : ''}">
    <span class="pt-mpb__r">${i + 1}.</span><span class="pt-mpb__w">${ui.who(p)}</span>
    <span class="pt-mpb__s">${env.fmt(p.sc || 0)}</span>
    <span class="pt-mpb__i">${p.done ? (p.lv > 0 ? '🛬' : '💥') : '✈️'.repeat(Math.min(5, p.lv ?? 0)) || '👀'} ${p.lvl ? 'N' + p.lvl + ' · ' : ''}${p.pct || 0} %</span></li>`).join('')}</ol>`;
}

function renderBoard(kind, roster, status, st) {
  const el = $('#mpSide');
  if (!el || el.classList.contains('mg-hidden')) { tvRender?.(); return; }
  el.innerHTML = `<div class="mg-small mg-muted">${KINDS[kind].label} · ${st.level ? 'nivo ' + st.level : 'dnevni nivo'}</div>${boardHtml(kind, roster, status)}`;
  tvRender?.();
}

let tvRender = null;
/** TV pogled (host s ?tv=1) ali gledanje: velika lestvica in vodilni, dokler vsi ne končajo. */
function tvView(kind, roster, status, st, allDone, title = '📺 Patruljna tekma') {
  env.showScreen('mp');
  $('#mpLobby').classList.add('mg-hidden');
  const el = $('#mpPlay');
  el.classList.remove('mg-hidden');
  return new Promise(resolve => {
    tvRender = () => {
      const lead = standings(roster, status)[0];
      el.innerHTML = `<section class="mg-card mg-stack pt-tv">
        <h2 class="mg-title" style="margin:0">${title}</h2>
        <div class="mg-muted">${st.level ? 'Nivo ' + st.level + '. ' + esc(LEVELS[st.level - 1]?.name) : 'Dnevni nivo'} · koda sobe <b>${esc(room?.code)}</b></div>
        ${lead ? `<div class="pt-tv__lead">Vodi: ${ui.who(lead)} <b>${env.fmt(lead.sc || 0)}</b></div>` : ''}
        ${boardHtml(kind, roster, status, true)}
      </section>`;
    };
    tvRender();
    const iv = setInterval(() => { tvRender(); if (allDone()) { clearInterval(iv); tvRender = null; resolve(); } }, 500);
  });
}

function waitView(kind, roster, status, st, allDone, quit) {
  return tvView(kind, roster, status, st, allDone, quit ? 'Prekinil si — čakam ostale' : 'GLEDAŠ — čakam, da končajo ostali');
}

async function finishVersus(st, res, roster, status) {
  const kind = st.mp, sum = res.summary, score = res.sim.score;
  const order = standings(roster, status);
  const iWon = order[0]?.id === hub.userId && roster.length >= 2 && (order[1]?.sc ?? -1) < score;
  const bosses = sum.bosses.filter(b => ['velikan', 'trdnjava', 'orel', 'finale'].includes(b));
  let xp = 0;
  try {
    ({ granted: xp } = await hub.awardXp(env.xpFor({ levels: sum.levelsDone, bosses: bosses.length, mpWin: iWon }), 'letalska patrulja: ' + KINDS[kind].label.toLowerCase()));
    await hub.reportGame({ won: iWon, players: roster.length, score });
    if (iWon && kind === 'duel') await hub.reportEvent('patrulja:duel-win', 1);
    if (iWon && kind === 'race') await hub.reportEvent('patrulja:race-win', 1);
    if (iWon && kind === 'race' && roster.length >= 3) await env.unlock('zmagovalec-tekme');
    if (bosses.includes('orel')) await env.unlock('morski-orel');
  } catch (e) { console.warn('dvoboj/tekma nagrade:', e.message); }
  await showResults(kind, order, xp, env.resultsHtml(sum, ''));
}

async function resultsOnly(st, roster, status) {
  await showResults(st.mp, standings(roster, status), undefined, '');
}

async function showResults(kind, order, myXp, extraHtml) {
  const rows = order.map(p => ({ ...p, score: p.sc || 0, scoreText: env.fmt(p.sc || 0) + ' točk', xp: p.id === hub.userId ? myXp : undefined }));
  await ui.results(rows, { title: KINDS[kind].title + ' — rezultati', again: 'Nazaj v lobby', extraHtml });
}
