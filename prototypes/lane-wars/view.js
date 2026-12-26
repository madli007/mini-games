// LANE WARS (prototip) — view.js: izris steze na platno (pokončno: moja baza spodaj; ležeče: levo) in učinki dogodkov.
import { RULES as R, UNITS, TOWERS, SPECIALS } from './balance.js';

export const COLORS = ['#4da3ff', '#ff6b5e'];
/** Znak razreda kot SVG: krog = pehota, trikotnik = strelec, kvadrat = oklep. */
export const sign = (cls, color = '#eef1f6') => `<svg class="s" viewBox="0 0 20 20" aria-hidden="true"><path fill="${color}" d="${{ pehota: 'M10 2a8 8 0 1 0 .01 0z', strelec: 'M10 1l9 17H1z', oklep: 'M2 2h16v16H2z' }[cls]}"/></svg>`;

export function createView(cv) {
  const c = cv.getContext('2d'), prev = new Map(), lunge = new Map(), flash = new Map();
  let W = 0, H = 0, tall = true, parts = [], shake = [0, 0];

  function resize() {
    const r = cv.getBoundingClientRect(), k = Math.min(2, devicePixelRatio || 1);
    W = r.width; H = r.height; cv.width = W * k; cv.height = H * k; c.setTransform(k, 0, 0, k, 0, 0); tall = H > W * 0.9;
  }
  new ResizeObserver(resize).observe(cv); resize();

  /** Položaj na stezi (0–10000 od moje baze) in vrsta (lahko decimalna) → slikovne pike. */
  function at(p, row) {
    const pad = tall ? 40 : 60, len = (tall ? H : W) - 2 * pad, a = pad + len * p / R.length;
    const wide = tall ? W : H, rg = Math.min(tall ? 86 : 74, (wide - 50) / 3), b = wide / 2 + (row - 1) * rg;
    return tall ? [b, H - a] : [a, b];
  }
  const size = (d) => (d.elite ? 14 : 9.5) * (Math.min(W, H) > 420 ? 1.2 : 1);
  // Zaporedne enote v vrsti so rahlo zamaknjene, da se na telefonu ne prekrivajo.
  const posOf = (side, u, x) => at(side ? R.length - x : x, u.row + (UNITS[u.u].elite ? 0 : ((u.id % 3) - 1) * 0.2));

  function shape(cls, x, y, r, side) {
    c.beginPath();
    if (cls === 'pehota') c.arc(x, y, r, 0, 7);
    else if (cls === 'oklep') c.rect(x - r * 0.92, y - r * 0.92, r * 1.84, r * 1.84);
    else {
      const d = side ? -1 : 1, f = r * 1.25;
      if (tall) { c.moveTo(x, y - f * d); c.lineTo(x + f, y + f * 0.8 * d); c.lineTo(x - f, y + f * 0.8 * d); }
      else { c.moveTo(x + f * d, y); c.lineTo(x - f * 0.8 * d, y - f); c.lineTo(x - f * 0.8 * d, y + f); }
      c.closePath();
    }
  }
  const last = new Map();                       // zadnji narisani položaj enote, tudi po smrti
  const key = (side, id) => side + ':' + id;

  function before(st) { prev.clear(); st.sides.forEach((s, i) => s.units.forEach((u) => prev.set(key(i, u.id), u.x))); }

  function events(evs, now) {
    for (const e of evs) {
      const k = key(e.side, e.id), p = last.get(k);
      if (e.e === 'attack') {
        lunge.set(k, now);
        const to = e.to ? last.get(key(1 - e.side, e.to)) : at(e.side ? 0 : R.length, 1);
        if (e.ranged && p && to) parts.push({ k: 'shot', a: p, b: to, t: now, d: 160, col: COLORS[e.side] });
      } else if (e.e === 'shot') {
        const to = last.get(key(1 - e.side, e.to));
        if (to) parts.push({ k: 'shot', a: tower(e.side, e.slot), b: to, t: now, d: 200, col: '#ffe9a8' });
      } else if (e.e === 'hit' && p) {
        flash.set(k, now);
        if (e.strong || e.charge || e.shield || parts.length < 45) parts.push({ k: 'txt', a: [p[0] + (Math.random() - 0.5) * 16, p[1] - 8], t: now, d: 750,
          s: e.dmg + (e.charge ? ' ZALET' : e.strong ? '!' : e.shield ? ' ščit' : ''), col: e.charge ? '#ff9d3a' : e.strong ? '#ffe14d' : e.shield ? '#8fe0ff' : '#ffffffb0', f: e.strong || e.charge ? 'bold 14px' : '11px' });
      } else if (e.e === 'death' && p) parts.push({ k: 'dead', a: p, t: now, d: 900, col: COLORS[e.side] });
      else if (e.e === 'base') { shake[e.side] = now; const q = at(e.side ? R.length : 0, 1); parts.push({ k: 'txt', a: [q[0] + (Math.random() - 0.5) * 90, q[1]], t: now, d: 900, s: '−' + e.dmg, col: '#ff9d3a', f: 'bold 15px' }); }
    }
    if (parts.length > 160) parts = parts.slice(-160);
  }
  const tower = (side, slot) => at(side ? R.length - 150 : 150, slot ? 2.35 : -0.35);

  function band(a, b, col) { const [x0, y0] = at(a, -0.5), [x1, y1] = at(b, 2.5); c.fillStyle = col; c.fillRect(Math.min(x0, x1), Math.min(y0, y1), Math.abs(x1 - x0), Math.abs(y1 - y0)); }
  function line(p, col, dash, txt) {
    const a = at(p, -0.5), b = at(p, 2.5); c.strokeStyle = col; c.lineWidth = 1.5; c.setLineDash(dash); c.beginPath(); c.moveTo(...a); c.lineTo(...b); c.stroke(); c.setLineDash([]);
    if (txt) { c.fillStyle = col; c.font = '11px system-ui'; c.textAlign = tall ? 'right' : 'left'; c.fillText(txt, tall ? b[0] - 2 : a[0] + 4, tall ? b[1] - 4 : a[1] + 12); }
  }

  function draw(st, f, now) {
    c.fillStyle = '#1b2a20'; c.fillRect(0, 0, W, H);
    band(-300, 10300, '#5d4d37');
    for (let r = 0; r < 3; r += 2) { const a = at(0, r === 0 ? 0.5 : 1.5), b = at(R.length, r === 0 ? 0.5 : 1.5); c.strokeStyle = '#ffffff14'; c.beginPath(); c.moveTo(...a); c.lineTo(...b); c.stroke(); }
    st.sides.forEach((s, i) => { if (s.towers.some(Boolean)) band(i ? R.length - 3000 : 0, i ? R.length : 3000, i ? '#ff6b5e16' : '#4da3ff16'); });
    line(R.rally, st.sides[0].stance === 'drzi' ? '#ffd45e' : '#ffffff40', [6, 5], st.sides[0].stance === 'drzi' ? 'zbirališče · DRŽI' : 'zbirališče');
    for (const x of st.fx) {
      const mir = (v) => (x.side ? R.length - v : v);
      if (x.k === 'creda') { band(mir(Math.max(0, x.x - 700)), mir(x.x), '#e8b46a88'); for (let i = 0; i < 7; i++) { const [a, b] = at(mir(Math.max(0, x.x - (i * 97) % 600)), i * 0.4 - 0.2); c.font = '20px system-ui'; c.textAlign = 'center'; c.fillText('🐗', a, b + 7); } }
      else band(mir(0), mir(SPECIALS.olje.reach), `rgba(255,120,20,${0.25 + 0.1 * Math.sin(now / 90)})`);
    }
    st.sides.forEach((s, i) => {
      const [bx, by] = at(i ? R.length + 180 : -180, 1), j = now - shake[i] < 200 ? Math.sin(now) * 3 : 0;
      const w = tall ? 120 : 46, h = tall ? 34 : 120;
      c.fillStyle = COLORS[i]; c.fillRect(bx - w / 2 + j, by - h / 2, w, h);
      c.fillStyle = '#10141c'; c.font = 'bold 12px system-ui'; c.textAlign = 'center';
      if (tall) c.fillText(s.era ? 'SREDNJI VEK' : 'KAMENA DOBA', bx + j, by + 4); else { c.fillText(s.era ? 'SREDNJI' : 'KAMENA', bx + j, by - 2, 44); c.fillText(s.era ? 'VEK' : 'DOBA', bx + j, by + 13); }
      s.towers.forEach((t, n) => { const [x, y] = tower(i, n); c.fillStyle = t ? COLORS[i] : '#0004'; c.strokeStyle = t && TOWERS[t.k].era ? '#fff' : '#0008'; c.lineWidth = 2; c.beginPath(); c.moveTo(x - 10, y + 12); c.lineTo(x - 7, y - 12); c.lineTo(x + 7, y - 12); c.lineTo(x + 10, y + 12); c.closePath(); c.fill(); c.stroke(); });
    });
    const seen = new Set();
    st.sides.forEach((s, i) => {
      for (const u of [...s.units].sort((a, b) => a.row - b.row)) {
        const d = UNITS[u.u], k = key(i, u.id), x0 = prev.get(k) ?? u.x, r = size(d); seen.add(k);
        let [x, y] = posOf(i, u, x0 + (u.x - x0) * f); last.set(k, [x, y]);
        const l = now - (lunge.get(k) || -999); if (l < 140 && d.cls !== 'strelec') { const m = Math.sin(l / 140 * Math.PI) * 6 * (i ? -1 : 1); if (tall) y -= m; else x += m; }
        shape(d.cls, x, y, r, i); c.fillStyle = now - (flash.get(k) || -999) < 70 ? '#fff' : COLORS[i]; c.fill();
        c.lineWidth = d.elite ? 3 : 2; c.strokeStyle = d.elite ? '#ffd45e' : d.era ? '#fff' : '#10141c'; c.stroke();
        if (d.traits?.scit) { c.beginPath(); c.arc(x, y, r + 5, 0, 7); c.strokeStyle = '#8fe0ff'; c.lineWidth = 1.5; c.stroke(); }
        if (d.traits?.zalet && u.run >= d.traits.zalet) { c.strokeStyle = '#ff9d3a'; c.lineWidth = 2; for (const o of [-6, 0, 6]) { c.beginPath(); const m = (i ? -1 : 1); if (tall) { c.moveTo(x + o, y + (r + 3) * m); c.lineTo(x + o, y + (r + 11) * m); } else { c.moveTo(x - (r + 3) * m, y + o); c.lineTo(x - (r + 11) * m, y + o); } c.stroke(); } }
        c.fillStyle = '#000a'; c.fillRect(x - r, y - r - 7, r * 2, 4); const q = Math.max(0, u.hp / d.hp); c.fillStyle = q > 0.5 ? '#6fe07a' : q > 0.25 ? '#ffd45e' : '#ff6b5e'; c.fillRect(x - r, y - r - 7, r * 2 * q, 4);
      }
    });
    parts = parts.filter((p) => now - p.t < p.d);
    for (const p of parts) {
      const q = (now - p.t) / p.d;
      if (p.k === 'shot') { c.fillStyle = p.col; c.strokeStyle = '#000'; c.lineWidth = 1; c.beginPath(); c.arc(p.a[0] + (p.b[0] - p.a[0]) * q, p.a[1] + (p.b[1] - p.a[1]) * q, 3.5, 0, 7); c.fill(); c.stroke(); }
      else { c.globalAlpha = 1 - q * q; c.textAlign = 'center';
        if (p.k === 'txt') { c.font = p.f + ' system-ui'; c.lineWidth = 3; c.strokeStyle = '#000a'; c.strokeText(p.s, p.a[0], p.a[1] - 22 * q); c.fillStyle = p.col; c.fillText(p.s, p.a[0], p.a[1] - 22 * q); }
        else { c.strokeStyle = p.col; c.lineWidth = 3; const m = 6 + 5 * q; c.beginPath(); c.moveTo(p.a[0] - m, p.a[1] - m); c.lineTo(p.a[0] + m, p.a[1] + m); c.moveTo(p.a[0] + m, p.a[1] - m); c.lineTo(p.a[0] - m, p.a[1] + m); c.stroke(); }
        c.globalAlpha = 1; }
    }
    if (last.size > 400) for (const k of last.keys()) if (!seen.has(k)) { last.delete(k); lunge.delete(k); flash.delete(k); }
  }
  return { before, events, draw, reset() { parts = []; last.clear(); prev.clear(); lunge.clear(); flash.clear(); } };
}
