/* =====================================================================
   ARKANA — risbe 2. kompleta »Mrak nad Barjem« (SVG, isti slog kot art.js).
   makeSet2(h) dobi pomočnike iz art.js in vrne { bodies, objects, backdrop, extra }:
     bodies    nova telesa: rodovi Mrčes, Coprnica, Rastje in posebna telesa (card.art.b: Snop, Zelva, Zaba …)
     objects   predmeti urokov in zank (card.art.obj)
     backdrop  motiv ozadja kompleta: trsje, koli v vodi, megla, blodne lučke
     extra     dodatki bitij, ki veljajo za več teles (kopa, metla, mejnik, palica, toča …)
   ===================================================================== */
export function makeSet2(h) {
  const { f1, dark, light, mix, wings, horns, crown, hat, flames, beard } = h;
  const line = (P, d, col, w = 2, o = '') => P.p(d, 'none', `stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${o}`);
  const glow = (P, x, y, r, col = '#e8ffd0') => P.raw(`<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r)}" fill="${col}" opacity=".22"/><circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r * 0.6)}" fill="${col}" opacity=".35"/>`);
  const wisp = (P, x, y, s, col = '#c8ffe0') => {
    glow(P, x, y, 15 * s, col);
    P.p(`M${f1(x - 5 * s)} ${f1(y + 2 * s)} Q${f1(x - 6 * s)} ${f1(y - 6 * s)} ${f1(x + 1 * s)} ${f1(y - 14 * s)} Q${f1(x + 1 * s)} ${f1(y - 7 * s)} ${f1(x + 5 * s)} ${f1(y - 3 * s)} Q${f1(x + 7 * s)} ${f1(y + 6 * s)} ${f1(x)} ${f1(y + 7 * s)} Q${f1(x - 5 * s)} ${f1(y + 7 * s)} ${f1(x - 5 * s)} ${f1(y + 2 * s)}Z`, light(col, 0.35), `stroke="${dark(col, 0.35)}" stroke-width="1"`);
  };
  const broom = (P, x1, y1, x2, y2, col = '#d8a24a') => {
    const a = Math.atan2(y2 - y1, x2 - x1), c = Math.cos(a), s = Math.sin(a);
    const at = (u, v) => `${f1(x2 + c * u - s * v)} ${f1(y2 + s * u + c * v)}`;
    line(P, `M${x1} ${y1} L${x2} ${y2}`, '#3a2616', 6); line(P, `M${x1} ${y1} L${x2} ${y2}`, '#8a5f36', 3.4);
    P.p(`M${at(-4, -4)} Q${at(10, -14)} ${at(34, -15)} L${at(28, -6)} L${at(37, -2)} L${at(29, 4)} L${at(35, 12)} Q${at(12, 13)} ${at(-4, 4)}Z`, col, 'stroke="#4a2e12" stroke-width="1.8" stroke-linejoin="round"');
    for (const v of [-7, 0, 7]) line(P, `M${at(4, v * 0.5)} L${at(25, v)}`, '#7a4f20', 1.2, 'opacity=".7"');
    line(P, `M${at(1, -6)} L${at(1, 6)}`, '#a8342a', 3);
  };
  const reeds = (P, x, y, s, n = 4, col = '#5a6b3a') => {
    for (let i = 0; i < n; i++) {
      const dx = i * 7 * s, hh = (42 + (i * 17) % 23) * s, lean = ((i % 3) - 1) * 4 * s;
      line(P, `M${f1(x + dx)} ${y} Q${f1(x + dx)} ${f1(y - hh * 0.6)} ${f1(x + dx + lean)} ${f1(y - hh)}`, col, 2 * s);
      if (i % 2 === 0) line(P, `M${f1(x + dx + lean)} ${f1(y - hh)} l0 ${f1(-11 * s)}`, '#5a3a20', 5 * s);
      else line(P, `M${f1(x + dx)} ${f1(y - hh * 0.4)} q ${f1(8 * s)} ${f1(-10 * s)} ${f1(13 * s)} ${f1(-9 * s)}`, col, 1.8 * s);
    }
  };
  const water = (P, y, col = '#1c3a44', o = 0.85) => {
    P.p(`M0 ${y} Q50 ${y - 5} 100 ${y} T200 ${y} L200 150 L0 150Z`, col, `opacity="${o}"`);
    for (let i = 0; i < 3; i++) line(P, `M${18 + i * 58} ${y + 11 + (i % 2) * 8} q 12 -4 24 0`, light(col, 0.35), 1.6, 'opacity=".55"');
  };
  const spiral = (P, x, y, r0, col, w = 3) => line(P, `M${x} ${y} q ${r0 * 0.4} ${-r0 * 0.5} ${r0 * 0.8} 0 q ${-r0 * 0.1} ${r0 * 0.9} ${-r0 * 1.1} ${r0 * 0.5} q ${-r0 * 0.6} ${-r0 * 1.2} ${r0 * 0.5} ${-r0 * 1.4} q ${r0 * 1.2} 0 ${r0 * 1.1} ${r0 * 1.2}`, col, w);
  const stone = (P, x, y, s, col = '#8a8a84') => P.p(`M${f1(x - 15 * s)} ${y} L${f1(x - 13 * s)} ${f1(y - 34 * s)} Q${f1(x)} ${f1(y - 48 * s)} ${f1(x + 13 * s)} ${f1(y - 33 * s)} L${f1(x + 16 * s)} ${y}Z`, col, `stroke="${dark(col, 0.6)}" stroke-width="2" stroke-linejoin="round"`);
  const pile = (P, x, y, hh, w = 8) => {
    P.p(`M${x - w / 2} ${y} L${x - w / 2} ${y - hh} L${x + w / 2} ${y - hh} L${x + w / 2} ${y}Z`, '#6b4c2e', 'stroke="#2e1c0e" stroke-width="1.6"');
    P.e(x, y - hh, w / 2, w / 5, '#a88050', 'stroke="#2e1c0e" stroke-width="1.2"');
  };
  const flower = (P, x, y, s, col, mid = '#ffd85a', n = 5) => {
    for (let i = 0; i < n; i++) { const a = (i / n) * 360; P.e(x, y - 7 * s, 3.8 * s, 6.5 * s, col, `transform="rotate(${f1(a)} ${f1(x)} ${f1(y)})" stroke="${dark(col, 0.4)}" stroke-width="1"`); }
    P.e(x, y, 3.4 * s, 3.4 * s, mid, `stroke="${dark(mid, 0.4)}" stroke-width="1"`);
  };
  const toad = (P, x, y, s, col, spots) => {
    for (const sg of [-1, 1]) P.e(x + sg * 24 * s, y + 10 * s, 14 * s, 9 * s, col, P.st(1.8));
    P.e(x, y, 30 * s, 20 * s, col);
    P.e(x, y + 8 * s, 20 * s, 10 * s, light(P.a, 0.2), P.st(1));
    for (const sg of [-1, 1]) {
      P.e(x + sg * 13 * s, y - 18 * s, 8 * s, 8 * s, col, P.st(1.8));
      P.e(x + sg * 13 * s, y - 18 * s, 5 * s, 5 * s, '#ffe27a', false);
      P.e(x + sg * 13 * s, y - 18 * s, 3.4 * s, 1.5 * s, '#1a1424', false);
      line(P, `M${f1(x + sg * 22 * s)} ${f1(y + 18 * s)} l${f1(sg * 8 * s)} 2 m${f1(sg * -8 * s)} -2 l${f1(sg * 5 * s)} 6 m${f1(sg * -5 * s)} -6 l0 7`, P.ol, 2.2);
    }
    line(P, `M${f1(x - 15 * s)} ${f1(y - 5 * s)} Q${x} ${f1(y + 3 * s)} ${f1(x + 15 * s)} ${f1(y - 5 * s)}`, P.ol, 2);
    if (spots) for (const [dx, dy, q] of [[-20, -3, 3.4], [-15, 8, 2.6], [19, 0, 3.4], [16, 9, 2.4], [0, -11, 3], [-6, -15, 2], [24, 9, 2.6], [-27, 9, 2.6]]) P.e(x + dx * s, y + dy * s, q * s, q * 0.85 * s, light(col, 0.28), `stroke="${P.ol}" stroke-width="1"`);
  };

  /* ------------------------------------------------------------ telesa */
  const bodies = {
    'Mrčes'(P, r, x) {
      if (x.includes('roj')) {
        for (let i = 0; i < 13; i++) {
          const a = i * 2.4, q = 10 + i * 4.6, mx = 100 + Math.cos(a) * q * 1.25, my = 76 + Math.sin(a) * q * 0.8, s = i % 4 === 0 ? 1.25 : 0.85;
          for (const sg of [-1, 1]) P.e(mx + sg * 5 * s, my - 5 * s, 6 * s, 2.4 * s, P.a, `opacity=".75" transform="rotate(${sg * -32} ${f1(mx + sg * 5 * s)} ${f1(my - 5 * s)})" stroke="${P.ol}" stroke-width=".8"`);
          P.e(mx, my, 3 * s, 6 * s, P.c, P.st(1));
          P.e(mx, my - 6 * s, 2.7 * s, 2.7 * s, P.c, P.st(1));
          line(P, `M${f1(mx)} ${f1(my - 8 * s)} l0 ${f1(-5 * s)} M${f1(mx - 2)} ${f1(my + 2)} l${f1(-5 * s)} ${f1(7 * s)} M${f1(mx + 2)} ${f1(my + 2)} l${f1(5 * s)} ${f1(7 * s)}`, P.ol, 1);
        }
        return { head: [100, 40], hand: [136, 90] };
      }
      if (x.includes('dolg')) {   // kačji pastir: dolgo tanko telo, dva para kril
        P.raw('<g transform="rotate(-24 100 78)">');
        for (const sg of [-1, 1]) for (const [dy, l] of [[-7, 47], [7, 42]]) {
          P.e(100 + sg * l * 0.62, 70 + dy, l * 0.62, 8, P.a, `opacity=".72" transform="rotate(${sg * dy * 1.7} 100 ${70 + dy})" stroke="${P.ol}" stroke-width="1.3"`);
          line(P, `M100 ${70 + dy} l${sg * l} ${dy * 0.85}`, P.ol, 0.8, 'opacity=".5"');
        }
        for (let k = 0; k < 7; k++) P.e(100, 84 + k * 8, 4.2 - k * 0.2, 5.2, k % 2 ? dark(P.c, 0.35) : P.c, P.st(1.2));
        P.e(100, 70, 8, 12, P.M);
        for (const sg of [-1, 1]) { P.e(100 + sg * 7, 53, 8, 8, mix(P.c, '#8affc8', 0.45), P.st(1.5)); P.e(100 + sg * 5, 50, 2.2, 2.2, '#fff', false); }
        P.raw('</g>');
        return { head: [84, 46], hand: [130, 84] };
      }
      const bee = x.includes('proge');
      if (x.includes('sij')) glow(P, 100, 112, 40, '#ffe95a');
      for (const sg of [-1, 1]) {
        P.e(100 + sg * 30, 66, 27, 13, bee ? P.a : light(P.a, 0.6), `opacity=".7" transform="rotate(${sg * -24} ${100 + sg * 30} 66)" stroke="${P.ol}" stroke-width="1.4"`);
        P.e(100 + sg * 24, 84, 18, 9, bee ? P.a : light(P.a, 0.6), `opacity=".6" transform="rotate(${sg * 12} ${100 + sg * 24} 84)" stroke="${P.ol}" stroke-width="1.2"`);
        for (const k of [0, 1, 2]) line(P, `M${100 + sg * 12} ${80 + k * 9} l${sg * 13} ${5 + k * 2} l${sg * 3} 9`, P.ol, 2);
      }
      P.e(100, 102, 18, 28, P.M);
      if (bee) for (const [y, w] of [[90, 16], [102, 18], [114, 16]]) P.p(`M${100 - w} ${y - 3} Q100 ${y + 4} ${100 + w} ${y - 3} L${100 + w} ${y + 3} Q100 ${y + 10} ${100 - w} ${y + 3}Z`, '#3a2616', false);
      else { P.p('M83 106 Q100 114 117 106 Q117 130 100 130 Q83 130 83 106Z', '#fff07a', 'stroke="#c8941a" stroke-width="1.6"'); line(P, 'M85 114 Q100 121 115 114 M88 122 Q100 128 112 122', '#c8941a', 1.4); }
      P.e(100, 76, 14, 12, bee ? light(P.c, 0.2) : P.c);
      P.e(100, 56, 15, 13, bee ? '#4a3018' : P.c);
      line(P, 'M93 45 Q86 32 77 34 M107 45 Q114 32 123 34', P.ol, 2.2);
      P.e(77, 34, 2.4, 2.4, P.a, P.st(1)); P.e(123, 34, 2.4, 2.4, P.a, P.st(1));
      P.eyes(100, 55, 15, 5);
      return { head: [100, 34], hand: [128, 96] };
    },
    Coprnica(P, r, x) {
      const flying = x.includes('metla') && !x.includes('ruta');
      const hx = 100, hy = 58;
      if (x.includes('luna')) P.raw('<circle cx="100" cy="62" r="46" fill="#f4e8ff" opacity=".75"/><circle cx="86" cy="50" r="7" fill="#b89ad0" opacity=".35"/><circle cx="120" cy="76" r="9" fill="#b89ad0" opacity=".3"/>');
      if (flying) broom(P, 28, 108, 150, 122);
      // plašč
      if (flying) P.p(`M${hx - 10} 74 Q${hx - 40} 92 ${hx - 56} 88 Q${hx - 40} 116 ${hx - 20} 122 L${hx + 26} 128 Q${hx + 26} 92 ${hx + 10} 74Z`, P.M);
      else P.p(`M${hx - 10} 74 Q${hx - 28} 98 ${hx - 34} 134 L${hx + 34} 134 Q${hx + 28} 98 ${hx + 10} 74Z`, P.M);
      if (!flying) { P.p(`M${hx - 13} 94 L${hx + 13} 94 L${hx + 18} 131 L${hx - 18} 131Z`, P.A, P.st(1.4)); line(P, `M${hx - 14} 94 L${hx + 14} 94`, P.ol, 3); }
      // roke
      line(P, `M${hx + 10} 82 Q${hx + 28} 94 ${hx + 34} ${flying ? 116 : 88}`, P.ol, 9); line(P, `M${hx + 10} 82 Q${hx + 28} 94 ${hx + 34} ${flying ? 116 : 88}`, P.c, 6);
      line(P, `M${hx - 10} 82 Q${hx - 26} 94 ${hx - 32} 106`, P.ol, 9); line(P, `M${hx - 10} 82 Q${hx - 26} 94 ${hx - 32} 106`, P.c, 6);
      P.e(hx + 34, flying ? 116 : 87, 4, 4, '#f0ccb0', P.st(1.2)); P.e(hx - 32, 107, 4, 4, '#f0ccb0', P.st(1.2));
      // lasje in glava
      const hair = x.includes('ruta') ? '#e0dcd4' : P.a;
      P.p(`M${hx - 15} ${hy - 4} Q${hx - 25} ${hy + 22} ${hx - 19} ${hy + 33} L${hx - 10} ${hy + 22} L${hx + 10} ${hy + 22} L${hx + 19} ${hy + 33} Q${hx + 25} ${hy + 22} ${hx + 15} ${hy - 4}Z`, hair, P.st(1.4));
      P.e(hx, hy + 2, 14, 15, '#f0ccb0', P.st(1.6));
      P.p(`M${hx - 1} ${hy + 3} Q${hx + 8} ${hy + 6} ${hx + 4} ${hy + 11} L${hx - 3} ${hy + 9}Z`, '#e0a888', P.st(1));
      P.eyes(hx, hy, 12, 3.4);
      line(P, `M${hx - 6} ${hy + 13} Q${hx + 2} ${hy + 17} ${hx + 8} ${hy + 11}`, '#7a2a3a', 1.6);
      if (x.includes('ruta')) {
        P.p(`M${hx - 17} ${hy + 4} Q${hx - 19} ${hy - 18} ${hx} ${hy - 19} Q${hx + 19} ${hy - 18} ${hx + 17} ${hy + 4} Q${hx + 12} ${hy - 9} ${hx} ${hy - 9} Q${hx - 12} ${hy - 9} ${hx - 17} ${hy + 4}Z`, P.A, P.st(1.6));
        for (const [dx, dy] of [[-10, -11], [0, -14], [10, -11]]) P.e(hx + dx, hy + dy, 1.5, 1.5, '#fff6d8', false);
        P.p(`M${hx - 5} ${hy + 17} L${hx} ${hy + 14} L${hx + 5} ${hy + 17} L${hx + 8} ${hy + 25} L${hx} ${hy + 19} L${hx - 8} ${hy + 25}Z`, P.A, P.st(1.2));
        if (x.includes('metla')) broom(P, hx + 44, 48, hx + 34, 108);
      } else {
        P.p(`M${hx - 17} ${hy - 8} Q${hx - 8} ${hy - 34} ${hx + 14} ${hy - 46} Q${hx + 8} ${hy - 30} ${hx + 17} ${hy - 8}Z`, P.M);
        P.p(`M${hx - 16} ${hy - 13} Q${hx} ${hy - 7} ${hx + 15} ${hy - 14} L${hx + 16} ${hy - 8} L${hx - 17} ${hy - 8}Z`, P.A, P.st(1.2));
        P.e(hx, hy - 7, 27, 5, P.c);
      }
      if (x.includes('ogrlica')) for (let i = -3; i <= 3; i++) P.e(hx + i * 5, 79 - Math.abs(i) * 1.6, 2.6, 2.6, i ? '#ffd23a' : P.a, P.st(0.9));
      if (x.includes('kosara')) {
        P.p(`M${hx + 24} 92 Q${hx + 38} 72 ${hx + 52} 92`, 'none', 'stroke="#6a4420" stroke-width="2.6"');
        for (const [dx, c] of [[28, '#8ac85a'], [35, '#e86ab0'], [42, '#ffd85a'], [48, '#8ac85a']]) { line(P, `M${hx + dx} 94 l0 -12`, '#4a7a34', 2); P.e(hx + dx, 81, 4, 4.5, c, P.st(0.9)); }
        P.p(`M${hx + 22} 92 L${hx + 54} 92 L${hx + 49} 112 L${hx + 27} 112Z`, '#b8843e', 'stroke="#4a2e12" stroke-width="1.8" stroke-linejoin="round"');
        line(P, `M${hx + 25} 99 L${hx + 52} 99 M${hx + 26} 105 L${hx + 50} 105`, '#6a4420', 1.4);
      }
      if (x.includes('vreteno')) {
        line(P, `M${hx + 34} 58 L${hx + 34} 116`, '#3a2616', 4.4); line(P, `M${hx + 34} 58 L${hx + 34} 116`, '#a87a48', 2.4);
        P.p(`M${hx + 28} 66 Q${hx + 22} 84 ${hx + 34} 100 Q${hx + 46} 84 ${hx + 40} 66Z`, '#f2ece0', P.st(1.6));
        line(P, `M${hx + 27} 73 L${hx + 42} 77 M${hx + 25} 81 L${hx + 43} 86 M${hx + 28} 90 L${hx + 40} 94`, '#b0a48c', 1.2);
        line(P, `M${hx + 34} 100 Q${hx + 10} 126 ${hx - 32} 108`, '#f2ece0', 1.5);
        P.e(hx + 34, 110, 8, 3, '#8a5f36', P.st(1.2));
      }
      if (x.includes('toca')) {
        P.p(`M${hx + 18} 72 a 11 10 0 0 1 14 -14 a 14 12 0 0 1 26 2 a 10 9 0 0 1 3 18 l -34 0 a 8 7 0 0 1 -9 -6Z`, '#cfdcea', P.st(1.5));
        for (const [dx, y] of [[24, 96], [35, 108], [46, 94], [56, 106], [50, 122], [62, 90]]) P.e(hx + dx, y, 3.8, 3.8, '#f4fbff', 'stroke="#5f7f9a" stroke-width="1.2"');
      }
      if (x.includes('zvonec')) { P.p(`M${hx - 40} 118 Q${hx - 38} 104 ${hx - 32} 104 Q${hx - 26} 104 ${hx - 24} 118Z`, '#e0b03a', P.st(1.4)); P.e(hx - 32, 120, 2.6, 2.6, '#8a5a10', false); }
      if (!flying) P.shadow(100, 135, 38);
      return { head: [hx, hy - 42], hand: [hx + 34, 92] };
    },
    Rastje(P, r, x) {
      if (x.includes('lokvanj')) {
        water(P, 92, '#2f6f7f', 0.9);
        P.p('M40 116 Q42 100 100 100 Q160 100 160 116 Q158 130 100 130 Q80 130 70 127 L96 116 L56 124 Q42 122 40 116Z', '#4f9a5a', 'stroke="#1f4a2c" stroke-width="2" stroke-linejoin="round"');
        for (const [a, l] of [[-72, 40], [72, 40], [-48, 46], [48, 46], [-24, 50], [24, 50], [0, 52]]) P.e(100, 112 - l / 2, 9.5, l / 2, P.c, `transform="rotate(${a} 100 112)" stroke="#8a94b8" stroke-width="1.5"`);
        P.e(100, 104, 15, 10, P.a, 'stroke="#b8821a" stroke-width="1.5"');
        P.eyes(100, 101, 12, 3.6); line(P, 'M96 108 Q100 111 104 108', '#8a5a10', 1.4);
        return { head: [100, 50], hand: [138, 92] };
      }
      if (x.includes('obraz')) {   // hrast z obrazom
        for (const [cx, cy, q] of [[56, 46, 25], [144, 48, 25], [78, 28, 25], [122, 28, 26], [100, 40, 30]]) P.e(cx, cy, q * 1.15, q, P.a, `stroke="${dark(P.a, 0.55)}" stroke-width="2"`);
        for (const [cx, cy] of [[54, 40], [78, 24], [104, 18], [126, 24], [146, 44], [64, 56], [134, 58]]) line(P, `M${cx - 7} ${cy + 3} q 7 -7 14 0`, light(P.a, 0.35), 2, 'opacity=".75"');
        P.p('M76 52 Q84 70 80 98 Q76 122 52 136 L74 132 L88 136 L100 130 L114 136 L128 132 L148 136 Q124 122 120 98 Q116 70 126 52 L112 60 L100 50 L88 60Z', P.M);
        for (const sg of [-1, 1]) P.e(100 + sg * 10, 84, 5, 5.5, '#2a1a0c', false);
        for (const sg of [-1, 1]) P.e(100 + sg * 10, 84, 2.4, 2.8, '#ffd86a', false);
        line(P, 'M84 76 L96 78 M116 76 L104 78', P.ol, 3);
        P.p('M96 88 L104 88 L103 98 L97 98Z', light(P.c, 0.15), P.st(1.4));
        line(P, 'M86 105 Q100 112 114 105', P.ol, 3);
        line(P, 'M84 114 Q88 122 80 128 M116 114 Q112 122 120 128', P.ol, 1.6, 'opacity=".7"');
        return { head: [100, 18], hand: [132, 102] };
      }
      if (x.includes('rosa')) {    // rosika: lepljive lovke z rosnimi kapljami
        line(P, 'M100 132 Q96 108 100 88', '#4f7a2c', 5);
        for (const [a, l] of [[-100, 46], [-62, 54], [-28, 58], [28, 58], [62, 54], [100, 46]]) {
          const q = (a * Math.PI) / 180, ex = 100 + Math.sin(q) * l, ey = 96 - Math.cos(q) * l;
          line(P, `M100 96 Q${f1(100 + Math.sin(q) * l * 0.4)} ${f1(96 - Math.cos(q) * l * 0.75)} ${f1(ex)} ${f1(ey)}`, P.c, 4.5);
          P.e(ex, ey, 11, 9, mix(P.c, P.a, 0.35), P.st(1.5));
          for (let k = 0; k < 8; k++) {
            const t = (k / 8) * Math.PI * 2, tx = ex + Math.cos(t) * 17, ty = ey + Math.sin(t) * 15;
            line(P, `M${f1(ex + Math.cos(t) * 9)} ${f1(ey + Math.sin(t) * 7)} L${f1(tx)} ${f1(ty)}`, P.a, 1.4);
            P.e(tx, ty, 2.3, 2.3, light(P.a, 0.45), 'stroke="#b0304a" stroke-width=".7"');
          }
        }
        P.e(100, 100, 17, 15, P.M);
        P.eyes(100, 97, 14, 4.2); line(P, 'M94 106 Q100 110 106 106', P.ol, 1.6);
        P.shadow(100, 134, 34);
        return { head: [100, 40], hand: [140, 76] };
      }
      // šotni mah: puhasta kepa z zvezdicami
      for (const [cx, cy, q] of [[62, 112, 21], [138, 112, 21], [78, 94, 22], [122, 94, 22], [100, 84, 23], [100, 110, 30]]) P.e(cx, cy, q * 1.1, q, P.M, P.st(1.8));
      for (const [cx, cy] of [[60, 106], [76, 86], [100, 72], [124, 86], [142, 108], [82, 120], [118, 120]]) for (let k = 0; k < 5; k++) { const t = -Math.PI / 2 + (k - 2) * 0.55; line(P, `M${cx} ${cy} L${f1(cx + Math.cos(t) * 10)} ${f1(cy + Math.sin(t) * 10)}`, k % 2 ? P.a : light(P.c, 0.3), 2.4); }
      P.eyes(100, 100, 20, 5.4); line(P, 'M94 113 Q100 118 106 113', P.ol, 1.8);
      for (const x0 of [84, 116]) { line(P, `M${x0} 78 l0 -20`, '#a86a3a', 1.8); P.e(x0, 56, 3.4, 4.4, P.a, P.st(1)); }
      P.shadow(100, 134, 50);
      return { head: [100, 60], hand: [138, 96] };
    },
    Snop(P, r) {   // škopnik: goreč slamnat snop, ki leti
      P.raw('<g transform="rotate(-18 100 80)">');
      P.p('M84 50 Q68 18 60 22 L76 14 L86 26 L96 8 L104 26 L116 12 L120 26 L138 18 Q132 32 116 50Z', P.a, 'stroke="#a8321a" stroke-width="1.8" stroke-linejoin="round"');
      P.p('M90 48 Q88 28 98 22 Q104 34 110 24 Q114 36 110 48Z', '#ffe27a', false);
      P.p('M82 50 Q74 86 66 122 L78 116 L84 126 L94 118 L102 128 L110 118 L120 125 L124 115 L136 121 Q126 86 118 50Z', P.M);
      for (const dx of [-20, -10, 0, 10, 20]) line(P, `M${100 + dx * 0.6} 54 L${100 + dx * 1.25} 112`, dark(P.c, 0.35), 1.4, 'opacity=".7"');
      line(P, 'M80 70 Q100 78 120 70', '#8a4a1a', 5); line(P, 'M74 100 Q100 108 126 100', '#8a4a1a', 5);
      P.eyes(100, 84, 17, 5); line(P, 'M94 94 Q100 97 106 94', P.ol, 1.8);
      P.raw('</g>');
      for (const [sx, sy] of [[38, 60], [158, 84], [44, 96], [150, 40], [164, 58]]) P.e(sx, sy, 2, 2, '#ffd25a', false);
      return { head: [100, 30], hand: [134, 88] };
    },
    Zelva(P) {
      P.p('M140 112 Q152 112 160 120 L142 122Z', P.M, P.st(1.6));
      for (const lx of [66, 128]) P.e(lx, 122, 11, 8, P.M, P.st(1.6));
      P.p('M62 104 Q44 104 40 88 Q38 72 52 70 Q68 70 68 88 Q70 98 78 102Z', P.M);
      for (const [dx, dy] of [[0, 0], [8, 8], [4, 18], [14, 22]]) P.e(50 + dx, 88 + dy - 4, 1.7, 1.7, P.a, false);
      P.p('M54 114 Q58 66 104 64 Q148 66 152 114Z', dark(P.c, 0.2));
      P.p('M50 114 L156 114 Q154 122 146 122 L60 122 Q52 122 50 114Z', mix(P.c, P.a, 0.45));
      line(P, 'M86 68 L80 90 L58 98 M80 90 L92 113 M120 68 L126 90 L148 98 M126 90 L114 113 M80 90 L126 90 M103 64 L103 90', P.ol, 1.8, 'opacity=".75"');
      for (const [dx, dy] of [[72, 84], [92, 78], [110, 76], [133, 82], [70, 106], [88, 100], [104, 102], [122, 102], [138, 106], [98, 84], [118, 82]]) P.e(dx, dy, 2.2, 2, P.a, false);
      P.e(50, 80, 4, 4.4, '#ffe27a', P.st(1.2)); P.e(49.4, 80.4, 1.9, 2.4, '#1a1424', false);
      line(P, 'M40 91 Q47 95 55 92', P.ol, 1.6);
      P.shadow(100, 130, 56);
      return { head: [52, 66], hand: [80, 116] };
    },
    Zaba(P, r, x) {
      const warts = x.includes('bradavice');
      if (!warts) { P.e(100, 122, 62, 13, '#3f7f4a', 'stroke="#1c4426" stroke-width="2"'); P.p('M100 122 L160 112 L162 126Z', '#1c4a50', 'opacity=".8"'); }
      toad(P, 100, 98, 1.25, P.M, warts);
      if (!warts) { for (const sg of [-1, 1]) { P.e(100 + sg * 42, 92, 11, 10, '#f6f2d8', `opacity=".9" ${P.st(1.4)}`); line(P, `M${100 + sg * 60} 78 q ${sg * 8} 10 0 22 M${100 + sg * 70} 72 q ${sg * 12} 16 0 34`, '#e8f6d0', 2, 'opacity=".7"'); } }
      else P.shadow(100, 126, 48);
      return { head: [100, 58], hand: [140, 108] };
    },
    Mocerad(P) {   // človeška ribica: dolgo bledo telo, drobne noge, škrge, brez oči
      const d = 'M44 64 Q54 40 84 52 Q112 66 96 88 Q82 108 112 114 Q146 120 168 92';
      line(P, d, P.ol, 22); line(P, d, P.c, 17.5); line(P, 'M50 60 Q60 48 82 56 Q100 66 88 84', light(P.c, 0.55), 4, 'opacity=".8"');
      line(P, 'M150 108 Q164 98 168 88', light(P.c, 0.3), 7, 'opacity=".5"');
      P.p('M22 72 Q22 60 38 56 L54 58 L52 74 Q36 82 22 72Z', P.M);
      for (const [a, b] of [[-9, -9], [-3, -14], [5, -12]]) line(P, `M${58 + a * 0.4} 52 q ${a} ${b} ${a + 3} ${b - 3}`, P.a, 4);
      for (const [a, b] of [[-5, 9], [2, 13], [9, 10]]) line(P, `M56 74 q ${a} ${b * 0.6} ${a} ${b}`, P.a, 4);
      line(P, 'M24 70 Q34 75 44 72', P.ol, 1.6);
      for (const [x0, y0, dx] of [[86, 64, 12], [80, 96, -14], [118, 120, 5], [130, 118, 9]]) line(P, `M${x0} ${y0} l${dx} 9 m0 0 l-3 5 m3 -5 l3 5`, P.ol, 3);
      for (const [cx, cy, q] of [[152, 46, 3], [160, 34, 4.5], [148, 26, 2.5]]) P.e(cx, cy, q, q, 'none', 'stroke="#e8fbff" stroke-width="1.4" opacity=".7"');
      return { head: [40, 50], hand: [90, 70] };
    },
    Polh(P) {   // speč polh: okrogel, velike oči napol zaprte, košat rep
      line(P, 'M20 132 L182 128', '#3a2616', 11); line(P, 'M20 132 L182 128', '#7a5430', 7);
      P.p('M124 118 Q170 122 172 88 Q170 58 146 62 Q156 78 148 92 Q140 102 122 100Z', P.M);
      for (const [a, b] of [[150, 74], [156, 88], [148, 102]]) line(P, `M${a} ${b} q 6 2 10 -2`, P.ol, 1.4, 'opacity=".6"');
      P.e(102, 102, 36, 27, P.M); P.e(94, 111, 22, 15, P.a, P.st(1.2));
      for (const sg of [-1, 1]) { P.e(78 + sg * 15, 54, 9, 10, P.M); P.e(78 + sg * 15, 55, 5, 6, '#e8b8b0', false); }
      P.e(78, 74, 25, 21, P.M); P.e(74, 84, 13, 9, P.a, P.st(1));
      for (const sg of [-1, 1]) { P.e(78 + sg * 11, 72, 6, 6, '#1a1424', false); P.p(`M${71 + sg * 11} 72 Q${78 + sg * 11} 62 ${85 + sg * 11} 72Z`, P.c, P.st(1.4)); }
      P.e(74, 79, 2.8, 2.2, '#d87a7a', P.st(0.9)); line(P, 'M62 82 l-16 -3 M62 86 l-15 3 M88 84 l15 -2', P.ol, 1.1);
      P.e(82, 124, 7, 4, '#e8b8b0', P.st(1.1)); P.e(112, 125, 8, 4, '#e8b8b0', P.st(1.1));
      return { head: [78, 44], hand: [96, 108] };
    },
    Kozel(P) {   // črn kozel: zaviti rogovi, brada, vodoravne zenice
      for (const lx of [88, 100, 134, 146]) { P.p(`M${lx - 4} 100 L${lx - 3} 130 L${lx + 4} 130 L${lx + 5} 100Z`, P.M, P.st(1.5)); P.e(lx, 131, 5, 3, '#8a8074', P.st(1)); }
      P.p('M158 82 Q174 70 170 58 Q160 64 152 76Z', P.M);
      P.p('M78 82 Q112 68 156 80 Q166 98 152 110 Q112 120 84 108Z', P.M);
      P.p('M62 60 Q84 56 98 78 L92 104 Q74 98 66 80Z', P.M);
      for (const [a, b] of [[60, 14], [70, 18]]) { line(P, `M${a + 8} 42 Q${a + 16} ${b} ${a + 42} ${b + 12} Q${a + 52} ${b + 26} ${a + 38} ${b + 32}`, '#1c1408', 9); line(P, `M${a + 8} 42 Q${a + 16} ${b} ${a + 42} ${b + 12} Q${a + 52} ${b + 26} ${a + 38} ${b + 32}`, '#c8b48a', 5.4); }
      P.p('M80 50 L98 46 L86 60Z', P.M, P.st(1.5));
      P.p('M50 42 Q72 34 82 50 Q82 66 64 74 L38 76 Q30 70 36 64Z', P.M);
      P.e(41, 67, 2.2, 1.8, '#0e0a10', false); line(P, 'M38 73 Q46 74 54 70', P.ol, 1.6);
      P.p('M46 76 L60 74 Q60 92 48 100 Q44 88 46 76Z', '#5a5060', P.st(1.4));
      P.e(62, 54, 6, 5, P.a, P.st(1.4)); P.e(62, 54, 4, 1.5, '#1a1424', false);
      P.shadow(112, 133, 46);
      return { head: [62, 40], hand: [50, 90] };
    },
    Som(P) {
      P.p('M152 84 Q178 66 184 74 Q176 90 186 108 Q170 112 150 96Z', P.M);
      P.p('M112 66 L126 46 L132 70Z', P.M);
      P.p('M20 92 Q22 62 66 60 Q124 62 158 88 Q124 120 66 118 Q22 116 20 92Z', P.M);
      P.p('M24 98 Q50 112 108 110 Q84 118 60 117 Q28 114 24 98Z', light(P.a, 0.4), false);
      P.p('M86 108 L96 130 L108 106Z', P.M, P.st(1.6)); P.p('M62 104 Q72 118 88 116 L78 100Z', P.M, P.st(1.6));
      for (const [cx, cy] of [[78, 72], [96, 78], [116, 78], [104, 92], [132, 88], [86, 88]]) P.e(cx, cy, 4, 2.6, dark(P.c, 0.3), 'opacity=".6"');
      line(P, 'M20 94 Q40 104 60 94', P.ol, 2.6);
      line(P, 'M30 86 Q10 74 12 52 M36 82 Q30 60 42 44 M30 104 Q16 114 10 132 M42 108 Q36 122 42 136', P.ol, 2.6);
      P.e(54, 80, 6, 6, '#fff3c0', P.st(1.4)); P.e(53, 81, 3, 3.4, '#1a1424', false);
      for (const [cx, cy, q] of [[16, 36, 3], [26, 26, 4.5], [56, 34, 2.6]]) P.e(cx, cy, q, q, 'none', 'stroke="#e8fbff" stroke-width="1.4" opacity=".7"');
      return { head: [54, 58], hand: [86, 112] };
    },
    Mocvirnica(P, r, x) {
      const st = x.includes('storklja');   // črna štorklja: visoke rdeče noge, dolg rdeč kljun; sicer kosec
      const leg = st ? '#d8382a' : '#b08a6a', by = st ? 74 : 92;
      for (const lx of [92, 106]) line(P, `M${lx} ${by + 14} L${lx + 3} ${by + 34} L${lx - 1} 134 m0 0 l-9 3 m9 -3 l9 2`, leg, 3.4);
      P.p(`M132 ${by - 8} L160 ${by + 8} L130 ${by + 14}Z`, P.M);
      P.e(106, by, 34, 19, P.M);
      P.p(`M78 ${by - 4} Q104 ${by - 18} 138 ${by + 6} Q110 ${by + 18} 84 ${by + 10}Z`, st ? mix(P.c, '#3f7f6a', 0.35) : dark(P.c, 0.18), P.st(1.4));
      if (st) P.e(92, by + 12, 16, 8, '#f4f0e8', 'opacity=".95"');
      else for (let i = 0; i < 4; i++) line(P, `M${92 + i * 11} ${by - 8 + i * 2} q 4 6 1 13`, P.a, 2);
      const hy = st ? 34 : 60, hx = st ? 70 : 70;
      const nk = `M84 ${by - 4} Q${st ? 68 : 76} ${f1((by + hy) / 2)} ${hx} ${hy}`;
      line(P, nk, P.ol, 15); line(P, nk, P.c, 11);
      P.e(hx, hy, 12, 10.5, P.M);
      if (st) { P.p(`M${hx - 9} ${hy - 3} L${hx - 48} ${hy + 10} L${hx - 8} ${hy + 5}Z`, P.a, P.st(1.4)); P.e(hx - 2, hy - 2, 5, 4.6, P.a, false); }
      else { P.p(`M${hx - 10} ${hy - 1} L${hx - 25} ${hy + 4} L${hx - 9} ${hy + 6}Z`, '#e0a868', P.st(1.3)); line(P, `M${hx - 30} ${hy - 8} l-9 -5 M${hx - 32} ${hy + 4} l-11 0 M${hx - 29} ${hy + 15} l-9 6`, '#f6f0d8', 2); }
      P.e(hx - 2, hy - 2, 3.2, 3.4, '#fffdf6', P.st(1)); P.e(hx - 2.6, hy - 1.8, 1.7, 2, '#1a1424', false);
      P.shadow(100, 137, 30);
      return { head: [hx, hy - 12], hand: [120, by + 10] };
    },
    Netopir(P) {
      for (const sg of [-1, 1]) {
        P.p(`M${100 + sg * 8} 76 Q${100 + sg * 30} 38 ${100 + sg * 78} 42 Q${100 + sg * 82} 70 ${100 + sg * 70} 96 Q${100 + sg * 60} 82 ${100 + sg * 50} 100 Q${100 + sg * 38} 88 ${100 + sg * 28} 106 Q${100 + sg * 18} 94 ${100 + sg * 8} 102Z`, mix(P.c, P.a, 0.35));
        line(P, `M${100 + sg * 34} 52 L${100 + sg * 50} 99 M${100 + sg * 34} 52 L${100 + sg * 70} 95 M${100 + sg * 34} 52 L${100 + sg * 28} 104`, P.ol, 1.6, 'opacity=".6"');
        P.p(`M${100 + sg * 5} 58 L${100 + sg * 22} 24 L${100 + sg * 20} 58Z`, P.M, P.st(1.8));
        P.p(`M${100 + sg * 9} 55 L${100 + sg * 19} 33 L${100 + sg * 17} 56Z`, '#d8a8a8', false);
      }
      P.e(100, 92, 17, 22, P.M); P.e(100, 64, 18, 16, P.M);
      P.e(100, 70, 8, 6.5, '#d8a8a8', P.st(1.2));   // podkvast nosni list
      line(P, 'M95 73 Q94 63 100 62 Q106 63 105 73', '#7a4a52', 1.8);
      P.eyes(100, 59, 17, 3.4);
      line(P, 'M92 113 l-3 8 M108 113 l3 8', P.ol, 2.6);
      return { head: [100, 30], hand: [130, 86] };
    },
    Sova(P) {
      P.p('M66 60 Q52 92 70 122 Q100 138 130 122 Q148 92 134 60Z', P.M);
      for (let k = 0; k < 4; k++) for (let i = 0; i < 4 - (k % 2); i++) line(P, `M${82 + i * 11 + (k % 2) * 5.5} ${90 + k * 9} q 4 5 8 0`, dark(P.c, 0.45), 2);
      for (const sg of [-1, 1]) {
        P.p(`M${100 + sg * 34} 66 Q${100 + sg * 54} 96 ${100 + sg * 30} 126 Q${100 + sg * 28} 94 ${100 + sg * 34} 66Z`, dark(P.c, 0.2));
        P.p(`M${100 + sg * 14} 44 L${100 + sg * 36} 14 L${100 + sg * 34} 50Z`, P.M);
      }
      P.e(100, 56, 35, 25, P.M);
      for (const sg of [-1, 1]) { P.e(100 + sg * 15, 56, 15, 15, light(P.c, 0.45), P.st(1.6)); P.e(100 + sg * 15, 56, 10, 10, P.a, P.st(1.4)); P.e(100 + sg * 15, 56, 5, 5.4, '#1a1424', false); P.e(100 + sg * 15 - 3, 53, 2, 2, '#fff', false); }
      P.p('M94 62 L106 62 L100 76Z', '#3a3430', P.st(1.2));
      line(P, 'M34 132 L166 128', '#3a2616', 9); line(P, 'M34 132 L166 128', '#6b4c2e', 5.5);
      for (const x0 of [86, 112]) line(P, `M${x0} 123 l-4 8 M${x0} 123 l0 9 M${x0} 123 l4 8`, '#e0a040', 3);
      return { head: [100, 22], hand: [136, 100] };
    },
    Kaca(P, r, x) {
      const d = 'M150 126 Q60 138 62 112 Q66 92 112 98 Q146 102 138 80 Q128 62 98 72 Q76 78 80 54';
      line(P, d, P.ol, 23); line(P, d, P.c, 18.5); line(P, d, '#ffffff', 4, 'opacity=".65"');
      for (const [cx, cy] of [[86, 127], [112, 131], [72, 104], [100, 96], [128, 99], [134, 76], [112, 68], [88, 70]]) P.e(cx, cy, 3, 2.2, '#d0c8a8', 'opacity=".9"');
      P.p('M60 50 Q62 32 82 32 Q100 34 100 50 Q98 64 80 66 Q62 64 60 50Z', P.M);
      P.eyes(80, 47, 17, 4, { glow: '#ffe27a', slit: true });
      line(P, 'M72 57 Q80 62 88 57', P.ol, 1.6); line(P, 'M80 64 l0 9 l-4 5 m4 -5 l4 5', '#d8324a', 2);
      if (x.includes('krona')) crown(P, 80, 35, 1.15);
      P.shadow(104, 138, 54);
      return { head: [80, 24], hand: [130, 90] };
    },
    Lucka(P) {
      glow(P, 100, 78, 60, P.a); wisp(P, 100, 88, 3.2, P.a);
      P.eyes(100, 84, 14, 4.6); line(P, 'M95 95 Q100 99 105 95', P.ol, 1.6);
      wisp(P, 40, 112, 0.9, P.a); wisp(P, 164, 104, 0.75, P.a); wisp(P, 152, 40, 0.55, P.a);
      return { head: [100, 40], hand: [128, 92] };
    },
    Blatnez(P, r) {   // močvirnik: blatna gmota, porasla s trsjem
      reeds(P, 70, 62, 0.75, 3); reeds(P, 112, 60, 0.7, 3);
      P.p('M34 138 Q40 108 60 98 Q56 60 84 54 Q100 46 118 54 Q146 62 140 98 Q160 108 166 138Z', P.M);
      for (const [x0, y0, l] of [[66, 92, 16], [84, 112, 13], [120, 108, 18], [136, 92, 14], [102, 118, 12]]) { line(P, `M${x0} ${y0} l0 ${l}`, dark(P.c, 0.4), 5); P.e(x0, y0 + l, 3.6, 4.4, dark(P.c, 0.4), false); }
      P.eyes(100, 80, 26, 7, { glow: '#e8f08a' });
      P.p('M82 98 Q100 110 120 97 Q112 112 100 112 Q88 112 82 98Z', '#1c1a10', P.st(1.6));
      line(P, 'M60 108 Q36 104 30 84 m0 0 l-8 -4 m8 4 l-2 -10 m2 10 l8 -6', dark(P.c, 0.2), 7);
      for (const [cx, cy] of [[78, 60], [124, 62], [56, 112]]) P.e(cx, cy, 9, 4, '#6f8f3a', P.st(1.2));
      P.p('M14 138 Q100 124 186 138 L186 150 L14 150Z', dark(P.c, 0.45), false);
      return { head: [100, 46], hand: [30, 80] };
    },
    Megla(P) {   // Mrak: velikan iz megle nad barjem
      P.p('M18 150 Q28 92 58 78 Q62 40 100 34 Q138 40 142 78 Q172 92 182 150Z', P.M, `opacity=".94" ${P.st(1.8)}`);
      P.p('M30 92 Q8 100 8 128 Q22 122 34 128 Q44 110 52 100Z', P.M, P.st(1.6)); P.p('M170 92 Q192 100 192 128 Q178 122 166 128 Q156 110 148 100Z', P.M, P.st(1.6));
      for (const [y, o] of [[84, .28], [102, .34], [120, .42], [137, .55]]) P.p(`M-10 ${y} q 26 -9 52 0 t 52 0 t 52 0 t 60 0 l0 8 q -30 8 -60 0 t -52 0 t -52 0 t -52 0Z`, P.a, `opacity="${o}"`);
      P.p('M70 62 Q100 36 130 62 Q122 84 100 86 Q78 84 70 62Z', '#100e22', 'opacity=".75"');
      for (const sg of [-1, 1]) { glow(P, 100 + sg * 13, 64, 10, P.a); P.e(100 + sg * 13, 64, 6, 4, '#eef2ff', false); P.e(100 + sg * 13, 64, 2, 3, '#2a2648', false); }
      for (const [x0, y0, q] of [[46, 46, 2], [152, 40, 2.6], [164, 62, 1.8], [36, 66, 1.8]]) P.e(x0, y0, q, q, '#fff', 'opacity=".8"');
      return { head: [100, 34], hand: [160, 106] };
    },
  };

  /* ------------------------------------------------------------ predmeti */
  const objects = {
    metla(P) {
      P.raw('<circle cx="126" cy="92" r="46" fill="#ffb347" opacity=".3"/>');
      for (const [x0, y0, s] of [[132, 92, 1.9], [156, 106, 1.6], [112, 98, 1.3], [146, 120, 1.5]]) P.p(`M${x0 - 10 * s} ${y0 + 8} Q${x0 - 12 * s} ${y0 - 12 * s} ${x0} ${y0 - 28 * s} Q${x0 + 3} ${y0 - 12 * s} ${x0 + 10 * s} ${y0 + 8}Z`, '#ff8a2e', 'stroke="#b0321a" stroke-width="1.6"');
      broom(P, 34, 34, 120, 94, '#ffc04a');
      for (const [x0, y0] of [[96, 36], [170, 44], [60, 92], [84, 120], [180, 72]]) P.e(x0, y0, 2.2, 2.2, '#ffe27a', false);
    },
    sota(P) {
      for (const [x0, y0] of [[44, 128], [88, 130], [132, 130], [66, 108], [112, 108], [90, 86]]) {
        P.p(`M${x0 - 20} ${y0} L${x0 - 18} ${y0 - 19} L${x0 + 20} ${y0 - 19} L${x0 + 22} ${y0}Z`, '#4a3222', 'stroke="#1c1008" stroke-width="2" stroke-linejoin="round"');
        line(P, `M${x0 - 12} ${y0 - 5} L${x0 - 2} ${y0 - 9} L${x0 + 10} ${y0 - 5}`, '#ff7a2e', 2.4);
      }
      for (const [x0, y0] of [[76, 62], [104, 56], [126, 78]]) line(P, `M${x0} ${y0} q -10 -12 0 -22 t 0 -22`, '#d8cfc4', 5, 'opacity=".45"');
      P.raw('<ellipse cx="90" cy="112" rx="70" ry="34" fill="#ff6a1a" opacity=".16"/>');
    },
    kotel(P) {
      for (const [x0, s] of [[72, 1], [100, 1.3], [128, 1]]) P.p(`M${x0 - 11 * s} 140 Q${x0 - 12 * s} ${140 - 16 * s} ${x0} ${140 - 30 * s} Q${x0 + 12 * s} ${140 - 14 * s} ${x0 + 11 * s} 140Z`, '#ff9a2e', 'stroke="#b0321a" stroke-width="1.6"');
      P.p('M54 66 Q40 120 100 122 Q160 120 146 66Z', '#34303c', 'stroke="#0e0c14" stroke-width="2.6"');
      P.e(100, 66, 48, 11, '#4a4656', 'stroke="#0e0c14" stroke-width="2.6"'); P.e(100, 66, 40, 7.5, '#7ae05a', 'stroke="#2a6a1c" stroke-width="1.6"');
      for (const [x0, y0, q] of [[84, 58, 7], [108, 52, 9], [122, 62, 5], [96, 38, 5], [112, 28, 3.6]]) { P.e(x0, y0, q, q, '#a8f07a', 'stroke="#2a6a1c" stroke-width="1.4"'); P.e(x0 - q * 0.3, y0 - q * 0.3, q * 0.25, q * 0.25, '#fff', false); }
      line(P, 'M54 70 Q36 74 44 92 M146 70 Q164 74 156 92', '#8a8698', 3.4); line(P, 'M64 86 Q68 104 82 112', '#6a667a', 3);
      line(P, 'M134 62 L162 22', '#8a5f36', 5);
    },
    poziralnik(P) {
      water(P, 62, '#2f8fb8', 0.75);
      for (const [rx, ry, c] of [[78, 32, '#2a7aa0'], [60, 24, '#1f6288'], [42, 17, '#174a6c'], [26, 11, '#0f3450'], [12, 5.5, '#050f1c']]) P.e(100, 98 + (78 - rx) * 0.12, rx, ry, c, 'stroke="#bff0ff" stroke-width="1.8" stroke-opacity=".55"');
      line(P, 'M30 92 Q60 70 100 72 M170 106 Q140 128 98 124 M56 104 Q80 118 108 112', '#e6fbff', 2.6, 'opacity=".75"');
      P.p('M148 76 q 10 -7 20 0 q -10 7 -20 0 l-7 -5 l0 10Z', '#d8e8f0', 'stroke="#3a5a6a" stroke-width="1.4"');
    },
    deblak(P) {
      water(P, 96, '#256a88', 0.85);
      P.p('M22 82 Q30 112 60 114 L142 114 Q172 110 180 80 Q170 88 150 90 L50 90 Q32 90 22 82Z', '#7a5430', 'stroke="#2e1a0a" stroke-width="2.6" stroke-linejoin="round"');
      P.p('M36 90 Q100 98 166 88 L150 94 L50 95Z', '#3a2412', false);
      line(P, 'M56 102 L92 103 M104 106 L146 103 M62 109 L82 109', '#4a2e14', 1.6);
      line(P, 'M112 44 L86 124', '#b08a58', 4); P.p('M88 112 L80 136 Q86 142 92 134 L95 114Z', '#b08a58', 'stroke="#2e1a0a" stroke-width="1.6"');
      reeds(P, 8, 98, 0.8, 3);
    },
    rosa(P) {
      line(P, 'M20 136 Q90 108 178 20', '#4f8a4a', 6);
      P.p('M64 116 Q60 72 112 60 Q110 102 64 116Z', '#6fb05a', 'stroke="#2a5a2c" stroke-width="2"'); P.p('M120 88 Q148 96 176 70 Q150 58 120 88Z', '#6fb05a', 'stroke="#2a5a2c" stroke-width="2"');
      for (const [x0, y0, s] of [[94, 84, 1.8], [148, 78, 1.1], [60, 126, 1], [164, 38, 1.2], [128, 116, 1.4]]) { P.p(`M${x0} ${y0 - 14 * s} Q${x0 + 10 * s} ${y0} ${x0} ${y0 + 8 * s} Q${x0 - 10 * s} ${y0} ${x0} ${y0 - 14 * s}Z`, '#bff0ff', 'stroke="#2f7f9c" stroke-width="1.6" opacity=".95"'); P.e(x0 - 2 * s, y0 - 1 * s, 1.6 * s, 2.6 * s, '#fff', false); }
    },
    kolo(P) {   // koliščarsko kolo: dve plošči, os
      P.e(100, 78, 56, 56, '#8a6238', 'stroke="#2e1a0a" stroke-width="3"');
      line(P, 'M100 23 L100 133', '#2e1a0a', 2.6);
      for (const y0 of [50, 106]) { P.p(`M64 ${y0 - 5} L136 ${y0 - 5} L136 ${y0 + 5} L64 ${y0 + 5}Z`, '#b8884e', 'stroke="#2e1a0a" stroke-width="2"'); }
      line(P, 'M62 60 Q56 78 62 98 M74 44 Q84 34 92 33 M138 62 Q144 80 136 100 M114 122 Q124 120 130 114', '#5f4020', 1.8);
      P.p('M88 66 L112 66 L112 90 L88 90Z', '#4a2e14', 'stroke="#1c0e04" stroke-width="2"'); P.e(100, 78, 6, 6, '#c8a068', false);
      P.p('M20 142 Q100 126 180 142 L180 150 L20 150Z', '#4a3a20', false);
    },
    korenine(P) {
      for (const d of ['M0 30 Q50 34 62 70 Q70 100 40 134', 'M200 26 Q150 30 138 66 Q130 98 162 136', 'M60 0 Q70 40 96 56 Q120 76 100 110', 'M146 0 Q132 34 108 54 Q80 78 100 112', 'M0 106 Q50 96 84 118 Q110 132 150 118 Q176 110 200 118']) { line(P, d, '#2a1808', 12); line(P, d, '#7a5430', 8); line(P, d, '#a87c4c', 2, 'opacity=".6"'); }
      for (const [x0, y0, a] of [[46, 52, -30], [150, 52, 30], [82, 46, 10], [126, 92, -20], [60, 112, 20]]) P.e(x0, y0, 9, 5, '#7fb04a', `transform="rotate(${a} ${x0} ${y0})" stroke="#2a5a1c" stroke-width="1.4"`);
    },
    cvetje(P) {
      P.p('M0 116 Q60 96 110 110 T200 104 L200 150 L0 150Z', '#5f8a3a', 'stroke="#2a4a1a" stroke-width="2"');
      for (const [x0, y0, s, c] of [[40, 80, 1.5, '#e86ab0'], [78, 56, 1.8, '#ffd85a'], [116, 74, 1.5, '#f4f6ff'], [154, 54, 1.8, '#b87ae8'], [176, 92, 1.2, '#e86ab0'], [98, 104, 1.1, '#ff8a5a'], [58, 112, 1, '#f4f6ff']]) { line(P, `M${x0} ${y0} Q${x0 + 4} ${y0 + 26} ${x0} 136`, '#3f6b2a', 3); flower(P, x0, y0, s, c, c === '#ffd85a' ? '#e8862a' : '#ffd85a', 6); }
    },
    let(P) {
      P.raw('<circle cx="142" cy="46" r="28" fill="#fff4d0" opacity=".9"/><circle cx="134" cy="40" r="5" fill="#d8c890" opacity=".5"/>');
      P.p('M0 150 L52 100 L96 122 L150 92 L200 130 L200 150Z', '#26384a', 'opacity=".9"');
      for (const [x0, y0, s] of [[60, 66, 1], [118, 46, 0.72], [96, 94, 0.62]]) {
        broom(P, x0 - 34 * s, y0 - 2, x0 + 22 * s, y0 + 8 * s);
        P.p(`M${x0 - 12 * s} ${y0 + 6 * s} Q${x0 - 18 * s} ${y0 - 14 * s} ${x0} ${y0 - 22 * s} Q${x0 + 14 * s} ${y0 - 12 * s} ${x0 + 12 * s} ${y0 + 8 * s}Z`, '#1c1430', false);
        P.p(`M${x0 - 10 * s} ${y0 - 24 * s} L${x0 + 8 * s} ${y0 - 50 * s} L${x0 + 12 * s} ${y0 - 24 * s}Z`, '#1c1430', false); P.e(x0 + 1 * s, y0 - 23 * s, 17 * s, 3.4 * s, '#1c1430', false);
      }
    },
    toca(P) {
      P.p('M22 62 a 24 20 0 0 1 30 -28 a 32 26 0 0 1 60 -6 a 28 24 0 0 1 48 14 a 18 16 0 0 1 12 28 L40 72 a 16 12 0 0 1 -18 -10Z', '#7f90a8', 'stroke="#2f3f54" stroke-width="2.4" stroke-linejoin="round"');
      line(P, 'M50 50 q 14 -14 30 -4 M104 40 q 16 -12 34 4', '#b8c8da', 3, 'opacity=".7"');
      for (const [x0, y0, q] of [[44, 96, 6], [70, 118, 8], [90, 92, 6], [112, 124, 9], [132, 98, 7], [156, 116, 8], [172, 92, 5], [30, 126, 7]]) { line(P, `M${x0 + 4} ${y0 - 12} l4 -11`, '#dff2ff', 1.8, 'opacity=".7"'); P.e(x0, y0, q, q * 0.95, '#eefaff', 'stroke="#4f7f9c" stroke-width="1.6"'); P.e(x0 - q * 0.3, y0 - q * 0.3, q * 0.3, q * 0.25, '#fff', false); }
    },
    veter(P) {
      P.raw('<circle cx="150" cy="44" r="24" fill="#ffe08a" opacity=".8"/>');
      for (const [x0, y0, q] of [[26, 58, 20], [38, 92, 24], [30, 124, 17]]) line(P, `M0 ${y0} L${x0 + 78} ${y0} q 24 -1 22 ${-q} q -8 -12 -19 -2 q -5 11 7 10`, '#ffffff', 5, 'opacity=".85"');
      for (const [x0, y0, a] of [[146, 88, 25], [168, 112, -15], [132, 118, 50], [174, 74, 70]]) P.e(x0, y0, 10, 4.6, '#b8d86a', `transform="rotate(${a} ${x0} ${y0})" stroke="#4a6a1c" stroke-width="1.4"`);
    },
    piscal(P) {   // koščena piščal iz Divjih bab: votla kost z dvema celima luknjicama, konca odlomljena
      P.raw('<ellipse cx="100" cy="80" rx="80" ry="46" fill="#fffbe0" opacity=".45"/><g transform="rotate(-22 100 78)">');
      P.p('M34 70 L40 62 L38 58 Q100 70 162 58 L158 66 L166 72 L160 78 L166 88 L156 96 Q100 84 40 98 L32 90 L38 82Z', '#ead9b0', 'stroke="#5f4a24" stroke-width="2.6" stroke-linejoin="round"');
      P.p('M44 66 Q100 76 154 66', 'none', 'stroke="#fff8e0" stroke-width="3" opacity=".8"');
      for (const x0 of [84, 116]) P.e(x0, 78, 6.5, 6, '#2a1c0c', 'stroke="#8a6a3a" stroke-width="1.6"');
      P.p('M46 84 Q38 78 48 72Z', '#4a3418', false); P.p('M156 84 Q164 78 152 72Z', '#4a3418', false);
      line(P, 'M60 88 l8 -3 M134 72 l10 2', '#a88a54', 1.4); P.raw('</g>');
      for (const [x0, y0, q] of [[58, 40, 14], [130, 112, 12], [156, 98, 9]]) line(P, `M${x0} ${y0} q ${q} ${-q} ${2 * q} 0 t ${2 * q} 0`, '#b8862a', 2.2, 'opacity=".6"');
    },
    'zora-barje'(P) {
      P.raw('<circle cx="100" cy="86" r="50" fill="#fff0b0" opacity=".5"/>'); P.e(100, 88, 30, 30, '#ffd85a', 'stroke="#d8962a" stroke-width="2"');
      P.p('M0 92 Q60 76 110 88 T200 84 L200 108 L0 108Z', '#7a8a6a', 'opacity=".9"'); water(P, 102, '#6f9aa0', 0.95);
      P.p('M82 112 h36 M88 120 h24 M92 128 h16', 'none', 'stroke="#ffe9a0" stroke-width="3.4" stroke-linecap="round"');
      for (const y0 of [94, 104]) P.p(`M0 ${y0} q 30 -8 60 0 t 60 0 t 80 0 l0 5 q -40 6 -80 0 t -60 0 t -60 0Z`, '#ffffff', 'opacity=".4"');
      reeds(P, 14, 138, 1.1, 4); reeds(P, 164, 138, 1, 4);
    },
    logarica(P) {   // močvirska logarica: viseč zvonast cvet s karirastim vzorcem
      line(P, 'M86 146 Q84 78 98 44 Q104 24 122 34', '#4f7a3a', 5); line(P, 'M86 124 Q60 108 48 76 M88 108 Q116 100 128 124 M90 90 Q70 74 72 48', '#5f8f46', 5);
      P.p('M106 40 Q120 24 138 40 Q154 66 148 96 L136 86 L124 100 L112 86 L98 96 Q92 64 106 40Z', '#9a3a6a', 'stroke="#4a1430" stroke-width="2.4" stroke-linejoin="round"');
      for (let i = 0; i < 5; i++) for (let k = 0; k < 4; k++) if ((i + k) % 2 === 0) P.e(107 + k * 11, 48 + i * 9.5, 4.2, 3.6, '#f0c0dc', 'opacity=".8"');
      line(P, 'M124 38 L124 98', '#4a1430', 1.6, 'opacity=".6"');
    },
    lucke(P) {
      water(P, 104, '#1a2a3a', 0.85); for (const [x0, y0, s] of [[100, 62, 2.1], [52, 84, 1.3], [148, 80, 1.5], [78, 108, 0.8], [172, 46, 0.8], [28, 46, 0.7]]) wisp(P, x0, y0, s);
      reeds(P, 8, 146, 1, 4, '#2c3a2c'); reeds(P, 166, 146, 1, 4, '#2c3a2c');
    },
    ples(P) {
      P.raw('<ellipse cx="100" cy="116" rx="84" ry="24" fill="#ff8a3a" opacity=".25"/>');
      for (const [x0, s] of [[90, 1], [104, 1.5], [116, 1]]) P.p(`M${x0 - 9 * s} 122 Q${x0 - 10 * s} ${122 - 14 * s} ${x0} ${122 - 30 * s} Q${x0 + 10 * s} ${122 - 12 * s} ${x0 + 9 * s} 122Z`, '#ff9a2e', 'stroke="#b0321a" stroke-width="1.5"');
      for (const [x0, y0, sg] of [[42, 112, 1], [158, 112, -1], [70, 82, 1], [132, 82, -1]]) {
        P.p(`M${x0} ${y0 - 34} Q${x0 - 16} ${y0} ${x0 - 14} ${y0 + 16} L${x0 + 14} ${y0 + 16} Q${x0 + 14} ${y0} ${x0} ${y0 - 34}Z`, '#1a1028', 'stroke="#8a5ab8" stroke-width="1.4"');
        P.e(x0, y0 - 36, 7, 7, '#1a1028', 'stroke="#8a5ab8" stroke-width="1.4"'); P.p(`M${x0 - 13} ${y0 - 40} L${x0 - sg * 5} ${y0 - 62} L${x0 + 13} ${y0 - 40}Z`, '#1a1028', 'stroke="#8a5ab8" stroke-width="1.4"');
        line(P, `M${x0} ${y0 - 22} L${x0 + sg * 22} ${y0 - 36} M${x0} ${y0 - 22} L${x0 - sg * 18} ${y0 - 38}`, '#1a1028', 5);
      }
    },
    'zlo-oko'(P) {
      for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; line(P, `M${f1(100 + Math.cos(a) * 62)} ${f1(76 + Math.sin(a) * 42)} L${f1(100 + Math.cos(a) * 84)} ${f1(76 + Math.sin(a) * 60)}`, '#b86aff', 3, 'opacity=".6"'); }
      P.p('M30 76 Q100 10 170 76 Q100 138 30 76Z', '#f4ecd8', 'stroke="#1c0e2a" stroke-width="3.4" stroke-linejoin="round"');
      P.e(100, 76, 29, 29, '#7ac83a', 'stroke="#1c3a0e" stroke-width="2.6"'); for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; line(P, `M${f1(100 + Math.cos(a) * 14)} ${f1(76 + Math.sin(a) * 14)} L${f1(100 + Math.cos(a) * 26)} ${f1(76 + Math.sin(a) * 26)}`, '#3f7a1c', 1.6); }
      P.e(100, 76, 6.5, 23, '#0e0616', false); P.e(90, 64, 5, 5, '#fff', false);
      line(P, 'M30 46 Q96 6 166 36', '#1c0e2a', 7);
    },
    razpotje(P) {
      P.p('M84 150 L92 112 L20 92 L26 80 L96 96 L176 70 L182 82 L110 112 L122 150Z', '#c8a870', 'stroke="#5f4420" stroke-width="2" stroke-linejoin="round" opacity=".95"');
      P.p('M95 112 L97 22 L105 22 L107 112Z', '#7a5430', 'stroke="#2e1a0a" stroke-width="2"');
      P.p('M98 30 L150 34 L162 44 L150 54 L98 50Z', '#a87c48', 'stroke="#2e1a0a" stroke-width="2" stroke-linejoin="round"'); P.p('M104 58 L52 56 L40 66 L52 78 L104 76Z', '#a87c48', 'stroke="#2e1a0a" stroke-width="2" stroke-linejoin="round"');
      line(P, 'M110 40 l28 2 M62 66 l30 0', '#5f4020', 2);
      for (const [x0, y0] of [[132, 126], [144, 132], [138, 118]]) P.e(x0, y0, 7, 4, '#ffd23a', 'stroke="#8a5a10" stroke-width="1.4"');
    },
    koli(P) {
      water(P, 104, '#4a7a88', 0.9); for (const [x0, hh] of [[46, 44], [78, 48], [122, 48], [154, 44]]) pile(P, x0, 128, hh);
      P.p('M32 86 L168 86 L168 78 L32 78Z', '#8a6238', 'stroke="#2e1a0a" stroke-width="2"'); P.p('M58 78 L58 52 L142 52 L142 78Z', '#a87c4c', 'stroke="#2e1a0a" stroke-width="2"');
      P.p('M46 56 L100 18 L154 56Z', '#d8b46a', 'stroke="#5f4420" stroke-width="2.4" stroke-linejoin="round"'); line(P, 'M74 44 L66 52 M92 32 L80 50 M100 28 L100 50 M110 34 L122 50 M126 44 L134 52', '#8a6a30', 2);
      P.p('M90 78 L90 60 L110 60 L110 78Z', '#3a2412', 'stroke="#2e1a0a" stroke-width="1.6"'); line(P, 'M156 86 l8 34 M166 84 l8 34 M159 96 l10 -2 M161 106 l10 -2', '#8a6238', 2.6);
    },
    pozar(P) {
      P.p('M0 120 Q100 106 200 120 L200 150 L0 150Z', '#2e1c12', false);
      for (const [x0, s] of [[26, 1.6], [62, 2.3], [102, 2.9], [142, 2.2], [176, 1.7]]) { P.p(`M${x0 - 12 * s} 126 Q${x0 - 14 * s} ${126 - 16 * s} ${x0 - 2 * s} ${126 - 36 * s} Q${x0 + 2 * s} ${126 - 22 * s} ${x0 + 8 * s} ${126 - 26 * s} Q${x0 + 14 * s} ${126 - 8 * s} ${x0 + 10 * s} 126Z`, '#ff7a2a', 'stroke="#a82a12" stroke-width="1.8"'); P.p(`M${x0 - 6 * s} 126 Q${x0 - 6 * s} ${126 - 10 * s} ${x0} ${126 - 18 * s} Q${x0 + 6 * s} ${126 - 8 * s} ${x0 + 5 * s} 126Z`, '#ffe06a', false); }
      line(P, 'M18 136 L50 130 L84 140 L120 131 L160 140 L190 134', '#ff6a1a', 3);
    },
    krog(P) {
      P.e(100, 104, 78, 30, 'none', 'stroke="#ff9a3a" stroke-width="8" opacity=".4"');
      for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2 - Math.PI / 2, x0 = 100 + Math.cos(a) * 76, y0 = 104 + Math.sin(a) * 29, s = 0.9 + (Math.sin(a) + 1) * 0.45; P.p(`M${f1(x0 - 8 * s)} ${f1(y0 + 4)} Q${f1(x0 - 9 * s)} ${f1(y0 - 12 * s)} ${f1(x0)} ${f1(y0 - 25 * s)} Q${f1(x0 + 9 * s)} ${f1(y0 - 10 * s)} ${f1(x0 + 8 * s)} ${f1(y0 + 4)}Z`, i % 2 ? '#ff7a2a' : '#ffb03a', 'stroke="#a82a12" stroke-width="1.5"'); }
      P.e(100, 104, 34, 12, '#ffe6a0', 'opacity=".25"');
    },
    blato(P) {
      P.p('M0 84 Q60 74 110 82 T200 78 L200 150 L0 150Z', '#5a4426', 'stroke="#2a1c0c" stroke-width="2"');
      for (const [rx, ry] of [[70, 26], [50, 18], [31, 11]]) P.e(100, 110, rx, ry, 'none', 'stroke="#8a6c40" stroke-width="3" opacity=".8"'); P.e(100, 110, 16, 5.5, '#2a1c0c', false);
      P.p('M88 108 Q86 82 96 70 L112 74 Q108 90 114 108Z', '#6a4a2c', 'stroke="#1c1006" stroke-width="2.4"'); P.p('M92 72 L116 76 L118 66 L94 61Z', '#8a6238', 'stroke="#1c1006" stroke-width="2" stroke-linejoin="round"');   // izgubljen škorenj
      for (const [x0, y0, q] of [[46, 104, 6], [158, 116, 8], [142, 92, 5], [62, 132, 5]]) { P.e(x0, y0, q, q * 0.8, '#8a6c40', 'stroke="#2a1c0c" stroke-width="1.4"'); P.e(x0 - q * 0.3, y0 - q * 0.3, q * 0.25, q * 0.2, '#e8d8a8', false); }
    },
    struga(P) {
      P.p('M0 46 Q60 38 100 46 T200 40 L200 150 L0 150Z', '#4a6a3a', 'stroke="#22361c" stroke-width="2"');
      P.p('M128 42 Q60 62 108 84 Q168 104 60 150 L168 150 Q206 108 146 84 Q104 64 154 42Z', '#2a7a9c', 'stroke="#123a50" stroke-width="2.4"'); line(P, 'M122 60 q -14 8 0 16 M142 98 q 12 12 -8 24 M112 136 q 16 -4 26 -12', '#bff0ff', 2.4, 'opacity=".7"');
      reeds(P, 24, 112, 1.1, 5); reeds(P, 160, 78, 0.8, 4); reeds(P, 52, 146, 1, 4);
    },
    trsje(P) {
      for (let i = 0; i < 6; i++) reeds(P, 2 + i * 34, 150, 1.5 + (i % 2) * 0.35, 4, i % 2 ? '#6f7f3f' : '#4f6234');
      for (const sg of [-1, 1]) { P.e(100 + sg * 11, 100, 6.5, 5, '#ffe27a', 'stroke="#1c1408" stroke-width="2"'); P.e(100 + sg * 11, 100, 2, 4.2, '#1c1408', false); }
    },
    gozd(P) {
      P.raw('<ellipse cx="100" cy="84" rx="26" ry="44" fill="#e8f0b0" opacity=".35"/>');
      for (const [x0, w, sg] of [[24, 22, 1], [176, 22, -1], [60, 15, 1], [140, 15, -1]]) { P.p(`M${x0 - w} 150 Q${x0 - w * 0.4} 90 ${x0 - w * 0.6} 0 L${x0 + w * 0.6} 0 Q${x0 + w * 0.4} 90 ${x0 + w} 150Z`, '#4a3420', 'stroke="#140c04" stroke-width="2.6"'); line(P, `M${x0 + sg * w * 0.4} 46 Q${x0 + sg * 36} 34 ${x0 + sg * 48} 52 M${x0 + sg * w * 0.4} 92 Q${x0 + sg * 34} 82 ${x0 + sg * 46} 98`, '#4a3420', 6); line(P, `M${x0} 24 q 5 24 0 50 q -4 24 2 46`, '#1e1208', 2, 'opacity=".7"'); }
      for (const [x0, y0] of [[48, 22], [78, 12], [122, 12], [154, 22], [100, 4]]) P.e(x0, y0, 30, 17, '#2f5a2c', 'stroke="#122a12" stroke-width="2"');
    },
    vrane(P) {
      const crow = (x0, y0, s) => { P.p(`M${x0} ${y0} Q${x0 - 16 * s} ${y0 - 22 * s} ${x0 - 44 * s} ${y0 - 14 * s} L${x0 - 34 * s} ${y0 - 7 * s} L${x0 - 38 * s} ${y0 + 1} L${x0 - 24 * s} ${y0 + 1} Q${x0 - 14 * s} ${y0 + 10 * s} ${x0} ${y0 + 10 * s} Q${x0 + 14 * s} ${y0 + 10 * s} ${x0 + 24 * s} ${y0 + 1} L${x0 + 38 * s} ${y0 + 1} L${x0 + 34 * s} ${y0 - 7 * s} L${x0 + 44 * s} ${y0 - 14 * s} Q${x0 + 16 * s} ${y0 - 22 * s} ${x0} ${y0}Z`, '#1c1c28', 'stroke="#6a7a94" stroke-width="1.3"'); P.e(x0, y0 - 4 * s, 8 * s, 7.5 * s, '#1c1c28', 'stroke="#6a7a94" stroke-width="1.2"'); P.p(`M${x0 - 4 * s} ${y0 - 2 * s} L${x0} ${y0 + 9 * s} L${x0 + 4 * s} ${y0 - 2 * s}Z`, '#4a4a54', false); for (const sg of [-1, 1]) P.e(x0 + sg * 3.4 * s, y0 - 5 * s, 1.6 * s, 1.6 * s, '#ffe27a', false); };
      crow(58, 44, 0.8); crow(146, 40, 0.75); crow(40, 106, 0.8); crow(160, 100, 0.85); crow(100, 82, 1.35); crow(104, 132, 0.6);
    },
    vihar(P) {
      P.p('M0 0 L200 0 L200 46 Q170 64 140 50 Q110 70 78 52 Q40 70 0 48Z', '#3a4a64', 'stroke="#16202e" stroke-width="2"');
      P.p('M118 46 L92 84 L108 84 L88 126 L134 74 L114 74 L132 46Z', '#ffe66a', 'stroke="#8a6a10" stroke-width="2" stroke-linejoin="round"');
      const dog = (x0, y0, s) => { P.p(`M${x0 - 30 * s} ${y0} L${x0 - 44 * s} ${y0 - 12 * s} L${x0 - 26 * s} ${y0 - 8 * s} Q${x0} ${y0 - 14 * s} ${x0 + 18 * s} ${y0 - 10 * s} L${x0 + 24 * s} ${y0 - 24 * s} L${x0 + 30 * s} ${y0 - 16 * s} L${x0 + 44 * s} ${y0 - 8 * s} L${x0 + 26 * s} ${y0 - 2 * s} L${x0 + 40 * s} ${y0 + 12 * s} L${x0 + 12 * s} ${y0 + 2 * s} L${x0 - 14 * s} ${y0 + 2 * s} L${x0 - 40 * s} ${y0 + 14 * s}Z`, '#1a2234', 'stroke="#a8c8f0" stroke-width="1.5" stroke-linejoin="round"'); P.e(x0 + 30 * s, y0 - 11 * s, 2 * s, 2 * s, '#dff2ff', false); };
      dog(52, 92, 1); dog(148, 106, 1); dog(94, 136, 0.8); for (const y0 of [70, 112]) line(P, `M0 ${y0} q 22 -8 44 0 M150 ${y0 + 12} q 24 -8 50 0`, '#c8dcf4', 2.4, 'opacity=".6"');
    },
    zvon(P) {
      P.raw('<circle cx="100" cy="80" r="64" fill="#fff3c0" opacity=".4"/>'); P.p('M52 30 L148 30 L148 22 L52 22Z', '#7a5430', 'stroke="#2e1a0a" stroke-width="2"');
      P.raw('<g transform="rotate(10 100 34)">'); P.p('M90 34 Q90 26 100 26 Q110 26 110 34Z', '#b8862a', 'stroke="#5f3f0a" stroke-width="2"'); P.p('M66 112 Q78 98 78 66 Q80 36 100 36 Q120 36 122 66 Q122 98 134 112Z', '#e0aa3a', 'stroke="#5f3f0a" stroke-width="2.6" stroke-linejoin="round"'); P.p('M86 96 Q88 58 96 46', 'none', 'stroke="#fff0b0" stroke-width="5" stroke-linecap="round" opacity=".7"'); line(P, 'M76 92 Q100 98 124 92', '#8a5f14', 2.4); P.e(100, 112, 35, 6, '#8a5f14', 'stroke="#5f3f0a" stroke-width="2"'); P.e(100, 120, 7, 7, '#5f3f0a', false); P.raw('</g>');
      line(P, 'M40 62 q -14 20 0 42 M26 54 q -20 28 0 58 M162 62 q 14 20 0 42 M176 54 q 20 28 0 58', '#c8922a', 3, 'opacity=".6"');
    },
    venec(P) {
      P.p('M30 0 L170 0 L170 150 L30 150Z', '#8a6238', 'stroke="#2e1a0a" stroke-width="2.6"'); line(P, 'M65 0 L65 150 M100 0 L100 150 M135 0 L135 150', '#4a2e14', 2.4);
      P.e(100, 78, 42, 42, 'none', 'stroke="#2f5a24" stroke-width="15"'); P.e(100, 78, 42, 42, 'none', 'stroke="#5f9a3a" stroke-width="9"');
      for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2; flower(P, 100 + Math.cos(a) * 42, 78 + Math.sin(a) * 42, 0.95, '#ffd23a', '#e8862a', 5); }
      line(P, 'M100 36 L100 12', '#c8302a', 3); P.p('M100 34 L86 26 L88 42Z M100 34 L114 26 L112 42Z', '#d8362e', 'stroke="#6a1410" stroke-width="1.4"');
    },
    gobe(P) {
      P.p('M0 104 Q100 78 200 104 L200 150 L0 150Z', '#2c3f2a', 'stroke="#101c10" stroke-width="2"'); P.e(100, 116, 52, 16, '#b88aff', 'opacity=".25"');
      for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2 - Math.PI / 2, x0 = 100 + Math.cos(a) * 68, y0 = 116 + Math.sin(a) * 23, s = 0.8 + (Math.sin(a) + 1) * 0.3; P.p(`M${f1(x0 - 4 * s)} ${f1(y0)} L${f1(x0 - 3 * s)} ${f1(y0 - 15 * s)} L${f1(x0 + 3 * s)} ${f1(y0 - 15 * s)} L${f1(x0 + 4 * s)} ${f1(y0)}Z`, '#f0e6d0', 'stroke="#4a3a2a" stroke-width="1.3"'); P.p(`M${f1(x0 - 14 * s)} ${f1(y0 - 13 * s)} Q${f1(x0)} ${f1(y0 - 36 * s)} ${f1(x0 + 14 * s)} ${f1(y0 - 13 * s)}Z`, '#d8362e', 'stroke="#5f1410" stroke-width="1.6" stroke-linejoin="round"'); for (const [dx, dy] of [[-5, -18], [3, -22], [7, -16]]) P.e(x0 + dx * s, y0 + dy * s, 1.9 * s, 1.6 * s, '#fff6e8', false); }
    },
    tolmun(P) {
      P.p('M0 70 Q60 58 120 68 T200 62 L200 150 L0 150Z', '#2f3a26', 'stroke="#10160c" stroke-width="2"'); P.e(100, 106, 78, 32, '#0c1418', 'stroke="#4f5f3a" stroke-width="3"'); P.e(100, 108, 54, 20, '#162a34', 'opacity=".8"');
      P.p('M78 112 Q76 84 84 66 Q80 52 86 50 Q90 50 91 62 Q94 42 99 43 Q103 44 101 62 Q107 46 111 49 Q114 52 108 66 Q117 60 119 65 Q118 74 108 84 Q104 98 108 113Z', '#5f7a5a', 'stroke="#141e10" stroke-width="2.4" stroke-linejoin="round"');   // blatna roka
      for (const [rx, ry] of [[30, 9], [44, 14]]) P.e(93, 113, rx, ry, 'none', 'stroke="#8ab0a0" stroke-width="1.8" opacity=".6"'); reeds(P, 6, 128, 1, 4, '#3f4f2c'); reeds(P, 168, 126, 1, 4, '#3f4f2c');
    },
    mejnik(P) {
      P.p('M0 118 Q100 102 200 118 L200 150 L0 150Z', '#4a5a34', 'stroke="#1c2614" stroke-width="2"'); P.raw('<g opacity=".4">'); stone(P, 150, 112, 1.5, '#b8c0d0'); P.raw('</g>'); stone(P, 82, 126, 2.1);
      line(P, 'M66 66 L82 79 L98 66 M66 84 L82 97 L98 84', '#3f3f3c', 3.6); line(P, 'M58 110 l10 4 M100 104 l8 -4 M64 92 l6 2', '#5f5f5a', 2);
      line(P, 'M114 92 Q128 84 138 92 m0 0 l-9 -5 m9 5 l-7 7', '#e8dca8', 3.4); for (const x0 of [48, 56, 108, 116]) line(P, `M${x0} 128 q -2 -10 -5 -13 M${x0} 128 q 2 -10 4 -15`, '#8ab05a', 2.2);
    },
    brv(P) {
      P.p('M0 72 L38 76 L54 150 L0 150Z M200 72 L162 76 L146 150 L200 150Z', '#4a3a24', 'stroke="#1c1408" stroke-width="2.4" stroke-linejoin="round"'); water(P, 128, '#1c4454', 0.95);
      for (const [a, b, c, d] of [[26, 74, 84, 82], [116, 82, 174, 74]]) { line(P, `M${a} ${b} L${c} ${d}`, '#2a1808', 14); line(P, `M${a} ${b} L${c} ${d}`, '#8a6238', 10); line(P, `M${a + 8} ${b - 1} L${c - 10} ${d - 1}`, '#b88a54', 1.8); }
      P.p('M84 75 L92 80 L86 84 L94 92 L82 90Z', '#b88a54', 'stroke="#2a1808" stroke-width="1.6"'); P.p('M116 75 L108 80 L114 85 L106 91 L118 90Z', '#b88a54', 'stroke="#2a1808" stroke-width="1.6"');
      P.raw('<g transform="rotate(38 100 108)">'); P.p('M84 104 L118 102 L116 110 L86 112Z', '#8a6238', 'stroke="#2a1808" stroke-width="2"'); P.raw('</g>'); line(P, 'M32 72 l0 -26 M168 72 l0 -26', '#6b4c2e', 5); line(P, 'M32 48 Q62 66 78 58 M168 48 Q146 62 128 92', '#c8a868', 2);
    },
  };

  /* ------------------------------------------------------------ dodatki, ki se narišejo čez telo */
  function extra(P, r, x, at, card) {
    if (x.includes('kopa')) { P.p('M140 134 Q144 100 162 92 Q182 100 186 134Z', '#2c2420', 'stroke="#0e0a08" stroke-width="2"'); line(P, 'M150 122 L176 122 M154 110 L172 110', '#5f4a3a', 1.8); line(P, 'M162 90 q -8 -12 0 -22 t 0 -22', '#d8d0c8', 5, 'opacity=".55"'); P.e(156, 130, 3, 2.2, '#ff7a2a', false); P.e(170, 127, 2.4, 2, '#ff7a2a', false); }
    if (x.includes('mejnik')) { stone(P, 162, 138, 1.15); line(P, 'M154 104 L162 111 L170 104 M154 116 L162 123 L170 116', '#3f3f3c', 2.6); }
    if (x.includes('palica')) { const [hx, hy] = at.hand; line(P, `M${hx + 4} ${hy + 46} L${hx + 4} ${hy - 34}`, '#3a2616', 5.6); line(P, `M${hx + 4} ${hy + 46} L${hx + 4} ${hy - 34}`, P.a, 3.4); P.p(`M${hx} ${hy - 34} Q${hx + 14} ${hy - 48} ${hx + 24} ${hy - 34} Q${hx + 22} ${hy - 20} ${hx + 8} ${hy - 22}Z`, '#b8432e', P.st(1.4)); }
  }

  /* ------------------------------------------------------------ ozadje kompleta: barje */
  function backdrop(card, r) {
    const o = [], c = card.element === 'Ogenj' ? '#2a120c' : card.element === 'Svetloba' ? '#5f5a3a' : '#0e1a1c';
    const reed = (x, y, hh, lean) => `<path d="M${f1(x)} ${y} q 0 ${f1(-hh * 0.6)} ${f1(lean)} ${f1(-hh)}" stroke="${c}" stroke-width="1.8" fill="none"/>` + (hh > 30 ? `<path d="M${f1(x + lean)} ${f1(y - hh)} v-9" stroke="${c}" stroke-width="4.4" stroke-linecap="round"/>` : '');
    for (const x of r.range(0, 1) < 0.5 ? [18, 32] : [170, 184]) { const hh = r.range(30, 46); o.push(`<path d="M${x - 3} 134 v${f1(-hh)} h6 v${f1(hh)}z" fill="${c}"/>`); }   // ostanki kolov
    o.push(`<path d="M0 128 q 25 -6 50 0 t 50 0 t 50 0 t 50 0 v22 h-200z" fill="${c}" opacity=".55"/>`);
    for (const [a, b] of [[0, 34], [164, 200]]) for (let i = 0; i < 5; i++) o.push(reed(r.range(a, b), 146, r.range(20, 48), r.range(-5, 5)));
    for (let i = 0; i < 3; i++) { const y = 98 + i * 13; o.push(`<path d="M-10 ${y} q 30 -7 60 0 t 60 0 t 100 0 v6 q -50 6 -100 0 t -60 0 t -60 0z" fill="#f0f6f4" opacity="${0.1 + i * 0.03}"/>`); }
    for (let i = 0; i < 3; i++) { const x = f1(r.range(10, 190)), y = f1(r.range(66, 116)); o.push(`<circle cx="${x}" cy="${y}" r="6" fill="#d8ffb8" opacity=".22"/><circle cx="${x}" cy="${y}" r="2" fill="#f4ffd8" opacity=".85"/>`); }
    return `<g opacity=".6">${o.join('')}</g>`;
  }
  return { bodies, objects, extra, backdrop };
}
