/* =====================================================================
   POT V SVETIŠČE — vnos: tipkovnica (puščice, WASD, preslednica = skok) in štirje gumbi na zaslonu.
   Rezultat je bitna maska (trials/common.js IN: L=1, R=2, U=4, D=8).
   ===================================================================== */
import { IN } from './trials/common.js';

const KEYS = {
  ArrowLeft: IN.L, KeyA: IN.L, ArrowRight: IN.R, KeyD: IN.R,
  ArrowUp: IN.U, KeyW: IN.U, Space: IN.U, ArrowDown: IN.D, KeyS: IN.D,
};

/**
 * @param {{ buttons?: HTMLElement[], target?: EventTarget }} o  buttons: elementi z data-key="L|R|U|D"
 */
export function createInput({ buttons = [] } = {}) {
  let keys = 0, latch = 0, active = true;   // latch: pritisk, ki je trajal manj kot eno sličico, ne sme izginiti
  const touch = new Map();          // pointerId → bit
  const onKey = down => e => {
    const b = KEYS[e.code];
    if (!b) return;
    if (!active) return;
    if (e.target && /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)) return;
    e.preventDefault();
    if (down) { keys |= b; latch |= b; } else keys &= ~b;
  };
  const kd = onKey(true), ku = onKey(false);
  const blur = () => { keys = 0; latch = 0; touch.clear(); paint(); };
  window.addEventListener('keydown', kd);
  window.addEventListener('keyup', ku);
  window.addEventListener('blur', blur);

  const paint = () => {
    const m = touchMask();
    for (const el of buttons) el.classList.toggle('is-down', !!(m & IN[el.dataset.key]));
  };
  const touchMask = () => { let m = 0; for (const b of touch.values()) m |= b; return m; };
  const offs = [];
  for (const el of buttons) {
    const bit = IN[el.dataset.key];
    const down = e => { e.preventDefault(); try { el.setPointerCapture(e.pointerId); } catch { /* ignore */ } touch.set(e.pointerId, bit); latch |= bit; paint(); };
    const up = e => { touch.delete(e.pointerId); paint(); };
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    el.addEventListener('lostpointercapture', up);
    el.addEventListener('contextmenu', e => e.preventDefault());
    offs.push(() => { el.removeEventListener('pointerdown', down); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up); el.removeEventListener('lostpointercapture', up); });
  }
  return {
    mask: () => { const m = active ? keys | latch | touchMask() : 0; latch = 0; return m; },
    setActive(v) { active = v; if (!v) blur(); },
    clear: blur,
    destroy() {
      window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); window.removeEventListener('blur', blur);
      offs.forEach(f => f());
    },
  };
}
