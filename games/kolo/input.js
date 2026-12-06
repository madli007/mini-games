/* =====================================================================
   KAMNITO KOLO — vnos → maska (FAST=1, SLOW=2, JUMP=4, DUCK=8).
   Tipke: → / D plin, ← / A zavora, ↑ / W / preslednica skok, ↓ / S sklon.
   Telefon: štirje veliki gumbi (◀ zavora, ▶ plin, SKOK, SKLON; drži), več prstov hkrati.
   Kratek pritisk skoka se zapomni do naslednjega koraka (latch). Neobvezno igralni plošček.
   ===================================================================== */
import { IN } from './sim.js';

const KEYS = {
  ArrowRight: IN.FAST, KeyD: IN.FAST, ArrowLeft: IN.SLOW, KeyA: IN.SLOW,
  ArrowUp: IN.JUMP, KeyW: IN.JUMP, Space: IN.JUMP, ArrowDown: IN.DUCK, KeyS: IN.DUCK,
};

/**
 * @param {{ buttons: { [bit: number]: HTMLElement } }} o — gumbi na zaslonu (bit → element)
 */
export function createInput({ buttons = {} } = {}) {
  let keys = 0, latch = 0, touch = 0, active = true, touchMode = false;
  const held = new Map();        // pointerId → bit
  const onKey = down => e => {
    const b = KEYS[e.code];
    if (!b || !active) return;
    if (e.target && /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)) return;
    e.preventDefault();
    touchMode = false;
    if (down) { if (!e.repeat) latch |= b; keys |= b; } else keys &= ~b;
  };
  const kd = onKey(true), ku = onKey(false);
  const recalc = () => { touch = 0; for (const b of held.values()) touch |= b; for (const [bit, el] of Object.entries(buttons)) el?.classList.toggle('is-down', !!(touch & +bit)); };
  const clear = () => { keys = 0; latch = 0; held.clear(); recalc(); };
  addEventListener('keydown', kd); addEventListener('keyup', ku); addEventListener('blur', clear);

  const offs = [];
  for (const [bitS, el] of Object.entries(buttons)) {
    if (!el) continue;
    const bit = +bitS;
    const down = e => {
      e.preventDefault();
      if (!active) return;
      touchMode = true;
      try { el.setPointerCapture(e.pointerId); } catch { /* */ }
      held.set(e.pointerId, bit); latch |= bit; recalc();
    };
    const up = e => { if (held.get(e.pointerId) === bit) { held.delete(e.pointerId); recalc(); } };
    const ctx = e => e.preventDefault();
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('lostpointercapture', up);
    el.addEventListener('contextmenu', ctx);
    offs.push(() => {
      el.removeEventListener('pointerdown', down); el.removeEventListener('pointerup', up);
      el.removeEventListener('pointercancel', up); el.removeEventListener('lostpointercapture', up); el.removeEventListener('contextmenu', ctx);
    });
  }

  let padPrev = 0;
  function pad() {
    const gp = typeof navigator !== 'undefined' && navigator.getGamepads ? [...navigator.getGamepads()].find(Boolean) : null;
    if (!gp) return 0;
    let m = 0;
    const ax = gp.axes[0] || 0, ay = gp.axes[1] || 0, b = i => gp.buttons[i]?.pressed;
    if (ax < -0.4 || b(14)) m |= IN.SLOW; if (ax > 0.4 || b(15)) m |= IN.FAST;
    if (ay > 0.5 || b(13) || b(1)) m |= IN.DUCK;
    if (b(0) || b(12) || b(2)) m |= IN.JUMP;
    latch |= m & ~padPrev;
    padPrev = m;
    return m;
  }

  return {
    /** Maska za ta korak. */
    mask() {
      if (!active) return 0;
      const m = keys | touch | latch | pad();
      latch = 0;
      return m;
    },
    get touch() { return touchMode; },
    setActive(v) { active = v; if (!v) clear(); },
    clear,
    destroy() {
      removeEventListener('keydown', kd); removeEventListener('keyup', ku); removeEventListener('blur', clear);
      for (const f of offs) f();
      clear();
    },
  };
}
