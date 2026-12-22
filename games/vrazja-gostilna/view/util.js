/* VRAŽJA GOSTILNA — view/util.js: barve sedežev, slovenske oblike, čakanje, ki ga prekine izhod iz igre, in zanka sličic. */
import { ui } from '../../../shared/hub.js';

export const esc = ui.esc;
/** Barva sedeža 0–7. */
export const COLORS = ['#ffd23f', '#4de1ff', '#ff7fc0', '#8be36b', '#ff9a3d', '#b99cff', '#f4eee0', '#f0604d'];
export const letter = name => ([...String(name)][0] || '?').toUpperCase();
/** Oblika za število: 1, 2, 3–4, drugo. */
export const plural = (n, one, two, few, many) => `${n} ${n % 100 === 1 ? one : n % 100 === 2 ? two : n % 100 === 3 || n % 100 === 4 ? few : many}`;
export const coin = n => plural(n, 'cekin', 'cekina', 'cekine', 'cekinov');

/** Zavrnitev vseh čakanj, ko igralec zapusti partijo ali vajo. */
export class Quit extends Error { constructor() { super('izhod'); this.quit = true; } }
/** Počaka ms; ob signalu vrže Quit. */
export const wait = (ms, signal) => new Promise((res, rej) => {
  if (signal?.aborted) { rej(new Quit()); return; }
  const off = () => { clearTimeout(t); rej(new Quit()); };
  const t = setTimeout(() => { signal?.removeEventListener('abort', off); res(); }, ms);
  signal?.addEventListener('abort', off, { once: true });
});
/** Kliče tick(now) vsako sličico, dokler ne vrne true. */
export const loop = (signal, tick) => new Promise((res, rej) => {
  const f = now => {
    if (signal.aborted) { rej(new Quit()); return; }
    try { if (tick(now)) res(); else requestAnimationFrame(f); } catch (e) { rej(e); }
  };
  requestAnimationFrame(f);
});
/** Klik na gumb; ob signalu Quit. */
export const click = (el, signal) => new Promise((res, rej) => {
  if (signal.aborted) { rej(new Quit()); return; }
  el.addEventListener('click', () => res(), { once: true });
  signal.addEventListener('abort', () => rej(new Quit()), { once: true });
});
/** Zaslon med partijo ne ugasne (telefon na mizi bi sicer izpadel iz sobe); napake se tiho prezrejo. */
export function keepAwake(signal) {
  let lock = null;
  const ask = async () => {
    if (lock || signal.aborted || document.visibilityState !== 'visible' || !navigator.wakeLock) return;
    lock = {};
    try { lock = await navigator.wakeLock.request('screen'); lock.addEventListener('release', () => { lock = null; }); if (signal.aborted) await lock?.release(); } catch { lock = null; }
  };
  document.addEventListener('visibilitychange', ask, { signal });
  signal.addEventListener('abort', () => lock?.release?.().catch(() => {}), { once: true });
  ask();
}
