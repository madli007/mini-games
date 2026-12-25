/* ALUMINIJADA — sevojno.js: prizorišče »Sevojno« (Seval, velikost M): pet trakov, srednji pelje čez jašek med halama. Oblika je iz kampanje (kampanja/mesta.js), karta misije k:sevojno ostane ločen zapis. */
import { sevojno } from '../kampanja/mesta.js';
export default {
  ...sevojno, id: 'sevojno', opis: 'Seval: dve hali in jašek med njima. Za 2–6 ekip.', posebnost: 'Trak pelje čez jašek',
  mesta: [...sevojno.mesta, [514, 479], [1458, 491]],
};
