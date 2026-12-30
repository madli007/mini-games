/* Krmiljen zagon igre za ponovljive slike. tools/primerjava.mjs to datoteko vstavi v stran, kadar je v naslovu ura=1.
   Čas, naključje in shramba so navidezni: igra se premakne samo z __ura.korak(n). Platno WebGL ohrani sliko, zato se da shraniti kadarkoli. */
(() => {
  const DAN = Date.UTC(2026, 0, 15, 10), D = Date, kanal = new MessageChannel(), cakajo = [];
  let t = 0, T = 0, id = 1, s = 12345, raf = new Map(); const casovniki = new Map();
  kanal.port1.onmessage = () => cakajo.shift()?.();
  const oddih = () => new Promise(r => { cakajo.push(r); kanal.port2.postMessage(0); });
  const dolocena = (o, k, value) => Object.defineProperty(o, k, { value, configurable: true, writable: true });
  dolocena(performance, 'now', () => t);
  window.Date = class extends D { constructor(...a) { a.length ? super(...a) : super(DAN + t); } static now() { return DAN + t; } };
  // three si med nalaganjem izmišlja uuid-je, vsaka različica različno mnogo: dobi svoj tok, da igra izžreba isto
  let s3 = 1, nalaga = true;
  Math.random = () => {
    if (nalaga && /three@/.test(new Error().stack.split('\n')[2] || '')) { s3 = (s3 * 1664525 + 1013904223) >>> 0; return s3 / 4294967296; }
    s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296;
  };
  crypto.getRandomValues = a => { for (let i = 0; i < a.length; i++) a[i] = Math.random() * 4294967296; return a; };
  window.requestAnimationFrame = f => { raf.set(id, f); return id++; };
  window.cancelAnimationFrame = i => raf.delete(i);
  const dodaj = (f, ms, a, vsakih) => { casovniki.set(id, { f, a, ob: T + Math.max(1, +ms || 0), vsakih }); return id++; };
  window.setTimeout = (f, ms, ...a) => dodaj(f, ms, a, 0);
  window.setInterval = (f, ms, ...a) => dodaj(f, ms, a, Math.max(1, +ms || 0));
  window.clearTimeout = window.clearInterval = i => { casovniki.delete(i); };
  for (const k of ['localStorage', 'sessionStorage']) {
    // ?ls={"kljuc":vrednost}: začetna shramba (brez predpone gosta); ključ z * na koncu velja za vsako nadaljevanje
    const m = new Map(), zvezde = [], ls = k === 'localStorage' && new URLSearchParams(location.search).get('ls');
    for (const [a, b] of Object.entries(ls ? JSON.parse(ls) : {})) a.endsWith('*') ? zvezde.push(['mg:gost:' + a.slice(0, -1), JSON.stringify(b)]) : m.set('mg:gost:' + a, JSON.stringify(b));
    dolocena(window, k, { getItem: x => m.get(String(x)) ?? zvezde.find(z => String(x).startsWith(z[0]))?.[1] ?? null, setItem: (x, v) => { m.set(String(x), String(v)); }, removeItem: x => { m.delete(String(x)); }, clear: () => m.clear(), key: i => [...m.keys()][i] ?? null, get length() { return m.size; } });
  }
  dolocena(document, 'hidden', false); dolocena(document, 'visibilityState', 'visible');
  const razmerje = +new URLSearchParams(location.search).get('ratio') || 1; Object.defineProperty(window, 'devicePixelRatio', { value: razmerje, configurable: true });
  const platna = [], gc = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (v, o) {
    if (!/^webgl/.test(v)) return gc.call(this, v, o);
    const g = gc.call(this, v, { ...o, preserveDrawingBuffer: true }); if (g && !platna.some(p => p.g === g)) platna.push({ c: this, g }); return g;
  };
  const napake = []; addEventListener('error', e => napake.push(e.message || 'nalaganje ' + (e.target?.src || ''))); addEventListener('unhandledrejection', e => napake.push(String(e.reason)));
  for (const k of ['error', 'warn']) { const st = console[k]; console[k] = (...a) => { napake.push(k + ': ' + a.map(String).join(' ').slice(0, 300)); st.apply(console, a); }; }
  const slicica = () => { const zdaj = raf; raf = new Map(); for (const f of zdaj.values()) f(t); };
  window.__ura = {
    /** Med nalaganjem (dolžina je odvisna od omrežja) igra vidi stoječ čas; časovniki tečejo naprej. */
    miruje: true, platna, napake, slicica, get t() { return t; }, seme(x) { s = x; nalaga = false; },
    /** Premakne igro za n sličic po 1/60 s. */
    async korak(n = 1) {
      for (let i = 0; i < n; i++) {
        T += 1000 / 60; if (!this.miruje) t += 1000 / 60;
        for (const [k, c] of [...casovniki]) if (c.ob <= T && casovniki.has(k)) { if (c.vsakih) c.ob = T + c.vsakih; else casovniki.delete(k); if (typeof c.f === 'function') c.f(...c.a); }
        slicica(); await oddih();
      }
    },
  };
})();
