/* KAMNITO KOLO — odsek 11: Plaz (snežni plaz od zadaj, vsak naslednji hitrejši; preskoki čez razpoke). */
import { build } from '../track.js';

export default build({ id: 'plaz', n: 11, name: 'Plaz', theme: 'plaz' }, `
  zamet 160 kamen 180 "PLAZ!_BEŽI!> 60 plaz-1 180 luknja 160 kamna 180 plaz-1 180 zamet 160 luknja-ozka 180 plaz-2 180
  kamen 160 luknja 180 plaz-2 180 kamna 180 plaz-3 180 luknja-ozka 160 plaz-3
`);
