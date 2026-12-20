/* =====================================================================
   Arkana — besednjak učinkov kart (gradniki JSON jezika) in validator.
   Tabela z razlago: engine/effects.md. Nova karta z obstoječimi gradniki
   je samo nova vrstica podatkov v cards/set1.js.
   ===================================================================== */

export const TYPES = ['bitje', 'urok', 'zanka'];
export const SPELL_SUB = ['navadni', 'trajni', 'hitri'];
export const RARITIES = ['navadna', 'redka', 'super', 'ultra'];
export const ELEMENTS = ['Ogenj', 'Voda', 'Zemlja', 'Zrak', 'Svetloba', 'Senca'];
export const RODS = ['Vila', 'Škrat', 'Zver', 'Ptica', 'Zmaj', 'Duh', 'Velikan', 'Vodni', 'Junak', 'Mrčes', 'Coprnica', 'Rastje'];
export const KEYWORDS = ['straza', 'prebojnost', 'odmev', 'krinka', 'edinstvena'];

/** Sprožilci. own = sprožilec bitja/karte na polju, trap = sprožilec zanke (odziv), act = aktivacija uroka/zanke. */
export const TRIGGERS = {
  onSummon: 'bitje',        // ob priklicu (navaden odkrit priklic in poseben priklic)
  onFlip: 'bitje',          // ob razkritju obrnjenega bitja (lastnik ga obrne ali je napadeno)
  onDestroy: 'bitje',       // ob uničenju (iz polja v Pozabo)
  onAttack: 'bitje',        // ko to bitje napade (pred izračunom boja)
  onDamage: 'bitje',        // ko to bitje nasprotniku zada škodo v boju
  onWake: 'bitje',          // Prebujenje: enkrat, na začetku prve lastnikove poteze, ki jo bitje dočaka odkrito
  onTurnStart: 'polje',     // na začetku lastnikove poteze (bitje ali trajni urok odkrit na polju)
  onTurnEnd: 'polje',       // ob koncu lastnikove poteze
  aura: 'polje',            // stalni učinek, dokler je karta odkrita na polju (samo buff)
  onActivate: 'urok',       // urok ob aktivaciji (zanka: glej spodaj)
  onOpponentAttack: 'zanka',
  onOpponentSummon: 'zanka',
  onOpponentSpell: 'zanka',
};
/** Sprožilec zanke → vrsta člena v odzivnem skladu, na katerega se odzove. */
export const TRAP_LINK = { onOpponentAttack: 'attack', onOpponentSummon: 'summon', onOpponentSpell: 'spell' };

/** Dejanja in kakšno tarčo potrebujejo: 'player' | 'card' | 'none'. */
export const ACTIONS = {
  damage: 'player', heal: 'player', draw: 'player', discard: 'player', mill: 'player',
  destroy: 'card', bounce: 'card', exile: 'card', buff: 'card', position: 'card', stun: 'card', flipUp: 'card',
  revive: 'card', summonFrom: 'card', search: 'card',
  negate: 'none',
};
export const PLAYER_TARGETS = ['opponent', 'self'];
/** Cone izbirnika tarč. Posebne cone (attacker, summoned, defender) obstajajo le v odzivu. */
export const ZONES = ['creature', 'spell', 'pozaba', 'deck', 'hand', 'this', 'attacker', 'summoned', 'defender'];
export const SPECIAL_ZONES = ['attacker', 'summoned', 'defender'];
export const SIDES = ['own', 'opp', 'any'];
/** Kako se izbere tarča: choose = igralec ob aktivaciji (le uroki/zanke), ostalo samodejno. */
export const PICKS = ['choose', 'all', 'strongest', 'weakest', 'random'];
export const FILTERS = ['maxLevel', 'minLevel', 'element', 'rod', 'maxAtk', 'minAtk', 'type', 'down'];
export const CONDITIONS = ['vitBelow', 'vitAbove', 'oppMoreCreatures', 'noCreatures', 'minLevel', 'pozabaMin', 'zveza'];
export const COSTS = ['discard', 'vit'];
export const DURATIONS = ['turn', 'perm'];

/** Razponi NAP/OBR glede na raven (validator kompleta). */
export const statCap = level => ({ atk: 300 * level + 800, def: 300 * level + 800, sum: 550 * level + 1400 });

/**
 * Preveri eno karto. Vrne seznam napak (prazen = v redu).
 * @param {Object} c karta
 */
export function validateCard(c) {
  const err = [];
  const e = m => err.push(`${c?.id || '?'}: ${m}`);
  if (!c || typeof c !== 'object') return ['karta ni objekt'];
  if (!/^[a-z0-9-]{2,40}$/.test(c.id || '')) e('neveljaven id');
  if (!c.name || typeof c.name !== 'string') e('manjka ime');
  if (!TYPES.includes(c.type)) e('neznan tip');
  if (!RARITIES.includes(c.rarity)) e('neznana redkost');
  if (!Array.isArray(c.keywords) || c.keywords.some(k => !KEYWORDS.includes(k))) e('neznana ključna beseda');
  if (!Array.isArray(c.effects)) e('effects ni seznam');
  if (!c.art || typeof c.art !== 'object') e('manjka ilustracija (art)');
  if (c.type === 'bitje') {
    if (!(c.level >= 1 && c.level <= 8 && Number.isInteger(c.level))) e('raven izven 1–8');
    if (!ELEMENTS.includes(c.element)) e('neznan element');
    if (!RODS.includes(c.rod)) e('neznan rod');
    const cap = statCap(c.level);
    if (!(c.atk >= 0 && c.atk <= cap.atk && c.atk % 50 === 0)) e(`NAP ${c.atk} izven razpona za raven ${c.level}`);
    if (!(c.def >= 0 && c.def <= cap.def && c.def % 50 === 0)) e(`OBR ${c.def} izven razpona za raven ${c.level}`);
    if (c.atk + c.def > cap.sum) e(`NAP+OBR ${c.atk + c.def} > ${cap.sum}`);
  } else {
    if (c.type === 'urok' && !SPELL_SUB.includes(c.subtype)) e('neznana vrsta uroka');
    if (c.type === 'zanka' && c.subtype) e('zanka nima vrste');
    if (c.keywords.length && c.keywords.some(k => k !== 'edinstvena')) e('urok/zanka ima ključno besedo bitja');
  }
  for (const [i, f] of (c.effects || []).entries()) for (const m of validateEffect(c, f)) e(`učinek ${i + 1}: ${m}`);
  if (c.type === 'zanka' && !(c.effects || []).some(f => TRAP_LINK[f.trigger])) e('zanka brez sprožilca odziva');
  if (c.type === 'zanka' && new Set(c.effects.map(f => f.trigger)).size > 1) e('vsi učinki zanke morajo imeti isti sprožilec');
  if (c.type === 'urok' && c.subtype !== 'trajni' && !c.effects.some(f => f.trigger === 'onActivate')) e('urok brez učinka ob aktivaciji');
  if (c.keywords?.includes('odmev') && !c.effects.some(f => f.trigger === 'onSummon')) e('Odmev brez učinka ob priklicu');
  return err;
}

function validateEffect(c, f) {
  const err = [];
  if (!f || typeof f !== 'object') return ['ni objekt'];
  const kind = TRIGGERS[f.trigger];
  if (!kind) return [`neznan sprožilec ${f.trigger}`];
  if (kind === 'bitje' && c.type !== 'bitje') err.push('sprožilec bitja na uroku/zanki');
  if (kind === 'zanka' && c.type !== 'zanka') err.push('sprožilec zanke na karti, ki ni zanka');
  if (kind === 'urok' && c.type !== 'urok') err.push('onActivate le za uroke');
  if (kind === 'polje' && c.type === 'zanka') err.push('zanka nima stalnih učinkov');
  if (kind === 'polje' && c.type === 'urok' && c.subtype !== 'trajni') err.push('stalni učinek le pri trajnih urokih');
  if (!(f.action in ACTIONS)) return [...err, `neznano dejanje ${f.action}`];
  if (f.trigger === 'aura' && f.action !== 'buff') err.push('aura je lahko le buff');
  const need = ACTIONS[f.action];
  if (need === 'player' && !PLAYER_TARGETS.includes(f.target)) err.push('dejanje potrebuje igralca (opponent/self)');
  if (need === 'player' && !(f.amount >= 1 && f.amount <= 5000)) err.push('količina izven 1–5000');
  if (need === 'card') {
    const t = f.target;
    if (!t || typeof t !== 'object' || !ZONES.includes(t.zone)) err.push('neveljavna tarča');
    else {
      if (t.side && !SIDES.includes(t.side)) err.push('neveljavna stran');
      if (f.trigger !== 'aura' && !['this', ...SPECIAL_ZONES].includes(t.zone) && !PICKS.includes(t.pick)) err.push('neveljaven izbor tarče');
      if (t.pick === 'choose' && !(kind === 'urok' || kind === 'zanka')) err.push('izbira tarče le pri urokih in zankah');
      if (SPECIAL_ZONES.includes(t.zone) && kind !== 'zanka' && !(c.subtype === 'hitri')) err.push('posebna cona le v odzivu');
      if (t.zone === 'attacker' && kind === 'zanka' && f.trigger !== 'onOpponentAttack') err.push('attacker le pri napadu');
      if (t.zone === 'defender' && kind === 'zanka' && f.trigger !== 'onOpponentAttack') err.push('defender le pri napadu');
      if (t.zone === 'summoned' && f.trigger !== 'onOpponentSummon') err.push('summoned le pri priklicu');
      if (t.zone === 'this' && c.type !== 'bitje') err.push('this le pri bitjih');
      for (const k of Object.keys(t.filter || {})) if (!FILTERS.includes(k)) err.push(`neznan filter ${k}`);
      if (['revive'].includes(f.action) && t.zone !== 'pozaba') err.push('revive le iz Pozabe');
      if (['summonFrom', 'search'].includes(f.action) && t.zone !== 'deck') err.push('summonFrom/search le iz decka');
      if (t.zone === 'deck' && t.pick === 'choose') err.push('iz decka ni izbire (skrito)');
      if (t.zone === 'deck' && !['summonFrom', 'search'].includes(f.action)) err.push('deck le za summonFrom/search');
      if (t.zone === 'pozaba' && !['revive', 'exile'].includes(f.action)) err.push('Pozaba le za revive/exile');
    }
    if (f.action === 'buff' && !(f.amount && typeof f.amount === 'object' && (f.amount.atk || f.amount.def))) err.push('buff potrebuje amount {atk, def}');
    if (f.action === 'buff' && f.trigger !== 'aura' && !DURATIONS.includes(f.duration)) err.push('buff potrebuje trajanje');
    if (f.action === 'position' && !['atk', 'def'].includes(f.amount)) err.push('position: amount atk/def');
    if (f.action === 'stun' && !(f.amount >= 1 && f.amount <= 3)) err.push('stun: 1–3 poteze');
  }
  if (f.action === 'negate' && kind !== 'zanka' && c.subtype !== 'hitri') err.push('preklic le v odzivu');
  if (f.condition) for (const k of Object.keys(f.condition)) if (!CONDITIONS.includes(k)) err.push(`neznan pogoj ${k}`);
  if (f.condition?.zveza && !RODS.includes(f.condition.zveza)) err.push('zveza: neznan rod');
  if (f.trigger === 'aura' && f.condition?.minLevel) err.push('aura: pogoj minLevel ni smiseln');
  if (f.cost) {
    for (const k of Object.keys(f.cost)) if (!COSTS.includes(k)) err.push(`neznan strošek ${k}`);
    if (kind !== 'urok') err.push('strošek le pri urokih');
  }
  return err;
}

/**
 * Pravilo pokrajine (rules.field v motorju, kampanja): JSON učinki, ne posebni primeri v jedru.
 *   auras:       [{ filter: { element?, rod?, type?, maxLevel?, minLevel? }, p?: igralec, atk?, def? }]
 *   onTurnStart: [{ action: 'damage'|'heal'|'draw', who: 'active'|'other'|'all', amount, from?: poteza }]
 *   onDestroy:   [{ action: 'damage'|'heal'|'draw', who: 'active' (lastnik)|'other'|'all', amount }]
 * Vrne seznam napak.
 */
export const RULE_HOOKS = ['onTurnStart', 'onDestroy'];
export function checkRules(field) {
  const err = [];
  if (field == null) return err;
  if (typeof field !== 'object') return ['pravilo ni objekt'];
  for (const k of Object.keys(field)) if (k !== 'auras' && !RULE_HOOKS.includes(k)) err.push(`neznan del pravila ${k}`);
  for (const a of field.auras || []) {
    if (!a || typeof a !== 'object') { err.push('aura ni objekt'); continue; }
    for (const k of Object.keys(a.filter || {})) if (!['element', 'rod', 'type', 'maxLevel', 'minLevel'].includes(k)) err.push(`aura: neznan filter ${k}`);
    if (a.filter?.element && !ELEMENTS.includes(a.filter.element)) err.push('aura: neznan element');
    if (!(a.atk || a.def)) err.push('aura brez atk/def');
    if (Math.abs(a.atk | 0) > 1000 || Math.abs(a.def | 0) > 1000) err.push('aura izven ±1000');
    if (a.p != null && !(a.p === 0 || a.p === 1)) err.push('aura: p 0/1');
  }
  for (const k of RULE_HOOKS) for (const h of field[k] || []) {
    if (!['damage', 'heal', 'draw'].includes(h?.action)) err.push(`${k}: neznano dejanje`);
    if (!['active', 'other', 'all'].includes(h?.who)) err.push(`${k}: neznan who`);
    if (!(h?.amount >= 1 && h.amount <= (h.action === 'draw' ? 2 : 1000))) err.push(`${k}: količina izven meje`);
  }
  return err;
}

/** Preveri cel komplet: unikatni id-ji + vsaka karta. */
export function validateSet(cards) {
  const err = [];
  const seen = new Set();
  for (const c of cards) {
    if (seen.has(c.id)) err.push(`${c.id}: podvojen id`);
    seen.add(c.id);
    err.push(...validateCard(c));
  }
  return err;
}
