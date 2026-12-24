/* ALUMINIJADA — boti.js: težavnosti in značaji botov kot podatki. Razlika je v natančnosti, številu preizkusov, vetru in izbiri orožij, ne v zdravju ali škodi. */
/* kot, moc = tipična napaka (enote kota; delež moči) · veter = koliko vetra upošteva · mest = koliko mest preizkusi · iskanje = gostota mreže · poskusi = preizkusi najboljših strelov v motorju
   muha = naključje pri izbiri · znanje = delež posebnih orožij, na katera se spomni · vrv = sme uporabiti kljuko · popravek = delež napake, ki ostane pri ponovnem strelu v isto tarčo */
export const TEZAVNOSTI = [
  { id: 'vajenec', ime: 'Vajenec', opis: 'Pogosto zgreši in pozabi na veter.', kot: 16, moc: 0.17, veter: 0, mest: 2, iskanje: 0.5, izbor: 4, poskusi: 1, muha: 0.7, znanje: 0.35, vrv: false, popravek: 0.75 },
  { id: 'kovinar', ime: 'Kovinar', opis: 'Soliden nasprotnik.', kot: 9, moc: 0.095, veter: 0.6, mest: 4, iskanje: 0.7, izbor: 6, poskusi: 2, muha: 0.4, znanje: 0.7, vrv: false, padalo: true, popravek: 0.65 },
  { id: 'mojster', ime: 'Mojster', opis: 'Dobro meri, bere veter in uporablja vrv.', kot: 5, moc: 0.055, veter: 0.9, mest: 6, iskanje: 0.85, izbor: 8, poskusi: 3, muha: 0.2, znanje: 1, vrv: true, popravek: 0.6 },
  { id: 'vodja', ime: 'Vodja izmene', opis: 'Redko zgreši.', kot: 2.6, moc: 0.03, veter: 1, mest: 8, iskanje: 1, izbor: 9, poskusi: 3, muha: 0.1, znanje: 1, vrv: true, popravek: 0.55 },
];
export const TEZAVNOST = Object.fromEntries(TEZAVNOSTI.map(t => [t.id, t]));
/* skoda = teža škode nasprotniku · jaz = teža lastne škode · zaboj = vrednost zaboja · blizu = želja po bližini (− je oddaljevanje) */
export const ZNACAJI = {
  napadalen: { ime: 'napadalen', skoda: 1.15, jaz: 1.1, zaboj: 7, blizu: 0.012 },
  previden: { ime: 'previden', skoda: 0.95, jaz: 2.1, zaboj: 9, blizu: -0.008 },
  zbiralec: { ime: 'zbiralec', skoda: 1, jaz: 1.4, zaboj: 22, blizu: 0 },
};
/** Bot iz kratkega zapisa { t: težavnost, z: značaj }; neznano postane Kovinar oziroma napadalen. */
export const botOf = b => ({ t: TEZAVNOST[b?.t] || TEZAVNOST.kovinar, z: ZNACAJI[b?.z] || ZNACAJI.napadalen });
