/* KAMNITO KOLO — odsek 14: Brontozavrov most (vožnja po vratu in hrbtu velikanskega dinozavra (premikajoča se tla), z repa skok na breg). */
import { build } from '../track.js';

export default build({ id: 'bronto', n: 14, name: 'Brontozavrov most', theme: 'bronto' }, `
  blato 160 kamen 180 "PO_VRATU_DINOZAVRA!> 60 vrat 180 kamna 160 bronto 180 blato 160 vrat 180 kamen 180 bronto 180 kamna 160
  vrat 180 blato 180 bronto 180 kamen 160 vrat 180 bronto
`);
