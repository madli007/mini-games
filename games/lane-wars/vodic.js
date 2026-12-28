// LANE WARS — vodic.js: vodena prva partija: zaporedje korakov (čista logika), začetni pogoji in kartica z besedilom. Nasprotnik so valovi; ko korak čaka na igralca, čas stoji.
import { ERAS, UNITS, BEATS, BEATEN_BY, sec, G } from './balance.js';
import { check, specialWait } from './commands.js';
import { unitOf, unitsOf, towerOf, specialOf, ruleOf } from './mods.js';

const rule = (stat, change) => ({ target: 'pravila', stat, ...change });
const val = (at, u, n = 1) => ({ t: sec(at), side: 1, u, n });
/** Pogoji vodiča za createState: več začetnega zlata in izkušenj, trdni bazi, hitrejši posebni napad, šibki valovi namesto AI. Ni v MISSIONS, zato ne prinese zvezdic in Znanja. */
export const vodicOpts = (seed = 1) => ({
  seed, maxEra: [1, 1], ban: [[], ['stolpi', 'nalozbe', 'napad']],
  mods: [[rule('startGold', { add: 200 }), rule('income', { add: 6 }), rule('xpTime', { add: 30 }), rule('baseHp', { mul: 300 }), rule('specialCd', { mul: 50 })], [rule('baseHp', { mul: 300 })]],
  waves: [val(1, 'kijas'), val(9, 'kijas', 2), val(15, 'pracar'), val(21, 'kijas', 2), val(27, 'zelvar'), val(33, 'kijas', 3), val(39, 'pracar', 2), val(45, 'kijas', 3), val(53, 'zelvar'), val(61, 'kijas', 2), val(75, 'pracar', 2), val(90, 'kijas', 2), val(110, 'kijas', 2)],
});

const ZNAK = { pehota: '●', strelec: '▲', oklep: '■' }, KOGA = { pehota: 'pehoto', strelec: 'strelca', oklep: 'oklep' };
const daljava = (st, u) => st.lanes[u.lane].len - u.x;                // koliko poti ima nasprotnik do moje baze
const prvi = (st) => st.sides[1].units.reduce((b, u) => (!b || u.x > b.x ? u : b), null);
const odgovor = (st) => BEATEN_BY[UNITS[prvi(st)?.u || 'kijas'].cls];
const mesto = (st, cls) => unitsOf(st.sides[0]).findIndex((u) => UNITS[u].cls === cls && !UNITS[u].elite);
const lahko = (st, c) => !check(st, { side: 0, ...c });
const enota = (st, cls) => unitsOf(st.sides[0])[mesto(st, cls)];

/* Korak: kdaj (st, koliko korakov po prejšnjem) se začne in ustavi čas · besedilo in gumb (mark) · velja(ukaz, st): dejanje, ki ga konča · medtem: besedilo, dokler se korak še ne začne. */
export const KORAKI = [
  { id: 'enota', kdaj: () => true, besedilo: () => 'Pošlji prvo enoto. Plačaš jo z zlatom, naprej hodi in se bije sama.', mark: () => ['u', 0], velja: (c) => c.t === 'train' },
  { id: 'protiukrep', medtem: () => 'Enota je na poti. Tvoja baza je levo, nasprotnikova desno.', kdaj: (st, od) => od > sec(3.5) && !!prvi(st) && lahko(st, { t: 'train', u: enota(st, odgovor(st)) }),
    besedilo: (st) => { const k = odgovor(st), c = BEATS[k]; return `Prihaja ${UNITS[prvi(st)?.u || 'kijas'].name.toLowerCase()} ${ZNAK[c]}. ${k[0].toUpperCase() + k.slice(1)} ${ZNAK[k]} premaga ${KOGA[c]}: pošlji enoto s tem znakom.`; },
    mark: (st) => ['u', mesto(st, odgovor(st))], velja: (c, st) => c.t === 'train' && UNITS[c.u].cls === odgovor(st) },
  { id: 'stolp', medtem: () => 'Glej, kako se bijejo. Pravi razred naredi pol več škode.', kdaj: (st, od) => od > sec(5) && lahko(st, { t: 'tower', slot: 0, k: ERAS[0].towers[0] }),
    besedilo: (st) => `Stolp strelja sam in ga ni mogoče podreti. Dotakni se praznega mesta in postavi ${towerOf(st.sides[0], ERAS[0].towers[0]).name}.`, mark: () => ['t0'], velja: (c) => c.t === 'tower' },
  { id: 'doba', medtem: () => 'Uboji in čas prinašajo izkušnje za novo dobo. Medtem pošiljaj enote.', kdaj: (st) => lahko(st, { t: 'evolve' }),
    besedilo: () => 'Izkušenj je dovolj. Nova doba prinese močnejše enote, nova stolpa in trdnejšo bazo.', mark: () => ['evolve'], velja: (c) => c.t === 'evolve' },
  { id: 'napad', medtem: () => 'Posebni napad se polni sam. Nove enote so že na voljo, stare se borijo naprej.', kdaj: (st, od) => specialWait(st, 0) <= 0 && !!prvi(st) && od > sec(4) && (daljava(st, prvi(st)) < 5000 || od > sec(12)),
    besedilo: (st) => `Posebni napad je brezplačen in pripravljen: ${specialOf(st.sides[0], ERAS[st.sides[0].era].special).name}. Sproži ga.`, mark: () => ['special'], velja: (c) => c.t === 'special' },
  { id: 'kovacnica', medtem: () => 'Napad se spet polni. Zdaj zberi še nekaj zlata.', kdaj: (st, od) => od > sec(3) && lahko(st, { t: 'smith', cls: 'pehota' }),
    besedilo: (st) => `Kovačnica okrepi cel razred za ${ruleOf(st.sides[0], 'smithGain')}\u00a0%, tudi v poznejših dobah. Izberi razred.`, mark: () => ['forge'], velja: (c) => c.t === 'smith' },
  { id: 'baza', medtem: () => 'Okrepljen razred velja takoj. Zberi zlato za napad.', kdaj: (st, od) => od > sec(1) && lahko(st, { t: 'train', u: enota(st, 'pehota') }),
    besedilo: () => 'Zdaj podri nasprotnikovo bazo. Pošiljaj enote drugo za drugo, dokler ne pade.', mark: (st) => ['u', mesto(st, 'pehota')], velja: (c) => c.t === 'train' },
];
const PRIDE = { tower: 2, buySlot: 2, evolve: 3, special: 4, smith: 5, mine: 5 };      // dejanje → korak, ki ga predstavi; prej še ni na voljo, da korak ne ostane brez dela
const HRANI = { protiukrep: 110, stolp: 80, kovacnica: 100, baza: 65 };                // zlato, ki ga do začetka koraka ni mogoče porabiti, da se ta res začne
const cena = (c, st) => { const s = st.sides[0]; return c.t === 'train' ? unitOf(s, c.u).cost : c.t === 'tower' ? towerOf(s, c.k).cost : c.t === 'smith' ? ruleOf(s, 'smithCost')[s.smith[c.cls]] : c.t === 'mine' ? ruleOf(s, 'mineCost')[s.mine] : c.t === 'buySlot' ? ruleOf(s, 'slotCost')[s.slots] : 0; };
const POCITEK = sec(10);                              // v zadnjem koraku čas spet obstane, če toliko časa ni ukaza in je moja steza prazna

/** Stanje vodiča: n = korak, caka = čas stoji do dejanja, od = kdaj se je končal prejšnji korak, ukaz = kdaj je bil zadnji ukaz. */
export const novVodic = () => ({ n: 0, caka: false, od: 0, ukaz: 0 });
/** Po vsakem koraku simulacije; vrne, ali naj čas stoji. */
export function preveri(v, st) {
  if (v.caka || st.over) return v.caka && !st.over;
  const s = st.sides[0];
  if (v.n < KORAKI.length) v.caka = KORAKI[v.n].kdaj(st, st.t - v.od);
  else v.caka = st.t - v.ukaz > POCITEK && !s.units.length && !s.queue.length && lahko(st, { t: 'train', u: enota(st, 'pehota') });
  return v.caka;
}
const korak = (v) => KORAKI[Math.min(v.n, KORAKI.length - 1)];
/** Preveri ukaz igralca: '' = izvedi (in po potrebi nadaljuj), sicer razlog. Med čakanjem velja samo dejanje koraka. */
export function sprejmi(v, c, st) {
  if (c.t === 'sell') return 'V vodiču stolp ostane';
  if (!v.caka) {
    if (v.n <= PRIDE[c.t]) return 'To pride na vrsto malo pozneje';
    const why = check(st, c); if (why) return why;
    const h = HRANI[KORAKI[v.n]?.id]; if (h && st.sides[0].gold - cena(c, st) * G < h * G && cena(c, st)) return 'Prihrani zlato za naslednji korak';
    v.ukaz = st.t; return '';
  }
  if (!korak(v).velja(c, st)) return 'Najprej osvetljeni gumb';
  const why = check(st, c); if (why) return why;
  if (v.n < KORAKI.length) v.n++;
  v.caka = false; v.od = v.ukaz = st.t; return '';
}
/** Kaj piše na kartici: { n, besedilo, mark }. */
export function napis(v, st) {
  const k = korak(v), konec = v.n >= KORAKI.length;
  return { n: Math.min(v.n + 1, KORAKI.length), besedilo: v.caka ? (konec ? 'Čas stoji. Pošlji novo enoto, da nasprotnikova baza pade.' : k.besedilo(st)) : konec ? k.besedilo(st) : k.medtem?.(st) || '', mark: v.caka ? k.mark(st) : null };
}

/** Kartica med igro. mark = osvetli gumb (ui-bar.js), preskoci() = igralec je pritisnil »Preskoči«. */
export function createKartica({ el, mark, preskoci }) {
  const [st_, p] = el.children; let zadnja = '';
  el.querySelector('button').onclick = preskoci;
  return {
    pokazi(v, st) { const x = napis(v, st), k = v.n + '|' + v.caka + '|' + x.besedilo; if (k === zadnja) return; zadnja = k; st_.textContent = `${x.n}/${KORAKI.length}`; p.textContent = x.besedilo; el.classList.toggle('caka', v.caka); el.classList.add('on'); mark(x.mark); },
    skrij() { zadnja = ''; el.classList.remove('on'); mark(null); },
  };
}
