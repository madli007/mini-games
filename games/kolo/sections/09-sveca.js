/* KAMNITO KOLO — odsek 9: Ledene sveče (ledena jama z nizkim stropom, drsni odseki, kapniki, ki padejo za tabo). */
import { build } from '../track.js';

export default build({ id: 'sveca', n: 9, name: 'Ledene sveče', theme: 'sveca', targetTime: 64 }, `
  "NIZKO!v 60 ledeni-strop 180 kapniki-za 160 luknja-ozka 180 kapnik 160 drsa-luknja 180 sveca-strop-kapnik 180 led 160
  kapniki-za 180 strop 180 drsa-luknja 160 kapnik 180 ledeni-strop 180 luknja-ozka 160 sveca-strop-kapnik 180 kapniki-za 180
  drsa-luknja 160 kamen 180 ledeni-strop
`);
