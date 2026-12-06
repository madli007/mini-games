/* KAMNITO KOLO — odsek 4: Jama (temno, bakla; nizek strop, netopirji, kapniki, ozke luknje). */
import { build } from '../track.js';

export default build({ id: 'jama', n: 4, name: 'Jama', theme: 'jama', targetTime: 84 }, `
  jama-luknja 160 "NIZKO!v 60 strop 180 netopirji 180 kapnik 180 police 160 jama-luknja 180 strop-kamen 180
  netopirji 160 kapniki 180 strop 160 jama-luknja 180 police 180 netopirji 180 kapnik 160 strop-kamen 180
  kapniki 180 jama-luknja 160 netopirji 180 police
`);
