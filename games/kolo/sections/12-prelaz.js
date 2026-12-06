/* KAMNITO KOLO — odsek 12: Ledeniški prelaz (ledene stene (zalet), padajoči led; na koncu šef Mrazoklun). */
import { build } from '../track.js';

export default build({ id: 'prelaz', n: 12, name: 'Ledeniški prelaz', theme: 'prelaz', boss: 'mrazoklun', targetTime: 62 }, `
  led 160 kamen 180 pada 160 "ZALET:_1_S_NA_5._STOPNJI!> 60 stena 180 led-kamen 180 skala 160 prelaz-led-luknja 180 pada 160
  stena 180 kamna 160 led 180 luknja 160 skala 180 stena 200
`);
