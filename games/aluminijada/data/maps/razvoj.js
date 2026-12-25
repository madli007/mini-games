/* ALUMINIJADA — razvoj.js: prizorišče »Razvoj, preskusni poligon« (velikost M): pet jeklenih celic, vsaka z odprtinama na dveh straneh; strel moraš odbiti ali najti odprtino. */
const p = (m, x, y, w, h) => ({ k: 'prav', m, x, y, w, h }), l = (m, ...t) => ({ k: 'poli', m, p: t });
const D = 14;
/** Celica z notranjostjo w × h na tleh y (zgornji rob jeklenega tlaka): stene D, odprtine L (leva stena), R (desna stena), Z = odmik odprtine v strehi. Stranska odprtina je pri tleh, zato se iz celice pride peš. */
const celica = (x, y, w, h, { L, R, Z }) => [
  p(3, x, y - h - D, w, h + 2 * D), p(0, x + D, y - h, w - 2 * D, h),
  ...(L ? [p(0, x, y - 64, D, 64)] : []), ...(R ? [p(0, x + w - D, y - 64, D, 64)] : []), ...(Z != null ? [p(0, x + Z, y - h - D, 90, D)] : []),
];
export default {
  id: 'razvoj', ime: 'Razvoj', vel: 'M', opis: 'Preskusni poligon z jeklenimi celicami. Za 2–6 ekip.', posebnost: 'Jeklene celice odbijajo strele', W: 1600, H: 720, voda: 676, vodaPo: 6, mine: 4, sodi: 3, ekipe: [2, 6],
  izgled: [0.82, 1.06, 1.08], tla: { barva: [0.72, 0.9, 0.92], trava: 0 }, prostor: 'razvoj', meje: { polno: [0.15, 0.5], jeklo: 0.25 },
  oblike: [
    // ploščadi segata do roba sveta (z nizkim nasipom): voda je v ozkih jarkih med njimi in za robom
    l(1, [-20, 760], [-20, 526], [14, 528], [44, 548], [584, 548], [606, 590], [612, 760]),
    l(1, [662, 760], [668, 580], [698, 504], [906, 504], [934, 580], [940, 760]),
    l(1, [990, 760], [996, 590], [1018, 548], [1556, 548], [1586, 528], [1620, 526], [1620, 760]),
    // zemeljska bloka pod dvignjenima celicama
    l(1, [372, 548], [384, 414], [520, 414], [532, 548]), l(1, [1070, 548], [1082, 414], [1218, 414], [1230, 548]),
    ...celica(136, 548, 190, 92, { R: 1, Z: 30 }), ...celica(356, 402, 190, 92, { L: 1, Z: 74 }), ...celica(700, 504, 204, 96, { L: 1, R: 1 }),
    ...celica(1056, 402, 190, 92, { R: 1, Z: 28 }), ...celica(1276, 548, 190, 92, { L: 1, Z: 72 }),
    // police: prehodi med celicami in mostički nad vodo
    p(2, 336, 504, 34, 10), p(2, 1232, 504, 34, 10), p(2, 330, 446, 26, 10), p(2, 1246, 446, 26, 10), p(2, 590, 462, 78, 10), p(2, 934, 462, 78, 10),
    p(2, 742, 300, 120, 10), p(2, 590, 340, 80, 10), p(2, 934, 340, 80, 10),
  ],
  mesta: [[66, 548], [178, 548], [290, 442], [338, 548], [386, 296], [482, 402], [546, 548], [754, 504], [802, 394], [834, 300], [882, 504], [978, 340], [978, 462], [1042, 548], [1202, 296], [1202, 402], [1282, 548], [1554, 548]],
};
