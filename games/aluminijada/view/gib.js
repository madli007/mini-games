/* ALUMINIJADA — gib.js: gibanje kovinarja — iz stanja enote izračuna držo (stopala, roki, glava, orožje); ničesar ne riše in stanja ne spreminja.
   Drža je v enotah sveta, izhodišče so stopala, lik gleda desno, y navzdol. */
const TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, k) => a + (b - a) * k;
const pojdi = (v, cilj, hitro, dt) => v + (cilj - v) * (1 - Math.exp(-hitro * dt));
export const KORAK = 8.4;      // enot na korak noge: stopalo na tleh ne drsi

export const spomin = u => ({ x: u.x, y: u.y, faza: 0, hodi: 0, t: u.id * 1.7, rot: 0, out: u.m === 'ven' ? 99 : 0, zadet: 0, sunek: 0, zamah: 0, vesel: 0, stisk: 0, kot: null, hp: u.hp, dir: u.dir, prej: u.m, korak: 0 });

/** Napreduje spomin v (animacija) za dt; x, y sta zglajen položaj. Vrne true, ko stopalo stopi na tla. */
export function korak(v, u, x, y, dt) {
  const dx = x - v.x, dy = y - v.y;
  v.t += dt; v.dx = dt ? dx / dt : 0; v.dy = dt ? dy / dt : 0;
  v.x = x; v.y = y;
  const tla = u.m === 'tla';
  v.hodi = pojdi(v.hodi, tla && Math.abs(v.dx) > 6 ? 1 : 0, 16, dt);
  let stop = false;
  if (tla) { const a = Math.floor(v.faza / Math.PI); v.faza += Math.abs(dx) / KORAK * Math.PI; stop = v.hodi > 0.4 && Math.floor(v.faza / Math.PI) !== a; }
  v.rot = u.m === 'leti' ? v.rot + clamp(u.vx * 0.045, -11, 11) * dt : tla ? 0 : pojdi(v.rot, u.m === 'vrv' ? clamp(-u.vx * 0.0016, -0.5, 0.5) : 0, 9, dt);
  if (tla && v.prej !== 'tla') v.stisk = 1;
  if (u.m !== v.prej && u.m === 'leti') v.zadet = 1;
  v.prej = u.m;
  for (const [k, h] of [['zadet', 1.6], ['sunek', 5], ['zamah', 3.2], ['stisk', 5.5], ['vesel', 0.45]]) v[k] = Math.max(0, v[k] - h * dt);
  // orožje se gladko zavrti proti namerjenemu kotu
  const e = nagib(u);
  v.kot = v.kot == null || v.dir !== u.dir ? e : pojdi(v.kot, e, 26, dt);
  v.dir = u.dir;
  v.hp = pojdi(v.hp, u.hp, 5, dt);
  return stop;
}
/** Kot orožja glede na smer pogleda: 0 naravnost, pozitivno navzdol. */
export function nagib(u) { const a = u.a * TAU / 1024; let e = -(u.dir > 0 ? a : Math.PI - a); while (e > Math.PI) e -= TAU; while (e < -Math.PI) e += TAU; return e; }

/** Kje so roke na orožju (vzdolž cevi, prečno). */
const PRIJEM = { kovicnik: [[0, 3.4], [5.2, 3]], sodcek: [[5, 1.8], [8, 3.6]], zebljalnik: [[0.8, 3.4], [5.6, 2.6]], kladivo: [[-1.4, 0], [3.4, 0]], kljuka: [[0.4, 1], [4.4, 1.2]],
  rondela: [[4.6, 2.4], [8.4, 3.6]], ostruzki: [[5, 2], [8, 3.6]], malica: [[4.6, 2.6], [8.6, 3.2]], kolut: [[4.4, 3.6], [9, 4.6]], nosilec: [[1, 1.4], [7.4, 1.6]], hrosc: [[5, 2.6], [8, 3]], vpn: [[4.4, 3], [8.4, 3]],
  termit: [[5, 2], [8, 3.6]], lonec: [[4.4, 3], [8.4, 3]], stiskalnica: [[0, 3.4], [5.4, 3.2]], gorilnik: [[-0.6, 2.6], [4, 2]], gasilnik: [[1, 3.4], [6.4, 1.4]], folija: [[4.6, 2.4], [8.4, 3]], dostava: [[4.4, 3], [8.4, 3]], zid: [[4.4, 3], [8.4, 3]], ctrlz: [[4.4, 3], [8.4, 3]], padalo: [[4.6, 2.6], [8.4, 3]],
  virus: [[5, 2.4], [8.6, 3.4]], posodobitev: [[4.6, 3], [8.6, 3.4]], kopija: [[4.6, 3], [8.6, 3.4]], kava: [[5.6, 2], [8, 3.4]], droptable: [[4.4, 3], [8.4, 3]], mainframe: [[4.4, 3], [8.4, 3]], vilicar: [[4, 3], [9.4, 3]], dron: [[4, 3], [9.4, 3]] };
/** Orožja, ki jih drži pred seboj in vrže ali odloži: po uporabi izginejo iz rok. */
const METNO = ['sodcek', 'rondela', 'ostruzki', 'malica', 'kolut', 'hrosc', 'nosilec', 'vpn', 'termit', 'folija', 'padalo', 'virus', 'posodobitev'], MIRNO = ['malica', 'hrosc', 'nosilec', 'vpn', 'lonec', 'folija', 'dostava', 'zid', 'ctrlz', 'padalo', 'kopija', 'kava', 'droptable', 'mainframe', 'vilicar', 'dron'];

/** Drža kovinarja. o = { orozje: id | null, zmaga: boolean } */
export function poza(v, u, o = {}) {
  const t = v.t, dih = Math.sin(t * 2.4) * 0.25, h = v.hodi, f = v.faza, p = { x: 0, y: 0, rot: v.rot, sx: 1, sy: 1, orozje: null, izraz: 'miren' };
  let boky = -6.1, trup = 0, glava = 0;
  const noge = [[-1.6, 0, 0], [1.7, 0, 0]], roke = [[-3.4, -6.4], [3.6, -6.2]];
  // hoja
  if (h > 0.01) {
    for (let i = 0; i < 2; i++) { const q = f + i * Math.PI, c = Math.cos(q), s = Math.sin(q); noge[i][0] = mix(noge[i][0], c * 4.1 + 0.2, h); noge[i][1] = -Math.max(0, -s) * 2.7 * h; noge[i][2] = (s < 0 ? c * -0.5 : 0) * h; roke[i] = [mix(roke[i][0], -c * 3.9, h), mix(roke[i][1], -6.9 - Math.abs(c) * 0.9, h)]; }
    boky += Math.abs(Math.sin(f)) * -0.8 * h; trup = 0.1 * h; glava = Math.sin(f * 2) * 0.05 * h;
  }
  const y0 = boky;
  if (u.m === 'zrak' || u.m === 'pada') {
    const gor = v.dy < 0 ? 1 : 0, k = clamp(v.dy / 200, -1, 1);
    noge[0] = [-2.8, -2.2 - gor, 0.5]; noge[1] = [2.6, -1 - gor * 2, -0.2 - gor * 0.3]; trup = gor ? 0.12 : -0.05;
    roke[0] = [-5.6, -10.6 - k * 3]; roke[1] = [5.6, -11 - k * 3]; glava = -k * 0.15;
  } else if (u.m === 'leti') {
    const s = Math.sin(t * 19), c = Math.cos(t * 23);
    noge[0] = [-3.6 + s, -1.4, 0.6]; noge[1] = [3.8 + c, -2.2, -0.5]; roke[0] = [-6, -13 + c * 2]; roke[1] = [6, -12.6 + s * 2]; p.izraz = 'au';
  } else if (u.m === 'vrv') {
    const z = clamp(u.vx / 220, -1, 1) * u.dir;
    noge[0] = [-1.2 - z * 3.6, 0.4, 0.4]; noge[1] = [1.8 - z * 2.8, -1.4, 0.3]; trup = 0.06 - z * 0.15;
    roke[1] = null; roke[0] = [-3.8, -7.4]; p.izraz = 'resen';                    // sprednja roka drži vrv (cilj doda lik.js)
  }
  if (v.stisk > 0) { const k = Math.sin(v.stisk * Math.PI) * v.stisk; p.sy = 1 - 0.2 * k; p.sx = 1 + 0.14 * k; }
  if (v.zadet > 0 && u.m === 'tla') { trup -= v.zadet * 0.35; glava -= v.zadet * 0.3; p.izraz = 'au'; }
  // orožje v rokah
  if (o.orozje && u.m !== 'vrv' && u.m !== 'leti' && u.m !== 'pada' && PRIJEM[o.orozje]) {
    let e = MIRNO.includes(o.orozje) ? 0.12 : v.kot, d = -v.sunek * v.sunek * 3.4, lx = 0, ly = -11 + (boky - y0);
    if (o.orozje === 'kladivo') { const k = v.zamah; e += k > 0.72 ? -1.9 * (1 - k) / 0.28 : k > 0 ? 0.9 * Math.sin((k / 0.72) * Math.PI) * (k / 0.72) : -0.55; }
    if (METNO.includes(o.orozje) && v.sunek > 0) d = 0;
    const c = Math.cos(e), s = Math.sin(e); lx += c * d; ly += s * d;
    p.orozje = { id: o.orozje, x: lx, y: ly, rot: e, obrni: false, skrij: METNO.includes(o.orozje) && v.sunek > 0.05 };
    PRIJEM[o.orozje].forEach(([a, b], i) => { roke[i] = [lx + c * a - s * b, ly + s * a + c * b]; });
    glava += clamp(e, -0.9, 0.7) * 0.42; trup += clamp(e, -0.8, 0.8) * 0.1 - v.sunek * 0.12; p.izraz = p.izraz === 'au' ? 'au' : 'resen';
  } else if (h < 0.3 && u.m === 'tla' && !(v.vesel > 0 || o.zmaga)) {
    roke[0][1] += dih; roke[1][1] += dih; glava += Math.sin(t * 0.7) * 0.06;
  }
  if (u.m === 'tla' && (v.vesel > 0 || o.zmaga)) {
    const s = Math.sin(t * 9), g = Math.abs(s);
    p.y = -g * 5; roke[0] = [-5 - s, -18.6]; roke[1] = [5 + s, -18.8]; p.orozje = null; p.izraz = 'vesel'; noge[0] = [-2.4, -g * 0.8, 0.3]; noge[1] = [2.4, -g * 0.8, -0.3];
  }
  if (p.izraz === 'miren' && (t % 3.7) < 0.13) p.izraz = 'mizi';
  p.bok = [0, boky]; p.trup = trup; p.glava = glava; p.dih = dih; p.noge = noge; p.roke = roke;
  return p;
}
/** Izločen: usede se, pomaha s sendvičem, nato ga žerjav odpelje na malico. Vrne null, ko ga ni več. */
export const MALICA = 3.1;
export function pozaMalica(v) {
  const t = v.out;
  if (t > MALICA) return null;
  const sed = clamp(t * 4, 0, 1), gor = Math.max(0, t - 1.9), m = Math.sin(t * 13);
  return { x: 0, y: -gor * gor * 210, rot: gor ? Math.sin(t * 7) * 0.09 : 0, sx: 1, sy: 1, orozje: null, izraz: t < 0.35 ? 'au' : 'vesel', bok: [0, mix(-6.1, -2.4, sed)], trup: -0.12 * sed, glava: m * 0.06, dih: 0,
    noge: [[mix(-1.6, 4.4, sed), mix(0, -0.6, sed), -0.5 * sed], [mix(1.7, 5.6, sed), 0, -0.3 * sed]], roke: [[-4.6 + m * 1.6, -15.4], [5.2, -8.4]], sendvic: true, kavelj: clamp((t - 1.1) / 0.7, 0, 1) };
}
/** Dvosegmentni ud: vrne koleno ali komolec med a in b. */
export function sklep(ax, ay, bx, by, l1, l2, s) {
  const dx = bx - ax, dy = by - ay, d = clamp(Math.hypot(dx, dy), 0.01, l1 + l2 - 0.01), a = Math.atan2(dy, dx), k = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1));
  return [ax + Math.cos(a + k * s) * l1, ay + Math.sin(a + k * s) * l1];
}
