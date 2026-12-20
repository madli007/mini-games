/* =====================================================================
   ARKANA — ekskluzivne karte kampanje (set »kampanja«, 8 kart).
   Dobijo se SAMO kot nagrada šefa (arkana_campaign_win), nikoli v paketkih (pools() bere le SET1).
   V albumu so v ločenem razdelku »Kampanja« (številke K1/8 …). Super in ultra → izdelava ni mogoča.
   ===================================================================== */

const SET = 'kampanja';
const T = (zone, side, pick, filter) => ({ zone, side, ...(pick ? { pick } : {}), ...(filter ? { filter } : {}) });
const OPP = (pick, filter) => T('creature', 'opp', pick, filter);
const OWN = (pick, filter) => T('creature', 'own', pick, filter);
const fx = (trigger, action, target, amount, extra = {}) => ({ trigger, action, ...(target != null ? { target } : {}), ...(amount != null ? { amount } : {}), ...extra });
const B = (id, name, element, rod, level, atk, def, rarity, o = {}) => ({ id, set: SET, name, type: 'bitje', subtype: null, rarity, level, atk, def, element, rod, keywords: o.kw || [], effects: o.fx || [], flavor: o.fl || '', art: o.art || {} });
const U = (id, name, subtype, rarity, element, o = {}) => ({ id, set: SET, name, type: 'urok', subtype, rarity, level: 0, atk: 0, def: 0, element, rod: null, keywords: o.kw || [], effects: o.fx || [], flavor: o.fl || '', art: o.art || {} });
const Z = (id, name, rarity, element, o = {}) => ({ id, set: SET, name, type: 'zanka', subtype: null, rarity, level: 0, atk: 0, def: 0, element, rod: null, keywords: o.kw || [], effects: o.fx || [], flavor: o.fl || '', art: o.art || {} });

export const KAMPANJA = [
  // 1. Pohorski gozd — Škratji kralj
  U('pohorska-krona', 'Krona Pohorja', 'trajni', 'super', 'Zemlja', {
    kw: ['edinstvena'], fx: [fx('aura', 'buff', OWN(null, { element: 'Zemlja' }), { atk: 200, def: 300 })],
    fl: 'Kdor jo nosi, ga ubogajo vse korenine gozda.', art: { obj: 'roza' } }),
  // 2. Ljubljansko barje — Barjanski zmaj
  B('barjanski-zmaj', 'Barjanski zmaj', 'Voda', 'Zmaj', 7, 2700, 2300, 'ultra', {
    kw: ['edinstvena'], fx: [fx('onSummon', 'bounce', OPP('all', { maxLevel: 4 }))],
    fl: 'Argonavti so ga srečali v megli; nihče ne ve, kdo je koga premagal.', art: { c: '#3b6e5a', a: '#b8f0d0', x: ['krila', 'rep', 'plavuti'] } }),
  Z('kolisce', 'Kolišče', 'super', 'Voda', {
    fx: [fx('onOpponentAttack', 'negate'), fx('onOpponentAttack', 'heal', 'self', 500)],
    fl: 'Hiše na kolih: ko pride sovražnik, umakneš brv.', art: { obj: 'val' } }),
  // 3. Kras — Erazem Predjamski
  U('predjamski-grad', 'Predjamski grad', 'trajni', 'super', 'Zrak', {
    kw: ['edinstvena'], fx: [fx('aura', 'buff', OWN(null), { def: 300 }), fx('onTurnStart', 'heal', 'self', 150)],
    fl: 'Skrivni rov skozi skalo: češnje iz Vipave so prišle sredi obleganja.', art: { obj: 'jama' } }),
  // 4. Triglavsko pogorje — Zeleni lovec
  B('zeleni-lovec', 'Zeleni lovec', 'Ogenj', 'Junak', 6, 2400, 1500, 'ultra', {
    kw: ['edinstvena', 'prebojnost'], fx: [fx('onAttack', 'buff', T('this'), { atk: 400 }, { duration: 'turn' })],
    fl: 'Hotel je zlati rog. Dobil je plaz rož in pozabo.', art: { c: '#3f6b2f', a: '#ffcf5a', x: ['sulica', 'rogovi'] } }),
  // 5. Morin grad — Morana
  B('morana', 'Morana, gospa zime', 'Senca', 'Duh', 8, 3000, 2600, 'ultra', {
    kw: ['edinstvena'], fx: [fx('onSummon', 'stun', OPP('all'), 1)],
    fl: 'Ko dahne, zamrzne pomlad sredi koraka.', art: { c: '#2a3550', a: '#cfe8ff', x: ['krona', 'kristali'] } }),
  Z('ledeni-dih', 'Ledeni dih', 'super', 'Senca', {
    fx: [fx('onOpponentSummon', 'destroy', T('summoned'), null, { condition: { minLevel: 4 } })],
    fl: 'Zadnji izdih zime najde vsako srce, ki se prebudi.', art: { obj: 'megla' } }),
  // 6. Slivnica — Strina Uršula
  U('coprniska-jama', 'Coprniška jama', 'trajni', 'super', 'Senca', {
    kw: ['edinstvena'], fx: [fx('aura', 'buff', OWN(null, { rod: 'Coprnica' }), { atk: 300, def: 300 }), fx('onTurnStart', 'heal', 'self', 150)],
    fl: 'Pod vrhom Slivnice se odpre skala. Iz nje uhaja para — ali pa kotel vre.', art: { obj: 'jama' } }),
];
