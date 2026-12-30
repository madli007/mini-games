/* =====================================================================
   GNEČA — render/okolica.js: skupni deli okolice vseh tem: valovita tla,
   kamnita cesta, robniki, razporejanje (InstancedMesh), prah in dim ter
   oblike, ki jih rabi več tem (skale, šopi, mize, hribi).
   ===================================================================== */
import * as THREE from 'three';
import { part, join, spremeni } from '../../../shared/gfx/oblike.js';

export const TAU = Math.PI * 2;
export const gladko = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const nakljucje = s => () => (s = (s * 16807) % 2147483647) / 2147483647;

/* ------------------------------------------------------------ teksture */

export function platno(w, h, risi, barvna = false) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; risi(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  if (barvna) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Valovit pesek ali sneg, ki se ponavlja brez roba (siva: barva in izbokline). */
export const valovi = (moc = 13, zrno = 16) => platno(256, 256, (g, w, h) => {
  const im = g.createImageData(w, h), rnd = nakljucje(5);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const a = x / w * TAU, b = y / h * TAU;
    const s = Math.sin(b * 9 + Math.sin(a) * 1.4 + Math.sin(a * 2 + b) * 0.7), k = 0.55 + 0.45 * Math.sin(a + Math.cos(b) * 1.5);
    const v = 232 + s * moc * k + (rnd() - 0.5) * zrno, i = (y * w + x) * 4;
    im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255;
  }
  g.putImageData(im, 0, 0);
});

/**
 * Kamnita cesta: nepravilne plošče, med njimi in ob robu nanos. Barva in izbokline, 20 m na ponovitev.
 * @param {{fuge:string, h:number[], s:number[], l:number[], razpoka:string, nanos:string, rob:string}} o
 *   h, s, l: [osnova, razpon] v HSL; nanos in rob: 'r,g,b'
 */
export function kamnitaCesta(o) {
  const rnd = nakljucje(17), plosce = [];
  for (let r = 0; r < 16; r++) { let x = -rnd() * 60; while (x < 512) { const w = 70 + rnd() * 75; plosce.push([x, r * 64, w, 64, rnd(), rnd()]); x += w; } }
  const risi = barva => (g, w, h) => {
    g.fillStyle = barva ? o.fuge : '#404040'; g.fillRect(0, 0, w, h);
    const q = nakljucje(29);
    for (const [x, y, pw, ph, t, n] of plosce) {
      const d = 2.5 + n * 2;
      g.fillStyle = barva ? `hsl(${o.h[0] + t * o.h[1]} ${o.s[0] + n * o.s[1]}% ${o.l[0] + t * o.l[1]}%)` : `rgb(${175 + t * 60 | 0} ${175 + t * 60 | 0} ${175 + t * 60 | 0})`;
      g.beginPath(); g.roundRect(x + d, y + d, pw - d * 2, ph - d * 2, 9 + n * 8); g.fill();
      if (barva && n > 0.72) { g.strokeStyle = o.razpoka; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x + pw * t, y + 5); g.lineTo(x + pw * 0.5, y + ph * 0.5); g.lineTo(x + pw * (1 - t * 0.6), y + ph - 6); g.stroke(); }
    }
    for (let k = 0; k < 2600; k++) { const s = q() < 0.5; g.fillStyle = barva ? (s ? 'rgba(255,244,214,.16)' : 'rgba(130,88,44,.12)') : 'rgba(90,90,90,.2)'; g.fillRect(q() * w, q() * h, 1 + q() * 3, 1 + q() * 2); }
    if (!barva) return;
    for (let k = 0; k < 26; k++) {
      const rob = q() < 0.7, x = rob ? (q() < 0.5 ? q() * 60 : w - q() * 60) : q() * w, y = q() * h, r = 30 + q() * 60;
      for (const dy of [-h, 0, h]) { const p = g.createRadialGradient(x, y + dy, 0, x, y + dy, r); p.addColorStop(0, `rgba(${o.nanos},.75)`); p.addColorStop(1, `rgba(${o.nanos},0)`); g.fillStyle = p; g.fillRect(x - r, y + dy - r, r * 2, r * 2); }
    }
    for (const s of [0, 1]) { const p = g.createLinearGradient(s ? w : 0, 0, s ? w - 46 : 46, 0); p.addColorStop(0, `rgb(${o.rob})`); p.addColorStop(1, `rgba(${o.rob},0)`); g.fillStyle = p; g.fillRect(s ? w - 46 : 0, 0, 46, h); }
  };
  return { map: platno(512, 1024, risi(true), true), bump: platno(512, 1024, risi(false)) };
}

const pika = () => platno(32, 32, g => { const p = g.createRadialGradient(16, 16, 0, 16, 16, 16); p.addColorStop(0, '#fff'); p.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = p; g.fillRect(0, 0, 32, 32); });

/* ------------------------------------------------------------ oblike */

/** Šop bilk ali suh grm. */
export const sop = (n, h, r, barva, nagib) => {
  const rnd = nakljucje(n * 31 + 7), c = new THREE.Color(barva), del = [];
  for (let k = 0; k < n; k++) {
    const a = k / n * TAU + rnd(), l = h * (0.6 + rnd() * 0.5), g = new THREE.ConeGeometry(r, l, 3); g.translate(0, l / 2, 0); g.rotateZ(-nagib * (0.4 + rnd() * 0.8)); g.rotateY(a);
    const s = 0.75 + rnd() * 0.4; del.push(part(g, () => [c.r * s, c.g * s, c.b * s]));
  }
  return join(del);
};

/** Skala: nepravilna, zgoraj svetlejša; `vrh` je neobvezna barva zgornjih ploskev (sneg). */
export const skala = (seme, c, d = 2, vrh = null) => {
  const g = spremeni(new THREE.IcosahedronGeometry(1, d), p => { const k = 0.82 + 0.2 * Math.sin(p.x * 3.1 + seme) * Math.cos(p.y * 2.7 + seme * 2) + 0.12 * Math.sin(p.z * 5.3 + p.x * 4 + seme); p.multiplyScalar(k); p.y *= 0.72; if (p.y < -0.25) p.y = -0.25; });
  return part(g, (x, y) => { if (vrh && y > 0.3) return [vrh.r, vrh.g, vrh.b]; const s = 0.72 + gladko(-0.2, 0.6, y) * 0.5; return [c.r * s, c.g * s, c.b * s * 0.95]; });
};

/** Miza: melišče spodaj, navpične stene s plastmi, raven vrh. Višina 1, polmer približno 1. */
export const miza = (seme, barve, melisce) => {
  const g = new THREE.CylinderGeometry(1, 1, 1, 22, 14); g.translate(0, 0.5, 0);
  spremeni(g, p => {
    const y = p.y, a = Math.atan2(p.z, p.x);
    if (Math.hypot(p.x, p.z) < 0.01) return;
    const obris = 0.78 + 0.13 * Math.sin(a * 2 + seme) + 0.09 * Math.sin(a * 5 + seme * 3) + 0.05 * Math.sin(a * 11 + seme * 7);
    const profil = y < 0.38 ? 1.5 - gladko(0, 0.38, y) * 0.62 : 0.88 - (y - 0.38) * 0.12 + (Math.floor(y * 14) % 3 === 0 ? 0.045 : 0);
    p.x = Math.cos(a) * obris * profil; p.z = Math.sin(a) * obris * profil;
    if (y > 0.97) p.y += 0.04 * Math.sin(a * 3 + seme);
  });
  const plasti = barve.map(c => new THREE.Color(c)), spodaj = new THREE.Color(melisce);
  return part(g, (x, y) => { const c = y < 0.36 ? spodaj : plasti[Math.floor(y * 14 + 0.01) * 5 % 7 % plasti.length]; return [c.r, c.g, c.b]; });
};

/* ------------------------------------------------------------ okolica */

/**
 * Delovni prostor ene teme.
 * @param {any} L nivo
 * @param {{shadows:boolean, decor:number, mat:Function, geo:Function, own:Function}} o own: odda teksturo ali material v čiščenje
 * @param {(x:number, z:number)=>number} [H] višina tal
 */
export function okolica(L, { shadows, decor, mat, geo, own }, H = () => 0) {
  const root = new THREE.Group(), hw = L.width / 2, Ln = L.length, rnd = nakljucje(11), narejeno = [], tokovi = [];
  const q = new THREE.Object3D(), ton1 = new THREE.Color();
  const gladka = mat({ vertexColors: true, roughness: 0.85 }), oglata = mat({ vertexColors: true, roughness: 0.95, flatShading: true });
  const O = {
    root, hw, Ln, rnd, H, q, gladka, oglata,

    /** Tla: mreža, gostejša ob stezi. @param {{osnova:string, svetla:string, temna:string, tekstura:THREE.Texture, korak?:number, izbokline?:number, material?:Object}} t */
    tla({ osnova, svetla, temna, tekstura, korak = 7, izbokline = 3, material = {} }) {
      const n = decor < 0.6 ? 80 : decor < 1 ? 110 : 150, g = geo(new THREE.PlaneGeometry(2, 2, n, n)), P = g.attributes.position, U = g.attributes.uv, barve = new Float32Array(P.count * 3);
      const c0 = new THREE.Color(osnova), c1 = new THREE.Color(svetla), c2 = new THREE.Color(temna), c = new THREE.Color();
      for (let i = 0; i < P.count; i++) {
        const a = P.getX(i), b = P.getY(i), x = Math.sign(a) * (Math.abs(a) * 45 + a ** 4 * 195), z = -Ln / 2 + 8 - (b * 90 + Math.sign(b) * b ** 4 * 170), y = H(x, z);
        P.setXYZ(i, x, y - 0.06, z); U.setXY(i, x / korak, z / korak);
        c.copy(c0).lerp(c1, gladko(0.8, 3.6, y) * 0.8).lerp(c2, gladko(0.25, -0.4, y) * 0.55);
        c.lerp(c2, 0.22 * gladko(hw + 3.5, hw, Math.abs(x)));
        barve.set([c.r, c.g, c.b], i * 3);
      }
      g.setAttribute('color', new THREE.BufferAttribute(barve, 3)); g.computeVertexNormals();
      own(tekstura);
      const m = new THREE.Mesh(g, mat({ vertexColors: true, roughness: 1, map: tekstura, bumpMap: izbokline ? tekstura : null, bumpScale: izbokline, ...material })); m.receiveShadow = shadows; root.add(m);
    },

    /** Steza s teksturo { map, bump }. */
    cesta({ map, bump }, material = {}) {
      const rep = Math.max(1, Math.round((Ln + 10) / 20)); for (const t of [map, bump]) { own(t); t.repeat.set(1, rep); }
      const m = new THREE.Mesh(geo(new THREE.PlaneGeometry(L.width, Ln + 10)), mat({ map, bumpMap: bump, bumpScale: 2, roughness: 0.95, ...material }));
      m.rotation.x = -Math.PI / 2; m.position.set(0, 0, -Ln / 2 + 1); m.receiveShadow = shadows; root.add(m);
    },

    /** Postavi geometrijo na mesta [x, y, z, merilo ali [x,y,z], zasuk, nagib?, ton (število) ali barva?]. */
    postavi(geom, m, mesta, senca = shadows) {
      if (!mesta.length) { geom.dispose(); return null; }
      const im = new THREE.InstancedMesh(geo(geom), m, mesta.length);
      mesta.forEach(([x, y, z, s, a, nagib = 0, ton], i) => {
        q.position.set(x, y, z); q.rotation.set(nagib, a, 0); if (Array.isArray(s)) q.scale.set(...s); else q.scale.setScalar(s); q.updateMatrix(); im.setMatrixAt(i, q.matrix);
        if (ton !== undefined) im.setColorAt(i, typeof ton === 'number' ? ton1.setScalar(ton) : ton1.set(ton));
      });
      im.castShadow = senca && shadows; im.receiveShadow = shadows; im.frustumCulled = false; root.add(im); narejeno.push(im);
      return im;
    },

    /** Kamniti robniki. */
    robniki(barva) {
      const bloki = [];
      for (const s of [-1, 1]) for (let z = 6; z > -Ln - 4;) { const d = 0.75 + rnd() * 0.7; bloki.push([s * (hw + 0.2 + rnd() * 0.05), 0.12 + rnd() * 0.05, z - d / 2, [1, 0.85 + rnd() * 0.35, d - 0.05], (rnd() - 0.5) * 0.1, (rnd() - 0.5) * 0.06, 0.82 + rnd() * 0.3]); z -= d; }
      O.postavi(part(new THREE.BoxGeometry(0.42, 0.42, 1), barva), oglata, bloki);
    },

    /** Kje sme stati okras (tema lahko zamenja). @type {(x:number, polmer?:number)=>boolean} */
    prosto: () => true,

    /** Naključno prosto mesto ob stezi: od roba `od` do `od + dol`. */
    mesto(od, dol, zadaj = 30, polmer = 0) {
      for (;;) { const s = rnd() < 0.5 ? -1 : 1, x = s * (hw + od + rnd() * dol), z = 5 - rnd() * (Ln + zadaj); if (O.prosto(x, polmer)) return [x, z]; }
    },

    /** k mest (po okrasu stopnje) na tleh; `prosto` izloči zasedena. */
    nabor(k, od, dol, m0, m1, zadaj, prosto = () => true) {
      return Array.from({ length: Math.round(k * decor) }, () => {
        let [x, z] = O.mesto(od, dol, zadaj); while (!prosto(x, z)) [x, z] = O.mesto(od, dol, zadaj);
        return [x, H(x, z) - 0.05, z, m0 + rnd() * (m1 - m0), rnd() * TAU];
      });
    },

    /** Skale v skupinah s kamenčki. */
    skale(k, barva, zrna, vrh = null, od = 2.6, dol = 17) {
      const c = new THREE.Color(barva), v = vrh && new THREE.Color(vrh), male = [], velike = [], ob = [];
      for (let i = 0; i < Math.round(k * decor); i++) {
        const [x, z] = O.mesto(od, dol, 30, 1.2), r = 0.6 + rnd() * 1.1; velike.push([x, H(x, z) + r * 0.1, z, r, rnd() * TAU]);
        for (let j = 0; j < 4; j++) { const a = rnd() * TAU, d = r + 0.2 + rnd() * 0.9, u = x + Math.cos(a) * d, w = z + Math.sin(a) * d; if (Math.abs(u) < hw + 0.8 || !O.prosto(u)) continue; (j < 2 ? male : ob).push([u, H(u, w), w, j < 2 ? 0.14 + rnd() * 0.26 : 0.7 + rnd() * 0.6, rnd() * TAU]); }
      }
      male.push(...O.nabor(zrna, 0.7, Math.min(13, od + dol), 0.08, 0.26));
      O.postavi(skala(1, c, 2, v), oglata, velike.filter((_, i) => i % 2)); O.postavi(skala(4, c, 2, v), oglata, velike.filter((_, i) => !(i % 2))); O.postavi(skala(2, c, 1, v), oglata, male);
      return ob;   // prosta mesta ob skalah (trava)
    },

    /** Mehki delci. @param {(p:Float32Array, i:number, dt:number, t:number)=>void} premik */
    delci(n, { barva, velikost, prosojnost }, zacetek, premik) {
      const N = Math.round(n * decor), p = new Float32Array(N * 3);
      for (let i = 0; i < N; i++) p.set(zacetek(i), i * 3);
      const g = geo(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.BufferAttribute(p, 3).setUsage(THREE.DynamicDrawUsage));
      const o = new THREE.Points(g, own(new THREE.PointsMaterial({ color: barva, size: velikost, map: own(pika()), transparent: true, opacity: prosojnost, depthWrite: false })));
      o.frustumCulled = false; root.add(o);
      tokovi.push((t, dt) => { for (let i = 0; i < N; i++) premik(p, i * 3, dt, t, i); g.attributes.position.needsUpdate = true; });
    },

    /** Prah v vetru čez celo stezo. */
    prah(barva, prosojnost = 0.3) {
      const S = 2 * (hw + 17), D = Ln + 26;
      O.delci(150, { barva, velikost: 0.42, prosojnost }, () => [(rnd() - 0.5) * S, 0.2 + rnd() ** 2 * 3.6, 6 - rnd() * D],
        (p, k, dt, t, i) => { p[k] += dt * (1.6 + (i % 7) * 0.35); p[k + 1] += Math.sin(t * 1.3 + i) * dt * 0.12; if (p[k] > S / 2) p[k] -= S; });
    },

    /** Dim iz dimnikov [x, y, z]. */
    dim(viri, { barva, visina = 9, velikost = 3, prosojnost = 0.25, naVir = 14, veter = 1 }) {
      if (!viri.length) return;
      O.delci(viri.length * naVir / decor, { barva, velikost, prosojnost }, i => { const v = viri[i % viri.length], f = Math.floor(i / viri.length) / naVir; return [v[0] + f * f * visina * veter, v[1] + f * visina, v[2]]; },
        (p, k, dt, t, i) => { const v = viri[i % viri.length], f = (p[k + 1] - v[1]) / visina; p[k + 1] += dt * visina * 0.14; p[k] += dt * veter * (0.3 + f * 1.6); p[k + 2] += Math.sin(t + i) * dt * 0.3 * f; if (f > 1) { p[k] = v[0]; p[k + 1] = v[1]; p[k + 2] = v[2]; } });
    },

    /** Dodatno gibanje teme. */
    obPremiku(f) { tokovi.push(f); },
    update(t, dt) { if (dt > 0) for (const f of tokovi) f(t, dt); },
    dispose() { narejeno.forEach(m => m.dispose()); },
  };
  return O;
}

/** Valoviti hribi: ob stezi ravno, ob straneh višje, za stolpom nižje. */
export function hribi(hw, Ln, moc = 1) {
  return (x, z) => {
    const stran = gladko(hw + 2.5, hw + 20, Math.abs(x)), zadaj = gladko(Ln + 5, Ln + 45, -z), m = Math.max(stran, zadaj);
    if (!m) return 0;
    const u = x * 0.05 + Math.sin(z * 0.031) * 1.3 + Math.sin(x * 0.021 + 2) * 0.8, v = z * 0.062 + Math.sin(x * 0.047) * 1.1;
    const greben = 1 - Math.abs(Math.sin(u + v * 0.55)), val = 0.5 + 0.5 * Math.sin(v * 0.8 - u * 0.4 + 1.7);
    const dalec = 1 + gladko(25, 120, Math.abs(x) - hw) * 0.8 - gladko(Ln + 5, Ln + 40, -z) * 0.62;
    return (m * dalec * (greben * greben * 2.1 + val * 1.1) - m * 0.4) * moc;
  };
}
