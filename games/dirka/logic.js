/* =====================================================================
   HRČKOVA DIRKA — logic.js: nastavitve, izbira prog, startna mreža, točke turnirja,
   XP, dosežki, napisi (čista logika, brez DOM-a).
   ===================================================================== */

/** Točke turnirja po mestih. */
export const POINTS = [10, 8, 6, 5, 4, 3, 2, 1];
export const SERIES_RACES = 3;
export const MODES = { ghost: '👻 Ghosti', bump: '💥 Trki' };

/** Privzete nastavitve (lobby). track: 'random' | 'turnir' | id proge. */
export const DEFAULT_CFG = { mode: 'ghost', dash: false, track: 'random', laps: 1, bots: 0, botLevel: 2 };

/** Nastavitve iz lobbyja (tudi od drugega klienta) → veljavne vrednosti. */
export function sanitizeCfg(c, ids) {
  const o = c && typeof c === 'object' ? c : {};
  const pick = (v, list, d) => (list.includes(v) ? v : d);
  return {
    mode: pick(o.mode, Object.keys(MODES), DEFAULT_CFG.mode), dash: !!o.dash,
    track: pick(o.track, ['random', 'turnir', ...ids], DEFAULT_CFG.track),
    laps: pick(+o.laps, [1, 2], 1), bots: Math.max(0, Math.min(7, o.bots | 0)), botLevel: pick(+o.botLevel, [1, 2, 3], 2),
  };
}

/** Proge igre: ena ali tri različne (turnir). `last`: naključna proga se ne ponovi takoj. */
export function pickTracks(cfg, ids, r, last = null) {
  if (ids.includes(cfg.track)) return [cfg.track];
  const bag = r.shuffle([...ids]);
  if (cfg.track === 'turnir') return bag.slice(0, SERIES_RACES);
  return [bag.find(id => id !== last) ?? bag[0]];
}

/* ------------------------------------------------------------ turnir */

/** Vrstni red igre: točke, nato zmage, boljše mesto v zadnji dirki. rounds: [{ track, laps, photo, res }]. */
export function seriesStandings(rounds) {
  const T = new Map();
  for (const rd of rounds) rd.res.forEach(x => {
    const t = T.get(x.id) || { id: x.id, pts: 0, wins: 0, last: 99 };
    t.pts += POINTS[x.place - 1] || 0; t.wins += x.place === 1 ? 1 : 0; t.last = x.place;
    T.set(x.id, t);
  });
  return [...T.values()].sort((a, b) => b.pts - a.pts || b.wins - a.wins || a.last - b.last);
}

/**
 * Startna mesta { id: slot }: prva dirka naključno, naslednje obrnjeno po stanju (vodilni začne zadnji).
 * @param {string[]} ids @param {Object[]} rounds
 */
export function startSlots(ids, rounds, r) {
  let order = r.shuffle([...ids]);
  if (rounds.length) {
    const st = seriesStandings(rounds).map(t => t.id).reverse();
    const pos = id => { const k = st.indexOf(id); return k < 0 ? -1 : k; };   // novi igralci začnejo spredaj
    order = order.sort((a, b) => pos(a) - pos(b));
  }
  return Object.fromEntries(order.map((id, k) => [id, k]));
}

/* ------------------------------------------------------------ nagrade */

/** XP igre: 20 + 10 (stopničke) + 30 (zmaga); dodatka le z vsaj enim drugim človekom, sam z boti 10. */
export function xpFor({ humans, place }) {
  if (humans < 2) return 10;
  return 20 + (place <= 3 ? 10 : 0) + (place === 1 ? 30 : 0);
}

/**
 * Dosežki igralca v igri (ključi shared/achievements.js).
 * @param {{rounds:Object[], me:string, humans:number}} g humans = število ljudi v igri
 */
export function achievementsOf({ rounds, me, humans }) {
  const out = [];
  for (const rd of rounds) {
    const m = rd.res.find(x => x.id === me);
    if (!m || m.t == null) continue;
    const n = rd.res.length, won = m.place === 1;
    if (won && humans >= 2) out.push('prva-zmaga');
    if (rd.photo && m.place <= 2) out.push('foto-finis');
    if (won && n >= 3 && !m.falls) out.push('brez-padca');
    if (won && n >= 3 && m.slot === n - 1) out.push('od-zadaj');
    if (won && n >= 3 && m.risk) out.push('bliznjica');
  }
  if (rounds.length && humans >= 8) out.push('polna-mreza');
  if (rounds.length >= SERIES_RACES && humans >= 2 && seriesStandings(rounds)[0]?.id === me) out.push('turnir');
  return [...new Set(out)];
}

/* ------------------------------------------------------------ napisi */

export const fmtTime = s => { const ms = Math.max(0, Math.round(s * 1000)); return `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}.${String(ms % 1000).padStart(3, '0')}`; };
/** Krajša ura (desetinke) za HUD. */
export const fmtClock = s => { const d = Math.floor(Math.max(0, s) * 10); return `${Math.floor(d / 600)}:${String(Math.floor(d / 10) % 60).padStart(2, '0')}.${d % 10}`; };

const FALL = ['{p}: padec s proge', '{p}: izlet v prepad', '{p}: gravitacija deluje', '{p}: ograje tu ni bilo', '{p} gleda progo od spodaj'];
/** Napis ob padcu ({p} = ime); izbira je enaka pri vseh. */
export const fallText = (n, name) => FALL[Math.abs(n | 0) % FALL.length].replace('{p}', name);

/**
 * Sledi prehitevanjem: zamenjava šteje, ko vrstni red drži `hold` s (brez utripanja vštric).
 * Vrne seznam [kdo, koga] (indeksi).
 */
export class OvertakeWatch {
  constructor(hold = 0.8) { this.hold = hold; this.ref = null; this.cand = new Map(); }
  update(order, t) {
    if (!this.ref || this.ref.length !== order.length) { this.ref = [...order]; this.cand.clear(); return []; }
    const was = new Map(this.ref.map((i, k) => [i, k])), out = [], live = new Set();
    for (let k = 0; k < order.length; k++) for (let j = k + 1; j < order.length; j++) {
      const a = order[k], b = order[j];
      if (was.get(a) < was.get(b)) continue;
      const key = a + '>' + b; live.add(key);
      if (!this.cand.has(key)) this.cand.set(key, t);
      else if (t - this.cand.get(key) >= this.hold) out.push([a, b]);
    }
    for (const k of this.cand.keys()) if (!live.has(k)) this.cand.delete(k);
    if (out.length) { this.ref = [...order]; this.cand.clear(); }
    return out;
  }
}
