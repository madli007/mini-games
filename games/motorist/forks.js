/* =====================================================================
   MOTORIST — forks.js: katero pot razcepa vozi motor (igra, bot, orodje). Brez DOM-a.
   Format razcepov in validator sta v track.js (forks, forkPaths, routeAt).
   ===================================================================== */
import { forkPaths, forkGrid, routeAt } from './track.js';

/**
 * Sledilnik poti: kliči update(x, y) z gostoto korakov fizike ali sličic.
 * Za vsak razcep hrani prvo izbrano pot (first), trenutno (cur) in ali je motor ostal na prvi poti (clean).
 * Ko je motor spet pred razcepom (vrnitev na kontrolno točko), se razcep pozabi.
 */
export class ForkTracker {
  constructor(T) {
    this.T = T;
    this.forks = (T.forks || []).map(f => ({ f, ys: forkPaths(T, f), grid: forkGrid(f), i: 0, first: -1, cur: -1, clean: true }));
  }
  /** @returns {{fork:number, route:number, id:string, first:boolean}[]} spremembe poti v tem koraku */
  update(x, y) {
    const ev = [];
    this.forks.forEach((s, k) => {
      if (x < s.f.x0 - 0.5) { if (s.i) { s.i = 0; s.first = s.cur = -1; s.clean = true; } return; }
      while (s.i < s.grid.length && x >= s.grid[s.i]) {
        const r = routeAt(s.ys, s.i, y);
        // pot, ki se je končala (doskok na pot pod njo), ostane izbrana: to je združitev, ne padec
        if (r >= 0 && r !== s.cur && !(s.cur >= 0 && s.ys[s.cur][s.i] === null)) {
          const first = s.first < 0;
          if (first) s.first = r; else s.clean = false;
          s.cur = r;
          ev.push({ fork: k, route: r, id: s.f.routes[r].id, first });
        }
        s.i++;
      }
    });
    return ev;
  }
  /** Stanje po razcepih: [{ first, cur, clean, done }] (indeksi poti ali -1; done = motor je za koncem razcepa). */
  state() { return this.forks.map(s => ({ first: s.first, cur: s.cur, clean: s.clean && s.first >= 0, done: s.i >= s.grid.length })); }
}

/** Oznaka poti za prikaz (»Pot A · Zgoraj«). */
export const routeLabel = r => `Pot ${r.id}${r.name ? ' · ' + r.name : ''}`;
/** Puščica poti na tabli (A ↑, B →, C ↓; pri dveh poteh B ↓). */
export const routeArrow = (i, n) => (i === 0 ? '↑' : i === n - 1 ? '↓' : '→');

/** Ključ prevožene poti za napredek: »<proga>:<razcep>:<pot>«. */
export const routeKey = (trackId, fork, id) => `${trackId}:${fork}:${id}`;
/** Vsi ključi poti proge. */
export const allRouteKeys = T => (T.forks || []).flatMap((f, k) => f.routes.map(r => routeKey(T.id, k, r.id)));
/** Ali so prevožene vse poti proge (Set ključev). */
export const allRoutesDone = (T, done) => !!T.forks?.length && allRouteKeys(T).every(k => done.has(k));
