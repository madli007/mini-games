/* KAMNITO KOLO — odsek 7: Snežna ravnica (zameti upočasnijo kot klanec, ledene skale, snežne kepe, ki se kotalijo naprej in rastejo). */
import { build } from '../track.js';

export default build({ id: 'snezna', n: 7, name: 'Snežna ravnica', theme: 'snezna' }, `
  "ZAMETI_UPOČASNIJO> 60 zamet 160 kamen 160 kamna 180 "KEPA_RASTE:_PRESKOČI!^ 60 kepa 180 luknja-ozka 160 zamet-kamen 180
  skala 160 kepa 180 zamet-luknja 160 sadez 160 kamna 180 kepi 180 zamet 160 skala 160 luknja-ozka 180 kepa 180
  zamet-kamen 160 kamen 160 zamet-luknja 180 kamna 160 kepi
`);
