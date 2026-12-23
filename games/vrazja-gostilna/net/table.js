/* VRAŽJA GOSTILNA — net/table.js: igra v sobi: lobby, vloga zaslona (TV, krmilnik, oboje), miza na tej napravi (vrsta korakov, izbire, čakanje, vzkliki, ura) in vrnitev po osvežitvi. Pravila mreže so v net/protocol.js. */
import { hub, ui } from '../../../shared/hub.js';
import * as storage from '../../../shared/storage.js';
import { MAX_PLAYERS, MIN_PLAYERS, ROUNDS, current, roundsFor } from '../engine/game.js';
import { prompt as quip } from '../engine/lines.js';
import { GUESTS } from '../engine/bots.js';
import { marks as boardMarks } from '../engine/marks.js';
import { momentsOf } from '../engine/moments.js';
import { VERSION } from '../engine/version.js';
import { ANNOUNCE, HELLO, ROOM, TV_PACE, podiumTime } from '../engine/tempo.js';
import { choose, distances } from '../view/choose.js';
import { createPlayer } from '../view/play.js';
import { hidePicks, showPicks } from '../view/board.js';
import { setQuiet } from '../view/sound.js';
import * as music from '../view/music.js';
import { podium, turnText } from '../view/tv.js';
import { COLORS, Quit, esc, wait } from '../view/util.js';
import { miniNote, showMini } from '../mini/frame.js';
import { ticker, wrapRoom } from './clock.js';
import { EMOTES, createNode } from './protocol.js';
import { screenOf, seatList, tvDelay } from './roles.js';
import { reloadFresh, updatedHTML } from './update.js';
import { closeIntro } from '../view/info.js';

const $ = id => document.getElementById(id);
/** Kratka partija ima 4 kroge, običajna je odvisna od velikosti mize (roundsFor). */
const SHORT = 4, SIZE = 'vrazja-gostilna:soba-miza', LONG = 'vrazja-gostilna:soba-dolzina';
/** Toliko časa po izginotju TV-ja (npr. osvežitev) telefon še ostane krmilnik. */
const TV_GRACE = 3000;
/** Toliko časa mora biti partija druge različice tiho, da jo host sobe zaključi. */
const ODD_DEAD = 10000;
const newId = () => Math.random().toString(36).slice(2, 10);

/**
 * session(run) zažene edino odprto partijo, show(zaslon), finish(...) pokaže konec, menu() se vrne na začetek, quit() vpraša za izhod.
 * rewards = nagrade (rewards.js), intro() = razlaga ob prvem obisku.
 * onScreen(vloga) ob spremembi zaslona ('tv' | 'krmilnik' | 'oboje').
 * query = { seed, rounds, mini, bad: { lag, loss } } za preizkus.
 */
export function createOnline({ session, show, finish, rewards, intro, menu, quit, onScreen = () => {}, query = {} }) {
  let room = null, node = null, lobby = null, wire = null, timer = null, offs = [], view = null, endAt = 0, screen = 'oboje', tvAt = -1e9, xp = 0, odd = null, ses = null;

  /* ------------------------------------------------------------ soba */
  const fail = async e => {
    if (e.code === 'guest') return;                          // hub je že pokazal svoje okno
    const msg = { room_full: 'Soba je polna.', room_started: 'Igra v tej sobi se je že začela.', room_not_found: 'Soba s to kodo ne obstaja.' }[e.code] || e.message;
    await ui.modal({ title: 'Ne gre', html: `<p>${esc(msg)}</p>`, actions: [{ label: 'V redu', value: true, kind: 'primary' }] });
  };
  async function create() { try { enter(await hub.createRoom({ maxPlayers: MAX_PLAYERS, isPublic: false, settings: { watch: true } })); } catch (e) { await fail(e); } }
  async function join(code) {
    try { enter(await hub.joinRoom(code, { watch: hub.tvView() })); } catch (e) {
      const g = e.code === 'wrong_game' && (await hub.games()).find(x => x.id === e.game);
      if (g) { const to = hub.link(g.path); location.href = `${to}${to.includes('?') ? '&' : '?'}room=${encodeURIComponent(code)}`; return; }
      try { const u = new URL(location.href); u.searchParams.delete('room'); history.replaceState(null, '', u); } catch { /* ni nujno */ }
      menu();
      await fail(e);
    }
  }
  /** Zaslon te naprave: TV, krmilnik (v sobi je TV) ali oboje. Preveri se ob vsakem tiku, ker TV pride in odide tudi med partijo. */
  function look() {
    if (room?.watchers().length) tvAt = Date.now();
    const next = room ? screenOf({ tv: hub.tvView(), tvHere: Date.now() - tvAt < TV_GRACE, seated: !node?.state || node.seat >= 0 }) : 'oboje';
    if (next === screen) return;
    const left = screen === 'krmilnik' && next === 'oboje' && node?.state && !lobby && node.state.phase !== 'end';
    screen = next;
    document.body.classList.toggle('vg-tv', next === 'tv');
    document.body.classList.toggle('vg-pad', next === 'krmilnik');
    setQuiet(next === 'krmilnik');
    if (left) ui.toast('TV je odšel, plošča je zdaj na telefonu.', { icon: '📺' });
    onScreen(next);
  }
  /** Ocena zamika slike na TV-ju iz izmerjenih pingov (samo skupne mini igre jih merijo). */
  function delay() {
    const n = node, lag = n.mini.lag, hosts = room.watchers().some(p => p.id === n.host), others = n.roster.flatMap(([id, away], i) => (id && !away && i !== n.seat && lag[i] != null ? [lag[i]] : []));
    const rtt = lag[n.seat] ?? 120, tvRtt = others.length ? others.reduce((a, b) => a + b, 0) / others.length : rtt;
    return tvDelay({ rtt, tvRtt, leader: hosts ? 'tv' : n.lead ? 'jaz' : 'drug' });
  }
  function enter(r) {
    drop();
    room = r;
    if (hub.tvView() && !hub.device) r.setWatching(true).catch(() => {});     // naprava je zaslon že sama po sebi
    look();
    wire = wrapRoom(r, query.bad);
    const to = type => (p, from) => node?.onMessage(type, p, from);
    offs = [
      ...['korak', 'daj', 'akcija', 'grem', 'vzklik', 'mini', 'mi', 'pos'].map(t => wire.on(t, to(t))),
      wire.on('utrip', (p, from) => {
        // začetek se je na poti izgubil: partija teče, jaz pa sem še v lobbyju
        if (p?.gid && p.gid !== node?.gid && p.gid !== odd?.gid && !p.end && from === r.hostId) open({ ...r.settings, gid: p.gid, v: p.v }, true);
        if (odd && p?.gid === odd.gid) { odd.heard = Date.now(); odd.end ||= !!p.end; }
        node?.onMessage('utrip', p, from);
      }),
      r.onStart(s => { if (s.gid) open(s, false); }),
      r.on('hostChanged', ({ hostId }) => { if (hostId === hub.userId && node?.state && !lobby) ui.toast(screen === 'tv' ? 'Host je odšel, mizo vodi ta TV.' : 'Host je odšel, mizo vodiš ti.', { icon: '👑' }); }),
      r.on('kicked', () => { drop(); ui.toast('Host te je odstranil iz sobe.', { icon: '🚪' }); menu(); }),
    ];
    timer = ticker(tick, 250);                               // teče tudi v skritem zavihku
    if (r.status === 'playing' && r.settings.gid) open(r.settings, true); else showLobby();
  }
  function drop() {
    timer?.stop();
    offs.forEach(f => f());
    lobby?.destroy();
    room = node = lobby = view = wire = timer = odd = null; offs = []; tvAt = -1e9; xp = 0;
    music.play(null);
    look();
    $('clock').hidden = true;
  }
  /**
   * Partijo vodi naprava z drugo različico igre: te mize ne odprem. Dokler teče, drugim sporočam, da ne igram in ne morem voditi (bot dobi moj stol).
   */
  function outdated(gid) {
    lobby?.destroy(); lobby = node = view = null;
    closeIntro();
    ses?.abort.abort(); ses = null;
    odd = { gid, heard: Date.now(), said: -1e9, end: false };
    look();
    $('clock').hidden = true; music.play(null);
    show('lobby');
    $('lobby').innerHTML = updatedHTML();
    const r = room;
    $('lobby').querySelector('[data-fresh]').addEventListener('click', e => { e.target.disabled = true; e.target.textContent = 'Osvežujem …'; reloadFresh(r.code); });
    $('lobby').querySelector('[data-out]').addEventListener('click', () => { leave(); menu(); });
  }
  /** Ko je tuja partija mimo ali nihče več ne vodi, se soba vrne v lobby. */
  function oddTick() {
    const T = Date.now();
    const quiet = odd.end || T - odd.heard > ODD_DEAD;
    if (room.status !== 'playing' && quiet) { odd = null; showLobby(); return; }
    if (T - odd.said >= ROOM.beat) { odd.said = T; wire.send('star', { gid: odd.gid }); }
    if (room.isHost && !odd.asked && quiet) { odd.asked = true; room.setStatus('lobby').catch(() => { if (odd) odd.asked = false; }); }
  }
  async function leave() { const r = room; node?.leave(); drop(); await r?.leave(); }
  function tick() {
    look();
    if (odd) { oddTick(); return; }
    node?.tick();
    timer?.set(node?.lead && node.mini.busy ? 33 : 250);       // skupno mini igro računam pogosteje
    clock();
    music.follow(screen === 'tv' && !lobby ? node?.state : null);
    // zapis takoj ob koncu (preživi osvežitev), izplačilo šele, ko igralec izid vidi
    if (node?.state?.phase === 'end' && node.seat >= 0) xp ||= rewards.note({ key: node.gid, state: node.state, seat: node.seat, people: node.roster.filter(([id, away], i) => id && (i === node.seat || !away)).length });
    // po koncu je soba spet lobby, da lahko pridejo novi in se začne nova runda
    if (node?.state?.phase === 'end' && room.isHost && room.status === 'playing') { endAt ||= Date.now(); if (Date.now() - endAt > 3000) { endAt = Infinity; room.setStatus('lobby').catch(() => { endAt = 0; }); } }
  }

  /* ------------------------------------------------------------ lobby */
  /** Mini igre zadnje partije v tej sobi: v naslednji imajo prednost druge. Po osvežitvi so v shrambi zavihka. */
  const lastMinis = () => (node?.state || storage.load(`vrazja-gostilna:soba:${room.code}`, null, 'session')?.g?.state)?.minis || null;
  function showLobby(ready = false) {
    lobby?.destroy();
    show('lobby');
    lobby = ui.lobby($('lobby'), room, {
      minPlayers: 1, title: 'Vražja gostilna',
      onLeave: () => { drop(); menu(); },
      settingsForm(el) {
        const size = storage.load(SIZE, 4), len = storage.load(LONG, 'obicajna');
        el.innerHTML = `<div class="mg-field"><label class="mg-label" for="lSize">Mest za mizo (prazna dobijo računalniški gostje)</label><select class="mg-select" id="lSize">${Array.from({ length: MAX_PLAYERS - MIN_PLAYERS + 1 }, (_, i) => i + MIN_PLAYERS).map(n => `<option ${n === size ? 'selected' : ''}>${n}</option>`).join('')}</select></div>
          <div class="mg-field"><label class="mg-label" for="lLen">Dolžina partije</label><select class="mg-select" id="lLen"><option value="kratka">Kratka (krogov: ${SHORT})</option><option value="obicajna" ${len === 'kratka' ? '' : 'selected'}>Običajna (krogov: ${ROUNDS}, pri 7 in 8 igralcih ${roundsFor(8)})</option></select></div>`;
        return () => {
          const v = { size: +el.querySelector('#lSize').value, length: el.querySelector('#lLen').value };
          storage.save(SIZE, v.size); storage.save(LONG, v.length);
          return { ...v, v: VERSION, watch: true, gid: newId(), seed: query.seed || newId(), prev: query.seed ? null : lastMinis() };
        };
      },
    });
    const side = document.createElement('section');
    side.className = 'mg-card mg-stack vg-role';
    side.innerHTML = `${hub.device ? '<b>📺 Ta naprava je TV</b>' : `<label class="mg-check"><input type="checkbox" ${hub.tvView() ? 'checked' : ''}> <span>📺 Ta naprava je samo zaslon (TV)</span></label>`}
      <p>TV kaže mizo in ne igra. Igralci se pridružijo s telefonom, ki je potem upravljalnik.</p><p><b>Vsak igralec potrebuje vzdevek.</b> Naprava brez vzdevka je lahko samo TV.</p>`;
    side.querySelector('input')?.addEventListener('change', async e => {
      const on = hub.setTvView(e.target.checked), r = room;
      try { await r.setWatching(on); } catch { /* prisotnost se popravi ob naslednji spremembi */ }
      if (room === r) { look(); if (!on) r.setReady(false).catch(() => {}); }
    });
    lobby.el.append(side);
    if (!hub.tvView()) { room.setReady(ready).catch(() => {}); intro(); }
  }

  /* ------------------------------------------------------------ miza */
  function open(settings, back) {
    if (settings.v !== VERSION) { outdated(settings.gid); return; }
    lobby?.destroy();
    lobby = odd = null; endAt = xp = 0;
    const key = `vrazja-gostilna:soba:${room.code}`, old = back ? storage.load(key, null, 'session') : null;
    const T = view = { queue: [], wake: null, onEmote: () => {}, mini: new Set(), moments: (back && hub.tvView() && storage.load(`${key}:trenutki`, null, 'session')?.[settings.gid]) || [], prev: null }, r = room, out = wire;
    node = createNode({
      uid: hub.userId, gid: settings.gid, back, saved: old?.gid === settings.gid ? old.g : null,
      hostId: () => r.hostId, present: () => r.players.map(p => p.id), send: (t, p) => out.send(t, p),
      make: () => ({ seats: seatList(r.seatPlayers(), settings.size), seed: settings.seed || settings.gid, rounds: query.rounds || (settings.length === 'kratka' ? SHORT : undefined), prev: settings.prev || null, mini: query.mini }),
      save: g => storage.save(key, { gid: settings.gid, g }, 'session'),
      onStep: e => {
        if (screen === 'tv' && T.prev && e.events.length && !e.jump) { const m = momentsOf(T.prev, e.events); if (m.length) { T.moments.push(...m); storage.save(`${key}:trenutki`, { [settings.gid]: T.moments }, 'session'); } }
        T.prev = e.state;
        T.queue.push(e); T.wake?.();
      }, onMini: () => { T.mini.forEach(f => f()); }, onEmote: (i, e) => T.onEmote(i, e),
      onOld: () => setTimeout(() => { if (view === T) outdated(settings.gid); }),
    });
    const n = node;
    T.prev ??= n.state;
    look();
    window.__gostilna = () => ({ s: n.state, me: n.seat, node: n, sent: out.sent, screen, delay: delay() });     // za preizkus v konzoli
    if (n.state) T.queue.push({ state: n.state, events: [], jump: true });
    session(own => { ses = own; own.leave = leave; own.online = true; own.tv = screen === 'tv'; return table(own, n, T, back); });
    n.tick();
  }

  async function table(own, n, T, back) {
    const signal = own.abort.signal, r0 = room;
    let v = null, me = -1, list = [], run = null, sent = 0;
    show('app');
    document.body.classList.add('vg-room');
    for (const id of ['guests', 'dice', 'board', 'round', 'rule']) $(id).innerHTML = '';
    $('devil').innerHTML = '';
    $('say').innerHTML = `<span>${screen === 'tv' ? 'Pripravljam mizo …' : 'Iščem tvoj stol …'}</span>`;
    $('acts').innerHTML = '';
    signal.addEventListener('abort', () => { run?.ac.abort(); document.body.classList.remove('vg-room', 'vg-turn'); }, { once: true });

    const person = i => { const p = n.state.players[i], w = n.who?.[i], g = GUESTS.find(x => x.name === p.name); return { name: p.name, bot: p.bot, who: { nickname: p.name, avatar: w?.avatar || { emoji: p.bot ? g?.emoji || '🙂' : '🙂', color: '#6d3a1e' }, equipped: w?.equipped } }; };
    /** Nova plošča (začetek, vrnitev, zaostanek). */
    const fresh = s => {
      me = n.seat;
      list = s.players.map((_, i) => person(i));
      v = createPlayer({ roster: list, me, signal });
      if (screen === 'tv') v.setBase(TV_PACE);
      v.reset(s);
    };
    const marks = () => n.roster.forEach(([, away], i) => { const g = $('g' + i); g?.classList.toggle('away', away); if (g) g.title = away ? 'Odsoten: igra računalnik' : ''; });

    /* --- čakanje: kdo je na potezi, razdalje, vzkliki --- */
    function waiting() {
      const s = n.state;
      if (!s || s.phase === 'end') return;
      const tv = screen === 'tv', text = tv && !['mini', 'rule'].includes(s.phase) ? turnText(s, list[current(s)].name) : s.phase === 'mini' ? 'Takoj bo mini igra …' : s.phase === 'rule' ? 'Vrag si izmišljuje pravilo …' : current(s) === me ? 'Potrjujem izbiro …' : s.phase === 'shop' ? `Pri pultu: <b>${esc(list[current(s)].name)}</b>` : `Na potezi: <b>${esc(list[current(s)].name)}</b>`;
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
    const mode = s => (s.phase === 'end' ? 'end' : s.phase === 'mini' ? 'mini' : me < 0 || n.sent ? 'wait' : s.phase !== 'rule' && current(s) === me ? 'turn' : 'wait');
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
          if (screen === 'tv' && s.phase !== 'rule') {
            const [id, away] = n.roster[current(s)];
            if (id && !away) showPicks(boardMarks(s));         // boti izberejo prehitro, da bi se splačalo
            ac.signal.addEventListener('abort', hidePicks, { once: true });
          }
          return;
        }
        if (m === 'mini') {
          $('acts').innerHTML = '';
          v.say(quip(s, 'mini'), 'laugh');
          await wait(Math.min(ANNOUNCE, Math.max(0, -n.mini.since)), ac.signal);
          await showMini(n.mini, { watch: f => { T.mini.add(f); return () => T.mini.delete(f); }, players: list, note: miniNote(s, me), signal: ac.signal, onQuit: quit, screen: () => screen, delay, onResult: m => rewards.mini(m, me) });
          return;                                            // naslednji korak pošlje host
        }
        document.body.classList.add('vg-turn');              // krmilnik med mojo potezo kaže samo izbiro
        if (screen === 'krmilnik') navigator.vibrate?.(60);
        const a = await choose(s, me, { say: v.say, signal: ac.signal }).finally(() => document.body.classList.remove('vg-turn'));
        if (run !== mine) return;
        n.choose(a);
        if (run === mine) { run = null; if (!T.queue.length) prompt(); else waiting(); }
      })().catch(e => { if (!e.quit) console.error(e); });
    }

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
          v.say(first ? quip(e.state, 'start') : 'Kje smo ostali?', 'laugh');
          if (first) await wait(HELLO, signal);
          continue;
        }
        if (e.same) { marks(); continue; }
        waiting();
        for (const x of e.events) {
          await v.show(x);
          if (steps() > 2) break;
        }
        v.sync(e.state); marks();
      }
      const s = n.state;
      if (s.phase !== 'end') { prompt(); continue; }
      run = null; $('clock').hidden = true;
      if (screen === 'tv') { v.hud(-1); podium(s, list, T.moments, show, signal).then(() => { own.abort.abort(); if (room === r0) showLobby(); }).catch(e => { if (!e.quit) console.error(e); }); continue; }
      if (screen === 'krmilnik') { v.hud(-1); $('acts').innerHTML = '<p class="wait">Vrag razglaša na TV-ju. Poglej gor!</p>'; await wait(podiumTime(list.length), signal); }
      finish(s, me, list, v, { room: true, xp });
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
