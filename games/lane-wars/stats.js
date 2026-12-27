// LANE WARS — stats.js: števci partije iz dogodkov simulacije (čista logika): moč vojske, najkoristnejša enota, vzroki izgub, nasvet ob porazu.
import { UNITS, ERAS, BEATEN_BY, TPS } from './balance.js';
import { unitOf, ruleOf } from './mods.js';
import { pressure } from './sim.js';

export const clock = (t) => `${Math.floor(t / TPS / 60)}:${String(Math.floor(t / TPS) % 60).padStart(2, '0')}`;

/** Moč vojske na stezi: cena živih enot, utežena s preostalimi HP. */
export const power = (s) => s.units.reduce((n, u) => { const d = unitOf(s, u.u); return n + d.cost * Math.max(0, u.hp) / d.hp; }, 0);

const WHO = { pehota: 'pehota', strelec: 'strelci', oklep: 'oklep' }, SEND = { pehota: 'pehoto', strelec: 'strelce', oklep: 'oklep' };
const byClass = (o) => { const n = { pehota: 0, strelec: 0, oklep: 0 }; let all = 0; for (const [k, x] of Object.entries(o)) { all += x; if (UNITS[k]) n[UNITS[k].cls] += x; } const [cls, top] = Object.entries(n).sort((a, b) => b[1] - a[1])[0]; return { n, all, cls, top }; };

/** En nasvet po porazu iz števcev partije: najprej protiukrep proti razredu, ki je podrl največ enot, nato enolična vojska, stolp, naložbe. */
export function advice(tally, side) {
  const lost = byClass(tally.causes), sent = byClass(tally.sent), k = BEATEN_BY[lost.cls];
  const of = (cls) => ERAS[side.era].units.filter((u) => UNITS[u].cls === cls).map((u) => UNITS[u].name.toLowerCase()).join(' ali ');
  if (sent.all < 5) return 'Poslal si malo enot. Zlato porabljaj sproti, prazna steza vodi naravnost do tvoje baze.';
  if (lost.top >= 5 && lost.top * 5 >= lost.all * 2 && sent.n[k] * 5 < sent.all * 2) return `Največ tvojih enot (${lost.top} od ${lost.all}) so podrli ${WHO[lost.cls]}. Proti njim pošlji ${SEND[k]}: ${of(k)}.`.replace('so podrli pehota', 'je podrla pehota').replace('so podrli oklep. Proti njim', 'je podrl oklep. Proti njemu').replace('pehota. Proti njim', 'pehota. Proti njej');
  if (sent.top * 10 >= sent.all * 7) return `Pošiljal si skoraj samo ${SEND[sent.cls]}, zato je nasprotnik zlahka našel odgovor. Dodaj še ${SEND[BEATEN_BY[BEATEN_BY[sent.cls]]]}: ${of(BEATEN_BY[BEATEN_BY[sent.cls]])}.`;
  if (!tally.built) return 'Bil si brez stolpa. Prvo mesto na bazi je že odprto, stolp pa strelja sam do konca partije.';
  if (!side.mine && !Object.values(side.smith).some(Boolean)) return 'Nisi vlagal. Ena stopnja kovačnice za razred, ki ga pošiljaš največ, velja tudi v vseh poznejših dobah.';
  return 'Bilo je tesno. Pošlji oklep naprej in strelce za njim, posebni napad pa prihrani za takrat, ko je na stezi več nasprotnikov.';
}

/** Števec za eno stran: sent = poslane enote, causes = zaradi česa so moje padle, worth[u] = cena uničenih enot + škoda bazi. */
export function createTally(side = 0) {
  const sent = {}, causes = {}, worth = {}, types = new Map();
  const plus = (o, k, n) => { o[k] = (o[k] || 0) + n; };
  let built = 0;
  const held = [0, 0];
  return {
    sent, causes, worth,
    /** Koliko stolpov je stran postavila. */
    get built() { return built; },
    /** Koliko korakov je bila zastava v lasti vsake strani. */
    held,
    add(evs, st) {
      if (st.flag?.owner >= 0) held[st.flag.owner]++;
      for (const e of evs) {
        if (e.e === 'spawn' && e.side === side) { plus(sent, e.u, 1); types.set(e.id, e.u); }
        else if (e.e === 'tower' && e.side === side) built++;
        else if (e.e === 'death' && e.side === side) plus(causes, e.by, 1);
        else if (e.e === 'death' && UNITS[e.by]) plus(worth, e.by, unitOf(st.sides[e.side], e.u).cost);
        else if (e.e === 'attack' && e.side === side && !e.to && types.has(e.id)) {
          const u = types.get(e.id); plus(worth, u, Math.floor(unitOf(st.sides[side], u).dmg * (e.charge ? 2 : 1) * (100 + pressure(st.t) * ruleOf(st.sides[side], 'pressureBase')) / 100));
        }
      }
    },
    /** Najkoristnejša enota { u, worth } ali null. */
    best() { const [u, n] = Object.entries(worth).sort((a, b) => b[1] - a[1])[0] || []; return u ? { u, worth: n } : null; },
  };
}
