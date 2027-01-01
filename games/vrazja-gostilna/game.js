/* VRAŽJA GOSTILNA — game.js: meni, potek solo partije (človek in 1–7 botov), vstop v sobo, vaja mini iger, pravila in konec.
   ?seed=…  ista partija · ?mini=zdravje|pivo|pladenj|vrc|klop|misi|narocilo|vrata|cekin|runda|zamasek|sodi  samo ena mini igra (&stran=0|1: v kateri ekipi sem; misi 1 = mačka, sodi 1 = kotali) · ?krogi=2  krajša partija · ?igralcev=8  velikost mize
   ?zamik=120&izguba=5  umetna zakasnitev (ms v eno smer) in izguba (%) v sobi in v vaji · ?soba=1&mini=…  v sobi vedno ista mini igra
   ?nagrade=1  oddaja v hub, tudi dokler igra ni »live« (preizkus objave)
   ?sedez=3  človek na sedežu 3 (0–7) · ?boti=1  igra sama, hitro (samodejni preizkus) */
import { hub, ui } from '../../shared/hub.js';
import { igrajHtml, postaviMeni } from '../../shared/meni.js';
import * as storage from '../../shared/storage.js';
import { AWARDS, KEY_PRICE, MAX_PLAYERS, MIN_PLAYERS, ROUNDS, RULES, act, createGame, current, roundsFor, standings } from './engine/game.js';
import { BETS, ITEMS, MAX_ITEMS } from './engine/items.js';
import { prompt } from './engine/lines.js';
import { choose as botChoice, guests } from './engine/bots.js';
import { freeSides, miniSeed } from './engine/auto.js';
import { LOGIC } from './engine/minis.js';
import { ANNOUNCE, HELLO, THINK } from './engine/tempo.js';
import { choose, choosing, wireChoices } from './view/choose.js';
import { createPlayer } from './view/play.js';
import { devilHTML } from './view/devil.js';
import * as sound from './view/sound.js';
import { COLORS, esc, keepAwake } from './view/util.js';
import { GAMES, miniNote, runMini } from './mini/frame.js';
import { badNet } from './net/clock.js';
import { createOnline } from './net/table.js';
import { mouseButtons } from './view/tv.js';
import * as music from './view/music.js';
import { closeIntro, intro, soundPanel, statsCard } from './view/info.js';
import { itemHTML, wirePictures } from './art/pictures.js';
import { checkStats, createRewards, statKey } from './rewards.js';
import { cloudSync, merge } from '../../shared/progress.js';

const $ = id => document.getElementById(id), q = new URLSearchParams(location.search);
const num = (k, d, lo, hi) => { const v = parseInt(q.get(k), 10); return Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : d; };
const AUTO = q.get('boti') === '1', FAST = 'vrazja-gostilna:hitro', PEEK = 'vrazja-gostilna:plosca-na-telefonu', SIZE = 'vrazja-gostilna:miza', PREV = 'vrazja-gostilna:prejsnje-igre';
const SPEED = AUTO ? 12 : 1, bad = badNet(q), only = GAMES[q.get('mini')] ? q.get('mini') : null;
const rounds = q.has('krogi') ? num('krogi', ROUNDS, 1, 12) : undefined;      // sicer po velikosti mize
/** Ocena minut za enega človeka z boti (tools/vrazja-gostilna-sim.mjs). */
const MINUTES = { 2: 8, 3: 9, 4: 10, 5: 11, 6: 11, 7: 11, 8: 11 };
let size = num('igralcev', storage.load(SIZE, 4), MIN_PLAYERS, MAX_PLAYERS), fast = storage.load(FAST, false) === true;
/** Nagrade: igra oddaja šele, ko je v registru "live" (zadnje znano stanje velja tudi brez povezave). */
const LIVE = 'vrazja-gostilna:objavljena';
let isLive = storage.load(LIVE, false) === true, have = new Set();
const rewards = createRewards({ hub, store: storage, live: () => isLive || q.get('nagrade') === '1' });
let game = null;                                           // { abort, view } odprte partije ali vaje

/* ------------------------------------------------------------ miza */
const newSeed = () => String(Math.floor(Math.random() * 1e9));
/** Sedeži: človek (razen pri samodejnem preizkusu) in stalni gostje. */
function seats(n) {
  const me = AUTO ? -1 : num('sedez', 0, 0, n - 1), prof = hub.profile || { nickname: 'Gost' };
  const human = { name: prof.nickname || 'Gost', bot: null, who: prof };
  const list = guests(me < 0 ? n : n - 1, me < 0 ? [] : [human.name]).map(g => ({ name: g.name, bot: g.bot, who: { nickname: g.name, avatar: { emoji: g.emoji, color: '#6d3a1e' } } }));
  if (me >= 0) list.splice(me, 0, human);
  return { me, list };
}
const show = id => { for (const s of ['menu', 'lobby', 'app', 'over']) $(s).hidden = s !== id && !(id === 'over' && s === 'app'); document.body.classList.toggle('vg-play', id !== 'menu' && id !== 'lobby'); if (id === 'menu' || id === 'lobby') scrollTo(0, 0); };
const settings = () => { $('bSpeed').textContent = fast ? '▶▶' : '▶'; $('bSpeed').setAttribute('aria-label', fast ? 'Hitrost: hitro' : 'Hitrost: običajno'); const snd = sound.state(); $('bSound').textContent = snd.icon; $('bSound').setAttribute('aria-label', snd.label); $('bSound').title = snd.label; };

/* ------------------------------------------------------------ partija */
/** Zažene partijo ali vajo; izhod (Quit) se tiho konča v meniju. */
async function session(run) {
  closeIntro();
  game?.abort.abort();
  const own = game = { abort: new AbortController(), view: null };
  sound.unlock();
  keepAwake(own.abort.signal);
  try { await run(own); } catch (e) { if (!e.quit) throw e; } finally { if (game === own) game = null; if (!own.online) own.abort.abort(); }
}
const play = () => session(async own => {
  const signal = own.abort.signal, { me, list } = seats(size);
  // ?seed= da vedno isto partijo, zato prejšnjega izbora ne upošteva
  let s = createGame({ seed: q.get('seed') || newSeed(), players: list, rounds, prev: q.has('seed') ? null : storage.load(PREV, null) }), xp = 0;
  storage.save(PREV, s.minis);
  const key = `solo:${Date.now().toString(36)}${newSeed()}`;
  signal.addEventListener('abort', () => music.play(null), { once: true });
  const v = own.view = createPlayer({ roster: list, me, signal, fast: AUTO });
  v.setBase(fast ? 0.5 : 1);
  window.__gostilna = () => ({ s, me });                   // za preizkus v konzoli
  show('app');
  $('acts').innerHTML = '';
  v.reset(s);
  v.say(prompt(s, 'start'), 'laugh');
  await v.sleep(HELLO);
  while (s.phase !== 'end') {
    music.follow(s);
    let a;
    if (s.phase === 'mini') {
      v.calm(); v.hud(-1);
      const note = miniNote(s, me);
      v.say(prompt(s, 'mini'), 'laugh');
      $('acts').innerHTML = '';
      await v.sleep(ANNOUNCE);
      a = { type: 'mini', places: (await runMini(s.minis[s.round - 1], { players: list, me, seed: miniSeed(s), sides: s.sides, note, speed: SPEED, signal, onQuit: quit, onResult: m => rewards.mini(m, me) })).places };
    } else if (s.phase === 'rule') a = { type: 'next' };
    else if (current(s) === me) { v.calm(); v.hud(me); a = await choose(s, me, { say: v.say, signal }); } else {
      const id = current(s);
      v.hud(id);
      $('acts').innerHTML = `<p class="wait">Na potezi: <b>${esc(list[id].name)}</b></p><button class="btn hurry" data-hurry>Hitreje ▶▶</button>`;
      if (s.phase === 'power') v.say(`<b>${esc(list[id].name)} je na zadnjem mestu</b>. Kaj bo na plošči drugače?`);
      await v.sleep(THINK[s.phase]);
      a = botChoice(s, id);
    }
    const r = act(s, a);
    s = r.state;
    if (s.phase === 'end') xp = rewards.note({ key, state: s, seat: me, people: 1 });
    if (a.type === 'mini') $('acts').innerHTML = '<p class="wait">Vrag deli nagrade …</p>';
    for (const e of r.events) await v.show(e);
    v.sync(s);
  }
  finish(s, me, list, v, { xp });
});
function finish(s, me, list, v, { room = false, xp = 0 } = {}) {
  music.play(null);
  rewards.pay().then(readAch);
  v.hud(-1);
  $('acts').innerHTML = '';
  const pl = standings(s), order = list.map((_, i) => i).sort((a, b) => pl[a] - pl[b]), won = pl[me] === 1;
  sound.play(won ? 'zmaga' : 'les');
  if (!won) sound.laugh();
  $('over').innerHTML = `<div class="card"><div class="hero">${devilHTML(won ? 'beaten' : 'laugh')}</div><h2>${won ? 'Vrata so odprta!' : me < 0 ? 'Konec večera' : 'Pomivaš posodo.'}</h2>
    <p>${won ? 'Imaš največ ključev in greš domov. Vrag si te je zapomnil.' : `Domov gre ${esc(list[order[0]].name)}.${me < 0 ? '' : ' Tebe čaka kup umazanih vrčkov.'}`}</p>
    <ul class="rank">${order.map(i => `<li class="${i === me ? 'me' : ''}" style="--c:${COLORS[i]}"><b>${pl[i]}.</b><span>${ui.who(list[i].who, 'sm', { title: false, link: false })}</span><span>🗝${s.players[i].keys} 🪙${s.players[i].coins}</span></li>`).join('')}</ul>${xp ? `<p class="xp">⭐ +${xp} XP</p>` : ''}
    <button class="btn main" data-a="${room ? 'again' : 'play'}">Še ena runda</button><button class="btn" data-a="${room ? 'leave' : 'menu'}">${room ? 'Zapusti sobo' : 'Meni'}</button></div>`;
  show('over');
  $('over').scrollTop = 0;
  $('over').querySelector('.btn').focus({ preventScroll: true });
}
async function quit() {
  const own = game;
  if (!own || document.querySelector('.mg-modal-back')) return;
  if ((own.view || own.online) && !await ui.confirm(own.tv ? 'Partija teče naprej na telefonih, TV se lahko vrne s kodo sobe.' : own.online ? 'Tvoj stol prevzame računalnik, v to partijo se ne moreš vrniti.' : 'Partija se ne shrani.', { title: 'Zapustiš gostilno?', yes: 'Zapusti', no: 'Ostani', danger: true })) return;
  if (game !== own) return;
  own.abort.abort();
  own.leave?.();
  menu();
}
const practice = id => session(async own => {
  const { me, list } = seats(Math.max(size, LOGIC[id].min || 2)), want = q.has('stran') ? num('stran', 0, 0, 1) : null;
  let seed = q.get('seed') || newSeed();
  for (let k = 0; want != null && me >= 0 && k < 200 && freeSides(id, seed, list.length)?.[me] !== want; k++) seed = newSeed();
  document.body.classList.add('vg-play');
  own.abort.signal.addEventListener('abort', () => music.play(null), { once: true });
  music.mini(id);
  await runMini(id, { players: list, me, seed, next: 'V meni', speed: SPEED, bad, signal: own.abort.signal, onQuit: quit });
  menu();
});

/* ------------------------------------------------------------ meni in pravila */
const table = (title, list, more = () => '', icon = o => o.icon) => `<h3>${title}</h3><table class="vg-table"><tbody>${list.map(o => `<tr><td>${icon(o)}</td><td><b>${o.name}</b>${more(o)}<br>${o.text}</td></tr>`).join('')}</tbody></table>`;
const rulesHTML = () => `<ul class="vg-rules"><li>Zmaga, kdor ima po koncu (krogov: ${rounds || `${ROUNDS}, pri 7 in 8 igralcih ${roundsFor(8)}`}) <b>največ ključev</b>. Ob enakem številu odločijo cekini.</li><li>Ključ kupiš, ko prideš do njega ali greš mimo. Stane ${KEY_PRICE} cekinov, nato se preseli.</li><li>Pred metom lahko plačaš še eno kocko.</li><li>Po vsakem krogu je mini igra: vsak zase, v ekipah ali vsi proti vodilnemu. <b>Zadnji v njej spremeni ploščo:</b> most, sod ali ključ.</li><li>Od 2. kroga vrag vsakič postavi novo pravilo.</li><li>Pri pultu (⌂) lahko kupiš en predmet, tudi če greš samo mimo. Na voljo so trije, vsak krog drugi. Imaš lahko največ ${MAX_ITEMS}, na začetku poteze uporabiš enega.</li><li>Polja: +3 in −3 cekini, ? vragova ponudba, ⚔ dvoboj, 🍺 naslednji met +3, ⌂ pult +3 vsakič mimo.</li><li>Na koncu vrag podeli še dva ključa: ${Object.values(AWARDS).map(a => `${a.icon} <b>${a.name}</b> (${a.text})`).join(' in ')}. Ob izenačenju ga dobi revnejši.</li></ul>
  ${table('Predmeti pri pultu', Object.entries(ITEMS).map(([id, i]) => ({ id, ...i })), i => ` · ${i.price} 🪙`, i => itemHTML(i.id, i))}${table('Vragova pravila', Object.values(RULES))}${table('Vragove stave', Object.values(BETS))}`;
const help = () => ui.modal({ title: 'Pravila', html: rulesHTML(), actions: [{ label: 'V redu', value: true, kind: 'primary' }] });
/** Vaja: vse mini igre po skupinah (vsak zase, ekipi, eden proti vsem). */
const practiceHTML = () => [[undefined, 'Vsak zase'], ['ekipi', 'Ekipi'], ['sam', 'Eden proti vsem']].map(([kind, title]) => `<h3>${title}</h3><div class="vaja">${Object.values(GAMES).filter(g => LOGIC[g.id].sides === kind).map(g => `<button class="btn" data-a="mini" data-id="${g.id}">${g.title}</button>`).join('')}</div>`).join('');
let meni = null;
function menu() {
  music.play(null);
  rewards.pay().then(readAch);
  $('menu').innerHTML = `
    <div class="mg-card mg-card--glow mg-cover vg-hero"><div class="mg-cover__icon">${devilHTML('laugh')}</div><div><h1 class="mg-title">Vražja gostilna</h1>
      <p>Vrag je zaklenil vrata. Zberi največ ključev, preden zapre pipo. Kdor je v mini igri zadnji, spremeni ploščo.</p></div></div>
    <div id="nacini"></div>
    ${hub.device ? '' : `<div class="mg-card mg-stack" id="pSolo" hidden>
      <div class="vg-size"><span id="sizeL">Igralcev za mizo (s tabo)</span><div class="vg-seg" role="group" aria-labelledby="sizeL">${Array.from({ length: MAX_PLAYERS - MIN_PLAYERS + 1 }, (_, i) => i + MIN_PLAYERS).map(n => `<button type="button" data-n="${n}" aria-pressed="${n === size}">${n}</button>`).join('')}</div></div>
    </div>`}
    <div class="mg-card mg-stack" id="pPrijatelji"><p class="mg-muted mg-small">${hub.device ? 'Ta naprava je TV: pokaže mizo, igralci pa se pridružijo s telefoni.' : '2–8 igralcev, vsak na svoji napravi, plošča je lahko tudi na TV-ju. Prazne stole zasedejo računalniški gostje.'} ${hub.guest ? '<b>Gost lahko igra samo solo; za sobo potrebuješ vzdevek.</b>' : 'Vsak igralec potrebuje vzdevek.'}</p>
      ${hub.device ? '' : '<button class="btn main" data-a="create">Ustvari sobo</button>'}
      <form class="row" id="join"><input class="mg-input mg-input--code" id="code" maxlength="4" autocomplete="off" autocapitalize="characters" placeholder="KODA" aria-label="Koda sobe"><button class="btn">Pridruži se</button></form></div>
    ${hub.device ? '' : `<div class="mg-card mg-stack" id="pTrening" hidden>${practiceHTML()}</div>`}
    ${hub.device || hub.guest ? '' : '<div id="stats"></div>'}
    <div class="row"><button class="btn" data-a="help">Pravila</button><button class="btn" data-a="intro">Kako se igra</button><button class="btn" data-a="sound">Zvok</button></div>`;
  // TV naprava je samo miza: glavni gumb ustvari sobo, drugih načinov nima
  meni = hub.device ? ($('nacini').innerHTML = igrajHtml({ ime: 'Ustvari sobo', opis: 'Ta naprava pokaže mizo', podatki: { a: 'create' } }), null) : postaviMeni($('nacini'), {
    igraj: { podatki: { a: 'play' }, nastavitve: { ime: 'Število igralcev za mizo', panel: '#pSolo' } },
    nacini: [
      { nacin: 'prijatelji', opis: '2–8 igralcev, plošča je lahko na TV-ju.', panel: '#pPrijatelji' },
      { nacin: 'trening', opis: 'Posamezne mini igre, poljubno poskusov.', panel: '#pTrening' },
    ],
  });
  drawStats();
  if (meni) sizeText();
  show('menu');
}
const drawStats = () => { if ($('stats')) $('stats').innerHTML = statsCard(rewards.stats(), have); };
/** Odklenjeni dosežki za kartico v meniju. */
async function readAch() {
  if (hub.device || hub.guest) return;
  try { have = new Set((await hub.getAchievements()).map(a => a.key)); } catch { /* brez povezave ostanejo zadnji znani */ }
  if (!$('menu').hidden && !$('stats')?.querySelector('details')?.open) drawStats();
}
const openSound = () => soundPanel({ pad: document.body.classList.contains('vg-pad'), done: settings });
function sizeText() {
  meni.igraj({ opis: `Ti in ${size === 2 ? 'en računalniški gost' : size === 3 ? 'dva računalniška gosta' : size <= 5 ? `${['trije', 'štirje'][size - 4]} računalniški gostje` : `${size - 1} računalniških gostov`}, približno ${MINUTES[size]} minut` });
  $('menu').querySelectorAll('[data-n]').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.n === size)));
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-a], [data-n]');
  if (!b || !b.closest('#menu, #over')) return;
  if (b.dataset.n) { size = +b.dataset.n; storage.save(SIZE, size); sizeText(); return; }
  if (b.dataset.a === 'play') play();
  if (b.dataset.a === 'menu') menu();
  if (b.dataset.a === 'create') { b.disabled = true; online.create().finally(() => { b.disabled = false; }); }
  if (b.dataset.a === 'again') { game?.abort.abort(); online.again(); }
  if (b.dataset.a === 'leave') { game?.abort.abort(); online.leave(); menu(); }
  if (b.dataset.a === 'help') help();
  if (b.dataset.a === 'intro') intro({ force: true });
  if (b.dataset.a === 'sound') openSound();
  if (b.dataset.a === 'mini') practice(b.dataset.id);
});

const online = createOnline({ session, show, finish, rewards, intro, menu: () => { game?.abort.abort(); menu(); }, quit, onScreen: () => settings(), query: { seed: q.get('seed'), rounds, mini: only, bad } });
document.addEventListener('submit', e => { if (e.target.id !== 'join') return; e.preventDefault(); const code = $('code').value.trim(); if (code) online.join(code); });

/* ------------------------------------------------------------ zagon */
await hub.init({ gameId: 'vrazja-gostilna' });
wirePictures();
if (!hub.device && !hub.guest) {
  const cloud = cloudSync(hub, { slot: 'statistika', rules: [{ name: 'statistika', key: statKey, check: checkStats, merge: merge.maxBy }], onRemote: () => drawStats() });
  await cloud.ready;
}
/** Objavo prebere v ozadju, da zagon ne čaka. */
hub.games().then(l => { isLive = l.some(g => g.id === 'vrazja-gostilna' && g.status === 'live'); storage.save(LIVE, isLive); return rewards.pay(); }).then(readAch).catch(() => {});
ui.header({ title: 'Vražja gostilna' });
const busy = () => !$('mini').hidden || !$('over').hidden || !!document.querySelector('.mg-modal-back');
wireChoices(busy);
const hurry = () => { if (game?.view && !choosing()) game.view.hurry(); };
for (const id of ['table', 'talk']) $(id).addEventListener('click', hurry);
$('acts').addEventListener('click', e => { if (e.target.closest('[data-hurry]')) hurry(); });
addEventListener('keydown', e => { if (e.key === ' ' && !e.repeat && game?.view && !choosing() && !busy() && !e.target.closest?.('button')) { e.preventDefault(); hurry(); } });
$('bQuit').addEventListener('click', quit);
$('bHelp').addEventListener('click', help);
$('bSpeed').addEventListener('click', () => { fast = !fast; storage.save(FAST, fast); game?.view?.setBase(fast ? 0.5 : 1); settings(); });
$('bSound').addEventListener('click', () => { sound.unlock(); openSound(); });
const peek = on => { document.body.classList.toggle('vg-peek', on); $('bPeek').textContent = on ? 'Skrij ploščo' : 'Pokaži ploščo'; };
$('bPeek').addEventListener('click', () => { const on = !document.body.classList.contains('vg-peek'); storage.save(PEEK, on); peek(on); });
peek(storage.load(PEEK, false) === true);
mouseButtons();
// TV po osvežitvi nima dovoljenja za zvok, dokler kdo ne klikne ali pritisne tipke
for (const t of ['pointerdown', 'keydown']) addEventListener(t, () => { if (document.body.classList.contains('vg-tv')) sound.unlock(); });
setInterval(() => { $('bUnmute').hidden = !document.body.classList.contains('vg-tv') || !document.body.classList.contains('vg-play') || !sound.blocked(); }, 1000);
settings();
menu();
if (hub.roomFromUrl()) online.join(hub.roomFromUrl());
else if (only && q.get('soba') !== '1') practice(only);
else if (AUTO) play();
else if (!hub.device) intro();
