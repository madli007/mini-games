/* =====================================================================
   Arkana — nagib karte (holo): miška, žiroskop (deviceorientation, z gladenjem) ali počasno samodejno nihanje.
   attachTilt(wrap) — wrap je .ak-tilt z eno .ak-card (ali podani targets: karta z debelino in njeno lice). Nastavlja --rx/--ry (stopinje) in --mx/--my (%).
   Zanka se ustavi sama, ko wrap ni več v dokumentu. Izklop: razred ak-noholo na <body> ali prefers-reduced-motion.
   ===================================================================== */
const reduced = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
let orient = null;         // zadnji podatek žiroskopa { x, y, t } (−1..1)
let base = null;
let listening = false;

function onOrient(e) {
  if (e.gamma == null || e.beta == null) return;
  if (!base) base = { g: e.gamma, b: e.beta };
  const clamp = v => Math.max(-1, Math.min(1, v));
  orient = { x: clamp((e.gamma - base.g) / 25), y: clamp((e.beta - base.b) / 25), t: performance.now() };
}

export function attachTilt(wrap, { max = 14, targets = null } = {}) {
  const cards = targets || [wrap?.querySelector('.ak-card')].filter(Boolean);
  const set = (k, v) => { for (const c of cards) c.style.setProperty(k, v); };
  if (!cards.length || reduced() || document.body.classList.contains('ak-noholo')) return () => {};
  if (!listening && typeof window !== 'undefined' && 'DeviceOrientationEvent' in window) {
    window.addEventListener('deviceorientation', onOrient);
    listening = true;
  }
  let tx = 0, ty = 0, cx = 0, cy = 0, lastPtr = 0, raf = 0, stop = false;
  const move = e => {
    const r = wrap.getBoundingClientRect();
    tx = ((e.clientX - r.left) / r.width) * 2 - 1;
    ty = ((e.clientY - r.top) / r.height) * 2 - 1;
    lastPtr = performance.now();
  };
  const leave = () => { lastPtr = 0; };
  wrap.addEventListener('pointermove', move);
  wrap.addEventListener('pointerleave', leave);
  const t0 = performance.now();
  const frame = now => {
    if (stop || !wrap.isConnected) { cleanup(); return; }
    if (now - lastPtr < 1200) { /* miška ali prst */ }
    else if (orient && now - orient.t < 1500) { tx = orient.x; ty = orient.y; }
    else { const t = (now - t0) / 1000; tx = Math.sin(t * 0.7) * 0.55; ty = Math.cos(t * 0.5) * 0.35; }
    cx += (tx - cx) * 0.12;          // gladenje
    cy += (ty - cy) * 0.12;
    set('--rx', (cx * max).toFixed(2) + 'deg');
    set('--ry', (-cy * max).toFixed(2) + 'deg');
    set('--mx', (50 + cx * 45).toFixed(1) + '%');
    set('--my', (50 + cy * 45).toFixed(1) + '%');
    raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);
  function cleanup() {
    cancelAnimationFrame(raf);
    wrap.removeEventListener('pointermove', move);
    wrap.removeEventListener('pointerleave', leave);
  }
  return () => { stop = true; cleanup(); };
}

/** Ovij HTML karte v .ak-tilt. */
export const tiltHTML = cardHtml => `<div class="ak-tilt">${cardHtml}</div>`;
/** Priklopi nagib vsem .ak-tilt v elementu. */
export function tiltAll(root) { root.querySelectorAll('.ak-tilt').forEach(w => attachTilt(w)); }
