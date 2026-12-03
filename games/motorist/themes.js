/* =====================================================================
   MOTORIST — themes.js: videz tem. Oblika je enaka kot LOOKS v ../krogla/render/looks.js (nebo, luč, megla,
   bloom, barvna korekcija), zato delujejo sky.js, post.js in materials.js iz Krogle brez sprememb.
   top/side: vrsta teksture · back: barva hribov v ozadju · decor: [paket, model, velikost] · dust: barva prahu
   ===================================================================== */
const L = (id, o) => ({ id: 'motorist-' + id, ...o });

export const LOOK = {
  kamnolom: L('kamnolom', {
    name: 'Kamnolom', icon: '⛰️',
    sky: { zenith: '#3f78c0', horizon: '#ffdcae', ground: '#8a7458', sun: [145, 38], sunColor: '#ffe2b0', clouds: 0.6, stars: 0, cloudSea: 0 },
    light: { sun: ['#ffe4bd', 3.3], hemi: ['#cfe0ff', '#7a6448', 0.9], env: 0.7 },
    exposure: 1.0, fog: ['#e6c9a0', 0.0085], bloom: [0.25, 0.5, 1.0], grade: { tint: [1.03, 1, 0.96], sat: 1.05, vignette: 0.28 },
    top: 'cloudstone', topTint: '#d9b98a', side: 'stone', sideTint: '#d8bd98', edge: '#ffb44a', back: ['#b08e64', '#9c8468', '#8d8a90'], dust: '#d8bd90',
    near: [['nature', 'rock_largeA', 2.6], ['nature', 'rock_tallA', 2.4], ['nature', 'rock_smallA', 2.5], ['nature', 'plant_bush', 2.2]],
    far: [['nature', 'rock_tallC', 8], ['nature', 'cliff_block_rock', 7], ['nature', 'rock_largeC', 7], ['factory', 'crane', 6]],
  }),
  gozd: L('gozd', {
    name: 'Gozd', icon: '🌲',
    sky: { zenith: '#2f6aa8', horizon: '#d6ecc0', ground: '#4e6a3e', sun: [140, 42], sunColor: '#fff2c8', clouds: 0.5, stars: 0, cloudSea: 0 },
    light: { sun: ['#fff0c8', 3.1], hemi: ['#d2eaff', '#4e5a30', 0.9], env: 0.7 },
    exposure: 1.0, fog: ['#b8d2a8', 0.011], bloom: [0.25, 0.5, 1.0], grade: { tint: [1.0, 1.02, 0.97], sat: 1.06, vignette: 0.3 },
    top: 'turf', topTint: '#8fc06a', side: 'soil', sideTint: '#ffffff', edge: '#8fd14f', back: ['#5d8a3e', '#4f7a48', '#5f8a78'], dust: '#8a6a48',
    near: [['nature', 'tree_default', 4], ['nature', 'tree_pineRoundA', 4.2], ['nature', 'plant_bush', 2], ['nature', 'stump_old', 2.2], ['nature', 'log_stackLarge', 2.4], ['nature', 'grass_large', 2.4]],
    far: [['nature', 'tree_pineTallA', 6.5], ['nature', 'tree_oak', 6.5], ['nature', 'tree_pineDefaultB', 6], ['nature', 'tree_pineRoundA', 6]],
  }),
  gradbisce: L('gradbisce', {
    name: 'Gradbišče', icon: '🏗️',
    sky: { zenith: '#5286c8', horizon: '#f2e2c8', ground: '#8a8378', sun: [150, 45], sunColor: '#fff4d8', clouds: 0.45, stars: 0, cloudSea: 0 },
    light: { sun: ['#fff2da', 3.1], hemi: ['#dce8ff', '#80746a', 0.95], env: 0.8 },
    exposure: 0.98, fog: ['#d8d0c2', 0.009], bloom: [0.25, 0.5, 1.0], grade: { tint: [1.01, 1, 0.98], sat: 1.04, vignette: 0.28 },
    top: 'stone', topTint: '#dcd6cc', side: 'girder', sideTint: '#f0d8b0', edge: '#ffc400', back: ['#a89a84', '#9a948c', '#9aa2ae'], dust: '#cfc4b0',
    near: [['factory', 'cone', 2.4], ['racing', 'barrierRed', 3], ['racing', 'barrierWhite', 3], ['factory', 'box-large', 1.8], ['factory', 'pipe-large-long', 2], ['factory', 'warning-orange', 2]],
    far: [['factory', 'crane', 7], ['factory', 'structure-yellow-tall', 6], ['factory', 'structure-tall', 6], ['factory', 'catwalk-straight', 5]],
  }),
  tovarna: L('tovarna', {
    name: 'Aluminijasta tovarna', icon: '🏭',
    sky: { zenith: '#1c1a2c', horizon: '#e07a3a', ground: '#34221c', sun: [150, 24], sunColor: '#ffb070', clouds: 0.4, stars: 0.1, cloudSea: 0, smoke: 1 },
    light: { sun: ['#ffd2a2', 2.9], hemi: ['#c0b4d8', '#4a3024', 1.0], env: 1.1 },
    exposure: 1.2, fog: ['#4a2e24', 0.014], bloom: [0.5, 0.5, 1.0], grade: { tint: [1.04, 0.99, 0.95], sat: 1.02, vignette: 0.38 },
    top: 'stone', topTint: '#c4c8d4', side: 'girder', sideTint: '#ffffff', edge: '#ff8a3a', back: ['#4a3a38', '#3e3238', '#3a2c34'], dust: '#ffb070',
    near: [['factory', 'machine', 2.4], ['factory', 'box-large', 1.8], ['factory', 'cog-a', 2], ['factory', 'robot-arm-a', 2.4], ['factory', 'screen-wide', 1.6]],
    far: [['factory', 'hopper-high-round', 6], ['factory', 'hopper-high-square', 6], ['factory', 'crane', 7], ['factory', 'structure-tall', 7], ['factory', 'pipe-large-long', 5]],
    hot: true,
  }),
  zima: L('zima', {
    name: 'Zima', icon: '❄️',
    sky: { zenith: '#3c78b8', horizon: '#e2f0fa', ground: '#9ab4cc', sun: [140, 30], sunColor: '#fff6e8', clouds: 0.5, stars: 0, cloudSea: 0 },
    light: { sun: ['#fff6ea', 2.7], hemi: ['#e2f0ff', '#7e98b4', 0.9], env: 0.8 },
    exposure: 0.9, fog: ['#c8dcec', 0.012], bloom: [0.25, 0.5, 1.0], grade: { tint: [0.98, 1, 1.04], sat: 1.0, vignette: 0.26 },
    top: 'cloudstone', topTint: '#f4faff', side: 'iceRock', sideTint: '#b8cfe2', edge: '#6fd2ff', back: ['#dbe8f2', '#c4d6e6', '#a8bfd6'], dust: '#ffffff',
    near: [['nature', 'rock_largeA', 2.2], ['nature', 'tree_pineRoundA', 4], ['nature', 'stump_old', 2], ['nature', 'rock_smallA', 2.4]],
    far: [['nature', 'tree_pineTallA', 6.5], ['nature', 'tree_pineDefaultB', 6], ['nature', 'rock_tallC', 8]],
    snow: true,
  }),
  neon: L('neon', {
    name: 'Neonska noč', icon: '🌃',
    sky: { zenith: '#04040f', horizon: '#341058', ground: '#0a0518', sun: [140, 35], sunColor: '#b08cff', clouds: 0.15, stars: 1, cloudSea: 0 },
    light: { sun: ['#d8ccff', 2.8], hemi: ['#8a6ae0', '#3a1a5a', 1.7], env: 1.0 },
    exposure: 1.15, fog: ['#140a2a', 0.012], bloom: [0.6, 0.45, 1.0], grade: { tint: [1, 0.98, 1.06], sat: 1.12, vignette: 0.4 },
    top: 'neon', topTint: '#8a7aff', side: 'darkmetal', sideTint: '#c8b8ff', edge: '#ff4fd8', back: ['#191030', '#130c28', '#0e0920'], dust: '#7af0ff',
    near: [['racing', 'lightPostModern', 3.2], ['racing', 'barrierWhite', 3], ['factory', 'screen-wide', 2], ['factory', 'box-large', 1.8]],
    far: [['racing', 'bannerTowerRed', 8], ['racing', 'grandStand', 7], ['factory', 'structure-tall', 8]],
    city: true,
  }),
};
export const lookOf = T => LOOK[T.theme] || LOOK.kamnolom;
