/* VRAŽJA GOSTILNA — engine/items.js: podatki o predmetih gostilničarja in vragovih stavah (cene, opisi) ter ponudba kroga. Brez DOM. */
import { rng } from '../../../shared/util.js';

export const MAX_ITEMS = 2, OFFER = 3, SLOW = 3, STEAL = 5;
/** Predmeti pri pultu; uporabijo se na začetku poteze (največ eden), česen deluje sam. short = opis na gumbu. */
export const ITEMS = {
  kocka: { icon: '🎲', name: 'Nabita kocka', price: 6, short: 'sam izbereš met', text: 'Izbereš, koliko pokaže kocka.' },
  krpa: { icon: '🧽', name: 'Mokra krpa', price: 4, short: `gostu ${SLOW} korake manj`, text: `Izbrani igralec v naslednjem metu naredi ${SLOW} korake manj (vsaj 1).` },
  menjava: { icon: '🔄', name: 'Zamenjava vrčkov', price: 8, short: 'zamenjaš mesto z gostom', text: 'Z izbranim igralcem zamenjaš mesto na plošči.' },
  sod: { icon: '🛢️', name: 'Rezervni sod', price: 5, short: 'zapreš eno pot', text: 'Zapreš eno pot na razcepu do konca naslednjega kroga.' },
  zep: { icon: '🧤', name: 'Žeparska rokavica', price: 6, short: `gostu vzameš do ${STEAL}`, text: `Izbranemu igralcu vzameš do ${STEAL} cekinov.` },
  cesen: { icon: '🧄', name: 'Česen', price: 4, short: 'odbije en napad gosta', text: 'Sam prepreči naslednjo krajo, krpo ali zamenjavo drugega gosta proti tebi.' },
};
/** Trije predmeti, ki so v tem krogu na pultu; enaki za vse, iz semena. */
export const shopOf = s => { const on = rng(`${s.seed}:pult:${s.round}`).shuffle(Object.keys(ITEMS)).slice(0, OFFER); return Object.keys(ITEMS).filter(k => on.includes(k)); };

export const LOAN = { get: 8, pay: 12 }, SELF = { stake: 3, win: 10 }, GUESS = { stake: 3, win: 8 }, PAWN = 13, DOUBLE = 5;
/** Vragove stave; vrag ponudi tri, ki jih igralec lahko sprejme. */
export const BETS = {
  dvojno: { icon: '🪙', name: 'Dvojno ali nič', text: `50 %: +${DOUBLE} ali −${DOUBLE}` },
  nase: { icon: '😎', name: 'Stavi nase', text: `−${SELF.stake}; če dobiš mini igro, +${SELF.win}` },
  posojilo: { icon: '📜', name: 'Posojilo', text: `+${LOAN.get} zdaj, −${LOAN.pay} na koncu (ali ključ)` },
  napoved: { icon: '🔮', name: 'Napoved', text: `−${GUESS.stake}; če izbrani dobi mini igro, +${GUESS.win}` },
  zastava: { icon: '🗝', name: 'Zastavljalnica', text: `prodaš en ključ za ${PAWN} 🪙` },
  slepi: { icon: '🪑', name: 'Slepi stol', text: 'zamenjaš mesto z naključnim igralcem' },
};
