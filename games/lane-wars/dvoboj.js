// LANE WARS — dvoboj.js: zasloni in potek dvoboja: vstop, soba, izbira ljudstva, začetek in vrnitev v partijo, plošče med igro (pavza, odhod, emoti, predaja), izid niza.
/* Mrežo partije vodi session.js, pravila parov in niza pari.js, prikaz pa oder iz game.js. Sporočila sobe (»lw:«): v različica · nast izbrani zemljevid · izbor ljudstvo · zacni nova partija · kje kdo ima partijo (odgovor je snap) · serija konec niza brez naslednje igre. */
import { hub, ui } from '../../shared/hub.js';
import * as S from '../../shared/storage.js';
import { ERAS } from './balance.js';
import { VERZIJA } from './sim.js';
import { MAPS } from './maps.js';
import { FACTIONS, FACTION_IDS } from './factions.js';
import { Session, EMOTI, PAUSES } from './session.js';
import { FORMATI, novaPartija, stanjePartije, niz, obrat, posten, razlaga } from './pari.js';
import { clock } from './stats.js';

const LJUDSTVA = { brez: 'Brez', nakljucno: 'Naključno', ...Object.fromEntries(FACTION_IDS.map((k) => [k, FACTIONS[k].name])) };
const KLJUC = 'lane-wars:dvoboj', NASLEDNJA = 12000, IZGUBLJENA = 12000;
const pick = (o, k, d) => (Object.hasOwn(o, k) ? k : d), el = (id) => document.getElementById(id), sek = (ms) => Math.ceil(ms / 1000);
const opts = (o, kind, on, napis = (x) => x) => `<div class="opts" data-n="${Object.keys(o).length}">${Object.entries(o).map(([k, a]) => `<button type="button" data-d="${kind}:${k}" aria-pressed="${String(on) === k}">${napis(a)}</button>`).join('')}</div>`;

/** o: { oder: { odpri, pred, po, zapri }, card, zaslon(on), kartica(ljudstvo), meni(), prirocnik(), porocaj(vid, podatki) → XP, dodatki: () => HTML pod vstopom } */
export function createDvoboj(o) {
  const saved = S.load(KLJUC, {}) || {}, set = { ljudstvo: pick(LJUDSTVA, saved.ljudstvo, 'brez'), map: pick(MAPS, saved.map, 'ena'), bo: saved.bo === 2 ? 2 : 1 };
  const store = () => S.save(KLJUC, set), card = o.card;
  let room = null, offs = [], lobi = null, sess = null, faza = '', nast = null, drugaVerzija = false;      // faza: '' | vstop | lobi | cakam | igra | izid
  let start = null, izbori = {}, cakamOd = 0, rezerve = [], cakaj = 0, izid = null, koncano = 0, ura = null;

  const igralec = (id) => { const p = room?.players.find((x) => x.id === id); return p && { id, nickname: p.nickname, avatar: p.avatar, equipped: p.equipped }; };
  const ime = (i) => sess.meta.igralci[i]?.nickname || 'Igralec', send = (t, p = {}) => room?.send('lw:' + t, p);
  const naKartico = (html, naslov = '') => { card.classList.remove('siroka'); card.innerHTML = naslov ? `<div class="set dvo"><h1 class="mg-title">${naslov}</h1>${html}</div>` : html; card.scrollTop = 0; o.zaslon('menu'); };

  // ---------- vstop ----------
  function vstop(napaka = '') {
    faza = 'vstop';
    naKartico(`<p>Pošten dvoboj 1 na 1: vsak na svoji napravi, brez drevesa znanja. Drugi vas lahko gledajo.</p>
      <button class="go" data-d="ustvari">Ustvari sobo</button>
      <form id="koda"><label for="kodaIn">Koda sobe</label><input id="kodaIn" class="mg-input mg-input--code" maxlength="4" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="KODA"><button>Pridruži se</button></form>
      <p class="mg-error" role="alert">${ui.esc(napaka)}</p>${o.dodatki?.() || ''}<button class="nazaj" data-d="meni">Meni</button>`, 'Dvoboj');
    el('koda').onsubmit = (e) => { e.preventDefault(); const k = el('kodaIn').value.trim(); if (k) pridruzi(k); };
    o.poVstopu?.();
  }
  const NAPAKE = { room_not_found: 'Sobe s to kodo ni.', room_full: 'Soba je polna.', room_started: 'Partija v tej sobi že teče.', wrong_game: 'Ta koda je za drugo igro.' };
  const spodletelo = (e) => { if (e.code !== 'guest') console.warn('dvoboj:', e.message); vstop(e.code === 'guest' ? '' : NAPAKE[e.code] || 'Povezava ni uspela. Poskusi znova.'); };
  async function ustvari() {
    naKartico('<p>Odpiram sobo …</p>', 'Dvoboj');
    try { vSobo(await hub.createRoom({ maxPlayers: 10, settings: { watch: true, map: set.map, bo: set.bo } })); } catch (e) { spodletelo(e); }
  }
  async function pridruzi(koda) {
    naKartico('<p>Vstopam v sobo …</p>', 'Dvoboj');
    try {
      let r, gledam = false;
      try { r = await hub.joinRoom(koda); } catch (e) { if (e.code !== 'room_started') throw e; r = await hub.joinRoom(koda, { watch: true }); gledam = true; }
      if (gledam && !hub.device) await r.setWatching(true);
      vSobo(r);
    } catch (e) { spodletelo(e); }
  }

  // ---------- soba ----------
  function vSobo(r) {
    room = r; const on = (t, f) => offs.push(room.on(t, f));
    on('lw:v', (p, from) => { if (from !== hub.userId && p?.v !== VERZIJA) { drugaVerzija = true; if (faza === 'lobi') narisiIzbiro(); } });
    on('lw:nast', (p, from) => { if (from === room.hostId && !room.isHost && MAPS[p?.map]) { nast = { map: p.map, bo: p.bo === 2 ? 2 : 1 }; if (faza === 'lobi') narisiIzbiro(); } });
    on('playerJoined', () => { if (faza === 'lobi') predstavi(); });
    on('hostChanged', () => { if (faza === 'lobi') { nast = room.isHost ? { map: set.map, bo: set.bo } : nast; narisiIzbiro(); predstavi(); } else if (faza === 'izid') { koncano = Math.max(koncano, performance.now() - NASLEDNJA + 3000); narisiIzid(); } });
    on('status', (s) => { if (s === 'lobby' && faza !== 'lobi') lobby(); });
    on('kicked', () => { pospravi(); ui.toast('Host te je odstranil iz sobe.'); vstop(); });
    on('lw:izbor', (p, from) => { if (faza !== 'cakam' || !start || !room.isHost || p?.id !== start.id) return; izbori[from] = { f: pick(FACTIONS, p.f, null), v: p.v }; zacni(); });
    on('lw:zacni', (p, from) => { if (from === room.hostId && p?.meta && p.seats?.length === 2) igraj(p.meta, p.seats); });
    on('lw:verzija', (_, from) => { if (from === room.hostId) napacnaVerzija(); });
    on('lw:kje', (p, from) => { if (!sess || from === hub.userId || sess.stopped || p?.imam === sess.meta.id) return; if (sess.isHost || from === sess.hostId || from === room.hostId) sess.sendSnap(from); });
    on('lw:snap', (p, from) => { if (from !== hub.userId && p?.to === hub.userId && (faza === 'cakam' || faza === 'izid') && p.g !== sess?.meta.id && p.meta && p.seats) posnetek(p, from); });
    on('lw:serija', (p, from) => { if (from === room.hostId && izid && !izid.r.konec && (p?.side === 0 || p?.side === 1)) { izid.r = { ...izid.r, konec: true, zmagovalec: p.side, odsel: true }; oddajNiz(); narisiIzid(); } });
    ura ||= setInterval(tik, 250);
    if (room.status === 'playing') { faza = 'cakam'; start = null; cakamOd = performance.now(); rezerve = []; naKartico('<p>Vračam te v partijo …</p>', 'Dvoboj'); } else lobby();
  }
  const predstavi = () => { send('v', { v: VERZIJA }); if (room.isHost) send('nast', nast || set); };
  function lobby() {
    pospraviPartijo(); faza = 'lobi'; start = null; nast = room.isHost ? { map: set.map, bo: set.bo } : { map: pick(MAPS, room.settings.map, 'ena'), bo: room.settings.bo === 2 ? 2 : 1 };
    lobi?.destroy(); naKartico('<div id="lobi"></div><div class="set dvo" id="izbira"></div>');
    lobi = ui.lobby(el('lobi'), room, { title: 'Dvoboj', minPlayers: 2, maxSeats: 2, watch: true, tvDevice: true, onWatch: narisiIzbiro, onLeave: () => { pospravi(); vstop(); },
      settingsForm: (box) => { nastavitve(box); return () => ({ watch: true, map: set.map, bo: set.bo, id: Math.random().toString(36).slice(2, 10), v: VERZIJA }); }, onStart: pripravi });
    offs.push(room.onPlayers(() => { if (faza === 'lobi') narisiIzbiro(); })); narisiIzbiro(); predstavi();
  }
  function nastavitve(box) { box.innerHTML = `<h2>Zemljevid</h2>${opts(MAPS, 'map', set.map, (a) => a.name)}<h2>Format</h2>${opts(FORMATI, 'bo', set.bo, (a) => a[0].toUpperCase() + a.slice(1))}`; }
  /** Izbira ljudstva in povzetek pogojev; ljudstvo ostane do začetka skrito pred nasprotnikom. */
  function narisiIzbiro() {
    const box = el('izbira'); if (!box || !room) return;
    const { map, bo } = room.isHost ? set : nast, sedez = room.seatPlayers().slice(0, 2).some((p) => p.id === hub.userId), f = FACTIONS[set.ljudstvo] ? set.ljudstvo : null, proti = f && [...FACTION_IDS, null].filter((x) => !posten(map, f, x)), brez = proti && proti.length === 3;
    const html = `${drugaVerzija ? '<p class="mg-error" role="alert">Napravi imata različni različici igre. Osvežita stran na obeh. <button type="button" data-d="osvezi">Osveži</button></p>' : ''}
      <p><b>${MAPS[map].name}</b>, ${FORMATI[bo]}. ${MAPS[map].desc}</p>${sedez ? `<h2>Tvoje ljudstvo</h2>${opts(LJUDSTVA, 'ljudstvo', set.ljudstvo)}${f ? o.kartica(f) : ''}<p class="hint">${brez ? 'Na tem zemljevidu bosta igrala brez ljudstev.' : 'Nasprotnik ga vidi šele ob začetku.'} ${razlaga(map)}</p>` : `<p class="hint">Gledaš. Igrata prva dva v sobi, ki nista izbrala »Gledam«.</p>`}`;
    if (box._h !== html) { box._h = html; box.innerHTML = html; o.slike?.(); }
  }
  function napacnaVerzija() { drugaVerzija = true; if (room.isHost) room.setStatus('lobby'); lobby(); }

  // ---------- začetek ----------
  function pripravi(s) {
    lobi?.destroy(); lobi = null; faza = 'cakam'; start = { ...s, map: pick(MAPS, s.map, 'ena') }; izbori = {}; cakamOd = performance.now(); rezerve = [];
    if (s.v !== VERZIJA) return napacnaVerzija();
    const zreb = FACTION_IDS[Math.floor(Math.random() * FACTION_IDS.length)]; start.f = set.ljudstvo === 'nakljucno' ? zreb : FACTIONS[set.ljudstvo] ? set.ljudstvo : null; start.sedeza = room.seatPlayers().slice(0, 2).map((p) => p.id);
    naKartico('<p>Začenjam …</p>', 'Dvoboj'); cakaj = 0; tik();
  }
  /** Host: ko ima obe izbiri (ali po 5 s brez odgovora), pošlje pogoje partije vsem. */
  function zacni(sila = false) {
    const { sedeza } = start; if (sedeza.length < 2) { ui.toast('Za dvoboj sta potrebna dva igralca.'); room.setStatus('lobby'); return; }
    if (!sila && !sedeza.every((id) => izbori[id])) return;
    if (sedeza.some((id) => izbori[id] && izbori[id].v !== VERZIJA)) { send('verzija'); return; }
    const igralci = sedeza.map((id) => igralec(id)); if (!igralci.every(Boolean)) { room.setStatus('lobby'); return; }
    poslji(novaPartija({ id: start.id, map: start.map, bo: start.bo === 2 ? 2 : 1, seed: 1 + Math.floor(Math.random() * 1e6), izbrani: sedeza.map((id) => izbori[id]?.f ?? null), igralci }));
  }
  const poslji = (meta) => send('zacni', { meta, seats: meta.igralci.map((p) => p.id) });
  function igraj(meta, seats) {
    if (meta.v !== VERZIJA) return napacnaVerzija(); if (sess?.meta.id === meta.id) return; lobi?.destroy(); lobi = null;
    odpri({ meta, seats, st: stanjePartije(meta), state: { pavza: true, cez: 4000 } });
  }
  function posnetek(p, from) {
    if (p.meta.v !== VERZIJA) return napacnaVerzija();
    if (!p.rez) return odpri({ meta: p.meta, seats: p.seats, snap: p, state: p.state, hostId: from });
    if (room.isHost) { rezerve.push(p); if (rezerve.length === 1) setTimeout(() => { if (faza !== 'cakam' || !rezerve.length) return; const b = rezerve.reduce((x, y) => (y.e > x.e || (y.e === x.e && y.s > x.s) ? y : x)); odpri({ meta: b.meta, seats: b.seats, snap: b, state: b.state, lead: true }); }, 400); }
  }

  // ---------- partija ----------
  function odpri(x) {
    pospraviPartijo(); faza = 'igra'; izid = null; start = null;
    const side = x.seats.indexOf(hub.userId), imena = x.meta.igralci.map((p) => p.nickname), blizu = () => !document.hidden && (!sess || sess.client.known - sess.st.t < 6);
    const st = x.snap ? x.snap.st : x.st;
    o.oder.odpri({ obrni: side === 1, imena: side < 0 ? imena : null, oprema: (side === 1 ? [1, 0] : [0, 1]).map((i) => x.meta.igralci[i].equipped), nasprotnik: side < 0 ? '' : imena[1 - side], ukaz: (c) => sess.cmd(c), tick: () => { sess?.tick(); plosca(); }, part: () => sess.part, stoji: () => !sess.running || !!sess.waiting, miruje: () => !sess || !sess.running, prosiPavzo: () => pavza() }, st);
    sess = new Session({ room, myId: hub.userId, ...x, before: (s) => o.oder.pred(s), after: (s, evs) => o.oder.po(s, evs, blizu()), onLoad: (s) => o.oder.nalozi(s), onEnd: konec, onStop: prekinjeno, onEmo: emo, hidden: () => document.hidden });
    if (side < 0) ['meName', 'foeName'].forEach((id, i) => { el(id).innerHTML = ui.who(x.meta.igralci[i], 'sm', { link: false }); });
    o.oder.nalozi(sess.st); ozadje.zacni(() => { if (sess && performance.now() - sess.last > 120) { sess.tick(); plosca(); } });
    const l = sess.meta.izbrani, brez = l.some(Boolean) && !sess.meta.f.some(Boolean); if (brez && sess.st.t === 0) ui.toast(`${l.map((f) => (f ? FACTIONS[f].name : 'Brez')).join(' in ')}: na tem zemljevidu par ni izenačen, zato igrata brez ljudstev.`, { duration: 6000 });
    plosca();
  }
  const pavza = () => { if (!sess || sess.side < 0 || sess.st.over) return; if (sess.state.pavza) sess.resume(); else if (sess.state.pavz >= PAUSES) ui.toast('Pavze so porabljene.'); else sess.askPause(); };
  /** Plošča na sredini bojišča: začetek, pavza, prošnja, odhod, povezava. */
  function plosca() {
    const box = el('dvo'); if (!sess || faza !== 'igra') { if (box._h) { box._h = ''; box.innerHTML = ''; box.className = ''; } return; }
    const s = sess.state, igram = sess.side >= 0, cez = s.cez && Math.max(0, s.cez - (sess.isHost ? 0 : sess.now() - sess.lastAt)); let h = '';
    if (!sess.st.over) {
      if (s.odsoten) h = `<b>${ui.esc(ime(s.odsoten[0]))} ni na zvezi</b><p>Počakamo še ${sek(Math.max(0, s.odsoten[1] - (sess.isHost ? 0 : sess.now() - sess.lastAt)))} s, nato je partija predana.</p>`;
      else if (sess.waiting) h = `<b>${sess.waiting}</b>${sess.stuck && igram ? '<button data-p="stop">Končaj brez zmagovalca</button>' : ''}`;
      else if (s.pavza && s.cez && sess.st.t === 0) h = `${sess.meta.igralci.map((p, i) => `<div>${ui.who(p, 'sm', { link: false })}<small>${sess.meta.f[i] ? FACTIONS[sess.meta.f[i]].name : 'brez ljudstva'}</small></div>`).join('<i>proti</i>')}<p>${sess.meta.bo === 2 ? `${sess.meta.n}. igra, izid ${sess.meta.zmage.join(' : ')}. ` : ''}Začetek čez ${sek(cez)} …</p>`;
      else if (s.pavza) h = s.cez ? `<b>Nadaljujemo čez ${sek(cez)} …</b>` : `<b>Pavza</b><p>${s.pavz} od ${PAUSES}</p>${igram ? '<button data-p="naprej">Nadaljuj</button>' : ''}`;
      else if (s.prosi >= 0) h = s.prosi === sess.side ? '<p>Čakam na potrditev pavze …</p>' : igram ? `<p>${ui.esc(ime(s.prosi))} prosi za pavzo.</p><button data-p="da">Dovoli</button><button data-p="ne">Ne zdaj</button>` : '';
    }
    if (box._h !== h) { box._h = h; box.innerHTML = h; box.className = h ? 'on' : ''; }
  }
  el('dvo').addEventListener('click', (e) => { const p = e.target.closest('button')?.dataset.p; if (!p || !sess) return; if (p === 'stop') sess.stop(); else if (p === 'naprej') sess.resume(); else sess.answerPause(p === 'da'); });
  // Meni partije: emoti, predaja, odhod.
  const vec = el('vec'), izbor = el('emoti');
  vec.onclick = () => { const on = !izbor.classList.contains('on'); izbor.classList.toggle('on', on); if (on) izbor.innerHTML = `<div>${EMOTI.map((x, i) => `<button data-e="${i}" aria-label="Emot ${x}">${x}</button>`).join('')}</div>${sess?.side >= 0 ? '<button data-e="predaj">Predaj partijo</button>' : ''}<button data-e="prirocnik">Priročnik</button><button data-e="odidi">Zapusti sobo</button>`; };
  izbor.addEventListener('click', async (e) => {
    const k = e.target.closest('button')?.dataset.e; if (!k || !sess) return; izbor.classList.remove('on');
    if (k === 'prirocnik') o.prirocnik();
    else if (k === 'predaj') { const s = sess; if (await ui.confirm('Predaš partijo? Zmaga nasprotnik.', { danger: true })) s.surrender(); }
    else if (k === 'odidi') { const s = sess; if (s.side < 0 || s.st.over || await ui.confirm('Odhod šteje kot predaja. Zapustiš sobo?', { danger: true })) { if (s.surrender()) await new Promise((r) => setTimeout(r, 500)); await odidi(); } }
    else if (!sess.emote(+k)) ui.toast('Počasi z emoti.');
  });
  function emo(from, e) { const i = sess.seats.indexOf(from), p = igralec(from), d = document.createElement('div'); d.innerHTML = `<span>${e}</span><small>${ui.esc(p?.nickname || '')}</small>`; d.className = i < 0 ? 'publika' : (i === 1) === (sess.side !== 1) ? 'desno' : 'levo'; el('emo').append(d); setTimeout(() => d.remove(), 2600); }

  // ---------- konec ----------
  function konec(st) {
    if (!sess) { setTimeout(() => sess && konec(st)); return; }
    const m = sess.meta, side = sess.side, r = niz(m, st.winner), s = sess, xp = side < 0 ? 0 : o.porocaj(o.oder.vid(), { id: m.id, zmaga: st.winner === side, obrat: obrat(m, r, side) });
    izid = { m, r, st, side, xp }; koncano = performance.now(); o.konec?.(s, m); if (r.konec) oddajNiz();
    setTimeout(() => { if (sess === s && faza === 'igra') { faza = 'izid'; plosca(); narisiIzid(); } }, document.hidden ? 0 : 2600);
  }
  /** Konec niza (dvoboja): šteje za ligo, enkrat. */
  function oddajNiz() { const { m, r, st, side } = izid; if (side >= 0 && r.konec) o.konecNiza?.({ id: m.id.split('.')[0], zmaga: r.zmagovalec === side, neodloceno: r.zmagovalec < 0, predaja: !r.odsel && st.reason === 'predaja' && st.winner === 1 - side && r.zmagovalec === 1 - side }); }
  function narisiIzid() {
    if (faza !== 'izid' || !izid) return; const { m, r, st, side, xp } = izid, w = st.winner, [a, b] = st.sides;
    const naslov = side < 0 ? (w < 0 ? 'Neodločeno' : `Zmaga: ${ui.esc(m.igralci[w].nickname)}`) : w < 0 ? 'Neodločeno' : w === side ? 'Zmaga!' : 'Poraz';
    const zakaj = st.reason === 'predaja' ? 'Partija je bila predana.' : st.reason === 'cas' ? 'Čas je potekel, odloča delež baze.' : 'Baza je padla.', row = (n, x, y) => `<tr><td>${n}</td><td>${x}</td><td>${y}</td></tr>`;
    const nizem = m.bo === 2 ? `<p class="izid">${r.zmage.join(' : ')}</p><p>${r.odsel ? `${side < 0 ? 'Igralec' : 'Nasprotnik'} je odšel, niz je končan. ` : ''}${r.konec ? (r.zmagovalec < 0 ? 'Niz je neodločen.' : `Niz dobi ${ui.esc(m.igralci[r.zmagovalec].nickname)}.`) : `Naslednja igra se začne čez <b id="cez"></b> s.`}</p>` : '';
    naKartico(`<p>${zakaj} Čas ${clock(st.t)}.${xp ? ` <b>+${xp} XP</b>` : ''}</p>${nizem}
      <table class="lw-end"><tr><th></th>${m.igralci.map((p) => `<th>${ui.who(p, 'sm', { link: false })}</th>`).join('')}</tr>${m.f.some(Boolean) ? row('Ljudstvo', ...m.f.map((f) => (f ? FACTIONS[f].name : '—'))) : ''}${row('Doba', ERAS[a.era].name, ERAS[b.era].name)}${row('Baza', a.base, b.base)}${row('Uboji', a.stats.kills, b.stats.kills)}${row('Škoda bazi', a.stats.baseDmg, b.stats.baseDmg)}${row('Porabljeno zlato', a.stats.spent, b.stats.spent)}${row('Posebni napadi', a.stats.specials, b.stats.specials)}</table>
      ${o.poPartiji?.() || ''}<div class="gumbi"><button data-d="odidi">Zapusti</button>${r.konec ? (room.isHost ? '<button class="go" data-d="soba">Nazaj v sobo</button>' : '<span class="hint">V sobo vas vrne host.</span>') : room.isHost ? '<button class="go" data-d="naslednja">Naslednja igra</button>' : ''}</div>`, naslov);
  }
  function naslednja() {
    if (!room.isHost || !izid || izid.r.konec) return; const { m, r } = izid, tu = m.igralci.map((p) => room.players.some((x) => x.id === p.id));
    if (!tu.every(Boolean)) { if (tu.some(Boolean)) send('serija', { side: tu.indexOf(true) }); else room.setStatus('lobby'); return; }
    koncano = performance.now(); const n = m.n + 1; poslji(novaPartija({ ...m, id: `${m.id.split('.')[0]}.${n}`, seed: 1 + Math.floor(Math.random() * 1e6), zmage: r.zmage, izidi: r.izidi, n }));
  }
  function prekinjeno() { faza = 'prekinjeno'; plosca(); naKartico(`<p>Povezava je predolgo stala, zato partija nima zmagovalca. Nič se ne šteje.</p><div class="gumbi"><button data-d="odidi">Zapusti</button><button class="go" data-d="lobi">Nazaj v sobo</button></div>`, 'Partija je prekinjena'); }

  /** Štirikrat na sekundo: ponavljanje prošenj, odštevanje do naslednje igre. */
  function tik() {
    if (!room) return; const t = performance.now();
    if (faza === 'cakam' && t - cakaj > 800) {
      cakaj = t; send('kje'); if (start?.sedeza?.includes(hub.userId)) send('izbor', { id: start.id, f: start.f, v: VERZIJA });
      if (start && room.isHost && t - cakamOd > 5000) zacni(true);
      if (t - cakamOd > IZGUBLJENA) { cakamOd = Infinity; naKartico(`<p>Partije ni več mogoče obnoviti.</p><div class="gumbi"><button data-d="odidi">Zapusti</button>${room.isHost ? '<button class="go" data-d="soba">Nazaj v sobo</button>' : ''}</div>`, 'Dvoboj'); }
    } else if (faza === 'izid' && izid && !izid.r.konec) {
      const left = NASLEDNJA - (t - koncano); if (el('cez')) el('cez').textContent = Math.max(0, sek(left));
      if (left <= 0) { if (room.isHost) naslednja(); else if (t - cakaj > 2000) { cakaj = t; send('kje', { imam: izid.m.id }); } }
    }
    if (sess && sess.st.over && faza !== 'igra') sess.tick();                 // host tudi po koncu sporoča izid
  }
  function pospraviPartijo() { ozadje.ustavi(); if (sess) { sess.destroy(); sess = null; } el('emoti').classList.remove('on'); plosca(); o.oder.zapri(); izid = null; }
  function pospravi() { pospraviPartijo(); offs.forEach((f) => f()); offs = []; lobi?.destroy(); lobi = null; clearInterval(ura); ura = null; room = null; faza = ''; drugaVerzija = false; }
  async function odidi() { const r = room; pospravi(); await r?.leave(); vstop(); }

  card.addEventListener('click', (e) => {
    const d = e.target.closest('[data-d]')?.dataset.d; if (!d) return; const [k, v] = d.split(':');
    if (k === 'ustvari') ustvari(); else if (k === 'meni') { faza = ''; o.meni(); } else if (k === 'osvezi') location.reload(); else if (k === 'odidi') odidi(); else if (k === 'naslednja') naslednja(); else if (k === 'soba') room?.setStatus('lobby'); else if (k === 'lobi') { if (room?.isHost) room.setStatus('lobby'); else lobby(); }
    else if (k === 'map' || k === 'bo') { if (k === 'map') set.map = pick(MAPS, v, 'ena'); else set.bo = +v; store(); nast = { map: set.map, bo: set.bo }; nastavitve(card.querySelector('.mg-settings')); narisiIzbiro(); send('nast', nast); }
    else if (k === 'ljudstvo') { set.ljudstvo = pick(LJUDSTVA, v, 'brez'); store(); narisiIzbiro(); }
  });
  return { vstop, pridruzi, get vSobi() { return !!room; }, get partija() { return sess; } };
}

/** Ura za skrit zavihek: časovnik v delavcu brskalnik ne upočasni; brez delavca navaden časovnik. */
const ozadje = { w: null, t: 0,
  zacni(f) {
    this.ustavi();
    try { const u = URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),50)'], { type: 'text/javascript' })); this.w = new Worker(u); URL.revokeObjectURL(u); this.w.onmessage = f; this.w.onerror = () => { this.ustavi(); this.t = setInterval(f, 100); }; } catch { this.t = setInterval(f, 100); }
  },
  ustavi() { this.w?.terminate(); this.w = null; clearInterval(this.t); this.t = 0; },
};
