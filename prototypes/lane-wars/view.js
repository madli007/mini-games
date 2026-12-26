// LANE WARS (prototip) — view.js: pogled od strani (moja baza levo) s kamero po stezi, preprosti liki in učinki dogodkov.
import { RULES as R, UNITS, TOWERS, SPECIALS } from './balance.js';

export const COLORS = ['#4da3ff', '#ff6b5e'];
/** Znak razreda kot SVG: krog = pehota, trikotnik = strelec, kvadrat = oklep. */
export const sign = (cls, color = '#eef1f6') => `<svg class="s" viewBox="0 0 20 20" aria-hidden="true"><path fill="${color}" d="${{ pehota: 'M10 2a8 8 0 1 0 .01 0z', strelec: 'M10 1l9 17H1z', oklep: 'M2 2h16v16H2z' }[cls]}"/></svg>`;

const PAD = 150, MIN_WORLD = 1400, MAP_H = 26;
const SKIN = '#e8bd94', WOOD = '#8a5a33', STONE = '#aeb4bd', DARK = '#20242c';

export function createView(cv) {
  const c = cv.getContext('2d'), prev = new Map(), last = new Map(), lunge = new Map(), flash = new Map();
  let W = 0, H = 0, WW = 0, gy = 0, k = 1, cam = 0, follow = true, parts = [], shake = [-999, -999], drag = null;

  function resize() {
    const r = cv.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1);
    W = r.width; H = r.height; cv.width = W * d; cv.height = H * d; c.setTransform(d, 0, 0, d, 0, 0);
    WW = Math.max(W, MIN_WORLD); k = Math.max(0.75, Math.min(1.5, H / 330)); gy = Math.min(H - MAP_H - 26, H * 0.5 + 110 * k); clamp();
  }
  const clamp = () => { cam = Math.max(0, Math.min(WW - W, cam)); };
  new ResizeObserver(resize).observe(cv); resize();

  // Kamera: vlečenje ali dotik zemljevidka; dvojni dotik spet sledi boju.
  cv.addEventListener('pointerdown', (e) => {
    if (WW <= W) return;
    const r = cv.getBoundingClientRect(), y = e.clientY - r.top, map = y > H - MAP_H - 14;
    drag = { x: e.clientX, cam, map }; try { cv.setPointerCapture(e.pointerId); } catch { /* brez zajema */ }
    if (map) { follow = false; cam = (e.clientX - r.left) / W * WW - W / 2; clamp(); }
  });
  cv.addEventListener('pointermove', (e) => {
    if (!drag) return;
    if (drag.map) cam = (e.clientX - cv.getBoundingClientRect().left) / W * WW - W / 2;
    else { if (Math.abs(e.clientX - drag.x) > 6) follow = false; if (!follow) cam = drag.cam - (e.clientX - drag.x); }
    clamp();
  });
  for (const t of ['pointerup', 'pointercancel']) cv.addEventListener(t, () => { drag = null; });
  cv.addEventListener('dblclick', () => { follow = true; });

  const px = (p) => PAD + (WW - 2 * PAD) * p / R.length;                        // steza → svet
  const posOf = (side, x) => px(side ? R.length - x : x);
  const key = (side, id) => side + ':' + id;
  const tower = (side, slot) => [side ? WW - 62 : 62, gy - (62 + slot * 40) * k];

  function before(st) { prev.clear(); st.sides.forEach((s, i) => s.units.forEach((u) => prev.set(key(i, u.id), u.x))); }

  function events(evs, now) {
    for (const e of evs) {
      const id = key(e.side, e.id), p = last.get(id);
      if (e.e === 'attack') {
        lunge.set(id, now);
        const to = e.to ? last.get(key(1 - e.side, e.to)) : [e.side ? 90 : WW - 90, gy - 40 * k];
        if (e.ranged && p && to) parts.push({ k: 'shot', a: p, b: to, t: now, d: 260, col: '#fff2c9', arc: 26 * k });
      } else if (e.e === 'shot') {
        const to = last.get(key(1 - e.side, e.to));
        if (to) parts.push({ k: 'shot', a: tower(e.side, e.slot), b: to, t: now, d: 240, col: '#ffe08a', arc: 10 });
      } else if (e.e === 'hit' && p) {
        flash.set(id, now);
        parts.push({ k: 'txt', a: [p[0] + (Math.random() - 0.5) * 18, p[1] - 34 * k], t: now, d: 800, s: e.dmg + (e.charge ? ' ZALET' : e.strong ? '!' : e.shield ? ' ščit' : ''),
          col: e.charge ? '#ff9d3a' : e.strong ? '#ffe14d' : e.shield ? '#8fe0ff' : '#ffffffd0', f: e.strong || e.charge ? 'bold 15px' : '12px' });
      } else if (e.e === 'death' && p) parts.push({ k: 'dead', a: p, u: e.u, side: e.side, t: now, d: 700 });
      else if (e.e === 'base') { shake[e.side] = now; parts.push({ k: 'txt', a: [(e.side ? WW - 70 : 70) + (Math.random() - 0.5) * 50, gy - 60 * k], t: now, d: 900, s: '−' + e.dmg, col: '#ff9d3a', f: 'bold 16px' }); }
    }
    if (parts.length > 160) parts = parts.slice(-160);
  }

  const box = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
  const line = (a, b, d, e, w, col) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.moveTo(a, b); c.lineTo(d, e); c.stroke(); };
  const ball = (x, y, r, col) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
  /** Človeček: obrnjen v desno, noge v (0,0); swing 0–1 = zamah. */
  function man(col, walk, era) {
    line(0, -14, -5 * walk, 0, 4, DARK); line(0, -14, 5 * walk, 0, 4, DARK);
    c.fillStyle = col; c.beginPath(); c.roundRect(-6, -29, 12, 17, 4); c.fill();
    ball(1, -34, 6, SKIN);
    if (era) { c.fillStyle = STONE; c.beginPath(); c.arc(1, -35, 6.5, Math.PI, 0); c.fill(); } else box(-5, -41, 10, 4, WOOD);
  }
  function figure(u, col, walk, swing) {
    const d = UNITS[u], era = d.era;
    if (d.elite) {
      if (era) { box(-20, -26, 36, 14, '#7a5136'); line(14, -24, 22, -36, 8, '#7a5136'); ball(25, -38, 5, '#7a5136'); c.fillStyle = col; c.fillRect(-14, -27, 22, 10); }
      else { c.fillStyle = '#6d4a35'; c.beginPath(); c.ellipse(-2, -26, 24, 16, 0, 0, 7); c.fill(); ball(20, -30, 11, '#6d4a35'); line(27, -26, 31, -8, 5, '#6d4a35'); line(24, -20, 38, -16 - 8 * swing, 3, '#f4ecd6'); }
      for (const [x, s] of [[-14, 1], [-6, -1], [4, 1], [11, -1]]) line(x, -14, x + 4 * walk * s, 0, 5, era ? '#5c3b26' : '#573a29');
      c.save(); c.translate(-4, -26 - (era ? 0 : 10)); man(col, 0.3, era); c.restore();
      line(-2, -50 + (era ? 6 : 0), 26 + 14 * swing, -46 + 12 * swing, 3, WOOD);
      return;
    }
    man(col, walk, era);
    if (d.cls === 'pehota') { c.save(); c.translate(4, -23); c.rotate(-1 + 1.9 * swing); era ? (line(0, 0, 20, 0, 3, '#e6ebf2'), line(5, -4, 5, 4, 2, WOOD)) : (line(0, 0, 11, 0, 3, WOOD), line(11, 0, 18, 0, 7, WOOD)); c.restore(); }
    else if (d.cls === 'strelec') { if (era) { c.strokeStyle = WOOD; c.lineWidth = 2.5; c.beginPath(); c.arc(6, -23, 11, -1.3, 1.3); c.stroke(); line(9, -33.5, 9 - 6 * (1 - swing), -23, 1, '#eee'); line(9 - 6 * (1 - swing), -23, 9, -12.5, 1, '#eee'); } else { c.save(); c.translate(4, -25); c.rotate(-2.2 + 2.6 * swing); line(0, 0, 13, 0, 1.5, '#d8c29a'); ball(14, 0, 3, STONE); c.restore(); } }
    else if (era) { c.fillStyle = STONE; c.strokeStyle = DARK; c.lineWidth = 1.5; c.beginPath(); c.roundRect(5 + 5 * swing, -34, 9, 30, 3); c.fill(); c.stroke(); box(8 + 5 * swing, -29, 3, 20, col); }
    else { c.fillStyle = '#6f8a45'; c.strokeStyle = '#3f5226'; c.lineWidth = 2; c.beginPath(); c.ellipse(9 + 5 * swing, -20, 7, 14, 0, 0, 7); c.fill(); c.stroke(); line(4 + 5 * swing, -20, 14 + 5 * swing, -20, 1.5, '#3f5226'); }
  }
  function mini(cls, x, y, r, col) {
    c.fillStyle = col; c.strokeStyle = DARK; c.lineWidth = 1; c.beginPath();
    if (cls === 'pehota') c.arc(x, y, r, 0, 7); else if (cls === 'oklep') c.rect(x - r, y - r, 2 * r, 2 * r); else { c.moveTo(x, y - r * 1.2); c.lineTo(x + r * 1.2, y + r); c.lineTo(x - r * 1.2, y + r); c.closePath(); }
    c.fill(); c.stroke();
  }

  function base(s, i, now) {
    const j = now - shake[i] < 200 ? Math.sin(now) * 3 : 0;
    c.save(); c.translate(i ? WW : 0, gy); c.scale(i ? -k : k, k); c.translate(j, 0);
    if (s.era) {
      box(-20, -92, 100, 92, '#8b8f99'); for (let n = 0; n < 5; n++) box(-20 + n * 22, -102, 13, 12, '#8b8f99');
      for (let y = 0; y < 5; y++) for (let x = 0; x < 4; x++) box(-18 + x * 25 + (y % 2) * 8, -88 + y * 17, 14, 1.5, '#0003');
    } else { c.fillStyle = '#7b6a55'; c.beginPath(); c.moveTo(-20, 0); c.lineTo(-20, -96); c.quadraticCurveTo(30, -112, 62, -70); c.quadraticCurveTo(84, -40, 86, 0); c.fill(); }
    c.fillStyle = '#1c1712'; c.beginPath(); c.arc(56, -16, 16, Math.PI, 0); c.lineTo(72, 0); c.lineTo(40, 0); c.fill();
    line(10, -98, 10, -132, 2.5, DARK); c.fillStyle = COLORS[i]; c.beginPath(); c.moveTo(10, -132); c.lineTo(34, -124); c.lineTo(10, -116); c.fill();
    c.restore();
    for (let n = 0; n < R.slotCost.length; n++) {
      const [x, y] = tower(i, n), t = s.towers[n], q = i ? -1 : 1; if (n >= s.slots) continue;
      c.save(); c.translate(x, y); c.scale(q * k, k);
      box(-26, 8, 40, 5, WOOD);
      if (!t) { c.strokeStyle = '#fff8'; c.setLineDash([3, 3]); c.lineWidth = 1.5; c.strokeRect(-12, -12, 22, 19); c.setLineDash([]); }
      else if (TOWERS[t.k].era) { box(-12, -12, 22, 20, '#6b7280'); line(-6, -4, 22, -4, 3, WOOD); c.strokeStyle = '#e8e0cc'; c.lineWidth = 2; c.beginPath(); c.arc(10, -4, 11, -1.2, 1.2); c.stroke(); }
      else { line(-10, 8, 0, -4, 4, WOOD); line(10, 8, 0, -4, 4, WOOD); const a = t.cd > 14 ? 0.7 : -0.7; line(0, -4, 16 * Math.sin(a), -4 - 16 * Math.cos(a), 4, WOOD); ball(16 * Math.sin(a), -4 - 16 * Math.cos(a), 5, STONE); }
      c.restore();
    }
  }

  function draw(st, f, now) {
    const [A, B] = st.sides, fa = Math.max(0, ...A.units.map((u) => u.x)), fb = R.length - Math.max(0, ...B.units.map((u) => u.x));
    if (follow && WW > W) { // Boj na sredino; ko sta čeli daleč narazen, gleda na moje čelo (ali na napadalca pred mojo bazo).
      const mine = A.units.length ? px(fa) + W * 0.2 : B.units.length ? px(fb) : 0;
      const goal = (A.units.length && B.units.length && px(fb) - px(fa) < W * 0.7 ? (px(fa) + px(fb)) / 2 : mine) - W / 2; cam += (goal - cam) * 0.06; clamp(); }
    const sky = c.createLinearGradient(0, 0, 0, gy); sky.addColorStop(0, '#5f87b8'); sky.addColorStop(1, '#dfc9a0'); c.fillStyle = sky; c.fillRect(0, 0, W, H);
    for (const [q, h, col] of [[0.25, 105, '#8a94a8'], [0.5, 60, '#6f8a6a']]) { c.fillStyle = col; c.beginPath(); c.moveTo(0, gy); for (let x = 0; x <= W + 12; x += 12) { const v = x + cam * q; c.lineTo(x, gy - k * h * (0.55 + 0.25 * Math.sin(v / 90) + 0.2 * Math.sin(v / 37 + 2))); } c.lineTo(W, gy); c.fill(); }
    c.save(); c.translate(-cam, 0);
    box(0, gy, WW, H - gy, '#5b4a33'); box(0, gy, WW, 7, '#6d8a45');
    for (let x = 30; x < WW; x += 74) box(x, gy + 16 + (x * 7) % 22, 12, 3, '#0002');
    for (const x of st.fx) if (x.k === 'olje') { const a = posOf(x.side, 0), b = posOf(x.side, SPECIALS.olje.reach); for (let q = 0; q < 26; q++) ball(Math.min(a, b) + Math.abs(b - a) * ((q * 0.137) % 1), gy - ((now / 7 + q * 53) % 40) * k * 0.7, 5 * k, q % 2 ? '#ff7a1ecc' : '#ffc23ecc'); }
    st.sides.forEach((s, i) => base(s, i, now));
    const seen = new Set();
    st.sides.forEach((s, i) => {
      for (const u of [...s.units].reverse()) {
        const d = UNITS[u.u], id = key(i, u.id), x0 = prev.get(id) ?? u.x, x = posOf(i, x0 + (u.x - x0) * f), moving = u.x !== x0;
        seen.add(id); last.set(id, [x, gy - 24 * k]);
        const l = now - (lunge.get(id) || -999), swing = l < 220 ? Math.sin(l / 220 * Math.PI) : 0;
        c.save(); c.translate(x, gy + 3); c.scale(i ? -k : k, k);
        if (d.traits?.zalet && u.run >= d.traits.zalet) for (const o of [-34, -24, -14]) line(-30, o, -46, o, 2, '#ff9d3a');
        c.globalAlpha = now - (flash.get(id) || -999) < 70 ? 0.55 : 1;
        figure(u.u, COLORS[i], moving ? Math.sin(now / 70 + u.id) : 0.7, swing);
        if (d.traits?.scit) { c.strokeStyle = '#8fe0ff'; c.lineWidth = 2; c.beginPath(); c.arc(2, -20, 25, -1.1, 1.1); c.stroke(); }
        c.restore();
        const top = gy - (d.elite ? 82 : 52) * k, w = (d.elite ? 40 : 24), q = Math.max(0, u.hp / d.hp);
        box(x - w / 2, top, w, 5, '#000a'); box(x - w / 2, top, w * q, 5, q > 0.5 ? '#6fe07a' : q > 0.25 ? '#ffd45e' : '#ff6b5e');
        mini(d.cls, x, top - 9, 5, COLORS[i]);
      }
    });
    for (const x of st.fx) if (x.k === 'creda') { c.font = `${26 * k}px system-ui`; c.textAlign = 'center'; for (let q = 0; q < 7; q++) { const p = x.x - q * 230; if (p > 0) { c.save(); c.translate(posOf(x.side, p), gy - Math.abs(Math.sin(now / 80 + q)) * 8); c.scale(x.side ? 1 : -1, 1); c.fillText('🐗', 0, 0); c.restore(); } } }
    parts = parts.filter((p) => now - p.t < p.d);
    for (const p of parts) {
      const q = (now - p.t) / p.d;
      if (p.k === 'shot') { const x = p.a[0] + (p.b[0] - p.a[0]) * q, y = p.a[1] + (p.b[1] - p.a[1]) * q - Math.sin(q * Math.PI) * p.arc; ball(x, y, 4.5, DARK); ball(x, y, 3.3, p.col); continue; }
      c.globalAlpha = 1 - q * q;
      if (p.k === 'txt') { c.textAlign = 'center'; c.font = p.f + ' system-ui'; c.lineWidth = 3; c.strokeStyle = '#000b'; c.strokeText(p.s, p.a[0], p.a[1] - 26 * q); c.fillStyle = p.col; c.fillText(p.s, p.a[0], p.a[1] - 26 * q); }
      else { c.save(); c.translate(p.a[0], gy + 3); c.scale(p.side ? -k : k, k); c.rotate(-1.5 * q); figure(p.u, COLORS[p.side], 0.7, 0); c.restore(); }
      c.globalAlpha = 1;
    }
    c.restore();
    if (WW > W) {                                                                  // zemljevidek cele steze
      const y = H - MAP_H - 4, m = (x) => 6 + x / WW * (W - 12);
      box(4, y, W - 8, MAP_H, '#10141cd0'); box(m(cam), y + 1, W / WW * (W - 12), MAP_H - 2, '#ffffff26');
      box(m(0), y + 5, 8, 16, COLORS[0]); box(m(WW) - 8, y + 5, 8, 16, COLORS[1]);
      st.sides.forEach((s, i) => { for (const u of s.units) mini(UNITS[u.u].cls, m(posOf(i, u.x)), y + 13, UNITS[u.u].elite ? 5 : 3.5, COLORS[i]); });
    }
    if (last.size > 400) for (const id of last.keys()) if (!seen.has(id)) { last.delete(id); lunge.delete(id); flash.delete(id); }
  }
  return { before, events, draw, reset() { parts = []; last.clear(); prev.clear(); lunge.clear(); flash.clear(); cam = 0; follow = true; shake = [-999, -999]; } };
}
