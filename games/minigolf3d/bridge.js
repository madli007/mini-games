/* =====================================================================
   MINIGOLF 3D — most JS ↔ Godot (en modul).

   Sporočila so JSON { v, type, data } (v = VERSION; Godot zavrne drugo verzijo).
   Godot ob zagonu pokliče window.minigolf3dBridge.register(cb) (JavaScriptBridge.create_callback);
   JS pošilja z bridge.send(type, data) → cb(JSON). Godot pošilja z
   JavaScriptBridge.get_interface('minigolf3dBridge').emit(json) → bridge.on(type, fn).

   JS → Godot:  startHole { hole, holeId, players: [{ name, color }], mods, seed, ghosts?: [{ data, label, color }], bot? }
                pause · resume · setSettings { quality: 'low'|'high', sound, aimAssist } · map · undo · recenter
   Godot → JS:  ready { version, holes, engine } · shot { player, strokes, hole }
                holeDone { player, hole, holeId, par, strokes, penalties, ace, wallBounces, capped, mill, name }
                ghostFrame { hole, holeId, player, data, bytes }  (cel posnetek luknje, 10 vzorcev/s, base64)
                holeComplete { hole, holeId } (vsi igralci so končali) · error { message }
   Godot stran: godot/minigolf3d/scripts/bridge.gd.
   ===================================================================== */

export const VERSION = 1;

/** Ustvari most in ga obesi na window.minigolf3dBridge (Godot ga najde po imenu). */
export function createBridge(win = globalThis) {
  let cb = null;
  const queue = [];
  const handlers = new Map();
  const log = [];
  let resolveReady;
  const ready = new Promise(r => { resolveReady = r; });

  function dispatch(msg) {
    log.push(msg);
    if (log.length > 300) log.shift();
    for (const fn of handlers.get(msg.type) || []) {
      try { fn(msg.data || {}, msg); } catch (e) { console.error('[minigolf3d] napaka v poslušalcu', msg.type, e); }
    }
    for (const fn of handlers.get('*') || []) {
      try { fn(msg.data || {}, msg); } catch (e) { console.error(e); }
    }
  }

  const api = {
    /** Godot → registracija povratnega klica (JavaScriptObject se kliče kot funkcija). */
    register(fn) {
      cb = fn;
      while (queue.length) cb(queue.shift());
    },
    /** Godot → JS (niz JSON). */
    emit(json) {
      let msg;
      try { msg = JSON.parse(json); } catch { console.warn('[minigolf3d] neveljaven JSON iz Godota'); return; }
      if (!msg || msg.v !== VERSION || typeof msg.type !== 'string') {
        console.warn('[minigolf3d] neznana verzija ali oblika sporočila', msg);
        return;
      }
      msg.t = Math.round(globalThis.performance?.now?.() ?? 0);   // čas prejema (meritve nalaganja)
      if (msg.type === 'ready') resolveReady(msg.data || {});
      dispatch(msg);
    },
    /** JS → Godot. Pred registracijo se sporočila zbirajo v vrsti. */
    send(type, data = {}) {
      const json = JSON.stringify({ v: VERSION, type, data });
      if (cb) cb(json); else queue.push(json);
    },
    on(type, fn) {
      if (!handlers.has(type)) handlers.set(type, new Set());
      handlers.get(type).add(fn);
      return () => handlers.get(type).delete(fn);
    },
    /** Počakaj na prvo sporočilo danega tipa (npr. holeComplete). */
    once(type, pred = () => true) {
      return new Promise(resolve => {
        const off = api.on(type, (d, m) => { if (pred(d)) { off(); resolve(d, m); } });
      });
    },
    ready,
    log,
    get registered() { return !!cb; },
  };
  win.minigolf3dBridge = api;
  return api;
}

/* ---------------------------------------------------------------- nalaganje Godota */

let enginePromise = null;

/**
 * Naloži Godotov spletni izvoz (engine/index.js, .wasm, .pck) v podano platno. Pokliče se enkrat.
 * @param {HTMLCanvasElement} canvas
 * @param {(cur:number, total:number)=>void} onProgress
 */
export function startEngine(canvas, onProgress) {
  if (enginePromise) return enginePromise;
  enginePromise = (async () => {
    if (!hasWebGL2()) {
      const e = new Error('Brskalnik ne podpira WebGL 2, ki ga potrebuje 3D igra.');
      e.code = 'webgl2';
      throw e;
    }
    const sizes = await fetch('engine/manifest.json', { cache: 'no-cache' }).then(r => (r.ok ? r.json() : null)).then(m => m?.files || {}).catch(() => ({}));
    await loadScript('engine/index.js');
    const Engine = globalThis.Engine;
    if (!Engine) throw new Error('Godotov pogon se ni naložil.');
    const engine = new Engine({
      executable: 'engine/index',
      mainPack: 'engine/index.pck',
      canvas,
      canvasResizePolicy: 2,          // prilagodljivo: platno zapolni okno (plast igre je čez cel zaslon)
      focusCanvas: true,
      experimentalVK: false,
      fileSizes: { ...ENGINE_FILE_SIZES, ...sizes },
      unloadAfterInit: true,
      onProgress,
      onPrint: (...a) => console.log('[godot]', ...a),
      onPrintError: (...a) => {
        const s = a.join(' ');
        // Godot izpiše neškodljiva opozorila (npr. o zvoku pred prvim dotikom) — ne kot napako.
        if (/^(WARNING|USER WARNING)/.test(s)) console.warn('[godot]', s); else console.error('[godot]', s);
      },
    });
    const title = document.title;
    await engine.startGame();
    // Godot ob zagonu nastavi naslov zavihka na ime projekta — obdrži naslov strani.
    document.title = title;
    setTimeout(() => { document.title = title; }, 0);
    return engine;
  })();
  enginePromise.catch(() => { enginePromise = null; });
  return enginePromise;
}

/** Velikosti datotek izvoza (bajti) za napredek, ko strežnik ne pošlje Content-Length; prave so v engine/manifest.json (tools/godot-export.ps1). */
export const ENGINE_FILE_SIZES = {};

export function hasWebGL2() {
  try {
    const c = document.createElement('canvas');
    return !!c.getContext('webgl2');
  } catch { return false; }
}

function loadScript(src) {
  return new Promise((resolve, reject) => {
    if (globalThis.Engine) { resolve(); return; }
    const s = document.createElement('script');
    s.src = src;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error('Ne morem naložiti ' + src));
    document.head.appendChild(s);
  });
}
