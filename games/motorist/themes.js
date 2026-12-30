/* =====================================================================
   MOTORIST — themes.js: videz tem. Oblika je enaka kot LOOKS v ../krogla/render/looks.js (nebo, luč, megla,
   bloom, barvna korekcija), zato delujejo sky.js, post.js in materials.js iz Krogle brez sprememb.
   top/side: vrsta teksture · tla: videz tal za progo in steza: vozne površine in stena: prerez pod njo (slogi v ../krogla/render/tla.js) ·
   gore: slog, barvi in višini obeh plasti, drevesa ali stavbe · near/far: [paket, model, velikost] (paket »koda« je v okolica.js) · dust: barva prahu
   ===================================================================== */
const L = (id, o) => ({ id: 'motorist-' + id, ...o });

export const LOOK = {
  kamnolom: L('kamnolom', {
    name: 'Kamnolom', icon: '⛰️',
    sky: { zenith: '#3f78c0', horizon: '#ffdcae', ground: '#8a7458', sun: [145, 38], sunColor: '#ffe2b0', clouds: 0.6, stars: 0, cloudSea: 0 },
    light: { sun: ['#ffe4bd', 3.3], hemi: ['#cfe0ff', '#7a6448', 0.9], env: 0.7 },
    exposure: 1.0, fog: ['#e6c9a0', 0.0062], bloom: [0.25, 0.5, 1.0], grade: { tint: [1.03, 1, 0.96], sat: 1.05, vignette: 0.28 },
    top: 'cloudstone', topTint: '#d9b98a', side: 'stone', sideTint: '#d8bd98', edge: '#ffb44a', tla: { a: '#c9a26c', b: '#9a7850', slog: 'pesek' }, steza: { a: '#dcb988', b: '#a88458', slog: 'steza' },
    gore: { slog: 'skala', a: '#c8a070', b: '#8c6c50', h: [17, 34] }, meglice: 0.1, stena: { a: '#c09460', b: '#7c5638', slog: 'stenaSkala' }, dust: '#d8bd90',
    near: [['koda', 'skala2', 1.8], ['koda', 'skala1', 2.2], ['nature', 'rock_smallA', 2.5], ['nature', 'plant_bush', 1.2], ['koda', 'kupKamenja', 2.6]],
    far: [['koda', 'skala1', 8], ['koda', 'skala2', 6], ['koda', 'kupPeska', 6], ['koda', 'kupKamenja', 6], ['koda', 'bor', 6], ['factory', 'crane', 6]],
  }),
  gozd: L('gozd', {
    name: 'Gozd', icon: '🌲',
    sky: { zenith: '#2f6aa8', horizon: '#d6ecc0', ground: '#4e6a3e', sun: [140, 42], sunColor: '#fff2c8', clouds: 0.5, stars: 0, cloudSea: 0 },
    light: { sun: ['#fff0c8', 3.1], hemi: ['#d2eaff', '#4e5a30', 0.9], env: 0.7 },
    exposure: 1.0, fog: ['#b8d2a8', 0.0078], bloom: [0.25, 0.5, 1.0], grade: { tint: [1.0, 1.02, 0.97], sat: 1.06, vignette: 0.3 },
    top: 'turf', topTint: '#8fc06a', side: 'soil', sideTint: '#ffffff', edge: '#8fd14f', tla: { a: '#5f9c3c', b: '#86b850', slog: 'travnik' }, steza: { a: '#6fae44', b: '#7a5534', slog: 'steza' },
    gore: { slog: 'gozd', a: '#4c7c3c', b: '#7c7a62', h: [15, 32], drevesa: 1.6 }, meglice: 0.17, stena: { a: '#6aa83e', b: '#7a5030', slog: 'stenaZemlja' }, gostota: 1.7, dust: '#8a6a48',
    near: [['koda', 'smreka1', 4.6], ['koda', 'smreka3', 3.6], ['nature', 'tree_default', 4], ['nature', 'plant_bush', 1.6], ['nature', 'log_stackLarge', 2.4], ['nature', 'grass_large', 2.4]],
    far: [['koda', 'smreka1', 9], ['koda', 'smreka2', 10], ['koda', 'smreka3', 7.5], ['koda', 'bor', 9.5], ['nature', 'tree_oak', 6.5]],
  }),
  gradbisce: L('gradbisce', {
    name: 'Gradbišče', icon: '🏗️',
    sky: { zenith: '#5286c8', horizon: '#f2e2c8', ground: '#8a8378', sun: [150, 45], sunColor: '#fff4d8', clouds: 0.45, stars: 0, cloudSea: 0 },
    light: { sun: ['#fff2da', 3.1], hemi: ['#dce8ff', '#80746a', 0.95], env: 0.8 },
    exposure: 0.98, fog: ['#d8d0c2', 0.0068], bloom: [0.25, 0.5, 1.0], grade: { tint: [1.01, 1, 0.98], sat: 1.04, vignette: 0.28 },
    top: 'stone', topTint: '#dcd6cc', side: 'girder', sideTint: '#f0d8b0', edge: '#ffc400', tla: { a: '#b89c78', b: '#8c7860', slog: 'pesek' }, steza: { a: '#cfc2ac', b: '#a08c72', slog: 'steza' },
    gore: { slog: 'gozd', a: '#7e8c5c', b: '#9a8c74', h: [7, 15], stavbe: 'dan' }, meglice: 0.1, stena: { a: '#c0aa88', b: '#96704c', slog: 'stenaZemlja' }, dust: '#cfc4b0',
    near: [['factory', 'cone', 2.4], ['racing', 'barrierRed', 3], ['racing', 'barrierWhite', 3], ['factory', 'box-large', 1.8], ['factory', 'pipe-large-long', 2], ['factory', 'warning-orange', 2], ['koda', 'palete', 1.3], ['koda', 'kupPeska', 2.8]],
    far: [['factory', 'crane', 7], ['factory', 'structure-yellow-tall', 6], ['factory', 'structure-tall', 6], ['factory', 'catwalk-straight', 5], ['koda', 'kupPeska', 7], ['koda', 'kupKamenja', 6]],
  }),
  tovarna: L('tovarna', {
    name: 'Aluminijasta tovarna', icon: '🏭',
    sky: { zenith: '#1c1a2c', horizon: '#e07a3a', ground: '#34221c', sun: [150, 24], sunColor: '#ffb070', clouds: 0.4, stars: 0.1, cloudSea: 0, smoke: 1 },
    light: { sun: ['#ffd2a2', 2.9], hemi: ['#c0b4d8', '#4a3024', 1.0], env: 1.1 },
    exposure: 1.2, fog: ['#4a2e24', 0.014], bloom: [0.5, 0.5, 1.0], grade: { tint: [1.04, 0.99, 0.95], sat: 1.02, vignette: 0.38 },
    top: 'stone', topTint: '#c4c8d4', side: 'girder', sideTint: '#ffffff', edge: '#ff8a3a', tla: { a: '#5c4a48', b: '#463a3c', lines: '#e08a2a', slog: 'hala', ravno: 0.25 },
    gore: { slog: 'temno', a: '#4a3438', b: '#2e2228', h: [6, 24], stavbe: 'noc' }, meglice: 0.1, dust: '#ffb070',
    near: [['factory', 'machine', 2.4], ['factory', 'box-large', 1.8], ['factory', 'cog-a', 2], ['factory', 'robot-arm-a', 2.4], ['factory', 'screen-wide', 1.6]],
    far: [['factory', 'hopper-high-round', 6], ['factory', 'hopper-high-square', 6], ['factory', 'crane', 7], ['factory', 'structure-tall', 7], ['factory', 'pipe-large-long', 5]],
    hot: true,
  }),
  zima: L('zima', {
    name: 'Zima', icon: '❄️',
    sky: { zenith: '#3c78b8', horizon: '#e2f0fa', ground: '#9ab4cc', sun: [140, 30], sunColor: '#fff6e8', clouds: 0.5, stars: 0, cloudSea: 0 },
    light: { sun: ['#fff6ea', 2.7], hemi: ['#e2f0ff', '#7e98b4', 0.9], env: 0.8 },
    exposure: 0.9, fog: ['#c0d6ea', 0.0066], bloom: [0.25, 0.5, 1.0], grade: { tint: [0.98, 1, 1.04], sat: 1.0, vignette: 0.26 },
    top: 'cloudstone', topTint: '#f4faff', side: 'iceRock', sideTint: '#b8cfe2', edge: '#6fd2ff', tla: { a: '#f0f7fd', b: '#d2e2f0', slog: 'sneg' },
    gore: { slog: 'sneg', a: '#eef5fc', b: '#7088a4', h: [18, 46], drevesa: 0.8 }, meglice: 0.1, stena: { a: '#8cc4e6', b: '#2f6a9c', slog: 'stenaLed' }, gostota: 1.4, dust: '#ffffff',
    near: [['nature', 'rock_largeA', 2.2], ['koda', 'smreka1s', 4.6], ['koda', 'smreka3s', 3.6], ['koda', 'skala2s', 1.4], ['nature', 'rock_smallA', 2.4]],
    far: [['koda', 'smreka1s', 9], ['koda', 'smreka2s', 10], ['koda', 'smreka3s', 7.5], ['koda', 'bors', 9.5], ['koda', 'skala1s', 6]],
    snow: true,
  }),
  neon: L('neon', {
    name: 'Neonska noč', icon: '🌃',
    sky: { zenith: '#04040f', horizon: '#341058', ground: '#0a0518', sun: [140, 35], sunColor: '#b08cff', clouds: 0.15, stars: 1, cloudSea: 0 },
    light: { sun: ['#d8ccff', 2.8], hemi: ['#8a6ae0', '#3a1a5a', 1.7], env: 1.0 },
    exposure: 1.15, fog: ['#140a2a', 0.012], bloom: [0.6, 0.45, 1.0], grade: { tint: [1, 0.98, 1.06], sat: 1.12, vignette: 0.4 },
    top: 'neon', topTint: '#8a7aff', side: 'darkmetal', sideTint: '#c8b8ff', edge: '#ff4fd8', tla: { a: '#241a44', b: '#140e2c', slog: 'mesto', ravno: 0.25 },
    gore: { slog: 'temno', a: '#1c1238', b: '#100a22', h: [5, 16], stavbe: 'neon' }, dust: '#7af0ff',
    near: [['racing', 'lightPostModern', 3.2], ['koda', 'znak1', 2.4], ['racing', 'barrierWhite', 3], ['factory', 'screen-wide', 2], ['factory', 'box-large', 1.8]],
    far: [['racing', 'bannerTowerRed', 8], ['koda', 'znak1', 6], ['koda', 'znak2', 7], ['factory', 'structure-tall', 8]],
  }),
};
export const lookOf = T => LOOK[T.theme] || LOOK.kamnolom;
