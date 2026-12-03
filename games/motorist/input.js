/* =====================================================================
   MOTORIST — input.js: tipkovnica, dotik (multitouch), gamepad in neobvezen nagib telefona.
   read() → { throttle, brake, lean } · onAction(ime): 'reset' | 'restart' | 'pause'
   ===================================================================== */
const KEYS = {
  ArrowUp: 'throttle', KeyW: 'throttle', ArrowDown: 'brake', KeyS: 'brake',
  ArrowLeft: 'back', KeyA: 'back', ArrowRight: 'fwd', KeyD: 'fwd',
};
const ACTIONS = { KeyR: 'reset', Backspace: 'restart', Enter: 'restart', Escape: 'pause', KeyP: 'pause' };

export class Input {
  constructor({ onAction = () => {}, buttons = [] } = {}) {
    this.on = false;
    this.onAction = onAction;
    this.keys = new Set();
    this.touch = new Map();          // pointerId → ime vhoda
    this.tilt = { on: false, gamma: 0, beta: 0, zero: null };
    this.pad = {};
    this.buttons = buttons;          // elementi z data-in
    addEventListener('keydown', e => {
      if (!this.on || e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|SELECT|TEXTAREA)$/.test(e.target?.tagName)) return;
      if (KEYS[e.code]) { e.preventDefault(); this.keys.add(KEYS[e.code] + ':' + e.code); return; }
      const a = ACTIONS[e.code];
      if (a && (e.repeat || this.onAction(a) !== false)) e.preventDefault();   // false = tipka pripada gumbu v meniju
    });
    addEventListener('keyup', e => { if (KEYS[e.code]) this.keys.delete(KEYS[e.code] + ':' + e.code); });
    addEventListener('blur', () => this.clear());
    addEventListener('deviceorientation', e => { this.tilt.gamma = e.gamma || 0; this.tilt.beta = e.beta || 0; this.tilt.ok = e.gamma != null; });
    for (const b of buttons) {
      const set = (e, v) => {
        e.preventDefault();
        if (v) { this.touch.set(e.pointerId, b.dataset.in); try { b.setPointerCapture(e.pointerId); } catch { /* sintetični dogodek */ } } else this.touch.delete(e.pointerId);
        this._paint();
      };
      b.addEventListener('pointerdown', e => set(e, true));
      for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(n, e => set(e, false));
      // palec lahko zdrsne z enega gumba na sosednjega
      b.addEventListener('pointermove', e => {
        if (!this.touch.has(e.pointerId)) return;
        const t = buttons.find(q => { const r = q.getBoundingClientRect(); return e.clientX >= r.left - 6 && e.clientX <= r.right + 6 && e.clientY >= r.top - 6 && e.clientY <= r.bottom + 6; });
        if (t && t.dataset.in !== this.touch.get(e.pointerId)) { this.touch.set(e.pointerId, t.dataset.in); this._paint(); }
      });
      b.addEventListener('contextmenu', e => e.preventDefault());
    }
  }
  _paint() { const on = new Set(this.touch.values()); for (const b of this.buttons) b.classList.toggle('on', on.has(b.dataset.in)); }
  clear() { this.keys.clear(); this.touch.clear(); this._paint(); }
  calibrate() { this.tilt.zero = null; }
  async enableTilt() {
    try {
      const D = window.DeviceOrientationEvent;
      if (!D) return false;
      if (typeof D.requestPermission === 'function' && (await D.requestPermission()) !== 'granted') return false;
      this.tilt.on = true; this.tilt.zero = null;
      return true;
    } catch { return false; }
  }
  _tilt() {
    if (!this.tilt.on || !this.tilt.ok) return 0;
    const a = screen.orientation?.angle ?? 0;
    const v = a === 90 ? this.tilt.beta : a === 270 || a === -90 ? -this.tilt.beta : this.tilt.gamma;
    if (this.tilt.zero == null) this.tilt.zero = v;
    const d = v - this.tilt.zero;
    return Math.abs(d) < 4 ? 0 : Math.max(-1, Math.min(1, (d - Math.sign(d) * 4) / 18));
  }
  /** Gamepad (standardna razporeditev): RT plin, LT zavora, leva palica nagib, A plin, B vrnitev, Start pavza. */
  _pad() {
    let p = null;
    try { p = [...(navigator.getGamepads?.() || [])].find(Boolean); } catch { /* ni podprto */ }
    if (!p) return null;
    const b = i => !!p.buttons[i]?.pressed, ax = Math.abs(p.axes[0] || 0) < 0.18 ? 0 : p.axes[0];
    for (const [i, a] of [[1, 'reset'], [3, 'restart'], [9, 'pause']]) { if (b(i) && !this.pad[i]) this.onAction(a); this.pad[i] = b(i); }
    return { throttle: (p.buttons[7]?.value || 0) > 0.25 || b(0), brake: (p.buttons[6]?.value || 0) > 0.25 || b(2), lean: ax || (b(15) ? 1 : 0) - (b(14) ? 1 : 0) };
  }
  read() {
    const has = k => [...this.keys].some(q => q.startsWith(k + ':')) || [...this.touch.values()].includes(k);
    const pad = this._pad();
    const lean = (has('fwd') ? 1 : 0) - (has('back') ? 1 : 0);
    return { throttle: has('throttle') || !!pad?.throttle ? 1 : 0, brake: has('brake') || !!pad?.brake ? 1 : 0, lean: lean || pad?.lean || this._tilt() };
  }
}
