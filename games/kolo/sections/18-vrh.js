/* KAMNITO KOLO — odsek 18: Grabežev vrh (spiralna pot navzgor, Grabež meče jajca; na vrhu končni boj — Grabež v gnezdu). */
import { build } from '../track.js';

export default build({ id: 'vrh', n: 18, name: 'Grabežev vrh', theme: 'vrh', boss: 'gnezdo', targetTime: 72 }, `
  spirala 160 kamen 180 "JAJCA_Z_NEBA! 60 jajce 180 spirala 160 skala 180 spirala-jajca 180 luknja 160 spirala 180 jajce 160
  podor 180 spirala-jajca 180 kamna 160 spirala 180 jajce 180 luknja-ozka 160 spirala-jajca 200
`);
