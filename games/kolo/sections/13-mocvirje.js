/* KAMNITO KOLO — odsek 13: Močvirje (blato upočasni, lokvanji se potopijo, žabe skačejo čez progo). */
import { build } from '../track.js';

export default build({ id: 'mocvirje', n: 13, name: 'Močvirje', theme: 'mocvirje', targetTime: 57 }, `
  "BLATO_UPOČASNI> 60 blato 160 deblo 160 potok 180 "LOKVANJ_SE_POTOPI!^ 60 lokvanj 180 kamen 160 "ŽABE_SKAČEJO! 60 zaba 180
  blato-deblo 180 lokvanj 180 sadez 160 lokvanji 180 zaba 180 veja 160 blato 180 zabe 180 lokvanj 160 kamna 180 lokvanji 180
  zabe 160 blato-deblo
`);
