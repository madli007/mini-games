/* =====================================================================
   HERODLE — dvoboj (prompt 15): soba, runde, prenos hosta, TV pogled.

   Host je vir resnice: vodi G (duel/logic.js), preverja poskuse in stanje pošlje po vsakem dogodku
   in vsaj vsaki 2 s. Ugibanje teče v OBSTOJEČIH modulih načinov (ctx.archive.duel), lokalno.
   Protokol sporočil: games/herodle/README.md, »Dvoboj«.
   Parametri: ?room=KODA · ?tv=1 (samo zaslon) · ?fast=1 (runda 20 s, razkritje 3 s; velja pri hostu)
   ===================================================================== */
import * as D from './logic.js';
import * as V from './view.js';
import { hintEntry, compare, cmpOpts } from '../logic.js';
import { powFx } from '../share.js';
import { TIER } from '../collection.js';
import * as S from '../../../shared/storage.js';

const SEND_MS = 2000;        // host: stanje vsaj tako pogosto
const GONE_MS = 10000;       // toliko časa čakamo na osvežitev strani
const RETRY_MS = 1500;       // ponovitev izgubljenega poskusa ali zahteve po svojih poskusih
const Q = new URLSearchParams(location.search);
const FAST = Q.get('fast') === '1';
const REVEAL = FAST ? 3000 : D.REVEAL_MS;
const rid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);

/**
 * @param {{hub, ui, util, heroes:any[], byId:Map, sound, herodex, unlock:(k:string)=>any, showLegend:Function, modes:Object<string, any>,
 *          today:()=>string, onEnter:()=>void, onExit:()=>void}} host
 */
export function createDuel(host) {
  const { hub, ui, heroes, byId, sound } = host;
  const root = document.querySelector('#duelRoot');
  let isTV = hub.tvView();   // naprava (hub.device) vedno TV; sicer stikalo zavihka
  let open = false, room = null, G = null, cfg = { ...D.DEF_CFG };
  let lobby = null, timer = null, offs = [], scene = '', mod = null;
  let my = null;                          // { key, ids[], gaveUp, ms, ready } — moji poskusi v rundi
  let lastSend = 0, lastAsk = 0, countKey = '', resultsFor = '', busy = false;
  const peers = new Map();                // id → { tv } (iz sporočil hello)
  const seen = new Map();                 // id → zadnjič prisoten (ms)
  const bye = new Set();                  // izrecno odšli

  const ME = () => hub.userId;
  const key = k => `herodle:duel:${k}:${ME()}`;
  const roundKey = () => (G ? `${G.gid}:${G.round}` : '');
  const tvOf = id => (id === ME() ? isTV : !!peers.get(id)?.tv || !!room?.players.find(p => p.id === id)?.device);   // naprava (TV) ni igralec
  const who = id => ({ ...(G?.roster.find(p => p.id === id) || { nickname: '???', avatar: { emoji: '❔', color: '#888' } }), ...(room?.players.find(p => p.id === id) || {}), id });
  const modeKey = c => (c.mode === 'klasika' ? c.pool : c.mode);
  const iPlay = () => !isTV && !!G && D.inRound(G).some(p => p.id === ME());
  const env = () => ({ ui, me: ME(), who, tv: isTV });
  const q = s => root.querySelector(s);

  /* ================================================================ vstop in izhod */

  function enter() {
    if (open) return;
    open = true;
    host.onEnter();
    document.body.classList.add('hd-duel');
    root.hidden = false;
    applyTv();
  }
  function exit() {
    cleanup();
    open = false;
    root.hidden = true; root.innerHTML = '';
    document.body.classList.remove('hd-duel', 'hd-tv');
    isTV = hub.setTvView(false);
    host.onExit();
  }
  function cleanup() {
    unmountMode();
    lobby?.destroy(); lobby = null;
    clearInterval(timer); timer = null;
    offs.forEach(f => f()); offs = [];
    room = null; G = null; my = null; scene = ''; countKey = ''; resultsFor = '';
    peers.clear(); seen.clear(); bye.clear();
    closeOverlays();
  }
  /** Okna in odštevalnik prejšnje faze ne smejo prekriti nove (npr. »Obupaš?« ob izteku časa). */
  function closeOverlays() { document.querySelectorAll('.mg-modal-back, .mg-countdown').forEach(e => e.remove()); }

  function setParam(k, v) {
    try { const u = new URL(location.href); if (v == null) u.searchParams.delete(k); else u.searchParams.set(k, v); history.replaceState(null, '', u); } catch { /* */ }
  }
  function applyTv() { document.body.classList.toggle('hd-tv', open && isTV); }
  function setTv(v) { isTV = hub.setTvView(!!v); applyTv(); if (room) hello(false); }

  function showStart() {
    enter();
    setScene('start');
    root.innerHTML = V.startScreen({ tv: isTV });
    q('#dlTv').addEventListener('change', e => setTv(e.target.checked));
    q('#dlCreate').addEventListener('click', () => connect(() => hub.createRoom({ maxPlayers: D.MAX_PLAYERS, settings: cfg })));
    q('#dlJoin').addEventListener('submit', e => { e.preventDefault(); const c = q('#dlCode').value.trim(); if (c) connect(() => hub.joinRoom(c), c); });
    q('#dlBack').addEventListener('click', exit);
  }

  /** Vstop iz povezave (?room=, ?tv=1). Vrne true, če dvoboj prevzame zaslon. */
  function fromUrl() {
    const code = hub.roomFromUrl();
    if (!code && !isTV) return false;
    showStart();
    if (code) connect(() => hub.joinRoom(code), code);
    return true;
  }

  async function connect(get, code = '') {
    if (busy) return;
    busy = true;
    root.querySelectorAll('button').forEach(b => { b.disabled = true; });
    try {
      wire(await get());
    } catch (e) {
      if (e.code === 'wrong_game') {
        const g = (await hub.games()).find(x => x.id === e.game);
        if (g) { const u = new URL(hub.link(g.path)); u.searchParams.set('room', code.toUpperCase()); location.href = u.href; return; }
      }
      const msg = { room_full: 'Soba je polna (največ 10, tudi TV zasede mesto).', room_started: 'Dvoboj se ravno začenja — poskusi znova čez nekaj sekund.', room_not_found: 'Soba s to kodo ne obstaja.' }[e.code] || e.message;
      console.warn('[herodle] dvoboj', e.code || e);
      setParam('room', null);
      showStart();
      ui.toast(msg, { icon: '⚠️', duration: 4000 });
    } finally { busy = false; }
  }

  async function leave() {
    const playing = G && G.phase !== 'over' && G.roster.some(p => p.id === ME() && !p.left);
    if (playing && !(await ui.confirm('Dosedanje točke ostanejo na lestvici. Z isto kodo se lahko vrneš.', { title: 'Zapustiš dvoboj?', yes: 'Zapusti', danger: true }))) return;
    const r = room;
    if (!r) return;
    r.send('bye', {});
    S.remove(key('host'), 'session');
    cleanup();
    await r.leave().catch(() => {});
    exit();
  }

  /* ================================================================ soba in sporočila */

  function wire(r) {
    room = r;
    cfg = D.sanitizeCfg(r.settings);
    if (r.isHost) {
      const saved = S.load(key('host'), null, 'session');       // osvežitev strani hosta
      if (saved?.code === r.code && saved.G?.gid && saved.G.phase !== 'over') { G = saved.G; cfg = G.cfg; }
      r.setStatus('lobby').catch(() => {});
    }
    const fromHost = from => from === r.hostId;
    offs = [
      r.on('hello', onHello),
      r.on('cfg', (p, from) => { if (fromHost(from) && !r.isHost) { cfg = D.sanitizeCfg(p); drawCfg(); } }),
      r.on('state', (p, from) => { if (p?.gid && fromHost(from) && !r.isHost) adopt(p); }),
      r.on('prog', onProg),
      r.on('askMine', (_p, from) => { if (r.isHost) sendMine(from); }),
      r.on('mine', (p, from) => { if (p?.to === ME() && fromHost(from)) restoreMine(p); }),
      r.on('back', p => { if (p?.to === ME() && r.isHost && !G && p.state?.gid) { G = D.adoptState(p.state, Date.now()); G.tok = p.tok || {}; cfg = G.cfg; broadcast(); render(); } }),
      r.on('resend', () => sendProg()),
      r.on('toLobby', (_p, from) => { if (fromHost(from)) toLobby(); }),
      r.on('bye', (_p, from) => { bye.add(from); hostTick(); }),
      r.on('start', s => { if (r.isHost) startFromLobby(D.sanitizeCfg(s)); }),
      r.on('hostChanged', ({ hostId }) => { if (hostId === ME()) takeOver(); else drawCfg(); refresh(); }),
      r.on('kicked', () => { exit(); ui.toast('Host te je odstranil iz sobe.', { icon: '🚪' }); }),
      r.onPlayers(list => { for (const p of list) seen.set(p.id, Date.now()); refresh(); }),
    ];
    timer = setInterval(tick, 250);
    hello(true);
    render();
    if (G) broadcast();
  }

  /** Pozdrav: ali sem TV; req = prosim za pozdrave in stanje; need = sem host brez stanja. */
  function hello(req) { room?.send('hello', { tv: isTV, req, need: !!(req && room.isHost && !G) }); }

  function onHello(p, from) {
    if (from === ME()) return;
    peers.set(from, { tv: !!p?.tv });
    bye.delete(from); seen.set(from, Date.now());
    if (p?.req) {
      hello(false);
      if (room.isHost) {
        room.send('cfg', cfg);
        hostTick();
        if (G) { broadcast(); sendMine(from); }
      } else if (p.need && from === room.hostId && G) room.send('back', { to: from, state: D.publicState(G, Date.now()), tok: G.tok });
    }
    refresh();
  }
  const sendMine = id => { if (G?.tok[id]) room.send('mine', { to: id, key: roundKey(), t: G.tok[id] }); };

  function onProg(p, from) {
    if (!G || p?.gid !== G.gid || p.round !== G.round) return;
    if (!room.isHost) { if (Array.isArray(p.t)) G.tok[from] = p.t; return; }     // za morebitni prevzem hosta
    if (D.applyProg(G, from, p, Date.now(), heroes, byId)) { broadcast(); hostTick(); refresh(); }
  }

  function adopt(p) {
    if (!D.isNewer(p, G)) return;
    G = D.adoptState(p, Date.now(), G);
    cfg = G.cfg;
    render();
  }

  /* ================================================================ host */

  function broadcast() {
    if (!room?.isHost || !G) return;
    G.v++;
    lastSend = Date.now();
    room.send('state', D.publicState(G, lastSend));
    S.save(key('host'), { code: room.code, G }, 'session');
  }

  function startFromLobby(c) {
    cfg = c;
    room.setStatus('lobby').catch(() => {});       // soba ostane odprta za pridružitev med igro
    if (!beginGame()) { const b = q('.mg-start'); if (b) b.disabled = false; }
  }
  /** Nova igra z vsemi prisotnimi igralci (tudi revanša: porabljeni liki ostanejo porabljeni). */
  function beginGame() {
    const players = room.players.filter(p => !tvOf(p.id));
    if (players.length < 2) {
      ui.toast('Za dvoboj sta potrebna vsaj 2 igralca (TV ne šteje).', { icon: '👥', duration: 3500 });
      return false;
    }
    G = D.newGame({ gid: rid(), cfg, players, seed: rid(), now: Date.now(), v: G?.v || 0, used: G?.used || [] });
    broadcast();
    render();
    return true;
  }

  function hostTick() {
    if (!room?.isHost || !G || G.phase === 'over') return;
    const now = Date.now();
    let changed = false;
    const here = new Set(room.players.map(p => p.id));
    // novinec: šele ko je prisoten IN je povedal, ali je TV
    for (const p of room.players) if ((p.id === ME() || peers.has(p.id)) && !tvOf(p.id) && !G.roster.some(x => x.id === p.id)) changed = D.addPlayer(G, p) || changed;
    for (const p of G.roster) {
      if (here.has(p.id)) seen.set(p.id, now);
      changed = D.setLeft(G, p.id, bye.has(p.id) || (!here.has(p.id) && now - (seen.get(p.id) || 0) > GONE_MS)) || changed;
    }
    changed = D.step(G, now, { seed: rid, heroes, revealMs: REVEAL, limitMs: FAST ? 20000 : null }) || changed;
    if (changed) { broadcast(); render(); } else if (now - lastSend > SEND_MS) broadcast();
  }

  function takeOver() {
    drawCfg();
    if (!G) { hello(true); return; }
    const now = Date.now();
    for (const p of G.roster) if (!bye.has(p.id)) seen.set(p.id, now);    // vsem dovoli, da se oglasijo
    if (G.phase !== 'over') ui.toast('Host je odšel — dvoboj vodiš ti.', { icon: '👑', duration: 3500 });
    broadcast();
    room.send('resend', {});
    render(true);
  }

  function skip() {
    if (!room?.isHost || !G) return;
    const now = Date.now();
    if (G.phase === 'play') D.endRound(G, now, heroes, REVEAL);
    else if (G.phase === 'reveal') D.advance(G, now, rid());
    else return;
    broadcast();
    render();
  }
  function toLobby() {
    G = null; my = null;
    S.remove(key('host'), 'session');
    render();
  }

  /* ================================================================ moji poskusi */

  /** Pripravi poskuse za trenutno rundo; po osvežitvi jih vrne host (sporočilo mine) ali lokalna kopija. */
  function ensureMine() {
    const k = roundKey();
    if (my?.key === k) return;
    const p = G.prog[ME()];
    my = { key: k, ids: [], gaveUp: !!p?.gaveUp, ms: p?.ms || 0, ready: !p?.guesses };
    if (my.ready) return;
    restoreMine({ key: k, t: G.tok[ME()] });
    if (!my.ready) restoreMine(S.load(key('mine'), {}, 'session'));
    if (!my.ready) askMine();
  }
  function askMine() { lastAsk = Date.now(); room.send('askMine', {}); }
  function restoreMine(p) {
    if (!G || !my || my.ready || p?.key !== my.key) return;
    const ids = D.unmaskTries(p.t, G.seed, ME(), D.duelPool(G.cfg, heroes));
    if (!ids || ids.length < (G.prog[ME()]?.guesses | 0)) return;
    my.ids = ids; my.ready = true;
    if (scene.startsWith('play')) mountMode();
  }
  /** Modul načina je shranil poskus ali predajo (ctx.store.saveGame). */
  function onLocal(k, g) {
    if (!G || my?.key !== k || k !== roundKey() || G.phase !== 'play') return;
    const ids = g.guesses.map(x => x.id || x);
    if (ids.length <= my.ids.length && !!g.gaveUp === my.gaveUp) return;
    Object.assign(my, { ids, gaveUp: !!g.gaveUp, ms: Math.max(0, Date.now() - G.startAt) });
    S.save(key('mine'), { key: k, t: myTok() }, 'session');
    sendProg();
  }
  const myTok = () => D.maskTries(my.ids, G.seed, ME(), D.duelPool(G.cfg, heroes));
  function sendProg() {
    if (!room || !G || my?.key !== roundKey() || !my.ready || (!my.ids.length && !my.gaveUp)) return;
    const e = D.evalTries(G.cfg, D.heroOfRound(G, heroes), my.ids, byId);
    if (e) room.send('prog', { gid: G.gid, round: G.round, results: e.results, solved: e.solved, guesses: my.ids.length, ms: my.ms, gaveUp: my.gaveUp, t: myTok() });
  }

  function unmountMode() { mod?.unmount(); mod = null; }

  /** Ugibanje z obstoječim modulom načina (Klasika, Emoji, Dosje), lokalna primerjava. */
  async function mountMode() {
    const el = q('#dlBoard');
    if (!el) return;
    unmountMode();
    if (!iPlay()) { el.innerHTML = '<p class="hd-panel mg-center">👀 To rundo gledaš. Igraš od naslednje.</p>'; return; }
    ensureMine();
    if (!my.ready) { el.innerHTML = '<p class="hd-panel mg-center mg-muted">Obnavljam tvoje poskuse …</p>'; return; }
    const k = my.key, c = G.cfg, hero = D.heroOfRound(G, heroes), pool = D.duelPool(c, heroes), mode = modeKey(c);
    let entry = null;
    if (c.mode !== 'klasika') {
      try { entry = hintEntry(c.mode, hero.id, { HINTS: (await import('../hints.js')).HINTS }); } catch (e) {
        console.warn('[herodle] dvoboj: namigi', e);
        if (k === roundKey() && el.isConnected) el.innerHTML = '<p class="hd-panel mg-center">Namigov ni bilo mogoče naložiti. Osveži stran.</p>';
        return;
      }
      if (!room || k !== roundKey() || G.phase !== 'play' || !el.isConnected || mod) return;
    }
    const ev = D.evalTries(c, hero, my.ids, byId) || { solved: false, lost: false };
    const cmp = id => compare(byId.get(id), hero, cmpOpts(c.pool));
    const saved = () => ({
      guesses: c.mode === 'klasika' ? my.ids.map(id => ({ id, r: cmp(id) })) : my.ids.slice(),
      solved: ev.solved, lost: ev.lost, gaveUp: my.gaveUp, hard: false, heroId: ev.solved ? hero.id : null, reported: true,
      wrong: my.ids.length - (ev.solved ? 1 : 0), hints: null, bonus: { done: true, reported: true, answers: [], stars: 0, correct: 0 },
    });
    const store = {
      getSettings: () => ({ hard: false, pool: c.pool }), setSettings() {}, loadGame: saved, saveGame: (_m, _d, g) => onLocal(k, g),
      recordDay() {}, markSolvedDay: () => false, statsDays: () => ({}), solvedDays: () => [], isDailyDone: () => false,
    };
    const date = host.today();
    mod = host.modes[c.mode];
    mod.mount(el, {
      hub, ui, util: host.util, heroes: pool, byId, sound, store, date, unlock() {}, onChange() {}, openStats() {}, showLegend: host.showLegend,
      daily: {
        async check(_m, _d, id) { const solved = id === hero.id; return { solved, result: cmp(id), ...(solved ? { heroId: id } : {}) }; },
        async giveUp() { return hero.id; },
      },
      archive: { date, mode, heroId: hero.id, hero, entry, practice: true, duel: true, endHtml: g => V.ownEnd(g, byId), onFinish() {}, onNext() {} },
    });
  }

  /* ================================================================ izris */

  function setScene(s) { scene = s; root.dataset.scene = s.split(':')[0]; }

  /** Nariši zaslon faze (enkrat na fazo), nato osveži spremenljive dele. */
  function render(force = false) {
    if (!room) return;
    const want = G ? `${G.phase}:${roundKey()}` : 'lobby';
    const changed = want !== scene;
    if (changed) {
      unmountMode();
      closeOverlays();
      lobby?.destroy(); lobby = null;
      window.scrollTo({ top: 0 });
      setScene(want);
    }
    if (changed || force) {
      if (!G) { if (changed) drawLobby(); }
      else if (G.phase === 'over') drawOver(changed);
      else if (G.phase === 'reveal') drawReveal(changed);
      else if (changed) drawPlay();          // prevzem hosta sredi runde ne sme podreti plošče
    }
    refresh();
  }

  const bar = title => `<div class="hd-dl__bar"><div class="hd-dl__title">${title}</div><span class="hd-dl__code" title="Koda sobe">Soba <b>${ui.esc(room.code)}</b></span>
    <span class="mg-spacer"></span><b class="hd-dl__time" id="dlTime" role="timer"></b><span id="dlHost"></span><button type="button" class="mg-btn mg-btn--ghost mg-btn--small" id="dlLeave">Zapusti</button></div>`;
  const bindBar = () => q('#dlLeave').addEventListener('click', leave);

  /** Gumb hosta v vrstici (po prevzemu hosta se pojavi brez ponovnega izrisa plošče). */
  function drawHostBtn() {
    const el = q('#dlHost');
    if (!el) return;
    const label = !room.isHost ? '' : G.phase === 'play' ? 'Končaj rundo' : G.phase === 'reveal' ? (G.round >= G.cfg.rounds ? 'Končni rezultat →' : 'Naslednja runda →') : '';
    if ((el.dataset.l || '') === label) return;
    el.dataset.l = label;
    el.innerHTML = label ? `<button type="button" class="mg-btn ${G.phase === 'reveal' ? 'mg-btn--primary' : 'mg-btn--ghost mg-btn--small'}" id="dlSkip">${label}</button>` : '';
    q('#dlSkip')?.addEventListener('click', async () => {
      const at = scene;
      if (G.phase === 'play' && !(await ui.confirm('Kdor še ni uganil, dobi 0 točk.', { title: 'Končam rundo?', yes: 'Končaj' }))) return;
      if (scene === at) skip();
    });
  }

  function drawPlay() {
    root.innerHTML = `${bar(V.roundTitle(G))}<div class="hd-dl__cards" id="dlCards" aria-label="Igralci"></div>${isTV ? '<div class="hd-dl__tvmsg" id="dlTvMsg"></div>' : '<div id="dlBoard" class="hd-dl__board"></div>'}`;
    bindBar();
    if (G.phase === 'count') {
      if (!isTV) q('#dlBoard').innerHTML = '<p class="hd-panel mg-center hd-dl__ready">Pripravi se …</p>';
      if (countKey !== roundKey() && G.endsAt - Date.now() > 1200) { countKey = roundKey(); ui.countdown(3, { go: 'UGIBAJ!' }); }
    } else if (!isTV) mountMode();
  }

  function drawReveal(fresh) {
    const h = G.hist.at(-1), hero = byId.get(h.heroId), mine = h.r[ME()];
    const head = isTV || !mine ? 'Iskali smo …' : mine.s ? `Bravo! +${V.points(mine.p)}` : 'Tokrat brez točk. Iskali smo …';
    root.innerHTML = `${bar(V.roundTitle(G))}<div class="hd-dl__reveal"><section><h2 class="hd-dl__head">${head}</h2>${V.revealHero(hero, byId)}</section>
      <section class="hd-panel"><h2 class="hd-h">${G.round >= G.cfg.rounds ? 'Končno stanje' : `Stanje po ${G.round}. rundi`}</h2><div id="dlTable"></div></section></div>`;
    bindBar();
    if (!fresh) return;
    powFx();
    if (mine?.s || isTV) sound.fanfare(); else sound.whoosh();
    if (!isTV && mine?.s) host.herodex.record(hero.id, { t: TIER.BRONZE, d: host.today(), m: modeKey(G.cfg), n: mine.g, src: 'dvoboj' });
  }

  function drawOver(fresh) {
    root.innerHTML = `${bar(`<b>Konec dvoboja</b> <span>${D.cfgText(G.cfg)}</span>`)}
      <div class="hd-dl__over"><section class="hd-panel"><h2 class="hd-h">Lestvica</h2>${V.table(G, { ...env(), last: false })}</section>
      <section class="hd-panel"><h2 class="hd-h">Nagrade</h2>${V.awardsHtml(D.awards(G), env()) || '<p class="mg-muted">Tokrat brez nagrad.</p>'}
      <h2 class="hd-h hd-dl__heroes">Iskali smo</h2><p>${G.hist.map(h => ui.esc(byId.get(h.heroId)?.name || '')).join(' · ')}</p></section></div>
      <div class="hd-dl__again">${room.isHost ? '<button type="button" class="mg-btn mg-btn--primary mg-btn--big" id="dlAgain">Revanša</button><button type="button" class="mg-btn mg-btn--ghost" id="dlLobby">Nove nastavitve</button>' : '<p class="mg-muted">Host lahko začne revanšo. Ostani tu.</p>'}</div>`;
    bindBar();
    q('#dlAgain')?.addEventListener('click', beginGame);
    q('#dlLobby')?.addEventListener('click', () => room.send('toLobby', {}));
    if (fresh && resultsFor !== G.gid) { resultsFor = G.gid; finish(); }
  }

  /** Konec igre: nagrade enkrat na igro (tudi po osvežitvi), nato stopničke. */
  async function finish() {
    const g = G, me = D.participants(g).find(r => r.id === ME()), won = D.isWinner(g, ME());
    const done = S.load(key('done'), null, 'session') === g.gid;
    let xp = 0;
    if (me && !isTV && !done) {
      S.save(key('done'), g.gid, 'session');
      const players = D.participants(g).length;
      const pay = hub.awardXp(D.XP_PLAY + (won ? D.XP_WIN : 0), 'herodle: dvoboj').then(r => { xp = r.granted; }).catch(e => console.warn('[herodle] dvoboj XP', e));
      (async () => {
        await hub.reportGame({ won, players, score: me.pts, daily: false });
        await hub.reportEvent('herodle:duel', 1);
        if (won) await hub.reportEvent('herodle:duel-win', 1);
        if (won && players >= D.ACH_MIN_PLAYERS) await host.unlock('dvoboj');
      })().catch(e => console.warn('[herodle] dvoboj nagrade', e));
      await Promise.race([pay, new Promise(r => setTimeout(r, 2000))]);
    }
    if (done || G?.gid !== g.gid || !scene.startsWith('over')) return;
    if (isTV || won) { sound.fanfare(); ui.winFx?.('confetti'); }
    if (isTV) return;
    const v = await ui.results(V.resultRows(g, who, xp, ME()), {
      title: 'Konec dvoboja', again: room.isHost ? 'Revanša' : 'V redu', hub: false, exit: room.isHost ? 'Lestvica' : '', extraHtml: V.awardsHtml(D.awards(g), env()),
    });
    if (v === 'again' && room?.isHost && G?.gid === g.gid && G.phase === 'over') beginGame();
  }

  /* ---------------------------------------------------------------- lobby */

  function drawLobby() {
    root.innerHTML = `<div id="dlLobbyBox"></div><section class="hd-panel hd-dl__cfg" id="dlCfg"></section>
      <label class="mg-check hd-panel"><input type="checkbox" id="dlTv" ${isTV ? 'checked' : ''}><span>📺 <b>Ta zaslon je samo TV</b>: velika mreža vseh igralcev, brez ugibanja</span></label>`;
    lobby = ui.lobby(q('#dlLobbyBox'), room, { minPlayers: 2, tvDevice: true, title: 'Herodle · dvoboj', settingsForm: () => () => ({ ...cfg }), onLeave: exit });
    q('#dlTv').addEventListener('change', e => setTv(e.target.checked));
    drawCfg();
  }
  function drawCfg() {
    const el = q('#dlCfg');
    if (!el || !room) return;
    el.innerHTML = V.cfgPanel(cfg, room.isHost);
    if (!room.isHost) return;
    el.querySelectorAll('[data-k]').forEach(b => b.addEventListener('click', () => {
      const { k, v } = b.dataset;
      cfg = D.sanitizeCfg({ ...cfg, [k]: k === 'rounds' || k === 'limit' ? +v : v });
      room.send('cfg', cfg);
      drawCfg();
    }));
  }

  /* ---------------------------------------------------------------- sprotno */

  const setHtml = (el, html) => { if (el && el._h !== html) { el._h = html; el.innerHTML = html; } };
  function refresh() {
    if (!room || !G) return;
    const c = q('#dlCards');
    if (c) { c.dataset.n = G.roster.length; setHtml(c, V.playerCards(G, env())); }
    setHtml(q('#dlTvMsg'), G.phase === 'count' ? 'Pripravite se …' : `Končali: <b>${V.doneCount(G)}</b>`);
    if (G.phase === 'reveal') setHtml(q('#dlTable'), V.table(G, env()));
    drawHostBtn();
    drawTime();
  }
  function drawTime() {
    const el = q('#dlTime');
    if (!el || !G) return;
    const now = Date.now();
    const clock = s => `⏱ ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    const left = G.endsAt == null ? null : Math.max(0, Math.ceil((G.endsAt - now) / 1000));
    const txt = G.phase === 'reveal' ? `${left} s` : G.phase !== 'play' ? '' : left != null ? clock(left) : clock(Math.max(0, Math.floor((now - G.startAt) / 1000)));
    const low = G.phase === 'play' && left != null && left <= 10;
    if (el.textContent !== txt) { el.textContent = txt; if (low && iPlay() && !D.isFinished(G.prog[ME()])) sound.tick('y'); }
    el.classList.toggle('low', low);
    const b = q('#dlBoard');
    if (b) b.inert = low && left === 0;
  }

  function tick() {
    hostTick();
    if (!room || !G) return;
    drawTime();
    if (G.phase !== 'play' || my?.key !== roundKey() || Date.now() - lastAsk < RETRY_MS) return;
    if (!my.ready) { askMine(); return; }
    // poskus, ki ga host (še) nima — izgubljeno sporočilo ali prenos hosta
    const p = G.prog[ME()];
    if (my.ids.length > (p?.guesses | 0) || (my.gaveUp && !p?.gaveUp)) { lastAsk = Date.now(); sendProg(); }
  }

  return { open: showStart, fromUrl, isOpen: () => open };
}
