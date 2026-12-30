/* Gneča: ponovljivi prizori. Simulacija ima seme iz nivoja in jo vodi autopilot, naključje izrisa se nastavi tu. */
export const PRIZORI = [
  { id: 'puscava-zacetek', ime: 'Puščava, začetek 1-1 (najbolj prazno)', nivo: 'p01', koraki: 0 },
  { id: 'puscava-spopad', ime: 'Puščava, spopad 1-10', nivo: 'p10', koraki: 900 },
  { id: 'puscava-telefon', ime: 'Puščava na telefonu 1-5', nivo: 'p05', koraki: 700, w: 375, h: 812, ratio: 2 },
  { id: 'kanjon', ime: 'Kanjon, spopad 2-10', nivo: 'k10', koraki: 900 },
  { id: 'tovarna', ime: 'Tovarna, stroji 3-8', nivo: 't08', koraki: 900 },
  { id: 'zima', ime: 'Zima, spopad 4-10', nivo: 'z10', koraki: 900 },
  { id: 'stres', ime: 'Kanjon, 600 + 600 tekačev (najzahtevnejše)', nivo: 'k05', koraki: 0, stres: true },
  { id: 'telefon', ime: 'Zima na telefonu 4-5', nivo: 'z05', koraki: 700, w: 375, h: 812, ratio: 2 },
];
export const url = p => `games/gneca/index.html?debug=1&offline=1&nivo=${p.nivo}`;
export const pripravljen = w => !!(w.gnecaDebug?.run && w.gnecaDebug.renderer?.lane);

/** Postavi prizor in vrne { canvas, narisi, opis }. */
export async function postavi(w, p, kakovost) {
  const D = w.gnecaDebug, R = D.renderer, run = D.run, st = run.st;
  let s = 12345;
  w.Math.random = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  run.paused = true;
  const setRatio = R.gl.setPixelRatio.bind(R.gl);
  R.gl.setPixelRatio = () => setRatio(p.ratio || 1);
  R.auto = false; R.setQuality(R.izris && kakovost || 'high'); await R.izris?.pripravljen;   // pred load: okras je odvisen od stopnje
  R.load(st, {}); R.time = 10;

  // Tovarna in Zima: počakaj na modele Kenney, sicer je na sliki rezervni okras
  await w.document.fonts.ready;
  if (/^[tz]/.test(p.nivo)) for (let k = 0; ; k++) {
    let so = false, stari = true; R.lane.root.traverse(o => { if (o.userData.modeli) { stari = false; so = o.userData.modeli === 'na mestu'; } });
    if (stari) R.lane.root.traverse(o => { if (o.isInstancedMesh) so = true; });   // pred prenovo okolice
    if (so) break;
    if (k > 100) throw Error(p.id + ": modeli okolice se niso naložili");
    await new Promise(r => setTimeout(r, 100));
  }
  s = 12345;
  if (p.stres) { D.stress(); run.paused = true; }
  else if (p.koraki > 40) D.advance(p.koraki - 40);
  st.events.length = 0;
  // zadnjih 40 korakov z učinki, da so vidni delci
  for (let k = 0; k < 40; k++) { if (p.koraki) D.advance(1); R.events(st, st.events); st.events.length = 0; R.frame(st, 1 / 60); }
  R.cam.shake = 0; R.cam.x = st.cannon.x;
  const narisi = () => R.frame(st, 0);
  return { canvas: R.canvas, gl: R.gl.getContext(), narisi, opis: { nivo: p.nivo, koraki: st.step, kakovost: R.qualityKey, moji: st.me.n, sovrazniki: st.en.n, klici: (narisi(), R.info().calls), trikotniki: R.info().tris } };
}
