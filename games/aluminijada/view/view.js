/* ALUMINIJADA — view.js: prikaz s Three.js — sestavi okolje, teren, kovinarje, učinke in naknadno obdelavo. Vmesnik: draw(state, events, camera, info).
   Stanje samo bere; kar si zapomni (animacija, delci), je njegovo. */
import * as THREE from 'three';
import { OBRAT, STRANI } from '../data/obrati.js';
import { WEAPON } from '../data/weapons.js';
import { preview } from '../engine/shots.js';
import { hookPoint } from '../engine/rope.js';
import { legKot, targetError } from '../engine/target.js';
import { dolzinaProfila } from '../engine/posebna.js';
import { omeji } from '../engine/dejanje.js';
import { isTeamGame } from '../engine/turn.js';
import { BODY_H, najHp } from '../engine/unit.js';
import { build } from '../engine/terrain.js';
import { KAKOVOST } from './kakovost.js';
import { sum } from './sum.js';
import { kamni } from './kamni.js';
import { U, Atlas, Serija } from './serija.js';
import { Teren } from './teren.js';
import { Okolje } from './okolje.js';
import { Ucinki } from './ucinki.js';
import { Napisi } from './napisi.js';
import { Naknadno } from './naknadno.js';
import { spomin, korak, poza, pozaMalica } from './gib.js';
import { lik } from './lik.js';
import * as F10 from './vozila.js';
import * as E from './enote.js';
import { deliOpreme, narisi } from './oprema.js';
import { Tema } from './tema.js';
import { trakovi } from './trakovi.js';
import { OKRAS, Okras } from './okras.js';

const rad = a => a * Math.PI / 512, hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255);
/** Vrhovi dimnikov na platnu srednje plasti (okolje.js). */
const DIMNIKI = [[120, 140], [178, 190], [1236, 120], [1850, 210]];
/** Globlje od tega se tal za senco ne išče. */
const U_DNO = 720;
/** Obrati, ki jih mora poznati atlas: ekipe in posamezni kovinarji drugih obratov (kampanja), tudi tisti iz okrepitev. */
const obrati = s => [...s.teams.map(t => t.obrat), ...s.units.map(u => u.ob), ...(s.misija?.skripte || []).flatMap(q => q.naredi).flatMap(n => (n.enote || []).map(e => e.obrat))].filter(Boolean);
const MALICE = ['Na malico!', 'Grem na kavo.', 'Konec šihta!', 'Kje je sendvič?', 'Drugič bo bolje.'];

export class View {
  /** o: { napisi: element za imena, naKorak(u, snov): stopalo na tleh, naIzgubo(bool): izgubljen kontekst WebGL } */
  constructor(canvas, o = {}) {
    this.c = canvas; this.o = o;
    const gl = this.gl = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, stencil: false, depth: false, powerPreference: 'high-performance' });
    gl.outputColorSpace = THREE.LinearSRGBColorSpace; gl.toneMapping = THREE.NoToneMapping; gl.setClearColor('#20386b', 1);   // barve senčilnikov so že barve zaslona
    this.scena = new THREE.Scene(); this.kam = new THREE.Camera();
    const tekstura = ({ N, d }) => { const t = new THREE.DataTexture(d, N, N, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t; };
    U.uSum.value = this.sum = tekstura(sum()); U.uDet.value = this.det = tekstura(kamni());
    this.S = new Serija(3200, 20); this.Z = new Serija(120, 4); this.V = new Serija(160, 40);
    this.scena.add(this.S.mesh, this.Z.mesh, this.V.mesh);
    this.okras = new Okras(this.scena);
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
    this.karta = s.karta; this.ekipe = obrati(s).join();
    this.atlas = this.novAtlas(s);
    const prvotna = s.ops.length ? build(s.karta).m : undefined; this.okras.nalozi(prvotna || s.T.m, s.W, s.H, s.karta, s.water);
    this.teren = new Teren(this.scena, s.T, prvotna, this.q.oktave, s.karta);
    this.okolje = new Okolje(this.scena, s.water, { ...s.karta, strop: !!s.karta.strop || s.karta.vrsta === 'jama', slike: this.o.slike !== false, talina: this.talina = this.fx.talina = s.karta.tekocina === 'talina' }); this.okolje.kakovost(this.q);
    cam.world = { W: s.W, H: s.H }; this.pocisti();
  }
  novAtlas(s) { const a = new Atlas(obrati(s), { ...OKRAS, ...(s.misija ? E.MISIJSKI : {}), ...deliOpreme(this.oprema) }); for (const q of [this.S, this.Z, this.V, this.okras.S]) q.atlas = a; return a; }
  /** Oprema po ekipah: [{ kapa, pokal } | null]. V sobi se lahko spremeni med tekmo; atlas se obnovi le, ko manjka kak del. */
  nastaviOpremo(s, list) { this.oprema = list || []; if (this.atlas && Object.keys(deliOpreme(this.oprema)).some(k => !this.atlas.s[k])) { const a = this.novAtlas(s); this.atlas.dispose(); this.atlas = a; } }
  /** Pozabi učinke in animacije (skok v čas: ponovitev). */
  pocisti() { this.fx.pocisti(); this.seen.clear(); this.napisi.pocisti(); }

  dogodki(s, list, cam) {
    const f = this.fx, m = id => this.seen.get(id), nap = (...a) => this.napisi.napis(...a);
    const tresi = v => { cam.shake = Math.max(cam.shake, v); };
    for (const e of list) if (!F10.dogodek(this, s, e, nap, tresi)) switch (e.e) {
      case 'eksplozija': {
        const sn = []; for (let i = 0; i < 24; i++) { const a = i * 2.4, d = e.r * Math.sqrt(i / 24), k = this.teren.p.snov(e.x + Math.cos(a) * d, e.y + Math.sin(a) * d); if (k) sn.push(k); }
        f.pok(e.x, e.y, e.r, sn.length ? sn : [1]); this.teren.krater(Math.round(e.x), Math.round(e.y), e.r); tresi(7 + e.r * 0.32);
        if (e.y > s.water - 30) { this.okolje.pljusk(e.x, 2.4); f.voda(e.x, s.water, 0.8); }
        break;
      }
      case 'odlozeno': { const v = m(e.u); if (v) v.sunek = 1; f.prah(e.x, e.y, 4, 26); break; }
      case 'razlet': f.iskre(e.x, e.y, 26, 260, [2.4, 2.5, 2.8], 0.5); for (let i = 0; i < 12; i++) f.dodaj({ k: 'ostruzek', x: e.x, y: e.y, vx: (Math.random() - 0.5) * 240, vy: -Math.random() * 190, g: 420, s0: 1, s1: 0.6, c0: [0.95, 1, 1.05], lit: 1, zivi: 1.3, rot: i, vr: 9, trk: 0.4 }); f.luc(e.x, e.y, 120, [1.8, 1.9, 2.2], 0.2); tresi(4); break;
      case 'zgrajeno': { const v = m(e.u), a = -rad(e.a); if (v) v.sunek = 1; for (let i = -3; i < 4; i++) { const x = e.x + Math.cos(a) * i * e.l / 7, y = e.y + Math.sin(a) * i * e.l / 7; f.iskre(x, y, 4, 120, [2.6, 1.9, 0.8], 0.4); } f.luc(e.x, e.y, 130, [1.8, 1.5, 0.8], 0.3); tresi(3); break; }
      case 'skokvpn': for (const [x, y] of [[e.x0, e.y0], [e.x, e.y]]) { for (let i = 0; i < 22; i++) f.dodaj({ k: 'krogla', x: x + (Math.random() - 0.5) * 16, y: y - Math.random() * 24, vy: -30 - Math.random() * 60, s0: 0.14, s1: 0.03, c0: [0.5, 2.4, 1.2], add: 1, zivi: 0.5 + Math.random() * 0.6 }); f.luc(x, y - 10, 130, [0.6, 2.2, 1.2], 0.4); } this.seen.delete(e.u); nap(e.x, e.y - 40, 'Prijavljen', 'is-cool', 1.4); break;
      case 'poberi': if (e.v === 'cilj') { nap(e.x, e.y - 34, 'Pobrano!', 'is-plus', 1.8); f.crte.push({ v: 'val', x: e.x, y: e.y - 8, r: 6, r1: 46, c: [2.4, 1.9, 0.6], t: 0, zivi: 0.6 }); f.iskre(e.x, e.y - 6, 26, 160, [2.8, 2.2, 0.8], 0.7); break; } if (WEAPON[e.w]?.zaboj) { nap(e.x, e.y - 40, `Redko orožje: ${WEAPON[e.w].name}!`, 'is-redko', 3); f.crte.push({ v: 'val', x: e.x, y: e.y - 8, r: 6, r1: 60, c: [2.4, 1.8, 0.6], t: 0, zivi: 0.8 }); f.iskre(e.x, e.y - 6, 40, 200, [3, 2.3, 0.8], 0.9); f.luc(e.x, e.y - 8, 190, [2.6, 2, 0.8], 0.8); break; } if (e.zdrav) nap(e.x, e.y - 54, 'Virus ozdravljen', 'is-plus', 2.2); nap(e.x, e.y - 34, e.v === 'malica' ? (e.n ? '+' + e.n + ' zdravja' : 'Dober tek!') : `+${e.n} ${WEAPON[e.w].name}`, e.v === 'malica' ? 'is-plus' : 'is-warm', 2); f.iskre(e.x, e.y - 6, 12, 110, [2.4, 2, 0.9], 0.5); break;
      case 'razbit': for (let i = 0; i < 12; i++) f.dodaj({ k: 'drobec', x: e.x, y: e.y - 6, vx: (Math.random() - 0.5) * 220, vy: -Math.random() * 200, g: 420, s0: 1.2, s1: 0.8, c0: [0.72, 0.46, 0.24], lit: 1, zivi: 1.4, rot: i, vr: 10, trk: 0.35 }); break;
      case 'mina': nap(e.x, e.y - 20, '!', 'is-dmg', 0.9); break;
      case 'dvig': for (let i = 0; i < 3; i++) this.okolje.pljusk(cam.x + (i - 1) * 160, 0.8); break;
      case 'strel': { const v = m(e.u), a = -rad(e.a); if (v) v.sunek = 1; if (e.w === 'kolut') tresi(1.5); if (e.w === 'kovicnik') { f.ustje(e.x + Math.cos(a) * 15, e.y - 11 + Math.sin(a) * 15, a); f.luc(e.x + Math.cos(a) * 15, e.y - 11 + Math.sin(a) * 15, 130, [2.4, 1.4, 0.6], 0.14); tresi(3); } break; }
      case 'zarek': { const v = m(e.u); if (v) v.sunek = 1; f.zarek(e.x0, e.y0, e.x, e.y, e.hits.length); if (e.k === 'tla') { f.drobci(e.x, e.y, 10, 150, [this.teren.p.snov(e.x + Math.sign(e.x - e.x0) * 3, e.y + 1) || 1]); this.teren.krater(e.x, e.y, 4); } if (e.k === 'voda') { f.voda(e.x, s.water, 0.1); this.okolje.pljusk(e.x, 0.5); } tresi(2.5); break; }
      case 'zamah': { const v = m(e.u), a = -rad(e.a); if (v) v.zamah = 1;
        if (e.w === 'stiskalnica') { const u = s.units[e.u]; if (v) v.sunek = 1; f.crte.push({ v: 'profil', x: u.x + Math.cos(a) * 14, y: u.y - 11 + Math.sin(a) * 14, x1: e.x, y1: e.y, t: 0, zivi: 0.55 }); f.iskre(e.x, e.y, 14, 160, [2.4, 1.9, 1], 0.4); f.luc(e.x, e.y, 90, [1.8, 1.5, 0.9], 0.2); tresi(e.hits.length ? 7 : 4); break; }
        if (e.w === 'gasilnik') { const u = s.units[e.u]; if (v) v.sunek = 1; for (let i = 0; i < 46; i++) { const b = a + (Math.random() - 0.5) * 1.1, q = 90 + Math.random() * 230; f.dodaj({ k: i % 2 ? 'dim1' : 'dim2', x: u.x + Math.cos(a) * 14, y: u.y - 11 + Math.sin(a) * 14, vx: Math.cos(b) * q, vy: Math.sin(b) * q, u: 3.2, s0: 0.2, s1: 0.9 + Math.random() * 0.9, c0: [1, 1.04, 1.08], a: 0.75, zivi: 0.7 + Math.random() * 0.8, rot: i, veter: 0.6, lit: 1 }); } if (e.zar) nap(u.x, u.y - 46, 'Pogašeno', 'is-cool', 1.4); tresi(3); break; } if (e.hits.length) { f.crte.push({ v: 'zamah', x: e.x, y: e.y, t: 0, zivi: 0.25 }); f.iskre(e.x, e.y, 18, 230, [2.6, 2.1, 1.1], 0.45, -rad(e.a), 0.8); f.luc(e.x, e.y, 90, [2, 1.6, 0.9], 0.18); tresi(7); } break; }
      case 'uporaba': this.uporaba(s, e, nap); break;
      case 'vname': f.iskre(e.x, e.y, 30, 240, [3, 1.8, 0.5], 0.6); f.luc(e.x, e.y, 150, [2.8, 1.6, 0.5], 0.4); tresi(4); break;
      case 'zadetek': if (e.w === 'posodobitev') { f.crte.push({ v: 'val', x: e.x, y: e.y, r: 5, r1: 34, c: [0.5, 1, 2.4], t: 0, zivi: 0.5 }); f.iskre(e.x, e.y, 20, 150, [0.8, 1.4, 3], 0.5); f.luc(e.x, e.y, 110, [0.6, 1.1, 2.4], 0.3); for (const [id] of e.hits) nap(s.units[id].x, s.units[id].y - 44, 'Posodabljanje …', 'is-cool', 2); tresi(2); break; } f.iskre(e.x, e.y, 14, 190, [3, 1.6, 0.5], 0.5); f.luc(e.x, e.y, 90, [2.4, 1.3, 0.5], 0.2); tresi(3); break;
      case 'zidzadet': f.crte.push({ v: 'val', x: e.x, y: e.y, r: 3, r1: 26, c: [0.9, 1.7, 2.6], t: 0, zivi: 0.45 }); f.iskre(e.x, e.y, 22, 170, [0.9, 1.8, 2.8], 0.5); f.luc(e.x, e.y, 110, [0.8, 1.6, 2.6], 0.3); nap(e.x, e.y - 22, 'Blokirano', 'is-cool', 1.3); break;
      case 'strgana': for (let i = 0; i < 16; i++) f.dodaj({ k: 'ostruzek', x: e.x, y: e.y - 11, vx: (Math.random() - 0.5) * 200, vy: -Math.random() * 170, g: 300, s0: 1.1, s1: 0.7, c0: [1.1, 1.2, 1.3], lit: 1, zivi: 1.2, rot: i, vr: 11, trk: 0.3 }); nap(e.x, e.y - 62, 'Folija: pol škode', 'is-cool', 1.7); break;
      case 'odboj': { const k = this.teren.p.snov(e.x, e.y + 5) || this.teren.p.snov(e.x + 4, e.y) || this.teren.p.snov(e.x - 4, e.y); if (k > 1) f.iskre(e.x, e.y, 6, 110, [2.4, 1.6, 0.6], 0.3); else f.prah(e.x, e.y + 3, 3, 26); break; }
      case 'pristanek': f.prah(e.x, e.y, 6, 40); break;
      case 'udarec': f.prah(e.x, e.y, 6, 60); tresi(2); break;
      case 'padec': f.prah(e.x, e.y, 14, 80); f.drobci(e.x, e.y, 5, 90, [this.teren.p.snov(e.x, e.y + 2) || 1]); nap(e.x, e.y - 34, 'Au!', 'is-warm', 1); tresi(4); break;
      case 'skok': { const u = s.units[e.u]; f.prah(u.x, u.y + (e.visok ? 6 : 0), 4, 30); break; }
      case 'vrv': f.iskre(e.x, e.y, 8, 90, [2.2, 1.7, 0.8], 0.3); break;
      case 'vrvmimo': { const a = -rad(e.a); f.crte.push({ v: 'vrv', x: e.x, y: e.y, x1: e.x + Math.cos(a) * 260, y1: e.y + Math.sin(a) * 260, t: 0, zivi: 0.3 }); break; }
      case 'pljusk': f.voda(e.x, s.water, 0.35); this.okolje.pljusk(e.x, 1); break;
      case 'voda': f.voda(e.x, s.water, 1); this.okolje.pljusk(e.x, 2.2); nap(e.x, s.water - 34, this.talina ? 'Tsss!' : 'Čof!', this.talina ? 'is-warm' : 'is-cool', 1.5); if (e.vzame) nap(e.x, s.water - 60, '−' + e.vzame, 'is-dmg', 1.8); break;
      case 'poseg': { const sn = [this.teren.p.snov(e.x - e.r * 0.5, e.y) || 1, this.teren.p.snov(e.x, e.y) || 2]; f.drobci(e.x, e.y, 22, 170, sn); f.dim(e.x, e.y, e.r, 10, [0.6, 0.5, 0.46], 0.7); f.iskre(e.x, e.y, 16, 170, [2.4, 1.5, 0.5], 0.5); tresi(8); break; }
      case 'resen': nap(e.x, e.y - 40, 'Hvala!', 'is-plus', 2.2); f.iskre(e.x, e.y - 10, 24, 150, [1, 2.4, 1.3], 0.7); f.luc(e.x, e.y - 10, 130, [0.7, 2, 1], 0.5); break;
      case 'dosezeno': f.crte.push({ v: 'val', x: e.x, y: e.y - 10, r: 8, r1: 60, c: [0.7, 2.2, 1.1], t: 0, zivi: 0.7 }); f.luc(e.x, e.y - 10, 150, [0.7, 2, 1], 0.6); break;
      case 'prihod': f.prah(e.x, e.y, 10, 60); f.crte.push({ v: 'val', x: e.x, y: e.y - 10, r: 6, r1: 44, c: [2.4, 1, 0.4], t: 0, zivi: 0.6 }); nap(e.x, e.y - 44, 'Okrepitev', 'is-warm', 2); break;
      case 'vrnjen': f.crte.push({ v: 'val', x: e.x, y: e.y - 8, r: 5, r1: 34, c: [2.2, 1.8, 0.6], t: 0, zivi: 0.7 }); nap(e.x, e.y - 30, 'Nazaj na polici', 'is-cool', 1.8); break;
      case 'izgubljen': nap(e.x, e.y - 30, 'Izgubljeno', 'is-dmg', 2); break;
      case 'skoda': { nap(e.x, e.y - 40, '−' + e.n, 'is-dmg', 1.7); const v = m(e.u); if (v) v.zadet = 1; const t = s.units[e.u].team, a = s.units[s.active]; if (a && a.team !== t && a.m === 'tla') { const k = m(a.id); if (k) k.vesel = Math.max(k.vesel, 0.7); } break; }
      case 'izlocen': nap(e.x, e.y - 58, E.napisIzlocen(s.units[e.u]) || MALICE[e.u % MALICE.length], '', 2.3); break;
      default:
    }
  }

  /** Dogodek uporaba: orožja 13–22, ki niso strel ali zamah. */
  uporaba(s, e, nap) {
    const f = this.fx, v = this.seen.get(e.u), u = s.units[e.u]; if (v && e.w !== 'padalo') v.sunek = 1;
    if (F10.uporaba(this, s, e, nap)) { if (v && e.w !== 'kopija' && e.w !== 'kava') v.sunek = 0; } else if (e.w === 'ctrlz') {
      f.crte.push({ v: 'val', x: e.x, y: e.y, r: e.r, r1: 6, c: [0.8, 1, 2.6], t: 0, zivi: 0.7 }, { v: 'val', x: e.x, y: e.y, r: e.r * 1.25, r1: e.r, c: [0.9, 1.2, 2.4], t: 0, zivi: 1 });
      // tla se sestavijo nazaj: drobci priletijo z roba kroga na svoje mesto
      for (let i = 0; i < 90; i++) { const a = i * 2.4, d = e.r * Math.sqrt(i / 90), x = e.x + Math.cos(a) * d, y = e.y + Math.sin(a) * d, k = this.teren.p.snov(x, y), t = 0.45 + Math.random() * 0.5; if (!k) continue; const x0 = e.x + Math.cos(a) * (d + 46), y0 = e.y + Math.sin(a) * (d + 46) - 20; f.dodaj({ k: 'drobec', x: x0, y: y0, vx: (x - x0) / t, vy: (y - y0) / t, s0: 1.4, s1: 1.2, c0: k === 1 ? [0.6, 0.42, 0.28] : [0.85, 0.9, 1], lit: 1, zivi: t, rot: i, vr: 6 }); }
      f.luc(e.x, e.y, e.r * 2.4, [0.9, 1.1, 2.6], 0.7); nap(e.x, e.y - e.r - 12, 'Ctrl+Z', 'is-cool', 1.6);
    } else if (e.w === 'zid') { const a = -rad(e.a); for (let i = -5; i < 6; i++) f.iskre(e.x + Math.cos(a) * i * e.l / 11, e.y + Math.sin(a) * i * e.l / 11, 4, 90, [0.8, 1.7, 2.6], 0.5); f.luc(e.x, e.y, 150, [0.7, 1.5, 2.5], 0.5); }
    else if (e.w === 'folija') { f.crte.push({ v: 'val', x: e.x, y: e.y - 11, r: 24, r1: 11, c: [1.6, 1.8, 2.1], t: 0, zivi: 0.4 }); f.iskre(e.x, e.y - 11, 16, 80, [2, 2.2, 2.5], 0.5); nap(e.x, e.y - 46, 'Zavito', 'is-cool', 1.3); }
    else if (e.w === 'padalo') f.dim(u.x, u.y - 34, 9, 4, [0.95, 0.95, 1], 0.4);
    else if (e.w === 'gorilnik') f.luc(e.x, e.y - 11, 130, [2.4, 1.6, 0.8], 0.3);
    else nap(u.x, u.y - 46, WEAPON[e.w].name, 'is-warm', 1.4);
  }

  /* ---------- kar v stanju traja ---------- */
  zid(z, s) {
    const V = this.V, a = -rad(z.a), c = Math.cos(a), q = Math.sin(a), dx = c * z.w / 2, dy = q * z.w / 2, b = hex(OBRAT[s.teams[z.ek].obrat].barva), p = 0.8 + Math.sin(this.t * 3) * 0.12;
    V.trak('poln', z.x - dx, z.y - dy, z.x + dx, z.y + dy, z.h + 9, [b[0], b[1], b[2], 0.2 * p], 0, 0.8); V.trak('poln', z.x - dx, z.y - dy, z.x + dx, z.y + dy, z.h + 1.6, [0.05, 0.07, 0.14, 0.75]); V.trak('poln', z.x - dx, z.y - dy, z.x + dx, z.y + dy, z.h, [b[0] * 1.15, b[1] * 1.15, b[2] * 1.15, 0.85]);
    for (let i = 0; i < 8; i++) { const k = ((i + this.t * 0.5) % 8) / 8 - 0.5; V.kos('poln', z.x + c * k * z.w, z.y + q * k * z.w, a + 0.6, 0.5, z.h / 4.4, [1, 1, 1, 0.75]); }
    for (const k of [-1, 1]) { V.kos('pika', z.x + dx * k, z.y + dy * k, 0, 2.5, 2.5, [0.06, 0.08, 0.15, 1]); V.kos('pika', z.x + dx * k, z.y + dy * k, 0, 1.6, 1.6, [1.3, 1.4, 1.5, 1]); }
  }
  zar(z, dt, i, luci) {
    const S = this.S, p = 0.65 + 0.35 * Math.sin(this.t * 7 + z.x), n = z.n > 1 ? 1 : 0.7;
    S.kos('krogla', z.x, z.y, 0, 1.15 * n, 0.55 * n, [2.4 * p, 0.85 * p, 0.16, 0.9], 0, 1); S.kos('krogla', z.x, z.y - 1, 0, 0.5, 0.24, [3, 2 * p, 0.7], 0, 1);
    for (let k = 0; k < 2; k++) S.kos('plamen', z.x + (k - 0.5) * 6, z.y - 4 - p * 2, -Math.PI / 2 + Math.sin(this.t * 5 + k * 2 + z.x) * 0.3, 0.26 + p * 0.12, 0.13, [2.6, 1.3, 0.35], 0, 1);
    if (dt && Math.random() < dt * 5) this.fx.dodaj({ k: 'dim1', x: z.x, y: z.y - 5, vy: -26, u: 0.4, s0: 0.12, s1: 0.6, c0: [0.5, 0.46, 0.46], a: 0.6, zivi: 1.5, rot: z.x, veter: 1, lit: 1 });
    if (i % 4 === 0) luci.push({ x: z.x, y: z.y - 8, r: 100, k: 0.5 * p, c: [1.8, 0.7, 0.25] });
  }
  /** Kam pade pošiljka: senca na tleh in puščica na nebu, še preden se pokaže. */
  pristanisce(q, x, v) {
    const k = 'n' + q.id; let y = this.seen.get(k); if (y == null) { y = Math.max(0, Math.floor(v.y0)); while (y < U_DNO && this.teren.p.snov(x, y)) y += 2; while (y < U_DNO && !this.teren.p.snov(x, y)) y += 2; this.seen.set(k, y); }
    const p = 0.7 + 0.3 * Math.sin(this.t * 12), r = q.w === 'paket' ? 1 : 0.55;
    this.V.kos('krogla', x, y, 0, r * 1.3, r * 0.34, [0, 0, 0, 0.75]); this.V.kos('obroc', x, y, 0, r, r * 0.3, [1.5, 0.6 * p, 0.3, p]);
    if (q.w === 'paket' || q.id % 3 === 0) this.V.kos('puscica', x, v.y0 + 26 / this.merilo + p * 4, 0, 0.95 / Math.min(1.4, this.merilo), 0.95 / Math.min(1.4, this.merilo), [1.6, 0.75, 0.3, p]);
  }

  /** info: { dt, mix, prev, aim: { show, p }, debug } — mix je delež do naslednjega koraka, prev položaji pred zadnjim korakom. */
  draw(s, events, cam, info = {}) {
    const dt = info.dt || 0;
    if (!this.teren || this.karta !== s.karta || this.ekipe !== obrati(s).join()) this.nalozi(s, cam);
    this.t += dt;
    this.dogodki(s, events, cam);
    this.teren.osvezi(s.T);
    // pogled
    const z = cam.z, kx = cam.x - cam.sx / z, ky = cam.y - cam.sy / z, v = { x0: kx - cam.w / 2 / z - 1, y0: ky - cam.h / 2 / z - 1, x1: kx + cam.w / 2 / z + 1, y1: ky + cam.h / 2 / z + 1 };
    U.uPogled.value.set(kx, ky, 2 * z / cam.w, -2 * z / cam.h); U.uPx.value = 0.75 / (z * this.dpr); U.uCas.value = this.t; U.uVeter.value = s.wind;
    this.teren.korak(dt, v); this.okolje.korak(dt, cam, v, s.water);
    const P = this.teren.p;
    this.fx.korak(dt, (x, y) => P.snov(x, y) > 0, s.wind);

    this.merilo = z; const mix = info.mix ?? 1, S = this.S, V = this.V, act = s.active >= 0 ? s.units[s.active] : null, tocke = [], luci = this.luci = [];
    const pos = (key, x, y) => { const p = info.prev?.get(key); return p ? [p[0] + (x - p[0]) * mix, p[1] + (y - p[1]) * mix] : [x, y]; };
    this.ekipna = isTeamGame(s);
    S.zacni(); V.zacni(); this.Z.zacni();
    this.okras.risi(v, this.teren.p, this.fx.mirno ? 0 : this.t, s.wind, this.q.gostota);
    this.dimniki(cam, v); this.veter(s, v, dt);
    if (s.karta.trakovi) trakovi(this, s, v, luci);
    for (const i of s.items) { const [x, y] = pos('i' + i.id, i.x, i.y); this.predmet(i, x, y, luci); }
    s.zar.forEach((q, i) => this.zar(q, dt, i, luci)); for (const q of s.zidovi) this.zid(q, s); for (const u of s.units) if (u.kop) F10.kopija(this, s, u);
    for (const u of s.units) if (u !== act) this.enota(s, u, pos, dt, false, info, tocke);
    if (act) this.enota(s, act, pos, dt, true, info, tocke);
    for (const q of s.shots) { const [x, y] = pos('s' + q.id, q.x, q.y); if (WEAPON[q.w].pas || q.w === 'mainframe') { if (q.cak > 0) F10.pas(this, s, q, v); } else if (q.cak != null) this.pristanisce(q, x, v); if (!(q.cak > 0)) this.izstrelek(q, x, y, dt, luci); }
    if (s.dej?.v) F10.vozilo(this, s, ...pos('voz', s.dej.v.x, s.dej.v.y), dt, luci); else if (s.dej && act) this.dejanje(s, act, pos(act.id, act.x, act.y), dt, luci);
    this.fx.risi(S, v); if (s.misija) E.oznake(this, s, luci);
    if (act && info.aim?.show) this.namera(s, act, pos(act.id, act.x, act.y), info.aim);
    if (s.stage === 'konec' && s.winner >= 0 && dt) this.fx.konfeti(cam.x, v.y0, cam.w / 2 / z, hex(OBRAT[s.teams.find(t => t.stran === s.winner).obrat].barva));
    if (info.debug) this.debug(s);
    S.konec(); V.konec(); this.Z.konec();
    if (s.misija?.tema || this.tema) this.zatemni(s, v, tocke, luci);
    // luči
    const L = this.fx.najmocnejse(luci);
    for (let i = 0; i < 4; i++) { const l = L[i]; if (l) { U.uLuc.value[i].set(l.x, l.y, l.r, 1); U.uLucB.value[i].set(l.c[0] * l.k, l.c[1] * l.k, l.c[2] * l.k); } else { U.uLuc.value[i].set(0, 0, 1, 0); U.uLucB.value[i].set(0, 0, 0); } }

    this.napisi.zidovi(s, cam); this.napisi.osvezi(s, cam, tocke, act, s.stage === 'priprava' || s.stage === 'poteza', dt);
    if (this.gl.getContext().isContextLost()) return;
    if (this.q.post) this.post.risi(this.fx.val, s.water, !this.talina); else { this.gl.setRenderTarget(null); this.gl.render(this.scena, this.kam); }
  }

  /** Misija v temi: svetloba okoli enot, izstrelkov in luči. */
  zatemni(s, v, tocke, luci) {
    if (!s.misija?.tema || s.stage === 'konec') { this.tema?.dispose(); this.tema = null; return; }
    this.tema ||= new Tema(this.scena); const act = s.active;
    this.tema.risi(v, [...s.shots.filter(q => !(q.cak > 0)).map(q => ({ x: q.x, y: q.y, r: 90 })), ...tocke.map(({ u, x }) => ({ x, y: u.y - 12, r: u.id === act ? 175 : u.team ? 85 : 130, k: u.id === act ? 1 : 0.85 })), ...luci.filter(l => l.tema || l.r > 60).map(l => ({ x: l.x, y: l.y, r: l.tema || l.r * 0.9, k: Math.min(1, 0.4 + l.k * 0.6) }))], !this.q.post || this.fx.mirno);
  }

  /** Gorilnik: plamen pred kovinarjem. */
  dejanje(s, u, [x, y], dt, luci) {
    const a = -rad(s.dej.a), c = Math.cos(a), d = Math.sin(a), fx = x + c * 17, fy = y - 11 + d * 17, m = 1 + 0.12 * Math.sin(this.t * 17);
    this.S.kos('krogla', fx, fy, 0, 1.1 * m, 1.1 * m, [2.4, 1.3, 0.5, 0.9], 0, 1); this.S.kos('plamen', fx + c * 4, fy + d * 4, a, 0.75 * m, 0.34, [1.2, 2.2, 3.4], 0, 1);
    if (dt) { this.fx.iskre(fx + c * 8, fy + d * 8, 3, 190, [3, 1.9, 0.7], 0.45, a + Math.PI, 1); if (Math.random() < 0.3) this.fx.dim(fx, fy, 8, 1, [0.6, 0.6, 0.64], 0.5); }
    luci.push({ x: fx, y: fy, r: 170, k: 0.9 * m, c: [2, 1.5, 0.9] });
  }

  enota(s, u, pos, dt, active, info, tocke) {
    const S = this.S, ekipa = u.ob || s.teams[u.team].obrat, op = u.vr ? null : this.oprema?.[u.team], kapa = op?.kapa, cas = this.fx.mirno ? 0 : this.t;
    let v = this.seen.get(u.id); if (!v) this.seen.set(u.id, v = spomin(u));
    let [x, y] = pos(u.id, u.x, u.y);
    if (u.m === 'tla' && v.prej === 'tla' && Math.abs(v.y - y) < 14 && dt) y = v.y + (y - v.y) * Math.min(1, dt * 26);     // stopnice terena se zgladijo
    if (u.m === 'ven') {
      if (u.vr && E.posebna(this, s, u, v, x, u.out === 'voda' ? y + v.out * 24 : y, dt, null, this.luci)) return;
      v.out += dt;
      if (u.out === 'voda') { if (v.out < 1.6) { v.zadet = 1; lik(S, { ...poza(v, { ...u, m: 'leti' }), rot: 0.5 * u.dir + Math.sin(v.out * 3) * 0.3 }, { x, y: y + v.out * 24, dir: u.dir, ekipa, kapa, cas, zdravje: 0.5 }); v.t += dt; } return; }
      const p = pozaMalica(v); if (!p) return;
      if (p.kavelj) { const ky = y + p.y - 25 - (1 - p.kavelj) * 240; S.trak('vrv', x, ky - 700, x, ky - 6, 1.5); S.del('kavelj', [0, 1.1, -1.1, 0, x + 2.2, ky - 7]); }
      lik(S, p, { x, y, dir: u.dir, ekipa, kapa, cas, zdravje: 0.2 });
      return;
    }
    v.out = 0;
    const stop = korak(v, u, x, y, dt), P = this.teren.p;
    if (stop) { this.fx.prah(x - u.dir * 2, y, 1, 10); this.o.naKorak?.(u, P.snov(x, y + 2)); }
    // mehka senca na tleh
    let g = 0; while (g < 46 && !P.snov(x, y + 1 + g)) g += 2;
    if (g < 46) { const k = 1 - g / 46; S.kos('krogla', x, y + g + 0.6, 0, 0.62 * (0.6 + k * 0.4), 0.13, [0, 0, 0, 0.55 * k]); }
    if (this.ekipna && g < 46) { const c = hex(STRANI[s.teams[u.team].stran].barva); S.kos('obroc', x, y + g + 0.4, 0, 0.86, 0.26, [c[0] * 1.2, c[1] * 1.2, c[2] * 1.2, 1]); S.kos('obroc', x, y + g + 0.4, 0, 0.8, 0.22, [c[0], c[1], c[2], 1]); S.kos('krogla', x, y + g + 0.4, 0, 0.7, 0.16, [c[0], c[1], c[2], 0.6], 0, 0.4); }
    let vrv = null;
    if (u.rope) {
      const r = u.rope.p, n = r.length;
      for (let i = 1; i < n; i++) S.trak('vrv', r[i - 1][0], r[i - 1][1], r[i][0], r[i][1], 1.7);
      vrv = r[n - 1]; const [a, b] = r[0], c = n > 1 ? r[1] : [x, y - 11], q = Math.atan2(b - c[1], a - c[0]); this._konec = [a, b, q];
    }
    if (u.m === 'pada') S.kos('padalo', x + Math.sin(this.t * 2.4) * 1.4, y - 34, Math.sin(this.t * 2.4) * 0.07 + (u.vx || 0) * 0.002, 1.35, 1.35, undefined, 1);
    const zmaga = s.stage === 'konec' && s.winner === s.teams[u.team].stran, orozje = active && (s.stage === 'poteza' || s.stage === 'priprava' || (s.stage === 'umik' && (v.sunek > 0 || v.zamah > 0))) ? s.teams[u.team].w : null;
    if (u.vr && E.posebna(this, s, u, v, x, y, dt, orozje, this.luci)) { if (u.vir || u.pos) F10.znaki(this, u, x, y, dt); tocke.push({ u, x, y: y - BODY_H - 4 - E.visina(s, u), hp: v.hp }); return; }
    if (u.vr) E.vozniPark(this, s, u, x, y);
    const p = poza(v, u, { orozje, zmaga: zmaga || (u.vr === 'ujet' && Math.sin(this.t * 0.8 + u.id) > 0) }), o = { x, y, dir: u.dir, ekipa, kapa, cas, zdravje: v.hp / najHp(s, u), vrv, blisk: v.zadet > 0.75 ? (v.zadet - 0.75) * 3 : 0 };
    if (vrv) { // vrv do roke, nato lik čez njo
      const dx = vrv[0] - x, dy = vrv[1] - (y - 11), L = Math.hypot(dx, dy) || 1; S.trak('vrv', vrv[0], vrv[1], x + dx / L * 7 + u.dir * 1.5, y - 11 + dy / L * 7, 1.7); const [a, b, q] = this._konec; S.kos('kavelj', a, b, q, 0.7, 0.7);
    }
    if (u.vr) E.dopolni(s, u, p, o);
    lik(S, p, o); if (zmaga && op?.pokal) narisi(S, 'pokal', op.pokal, [0.95, 0, 0, 0.95, x, y + p.y - (kapa ? 32 : 27) + Math.sin(cas * 5 + u.id) * 1.2], undefined, cas);
    if (u.vir || u.pos) F10.znaki(this, u, x, y + p.y, dt);
    if (u.fol) { const k = 0.75 + 0.25 * Math.sin(this.t * 3 + u.id); S.kos('obroc', x, y - 11 + p.y, 0, 0.72, 0.95, [1.1, 1.25, 1.5, 0.85]); S.kos('krogla', x, y - 11 + p.y, 0, 1.05, 1.35, [0.55, 0.75, 1.1, 0.5 * k], 0, 0.8); S.kos('iskra', x - 6 + ((this.t * 14 + u.id * 5) % 14), y - 18 + p.y, -1, 0.4, 0.5, [2.4, 2.6, 3, k], 0, 1); }
    tocke.push({ u, x, y: y - BODY_H - (u.m === 'pada' ? 22 : 4) - (zmaga && op?.pokal ? (kapa ? 27 : 22) : kapa ? 5 : 0) - (u.vr ? E.visina(s, u) : 0) + p.y, hp: v.hp });
  }

  namera(s, u, [x, y], aim) {
    if (!s.teams[u.team].w) return;                                  // misija brez orožij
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
    } else if (w.cilj) this.mesto(s, u, w, aim.t);
    else if (w.profil) { const L = dolzinaProfila(s.T, { ...u, x, y }, w, u.a), n = w.profil.w / 2; for (const k of [-n, n]) V.trak('poln', cx + c * 12 - q * k, cy + q * 12 + c * k, cx + c * L - q * k, cy + q * L + c * k, 0.9, [1, 0.9, 0.55, 0.85]); V.trak('poln', cx + c * 12, cy + q * 12, cx + c * L, cy + q * L, w.profil.w, [1, 0.9, 0.55, 0.16]); V.kos('puscica', cx + c * L, cy + q * L, -a - Math.PI / 2, 0.6, 0.6, [1, 0.9, 0.55, 0.95]); }
    else if (w.oblak) { for (const k of [-0.76, 0, 0.76]) { const b = -a + k; for (let d = 18; d < w.oblak.l; d += 7) V.kos('pika', cx + Math.cos(b) * d, cy + Math.sin(b) * d, 0, 0.75, 0.75, [0.85, 0.95, 1, 0.8]); } for (let k = -0.76; k <= 0.77; k += 0.19) V.kos('pika', cx + Math.cos(-a + k) * w.oblak.l, cy + Math.sin(-a + k) * w.oblak.l, 0, 0.75, 0.75, [0.85, 0.95, 1, 0.8]); }
    else if (w.kind === 'dejanje') { const b = rad(omeji(u.a, w.rov.kot)), k = Math.cos(b), l = -Math.sin(b), R = w.rov.r; for (const e of [-R, R]) for (let d = 16; d < w.rov.v * w.rov.t; d += 8) V.trak('poln', cx + k * d - l * e, cy + l * d + k * e, cx + k * (d + 4) - l * e, cy + l * (d + 4) + k * e, 1, [1, 0.75, 0.35, 0.8 - d / 300]); V.kos('puscica', cx + k * 34, cy + l * 34, -b - Math.PI / 2, 0.8, 0.8, [1, 0.75, 0.35, 0.95]); }
    else if (w.kind === 'stanje') { const r = 1.05 + Math.sin(this.t * 5) * 0.08; V.kos('obroc', x, y - 11, 0, r, r * 1.2, [0.9, 1.1, 1.4, 0.9]); }
    else if (w.kind === 'padalo') { if (u.m === 'zrak') V.kos('puscica', x, y - 44, Math.PI, 0.9, 0.9, [1, 0.8, 0.4, 1]); }
    else if (w.kind === 'vozilo') { const d = u.dir; if (w.voz.leti) V.kos('puscica', x, y - 52 - Math.sin(this.t * 5) * 2, Math.PI, 0.95, 0.95, [0.5, 1, 1.4, 1]); else for (let i = 0; i < 3; i++) V.kos('puscica', x + d * (24 + i * 9), y - 9, -d * Math.PI / 2, 0.7, 0.7, [1, 0.85, 0.35, 0.95 - i * 0.25]); }
    else if (w.kind === 'odlozeno') { const d = u.dir; for (let i = 0; i < 3; i++) V.kos('puscica', x + d * (22 + i * 9), y - 9, -d * Math.PI / 2, 0.62, 0.62, [1, 0.95, 0.6, 0.9 - i * 0.25]); }
    else if (w.kind === 'blizina') { const r = w.reach / 2 + 2; V.kos('obroc', x + c * r, cy + q * r, 0, r / 15, r / 15, [1.3, 1.15, 0.8, 0.5]); crtice(w.reach + 8, 16, [1, 1, 1, 0.8]); } else { crtice(96, 18, [1, 1, 1, 0.85]); V.kos('pika', cx + c * 104, cy + q * 104, 0, 1, 1, [1.4, 0.6, 0.4, 1]); }
  }

  /** Predogled mesta za orožja s ciljem: zeleno gre, rdeče s križcem ne. */
  mesto(s, u, w, t) {
    if (!t) return;
    if (targetError(s, u, w, t.x, t.y, t.a)) { const y = w.cilj === 'nebo' ? U.uPogled.value.y : t.y - (w.cilj === 'lega' || w.cilj === 'krog' ? 0 : 11); for (const k of [-1, 1]) for (const [d, c] of [[4.6, [0.05, 0.05, 0.1, 0.9]], [2.4, [1, 1, 1, 1]]]) this.V.trak('poln', t.x - 9, y - 9 * k, t.x + 9, y + 9 * k, d, c); }      // križec: barva ni edini znak
    const V = this.V, ok = !targetError(s, u, w, t.x, t.y, t.a), c = ok ? [0.45, 1, 0.6] : [1, 0.38, 0.32], p = 0.75 + Math.sin(this.t * 6) * 0.15;
    if (w.cilj === 'nebo' && !w.nebo) { const v = U.uPogled.value, sir = 1 / Math.abs(v.w), vrh = v.y - sir; F10.namera(this, s, w, t.x, { y0: vrh, y1: v.y + sir }, c); V.kos('puscica', t.x, vrh + 34 / this.merilo + p * 6, 0, 1.3, 1.3, [...c, 1]); return; }
    if (w.cilj === 'nebo') {
      const v = U.uPogled.value, vrh = v.y - 1 / Math.abs(v.w), r = (w.nebo.n - 1) / 2 * w.nebo.raz + 10;
      for (const k of [-r, r]) for (let j = 0; j < 60; j++) { const y = vrh + j * 14; if (y > s.water || this.teren.p.snov(t.x + k, y)) break; V.trak('poln', t.x + k, y, t.x + k, y + 7, 1, [...c, 0.55]); }
      for (let i = 0; i < w.nebo.n; i++) { const x = t.x + (i - (w.nebo.n - 1) / 2) * w.nebo.raz; let y = Math.max(0, vrh); while (y < s.water && !this.teren.p.snov(x, y)) y += 3; { V.kos('krogla', x, y, 0, 0.9, 0.45, [...c, 0.8], 0, 0.6); V.kos('obroc', x, y, 0, 0.75 * p, 0.32 * p, [...c, 1]); } }
      V.kos('puscica', t.x, vrh + 34 / this.merilo + p * 6, 0, 1.3, 1.3, [...c, 1]); return;
    }
    if (w.cilj === 'krog') { for (let i = 0; i < 40; i++) { const b = i * Math.PI / 20 - this.t * 0.5; V.kos('pika', t.x + Math.cos(b) * w.r, t.y + Math.sin(b) * w.r, 0, 0.95, 0.95, [...c, 0.95]); } V.kos('krogla', t.x, t.y, 0, w.r / 8, w.r / 8, [...c, 0.16], 0, 0.6); return; }
    if (w.cilj === 'lega') {
      const a = -rad(legKot(t.a)), dx = Math.cos(a) * w.w / 2, dy = Math.sin(a) * w.w / 2; V.trak('poln', t.x - dx, t.y - dy, t.x + dx, t.y + dy, w.h, [...c, 0.62 * p]);
      for (let i = 0; i < 48; i++) { const b = i * Math.PI / 24 + this.t * 0.05; V.kos('pika', u.x + Math.cos(b) * w.doseg, u.y - 11 + Math.sin(b) * w.doseg, 0, 0.7, 0.7, [1, 1, 1, 0.42]); }
    } else {
      V.kos('obroc', t.x, t.y - 11, 0, 1.15 * p + 0.3, 1.15 * p + 0.3, [...c, 1]); V.kos('puscica', t.x, t.y - 34 - p * 4, 0, 0.9, 0.9, [...c, 1]);
      lik(this.S, poza(spomin(u), { ...u, m: 'tla', vx: 0 }, {}), { x: t.x, y: t.y, dir: u.dir, ekipa: u.ob || s.teams[u.team].obrat, zdravje: 1, a: 0.6 });
    }
  }

  predmet(i, x, y, luci) {
    const S = this.S;
    if (i.k === 'zaboj') { if (i.pad) S.kos('padalo', x + Math.sin(this.t * 2 + i.id) * 1.2, y - 23, Math.sin(this.t * 2 + i.id) * 0.06, 1, 1, undefined, 1); S.kos('zaboj_' + (i.v === 'cilj' ? 'orozje' : i.v), x, y + 0.6, i.pad ? Math.sin(this.t * 2 + i.id) * 0.08 : 0, 0.95, 0.95, undefined, 1); return; }
    if (i.k === 'sod') { const b = i.t > 0 ? 2.4 : 1; S.kos('sodp', x, y + 0.8, 0, 0.95, 0.95, [b, b, b, 1], 1); return; }
    S.kos('mina', x, y + 0.8, 0, 0.9, 0.9, undefined, 1);
    const hitro = i.t > 0, on = hitro ? i.t % 20 < (i.t < 60 ? 11 : 7) : (this.t + i.id * 0.7) % 2.4 < 0.12;
    if (on) { S.kos('krogla', x, y - 4.6, 0, hitro ? 0.55 : 0.3, hitro ? 0.55 : 0.3, [3, 0.5, 0.35], 0, 1); if (hitro) luci.push({ x, y: y - 6, r: 70, k: 0.5, c: [2, 0.4, 0.3] }); }
  }

  izstrelek(q, x, y, dt, luci) {
    const S = this.S, F = this.fx, vrt = q.t * 0.2 * Math.sign(q.vx || 1);
    if (F10.izstrelek(this, q, x, y, vrt, dt, luci)) return;
    if (q.w === 'rondela') {
      S.kos('rondela', x, y, vrt * 1.6, 0.8, 0.8, undefined, 1); if (dt) F.dodaj({ k: 'krogla', x, y, s0: 0.3, s1: 0.05, c0: [0.8, 0.9, 1.1], a: 0.35, add: 1, zivi: 0.22 }); luci.push({ x, y, r: 60, k: 0.3, c: [0.8, 0.9, 1.1] });
    } else if (q.w === 'termit') {
      if (q.gori) { const m = 1 + 0.18 * Math.sin(q.t * 0.29); S.kos('krogla', x, y, 0, 2 * m, 2 * m, [2.6, 1.3, 0.35, 0.9], 0, 1); S.kos('plamen', x, y + 3, Math.PI / 2, 0.9 * m, 0.5, [3, 2.4, 1.3], 0, 1); if (dt) { F.iskre(x, y, 4, 260, [3, 2, 0.7], 0.6, -Math.PI / 2, 0.5); if (q.t % 4 === 0) F.dim(x, y - 8, 10, 1, [0.6, 0.55, 0.55], 0.6); } luci.push({ x, y, r: 190, k: 1, c: [2.6, 1.5, 0.6] }); }
      else { S.kos('termit', x, y - 1, vrt, 0.9, 0.9, undefined, 1); if (dt) F.iskre(x, y - 4, 1, 60, [3, 1.8, 0.6], 0.25); luci.push({ x, y, r: 80, k: 0.5, c: [1.8, 0.9, 0.4] }); }
    } else if (q.w === 'kaplja') {
      S.kos('krogla', x, y, 0, 0.9, 1.2, [2.4, 1, 0.25, 0.7], 0, 1); S.kos('kaplja', x, y, 0, 1, 1.15, [1.4, 1.3, 1.1, 1]); if (dt && Math.random() < 0.5) F.iskre(x, y - 5, 1, 40, [3, 1.5, 0.4], 0.35, -Math.PI / 2, 0.4); luci.push({ x, y, r: 70, k: 0.5, c: [2, 0.9, 0.3] });
    } else if (q.w === 'paket') {
      S.kos('paket', x, y - 3, Math.sin(q.t * 0.12 + q.id) * 0.16, 0.95, 0.95, undefined, 1); if (dt && q.t % 3 === 0) F.dodaj({ k: 'dim1', x, y: y - 9, s0: 0.12, s1: 0.4, c0: [0.95, 0.97, 1], a: 0.4, zivi: 0.5, lit: 1 });
    } else if (q.w === 'ostruzki') { S.kos('doza', x, y, vrt, 0.85, 0.85, undefined, 1); } else if (q.w === 'ostruzek') {
      S.kos('ostruzek', x, y, vrt * 2, 1.5, 1.5, [1.2, 1.25, 1.3, 1], 1); if (dt) F.iskre(x, y, 1, 40, [2.4, 1.8, 0.9], 0.25);
    } else if (q.w === 'kolut') {
      const r = q.kot ? 5.6 : 0, v = Math.abs(q.vx); S.kos('kolut', x, y - r, x / 6, 0.86, 0.86, undefined, 1);
      if (q.kot && dt && v > 60) { F.iskre(x, y, 1, 70 + v * 0.4, [2.6, 1.6, 0.6], 0.3, q.vx > 0 ? Math.PI * 1.1 : -0.1, 0.4); if (Math.random() < 0.4) F.prah(x, y, 1, 24); }
    } else if (q.w === 'malica') {
      S.kos('malica', x, y - 4.4, q.mir ? 0 : vrt * 0.2, 0.92, 0.92, [1, 1, 1, 1], 1); const n = Math.ceil(q.fuse / 60), hit = q.fuse % 60 > 46;
      if (hit) { S.kos('krogla', x, y - 4, 0, 0.8, 0.8, [3, 0.7, 0.3], 0, 1); luci.push({ x, y: y - 6, r: 100, k: 0.6, c: [2, 0.6, 0.3] }); }
      if (dt) F.iskre(x + 4, y - 9.4, 1, 46, [3, 1.8, 0.6], 0.25, -Math.PI / 2, 1.2); for (let i = 0; i < n; i++) this.V.kos('pika', x + (i - (n - 1) / 2) * 4.6, y - 17, 0, 0.95, 0.95, n <= 2 ? [1.6, 0.4, 0.3, 1] : [1, 0.9, 0.5, 1]);
    } else if (q.w === 'hrosc') {
      // smer hoje in stran tal povesta zasuk: noge so vedno na tleh
      const a = q.lez ? Math.atan2(q.sy, q.sx) : 0, h = q.lez || q.smer, r = q.lez ? a : 0, c = Math.cos(r), d = Math.sin(r), w = Math.sin(q.t * 0.9) * 0.06, sx = q.lez ? 1 : h, v = this.seen.get('h' + q.id) ?? r;
      let k = r - v; while (k > Math.PI) k -= Math.PI * 2; while (k < -Math.PI) k += Math.PI * 2; const z = v + k * Math.min(1, dt * 12 || 0); this.seen.set('h' + q.id, z);
      const C = Math.cos(z + w), D = Math.sin(z + w), o = 3.2; S.del('hrosc', [C * 0.85 * sx, D * 0.85 * sx, -D * 0.85 * (q.lez ? h : 1), C * 0.85 * (q.lez ? h : 1), x + d * o * (q.lez ? h : 0), y - (q.lez ? c * o * h : o)]);
      if (q.fuse < 120 && q.fuse % 16 < 8) S.kos('krogla', x, y - 3, 0, 0.6, 0.6, [2.4, 0.6, 0.3], 0, 1); luci.push({ x, y, r: 55, k: 0.35, c: [0.7, 1.8, 0.6] });
    } else if (q.w === 'kovicnik') {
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
    if (this.q.plasti < 2 || this.okolje.prostor) return;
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
    this.napisi.pocisti(); for (const q of [this.teren, this.okras, this.atlas, this.okolje, this.post, this.S, this.Z, this.V, this.sum, this.det]) q?.dispose();
    this.gl.dispose();
  }
}
