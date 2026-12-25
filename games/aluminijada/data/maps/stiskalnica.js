/* ALUMINIJADA — stiskalnica.js: prizorišče »Stiskalnica« (PCP, velikost M): štiri nadstropja dolgih profilov z zamaknjenimi odprtinami; raven strel gre skozi celo nadstropje. */
const p = (m, x, y, w, h) => ({ k: 'prav', m, x, y, w, h });
/** Profil na dveh zemeljskih blokih, ki pustita prehod spodaj. */
const profil = (x, y, w) => [p(2, x, y, w, 10), p(1, x + 26, y + 10, 36, 9), p(1, x + w - 62, y + 10, 36, 9)];
const kup = (x, y, w = 40, h = 14) => p(1, x, y - h, w, h);
export default {
  id: 'stiskalnica', ime: 'Stiskalnica', vel: 'M', opis: 'Skladovnica dolgih profilov. Za 2–6 ekip.', posebnost: 'Štiri nadstropja profilov', W: 1600, H: 720, voda: 676, vodaPo: 6, mine: 3, sodi: 3, ekipe: [2, 6],
  izgled: [0.62, 0.8, 1.08], tla: { barva: [0.72, 0.84, 1], trava: 0 }, prostor: 'stiskalnica', meje: { polno: [0.14, 0.5], jeklo: 0.15 },
  oblike: [
    // temelji z jaškoma
    { k: 'poli', m: 1, p: [[196, 760], [200, 600], [216, 552], [470, 552], [484, 640], [488, 760]] },
    { k: 'poli', m: 1, p: [[612, 760], [616, 640], [628, 552], [970, 552], [984, 640], [988, 760]] },
    { k: 'poli', m: 1, p: [[1112, 760], [1116, 640], [1130, 552], [1384, 552], [1400, 600], [1404, 760]] },
    p(3, 240, 600, 110, 24), p(3, 1260, 600, 110, 24), p(2, 700, 590, 200, 26),
    // 1. nadstropje
    ...profil(170, 457, 270), ...profil(490, 457, 400), ...profil(940, 457, 260), ...profil(1250, 457, 240),
    // 2. nadstropje
    ...profil(230, 362, 360), ...profil(640, 362, 300), ...profil(990, 362, 380),
    // 3. nadstropje
    ...profil(250, 267, 240), ...profil(540, 267, 290), ...profil(880, 267, 300),
    // 4. nadstropje
    ...profil(360, 172, 240), ...profil(650, 172, 280), ...profil(980, 172, 240),
    // kupi za vzpon ob odprtinah
    kup(396, 552), kup(900, 552, 44), kup(1210, 552), kup(600, 457), kup(944, 457), kup(836, 362), kup(560, 267), kup(986, 267), kup(280, 267),
  ],
  mesta: [[242, 457], [322, 552], [386, 457], [450, 552], [498, 362], [578, 457], [626, 267], [674, 552], [738, 457], [802, 552], [802, 362], [850, 457], [930, 538], [1026, 457], [1106, 362], [1154, 552], [1282, 552], [1362, 457]],
};
