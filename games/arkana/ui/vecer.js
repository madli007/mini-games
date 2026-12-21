/* =====================================================================
   ARKANA — turnirski večer v sobi (3–10 igralcev, TV neobvezen): lobby, izbira decka, žreb, krogi, lestvica, finale, podelitev.
   Soba večera hrani le razpored, kode sob in rezultate (vecer/logic.js); vsak dvoboj teče v svoji stranski sobi
   (hub.createSideRoom / joinSideRoom) z istim bindMatch kot navaden dvoboj. TV in čakajoči gledajo z bindWatch.

   Kdo kaj piše: krog vodi host sobe (hostStep), kodo sobe dvoboja prvi od para, rezultat oba (zapiše se enkrat).
   Vodja (gumbi »Začni krog«, »Odloči«) je host, če je host TV pa tudi prvi prisotni igralec.
   Sporočila sobe: vc-live (vitalnosti tekočega dvoboja, brez zapisa v bazo), vc-start (začetek s telefona, ko je host TV).
   ===================================================================== */
import * as L from '../vecer/logic.js';
import { newMatch, scoreOf } from '../online/duel-client.js';
import { sha256hex, canonDeck } from '../engine/hidden.js';
import { PRESETS } from '../decks/presets.js';
import { CARD } from '../cards/index.js';
import { esc, elIcon } from './card.js';
import { bindMatch, bindWatch, createRoom, deckChoices, recordMatch, dropRoomParam, errMsg, lobbyWatch, watchKey } from './online.js';
import { botDuel } from './sealed.js';
import { keys } from '../cloud.js';
import * as SND from '../sound.js';
import * as S from '../../../shared/storage.js';

const TV_TABLE_MS = 15000, TV_DUEL_MS = 40000;   // samodejno vrtenje na TV-ju
const LIVE_MS = 6000;                            // najmanj tako pogosto pošlji stanje svojega dvoboja
const ROOM_MAX = 16;
const ELEMENTS = ['Ogenj', 'Voda', 'Zemlja', 'Zrak', 'Svetloba', 'Senca'];
/** Ikona elementa decka (vrednost pride iz stanja sobe, zato le znani elementi). */
const elBadge = el => (ELEMENTS.includes(el) ? `<span class="vc-el vc-el--${el.toLowerCase()}" title="${el}">${elIcon(el)}</span>` : '');
const mmss = ms => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const plural = (n, a, b, c, d) => `${n} ${n % 100 === 1 ? a : n % 100 === 2 ? b : [3, 4].includes(n % 100) ? c : d}`;
const minutes = n => plural(n, 'minuta', 'minuti', 'minute', 'minut');

let A = null;
export function initEvening(api) { A = api; }

/* { room, root, ver, offs, absent, seen, live, lobby, duel, watch, sides, deck, bot, last, pin, rotate, dir, … } */
let V = null;
const uid = () => A.hub.userId;
const isTv = () => !!A.hub.device;

/* ------------------------------------------------------------ vstop in odhod */
export function createEvening() { return createRoom({ kind: 'vecer', ...L.DEFAULTS, watch: true }, ROOM_MAX); }

/** Zgodovina večerov (zaslon »Dvoboj s prijatelji«). */
export function eveningHistory() {
  const H = L.checkHistory(S.load(keys.evening(uid() || 'anon'), [])) || [];
  if (!H.length) return '';
  return `<details class="vc-hist"><summary>Prejšnji večeri (${H.length})</summary>${H.map(e => `<div class="vc-hist__row"><b>${new Date(e.t).toLocaleDateString('sl-SI')}</b> · 🏆 ${esc(e.win)} <span class="mg-muted">· ${L.FORMAT_NAME[e.fmt]}</span>
    <div class="mg-small mg-muted">${e.rows.map((r, i) => `${i + 1}. ${esc(r.n)} (${r.w}–${r.l})`).join(' · ')}</div></div>`).join('')}</details>`;
}

export async function eveningRoom(room) {
  const { ui } = A;
  V = { room, root: null, ver: 0, offs: [], absent: {}, seen: new Map(), live: {}, lobby: null, duel: null, watch: null, sides: new Map(), deck: null, bot: null, last: null, rotate: true, dir: { duel: false, i: -1, until: 0 }, parts: {}, tickAt: Date.now() };
  const me = V;
  V.offs.push(room.on('state', ({ state, version }) => take(state, version)));
  V.offs.push(room.on('status', s => { if (V === me && s === 'lobby') lobby(); }));
  V.offs.push(room.on('kicked', () => { ui.toast('Host te je odstranil iz sobe.', { icon: '🚪' }); leaveEvening(); A.menu(); }));
  V.offs.push(room.on('hostChanged', () => draw()));
  V.offs.push(room.on('vc-live', (p, from) => {
    const P = V?.root && L.findPair(V.root, p?.k);
    if (P && P.w == null && (from === P.a || from === P.b)) { const ints = x => (Array.isArray(x) ? x.slice(0, 2).map(n => n | 0) : []); V.live[P.k] = { v: ints(p.v), t: p.t | 0, p: p.p === 0 || p.p === 1 ? p.p : null, g: ints(p.g) }; draw(); }
  }));
  V.offs.push(room.on('vc-start', (_, from) => {
    const seats = room.seatPlayers();
    if (room.isHost && room.status === 'lobby' && seats.length >= L.MIN_PLAYERS && seats.some(p => p.id === from)) room.start(room.settings).catch(() => {});
  }));
  V.offs.push(room.onPlayers(ps => {
    if (V !== me) return;
    for (const p of ps) V.seen.set(p.id, p);
    noteAbsent();
    draw();
  }));
  V.offs.push(room.onStart(settings => { if (room.isHost) hostInit(settings); }));
  if (!isTv() && S.load(watchKey(room), false, 'session')) { try { await room.setWatching(true); } catch { /* */ } }
  const onVis = () => { if (document.visibilityState === 'visible') { keepAwake(); pollRoot(true); } };
  document.addEventListener('visibilitychange', onVis);
  V.offs.push(() => document.removeEventListener('visibilitychange', onVis));
  V.timer = setInterval(tick, 1000);
  const s = await room.getState().catch(() => null);
  if (V !== me) return;
  if (s?.state?.kind === 'vecer' && room.status !== 'lobby') take(s.state, s.version);
  else lobby();
}

export async function leaveEvening() {
  const v = V;
  V = null;
  if (!v) return;
  clearInterval(v.timer);
  v.duel?.bind?.destroy(); v.watch?.bind?.destroy(); v.lobby?.destroy?.();
  document.body.classList.remove('ak-tvlobby');
  try { v.wake?.release(); } catch { /* */ }
  for (const f of v.offs) try { f(); } catch { /* */ }
  for (const r of [v.duel?.room, ...v.sides.values()]) try { r?.leave(); } catch { /* */ }
  try { await v.room.leave(); } catch { /* */ }
  dropRoomParam();
}

/** Zaslon naj med večerom ne ugasne (telefon na mizi bi sicer izpadel iz sobe). */
async function keepAwake() {
  if (!V || V.wake || document.visibilityState !== 'visible' || !navigator.wakeLock) return;
  const v = V;
  v.wake = {};
  try { v.wake = await navigator.wakeLock.request('screen'); v.wake.addEventListener('release', () => { v.wake = null; }); if (V !== v) v.wake.release(); }
  catch { v.wake = null; }
}

/* ------------------------------------------------------------ stanje sobe */
function take(root, version) {
  if (!V || root?.kind !== 'vecer' || version <= V.ver) return;
  const old = V.root;
  V.root = root; V.ver = version;
  if (V.room.status === 'lobby' && root.phase === 'done') return;   // star večer, soba čaka na novega
  if (old?.id !== root.id) { V.deck = null; V.live = {}; V.last = null; V.skipFinal = V.drawn = null; V.absent = {}; noteAbsent(); }
  for (const p of L.curRound(root)?.pairs || []) if (!p.code) delete V.live[p.k];   // ponovljen dvoboj začne na novo
  if (V.lobby) { V.lobby.destroy(); V.lobby = null; document.body.classList.remove('ak-tvlobby'); }
  keepAwake();
  step();
  draw();
}

/** Atomarna sprememba stanja večera (ob konfliktu ponovno prebere). */
async function writeRoot(mut) {
  const room = V?.room;
  if (!room) return false;
  for (let k = 0; k < 10; k++) {
    const { state, version } = await room.getState();
    if (state?.kind !== 'vecer') return false;
    const next = JSON.parse(JSON.stringify(state));
    if (!mut(next)) { take(state, version); return false; }
    try { const v = await room.setState(next, { expectedVersion: version }); take(next, v); return true; }
    catch (e) { if (e.code !== 'version_conflict') throw e; await new Promise(r => setTimeout(r, 40 + Math.random() * 160)); }
  }
  throw Object.assign(new Error('preveč konfliktov'), { code: 'conflict' });
}
/** Zapis, ki ga sproži gumb: napako pokaže igralcu. */
const act = async mut => { try { return await writeRoot(mut); } catch (e) { A.ui.toast(errMsg(e), { icon: '⚠' }); return false; } };

async function pollRoot(now = false) {
  const v = V;
  if (!v || v.polling || (!now && Date.now() - (v.polled || 0) < 4000)) return;
  v.polling = true; v.polled = Date.now();
  try { const s = await v.room.getState(); if (V === v && s?.state) take(s.state, s.version); } catch { /* */ } finally { v.polling = false; }
}

function noteAbsent() {
  const now = Date.now(), here = new Set(V.room.players.map(p => p.id));
  for (const p of V.root?.players || []) { if (here.has(p.id)) delete V.absent[p.id]; else V.absent[p.id] ||= now; }
}
const isHere = id => id === L.BOT || !V.absent[id];
/** Koliko časa ima odsoten igralec še (ms); šteje od odhoda, a ne pred začetkom kroga. */
const graceLeft = id => L.NOSHOW_MS - (Date.now() - Math.max(V.absent[id] || Date.now(), L.curRound(V.root)?.at || 0));
const gone = id => !isHere(id) && graceLeft(id) <= 0;

/** Vodja: host; če je host TV (ali gledalec), tudi prvi prisotni igralec turnirja. */
function canLead() {
  const r = V.room;
  if (r.isHost) return true;
  const host = r.players.find(p => p.id === r.hostId);
  if (host && !host.device && !host.watching) return false;
  return V.root?.players.find(p => !p.out && isHere(p.id))?.id === uid();
}
const amIn = () => { const p = V.root && L.playerOf(V.root, uid()); return p && !p.out ? p : null; };

/* ------------------------------------------------------------ vodenje (host) */
async function hostInit(settings) {
  const { room } = V;
  const ps = room.seatPlayers().slice(0, L.MAX_PLAYERS).map(p => ({ id: p.id, name: p.nickname || 'Igralec', av: p.avatar, eq: p.equipped }));
  if (ps.length < 2) return;
  const cfg = {};
  for (const k of Object.keys(L.DEFAULTS)) cfg[k] = settings?.[k] ?? L.DEFAULTS[k];
  const host = room.players.find(p => p.id === room.hostId);
  try {
    const { version } = await room.getState();
    const root = L.newEvening({ id: `${room.code}-${Date.now().toString(36)}`, players: ps, cfg, org: host && !host.device ? host.id : ps[0].id });
    take(root, await room.setState(root, { expectedVersion: version }));
  } catch (e) { console.warn('[arkana] večer init', e.code || e.message); }
}

async function hostStep() {
  if (!V.room.isHost || V.hosting) return;
  const root = V.root, now = Date.now();
  if (V.room.status === 'lobby') return;
  // začetek se ni zapisal (napaka omrežja, zamenjava hosta med začetkom)
  if (!root) { if (V.room.status === 'playing' && now - (V.noRoot ||= now) > 4000) { V.noRoot = now; await hostInit(V.room.settings); } return; }
  V.hosting = true;
  try {
    if (root.phase === 'done') { if (V.room.status === 'playing') await V.room.setStatus('finished'); return; }
    if (root.players.some(p => p.away && isHere(p.id))) await writeRoot(R => L.clearAway(R, isHere));
    if (root.phase === 'deck' && root.players.every(p => root.ready[p.id] || p.out)) await writeRoot(R => R.players.every(p => R.ready[p.id] || p.out) && L.startPlay(R, Date.now()));
    else if (root.phase === 'pause' && root.nextAt && now >= root.nextAt) await writeRoot(R => !!R.nextAt && Date.now() >= R.nextAt && L.startRound(R, Date.now()));
    else if (root.phase === 'play') {
      if (L.curRound(root).pairs.some(p => p.w == null && [p.a, p.b].some(id => id !== L.BOT && (gone(id) || L.playerOf(root, id)?.out || L.playerOf(root, id)?.away)))) await writeRoot(R => L.forfeits(R, gone));
      if (V && L.roundDone(V.root)) await writeRoot(R => L.advance(R, Date.now()));
    }
  } catch (e) { console.warn('[arkana] večer host', e.code || e.message); }
  finally { if (V) V.hosting = false; }
}

function tick() {
  if (!V) return;
  const now = Date.now();
  if (now - V.tickAt > 90000) for (const id of Object.keys(V.absent)) V.absent[id] = now;   // naprava je spala: odsotnosti štej znova
  V.tickAt = now;
  pollRoot();
  if (V.root && V.room.status !== 'lobby') { sendLive(); step(); direct(); }
  hostStep();
  clocks();
}

/** Stanje mojega dvoboja za semafor in čakajoče (samo broadcast). */
function sendLive() {
  const c = V.duel?.bind?.client, s = c?.state;
  if (!s || c.M.done) return;
  const p = { k: V.duel.k, v: s.players.map(P => P.vit), t: s.turn, p: s.phase === 'mulligan' ? null : s.active, g: scoreOf(c.M) };
  const j = JSON.stringify(p);
  if (j === V.sent && Date.now() - V.sentAt < LIVE_MS) return;
  V.sent = j; V.sentAt = Date.now();
  V.room.send('vc-live', p);
}

/* ------------------------------------------------------------ moj deck */
const deckKey = root => `arkana:vdeck:${root.id}:${uid()}`;
const deckList = root => {
  const own = root.cfg.decks !== 'preset' && A.col.online ? deckChoices('own').map(d => ({ ...d, kind: 'own' })) : [];
  return [...own, ...deckChoices('preset').map(d => ({ ...d, kind: 'preset' }))];
};
const isPreset = cards => { const c = canonDeck(cards); return PRESETS.some(P => canonDeck(P.list) === c); };
/** Prevladujoči element decka (edino, kar o decku vidijo drugi). */
function deckElement(cards) {
  const n = {};
  for (const id of cards) { const e = CARD[id]?.element; if (e) n[e] = (n[e] || 0) + 1; }
  return Object.entries(n).sort((a, b) => b[1] - a[1])[0]?.[0] || null;
}
async function lockEveningDeck(d) {
  const root = V.root, me = uid(), had = root.ready[me], deck = { cards: d.cards.slice(), name: d.name, kind: isPreset(d.cards) ? 'preset' : 'own', key: d.key };
  const hash = await sha256hex(canonDeck(deck.cards));
  const free = root.phase === 'deck' || root.cfg.swap;
  const ok = await act(R => {
    if (R.id !== root.id || !L.playerOf(R, me)) return false;
    R.ready[me] = { hash, kind: deck.kind, el: deckElement(deck.cards), ...(had && had.hash !== hash && !free || had?.ch ? { ch: true } : {}) };
    return true;
  });
  if (!ok || !V) return null;
  S.save(deckKey(root), deck);
  S.save('arkana:onlineDeck', d.key);
  SND.play('set');
  return (V.deck = deck);
}
function deckButtons(root, on) {
  return `<div class="ak-pick">${deckList(root).map(d => `<button data-deck="${esc(d.key)}" aria-pressed="${d.key === on}"><b>${d.icon} ${esc(d.name)}</b><small>${esc(d.desc || '')}</small></button>`).join('')}</div>`;
}
/** Izbira decka v oknu (med krogi ali ko deck manjka). */
async function askDeck(title, note = '') {
  const root = V.root;
  const k = await A.ui.modal({
    title, wide: true, html: `${note ? `<p>${note}</p>` : ''}${deckButtons(root, V.deck?.key || null)}`, actions: [{ label: 'Zapri', value: null }],
    onOpen: (box, close) => box.addEventListener('click', e => { const x = e.target.closest('[data-deck]'); if (x) close(x.dataset.deck); }),
  });
  const d = k && deckList(root).find(x => x.key === k);
  return d && V ? lockEveningDeck(d) : null;
}
/** Zaklenjeni deck: iz shrambe; na drugi napravi ga poišče po hashu med decki iz oblaka, sicer ga igralec izbere znova. */
async function myDeck() {
  const root = V.root, lock = root.ready[uid()];
  if (V.deck) return V.deck;
  const saved = S.load(deckKey(root), null);
  if (saved?.cards && lock) return (V.deck = saved);
  if (lock) for (const d of deckList(root)) if (await sha256hex(canonDeck(d.cards)) === lock.hash) return (V.deck = { cards: d.cards.slice(), name: d.name, kind: lock.kind, key: d.key });
  return askDeck('Izberi deck za večer', lock ? 'Zaklenjenega decka na tej napravi ni. Če izbereš drugega, bo ob tvojem imenu oznaka »zamenjan deck«.' : '');
}

/* ------------------------------------------------------------ moj dvoboj (stranska soba) */
async function step() {
  if (!V?.root || V.stepping) return;
  const v = V;
  v.stepping = true;
  try { await duelStep(v); }
  catch (e) { console.warn('[arkana] večer dvoboj', e.code || e.message); v.retryAt = Date.now() + 3000; }
  finally { v.stepping = false; }
}

async function duelStep(v) {
  const root = v.root, me = uid();
  const P = isTv() ? null : L.myPair(root, me), d = v.duel;
  if (d && (!P || P.k !== d.k || P.code !== d.code)) {
    if (d.finishing) return;
    const p = L.findPair(root, d.k);
    // rezultat je javil nasprotnik: moj odjemalec ga dobi vsak hip in konča sam
    if (d.bind && p?.w != null && p.by === 'duel' && Date.now() - (d.over ||= Date.now()) < 15000) return;
    closeDuel(v);
    if (p?.w != null) {
      v.last = { k: p.k, won: p.w === me, lines: [p.by === 'host' ? 'Dvoboj je zaključil vodja večera.' : p.by === 'left' ? (p.w === me ? 'Nasprotnika ni bilo.' : 'Dvoboj je izgubljen zaradi odsotnosti.') : ''].filter(Boolean) };
      if (p.by === 'host') A.hub.reportGame({ won: p.w === me, players: 2, score: p.w === me ? 1 : 0 }).catch(() => {});
    }
    draw();
  }
  if (v.bot && P?.k !== v.bot) { v.bot = null; A.setView(null); v.parts = {}; draw(); }
  if (!P || Date.now() < (v.retryAt || 0)) return;
  if (v.watch) stopWatch();
  if (P.b === L.BOT) { await startBot(v, root, P); return; }
  if (P.hold) return;
  if (!P.code) {
    // sobo ustvari prvi igralec para; če ga ni, po 15 s drugi (prva zapisana koda velja)
    if (P.a !== me && Date.now() - L.curRound(root).at < 15000) return;
    const r = await A.hub.createSideRoom({ maxPlayers: ROOM_MAX, settings: { kind: 'duel', mode: root.cfg.decks === 'preset' ? 'preset' : 'own', watch: true, vecer: v.room.code } });
    const won = V === v && await writeRoot(R => R.id === root.id && L.setCode(R, P.k, r.code)).catch(() => false);
    if (V !== v) { r.leave(); return; }
    if (!won) { r.leave(); return; }
    openDuel(v, P.k, r);
    return;
  }
  if (!v.duel) {
    let r;
    try { r = await A.hub.joinSideRoom(P.code, { watch: true }); }
    catch (e) { if (e.code === 'room_not_found') { await writeRoot(R => { const p = L.findPair(R, P.k); if (p?.code !== P.code || p.w != null) return false; delete p.code; return true; }); return; } throw e; }
    if (V !== v) { r.leave(); return; }
    openDuel(v, P.k, r);
    return;
  }
  if (v.duel.bind) { if (v.duel.room.isHost && v.duel.room.status === 'lobby') await v.duel.room.start(v.duel.room.settings); return; }
  await startDuel(v, root, P);
}

function openDuel(v, k, room) {
  const d = { k, code: room.code, room, bind: null, finishing: false, off: null };
  d.off = room.on('state', ({ state, version }) => { if (d.bind) d.bind.ingest(state, version); else step(); });
  v.duel = d;
  try { navigator.vibrate?.(200); } catch { /* */ }
  draw();
}

/** Oba sta v sobi → prvi zapiše začetek tekme (drugi po 5 s, če ga ni), nato miza. */
async function startDuel(v, root, P) {
  const d = v.duel, me = uid();
  const s = await d.room.getState();
  if (V !== v || v.duel !== d) return;
  if (s.state?.kind === 'duel') {
    if (d.room.isHost && d.room.status === 'lobby') await d.room.start(d.room.settings);
    if (V !== v || v.duel !== d || d.bind) return;
    bindDuel(v, root, P, s);
    return;
  }
  const both = [P.a, P.b].every(id => d.room.players.some(p => p.id === id));
  if (!both) { d.bothAt = null; draw(); return; }
  if (P.a !== me && Date.now() - (d.bothAt ||= Date.now()) < 5000) return;
  const M = newMatch({
    id: `${root.id}-${P.k}-${d.code}`, seats: [P.a, P.b], names: [L.nameOf(root, P.a), L.nameOf(root, P.b)],
    cfg: { mode: root.cfg.decks === 'preset' ? 'preset' : 'own', time: root.cfg.time, vit: root.cfg.vit, bo: P.bo || 1 },
  });
  try { await d.room.setState({ kind: 'duel', M }, { expectedVersion: s.version }); } catch (e) { if (e.code !== 'version_conflict') throw e; }
  setTimeout(step, 50);
}

function bindDuel(v, root, P, s) {
  const d = v.duel;
  A.show('<div data-duel></div>');
  v.parts = {};
  SND.play('shuffle');
  d.bind = bindMatch({
    room: d.room, root: s.state, version: s.version, el: A.app.querySelector('[data-duel]'),
    select: r => (r?.kind === 'duel' ? r.M : null), assign: (r, M) => ({ ...r, M }),
    ctrl: !!P.bo && v.room.players.some(p => p.device),   // v finalu je dvoboj ves čas na TV-ju
    pickDeck: async () => (await myDeck())?.cards.slice() || null,
    lockKind: () => V?.deck?.kind || 'preset',
    onLockError: async e => { if (['not_owned', 'not_preset', 'bad_size', 'too_many_copies'].includes(e.code || e.message) && V) { S.remove(deckKey(V.root)); V.deck = null; await askDeck('Izberi drug deck', esc(errMsg(e))); } },
    deckOk: async (p, deck) => {
      const r = V?.root?.ready[p === 0 ? P.a : P.b];
      return !r || r.hash === await sha256hex(canonDeck(deck)) ? null : 'deck ni enak zaklenjenemu za večer';
    },
    onDone: (b, res) => duelDone(v, d, res),
  });
}

function closeDuel(v, wait = 0) {
  const d = v.duel;
  if (!d) return;
  v.duel = null;
  v.parts = {};
  d.off?.();
  d.bind?.destroy();
  document.querySelector('.ak-leave')?.remove();
  // dvoboj je končan: soba 'finished' (strežnik šteje nedokončane sobe hosta), odhod z zamikom, da nasprotnik prebere konec
  if (d.room.isHost) d.room.setStatus('finished').catch(() => {});
  setTimeout(() => d.room.leave().catch(() => {}), wait);
}

async function duelDone(v, d, res) {
  if (V !== v || d.finishing || v.duel !== d) return;
  d.finishing = true;
  const me = uid(), root = v.root, P = L.findPair(root, d.k), c = d.bind.client, st = d.bind.stats, seat = d.bind.me;
  const opp = P.a === me ? P.b : P.a;
  let mut;
  if (res.left && !res.M) {
    // zasebni podatki dvoboja so v drugem brskalniku → tu ga ni mogoče nadaljevati
    if (!(await A.ui.confirm('Dvoboj teče v drugem brskalniku. Če ga tu zapustiš, šteje kot poraz.', { yes: 'Predaj dvoboj', danger: true }))) { d.finishing = false; return; }
    mut = R => L.setResult(R, d.k, { w: opp, by: 'left' });
  } else if (res.invalid) mut = R => L.voidDuel(R, d.k, d.code);
  else {
    const M = res.M, s = c.state;
    const stats = { hit: st.hit.map(h => h && { d: h.d, c: h.c }), best: st.best.map(b => b && { c: b.id, a: b.atk }), turns: s && s.winner != null && s.reason !== 'concede' ? s.turn : 0 };
    mut = R => L.setResult(R, d.k, { w: M.seats[M.done.w], by: M.done.left ? 'left' : 'duel', vit: s ? s.players.map(p => p.vit) : null, score: M.done.score || scoreOf(M), st: stats });
  }
  v.last = { k: d.k, won: !!res.won && !res.invalid, invalid: res.invalid, reason: res.reason, lines: [] };
  if (res.M) {
    const last = v.last, { bind, room } = d;
    recordMatch({ M: res.M, me: seat, res, room, mode: res.M.cfg.mode, audience: bind.audience || v.room.watchers().length > 0 })
      .then(o => { last.lines = o.lines; if (V === v) draw(); }).catch(e => console.warn('[arkana] večer zapis', e));
  }
  // rezultat mora v sobo večera (nasprotnik ga javi tudi sam); ob izpadu omrežja poskušaj, dokler ne uspe
  for (let k = 0; V === v; k++) {
    try { await writeRoot(mut); break; }
    catch (e) { console.warn('[arkana] rezultat večera', e.code || e.message); if (k > 40) break; await new Promise(r => setTimeout(r, 3000)); }
  }
  if (V !== v) return;
  closeDuel(v, 4000);
  draw();
  step();
}

async function startBot(v, root, P) {
  if (v.bot === P.k) return;
  const deck = await myDeck();
  if (!deck || V !== v || v.bot) return;
  v.bot = P.k;
  v.parts = {};
  const B = PRESETS[[...`${root.id}${P.k}`].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7) % PRESETS.length];
  botDuel({
    key: `arkana:vbot:${root.id}:${P.k}:${uid()}`, seed: `${root.id}:${P.k}`, myDeck: deck.cards.slice(), botDeckCards: B.list.slice(), level: 'vesc', botName: B.name,
    rules: { vit: root.cfg.vit }, reason: 'turnirski večer',
    onEnd: async won => {
      if (V !== v) return;
      v.last = { k: P.k, won, lines: ['Dvoboj z botom šteje za točke, isker ni.'] };
      await act(R => R.id === root.id && L.setResult(R, P.k, { w: won ? uid() : L.BOT, by: 'duel' }));
    },
  });
}

/* ------------------------------------------------------------ gledanje (TV, čakajoči, finale) */
async function startWatch(k) {
  const v = V, P = L.findPair(v.root, k);
  if (!P?.code || P.w != null || v.watch?.k === k || v.duel?.bind || v.bot) return;
  if (v.watch) stopWatch();
  const w = v.watch = { k, code: P.code, bind: null };
  try {
    let r = v.sides.get(P.code);
    if (!r || r.left) {
      r = await A.hub.joinSideRoom(P.code, { watch: true });
      if (V !== v) { r.leave(); return; }
      v.sides.set(P.code, r);
      if (!isTv()) await r.setWatching(true);
    }
    const s = await r.getState();
    if (V !== v || v.watch !== w) return;
    if (r.isHost && r.status === 'lobby' && s.state?.kind === 'duel') r.start(r.settings).catch(() => {});
    if (s.state?.kind !== 'duel' || s.state.M.done) { v.watch = null; return; }   // še ni začetka: direct() poskusi znova
    A.show(`<div class="vc-bar"><button class="mg-btn mg-btn--ghost mg-btn--small" data-back>← Razpored</button><b>${roundName(v.root, v.root.rounds.length - 1)}</b></div><div data-duel></div>`);
    v.parts = {};
    A.app.querySelector('[data-back]').onclick = () => { v.pin = null; v.skipFinal = v.root.rounds.length; v.dir = { ...v.dir, duel: false, until: Date.now() + TV_TABLE_MS }; stopWatch(); draw(); };
    w.bind = bindWatch({ room: r, root: s.state, version: s.version, el: A.app.querySelector('[data-duel]'), onDone: () => { if (V === v && v.watch === w) { stopWatch(); v.pin = null; v.dir = { ...v.dir, duel: false, until: Date.now() + TV_TABLE_MS }; draw(); } } });
    w.off = r.on('state', ({ state, version }) => w.bind?.ingest(state, version));
  } catch (e) {
    console.warn('[arkana] gledanje', e.code || e.message);
    if (V === v && v.watch === w) v.watch = null;
    v.watchRetry = Date.now() + 4000;
  }
}
function stopWatch() {
  const w = V?.watch;
  if (!w) return;
  V.watch = null;
  V.parts = {};
  w.off?.();
  w.bind?.destroy();
}
/** Sobe prejšnjega kroga, ki sem jih gledal. */
function dropSides(all = false) {
  const live = new Set(all ? [] : (L.curRound(V.root)?.pairs || []).map(p => p.w == null && p.code));
  for (const [code, r] of V.sides) if (!live.has(code) && V.watch?.code !== code) {
    V.sides.delete(code);
    if (r.isHost && r.status !== 'finished') r.setStatus('finished').catch(() => {});
    r.leave().catch(() => {});
  }
}

/** Kaj naj kaže TV (vrtenje, izbrani dvoboj, finale) in samodejno gledanje finala na telefonih. */
function direct() {
  const v = V, root = v.root, now = Date.now();
  dropSides();
  const w = v.watch && L.findPair(root, v.watch.k);
  if (v.watch && v.watch.bind && (!w || w.code !== v.watch.code || (w.w != null && now - (v.watch.over ||= now) > 8000))) { stopWatch(); draw(); }
  if (root.phase !== 'play' || v.duel || v.bot || now < (v.watchRetry || 0)) return;
  const R = L.curRound(root), run = R.pairs.filter(p => p.w == null && p.code && v.live[p.k]);
  if (R.final) { if (run.length && !v.watch && v.skipFinal !== root.rounds.length && !L.myPair(root, uid())) startWatch(run[0].k); return; }
  if (!isTv()) return;
  if (v.pin && run.some(p => p.k === v.pin)) { if (v.watch?.k !== v.pin) startWatch(v.pin); return; }
  if (!v.rotate || !run.length || now < v.dir.until) return;
  if (v.dir.duel) { v.dir = { duel: false, i: v.dir.i, until: now + TV_TABLE_MS }; stopWatch(); draw(); return; }
  const i = (v.dir.i + 1) % run.length;
  v.dir = { duel: true, i, until: now + (run.length === 1 ? 3 : 1) * TV_DUEL_MS };
  startWatch(run[i].k);
}

/* ------------------------------------------------------------ lobby */
function lobby() {
  const { ui } = A, room = V.room;
  if (V.duel) closeDuel(V);
  stopWatch();
  V.bot = null; V.parts = {};
  V.lobby?.destroy?.();
  const prev = V.root?.phase === 'done' ? V.root : null;
  A.show(`<section class="ak-screen mg-container ak-vclobby"><div data-lobby></div><div class="ak-askstart" data-ask></div>
    <div class="mg-card mg-stack"><h3 class="mg-title" style="margin:0">🏆 Kako poteka večer</h3>
      <p class="mg-small" style="margin:0">Vsak zaklene en deck za cel večer. Aplikacija izžreba pare, dvoboji kroga tečejo hkrati na telefonih in računalnikih, zmaga prinese ${L.POINTS} točke. Kdor čaka, lahko gleda. Na koncu se prva dva pomerita v finalu. Če se ti stran zapre, odpri isto povezavo in nadaljuj.</p>
      <p class="mg-small mg-muted" style="margin:0">Igra lahko ${L.MIN_PLAYERS}–${L.MAX_PLAYERS} igralcev${A.col.online ? '' : '; brez povezave so na voljo le prednastavljeni decki'}. Kdor pride po začetku, gleda.</p></div>
    ${prev ? `<div class="mg-card mg-stack"><h3 class="mg-title" style="margin:0">Zadnji večer</h3>${tableHTML(prev)}</div>` : ''}</section>`);
  const L0 = ui.lobby(A.app.querySelector('[data-lobby]'), room, {
    minPlayers: L.MIN_PLAYERS, maxSeats: L.MAX_PLAYERS, title: '🏆 Turnirski večer', ...lobbyWatch(room),
    onLeave: () => { leaveEvening(); A.duelHome(); },
    settingsForm: el => settingsForm(el, room),
  });
  const ask = A.app.querySelector('[data-ask]');
  const upd = () => {
    const seats = room.seatPlayers(), can = seats.length >= L.MIN_PLAYERS && !seats.some(p => p.id === room.hostId) && seats[0]?.id === uid();
    ask.innerHTML = can ? '<button class="mg-btn mg-btn--primary mg-btn--big" data-start>▶ Začni večer</button><p class="mg-small mg-muted" style="margin:4px 0 0">Host sobe je TV — večer lahko začneš s telefona.</p>' : '';
  };
  const off = room.onPlayers(upd);
  ask.addEventListener('click', e => { if (e.target.closest('[data-start]')) { SND.play('click'); room.send('vc-start'); } });
  V.lobby = { destroy: () => { off(); V?.formOff?.(); L0.destroy(); } };
}

function settingsForm(el, room) {
  const s = { ...L.DEFAULTS, ...(room.settings || {}) };
  const sel = (id, label, opts) => `<div class="mg-field"><label class="mg-label" for="vc-${id}">${label}</label><select class="mg-select" id="vc-${id}">${opts.map(([k, t]) => `<option value="${k}" ${String(k) === String(s[id]) ? 'selected' : ''}>${t}</option>`).join('')}</select></div>`;
  el.innerHTML = `<p class="vc-plan" data-plan></p>
    <details class="vc-set"><summary>Nastavitve večera</summary><div class="mg-grid mg-grid--2" style="gap:10px;margin-top:8px">
      ${sel('format', 'Oblika', [['auto', 'samodejno'], ['rr', 'vsak z vsakim (do 6)'], ['swiss', 'švicarski sistem'], ['ko', 'izločanje']])}
      ${sel('rounds', 'Krogi (švicarski)', [[0, 'samodejno'], [3, '3 krogi'], [4, '4 krogi'], [5, '5 krogov']])}
      ${sel('final', 'Finale prvih dveh', [[3, 'najboljši iz 3'], [1, 'ena igra'], [0, 'brez finala']])}
      ${sel('decks', 'Decki', [['any', 'lastni ali prednastavljeni'], ['preset', 'samo prednastavljeni']])}
      ${sel('time', 'Čas poteze', [[60, '60 s'], [90, '90 s'], [180, '180 s'], [0, 'brez']])}
      ${sel('vit', 'Vitalnost', [[4000, '4000'], [6000, '6000']])}
      ${sel('odd', 'Liho število igralcev', [['bye', 'prost krog'], ['bot', 'dvoboj z botom']])}
      ${sel('swap', 'Menjava decka med krogi', [['false', 'ne'], ['true', 'dovoljena']])}
      ${sel('roundMin', 'Opozorilo, če krog traja', [[0, 'brez'], [20, '20 min'], [30, '30 min'], [45, '45 min']])}
    </div></details>`;
  const v = id => el.querySelector('#vc-' + id)?.value;
  const read = () => ({ format: v('format'), rounds: +v('rounds'), final: +v('final'), decks: v('decks'), time: +v('time'), vit: +v('vit'), odd: v('odd'), swap: v('swap') === 'true', roundMin: +v('roundMin') });
  const upd = () => {
    const box = el.querySelector('[data-plan]');
    if (!box) return;
    const n = Math.min(L.MAX_PLAYERS, room.seatPlayers().length);
    if (n < L.MIN_PLAYERS) { box.textContent = 'Oblika se prilagodi številu igralcev.'; return; }
    const p = L.planFor(n, read());
    box.textContent = `${plural(n, 'igralec', 'igralca', 'igralci', 'igralcev')}: ${L.FORMAT_NAME[p.kind]}, ${plural(p.rounds, 'krog', 'kroga', 'krogi', 'krogov')}${p.kind !== 'ko' && p.final ? ' + finale' : ''} · približno ${minutes(L.estimateMin(p))}`;
  };
  el.addEventListener('change', upd);
  V.formOff?.();
  V.formOff = room.onPlayers(upd);
  return () => ({ kind: 'vecer', watch: true, ...read() });
}

/* ------------------------------------------------------------ prikaz */
const person = id => {
  if (id === L.BOT) return '<span class="vc-who">🤖 Bot</span>';
  const p = V.seen.get(id), r = L.playerOf(V.root, id);
  const q = p && !p.device ? p : r ? { id, nickname: r.name, avatar: r.av, equipped: r.eq || {} } : null;
  return q ? A.ui.who({ ...q, device: false }, 'sm', { link: false }) : esc(L.nameOf(V.root, id));
};
const offIcon = id => (id !== L.BOT && V.root.phase !== 'done' && !isHere(id) ? ' <span title="Ni povezan">🔌</span>' : '');

function pairHTML(root, R, p, o = {}) {
  const live = V.live[p.k], now = root.phase === 'play' && R === L.curRound(root), open = now && p.w == null, me = uid();
  const side = (id, i) => {
    const v = p.w == null ? live?.v[i] : p.vit && p.vit[i] | 0;
    const g = p.bo === 3 ? (p.w == null ? live?.g[i] : p.score && p.score[i] | 0) : null;
    return `<div class="vc-side ${p.w === id ? 'is-win' : p.w != null ? 'is-lose' : ''} ${open && live?.p === i ? 'is-turn' : ''}">
      <span class="vc-side__who" ${o.draw ? 'data-draw' : ''}>${person(id)}${offIcon(id)}</span>${g != null ? `<b class="vc-score">${g}</b>` : ''}${v != null ? `<b class="vc-vit">${v}</b>` : ''}</div>`;
  };
  if (!p.b) return `<div class="vc-pair vc-pair--bye">${person(p.a)}<small>prost krog${p.rest ? '' : ` (+${L.POINTS})`}</small></div>`;
  const st = p.w != null ? (p.by === 'left' ? 'brez boja' : p.by === 'host' ? 'odločil vodja' : 'končano') : !now ? '' : p.hold ? '⚠ čaka na odločitev vodje' : p.b === L.BOT ? 'dvoboj z botom' : live ? `poteza ${live.t}` : p.code ? 'se začenja …' : 'čaka na igralca …';
  const watch = open && live && p.a !== me && p.b !== me && !V.duel;
  return `<div class="vc-pair ${open ? 'is-open' : ''} ${p.a === me || p.b === me ? 'is-mine' : ''}">${side(p.a, 0)}${side(p.b, 1)}
    <div class="vc-pair__foot"><small>${st}</small><span>${watch ? `<button class="mg-btn mg-btn--cyan mg-btn--small" data-watch="${esc(p.k)}">👀 Glej</button>` : ''}${open && canLead() ? `<button class="mg-btn mg-btn--ghost mg-btn--small" data-decide="${esc(p.k)}" title="Vodja: odloči ali ponovi dvoboj">⚖</button>` : ''}</span></div></div>`;
}
const roundName = (root, r) => {
  const R = root.rounds[r];
  if (R?.final) return 'Finale';
  if (root.fmt.kind === 'ko') { const left = root.fmt.rounds - r; return left === 2 ? 'Polfinale' : left === 3 ? 'Četrtfinale' : `Krog ${r + 1}`; }
  return `Krog ${r + 1}/${root.fmt.rounds}`;
};

function tableHTML(root) {
  const rows = root.phase === 'done' ? L.ranking(root) : L.standings(root), me = uid();
  return `<table class="ak-table vc-table"><tr><th>#</th><th>Igralec</th><th title="Točke">T</th><th title="Zmage – porazi">Z–P</th><th title="Razlika vitalnosti">±</th></tr>
    ${rows.map((x, i) => { const p = L.playerOf(root, x.id), d = root.ready[x.id]; return `<tr class="${x.id === me ? 'is-me' : ''} ${p.out ? 'is-out' : ''}"><td>${i + 1}.</td><td>${elBadge(d?.el)}${esc(p.name)}${root.phase !== 'done' ? offIcon(x.id) : ''}${d?.ch ? ' <small class="mg-muted">zamenjan deck</small>' : ''}${p.out ? ' <small>odstop</small>' : ''}</td><td><b>${x.pts}</b></td><td>${x.w}–${x.l}</td><td>${x.diff > 0 ? '+' : ''}${x.diff}</td></tr>`; }).join('')}</table>`;
}
/** Drevo izločanja (tudi prihodnji krogi). */
function bracketHTML(root) {
  const n = root.fmt.rounds;
  const cell = (p, r) => {
    const s = id => (id ? `<span class="${p.w === id ? 'is-win' : p.w != null ? 'is-lose' : ''}">${esc(L.nameOf(root, id))}</span>` : `<span class="mg-muted">${r === 0 ? 'prosto' : '…'}</span>`);
    return `<div class="vc-br__m">${s(p.a)}${s(p.b)}</div>`;
  };
  return `<div class="vc-br">${Array.from({ length: n }, (_, r) => `<div class="vc-br__c"><b>${r === n - 1 ? 'Finale' : roundName(root, r)}</b>${Array.from({ length: 2 ** (n - 1 - r) }, (_, i) => cell(root.rounds[r]?.pairs[i] || {}, r)).join('')}</div>`).join('')}</div>`;
}
function pastRounds(root, skip) {
  const R = root.rounds.map((x, r) => [x, r]).filter(([, r]) => r !== skip);
  if (!R.length || isTv()) return '';
  return `<details class="vc-hist"><summary>Vsi krogi</summary>${R.reverse().map(([x, r]) => `<h4>${roundName(root, r)}</h4><div class="vc-pairs">${L.shownPairs(x).map(p => pairHTML(root, x, p)).join('')}</div>`).join('')}</details>`;
}
const hitText = (root, h) => `<b>${esc(L.nameOf(root, h.id))}</b>: ${h.d} škode v eni potezi${h.card && CARD[h.card] ? ` (${esc(CARD[h.card].name)})` : ''}`;

/** Vstavi del zaslona, le če se je spremenil (animacije in drsenje ostanejo). */
function part(name, html) {
  if (V.parts[name] === html) return false;
  const el = A.app.querySelector(`.ak-vc [data-p="${name}"]`);
  if (!el) return false;
  V.parts[name] = html;
  const open = [...el.querySelectorAll('details')].map(d => d.open);
  el.innerHTML = html;
  el.querySelectorAll('details').forEach((d, i) => { if (open[i]) d.open = true; });
  return true;
}

function draw() {
  if (!V?.root || V.lobby || V.duel?.bind || V.watch?.bind || V.bot || V.room.status === 'lobby') return;
  const root = V.root, r = root.rounds.length - 1, R = L.curRound(root);
  if (!A.app.querySelector('.ak-vc')) {
    A.show(`<section class="ak-screen mg-container ak-vc ${isTv() ? 'ak-vc--tv' : ''}"><div data-p="head"></div><div data-p="mine"></div>
      <div class="vc-main"><div data-p="body"></div><aside data-p="side"></aside></div><div data-p="foot"></div></section>`);
    V.parts = {};
    A.app.querySelector('.ak-vc').addEventListener('click', onClick);
  }
  const title = root.phase === 'deck' ? 'Izbira deckov' : root.phase === 'done' ? 'Konec večera' : roundName(root, r);
  part('head', `<div class="vc-head"><h2 class="mg-title">🏆 ${title}</h2><span class="mg-badge">soba ${esc(V.room.code)}</span>${root.phase === 'pause' || root.phase === 'play' ? '<span class="ak-timer" data-clock></span>' : ''}</div>`);
  part('mine', mineHTML(root, R));
  if (root.phase === 'deck') {
    part('body', `<div class="vc-people">${root.players.map(p => { const d = root.ready[p.id]; return `<div class="vc-person ${d ? 'is-ready' : ''}">${person(p.id)}${offIcon(p.id)}<span>${d ? `${elBadge(d.el)}${esc(d.el || '')} ✓` : p.out ? 'odstop' : '<span class="mg-muted">izbira …</span>'}</span></div>`; }).join('')}</div>`);
    part('side', '');
  } else if (root.phase === 'done') podium(root);
  else {
    const fresh = root.phase === 'pause' && V.drawn !== root.rounds.length;
    if (part('body', `<div class="vc-pairs ${R.final ? 'vc-pairs--final' : ''}">${L.shownPairs(R).map(p => pairHTML(root, R, p, { draw: root.phase === 'pause' })).join('')}</div>${pastRounds(root, r)}`) && fresh) drawAnim(root);
    const hit = root.phase === 'pause' && r > 0 ? L.bestHit(root.rounds[r - 1].pairs) : null;
    part('side', `${hit ? `<div class="mg-card vc-hit">💥 Najboljša poteza kroga<br>${hitText(root, hit)}</div>` : ''}<div class="mg-card">${root.fmt.kind === 'ko' ? bracketHTML(root) : `<h3 class="mg-title" style="margin:0 0 6px">Lestvica</h3>${tableHTML(root)}`}</div>`);
  }
  part('foot', footHTML(root));
  clocks();
}

function mineHTML(root, R) {
  const me = uid(), p = L.playerOf(root, me), last = V.last;
  if (isTv()) return root.phase === 'deck' ? '<p class="vc-note">Vsak igralec na svoji napravi izbere deck za cel večer.</p>' : '';
  const res = last && root.phase !== 'deck' && (root.phase !== 'done' || last.lines.length) ? `<div class="mg-card vc-res ${last.won ? 'is-win' : ''}"><b>${last.invalid ? '⚠ Dvoboj ni veljaven' : last.won ? '🏆 Zmaga!' : '🌑 Poraz'}</b>${last.invalid ? `<p class="mg-small">Preverjanje po koncu ni uspelo (${esc(last.reason || 'neznano')}). Dvoboj se ponovi; če spet ne uspe, odloči vodja.</p>` : ''}${last.lines.map(l => `<p class="mg-small">${l}</p>`).join('')}</div>` : '';
  if (!p) return `<p class="vc-note">👀 Gledaš turnirski večer.${root.phase === 'play' ? ' Izberi dvoboj, ki ga želiš spremljati.' : ''}</p>`;
  if (p.out) return `${res}<p class="vc-note">Odstopil si od večera.${root.phase !== 'done' && root.fmt.kind !== 'ko' ? ' <button class="mg-btn mg-btn--green mg-btn--small" data-go="return">↩ Vrni se v turnir</button>' : ''}</p>`;
  const d = root.ready[me];
  if (root.phase === 'deck') {
    if (d) return `<div class="mg-card vc-res is-win"><b>✔ Deck je zaklenjen${V.deck ? `: ${esc(V.deck.name)}` : ''}</b><p class="mg-small">Čakam ostale. Do začetka ga lahko še zamenjaš. <button class="mg-btn mg-btn--ghost mg-btn--small" data-go="deck">Zamenjaj</button></p></div>`;
    return `<div class="mg-card mg-stack"><h3 class="mg-title" style="margin:0">Izberi deck za ${root.cfg.swap ? 'prvi krog' : 'cel večer'}</h3>${root.cfg.decks !== 'preset' && !A.col.online ? '<p class="mg-small mg-muted" style="margin:0">Lastni decki delujejo samo s povezavo.</p>' : ''}${deckButtons(root, null)}</div>`;
  }
  if (root.phase === 'done') return res;
  const P = R.pairs.find(x => x.a === me || x.b === me), opp = P && (P.a === me ? P.b : P.a);
  let t;
  if (!P) t = root.fmt.kind === 'ko' && !R.final ? 'Izpadel si iz izločanja — lahko gledaš ostale dvoboje.' : R.final ? 'Finale! Ko se začne, se ti odpre samodejno.' : 'V tem krogu nimaš dvoboja.';
  else if (!P.b) t = P.w === '' ? 'Ta krog si izpustil. V naslednjem spet igraš.' : 'Ta krog imaš prosto.';
  else if (root.phase === 'pause') t = `Tvoj nasprotnik: <b>${esc(L.nameOf(root, opp))}</b>. Dvoboj se odpre sam.`;
  else if (P.w != null) t = 'Tvoj dvoboj je končan. Čakam ostale …';
  else if (P.hold) t = 'Dvoboja ni bilo mogoče preveriti. Vodja bo odločil ali ga ponovil.';
  else if (!isHere(opp)) t = `<b>${esc(L.nameOf(root, opp))}</b> ni povezan. Če se ne vrne v <b data-grace="${esc(opp)}">…</b>, zmagaš brez boja.`;
  else t = `<span class="mg-spin"></span> Povezujem z igralcem <b>${esc(L.nameOf(root, opp))}</b> …`;
  const swap = root.phase === 'pause' && root.cfg.swap ? ` <button class="mg-btn mg-btn--ghost mg-btn--small" data-go="deck">Zamenjaj deck${V.deck ? ` (${esc(V.deck.name)})` : ''}</button>` : '';
  return `${res}<p class="vc-note">${t}${swap}</p>`;
}

function footHTML(root) {
  const lead = canLead(), b = [];
  const wait = root.players.filter(p => !root.ready[p.id] && !p.out);
  if (lead && root.phase === 'deck' && wait.length && wait.length < root.players.length) b.push('<button class="mg-btn mg-btn--ghost mg-btn--small" data-go="force">▶ Začni brez čakanja na decke</button>');
  if (lead && root.phase === 'pause') b.push('<button class="mg-btn mg-btn--primary" data-go="round">▶ Začni zdaj</button>', root.nextAt ? '<button class="mg-btn mg-btn--ghost mg-btn--small" data-go="hold">⏸ Podaljšaj odmor</button>' : '');
  if (lead && root.phase !== 'done') b.push('<button class="mg-btn mg-btn--ghost mg-btn--small" data-go="people">👥 Igralci</button>');
  if (isTv() && root.phase === 'play' && !L.curRound(root).final) b.push(`<button class="mg-btn mg-btn--ghost mg-btn--small" data-go="rotate">${V.rotate ? '⏸ Ustavi vrtenje dvobojev' : '🔄 Vrti dvoboje'}</button>`);
  if (root.phase === 'done' && V.room.isHost) b.push('<button class="mg-btn mg-btn--pink" data-go="again">↻ Nov večer</button>');
  b.push('<button class="mg-btn mg-btn--ghost mg-btn--small" data-go="leave">Zapusti</button>');
  return `<div class="vc-late mg-hidden" data-late>⏳ Krog traja dlje, kot je predvideno.${lead ? ' Z gumbom ⚖ ob dvoboju ga lahko zaključiš po vitalnosti.' : ' Vodja ga lahko zaključi.'}</div><div class="vc-foot">${b.filter(Boolean).join('')}</div>`;
}

function clocks() {
  const root = V?.root;
  if (!root || !A.app.querySelector('.ak-vc')) return;
  const now = Date.now(), el = A.app.querySelector('.ak-vc [data-clock]'), R = L.curRound(root);
  if (el && root.phase === 'pause') el.textContent = root.nextAt ? `začetek čez ${mmss(root.nextAt - now)}` : 'odmor';
  if (el && root.phase === 'play') {
    const late = root.cfg.roundMin > 0 && now - R.at > root.cfg.roundMin * 60000;
    el.textContent = `⏱ ${mmss(now - R.at)}`;
    el.classList.toggle('is-low', late);
    A.app.querySelector('.ak-vc [data-late]')?.classList.toggle('mg-hidden', !late);
  }
  for (const g of A.app.querySelectorAll('.ak-vc [data-grace]')) g.textContent = mmss(graceLeft(g.dataset.grace));
}

/** Žreb: imena se nekaj trenutkov menjajo, nato se par za parom ustavi. */
function drawAnim(root) {
  V.drawn = root.rounds.length;
  SND.play('shuffle');
  const els = [...A.app.querySelectorAll('.ak-vc [data-draw]')];
  let still = false;
  try { still = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { /* */ }
  if (still || els.length < 2) return;
  const names = root.players.map(p => p.name), t0 = Date.now();
  const real = els.map(e => e.innerHTML);
  els.forEach(e => e.classList.add('is-draw'));
  const t = setInterval(() => {
    const dt = Date.now() - t0;
    els.forEach((e, i) => {
      if (!e.classList.contains('is-draw')) return;
      if (dt > 1200 + Math.floor(i / 2) * 700) { e.innerHTML = real[i]; e.classList.remove('is-draw'); if (i % 2 === 0) SND.play('flip'); }
      else e.textContent = names[Math.floor(Math.random() * names.length)];
    });
    if (!els.some(e => e.isConnected && e.classList.contains('is-draw'))) clearInterval(t);
  }, 90);
}

/* ------------------------------------------------------------ podelitev */
function podium(root) {
  const R = L.ranking(root), st = L.eveningStats(root), top = R.slice(0, 3);
  const pl = id => V.seen.get(id) || { id, nickname: L.nameOf(root, id), avatar: L.playerOf(root, id).av, equipped: L.playerOf(root, id).eq || {} };
  const col = [top[1], top[0], top[2]].map((x, i) => x && `<div class="mg-podium__col">${i === 1 ? '<div class="vc-cup">🏆</div>' : ''}${A.ui.avatar(pl(x.id), 'lg')}<div class="mg-podium__name">${esc(L.nameOf(root, x.id))}</div>
    <div class="mg-podium__score">${x.w}–${x.l} · ${x.pts} T</div><div class="mg-podium__block mg-podium__block--${[2, 1, 3][i]}">${[2, 1, 3][i]}</div></div>`).filter(Boolean).join('');
  const tile = (icon, t, html) => `<div class="vc-tile"><span>${icon}</span><div><small>${t}</small><br>${html}</div></div>`;
  const stats = [st.hit && tile('💥', 'Najmočnejša poteza', hitText(root, st.hit)), st.beast && tile('🐉', 'Najmočnejše bitje', `<b>${esc(L.nameOf(root, st.beast.id))}</b>: ${esc(CARD[st.beast.card]?.name || '?')} (${st.beast.atk})`), st.fast && tile('⚡', 'Najhitrejša zmaga', `<b>${esc(L.nameOf(root, st.fast.id))}</b> v ${st.fast.turns} potezah`)].filter(Boolean).join('');
  const first = part('body', `<div class="mg-card vc-stage"><div class="mg-podium">${col}</div>${stats ? `<div class="vc-tiles">${stats}</div>` : ''}</div>${pastRounds(root, -1)}`);
  part('side', `<div class="mg-card"><h3 class="mg-title" style="margin:0 0 6px">Končna razvrstitev</h3>${tableHTML(root)}${root.fmt.kind !== 'ko' && root.rounds.some(L.isFinal) ? '<p class="mg-small mg-muted" style="margin:6px 0 0">Prvi dve mesti je odločil finale; točke so iz rednih krogov.</p>' : ''}</div>${root.fmt.kind === 'ko' ? `<div class="mg-card">${bracketHTML(root)}</div>` : ''}`);
  if (first && V.party !== root.id) {
    V.party = root.id;
    SND.play('win');
    A.ui.winFx('confetti', { duration: 5000 });
    if (L.playerOf(root, uid())) closeEvening(root);
  }
}
/** Dosežki in zgodovina (ponovljivo: isti večer se zapiše enkrat). */
function closeEvening(root) {
  for (const k of L.eveningAch(root, uid())) A.unlock(k);
  const k = keys.evening(uid()), H = L.checkHistory(S.load(k, [])) || [];
  if (!H.some(e => e.id === root.id)) S.save(k, L.mergeHistory([L.historyEntry(root)], H));
}

/* ------------------------------------------------------------ gumbi */
async function onClick(e) {
  const t = e.target.closest('button');
  if (!t || !V) return;
  const root = V.root, { ui } = A;
  SND.unlock(); SND.play('click');
  if (t.dataset.deck) { const d = deckList(root).find(x => x.key === t.dataset.deck); if (d) { t.disabled = true; await lockEveningDeck(d); t.disabled = false; } return; }
  if (t.dataset.watch) { if (isTv()) V.pin = t.dataset.watch; await startWatch(t.dataset.watch); return; }
  if (t.dataset.decide) { decide(t.dataset.decide); return; }
  const go = t.dataset.go;
  if (go === 'deck') askDeck('Zamenjaj deck');
  if (go === 'force') { if (await ui.confirm('Kdor še ni izbral decka, ga izbere na začetku svojega dvoboja.', { yes: 'Začni' })) act(R => L.startPlay(R, Date.now())); }
  if (go === 'round') act(R => L.startRound(R, Date.now()));
  if (go === 'hold') act(R => { if (R.phase !== 'pause' || !R.nextAt) return false; R.nextAt = null; return true; });
  if (go === 'rotate') { V.rotate = !V.rotate; V.dir.until = 0; draw(); }
  if (go === 'return') act(R => L.setOut(R, uid(), false));
  if (go === 'people') people();
  if (go === 'again') V.room.setStatus('lobby').catch(er => ui.toast(errMsg(er), { icon: '⚠' }));
  if (go === 'leave') leaveAsk();
}

async function leaveAsk() {
  const root = V.root, active = amIn() && root.phase !== 'done';
  if (active) {
    const v = await A.ui.modal({
      title: 'Zapusti večer', html: '<p><b>Samo za zdaj:</b> vrneš se z isto kodo ali povezavo. Če te ni 4 minute od začetka kroga, ta krog izgubiš.</p><p><b>Odstop:</b> vsi tvoji preostali dvoboji štejejo kot porazi.</p>',
      actions: [{ label: 'Ostanem', value: null }, { label: 'Samo za zdaj', value: 'go' }, { label: 'Odstopam', value: 'out', kind: 'danger' }],
    });
    if (!v || !V) return;
    if (v === 'out') await act(R => L.setOut(R, uid(), true) && (L.forfeits(R, () => false), true));
  }
  await leaveEvening();
  A.duelHome();
}

/** Vodja zaključi ali ponovi dvoboj, ki se je zataknil. */
async function decide(k) {
  const root = V.root, P = L.findPair(root, k), live = V.live[k];
  if (!P || P.w != null) return;
  const na = L.nameOf(root, P.a), nb = L.nameOf(root, P.b), lead = live && live.v[0] !== live.v[1] ? (live.v[0] > live.v[1] ? 0 : 1) : null;
  const v = await A.ui.modal({
    title: `${na} : ${nb}`,
    html: `<p>Uporabi, če se je dvoboj zataknil ali traja predolgo. Odločitve ni mogoče razveljaviti.</p>${live ? `<p>Vitalnost: ${esc(na)} <b>${live.v[0]}</b>, ${esc(nb)} <b>${live.v[1]}</b>.</p>` : ''}`,
    actions: [
      { label: 'Prekliči', value: null }, ...(P.b !== L.BOT ? [{ label: '↻ Ponovi dvoboj', value: 'again' }] : []),
      ...(lead != null ? [{ label: 'Po vitalnosti', value: 'vit', kind: 'primary' }] : []),
      { label: `Zmaga: ${na}`, value: 'a' }, { label: `Zmaga: ${nb}`, value: 'b' },
    ],
  });
  if (!v || !V) return;
  if (v === 'again') { act(R => L.replay(R, k)); return; }
  const i = v === 'vit' ? lead : v === 'a' ? 0 : 1;
  act(R => L.setResult(R, k, { w: i === 0 ? P.a : P.b, by: 'host', vit: v === 'vit' ? live.v : null }));
}

async function people() {
  const root = V.root;
  const k = await A.ui.modal({
    title: 'Igralci', html: `<p class="mg-small">Če nekdo odide domov, ga označi kot odstop, da ostali ne čakajo.</p><div class="mg-stack">${root.players.map(p => `<div class="mg-row" style="justify-content:space-between">${person(p.id)}${p.out && root.fmt.kind === 'ko' ? '<small class="mg-muted">odstop</small>' : `<button class="mg-btn mg-btn--small ${p.out ? 'mg-btn--green' : 'mg-btn--ghost'}" data-id="${esc(p.id)}">${p.out ? '↩ Vrni v turnir' : 'Odstop'}</button>`}</div>`).join('')}</div>`,
    actions: [{ label: 'Zapri', value: null }],
    onOpen: (box, close) => box.addEventListener('click', e => { const x = e.target.closest('[data-id]'); if (x) close(x.dataset.id); }),
  });
  const p = k && V && L.playerOf(V.root, k);
  if (!p) return;
  if (!p.out && !(await A.ui.confirm(`${p.name}: vsi preostali dvoboji štejejo kot porazi.`, { yes: 'Potrdi odstop', danger: true }))) return;
  act(R => L.setOut(R, k, !p.out) && (L.forfeits(R, () => false), true));
}
