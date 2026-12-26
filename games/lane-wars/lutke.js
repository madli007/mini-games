// LANE WARS — lutke.js: liki iz delov — naloži sliko z deli (art/), pobarva stran, razreže nogo na tri člene in nariše držo iz gibi.js. Manjkajoča slika = klasični izris.
import { LIKI } from './art/liki.js';
import { LIKI_IMAGES } from './art/liki/img/index.js';
import { ZGRADBE_IMAGES } from './art/zgradbe/img/index.js';
import { noga } from './gibi.js';

const BAZA = { x: -26, y: -184, w: 128, h: 188 };         // kam gre slika baze v enotah lika (izhodišče: rob steze pri tleh)
const R = 6;                                           // delovna ločljivost delov: točk na enoto lika
const hex = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16));
const platno = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };

/** Živo magento na sliki zamenja z barvo strani { main, dark }; senca ostane senca, obroba ostane obroba. */
export function pobarvaj(cv, side) {
  const c = cv.getContext('2d'), im = c.getImageData(0, 0, cv.width, cv.height), d = im.data, A = hex(side.dark), B = hex(side.main);
  for (let i = 0; i < d.length; i += 4) {
    const v = Math.max(d[i], d[i + 2]), m = Math.min(d[i], d[i + 2]) - d[i + 1];
    if (!d[i + 3] || m < 26) continue;
    const w = Math.min(1, m / (0.8 * v)), q = Math.max(0, Math.min(1, (v - 170) / 70)), t = Math.min(1, v / 150), g = d[i + 1];
    for (let k = 0; k < 3; k++) d[i + k] = (A[k] + (B[k] - A[k]) * q) * t * w + g * (1 - w);
  }
  c.putImageData(im, 0, 0);
  return cv;
}
export const nalozi = (url) => new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = no; im.src = url; });

/** Iz slike (ali platna) z deli pripravi dele za eno stran. */
export function razrezi(list, L, side) {
  const q = R / L.merilo, deli = {};
  for (const [ime, a] of Object.entries(L.deli)) {
    const [x, y, w, h] = a.izrez, k = q * (a.vecji || 1);
    let src = platno(w, h); src.getContext('2d').drawImage(list, x, y, w, h, 0, 0, w, h);
    if (side) pobarvaj(src, side);
    const cv = platno(w * k, h * k), c = cv.getContext('2d'); c.imageSmoothingQuality = 'high'; c.drawImage(src, 0, 0, cv.width, cv.height);
    const s = { cv, x: (x - a.sklep[0]) * k / R, y: (y - a.sklep[1]) * k / R, w: w * k / R, h: h * k / R };
    if (a.koleno) { // trije členi z zaobljenimi konci, da se koleno in gleženj upogneta brez špranje
      const u = k / R, J = [a.sklep[1], a.koleno, a.glezenj].map((n) => (n - a.sklep[1]) * u), sir = (a.debelo || 88) * u / 2;
      s.l1 = J[1]; s.l2 = J[2] - J[1]; s.pete = (a.tla - a.glezenj) * u;
      s.cleni = [[-99, J[1], 0], [J[1], J[2], J[1]], [J[2], 99, J[2]]].map(([od, do_, o]) => clen(s, od, do_, o, sir));
    }
    deli[ime] = s;
  }
  return deli;
}
/** Člen noge med višinama od–do (enote, 0 = kolk), konca zaobljena s polmerom r; izhodišče je sklep o. */
function clen(s, od, do_, o, r) {
  const cv = platno(s.cv.width, s.cv.height), c = cv.getContext('2d'); c.drawImage(s.cv, 0, 0);
  c.globalCompositeOperation = 'destination-in'; c.scale(R, R); c.translate(-s.x, -s.y); c.beginPath();
  const a = Math.max(s.y - 1, od), b = Math.min(s.y + s.h + 1, do_), rez = (y, dol) => { c.ellipse(0, y, r * 1.35, r * 0.8, 0, dol ? 0 : Math.PI, dol ? Math.PI : TAU2); };
  if (od < -50) c.rect(s.x - 1, a, s.w + 2, b - a); else if (do_ > 50) { c.rect(s.x - 1, a, s.w + 2, b - a); rez(a, false); } else { c.rect(s.x - 1, a, s.w + 2, b - a); rez(a, false); }
  if (do_ < 50) rez(b, true);
  c.fill();
  return { cv, x: s.x, y: s.y - o, w: s.w, h: s.h };
}
const TAU2 = Math.PI * 2;

/** Nariše držo P lika L z deli D na kontekst c (merilo in izhodišče nastavi klicatelj). */
export function narisi(c, L, D, P) {
  const o = L.okostje, put = (s) => c.drawImage(s.cv, s.x, s.y, s.w, s.h);
  const naTelo = () => { c.translate(P.hx, P.hy); c.rotate(P.nag); };
  c.save();
  if (P.rot || P.dol) { c.translate(0, P.dol || 0); c.rotate(P.rot || 0); }
  for (const [vrsta, del, sklep, p, temno] of L.sloji) {
    const s = D[del], [jx, jy] = (sklep && o[sklep]) || [0, 0];
    c.save();
    if (temno) c.filter = 'brightness(0.72)';
    if (vrsta === 'telo') { naTelo(); put(s); }
    else if (vrsta === 'noga') {
      const H = [P.hx + jx * Math.cos(P.nag) - jy * Math.sin(P.nag), P.hy + jx * Math.sin(P.nag) + jy * Math.cos(P.nag)], n = noga(H[0], H[1], jx * (L.razpon ?? 0) + P[p + 'x'], P[p + 'y'] - s.pete, s.l1, s.l2);
      const cl = (i, x, y, k) => { c.save(); c.translate(x, y); c.rotate(k); put(s.cleni[i]); c.restore(); };
      cl(2, n.ax, n.ay, P[p + 'k']); cl(1, n.kx, n.ky, Math.atan2(n.ay - n.ky, n.ax - n.kx) - Math.PI / 2); cl(0, H[0], H[1], Math.atan2(n.ky - H[1], n.kx - H[0]) - Math.PI / 2);
    } else if (vrsta === 'ud') { naTelo(); c.translate(jx + (P[p + 'x'] || 0), jy); c.rotate(P[p]); put(s); }
    else if (vrsta === 'scit') { naTelo(); c.translate(jx + P.sx, jy + P.sy); c.rotate(P.sk); put(s); }
    else if (vrsta === 'jezdec') { naTelo(); c.translate(jx + P.jx, jy + P.jy); c.rotate(P.jz); put(s); }
    else if (vrsta === 'kopje') { naTelo(); c.translate(o.sedlo[0] + P.jx, o.sedlo[1] + P.jy); c.rotate(P.jz); c.translate(jx, jy); c.rotate(P.kr); c.translate(P.kx, 0); put(s); }
    else if (vrsta === 'praca') { // vrvici in kamen sta tanka, zato ju riše koda
      naTelo(); c.translate(jx, jy); c.rotate(P.ra); c.translate(o.dlan, 0); c.rotate(P.pr - P.ra - P.nag); c.lineCap = 'round';
      for (const [w, col] of [[2.6, '#15171d'], [1.2, '#d9b27c']]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(5.5, -2, 11, 0); c.moveTo(0, 0); c.quadraticCurveTo(5.5, 2, 11, 0); c.stroke(); }
      for (const [r, col] of P.kamen > 0.5 ? [[3.8, '#15171d'], [2.9, '#b4bac4']] : [[2.4, '#15171d'], [1.5, '#8f5f36']]) { c.fillStyle = col; c.beginPath(); c.arc(11, 0, r, 0, 7); c.fill(); }
    }
    c.restore();
  }
  c.restore();
}

/** Polje sličice po gibu: hoja in mirovanje sta ožja, padec širši (manj pomnilnika). */
export const poljeZa = (L, key) => (!key ? L.polje : /^(hoja|zalet|mir)/.test(key) ? L.poljeH : key.startsWith('padec') ? L.poljeP : L.polje);

/** Zbirka naloženih likov: dokler slike ni (ali je ne bo), `ima` vrne false in igra riše klasično. sides = barve strani. */
export function createLutke(sides, slike = LIKI_IMAGES) {
  const deli = new Map(), caka = new Map(), baze = new Map();
  return {
    /** Slika baze { img, x, y, w, h } v istem polju kot klasična ali undefined. */
    baza: (era, side) => baze.get(era)?.[side],
    async pripraviBazo(era) {
      const id = `doba${era + 1}-baza`; if (!Object.hasOwn(ZGRADBE_IMAGES, id) || baze.has(era)) return;
      try { const im = await nalozi(new URL(`art/zgradbe/img/${id}.webp?v=${ZGRADBE_IMAGES[id].v}`, import.meta.url).href); baze.set(era, sides.map((s) => { const cv = platno(im.width * 0.75, im.height * 0.75), c = cv.getContext('2d'); c.imageSmoothingQuality = 'high'; c.drawImage(im, 0, 0, cv.width, cv.height); return { img: pobarvaj(cv, s), ...BAZA }; })); } catch { /* ostane klasična */ }
    },
    ima: (u) => deli.has(u),
    deli: (u, side) => deli.get(u)?.[side],
    /** Naloži like, ki imajo sliko in opis; vrne true, če je na novo pripravljen vsaj eden. */
    async pripravi(ids) {
      const novi = await Promise.all(ids.map((u) => {
        if (!LIKI[u] || !Object.hasOwn(slike, u)) return false;
        if (!caka.has(u)) caka.set(u, nalozi(new URL(`art/liki/img/${slike[u].f}?v=${slike[u].v}`, import.meta.url).href).then((im) => { deli.set(u, sides.map((s) => razrezi(im, LIKI[u], s))); return true; }, () => false));
        return caka.get(u);
      }));
      return novi.some(Boolean);
    },
    /** Za stran za ogled: deli iz poljubnega platna (začasni, s kodo narisani). */
    nastavi(u, list) { deli.set(u, sides.map((s) => razrezi(list, LIKI[u], s))); },
  };
}
