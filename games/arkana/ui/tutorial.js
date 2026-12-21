/* =====================================================================
   ARKANA — interaktivni vodič (5 korakov na pripravljenem stanju, 3. poteza)
   Koraki: priklic · nastavitev zanke · napad · odziv z zanko · daritev za raven 7.
   Po zadnjem koraku se dvoboj nadaljuje proti Vajencu.
   ===================================================================== */
import { createGame, legalActions } from '../engine/game.js';
import { presetById } from '../decks/presets.js';

const uidOf = (s, p, id, used) => Object.keys(s.cards).find(u => s.cards[u].id === id && s.cards[u].owner === p && !used.has(u));

/** Pripravljeno stanje: tvoja 3. poteza. */
export function tutorialState() {
  const mine = presetById('kresni-ogenj').list.map(id => (id === 'ognjeni-zid' ? 'kamniti-zid' : id));
  const theirs = presetById('pohorski-skrati').list;
  const s = createGame({ seed: 'arkana-vodic', players: [{ deck: mine, name: 'Ti' }, { deck: theirs, name: 'Pohorski škrat' }], rules: { mulligan: false } });
  const used = new Set();
  const take = (p, id) => {
    const u = uidOf(s, p, id, used);
    used.add(u);
    const P = s.players[p];
    P.deck = P.deck.filter(x => x !== u);
    P.hand = P.hand.filter(x => x !== u);
    return u;
  };
  const me = s.players[0], op = s.players[1];
  // vse karte iz rok nazaj v deck, nato sestavimo prizor
  me.deck.push(...me.hand); me.hand = [];
  op.deck.push(...op.hand); op.hand = [];
  const slot = (uid, turn) => ({ uid, pos: 'atk', down: false, turn, att: false, moved: false, mods: [], stun: 0 });
  me.field[0] = slot(take(0, 'kurentov-plesalec'), 1);
  op.field[1] = slot(take(1, 'jazbec-varuh'), 2);
  me.hand = [take(0, 'ognjeni-petelin'), take(0, 'kamniti-zid'), take(0, 'lintvern'), take(0, 'ognjeni-dih'), take(0, 'iskrica')];
  op.hand = [take(1, 'medved-s-sneznika'), take(1, 'kamniti-moz'), take(1, 'verige')];
  // v decku naj bo na vrhu nekaj mirnega
  me.vit = 4000; op.vit = 3700;
  s.turn = 3; s.active = 0; s.phase = 'glavna'; s.first = 0;
  me.summoned = false; op.summoned = false;
  s.tut = { petelin: me.hand[0], zid: me.hand[1], lintvern: me.hand[2], target: op.field[1].uid, medved: op.hand[0] };
  return s;
}

/** Koraki vodiča: allow(a) omeji dejanja, done(a, events) pove, ali je korak opravljen. */
export function tutorialSteps(T) {
  return [
    {
      title: 'Priklic bitja',
      text: 'Tapni <b>Ognjenega petelina</b> v roki in izberi <b>Prikliči v napad</b>. Vsako potezo lahko prikličeš eno bitje. Bitja do ravni 4 ne potrebujejo daritve.',
      allow: a => a.type === 'summon' && a.uid === T.petelin && a.pos === 'atk',
      done: a => a.type === 'summon' && a.uid === T.petelin,
    },
    {
      title: 'Nastavi zanko',
      text: 'Tapni <b>Kamniti zid</b> in ga <b>nastavi obrnjenega</b>. Zanka čaka na nasprotnikovo dejanje — sproži jo lahko šele v njegovi potezi.',
      allow: a => a.type === 'setCard' && a.uid === T.zid,
      done: a => a.type === 'setCard',
    },
    {
      title: 'Napad',
      text: 'Pritisni <b>Boj</b>, tapni petelina, izberi <b>Napadi</b> in za tarčo nasprotnikovega jazbeca. Razlika v napadu gre od nasprotnikove vitalnosti.',
      allow: a => a.type === 'battle' || (a.type === 'attack' && a.uid === T.petelin && a.target === T.target),
      done: a => a.type === 'attack',
    },
    {
      title: 'Odziv z zanko',
      text: 'Pritisni <b>Konec poteze</b>. Nasprotnik bo napadel — ko te vpraša za odziv, izberi <b>Kamniti zid</b> in napad bo preklican.',
      allow: a => a.type === 'end' || (a.type === 'respond' && a.uid === T.zid),
      done: (a, ev) => ev.some(e => e.t === 'negate'),
    },
    {
      title: 'Daritev za močno bitje',
      text: 'Tvoja poteza. <b>Lintvern</b> ima raven 7: tapni ga in izberi <b>Prikliči z daritvijo</b>. Daruješ petelina (4) in plesalca (3), skupaj 7. Šteje vsota ravni, ne število bitij: dve bitji ravni 2 (skupaj 4) ne zadoščata za bitje ravni 5. Ob priklicu uniči nasprotnikovo najšibkejše bitje.',
      allow: a => a.type === 'summon' && a.uid === T.lintvern && a.tributes,
      done: a => a.type === 'summon' && a.uid === T.lintvern,
    },
  ];
}

/** Nasprotnik v vodiču: priklic medveda, napad na petelina, konec. Po vodiču vrne null (igra Vajenec). */
export function tutorialBot(s, p, step) {
  if (step > 4) return null;
  const L = legalActions(s, p);
  const pick = f => L.find(f);
  return pick(a => a.type === 'pass')
    || pick(a => a.type === 'summon' && a.uid === s.tut.medved && a.pos === 'atk')
    || pick(a => a.type === 'battle')
    || pick(a => a.type === 'attack' && a.uid === s.tut.medved && a.target === s.tut.petelin)
    || pick(a => a.type === 'attack' && a.uid === s.tut.medved)
    || pick(a => a.type === 'end')
    || L[0] || null;
}
