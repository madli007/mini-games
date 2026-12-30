/* Smučarski skoki: ponovljivi prizori. Skok odpelje bot s stalnim semenom, izris je ločen od vmesnika igre.
   faza: 'gate' (zaletno mesto), 'air' (cas sekund po odrivu) ali 'out' (cas sekund po pristanku); cam kot v replayu. */
export const PRIZORI = [
  { id: 'orlova-zalet', ime: 'Orlova, na zaletnem mestu (sončni zahod)', hill: 'orlova', faza: 'gate', cas: 0 },
  { id: 'orlova-let', ime: 'Orlova, let', hill: 'orlova', faza: 'air', cas: 1.6 },
  { id: 'letalnica', ime: 'Planiška letalnica, let (najzahtevnejše)', hill: 'planica-letalnica', faza: 'air', cas: 3.2 },
  { id: 'gozd', ime: 'Brezova, let nad gozdom', hill: 'brezova', faza: 'air', cas: 1.1 },
  { id: 'noc', ime: 'Reflektor, pristanek ponoči', hill: 'reflektor', faza: 'out', cas: 0.6 },
  { id: 'iztek', ime: 'Zakopane, iztek pred publiko', hill: 'zakopane', faza: 'out', cas: 2.4 },
  { id: 'panorama', ime: 'Garmisch, kamera ob doskočišču', hill: 'garmisch', faza: 'air', cas: 2.4, cam: 'below' },
  { id: 'skakalec-let', ime: 'Skakalec od blizu, let', hill: 'garmisch', faza: 'air', cas: 1.6, blizu: [1.4, 1.5, 4.2, 0.45, 0.55, 0, 30] },
  { id: 'skakalec-telemark', ime: 'Skakalec od blizu, telemark', hill: 'garmisch', faza: 'out', cas: 0.5, blizu: [2.9, 1.5, 3.2, 0.1, 0.65, 0, 32] },
  { id: 'telefon', ime: 'Bistra na telefonu, let', hill: 'bistra', faza: 'air', cas: 1.3, w: 375, h: 812, ratio: 2 },
];
export const url = () => 'games/skoki/index.html?offline=1&test=1';
export const pripravljen = w => !!w.__skoki?.hills?.().length;

/** Postavi prizor in vrne { canvas, narisi, opis }. */
export async function postavi(w, p, kakovost) {
  const [S, F, B, W, R] = await w.eval(`Promise.all(['./render/scene.js','./physics.js','./bot.js','./wind.js','./replay.js'].map(u => import(new URL(u, document.baseURI).href)))`);
  let s = 12345;
  w.Math.random = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  Object.defineProperty(w, 'devicePixelRatio', { value: p.ratio || 1, configurable: true });
  const cv = w.document.createElement('canvas'); cv.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:99';
  w.document.body.replaceChildren(cv);
  await w.document.fonts.ready;
  const r = new S.Renderer(cv, { quality: S.QUALITY[kakovost] ? kakovost : 'high', reduced: true });
  if (r.izris) await r.izris.pripravljen;
  // simulacija: isti bot in brez vetra, zato je položaj v vseh različicah enak
  const P = w.__skoki.P, H = w.__skoki.hillOf(p.hill), gate = H.def.gates.default;
  r.load(H.hill); r.setGate(gate); r.setHillRecord(H.def.k + 8); r.setCheer(p.faza === 'out' ? 0.8 : 0.1);
  if (r.izris) await r.izris.pripravljen;
  const wind = { mode: 'off', seed: 0 }, J = F.createJump({ hill: H.hill, P, gate, wind, record: 0, mods: null }), bot = B.createBot({ skill: 0.9, seed: 4 });
  const hist = [R.gateSnapshot(H.hill, gate)];
  const je = () => { const a = hist.at(-1); return p.faza === 'gate' || (p.faza === 'air' ? a.air >= p.cas : a.phase === 'out' && a.landT >= p.cas); };
  while (!je() && !J.done) { J.step(bot.input(J.s)); J.ev.length = 0; hist.push(R.snapshot(J.s, P)); }
  // zadnji dve sekundi z izrisom, da se umirita drža in kamera
  s = 12345; r.time = 10;
  const rep = hist.slice(-240); while (rep.length < 240) rep.unshift(rep[0]);
  rep.forEach((v, i) => { if (i % 2) r.frame(1 / 60, { me: { ...v, snap: i < 2 }, ghosts: [], cam: p.cam }); });
  if (p.blizu) { const v = rep.at(-1), [x, y, z, a, b, c, f] = p.blizu; r.cam.pos.set(v.x + x, v.y + y, z); r.cam.look.set(v.x + a, v.y + b, c); r.cam.fov = f; }   // kamera ob skakalcu
  const v = { ...rep.at(-1), snap: false }, narisi = () => r.frame(0, { me: v, ghosts: [], cam: p.cam });
  narisi(); const st = r.stats();
  return { canvas: cv, gl: r.gl.getContext(), narisi, opis: { podpis: `Skakalnica ${H.def.name} (K${H.def.k}), korak ${v.tick}`, x: +v.x.toFixed(2), y: +v.y.toFixed(2), kakovost: r.qualityKey, klici: st.calls, trikotniki: st.tris } };
}
