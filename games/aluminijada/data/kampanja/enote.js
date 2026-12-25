/* ALUMINIJADA — enote.js: vrste enot v kampanji (zdravje, mirovanje, odriv, tekočina, orožja). Telo za trke je pri vseh enako kot pri kovinarju.
   miruje = ekipa ni nikoli na potezi · odriv = delež odriva (0 = stoji kot pribit) · tekocina = koliko zdravja vzame padec v vodo ali talino namesto izločitve (enota se po obračunu vrne na začetno mesto)
   orozja = seznam dovoljenih orožij iz zaloge ekipe · folija = začne zavit v folijo · z = svoj značaj bota (data/boti.js) · hoja = največ korakov hoje bota na potezo (počasni) · sef = šef (večji lik, napis ob prihodu) · rja = rjavec (ob izločitvi se sesede v kupček rje). */
export const ENOTE = {
  kovinar: { ime: 'kovinar', hp: 100 },
  tarca: { ime: 'tarča', hp: 1, miruje: 1 },
  ujet: { ime: 'ujeti sodelavec', hp: 60, miruje: 1 },
  stroj: { ime: 'stroj', hp: 150, miruje: 1, odriv: 0 },
  robot: { ime: 'robot', hp: 60 },
  sef: { ime: 'šef', hp: 200, odriv: 0.3, tekocina: 80, sef: 1 },
  /* rjavci (iz Alu obrambe) */
  mali: { ime: 'Mali rjavec', hp: 30, orozja: ['kladivo'], rja: 1 },
  rjavec: { ime: 'Rjavec', hp: 60, orozja: ['sodcek', 'kladivo'], rja: 1 },
  celada: { ime: 'Rjavec s čelado', hp: 60, orozja: ['rondela', 'zebljalnik'], folija: 1, rja: 1 },
  kislina: { ime: 'Kislinski brizgalec', hp: 50, orozja: ['ostruzki', 'virus'], z: 'previden', rja: 1 },
  plavalec: { ime: 'Plavalec', hp: 50, orozja: ['sodcek', 'hrosc'], tekocina: 0, rja: 1 },
  gnezdo: { ime: 'gnezdo rje', hp: 1, miruje: 1, odriv: 0, rja: 1 },
  /* kar varuješ */
  streznik: { ime: 'strežnik', hp: 150, miruje: 1, odriv: 0 },
  pokal: { ime: 'pokal', hp: 150, miruje: 1, odriv: 0 },
  /* šefi */
  delovodja: { ime: 'Delovodja korozije', hp: 180, odriv: 0.3, tekocina: 80, sef: 1, rja: 1 },
  velikan: { ime: 'Oksidni velikan', hp: 240, odriv: 0.15, tekocina: 80, hoja: 130, sef: 1, rja: 1 },
  kolos: { ime: 'Rjasti kolos', hp: 260, odriv: 0, tekocina: 80, sef: 1, rja: 1 },
  oksid: { ime: 'Mojster Oksid', hp: 100, odriv: 0.8, tekocina: 40, sef: 1 },
};
/** Delež odriva za enoto; navadna enota brez vrste ima 1. */
export const delezOdriva = u => (u.vr ? ENOTE[u.vr]?.odriv ?? 1 : 1);
