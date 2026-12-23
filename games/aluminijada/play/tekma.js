/* ALUMINIJADA — tekma.js: tekma na eni napravi — zanka s fiksnim korakom, predaja naprave, kamera, premor, konec in zapis potez. */
import { OBRAT } from '../data/obrati.js';
import { MAPS } from '../data/maps/index.js';
import { createGame } from '../engine/state.js';
import { step } from '../engine/step.js';
import { activeUnit } from '../engine/turn.js';
import { LEVO, DESNO, SKOK, GOR, DOL } from '../engine/unit.js';
import { Camera } from '../view/camera.js';
import { View } from '../view/view.js';
import { Hud, esc } from '../view/hud.js';
import { Vnos } from './vnos.js';
import { createZapis, zapisi } from './zapis.js';

const STEP = 1 / 60, $ = s => document.querySelector(s);

export class Tekma {
  /** cfg: { map, teams: [id obrata], units, tTurn, seed }; on: { exit(), again() } */
  constructor(cfg, on, { debug = false } = {}) {
    this.cfg = cfg; this.on = on; this.debug = debug;
    this.s = createGame(MAPS[cfg.map], { seed: cfg.seed, units: cfg.units, tTurn: cfg.tTurn, teams: cfg.teams.map(id => ({ obrat: id, imena: OBRAT[id].imena })) });
    this.stat = this.s.teams.map(() => ({ dmg: 0, out: 0 }));
    this.cam = new Camera(); this.view = new View($('#cv')); this.hud = new Hud();
    this.vnos = new Vnos($('#cv'), { state: () => this.s, cam: this.cam, active: () => !this.waiting && !this.paused && !this.dead, onArmory: () => this.armory(), onHint: t => this.hud.hint(t), onStart: () => this.waiting && this.begin() });
    this.ac = new AbortController();
    const o = { signal: this.ac.signal }, click = (id, f) => $(id).addEventListener('click', f, o);
    this.wire();
    click('#btnWeapon', () => this.armory()); click('#btnFire', () => { if (this.vnos.src !== 'miska') this.vnos.src = 'dotik'; this.vnos.fire(); });
    click('#btnFuse', () => this.vnos.fuse()); click('#btnView', () => { this.cam.recenter(); this.cam.zoom = 1; }); click('#btnPause', () => this.pause());
    const touch = () => { if ($('#play').classList.contains('is-touch')) return; $('#play').classList.add('is-touch'); this.resize(); };
    if (matchMedia('(pointer: coarse)').matches) touch();
    $('#play').addEventListener('pointerdown', e => { if (e.pointerType === 'touch') touch(); }, { ...o, capture: true });
    addEventListener('resize', () => this.resize(), o);
    addEventListener('keydown', e => { if (e.code === 'Escape' && !document.querySelector('.mg-modal')) { if (!$('#armory').classList.contains('mg-hidden')) this.hud.closeArmory(); else if (this.paused) this.resume(); else if (this.waiting || !this.vnos.locked) this.pause(); } }, { ...o, capture: true });
    document.addEventListener('visibilitychange', () => { if (document.hidden) { this.vnos.clear(); } this.last = 0; }, o);
    this.resize();
    this.focus = null; this.acc = 0; this.last = 0; this.prev = new Map(); this.zapisi = [];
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
    this.view.resize(r.width, r.height, Math.min(2, devicePixelRatio || 1));
  }
  armory() { if (!this.waiting && !this.paused && this.s.stage === 'poteza') this.hud.armory(this.s, id => this.vnos.cmd({ k: 'orozje', id })); }

  /* ---------- predaja, premor, konec ---------- */
  handover() {
    this.waiting = true; this.vnos.reset(); this.hud.closeArmory(); this.cam.recenter(); this.cam.zoom = 1; this.focus = null;
    this.zapis = createZapis(); this.zapisi.push(this.zapis);
    this.card();
  }
  card() {
    const s = this.s, u = activeUnit(s), o = OBRAT[s.teams[u.team].obrat];
    this.hud.over(`<div class="al-card" style="--c:${o.barva}"><small>Na vrsti</small><h2><span aria-hidden="true">${o.znak}</span> ${esc(o.ime)}</h2><p>${esc(u.name)} · ${u.hp} točk · ${s.round}. krog</p><button type="button" class="mg-btn mg-btn--primary mg-btn--big" data-do="start">Začni potezo</button></div>`, { start: () => this.begin() }, { light: true });
  }
  begin() { if (!this.waiting || this.paused) return; this.waiting = false; this.hud.closeOver(); this.vnos.reset(); this.last = 0; document.activeElement?.blur?.(); }
  pause() {
    if (this.paused || this.s.stage === 'konec') return;
    this.paused = true; this.vnos.clear(); this.hud.closeArmory();
    this.hud.over(`<div class="al-card"><h2>Premor</h2><div class="mg-stack"><button type="button" class="mg-btn mg-btn--primary" data-do="go">Nadaljuj</button>${this.s.stage === 'poteza' ? '<button type="button" class="mg-btn" data-do="skip">Končaj potezo</button>' : ''}<button type="button" class="mg-btn mg-btn--ghost" data-do="exit">Končaj tekmo</button></div></div>`, { go: () => this.resume(), skip: () => { this.resume(); this.vnos.cmd({ k: 'konec' }); }, exit: () => this.on.exit() });
  }
  resume() { this.paused = false; this.hud.closeOver(); this.last = 0; if (this.waiting) this.card(); }
  finish() {
    const s = this.s, w = s.winner, o = w >= 0 ? OBRAT[s.teams[w].obrat] : null;
    this.hud.over(`<div class="al-card" style="--c:${o?.barva || '#fff'}"><small>${s.round}. krog</small><h2>${o ? `<span aria-hidden="true">${o.znak}</span> ${esc(o.ime)} zmaga!` : 'Izenačeno!'}</h2>
      <table class="al-stat"><tr><th>Ekipa</th><th>Škoda</th><th>Izločeni</th><th>Ostali</th></tr>${s.teams.map(t => `<tr><td>${esc(OBRAT[t.obrat].ime)}</td><td>${this.stat[t.id].dmg}</td><td>${this.stat[t.id].out}</td><td>${s.units.filter(u => u.team === t.id && u.m !== 'ven').length}</td></tr>`).join('')}</table>
      <div class="mg-row" style="justify-content:center"><button type="button" class="mg-btn mg-btn--primary" data-do="again">Še enkrat</button><button type="button" class="mg-btn mg-btn--ghost" data-do="exit">Meni</button></div></div>`, { again: () => this.on.again(), exit: () => this.on.exit() });
  }
  destroy() { this.dead = true; cancelAnimationFrame(this.raf); clearTimeout(this.endT); this.ac.abort(); this.vnos.destroy(); this.hud.closeOver(); this.hud.closeArmory(); }

  /* ---------- zanka ---------- */
  /** En korak motorja; vrne dogodke. */
  tick(input) {
    const s = this.s, team = activeUnit(s)?.team;
    this.prev.clear();
    for (const u of s.units) this.prev.set(u.id, [u.x, u.y]);
    for (const q of s.shots) this.prev.set('s' + q.own + q.w, [q.x, q.y]);
    zapisi(this.zapis, input);
    const ev = step(s, input);
    for (const e of ev) {
      if ((e.e === 'eksplozija' || e.e === 'zarek' || e.e === 'zamah') && team != null) for (const [id, n] of e.hits) if (s.units[id].team !== team) this.stat[team].dmg += n;
      if ((e.e === 'izlocen' || e.e === 'voda') && team != null && s.units[e.u].team !== team) this.stat[team].out++;
      if (e.e === 'eksplozija' || e.e === 'zamah' || e.e === 'zarek') this.focus = { x: e.x, y: e.y, t: 0.9 };
      if (e.e === 'poteza') this.handover();
      if (e.e === 'konec') this.endT = setTimeout(() => this.finish(), 900);
    }
    return ev;
  }
  frame(now) {
    if (this.dead) return;
    this.raf = requestAnimationFrame(t => this.frame(t));
    const dt = this.last ? Math.min(0.1, (now - this.last) / 1000) : 0;
    this.last = now;
    const ev = [];
    if (!this.waiting && !this.paused) {
      this.acc += dt;
      while (this.acc >= STEP && !this.waiting) { this.acc -= STEP; ev.push(...this.tick(this.vnos.sample())); }
      if (this.waiting) this.acc = 0;
    }
    this.look(dt);
    this.cam.update(dt);
    const s = this.s, playing = !this.waiting && !this.paused, aim = s.active >= 0 ? { ...this.vnos.now } : { a: 0, p: 0 };
    if (this.vnos.charge != null) aim.p = this.vnos.charge;
    this.view.draw(s, ev, this.cam, { dt: this.paused ? 0 : dt, mix: this.waiting ? 1 : this.acc / STEP, prev: this.prev, aim: { show: playing && s.stage === 'poteza' && activeUnit(s).m !== 'vrv', p: aim.p }, debug: this.debug });
    this.hud.update(s, aim, { active: playing });
  }
  /** Kam gleda kamera: izstrelek, pok, leteči kovinar, sicer kovinar na potezi. */
  look(dt) {
    const s = this.s, q = s.shots[0], fly = s.units.find(u => u.m === 'leti'), hurt = s.stage === 'obracun' && s.units.find(u => this.view.fx.some(f => f.big && Math.abs(f.x - u.x) < 2)), u = activeUnit(s);
    if (q) this.cam.follow(q.x + q.vx * 0.12, q.y + q.vy * 0.08, 7);
    else if (this.focus && (this.focus.t -= dt) > 0) this.cam.follow(this.focus.x, this.focus.y - 20, 6);
    else if (fly) this.cam.follow(fly.x, fly.y - 20, 7);
    else if (hurt) this.cam.follow(hurt.x, hurt.y - 40, 4);
    else if (u && s.stage !== 'umiritev') this.cam.follow(u.x + (u.m === 'vrv' ? u.vx * 0.15 : u.dir * 25), u.y - 40, u.m === 'vrv' ? 7 : 4.5);
    if (q || s.stage === 'priprava') this.cam.manual = false;
  }
}
