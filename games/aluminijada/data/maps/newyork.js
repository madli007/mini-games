/* ALUMINIJADA — newyork.js: prizorišče »New York« (velikost M): pet streh z vodnimi stolpi nad globokimi ulicami; tri ulice so poplavljene. Osnova je karta misije (kampanja/mesta.js), k:newyork ostane ločen in nespremenjen zapis. */
import { newyork } from '../kampanja/mesta.js';
const p = (m, x, y, w, h) => ({ k: 'prav', m, x, y, w, h });
export default {
  ...newyork, id: 'newyork', vodaPo: 8,
  // za tekmo manj zaklonov kot v misiji: brez nosilcev nad mestom (pot visokim strelom) in skrajnih vodnih stolpov, sobe pod strehami so zazidane (v njih je bil kovinar po prvem kraterju varen); tri ulice so poplavljene, zato odriv s strehe konča v vodi
  oblike: [...newyork.oblike, p(0, 610, 636, 80, 124), p(0, 920, 636, 80, 124), p(0, 1226, 636, 80, 124), p(0, 240, 184, 440, 20), p(0, 790, 164, 460, 20), p(0, 44, 370, 96, 70), p(0, 1452, 362, 96, 70),
    ...[[40, 440, 250], [380, 392, 220], [700, 452, 210], [1010, 380, 210], [1310, 432, 250]].map(([x, y, w]) => p(1, x + 26, y + 60, w - 52, 44))],
  mesta: [[66, 440], [130, 440], [194, 440], [226, 330], [258, 440], [402, 392], [466, 392], [610, 454], [722, 452], [786, 452], [802, 330], [882, 452], [1138, 380], [1362, 300], [1378, 432], [1442, 432], [1506, 432]],
};
