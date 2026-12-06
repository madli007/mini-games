/* KAMNITO KOLO — odsek 10: Mamutova pot (čreda mamutov prečka pot v ritmu: pod trebuhom s sklonom ali počakaj za čredo). */
import { build } from '../track.js';

export default build({ id: 'mamut', n: 10, name: 'Mamutova pot', theme: 'mamut', targetTime: 75 }, `
  kamen 160 "MAMUTI:_SKLON_POD_TREBUH!v 60 mamut 180 zamet 160 kepa 180 mamut 180 kamna 160 creda 180 kamen 160 mamut-kepa 180
  zamet 160 creda 180 kamna 160 mamut 180 kepa 180 creda 180 kamen 160 mamut-kepa
`);
