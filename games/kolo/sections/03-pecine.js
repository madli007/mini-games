/* KAMNITO KOLO — odsek 3: Pečine (ozka pot ob prepadu, široke luknje, padajoči kamni s sencami). */
import { build } from '../track.js';

export default build({ id: 'pecine', n: 3, name: 'Pečine', theme: 'pecine' }, `
  kamen 160 "SENCA_=_KAMEN! 60 pada 180 luknja 180 pada-2 160 prepad-ozek 180 kamna 160 "HITREJE> 60 prepad 180
  pada-luknja 180 skala 160 luknja-ozka 180 pada 160 sadez-luknja 180 prepad-ozek 160 pada-2 180
  luknja-siroka 180 kamna 160 pada-luknja 180 prepad 180 skala 160 pada-2 160 luknja 160 pada 160 kamen
`);
