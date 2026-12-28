/* =====================================================================
   HERODLE — skupni drobni pripomočki za konec uganke (vsi načini):
   deljenje besedila, »POW!«, odštevalnik do polnoči.
   ===================================================================== */

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const reduced = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; } };

/**
 * Deli besedilo: navigator.share na telefonu, sicer odložišče, sicer okno z besedilom.
 * @param {any} ui shared ui
 * @param {string} text
 */
export async function shareOut(ui, text, title = 'Deli rezultat') {
  try {
    if (navigator.share && matchMedia('(pointer: coarse)').matches) { await navigator.share({ text }); return; }
  } catch (e) { if (e?.name === 'AbortError') return; }
  try {
    await navigator.clipboard.writeText(text);
    ui.toast('Rezultat je v odložišču.', { icon: '📋' });
  } catch {
    ui.modal({ title, html: `<textarea class="mg-input hd-sharebox" rows="8" readonly>${esc(text)}</textarea>` });
  }
}

/** Animacije razkritja (predmet trgovine herodle.reveal; body[data-hd-reveal], privzeto POW!). */
export const REVEALS = {
  pow: word => ({ cls: 'hd-pow', html: `<span>${esc(word)}</span>`, ms: 1400 }),
  strela: () => ({ cls: 'hd-pow hd-rv-strela', html: '<i class="hd-rv-flash"></i><span>⚡</span>', ms: 1300 }),
  zig: () => ({ cls: 'hd-pow hd-rv-zig', html: '<span>RAZKRITO</span>', ms: 1500 }),
  portal: () => ({ cls: 'hd-pow hd-rv-portal', html: '<i class="hd-rv-ring"></i><span>🦸</span>', ms: 1500 }),
};

/** Stripovski »POW!« (ali opremljena animacija razkritja) čez zaslon. */
export function powFx(word = 'POW!', kind = (typeof document !== 'undefined' && document.body?.dataset.hdReveal) || 'pow') {
  if (reduced()) return;
  const r = (REVEALS[kind] || REVEALS.pow)(word);
  const el = document.createElement('div');
  el.className = r.cls;
  el.setAttribute('aria-hidden', 'true');
  el.innerHTML = r.html;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), r.ms);
}

/** Naslednja ljubljanska polnoč (ms). */
export function nextMidnight(util) {
  const start = util.dayStart(new Date()).getTime();
  return util.dayStart(new Date(start + 30 * 3600e3)).getTime();
}

/**
 * Odštevalnik do polnoči v elementu (osvežuje vsako sekundo, dokler je v DOM-u).
 * @param {HTMLElement} el
 * @param {any} util
 * @param {number[]} timers seznam za čiščenje ob unmount
 * @param {number} days dodatni dnevi (Mega: do nedelje)
 */
export function countdown(el, util, timers, days = 0) {
  const tick = () => {
    if (!el.isConnected) return;
    const s = Math.max(0, Math.round((nextMidnight(util) - Date.now()) / 1000)) + days * 86400;
    const d = Math.floor(s / 86400);
    el.textContent = (d ? `${d} d ` : '') + [Math.floor(s / 3600) % 24, Math.floor(s / 60) % 60, s % 60].map(x => String(x).padStart(2, '0')).join(':');
    timers.push(setTimeout(tick, 1000));
  };
  tick();
}
