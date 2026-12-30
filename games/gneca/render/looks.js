/* =====================================================================
   GNEČA — render/looks.js: videz tem (nebo za shared/gfx/nebo.js,
   svetloba, naknadna obdelava na Ultra, barvi tal in skal). Barve strani so stalne zaradi
   berljivosti: moji modri, sovražni oranžno-rdeči.
   ===================================================================== */

export const SIDE = {
  me: { color: '#3fa9ff', giant: '#1f5fd0', cannon: '#2f7fe0' },
  en: { color: '#ff6a3d', giant: '#c0281e', tower: '#b8432e' },
};

export const LOOKS = {
  puscava: {
    id: 'gneca-puscava', name: 'Puščava',
    sky: { zenith: '#1766d0', horizon: '#8fc4ee', ground: '#d8a866', sun: [-35, 38], sunColor: '#fff1d6', clouds: 0.3, stars: 0, cloudSea: 0 },
    light: { sun: ['#fff0d8', 2.6], hemi: ['#cfe2ff', '#b08050', 0.9] },
    exposure: 1.0, obdelava: { sij: [0.22, 0.5, 1.15], ton: [1.05, 1, 0.94], nasicenost: 1.1, vinjeta: 0.22 }, fog: ['#efd3a6', 0.008],
    ground: '#dcae6c', rock: '#c98d58', deco: 'puscava', siroke: 13, prah: '#ecd2a0',
  },
  kanjon: {
    id: 'gneca-kanjon', name: 'Kanjon',
    sky: { zenith: '#1a5fbe', horizon: '#9cc6ea', ground: '#8a4c34', sun: [40, 26], sunColor: '#ffd8b0', clouds: 0.45, stars: 0, cloudSea: 0 },
    light: { sun: ['#ffd9b8', 2.7], hemi: ['#c8d8ff', '#7a3c28', 0.85] },
    exposure: 1.0, obdelava: { sij: [0.25, 0.5, 1.1], nasicenost: 1.04, vinjeta: 0.25 }, fog: ['#e2ae8c', 0.008],
    ground: '#a85a3a', rock: '#9a4e32', deco: 'kanjon', siroke: 9, prah: '#c98a62',
  },
  tovarna: {
    id: 'gneca-tovarna', name: 'Tovarna',
    sky: { zenith: '#4a6a92', horizon: '#f2c79a', ground: '#6e7480', sun: [-48, 24], sunColor: '#ffe0b0', clouds: 0.6, stars: 0, cloudSea: 0 },
    light: { sun: ['#ffe6c8', 2.5], hemi: ['#d6e2f4', '#6a6f7c', 1.0] },
    exposure: 1.0, obdelava: { sij: [0.22, 0.5, 1.15], nasicenost: 1.1, vinjeta: 0.25 }, fog: ['#cdb9a4', 0.0075],
    ground: '#8f959f', rock: '#7c8492', deco: 'tovarna', siroke: 12,
  },
  zima: {
    id: 'gneca-zima', name: 'Zima',
    sky: { zenith: '#1f66c4', horizon: '#a9cdf0', ground: '#b9d0e4', sun: [32, 30], sunColor: '#ffe9c8', clouds: 0.25, stars: 0, cloudSea: 0 },
    light: { sun: ['#ffeed8', 2.3], hemi: ['#c4dcf8', '#8fa9c6', 0.7] },
    exposure: 0.82, obdelava: { sij: [0.15, 0.5, 1.5], nasicenost: 1.1, vinjeta: 0.18 }, fog: ['#b9d6ee', 0.007],
    ground: '#dfe9f2', rock: '#8fa3b8', deco: 'zima', siroke: 12, prah: '#ffffff', snowy: true,
  },
};

export const lookFor = theme => LOOKS[theme] || LOOKS.puscava;
