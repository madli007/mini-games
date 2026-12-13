/* =====================================================================
   KAZINO — izris kolutov (DOM + SVG). Ne pozna pravil: dobi mrežo in jo
   pokaže. Velikost mreže pride iz cfg.cols / cfg.rows (5×3, 5×4, 6×5 …).
   Zaporedje teče na setTimeout, animacije so le okras (skrit zavihek ne obvisi).
   ===================================================================== */
import { THEMES, DEFS } from './themes.js';
import { applySymbols, tallArt } from './art.js';

const FILL = 12;          // simbolov v vrteči zanki
const sleep = ms => new Promise(r => setTimeout(r, ms));
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export class Reels {
  /** @param {HTMLElement} root @param {Object} cfg @param {string} themeId */
  constructor(root, cfg, themeId) {
    this.cfg = cfg;
    this.theme = THEMES[themeId];
    this.fast = false;
    this.hurry = false;
    this.mode = 'base';
    root.style.setProperty('--cols', cfg.cols);
    root.style.setProperty('--rows', cfg.rows);
    root.innerHTML = `<svg class="kz-defs" aria-hidden="true"><defs>${DEFS}
      ${this.theme.symbols.map((s, i) => `<symbol id="kzs-${i}" viewBox="0 0 100 100">${s}</symbol>`).join('')}
      <symbol id="kzs-tall" viewBox="0 0 100 300" preserveAspectRatio="none">${this.theme.tall}</symbol></defs></svg>
      <div class="kz-grid" role="img" aria-label="Mreža avtomata">
        ${Array.from({ length: cfg.cols }, () => '<div class="kz-reel"><div class="kz-strip"></div><div class="kz-over"></div></div>').join('')}
        <svg class="kz-lines" viewBox="0 0 ${cfg.cols * 100} ${cfg.rows * 100}" preserveAspectRatio="none" aria-hidden="true"></svg>
      </div>`;
    this.el = root.querySelector('.kz-grid');
    this.reels = [...root.querySelectorAll('.kz-reel')];
    this.svg = root.querySelector('.kz-lines');
    this.defs = root.querySelector('.kz-defs defs');
    this.tallUrl = null;
    this.grid = this.randomGrid();
    this.reels.forEach((_, c) => this._rest(c, this.grid[c]));
    this.applyArt();
  }

  /** AI slike simbolov in razširjenega wilda (ali nazaj na SVG, če so izklopljene). */
  async applyArt() {
    applySymbols(this.defs, this.theme, this.cfg.symbols);
    this.tallUrl = await tallArt(this.theme, this.cfg.symbols[this.cfg.wild]);
    for (const r of this.reels) { const over = r.lastElementChild; if (over.querySelector('.kz-tall')) over.innerHTML = this._tall(); }
  }

  static icon(i) { return `<svg viewBox="0 0 100 100" aria-hidden="true"><use href="#kzs-${i}"/></svg>`; }
  _cell(s) { return `<div class="kz-cell" data-s="${s}">${Reels.icon(s)}</div>`; }
  _strip(c) { return this.reels[c].firstElementChild; }
  _random(c) {
    const s = (this.cfg.strips[this.mode] || this.cfg.strips.base)[c];
    return s[Math.floor(Math.random() * s.length)];   // samo okras med vrtenjem
  }

  /** Okrasna začetna mreža brez posebnih simbolov. */
  randomGrid() {
    const plain = this.cfg.symbols.map((_, i) => i).filter(i => this.cfg.pays[i]?.length && i !== this.cfg.wild);
    return Array.from({ length: this.cfg.cols }, () => Array.from({ length: this.cfg.rows }, () => plain[Math.floor(Math.random() * plain.length)]));
  }

  _rest(c, col) {
    const st = this._strip(c);
    st.getAnimations?.().forEach(a => a.cancel());
    st.classList.remove('spin');
    st.innerHTML = col.map(s => this._cell(s)).join('');
  }

  /** Lepljivi wildi: prekrijejo kolute, dokler jih ne odstranimo. */
  setSticky(cells = []) {
    const R = this.cfg.rows;
    this.reels.forEach((el, c) => {
      const rows = cells.filter(i => Math.floor(i / R) === c).map(i => i % R);
      const over = el.lastElementChild;
      const key = rows.join();
      over.className = 'kz-over' + (rows.length ? ' sticky' : '');
      if (over.dataset.key === key) return;
      over.dataset.key = key;
      over.innerHTML = rows.length === R ? this._tall()
        : rows.map(r => `<div class="kz-cell" style="position:absolute;top:calc(${r} * 100% / ${R});height:calc(100% / ${R});left:0;right:0">${Reels.icon(this.cfg.wild)}</div>`).join('');
    });
  }
  _tall() {
    if (this.tallUrl) return `<div class="kz-tall kz-tall--art" style="background-image:url('${this.tallUrl}')"><svg viewBox="0 0 100 300" preserveAspectRatio="none" aria-hidden="true">${this.theme.artTall || ''}</svg></div>`;
    return '<svg class="kz-tall" viewBox="0 0 100 300" preserveAspectRatio="none" aria-hidden="true"><use href="#kzs-tall"/></svg>';
  }

  /** Začni vrteti vse kolute (dokler ne pride izid). */
  start() {
    this.clear();
    this.hurry = false;
    this.startedAt = performance.now();
    this.reels.forEach((el, c) => {
      const st = this._strip(c);
      const syms = Array.from({ length: FILL }, () => this._random(c));
      st.innerHTML = [...syms, ...syms.slice(0, this.cfg.rows)].map(s => this._cell(s)).join('');
      if (reduced()) return;
      st.classList.add('spin');
      const h = 100 / this.cfg.rows * FILL;      // % višine koluta
      st.animate([{ transform: `translateY(-${h}%)` }, { transform: 'translateY(0)' }], { duration: this.fast ? 480 : 620, iterations: Infinity });
    });
  }

  /**
   * Ustavi kolute od leve proti desni.
   * @param {number[][]} raw izžrebana mreža
   * @param {{onStop?:(c:number, scatters:number)=>void, onTension?:(c:number)=>void}} [cb]
   */
  async land(raw, { onStop, onTension } = {}) {
    const quick = () => this.hurry || this.fast || reduced();
    const min = quick() ? 150 : 550;
    const spent = performance.now() - this.startedAt;
    if (spent < min) await sleep(min - spent);
    const need = this.cfg.features.find(f => f.type === 'freeSpins')?.min || 3;
    let sc = 0;
    for (let c = 0; c < this.cfg.cols; c++) {
      // napetost: samo, če res manjka en scatter in je na zadnjem kolutu še možen
      const tense = c === this.cfg.cols - 1 && sc === need - 1 && !this.fast && !this.hurry;
      if (tense) { this.reels[c].classList.add('tense'); onTension?.(c); await sleep(reduced() ? 300 : 1100); }
      this._land(c, raw[c], quick());
      sc += raw[c].filter((s, r) => s === this.cfg.scatter && !this._covered(c, r)).length;
      await sleep(quick() ? 60 : 210);
      this.reels[c].classList.remove('tense');
      onStop?.(c, raw[c].includes(this.cfg.scatter) && !this._covered(c, raw[c].indexOf(this.cfg.scatter)) ? sc : 0);
    }
    await sleep(quick() ? 60 : 180);
    this.grid = raw.map(col => col.slice());
  }
  _covered(c, r) { return (this.reels[c].lastElementChild.dataset.key || '').split(',').includes(String(r)); }

  _land(c, col, quick) {
    const st = this._strip(c);
    st.getAnimations?.().forEach(a => a.cancel());
    st.classList.remove('spin');
    if (reduced()) { this._rest(c, col); return; }
    const pad = quick ? 3 : 6;
    st.innerHTML = [...col, ...Array.from({ length: pad }, () => this._random(c))].map(s => this._cell(s)).join('');
    const h = 100 / this.cfg.rows * pad;
    st.animate([{ transform: `translateY(-${h}%)` }, { transform: 'translateY(0)' }],
      { duration: quick ? 140 : 340, easing: 'cubic-bezier(.2,.85,.35,1.12)' });
    setTimeout(() => { while (st.children.length > this.cfg.rows) st.lastElementChild.remove(); }, quick ? 150 : 360);
  }

  /** Zlatorog skoči čez cel kolut. */
  async expand(c) {
    const over = this.reels[c].lastElementChild;
    over.dataset.key = Array.from({ length: this.cfg.rows }, (_, r) => r).join();
    over.className = 'kz-over jump';
    over.innerHTML = this._tall();
    await sleep(this.fast || reduced() ? 200 : 620);
  }

  /** Pokaži končno mrežo (po razširitvah). */
  show(grid) { this.grid = grid.map(c => c.slice()); grid.forEach((col, c) => this._rest(c, col)); }

  clear() {
    this.svg.innerHTML = '';
    this.el.classList.remove('dim');
    this.el.querySelectorAll('.hit').forEach(x => x.classList.remove('hit'));
    this.reels.forEach(r => r.classList.remove('tense'));
  }

  _mark(c, r) {
    this._strip(c).children[r]?.classList.add('hit');
    if (this._covered(c, r)) this.reels[c].lastElementChild.classList.add('hit');
  }

  /** Osvetli dobitne linije (idx = le ena; −1 = vse). */
  highlight(lines, cells = [], idx = -1) {
    this.clear();
    const list = idx < 0 ? lines : [lines[idx]];
    if (!list.length && !cells.length) return;
    this.el.classList.add('dim');
    let svg = '';
    for (const l of list) {
      const path = this.cfg.lines[l.line];
      for (let c = 0; c < l.n; c++) this._mark(c, path[c]);
      const col = this.theme.lines[l.line % this.theme.lines.length];
      svg += `<polyline points="${path.map((r, c) => `${c * 100 + 50},${r * 100 + 50}`).join(' ')}" stroke="${col}"/>`;
    }
    if (idx < 0) for (const i of cells) this._mark(Math.floor(i / this.cfg.rows), i % this.cfg.rows);
    this.svg.innerHTML = svg;
  }
}
