// LANE WARS — liga.js: liga tedna (čista logika): točke dvoboja, prvih 10 dvobojev v tednu, preverjanje zapisa in združevanje dveh naprav; shramba je v cloud.js.
export const NAJVEC = 10, TOCKE = { zmaga: 3, odigran: 1, predaja: 0 };
/** Točke za en dvoboj (niz na dve zmagi šteje kot eden). */
export const tockeZa = ({ zmaga, predaja }) => (zmaga ? TOCKE.zmaga : predaja ? TOCKE.predaja : TOCKE.odigran);
/* Zapis tedna: [[oznaka dvoboja, čas konca v ms, točke]…], urejen po času. */
const red = (l) => l.sort((a, b) => a[1] - b[1] || (a[0] < b[0] ? -1 : 1)).slice(0, NAJVEC);
export function preveriTeden(v) {
  if (!Array.isArray(v)) return undefined;
  const videni = new Set(), l = v.filter((x) => Array.isArray(x) && typeof x[0] === 'string' && x[0].length > 0 && x[0].length <= 16 && x[1] > 0 && Number.isFinite(x[1]) && Object.values(TOCKE).includes(x[2]) && !videni.has(x[0]) && videni.add(x[0])).map((x) => x.slice(0, 3));
  return l.length ? red(l) : undefined;
}
/** Dve napravi: vsi dvoboji obeh, od tega prvih 10. */
export const zdruziTedna = (a, b) => preveriTeden([...a, ...b]) || [];
export const sestevek = (l) => l.reduce((n, x) => n + x[2], 0);
