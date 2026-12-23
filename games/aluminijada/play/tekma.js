/* ALUMINIJADA — tekma.js: tekma na eni napravi — zanka s fiksnim korakom, predaja naprave, premor, zapis potez, ponovitev zadnjega zadetka in konec. */
import { OBRAT } from '../data/obrati.js';
import { MAPS } from '../data/maps/index.js';
import { clone, createGame } from '../engine/state.js';
import { step } from '../engine/step.js';
import { activeUnit } from '../engine/turn.js';
import { LEVO, DESNO, SKOK, GOR, DOL } from '../engine/unit.js';
import { Camera } from '../view/camera.js';
import { View } from '../view/view.js';
import { Hud, esc } from '../view/hud.js';
import { Reziser } from '../view/reziser.js';
import { Zvok } from '../view/zvok.js';
import { KAKOVOST, Samodejna, VRSTNI } from '../view/kakovost.js';
import { Ponovitev } from './ponovitev.js';
import { Vnos } from './vnos.js';
import { createZapis, zapisi } from './zapis.js';

const STEP = 1 / 60, $ = s => document.querySelector(s);
let samodejna = null;      // merjenje se nadaljuje tudi v naslednji tekmi te seje

export class Tekma {
  /** cfg: { map, teams: [id obrata], units, tTurn, seed }; on: { exit(), again(), nastavi(ključ, vrednost) }; o: { debug, zvok, kakovost: 'samo' | id } */
  constructor(cfg, on, { debug = false, zvok = true, kakovost = 'samo' } = {}) {
    this.cfg = cfg; this.on = on; this.debug = debug;
    this.s = createGame(MAPS[cfg.map], { seed: cfg.seed, units: cfg.units, tTurn: cfg.tTurn, teams: cfg.teams.map(id => ({ obrat: id, imena: OBRAT[id].imena })) });
    this.stat = this.s.teams.map(() => ({ dmg: 0, out: 0 }));
    this.cam = new Camera(); this.hud = new Hud(); this.rez = new Reziser(); this.zvok = new Zvok(zvok); samodejna ||= new Samodejna(); this.meri = samodejna;
    // novo platno na tekmo: kontekst WebGL prejšnje se sprosti
    const star = $('#cv'), cv = star.cloneNode(false); star.replaceWith(cv);
    this.view = new View(cv, { napisi: $('#tags'), naKorak: (u, snov) => { if (this.igra) this.zvok.korak(u.x, snov); }, naIzgubo: v => { this.izguba = v; this.last = 0; this.vnos.clear(); this.hud.hint(v ? 'Obnavljam sliko …' : 'Slika je nazaj', v ? 60000 : 1200); } });
    this.kakovost(kakovost);
    this.vnos = new Vnos(cv, { state: () => this.s, cam: this.cam, active: () => !this.waiting && !this.paused && !this.dead && !this.pon && !this.izguba, onArmory: () => this.armory(), onHint: t => this.hud.hint(t), onStart: () => { if (this.pon) this.koncajPon(); else if (this.waiting) this.begin(); } });
    this.ac = new AbortController();
    const o = { signal: this.ac.signal }, click = (id, f) => $(id).addEventListener('click', f, o);
    this.wire();
    click('#btnWeapon', () => this.armory()); click('#btnFire', () => { if (this.vnos.src !== 'miska') this.vnos.src = 'dotik'; this.vnos.fire(); });
    click('#btnFuse', () => this.vnos.fuse()); click('#btnView', () => { this.cam.recenter(); this.cam.zoom = 1; }); click('#btnPause', () => this.pause());
    click('#btnSound', () => this.nastaviZvok(!this.zvok.on)); click('#replay', () => this.koncajPon()); this.nastaviZvok(zvok, true);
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
    this.card();
  }
  card() {
    const s = this.s, u = activeUnit(s), o = OBRAT[s.teams[u.team].obrat];
    this.hud.over(`<div class="al-card" style="--c:${o.barva}"><small>Na vrsti</small><h2><span aria-hidden="true">${o.znak}</span> ${esc(o.ime)}</h2><p>${esc(u.name)} · ${u.hp} točk · ${s.round}. krog</p><button type="button" class="mg-btn mg-btn--primary mg-btn--big" data-do="start">Začni potezo</button></div>`, { start: () => this.begin() }, { light: true });
  }
  begin() { if (!this.waiting || this.paused) return; this.waiting = false; this.hud.closeOver(); this.vnos.reset(); this.last = 0; document.activeElement?.blur?.(); }
  pause() {
    if (this.paused || this.pon || this.s.stage === 'konec') return;
    this.paused = true; this.vnos.clear(); this.hud.closeArmory();
    this.hud.over(`<div class="al-card"><h2>Premor</h2><div class="mg-stack"><button type="button" class="mg-btn mg-btn--primary" data-do="go">Nadaljuj</button>${this.s.stage === 'poteza' ? '<button type="button" class="mg-btn" data-do="skip">Končaj potezo</button>' : ''}<div><span class="mg-label">Kakovost slike</span><div class="mg-tabs al-kak">${['samo', ...VRSTNI].map(k => `<button type="button" class="mg-tab" aria-selected="${this.izbira === k}" data-do="${k}">${k === 'samo' ? 'Samodejno' : KAKOVOST[k].ime}</button>`).join('')}</div></div><button type="button" class="mg-btn mg-btn--ghost" data-do="exit">Končaj tekmo</button></div></div>`, {
      ...Object.fromEntries(['samo', ...VRSTNI].map(k => [k, () => { this.kakovost(k); this.on.nastavi?.('kakovost', k); for (const b of document.querySelectorAll('.al-kak button')) b.setAttribute('aria-selected', b.dataset.do === k); }])),
       go: () => this.resume(), skip: () => { this.resume(); this.vnos.cmd({ k: 'konec' }); }, exit: () => this.on.exit() });
  }
  resume() { this.paused = false; this.hud.closeOver(); this.last = 0; if (this.waiting) this.card(); }
  /** Po zadnjem zadetku: počasna ponovitev iz zapisa, nato razglasitev. Pri omejenem gibanju je ni. */
  ponovi() {
    if (this.dead) return;
    const p = this.cam.calm ? null : new Ponovitev(this.posnetek, this.zapis);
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
    this.zvok.play(this.s.winner >= 0 ? 'zmaga' : 'izenaceno', 0.8);
    const zmag = this.s.units.find(u => u.team === this.s.winner && u.m !== 'ven'); if (zmag) { this.cam.follow(zmag.x, zmag.y - 60, 3); this.cam.recenter(); }
    const s = this.s, w = s.winner, o = w >= 0 ? OBRAT[s.teams[w].obrat] : null;
    this.hud.over(`<div class="al-card" style="--c:${o?.barva || '#fff'}"><small>${s.round}. krog</small><h2>${o ? `<span aria-hidden="true">${o.znak}</span> ${esc(o.ime)} zmaga!` : 'Izenačeno!'}</h2>
      <table class="al-stat"><tr><th>Ekipa</th><th>Škoda</th><th>Izločeni</th><th>Ostali</th></tr>${s.teams.map(t => `<tr><td>${esc(OBRAT[t.obrat].ime)}</td><td>${this.stat[t.id].dmg}</td><td>${this.stat[t.id].out}</td><td>${s.units.filter(u => u.team === t.id && u.m !== 'ven').length}</td></tr>`).join('')}</table>
      <div class="mg-row" style="justify-content:center"><button type="button" class="mg-btn mg-btn--primary" data-do="again">Še enkrat</button><button type="button" class="mg-btn mg-btn--ghost" data-do="exit">Meni</button></div></div>`, { again: () => this.on.again(), exit: () => this.on.exit() });
  }
  destroy() { this.dead = true; cancelAnimationFrame(this.raf); clearTimeout(this.endT); $('#replay').classList.add('mg-hidden'); $('#play').classList.remove('is-replay'); this.ac.abort(); this.vnos.destroy(); this.hud.closeOver(); this.hud.closeArmory(); this.zvok.destroy(); this.view.dispose(); }

  /* ---------- zanka ---------- */
  /** Položaji pred korakom, za gladek izris med koraki. */
  zapomni(s) { this.prev.clear(); for (const u of s.units) this.prev.set(u.id, [u.x, u.y]); for (const q of s.shots) this.prev.set('s' + q.own + q.w, [q.x, q.y]); }
  /** Dogodki za prikaz: režiser, zvok, zamrznjen kader. */
  pokazi(s, ev) {
    if (!ev.length) return;
    this.rez.dogodki(s, ev); this.zvok.dogodki(s, ev, (x, y) => { for (const [i, j] of [[0, 5], [4, 0], [-4, 0], [0, -4]]) { const k = this.view.teren?.p.snov(x + i, y + j); if (k) return k; } return 0; });
    if (!this.cam.calm) for (const e of ev) if (e.hits?.length && e.e !== 'zarek') { const n = e.hits.reduce((a, h) => a + h[1], 0); if (n >= 20) this.freeze = Math.min(0.12, 0.05 + n / 1000); }
  }
  /** En korak motorja; vrne dogodke. */
  tick(input) {
    const s = this.s, team = activeUnit(s)?.team;
    this.zapomni(s);
    zapisi(this.zapis, input);
    const ev = step(s, input);
    for (const e of ev) {
      if ((e.e === 'eksplozija' || e.e === 'zarek' || e.e === 'zamah') && team != null) for (const [id, n] of e.hits) if (s.units[id].team !== team) this.stat[team].dmg += n;
      if ((e.e === 'izlocen' || e.e === 'voda') && team != null && s.units[e.u].team !== team) this.stat[team].out++;
      if (e.e === 'poteza') this.handover();
      if (e.e === 'konec') this.endT = setTimeout(() => this.ponovi(), 1100);
    }
    this.pokazi(s, ev);
    if (s.stage === 'poteza') { const n = Math.ceil(s.clock / 60); if (n <= 5 && n !== this.tik) this.zvok.play('ura', 0.7, n === 1 ? 1.3 : 1); this.tik = n; }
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
    } else if (playing) {
      this.acc += dt;
      while (this.acc >= STEP && !this.waiting) { this.acc -= STEP; ev.push(...this.tick(this.vnos.sample())); }
      if (this.waiting) this.acc = 0;
    }
    const s = this.pon ? this.pon.s : this.s;
    if (s.stage !== 'konec') this.rez.gledaj(s, this.cam, vdt);
    this.cam.update(vdt || (this.paused ? 0 : dt));
    this.zvok.x = this.cam.x; this.zvok.sir = this.cam.w / this.cam.z;
    const aim = s.active >= 0 ? (this.pon ? { a: s.units[s.active].a, p: s.teams[s.units[s.active].team].p } : { ...this.vnos.now }) : { a: 0, p: 0 };
    if (this.vnos.charge != null) aim.p = this.vnos.charge;
    this.view.draw(s, ev, this.cam, { dt: vdt, mix: this.waiting ? 1 : Math.min(1, this.acc / STEP), prev: this.prev, aim: { show: playing && !this.pon && s.stage === 'poteza' && activeUnit(s).m !== 'vrv', p: aim.p }, debug: this.debug });
    this.hud.update(s, aim, { active: playing && !this.pon });
    if (this.izbira === 'samo' && !document.hidden) { const k = samodejna.add(dt); if (k) this.view.kakovost(this.raven = k); }
  }
}
