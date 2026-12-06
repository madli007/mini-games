/* KAMNITO KOLO — odsek 8: Zamrznjeno jezero (led drsi (zavora z zamikom), razpoke, ki počijo pod težo, luknje z vodo). */
import { build } from '../track.js';

export default build({ id: 'jezero', n: 8, name: 'Zamrznjeno jezero', theme: 'jezero' }, `
  "LED_DRSI:_ZAVIRAJ_PREJ! 60 led 160 kamen 180 led-kamen 180 potok 160 "RAZPOKA:_HITRO_ALI_SKOK!^ 60 razpoka 180 led 160
  led-luknja 180 razpoka 180 kamen 160 led-kamen 180 razpoke 180 potok 160 led-luknja 180 razpoka 180 led 160 razpoke 180
  kamen 160 led-kamen 180 razpoke
`);
