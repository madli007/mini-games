/* VRAŽJA GOSTILNA — net/table.js: igra v sobi: lobby, miza na tej napravi (vrsta korakov, izbire, čakanje, vzkliki, ura) in vrnitev po osvežitvi. Pravila mreže so v net/protocol.js. */
import { hub, ui } from '../../../shared/hub.js';
import * as storage from '../../../shared/storage.js';
import { MAX_PLAYERS, MIN_PLAYERS, ROUNDS, current, prizes } from '../engine/game.js';
import { GUESTS, guests } from '../engine/bots.js';
import { miniSeed } from '../engine/auto.js';
import { ANNOUNCE, HELLO, ROOM } from '../engine/tempo.js';
import { choose, distances } from '../view/choose.js';
import { createPlayer } from '../view/play.js';
import { line } from '../view/devil.js';
import { COLORS, Quit, esc, wait } from '../view/util.js';
import { GAMES, runMini, showPlaces } from '../mini/frame.js';
import { EMOTES, createNode } from './protocol.js';

const $ = id => document.getElementById(id);
/** Kratka partija ima 4 kroge. */
const LENGTHS = { kratka: 4, obicajna: ROUNDS }, SIZE = 'vrazja-gostilna:soba-miza', LONG = 'vrazja-gostilna:soba-dolzina';
const newId = () => Math.random().toString(36).slice(2, 10);

/**
 * session(run) zažene edino odprto partijo, show(zaslon), finish(...) pokaže konec, menu() se vrne na začetek, quit() vpraša za izhod.
 * query = { seed, rounds } za preizkus.
 */
export function createOnline({ session, show, finish, menu, quit, query = {} }) {
  let room = null, node = null, lobby = null, timer = 0, offs = [], view = null, endAt = 0;

  /* ------------------------------------------------------------ soba */
  const fail = async e => {
    if (e.code === 'guest') return;                          // hub je že pokazal svoje okno
    const msg = { room_full: 'Soba je polna.', room_started: 'Igra v tej sobi se je že začela.', room_not_found: 'Soba s to kodo ne obstaja.' }[e.code] || e.message;
    await ui.modal({ title: 'Ne gre', html: `<p>${esc(msg)}</p>`, actions: [{ label: 'V redu', value: true, kind: 'primary' }] });
  };
  async function create() { try { enter(await hub.createRoom({ maxPlayers: MAX_PLAYERS, isPublic: false })); } catch (e) { await fail(e); } }
  async function join(code) {
    try { enter(await hub.joinRoom(code)); } catch (e) {
      const g = e.code === 'wrong_game' && (await hub.games()).find(x => x.id === e.game);
      if (g) { const to = hub.link(g.path); location.href = `${to}${to.includes('?') ? '&' : '?'}room=${encodeURIComponent(code)}`; return; }
      try { const u = new URL(location.href); u.searchParams.delete('room'); history.replaceState(null, '', u); } catch { /* ni nujno */ }
      menu();
      await fail(e);
    }
  }
  function enter(r) {
    drop();
    room = r;
    const to = type => (p, from) => node?.onMessage(type, p, from);
    offs = [
      ...['korak', 'daj', 'akcija', 'grem', 'vzklik'].map(t => r.on(t, to(t))),
      r.on('utrip', (p, from) => {
        // začetek se je na poti izgubil: partija teče, jaz pa sem še v lobbyju
        if (p?.gid && p.gid !== node?.gid && !p.end && from === r.hostId) open({ ...r.settings, gid: p.gid }, true);
        node?.onMessage('utrip', p, from);
      }),
      r.onStart(s => { if (s.gid) open(s, false); }),
      r.on('hostChanged', ({ hostId }) => { if (hostId === hub.userId && node?.state && !lobby) ui.toast('Host je odšel, mizo vodiš ti.', { icon: '👑' }); }),
      r.on('kicked', () => { drop(); ui.toast('Host te je odstranil iz sobe.', { icon: '🚪' }); menu(); }),
    ];
    timer = setInterval(tick, 250);                          // teče tudi v skritem zavihku (tam največ enkrat na sekundo)
    if (r.status === 'playing' && r.settings.gid) open(r.settings, true); else showLobby();
  }
  function drop() {
    clearInterval(timer);
    offs.forEach(f => f());
    lobby?.destroy();
    room = node = lobby = view = null; offs = [];
    $('clock').hidden = true;
  }
  async function leave() { const r = room; node?.leave(); drop(); await r?.leave(); }
  function tick() {
    node?.tick();
    clock();
    // po koncu je soba spet lobby, da lahko pridejo novi in se začne nova runda
    if (node?.state?.phase === 'end' && room.isHost && room.status === 'playing') { endAt ||= Date.now(); if (Date.now() - endAt > 3000) { endAt = Infinity; room.setStatus('lobby').catch(() => { endAt = 0; }); } }
  }

  /* ------------------------------------------------------------ lobby */
  function showLobby(ready = false) {
    lobby?.destroy();
    show('lobby');
    lobby = ui.lobby($('lobby'), room, {
      minPlayers: 1, title: 'Vražja gostilna',
      onLeave: () => { drop(); menu(); },
      settingsForm(el) {
        const size = storage.load(SIZE, 4), len = storage.load(LONG, 'obicajna');
        el.innerHTML = `<div class="mg-field"><label class="mg-label" for="lSize">Mest za mizo (prazna dobijo računalniški gostje)</label><select class="mg-select" id="lSize">${Array.from({ length: MAX_PLAYERS - MIN_PLAYERS + 1 }, (_, i) => i + MIN_PLAYERS).map(n => `<option ${n === size ? 'selected' : ''}>${n}</option>`).join('')}</select></div>
          <div class="mg-field"><label class="mg-label" for="lLen">Dolžina partije</label><select class="mg-select" id="lLen"><option value="kratka">Kratka (krogov: ${LENGTHS.kratka})</option><option value="obicajna" ${len === 'kratka' ? '' : 'selected'}>Običajna (krogov: ${LENGTHS.obicajna})</option></select></div>`;
        return () => {
          const v = { size: +el.querySelector('#lSize').value, length: el.querySelector('#lLen').value };
          storage.save(SIZE, v.size); storage.save(LONG, v.length);
          return { ...v, gid: newId(), seed: query.seed || newId() };
        };
      },
    });
    room.setReady(ready).catch(() => {});
  }
  /** Sedeži ob začetku: igralci v sobi (brez naprav in gledalcev), nato boti do izbranega števila. Kliče jo samo host. */
  const seats = s => {
    const people = room.seatPlayers().slice(0, MAX_PLAYERS), n = Math.max(MIN_PLAYERS, people.length, Math.min(MAX_PLAYERS, s.size || 4));
    return [...people.map(p => ({ uid: p.id, name: p.nickname, bot: null, who: { avatar: p.avatar, equipped: p.equipped } })), ...guests(n - people.length, people.map(p => p.nickname)).map(g => ({ uid: null, name: g.name, bot: g.bot }))];
  };

  /* ------------------------------------------------------------ miza */
  function open(settings, back) {
    lobby?.destroy();
    lobby = null; endAt = 0;
    const key = `vrazja-gostilna:soba:${room.code}`, old = back ? storage.load(key, null, 'session') : null;
    const T = view = { queue: [], wake: null, onEmote: () => {}, refresh: () => {} }, r = room;
    node = createNode({
      uid: hub.userId, gid: settings.gid, back, saved: old?.gid === settings.gid ? old.g : null,
      hostId: () => r.hostId, present: () => r.players.map(p => p.id), send: (t, p) => r.send(t, p),
      make: () => ({ seats: seats(settings), seed: settings.seed || settings.gid, rounds: query.rounds || LENGTHS[settings.length] || ROUNDS }),
      save: g => storage.save(key, { gid: settings.gid, g }, 'session'),
      onStep: e => { T.queue.push(e); T.wake?.(); }, onInfo: () => T.refresh(), onEmote: (i, e) => T.onEmote(i, e),
    });
    const n = node;
    window.__gostilna = () => ({ s: n.state, me: n.seat, node: n });     // za preizkus v konzoli
    if (n.state) T.queue.push({ state: n.state, events: [], jump: true });
    session(own => { own.leave = leave; own.online = true; return table(own, n, T, back); });
    n.tick();
  }

  async function table(own, n, T, back) {
    const signal = own.abort.signal;
    let v = null, me = -1, list = [], run = null, sent = 0;
    show('app');
    document.body.classList.add('vg-room');
    for (const id of ['guests', 'dice', 'board', 'round', 'rule']) $(id).innerHTML = '';
    $('devil').innerHTML = '';
    $('say').innerHTML = '<span>Iščem tvoj stol …</span>';
    $('acts').innerHTML = '';
    signal.addEventListener('abort', () => { run?.ac.abort(); document.body.classList.remove('vg-room'); }, { once: true });

    const person = i => { const p = n.state.players[i], w = n.who?.[i], g = GUESTS.find(x => x.name === p.name); return { name: p.name, bot: p.bot, who: { nickname: p.name, avatar: w?.avatar || { emoji: p.bot ? g?.emoji || '🙂' : '🙂', color: '#6d3a1e' }, equipped: w?.equipped } }; };
    /** Nova plošča (začetek, vrnitev, zaostanek). */
    const fresh = s => {
      me = n.seat;
      list = s.players.map((_, i) => person(i));
      v = createPlayer({ roster: list, me, signal });
      v.reset(s);
    };
    const marks = () => n.roster.forEach(([, away], i) => { const g = $('g' + i); g?.classList.toggle('away', away); if (g) g.title = away ? 'Odsoten: igra računalnik' : ''; });

    /* --- čakanje: kdo je na potezi, razdalje, vzkliki --- */
    function waiting() {
      const s = n.state;
      if (!s || s.phase === 'end') return;
      const late = s.phase === 'mini' ? n.waiting().map(i => esc(list[i].name)) : [];
      const text = s.phase === 'mini' ? (me >= 0 && !n.sent ? 'Takoj bo mini igra …' : late.length ? `Še igrajo: <b>${late.join(', ')}</b>` : 'Vrag šteje točke …') : s.phase === 'rule' ? 'Vrag si izmišljuje pravilo …' : current(s) === me ? 'Potrjujem izbiro …' : `Na potezi: <b>${esc(list[current(s)].name)}</b>`;
      const html = `<p class="wait">${text}<small>Do ključa: ${distances(s, me)}</small></p>`;
      const box = $('acts').querySelector('.waitbox');
      if (box) { if (box.dataset.h !== html) { box.dataset.h = html; box.innerHTML = html; } return; }
      $('acts').innerHTML = `<div class="waitbox">${html}</div>${me >= 0 ? `<div class="emotes">${EMOTES.map((e, i) => `<button class="ic" data-e="${i}" aria-label="Vzklik ${e}">${e}</button>`).join('')}</div>` : ''}`;
      $('acts').querySelector('.waitbox').dataset.h = html;
      cool();
    }
    const cool = () => { const left = sent + ROOM.emote - Date.now(); $('acts').querySelectorAll('[data-e]').forEach(b => { b.disabled = left > 0; }); if (left > 0) setTimeout(cool, left + 20); };
    $('acts').addEventListener('click', e => { const b = e.target.closest('[data-e]'); if (b && n.emote(+b.dataset.e)) { sent = Date.now(); cool(); } }, { signal });
    T.onEmote = (i, e) => {
      const g = $('g' + i);
      if (!g) return;
      g.querySelector('.emo')?.remove();
      const el = document.createElement('span');
      el.className = 'emo'; el.textContent = EMOTES[e];
      g.append(el);
      setTimeout(() => el.remove(), 2400);
    };

    /* --- moja izbira ali čakanje; teče ob vrsti korakov in jo nov korak prekine --- */
    const mode = s => (s.phase === 'end' ? 'end' : me < 0 || n.sent ? 'wait' : s.phase === 'mini' ? 'mini' : s.phase !== 'rule' && current(s) === me ? 'turn' : 'wait');
    function prompt() {
      const s = n.state, m = mode(s);
      if (run && run.mode === m) { if (m === 'wait') waiting(); return; }
      run?.ac.abort();
      const ac = new AbortController(), mine = run = { mode: m, ac, done: null };
      mine.done = (async () => {
        if (m === 'end') return;
        v.hud(s.phase === 'mini' || s.phase === 'rule' ? -1 : current(s));
        if (m === 'wait') {
          waiting();
          if (s.phase === 'power') v.say(`<b>${esc(list[current(s)].name)} je na zadnjem mestu</b>. Kaj bo na plošči drugače?`);
          return;
        }
        let a;
        if (m === 'turn') a = await choose(s, me, { say: v.say, signal: ac.signal });
        else {
          $('acts').innerHTML = '';
          v.say('Dovolj sprehajanja. Mini igra!', 'laugh');
          await wait(ANNOUNCE, ac.signal);
          const note = s.players[me].bet ? 'Tvoja stava nase velja: zmagaj!' : `${s.rule === 'dvojno' ? 'Vrag časti, nagrade so dvojne' : 'Nagrade'}: ${prizes(s).join(', ')} cekinov.`;
          // ZAČASNO (do faze 04): vsak igra zase proti botom, host zbere točke
          const { scores } = await runMini(s.minis[s.round - 1], { players: list, me, seed: miniSeed(s), note, board: false, signal: ac.signal, onQuit: quit });
          a = { type: 'mini', score: scores[me] };
        }
        if (run !== mine) return;
        n.choose(a);
        if (run === mine) { run = null; if (!T.queue.length) prompt(); else waiting(); }
      })().catch(e => { if (!e.quit) console.error(e); });
    }
    T.refresh = () => { if (run && v) prompt(); };

    /* --- vrsta korakov --- */
    while (true) {
      while (!T.queue.length) await new Promise((res, rej) => { T.wake = res; if (signal.aborted) rej(new Quit()); else signal.addEventListener('abort', () => rej(new Quit()), { once: true }); });
      const steps = () => T.queue.filter(e => !e.same).length;
      if (v && !steps()) { T.queue.length = 0; marks(); prompt(); continue; }           // spremenil se je samo sedež ali host
      if (run) { const { ac, done } = run; run = null; ac.abort(); await done; }
      while (T.queue.length) {
        const e = steps() > 2 ? T.queue.splice(0).filter(x => !x.same).at(-1) : T.queue.shift();     // prevelik zaostanek: naravnost na zadnje stanje
        if (!v || e.jump || steps() > 2) {
          const first = !v && !back;
          fresh(e.state); marks();
          v.say(first ? line('start') : 'Kje smo ostali?', 'laugh');
          if (first) await wait(HELLO, signal);
          continue;
        }
        if (e.same) { marks(); continue; }
        waiting();
        for (const x of e.events) {
          if (x.type === 'places') await showPlaces(GAMES[e.state.minis[v.round() - 1]].title, list, x.places, me, ROOM.result, signal);
          await v.show(x);
          if (steps() > 2) break;
        }
        v.sync(e.state); marks();
      }
      const s = n.state;
      if (s.phase === 'end') { run = null; finish(s, me, list, v, true); $('clock').hidden = true; } else prompt();
    }
  }

  /** Zadnjih 8 s poteze vidijo vsi; če hosta ni slišati, to povemo. */
  function clock() {
    const el = $('clock'), end = node?.deadline(), left = end == null ? Infinity : Math.ceil((end - Date.now()) / 1000);
    const lost = node?.state && node.state.phase !== 'end' && node.silent, soon = left <= ROOM.warn / 1000 && left >= 0;
    el.hidden = !!lobby || !node || (!lost && !soon);
    if (!el.hidden) el.textContent = lost ? 'Čakam na hosta …' : `⏳ ${left}`;
  }

  return { create, join, leave, again: () => { if (room && !room.left) showLobby(!room.isHost); else menu(); }, get active() { return !!room; } };
}
