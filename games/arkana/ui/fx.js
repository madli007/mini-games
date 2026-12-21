/* =====================================================================
   ARKANA — plast učinkov čez mizo (WebGL2, brez knjižnic): napad, urok, prihod bitja, legendarni prihod in razpad karte po
   elementih. DuelView jo ustvari z createFx({ tv }) in ob koncu pokliče dispose(). Vsak klic (attack, spell, summon,
   shatter, pulse) takoj vrne true (učinek teče sam) ali false → DuelView predvaja navadno animacijo (rezerva: ni WebGL2,
   izgubljen kontekst, skrit zavihek, prepočasna naprava). Učinki nikoli ne čakajo in ne zamikajo dvoboja.
   Riše samo iz tega, kar je že na zaslonu, in iz podanega elementa (elementOf javnega pogleda), zato ne more izdati skrite karte.
   Na strani živi največ en kontekst (nova miza ali paketek, ui/pack3d.js, sprosti prejšnjega). Senčilniki: ui/fx-glsl.js. Čista logika (test
   tests/arkana-fx.js): elementOf, isLegend, causes, quality. Nastavitev »Učinki« in samodejno znižanje: ui/fx-settings.js.
   ===================================================================== */
import * as G from './fx-glsl.js';
import { loadFx, fxPlan, isSoftware, autoStep, median, rememberLow } from './fx-settings.js';

/* ------------------------------------------------------------ čista logika */
export const FX_ELEMENTS = ['Ogenj', 'Voda', 'Zemlja', 'Zrak', 'Svetloba', 'Senca'];
export const NEUTRAL = 6;
/** Element karte (0–5) ali NEUTRAL; skrita karta je vedno brez elementa. */
export function elementOf(def) {
  const i = def && !def.unknown ? FX_ELEMENTS.indexOf(def.element) : -1;
  return i < 0 ? NEUTRAL : i;
}
/** Legendarno bitje: ultra redko in odkrito. */
export const isLegend = def => !!def && !def.unknown && def.type === 'bitje' && def.rarity === 'ultra';

/** Kateri element je povzročil vsak dogodek (indeks dogodka → element): boj → nasprotno bitje, sicer karta, ki se izvaja. */
export function causes(events, elOf) {
  const out = [];
  let cur = NEUTRAL, pair = null;
  events.forEach((e, i) => {
    if (e.t === 'battle') { pair = [e.a, e.d]; cur = elOf(e.a); }
    else if (e.t === 'resolve') { cur = elOf(e.uid); pair = null; }
    else if (e.t === 'effect' || e.t === 'cast' || e.t === 'trap') cur = elOf(e.uid);
    if (e.t === 'destroy' || e.t === 'exile') out[i] = pair && e.uid === pair[0] ? elOf(pair[1]) : pair && e.uid === pair[1] ? elOf(pair[0]) : cur === NEUTRAL ? elOf(e.uid) : cur;
    else if (e.t === 'damage' || e.t === 'heal') out[i] = cur;
  });
  return out;
}

/** Stopnje kakovosti: največji DPR in delež delcev. */
export const LEVELS_FX = [{ dpr: 2, parts: 1 }, { dpr: 1.25, parts: 0.7 }, { dpr: 1, parts: 0.45 }, { dpr: 0.7, parts: 0.25 }];
/** Velikost platna in število delcev za zaslon w × h (telefon: DPR do 1,5 in polovica delcev; skupaj največ 2,6 M pik). */
export function quality({ w, h, dpr = 1, level = 0 }) {
  const L = LEVELS_FX[Math.min(level, LEVELS_FX.length - 1)], phone = Math.min(w, h) < 520;
  const cap = Math.min(dpr || 1, L.dpr, phone ? 1.5 : 2), max = phone ? 1.0e6 : 2.6e6;
  return { phone, scale: Math.min(cap, Math.sqrt(max / Math.max(1, w * h))), parts: L.parts * (phone ? 0.5 : 1), grid: phone ? [8, 11] : [12, 17] };
}
/* ------------------------------------------------------------ barve in delci */
const PAL = [
  [[0.55, 0.06, 0.02], [1, 0.36, 0.05], [1, 0.86, 0.42]],
  [[0.02, 0.17, 0.48], [0.12, 0.55, 0.96], [0.8, 0.96, 1]],
  [[0.26, 0.17, 0.08], [0.74, 0.5, 0.22], [1, 0.8, 0.4]],
  [[0.22, 0.5, 0.52], [0.5, 0.93, 0.88], [0.95, 1, 1]],
  [[0.8, 0.5, 0.1], [1, 0.82, 0.36], [1, 0.97, 0.85]],
  [[0.06, 0.02, 0.13], [0.5, 0.16, 0.88], [0.9, 0.55, 1]],
  [[0.2, 0.15, 0.42], [0.58, 0.54, 0.96], [1, 1, 1]],
];
/* Vrsta (fx-glsl PART_FS): 0 sij, 1 iskra, 2 kaplja, 3 kamen, 4 dim, 5 zvezdica, 6 veter.
   Zapis: [delež, vrsta, barva 0–2, alfa, velikost, hitrost, težnost, upor, vrtinčenje, življenje, navzgor] */
const RECIPE = [
  [[0.55, 1, 1, 0, 13, 330, 260, 2.2, 10, 0.8, 60], [0.3, 0, 2, 0, 10, 170, -120, 2.4, 16, 0.95, 40], [0.15, 4, -1, 0.5, 34, 90, -70, 1.6, 8, 1.1, 30]],
  [[0.7, 2, 1, 0.6, 11, 300, 820, 1.2, 0, 0.75, 170], [0.3, 0, 2, 0, 12, 150, 120, 2.5, 8, 0.7, 50]],
  [[0.5, 3, 1, 1, 9, 320, 980, 1.2, 0, 0.8, 190], [0.35, 4, 0, 0.6, 40, 130, -20, 2.4, 6, 1, 20], [0.15, 1, 2, 0, 10, 330, 300, 2, 0, 0.6, 50]],
  [[0.6, 6, 2, 0.1, 30, 300, -60, 1.6, 34, 0.85, 40], [0.4, 0, 1, 0, 9, 220, -60, 1.8, 40, 0.9, 30]],
  [[0.5, 5, 2, 0, 22, 210, -70, 2.2, 6, 1, 30], [0.5, 1, 1, 0, 13, 380, -20, 2.6, 0, 0.7, 20]],
  [[0.45, 4, 0, 0.9, 42, 150, -50, 1.8, 22, 1, 20], [0.55, 0, 1, 0, 11, 220, -80, 2.2, 30, 0.95, 20]],
  [[0.6, 5, 1, 0, 15, 200, -30, 2.4, 6, 0.8, 20], [0.4, 0, 2, 0, 8, 200, 0, 2.4, 8, 0.7, 0]],
];
const MAXP = 2600, STRIDE = 19, MAXTEX = 12;
const rnd = (a, b) => a + Math.random() * (b - a);

let live = null, made = 0, software = false;
/** Za preizkus: koliko kontekstov je živih in koliko jih je bilo ustvarjenih. */
export const fxInfo = () => ({ live: live ? 1 : 0, made, fx: live });

/** Cls: podrazred plasti (3D paketek, ui/pack3d.js); isti nadzor konteksta, nastavitve in programskega izrisa. */
export function createFx(Cls = Fx) {
  live?.dispose();
  const plan = fxPlan(loadFx());
  if (!plan || (plan.auto && software)) return null;   // izklopljeno ali programski izris: brez konteksta
  try { const f = new Cls(plan); if (!f.gl) return null; live = f; made++; return f; } catch (e) { console.warn('[arkana] učinki niso na voljo:', e.message); return null; }
}

export class Fx {
  /** Dodatne lastnosti konteksta in izbor senčilnikov (podrazred jih zamenja). */
  static GL = {};
  static PROGRAMS = { impact: [G.QUAD_VS, G.IMPACT_FS], trail: [G.QUAD_VS, G.TRAIL_FS], sigil: [G.QUAD_VS, G.SIGIL_FS], legend: [G.QUAD_VS, G.LEGEND_FS], shard: [G.SHARD_VS, G.SHARD_FS], part: [G.PART_VS, G.PART_FS] };
  constructor({ level = 0, auto = true } = {}) {
    const c = this.cv = document.createElement('canvas');
    c.className = 'ak-fx';
    c.setAttribute('aria-hidden', 'true');
    this.gl = c.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, failIfMajorPerformanceCaveat: auto, ...this.constructor.GL });
    if (!this.gl) return;
    if (auto && isSoftware(renderer(this.gl))) { software = true; this.gl.getExtension('WEBGL_lose_context')?.loseContext(); this.gl = null; return; }
    this.auto = auto;
    this.st = { level, slow: 0, first: 0, lock: false };
    this.t0 = performance.now();
    this.fx = [];
    this.until = 0;
    this.ms = [];
    this.onLost = e => { e.preventDefault(); this.lost = true; this.stop(); };
    this.onBack = () => { if (this.gone) return; try { this.init(); this.lost = false; this.warm(); } catch (e) { this.fail(e); } };
    this.onHide = () => { if (document.hidden) this.stop(); };
    this.onSize = () => { this.sized = false; };
    c.addEventListener('webglcontextlost', this.onLost);
    c.addEventListener('webglcontextrestored', this.onBack);
    document.addEventListener('visibilitychange', this.onHide);
    window.addEventListener('resize', this.onSize);
    try { this.init(); } catch (e) { this.dispose(); throw e; }
    document.body.appendChild(c);
  }

  /** Programi se prevajajo vzporedno (če gonilnik to zna); dokler niso pripravljeni, igra rezerva. */
  init() {
    const gl = this.gl;
    this.par = gl.getExtension('KHR_parallel_shader_compile');
    this.ok = false;
    this.tex = 0;
    const mk = (vs, fs) => {
      const p = gl.createProgram(), sh = [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].map(([t, src]) => { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s); return s; });
      gl.linkProgram(p);
      return { p, sh, u: {} };
    };
    this.pr = Object.fromEntries(Object.entries(this.constructor.PROGRAMS).map(([k, [vs, fs]]) => [k, mk(vs, fs)]));
    this.vao0 = gl.createVertexArray();
    this.vao = gl.createVertexArray();
    this.buf = gl.createBuffer();
    this.data = new Float32Array(MAXP * STRIDE);
    this.head = 0; this.dirty = null;
    gl.bindVertexArray(this.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buf);
    gl.bufferData(gl.ARRAY_BUFFER, this.data.byteLength, gl.DYNAMIC_DRAW);
    [4, 4, 4, 4, 3].reduce((off, n, i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, STRIDE * 4, off * 4); return off + n; }, 0);
    gl.bindVertexArray(null);
    gl.disable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    this.sized = false;
    this.warm();
  }

  /** Do konca prevajanja sprašuje v ozadju: Chrome odgovor pripravi šele po prvem vprašanju za vsak program. */
  warm() {
    clearTimeout(this.wt);
    if (this.gone || this.lost || this.ready) return;
    this.wt = setTimeout(() => this.warm(), 120);
  }
  /** Ali lahko zdaj rišemo (sicer rezerva). */
  get ready() {
    if (this.gone || this.lost || !this.gl || document.hidden) return false;
    if (this.ok) return true;
    const gl = this.gl;
    if (gl.isContextLost()) return false;
    try {
      if (this.par && Object.values(this.pr).filter(P => !gl.getProgramParameter(P.p, this.par.COMPLETION_STATUS_KHR)).length) return false;   // vpraša vse
      for (const k in this.pr) {
        const P = this.pr[k];
        if (!gl.getProgramParameter(P.p, gl.LINK_STATUS)) throw new Error(`${k}: ${P.sh.map(s => gl.getShaderInfoLog(s)).join('') || gl.getProgramInfoLog(P.p)}`);
        P.sh.forEach(s => gl.deleteShader(s)); P.sh = [];
        for (let i = 0, n = gl.getProgramParameter(P.p, gl.ACTIVE_UNIFORMS); i < n; i++) { const u = gl.getActiveUniform(P.p, i).name; P.u[u] = gl.getUniformLocation(P.p, u); }
      }
    } catch (e) { this.fail(e); return false; }
    return this.ok = true;
  }
  fail(e) { console.warn('[arkana] učinki izklopljeni:', e?.message || e); this.dispose(); }
  /** Klic učinka: napaka nikoli ne pride do dvoboja. */
  guard(fn) {
    if (!this.ready) return false;
    try { if (fn() === false) return false; this.run(); return true; } catch (e) { this.fail(e); return false; }
  }

  /* ---------------------------------------------------------- zanka */
  now() { return (performance.now() - this.t0) / 1000; }
  resize() {
    const w = innerWidth, h = innerHeight, q = this.q = quality({ w, h, dpr: devicePixelRatio, level: this.st.level });
    this.w = w; this.h = h;
    const W = Math.max(1, Math.round(w * q.scale)), H = Math.max(1, Math.round(h * q.scale));
    if (this.cv.width !== W || this.cv.height !== H) { this.cv.width = W; this.cv.height = H; }
    this.sized = true;
  }
  run() {
    if (this.raf || this.gone) return;
    this.cv.classList.add('is-on');
    this.last = 0;
    this.raf = requestAnimationFrame(t => this.frame(t));
  }
  stop() {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
    for (const f of this.fx) this.free(f);
    this.fx.length = 0;
    this.until = 0;
    this.data?.fill(0); this.dirty = [0, MAXP];
    this.cv.classList.remove('is-on');
  }
  /** Za podrazred: under(t) riše pod učinki, alive(t) drži zanko, rest(ts, t) = 'skip' (izpusti sličico) ali 'sleep' (počivaj). */
  under() {}
  alive() { return false; }
  rest() { return null; }
  frame(ts) {
    this.raf = 0;
    if (this.gone || this.lost) return;
    try {
      const t = this.now();
      this.fx = this.fx.filter(f => t < f.at + f.dur || this.free(f));
      const idle = !this.fx.length && t > this.until;
      if (idle && !this.alive(t)) { this.draw(t); this.stop(); return; }
      if (this.last) this.measure(ts - this.last);
      if (this.gone) return;
      this.last = ts;
      const z = idle ? this.rest(ts, t) : null;
      if (z === 'sleep') return;
      if (!z) this.draw(t);
      this.raf = requestAnimationFrame(x => this.frame(x));
    } catch (e) { this.fail(e); }
  }
  /** Samodejno: ob prepočasnem risanju manj pik in delcev, na koncu izklop; znižanje si zapomni za to napravo. */
  measure(ms) {
    if (!this.auto || ms > 1000) return;     // ročna izbira ali ustavljen zavihek
    this.ms.push(ms);
    this.sum = (this.sum || 0) + ms;
    if (this.ms.length < 6 || (this.ms.length < 24 && this.sum < 900)) return;   // počasna naprava ne čaka na 24 sličic
    const was = this.st.level, s = this.st = autoStep(this.st, median(this.ms));
    this.ms.length = this.sum = 0;
    if (s.level === was) return;
    rememberLow(s.level);
    if (s.level < 0) { console.info('[arkana] učinki izklopljeni: prepočasna naprava'); this.dispose(); } else this.sized = false;
  }
  free(f) { if (f.tex) { this.gl.deleteTexture(f.tex); f.tex = null; this.tex--; } return false; }

  draw(t) {
    const gl = this.gl;
    if (!this.sized) this.resize();
    gl.viewport(0, 0, this.cv.width, this.cv.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    const sx = scrollX, sy = scrollY;
    this.under(t);
    gl.bindVertexArray(this.vao0);
    let cur = null;
    for (const f of this.fx) {
      const u = (t - f.at) / f.dur;
      if (u < 0 || u >= 1) continue;
      const P = this.pr[f.k], U = P.u;
      if (cur !== P) { gl.useProgram(P.p); gl.uniform2f(U.uView, this.w, this.h); cur = P; }
      const c = PAL[f.el];
      gl.uniform2f(U.uC, f.x - sx, f.y - sy);
      gl.uniform2f(U.uH, f.hw, f.hh);
      gl.uniform1f(U.uR, f.rot || 0);
      gl.uniform1f(U.uT, u);
      gl.uniform1f(U.uSeed, f.seed);
      gl.uniform1i(U.uEl, f.el);
      gl.uniform3fv(U.uA, c[0]); gl.uniform3fv(U.uB, c[1]); gl.uniform3fv(U.uCc, c[2]);
      gl.uniform1f(U.uTime ?? null, t - f.at);
      gl.uniform1f(U.uGain ?? null, f.gain ?? 1);
      gl.uniform1f(U.uAspect ?? null, f.asp ?? 1);
      gl.uniform1f(U.uUnit ?? null, f.unit ?? 1);
      gl.uniform1f(U.uTrap ?? null, f.trap ? 1 : 0);
      if (f.k === 'shard') {
        gl.uniform2f(U.uGrid, f.grid[0], f.grid[1]);
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, f.tex); gl.uniform1i(U.uTex, 0);
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, f.grid[0] * f.grid[1]);
      } else gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    if (t <= this.until) {
      const { p, u } = this.pr.part;
      gl.useProgram(p);
      gl.bindVertexArray(this.vao);
      if (this.dirty) {
        gl.bindBuffer(gl.ARRAY_BUFFER, this.buf);
        gl.bufferSubData(gl.ARRAY_BUFFER, this.dirty[0] * STRIDE * 4, this.data, this.dirty[0] * STRIDE, (this.dirty[1] - this.dirty[0]) * STRIDE);
        this.dirty = null;
      }
      gl.uniform2f(u.uView, this.w, this.h); gl.uniform2f(u.uOff, -sx, -sy); gl.uniform1f(u.uNow, t); gl.uniform1f(u.uPx, this.q.scale);
      gl.drawArrays(gl.POINTS, 0, MAXP);
    }
    gl.bindVertexArray(null);
  }

  /* ---------------------------------------------------------- gradniki (koordinate dokumenta) */
  add(k, x, y, hw, hh, el, delay, dur, extra) {
    if (this.fx.length > 40) return null;
    const f = { k, x: x + scrollX, y: y + scrollY, hw, hh, el, at: this.now() + delay, dur, seed: Math.random() * 40, ...extra };
    this.fx.push(f);
    return f;
  }
  /** n delcev elementa; size = merilo (1 = mesto za karto 90 px), spread = začetni krog, to = kam odletijo, inward = proti sredini. */
  emit(el, x, y, n, { delay = 0, size = 1, speed = 1, slow = 1, spread = 0, box = null, dir = null, cone = 0.8, to = null, inward = 0, over = 0, life = 1 } = {}) {
    if (!this.sized) this.resize();
    const t = this.now() + delay, N = Math.max(1, Math.round(n * this.q.parts)), D = this.data;
    const sz = Math.sqrt(size), sp = speed * size / slow;
    for (let i = 0; i < N; i++) {
      let r = Math.random(), R = RECIPE[el][0];
      for (const c of RECIPE[el]) { if (r < c[0]) { R = c; break; } r -= c[0]; }
      const [, kind, ci, al, s, v, g, drag, swirl, L, up] = R;
      const a = dir == null ? Math.random() * 6.2832 : dir + (Math.random() - 0.5) * 2 * cone, q = Math.sqrt(Math.random());
      let px = x, py = y, V = v * sp * rnd(0.25, 1.15), vx = Math.cos(a) * V, vy = Math.sin(a) * V - up * sp;
      if (box) { px += rnd(-1, 1) * box[0]; py += rnd(-1, 1) * box[1]; } else { px += Math.cos(a) * spread * q; py += Math.sin(a) * spread * q; }
      let tx = 0, ty = 0, pull = 0, lf = L * rnd(0.6, 1.15) * life * slow;
      if (inward) { px = x + Math.cos(a) * inward * rnd(0.7, 1.2); py = y + Math.sin(a) * inward * rnd(0.7, 1.2); vx = -Math.sin(a) * V * 0.5; vy = Math.cos(a) * V * 0.5; tx = x; ty = y; pull = 1; }
      if (to) { tx = to[0]; ty = to[1]; pull = 1; }
      const c = ci < 0 ? [0.12, 0.1, 0.1] : PAL[el][ci], h = this.head, at = t + Math.random() * over;
      D.set([px + scrollX, py + scrollY, vx, vy, at, lf, s * sz * rnd(0.6, 1.3) * 1.5, kind, c[0], c[1], c[2], al, pull ? 0 : g * size / (slow * slow), drag / slow, swirl * sz, Math.random(), tx + scrollX, ty + scrollY, pull], h * STRIDE);
      this.dirty = this.dirty ? [Math.min(this.dirty[0], h), Math.max(this.dirty[1], h + 1)] : [h, h + 1];
      this.head = (h + 1) % MAXP;
      this.until = Math.max(this.until, at + lf);
    }
  }
  burst(el, x, y, R, { delay = 0, slow = 1, quick = false, n = 60, gain = 1, dur = 0.75 } = {}) {
    this.add('impact', x, y, R, R, el, delay, (quick ? 0.34 : dur * slow), { gain });
    this.emit(el, x, y, quick ? n * 0.35 : n, { delay, size: R / 95, spread: R * 0.12, slow, life: quick ? 0.45 : 1 });
  }

  /* ---------------------------------------------------------- vmesnik (elementi DOM → učinek) */
  /** Napad: sled od napadalca do tarče in udarec ob dotiku. k = počasneje (TV). */
  attack(from, to, el, { k = 1, quick = false } = {}) {
    return this.guard(() => {
      const A = box(from), B = box(to);
      if (!A || !B) return false;
      const wide = Math.min(B.w, B.h * 2.2), R = Math.max(46, Math.min(170, Math.max(A.s, wide * 0.5) * 1.25));
      if (quick) { this.burst(el, B.x, B.y, R * 0.9, { delay: 0.07, quick }); return true; }
      const dx = B.x - A.x, dy = B.y - A.y, len = Math.hypot(dx, dy) || 1, ang = Math.atan2(dy, dx), half = Math.max(24, A.s * 0.42), hit = 0.44 * k;
      this.add('trail', A.x + dx / 2, A.y + dy / 2, len / 2 + half * 0.4, half, el, 0, hit / 0.6, { rot: ang, asp: len / (2 * half) });
      this.emit(el, A.x, A.y, 14, { size: A.s / 95, dir: ang, cone: 0.7, slow: k });
      for (let i = 1; i < 6; i++) this.emit(el, A.x + dx * i / 6, A.y + dy * i / 6, 5, { delay: hit * i / 6, size: A.s / 110, spread: half * 0.4, speed: 0.4, slow: k });
      this.burst(el, B.x, B.y, R, { delay: hit, slow: k, n: 75 });
      this.emit(el, B.x, B.y, 26, { delay: hit, size: A.s / 80, dir: ang, cone: 0.6, speed: 1.3, slow: k });
      return true;
    });
  }
  /** Urok ali zanka: krog za karto v sredini mize (44 % višine), nato izstrelek v tarče (ali izbruh). wait = trajanje prikaza (s). */
  spell(targets, el, { trap = false, k = 1, wait = 0.52 } = {}) {
    return this.guard(() => {
      const x = innerWidth / 2, y = innerHeight * 0.44, S = Math.min(innerWidth * 0.46, innerHeight * 0.36, 250), at = wait * 0.55;
      this.add('sigil', x, y, S, S, el, 0, wait * 1.75, { trap });
      this.emit(el, x, y, 46, { inward: S * 0.95, over: wait * 0.35, size: S / 170, life: 0.6, slow: k });
      const T = targets.map(box).filter(Boolean).slice(0, 5);
      for (const B of T) {
        const dx = B.x - x, dy = B.y - y, len = Math.hypot(dx, dy) || 1, half = Math.max(24, B.s * 0.4), go = wait * 0.45;
        this.add('trail', x + dx / 2, y + dy / 2, len / 2 + half * 0.4, half, el, at, go / 0.6, { rot: Math.atan2(dy, dx), asp: len / (2 * half) });
        this.burst(el, B.x, B.y, Math.max(50, B.s * 1.1), { delay: at + go, slow: k, n: 55 });
      }
      if (!T.length) { this.add('impact', x, y, S * 1.05, S * 1.05, el, at, 0.8 * k, { gain: 0.8 }); this.emit(el, x, y, 60, { delay: at, size: S / 120, spread: S * 0.5, slow: k }); }
      return true;
    });
  }
  /** Prihod bitja: krog pod karto in izbruh elementa; legenda: zatemnitev, zbiranje, steber in udarni val. */
  summon(card, el, { legend = false, k = 1, quick = false } = {}) {
    return this.guard(() => {
      const B = box(card);
      if (!B) return false;
      const R = Math.max(44, B.s * 1.15);
      if (quick) { this.burst(el, B.x, B.y, R, { quick, gain: 0.7 }); return true; }
      if (!legend) {
        this.add('sigil', B.x, B.y, R * 1.12, R * 1.12, el, 0, 0.95 * k, { gain: 0.6 });
        this.burst(el, B.x, B.y, R * 1.15, { delay: 0.17 * k, slow: k, n: 45, gain: 0.7 });
        return true;
      }
      const dur = 1.6 * k, hit = dur * 0.3, hw = Math.max(B.x, innerWidth - B.x), hh = Math.max(B.y, innerHeight - B.y);
      this.add('legend', B.x, B.y, hw, hh, el, 0, dur, { asp: hw / hh, unit: B.s * 0.62 / hh });
      this.add('sigil', B.x, B.y, R * 2.1, R * 2.1, el, 0, dur * 0.95, { gain: 1.2 });
      this.emit(el, B.x, B.y, 90, { inward: R * 2.6, over: hit * 0.6, size: B.s / 80, life: 0.45, slow: k });
      this.burst(el, B.x, B.y, R * 2.3, { delay: hit, slow: k, n: 170, dur: 1.05 });
      this.emit(el, B.x, B.y + B.s * 0.4, 110, { delay: hit, box: [B.s * 0.7, B.s * 0.3], over: 0.6 * k, size: B.s / 75, dir: -Math.PI / 2, cone: 0.35, speed: 1.5, slow: k });
      return true;
    });
  }
  /** Razpad karte: slika karte se razleti po elementu, delci odletijo proti Pozabi. DOM karta se skrije. */
  shatter(card, el, { grave = null, k = 1, quick = false } = {}) {
    return this.guard(() => {
      const B = box(card);
      if (!B || this.tex >= MAXTEX) return false;
      if (!this.sized) this.resize();
      const src = cardPicture(card, this.q.phone ? 96 : 150), gl = this.gl, tex = gl.createTexture();
      this.tex++;
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
      for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b);
      const m = matrixOf(card), g = el === 2 ? this.q.grid.map(v => Math.round(v * 0.6)) : this.q.grid;
      const f = this.add('shard', B.x, B.y, card.offsetWidth / 2 * m.s, card.offsetHeight / 2 * m.s, el, 0, quick ? 0.38 : 0.95 * k, { rot: m.r, grid: g, tex });
      if (!f) { gl.deleteTexture(tex); this.tex--; return false; }
      const hb = [B.w * 0.42, B.h * 0.42], G2 = grave && box(grave);
      this.emit(el, B.x, B.y, quick ? 18 : 60, { box: hb, over: quick ? 0.08 : 0.3 * k, size: B.s / 100, speed: 0.55, slow: k, life: quick ? 0.45 : 1 });
      if (G2 && !quick) this.emit(el, B.x, B.y, 22, { box: hb, delay: 0.16 * k, over: 0.2 * k, size: B.s / 110, speed: 0.6, to: [G2.x, G2.y], slow: k, life: 0.9 });
      card.style.visibility = 'hidden';
      return true;
    });
  }
  /** Majhen odziv na mestu (škoda, zdravljenje, prebujenje). up = delci se dvigajo. */
  pulse(at, el, { k = 1, up = false, quick = false } = {}) {
    return this.guard(() => {
      const B = box(at);
      if (!B) return false;
      const w = Math.min(B.w, 150) * 0.5;
      if (!up) this.add('impact', B.x, B.y, Math.max(40, w * 1.1), Math.max(40, w * 1.1), el, 0, quick ? 0.3 : 0.55 * k, { gain: 0.75 });
      this.emit(el, B.x, B.y, quick ? 8 : 26, up ? { box: [w, B.h * 0.3], dir: -Math.PI / 2, cone: 0.25, over: 0.25 * k, speed: 0.7, slow: k } : { spread: 10, slow: k, speed: 0.8, life: quick ? 0.5 : 0.8 });
      return true;
    });
  }

  dispose() {
    if (this.gone) return;
    this.gone = true;
    cancelAnimationFrame(this.raf);
    clearTimeout(this.wt);
    this.raf = 0;
    this.cv.removeEventListener('webglcontextlost', this.onLost);
    this.cv.removeEventListener('webglcontextrestored', this.onBack);
    document.removeEventListener('visibilitychange', this.onHide);
    window.removeEventListener('resize', this.onSize);
    try { this.gl.getExtension('WEBGL_lose_context')?.loseContext(); } catch { /* že izgubljen */ }   // sprosti vse vire takoj
    this.cv.width = this.cv.height = 1;
    this.cv.remove();
    this.fx = []; this.data = null; this.gl = null;
    if (live === this) live = null;
  }
}

/* ------------------------------------------------------------ DOM → podatki */
/** Ime izrisovalnika (Chrome pravo ime pove le z razširitvijo). */
function renderer(gl) {
  const r = String(gl.getParameter(gl.RENDERER) || ''), x = /^webkit/i.test(r) && gl.getExtension('WEBGL_debug_renderer_info');
  return x ? gl.getParameter(x.UNMASKED_RENDERER_WEBGL) : r;
}
/** Središče, velikost in s = krajša stranica elementa na zaslonu (null = ni viden). */
function box(el) {
  let r = el?.getBoundingClientRect?.();
  if (r && (r.width < 2 || r.height < 2)) r = el.closest?.('.ak-slot')?.getBoundingClientRect();   // karta je sredi obrata
  if (!r || r.width < 2 || r.height < 2) return null;
  return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height, s: Math.min(r.width, r.height) };
}
/** Zasuk in merilo iz CSS transform (bitje v obrambi leži). */
function matrixOf(el) {
  const m = /^matrix\(([^)]+)\)/.exec(getComputedStyle(el).transform);
  if (!m) return { r: 0, s: 1 };
  const [a, b] = m[1].split(',').map(Number);
  return { r: Math.atan2(b, a), s: Math.hypot(a, b) || 1 };
}
/** Slika karte iz tega, kar je v DOM: okvir v barvah elementa, že naložena ilustracija, ime in vrednosti. Hrbet ostane hrbet. */
function cardPicture(card, W) {
  const cv = document.createElement('canvas'), ow = card.offsetWidth || 1, k = W / ow;
  cv.width = W; cv.height = Math.round((card.offsetHeight || ow * 1.4) * k);
  const c = cv.getContext('2d'), H = cv.height, st = getComputedStyle(card), v = n => st.getPropertyValue(n).trim() || '#555';
  c.beginPath(); c.roundRect(0, 0, W, H, W * 0.07); c.clip();
  const back = card.classList.contains('ak-back'), g = c.createLinearGradient(W, 0, 0, H);
  g.addColorStop(0, back ? '#5a3fa0' : v('--f2')); g.addColorStop(0.7, back ? '#1a1030' : v('--f1'));
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  c.lineWidth = W * 0.03;
  if (back) {
    c.strokeStyle = '#e8d8ff'; c.beginPath(); c.arc(W / 2, H / 2, W * 0.27, 0, 7); c.stroke();
    c.strokeStyle = 'rgba(201,165,255,.7)'; c.strokeRect(W * 0.06, W * 0.06, W * 0.88, H - W * 0.12);
    return cv;
  }
  const rect = el => { let x = 0, y = 0; for (let e = el; e && e !== card; e = e.offsetParent) { x += e.offsetLeft; y += e.offsetTop; } return [x * k, y * k, el.offsetWidth * k, el.offsetHeight * k]; };
  const art = card.querySelector('.ak-art'), img = card.querySelector('.ak-artimg');
  if (art) {
    const [x, y, w, h] = rect(art);
    c.fillStyle = v('--f1'); c.fillRect(x, y, w, h);
    if (img?.complete && img.naturalWidth) {
      const s = Math.max(w / img.naturalWidth, h / img.naturalHeight), sw = w / s, sh = h / s;
      c.drawImage(img, (img.naturalWidth - sw) / 2, (img.naturalHeight - sh) / 2, sw, sh, x, y, w, h);
    }
    c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = W * 0.012; c.strokeRect(x, y, w, h);
  }
  c.textAlign = 'center'; c.textBaseline = 'middle';
  for (const el of card.querySelectorAll('.ak-head, .ak-stats > span')) {
    const [x, y, w, h] = rect(el);
    c.fillStyle = 'rgba(0,0,0,.45)'; c.fillRect(x, y, w, h);
    c.fillStyle = '#fff'; c.font = `700 ${Math.max(6, h * 0.55)}px sans-serif`;
    c.fillText((el.querySelector('.ak-name') || el).textContent.trim(), x + w / 2, y + h / 2, w * 0.94);
  }
  return cv;
}
