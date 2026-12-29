/* =====================================================================
   ARKANA — pravila odklepa zgodb (čiste funkcije, brez DOM; testi tests/arkana-zgodbe.js). Besedila: cards/zgodbe.js.
   Karta: odigrana 3-krat (vsak izvod v dvoboju šteje enkrat) ali dobljena v paketku. Karta kampanje: zmaga nad šefom, ki jo podari.
   Rod: zmaga z deckom, v katerem je vsaj 5 kart rodu. Zlatorog in Kurent sta odklenjena takoj.
   Zapis (cloud.js, slot »zgodbe«): { n: { id: kolikokrat odigrana, do NEED }, o: [odklenjeni id-ji] }.
   ===================================================================== */
import { CARD } from './index.js';
import { ZGODBE, ZGODBE_RODOV, ZGODBA } from './zgodbe.js';
import { NODES } from '../campaign/data.js';

export const NEED = 3;
export const ROD_MIN = 5;
export const PROSTE = ['zlatorog', 'kurentov-plesalec'];

/** Šef, ki podari karto kampanje: id karte → vozlišče. */
const SEF = Object.fromEntries(NODES.filter(n => n.kind === 'duel' && n.boss).flatMap(n => (n.reward?.cards || []).map(c => [c, n])));

/** Kako se zgodba odklene: { tip: 'prosto' | 'rod' | 'sef' | 'igraj', rod?, sef? (vozlišče) }. */
export function odklepOf(id) {
  const z = ZGODBA[id];
  if (!z) return null;
  if (PROSTE.includes(id)) return { tip: 'prosto' };
  if (z.rod) return { tip: 'rod', rod: z.rod };
  if (CARD[id].set === 'kampanja') return { tip: 'sef', sef: SEF[id] };
  return { tip: 'igraj' };
}

const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v);
export const prazno = () => ({ n: {}, o: [] });
/** Preverjen zapis (neznani id-ji in napačna števila odpadejo) ali undefined. */
export function checkZgodbe(v) {
  if (!isObj(v)) return undefined;
  const out = prazno();
  for (const [id, x] of Object.entries(isObj(v.n) ? v.n : {})) {
    const k = Number.isFinite(x) ? Math.max(0, Math.min(NEED, Math.floor(x))) : 0;
    if (k && odklepOf(id)?.tip === 'igraj') out.n[id] = k;
  }
  out.o = [...new Set(Array.isArray(v.o) ? v.o : [])].filter(id => typeof id === 'string' && Object.hasOwn(ZGODBA, id)).sort();
  return out;
}
/** Dve napravi: večji števec, unija odklenjenih. */
export function mergeZgodbe(a, b) {
  const n = { ...b.n };
  for (const [id, k] of Object.entries(a.n)) n[id] = Math.max(k, n[id] | 0);
  return { n, o: [...new Set([...a.o, ...b.o])].sort() };
}

export const odklenjena = (st, id) => PROSTE.includes(id) || st.o.includes(id) || (st.n[id] | 0) >= NEED;
export const odklenjene = st => ZGODBE.filter(z => odklenjena(st, z.id)).map(z => z.id);

/** Odkleni zgodbe id-jev (neznani in že odklenjeni se preskočijo) → { st, nove }. */
export function odkleni(st, ids) {
  const nove = [...new Set(ids)].filter(id => Object.hasOwn(ZGODBA, id) && !odklenjena(st, id));
  return { st: nove.length ? { ...st, o: [...st.o, ...nove].sort() } : st, nove };
}

/** Moje odigrane karte v dvoboju (id za vsak izvod enkrat): odkrit priklic, obrnjeno bitje ob razkritju, urok, zanka. */
export function odigrane(state, actions, me) {
  const uids = new Set();
  for (const a of actions || []) {
    if (a.p !== me) continue;
    if ((a.type === 'summon' && a.pos !== 'set') || ['flip', 'cast', 'activate', 'respond'].includes(a.type)) uids.add(a.uid);
  }
  return [...uids].map(u => state.cards[u]?.id).filter(Boolean);
}

/** Rodovi z vsaj ROD_MIN kartami v decku. */
export function rodoviDecka(deck) {
  const n = {};
  for (const id of deck || []) { const rod = CARD[id]?.rod; if (rod) n[rod] = (n[rod] | 0) + 1; }
  return Object.keys(n).filter(k => n[k] >= ROD_MIN);
}

/** Konec dvoboja: igrane = id-ji (odigrane()), won, deck = moj deck → { st, nove }. */
export function poDvoboju(st, { igrane, won, deck }) {
  const n = { ...st.n }, polne = [];
  for (const id of igrane) {
    if (odklepOf(id)?.tip !== 'igraj' || odklenjena({ n, o: st.o }, id)) continue;
    n[id] = (n[id] | 0) + 1;
    if (n[id] >= NEED) polne.push(id);
  }
  const rodovi = won ? rodoviDecka(deck) : [];
  // odklepi se računajo na starem števcu, sicer bi polna karta že veljala za odklenjeno in ne bi bila »nova«
  const r = odkleni(st, [...polne, ...ZGODBE_RODOV.filter(z => rodovi.includes(z.rod)).map(z => z.id)]);
  return { st: { n, o: r.st.o }, nove: r.nove };
}

/** Zgodbe za premagane šefe (po napredku kampanje: { vozlišče: { wins } }). */
export const zgodbeSefov = progress => Object.entries(SEF).filter(([, n]) => (progress?.[n.id]?.wins | 0) > 0).map(([c]) => c);

/** Kratek odlomek zgodbe, povezane s šefom (prva dva stavka karte, ki jo podari), ali ''. */
export function odlomekSefa(node) {
  const z = node?.boss && node.kind === 'duel' ? ZGODBA[node.reward?.cards?.[0]] : null;
  return z ? (z.besedilo.split('\n\n')[0].match(/[^.!?]+[.!?]+[«]?/g) || []).slice(0, 2).join('').trim() : '';
}
