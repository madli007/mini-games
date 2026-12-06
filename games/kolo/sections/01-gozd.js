/* KAMNITO KOLO — odsek 1: Gozdna pot (uvod: napisi SKOK, SKLON, HITREJE; kamni, debla, nizke veje, prva luknja). */
import { build } from '../track.js';

export default build({ id: 'gozd', n: 1, name: 'Gozdna pot', theme: 'gozd' }, `
  "SKOK^ 60 kamen 160 kamen 140 deblo 180 "SKLON_DRŽI_v 60 veja 160 veja 180 kamna 160
  "HITREJE> 60 luknja-ozka 160 deblo 140 sadez 160 kamen-luknja 160 veja-kamen 180 luknja 160 debli 160
  kamna 180 veje 160 sadez 160 luknja 180 deblo 140 kamen 160 veja-kamen 180 debli 160
  "ŠIROKA_LUKNJA:_HITREJE> 60 luknja-siroka 180 kamna 160 debli 180 sadez-luknja 160 veje 140
  kamen-luknja 160 luknja-ozka 180 deblo 160 kamna 160 luknja 160 veja 140 sadez
`);
