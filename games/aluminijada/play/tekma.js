/* ALUMINIJADA — tekma.js: prikaz tekme ali vadbe — izris, zvok, premor, predaja naprave, obvestila, ponovitev zadnjega zadetka in podelitev.
   Korake dela potek: Krajevna (play/potek.js, ena naprava) ali seja v sobi (net/protokol.js); Tekma samo prikaže, kar se zgodi. */
import { OBRAT, STRANI } from '../data/obrati.js';
import { activeUnit, isTeamGame } from '../engine/turn.js';
import { LEVO, DESNO, SKOK, GOR, DOL } from '../engine/unit.js';
import { Camera } from '../view/camera.js';
import { View } from '../view/view.js';
import { Hud, esc, znakStrani } from '../view/hud.js';
import { SobaBar } from '../view/sobabar.js';
import { Reziser } from '../view/reziser.js';
import { Zvok } from '../view/zvok.js';
import { KAKOVOST, Samodejna, VRSTNI } from '../view/kakovost.js';
import { dostopnostHTML, glasnostHTML, kodaHTML, kopiraj, nakljucna } from './karta.js';
import { Ponovitev } from './ponovitev.js';
import { Vnos } from './vnos.js';
import { Komentator } from './komentarji.js';
import { pokalNaPlatno } from '../view/oprema.js';
import { imeEkipe, lestvica, nagrade } from './podelitev.js';
import { clovek } from './viri.js';
import { Krajevna, STEP } from './potek.js';
import { UvodBar } from '../view/uvodbar.js';
import { MisijaBar } from '../view/misijabar.js';
import { Pogovor } from '../view/pogovor.js';
import { Trajanja, ukazVnaprej } from './cakanje.js';
import { OZNAKE } from '../net/vloge.js';
import { Bralnik } from '../view/bralnik.js';
import { glasba, PRIVZETO } from '../view/glasba.js';

const $ = s => document.querySelector(s);
let samodejna = null;      // merjenje se nadaljuje tudi v naslednji tekmi te seje

export class Tekma {
  /** cfg: podatki za createGame in { map: id, vadba? } (play/nastavitve.js); on: { exit(), again(novo: drugo ozemlje), nastavi(ključ, vrednost) }; o: { debug, zvok, kakovost: 'samo' | id, soba, zaslon: 'tv' | 'krmilnik' | 'oboje' (net/vloge.js), zvokKrm: zvok telefona ob TV-ju, gumbi: brez sveta, veliki: večji napisi, dva: ogenj z dvema dotikoma }
      on.dnevnik (play/dnevnik.js), on.izid(s) ob koncu tekme na eni napravi, on.nagrada() → XP za podelitev, on.po(s, dogodki), on.pojasnilo(orožje) → besedilo ob prvi izbiri, on.kartica → okno pred začetkom vadbe, on.izhod → napis gumba za izhod
      on.misija (zapis misije kampanje): vrstica cilja, svoj premor in izid; on.konecMisije() pokaže izid; on.zacetek(s) in on.vir gresta v potek (dnevni izziv), on.naVrsti(s) → obvestilo ob predaji, on.oprema(s) → [{ kapa, pokal } | null] po ekipah (samo videz, view/oprema.js), on.brezZnova = premor brez »Začni znova«
      soba = seja (net/protokol.js) za igro, kjer je vsak na svoji napravi; on.again() je takrat undefined pri tistih, ki niso host */
  constructor(cfg, on, { debug = false, zvok = true, kakovost = 'samo', soba = null, zaslon = 'oboje', zvokKrm = 'opozorila', gumbi = false, glasnost = 75, glasba: moc = PRIVZETO, ozadja = 'slike', veliki = false, dva = false } = {}) {
    this.cfg = cfg; this.on = on; this.debug = debug; this.soba = soba; this.ev = []; this.prev = new Map(); this.waiting = false; this.zaslon = 'oboje'; this.zvokKrm = zvokKrm; this.gumbi = gumbi; this.vnaprej = null; this.traj = new Trajanja();
    this.clovek = clovek(() => this.vnos.sample());
    const na = { dnevnik: on.dnevnik || null, zacetek: on.zacetek, vir: on.vir, clovek: this.clovek, stoj: () => this.waiting, pred: s => this.zapomni(s), po: (s, ev, tiho) => this.po(s, ev, tiho), zamenjan: () => this.zamenjan(), vodja: () => this.vodja(), vzklik: (i, e) => this.bar?.vzklik(i, e), oznaka: o => this.oznaka(o) };
    this.potek = soba || new Krajevna(cfg, na); this.kom = new Komentator(cfg.seed);
    this.boti = soba ? soba.boti : this.potek.boti; this.ljudi = soba ? soba.ljudi : this.boti.filter(b => !b).length;
    this.cam = new Camera(); this.hud = new Hud(); this.rez = new Reziser(); this.zvok = new Zvok(zvok, glasnost, !!on.misija); this.glasnost = glasnost; this.moc = moc; this.uvod = new UvodBar(); samodejna ||= new Samodejna(); this.meri = samodejna;
    // novo platno na tekmo: kontekst WebGL prejšnje se sprosti
    const star = $('#cv'), cv = star.cloneNode(false); star.replaceWith(cv);
    this.view = new View(cv, { slike: ozadja !== 'klasicna', napisi: $('#tags'), naKorak: (u, snov) => { if (this.igra) this.zvok.korak(u.x, snov); }, naIzgubo: v => { this.izguba = v; this.last = 0; this.vnos.clear(); this.hud.hint(v ? 'Obnavljam sliko …' : 'Slika je nazaj', v ? 60000 : 1200); } });
    this.kakovost(kakovost);
    this.vnos = new Vnos(cv, { state: () => this.s, cam: this.cam, active: () => !this.waiting && this.potek.vir.vrsta === 'clovek' && !this.paused && !this.dead && !this.pon && !this.izguba, onArmory: () => this.armory(), onHint: t => this.hud.hint(t), onStart: () => { if (this.pon) this.koncajPon(); else if (this.waiting) this.begin(); else if (this.smeHitro && !this.paused) this.pospesi(); }, onMesto: (x, y) => this.meniOznak(x, y), korakMeri: soba ? 3 : 1 });
    this.bralnik = new Bralnik(); this.dostopnost({ veliki, dva });
    this.ac = new AbortController();
    const o = { signal: this.ac.signal }, click = (id, f) => $(id).addEventListener('click', f, o);
    this.wire(); $('#play').classList.toggle('is-strelisce', !!this.s.misija?.str);
    click('#btnWeapon', () => this.armory());
    click('#btnFuse', () => this.vnos.fuse()); click('#btnView', () => { this.rez.prosto = false; this.cam.recenter(); this.cam.zoom = 1; }); click('#btnPause', () => this.pause());
    click('#btnSound', () => this.nastaviZvok(this.zaslon === 'krmilnik' ? { opozorila: 'vse', vse: 'nic', nic: 'opozorila' }[this.zvokKrm] : !this.zvokOn)); click('#btnNaprej', () => this.armory()); click('#btnGumbi', () => this.nastaviGumbi(!this.gumbi)); click('#replay', () => this.koncajPon()); click('#btnHitro', () => this.pospesi()); click('#btnPreskoci', () => { if (!this.smeHitro) return; if (this.soba) this.soba.tempo(this.soba.samoBoti ? -1 : 0); else this.bot.preskok = true; }); $('#btnHitro').setAttribute('aria-pressed', false); this.hud.boti = this.boti.map(b => !!b && !(on.misija && b.t === 'mirna')); if (on.misija) this.mis = new MisijaBar(on.misija); this.zvokOn = zvok; this.nastaviZvok(zvok, true);
    $('#play').addEventListener('click', e => { if (e.target.closest('button') && !e.target.closest('#btnFire, #btnWeapon')) this.zvok.play('klik', 0.4); }, o);
    const touch = () => { if ($('#play').classList.contains('is-touch')) return; $('#play').classList.add('is-touch'); this.resize(); };
    if (matchMedia('(pointer: coarse)').matches) touch();
    $('#play').addEventListener('pointerdown', e => { if (e.pointerType === 'touch') touch(); }, { ...o, capture: true });
    addEventListener('resize', () => this.resize(), o);
    addEventListener('keydown', e => { if (e.code === 'Escape' && !this.zaprto && !document.querySelector('.mg-modal')) { if (!$('#armory').classList.contains('mg-hidden')) this.hud.closeArmory(); else if (this.paused) this.resume(); else if (this.waiting || !this.vnos.locked) this.pause(); } }, { ...o, capture: true });
    document.addEventListener('visibilitychange', () => { if (document.hidden) { this.vnos.clear(); this.zvok.motor(null); } this.last = 0; }, o);
    this.resize();
    this.igra = false; this.freeze = 0; this.acc = 0; this.last = 0;
    if (soba) { this.bar = new SobaBar(soba, this.traj); $('#play').classList.add('is-soba'); }
    this.traj.poteza(this.s, this.vodiBot); this.nastaviZaslon(zaslon);
    $('#play').addEventListener('pointerdown', e => { if (!e.target.closest('#oznMeni')) this.zapriOznake(); }, { ...o, capture: true });
    $('#play').addEventListener('pointermove', e => { if (this.zaslon !== 'tv' || (!e.movementX && !e.movementY)) return; $('#play').classList.add('is-mis'); clearTimeout(this.misT); this.misT = setTimeout(() => $('#play').classList.remove('is-mis'), 2500); }, o);
    const u = activeUnit(this.s); this.cam.x = u.x; this.cam.y = u.y - 40;
    this.handover();
    if (soba) soba.prikazi(na);
    this.raf = requestAnimationFrame(t => this.frame(t));
  }
  get s() { return this.potek.s; }
  /** Vir vnosa, če je na potezi bot te naprave. */
  get bot() { const v = this.potek.vir; return v.vrsta === 'bot' ? v : null; }
  /** Vodi trenutno potezo bot, na katerikoli napravi? */
  get vodiBot() { const u = activeUnit(this.s); return !!u && !!(this.soba ? this.soba.boti : this.boti)[u.team]; }
  /** Bote pospešiš na eni napravi; v sobi samo, če si edini človek ali če so vsi ljudje že izločeni in odločaš ti. */
  get smeHitro() { return this.soba ? this.zaslon !== 'tv' && this.soba.odloca && this.vodiBot && (this.ljudi === 1 || this.soba.samoBoti) : !!this.bot; }
  /** Zaslon naprave se zamenja sredi igre (TV pride ali odide); poteza teče naprej. */
  nastaviZaslon(z) {
    if (z === this.zaslon) return; const tv = z === 'tv'; this.zaslon = z;
    $('#play').classList.toggle('is-tv', tv); $('#play').classList.toggle('is-krmilnik', z === 'krmilnik'); this.rez.tv = this.view.napisi.tv = tv; this.rez.prosto = false; this.cam.sirina(tv ? 0.76 : 1);
    if (this.bar) this.bar.tv = tv; if (tv) this.zapriOznake();
    this.nastaviZvok(z === 'krmilnik' ? this.zvokKrm : this.zvokOn, true); this.nastaviGumbi(this.gumbi, true); this.resize(); this.vodja();
    if (tv && navigator.userActivation && !navigator.userActivation.hasBeenActive) this.hud.hint('Klikni ali pritisni tipko za zvok', 5000);
    if (this.koncano) this.finish();
  }
  /** »Samo gumbi«: telefon ob TV-ju ne riše sveta, samo ploščad za namerjanje in večje gumbe. Pri orožju z mestom na karti se svet pokaže. */
  nastaviGumbi(on, tiho) { this.gumbi = on; $('#btnGumbi').setAttribute('aria-pressed', on); $('#play').classList.toggle('is-gumbi', on && this.zaslon === 'krmilnik'); this.zapriOznake(); if (!tiho) { this.on.nastavi?.('gumbi', on); this.hud.hint(on ? 'Samo gumbi: glej TV' : 'Svet je spet na telefonu', 1800); this.resize(); } }
  get brezSveta() { return this.gumbi && this.zaslon === 'krmilnik' && !(this.potek.vir.vrsta === 'clovek' && this.s.stage === 'poteza' && this.vnos.naMesto); }

  /* ---------- oznake za soigralce ---------- */
  oznaka(o) { if (o.sedez === this.soba.sedez) return; const t = this.s.teams[o.sedez]; this.hud.hint(`${imeEkipe(t)}: ${OZNAKE[o.i].ime.toLowerCase()} ${OZNAKE[o.i].ikona}`, 2600); }
  meniOznak(x, y) {
    const s = this.s, m = this.soba?.sedez ?? -1; if (m < 0 || this.zaslon === 'tv' || this.brezSveta || this.pon || this.paused || s.stage === 'konec' || activeUnit(s)?.team === m || !s.teams.some(t => t.id !== m && t.stran === s.teams[m].stran)) return;
    const w = this.cam.toWorld(x, y), e = $('#oznMeni'); e.innerHTML = OZNAKE.map((o, i) => `<button type="button" role="menuitem" data-i="${i}"><i aria-hidden="true">${o.ikona}</i>${o.ime}</button>`).join(''); e.classList.remove('mg-hidden');
    const b = e.offsetWidth / 2 + 6, h = e.offsetHeight; e.style.left = Math.max(b, Math.min(this.cam.w - b, x)) + 'px'; e.style.top = (y - h - 26 > 60 ? y - h - 26 : y + 26) + 'px';
    e.onclick = q => { const g = q.target.closest('[data-i]'); if (g) { this.soba.oznaci(+g.dataset.i, w.x, w.y); this.zapriOznake(); } }; clearTimeout(this.oznT); this.oznT = setTimeout(() => this.zapriOznake(), 6000);
  }
  zapriOznake() { clearTimeout(this.oznT); $('#oznMeni').classList.add('mg-hidden'); }
  /** Gumbi za hojo in namerjanje so skupni vsem tekmam: element se zamenja s kopijo brez starih poslušalcev. */
  wire() {
    const fresh = id => { const a = $(id), b = a.cloneNode(true); a.replaceWith(b); return b; };
    for (const [id, bit] of [['#kLeft', LEVO], ['#kRight', DESNO], ['#kJump', SKOK], ['#kUp', GOR], ['#kDown', DOL]]) this.vnos.button(fresh(id), bit);
    this.vnos.fireButton(fresh('#btnFire'), () => $('#play').classList.contains('is-touch'));
  }
  /** Nastavitvi dostopnosti; veljata takoj. */
  dostopnost({ veliki = this.veliki, dva = this.vnos.dva }) { this.veliki = this.view.napisi.veliki = veliki; this.vnos.dva = dva; this.vnos.charge = null; this.vnos.odpni(); $('#play').classList.toggle('is-veliki', veliki); }
  resize() {
    const c = $('#cv'), r = c.getBoundingClientRect();
    if (!r.width) return;
    this.cam.resize(r.width, r.height); this.cam.inset = $('#play').classList.contains('is-touch') ? (r.height > r.width ? 150 : 50) : 0;     // gumbi ne smejo prekriti kovinarja ob vodi
    this.view.resize(r.width, r.height);
  }
  /** 'samo' izbere po napravi in se ob počasnem izrisu zniža. */
  kakovost(k) { this.izbira = k; this.raven = KAKOVOST[k] ? k : samodejna.raven; this.view.kakovost(this.raven); samodejna.m.reset(); }
  /** Telefon ob TV-ju ima svojo nastavitev: 'opozorila' (na vrsti si, zadnje sekunde) → 'vse' → 'nic'. Drugje da ali ne. */
  nastaviZvok(on, tiho) {
    const krm = this.zaslon === 'krmilnik', n = on === true ? 'vse' : on || 'nic', b = $('#btnSound'), napis = { vse: 'Zvok je vklopljen', opozorila: 'Samo opozorila, zvok igra TV', nic: 'Zvok je izklopljen' }[n]; if (krm) this.zvokKrm = n; else this.zvokOn = !!on;
    this.zvok.set(n); b.textContent = { vse: '🔊', opozorila: '🔔', nic: '🔇' }[n]; b.setAttribute('aria-label', napis + ', zamenjaj'); b.title = napis;
    if (!krm) this.godba(); if (!tiho) { this.on.nastavi?.(krm ? 'zvokKrm' : 'zvok', krm ? n : !!on); if (krm) this.hud.hint(napis, 1600); }
  }
  armory() {
    const s = this.s, m = this.soba?.sedez ?? -1;
    if (m >= 0 && this.zaslon !== 'tv' && !this.paused && !this.pon && s.stage !== 'konec' && activeUnit(s)?.team !== m && s.units.some(u => u.team === m && u.m !== 'ven')) { this.hud.armory(s, id => { this.vnaprej = this.vnaprej === id ? null : id; this.bar.izbrano(this.vnaprej); }, { ekipa: m, id: this.vnaprej }); return; }
    this.mojaOmarica();
  }
  mojaOmarica() { if (!this.waiting && !this.paused && this.s.stage === 'poteza') this.hud.armory(this.s, id => this.vnos.cmd({ k: 'orozje', id })); }

  /* ---------- predaja, premor, konec ---------- */
  handover() {
    this.waiting = true; this.vnos.reset(); this.zapriOznake(); this.view.nastaviOpremo(this.s, this.on.oprema?.(this.s));
    // ob TV-ju si igralec med čakanjem lahko sam ogleduje karto; pogled dobi nazaj ob svoji potezi
    const moja = !this.soba || this.potek.vir.vrsta === 'clovek'; this.rez.prosto = !moja && this.zaslon === 'krmilnik' && this.cam.manual; if (moja) this.hud.closeArmory();
    if (!this.rez.prosto) { this.cam.recenter(); this.cam.zoom = 1; } this.rez.reset();
    this.vodja();
    if (this.soba || this.bot || (this.s.cfg.vadba && this.s.turn > 1)) this.waiting = false;
    // en sam človek: naprave ni treba predajati
    else if (this.ljudi === 1 && !this.s.cfg.vadba) { this.waiting = false; this.hud.closeOver(); this.hud.hint(this.on.naVrsti?.(this.s) || `Na vrsti si: ${activeUnit(this.s).name}`, 2600, true); }
    else this.card();
  }

  /* ---------- boti ---------- */
  /** Kdo vodi potezo: vrstica bota ali sobe in gumbi (tudi po prevzemu sredi poteze). */
  vodja() {
    const u = activeUnit(this.s), b = this.bot, sme = this.smeHitro;
    const izven = !!this.soba?.samoBoti; $('#botbar').classList.toggle('mg-hidden', !sme && !(izven && this.zaslon !== 'tv')); $('#btnHitro').classList.toggle('mg-hidden', izven); $('#btnPreskoci').classList.toggle('mg-hidden', izven && !sme); $('#btnPreskoci').textContent = izven ? 'Preskoči na podelitev' : 'Preskoči'; $('#play').classList.toggle('is-bot', this.soba ? this.potek.vir.vrsta !== 'clovek' : !!b);
    this.imeBota = !u ? '' : izven ? 'Igrajo samo še boti, 2×' : `${OBRAT[this.s.teams[u.team].obrat].ime}${b ? ' · ' + b.tezavnost : ''}`; this.napisBota();
    if (!this.soba) return;
    this.hud.boti = this.soba.boti.map(q => !!q);
    const kljuc = this.potek.vir.vrsta === 'clovek' && this.s.stage !== 'konec' ? `${this.s.turn}` : '';
    if (this.mojaPrej && !kljuc && this.s.stage !== 'konec' && this.mojaPrej === String(this.s.turn)) { this.vnos.reset(); this.hud.closeArmory(); this.hud.hint('Povezava je zastala, tvojo potezo nadaljuje bot', 3200); }
    else if (kljuc && kljuc !== this.mojaPrej) { this.vnos.reset(); this.hud.hint(`Na vrsti si: ${u.name}`, 2600, true); this.zvok.opozori('prijava', 1); try { if (navigator.userActivation?.hasBeenActive ?? true) navigator.vibrate?.([90, 60, 90]); } catch { /* brez vibriranja */ } }
    this.mojaPrej = kljuc; this.bar.osvezi(this.s);
  }
  napisBota() { const t = this.imeBota + (this.bot?.misliSe ? ' razmišlja' : ''), e = $('#botIme'); if (e.textContent !== t) e.textContent = t; }
  pospesi(n = $('#btnHitro').getAttribute('aria-pressed') === 'true' ? 1 : 2) { if (this.soba) this.soba.tempo(n); else this.potek.hitro = n; $('#btnHitro').setAttribute('aria-pressed', n === 2); }
  card() {
    const s = this.s, u = activeUnit(s), t = s.teams[u.team], o = OBRAT[t.obrat];
    const k = this.on.kartica || { mali: 'Trening', naslov: 'Sam na karti', opis: 'Vsa orožja, brez ure in brez dviga vode.', drugi: '' };
    if (s.cfg.vadba) { this.hud.over(`<div class="al-card" style="--c:${o.barva}"><small>${k.mali}</small><h2>${k.naslov}</h2><p>${k.opis}</p>${k.drugi}<button type="button" class="mg-btn mg-btn--primary mg-btn--big" data-do="start">Začni</button></div>`, { start: () => this.begin(), ...k.on }, { light: true }); return; }
    this.hud.over(`<div class="al-card" style="--c:${o.barva}"><small>Na vrsti</small><h2>${isTeamGame(s) ? znakStrani(t.stran) + ' ' : ''}<span aria-hidden="true">${o.znak}</span> ${esc(imeEkipe(t))}</h2><p>${t.ime ? esc(o.ime) + ' · ' : ''}${esc(u.name)} · ${u.hp} točk · ${s.round}. krog</p><button type="button" class="mg-btn mg-btn--primary mg-btn--big" data-do="start">Začni potezo</button></div>`, { start: () => this.begin() }, { light: true });
  }
  /** Okno, ki igro dokončno ustavi (konec uvoda). */
  ustavi(html, on) { this.paused = this.zaprto = true; this.pog?.zapri(); this.vnos.clear(); this.hud.closeArmory(); this.uvod.skrij(); this.hud.over(html, on); }
  /** Pogovor čez igro; dokler teče, igra stoji. */
  govori({ konec, ...o }) {
    this.paused = this.zaprto = true; this.vnos.clear(); this.hud.closeArmory(); $('#play').classList.add('is-pogovor');
    this.pog = new Pogovor($('#over'), { ...o, zvok: n => this.zvok.play(n, 0.5), konec: () => { this.pog = null; $('#play').classList.remove('is-pogovor'); this.zaprto = false; this.resume(); konec(); } });
  }
  begin() { if (!this.waiting || this.paused) return; this.waiting = false; this.hud.closeOver(); this.vnos.reset(); this.last = 0; document.activeElement?.blur?.(); }
  pause() {
    if (this.paused || this.pon || this.s.stage === 'konec') return;
    this.paused = true; this.vnos.clear(); this.hud.closeArmory(); if (this.soba) this.zvok.set(false);
    this.hud.over(`<div class="al-card"><h2>Premor</h2>${this.soba ? '<p>Tekma teče naprej, ustavljena je samo slika na tej napravi.</p>' : ''}<div class="mg-stack"><button type="button" class="mg-btn mg-btn--primary" data-do="go">Nadaljuj</button>${this.s.stage === 'poteza' && this.potek.vir.vrsta === 'clovek' && !this.s.misija?.str ? '<button type="button" class="mg-btn" data-do="skip">Končaj potezo</button>' : ''}${this.soba ? `<div><span class="mg-label">Zvok</span><div class="mg-tabs al-zv"><button type="button" class="mg-tab" aria-selected="${this.zvokOn}" data-do="zvokDa">Vklopljen</button><button type="button" class="mg-tab" aria-selected="${!this.zvokOn}" data-do="zvokNe">Izklopljen</button></div></div>` : ''}${glasnostHTML(this.glasnost, this.moc)}<div><span class="mg-label">Kakovost slike</span><div class="mg-tabs al-kak">${['samo', ...VRSTNI].map(k => `<button type="button" class="mg-tab" aria-selected="${this.izbira === k}" data-do="${k}">${k === 'samo' ? 'Samodejno' : KAKOVOST[k].ime}</button>`).join('')}</div></div>${dostopnostHTML({ veliki: this.veliki, dva: this.vnos.dva }, 'do')}${this.mis && !this.on.brezZnova ? '<button type="button" class="mg-btn" data-do="znova">Začni znova</button>' : ''}<button type="button" class="mg-btn mg-btn--ghost" data-do="exit">${this.on.izhod || (this.mis ? 'Kampanja' : this.soba ? 'Zapusti tekmo' : 'Končaj tekmo')}</button></div>${kodaHTML(this.s.map)}</div>`, {
      koda: () => kopiraj(this.s.map),
      ...Object.fromEntries(['samo', ...VRSTNI].map(k => [k, () => { this.kakovost(k); this.on.nastavi?.('kakovost', k); for (const b of document.querySelectorAll('.al-kak button')) b.setAttribute('aria-selected', b.dataset.do === k); }])),
      ...Object.fromEntries([['zvokDa', true], ['zvokNe', false]].map(([k, v]) => [k, () => { this.nastaviZvok(v); this.zvok.set(false); for (const b of document.querySelectorAll('.al-zv button')) b.setAttribute('aria-selected', (b.dataset.do === 'zvokDa') === v); }])),
      ...Object.fromEntries([['veliki', false], ['veliki', true], ['dva', false], ['dva', true]].map(([k, v]) => [`${k}-${+v}`, () => { this.dostopnost({ [k]: v }); this.on.nastavi?.(k, v); for (const b of document.querySelectorAll(`#over [data-do^="${k}-"]`)) b.setAttribute('aria-selected', b.dataset.do === `${k}-${+v}`); }])),
      go: () => this.resume(), skip: () => { this.resume(); this.vnos.cmd({ k: 'konec' }); }, exit: () => this.on.exit(), znova: () => this.on.again() });
    const g = $('#over [data-glasba]'); g.oninput = () => { this.moc = +g.value; g.nextElementSibling.textContent = g.value + ' %'; this.on.nastavi?.('glasba', this.moc); this.godba(); };
    const d = $('#over [data-glasnost]'); d.oninput = () => { this.nastaviGlasnost(+d.value); d.nextElementSibling.textContent = d.value + ' %'; }; d.onchange = () => { if (!this.zvokOn) return; this.zvok.set(true); this.zvok.play('izbira', 1); if (this.soba) setTimeout(() => { if (this.paused) this.zvok.set(false); }, 400); };
  }
  /** Drsnik v premoru; zaigra kratek zvok, da se glasnost sliši. */
  nastaviGlasnost(n) { this.glasnost = n; this.zvok.glasno(n); this.on.nastavi?.('glasnost', n); this.godba(); }
  godba() { glasba.nastavi({ zvok: this.zvokOn, glasnost: this.glasnost, glasba: this.moc }); }
  resume() {
    if (this.zaprto) return;
    this.paused = false; this.hud.closeOver(); this.last = 0; if (this.waiting) this.card();
    if (!this.soba) return;
    this.zvok.set(this.zvokOn); this.ev = []; this.prev.clear(); this.view.pocisti(); this.rez.reset(); this.cam.recenter();
    if (this.s.stage === 'konec' && !this.dead) this.finish();
  }
  /** Seja v sobi je stanje zamenjala (posnetek, prevzem, zaostanek): prikaz začne znova brez starih učinkov. */
  zamenjan() {
    this.prev.clear(); this.ev = []; this.freeze = 0; this.view.pocisti(); this.rez.reset(); this.cam.recenter();
    if (this.pon) { this.pon = null; $('#replay').classList.add('mg-hidden'); $('#play').classList.remove('is-replay'); }
    clearTimeout(this.endT); if (!this.paused) this.hud.closeOver(); this.koncano = false;
    if (this.s.stage === 'konec') this.endT = setTimeout(() => this.finish(), 300);
    this.vodja();
  }
  /** Po zadnjem zadetku: počasna ponovitev iz zapisa, nato razglasitev. Pri omejenem gibanju je ni. */
  ponovi() {
    if (this.dead || this.paused || this.zaprto) return;
    if (this.zaslon === 'krmilnik') { this.finish(); return; }          // ponovitev je na TV-ju, telefon pokaže svoj izid
    const p = this.cam.calm || this.s.cfg.vadba || (this.mis && !(this.on.misija.vrsta === 'sef' && this.s.misija.izid === 'uspeh')) ? null : new Ponovitev(this.potek.posnetek, this.potek.zapis);
    if (!p || p.konec) { this.finish(); return; }
    this.pon = p; this.acc = 0; this.prev.clear(); this.view.pocisti(); this.rez.reset(); this.cam.recenter(); this.cam.zoom = 1;
    $('#replay').classList.remove('mg-hidden'); $('#play').classList.add('is-replay');
  }
  koncajPon() {
    if (!this.pon) return;
    this.pon = null; this.prev.clear(); this.acc = 0; this.view.pocisti(); this.rez.reset();
    $('#replay').classList.add('mg-hidden'); $('#play').classList.remove('is-replay');
    this.finish();
  }
  finish() {
    if (this.dead || this.zaprto) return;
    if (this.mis) { if (this.koncano) return; this.koncano = true; $('#botbar').classList.add('mg-hidden'); this.hud.closeArmory(); this.uvod.skrij(); const da = this.s.misija.izid === 'uspeh' || this.on.misija.brez; this.zvok.play(!da ? 'neuspeh' : this.on.misija.vrsta === 'sef' ? 'sefpada' : 'uspeh', 0.8); this.on.konecMisije(); return; }
    const prvic = !this.koncano; this.koncano = true; $('#botbar').classList.add('mg-hidden'); this.zapriOznake(); this.hud.closeArmory(); this.uvod.skrij(); const n = this.on.nagrada?.() || 0, xp = n ? `<p class="al-xp">+${n} XP</p>` : '';
    const s = this.s, w = s.winner, isto = nakljucna(s.map) || !!this.on.menja?.(), again = { again: () => this.on.again(true), isto: () => this.on.again(false), koda: () => kopiraj(s.map), exit: () => this.on.exit(), lobi: () => this.on.lobi() };
    const gumba = this.soba ? `<div class="mg-row" style="justify-content:center"><button type="button" class="mg-btn mg-btn--primary" data-do="again" data-host>Še ena tekma</button>${isto ? '<button type="button" class="mg-btn mg-hidden" data-do="isto" data-samohost>Isto ozemlje</button>' : ''}<button type="button" class="mg-btn" data-do="lobi">V lobby</button><button type="button" class="mg-btn mg-btn--ghost" data-do="exit">Zapusti</button></div>` : `<div class="mg-row" style="justify-content:center">${isto ? '<button type="button" class="mg-btn mg-btn--primary" data-do="again">Novo ozemlje</button><button type="button" class="mg-btn" data-do="isto">Isto ozemlje</button>' : '<button type="button" class="mg-btn mg-btn--primary" data-do="again">Še enkrat</button>'}<button type="button" class="mg-btn mg-btn--ghost" data-do="exit">${this.on.izhod || 'Meni'}</button></div>`;
    const jaz = this.soba ? s.teams[this.soba.sedez] : this.ljudi === 1 && this.boti.length > 1 ? s.teams[this.boti.indexOf(null)] : null, poraz = jaz && w !== jaz.stran;
    if (prvic) this.zvok.play(w >= 0 && !poraz ? 'zmaga' : 'izenaceno', 0.8);
    if (s.cfg.vadba) { this.hud.over(`<div class="al-card"><h2>Konec vadbe</h2><p>Kovinar je odšel na malico.</p>${gumba}</div>`, again); return; }
    const zmag = s.units.find(u => s.teams[u.team].stran === w && u.m !== 'ven'); if (zmag) { this.cam.follow(zmag.x, zmag.y - 60, 3); this.cam.recenter(); }
    if (jaz && this.zaslon === 'krmilnik') { this.hud.over(this.mojIzid(jaz, xp + gumba), again); this.on.konec?.(); return; }
    const ekipna = isTeamGame(s), list = lestvica(s), prva = list[0], o = w >= 0 ? OBRAT[prva.ekipe[0].obrat] : null, ime = t => `<span style="color:${OBRAT[t.obrat].barva}" aria-hidden="true">${OBRAT[t.obrat].znak}</span> ${esc(imeEkipe(t))}`;
    const naslov = w < 0 ? 'Izenačeno!' : ekipna ? `${znakStrani(w)} Stran ${STRANI[w].znak} zmaga!` : `<span aria-hidden="true">${o.znak}</span> ${esc(imeEkipe(prva.ekipe[0]))} zmaga!`;
    this.hud.over(`<div class="al-card al-podelitev" style="--c:${ekipna && w >= 0 ? STRANI[w].barva : o?.barva || '#fff'}"><small>${jaz && w >= 0 ? (poraz ? 'Tokrat ni šlo · ' : 'Zmagal si · ') : ''}${s.round}. krog · ${s.turn}. poteza</small><h2>${naslov}</h2>
      <table class="al-stat"><tr><th></th><th>Ekipa</th><th>Škoda</th><th>Izločil</th><th>Ostali</th></tr>${list.map(q => q.ekipe.map((t, i) => `<tr class="${q.stran === w ? 'is-win' : ''}"><td>${i ? '' : (q.mesto === 1 && w >= 0 ? '🏆' : q.mesto + '.') + (ekipna ? ' ' + znakStrani(q.stran) : '')}</td><td>${ime(t)}${this.view.oprema?.[t.id]?.pokal ? `<canvas class="al-pokalcek" width="66" height="66" data-pokalcek="${this.view.oprema[t.id].pokal}" aria-hidden="true"></canvas>` : ''}</td><td>${t.st.dmg}</td><td>${t.st.out}</td><td>${s.units.filter(u => u.team === t.id && u.m !== 'ven').length}</td></tr>`).join('')).join('')}</table>
      <ul class="al-nagrade">${nagrade(s).map(n => `<li><i aria-hidden="true">${n.ikona}</i><span><small>${n.naslov}</small><b>${esc(n.kdo)}</b></span><em>${n.vrednost}</em></li>`).join('')}</ul>
      ${this.zaslon === 'tv' ? `<p class="al-tvnova">${esc(this.on.tvNapis?.() || '')}</p>` : xp + gumba + kodaHTML(s.map)}</div>`, again);
    for (const c of document.querySelectorAll('#over [data-pokalcek]')) pokalNaPlatno(c, c.dataset.pokalcek);
    this.on.konec?.();
  }
  /** Telefon ob TV-ju: samo svoj izid, lestvica je na TV-ju. */
  mojIzid(t, gumba) {
    const s = this.s, w = s.winner, o = OBRAT[t.obrat], q = lestvica(s).find(x => x.stran === t.stran), moje = nagrade(s).filter(n => n.ekipa === t.id);
    return `<div class="al-card al-podelitev al-mojizid" style="--c:${o.barva}"><small>${s.round}. krog · ${s.turn}. poteza</small><h2>${w < 0 ? 'Izenačeno!' : w === t.stran ? '🏆 Zmaga!' : `${q.mesto}. mesto`}</h2>
      <p><span aria-hidden="true">${o.znak}</span> ${esc(imeEkipe(t))}${isTeamGame(s) ? ` · stran ${STRANI[t.stran].znak}` : ''}</p>
      <dl class="al-moje"><div><dt>Škoda</dt><dd>${t.st.dmg}</dd></div><div><dt>Izločil</dt><dd>${t.st.out}</dd></div><div><dt>V eni potezi</dt><dd>${t.st.naj}</dd></div></dl>
      ${moje.length ? `<ul class="al-nagrade">${moje.map(n => `<li><i aria-hidden="true">${n.ikona}</i><span><b>${n.naslov}</b></span><em>${n.vrednost}</em></li>`).join('')}</ul>` : ''}${gumba}</div>`;
  }
  destroy() { this.dead = true; this.pog?.zapri(); this.mis?.destroy(); $('#play').classList.remove('is-pogovor'); this.uvod.skrij(); clearTimeout(this.misT); this.zapriOznake(); $('#play').classList.remove('is-tv', 'is-krmilnik', 'is-gumbi', 'is-svet', 'is-mis', 'is-veliki'); cancelAnimationFrame(this.raf); clearTimeout(this.endT); $('#replay').classList.add('mg-hidden'); $('#play').classList.remove('is-replay', 'is-bot', 'is-soba', 'is-strelisce'); this.bar?.destroy(); $('#botbar').classList.add('mg-hidden'); this.ac.abort(); this.vnos.destroy(); this.hud.closeOver(); this.hud.closeArmory(); this.zvok.destroy(); this.view.dispose(); }

  /* ---------- zanka ---------- */
  /** Položaji pred korakom, za gladek izris med koraki. */
  zapomni(s) { this.prev.clear(); for (const u of s.units) this.prev.set(u.id, [u.x, u.y]); for (const q of s.shots) this.prev.set('s' + q.id, [q.x, q.y]); for (const i of s.items) this.prev.set('i' + i.id, [i.x, i.y]); if (s.dej?.v) this.prev.set('voz', [s.dej.v.x, s.dej.v.y]); }
  /** Dogodki za prikaz: režiser, zvok, zamrznjen kader. */
  pokazi(s, ev) {
    if (!ev.length) return;
    this.rez.dogodki(s, ev); this.zvok.dogodki(s, ev, (x, y) => { for (const [i, j] of [[0, 5], [4, 0], [-4, 0], [0, -4]]) { const k = this.view.teren?.p.snov(x + i, y + j); if (k) return k; } return 0; });
    if (!this.cam.calm) for (const e of ev) if (e.hits?.length && e.e !== 'zarek') { const n = e.hits.reduce((a, h) => a + h[1], 0); if (n >= 20) this.freeze = Math.min(0.12, 0.05 + n / 1000); }
  }
  /** Po koraku motorja: obvestila, zvok in dogodki za naslednji izris. */
  po(s, ev, tiho) {
    const skrito = !!this.soba && (document.hidden || this.paused);        // v sobi tekma teče tudi brez slike
    for (const e of ev) {
      if (e.e === 'zavrnjeno' && !(this.soba && this.potek.vir.vrsta === 'omrezje')) this.hud.hint('Tu ne gre: ' + e.err, 1600);
      if (e.e === 'poteza') { this.traj.poteza(s, this.vodiBot); this.handover(); }
      if (e.e === 'orozje' && !s.cfg.uvod && this.potek.vir.vrsta === 'clovek') { const t = this.on.pojasnilo?.(e.id); if (t) this.uvod.pokazi('Novo', t, { napis: '✕', ob: () => this.uvod.skrij() }, 12000); }
      if (e.e === 'konec') { if (!this.soba) this.on.izid?.(s); this.vodja(); this.endT = setTimeout(() => this.ponovi(), 1100); }
    }
    this.on.po?.(s, ev);
    if (!this.dead) this.hud.povej(this.bralnik.dogodki(s, ev, { clovek: this.potek.vir.vrsta === 'clovek', napis: this.on.naVrsti?.(s) }));
    if (skrito || this.dead) return;
    if (tiho) this.rez.dogodki(s, ev); else { this.pokazi(s, ev); this.zvok.odstevaj(s); }
    for (const e of ev) if (e.e === 'napis') this.hud.obvesti({ txt: e.txt, teza: 9 });
    if (!s.cfg.vadba && !(this.mis && !this.boti.some(b => b && b.t !== 'mirna'))) { const o = this.kom.dogodki(s, ev); if (o) this.hud.obvesti(o); }
    // prizorišče se predstavi enkrat, ob začetku tekme
    if (!tiho && !this.predstavljeno) { this.predstavljeno = true; if (s.turn === 1 && s.karta.lastna) this.hud.obvesti({ txt: `Karta: ${s.karta.ime}`, teza: 9 }); else if (s.turn === 1 && s.karta.posebnost) this.hud.obvesti({ txt: `${s.karta.ime}: ${s.karta.posebnost}`, teza: 9 }); }
    if (s.stage === 'poteza' && !s.cfg.vadba && !s.misija?.str && !tiho) { const n = Math.ceil((s.dej?.v ? s.dej.t : s.clock) / 60); if (n <= (s.dej?.v ? 3 : 5) && n !== this.tik) { if (this.potek.vir.vrsta === 'clovek') this.zvok.opozori('ura', 0.7, n === 1 ? 1.3 : 1); else this.zvok.play('ura', this.potek.vir.vrsta === 'omrezje' && this.zaslon !== 'tv' ? 0.3 : 0.7, n === 1 ? 1.3 : 1); } this.tik = n; }
    this.ev.push(...ev);
  }
  frame(now) {
    if (this.dead) return;
    this.raf = requestAnimationFrame(t => this.frame(t));
    const dt = this.last ? Math.min(0.1, (now - this.last) / 1000) : 0;
    this.last = now;
    const p = this.pon, playing = !this.waiting && !this.paused && !this.izguba;
    this.igra = playing; glasba.tekma(this.s, { konec: this.koncano && !this.mis, premor: this.paused && !this.pog, tiho: this.s.stage === 'konec' && !(this.koncano && !this.mis && now > (this.napev ||= now + 4500)), meri: this.vnos.charge != null });
    this.zvok.motor(p ? p.s : this.s, playing);
    let vdt = this.paused || this.izguba ? 0 : dt;
    if (this.soba) {                                                            // tekma v sobi ne čaka na sliko
      this.potek.naprej();
      if (this.dead) return;
      if (this.paused) { this.ev = []; return; }
      if (this.freeze > 0) { this.freeze -= dt; if (this.freeze > 0) return; }     // zamrznjen kader je samo prikaz
    }
    if (this.freeze > 0 && playing) { this.freeze -= dt; vdt *= 0.12; }         // kratek zamrznjen kader ob močnem zadetku
    else if (p && playing) {
      vdt = dt * p.hitrost; this.acc += vdt;
      while (this.acc >= STEP && !p.konec) { this.acc -= STEP; this.zapomni(p.s); const e = p.korak(); this.pokazi(p.s, e); this.ev.push(...e); }
      if (p.konec) { this.koncajPon(); this.ev = []; }
    } else if (playing && !this.soba) this.potek.naprej(dt);
    const ev = this.ev; this.ev = []; this.napisBota();
    const s = this.pon ? this.pon.s : this.s;
    if (this.vnaprej && playing && this.potek.vir.vrsta === 'clovek' && s.stage === 'poteza') { const c = ukazVnaprej(s, this.soba.sedez, this.vnaprej); this.vnaprej = null; this.bar.izbrano(null); if (c) this.vnos.cmd(c); }
    if (s.stage !== 'konec') this.rez.gledaj(s, this.cam, vdt);
    this.cam.update(vdt || (this.paused ? 0 : dt));
    this.zvok.x = this.cam.x; this.zvok.sir = this.cam.w / this.cam.z;
    const aim = s.active >= 0 ? (this.pon || ['omrezje', 'posnetek'].includes(this.potek.vir.vrsta) ? { a: s.units[s.active].a, p: s.teams[s.units[s.active].team].p } : { ...this.vnos.now, t: this.bot ? this.bot.mesto(s.teams[s.units[s.active].team].w) : this.vnos.mesto }) : { a: 0, p: 0 };
    if (this.vnos.charge != null) aim.p = this.vnos.charge;
    const slep = this.brezSveta; if (slep !== this.slep) { this.slep = slep; $('#play').classList.toggle('is-svet', !slep); if (!slep) { this.view.pocisti(); this.rez.reset(); this.cam.recenter(); } }
    if (slep) this.ploscad(s, aim, playing); else this.view.draw(s, ev, this.cam, { dt: vdt, mix: this.waiting ? 1 : this.pon ? Math.min(1, this.acc / STEP) : this.potek.mix, prev: this.prev, aim: { show: playing && !this.pon && !this.bot?.preskok && s.stage === 'poteza' && activeUnit(s).m !== 'vrv' && !s.dej, p: aim.p, t: aim.t }, debug: this.debug });
    const jaz = playing && !this.pon && this.potek.vir.vrsta === 'clovek';
    this.hud.update(s, aim, { active: jaz, polni: jaz && this.vnos.dva && this.vnos.charge != null }); this.mis?.osvezi(s, this.cam, !this.pon && !this.pog);
    if (this.soba) { this.bar.sproti(s); if (!slep) this.view.napisi.oznake(this.pon ? [] : this.soba.oznake.map(o => ({ ...o, ...OZNAKE[o.i], kdo: imeEkipe(s.teams[o.sedez]) })), this.cam); if (this.debug) this.izmeri(now); }
    if (this.izbira === 'samo' && !document.hidden && !slep) { const k = samodejna.add(dt); if (k) this.view.kakovost(this.raven = k); }
  }
  /** Ploščad »Samo gumbi«: kazalec kaže smer, dolžina moč. */
  ploscad(s, aim, playing) {
    const u = activeUnit(s), moja = playing && this.potek.vir.vrsta === 'clovek' && s.stage === 'poteza', e = $('#ploscad'); e.classList.toggle('is-on', moja); if (!moja || !u) return;
    e.style.setProperty('--kot', `${(-aim.a * 360 / 1024).toFixed(1)}deg`); e.style.setProperty('--moc', (aim.p / 100).toFixed(2));
  }
  /** ?debug=1: zamik slike za vodjo poteze (medpomnilnik + pol poti po omrežju). */
  izmeri(now) {
    if (now < (this.meriOb || 0)) return; this.meriOb = now + 3000; this.soba.meri();
    const z = this.soba.zamik, e = $('#debug'); e.classList.remove('mg-hidden'); e.textContent = z.medpomnilnik == null ? 'Zamik: še ni meritve' : `Zamik za vodjo ~${z.medpomnilnik + (z.pot || 0)} ms (predvajanje ${z.medpomnilnik}, omrežje ${z.pot ?? '?'}) · zastojev ${z.zastojev}`;
  }
}
