/* OPTIKOVA HIŠA — table.js: skupna igra na tej napravi: soba huba, lobby z izbiro sobe, vozlišče (protocol.js) ↔ prikaz sobe, vrnitev po osvežitvi in konec. */
import { hub, ui } from '../../../shared/hub.js';
import * as storage from '../../../shared/storage.js';
import { ticker, wrapRoom } from '../../vrazja-gostilna/net/clock.js';
import { choiceOf, makeState, restoreState } from '../engine/room.js';
import { CAMPAIGN, ROOMS, fairSeed, isMixed, nextRoom, unlocked } from '../rooms/index.js';
import { createCrew } from '../ui/crew.js';
import * as sound from '../view/sound.js';
import { createNode } from './protocol.js';

const $ = id => document.getElementById(id), MAX = 4, LAST = 'optikova-hisa:skupaj-soba', MIX = 'optikova-hisa:skupaj-premesaj';
const newId = () => Math.random().toString(36).slice(2, 10);
const list = a => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} in ${a.at(-1)}`);
/** Zapre odprta okna (namig, konec sobe), kadar se začne nova soba. */
const closeModals = () => { for (const m of document.querySelectorAll('.mg-modal-back')) (m.querySelector('[data-value="null"], [data-value="false"]') || m.querySelector('.mg-modal__actions button'))?.click(); };

/** o: { show(zaslon), menu(), openRoom(id, stanje(), 0, net) → bool, player(), done() → rešene sobe, seenEnd() → igralec je že videl kateri konec, notes(gid, nadaljevanje), lensNames(leče), seed, bad (umetno slabo omrežje), late(stanje, ms, gid) konec, ki sem ga zamudil med osvežitvijo } */
export function createCoop(o) {
  let room = null, wire = null, node = null, lobby = null, timer = null, offs = [], view = null, crew = null, flushT = 0, endAt = 0, silent = false;
  const solved = {};                                       // sobe, rešene v tej skupni igri (TV svojega napredka nima)
  const me = () => hub.userId, doneRooms = () => ({ ...o.done(), ...solved });

  /* ---------- soba huba ---------- */
  const fail = async e => {
    if (e.code === 'guest') return;                        // hub je že pokazal svoje okno
    const text = { room_full: 'Soba je polna.', room_started: 'Igralci so sredi sobe. Pridružiš se lahko, ko jo končajo.', room_not_found: 'Soba s to kodo ne obstaja.' }[e.code] || e.message;
    await ui.modal({ title: 'Ne gre', html: `<p>${ui.esc(text)}</p>` });
  };
  async function create() { try { enter(await hub.createRoom({ maxPlayers: MAX, isPublic: false, settings: { watch: true } })); } catch (e) { await fail(e); } }
  async function join(code) {
    try { enter(await hub.joinRoom(code, { watch: hub.device })); } catch (e) {
      const g = e.code === 'wrong_game' && (await hub.games()).find(x => x.id === e.game);
      if (g) { const to = hub.link(g.path); location.href = `${to}${to.includes('?') ? '&' : '?'}room=${encodeURIComponent(code)}`; return; }
      try { const u = new URL(location.href); u.searchParams.delete('room'); history.replaceState(null, '', u); } catch { /* ni nujno */ }
      o.menu();
      await fail(e);
    }
  }
  function enter(r) {
    drop();
    room = r; wire = wrapRoom(r, o.bad);
    offs = [
      ...['dejanje', 'korak', 'daj', 'poglej', 'kje', 'grem'].map(t => wire.on(t, (p, from) => node?.onMessage(t, p, from))),
      wire.on('utrip', (p, from) => {                      // začetek se je na poti izgubil: soba teče, jaz pa sem še v lobbyju
        if (p?.gid && p.gid !== node?.gid && !p.end && from === r.hostId) open({ ...r.settings, gid: p.gid }, true);
        node?.onMessage('utrip', p, from);
      }),
      r.onStart(s => { if (s.gid && s.gid !== node?.gid) open(s, false); }),
      r.on('hostChanged', ({ hostId }) => { if (hostId === me() && view?.ready) crew.feed('Host je odšel, sobo zdaj vodi ta naprava.'); }),
      r.on('kicked', () => { drop(); o.menu(); ui.toast('Host te je odstranil iz sobe.', { icon: '🚪' }); }),
    ];
    timer = ticker(tick, 250);                             // teče tudi v skritem zavihku
    if (r.status === 'playing' && r.settings.gid) open(r.settings, true); else showLobby();
  }
  function drop() {
    timer?.stop(); clearTimeout(flushT); flushT = 0;
    offs.forEach(f => f()); lobby?.destroy(); crew?.show(false);
    room = wire = node = lobby = timer = view = crew = null; offs = []; endAt = 0;
  }
  async function leave() { const r = room; node?.leave(); drop(); await r?.leave(); }
  function tick() {
    if (!node) return;
    node.tick();
    if (view?.ready) {
      crew.draw(); o.player().pairUp();
      if (node.silent !== silent) { silent = node.silent; if (silent) crew.feed('Čakam na povezavo s hostom …'); }
    }
    // po koncu je soba spet lobby, da lahko pridejo novi
    if (node.base?.done && room.isHost && room.status === 'playing') { endAt ||= Date.now(); if (Date.now() - endAt > 3000) { endAt = Infinity; room.setStatus('lobby').catch(() => { endAt = 0; }); } }
  }

  /* ---------- lobby ---------- */
  function showLobby(next = null) {
    lobby?.destroy();
    crew?.show(false);
    o.show('lobby');
    lobby = ui.lobby($('lobby'), room, {
      minPlayers: 2, title: 'Optikova hiša', tvDevice: true,
      onLeave: () => { drop(); o.menu(); },
      settingsForm(el) {
        const can = CAMPAIGN.filter(r => unlocked(r.id, doneRooms())), want = [next, storage.load(LAST, null)].find(id => can.some(r => r.id === id)) || can.at(-1).id;
        el.innerHTML = `<div class="mg-field"><label class="mg-label" for="lRoom">Soba (izbiraš med svojimi odklenjenimi)</label><select class="mg-select" id="lRoom">${can.map(r => `<option value="${r.id}" ${r.id === want ? 'selected' : ''}>${CAMPAIGN.indexOf(r) + 1}. ${ui.esc(r.name)}</option>`).join('')}</select></div>
          ${o.seenEnd() ? `<div class="mg-field"><label class="mg-check"><input type="checkbox" id="lMix" ${storage.load(MIX, false) ? 'checked' : ''}> Premešaj šifre</label><small>Soba dobi nove šifre. Tako lahko igraš tudi sobo, ki jo poznaš, s kom, ki je še ne. Rezultat ne spremeni zvezdic kampanje.</small></div>` : ''}`;
        return () => { const soba = el.querySelector('#lRoom').value; const mix = !!el.querySelector('#lMix')?.checked; storage.save(LAST, soba); if (o.seenEnd()) storage.save(MIX, mix); return { watch: true, gid: newId(), soba, seme: mix ? fairSeed(ROOMS[soba], `m${newId()}`) : o.seed || ROOMS[soba].seed }; };
      },
    });
    const note = document.createElement('section');
    note.className = 'mg-card';
    note.innerHTML = '<p>Klepeta ni: igrajte v istem prostoru ali med klicem, saj vsak vidi svoj del sobe in morate govoriti.</p>';
    lobby.el.append(note);
    if (!hub.device) room.setReady(false).catch(() => {});
  }

  /* ---------- soba v teku ---------- */
  function open(settings, back) {
    lobby?.destroy(); lobby = null; endAt = 0; silent = false;
    closeModals();
    const key = `optikova-hisa:skupaj:${room.code}`, old = back ? storage.load(key, null, 'session') : null, r = room, out = wire, T = view = { ready: false, opening: false, mine: null };
    crew?.show(false);
    o.show('load');
    const n = node = createNode({
      uid: me(), gid: settings.gid, rooms: ROOMS, back, saved: old?.gid === settings.gid ? old.g : null,
      hostId: () => r.hostId, present: () => r.players.map(p => p.id), send: (t, p) => out.send(t, p),
      make() {
        const seats = r.seatPlayers().slice(0, MAX), soba = ROOMS[settings.soba] ? settings.soba : CAMPAIGN[0].id;
        return { state: makeState(ROOMS[soba], settings.seme || ROOMS[soba].seed), players: seats.map(p => p.id), shift: Math.max(0, CAMPAIGN.findIndex(x => x.id === soba)), who: Object.fromEntries(seats.map(p => [p.id, { id: p.id, nickname: p.nickname, avatar: p.avatar, equipped: p.equipped }])) };
      },
      save: g => storage.save(key, { gid: settings.gid, g }, 'session'),
      soon: () => { flushT ||= setTimeout(() => { flushT = 0; node?.flush(); }, 100); },
      onStep: e => { if (view === T) onStep(T, e, settings, back); },
      onPoint: p => { if (view === T && T.ready) o.player().ring(p.at, crew.color(p.by), p.by === me() ? 'Ti' : crew.name(p.by)); if (view === T && T.ready && p.by !== me()) crew.feed(`${crew.name(p.by)} kaže: ${spotName(p.spot) || 'soba'}`, 4000, p.by); },
    });
    crew = createCrew({ n: () => n, me: me(), spotName, era: () => ROOMS[n.base?.room]?.era, choice: id => choiceOf(ROOMS[n.base.room], id, n.state) });
    window.__skupaj = () => n;                             // za preizkus v konzoli
    if (n.base) load(T, settings, back);
    n.tick();
  }
  const spotName = id => { const s = o.player()?.stage?.spots.find(x => x.id === id); return s ? (typeof s.name === 'function' ? s.name(node.state) : s.name) : null; };

  function onStep(T, e, settings, back) {
    if (!node?.base) return;
    if (e.regress) T.ready = false;                        // novi host pozna starejše stanje: soba se odpre znova
    if (!T.ready) { load(T, settings, back); return; }
    const P = o.player();
    P.step(e.events);
    for (const x of e.events) crew.tell(x, P.room);
    if (e.events.some(x => x.t === 'swap' && (x.by === me() || x.to === me()))) sound.play('swap', { gain: 0.8 });
    if (e.events.some(x => x.t === 'offer' && x.to === me())) sound.play('point');
    gained(T);
    crew.draw();
  }
  /** Pove, katera stekla imam, kadar se delitev spremeni. */
  function gained(T) {
    const mine = node.mine, fresh = T.mine && mine.filter(l => !T.mine.includes(l)), lost = T.mine && T.mine.some(l => !mine.includes(l));
    T.mine = mine;
    if (!node.seated || node.state.done || !(fresh?.length || lost) || !mine.length) return;
    crew.feed(`Tvoja stekla: ${list(o.lensNames(mine))}.`, 6000);
    if (fresh.length) o.player().call();
  }
  async function load(T, settings, back) {
    if (T.opening) return;
    if (node.base.done) { T.opening = true; o.late(node.base, node.time, node.gid); showLobby(nextRoom(node.base.room)); return; }                          // vrnil sem se, ko je bilo že konec
    const def = ROOMS[node.base.room];
    if (!def || !restoreState(def, node.base)) { await leave(); o.menu(); ui.toast('Igralci imate različno različico igre. Osvežite stran.', { icon: '⚠️', duration: 6000 }); return; }
    T.opening = true;
    const n = node, net = {
      me: me(), get watch() { return !n.seated; },
      act: a => n.act(a), elapsed: () => n.time, state: () => n.state, lenses: () => n.mine,
      holders: l => (n.all[l] || []).filter(id => id !== me()).map(id => n.who[id] || { nickname: '?' }),
      /** Kdo je izbral ta konec: [ime]; jaz sem »Ti«. */
      votes: c => n.roster.filter(([id]) => n.votes[id] === c).map(([id]) => (id === me() ? 'Ti' : n.who[id]?.nickname || '?')),
      look: (id, on) => n.look(id, on),
      /** Soigralčeva leča iz istega para na istem mestu: { id, lens, name } ali null. */
      mate(id, lens) { const m = n.mate(id, lens); return m && { ...m, name: n.who[m.id]?.nickname || '?' }; }, point: (id, at) => n.point(id, at), ask: l => crew.ask(l),
    };
    const ok = await o.openRoom(def.id, () => n.state, 0, net);
    T.opening = false;
    if (view !== T) return;
    if (!ok) { await leave(); o.menu(); return; }
    T.ready = true; T.mine = n.mine;
    crew.show(true); crew.draw(); o.player().refresh(); dispatchEvent(new Event('resize'));
    await o.notes(settings.gid, back);
    if (view !== T) return;
    if (n.base.done) o.player().step([{ t: 'end' }]);      // konec je prišel med nalaganjem
    else crew.feed(n.seated && isMixed(n.base) ? 'Šifre v tej sobi so premešane.' : ''), crew.feed(n.seated ? `${T.mine.length ? `Tvoja stekla: ${list(o.lensNames(T.mine))}. ` : ''}Drži prst na predmetu, da ga pokažeš ostalim.` : 'Ta naprava samo gleda.', 7000);
  }

  return {
    create, join, leave,
    get on() { return !!view && !!node; },
    get gid() { return node?.gid; },
    get seated() { return !!node?.seated; },
    /** Igralci na sedežih, ki so še tu (0, če ta naprava samo gleda). */
    get players() { return node?.seated ? node.roster.filter(r => !r[1]).length : 0; },
    /** Soba je rešena na tej napravi. */
    finished(id) { solved[id] = { stars: 1 }; },
    /** Po oknu ob koncu: nazaj v isti lobby, host ima izbrano naslednjo sobo. */
    after(gid, id) { if (room && node?.gid === gid && !lobby) showLobby(nextRoom(id)); },
  };
}
