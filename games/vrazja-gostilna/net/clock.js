/* VRAŽJA GOSTILNA — net/clock.js: ura, ki teče tudi v skritem zavihku (Web Worker; brez njega setInterval), in umetna zakasnitev z izgubo za preizkus. */

/** Kliče fn vsakih ms; vrne { set(ms), stop() }. */
export function ticker(fn, ms) {
  let id = 0, w = null;
  try {
    const url = URL.createObjectURL(new Blob(['let i;onmessage=e=>{clearInterval(i);if(e.data)i=setInterval(()=>postMessage(0),e.data)}'], { type: 'text/javascript' }));
    w = new Worker(url);
    URL.revokeObjectURL(url);
    w.onmessage = fn;
    w.onerror = () => { w = null; run(); };
  } catch { w = null; }
  const run = () => { if (w) w.postMessage(ms); else { clearInterval(id); if (ms) id = setInterval(fn, ms); } };
  run();
  return { set(v) { if (v !== ms) { ms = v; run(); } }, stop() { ms = 0; run(); w?.terminate(); } };
}

/** Preizkus slabega omrežja: { lag: ms v eno smer, loss: % }; vrne null, če ni nastavljeno. */
export function badNet(query) {
  const n = k => Math.max(0, parseFloat(query.get(k)) || 0), lag = Math.min(1000, n('zamik')), loss = Math.min(50, n('izguba'));
  return lag || loss ? { lag, loss } : null;
}
/** Dostavi z zakasnitvijo (± 20 %) ali sploh ne. */
export const slow = (bad, deliver) => { if (Math.random() * 100 >= bad.loss) setTimeout(deliver, bad.lag * (0.8 + Math.random() * 0.4)); };
/** Ovojnica nad room.send in room.on: tuja sporočila pridejo pozno ali se izgubijo, svoja takoj; counts() pove, koliko jih je naprava poslala. */
export function wrapRoom(room, bad) {
  let sent = 0;
  return {
    send(type, p) { sent++; room.send(type, p); },
    on: (type, cb) => room.on(type, bad ? (p, from) => (from === room.backend?.userId ? cb(p, from) : slow(bad, () => cb(p, from))) : cb),
    get sent() { return sent; },
  };
}
