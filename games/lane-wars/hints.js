// LANE WARS — hints.js: največ pet kratkih namigov ob pravem trenutku prve partije (enota, protiukrep, stolp, nova doba, posebni napad). Kdor opravi vodič (vodic.js), jih ne dobi.
import { ERAS, UNITS, BEATEN_BY, G } from './balance.js';
import { specialWait } from './commands.js';
import { towerOf, unitsOf, banned, hasNext } from './mods.js';

const NAME = { pehota: ['pehoto', '●', 'jo'], strelec: ['strelce', '▲', 'jih'], oklep: ['oklep', '■', 'ga'] };
const away = (st, u) => st.lanes[u.lane].len - u.x;      // koliko poti ima enota še do moje baze
const threat = (st) => st.sides[1].units.reduce((b, u) => (!b || away(st, u) < away(st, b) ? u : b), null);

/** Vsak namig: kdaj se pokaže, besedilo, kateri gumb osvetli in kdaj je opravljen. Čista logika nad stanjem. */
export const HINTS = [
  { id: 'enota', when: (st) => st.t > 10, text: () => 'Pošlji prvo enoto. Naprej hodi in se bije sama, plačaš jo z zlatom.', mark: () => ['u', 0], done: (st, b) => b.sent > 0 },
  { id: 'protiukrep', when: (st) => st.sides[1].units.length > 0 && st.t > 100, text: (st) => { const c = UNITS[threat(st)?.u || 'kijas'].cls, k = BEATEN_BY[c]; return `Nasprotnik pošilja ${NAME[c][0]} ${NAME[c][1]}. Premaga ${NAME[c][2]} ${{ pehota: 'pehota', strelec: 'strelec', oklep: 'oklep' }[k]} ${NAME[k][1]} (škoda ×1,5).`; }, mark: (st) => ['u', unitsOf(st.sides[0]).findIndex((u) => UNITS[u].cls === BEATEN_BY[UNITS[threat(st)?.u || 'kijas'].cls])], done: (st, b, at) => b.sent > at.sent },
  { id: 'stolp', when: (st) => !banned(st.sides[0], 'stolpi') && !st.sides[0].towers[0] && st.sides[0].gold >= towerOf(st.sides[0], ERAS[st.sides[0].era].towers[0]).cost * G && (st.t > 700 || (threat(st) && away(st, threat(st)) < 5000)), text: () => 'Stolp na bazi strelja sam in ga ni mogoče podreti. Prvo mesto je že odprto.', mark: () => ['t0'], done: (st) => !!st.sides[0].towers[0] },
  { id: 'doba', when: (st) => { const n = ERAS[st.sides[0].era].next; return hasNext(st.sides[0]) && st.sides[0].xp >= n * G; }, text: () => 'Dovolj izkušenj za novo dobo: močnejše enote, nova stolpa in trdnejša baza.', mark: () => ['evolve'], done: (st, b, at) => st.sides[0].era > at.era },
  { id: 'napad', when: (st) => !banned(st.sides[0], 'napad') && specialWait(st, 0) <= 0 && st.sides[1].units.length >= 2, text: () => 'Posebni napad je brezplačen in pripravljen. Sproži ga, ko je na stezi več nasprotnikov.', mark: () => ['special'], done: (st, b, at) => st.sides[0].stats.specials > at.specials },
];

/** el = kartica; mark(id | null) osvetli gumb; finished() se pokliče, ko namigov ni več. */
export function createHints({ el, mark, finished }) {
  let on = false, cur = null, at = null, t0 = 0, wait = 0, left = [];
  const text = el.querySelector('p');
  const snap = (st) => ({ sent: sentOf(st), era: st.sides[0].era, specials: st.sides[0].stats.specials });
  const sentOf = (st) => st.sides[0].nid - 1 + st.sides[0].queue.length;
  function close(st) { cur = null; wait = st ? st.t + 60 : 0; el.classList.remove('on'); mark(null); if (!left.length && on) { on = false; finished(); } }
  el.querySelector('[data-ok]').onclick = () => close({ t: t0 });
  el.querySelector('[data-skip]').onclick = () => { left = []; close(); };
  return {
    start(yes) { on = yes; left = yes ? [...HINTS] : []; cur = null; wait = 0; el.classList.remove('on'); mark(null); },
    stop() { el.classList.remove('on'); mark(null); cur = null; on = false; },
    update(st) {
      if (!on) return;
      if (cur) { const long = st.t - at.t > 20 * 16; if (cur.done(st, { sent: sentOf(st) }, at) || long) close(st); t0 = st.t; return; }
      if (st.t < wait) return;
      const n = left.find((h) => h.when(st)); if (!n) return;
      left = left.filter((h) => h !== n); if (n.done(st, { sent: sentOf(st) }, { sent: 0, era: st.sides[0].era, specials: st.sides[0].stats.specials }) && n.id === 'enota') return;
      cur = n; at = { ...snap(st), t: st.t }; t0 = st.t; text.textContent = n.text(st); el.classList.add('on'); mark(n.mark(st));
    },
  };
}
