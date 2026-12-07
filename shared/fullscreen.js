/**
 * Cel zaslon v ležečem položaju na telefonu.
 *
 * Brskalnik dovoli `requestFullscreen()` le ob dejanju uporabnika (dotik), zato obrat telefona sam ne zadošča:
 * ko je telefon obrnjen ležeče, se cel zaslon vklopi ob prvem dotiku (dotik gre normalno naprej v igro),
 * ob obratu nazaj pokonci pa se izklopi (če ga je vklopil ta modul). Na namizju in v nameščeni aplikaciji
 * (PWA z `display: fullscreen`) ne naredi nič. Igre tega ne kličejo same — vklopi ga `hub.init({ gameId })`.
 */

const LAND = '(orientation: landscape)';
let installed = false;
let auto = false;          // cel zaslon je vklopil ta modul → ga sme tudi izklopiti
let hintEl = null;

const doc = typeof document !== 'undefined' ? document : null;
const fsElement = () => doc.fullscreenElement || doc.webkitFullscreenElement || null;
const canFullscreen = () => !!(doc && (doc.fullscreenEnabled || doc.webkitFullscreenEnabled));
const isTouch = () => matchMedia('(pointer: coarse)').matches && (navigator.maxTouchPoints || 0) > 0;
const isStandalone = () => matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches;
const isLandscape = () => matchMedia(LAND).matches;

function enter() {
  if (fsElement() || !isLandscape()) return;
  const el = doc.documentElement;
  const req = el.requestFullscreen || el.webkitRequestFullscreen;
  if (!req) return;
  try {
    const p = req.call(el, { navigationUI: 'hide' });
    auto = true;
    hideHint();
    if (p && p.then) p.then(lockLandscape, () => { auto = false; });
    else lockLandscape();
  } catch { auto = false; }
}

function lockLandscape() {
  // Prepreči, da bi se slika med igro obračala ležeče-levo/desno; deluje le v celem zaslonu.
  try { screen.orientation?.lock?.('landscape').catch(() => {}); } catch { /* ni podprto */ }
}

function exit() {
  if (!auto || !fsElement()) { auto = false; return; }
  auto = false;
  try { screen.orientation?.unlock?.(); } catch { /* ni podprto */ }
  const ex = doc.exitFullscreen || doc.webkitExitFullscreen;
  try { const p = ex?.call(doc); p?.catch?.(() => {}); } catch { /* že zunaj */ }
}

function showHint() {
  if (hintEl || fsElement()) return;
  hintEl = doc.createElement('div');
  hintEl.className = 'mg-fs-hint';
  hintEl.setAttribute('role', 'status');
  hintEl.textContent = 'Tapni za cel zaslon';
  Object.assign(hintEl.style, {
    position: 'fixed', left: '50%', top: 'max(10px, env(safe-area-inset-top))', transform: 'translateX(-50%)',
    zIndex: '2147483000', padding: '6px 14px', borderRadius: '999px', pointerEvents: 'none',
    background: 'rgba(9,10,26,.82)', color: '#fff', font: '600 14px/1.3 system-ui, sans-serif',
    boxShadow: '0 2px 12px rgba(0,0,0,.4)', transition: 'opacity .4s',
  });
  doc.body.appendChild(hintEl);
  setTimeout(hideHint, 3500);
}

function hideHint() {
  if (!hintEl) return;
  const el = hintEl; hintEl = null;
  el.style.opacity = '0';
  setTimeout(() => el.remove(), 450);
}

function onOrientation() {
  if (isLandscape()) showHint();
  else { hideHint(); exit(); }
}

/** Vklopi samodejni cel zaslon ob ležečem položaju (enkrat na stran; na namizju ne naredi nič). */
export function installLandscapeFullscreen() {
  if (installed || !doc || typeof matchMedia === 'undefined') return;
  if (!canFullscreen() || !isTouch() || isStandalone()) return;
  installed = true;
  // capture: igre pogosto kličejo stopPropagation na svojih elementih
  addEventListener('pointerup', () => { if (isLandscape()) enter(); }, { capture: true, passive: true });
  matchMedia(LAND).addEventListener('change', onOrientation);
  doc.addEventListener('fullscreenchange', () => { if (!fsElement()) auto = false; });
  if (isLandscape()) showHint();
}
