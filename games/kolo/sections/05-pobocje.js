/* KAMNITO KOLO — odsek 5: Pobočje (klanci gor in dol, valeči kamni od zadaj, jarki na dnu). */
import { build } from '../track.js';

export default build({ id: 'pobocje', n: 5, name: 'Pobočje', theme: 'pobocje', h0: 60 }, `
  klanec-dol 140 kamen 160 grbina 180 "BEŽI!> 60 valec-kratek 180 klanec-gor 160 kamna 160 dol-jarek 180
  grbina 160 valec 180 kamen-luknja 180 klanec-dol 160 prepad-ozek 180 valec-kratek 180 sadez 160
  klanec-gor 160 grbina 160 dol-jarek 180 valec 180 luknja
`);
