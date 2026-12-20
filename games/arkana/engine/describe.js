/* =====================================================================
   Arkana — besedilo karte iz učinkov (en vir resnice: JSON).
   describe(card) → { keywords: [..], lines: [..], text } v slovenščini.
   ===================================================================== */

export const KW = {
  straza: { name: 'Straža', help: 'Nasprotnik mora najprej napasti to bitje (ko je odkrito).' },
  prebojnost: { name: 'Prebojnost', help: 'Ko uniči bitje v obrambi, gre presežek napada v nasprotnikovo vitalnost.' },
  odmev: { name: 'Odmev', help: 'Učinek ob priklicu se sproži tudi ob uničenju.' },
  krinka: { name: 'Krinka', help: 'Dokler je obrnjeno, ne more biti tarča urokov in zank.' },
  edinstvena: { name: 'Edinstvena', help: 'V decku je lahko le en izvod.' },
};

/** Mehaniki 2. kompleta (razlaga ob karti, kot pri ključnih besedah). */
export const MECH = {
  zveza: { name: 'Zveza', help: 'Učinek deluje le, če imaš na polju še eno odkrito bitje navedenega rodu.' },
  prebujenje: { name: 'Prebujenje', help: 'Sproži se enkrat: na začetku tvoje poteze, ko jo bitje prvič dočaka odkrito na polju.' },
};
export const mechOf = card => [
  (card.effects || []).some(f => f.condition?.zveza) && MECH.zveza,
  (card.effects || []).some(f => f.trigger === 'onWake') && MECH.prebujenje,
].filter(Boolean);

export const TERMS = {
  vitalnost: 'Vitalnost — življenje igralca (začne s 4000). Na 0 izgubiš.',
  pozaba: 'Pozaba — javen kup uničenih, darovanih in odvrženih kart.',
  izgnanstvo: 'Izgnanstvo — karte, odstranjene iz igre.',
  daritev: 'Daritev — za bitje ravni 5–8 v Pozabo pošlješ svoja bitja, katerih vsota ravni je vsaj raven novega bitja.',
};

/** Sklanjatev s številom: 1 karta, 2 karti, 3–4 karte, 5+ kart. */
export function plural(n, [one, two, few, many]) {
  const m = Math.abs(n) % 100;
  if (m === 1) return one;
  if (m === 2) return two;
  if (m === 3 || m === 4) return few;
  return many;
}
const karte = n => `${n} ${plural(n, ['karto', 'karti', 'karte', 'kart'])}`;
const fmt = n => String(Math.abs(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');

const TRIG = {
  onSummon: 'Ob priklicu',
  onFlip: 'Ob razkritju',
  onDestroy: 'Ob uničenju',
  onAttack: 'Ko napade',
  onDamage: 'Ko v boju zada nasprotniku škodo',
  onWake: 'Prebujenje',
  onTurnStart: 'Na začetku tvoje poteze',
  onTurnEnd: 'Ob koncu tvoje poteze',
  onOpponentAttack: 'Ko nasprotnik napade',
  onOpponentSpell: 'Ko nasprotnik odigra urok',
};

function filterText(f = {}) {
  const out = [];
  if (f.element) out.push(`elementa ${f.element}`);
  if (f.rod) out.push(`rodu ${f.rod}`);
  if (f.type === 'urok') out.push('');
  if (f.maxLevel != null && f.minLevel != null) out.push(`ravni ${f.minLevel}–${f.maxLevel}`);
  else if (f.maxLevel != null) out.push(`ravni ${f.maxLevel} ali manj`);
  else if (f.minLevel != null) out.push(`ravni ${f.minLevel} ali več`);
  if (f.maxAtk != null) out.push(`z NAP ${fmt(f.maxAtk)} ali manj`);
  if (f.minAtk != null) out.push(`z NAP vsaj ${fmt(f.minAtk)}`);
  return out.filter(Boolean).join(' ');
}

/**
 * Opis tarče. Bitje je srednjega spola (imenovalnik = tožilnik), zato zadošča en sklon;
 * le pri kartah v reži razlikujemo nom/acc.
 * @returns {{ text:string, plural:boolean }}
 */
function targetText(t, card, kase = 'acc') {
  const side = t.side || 'any';
  const ft = filterText(t.filter);
  const tail = ft ? ' ' + ft : '';
  const all = t.pick === 'all';
  switch (t.zone) {
    case 'this': return { text: 'to bitje', plural: false };
    case 'attacker': return { text: 'napadajoče bitje' + tail, plural: false };
    case 'defender': return { text: 'napadeno bitje', plural: false };
    case 'summoned': return { text: 'priklicano bitje', plural: false };
    case 'creature': {
      const own = { opp: ['nasprotnikovo', 'nasprotnikova'], own: ['tvoje', 'tvoja'], any: ['', ''] }[side];
      if (all) {
        const who = side === 'any' ? 'vsa bitja' : `vsa ${own[1]} bitja`;
        return { text: who + tail, plural: true };
      }
      const base = side === 'any' ? 'bitje' : `${own[0]} bitje`;
      switch (t.pick) {
        case 'choose': return { text: `eno ${base}${tail}`, plural: false };
        case 'random': return { text: `naključno ${base}${tail}`, plural: false };
        case 'strongest': return { text: `${base}${tail} z najvišjim NAP`, plural: false };
        case 'weakest': return { text: `${base}${tail} z najnižjim NAP`, plural: false };
        default: return { text: `${side === 'own' ? 'tvoja' : side === 'opp' ? 'nasprotnikova' : ''} bitja${tail}`.trim(), plural: true };
      }
    }
    case 'spell': {
      const own = side === 'opp' ? 'nasprotnikov' : side === 'own' ? 'tvoj' : '';
      if (all) return { text: `vse ${own ? own + 'e ' : ''}karte v režah za uroke in zanke`, plural: true };
      const one = kase === 'acc' ? 'karto' : 'karta';
      const adj = own ? (kase === 'acc' ? own + 'o ' : own + 'a ') : '';
      const pre = t.pick === 'random' ? (kase === 'acc' ? 'naključno ' : 'naključna ') : t.pick === 'choose' ? (kase === 'acc' ? 'eno ' : 'ena ') : '';
      return { text: `${pre}${adj}${one} v reži za uroke in zanke`, plural: false };
    }
    case 'pozaba': {
      const where = side === 'own' ? 'iz svoje Pozabe' : side === 'opp' ? 'iz nasprotnikove Pozabe' : 'iz katerekoli Pozabe';
      const pre = t.pick === 'choose' ? 'eno bitje' : t.pick === 'strongest' ? 'najmočnejše bitje' : t.pick === 'random' ? 'naključno bitje' : 'bitje';
      return { text: `${pre}${tail} ${where}`, plural: false, from: true };
    }
    case 'deck': {
      const f = t.filter || {};
      let what = f.type === 'urok' ? 'urok' : 'bitje';
      const ft2 = filterText({ ...f, type: undefined });
      if (ft2) what += ' ' + ft2;
      return { text: `${t.pick === 'random' ? 'naključno ' : ''}${what}`.replace('naključno urok', 'naključen urok'), plural: false };
    }
  }
  return { text: 'karto', plural: false };
}

const verb = (pl, sg, plu) => (pl ? plu : sg);

/** En učinek v stavek (brez sprožilca). */
export function effectText(f, card) {
  const who = f.target === 'self';
  const n = f.amount;
  switch (f.action) {
    case 'damage': return who ? `izgubiš ${fmt(n)} vitalnosti` : `nasprotnik izgubi ${fmt(n)} vitalnosti`;
    case 'heal': return who ? `dobiš ${fmt(n)} vitalnosti` : `nasprotnik dobi ${fmt(n)} vitalnosti`;
    case 'draw': return who ? `potegni ${karte(n)}` : `nasprotnik potegne ${karte(n)}`;
    case 'discard': {
      const c = `${n} ${plural(n, ['naključno karto', 'naključni karti', 'naključne karte', 'naključnih kart'])}`;
      return who ? `odvrzi ${c} iz roke` : `nasprotnik odvrže ${c} iz roke`;
    }
    case 'mill': {
      const deck = who ? 'tvojega decka' : 'nasprotnikovega decka';
      const top = plural(n, [`vrhnja karta ${deck} gre`, `vrhnji 2 karti ${deck} gresta`, `vrhnje ${n} karte ${deck} gredo`, `vrhnjih ${n} kart ${deck} gre`]);
      return `${top} v Pozabo`;
    }
    case 'negate': return '';
  }
  const t = targetText(f.target, card);
  switch (f.action) {
    case 'destroy': return `uniči ${t.text}`;
    case 'bounce': return `vrni ${t.text} v roko lastnika`;
    case 'exile': return `izženi ${t.text}`;
    case 'flipUp': return `razkrij ${t.text}`;
    case 'position': return `postavi ${t.text} v ${f.amount === 'def' ? 'obrambo' : 'napad'}`;
    case 'stun': return `${t.text} ${verb(t.plural, 'ne more', 'ne morejo')} napadati ${n === 1 ? 'do konca poteze' : n === 2 ? 'to in naslednjo potezo svojega lastnika' : `${n} poteze svojega lastnika`}`;
    case 'revive': return `prikliči ${t.text}${f.amount === 'def' ? ' v obrambi' : ''}`;
    case 'summonFrom': return `iz decka prikliči ${t.text}`;
    case 'search': return `iz decka dodaj v roko ${t.text}`;
    case 'buff': {
      const a = f.amount || {};
      const parts = [];
      const sgn = v => (v >= 0 ? '+' : '−') + fmt(v);
      if (a.atk) parts.push(`${sgn(a.atk)} NAP`);
      if (a.def) parts.push(`${sgn(a.def)} OBR`);
      const until = f.duration === 'turn' ? ' do konca poteze' : '';
      if (f.trigger === 'aura') return `${t.text} ${verb(t.plural, 'ima', 'imajo')} ${parts.join(' in ')}`;
      return `${t.text} ${verb(t.plural, 'dobi', 'dobijo')} ${parts.join(' in ')}${until}`;
    }
  }
  return '';
}

const cap1 = s => s.charAt(0).toUpperCase() + s.slice(1);

/** Besedilo celotne karte. */
export function describe(card) {
  if (card.textOverride) return { keywords: (card.keywords || []).map(k => KW[k].name), lines: [card.textOverride], text: card.textOverride };
  const keywords = (card.keywords || []).map(k => KW[k]?.name).filter(Boolean);
  const lines = [];
  // učinke z istim sprožilcem (in pogojem/stroškom) združi v en stavek
  const groups = [];
  for (const f of card.effects || []) {
    const key = f.trigger + JSON.stringify(f.condition || null) + JSON.stringify(f.cost || null);
    const g = groups.find(x => x.key === key);
    if (g) g.list.push(f); else groups.push({ key, trigger: f.trigger, condition: f.condition, cost: f.cost, list: [f] });
  }
  for (const g of groups) {
    let pre = '';
    if (g.trigger === 'onOpponentSummon') pre = g.condition?.minLevel ? `Ko nasprotnik prikliče bitje ravni ${g.condition.minLevel} ali več` : 'Ko nasprotnik prikliče bitje';
    else if (g.trigger === 'aura' || g.trigger === 'onActivate') pre = card.type === 'bitje' && g.trigger === 'aura' ? 'Dokler je to bitje odkrito na polju' : '';
    else pre = TRIG[g.trigger] || '';
    const cond = [];
    if (g.condition?.vitBelow) cond.push(`če imaš manj kot ${fmt(g.condition.vitBelow)} vitalnosti`);
    if (g.condition?.vitAbove) cond.push(`če imaš več kot ${fmt(g.condition.vitAbove)} vitalnosti`);
    if (g.condition?.oppMoreCreatures) cond.push('če ima nasprotnik več bitij kot ti');
    if (g.condition?.noCreatures) cond.push('če nimaš bitij na polju');
    if (g.condition?.pozabaMin) cond.push(`če imaš v Pozabi vsaj ${karte(g.condition.pozabaMin).replace('karto', 'karto')}`);
    const parts = [];
    const negate = g.list.find(f => f.action === 'negate');
    if (negate) {
      const what = { onOpponentAttack: 'napad', onOpponentSpell: 'ta urok', onOpponentSummon: 'učinek priklica' }[g.trigger] || 'karto, na katero odgovarjaš';
      parts.push(`prekliči ${what}`);
    }
    for (const f of g.list) if (f.action !== 'negate') parts.push(effectText(f, card));
    let body = joinParts(parts);
    if (cond.length) body = `${cond.join(' in ')}: ${body}`;
    let line = pre ? `${pre}: ${body}` : cap1(body);
    if (pre && !cond.length) line = `${pre}: ${body}`;
    if (g.condition?.zveza) line = `Zveza (${g.condition.zveza}) – ${line.charAt(0).toLowerCase() + line.slice(1)}`;
    if (g.cost) {
      const c = [];
      if (g.cost.discard) c.push(`odvrzi ${karte(g.cost.discard)}`);
      if (g.cost.vit) c.push(`plačaj ${fmt(g.cost.vit)} vitalnosti`);
      line = `Strošek: ${c.join(' in ')}. ${cap1(line)}`;
    }
    lines.push(line.replace(/\s+/g, ' ').trim() + '.');
  }
  if (card.type === 'urok' && card.subtype === 'hitri') lines.push('Hitri urok: nastavi ga in ga od naslednje poteze odigraj tudi kot odziv.');
  const text = [keywords.length ? keywords.join(' · ') + '.' : '', ...lines].filter(Boolean).join(' ');
  return { keywords, lines, text };
}

function joinParts(p) {
  const list = p.filter(Boolean);
  if (list.length <= 1) return list[0] || '';
  return list.slice(0, -1).join(', ') + ' in ' + list[list.length - 1];
}

/** Kratek opis vrste karte (pod imenom). */
export function typeLine(card) {
  if (card.type === 'bitje') return `${card.rod} · ${card.element}`;
  if (card.type === 'urok') return `Urok · ${{ navadni: 'navadni', trajni: 'trajni', hitri: 'hitri' }[card.subtype]}`;
  return 'Zanka';
}
export const RARITY_NAME = { navadna: 'Navadna', redka: 'Redka', super: 'Super redka', ultra: 'Ultra redka' };
