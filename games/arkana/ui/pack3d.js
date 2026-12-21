/* =====================================================================
   ARKANA — 3D paketek pri odpiranju (WebGL2, brez knjižnic): obračanje za prstom, trganje folije, odlet traku, svetloba ob redkih kartah.
   Pack3d je podrazred plasti učinkov (ui/fx.js): skupni so en kontekst na stran, nastavitev »Učinki«, zavrnitev programskega izrisa,
   samodejno znižanje, delci in sproščanje. Senčilniki: ui/pack3d-glsl.js. Karte ostanejo HTML; ta plast ne pozna njihove vsebine.
   Paketek stoji na mestu elementa DOM (ovitek s CSS), ki prestreza dotike in je hkrati rezerva: ob vsaki težavi se plast sprosti,
   pokliče onGone in ovitek s CSS se spet pokaže. Odpiranje vodi ui/packs.js s svojimi časovniki, zato izguba plasti ne izgubi karte.
   Čista logika (test tests/arkana-paketek.js): wants3d, zoneOf, newTear, tearStart, tearMove, tearFront, tearDone.
   ===================================================================== */
import { createFx, Fx } from './fx.js';
import { fxPlan } from './fx-settings.js';
import { PACK_VS, PACK_FS } from './pack3d-glsl.js';

/* ------------------------------------------------------------ čista logika */
/** Ali poskusimo s 3D: nastavitev »Učinki« (zapis arkana:fx) in brez zmanjšanega gibanja. */
export const wants3d = (setting, calm = false) => !calm && !!fxPlan(setting);

/** Kaj začne poteg na višini fy (0 = vrh, 1 = dno paketka): zgornji rob trga, ostalo obrača. */
export const zoneOf = fy => (fy < 0.27 ? 'trgaj' : 'obrni');

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
/** Trganje: l in r = delež širine, odtrgan z leve in z desne (oba gresta lahko proti sredini). */
export const newTear = () => ({ l: 0, r: 0, drag: null });
/** Prst je prijel rob pri u (0 = levi, 1 = desni rob; lahko tudi zunaj). */
export const tearStart = (t, u) => ({ ...t, drag: { u0: u, dir: 0 } });
/**
 * Prst je pri u. Smer določi prvi premik; folija je odtrgana od roba, s katerega vlečeš, do prsta. Če je prst začel
 * sredi paketka, ga reža dohiti postopno (2,4-kratnik poti) — majhen gib nikoli ne odpre celega paketka.
 */
export function tearMove(t, u) {
  if (!t.drag) return t;
  const { u0 } = t.drag, way = u - u0;
  const dir = t.drag.dir || (Math.abs(way) < 0.03 ? 0 : Math.sign(way));
  if (!dir) return t;
  const go = Math.max(0, way * dir), front = clamp(Math.min(dir > 0 ? u : 1 - u, go * 2.4));
  const l = dir > 0 ? Math.max(t.l, Math.min(front, 1 - t.r)) : t.l, r = dir < 0 ? Math.max(t.r, Math.min(front, 1 - t.l)) : t.r;
  return { l, r, drag: { u0, dir } };
}
export const tearFront = t => t.l + t.r;
/** Med potegom se odpre pri 88 %, ob spustu prsta zadošča 60 %. */
export const tearDone = (t, released = false) => tearFront(t) >= (released ? 0.6 : 0.88);

/* ------------------------------------------------------------ videz kompletov */
const LOOK = {
  zora: { kind: 0, tint: [0.8, 0.62, 1], bg: ['#7a55d0', '#3a2380', '#1c1140'], glow: '#ffd36b', ink: '#ffe9b0', name: 'ZORA ARKAN', px: 58, el: 4 },
  mrak: { kind: 1, tint: [0.5, 1, 0.82], bg: ['#3f9484', '#1b4a4c', '#0d1c28'], glow: '#c8ffd8', ink: '#d8ffe0', name: 'MRAK NAD BARJEM', px: 44, el: 1 },
};
const HOT = [1, 0.86, 0.55];                       // svetloba iz paketka je pri vsakem enaka: redkosti ne izda
const SLEEP = 12;                                  // po toliko sekundah brez vnosa se izris ustavi

/** Paketek za obred ali null (nastavitev, zmanjšano gibanje, ni WebGL2, programski izris). */
export function createPack3d(setting, calm) { return wants3d(setting, calm) ? createFx(Pack3d) : null; }

class Pack3d extends Fx {
  static GL = { depth: true, antialias: true };
  static PROGRAMS = (({ impact, sigil, legend, part }) => ({ pack: [PACK_VS, PACK_FS], impact, sigil, legend, part }))(Fx.PROGRAMS);
  constructor(plan) {
    super(plan);
    if (!this.gl) return;
    this.cv.classList.add('ak-fx--pack');
    this.maps = {};
    this.onLose = () => this.dispose();              // brez vračanja: do konca obreda ostane ovitek s CSS
    this.onShow = () => { if (!document.hidden && this.pack) this.wake(); };
    this.onTurn = () => this.wake();
    this.cv.addEventListener('webglcontextlost', this.onLose);
    document.addEventListener('visibilitychange', this.onShow);
    window.addEventListener('resize', this.onTurn);
  }

  /** Postavi paketek na mesto elementa; true, ko je prvič lahko narisan (prej je viden ovitek s CSS). ok() = ga še želimo. */
  async show(el, set, ok = () => true) {
    const look = LOOK[set] || LOOK.zora;
    try {
      const pic = this.maps[look.name] ||= await cover(el, look);
      while (!this.gone && ok() && !this.ready) await new Promise(r => setTimeout(r, 40));
      if (this.gone || !ok()) return false;
      if (!pic.tex) pic.tex = this.upload(pic.cv);
      this.pack = { el, look, tex: pic.tex, at: this.now(), seed: Math.random() * 20, yaw: 0, pitch: 0, ty: 0, tp: 0, l: 0, r: 0, tl: 0, tr: 0, open: 0, glow: 0, busy: this.now(), last: this.now() };
      this.wake();
      return true;
    } catch (e) { if (!this.gone) this.fail(e); return false; }
  }
  upload(cv) {
    const gl = this.gl, tex = gl.createTexture(), an = gl.getExtension('EXT_texture_filter_anisotropic');
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    return tex;
  }

  /* ---------------------------------------------------------- vnos */
  wake() {
    if (this.gone || this.lost || document.hidden) return;
    if (this.pack) this.pack.busy = this.now();
    this.run();
  }
  /** Miška nad paketkom (−1..1): rahel nagib proti kazalcu. */
  hover(x, y) { const p = this.pack; if (!p || p.held || p.off) return; p.ty = x * 0.42; p.tp = y * 0.22; p.free = false; this.wake(); }
  /** Obračanje za prstom (premik v deležu širine). */
  turn(dx, dy) { const p = this.pack; if (!p || p.off) return; p.held = true; p.free = false; p.ty += dx * 3.4; p.tp = clamp(p.tp + dy * 1.6, -0.6, 0.6); this.wake(); }
  /** Spust: paketek se vrne z licem naprej (po najkrajši poti) in se rahlo ziblje. */
  release() { const p = this.pack; if (!p) return; const k = Math.round(p.ty / 6.2832) * 6.2832; p.yaw -= k; p.ty = 0; p.tp = 0; p.held = false; p.free = true; this.wake(); }
  /** Do kod je odtrgano (stanje iz tearMove). */
  tear(t, u = 0.5) { const p = this.pack; if (!p || p.off) return; const n = t.l + t.r - p.tl - p.tr; p.tl = t.l; p.tr = t.r; p.held = true; p.ty = (clamp(u) - 0.5) * 0.35; p.tp = 0.12; this.dust(n); this.wake(); }
  /** Drobci folije ob reži. */
  dust(n) {
    const p = this.pack, B = p.box;
    if (!B || n < 0.02) return;
    const u = p.tl >= p.tr ? p.tl : 1 - p.tr;
    this.emit(6, B.x + (u - 0.5) * B.w, B.y - 0.37 * B.h, 5, { size: 0.55, speed: 0.7, life: 0.7 });
  }
  /** Folija je odtrgana: ostanek se odtrga v smeri potega (dir ±1), trak odleti, iz paketka posije. */
  finish(dir = 1) {
    const p = this.pack;
    if (!p || p.off) return;
    if (dir > 0) p.tl = 1 - p.tr; else p.tr = 1 - p.tl;
    p.dir = dir; p.held = false; p.free = false; p.ty = 0; p.tp = 0.16;
    p.off = this.now() + 0.16;
    const B = p.box;
    if (B) {
      const x = B.x, y = B.y - 0.36 * B.h, el = p.look.el;
      this.emit(el, x, y, 46, { delay: 0.22, box: [B.w * 0.4, 4], over: 0.25, dir: -Math.PI / 2, cone: 0.7, size: 1.3, speed: 1.1 });
      this.add('impact', x, y, B.w * 0.75, B.w * 0.75, 4, 0.2, 0.6, { gain: 0.45 });
    }
    this.wake();
  }
  /** Prazen paketek zdrsne navzdol in izgine (karte medtem letijo iz njega). */
  leave() { const p = this.pack; if (p && !p.out) { p.out = this.now(); this.wake(); } }

  /* ---------------------------------------------------------- svetloba ob redkih kartah */
  /** Daljši trenutek: zbiranje, steber svetlobe, udarni val in delci elementa; at = mirujoč element na mestu karte. */
  glory(at, el, { big = false } = {}) {
    return this.summon(at, el, { legend: true, k: big ? 1.8 : 1.5 }) && this.guard(() => {
      const r = at.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, bx = [r.width * 0.75, r.height * 0.5];
      this.emit(el, x, y, big ? 120 : 70, { delay: 1.1, over: 2.6, box: bx, dir: -Math.PI / 2, cone: 0.5, size: 1.6, speed: 0.5, life: 1.7 });
      return true;
    });
  }
  /** Iskre elementa ob obratu redkejše karte v pahljači. */
  spark(at, el, n) {
    return this.guard(() => { const r = at.getBoundingClientRect(); this.emit(el, r.left + r.width / 2, r.top + r.height / 2, n, { box: [r.width * 0.4, r.height * 0.4], size: 1.1, speed: 0.9, over: 0.15 }); return true; });
  }

  /* ---------------------------------------------------------- izris */
  alive() { return !!this.pack; }
  /** Največ ~80 sličic na sekundo (hitri zasloni), ko se nič ne dogaja do 30; po SLEEP sekundah brez vnosa počitek (zadnja sličica ostane). */
  rest(ts, t) {
    const p = this.pack, calm = p.free && !p.off && t - p.at > 1.2 && t - p.busy > 0.8;
    if (calm && t - p.busy > SLEEP) return 'sleep';
    if (ts - (this.drawn || 0) < (calm ? 30 : 12)) return 'skip';
    this.drawn = ts;
    return null;
  }
  under(t) {
    const p = this.pack, gl = this.gl;
    if (!p) return;
    if (p.el.isConnected) { const r = p.el.getBoundingClientRect(); p.box = { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height }; }
    if (p.out && t > p.out + 0.75) { this.pack = null; return; }
    const B = p.box, dt = Math.min(0.05, t - p.last), ease = k => 1 - Math.exp(-dt * k);
    p.last = t;
    const nap = clamp((SLEEP - 2 - (t - p.busy)) / 2), idle = p.free ? nap : 0;       // nihanje se pred počitkom umiri
    p.yaw += (p.ty + Math.sin(t * 0.9) * 0.24 * idle - p.yaw) * ease(p.held ? 22 : 7);
    p.pitch += (p.tp + Math.cos(t * 0.7) * 0.07 * idle - p.pitch) * ease(p.held ? 22 : 7);
    p.l += (p.tl - p.l) * ease(26); p.r += (p.tr - p.r) * ease(26);
    const on = p.off ? clamp((t - p.off) / 0.3) : 0, partly = (p.l + p.r) * 0.3;
    p.open += ((on || partly) - p.open) * ease(10);
    p.glow += ((on ? 1 : partly * 0.8) - p.glow) * ease(9);
    const born = 1 - (1 - clamp((t - p.at) / 0.65)) ** 3, out = p.out ? clamp((t - p.out) / 0.75) : 0;
    const scale = B.w * (0.7 + 0.3 * born) * (1 - 0.15 * out), y = B.y + out * out * B.h * 0.75 + (1 - born) * 40;
    const { p: prog, u } = this.pr.pack, g = this.st.level >= 2 ? [30, 40] : [44, 60];
    gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.useProgram(prog);
    gl.bindVertexArray(this.vao0);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, p.tex);
    gl.uniform1i(u.uTex, 0);
    gl.uniform2f(u.uView, this.w, this.h); gl.uniform2f(u.uC, B.x, y);
    gl.uniform1f(u.uW, scale); gl.uniform1f(u.uOpen, p.open); gl.uniform1f(u.uSeed, p.seed); gl.uniform1f(u.uGlow, p.glow);
    gl.uniform2f(u.uTear, p.l > 0.004 ? p.l : -1, p.r > 0.004 ? p.r : -1);
    gl.uniform3fv(u.uHot, HOT); gl.uniform3fv(u.uTint, p.look.tint); gl.uniform1i(u.uKind, p.look.kind);
    gl.uniform1f(u.uSwing, Math.sin(t * 0.6) * 0.12 * (p.free ? nap : 1));
    gl.uniformMatrix3fv(u.uRot, false, rot(p.pitch, p.yaw - (1 - born) * 2.4, 0));
    const part = (strip, alpha, off, sr, gx, gy) => {
      if (alpha <= 0.01) return;
      gl.uniform1i(u.uStrip, strip); gl.uniform1f(u.uAlpha, alpha); gl.uniform3fv(u.uOff, off); gl.uniformMatrix3fv(u.uSRot, false, sr); gl.uniform2i(u.uGrid, gx, gy);
      gl.drawArrays(gl.TRIANGLES, 0, gx * gy * 12);
    };
    const s = p.off ? Math.max(0, t - p.off) : 0, dir = p.dir || 1;
    part(0, Math.min(1, born * 1.6) * (1 - out) , [0, 0, 0], rot(0, 0, 0), g[0], g[1]);
    part(1, Math.min(1, born * 1.6) * (1 - clamp((s - 0.45) / 0.35)), [dir * 1.3 * s, 1.5 * s - 1.7 * s * s, 0.7 * s], rot(3.2 * s, dir * 1.6 * s, -dir * 3.4 * s), g[1], 8);
    gl.disable(gl.DEPTH_TEST);
  }

  dispose() {
    if (this.gone) return;
    if (this.onLose) {
      this.cv.removeEventListener('webglcontextlost', this.onLose);
      document.removeEventListener('visibilitychange', this.onShow);
      window.removeEventListener('resize', this.onTurn);
    }
    this.pack = null; this.maps = null;
    super.dispose();
    const f = this.onGone; this.onGone = null;
    f?.();
  }
}

/** Zasuk Rx(a) · Ry(b) · Rz(c), po stolpcih. */
function rot(a, b, c) {
  const [sa, ca, sb, cb, sc, cc] = [Math.sin(a), Math.cos(a), Math.sin(b), Math.cos(b), Math.sin(c), Math.cos(c)];
  return [cb * cc, sa * sb * cc + ca * sc, -ca * sb * cc + sa * sc, -cb * sc, -sa * sb * sc + ca * cc, ca * sb * sc + sa * cc, sb, -sa * cb, ca * cb];
}

/** Tekstura ovitka (levo sprednja, desno zadnja stran) iz risbe SVG, ki je že v ovitku s CSS. */
async function cover(el, look) {
  const W = 512, H = 820, cv = document.createElement('canvas'), c = cv.getContext('2d');
  cv.width = W * 2; cv.height = H;
  const svg = el.querySelector('svg').cloneNode(true), img = new Image();
  svg.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); svg.setAttribute('width', W); svg.setAttribute('height', H);
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(svg));
  await img.decode();
  for (const x of [0, W]) {
    const g = c.createLinearGradient(x + W * 0.3, 0, x + W * 0.7, H);
    look.bg.forEach((k, i) => g.addColorStop(i / 2, k));
    c.fillStyle = g; c.fillRect(x, 0, W, H);
  }
  const r = c.createRadialGradient(W / 2, H * 0.42, 0, W / 2, H * 0.42, W * 0.5);
  r.addColorStop(0, look.glow + '55'); r.addColorStop(1, look.glow + '00');
  c.fillStyle = r; c.fillRect(0, 0, W, H);
  c.drawImage(img, 0, 0, W, H);
  c.textAlign = 'center'; c.textBaseline = 'alphabetic';
  const font = getComputedStyle(el.querySelector('.ak-pack__title')).fontFamily;
  c.shadowColor = '#000a'; c.shadowOffsetY = 5; c.shadowBlur = 4;
  c.fillStyle = look.ink; c.font = `800 ${look.px}px ${font}`; c.fillText(look.name, W / 2, H * 0.855, W * 0.86);
  c.shadowColor = '#0000';
  c.fillStyle = '#efe6ff'; c.font = `600 25px ${font}`; c.fillText(el.querySelector('.ak-pack__sub').textContent.toUpperCase(), W / 2, H * 0.915, W * 0.8);
  const x = W * 1.5;                                 // zadnja stran: ime igre in manjši znak
  c.globalAlpha = 0.5; c.drawImage(img, W + W * 0.2, H * 0.2, W * 0.6, H * 0.6); c.globalAlpha = 1;
  c.fillStyle = look.ink; c.font = `800 54px ${font}`; c.fillText('ARKANA', x, H * 0.2);
  return { cv, tex: null };
}
