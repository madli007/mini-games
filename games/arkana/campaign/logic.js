/* =====================================================================
   ARKANA — logika kampanje (čiste funkcije, brez DOM; testi v tests/arkana-kampanja.js).
   Napredek = { [vozlišče]: { wins, stars, day } } (vir resnice je strežnik: tabela arkana_campaign).
   Odklepanje in nagrade morajo biti enaki kot v SQL (private.arkana_camp_unlocked) — strežnik bere
   konfiguracijo campaignConfig() (tools/arkana-sql.mjs).
   ===================================================================== */
import { NODES, NODE, REGIONS, EXTRA, RESTRICT, MERCHANT_PRICE, isDuel } from './data.js';
import { CARD } from '../cards/index.js';
import { SET_CARDS } from '../cards/packs.js';
import { checkDeck } from '../engine/game.js';
import { checkRules } from '../engine/vocab.js';
import { missingFor } from '../cards/packs.js';

export const STAR = { win: 1, vit: 2, extra: 4 };
export const REPLAY_PER_DAY = 10;
export const REPLAY_GAP_SEC = 45;

export const popcount = m => ((m & 1) + ((m >> 1) & 1) + ((m >> 2) & 1));
const expand = cards => Object.entries(cards).flatMap(([id, n]) => Array(n).fill(id));

/** Deck nasprotnika (seznam id-jev). */
export const deckOf = node => expand(node.deck);

/** Pravila dvoboja vozlišča za createGame (rules.field, rules.vitBy). */
export function duelRules(node) {
  const r = node.rules || {};
  return { ...(r.field ? { field: r.field } : {}), ...(r.vitBy ? { vitBy: r.vitBy } : {}) };
}

/** Možnosti bota vozlišča za chooseAction (osebnost, napake, odgovor). */
export const botOpts = node => ({ persona: node.persona, ...(node.random != null ? { random: node.random } : {}), ...(node.reply != null ? { reply: node.reply } : {}) });

/** Zvezdice pokrajine (vsota bitov vseh dvobojev pokrajine). */
export function regionStars(progress, region) {
  let n = 0;
  for (const nd of NODES) if (nd.region === region && isDuel(nd)) n += popcount(progress?.[nd.id]?.stars | 0);
  return n;
}
export const regionMaxStars = region => NODES.filter(n => n.region === region && isDuel(n)).length * 3;
export const totalStars = progress => REGIONS.reduce((a, r) => a + regionStars(progress, r.id), 0);
export const won = (progress, id) => (progress?.[id]?.wins | 0) > 0;

/** Ali je vozlišče odklenjeno (vsa zahtevana vozlišča zmagana in dovolj zvezdic pokrajine). */
export function isUnlocked(node, progress) {
  const q = node.req || {};
  for (const id of q.nodes || []) if (!won(progress, id)) return false;
  if (q.stars && regionStars(progress, q.stars.region) < q.stars.n) return false;
  return true;
}

/** Stanje vozlišča za zemljevid: 'locked' | 'open' | 'done' (zmagano / odprto / kupljeno danes). */
export function nodeState(node, progress, today = null) {
  if (!isUnlocked(node, progress)) return 'locked';
  const p = progress?.[node.id];
  if (node.kind === 'chest') return p?.wins ? 'done' : 'open';
  if (node.kind === 'merchant') return p?.day && today && p.day === today ? 'done' : 'open';
  return p?.wins ? 'done' : 'open';
}

/** Ali je pokrajina dosegljiva (prvi nasprotnik odklenjen) in ali je šef premagan. */
export const regionOpen = (region, progress) => isUnlocked(NODES.find(n => n.region === region && n.kind === 'duel' && n.order === 1), progress);
export const regionDone = (region, progress) => won(progress, `${region}-sef`);

/** Besedila zvezdic vozlišča: [zmaga, vitalnost, dodatni pogoj]. */
export function starTexts(node) {
  const [k, arg] = node.stars.extra;
  return ['zmaga', `zmaga z vsaj ${node.stars.vit} vitalnosti`, EXTRA[k](arg)];
}

/** Kratek prstni odtis decka (FNV-1a nad urejenim seznamom kart) za povzetek dvoboja. */
export function deckHash(cards) {
  let h = 2166136261;
  for (const ch of [...cards].sort().join(',')) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return (h >>> 0).toString(16).padStart(8, '0');
}

/** Moje poteze v dvoboju (igralec 0). */
export const myTurns = s => (s.first === 0 ? Math.ceil(s.turn / 2) : Math.floor(s.turn / 2));

/**
 * Zvezdice dvoboja (bitna maska). r = { won, state, actions, deckKind: 'preset'|'own' }.
 * Igralec je vedno 0.
 */
export function starsFor(node, r) {
  if (!r.won) return 0;
  const s = r.state;
  let m = STAR.win;
  if (s.players[0].vit >= node.stars.vit) m |= STAR.vit;
  const [k, arg] = node.stars.extra;
  const mine = (r.actions || []).filter(a => a.p === 0);
  const typeOf = uid => CARD[s.cards[uid]?.id]?.type;
  const ok = {
    noSpells: () => !mine.some(a => a.type === 'cast' || a.type === 'activate' || (a.type === 'respond' && typeOf(a.uid) === 'urok')),
    noTraps: () => !mine.some(a => (a.type === 'setCard' || a.type === 'respond') && typeOf(a.uid) === 'zanka'),
    noTribute: () => !mine.some(a => a.type === 'summon' && a.tributes?.length),
    ownDeck: () => r.deckKind === 'own',
    turns: () => myTurns(s) <= arg,
    bigSummon: () => (s.players[0].st.maxLv | 0) >= arg,
  }[k];
  if (ok && ok()) m |= STAR.extra;
  return m;
}

/**
 * Ali sme deck v dvoboj tega vozlišča. kind: 'preset' | 'own' | 'sand' (peskovnik ni dovoljen).
 * owned: { karta: število } za »moje decke« (zbirka). Vrne seznam težav (prazen = v redu).
 */
export function deckProblems(node, cards, { kind = 'preset', owned = null } = {}) {
  const out = [];
  if (kind === 'sand') out.push('Peskovnik v kampanji ni dovoljen — uporabi prednastavljen deck ali deck iz zbirke.');
  const c = checkDeck(cards);
  if (!c.ok) out.push(...c.errors);
  if (kind === 'own') {
    if (!owned) out.push('Zbirka ni naložena.');
    else for (const m of missingFor(cards, owned)) out.push(`Manjka: ${CARD[m.id]?.name || m.id} (v decku ${m.need}, imaš ${m.have}).`);
  }
  const R = node.restrict;
  if (R) {
    if (R.maxLevel != null) {
      const bad = [...new Set(cards.filter(id => CARD[id]?.type === 'bitje' && CARD[id].level > R.maxLevel))];
      if (bad.length) out.push(`Omejitev »${RESTRICT.maxLevel(R.maxLevel)}«: ${bad.map(id => CARD[id].name).join(', ')}.`);
    }
    if (R.oneElement) {
      const els = [...new Set(cards.map(id => CARD[id]?.element).filter(Boolean))];
      if (els.length > 1) out.push(`Omejitev »${RESTRICT.oneElement()}«: deck ima ${els.length} elemente (${els.join(', ')}).`);
    }
    if (R.noUltra) {
      const bad = [...new Set(cards.filter(id => CARD[id]?.rarity === 'ultra'))];
      if (bad.length) out.push(`Omejitev »${RESTRICT.noUltra()}«: ${bad.map(id => CARD[id].name).join(', ')}.`);
    }
  }
  return out;
}
export const restrictTexts = node => (node.restrict ? Object.entries(node.restrict).filter(([, v]) => v != null && v !== false).map(([k, v]) => RESTRICT[k](v)) : []);

/**
 * Predogled nagrade za zmago (isti izračun kot strežnik): { first, iskre, packs, cards, stars, replay }.
 * newStars = maska novo pridobljenih bitov.
 */
export function rewardFor(node, progress, stars, { replayLeft = REPLAY_PER_DAY } = {}) {
  const p = progress?.[node.id] || { wins: 0, stars: 0 };
  const first = !(p.wins > 0);
  const nb = stars & ~(p.stars | 0);
  const extra = popcount(nb & (STAR.vit | STAR.extra));
  const out = { first, iskre: 0, packs: 0, cards: [], newStars: nb, replay: false };
  if (first) { out.iskre += node.reward.iskre; out.packs += node.reward.packs | 0; out.cards = node.reward.cards.slice(); }
  else if (replayLeft > 0) { out.iskre += node.replay; out.replay = true; }
  out.iskre += extra * node.starReward;
  return out;
}

/** Karte, ki jih je mogoče dobiti v kampanji (ekskluzivne + izbrane nagrade). */
export const rewardCards = () => NODES.flatMap(n => (n.reward?.cards || []).map(c => ({ card: c, node: n.id })));

/** Pool trgovca: redke in super karte kompleta pokrajine (privzeto Zora) z elementom pokrajine (+ nevtralne). */
export function merchantPool(node) {
  const R = REGIONS.find(r => r.id === node.region), el = R.element;
  return SET_CARDS[R.set || 'zora'].filter(c => (c.rarity === 'redka' || c.rarity === 'super') && (c.element === el || c.element == null)).map(c => c.id);
}

/** Konfiguracija za strežnik (public.arkana_config 'campaign'): odklepanje, nagrade, trgovci. */
export function campaignConfig() {
  const nodes = {};
  for (const n of NODES) {
    const o = { kind: n.kind, region: n.region, req: { nodes: n.req?.nodes || [], ...(n.req?.stars ? { stars: n.req.stars } : {}) } };
    const set = REGIONS.find(r => r.id === n.region).set;   // paketki pokrajine (privzeto 'zora')
    if (isDuel(n)) Object.assign(o, { boss: !!n.boss, reward: { ...n.reward, ...(set ? { set } : {}) }, starReward: n.starReward, replay: n.replay });
    if (n.kind === 'chest') o.reward = { iskre: n.reward.iskre | 0, packs: n.reward.packs | 0, prah: n.reward.prah | 0, ...(set ? { set } : {}) };
    if (n.kind === 'merchant') o.pool = merchantPool(n);
    nodes[n.id] = o;
  }
  const duels = NODES.filter(isDuel).map(n => n.id);
  return { v: 1, replayPerDay: REPLAY_PER_DAY, replayGapSec: REPLAY_GAP_SEC, merchantPrice: MERCHANT_PRICE, regions: REGIONS.map(r => r.id), duels, nodes };
}

/** Preveri podatke kampanje (testi): decki, pravila, zahteve, nagrade. Vrne seznam napak. */
export function validateCampaign() {
  const err = [];
  for (const n of NODES) {
    for (const id of n.req?.nodes || []) if (!NODE[id]) err.push(`${n.id}: neznana zahteva ${id}`);
    if (n.req?.stars && !REGIONS.some(r => r.id === n.req.stars.region)) err.push(`${n.id}: neznana pokrajina`);
    if (!isDuel(n)) continue;
    const list = deckOf(n);
    const c = checkDeck(list);
    if (!c.ok) err.push(`${n.id}: ${c.errors.join(' ')}`);
    for (const id of list) if (!CARD[id]) err.push(`${n.id}: neznana karta ${id}`);
    err.push(...checkRules(n.rules?.field).map(e => `${n.id}: ${e}`));
    if (!EXTRA[n.stars?.extra?.[0]]) err.push(`${n.id}: neznan dodatni pogoj`);
    for (const id of n.reward.cards) if (!CARD[id]) err.push(`${n.id}: neznana nagrada ${id}`);
    for (const k of ['intro', 'tribute', 'win', 'lose']) if (!n.dialog?.[k]) err.push(`${n.id}: manjka dialog ${k}`);
  }
  return err;
}
