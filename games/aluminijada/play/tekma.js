/* ALUMINIJADA — tekma.js: tekma ali vadba na eni napravi, tudi z boti — zanka s fiksnim korakom, predaja naprave, premor, zapis potez, obvestila, ponovitev zadnjega zadetka in podelitev. */
import { OBRAT, STRANI } from '../data/obrati.js';
import { botOf } from '../data/boti.js';
import { MAPS } from '../data/maps/index.js';
import { clone, createGame } from '../engine/state.js';
import { step } from '../engine/step.js';
import { mislec } from '../engine/bots.js';
import { activeUnit, isTeamGame } from '../engine/turn.js';
import { LEVO, DESNO, SKOK, GOR, DOL } from '../engine/unit.js';
import { Camera } from '../view/camera.js';
import { View } from '../view/view.js';
import { Hud, esc, znakStrani } from '../view/hud.js';
import { Reziser } from '../view/reziser.js';
import { Zvok } from '../view/zvok.js';
import { KAKOVOST, Samodejna, VRSTNI } from '../view/kakovost.js';
import { Ponovitev } from './ponovitev.js';
import { Vnos } from './vnos.js';
import { Komentator } from './komentarji.js';
import { imeEkipe, lestvica, nagrade } from './podelitev.js';
import { createZapis, vnosi, zapisi } from '../engine/zapis.js';

/** Največ ms računanja bota na sličico; med preskokom več. */
const KOS_MS = 5, PRESKOK_MS = 11;
const STEP = 1 / 60, $ = s => document.querySelector(s);
const now2 = () => performance.now();
let samodejna = null;      // merjenje se nadaljuje tudi v naslednji tekmi te seje

export class Tekma {
  /** cfg: podatki za createGame in { map: id, vadba? } (play/nastavitve.js); on: { exit(), again(), nastavi(ključ, vrednost) }; o: { debug, zvok, kakovost: 'samo' | id } */
  constructor(cfg, on, { debug = false, zvok = true, kakovost = 'samo' } = {}) {
    this.cfg = cfg; this.on = on; this.debug = debug;
    this.s = createGame(MAPS[cfg.map], cfg); this.kom = new Komentator(cfg.seed);
    this.boti = cfg.teams.map(t => t.bot || null); this.ljudi = this.boti.filter(b => !b).length; this.spomin = this.boti.map(() => ({})); this.bot = null; this.hitro = 1;
    this.cam = new Camera(); this.hud = new Hud(); this.rez = new Reziser(); this.zvok = new Zvok(zvok); samodejna ||= new Samodejna(); this.meri = samodejna;
    // novo platno na tekmo: kontekst WebGL prejšnje se sprosti
    const star = $('#cv'), cv = star.cloneNode(false); star.replaceWith(cv);
    this.view = new View(cv, { napisi: $('#tags'), naKorak: (u, snov) => { if (this.igra) this.zvok.korak(u.x, snov); }, naIzgubo: v => { this.izguba = v; this.last = 0; this.vnos.clear(); this.hud.hint(v ? 'Obnavljam sliko …' : 'Slika je nazaj', v ? 60000 : 1200); } });
    this.kakovost(kakovost);
    this.vnos = new Vnos(cv, { state: () => this.s, cam: this.cam, active: () => !this.waiting && !this.bot && !this.paused && !this.dead && !this.pon && !this.izguba, onArmory: () => this.armory(), onHint: t => this.hud.hint(t), onStart: () => { if (this.pon) this.koncajPon(); else if (this.waiting) this.begin(); else if (this.bot && !this.paused) this.pospesi(); } });
    this.ac = new AbortController();
    const o = { signal: this.ac.signal }, click = (id, f) => $(id).addEventListener('click', f, o);
    this.wire();
    click('#btnWeapon', () => this.armory()); click('#btnFire', () => { if (this.vnos.src !== 'miska') this.vnos.src = 'dotik'; this.vnos.fire(); });
    click('#btnFuse', () => this.vnos.fuse()); click('#btnView', () => { this.cam.recenter(); this.cam.zoom = 1; }); click('#btnPause', () => this.pause());
    click('#btnSound', () => this.nastaviZvok(!this.zvok.on)); click('#replay', () => this.koncajPon()); click('#btnHitro', () => this.pospesi()); click('#btnPreskoci', () => { if (this.bot) this.bot.preskok = true; }); this.pospesi(1); this.hud.boti = this.boti.map(b => !!b); this.nastaviZvok(zvok, true);
    $('#play').addEventListener('click', e => { if (e.target.closest('button') && !e.target.closest('#btnFire, #btnWeapon')) this.zvok.play('klik', 0.4); }, o);
    const touch = () => { if ($('#play').classList.contains('is-touch')) return; $('#play').classList.add('is-touch'); this.resize(); };
    if (matchMedia('(pointer: coarse)').matches) touch();
    $('#play').addEventListener('pointerdown', e => { if (e.pointerType === 'touch') touch(); }, { ...o, capture: true });
    addEventListener('resize', () => this.resize(), o);
    addEventListener('keydown', e => { if (e.code === 'Escape' && !document.querySelector('.mg-modal')) { if (!$('#armory').classList.contains('mg-hidden')) this.hud.closeArmory(); else if (this.paused) this.resume(); else if (this.waiting || !this.vnos.locked) this.pause(); } }, { ...o, capture: true });
    document.addEventListener('visibilitychange', () => { if (document.hidden) { this.vnos.clear(); } this.last = 0; }, o);
    this.resize();
    this.igra = false; this.freeze = 0; this.acc = 0; this.last = 0; this.prev = new Map(); this.zapisi = [];
    const u = activeUnit(this.s); this.cam.x = u.x; this.cam.y = u.y - 40;
    this.handover();
    this.raf = requestAnimationFrame(t => this.frame(t));
  }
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
  nastaviZvok(on, tiho) { this.zvok.set(on); const b = $('#btnSound'); b.textContent = on ? '🔊' : '🔇'; b.setAttribute('aria-label', on ? 'Izklopi zvok' : 'Vklopi zvok'); b.setAttribute('aria-pressed', on); if (!tiho) this.on.nastavi?.('zvok', on); }
  armory() { if (!this.waiting && !this.paused && this.s.stage === 'poteza') this.hud.armory(this.s, id => this.vnos.cmd({ k: 'orozje', id })); }

  /* ---------- predaja, premor, konec ---------- */
  handover() {
    this.waiting = true; this.vnos.reset(); this.hud.closeArmory(); this.cam.recenter(); this.cam.zoom = 1; this.rez.reset();
    this.zapis = createZapis(); this.zapisi.push(this.zapis); this.posnetek = clone(this.s);
    this.zacniBota();
    if (this.bot || (this.s.cfg.vadba && this.s.turn > 1)) this.waiting = false;
    // en sam človek: naprave ni treba predajati
    else if (this.ljudi === 1 && !this.s.cfg.vadba) { this.waiting = false; this.hud.closeOver(); this.hud.hint(`Na vrsti si: ${activeUnit(this.s).name}`, 2600); }
    else this.card();
  }

  /* ---------- boti ---------- */
  /** Če je na potezi bot, začne razmišljati. */
  zacniBota() {
    const u = activeUnit(this.s), b = u && this.s.stage !== 'konec' ? this.boti[u.team] : null;
    this.bot = b ? { g: mislec(this.s, b, this.spomin[u.team]), v: null, k: 0, preskok: false, mesto: null } : null;
    $('#botbar').classList.toggle('mg-hidden', !b); $('#play').classList.toggle('is-bot', !!b);
    if (b) { const t = this.s.teams[u.team], q = botOf(b).t; $('#botIme').textContent = `${OBRAT[t.obrat].ime} · ${q.ime} razmišlja`; }
  }
  pospesi(n = this.hitro === 2 ? 1 : 2) { this.hitro = n; $('#btnHitro').setAttribute('aria-pressed', n === 2); }
  /** Nadaljuje razmišljanje, največ toliko ms. */
  misli(ms) {
    const b = this.bot; if (!b || b.v) return;
    const t0 = performance.now();
    do { const r = b.g.next(); if (r.done) { const { zapis } = r.value, c = zapis.c.find(q => q[1].k === 'tarca')?.[1]; b.v = vnosi(zapis); if (c) b.mesto = { ...c, w: r.value.opis.w }; const e = $('#botIme'); e.textContent = e.textContent.replace(' razmišlja', ''); return; } } while (performance.now() - t0 < ms);
  }
  /** Vnos bota za en korak: zapis poteze, do takrat pa vidno razmišljanje (cev niha). */
  vnosBota() {
    const b = this.bot, s = this.s;
    if (s.stage === 'priprava') return null;
    if (b.v) return b.v.next().value || null;
    if (s.stage !== 'poteza' || b.k++ % 3) return null;
    const u = activeUnit(s), n = b.k / 3, d = [1, 1, 2, 2, 1, 1, 0, -1, -1, -2, -2, -1, -1, 0][Math.floor(n) % 14] * 3, a = (u.a + d) & 1023;
    return { m: 0, c: { k: 'meri', a: Math.abs(a - 256) < 12 || Math.abs(a - 768) < 12 ? u.a : a } };
  }
  card() {
    const s = this.s, u = activeUnit(s), t = s.teams[u.team], o = OBRAT[t.obrat];
    if (s.cfg.vadba) { this.hud.over(`<div class="al-card" style="--c:${o.barva}"><small>Vadba</small><h2>Sam na karti</h2><p>Vsa orožja, brez ure in brez dviga vode.</p><button type="button" class="mg-btn mg-btn--primary mg-btn--big" data-do="start">Začni</button></div>`, { start: () => this.begin() }, { light: true }); return; }
    this.hud.over(`<div class="al-card" style="--c:${o.barva}"><small>Na vrsti</small><h2>${isTeamGame(s) ? znakStrani(t.stran) + ' ' : ''}<span aria-hidden="true">${o.znak}</span> ${esc(imeEkipe(t))}</h2><p>${t.ime ? esc(o.ime) + ' · ' : ''}${esc(u.name)} · ${u.hp} točk · ${s.round}. krog</p><button type="button" class="mg-btn mg-btn--primary mg-btn--big" data-do="start">Začni potezo</button></div>`, { start: () => this.begin() }, { light: true });
  }
  begin() { if (!this.waiting || this.paused) return; this.waiting = false; this.hud.closeOver(); this.vnos.reset(); this.last = 0; document.activeElement?.blur?.(); }
  pause() {
    if (this.paused || this.pon || this.s.stage === 'konec') return;
    this.paused = true; this.vnos.clear(); this.hud.closeArmory();
    this.hud.over(`<div class="al-card"><h2>Premor</h2><div class="mg-stack"><button type="button" class="mg-btn mg-btn--primary" data-do="go">Nadaljuj</button>${this.s.stage === 'poteza' && !this.bot ? '<button type="button" class="mg-btn" data-do="skip">Končaj potezo</button>' : ''}<div><span class="mg-label">Kakovost slike</span><div class="mg-tabs al-kak">${['samo', ...VRSTNI].map(k => `<button type="button" class="mg-tab" aria-selected="${this.izbira === k}" data-do="${k}">${k === 'samo' ? 'Samodejno' : KAKOVOST[k].ime}</button>`).join('')}</div></div><button type="button" class="mg-btn mg-btn--ghost" data-do="exit">Končaj tekmo</button></div></div>`, {
      ...Object.fromEntries(['samo', ...VRSTNI].map(k => [k, () => { this.kakovost(k); this.on.nastavi?.('kakovost', k); for (const b of document.querySelectorAll('.al-kak button')) b.setAttribute('aria-selected', b.dataset.do === k); }])),
       go: () => this.resume(), skip: () => { this.resume(); this.vnos.cmd({ k: 'konec' }); }, exit: () => this.on.exit() });
  }
  resume() { this.paused = false; this.hud.closeOver(); this.last = 0; if (this.waiting) this.card(); }
  /** Po zadnjem zadetku: počasna ponovitev iz zapisa, nato razglasitev. Pri omejenem gibanju je ni. */
  ponovi() {
    if (this.dead) return;
    const p = this.cam.calm || this.s.cfg.vadba ? null : new Ponovitev(this.posnetek, this.zapis);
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
    const s = this.s, w = s.winner, again = { again: () => this.on.again(), exit: () => this.on.exit() }, gumba = '<div class="mg-row" style="justify-content:center"><button type="button" class="mg-btn mg-btn--primary" data-do="again">Še enkrat</button><button type="button" class="mg-btn mg-btn--ghost" data-do="exit">Meni</button></div>';
    const jaz = this.ljudi === 1 && this.boti.length > 1 ? s.teams[this.boti.indexOf(null)] : null, poraz = jaz && w !== jaz.stran;
    this.zvok.play(w >= 0 && !poraz ? 'zmaga' : 'izenaceno', 0.8);
    if (s.cfg.vadba) { this.hud.over(`<div class="al-card"><h2>Konec vadbe</h2><p>Kovinar je odšel na malico.</p>${gumba}</div>`, again); return; }
    const zmag = s.units.find(u => s.teams[u.team].stran === w && u.m !== 'ven'); if (zmag) { this.cam.follow(zmag.x, zmag.y - 60, 3); this.cam.recenter(); }
    const ekipna = isTeamGame(s), list = lestvica(s), prva = list[0], o = w >= 0 ? OBRAT[prva.ekipe[0].obrat] : null, ime = t => `<span style="color:${OBRAT[t.obrat].barva}" aria-hidden="true">${OBRAT[t.obrat].znak}</span> ${esc(imeEkipe(t))}`;
    const naslov = w < 0 ? 'Izenačeno!' : ekipna ? `${znakStrani(w)} Stran ${STRANI[w].znak} zmaga!` : `<span aria-hidden="true">${o.znak}</span> ${esc(imeEkipe(prva.ekipe[0]))} zmaga!`;
    this.hud.over(`<div class="al-card al-podelitev" style="--c:${ekipna && w >= 0 ? STRANI[w].barva : o?.barva || '#fff'}"><small>${jaz && w >= 0 ? (poraz ? 'Tokrat ni šlo · ' : 'Zmagal si · ') : ''}${s.round}. krog · ${s.turn}. poteza</small><h2>${naslov}</h2>
      <table class="al-stat"><tr><th></th><th>Ekipa</th><th>Škoda</th><th>Izločil</th><th>Ostali</th></tr>${list.map(q => q.ekipe.map((t, i) => `<tr class="${q.stran === w ? 'is-win' : ''}"><td>${i ? '' : (q.mesto === 1 && w >= 0 ? '🏆' : q.mesto + '.') + (ekipna ? ' ' + znakStrani(q.stran) : '')}</td><td>${ime(t)}</td><td>${t.st.dmg}</td><td>${t.st.out}</td><td>${s.units.filter(u => u.team === t.id && u.m !== 'ven').length}</td></tr>`).join('')).join('')}</table>
      <ul class="al-nagrade">${nagrade(s).map(n => `<li><i aria-hidden="true">${n.ikona}</i><span><small>${n.naslov}</small><b>${esc(n.kdo)}</b></span><em>${n.vrednost}</em></li>`).join('')}</ul>
      ${gumba}</div>`, again);
  }
  destroy() { this.dead = true; cancelAnimationFrame(this.raf); clearTimeout(this.endT); $('#replay').classList.add('mg-hidden'); $('#play').classList.remove('is-replay', 'is-bot'); $('#botbar').classList.add('mg-hidden'); this.ac.abort(); this.vnos.destroy(); this.hud.closeOver(); this.hud.closeArmory(); this.zvok.destroy(); this.view.dispose(); }

  /* ---------- zanka ---------- */
  /** Položaji pred korakom, za gladek izris med koraki. */
  zapomni(s) { this.prev.clear(); for (const u of s.units) this.prev.set(u.id, [u.x, u.y]); for (const q of s.shots) this.prev.set('s' + q.id, [q.x, q.y]); for (const i of s.items) this.prev.set('i' + i.id, [i.x, i.y]); }
  /** Dogodki za prikaz: režiser, zvok, zamrznjen kader. */
  pokazi(s, ev) {
    if (!ev.length) return;
    this.rez.dogodki(s, ev); this.zvok.dogodki(s, ev, (x, y) => { for (const [i, j] of [[0, 5], [4, 0], [-4, 0], [0, -4]]) { const k = this.view.teren?.p.snov(x + i, y + j); if (k) return k; } return 0; });
    if (!this.cam.calm) for (const e of ev) if (e.hits?.length && e.e !== 'zarek') { const n = e.hits.reduce((a, h) => a + h[1], 0); if (n >= 20) this.freeze = Math.min(0.12, 0.05 + n / 1000); }
  }
  /** En korak motorja; vrne dogodke. */
  tick(input) {
    const s = this.s, tiho = this.bot?.preskok;
    this.zapomni(s);
    zapisi(this.zapis, input);
    const ev = step(s, input);
    for (const e of ev) {
      if (e.e === 'zavrnjeno') this.hud.hint('Tu ne gre: ' + e.err, 1600);
      if (e.e === 'poteza') this.handover();
      if (e.e === 'konec') this.bot = null;
      if (e.e === 'konec') this.endT = setTimeout(() => this.ponovi(), 1100);
    }
    if (tiho) this.rez.dogodki(s, ev); else { this.pokazi(s, ev); this.zvok.odstevaj(s); }
    if (!s.cfg.vadba) { const o = this.kom.dogodki(s, ev); if (o) this.hud.obvesti(o); }
    if (s.stage === 'poteza' && !s.cfg.vadba && !tiho) { const n = Math.ceil(s.clock / 60); if (n <= 5 && n !== this.tik) this.zvok.play('ura', 0.7, n === 1 ? 1.3 : 1); this.tik = n; }
    return ev;
  }
  frame(now) {
    if (this.dead) return;
    this.raf = requestAnimationFrame(t => this.frame(t));
    const dt = this.last ? Math.min(0.1, (now - this.last) / 1000) : 0;
    this.last = now;
    const ev = [], p = this.pon, playing = !this.waiting && !this.paused && !this.izguba;
    this.igra = playing;
    let vdt = this.paused || this.izguba ? 0 : dt;
    if (this.freeze > 0 && playing) { this.freeze -= dt; vdt *= 0.12; }         // kratek zamrznjen kader ob močnem zadetku
    else if (p && playing) {
      vdt = dt * p.hitrost; this.acc += vdt;
      while (this.acc >= STEP && !p.konec) { this.acc -= STEP; this.zapomni(p.s); const e = p.korak(); this.pokazi(p.s, e); ev.push(...e); }
      if (p.konec) { this.koncajPon(); ev.length = 0; }
    } else if (playing && this.bot?.preskok) {        // preskok na izid: toliko korakov, kolikor jih gre v sličico
      const t0 = now2(), t = this.s.turn;
      this.misli(PRESKOK_MS);
      while (this.bot?.v && this.s.turn === t && now2() - t0 < PRESKOK_MS) { ev.push(...this.tick(this.vnosBota())); if (this.s.stage === 'obracun') { this.bot.preskok = false; break; } }      // izid (škoda in izločitve) se pokaže v običajni hitrosti
      this.acc = 0;
    } else if (playing) {
      this.misli(KOS_MS);
      this.acc += dt * (this.bot ? this.hitro : 1);
      while (this.acc >= STEP && !this.waiting && !this.bot?.preskok) { this.acc -= STEP; ev.push(...this.tick(this.bot ? this.vnosBota() : this.vnos.sample())); }
      if (this.waiting) this.acc = 0;
    }
    const s = this.pon ? this.pon.s : this.s;
    if (s.stage !== 'konec') this.rez.gledaj(s, this.cam, vdt);
    this.cam.update(vdt || (this.paused ? 0 : dt));
    this.zvok.x = this.cam.x; this.zvok.sir = this.cam.w / this.cam.z;
    const aim = s.active >= 0 ? (this.pon ? { a: s.units[s.active].a, p: s.teams[s.units[s.active].team].p } : { ...this.vnos.now, t: this.bot ? this.bot.mesto : this.vnos.mesto }) : { a: 0, p: 0 };
    if (this.vnos.charge != null) aim.p = this.vnos.charge;
    this.view.draw(s, ev, this.cam, { dt: vdt, mix: this.waiting ? 1 : Math.min(1, this.acc / STEP), prev: this.prev, aim: { show: playing && !this.pon && !this.bot?.preskok && s.stage === 'poteza' && activeUnit(s).m !== 'vrv', p: aim.p, t: aim.t }, debug: this.debug });
    this.hud.update(s, aim, { active: playing && !this.pon && !this.bot });
    if (this.izbira === 'samo' && !document.hidden) { const k = samodejna.add(dt); if (k) this.view.kakovost(this.raven = k); }
  }
}
