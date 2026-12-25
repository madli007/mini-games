/* ALUMINIJADA — reziser.js: kam gleda kamera — kovinar na potezi, izstrelek skupaj s predvideno tarčo, najpomembnejša eksplozija, izločeni.
   Stanje samo bere; pot izstrelka napove na kopiji izstrelka. */
import { activeUnit } from '../engine/turn.js';
import { flyShot } from '../engine/shots.js';
import { WEAPON, WEAPONS } from '../data/weapons.js';

const NEBO = new Set([...WEAPONS.filter(w => w.nebo).map(w => w.nebo.w), 'droptable', 'mainframe']);

const vaga = e => 1 + (e.r || 0) / 60 + (e.hits || []).reduce((n, h) => n + h[1], 0);

export class Reziser {
  /** tv = širši prizor in pregled karte ob začetku poteze; prosto = igralec si med čakanjem sam ogleduje karto. */
  constructor() { this.tv = false; this.prosto = false; this.reset(); }
  reset() { this.fokus = null; this.cilj = null; this.n = 0; this.cakanje = 0; }
  /** Dogodki koraka: pomembnejši pok prevzame pogled, manjši ga ne. */
  dogodki(s, list) {
    for (const e of list) {
      let v = 0, t = 1.1, x = e.x, y = e.y;
      if (e.e === 'eksplozija' || e.e === 'zarek' || e.e === 'zamah' || e.e === 'zadetek') { v = vaga(e); if (e.hits.length) { const u = s.units[e.hits.reduce((a, b) => (b[1] > a[1] ? b : a))[0]]; x = (x + u.x) / 2; y = (y + u.y - 11) / 2; } }
      else if (e.e === 'uporaba' && WEAPON[e.w].cilj && WEAPON[e.w].cilj !== 'nebo') { v = 8; t = 1.6; }
      else if (e.e === 'zidzadet') { v = 10; t = 1.1; }
      else if (e.e === 'zaboj') { v = 6; t = 2.4; y += 90; }
      else if (e.e === 'poberi' || e.e === 'skokvpn') { v = 4; t = 0.8; }
      else if (e.e === 'voda') { v = 60; t = 1.4; }
      else if (e.e === 'izlocen') { v = 80; t = 1.9; }
      else if (e.e === 'obnovljen' || e.e === 'propadla') { v = 85; t = 1.7; y = Math.min(y, s.water); }
      else if (e.e === 'okuzba') { v = 20 + e.kdo.length * 10; t = 1.5; }
      else if (e.e === 'poseg') { v = 40; t = 1.6; }
      else if (e.e === 'prihod') { v = 25; t = 1.5; }
      else if (e.e === 'izbris') { v = 34; t = 1.3; y += 60; }
      else if (e.e === 'skoda') { v = 30 + e.n / 10; t = 1; }
      if (v && (!this.fokus || v >= this.fokus.v)) this.fokus = { x, y, v, t, u: e.e === 'skoda' || e.e === 'izlocen' ? e.u : null };
      if (e.e === 'poteza') this.reset();
    }
  }
  /** Kje bo izstrelek končal (na kopiji, največ 6 s naprej). */
  tarca(s, q) {
    const p = { ...q };
    for (let i = 0; i < 360; i++) { const r = flyShot(p, s); if (r) return { x: r.x, y: r.y }; }
    return { x: p.x, y: p.y };
  }
  /** Strelišče: strelec in tarče v istem kadru; če ne gre, je strelec ob robu na nasprotni strani. Vrne povečavo. */
  strelisce(s, u, cam) {
    let a = u.x, b = u.x, c = u.y, d = u.y; for (const v of s.units) if (v.vr === 'tarca' && v.m !== 'ven') { a = Math.min(a, v.x); b = Math.max(b, v.x); c = Math.min(c, v.y); d = Math.max(d, v.y); }
    const w = cam.w / cam.base, h = (cam.h - cam.inset * 2) / cam.base, auto = Math.max(0.56, Math.min(1, w / (b - a + 150), h / (d - c + 190))), pol = w / 2 / auto - 60, m = (a + b) / 2;
    cam.follow(Math.max(u.x - pol, Math.min(u.x + pol, m)), (c + d) / 2 - 30, 4.5); return auto;
  }
  gledaj(s, cam, dt) {
    const u = activeUnit(s), q = s.stage === 'umik' ? s.shots.find(v => WEAPON[v.w].kind !== 'odlozeno') : s.shots[0], fly = s.units.find(v => v.m === 'leti');
    let auto = 1;
    if (this.fokus && (this.fokus.t -= dt) <= 0) this.fokus = null;
    if (s.dej?.v) { const v = s.dej.v; this.fokus = this.cilj = null; if (!this.prosto) cam.manual = false; cam.follow(v.x + v.vx * 0.62, v.y - 26 + v.vy * 0.3, 7); cam.autoGoal = this.tv ? 0.95 : 1; return; }      // vozilo ima pred seboj prostor
    if (q && !(this.fokus && this.fokus.v > 20)) {
      if (!this.cilj || this.n++ % 12 === 0) this.cilj = this.tarca(s, q);
      const c = this.cilj, w = cam.w / cam.base, h = (cam.h - cam.inset * 2) / cam.base, dx = Math.abs(c.x - q.x), dy = Math.abs(c.y - q.y);
      auto = Math.max(0.5, Math.min(1, w / (dx + 170), h / (dy + 170)));
      // če oba ne gresta v kader, ima prednost izstrelek
      const kx = Math.min(0.5, w * 0.32 / auto / Math.max(1, dx)), ky = Math.min(0.5, h * 0.3 / auto / Math.max(1, dy));
      cam.follow(q.x + (c.x - q.x) * kx, q.y + (c.y - q.y) * ky, 6);
      if (NEBO.has(q.w)) { let a = q.x, b = q.x; for (const z of s.shots) { a = Math.min(a, z.x); b = Math.max(b, z.x); } auto = 0.9; cam.follow((a + b) / 2, c.y - 90, 6); }      // pošiljke z neba: pogled na kraj, kamor padejo
      if (!this.prosto) cam.manual = false;
    } else {
      this.cilj = null;
      if (this.fokus && !(fly && this.fokus.t < 0.6)) { auto = 1.12; cam.follow(this.fokus.x, this.fokus.y - 24, 6); }
      else if (!fly && s.stage === 'umiritev' && s.items.some(i => i.t > 0)) { const i = s.items.find(v => v.t > 0); cam.follow(i.x, i.y - 30, 5); }
      else if (fly) cam.follow(fly.x, fly.y - 20, 7);
      else if (u && s.misija?.str && s.stage !== 'umiritev') auto = this.strelisce(s, u, cam);
      else if (u && s.stage !== 'umiritev') cam.follow(u.x + (u.m === 'vrv' ? u.vx * 0.15 : u.dir * 25), u.y - 40, u.m === 'vrv' ? 7 : 4.5);
      if (s.stage === 'priprava' && !this.prosto) cam.manual = false;
    }
    if (this.tv && !q) auto = this.fokus ? 1 : s.stage === 'priprava' || s.stage === 'dogodek' ? 0.68 : s.stage === 'poteza' ? 0.9 : 0.85;
    cam.autoGoal = auto;
  }
}
