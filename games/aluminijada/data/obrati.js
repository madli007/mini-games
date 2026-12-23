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
export const OBRAT = Object.fromEntries(OBRATI.map(o => [o.id, o]));
