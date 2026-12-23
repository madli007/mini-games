/* ALUMINIJADA — view.js: prikaz s Three.js — sestavi okolje, teren, kovinarje, učinke in naknadno obdelavo. Vmesnik: draw(state, events, camera, info).
   Stanje samo bere; kar si zapomni (animacija, delci), je njegovo. */
import * as THREE from 'three';
import { OBRAT } from '../data/obrati.js';
import { WEAPON } from '../data/weapons.js';
import { preview } from '../engine/shots.js';
import { hookPoint } from '../engine/rope.js';
import { BODY_H } from '../engine/unit.js';
import { build } from '../engine/terrain.js';
import { KAKOVOST } from './kakovost.js';
import { sum } from './sum.js';
import { U, Atlas, Serija } from './serija.js';
import { Teren } from './teren.js';
import { Okolje } from './okolje.js';
import { Ucinki } from './ucinki.js';
import { Napisi } from './napisi.js';
import { Naknadno } from './naknadno.js';
import { spomin, korak, poza, pozaMalica } from './gib.js';
import { lik } from './lik.js';

const rad = a => a * Math.PI / 512, hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255);
/** Vrhovi dimnikov na platnu srednje plasti (okolje.js). */
const DIMNIKI = [[120, 140], [178, 190], [1236, 120], [1850, 210]];
const MALICE = ['Na malico!', 'Grem na kavo.', 'Konec šihta!', 'Kje je sendvič?', 'Drugič bo bolje.'];

export class View {
  /** o: { napisi: element za imena, naKorak(u, snov): stopalo na tleh, naIzgubo(bool): izgubljen kontekst WebGL } */
  constructor(canvas, o = {}) {
    this.c = canvas; this.o = o;
    const gl = this.gl = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, stencil: false, depth: false, powerPreference: 'high-performance' });
    gl.outputColorSpace = THREE.LinearSRGBColorSpace; gl.toneMapping = THREE.NoToneMapping; gl.setClearColor('#20386b', 1);   // barve senčilnikov so že barve zaslona
    this.scena = new THREE.Scene(); this.kam = new THREE.Camera();
    const { N, d } = sum(), t = this.sum = new THREE.DataTexture(d, N, N, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true; U.uSum.value = t;
    this.S = new Serija(3200, 20); this.Z = new Serija(120, 4); this.V = new Serija(160, 40);
    this.scena.add(this.S.mesh, this.Z.mesh, this.V.mesh);
    this.fx = new Ucinki(); this.fx.mirno = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.napisi = new Napisi(o.napisi);
    this.seen = new Map(); this.t = 0; this.w = this.h = 0; this.q = KAKOVOST.srednja;
    this.lost = e => { e.preventDefault(); this.sprosti(); o.naIzgubo?.(true); }; this.found = () => { this.resize(this.w, this.h, true); o.naIzgubo?.(false); };
    canvas.addEventListener('webglcontextlost', this.lost); canvas.addEventListener('webglcontextrestored', this.found);
  }
  kakovost(k) {
    const q = this.q = KAKOVOST[k] || KAKOVOST.srednja;
    this.fx.max = q.delci; this.fx.gost = q.gostota;
    if (q.post && !this.post) this.post = new Naknadno(this.gl, this.scena, this.kam);
    this.post?.kakovost(q); this.okolje?.kakovost(q); if (this.teren) this.teren.oktave = q.oktave;
    if (this.w) this.resize(this.w, this.h, true);
  }
  resize(w, h, vsili) {
    const dpr = Math.min(this.q.dpr, devicePixelRatio || 1);
    if (!vsili && w === this.w && h === this.h && dpr === this.dpr) return;
    this.w = w; this.h = h; this.dpr = dpr;
    this.gl.setPixelRatio(dpr); this.gl.setSize(w, h, false); this.post?.velikost(w, h, dpr);
  }
  /** Pripravi teren, atlas in okolje za tekmo. */
  nalozi(s, cam) {
    this.teren?.dispose(); this.atlas?.dispose(); this.okolje?.dispose();
    this.karta = s.karta; this.ekipe = s.teams.map(t => t.obrat).join();
    this.atlas = new Atlas(s.teams.map(t => t.obrat)); for (const q of [this.S, this.Z, this.V]) q.atlas = this.atlas;
    this.teren = new Teren(this.scena, s.T, s.ops.length ? build(s.karta).m : undefined, this.q.oktave);
    this.okolje = new Okolje(this.scena, s.water); this.okolje.kakovost(this.q);
    cam.world = { W: s.W, H: s.H }; this.pocisti();
  }
  /** Pozabi učinke in animacije (skok v čas: ponovitev). */
  pocisti() { this.fx.pocisti(); this.seen.clear(); this.napisi.pocisti(); }

  dogodki(s, list, cam) {
    const f = this.fx, m = id => this.seen.get(id), nap = (...a) => this.napisi.napis(...a);
    const tresi = v => { cam.shake = Math.max(cam.shake, v); };
    for (const e of list) switch (e.e) {
      case 'eksplozija': {
        const sn = []; for (let i = 0; i < 24; i++) { const a = i * 2.4, d = e.r * Math.sqrt(i / 24), k = this.teren.p.snov(e.x + Math.cos(a) * d, e.y + Math.sin(a) * d); if (k) sn.push(k); }
        f.pok(e.x, e.y, e.r, sn.length ? sn : [1]); this.teren.krater(Math.round(e.x), Math.round(e.y), e.r); tresi(7 + e.r * 0.32);
        if (e.y > s.water - 30) { this.okolje.pljusk(e.x, 2.4); f.voda(e.x, s.water, 0.8); }
        break;
      }
      case 'strel': { const v = m(e.u), a = -rad(e.a); if (v) v.sunek = 1; if (e.w === 'kovicnik') { f.ustje(e.x + Math.cos(a) * 15, e.y - 11 + Math.sin(a) * 15, a); f.luc(e.x + Math.cos(a) * 15, e.y - 11 + Math.sin(a) * 15, 130, [2.4, 1.4, 0.6], 0.14); tresi(3); } break; }
      case 'zarek': { const v = m(e.u); if (v) v.sunek = 1; f.zarek(e.x0, e.y0, e.x, e.y, e.hits.length); if (e.k === 'tla') { f.drobci(e.x, e.y, 10, 150, [this.teren.p.snov(e.x + Math.sign(e.x - e.x0) * 3, e.y + 1) || 1]); this.teren.krater(e.x, e.y, 4); } if (e.k === 'voda') { f.voda(e.x, s.water, 0.1); this.okolje.pljusk(e.x, 0.5); } tresi(2.5); break; }
      case 'zamah': { const v = m(e.u); if (v) v.zamah = 1; if (e.hits.length) { f.crte.push({ v: 'zamah', x: e.x, y: e.y, t: 0, zivi: 0.25 }); f.iskre(e.x, e.y, 18, 230, [2.6, 2.1, 1.1], 0.45, -rad(e.a), 0.8); f.luc(e.x, e.y, 90, [2, 1.6, 0.9], 0.18); tresi(7); } break; }
      case 'odboj': { const k = this.teren.p.snov(e.x, e.y + 5) || this.teren.p.snov(e.x + 4, e.y) || this.teren.p.snov(e.x - 4, e.y); if (k > 1) f.iskre(e.x, e.y, 6, 110, [2.4, 1.6, 0.6], 0.3); else f.prah(e.x, e.y + 3, 3, 26); break; }
      case 'pristanek': f.prah(e.x, e.y, 6, 40); break;
      case 'udarec': f.prah(e.x, e.y, 6, 60); tresi(2); break;
      case 'padec': f.prah(e.x, e.y, 14, 80); f.drobci(e.x, e.y, 5, 90, [this.teren.p.snov(e.x, e.y + 2) || 1]); nap(e.x, e.y - 34, 'Au!', 'is-warm', 1); tresi(4); break;
      case 'skok': { const u = s.units[e.u]; f.prah(u.x, u.y + (e.visok ? 6 : 0), 4, 30); break; }
      case 'vrv': f.iskre(e.x, e.y, 8, 90, [2.2, 1.7, 0.8], 0.3); break;
      case 'vrvmimo': { const a = -rad(e.a); f.crte.push({ v: 'vrv', x: e.x, y: e.y, x1: e.x + Math.cos(a) * 260, y1: e.y + Math.sin(a) * 260, t: 0, zivi: 0.3 }); break; }
      case 'pljusk': f.voda(e.x, s.water, 0.35); this.okolje.pljusk(e.x, 1); break;
      case 'voda': f.voda(e.x, s.water, 1); this.okolje.pljusk(e.x, 2.2); nap(e.x, s.water - 34, 'Čof!', 'is-cool', 1.5); break;
      case 'skoda': { nap(e.x, e.y - 40, '−' + e.n, 'is-dmg', 1.7); const v = m(e.u); if (v) v.zadet = 1; const t = s.units[e.u].team, a = s.units[s.active]; if (a && a.team !== t && a.m === 'tla') { const k = m(a.id); if (k) k.vesel = Math.max(k.vesel, 0.7); } break; }
      case 'izlocen': nap(e.x, e.y - 58, MALICE[e.u % MALICE.length], '', 2.3); break;
      default:
    }
  }

  /** info: { dt, mix, prev, aim: { show, p }, debug } — mix je delež do naslednjega koraka, prev položaji pred zadnjim korakom. */
  draw(s, events, cam, info = {}) {
    const dt = info.dt || 0;
    if (!this.teren || this.karta !== s.karta || this.ekipe !== s.teams.map(t => t.obrat).join()) this.nalozi(s, cam);
    this.t += dt;
    this.dogodki(s, events, cam);
    this.teren.osvezi(s.T);
    // pogled
    const z = cam.z, kx = cam.x - cam.sx / z, ky = cam.y - cam.sy / z, v = { x0: kx - cam.w / 2 / z - 1, y0: ky - cam.h / 2 / z - 1, x1: kx + cam.w / 2 / z + 1, y1: ky + cam.h / 2 / z + 1 };
    U.uPogled.value.set(kx, ky, 2 * z / cam.w, -2 * z / cam.h); U.uPx.value = 0.75 / (z * this.dpr); U.uCas.value = this.t; U.uVeter.value = s.wind;
    this.teren.korak(dt, v); this.okolje.korak(dt, cam, v, s.water);
    const P = this.teren.p;
    this.fx.korak(dt, (x, y) => P.snov(x, y) > 0, s.wind);

    const mix = info.mix ?? 1, S = this.S, V = this.V, act = s.active >= 0 ? s.units[s.active] : null, tocke = [], luci = [];
    const pos = (key, x, y) => { const p = info.prev?.get(key); return p ? [p[0] + (x - p[0]) * mix, p[1] + (y - p[1]) * mix] : [x, y]; };
    S.zacni(); V.zacni(); this.Z.zacni();
    this.dimniki(cam, v); this.veter(s, v, dt);
    for (const u of s.units) if (u !== act) this.enota(s, u, pos, dt, false, info, tocke);
    if (act) this.enota(s, act, pos, dt, true, info, tocke);
    for (const q of s.shots) { const [x, y] = pos('s' + q.own + q.w, q.x, q.y); this.izstrelek(q, x, y, dt, luci); }
    this.fx.risi(S, v);
    if (act && info.aim?.show) this.namera(s, act, pos(act.id, act.x, act.y), info.aim);
    if (s.stage === 'konec' && s.winner >= 0 && dt) this.fx.konfeti(cam.x, v.y0, cam.w / 2 / z, hex(OBRAT[s.teams[s.winner].obrat].barva));
    if (info.debug) this.debug(s);
    S.konec(); V.konec(); this.Z.konec();
    // luči
    const L = this.fx.najmocnejse(luci);
    for (let i = 0; i < 4; i++) { const l = L[i]; if (l) { U.uLuc.value[i].set(l.x, l.y, l.r, 1); U.uLucB.value[i].set(l.c[0] * l.k, l.c[1] * l.k, l.c[2] * l.k); } else { U.uLuc.value[i].set(0, 0, 1, 0); U.uLucB.value[i].set(0, 0, 0); } }

    this.napisi.osvezi(s, cam, tocke, act, s.stage === 'priprava' || s.stage === 'poteza', dt);
    if (this.gl.getContext().isContextLost()) return;
    if (this.q.post) this.post.risi(this.fx.val, s.water); else { this.gl.setRenderTarget(null); this.gl.render(this.scena, this.kam); }
  }

  enota(s, u, pos, dt, active, info, tocke) {
    const S = this.S, ekipa = s.teams[u.team].obrat;
    let v = this.seen.get(u.id); if (!v) this.seen.set(u.id, v = spomin(u));
    let [x, y] = pos(u.id, u.x, u.y);
    if (u.m === 'tla' && v.prej === 'tla' && Math.abs(v.y - y) < 14 && dt) y = v.y + (y - v.y) * Math.min(1, dt * 26);     // stopnice terena se zgladijo
    if (u.m === 'ven') {
      v.out += dt;
      if (u.out === 'voda') { if (v.out < 1.6) { v.zadet = 1; lik(S, { ...poza(v, { ...u, m: 'leti' }), rot: 0.5 * u.dir + Math.sin(v.out * 3) * 0.3 }, { x, y: y + v.out * 24, dir: u.dir, ekipa, zdravje: 0.5 }); v.t += dt; } return; }
      const p = pozaMalica(v); if (!p) return;
      if (p.kavelj) { const ky = y + p.y - 25 - (1 - p.kavelj) * 240; S.trak('vrv', x, ky - 700, x, ky - 6, 1.5); S.del('kavelj', [0, 1.1, -1.1, 0, x + 2.2, ky - 7]); }
      lik(S, p, { x, y, dir: u.dir, ekipa, zdravje: 0.2 });
      return;
    }
    v.out = 0;
    const stop = korak(v, u, x, y, dt), P = this.teren.p;
    if (stop) { this.fx.prah(x - u.dir * 2, y, 1, 10); this.o.naKorak?.(u, P.snov(x, y + 2)); }
    // mehka senca na tleh
    let g = 0; while (g < 46 && !P.snov(x, y + 1 + g)) g += 2;
    if (g < 46) { const k = 1 - g / 46; S.kos('krogla', x, y + g + 0.6, 0, 0.62 * (0.6 + k * 0.4), 0.13, [0, 0, 0, 0.55 * k]); }
    let vrv = null;
    if (u.rope) {
      const r = u.rope.p, n = r.length;
      for (let i = 1; i < n; i++) S.trak('vrv', r[i - 1][0], r[i - 1][1], r[i][0], r[i][1], 1.7);
      vrv = r[n - 1]; const [a, b] = r[0], c = n > 1 ? r[1] : [x, y - 11], q = Math.atan2(b - c[1], a - c[0]); this._konec = [a, b, q];
    }
    const zmaga = s.stage === 'konec' && s.winner === u.team, orozje = active && (s.stage === 'poteza' || s.stage === 'priprava' || (s.stage === 'umik' && (v.sunek > 0 || v.zamah > 0))) ? s.teams[u.team].w : null;
    const p = poza(v, u, { orozje, zmaga }), o = { x, y, dir: u.dir, ekipa, zdravje: v.hp / s.cfg.hp, vrv, blisk: v.zadet > 0.75 ? (v.zadet - 0.75) * 3 : 0 };
    if (vrv) { // vrv do roke, nato lik čez njo
      const dx = vrv[0] - x, dy = vrv[1] - (y - 11), L = Math.hypot(dx, dy) || 1; S.trak('vrv', vrv[0], vrv[1], x + dx / L * 7 + u.dir * 1.5, y - 11 + dy / L * 7, 1.7); const [a, b, q] = this._konec; S.kos('kavelj', a, b, q, 0.7, 0.7);
    }
    lik(S, p, o);
    tocke.push({ u, x, y: y - BODY_H - 4 + p.y, hp: v.hp });
  }

  namera(s, u, [x, y], aim) {
    const V = this.V, w = WEAPON[s.teams[u.team].w], a = rad(u.a), cx = x, cy = y - 11, c = Math.cos(a), q = -Math.sin(a), px = 1 / Math.max(0.6, U.uPogled.value.z * this.w / 2);
    const crtice = (L, od, barva) => { for (let d = od; d < L; d += 7) V.trak('poln', cx + c * d, cy + q * d, cx + c * Math.min(L, d + 3.6), cy + q * Math.min(L, d + 3.6), 1.1, barva); };
    if (w.kind === 'izstrelek') {
      const pts = preview(s, { ...u, x, y }, w, u.a, aim.p);
      for (let i = 3; i < pts.length; i += 2) { const k = i / pts.length, r = (1.05 - k * 0.5) * (0.6 + px * 0.7); V.kos('pika', pts[i][0], pts[i][1], 0, r, r, [1, 1, 1, 0.95 - k * 0.65]); }
      // merilnik moči: klin vzdolž cevi, od zelene do rdeče
      const n = 12, m = aim.p / 100 * n;
      for (let i = 0; i < n; i++) { const d = 19 + i * 3.4, h = 1.5 + i * 0.3, on = i < m, k = i / n, barva = on ? [Math.min(1, k * 2.2) + 0.25, Math.min(1, (1 - k) * 1.9), 0.18, 1] : [0.05, 0.07, 0.15, 0.55]; V.kos('poln', cx + c * d, cy + q * d, -a, 1.25, h, barva); }
    } else if (w.kind === 'vrv') {
      const h = hookPoint(s.T, u, u.a), L = h ? h.d : 90; crtice(L, 14, h ? [0.5, 1, 0.65, 0.95] : [1, 0.5, 0.5, 0.75]);
      if (h) V.kos('obroc', h.x, h.y, 0, 0.42 + Math.sin(this.t * 7) * 0.05, 0.42 + Math.sin(this.t * 7) * 0.05, [0.7, 1.6, 0.9, 1]);
    } else if (w.kind === 'blizina') { const r = w.reach / 2 + 2; V.kos('obroc', x + c * r, cy + q * r, 0, r / 15, r / 15, [1.3, 1.15, 0.8, 0.5]); crtice(w.reach + 8, 16, [1, 1, 1, 0.8]); } else { crtice(96, 18, [1, 1, 1, 0.85]); V.kos('pika', cx + c * 104, cy + q * 104, 0, 1, 1, [1.4, 0.6, 0.4, 1]); }
  }

  izstrelek(q, x, y, dt, luci) {
    const S = this.S, F = this.fx;
    if (q.w === 'kovicnik') {
      const a = Math.atan2(q.vy, q.vx), c = Math.cos(a), d = Math.sin(a), bx = x - c * 8, by = y - d * 8;
      if (dt) { F.dodaj({ k: 'dim1', x: bx, y: by, vx: -c * 12, vy: -d * 12 - 6, u: 1.5, s0: 0.13, s1: 0.6, c0: [0.86, 0.84, 0.86], a: 0.6, zivi: 1.1, rot: q.t, veter: 0.7, lit: 1 }); F.iskre(bx, by, 1, 90, [2.6, 1.3, 0.35], 0.25, a + Math.PI, 0.4); }
      const m = 0.9 + 0.25 * Math.sin(q.t * 2.1); S.kos('krogla', bx, by, 0, 0.9, 0.9, [1.3, 0.6, 0.2, 0.8], 0, 1); S.kos('plamen', bx - c * 3, by - d * 3, a, 0.42 * m, 0.17, [3, 1.9, 0.7], 0, 1);
      S.kos('raketa', x, y, a, 0.92, 0.92); luci.push({ x: bx, y: by, r: 150, k: 0.75, c: [1.7, 0.95, 0.4] });
    } else {
      const f = q.fuse / 60, hit = q.fuse < 60 && q.fuse % 16 < 8 ? 2.2 : 1, r = q.mir ? 0 : q.t * 0.18 * Math.sign(q.vx || 1);
      S.kos('sod', x, y - 3, r, 0.86, 0.86, [hit, hit, hit, 1], 1);
      const tx = x + Math.sin(r) * 5, ty = y - 3 - Math.cos(r) * 5; if (dt) F.iskre(tx, ty, 1, 60, [3, 1.8, 0.6], 0.2, -Math.PI / 2, 1.4);
      S.kos('krogla', tx, ty, 0, 0.32, 0.32, [2.4, 1.3, 0.4], 0, 1); luci.push({ x: tx, y: ty, r: 80, k: 0.5, c: [1.5, 0.9, 0.4] });
      const n = Math.ceil(f); for (let i = 0; i < n; i++) this.V.kos('pika', x + (i - (n - 1) / 2) * 4.6, y - 15, 0, 0.95, 0.95, n <= 1 ? [1.6, 0.4, 0.3, 1] : [1, 0.9, 0.5, 1]);
    }
  }
  /** Dim iz dimnikov srednje plasti ozadja: čas določi položaj, delcev ni treba hraniti. */
  dimniki(cam, v) {
    if (this.q.plasti < 2) return;
    const { x: f, y: k, z: w, w: h } = this.okolje.plasti[1].material.uniforms.uL.value, m = w / 2048;
    DIMNIKI.forEach(([px, py], i) => {
      const y0 = cam.y + (py * m - h - (cam.y - 430) * k) / f, n = Math.ceil((v.x0 - cam.x) * f / w + (cam.x * k - px * m) / w);
      for (let q = n - 1; ; q++) {
        const x0 = cam.x + (px * m + q * w - cam.x * k) / f; if (x0 > v.x1 + 60) break;
        for (let j = 0; j < 8; j++) { const t = (this.t * 0.05 + j / 8 + i * 0.37) % 1; this.Z.kos(j % 2 ? 'dim1' : 'dim2', x0 + (U.uVeter.value * t * 8 + t * 22) / f, y0 - t * 120 / f, t * 2 + j, (0.5 + t * 2.4) / f, (0.4 + t * 1.8) / f, [0.86, 0.66, 0.68, Math.min(1, t * 6) * (1 - t) * 0.5]); }
      }
    });
  }
  /** Drobni prah v zraku pokaže smer in moč vetra. */
  veter(s, v, dt) {
    this.vx = (this.vx || 0) + s.wind * 11 * dt + 3 * dt;
    const n = Math.round(46 * this.q.gostota), w = v.x1 - v.x0 + 40, h = v.y1 - v.y0 + 40, m = (a, b) => ((a % b) + b) % b;
    for (let i = 0; i < n; i++) { const g = 0.6 + (i % 5) * 0.16, x = v.x0 - 20 + m(i * 173.7 + this.vx * g - v.x0, w), y = v.y0 - 20 + m(i * 97.3 + Math.sin(this.t * 0.6 + i) * 9 + this.t * 5 * g - v.y0, h); if (this.teren.p.snov(x, y) || y > s.water) continue; this.S.kos('krogla', x, y, 0, 0.055 + Math.abs(s.wind) * 0.006, 0.05, [1.5, 1.05, 0.6, 0.34], 0, 1); }
  }
  debug(s) {
    const V = this.V, okvir = (x0, y0, x1, y1, c) => { V.trak('poln', x0, y0, x1, y0, 0.6, c); V.trak('poln', x0, y1, x1, y1, 0.6, c); V.trak('poln', x0, y0, x0, y1, 0.6, c); V.trak('poln', x1, y0, x1, y1, 0.6, c); };
    for (const u of s.units) { if (u.m === 'ven') continue; const c = { tla: [0.2, 1, 0.5], zrak: [0.3, 0.9, 1], leti: [1, 0.3, 0.3], vrv: [1, 0.8, 0.2] }[u.m]; okvir(u.x - 6, u.y - BODY_H, u.x + 6, u.y, c); V.trak('poln', u.x, u.y - 11, u.x + u.vx * 0.15, u.y - 11 + u.vy * 0.15, 0.6, c); }
    for (const q of s.shots) okvir(q.x - 2, q.y - 2, q.x + 2, q.y + 2, [1, 0, 1]);
  }
  info() { return { klici: this.gl.info.render.calls, delci: this.fx.d.length, ploscice: this.S.n, dpr: this.dpr }; }
  /** Ob izgubi konteksta: Three.js pozabi stare ročaje, ob naslednjem izrisu vse naloži znova. */
  sprosti() {
    const tex = v => { if (v?.isTexture) v.dispose(); else if (Array.isArray(v)) v.forEach(tex); };
    this.scena.traverse(m => { if (!m.isMesh) return; m.geometry.dispose(); m.material.dispose(); for (const u of Object.values(m.material.uniforms || {})) tex(u.value); });
    this.post?.dispose();
  }
  dispose() {
    this.c.removeEventListener('webglcontextlost', this.lost); this.c.removeEventListener('webglcontextrestored', this.found);
    this.napisi.pocisti(); for (const q of [this.teren, this.atlas, this.okolje, this.post, this.S, this.Z, this.V, this.sum]) q?.dispose();
    this.gl.dispose();
  }
}
