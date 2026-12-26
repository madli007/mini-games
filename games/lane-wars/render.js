// LANE WARS — render.js: pogled od strani (moja baza levo) s kamero po stezi, zemljevidkom in učinki dogodkov simulacije.
import { RULES as R, UNITS, SPECIALS } from './balance.js';
import { createSprites, COLORS } from './sprites.js';

const PAD = 150, MIN_WORLD = 1400, MAP_H = 26, DARK = '#20242c';
const SKY = [['#5f87b8', '#dfc9a0'], ['#6a93c4', '#d9dfc6'], ['#7f8fae', '#e6c6a2'], ['#6f7f8c', '#c9c3ae'], ['#1b1f45', '#6a4a86']];

export function createView(cv) {
  const c = cv.getContext('2d'), sp = createSprites(c), { box, line, ball, figure, mini } = sp;
  const prev = new Map(), last = new Map(), lunge = new Map(), flash = new Map();
  let W = 0, H = 0, WW = 0, gy = 0, k = 1, cam = 0, follow = true, parts = [], shake = [-999, -999], drag = null, len = R.length;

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


  const px = (p) => PAD + (WW - 2 * PAD) * p / len;                             // steza → svet
  const posOf = (side, x) => px(side ? len - x : x);
  const key = (side, id) => side + ':' + id;
  const towerAt = (side, slot) => [side ? WW - 62 : 62, gy - (62 + slot * 40) * k];

  /** Pred korakom simulacije: položaji za gladek prehod med koraki. */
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
        if (to) parts.push({ k: 'shot', a: towerAt(e.side, e.slot), b: to, t: now, d: 240, col: '#ffe08a', arc: 10 });
      } else if (e.e === 'boom') parts.push({ k: 'boom', a: [posOf(e.side, e.x), gy - 14 * k], r: (px(e.r) - px(0)) * (e.big ? 1 : 0.7), t: now, d: e.big ? 520 : 320, big: e.big });
      else if (e.e === 'hit' && p) {
        flash.set(id, now);
        if (e.splash && Math.random() < 0.5) continue;                            // manj številk v gneči
        const [s, col] = e.charge ? [' ZALET', '#ff9d3a'] : e.field ? [' polje', '#8ff3ff'] : e.cover ? [' kritje', '#c8d69a'] : e.strong ? ['!', '#ffe14d'] : e.shield ? [' ščit', '#8fe0ff'] : ['', '#ffffffd0'];
        parts.push({ k: 'txt', a: [p[0] + (Math.random() - 0.5) * 18, p[1] - 34 * k], t: now, d: 800, s: e.dmg + s, col, f: e.strong || e.charge ? 'bold 15px' : '12px' });
      } else if (e.e === 'death' && p) parts.push({ k: 'dead', a: p, u: e.u, side: e.side, t: now, d: 700 });
      else if (e.e === 'base') { shake[e.side] = now; parts.push({ k: 'txt', a: [(e.side ? WW - 70 : 70) + (Math.random() - 0.5) * 50, gy - 60 * k], t: now, d: 900, s: '−' + e.dmg, col: '#ff9d3a', f: 'bold 16px' }); }
    }
    if (parts.length > 160) parts = parts.slice(-160);
  }

  function base(s, i, now) {
    const j = now - shake[i] < 200 ? Math.sin(now) * 3 : 0;
    c.save(); c.translate(i ? WW : 0, gy); c.scale(i ? -k : k, k); c.translate(j, 0); sp.base(s.era, COLORS[i]); c.restore();
    for (let n = 0; n < s.slots; n++) { const [x, y] = towerAt(i, n); c.save(); c.translate(x, y); c.scale(i ? -k : k, k); sp.tower(s.towers[n]); c.restore(); }
  }

  /** Posebni napad: območje ali val, dokler traja. */
  function special(f, now) {
    const d = SPECIALS[f.k], x = posOf(f.side, f.x);
    if (d.kind === 'cona') { const a = posOf(f.side, 0), b = posOf(f.side, d.reach); for (let q = 0; q < 26; q++) ball(Math.min(a, b) + Math.abs(b - a) * ((q * 0.137) % 1), gy - ((now / 7 + q * 53) % 40) * k * 0.7, 5 * k, q % 2 ? '#ff7a1ecc' : '#ffc23ecc'); }
    else if (d.kind === 'val') { c.font = `${26 * k}px system-ui`; c.textAlign = 'center'; for (let q = 0; q < 7; q++) { const p = f.x - q * 230; if (p > 0) { c.save(); c.translate(posOf(f.side, p), gy - Math.abs(Math.sin(now / 80 + q)) * 8); c.scale(f.side ? 1 : -1, 1); c.fillText('🐗', 0, 0); c.restore(); } } }
    else if (d.kind === 'dim') { const r = px(d.r) - px(0); for (let q = 0; q < 18; q++) ball(x - r + 2 * r * ((q * 0.171) % 1), gy - (12 + (q * 37) % 46) * k + Math.sin(now / 400 + q) * 4, (13 + q % 4 * 3) * k, '#c9ced655'); }
    else if (d.kind === 'zarek') { const r = px(d.r) - px(0); box(x - r, 0, 2 * r, gy, '#8ff3ff33'); box(x - r * 0.35, 0, r * 0.7, gy, '#ffffffaa'); ball(x, gy, r * 0.8, '#8ff3ff88'); }
  }

  function draw(st, f, now) {
    len = st.lanes[0].len;
    const [A, B] = st.sides, fa = Math.max(0, ...A.units.map((u) => u.x)), fb = len - Math.max(0, ...B.units.map((u) => u.x));
    if (follow && WW > W) { // Boj na sredino; ko sta čeli daleč narazen, gleda na moje čelo (ali na napadalca pred mojo bazo).
      const mine = A.units.length ? px(fa) + W * 0.2 : B.units.length ? px(fb) : 0;
      const goal = (A.units.length && B.units.length && px(fb) - px(fa) < W * 0.7 ? (px(fa) + px(fb)) / 2 : mine) - W / 2; cam += (goal - cam) * 0.06; clamp(); }
    const pal = SKY[Math.max(A.era, B.era)], sky = c.createLinearGradient(0, 0, 0, gy); sky.addColorStop(0, pal[0]); sky.addColorStop(1, pal[1]); c.fillStyle = sky; c.fillRect(0, 0, W, H);
    for (const [q, h, col] of [[0.25, 105, '#8a94a8'], [0.5, 60, '#6f8a6a']]) { c.fillStyle = col; c.beginPath(); c.moveTo(0, gy); for (let x = 0; x <= W + 12; x += 12) { const v = x + cam * q; c.lineTo(x, gy - k * h * (0.55 + 0.25 * Math.sin(v / 90) + 0.2 * Math.sin(v / 37 + 2))); } c.lineTo(W, gy); c.fill(); }
    c.save(); c.translate(-cam, 0);
    box(0, gy, WW, H - gy, '#5b4a33'); box(0, gy, WW, 7, '#6d8a45');
    for (let x = 30; x < WW; x += 74) box(x, gy + 16 + (x * 7) % 22, 12, 3, '#0002');
    for (const x of st.fx) if (SPECIALS[x.k].kind === 'cona') special(x, now);
    st.sides.forEach((s, i) => base(s, i, now));
    const seen = new Set();
    st.sides.forEach((s, i) => {
      for (const u of [...s.units].reverse()) {
        const d = s.def.u[u.u] || UNITS[u.u], id = key(i, u.id), x0 = prev.get(id) ?? u.x, x = posOf(i, x0 + (u.x - x0) * f), moving = u.x !== x0;
        seen.add(id); last.set(id, [x, gy - 24 * k]);
        const l = now - (lunge.get(id) || -999), swing = l < 220 ? Math.sin(l / 220 * Math.PI) : 0;
        c.save(); c.translate(x, gy + 3); c.scale(i ? -k : k, k);
        if (d.traits?.zalet && u.run >= d.traits.zalet) for (const o of [-34, -24, -14]) line(-30, o, -46, o, 2, '#ff9d3a');
        c.globalAlpha = now - (flash.get(id) || -999) < 70 ? 0.55 : 1;
        figure(u.u, COLORS[i], moving ? Math.sin(now / 70 + u.id) : 0.7, swing);
        if (d.traits?.scit || u.sh > 0) { c.strokeStyle = '#8fe0ff'; c.lineWidth = 2; c.beginPath(); if (u.sh > 0) c.ellipse(0, d.elite ? -32 : -21, d.elite ? 34 : 24, d.elite ? 38 : 28, 0, 0, 7); else c.arc(2, -20, 25, -1.1, 1.1); c.stroke(); }
        if (d.traits?.kritje && u.still) for (const o of [10, 17, 24]) box(o - 3, -6, 9, 6, '#a89a70');
        c.restore();
        const top = gy - (d.elite ? 82 : 52) * k, w = (d.elite ? 40 : 24), q = Math.max(0, u.hp / d.hp);
        box(x - w / 2, top, w, 5, '#000a'); box(x - w / 2, top, w * q, 5, q > 0.5 ? '#6fe07a' : q > 0.25 ? '#ffd45e' : '#ff6b5e');
        if (u.sh > 0) box(x - w / 2, top - 3, w * u.sh / d.traits.polje, 3, '#8ff3ff');
        mini(d.cls, x, top - 10, 5, COLORS[i]);
      }
    });
    for (const x of st.fx) if (SPECIALS[x.k].kind !== 'cona') special(x, now);
    parts = parts.filter((p) => now - p.t < p.d);
    for (const p of parts) {
      const q = (now - p.t) / p.d;
      if (p.k === 'shot') { const x = p.a[0] + (p.b[0] - p.a[0]) * q, y = p.a[1] + (p.b[1] - p.a[1]) * q - Math.sin(q * Math.PI) * p.arc; ball(x, y, 4.5, DARK); ball(x, y, 3.3, p.col); continue; }
      c.globalAlpha = 1 - q * q;
      if (p.k === 'boom') { c.globalAlpha *= 0.5; ball(p.a[0], p.a[1], Math.min(p.r, 70 * k) * (0.3 + 0.7 * q), p.big ? '#ff7a1e' : '#ffc23e'); }
      else if (p.k === 'txt') { c.textAlign = 'center'; c.font = p.f + ' system-ui'; c.lineWidth = 3; c.strokeStyle = '#000b'; c.strokeText(p.s, p.a[0], p.a[1] - 26 * q); c.fillStyle = p.col; c.fillText(p.s, p.a[0], p.a[1] - 26 * q); }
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
