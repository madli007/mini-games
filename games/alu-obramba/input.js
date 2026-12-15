/* =====================================================================
   ALU OBRAMBA — input.js: dotik, miška in tipke → ukazi simulacije.
   Dotik: kartica → polje. Miška: tudi vlečenje kartice na polje. Ingoti: tap ali
   poteg čez več njih. Tipke: 1–9, 0 kartice, R odstranjevalec,
   P/Esc pavza, F hitrost.
   ===================================================================== */
export class Input {
  /**
   * @param {HTMLCanvasElement} cv
   * @param {{state:()=>any, view:()=>any, dropPos:(d:any)=>{x:number,y:number}, send:(c:any)=>void,
   *   onPause:()=>void, onSpeed:()=>void, onSelect:()=>void, onAny:()=>void, active:()=>boolean}} h
   */
  constructor(cv, h) {
    this.cv = cv; this.h = h;
    this.sel = null;          // { u, i } izbrana kartica (i = mesto na karticah ali traku)
    this.remove = false; this.hover = null; this.ghost = null;
    this.down = false; this.got = new Set();
    cv.addEventListener('pointerdown', e => this.onDown(e));
    cv.addEventListener('pointermove', e => this.onMove(e));
    window.addEventListener('pointerup', e => this.onUp(e));
    window.addEventListener('pointercancel', () => this.cancel());
    window.addEventListener('pointermove', e => { if (this.drag) this.dragMove(e); });
    cv.addEventListener('pointerleave', () => { if (!this.drag) this.hover = null; });
    cv.addEventListener('contextmenu', e => { e.preventDefault(); this.clear(); });
    window.addEventListener('keydown', e => this.onKey(e));
  }

  reset() { this.sel = null; this.remove = false; this.hover = this.ghost = this.drag = null; this.down = false; this.got.clear(); }
  clear() { this.sel = null; this.remove = false; this.ghost = null; this.h.onSelect(); }
  cancel() { this.down = false; this.drag = null; this.ghost = null; }

  pt(e) { const b = this.cv.getBoundingClientRect(); return { x: e.clientX - b.left, y: e.clientY - b.top }; }
  list() { const st = this.h.state(); return st ? (st.L.belt ? st.belt : st.cards.map(c => c.u)) : []; }

  /** Izberi kartico (ponoven klik jo odloži). */
  pick(i) {
    const u = this.list()[i];
    if (!u) return;
    this.h.onAny();
    this.remove = false;
    this.sel = this.sel && this.sel.i === i ? null : { u, i };
    this.h.onSelect(this.sel);
  }
  toggleRemove() { this.sel = null; this.remove = !this.remove; this.h.onAny(); this.h.onSelect(); }

  /** Klik na kartico z miško začne tudi vlečenje. */
  cardDown(i, e) {
    if (e.pointerType === 'mouse' && e.button === 0) this.drag = { i, x: e.clientX, y: e.clientY, on: false, was: this.sel?.i === i };
  }
  dragMove(e) {
    const d = this.drag;
    if (!d.on) {
      if (Math.hypot(e.clientX - d.x, e.clientY - d.y) < 10) return;
      d.on = true;
      const u = this.list()[d.i]; if (!u) { this.drag = null; return; }
      this.remove = false; this.sel = { u, i: d.i }; this.h.onSelect(this.sel);
    }
    this.ghost = this.pt(e); this.hover = this.h.view().pick(this.ghost.x, this.ghost.y);
  }

  onUp(e) {
    this.down = false;
    const d = this.drag; this.drag = null; this.ghost = null;
    if (!d || !d.on) return;
    this.skipClick = true; setTimeout(() => { this.skipClick = false; }, 0);
    const p = this.pt(e), q = this.h.view().pick(p.x, p.y);
    if (q) this.place(q); else this.clear();
  }

  place(q) {
    const st = this.h.state();
    if (!this.sel) return;
    this.h.send(st.L.belt ? { t: 'postavi', i: this.sel.i, r: q.r, c: q.c } : { t: 'postavi', u: this.sel.u, r: q.r, c: q.c });
  }

  onDown(e) {
    if (!this.h.active()) return;
    e.preventDefault();
    this.h.onAny();
    if (e.button > 0) return;
    const p = this.pt(e), q = this.h.view().pick(p.x, p.y);
    this.down = true; this.got.clear();
    if (this.collect(p)) return;                 // ingot ima prednost pred postavljanjem
    if (!q) { if (this.sel || this.remove) this.clear(); return; }
    if (this.remove) { this.h.send({ t: 'odstrani', r: q.r, c: q.c }); this.remove = false; this.h.onSelect(); this.down = false; return; }
    if (this.sel) { this.place(q); this.down = false; }
  }
  onMove(e) {
    if (this.drag) return;
    const p = this.pt(e);
    this.hover = e.pointerType === 'mouse' ? this.h.view()?.pick(p.x, p.y) : null;
    if (this.h.active() && (this.down || (e.pointerType === 'mouse' && !this.sel && !this.remove && e.buttons === 1))) this.collect(p);
  }

  /** Poberi ingote pod prstom (cilj vsaj 48 px). */
  collect(p) {
    const st = this.h.state(); if (!st) return false;
    const R = Math.max(28, this.h.view().size * 0.36);
    const ids = [];
    for (const d of st.drops) { if (this.got.has(d.id)) continue; const q = this.h.dropPos(d); if (Math.hypot(q.x - p.x, q.y - p.y) <= R) { ids.push(d.id); this.got.add(d.id); } }
    if (ids.length) this.h.send({ t: 'poberi', ids });
    return ids.length > 0;
  }

  onKey(e) {
    if (e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|SELECT|TEXTAREA)$/.test(e.target?.tagName) || document.querySelector('.mg-modal-back')) return;
    const st = this.h.state();
    if (!st) return;
    const k = e.key.toLowerCase();
    if (k === 'p' || k === 'escape') {
      e.preventDefault();
      if (k === 'escape' && (this.sel || this.remove)) this.clear(); else this.h.onPause();
      return;
    }
    if (!this.h.active()) return;
    if (/^[0-9]$/.test(k)) { e.preventDefault(); this.pick(k === '0' ? 9 : +k - 1); }
    else if (k === 'r') this.toggleRemove();
    else if (k === 'f') this.h.onSpeed();
  }
}
