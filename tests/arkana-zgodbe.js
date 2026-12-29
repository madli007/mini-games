/* =====================================================================
   Testi zgodb Arkane: podatki (cards/zgodbe.js), pravila odklepa (cards/zgodbe-pravila.js), opisi slik. Registrira jih tests/tests.js.
   ===================================================================== */
import { ALL_CARDS, CARD } from '../games/arkana/cards/index.js';
import { ZGODBE, ZGODBE_RODOV, ZGODBA } from '../games/arkana/cards/zgodbe.js';
import * as P from '../games/arkana/cards/zgodbe-pravila.js';
import { RODS } from '../games/arkana/engine/vocab.js';
import { SCENES } from '../games/arkana/art/zgodbe.js';
import { NODE } from '../games/arkana/campaign/data.js';
import { SLOTS } from '../games/arkana/cloud.js';

export function arkanaZgodbeTests(test, { eq, ok }) {
  test('arkana zgodbe: vsaka super, ultra (duh) in kampanjska karta ter vsak rod ima zgodbo', () => {
    for (const c of ALL_CARDS) if (['super', 'ultra'].includes(c.rarity) || c.set === 'kampanja') ok(ZGODBA[c.id], c.id);
    eq(ZGODBE_RODOV.map(z => z.rod).sort(), RODS.slice().sort());
    for (const z of ZGODBE) ok(CARD[z.karta || z.id], z.id + ': karta');
    eq(new Set(ZGODBE.map(z => z.id)).size, ZGODBE.length, 'podvojen id');
    eq(new Set(ZGODBE.map(z => z.naslov.toLowerCase())).size, ZGODBE.length, 'podvojen naslov');
  });

  test('arkana zgodbe: dolžina 5–10 stavkov, odstavki, motiv, brez besed iz pravil igre', () => {
    for (const z of ZGODBE) {
      const n = (z.besedilo.match(/[.!?…]+«?(?=\s|$)/g) || []).length;
      ok(n >= 5 && n <= 10, `${z.id}: ${n} stavkov`);
      ok(z.besedilo.length >= 350 && z.besedilo.length <= 1200, `${z.id}: ${z.besedilo.length} znakov`);
      eq(z.besedilo.split('\n\n').length, 2, z.id + ': odstavka');
      ok(z.naslov && z.naslov.length <= 40 && z.motiv, z.id);
      ok(!/vitalnost|\bNAP\b|\bOBR\b|\bdeck|prikli[cč]|daritev|urok|zanko? /i.test(z.besedilo.replace('ujeto v zanki', '')), z.id + ': mehanika');
    }
  });

  test('arkana zgodbe: vsaka ima opis prizora in način odklepa', () => {
    eq(Object.keys(SCENES).sort(), ZGODBE.map(z => z.id).sort());
    for (const z of ZGODBE) { const o = P.odklepOf(z.id); ok(o && (o.tip !== 'sef' || o.sef?.boss), z.id); }
    eq(P.odklepOf('morana').sef.id, 'morin-sef');
    eq(P.odklepOf('ni-je'), null);
    ok(P.odlomekSefa(NODE['kras-sef']).startsWith('Vitez Erazem') && P.odlomekSefa(NODE['kras-1']) === '');
  });

  test('arkana zgodbe: tretji igrani izvod odklene, enkrat; prvi dve sta prosti, šefova se z igranjem ne odklene', () => {
    let st = P.prazno();
    eq(P.odklenjene(st).sort(), ['kurentov-plesalec', 'zlatorog']);
    const igraj = (igrane, won = false, deck = []) => { const r = P.poDvoboju(st, { igrane, won, deck }); st = r.st; return r.nove; };
    eq(igraj(['mora', 'zlatorog', 'iskrica', 'morana']), []);
    eq(st.n, { mora: 1 });
    eq(igraj(['mora']), []);
    eq(igraj(['mora']), ['mora']);
    eq(igraj(['mora']), []);
    ok(P.odklenjena(st, 'mora') && !P.odklenjena(st, 'morana'));
    eq(igraj(['trot', 'trot', 'trot']), ['trot']);
  });

  test('arkana zgodbe: rod ob zmagi s 5 kartami, paketek in šef', () => {
    const vile = ALL_CARDS.filter(c => c.rod === 'Vila').map(c => c.id);
    const po = (won, n) => P.poDvoboju(P.prazno(), { igrane: [], won, deck: vile.slice(0, n) }).nove;
    eq([po(true, 5), po(true, 4), po(false, 5)], [['rod-vila'], [], []]);
    const a = P.odkleni(P.prazno(), ['mora', 'mora', 'iskrica', 'zlatorog', 'constructor']);
    eq(a.nove, ['mora']);
    eq(P.odkleni(a.st, ['mora']).nove, []);
    eq(P.zgodbeSefov({ 'morin-sef': { wins: 1 }, 'kras-sef': { wins: 0 } }).sort(), ['ledeni-dih', 'morana']);
  });

  test('arkana zgodbe: odigrane karte — samo moje, vsak izvod enkrat, obrnjena šele ob razkritju', () => {
    const state = { cards: { a: { id: 'mora' }, b: { id: 'mora' }, c: { id: 'toca' }, d: { id: 'trot' }, e: { id: 'ajd' }, f: { id: null } } };
    const acts = [{ type: 'summon', p: 0, uid: 'a', pos: 'atk' }, { type: 'summon', p: 0, uid: 'a', pos: 'atk' }, { type: 'summon', p: 0, uid: 'b', pos: 'set' },
      { type: 'setCard', p: 0, uid: 'c' }, { type: 'activate', p: 0, uid: 'c' }, { type: 'summon', p: 1, uid: 'd', pos: 'atk' }, { type: 'attack', p: 0, uid: 'e' }, { type: 'cast', p: 0, uid: 'f' }];
    eq(P.odigrane(state, acts, 0), ['mora', 'toca']);
    eq(P.odigrane(state, [...acts, { type: 'flip', p: 0, uid: 'b' }], 0), ['mora', 'toca', 'mora']);
  });

  test('arkana zgodbe: zapis — preverjanje tujega vnosa in združitev dveh naprav', () => {
    eq(P.checkZgodbe('x'), undefined);
    eq(P.checkZgodbe({ n: { mora: 9, trot: -1, xx: 2, 'rod-vila': 2, morana: 2 }, o: ['morana', 'morana', 7, 'xx'] }), { n: { mora: 3 }, o: ['morana'] });
    eq(P.mergeZgodbe({ n: { mora: 1, trot: 2 }, o: ['ajd'] }, { n: { mora: 2 }, o: ['krsnik', 'ajd'] }), { n: { mora: 2, trot: 2 }, o: ['ajd', 'krsnik'] });
    ok(SLOTS.zgodbe && /^[a-z0-9_-]{1,24}$/.test('zgodbe'));
  });
}
