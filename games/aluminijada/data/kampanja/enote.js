/* ALUMINIJADA — enote.js: vrste enot v kampanji (zdravje, mirovanje, odriv, tekočina). Telo za trke je pri vseh enako kot pri kovinarju.
   miruje = ekipa ni nikoli na potezi · odriv = delež odriva (0 = stoji kot pribit) · tekocina = koliko zdravja vzame padec v vodo ali talino namesto izločitve (enota se vrne na začetno mesto). */
export const ENOTE = {
  kovinar: { ime: 'kovinar', hp: 100 },
  tarca: { ime: 'tarča', hp: 1, miruje: 1 },
  ujet: { ime: 'ujeti sodelavec', hp: 60, miruje: 1 },
  stroj: { ime: 'stroj', hp: 150, miruje: 1, odriv: 0 },
  robot: { ime: 'robot', hp: 60 },
  sef: { ime: 'šef', hp: 200, odriv: 0.3, tekocina: 80 },
};
/** Delež odriva za enoto; navadna enota brez vrste ima 1. */
export const delezOdriva = u => (u.vr ? ENOTE[u.vr]?.odriv ?? 1 : 1);
