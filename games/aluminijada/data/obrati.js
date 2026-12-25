/* ALUMINIJADA — obrati.js: ekipe (kratko in polno ime, barva, znak na čeladi, vzdevki kovinarjev). Vsa imena podjetij so samo tu; dodane so oznake strani za ekipno igro. */
export const OBRATI = [
  { id: 'llt', ime: 'LLT', polno: 'Impol LLT', opis: 'livarna', barva: '#ff7a2f', znak: '▲', imena: ['Žlica', 'Lonček', 'Iskrica', 'Kokila'] },
  { id: 'pcp', ime: 'PCP', polno: 'Impol PCP', opis: 'stiskalnice', barva: '#4aa8ff', znak: '■', imena: ['Profil', 'Matrica', 'Cevko', 'Bat'] },
  { id: 'ft', ime: 'FT', polno: 'Impol FT', opis: 'folije in trakovi', barva: '#c9d6e8', znak: '≡', imena: ['Folka', 'Trakec', 'Kolobar', 'Valjček'] },
  { id: 'stampal', ime: 'Stampal SB', polno: 'Stampal SB', opis: 'kovačija', barva: '#ffd23f', znak: '✚', imena: ['Kovač', 'Nakovalo', 'Klešče', 'Utopka'] },
  { id: 'rondal', ime: 'Rondal', polno: 'Rondal', opis: 'rondele', barva: '#b98cff', znak: '●', imena: ['Krogec', 'Ploščica', 'Žeton', 'Obroč'] },
  { id: 'final', ime: 'FinAl', polno: 'Impol FinAl', opis: 'finalizacija', barva: '#35d0b5', znak: '◆', imena: ['Strugar', 'Navoj', 'Rezkar', 'Gladilka'] },
  { id: 'servis', ime: 'Servis', polno: 'Impol Servis', opis: 'servis', barva: '#ff6f91', znak: '✱', imena: ['Matica', 'Izvijač', 'Rokavica', 'Vijak'] },
  { id: 'seval', ime: 'Seval', polno: 'Impol Seval', opis: 'valjarna, Sevojno', barva: '#e0523f', znak: '★', imena: ['Bluming', 'Kolut', 'Slab', 'Pločko'] },
  { id: 'tlm', ime: 'TLM', polno: 'Impol-TLM', opis: 'Šibenik', barva: '#2fc6f0', znak: '▼', imena: ['Bura', 'Galeb', 'Sidro', 'Maestral'] },
  { id: 'alcad', ime: 'Alcad', polno: 'Alcad', opis: 'informatika', barva: '#6fe05a', znak: '#', imena: ['Bajt', 'Piškotek', 'Kurzor', 'Usmernik'] },
];
/** Strani v ekipni igri: črka in barva obroča pod kovinarjem. */
export const STRANI = [['A', '#46b4ff'], ['B', '#ff5d52'], ['C', '#ffd23f'], ['D', '#6fe05a'], ['E', '#d58bff']].map(([znak, barva]) => ({ znak, barva }));
/** Posebne ekipe kampanje: pozna jih samo iskalnik OBRAT, v izbirnik in v sobo ne pridejo. */
export const POSEBNE = [
  { id: 'joze', ime: 'Mojster Jože', polno: 'Mojster Jože', opis: 'vodja usposabljanja', barva: '#6d9cf5', znak: 'J', imena: ['Jože'] },
  { id: 'tarce', ime: 'Tarče', polno: 'Tarče', opis: 'strelišče', barva: '#e0567a', znak: '◎', imena: ['Tarča'] },
  { id: 'stroji', ime: 'Stroji', polno: 'Stroji', opis: 'oprema', barva: '#9fb3c8', znak: '⚙', imena: ['Peč'] },
  { id: 'roboti', ime: 'Roboti', polno: 'Podivjani roboti', opis: 'rja v krmilniku', barva: '#a9b832', znak: '✖', imena: ['R-01', 'R-02', 'R-03', 'R-04', 'R-05'] },
  { id: 'rja', ime: 'Rjavci', polno: 'Rjavci', opis: 'rja z nogami', barva: '#d0702f', znak: '✹', imena: ['Žebelj', 'Tečaj', 'Zakovica', 'Vzmetka', 'Ključ', 'Pločevinka', 'Zapah'] },
  { id: 'oksid', ime: 'Mojster Oksid', polno: 'Mojster Oksid', opis: 'nepovabljen', barva: '#7fae5e', znak: '⚗', imena: ['Oksid'] },
  { id: 'zveza', ime: 'Prijatelji', polno: 'Združeni obrati', opis: 'vsi skupaj', barva: '#f2c94c', znak: '✦', imena: ['Prijatelj'] },
];
export const OBRAT = Object.fromEntries([...OBRATI, ...POSEBNE].map(o => [o.id, o]));
/** Ali je oznaka obrat, ki ga igralec lahko izbere? */
export const jeObrat = id => typeof id === 'string' && OBRATI.some(o => o.id === id);
