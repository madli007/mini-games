/* =====================================================================
   RETRO (shared/retro) — CRT (črte, vinjeta, ukrivljenje) in »nalaganje s kasete«
   (barvne proge ob robu zaslona 1 s, preskočljivo s tipko ali dotikom). Upošteva prefers-reduced-motion.
   ===================================================================== */
import { PAL } from './palette.js';

export const reducedMotion = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Vklopi/izklopi CRT na odru (CSS razreda <prefix>-crt, <prefix>-curve; privzeto sv). */
export function applyCrt(stage, { crt = true, curve = false } = {}, prefix = 'sv') {
  stage.classList.toggle(prefix + '-crt', !!crt);
  stage.classList.toggle(prefix + '-curve', !!crt && !!curve);
}

/**
 * Barvne proge ob robu odra (element `border`), ~1 s. Vrne Promise, ki se razreši ob koncu ali preskoku.
 */
export function loadingStripes(border, ms = 1000) {
  if (!border || reducedMotion()) return Promise.resolve();
  return new Promise(resolve => {
    const t0 = performance.now();
    let raf = 0, done = false;
    const end = () => {
      if (done) return;
      done = true; cancelAnimationFrame(raf);
      border.style.background = '';
      border.classList.remove('is-loading');
      window.removeEventListener('keydown', end); border.removeEventListener('pointerdown', end);
      resolve();
    };
    border.classList.add('is-loading');
    const tick = now => {
      if (now - t0 > ms) return end();
      const stops = [];
      let y = 0;
      while (y < 100) {
        const h = 1 + Math.random() * 4;
        const c = PAL[(Math.random() * 16) | 0];
        stops.push(`${c} ${y.toFixed(1)}%`, `${c} ${(y + h).toFixed(1)}%`);
        y += h;
      }
      border.style.background = `linear-gradient(180deg, ${stops.join(',')})`;
      raf = requestAnimationFrame(tick);
    };
    window.addEventListener('keydown', end);
    border.addEventListener('pointerdown', end);
    raf = requestAnimationFrame(tick);
  });
}
