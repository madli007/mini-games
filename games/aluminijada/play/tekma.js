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
import { kodaHTML, kopiraj, nakljucna } from './karta.js';
import { Ponovitev } from './ponovitev.js';
import { Vnos } from './vnos.js';
import { Komentator } from './komentarji.js';
import { imeEkipe, lestvica, nagrade } from './podelitev.js';
import { clovek } from './viri.js';
import { Krajevna, STEP } from './potek.js';

const $ = s => document.querySelector(s);
let samodejna = null;      // merjenje se nadaljuje tudi v naslednji tekmi te seje

export class Tekma {
  /** cfg: podatki za createGame in { map: id, vadba? } (play/nastavitve.js); on: { exit(), again(novo: drugo ozemlje), nastavi(ključ, vrednost) }; o: { debug, zvok, kakovost: 'samo' | id, soba }
      soba = seja (net/protokol.js) za igro, kjer je vsak na svoji napravi; on.again() je takrat undefined pri tistih, ki niso host */
  constructor(cfg, on, { debug = false, zvok = true, kakovost = 'samo', soba = null } = {}) {
    this.cfg = cfg; this.on = on; this.debug = debug; this.soba = soba; this.ev = []; this.prev = new Map(); this.waiting = false;
    this.clovek = clovek(() => this.vnos.sample());
    const na = { clovek: this.clovek, stoj: () => this.waiting, pred: s => this.zapomni(s), po: (s, ev, tiho) => this.po(s, ev, tiho), zamenjan: () => this.zamenjan(), vodja: () => this.vodja(), vzklik: (i, e) => this.bar?.vzklik(i, e) };
    this.potek = soba || new Krajevna(cfg, na); this.kom = new Komentator(cfg.seed);
    this.boti = soba ? soba.boti : this.potek.boti; this.ljudi = soba ? soba.ljudi : this.boti.filter(b => !b).length;
    this.cam = new Camera(); this.hud = new Hud(); this.rez = new Reziser(); this.zvok = new Zvok(zvok); samodejna ||= new Samodejna(); this.meri = samodejna;
    // novo platno na tekmo: kontekst WebGL prejšnje se sprosti
    const star = $('#cv'), cv = star.cloneNode(false); star.replaceWith(cv);
    this.view = new View(cv, { napisi: $('#tags'), naKorak: (u, snov) => { if (this.igra) this.zvok.korak(u.x, snov); }, naIzgubo: v => { this.izguba = v; this.last = 0; this.vnos.clear(); this.hud.hint(v ? 'Obnavljam sliko …' : 'Slika je nazaj', v ? 60000 : 1200); } });
    this.kakovost(kakovost);
    this.vnos = new Vnos(cv, { state: () => this.s, cam: this.cam, active: () => !this.waiting && this.potek.vir.vrsta === 'clovek' && !this.paused && !this.dead && !this.pon && !this.izguba, onArmory: () => this.armory(), onHint: t => this.hud.hint(t), onStart: () => { if (this.pon) this.koncajPon(); else if (this.waiting) this.begin(); else if (this.smeHitro && !this.paused) this.pospesi(); }, korakMeri: soba ? 3 : 1 });
    this.ac = new AbortController();
    const o = { signal: this.ac.signal }, click = (id, f) => $(id).addEventListener('click', f, o);
    this.wire();
    click('#btnWeapon', () => this.armory()); click('#btnFire', () => { if (this.vnos.src !== 'miska') this.vnos.src = 'dotik'; this.vnos.fire(); });
    click('#btnFuse', () => this.vnos.fuse()); click('#btnView', () => { this.cam.recenter(); this.cam.zoom = 1; }); click('#btnPause', () => this.pause());
    click('#btnSound', () => this.nastaviZvok(!this.zvok.on)); click('#replay', () => this.koncajPon()); click('#btnHitro', () => this.pospesi()); click('#btnPreskoci', () => { if (this.smeHitro) this.bot.preskok = true; }); click('#btnUmik', () => this.vnos.koncajUmik()); this.pospesi(1); this.hud.boti = this.boti.map(b => !!b); this.zvokOn = zvok; this.nastaviZvok(zvok, true);
    $('#play').addEventListener('click', e => { if (e.target.closest('button') && !e.target.closest('#btnFire, #btnWeapon')) this.zvok.play('klik', 0.4); }, o);
    const touch = () => { if ($('#play').classList.contains('is-touch')) return; $('#play').classList.add('is-touch'); this.resize(); };
    if (matchMedia('(pointer: coarse)').matches) touch();
    $('#play').addEventListener('pointerdown', e => { if (e.pointerType === 'touch') touch(); }, { ...o, capture: true });
    addEventListener('resize', () => this.resize(), o);
    addEventListener('keydown', e => { if (e.code === 'Escape' && !document.querySelector('.mg-modal')) { if (!$('#armory').classList.contains('mg-hidden')) this.hud.closeArmory(); else if (this.paused) this.resume(); else if (this.waiting || !this.vnos.locked) this.pause(); } }, { ...o, capture: true });
    document.addEventListener('visibilitychange', () => { if (document.hidden) { this.vnos.clear(); } this.last = 0; }, o);
    this.resize();
    this.igra = false; this.freeze = 0; this.acc = 0; this.last = 0;
    if (soba) { this.bar = new SobaBar(soba); $('#play').classList.add('is-soba'); }
    const u = activeUnit(this.s); this.cam.x = u.x; this.cam.y = u.y - 40;
    this.handover();
    if (soba) soba.prikazi(na);
    this.raf = requestAnimationFrame(t => this.frame(t));
  }
  get s() { return this.potek.s; }
  /** Vir vnosa, če je na potezi bot te naprave. */
  get bot() { const v = this.potek.vir; return v.vrsta === 'bot' ? v : null; }
  /** Bota pospešiš na eni napravi, v sobi samo, če si edini človek. */
  get smeHitro() { return !!this.bot && (!this.soba || this.ljudi === 1); }
  /** Gumbi za hojo in namerjanje so skupni vsem tekmam: element se zamenja s kopijo brez starih poslušalcev. */
  wire() {
    const fresh = id => { const a = $(id), b = a.cloneNode(true); a.replaceWith(b); return b; };
    for (const [id, bit] of [['#kLeft', LEVO], ['#kRight', DESNO], ['#kJump', SKOK], ['#kUp', GOR], ['#kDown', DOL]]) this.vnos.button(fresh(id), bit);
    this.vnos.powerButton(fresh('#kPlus'), 1); this.vnos.powerButton(fresh('#kMinus'), -1);
  }
  resize() {
    const c = $('#cv'), r = c.getBoundingClientRect();
    if (!r.width) return;
    this.cam.resize(r.width, r.height); this.cam.inset = $('#play').classList.contains('is-touch') ? (r.height > r.width ? 150 : 50) : 0;     // gumbi ne smejo prekriti kovinarja ob vodi
    this.view.resize(r.width, r.height);
  }
  /** 'samo' izbere po napravi in se ob počasnem izrisu zniža. */
  kakovost(k) { this.izbira = k; this.raven = KAKOVOST[k] ? k : samodejna.raven; this.view.kakovost(this.raven); samodejna.m.reset(); }
  nastaviZvok(on, tiho) { this.zvokOn = on; this.zvok.set(on); const b = $('#btnSound'); b.textContent = on ? '🔊' : '🔇'; b.setAttribute('aria-label', on ? 'Izklopi zvok' : 'Vklopi zvok'); b.setAttribute('aria-pressed', on); if (!tiho) this.on.nastavi?.('zvok', on); }
  armory() { if (!this.waiting && !this.paused && this.s.stage === 'poteza') this.hud.armory(this.s, id => this.vnos.cmd({ k: 'orozje', id })); }

  /* ---------- predaja, premor, konec ---------- */
  handover() {
    this.waiting = true; this.vnos.reset(); this.hud.closeArmory(); this.cam.recenter(); this.cam.zoom = 1; this.rez.reset();
    this.vodja();
    if (this.soba || this.bot || (this.s.cfg.vadba && this.s.turn > 1)) this.waiting = false;
    // en sam človek: naprave ni treba predajati
    else if (this.ljudi === 1 && !this.s.cfg.vadba) { this.waiting = false; this.hud.closeOver(); this.hud.hint(`Na vrsti si: ${activeUnit(this.s).name}`, 2600); }
    else this.card();
  }

  /* ---------- boti ---------- */
  /** Kdo vodi potezo: vrstica bota ali sobe in gumbi (tudi po prevzemu sredi poteze). */
  vodja() {
    const u = activeUnit(this.s), b = this.bot, sme = this.smeHitro;
    $('#botbar').classList.toggle('mg-hidden', !sme); $('#play').classList.toggle('is-bot', this.soba ? this.potek.vir.vrsta !== 'clovek' : !!b);
    this.imeBota = b && u ? `${OBRAT[this.s.teams[u.team].obrat].ime} · ${b.tezavnost}` : ''; this.napisBota();
    if (!this.soba) return;
    this.hud.boti = this.soba.boti.map(q => !!q);
    const kljuc = this.potek.vir.vrsta === 'clovek' && this.s.stage !== 'konec' ? `${this.s.turn}` : '';
    if (this.mojaPrej && !kljuc && this.mojaPrej === String(this.s.turn)) { this.vnos.reset(); this.hud.closeArmory(); this.hud.hint('Povezava je zastala, tvojo potezo nadaljuje bot', 3200); }
    else if (kljuc && kljuc !== this.mojaPrej) { this.vnos.reset(); this.hud.hint(`Na vrsti si: ${u.name}`, 2600); this.zvok.play('prijava', 1); try { if (navigator.userActivation?.hasBeenActive ?? true) navigator.vibrate?.([90, 60, 90]); } catch { /* brez vibriranja */ } }
    this.mojaPrej = kljuc; this.bar.osvezi(this.s);
  }
  napisBota() { const t = this.imeBota + (this.bot?.misliSe ? ' razmišlja' : ''), e = $('#botIme'); if (e.textContent !== t) e.textContent = t; }
  pospesi(n = this.potek.hitro === 2 ? 1 : 2) { this.potek.hitro = n; $('#btnHitro').setAttribute('aria-pressed', n === 2); }
  card() {
    const s = this.s, u = activeUnit(s), t = s.teams[u.team], o = OBRAT[t.obrat];
    if (s.cfg.vadba) { this.hud.over(`<div class="al-card" style="--c:${o.barva}"><small>Vadba</small><h2>Sam na karti</h2><p>Vsa orožja, brez ure in brez dviga vode.</p><button type="button" class="mg-btn mg-btn--primary mg-btn--big" data-do="start">Začni</button></div>`, { start: () => this.begin() }, { light: true }); return; }
    this.hud.over(`<div class="al-card" style="--c:${o.barva}"><small>Na vrsti</small><h2>${isTeamGame(s) ? znakStrani(t.stran) + ' ' : ''}<span aria-hidden="true">${o.znak}</span> ${esc(imeEkipe(t))}</h2><p>${t.ime ? esc(o.ime) + ' · ' : ''}${esc(u.name)} · ${u.hp} točk · ${s.round}. krog</p><button type="button" class="mg-btn mg-btn--primary mg-btn--big" data-do="start">Začni potezo</button></div>`, { start: () => this.begin() }, { light: true });
  }
  begin() { if (!this.waiting || this.paused) return; this.waiting = false; this.hud.closeOver(); this.vnos.reset(); this.last = 0; document.activeElement?.blur?.(); }
  pause() {
    if (this.paused || this.pon || this.s.stage === 'konec') return;
    this.paused = true; this.vnos.clear(); this.hud.closeArmory(); if (this.soba) this.zvok.set(false);
    this.hud.over(`<div class="al-card"><h2>Premor</h2>${this.soba ? '<p>Tekma teče naprej, ustavljena je samo slika na tej napravi.</p>' : ''}<div class="mg-stack"><button type="button" class="mg-btn mg-btn--primary" data-do="go">Nadaljuj</button>${this.s.stage === 'poteza' && this.potek.vir.vrsta === 'clovek' ? '<button type="button" class="mg-btn" data-do="skip">Končaj potezo</button>' : ''}${this.soba ? `<div><span class="mg-label">Zvok</span><div class="mg-tabs al-zv"><button type="button" class="mg-tab" aria-selected="${this.zvokOn}" data-do="zvokDa">Vklopljen</button><button type="button" class="mg-tab" aria-selected="${!this.zvokOn}" data-do="zvokNe">Izklopljen</button></div></div>` : ''}<div><span class="mg-label">Kakovost slike</span><div class="mg-tabs al-kak">${['samo', ...VRSTNI].map(k => `<button type="button" class="mg-tab" aria-selected="${this.izbira === k}" data-do="${k}">${k === 'samo' ? 'Samodejno' : KAKOVOST[k].ime}</button>`).join('')}</div></div><button type="button" class="mg-btn mg-btn--ghost" data-do="exit">${this.soba ? 'Zapusti tekmo' : 'Končaj tekmo'}</button></div>${kodaHTML(this.s.map)}</div>`, {
      koda: () => kopiraj(this.s.map),
      ...Object.fromEntries(['samo', ...VRSTNI].map(k => [k, () => { this.kakovost(k); this.on.nastavi?.('kakovost', k); for (const b of document.querySelectorAll('.al-kak button')) b.setAttribute('aria-selected', b.dataset.do === k); }])),
      ...Object.fromEntries([['zvokDa', true], ['zvokNe', false]].map(([k, v]) => [k, () => { this.nastaviZvok(v); this.zvok.set(false); for (const b of document.querySelectorAll('.al-zv button')) b.setAttribute('aria-selected', (b.dataset.do === 'zvokDa') === v); }])),
      go: () => this.resume(), skip: () => { this.resume(); this.vnos.cmd({ k: 'konec' }); }, exit: () => this.on.exit() });
  }
  resume() {
    this.paused = false; this.hud.closeOver(); this.last = 0; if (this.waiting) this.card();
    if (!this.soba) return;
    this.zvok.set(this.zvokOn); this.ev = []; this.prev.clear(); this.view.pocisti(); this.rez.reset(); this.cam.recenter();
    if (this.s.stage === 'konec' && !this.dead) this.finish();
  }
  /** Seja v sobi je stanje zamenjala (posnetek, prevzem, zaostanek): prikaz začne znova brez starih učinkov. */
  zamenjan() {
    this.prev.clear(); this.ev = []; this.freeze = 0; this.view.pocisti(); this.rez.reset(); this.cam.recenter();
    if (this.pon) { this.pon = null; $('#replay').classList.add('mg-hidden'); $('#play').classList.remove('is-replay'); }
    clearTimeout(this.endT); if (!this.paused) this.hud.closeOver();
    if (this.s.stage === 'konec') this.endT = setTimeout(() => this.finish(), 300);
    this.vodja();
  }
  /** Po zadnjem zadetku: počasna ponovitev iz zapisa, nato razglasitev. Pri omejenem gibanju je ni. */
  ponovi() {
    if (this.dead || this.paused) return;
    const p = this.cam.calm || this.s.cfg.vadba ? null : new Ponovitev(this.potek.posnetek, this.potek.zapis);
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
    if (this.dead) return;
    $('#botbar').classList.add('mg-hidden');
    const s = this.s, w = s.winner, isto = nakljucna(s.map), again = { again: () => this.on.again(true), isto: () => this.on.again(false), koda: () => kopiraj(s.map), exit: () => this.on.exit(), lobi: () => this.on.lobi() };
    const gumba = this.soba ? `<div class="mg-row" style="justify-content:center"><button type="button" class="mg-btn mg-btn--primary" data-do="again" data-host>Še ena tekma</button>${isto ? '<button type="button" class="mg-btn mg-hidden" data-do="isto" data-samohost>Isto ozemlje</button>' : ''}<button type="button" class="mg-btn" data-do="lobi">V lobby</button><button type="button" class="mg-btn mg-btn--ghost" data-do="exit">Zapusti</button></div>` : `<div class="mg-row" style="justify-content:center">${isto ? '<button type="button" class="mg-btn mg-btn--primary" data-do="again">Novo ozemlje</button><button type="button" class="mg-btn" data-do="isto">Isto ozemlje</button>' : '<button type="button" class="mg-btn mg-btn--primary" data-do="again">Še enkrat</button>'}<button type="button" class="mg-btn mg-btn--ghost" data-do="exit">Meni</button></div>`;
    const jaz = this.soba ? s.teams[this.soba.sedez] : this.ljudi === 1 && this.boti.length > 1 ? s.teams[this.boti.indexOf(null)] : null, poraz = jaz && w !== jaz.stran;
    this.zvok.play(w >= 0 && !poraz ? 'zmaga' : 'izenaceno', 0.8);
    if (s.cfg.vadba) { this.hud.over(`<div class="al-card"><h2>Konec vadbe</h2><p>Kovinar je odšel na malico.</p>${gumba}</div>`, again); return; }
    const zmag = s.units.find(u => s.teams[u.team].stran === w && u.m !== 'ven'); if (zmag) { this.cam.follow(zmag.x, zmag.y - 60, 3); this.cam.recenter(); }
    const ekipna = isTeamGame(s), list = lestvica(s), prva = list[0], o = w >= 0 ? OBRAT[prva.ekipe[0].obrat] : null, ime = t => `<span style="color:${OBRAT[t.obrat].barva}" aria-hidden="true">${OBRAT[t.obrat].znak}</span> ${esc(imeEkipe(t))}`;
    const naslov = w < 0 ? 'Izenačeno!' : ekipna ? `${znakStrani(w)} Stran ${STRANI[w].znak} zmaga!` : `<span aria-hidden="true">${o.znak}</span> ${esc(imeEkipe(prva.ekipe[0]))} zmaga!`;
    this.hud.over(`<div class="al-card al-podelitev" style="--c:${ekipna && w >= 0 ? STRANI[w].barva : o?.barva || '#fff'}"><small>${jaz && w >= 0 ? (poraz ? 'Tokrat ni šlo · ' : 'Zmagal si · ') : ''}${s.round}. krog · ${s.turn}. poteza</small><h2>${naslov}</h2>
      <table class="al-stat"><tr><th></th><th>Ekipa</th><th>Škoda</th><th>Izločil</th><th>Ostali</th></tr>${list.map(q => q.ekipe.map((t, i) => `<tr class="${q.stran === w ? 'is-win' : ''}"><td>${i ? '' : (q.mesto === 1 && w >= 0 ? '🏆' : q.mesto + '.') + (ekipna ? ' ' + znakStrani(q.stran) : '')}</td><td>${ime(t)}</td><td>${t.st.dmg}</td><td>${t.st.out}</td><td>${s.units.filter(u => u.team === t.id && u.m !== 'ven').length}</td></tr>`).join('')).join('')}</table>
      <ul class="al-nagrade">${nagrade(s).map(n => `<li><i aria-hidden="true">${n.ikona}</i><span><small>${n.naslov}</small><b>${esc(n.kdo)}</b></span><em>${n.vrednost}</em></li>`).join('')}</ul>
      ${gumba}${kodaHTML(s.map)}</div>`, again);
    this.on.konec?.();
  }
  destroy() { this.dead = true; cancelAnimationFrame(this.raf); clearTimeout(this.endT); $('#replay').classList.add('mg-hidden'); $('#play').classList.remove('is-replay', 'is-bot', 'is-soba'); this.bar?.destroy(); $('#botbar').classList.add('mg-hidden'); this.ac.abort(); this.vnos.destroy(); this.hud.closeOver(); this.hud.closeArmory(); this.zvok.destroy(); this.view.dispose(); }

  /* ---------- zanka ---------- */
  /** Položaji pred korakom, za gladek izris med koraki. */
  zapomni(s) { this.prev.clear(); for (const u of s.units) this.prev.set(u.id, [u.x, u.y]); for (const q of s.shots) this.prev.set('s' + q.id, [q.x, q.y]); for (const i of s.items) this.prev.set('i' + i.id, [i.x, i.y]); }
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
      if (e.e === 'poteza') this.handover();
      if (e.e === 'konec') { this.vodja(); this.endT = setTimeout(() => this.ponovi(), 1100); }
    }
    if (skrito) return;
    if (tiho) this.rez.dogodki(s, ev); else { this.pokazi(s, ev); this.zvok.odstevaj(s); }
    if (!s.cfg.vadba) { const o = this.kom.dogodki(s, ev); if (o) this.hud.obvesti(o); }
    if (s.stage === 'poteza' && !s.cfg.vadba && !tiho) { const n = Math.ceil(s.clock / 60); if (n <= 5 && n !== this.tik) this.zvok.play('ura', this.potek.vir.vrsta === 'omrezje' ? 0.3 : 0.7, n === 1 ? 1.3 : 1); this.tik = n; }
    this.ev.push(...ev);
  }
  frame(now) {
    if (this.dead) return;
    this.raf = requestAnimationFrame(t => this.frame(t));
    const dt = this.last ? Math.min(0.1, (now - this.last) / 1000) : 0;
    this.last = now;
    const p = this.pon, playing = !this.waiting && !this.paused && !this.izguba;
    this.igra = playing;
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
    if (s.stage !== 'konec') this.rez.gledaj(s, this.cam, vdt);
    this.cam.update(vdt || (this.paused ? 0 : dt));
    this.zvok.x = this.cam.x; this.zvok.sir = this.cam.w / this.cam.z;
    const aim = s.active >= 0 ? (this.pon || this.potek.vir.vrsta === 'omrezje' ? { a: s.units[s.active].a, p: s.teams[s.units[s.active].team].p } : { ...this.vnos.now, t: this.bot ? this.bot.mesto : this.vnos.mesto }) : { a: 0, p: 0 };
    if (this.vnos.charge != null) aim.p = this.vnos.charge;
    this.view.draw(s, ev, this.cam, { dt: vdt, mix: this.waiting ? 1 : this.pon ? Math.min(1, this.acc / STEP) : this.potek.mix, prev: this.prev, aim: { show: playing && !this.pon && !this.bot?.preskok && s.stage === 'poteza' && activeUnit(s).m !== 'vrv', p: aim.p, t: aim.t }, debug: this.debug });
    const jaz = playing && !this.pon && this.potek.vir.vrsta === 'clovek';
    this.hud.update(s, aim, { active: jaz }); $('#btnUmik').classList.toggle('mg-hidden', !(jaz && s.stage === 'umik' && !this.waiting));
    this.bar?.sproti(s);
    if (this.izbira === 'samo' && !document.hidden) { const k = samodejna.add(dt); if (k) this.view.kakovost(this.raven = k); }
  }
}
