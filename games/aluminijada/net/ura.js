/* ALUMINIJADA — ura.js: ura, ki teče tudi v skritem zavihku (Web Worker; brez njega setInterval), in slabo omrežje za preizkus (?zamik=ms&izguba=%). Vzorec: games/vrazja-gostilna/net/clock.js. */

/** Kliče fn vsakih ms; vrne { stop() }. */
export function ura(fn, ms) {
  let id = 0, w = null;
  const rezerva = () => { clearInterval(id); id = setInterval(fn, ms); };
  try {
    const url = URL.createObjectURL(new Blob([`setInterval(()=>postMessage(0),${+ms})`], { type: 'text/javascript' }));
    w = new Worker(url); URL.revokeObjectURL(url); w.onmessage = fn; w.onerror = () => { w = null; rezerva(); };
  } catch { w = null; rezerva(); }
  return { stop() { clearInterval(id); w?.terminate(); } };
}
/** { zamik: ms v eno smer, izguba: % } iz naslova; null, če ni nastavljeno. */
export function slaboOmrezje(q) {
  const n = k => Math.max(0, parseFloat(q.get(k)) || 0), zamik = Math.min(1000, n('zamik')), izguba = Math.min(50, n('izguba'));
  return zamik || izguba ? { zamik, izguba } : null;
}
/** Poslušanje sporočil sobe; ob slabem omrežju pridejo pozno, v drugem vrstnem redu ali sploh ne. */
export const poslusaj = (room, slabo, vrsta, cb) => room.on(vrsta, slabo ? (p, od) => { if (Math.random() * 100 >= slabo.izguba) setTimeout(() => cb(p, od), slabo.zamik * (0.6 + Math.random() * 0.8)); } : cb);
