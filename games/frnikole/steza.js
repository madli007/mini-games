/* =====================================================================
   DIRKA FRNIKOL — steza.js: videz dirkalne steze (tudi za Hrčkovo dirko): robniki ob ogradah, sledi vožnje, startna mesta,
   startna in ciljna vrata ter puščice v ovinkih. Samo izris; tla in ograje nariše ../krogla/render/terrain.js.
   ===================================================================== */
import * as THREE from 'three';
import { P, TILE, tileTop, tileIndex } from '../krogla/physics.js';

const TEMNA = new Set(['neon', 'darkmetal', 'metal', 'basalt', 'rust']);   // na teh tleh so sledi svetle
function platno(w, h, risi) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; risi(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
const nakljucje = seme => () => ((seme = (seme * 16807) % 2147483647) / 2147483647);

/** Sledi kotaljenja: dolge, rahlo valovite proge z mehkim robom; ponavljajo se vzdolž proge. */
const risbaSledi = barva => platno(256, 1024, (g, w, h) => {
  const r = nakljucje(41);
  for (let i = 0; i < 46; i++) {
    const x0 = w * (0.5 + (r() + r() + r() - 1.5) * 0.52), a = 3 + r() * 12, f = r() * 6.28, sir = 1.5 + r() * 7;
    g.strokeStyle = `rgba(${barva},${0.05 + r() * 0.16})`; g.lineWidth = sir; g.beginPath();
    for (let y = 0; y <= h; y += 16) { const x = x0 + Math.sin(y / h * Math.PI * 2 + f) * a; if (y) g.lineTo(x, y); else g.moveTo(x, y); }
    g.stroke();
  }
});
const sahovnica = n => platno(64 * n, 64, g => { for (let i = 0; i < n * 2; i++) for (let j = 0; j < 2; j++) { g.fillStyle = (i + j) % 2 ? '#f5f5f5' : '#15161f'; g.fillRect(i * 32, j * 32, 32, 32); } });
const napis = (t, ozadje, barva) => platno(1024, 160, (g, w, h) => {
  g.fillStyle = ozadje; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 64; i++) for (const [y, o] of [[0, 0], [16, 1], [h - 32, 0], [h - 16, 1]]) { g.fillStyle = (i + o) % 2 ? '#f5f5f5' : '#15161f'; g.fillRect(i * 16, y, 16, 16); }
  g.fillStyle = barva; g.font = '900 88px system-ui, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, w / 2, h / 2 + 4);
});
const puscice = (ozadje, barva) => platno(512, 160, (g, w, h) => {
  g.fillStyle = ozadje; g.fillRect(0, 0, w, h); g.strokeStyle = barva; g.lineWidth = 34; g.lineJoin = 'miter';
  for (let i = 0; i < 3; i++) { const x = 90 + i * 145; g.beginPath(); g.moveTo(x, 24); g.lineTo(x + 62, h / 2); g.lineTo(x, h - 24); g.stroke(); }
  g.strokeStyle = barva; g.lineWidth = 8; g.strokeRect(4, 4, w - 8, h - 8);
});

/**
 * @param {{L, w, look, q, parent}} ctx  L: proga (path, widths, splits, grid, finish, loop) v obliki za Kroglo; parent: skupina, ki se počisti s progo
 */
export function okrasiStezo({ L, w, look, q, parent }) {
  const g = w.g, th = L.theme || {}, dodaj = (geo, mat, senca = false) => { const m = new THREE.Mesh(geo, mat); m.receiveShadow = true; m.castShadow = senca && q.shadows; parent.add(m); return m; };
  const tip = (x, z) => { const i = tileIndex(w, x, z); return i < 0 ? TILE.void : g.type[i]; };
  const vrhTal = (x, z) => { const i = tileIndex(w, x, z); return i < 0 || g.type[i] === TILE.void || g.type[i] === TILE.wall ? NaN : tileTop(w, i, x, z); };
  const temna = TEMNA.has(look.floor), led = look.id === 'ice' || look.id === 'crystal';

  /* ------------------------------------------------ robniki ob ogradah (poševni, manjši od odmika krogle, zato se je ne dotaknejo) */
  {
    const p = [], n = [], c = [], bela = new THREE.Color('#f4f4ee'), druga = new THREE.Color(led ? '#2f7fd0' : temna ? '#ffb020' : '#d8382f'), S = 0.16, V = 0.085;
    for (let i = 0; i < g.type.length; i++) {
      const t = g.type[i];
      if (t === TILE.void || t === TILE.wall || t === TILE.fall) continue;
      const cx = i % g.W, cz = (i / g.W) | 0;
      for (const [ox, oz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        if (tip(cx + 0.5 + ox, cz + 0.5 + oz) !== TILE.wall) continue;
        for (let k = 0; k < 2; k++) {
          const tocka = (a, od, y) => { const u = a * 0.9998 + 0.0001, x = ox ? cx + (ox > 0 ? 1 - od : od) : cx + u, z = oz ? cz + (oz > 0 ? 1 - od : od) : cz + u, m = 0.0002; return [x, tileTop(w, i, Math.min(cx + 1 - m, Math.max(cx + m, x)), Math.min(cz + 1 - m, Math.max(cz + m, z))) + y, z]; };
          const A = tocka(k / 2, 0, V), B = tocka((k + 1) / 2, 0, V), C = tocka((k + 1) / 2, S, 0.012), D = tocka(k / 2, S, 0.012);
          const barva = (cx + cz + k) % 2 ? bela : druga, obrni = ox ? ox > 0 : oz < 0;
          for (const v of obrni ? [A, D, C, A, C, B] : [A, C, D, A, B, C]) { p.push(...v); n.push(-ox * 0.42, 0.91, -oz * 0.42); c.push(barva.r, barva.g, barva.b); }
        }
      }
    }
    if (p.length) {
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
      dodaj(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, side: THREE.DoubleSide }));
    }
  }

  /* ------------------------------------------------ sledi vožnje po sredini poti */
  {
    const p = [], n = [], c = [], uv = [], ix = [], PREK = 8;
    const trak = (pot, sir) => {
      const T = []; let s = 0;
      for (let i = 0; i < pot.length - 1; i++) for (let k = 0; k < 3; k++) T.push([pot[i][0] + (pot[i + 1][0] - pot[i][0]) * k / 3, pot[i][1] + (pot[i + 1][1] - pot[i][1]) * k / 3, sir(i)]);
      let prej = null;
      T.forEach(([x, z, sr], i) => {
        const a = T[Math.max(0, i - 4)], b = T[Math.min(T.length - 1, i + 4)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l, pol = Math.min(1.9, sr * 0.36);
        if (i) s += Math.hypot(x - T[i - 1][0], z - T[i - 1][1]);
        const vrsta = [], konec = Math.min(1, i / 8, (T.length - 1 - i) / 8);
        for (let j = 0; j <= PREK; j++) {
          const u = j / PREK * 2 - 1, vx = x + nx * u * pol, vz = z + nz * u * pol, y = vrhTal(vx, vz), t = tip(vx, vz);
          vrsta.push({ i: p.length / 3, y });
          p.push(vx, (Number.isFinite(y) ? y : -50) + 0.009, vz); n.push(0, 1, 0); uv.push((u + 1) / 2, s / 7); c.push(1, 1, 1, t === TILE.conveyor || t === TILE.glue ? 0 : konec);
        }
        // čez luknje, zidove in stopnice traku ni
        if (prej) for (let j = 0; j < PREK; j++) { const y = [prej[j].y, prej[j + 1].y, vrsta[j].y, vrsta[j + 1].y]; if (y.every(Number.isFinite) && Math.max(...y) - Math.min(...y) < 0.32) ix.push(prej[j].i, prej[j + 1].i, vrsta[j].i, vrsta[j].i, prej[j + 1].i, vrsta[j + 1].i); }
        prej = vrsta;
      });
    };
    trak(L.loop ? L.path.slice(0, L.finish + 1) : L.path, i => L.widths?.[i] || 4);
    for (const s of L.splits || []) trak([L.path[s.from], ...s.alt, L.path[s.to]], () => s.w || 3);
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setAttribute('color', new THREE.Float32BufferAttribute(c, 4)); geo.setIndex(ix);
    const map = risbaSledi(led || temna ? '235,245,255' : '40,26,16'); map.wrapT = THREE.RepeatWrapping;
    dodaj(geo, new THREE.MeshStandardMaterial({ map, vertexColors: true, transparent: true, opacity: temna ? 0.5 : 0.55, depthWrite: false, roughness: 0.9, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 })).renderOrder = 1;
  }

  /* ------------------------------------------------ startna mesta, startna in ciljna vrata */
  const smer = i => { const a = L.path[Math.max(0, i - 1)], b = L.path[Math.min(L.path.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  const zlato = '#ffd23f', temno = '#12142a';
  const kovina = new THREE.MeshStandardMaterial({ color: '#d9dde6', roughness: 0.35, metalness: 0.75 }), steber = new THREE.MeshStandardMaterial({ color: zlato, roughness: 0.4, metalness: 0.2, emissive: zlato, emissiveIntensity: temna ? 0.3 : 0 });
  /** Vrata z ogrodjem čez progo; (x, z) sredina, (tx, tz) smer vožnje. */
  const vrata = (x, z, tx, tz, sir, besedilo, ozadje, barva) => {
    const y = vrhTal(x, z); if (!Number.isFinite(y)) return;
    const G = new THREE.Group(), pol = sir / 2 + 0.5, dod = (geo, mat, senca = true) => { const m = new THREE.Mesh(geo, mat); m.castShadow = senca && q.shadows; G.add(m); return m; };
    for (const s of [-1, 1]) {
      dod(new THREE.CylinderGeometry(0.09, 0.11, 3.6, 14).translate(s * pol, 1.8, 0), steber);
      dod(new THREE.CylinderGeometry(0.22, 0.27, 0.22, 18).translate(s * pol, P.WALL_H + 0.1, 0), kovina);
      dod(new THREE.SphereGeometry(0.15, 16, 12).translate(s * pol, 3.68, 0), steber);
    }
    for (const [v, d] of [[2.62, 0], [3.5, 0]]) dod(new THREE.CylinderGeometry(0.045, 0.045, pol * 2, 10).rotateZ(Math.PI / 2).translate(0, v, d), kovina);
    const plosca = dod(new THREE.PlaneGeometry(pol * 2 - 0.24, 0.8), new THREE.MeshBasicMaterial({ map: napis(besedilo, ozadje, barva), transparent: true, opacity: 0.94 }), false); plosca.position.set(0, 3.06, 0.02);
    const zad = new THREE.Mesh(plosca.geometry, plosca.material); zad.rotation.y = Math.PI; zad.position.set(0, 3.06, -0.02); G.add(zad);
    G.position.set(x, y, z); G.rotation.y = Math.atan2(-tx, -tz); parent.add(G);
  };
  const crta = (x, z, tx, tz, sir, globina, map) => { const y = vrhTal(x, z); if (!Number.isFinite(y)) return; const m = dodaj(new THREE.PlaneGeometry(sir, globina).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); m.position.set(x, y + 0.014, z); m.rotation.y = Math.atan2(-tx, -tz); m.renderOrder = 1; };
  const F = L.path[L.finish], [fx, fz] = smer(L.finish), fs = Math.max(3, L.widths?.[L.finish] || 4);
  crta(F[0], F[1], fx, fz, fs, 1, sahovnica(Math.round(fs)));
  vrata(F[0], F[1], fx, fz, fs, L.loop ? 'START · CILJ' : 'CILJ', temno, zlato);
  if (L.grid?.length) {
    // startna črta je tik pred prvo vrsto
    const i0 = L.path.reduce((b, q2, i) => (i < 30 && Math.hypot(q2[0] - L.grid[0][0], q2[1] - L.grid[0][1]) < Math.hypot(L.path[b][0] - L.grid[0][0], L.path[b][1] - L.grid[0][1]) ? i : b), 0), [tx, tz] = smer(i0 + 1);
    const naprej = Math.max(...L.grid.map(m => (m[0] - L.path[i0][0]) * tx + (m[1] - L.path[i0][1]) * tz)) + 0.7, sx = L.path[i0][0] + tx * naprej, sz = L.path[i0][1] + tz * naprej, sw = Math.max(3, L.widths?.[i0] || 4);
    if (Math.hypot(sx - F[0], sz - F[1]) > 5) { crta(sx, sz, tx, tz, sw, 0.36, sahovnica(Math.round(sw * 1.5))); vrata(sx + tx * 0.6, sz + tz * 0.6, tx, tz, sw, 'START', '#0f7a3d', '#ffffff'); }
    const okvir = platno(128, 128, (k, a) => { k.strokeStyle = '#fff'; k.lineWidth = 9; k.beginPath(); k.moveTo(8, a - 20); k.lineTo(8, 8); k.lineTo(a - 8, 8); k.lineTo(a - 8, a - 20); k.stroke(); });
    const mat = new THREE.MeshStandardMaterial({ map: okvir, transparent: true, opacity: 0.85, depthWrite: false, roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), geo = new THREE.PlaneGeometry(0.76, 0.76).rotateX(-Math.PI / 2);
    for (const [x, z] of L.grid) { const y = vrhTal(x, z); if (!Number.isFinite(y)) continue; const m = dodaj(geo, mat); m.position.set(x, y + 0.013, z); m.rotation.y = Math.atan2(-tx, -tz); m.renderOrder = 1; }
  }

  /* ------------------------------------------------ puščice na ogradi v ostrih ovinkih */
  {
    const n = L.path.length, kot = i => { const a = L.path[i - 5], b = L.path[i], c = L.path[i + 5]; if (!a || !c) return 0; const x1 = b[0] - a[0], z1 = b[1] - a[1], x2 = c[0] - b[0], z2 = c[1] - b[1]; return Math.atan2(x1 * z2 - z1 * x2, x1 * x2 + z1 * z2); };
    const map = puscice('#15161f', led ? '#4de1ff' : zlato), mat = new THREE.MeshStandardMaterial({ map, roughness: 0.45, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 0.35 }), geo = new THREE.PlaneGeometry(2.4, 0.75);
    for (let i = 5, zadnji = -99; i < n - 5; i++) {
      const k = kot(i); if (Math.abs(k) < 1 || i - zadnji < 9 || Math.abs(kot(i + 1)) > Math.abs(k)) continue;
      zadnji = i;
      const a = L.path[i - 5], b = L.path[i], dx = b[0] - a[0], dz = b[1] - a[1], os = Math.abs(dx) > Math.abs(dz) ? [Math.sign(dx), 0] : [0, Math.sign(dz)];
      // naravnost naprej do ograje; znak samo, če je zid tam dovolj širok
      for (let d = 0.5; d < 9; d += 0.5) {
        const x = b[0] + os[0] * d, z = b[1] + os[1] * d, t = tip(x, z);
        if (t === TILE.void) break; if (t !== TILE.wall) continue;
        const zx = os[0] ? (os[0] > 0 ? Math.floor(x) : Math.floor(x) + 1) : x, zz = os[1] ? (os[1] > 0 ? Math.floor(z) : Math.floor(z) + 1) : z;
        if ([-1.1, 1.1].every(o => tip(x + os[1] * o, z + os[0] * o) === TILE.wall && tip(x - os[0] + os[1] * o, z - os[1] + os[0] * o) !== TILE.wall)) {
          const y = vrhTal(x - os[0], z - os[1]); if (!Number.isFinite(y)) break;
          const m = dodaj(geo, mat); m.position.set(zx - os[0] * 0.015, y + 0.66, zz - os[1] * 0.015); m.rotation.y = Math.atan2(-os[0], -os[1]); if (k < 0) m.rotation.z = Math.PI;
        }
        break;
      }
    }
  }
}
