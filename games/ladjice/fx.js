/* =====================================================================
   POTAPLJANJE LADJIC — fx.js: neon ocean (canvas), projektil po loku, pljusk, eksplozija, potop, tresenje, vibracija, SVG silhuete ladij; zvok je v audio.js.
   ===================================================================== */

export * from './audio.js';

export const reduced = () => {
  try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; }
};
const sleep = ms => new Promise(r => setTimeout(r, ms));

let tapped = false;
try {
  addEventListener('pointerdown', e => { if (e.isTrusted) tapped = true; }, { capture: true });
} catch { /* ignore */ }

/** Vibracija na telefonu (le po pravem dotiku, sicer jo brskalnik blokira z napako v konzoli). */
export function vibrate(p) {
  try {
    if (tapped && matchMedia('(pointer: coarse)').matches) navigator.vibrate?.(p);
  } catch { /* ignore */ }
}

/* ------------------------------------------------------------ ocean */

/** Neon ocean v ozadju: lahki sinusni valovi na canvasu (~30 fps, ustavi se v ozadju). */
export function startOcean(canvas) {
  const ctx = canvas.getContext('2d');
  let w = 0, h = 0, raf = 0, last = 0;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const resize = () => {
    w = canvas.clientWidth; h = canvas.clientHeight;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    draw(performance.now());
  };
  const layers = Array.from({ length: 7 }, (_, i) => ({ y: 0.35 + i * 0.1, amp: 6 + i * 2.5, len: 160 + i * 40, sp: 0.00025 + i * 0.00006, a: 0.05 + i * 0.018 }));
  function draw(t) {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#04071a'); g.addColorStop(0.55, '#06143a'); g.addColorStop(1, '#041a33');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    for (const L of layers) {
      ctx.beginPath();
      const y0 = L.y * h;
      for (let x = 0; x <= w + 8; x += 8) {
        const y = y0 + Math.sin(x / L.len * Math.PI * 2 + t * L.sp * 6) * L.amp + Math.sin(x / (L.len * 0.37) + t * L.sp * 9) * L.amp * 0.35;
        x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      }
      ctx.strokeStyle = `rgba(77,225,255,${L.a})`;
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }
  }
  const loop = t => {
    raf = requestAnimationFrame(loop);
    if (t - last < 33) return;
    last = t;
    draw(t);
  };
  window.addEventListener('resize', resize);
  resize();
  if (!reduced()) raf = requestAnimationFrame(loop);
  document.addEventListener('visibilitychange', () => {
    cancelAnimationFrame(raf);
    if (!document.hidden && !reduced()) raf = requestAnimationFrame(loop);
  });
}

/* ------------------------------------------------------------ ladje (SVG) */

/**
 * Vektorska silhueta ladje dolžine len (vodoravno ali navpično).
 * @returns {string} <svg>
 */
export function shipSvg(len, vertical = false, { cls = '' } = {}) {
  const U = 20, L = len * U;
  const P = (u, v) => (vertical ? `${v},${u}` : `${u},${v}`);
  const hull = [P(3, 3), P(L - 10, 2.5), P(L - 1, 10), P(L - 10, 17.5), P(3, 17), P(1, 10)].join(' ');
  const deck = [P(6, 6.5), P(L - 12, 6.5), P(L - 7, 10), P(L - 12, 13.5), P(6, 13.5)].join(' ');
  const cab = len >= 3 ? (() => {
    const u0 = L * 0.32, u1 = L * 0.32 + Math.min(18, L * 0.22);
    return `<polygon class="lj-ship__cab" points="${[P(u0, 5.5), P(u1, 5.5), P(u1, 14.5), P(u0, 14.5)].join(' ')}"/>`;
  })() : '';
  const guns = [];
  for (let k = 0; k < len - 1; k++) {
    const u = U * (k + 1) - (k === 0 ? 4 : 0);
    if (len >= 3 && u > L * 0.3 && u < L * 0.56) continue;
    const [cx, cy] = vertical ? [10, u] : [u, 10];
    guns.push(`<circle class="lj-ship__gun" cx="${cx}" cy="${cy}" r="2.8"/>`);
  }
  const vb = vertical ? `0 0 20 ${L}` : `0 0 ${L} 20`;
  return `<svg class="lj-ship ${cls}" viewBox="${vb}" preserveAspectRatio="none" aria-hidden="true">
    <polygon class="lj-ship__hull" points="${hull}"/>
    <polygon class="lj-ship__deck" points="${deck}"/>${cab}${guns.join('')}</svg>`;
}

/* ------------------------------------------------------------ animacije */

let layer = null;
function fxLayer() {
  if (!layer || !layer.isConnected) {
    layer = document.createElement('div');
    layer.className = 'lj-fxlayer';
    document.body.appendChild(layer);
  }
  return layer;
}

/** Počakaj na konec animacije, a največ dur + 250 ms (zavihek v ozadju ne riše). */
function settle(anim, dur) {
  return Promise.race([anim.finished.catch(() => {}), sleep(dur + 250)]);
}

const center = el => {
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width };
};

/**
 * Projektil po loku od točke do elementa.
 * @param {{x:number,y:number}} from
 * @param {HTMLElement} toEl
 */
export async function projectile(from, toEl, { color = '#ffd23f', dur = 420, kind = 'shell' } = {}) {
  if (!toEl) return;
  if (reduced()) return;
  const to = center(toEl);
  const el = document.createElement('i');
  el.className = 'lj-proj lj-proj--' + kind;
  el.style.setProperty('--pc', color);
  fxLayer().appendChild(el);
  const dx = to.x - from.x, dy = to.y - from.y;
  const lift = Math.min(160, 50 + Math.hypot(dx, dy) * 0.35);
  const frames = [];
  for (let k = 0; k <= 12; k++) {
    const t = k / 12;
    const x = from.x + dx * t, y = from.y + dy * t - Math.sin(Math.PI * t) * lift;
    frames.push({ transform: `translate(${x}px, ${y}px) scale(${1 + Math.sin(Math.PI * t) * 0.6})`, offset: t });
  }
  await settle(el.animate(frames, { duration: dur, easing: 'linear', fill: 'forwards' }), dur);
  el.remove();
}

/** Ravna pot (torpedo) prek seznama celic. */
export async function torpedoRun(cells, { dur = 600 } = {}) {
  if (!cells.length || reduced()) return;
  const a = center(cells[0]), b = center(cells[cells.length - 1]);
  const el = document.createElement('i');
  el.className = 'lj-proj lj-proj--torpedo';
  fxLayer().appendChild(el);
  const ang = Math.atan2(b.y - a.y, b.x - a.x);
  const d = Math.max(250, dur * cells.length / 8);
  await settle(el.animate([
      { transform: `translate(${a.x}px, ${a.y}px) rotate(${ang}rad)` },
      { transform: `translate(${b.x}px, ${b.y}px) rotate(${ang}rad)` },
    ], { duration: d, easing: 'ease-in', fill: 'forwards' }), d);
  el.remove();
}

/** Učinek v celici (pljusk, eksplozija, iskre, dim …). */
export function burst(cellEl, kind) {
  if (!cellEl) return;
  const c = center(cellEl);
  const el = document.createElement('div');
  el.className = 'lj-burst lj-burst--' + kind;
  el.style.left = c.x + 'px';
  el.style.top = c.y + 'px';
  el.style.setProperty('--s', Math.max(18, c.w) + 'px');
  if (!reduced() && (kind === 'hit' || kind === 'sink')) {
    let html = '<b></b>';
    const n = kind === 'sink' ? 16 : 10;
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2 + Math.random() * 0.4;
      const d = (kind === 'sink' ? 40 : 26) + Math.random() * 24;
      html += `<i style="--dx:${(Math.cos(a) * d).toFixed(0)}px;--dy:${(Math.sin(a) * d).toFixed(0)}px"></i>`;
    }
    el.innerHTML = html;
  } else if (kind === 'miss') {
    el.innerHTML = '<span></span><span></span><span></span>';
  } else if (kind === 'label') {
    el.innerHTML = '';
  }
  fxLayer().appendChild(el);
  setTimeout(() => el.remove(), reduced() ? 400 : 1300);
}

/** Lebeč napis nad celico/elementom. */
export function floatText(el, text, cls = '') {
  if (!el) return;
  const c = center(el);
  const t = document.createElement('div');
  t.className = 'lj-float ' + cls;
  t.textContent = text;
  t.style.left = c.x + 'px';
  t.style.top = c.y + 'px';
  fxLayer().appendChild(t);
  setTimeout(() => t.remove(), 1500);
}

/** Tresenje elementa. */
export function shake(el, strong = false) {
  if (!el || reduced()) return;
  el.classList.remove('lj-shake', 'lj-shake--big');
  void el.offsetWidth;
  el.classList.add(strong ? 'lj-shake--big' : 'lj-shake');
  setTimeout(() => el.classList.remove('lj-shake', 'lj-shake--big'), 600);
}

export { sleep };
