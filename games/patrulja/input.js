/* =====================================================================
   LETALSKA PATRULJA — vnos → maska (L=1, R=2, U=4, D=8, FIRE=16, LOOP=32).
   Tipke: puščice / WASD gibanje, Space ali J strel (drži), K ali Shift salto.
   Telefon: relativno vlečenje (letalo sledi premiku prsta, prst ni čez letalo) → smer v maski (sim leti s
   konstantno hitrostjo proti cilju); med dotikom samodejni ogenj; gumb SALTO. Neobvezno igralni plošček.
   ===================================================================== */
import { IN } from './sim.js';
import { W } from './balance.js';

const KEYS = {
  ArrowLeft: IN.L, KeyA: IN.L, ArrowRight: IN.R, KeyD: IN.R, ArrowUp: IN.U, KeyW: IN.U, ArrowDown: IN.D, KeyS: IN.D,
  Space: IN.FIRE, KeyJ: IN.FIRE, KeyK: IN.LOOP, ShiftLeft: IN.LOOP, ShiftRight: IN.LOOP,
};

/**
 * @param {{ zone: HTMLElement, canvas: HTMLCanvasElement, loopBtn?: HTMLElement, sens?: number }} o
 *   zone: območje za vlečenje (polje in prostor pod njim)
 */
export function createInput({ zone, canvas, loopBtn, sens = 1.2, me = 0 }) {
  let keys = 0, latch = 0, active = true;
  let drag = null;            // { id, sx, sy, px, py } — začetek prsta in letala
  let target = null;          // cilj letala v pikslih polja
  let touchMode = false, loopTouch = false;
  const onKey = down => e => {
    const b = KEYS[e.code];
    if (!b || !active) return;
    if (e.target && /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)) return;
    e.preventDefault();
    touchMode = false;
    if (down) { keys |= b; latch |= b; } else keys &= ~b;
  };
  const kd = onKey(true), ku = onKey(false);
  const clear = () => { keys = 0; latch = 0; drag = null; target = null; loopTouch = false; loopBtn?.classList.remove('is-down'); };
  addEventListener('keydown', kd); addEventListener('keyup', ku); addEventListener('blur', clear);

  const scale = () => (canvas.getBoundingClientRect().width || W) / W;   // CSS px na piksel polja
  let lastS = null;
  const down = e => {
    if (!active || (loopBtn && loopBtn.contains(e.target))) return;
    if (e.target.closest && e.target.closest('button, a, input, select')) return;
    e.preventDefault();
    touchMode = true;
    try { zone.setPointerCapture(e.pointerId); } catch { /* ignore */ }
    const lp = lastS?.ps?.[me];
    drag = { id: e.pointerId, sx: e.clientX, sy: e.clientY, px: lp ? lp.x : W / 2, py: lp ? lp.y : 190 };
    target = { x: drag.px, y: drag.py };
  };
  const move = e => {
    if (!drag || e.pointerId !== drag.id) return;
    const k = sens / scale();
    target = { x: drag.px + (e.clientX - drag.sx) * k, y: drag.py + (e.clientY - drag.sy) * k };
  };
  const up = e => { if (drag && e.pointerId === drag.id) { drag = null; target = null; } };
  zone.addEventListener('pointerdown', down);
  zone.addEventListener('pointermove', move);
  zone.addEventListener('pointerup', up);
  zone.addEventListener('pointercancel', up);
  const lbDown = e => { e.preventDefault(); touchMode = true; loopTouch = true; latch |= IN.LOOP; loopBtn.classList.add('is-down'); };
  const lbUp = () => { loopTouch = false; loopBtn.classList.remove('is-down'); };
  if (loopBtn) {
    loopBtn.addEventListener('pointerdown', lbDown);
    loopBtn.addEventListener('pointerup', lbUp); loopBtn.addEventListener('pointercancel', lbUp); loopBtn.addEventListener('pointerleave', lbUp);
    loopBtn.addEventListener('contextmenu', e => e.preventDefault());
  }

  function pad() {
    const gp = typeof navigator !== 'undefined' && navigator.getGamepads ? [...navigator.getGamepads()].find(Boolean) : null;
    if (!gp) return 0;
    let m = 0;
    const ax = gp.axes[0] || 0, ay = gp.axes[1] || 0, b = i => gp.buttons[i]?.pressed;
    if (ax < -0.4 || b(14)) m |= IN.L; if (ax > 0.4 || b(15)) m |= IN.R;
    if (ay < -0.4 || b(12)) m |= IN.U; if (ay > 0.4 || b(13)) m |= IN.D;
    if (b(0) || b(7)) m |= IN.FIRE; if (b(1) || b(2) || b(6)) m |= IN.LOOP;
    return m;
  }

  return {
    /** Maska za ta korak; s = stanje sim (za relativno vlečenje). */
    mask(s) {
      lastS = s;
      if (!active) return 0;
      let m = keys | latch | pad();
      latch = 0;
      if (touchMode) {
        if (drag) m |= IN.FIRE;   // samodejno streljanje, dokler prst vleče
        if (loopTouch) m |= IN.LOOP;
        const p = s?.ps?.[me];
        if (target && p) {
          target.x = Math.max(4, Math.min(W - 4, target.x));
          const dx = target.x - p.x, dy = target.y - p.y;
          if (dx < -1) m |= IN.L; else if (dx > 1) m |= IN.R;
          if (dy < -1) m |= IN.U; else if (dy > 1) m |= IN.D;
        }
      }
      return m;
    },
    get touch() { return touchMode; },
    setSens(v) { sens = v; },
    setActive(v) { active = v; if (!v) clear(); },
    clear,
    destroy() {
      removeEventListener('keydown', kd); removeEventListener('keyup', ku); removeEventListener('blur', clear);
      zone.removeEventListener('pointerdown', down); zone.removeEventListener('pointermove', move);
      zone.removeEventListener('pointerup', up); zone.removeEventListener('pointercancel', up);
      if (loopBtn) { loopBtn.removeEventListener('pointerdown', lbDown); loopBtn.removeEventListener('pointerup', lbUp); }
    },
  };
}
