/* ALUMINIJADA — soba.js: igra v sobi — vstop s kodo, lobby z izbiro obrata in strani, začetek, tekma na tej napravi, vrnitev po osvežitvi in nova tekma. Pravila mreže so v net/protokol.js, sedeži v net/razpored.js. */
import { hub, ui } from '../../../shared/hub.js';
import * as S from '../../../shared/storage.js';
import { OBRATI, OBRAT, STRANI } from '../data/obrati.js';
import { opremaOd } from '../view/oprema.js';
import { TEZAVNOSTI, TEZAVNOST } from '../data/boti.js';
import { beri, dodajLastno, karta, register } from '../data/maps/index.js';
import { jeOznakaLastne } from '../engine/lastna.js';
import { createKarte } from './karte.js';
import { VERSION } from '../engine/version.js';
import { Bot, clovek } from '../play/viri.js';
import { IZBIRE, jeIzbiraKarte, novoSeme, OPISI, POSTAVITVE } from '../play/nastavitve.js';
import { drugo, SKUPINE_KART, spremenljiva, kodaIz, kopiraj, narisiPredoglede, predogledHTML } from '../play/karta.js';
import { createSeja } from './protokol.js';
import { potrdi, prazen, premesaj, privzeteNast, sedezi, uredi } from './razpored.js';
import { poslusaj, ura } from './ura.js';
import { Dnevnik } from '../play/dnevnik.js';
import { glasba } from '../view/glasba.js';
import { listHTML } from '../play/uvod.js';
import { odloca, zaslon as vlogaZaslona, ZAMIK } from './vloge.js';
import { oknoHTML, osvezi } from './posodobitev.js';

const NAST = 'aluminijada:soba-nast', NAJ = 10, SPOROCILA = ['zacetek', 'vnos', 'izid', 'prevzem', 'daj', 'posnetek', 'utrip', 'grem', 'vzklik', 'star', 'oznaka', 'tempo', 'odmev', 'karta', 'dajkarto'], TV_ODHOD = 3000, TV_LOBBY = 45000;
const novId = () => Math.random().toString(36).slice(2, 10), $ = s => document.querySelector(s), { esc } = ui;

/** nagrade: { kljuc: shramba dnevnika, oddaj({ kljuc, s, jaz, tu, bot, d }) → XP, placaj() } · list: { treba(), videl() } za list z gumbi ob prvem obisku · brezPrikaza(): okno, če se prikaz ne naloži
    o: { skupnost: play/skupnost.js ali nič na TV-ju, el: element lobbyja, zaslon('menu' | 'soba' | 'play'), meni(): nazaj v meni, moznosti() → { zvok, zvokKrm, gumbi, kakovost, debug, nastavi }, slabo: { zamik, izguba } | null } */
export function createSoba({ el, zaslon, meni, moznosti, slabo = null, nagrade, list, brezPrikaza, skupnost = null }) {
  let room = null, seja = null, tekma = null, Tekma = null, nalaganje = null, lobby = null, plosca = null, offs = [], tik = null, r = prazen(), nast = null, sam = false, konecOb = 0, zacetaOb = 0, neuspeh = false, isto = null, igrano = '', tvOb = -1e9, lobbyOb = 0, vodEl = null, xp = 0, karte = null, poslana = null;
  /** TV je v sobi, dokler ga vidimo, in še trenutek po odhodu (kratka prekinitev ne zamenja pogleda). */
  const vloga = () => { const T = Date.now(); if (room?.players.some(p => p.device)) tvOb = T; return vlogaZaslona({ tv: hub.tvView(), tvTu: T - tvOb < TV_ODHOD, sedez: seja ? seja.sedez >= 0 : true }); };
  /** Kdo začne tekmo in izbira nastavitve: host ali, če je ta TV, prvi igralec na svojem telefonu. */
  const vodilni = () => (room ? odloca(room.hostId, room.seatPlayers()) : null), smem = () => !!room && (room.isHost || vodilni() === hub.userId);
  const ime = id => room?.players.find(p => p.id === id)?.nickname || 'host';
  const napaka = async e => {
    if (e.code === 'guest') return;                                    // hub je že pokazal svoje okno
    const t = { room_full: 'Soba je polna.', room_started: 'Igra v tej sobi se je že začela.', room_not_found: 'Soba s to kodo ne obstaja.' }[e.code] || e.message;
    await ui.modal({ title: 'Ne gre', html: `<p>${esc(t)}</p>`, actions: [{ label: 'V redu', value: true, kind: 'primary' }] });
  };
  async function ustvari() { try { vstopi(await hub.createRoom({ maxPlayers: 16, isPublic: false, settings: { watch: true } })); } catch (e) { await napaka(e); } }
  async function pridruzi(koda) {
    try {
      let q; const gledam = hub.tvView();
      // med tekmo pride nov igralec kot gledalec, v naslednji tekmi dobi sedež
      try { q = await hub.joinRoom(koda, { watch: gledam }); } catch (e) { if (e.code !== 'room_started') throw e; q = await hub.joinRoom(koda, { watch: true }); sam = true; await q.setWatching(true); }
      vstopi(q);
    } catch (e) {
      const g = e.code === 'wrong_game' && (await hub.games()).find(x => x.id === e.game);
      if (g) { const to = hub.link(g.path); location.href = `${to}${to.includes('?') ? '&' : '?'}room=${encodeURIComponent(koda)}`; return; }
      try { const u = new URL(location.href); u.searchParams.delete('room'); history.replaceState(null, '', u); } catch { /* ni nujno */ }
      meni(); await napaka(e);
    }
  }
  /** Three.js in prikaz naložim že v lobbyju, da se tekma začne pri vseh skoraj hkrati. */
  const nalozi = () => (nalaganje ||= import('../play/tekma.js').then(m => { Tekma = m.Tekma; }, e => { console.error(e); nalaganje = null; neuspeh = true; }));

  /* ---------- karta igralca v sobi ---------- */
  /** Izbrana karta igralca, ki je ta naprava še nima. */
  const cakamo = () => (nast && jeOznakaLastne(nast.map) && !register.ima(nast.map) ? nast.map : null);
  const kljucKarte = () => `aluminijada:soba:${room.code}:karta`;
  /** Izbiro uskladi z registrom: karto zahteva, če je ni, host pa jo pošlje vsem, preden pošlje izbiro. */
  function uskladiKarto() {
    const id = jeOznakaLastne(nast.map) ? nast.map : null; register.pripni('izbira', id);
    if (id && !register.ima(id)) karte.zahtevaj(id); else if (id && smem() && poslana !== id) { poslana = id; karte.objavi(id); } if (!id) poslana = null;
  }
  const avtorVSobi = id => { const m = register.meta(id), p = m.avtor && room.players.find(x => x.id === m.avtor); if (p && !m.avtorIme) m.avtorIme = p.nickname; };
  const novaKarta = id => { avtorVSobi(id); if (lobby) { const e = el.querySelector('[data-n="map"]'); if (e) e.innerHTML = kartniSeznam(); if (room.isHost) razposlji(); else narisi(); } };
  /** Karte ne pošlje nihče več (kdor jo je imel, je odšel): host se vrne na samodejno izbiro. */
  function karteNi(id) { karte.pozabi(id); if (lobby && room.isHost && nast.map === id) { nast.map = 'auto'; ui.toast('Izbrane karte nima nihče več v sobi, zato je izbira samodejna.', { icon: '🗺️' }); novaIzbira(); } else if (lobby && nast.map === id) karte.zahtevaj(id); }

  function vstopi(q) {
    pocisti(); room = q; poslana = null; karte = createKarte({ register, poslji: (t, p) => room?.send(t, p), uid: hub.userId, hostId: () => q.hostId, present: () => q.players.map(p => p.id), prisla: novaKarta, zavrnjena: b => ui.toast(b, { icon: '⚠️' }), ni: karteNi });
    { const k = S.load(kljucKarte(), null, 'session'); if (k?.z) try { dodajLastno(JSON.parse(k.z), k.m); } catch { /* pokvarjen vnos izpusti */ } } r = prazen(); nast = { ...privzeteNast(), ...S.load(NAST, null), seme: novoSeme() }; if (!jeIzbiraKarte(nast.map)) nast.map = 'auto'; isto = null; nalozi();
    if (hub.tvView() && !hub.device) q.setWatching(true).catch(() => {});
    offs = [
      ...SPOROCILA.map(t => poslusaj(q, slabo, t, (p, od) => {
        if (t === 'karta' || t === 'dajkarto') { karte?.onMessage(t, p, od); return; }
        // začetek se je na poti izgubil: tekma teče, jaz pa sem še v lobbyju
        if (t === 'utrip' && p?.gid && p.gid !== seja?.gid && !p.konec && od === q.hostId && od !== hub.userId) odpri({ gid: p.gid }, true);
        seja?.onMessage(t, p, od);
      })),
      q.on('izbira', (p, od) => { if (!q.isHost || !p) return; r = potrdi(r, od, p, q.seatPlayers(), nast); razposlji(); }),
      q.on('razpored', (p, od) => { if (od !== q.hostId || od === hub.userId || !p?.r) return; r = p.r; nast = { ...privzeteNast(), ...p.nast }; uskladiKarto(); narisi(); }),
      q.on('zelja', (p, od) => {                                         // host je TV: odloča prvi igralec s telefona
        if (!q.isHost || !p || od !== vodilni()) return;
        if (p.a === 'nast' && p.nast && lobby) { nast = { ...nast, ...p.nast }; if (!jeIzbiraKarte(nast.map) && !jeOznakaLastne(nast.map)) nast.map = 'auto'; novaIzbira(); }
        else if (p.a === 'mesaj' && lobby) { r = premesaj(r, q.seatPlayers(), nast); razposlji(); }
        else if (p.a === 'zacni' && lobby && !cakamo()) q.start(nastavitveSobe()).catch(e => ui.toast(e.message));
        else if (p.a === 'nova' && konecOb) nova(!!p.novo);
      }),
      q.onStart(s => { if (s.gid) odpri(s, false); }),
      q.on('status', st => { if (st === 'lobby' && seja?.star) pokaziLobby(); }),
      q.on('hostChanged', ({ hostId }) => {
        if (hostId === hub.userId) { if (lobby) { r = potrdi(r, '', null, q.seatPlayers(), nast); razposlji(); } else if (!hub.tvView()) ui.toast('Host je odšel, tekmo vodiš ti.', { icon: '👑' }); } else if (lobby) q.send('izbira', {});
      }),
      q.onPlayers(() => { if (!lobby) return; if (q.isHost) razposlji(); else narisi(); }),
      q.on('kicked', () => { pocisti(); ui.toast('Host te je odstranil iz sobe.', { icon: '🚪' }); meni(); }),
    ];
    tik = ura(korak, 50);                                              // teče tudi v skritem zavihku
    if (q.status === 'playing' && q.settings.gid) odpri(q.settings, true); else pokaziLobby();
  }
  function zapriTekmo() { tekma?.destroy(); tekma = null; }
  function pocisti() {
    glasba.nastavi({ krmilnik: false });
    tik?.stop(); offs.forEach(f => f()); lobby?.destroy(); zapriTekmo(); seja?.odklopi(); register.pripni('izbira', null); register.pripni('tekma', null); karte = null;
    room = seja = lobby = plosca = vodEl = tik = null; tvOb = -1e9; el.classList.remove('al-tvlobby', 'al-krmlobby'); offs = []; konecOb = 0;
  }
  async function zapusti() { const q = room; if (q) S.remove(kljucKarte(), 'session'); seja?.zapusti(); pocisti(); sam = false; meni(); await q?.leave(); }

  /* ---------- lobby ---------- */
  const razposlji = () => { uskladiKarto(); room.send('razpored', { r, nast }); narisi(); };
  function pokaziLobby() {
    lobby?.destroy(); zapriTekmo(); glasba.scena('meni'); if (seja?.star) seja = null;
    zaslon('soba'); if (room.isHost && nast.seme === igrano) nast.seme = novoSeme();            // odigrano ozemlje se ne ponovi samo od sebe
    if (sam) { sam = false; room.setWatching(false).catch(() => {}); }
    lobby = ui.lobby(el, room, { minPlayers: 1, maxSeats: NAJ, watch: true, tvDevice: true, title: 'Aluminijada', onLeave: () => { pocisti(); sam = false; meni(); }, settingsForm: obrazec });
    el.classList.toggle('al-tvlobby', hub.tvView()); vodEl = null;
    plosca = document.createElement('section'); plosca.className = 'mg-card al-razpored';
    plosca.addEventListener('click', e => {
      const b = e.target.closest('[data-obrat], [data-stran], [data-mesaj], [data-a]'); if (!b || b.disabled) return;
      if (b.dataset.a) { if (b.dataset.a === 'kopiraj') kopiraj(b.dataset.v); else if (smem()) { drugo(nast); novaIzbira(); } return; }
      if (b.dataset.mesaj != null) { if (!room.isHost) { room.send('zelja', { a: 'mesaj' }); return; } r = premesaj(r, room.seatPlayers(), nast); razposlji(); return; }
      izberi(b.dataset.obrat ? { obrat: b.dataset.obrat } : { stran: +b.dataset.stran });
    });
    lobby.el.append(plosca);
    // dokler izbrana karta potuje do hosta, tekme ne more začeti
    lobby.el.addEventListener('click', e => { if (room?.isHost && cakamo() && e.target.closest('.mg-start')) { e.stopPropagation(); e.preventDefault(); ui.toast('Karta še prihaja. Poskusi čez trenutek.'); } }, true);
    if (list.treba() && !hub.tvView()) { const e = document.createElement('section'); e.className = 'mg-card al-listgumbov'; e.innerHTML = listHTML(matchMedia('(pointer: coarse)').matches); e.querySelector('[data-razumem]').onclick = () => { list.videl(); e.remove(); }; lobby.el.prepend(e); }
    if (room.isHost) razposlji(); else { narisi(); room.send('izbira', {}); }
  }
  const izberi = q => { if (room.isHost) { r = potrdi(r, hub.userId, q, room.seatPlayers(), nast); razposlji(); } else room.send('izbira', q); };
  /** Nove nastavitve: host jih razpošlje, prvi igralec ob TV-ju pa jih pošlje hostu. */
  function uveljavi() { S.save(NAST, nast); if (room.isHost) { r = potrdi(r, '', null, room.seatPlayers(), nast); razposlji(); } else { uskladiKarto(); room.send('zelja', { a: 'nast', nast }); narisi(); } }
  /** Sprememba karte uskladi še polja obrazca. */
  function novaIzbira() { const e = el.querySelector('[data-n="map"]'); if (e) e.innerHTML = kartniSeznam(); uveljavi(); }
  /** Host je TV: prvi igralec dobi nastavitve in gumb za začetek na telefon. */
  function vodja() {
    const treba = smem() && !room.isHost; if (treba === !!vodEl) return;
    if (!treba) { vodEl.remove(); vodEl = null; return; }
    vodEl = document.createElement('section'); vodEl.className = 'mg-card mg-stack al-vodi'; vodEl.innerHTML = '<h2 class="mg-title" style="margin:0">Tekmo začneš ti</h2><p class="mg-muted">TV je samo zaslon, zato nastavitve in začetek vodi prvi igralec.</p><div></div><button type="button" class="mg-btn mg-btn--primary mg-btn--big mg-btn--block">Začni tekmo</button>';
    obrazec(vodEl.querySelector('div')); vodEl.lastChild.onclick = e => { e.target.disabled = true; setTimeout(() => { e.target.disabled = false; }, 2500); room.send('zelja', { a: 'zacni' }); };
    plosca.before(vodEl);
  }
  /** Izbira karte igralca v oknu; seznam je isti kot v meniju. */
  function izberiIgralcevo() {
    const box = document.createElement('div'); ui.modal({ title: 'Karte igralcev', content: box, wide: true, actions: [{ label: 'Zapri', value: null }], onOpen: (_, zapri) => skupnost.vstavi(box, { izbrana: nast.map, vSobi: true, izberi: id => { zapri(id); if (!lobby || !smem()) return; nast.map = id; novaIzbira(); } }) });
  }
  const kartniSeznam = () => [...SKUPINE_KART, ...(jeOznakaLastne(nast.map) ? [['Karte igralcev', [[nast.map, karta(nast.map)?.ime || 'Karta prihaja …']]]] : []), ...(beri(nast.map) ? [['', [[nast.map, `Koda: ${karta(nast.map).ime}`]]]] : [])].map(([skupina, l]) => { const o = l.map(([v, t]) => `<option value="${v}" ${nast.map === v ? 'selected' : ''}>${esc(t)}</option>`).join(''); return skupina ? `<optgroup label="${skupina}">${o}</optgroup>` : o; }).join('');
  function narisi() {
    if (!lobby || !plosca) return;
    vodja(); el.classList.toggle('al-krmlobby', !hub.tvView() && room.players.some(p => p.device));
    const igralci = room.seatPlayers(), { p, n, strani, mesta, c } = uredi(r, igralci, nast), jaz = mesta.find(m => m.uid === hub.userId), ljudi = new Set(mesta.filter(m => m.uid).map(m => m.obrat));
    const znak = i => `<i class="al-stran al-stran--b" style="--s:${STRANI[i].barva}">${STRANI[i].znak}</i>`, vrsta = c.ekipna || p.id === 'meri' ? [...mesta].sort((a, b) => a.stran - b.stran) : mesta;
    const poln = i => p.n && mesta.filter(m => m.uid && m.stran === i && m.uid !== hub.userId).length >= mesta.filter(m => m.stran === i).length;
    const f = document.activeElement?.dataset || {}, html = `<div class="mg-row mg-row--between"><h2 class="mg-title" style="margin:0">Ekipe</h2><span class="mg-badge">${p.ime} · ~${Math.max(1, Math.round(c.ocena.min))} min</span></div>
      <ul class="al-ekipe">${vrsta.map(m => { const o = OBRAT[m.obrat]; return `<li style="--c:${o.barva}" class="${m.uid === hub.userId ? 'is-jaz' : ''}">${c.ekipna || p.id === 'meri' ? znak(m.stran) : ''}<span class="al-mesto"><b><i aria-hidden="true">${o.znak}&#xFE0E;</i> ${esc(o.ime)}</b><small>${m.uid ? esc(m.ime) + (m.uid === hub.userId ? ' (ti)' : '') : `🤖 ${TEZAVNOST[m.bot]?.ime || 'Bot'}`}</small></span></li>`; }).join('')}</ul>
      ${jaz ? `<span class="mg-label">Tvoj obrat</span><div class="al-obrati">${OBRATI.map(o => `<button type="button" style="--c:${o.barva}" data-obrat="${o.id}" aria-pressed="${jaz.obrat === o.id}" ${ljudi.has(o.id) && jaz.obrat !== o.id ? 'disabled' : ''}><i aria-hidden="true">${o.znak}&#xFE0E;</i> ${esc(o.ime)}</button>`).join('')}</div>
      ${strani.length ? `<span class="mg-label">Tvoja stran</span><div class="al-obrati">${strani.map(i => `<button type="button" class="al-izbstran" style="--c:${STRANI[i].barva}" data-stran="${i}" aria-pressed="${jaz.stran === i}" ${poln(i) ? 'disabled' : ''}>Stran ${STRANI[i].znak}</button>`).join('')}${smem() && igralci.length > 1 ? '<button type="button" data-mesaj>🔀 Premešaj strani</button>' : ''}</div>` : ''}` : hub.tvView() ? `<p class="al-tvkdo">${!igralci.length ? 'Skeniraj kodo s telefonom ali vpiši kodo sobe.' : `Tekmo začne ${esc(ime(vodilni()))} na svoji napravi.`}</p>` : '<p class="mg-muted">Gledaš. Če želiš igrati, pritisni »Igram«.</p>'}
      ${p.id !== nast.postavitev ? `<p class="mg-muted">V izbrano postavitev ne gredo vsi, zato bo tekma: ${p.ime} (mest: ${n}).</p>` : ''}
      <h2 class="mg-title" style="margin:0">Karta</h2>${cakamo() ? '<p class="al-opomba" role="status"><span class="mg-spin"></span> Karta igralca prihaja …</p>' : predogledHTML(c.dejansko.map, smem() && !hub.tvView(), { izbira: nast.map, ekip: c.aktivne.length })}${beri(c.dejansko.map) && !hub.tvView() ? `<p class="al-kodakarte"><span><code>${c.dejansko.map}</code></span><button type="button" class="mg-btn mg-btn--small mg-btn--ghost" data-a="kopiraj" data-v="${c.dejansko.map}">Kopiraj kodo</button></p>` : ''}`;
    if (plosca.dataset.h === html) return;
    plosca.dataset.h = html; plosca.innerHTML = html; narisiPredoglede(plosca);
    if (f.obrat || f.stran) plosca.querySelector(f.obrat ? `[data-obrat="${f.obrat}"]` : `[data-stran="${f.stran}"]`)?.focus({ preventScroll: true });
  }
  /** Nastavitve hosta; vrednosti in preverjanje so v play/nastavitve.js. */
  function obrazec(box) {
    const izb = (k, ime, list) => `<label class="mg-field"><span class="mg-label">${ime}</span><select class="mg-select" data-n="${k}">${list.map(([v, t]) => `<option value="${v}" ${String(nast[k] ?? '') === String(v) ? 'selected' : ''}>${t}</option>`).join('')}</select></label>`;
    const priv = { units: 0, hp: 100, tTurn: 0, zaboji: 35, mine: 1, voda: 0 }; for (const k of Object.keys(priv)) nast[k] ??= priv[k];
    box.innerHTML = `<div class="al-sobnast">${izb('postavitev', 'Postavitev', POSTAVITVE.map(p => [p.id, p.ime]))}<div data-mest>${izb('mest', 'Mest (prazna vodijo boti)', [2, 3, 4, 5, 6, 7, 8, 9, 10].map(v => [v, v]))}</div>${izb('tez', 'Težavnost botov', TEZAVNOSTI.map(t => [t.id, t.ime]))}<label class="mg-field"><span class="mg-label">Karta</span><select class="mg-select" data-n="map">${kartniSeznam()}</select></label>
      <label class="mg-field"><span class="mg-label">Koda ozemlja</span><input class="mg-input" data-koda placeholder="prilepi kodo" maxlength="40" autocomplete="off" autocapitalize="off" spellcheck="false"></label>${skupnost ? '<div class="mg-field"><span class="mg-label">Karte igralcev</span><button type="button" class="mg-btn mg-btn--block" data-igralcev>Izberi ali nariši</button></div>' : ''}</div>
      <details class="al-vec"><summary>Pravila tekme</summary><div class="al-sobnast">${Object.keys(priv).map(k => izb(k, OPISI[k].ime, IZBIRE[k].map(v => [v, OPISI[k].v(v)]))).join('')}</div></details>`;
    const mest = () => { box.querySelector('[data-mest]').hidden = !!POSTAVITVE.find(p => p.id === nast.postavitev)?.n; };
    mest();
    box.querySelector('[data-igralcev]')?.addEventListener('click', izberiIgralcevo);
    box.onchange = e => {
      if (e.target.dataset.koda != null) { const id = kodaIz(e.target.value); if (id) { nast.map = id; e.target.value = ''; novaIzbira(); } else if (e.target.value.trim()) ui.toast('Te kode ne poznam. Primer: o:grici:m:k7f2q9'); return; }
      const k = e.target.dataset.n; if (!k) return; nast[k] = ['postavitev', 'tez', 'map'].includes(k) ? e.target.value : +e.target.value; mest(); uveljavi(); };
    return nastavitveSobe;
  }
  const nastavitveSobe = () => ({ v: VERSION, gid: novId(), watch: true });

  /* ---------- tekma ---------- */
  function odpri(settings, nazaj) {
    if (seja?.gid === settings.gid && !seja.star) return;
    lobby?.destroy(); lobby = plosca = null; zapriTekmo(); seja?.odklopi(); el.innerHTML = '';
    const q = room, gid = settings.gid, kljuc = `aluminijada:soba:${q.code}`, staro = nazaj ? S.load(kljuc, null, 'session') : null, spomin = [];
    konecOb = 0; zacetaOb = Date.now(); neuspeh = false; xp = 0; nalozi();
    const zapisan = S.load(nagrade.kljuc(), null), dnevnik = new Dnevnik(-1, zapisan?.gid === gid ? zapisan.p : null, poteze => { if (dnevnik.ekipa >= 0) S.save(nagrade.kljuc(), { gid, p: poteze }); });
    el.innerHTML = '<div class="mg-empty"><span class="mg-spin"></span> Pripravljam bojišče …</div>'; zaslon('soba');
    seja = createSeja({
      uid: hub.userId, gid, nazaj, shranjeno: staro?.gid === gid ? staro.g : null, hostId: () => q.hostId, present: () => q.players.map(p => p.id), send: (t, p) => q.send(t, p),
      ustvari: () => { const v = sedezi(r, q.seatPlayers(), isto ? { ...nast, map: isto } : nast, novId()); isto = null; igrano = nast.seme; return v; }, clovek: clovek(() => (tekma && !tekma.dead ? tekma.vnos.sample() : null)), bot: (s, m, i) => new Bot(s, m.bot, spomin[i] ||= {}), zamik: () => ZAMIK[vloga()], odloca: vodilni,
      karte, pripravljen: () => !!tekma || Date.now() - zacetaOb > 8000, shrani: g => S.save(kljuc, { gid, g }, 'session'), naStar: () => setTimeout(() => { if (seja?.gid === gid) zastarela(); }), dnevnik, naKonec: s => queueMicrotask(() => {                  // po osvežitvi se lahko konča že med ustvarjanjem seje
        if (seja?.gid !== gid) return; const i = seja.sedez; if (i >= 0) xp = nagrade.oddaj({ kljuc: gid, s, jaz: i, tu: seja.prisotni, bot: seja.sedezi.map(q => (q.uid ? null : q.bot || { t: 'kovinar' })), d: dnevnik.povzetek() }); konecOb = lobbyOb = Date.now(); S.remove(kljucKarte(), 'session'); if (sam) { sam = false; q.setWatching(false).catch(() => {}); }
      }),
    });
    if (settings.v != null && settings.v !== VERSION) { seja.onMessage('utrip', { gid, v: settings.v, mandat: 1e9 }, q.hostId === hub.userId ? '' : q.hostId); return; }
    korak();
  }
  function pokaziTekmo() {
    const m = moznosti(), id = seja.s.map; zaslon('play');
    // karta tekoče tekme ostane na tej napravi do konca, da jo ima tudi po osvežitvi
    if (jeOznakaLastne(id)) { avtorVSobi(id); register.pripni('tekma', id); S.save(kljucKarte(), { z: register.zapis(id), m: register.meta(id) }, 'session'); } else register.pripni('tekma', null);
    try {
      tekma = new Tekma({ seed: seja.gid, map: seja.s.map, teams: seja.sedezi }, { exit: zapusti, lobi: pokaziLobby, again: nova, menja: () => spremenljiva(nast?.map), nastavi: m.nastavi, pojasnilo: m.pojasnilo, nagrada: () => { nagrade.placaj(); return xp; }, konec: host, oprema: () => { const q = room?.seatPlayers() || []; return seja.sedezi.map((x, i) => (seja.boti[i] ? null : opremaOd(q.find(p => p.id === x.uid)?.equipped))); }, tvNapis: () => `Novo tekmo začne ${ime(vodilni())} · koda sobe ${room.code}` }, { debug: m.debug, zvok: m.zvok, zvokKrm: m.zvokKrm, gumbi: m.gumbi, kakovost: m.kakovost, ozadja: m.ozadja, glasnost: m.glasnost, glasba: m.glasba, veliki: m.veliki, dva: m.dva, soba: seja, zaslon: vloga() });
      if (m.debug) window.alu = tekma;
    } catch (e) { console.error(e); ui.toast('Tekme ni bilo mogoče prikazati. Naprava mora podpirati WebGL.'); zapusti(); }
  }
  /** Novo tekmo začne host (ob TV-ju prvi igralec); drugi čakajo ali gredo v lobby. */
  const nova = novo => { if (!room) return; if (!room.isHost) { if (smem()) room.send('zelja', { a: 'nova', novo }); return; } if (novo) drugo(nast); isto = novo ? null : seja?.s?.map || null; room.start(nastavitveSobe()).catch(e => ui.toast(e.message)); };
  const host = () => { const b = $('#over [data-host]'); if (b && room) { b.disabled = !smem(); const t = smem() ? 'Še ena tekma' : `Novo začne ${ime(vodilni())}`; if (b.textContent !== t) b.textContent = t; $('#over [data-samohost]')?.classList.toggle('mg-hidden', !smem()); } };
  function zastarela() {
    zapriTekmo(); el.innerHTML = oknoHTML(); zaslon('soba');
    el.querySelector('[data-s="svez"]').onclick = e => { e.target.disabled = true; e.target.textContent = 'Osvežujem …'; osvezi(room.code); };
    el.querySelector('[data-s="ven"]').onclick = zapusti;
  }
  function korak() {
    karte?.tick(); if (!seja || !room) return;
    seja.tick();
    if (seja.cakaKarto && !tekma && !lobby) { const e = el.querySelector('.mg-empty'), t = 'Karta igralca prihaja …'; if (e && !e.textContent.includes(t)) e.lastChild.textContent = ' ' + t; }
    if (!lobby && !tekma && !seja.star && seja.s) { if (Tekma) pokaziTekmo(); else if (neuspeh) { neuspeh = false; brezPrikaza(); zapusti(); return; } }
    { const q = !hub.tvView() && room.players.some(p => p.device); if (q !== glasba.o.krmilnik) glasba.nastavi({ krmilnik: q }); }   // ob TV-ju glasbo predvaja samo TV
    if (tekma) { const v = vloga(); if (v !== tekma.zaslon) tekma.nastaviZaslon(v); }
    if (konecOb && tekma) host();
    if (hub.tvView() && tekma && konecOb && Date.now() - lobbyOb > TV_LOBBY && room.status === 'lobby') { pokaziLobby(); return; }          // TV po podelitvi sam pokaže kodo sobe
    // po koncu je soba spet lobby, da lahko pridejo novi in se začne nova tekma
    if (konecOb && room.isHost && room.status === 'playing' && Date.now() - konecOb > 3000) { konecOb = Date.now() + 1e9; room.setStatus('lobby').catch(() => { konecOb = Date.now(); }); }
  }
  return { ustvari, pridruzi, zapusti, get seja() { return seja; }, get room() { return room; } };
}
