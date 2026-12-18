/* =====================================================================
   JAMAR — vnos → maska (LEFT 1, RIGHT 2, UP 4, DOWN 8, JUMP 16, ATTACK 32): tipkovnica, dotik, igralni plošček.
   Kratek pritisk se zapomni do naslednjega koraka (latch). Na križu prst lahko zdrsne med smermi brez dvigovanja.
   ===================================================================== */
import { IN } from './player.js';

const KEYS = {
  ArrowLeft: IN.LEFT, KeyA: IN.LEFT, ArrowRight: IN.RIGHT, KeyD: IN.RIGHT, ArrowUp: IN.UP, KeyW: IN.UP, ArrowDown: IN.DOWN, KeyS: IN.DOWN,
  Space: IN.JUMP, KeyZ: IN.JUMP, KeyY: IN.JUMP, KeyK: IN.JUMP, KeyX: IN.ATTACK, KeyJ: IN.ATTACK, ControlLeft: IN.ATTACK, ControlRight: IN.ATTACK,
};
const DIRS = IN.LEFT | IN.RIGHT | IN.UP | IN.DOWN;

/**
 * buttons: { [bit]: element }; upJump: () => bool (»↑ je skok«: ↑ skoči, razen na lijani; climb: () => bool pove, ali je lijana blizu).
 */
export function createInput({ buttons = {}, upJump = () => false, climb = () => false } = {}) {
  let keys = 0, latch = 0, active = true, padPrev = 0;
  const held = new Map();            // pointerId → bit
  const list = Object.entries(buttons).filter(([, el]) => el).map(([b, el]) => [+b, el]);
  const touch = () => { let m = 0; for (const b of held.values()) m |= b; return m; };
  const paint = () => { const m = touch(); for (const [b, el] of list) el.classList.toggle('is-down', !!(m & b)); };
  const clear = () => { keys = latch = 0; held.clear(); paint(); };
  const key = down => e => {
    const b = KEYS[e.code];
    if (!b || !active || (e.target && /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName))) return;
    e.preventDefault();
    if (down) { if (!e.repeat) latch |= b; keys |= b; } else keys &= ~b;
  };
  const kd = key(true), ku = key(false);
  addEventListener('keydown', kd); addEventListener('keyup', ku); addEventListener('blur', clear);

  const offs = [];
  const on = (el, t, f) => { el.addEventListener(t, f, { passive: false }); offs.push(() => el.removeEventListener(t, f)); };
  const hit = (x, y) => { for (const [b, el] of list) { if (!(b & DIRS)) continue; const r = el.getBoundingClientRect(); if (x >= r.left - 6 && x <= r.right + 6 && y >= r.top - 6 && y <= r.bottom + 6) return b; } return 0; };
  for (const [bit, el] of list) {
    on(el, 'pointerdown', e => { e.preventDefault(); if (!active) return; try { el.setPointerCapture(e.pointerId); } catch { /* */ } held.set(e.pointerId, bit); latch |= bit; paint(); });
    on(el, 'pointermove', e => {
      const cur = held.get(e.pointerId);
      if (!cur || !(cur & DIRS)) return;
      const b = hit(e.clientX, e.clientY);
      if (b && b !== cur) { held.set(e.pointerId, b); latch |= b; paint(); }
    });
    const up = e => { if (held.delete(e.pointerId)) paint(); };
    for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) on(el, t, up);
    on(el, 'contextmenu', e => e.preventDefault());
  }

  function pad() {
    const gp = typeof navigator !== 'undefined' && navigator.getGamepads ? [...navigator.getGamepads()].find(Boolean) : null;
    if (!gp) return 0;
    const ax = gp.axes[0] || 0, ay = gp.axes[1] || 0, b = i => gp.buttons[i]?.pressed;
    let m = 0;
    if (ax < -0.4 || b(14)) m |= IN.LEFT;
    if (ax > 0.4 || b(15)) m |= IN.RIGHT;
    if (ay < -0.5 || b(12)) m |= IN.UP;
    if (ay > 0.5 || b(13)) m |= IN.DOWN;
    if (b(0) || b(1)) m |= IN.JUMP;
    if (b(2) || b(3) || b(5) || b(7)) m |= IN.ATTACK;
    latch |= m & ~padPrev;
    padPrev = m;
    return m;
  }
  return {
    mask() {
      if (!active) return 0;
      let m = pad() | keys | touch() | latch;
      latch = 0;
      if ((m & IN.UP) && upJump() && !climb()) m |= IN.JUMP;
      return m;
    },
    setActive(v) { active = v; if (!v) clear(); },
    clear,
    destroy() { removeEventListener('keydown', kd); removeEventListener('keyup', ku); removeEventListener('blur', clear); for (const f of offs) f(); clear(); },
  };
}
