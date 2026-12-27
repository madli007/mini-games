// LANE WARS — missions.js: bitke kampanje »Skozi dobe« kot podatki, preverjanje podatkov (validateMission) in pretvorba v opts za createState.
import { RULES, UNITS, TOWERS, ERAS, BEATS, sec } from './balance.js';
import { PERSONAS, LEVELS } from './ai.js';
import { MAPS, mapOpts, laneName } from './maps.js';
import { FACTIONS } from './factions.js';
import { unitsOf, resolveMods } from './mods.js';

const rule = (stat, change) => ({ target: 'pravila', stat, ...change });
const VSE = ['stolpi', 'elita', 'nalozbe', 'napad'];

/* Poglavje = doba. V igri so vidna samo poglavja, ki imajo svoje bitke v MISSIONS.
   Bitka: id »poglavje-bitka« (peta je šef) · map · era [moja, njegova] · evolve: true dovoli en prehod naprej · foe { persona, level, faction, ai: opts za createAi } ali foe.persona null (samo valovi)
   gold [dodatek k začetnemu zlatu] · mods [[moje], [njegove]] · ban [[…], […]] ('stolpi', 'elita', 'nalozbe', 'napad' ali razred) · units, towers [[moje], [njegove]]
   waves [{ at: sekunda, u, n, lane }] nasprotnikovi valovi · sef { at, u, name, hp %, dmg %, cost, traits } · karavana { at, u, name, hp %, speed, lane }
   goal { t: 'baza' | 'prezivi' | 'pod-casom' | 'ubij' | 'karavana', s: sekund } · stars: dva dodatna pogoja (vrste v ZVEZDICE, campaign.js) · text pred bitko, after po zmagi. Časi so v sekundah.
   Osnovnih številk (balance.js) tu ne spreminjaj; bitko uglasi s temi podatki in ponovi `node tools/lane-wars-tune.mjs --samo kampanja`. */
export const CHAPTERS = [
  { name: 'Kamena doba', sub: 'Stepnjaki prihajajo po sledeh črede.' },
  { name: 'Srednji vek', sub: '' }, { name: 'Doba smodnika', sub: '' }, { name: 'Moderna doba', sub: '' }, { name: 'Vesoljska doba', sub: '' },
];

export const MISSIONS = [
  { id: '1-1', name: 'Prva sled', map: 'ena', era: [0, 0], foe: { persona: 'napadalec', level: 'lahko', faction: 'stepnjaki' }, ban: [VSE, VSE],
    mods: [[], [rule('baseHp', { add: 900 }), rule('killGold', { add: 2 })]], goal: { t: 'baza' }, stars: [{ t: 'baza', n: 70 }, { t: 'cas', s: 180 }],
    text: ['Izvidniki Stepnjakov so našli tvojo dolino.', 'Samo tri enote, brez stolpov: pehota premaga oklep, oklep strelca, strelec pa pehoto.'], after: 'Sled vodi proti severu. Tam jih je več.' },
  { id: '1-2', name: 'Želvji zid', map: 'ena', era: [0, 0], foe: { persona: 'zbiralec', level: 'lahko', faction: 'stepnjaki', ai: { only: ['oklep', 'oklep', 'strelec'] } }, ban: [VSE, VSE], mods: [[], [rule('income', { add: -1 }), rule('killGold', { add: 8 })]],
    goal: { t: 'baza' }, stars: [{ t: 'izgube', n: 25 }, { t: 'cas', s: 240 }],
    text: ['Nasprotnik se skriva za želvjimi oklepi, za njimi stoji nekaj pračarjev.', 'Poglej, kaj prihaja, in pošlji protiukrep.'], after: 'Zid je padel, ker si izbral pravo orožje.' },
  { id: '1-3', name: 'Volčja noč', map: 'ena', era: [0, 0], foe: { persona: 'zbiralec', level: 'lahko', faction: 'stepnjaki' }, ban: [['elita', 'nalozbe', 'napad'], VSE], gold: [0, -150], mods: [[], [rule('baseHp', { add: 1500 }), rule('income', { add: -6 })]], towers: [[], ['kamnomet']],
    waves: [{ at: 15, u: 'lovec', n: 2 }, { at: 40, u: 'lovec', n: 3 }, { at: 65, u: 'pracar', n: 3 }, { at: 90, u: 'lovec', n: 5 }, { at: 115, u: 'zelvar', n: 3 }, { at: 121, u: 'pracar', n: 2 }, { at: 142, u: 'lovec', n: 5 }, { at: 148, u: 'pracar', n: 2 }, { at: 174, u: 'zelvar', n: 2 }, { at: 182, u: 'lovec', n: 6 }, { at: 188, u: 'pracar', n: 3 }],
    goal: { t: 'prezivi', s: 210 }, stars: [{ t: 'baza', n: 40 }, { t: 'uboji', n: 32 }],
    text: ['Ponoči pridejo v valovih. Zdrži do zore.', 'Stolp na bazi strelja sam. Prvo mesto je odprto, drugo dokupiš.'], after: 'Zora. V snegu so samo še sledi.' },
  { id: '1-4', name: 'Pot soli', map: 'ena', era: [0, 0], foe: { persona: 'napadalec', level: 'lahko', faction: 'stepnjaki' }, ban: [['nalozbe', 'napad'], ['nalozbe', 'napad', 'elita']], gold: [150, 0], mods: [[], [rule('baseHp', { add: 1500 }), rule('income', { add: 1 })]],
    karavana: { at: 75, u: 'zelvar', name: 'Voz s soljo', hp: 300, speed: 4 },
    goal: { t: 'karavana' }, stars: [{ t: 'elita' }, { t: 'baza', n: 80 }],
    text: ['Ob 1:15 krene voz s soljo. Pripelji ga do nasprotnikove baze.', 'Voz se ne bori in ne ovira tvojih enot. Vedno naj bo nekdo pred njim, na primer mamutji jezdec.'], after: 'Sol je na varnem, vas bo preživela zimo.' },
  { id: '1-5', name: 'Beli mamut', map: 'ena', era: [0, 0], evolve: true, foe: { persona: 'napadalec', level: 'lahko', faction: 'stepnjaki' }, ban: [['nalozbe'], ['nalozbe', 'elita']], mods: [[], [rule('baseHp', { add: 1000 })]],
    sef: { at: 150, u: 'mamut', name: 'Beli mamut', hp: 720, dmg: 185, cost: 300 }, waves: [{ at: 70, u: 'lovec', n: 4 }, { at: 156, u: 'lovec', n: 4 }, { at: 164, u: 'pracar', n: 2 }, { at: 200, u: 'lovec', n: 4 }, { at: 240, u: 'zelvar', n: 3 }],
    goal: { t: 'ubij' }, stars: [{ t: 'baza', n: 40 }, { t: 'cas', s: 200 }],
    text: ['Poglavar Stepnjakov jaha belega mamuta. Pride ob 2:30.', 'Posebni napad je brezplačen, izkušnje pa ti odprejo srednji vek. Prihrani oboje za pravi trenutek.'], after: 'Beli mamut je padel. Stepnjaki se umikajo, začenja se nova doba.' },
];
export const missionOf = (id) => MISSIONS.find((m) => m.id === id) || null;
export const chapterOf = (m) => +m.id[0] - 1;
export const isBoss = (m) => m.id.endsWith('-5');

/** Pomoč »Lažje«: več začetnega zlata in trdnejša baza. */
export const EASY = [rule('startGold', { add: 250 }), rule('baseHp', { mul: 250 })];

/** opts za createState. faction = ljudstvo igralca ali null, easy = pomoč »Lažje«. */
export function missionOpts(m, { seed = 1, faction = null, easy = false } = {}) {
  const extra = [0, 1].map((i) => [...(m.gold?.[i] ? [rule('startGold', { add: m.gold[i] })] : []), ...(m.mods?.[i] || []), ...(easy && !i ? EASY : [])]);
  const pair = [faction, m.foe.faction || null], lane = (o) => ({ ...o, lane: o.lane || 0 });
  const own = ({ at, ...o }, side) => ({ ...lane(o), t: sec(at), side });
  return mapOpts(m.map, {
    seed, eras: m.era, maxEra: m.era.map((e) => e + (m.evolve ? 1 : 0)), mods: extra, ban: m.ban, units: m.units, towers: m.towers,
    ...(pair.some(Boolean) && { factions: pair }), ...(m.waves && { waves: m.waves.map((w) => own(w, 1)) }),
    ...(m.sef && { sef: own(m.sef, 1) }), ...(m.karavana && { karavana: own(m.karavana, 0) }),
    goals: [{ t: m.goal.t, ...(m.goal.s && { until: sec(m.goal.s) }) }],
  });
}

const GOALS = { baza: 0, prezivi: 1, 'pod-casom': 1, ubij: 0, karavana: 0 }, STARS = { baza: 'n', cas: 's', izgube: 'n', uboji: 'n', elita: '', 'brez-stolpa': '', 'brez-elite': '', 'brez-napada': '', 'brez-nalozb': '' };
const BANS = [...VSE, ...Object.keys(BEATS)];
/** Napake v podatkih bitke (prazen seznam = v redu). */
export function validateMission(m) {
  const bad = [], need = (c, s) => { if (!c) bad.push(`${m.id}: ${s}`); };
  need(/^[1-5]-[1-5]$/.test(m.id), 'id'); need(m.name && m.text?.length >= 2 && m.text.length <= 3 && m.after, 'besedilo'); need(MAPS[m.map], 'zemljevid');
  if (bad.length) return bad;
  const n = MAPS[m.map].lanes.length, onLane = (o) => Number.isInteger(o.lane || 0) && (o.lane || 0) >= 0 && (o.lane || 0) < n, max = m.era.map((e) => e + (m.evolve ? 1 : 0)), end = RULES.end / sec(1);
  need(m.era.length === 2 && m.era.every((e, i) => ERAS[e] && ERAS[max[i]]) && m.era[0] === chapterOf(m), 'doba');
  need(m.foe && (m.foe.persona === null || (PERSONAS[m.foe.persona] && LEVELS[m.foe.level])) && (!m.foe.faction || FACTIONS[m.foe.faction]), 'nasprotnik'); need(m.foe.persona || m.waves?.length, 'nasprotnik brez AI potrebuje valove');
  need(m.goal && m.goal.t in GOALS && (!GOALS[m.goal.t] || (m.goal.s > 0 && m.goal.s <= end)), 'cilj'); need((m.goal.t === 'ubij') === !!m.sef, 'šef samo pri cilju ubij'); need((m.goal.t === 'karavana') === !!m.karavana, 'karavana samo pri svojem cilju');
  need(m.stars?.length === 2 && m.stars[0].t !== m.stars[1].t && m.stars.every((s) => s.t in STARS && (!STARS[s.t] || s[STARS[s.t]] > 0)), 'zvezdici');
  const has = (t) => m.stars.some((s) => s.t === t); need(!(has('cas') && m.goal.t === 'prezivi'), 'čas pri preživetju nima pomena');
  for (const [i, b] of (m.ban || []).entries()) need(b.every((x) => BANS.includes(x)), 'prepoved ' + i);
  need(!(has('elita') && m.ban?.[0].includes('elita')), 'zvezdica za prepovedano elito'); need(!(has('brez-stolpa') && m.ban?.[0].includes('stolpi')) && !(has('brez-elite') && m.ban?.[0].includes('elita')) && !(has('brez-napada') && m.ban?.[0].includes('napad')) && !(has('brez-nalozb') && m.ban?.[0].includes('nalozbe')), 'zvezdica je zastonj');
  const known = (u, side) => UNITS[u] && (!UNITS[u].faction || (side ? UNITS[u].faction === m.foe.faction : false));
  for (const w of m.waves || []) need(known(w.u, 1) && w.at >= 0 && w.at < end && w.n >= 1 && w.n <= 12 && onLane(w), 'val ' + w.u + ' ' + w.at);
  if (m.foe.faction) for (const w of m.waves || []) if (UNITS[w.u]) need(unitsOf({ faction: m.foe.faction }, UNITS[w.u].era).includes(w.u), `val ${w.u}: ljudstvo ima na tem mestu svojo enoto`);
  for (const [o, side] of [[m.sef, 1], [m.karavana, 0]]) if (o) need(known(o.u, side) && o.at >= 0 && o.at < end && o.name && onLane(o), side ? 'šef' : 'karavana');
  for (const i of [0, 1]) { for (const a of m.units?.[i] || []) need(known(a.u, i) && onLane(a) && (a.x || 0) >= 0 && (a.x || 0) < MAPS[m.map].lanes[a.lane || 0], 'začetna enota ' + a.u); need((m.towers?.[i] || []).length <= RULES.slotCost.length && (m.towers?.[i] || []).every((k) => TOWERS[k]), 'začetni stolpi'); }
  try { for (const i of [0, 1]) resolveMods(m.mods?.[i] || [], i ? m.foe.faction || null : null); } catch (e) { need(false, e.message); }
  return bad;
}

const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
/** Cilj bitke v enem stavku. */
export const goalText = (m) => ({ baza: () => 'Podri nasprotnikovo bazo.', prezivi: () => `Baza naj stoji do ${mmss(m.goal.s)}.`, 'pod-casom': () => `Podri nasprotnikovo bazo pred ${mmss(m.goal.s)}.`, ubij: () => `Premagaj: ${m.sef.name} (pride ob ${mmss(m.sef.at)}).`, karavana: () => `Pripelji čez stezo: ${m.karavana.name.toLowerCase()} (krene ob ${mmss(m.karavana.at)}).` })[m.goal.t]();
const WHAT = { stolpi: 'stolpi', elita: 'elita', nalozbe: 'naložbe', napad: 'posebni napad', pehota: 'pehota', strelec: 'strelci', oklep: 'oklep' };
/** Kaj je igralcu v tej bitki zaprto. */
export const banText = (m) => (m.ban?.[0] || []).map((b) => WHAT[b]).join(', ');
export { mmss, laneName };
