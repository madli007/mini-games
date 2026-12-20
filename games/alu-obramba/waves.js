/* =====================================================================
   ALU OBRAMBA — waves.js: urnik valov (JSON) + seme → raven seznam prihodov.
   Val:  { t, e: ["rjavec", "celada*2", "vedro:3"], big?, pool?, pts? }
     t     čas vala v sekundah (ura valov; prazno polje jo prehiti)
     e     točno določeni rjavci: vrsta[*koliko][:vrstica 1–5]
     pool  nabor za naključni del, pts = skupna teža (B.enemies[k].pts)
     big   velik val: opozorilo in vodja vala na čelu
   ===================================================================== */
import { B } from './balance.js';
import { ENEMIES } from './enemies.js';
import { make } from './rng.js';

const ITEM = /^([a-z]+)(?:\*(\d{1,2}))?(?::([1-7]))?$/;
/** "celada*2:3" → { k, n, r } (r = 0–4 ali -1) ali null. */
export function parseItem(s) {
  const m = ITEM.exec(s);
  return m && B.enemies[m[1]] ? { k: m[1], n: m[2] ? +m[2] : 1, r: m[3] ? +m[3] - 1 : -1 } : null;
}

/**
 * @returns {{t:number, big:boolean, list:{dt:number,k:string,r:number}[]}[]} valovi, urejeni po času
 */
export function expandWaves(level, seed) {
  const rnd = make('valovi:' + seed);
  const rows = level.rows;
  let bag = [];
  // vrstice delimo iz premešane vreče, da rjavci ne pridejo večkrat zapored po isti vrsti
  const row = () => { if (!bag.length) bag = rnd.shuffle(rows); return bag.pop(); };
  const water = level.water || [];
  /** Vrsta za rjavca: plavalci le v kanal, valjar in kopač le na suho. */
  const rowFor = k => {
    const d = ENEMIES[k], fits = r => (d.water ? water.includes(r) : d.land ? !water.includes(r) : true);
    const ok = rows.filter(fits);
    if (ok.length === rows.length || !ok.length) return row();
    const i = bag.findIndex(fits);
    return i >= 0 ? bag.splice(i, 1)[0] : rnd.pick(ok);
  };
  return level.waves.map(w => {
    const list = [];
    const add = (k, r) => list.push({ k, r: r >= 0 && rows.includes(r) ? r : rowFor(k) });
    if (w.big) add('vodja', -1);
    for (const s of w.e || []) { const it = parseItem(s); for (let i = 0; i < it.n; i++) add(it.k, it.r); }
    if (w.pool && w.pts) {
      let left = w.pts;
      for (let guard = 0; left > 0 && guard < 200; guard++) {
        const ok = w.pool.filter(k => B.enemies[k].pts <= left);
        if (!ok.length) break;
        const k = rnd.pick(ok);
        left -= B.enemies[k].pts;
        add(k, -1);
      }
    }
    const spread = B.spread + (w.big ? 3 : 0) + list.length * 0.25;
    list.forEach((e, i) => { e.dt = i === 0 ? 0 : Math.round(rnd() * spread * 30) / 30; });
    list.sort((a, b) => a.dt - b.dt);
    return { t: w.t, big: !!w.big, list };
  }).sort((a, b) => a.t - b.t);
}
