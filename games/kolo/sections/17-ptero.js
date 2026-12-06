/* KAMNITO KOLO — odsek 17: Pterozavri (leteči napadalci v valovih (s senco), pečine, ki se podirajo za tabo). */
import { build } from '../track.js';

export default build({ id: 'ptero', n: 17, name: 'Pterozavri', theme: 'ptero', targetTime: 58 }, `
  kamen 160 "PTEROZAVRI! 60 ptero 180 kamna 160 ptero-visoko 180 "PEČINA_SE_PODIRA!> 60 podor 180 luknja 160 pterovi 180 kamen 160
  podor 180 ptero 180 luknja-siroka 180 ptero-visoko 160 kamna 180 pterovi 180 podor 160 luknja 180 pterovi 180 kamen 160 podor
`);
