/* =====================================================================
   MOTORIST — gen-worker.js: generator naključnih prog in bot v Web Workerju (slika se med preverjanjem ne zatika).
   Sporočila: → { opts }  ← { type: 'progress', k, seed, seg, nSeg, tries } | { type: 'done', res } | { type: 'error', message }
   Preklic: glavna nit pokliče worker.terminate().
   ===================================================================== */
import { loadPlanck } from './physics.js';
import { generateSteps } from './gen-verify.js';

self.onmessage = async e => {
  try {
    const pl = await loadPlanck();
    const it = generateSteps(e.data.opts || {}, pl);
    let last = 0;
    for (;;) {
      const s = it.next();
      if (s.done) { self.postMessage({ type: 'done', res: s.value }); break; }
      const now = performance.now();
      if (now - last > 60) { last = now; self.postMessage({ type: 'progress', ...s.value }); }
    }
  } catch (err) {
    self.postMessage({ type: 'error', message: String(err?.message || err) });
  }
};
