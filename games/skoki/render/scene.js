/* =====================================================================
   SMUČARSKI SKOKI — render/scene.js: prizor skakalnice, kamera v slogu
   TV prenosa, ghosti, sled in snežni prah. Izrisovalnik, stopnje kakovosti,
   nebo in naknadna obdelava so iz shared/gfx/ (three 0.187).
   ===================================================================== */
import * as THREE from 'three';
import { makeSky, envFor, sunDirection } from '../../../shared/gfx/nebo.js';
import { Izris } from '../../../shared/gfx/izris.js';
import { STOPNJE, IMENA, izberi, naprava } from '../../../shared/gfx/kakovost.js';
import { buildWorld, WAVE } from './world.js';
import { makeJumper, DEFAULT_SKIN, GHOST_SKIN } from './jumper.js';
import { Sledi } from './sneg.js';
import { dot } from './tex.js';

/** Nastavitve igre po stopnjah (dopolnijo shared/gfx/izris.js). detail: podrobnost oblik, decor: gostota okolice, senca: polovična širina senčne kamere (m). */
export const QUALITY = {
  ultra: { name: IMENA.ultra, shadowMap: 4096, senca: 62, detail: 2, decor: 1, particles: 1 },
  high: { name: IMENA.high, shadowMap: 4096, senca: 62, detail: 2, decor: 0.85, particles: 1 },
  medium: { name: IMENA.medium, shadowMap: 2048, senca: 40, detail: 1, decor: 0.6, particles: 0.6 },
  low: { name: IMENA.low, senca: 0, detail: 0, decor: 0.35, particles: 0.3 },
};
export const QUALITY_ORDER = STOPNJE;

export const reducedMotion = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; } };

/** Privzeta kakovost glede na napravo. */
export const detectQuality = () => izberi(naprava());

/** Kamere, med katerimi izbira igralec (tipke 1–6, C = naslednja, gumb 🎥). */
export const CAMERAS = [
  ['tv', 'TV od strani'], ['behind', 'Za skakalcem'], ['close', 'Od blizu'], ['tower', 'S tribune'], ['table', 'Ob mizi'], ['eyes', 'Skozi očala'],
];

const damp = (k, dt) => 1 - Math.exp(-k * dt);

export class Renderer {
  constructor(canvas, { quality = 'auto', reduced = reducedMotion(), post = true, obZnizanju = null } = {}) {
    this.canvas = canvas;
    this.reduced = reduced;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(42, 1, 0.2, 2600);
    this.hemi = new THREE.HemisphereLight('#ffffff', '#8090a0', 0.8);
    this.sun = new THREE.DirectionalLight('#ffffff', 3);
    this.sun.shadow.bias = -0.0004; this.sun.shadow.normalBias = 0.05;
    this.scene.add(this.hemi, this.sun, this.sun.target);
    this.world = null; this.me = null; this.ghosts = [];
    this.cam = { pos: new THREE.Vector3(0, 10, 40), look: new THREE.Vector3(), init: false, shake: 0, mode: 'live', fov: 42 };
    this.time = 0;
    const kopija = Object.fromEntries(Object.entries(QUALITY).map(([k, v]) => [k, { ...v }]));
    kopija.ultra.obdelava = post;
    this.izris = new Izris(canvas, {
      scena: this.scene, kamera: this.camera, sonce: this.sun, kakovost: quality, stopnje: kopija,
      obVelikosti: (w, h) => { this.portrait = h > w * 1.1; },
      obSpremembi: k => {   // okolica je odvisna od stopnje: zgradi jo znova z istim mestom, črtami in ghosti
        if (!this.izris || !this.hill) return;
        this.zastarelo = this.zgrajeno !== k;   // šele ob naslednji sličici: morda prej pride nalaganje druge skakalnice
        if (!this.zastarelo) return;
        if (this.izris.samodejno && !this.rocno) obZnizanju?.(k);
      },
    });
    this.gl = this.izris.gl;
  }

  get q() { return this.izris.q; }
  get qualityKey() { return this.izris.kakovost; }

  /** Stopnja kakovosti ali 'auto' (po napravi, ob slabem FPS se sama zniža). */
  setQuality(k) { this.rocno = true; this.izris.nastaviKakovost(k); this.rocno = false; }

  /** Vklopi ali izklopi naknadno obdelavo (velja za Ultra). */
  setPost(on) { const u = this.izris.stopnje.ultra; if (u.obdelava === on) return; u.obdelava = on; if (this.qualityKey === 'ultra') this.izris.osvezi(); }

  /** Zgradi svet skakalnice. */
  load(hill, skin = DEFAULT_SKIN) {
    const ista = this.hill === hill && this.stanje, ghosti = this.ghosts.length ? this.ghostSkins : null;
    this.dispose(false);
    this.hill = hill; this.skin = skin; this.zgrajeno = this.qualityKey; this.zastarelo = false;
    const T = hill.def.theme;
    this.look = { id: 'skoki-' + T.id, sky: { ...T.sky } };
    const [moc, polmer, prag] = T.bloom || [0.3, 0.5, 1], b = T.grade || {};
    // podnevi je sneg v HDR svetlejši od 1: temnejša osvetlitev ohrani njegovo risbo, višji prag sija pa pusti samo prave odseve
    const visina = T.sky.sun[1], noc = T.env === 'noc' || T.env === 'luna', dan = !noc && visina >= 7;
    this.izris.nastaviVidez({ sij: [moc * (dan ? 0.6 : 1), polmer, dan ? Math.max(prag, 1.9) : prag], ton: b.tint, nasicenost: (b.sat ?? 1) * (dan ? 1.08 : 1), vinjeta: b.vignette }, dan ? 0.82 : noc ? 1.2 : 1);
    const sc = this.sun.shadow.camera, r = this.q.senca;
    if (r) { sc.left = -r; sc.right = r; sc.top = r; sc.bottom = -r; sc.near = 1; sc.far = 260; sc.updateProjectionMatrix(); }
    this.scene.fog = new THREE.FogExp2(T.fog.color, T.fog.density);
    this.sky = makeSky(this.look);
    this.scene.add(this.sky);
    this.scene.environment = envFor(this.gl, this.look);
    this.scene.background = null;
    const sd = sunDirection(this.look);
    this.sunDir = sd;
    this.sun.color.set(T.sky.sunColor); this.sun.intensity = T.sunIntensity ?? 3;
    this.hemi.color.set(T.hemi[0]); this.hemi.groundColor.set(T.hemi[1]); this.hemi.intensity = T.hemi[2];
    this.world = buildWorld(hill, this.q, { crowdFlag: skin?.crowdFlag || null });
    this.scene.add(this.world.group);
    this.sledi = new Sledi(hill, { delci: this.reduced ? 0.4 : this.q.particles, barva: T.terrain || '#ffffff' }); this.scene.add(this.sledi.group);
    this.me = makeJumper(skin, { tok: T.slog !== 'tv' });
    this.me.root.scale.setScalar(T.jumperScale || 1);   // otroška skakalnica: manjši skakalec
    this.scene.add(this.me.root);
    // mehka »senca« pod skakalcem (vedno, tudi brez senčnih map) — za občutek višine
    this.blob = new THREE.Group();
    const bp = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: dot(), color: '#0a1020', transparent: true, opacity: 0.5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }));
    bp.rotation.x = -Math.PI / 2; bp.renderOrder = 3; this.blob.add(bp); this.blobMesh = bp;
    this.scene.add(this.blob);
    this.ghosts = [];
    if (!ista) { this.cam.init = false; this.stanje = {}; }
    else {
      const z = this.stanje; if (z.gate) this.setGate(z.gate); if (z.rekord) this.setRecord(z.rekord); if (z.skak) this.setHillRecord(z.skak);
      if (ghosti) this.setGhosts(ghosti.length, ghosti);
    }
    this.izris.merilec.ponastavi();
    // prevedi senčilnike vnaprej (brez zatikanja ob prvem skoku)
    try { this.gl.compile(this.scene, this.camera); } catch { /* */ }
  }

  /** Zamenjaj dres/čelado skakalca (tekma: vsak skakalec svoje barve). */
  setSkin(skin) {
    const same = (a, b) => a.suit === b.suit && a.suit2 === b.suit2 && a.helmet === b.helmet && a.skis === b.skis && a.skiTip === b.skiTip && a.goggles === b.goggles && String(a.flag) === String(b.flag);
    if (!this.me || !skin || (this.skin && same(this.skin, skin))) return;
    this.scene.remove(this.me.root); this.me.dispose();
    this.me = makeJumper(skin, { tok: this.hill?.def.theme.slog !== 'tv' }); this.me.root.scale.setScalar(this.hill?.def.theme.jumperScale || 1); this.scene.add(this.me.root); this.skin = skin;
  }

  /**
   * Število ghostov (prosojni skakalci). skins[i]: videz ghosta (oprema igralca, čigar je skok) ali null = privzeti ghost.
   */
  setGhosts(n, skins = []) {
    this.ghostSkins = Array.from({ length: n }, (_, i) => skins[i] || null);
    const want = i => skins[i] || GHOST_SKIN;
    // ghost z drugačnim videzom zgradi znova
    for (let i = 0; i < Math.min(n, this.ghosts.length); i++) {
      if (this.ghosts[i].skinId !== (want(i).id || 'ghost')) { this.scene.remove(this.ghosts[i].root); this.ghosts[i].dispose(); this.ghosts[i] = null; }
    }
    while (this.ghosts.length > n) { const g = this.ghosts.pop(); if (g) { this.scene.remove(g.root); g.dispose(); } }
    for (let i = 0; i < n; i++) {
      if (this.ghosts[i]) continue;
      const g = makeJumper(want(i), { ghost: true }); g.skinId = want(i).id || 'ghost';
      g.root.scale.setScalar(this.hill?.def.theme.jumperScale || 1); this.scene.add(g.root); this.ghosts[i] = g;
    }
  }

  setRecord(s) { this.stanje.rekord = s; this.world?.recordLine(s); }
  setHillRecord(s) { this.stanje.skak = s; this.world?.hillRecordLine(s); }
  setGate(g) { this.stanje.gate = g; this.world?.setGate(g); }
  setCheer(v) { WAVE.uCheer.value = v; }
  shake(v) { if (!this.reduced) this.cam.shake = Math.max(this.cam.shake, v); }

  resize() { this.izris.velikost(); }
  /** Oddaljenost kamere, ki jo izbere igralec (1 = privzeto, manj = bliže). */
  get zoomK() { return this.zoomU || 1; }

  /* ------------------------------------------------------------ kamera */
  _camTarget(v, mode) {
    const H = this.hill;
    const P = new THREE.Vector3(), Lk = new THREE.Vector3();
    // letalnica: kamera se še bolj oddalji (dolg let); TV pogled malo širše
    const zoom = (this.portrait ? 1.65 : 1) * (H.def.k >= 170 ? 1.3 : 1) * (this.wide ? 1.15 : 1) * this.zoomK, zk = this.zoomK, ah = this.portrait ? 0.35 : 1;   // pokončno: dlje in bolj na sredini
    let fov = 42;
    if (mode === 'behind' || mode === 'eyes') {
      // smer gledanja: v zaletu po smučini, v letu med mizo in smerjo leta (tla so ves čas v sliki)
      const eyes = mode === 'eyes', air = v.phase === 'air';
      const dir = Math.max(-0.75, Math.min(0.1, air ? v.gam * (eyes ? 0.9 : 0.75) - (eyes ? 0.05 : 0.08) : v.pitch));
      const c = Math.cos(dir), s = Math.sin(dir);
      if (eyes) {
        const b = v.pitch + (air && !v.prep ? 0.4 + Math.max(0, v.open) : 0.95), r = air ? 1.75 : 1.35;   // glava
        P.set(v.x + Math.cos(b) * r + c * 0.25, v.y + Math.sin(b) * r + 0.12, 0);
        Lk.set(P.x + c * 12, P.y + s * 12, 0); fov = this.portrait ? 78 : 66;
      } else {
        const d = (this.portrait ? 8.5 : 6.5) * zk, h = (air ? 2.3 : 2.6) * (0.6 + 0.4 * zk);
        P.set(v.x - c * d - s * h, v.y - s * d + c * h, 0.9); Lk.set(v.x + c * 7, v.y + s * 7 + 0.5, 0); fov = this.portrait ? 62 : 52;
        const g = v.x - c * d < 0 ? null : H.groundAt(P.x);
        if (g) P.y = Math.max(P.y, g.y + 1.2);
      }
    } else if (mode === 'close') {
      const d = (this.portrait ? 7.5 : 5.2) * zk;
      P.set(v.x + 2.6, v.y + 0.7, d); Lk.set(v.x + (this.portrait ? 0.3 : 0.5), v.y + 0.45, 0); fov = 40;
    } else if (mode === 'tower') {
      // stoji na tribuni nasproti sodniškega stolpa in se samo obrača za skakalcem
      const k = H.landAt(H.k * 0.62), dist = H.k * 0.42;
      P.set(k.x, k.y + H.k * 0.2, dist + 6); Lk.set(v.x, v.y + 0.4, 0);
      fov = Math.max(6, Math.min(40, Math.atan((this.portrait ? 9 : 5.5) * zk / P.distanceTo(Lk)) * 360 / Math.PI));
    } else if (mode === 'table') {
      P.set(5, 2.4, this.portrait ? 12 : 9); Lk.set(v.x, v.y + 0.6, 0);
      fov = Math.max(7, Math.min(46, Math.atan((this.portrait ? 9 : 5) * zk / P.distanceTo(Lk)) * 360 / Math.PI));
    } else if (mode === 'front') {
      // spredaj ob mizi: gleda nazaj po zaletu, nato za skakalcem
      P.set(13, 1.6, 6.5); Lk.set(v.x, v.y + 0.6, 0); fov = v.x < 0 ? 28 : 38;
    } else if (mode === 'below') {
      const k = H.landAt(H.k * 0.85);
      P.set(k.x + 6, k.y + 1.0, 14); Lk.set(v.x, v.y + 0.5, 0); fov = 36;
    } else if (mode === 'gate' || v.phase === 'gate') {
      P.set(v.x + 5.5 * ah, v.y + 2.6, 15 * zoom); Lk.set(v.x + 2.6 * ah, v.y - 0.5, 0); fov = 42;
    } else if (v.phase === 'inrun') {
      const d = 19 * zoom;
      P.set(v.x + 7 * ah, v.y + 2.6, d); Lk.set(v.x + 5 * ah, v.y - 2.6, 0); fov = 44;
    } else if (v.phase === 'air') {
      const h = Math.max(0, v.hag);
      const near = h < 2.5 ? (2.5 - h) / 2.5 : 0;
      const d = (14 + Math.min(h, 6) * 1.2 - near * 2) * zoom;
      P.set(v.x + 2 * ah, v.y + 1.4 + h * 0.1, d); Lk.set(v.x + 2.6 * ah, v.y - 0.7 - h * 0.2, 0); fov = 40 - near * 4;
    } else {
      const d = 14 * zoom;
      P.set(v.x - 1, v.y + 2.6, d); Lk.set(v.x + 3 * ah, v.y, 0); fov = 40;
    }
    return { P, Lk, fov };
  }

  _updateCamera(v, mode, dt) {
    const { P, Lk, fov } = this._camTarget(v, mode);
    const c = this.cam;
    const fixed = ['front', 'below', 'eyes', 'tower', 'table'].includes(mode), nova = c.mode !== mode;
    c.mode = mode;
    if (this.me) this.me.root.visible = mode !== 'eyes';
    if (!c.init || v.snap || nova) { c.pos.copy(P); c.look.copy(Lk); c.fov = fov; c.init = true; }
    else {
      const k = mode === 'eyes' ? 60 : fixed ? 30 : mode === 'behind' || mode === 'close' ? 14 : v.phase === 'air' ? 7 : 5;
      c.pos.lerp(P, damp(k, dt)); c.look.lerp(Lk, damp(k * 1.6, dt)); c.fov += (fov - c.fov) * damp(fixed ? 12 : 3, dt);
    }
    this.camera.position.copy(c.pos);
    if (c.shake > 0.001) {
      const s = c.shake;
      this.camera.position.x += (Math.random() - 0.5) * s; this.camera.position.y += (Math.random() - 0.5) * s;
      c.shake *= Math.exp(-6 * dt);
    }
    this.camera.lookAt(c.look);
    if (Math.abs(this.camera.fov - c.fov) > 0.01) { this.camera.fov = c.fov; this.camera.updateProjectionMatrix(); }
  }

  /**
   * Izriši sličico.
   * @param {number} dt realni čas (s)
   * @param {{me:Object, ghosts:Object[], cam?:string}} view
   */
  frame(dt, view) {
    if (this.zastarelo) this.load(this.hill, this.skin);
    if (!this.world) return;
    this.time += dt;
    WAVE.uTime.value = this.time;
    if (this.sky) { this.sky.position.copy(this.camera.position); this.sky.material.uniforms.uTime.value = this.time; }
    const v = view.me;
    this.me.pose(v, dt);
    view.ghosts?.forEach((g, i) => {
      const gj = this.ghosts[i];
      if (!gj) return;
      gj.root.visible = !!g;
      if (g) gj.pose({ ...g, z: -0.9 }, dt);
    });
    this.sledi.update(v, dt);
    this._updateCamera(v, view.cam || 'live', dt);
    if (this.blob) {
      const g = this.hill.groundAt(v.x + 0.3);
      const h = Math.max(0, v.y - g.y);
      this.blob.position.set(v.x + 0.3, g.y + 0.03, 0);
      this.blob.rotation.set(0, 0, -g.theta);
      const k = 1 + h * 0.08;
      this.blobMesh.scale.set(2.8 * k, 1.1 * k, 1);
      this.blobMesh.material.opacity = 0.55 * Math.max(0, 1 - h / 18);
      this.blob.visible = v.phase !== 'gate' && v.phase !== 'inrun' && !(this.hill.def.theme.slog === 'tv' && this.q.senca);
    }
    // senca sledi skakalcu
    const tgt = new THREE.Vector3(v.x + 6, v.y - 2, 0);
    this.sun.target.position.copy(tgt);
    this.sun.position.copy(tgt).addScaledVector(this.sunDir, 130);
    if (this.world.snowPts) this.world.snowPts.position.set(this.camera.position.x, this.camera.position.y - 20, this.camera.position.z - 30);
    this.izris.slicica(dt);
  }

  /** Položaj točke sveta na zaslonu (px) — za HUD oznake. */
  project(x, y, z = 0) {
    const p = new THREE.Vector3(x, y, z).project(this.camera);
    return { x: (p.x * 0.5 + 0.5) * this.canvas.clientWidth, y: (-p.y * 0.5 + 0.5) * this.canvas.clientHeight, behind: p.z > 1 };
  }

  dispose(all = true) {
    for (const g of [this.world?.group, this.sledi?.group]) {
      if (!g) continue;
      this.scene.remove(g);
      g.traverse(o => { if (o.isInstancedMesh) o.dispose(); o.geometry?.dispose(); if (o.material) [o.material].flat().forEach(m => m.dispose()); if (o.userData.active) o.userData.active.dispose(); });
    }
    this.world = null; this.sledi = null;
    if (this.sky) { this.scene.remove(this.sky); this.sky.geometry.dispose(); this.sky.material.dispose(); this.sky = null; }
    if (this.me) { this.scene.remove(this.me.root); this.me.dispose(); this.me = null; }
    if (this.blob) { this.scene.remove(this.blob); this.blobMesh.geometry.dispose(); this.blobMesh.material.dispose(); this.blob = null; }
    this.setGhosts(0);
    if (all) this.izris.dispose();
  }

  stats() { return this.izris.info(); }
}
