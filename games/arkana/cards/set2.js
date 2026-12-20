/* =====================================================================
   ARKANA — 2. komplet »Mrak nad Barjem« (80 kart: 46 bitij, 20 urokov, 14 zank)
   Novi rodovi in mehaniki: Mrčes, Coprnica, Rastje · Zveza (condition.zveza) · Prebujenje (onWake).
   Enaka oblika kot set1.js; gradniki: engine/effects.md. art.b = posebno telo (art/art2.js).
   ===================================================================== */

const SET = 'mrak';
const T = (zone, side, pick, filter) => ({ zone, ...(side ? { side } : {}), ...(pick ? { pick } : {}), ...(filter ? { filter } : {}) });
const OPP = (pick, filter) => T('creature', 'opp', pick, filter);
const OWN = (pick, filter) => T('creature', 'own', pick, filter);
const fx = (trigger, action, target, amount, extra = {}) => ({ trigger, action, ...(target != null ? { target } : {}), ...(amount != null ? { amount } : {}), ...extra });
/** Učinek z Zvezo. */
const zv = (rod, ...a) => { const f = fx(...a); return { ...f, condition: { ...(f.condition || {}), zveza: rod } }; };
const TURN = { duration: 'turn' }, PERM = { duration: 'perm' };

const B = (id, name, element, rod, level, atk, def, rarity, o = {}) => ({ id, set: SET, name, type: 'bitje', subtype: null, rarity, level, atk, def, element, rod, keywords: o.kw || [], effects: o.fx || [], flavor: o.fl || '', art: o.art || {} });
const U = (id, name, subtype, rarity, element, o = {}) => ({ id, set: SET, name, type: 'urok', subtype, rarity, level: 0, atk: 0, def: 0, element, rod: null, keywords: o.kw || [], effects: o.fx || [], flavor: o.fl || '', art: o.art || {} });
const Z = (id, name, rarity, element, o = {}) => ({ id, set: SET, name, type: 'zanka', subtype: null, rarity, level: 0, atk: 0, def: 0, element, rod: null, keywords: o.kw || [], effects: o.fx || [], flavor: o.fl || '', art: o.art || {} });

export const SET2 = [
  /* ---------------------------------------------------------- OGENJ: tleča šota, coprnice z metlami */
  B('kresnicka', 'Kresnička', 'Ogenj', 'Mrčes', 1, 500, 300, 'navadna', {
    fx: [zv('Mrčes', 'onSummon', 'damage', 'opponent', 400)], fl: 'Sama je pika. V roju je kres.', art: { c: '#4a3a2a', a: '#ffe25a', x: ['sij'] } }),
  B('skopnik', 'Škopnik', 'Ogenj', 'Duh', 2, 1100, 300, 'navadna', {
    fx: [fx('onDamage', 'damage', 'opponent', 200)], fl: 'Goreč snop slame preleti vas. Pusti ga, naj leti.', art: { c: '#e0a23a', a: '#ff6a2a', b: 'Snop', x: ['plamen'] } }),
  B('oglar', 'Oglar ob kopi', 'Ogenj', 'Junak', 3, 1400, 900, 'navadna', {
    fx: [fx('onWake', 'damage', 'opponent', 400)], fl: 'Kopa tli en teden. Oglar ta teden ne spi.', art: { c: '#3a302c', a: '#8a6a4a', x: ['brada', 'kopa'] } }),
  B('coprnica-z-metlo', 'Coprnica z metlo', 'Ogenj', 'Coprnica', 3, 1300, 800, 'navadna', {
    fx: [zv('Coprnica', 'onSummon', 'damage', 'opponent', 500)], fl: 'Dimnik je zanjo vhod in izhod.', art: { c: '#7a2f2a', a: '#e0862f', x: ['metla'] } }),
  B('sotni-duh', 'Šotni duh', 'Ogenj', 'Duh', 4, 1500, 1200, 'redka', {
    fx: [fx('onWake', 'buff', T('this'), { atk: 600 }, PERM)], fl: 'Pod travo tli že od poletja.', art: { c: '#4a2f22', a: '#ff7a36', x: ['plamen'] } }),
  B('zmajcek-iz-sote', 'Zmajček iz šote', 'Ogenj', 'Zmaj', 5, 2100, 1500, 'super', {
    fx: [fx('onSummon', 'destroy', OPP('weakest', { maxLevel: 4 }))], fl: 'Star je šele tristo let in še vedno kadi v postelji.', art: { c: '#7a4a2a', a: '#ff9a3d', x: ['krila', 'plamen'] } }),
  B('ognjeni-mejas', 'Ognjeni mejaš', 'Ogenj', 'Duh', 7, 2600, 1900, 'ultra', {
    kw: ['edinstvena'], fx: [fx('onSummon', 'damage', 'opponent', 400), fx('onWake', 'destroy', OPP('strongest'))],
    fl: 'Premikal je mejnike. Zdaj žarečega nosi nazaj in sprašuje, kam z njim.', art: { c: '#8a2a1a', a: '#ffc04a', x: ['plamen', 'mejnik'] } }),

  /* ---------------------------------------------------------- VODA: Ljubljanica, Iška, Cerkniško jezero */
  B('mocvirska-sklednica', 'Močvirska sklednica', 'Voda', 'Zver', 1, 100, 1100, 'navadna', {
    kw: ['straza'], fl: 'Njen oklep je star kot struga.', art: { c: '#4a5a3a', a: '#e8d05a', b: 'Zelva' } }),
  B('zaba-regarica', 'Žaba regarica', 'Voda', 'Zver', 2, 900, 800, 'navadna', {
    fx: [fx('onWake', 'draw', 'self', 1)], fl: 'Ko utihne, poslušaj še ti.', art: { c: '#5f9a3a', a: '#e6f0a0', b: 'Zaba' } }),
  B('kacji-pastir', 'Kačji pastir', 'Voda', 'Mrčes', 2, 1000, 600, 'navadna', {
    fx: [zv('Mrčes', 'aura', 'buff', T('this'), { atk: 400 })], fl: 'Kače pase, tako pravijo. On o tem molči.', art: { c: '#2f8fb8', a: '#c8f4ff', x: ['dolg'] } }),
  B('mostiscar', 'Mostiščar', 'Voda', 'Junak', 3, 1400, 1000, 'navadna', {
    fx: [zv('Junak', 'onSummon', 'draw', 'self', 1)], fl: 'Hiša na kolih, čoln pod pragom, riba za večerjo.', art: { c: '#8a6a42', a: '#5a3a22', x: ['sulica'] } }),
  B('cloveska-ribica', 'Človeška ribica', 'Voda', 'Vodni', 3, 800, 1500, 'redka', {
    kw: ['krinka'], fx: [fx('onFlip', 'draw', 'self', 1), fx('onFlip', 'heal', 'self', 300)], fl: 'Valvasorju so povedali, da je zmajev mladič.', art: { c: '#f0c4b8', a: '#e87a7a', b: 'Mocerad' } }),
  B('povodna-deklica', 'Povodna deklica iz Iške', 'Voda', 'Vodni', 4, 1600, 1300, 'navadna', {
    fx: [fx('onWake', 'bounce', OPP('weakest'))], fl: 'Češe si lase in šteje, kdo pride preblizu.', art: { c: '#3a9aa0', a: '#d8fff0', x: ['plavuti'] } }),
  B('som-iz-ljubljanice', 'Som iz Ljubljanice', 'Voda', 'Zver', 5, 2100, 1700, 'super', {
    kw: ['prebojnost'], fx: [fx('onDamage', 'mill', 'opponent', 2)], fl: 'Pod Špico je pogoltnil že tri lonce in eno lanterno.', art: { c: '#4a5a5f', a: '#b8c8b0', b: 'Som' } }),
  B('gospodar-jezera', 'Gospodar Cerkniškega jezera', 'Voda', 'Vodni', 7, 2500, 2400, 'ultra', {
    kw: ['edinstvena'], fx: [fx('onSummon', 'bounce', T('spell', 'opp', 'all')), fx('onWake', 'bounce', OPP('strongest'))],
    fl: 'Jeseni odpre vrata, spomladi jih zapre, vmes pa kosijo travo.', art: { c: '#2a5a7a', a: '#a8f0e0', x: ['krona', 'plavuti'] } }),

  /* ---------------------------------------------------------- ZEMLJA: rastje, ki se prebudi */
  B('sotni-mah', 'Šotni mah', 'Zemlja', 'Rastje', 1, 200, 1000, 'navadna', {
    fx: [fx('onWake', 'heal', 'self', 500)], fl: 'Vsako leto zraste za milimeter. Nikamor se ne mudi.', art: { c: '#7a8f3a', a: '#c86a4a', x: ['mah'] } }),
  B('polh', 'Polh zaspanec', 'Zemlja', 'Zver', 1, 300, 600, 'navadna', {
    fx: [fx('onWake', 'buff', T('this'), { atk: 800, def: 400 }, PERM)], fl: 'Sedem mesecev spanja, potem pa vsa bukova gora naenkrat.', art: { c: '#8f8a84', a: '#f0e8dc', b: 'Polh' } }),
  B('rosika', 'Rosika', 'Zemlja', 'Rastje', 2, 800, 1100, 'navadna', {
    fx: [fx('onWake', 'stun', OPP('strongest'), 2)], fl: 'Rosa se sveti. Mušica še ne ve, da to ni rosa.', art: { c: '#6f9a3a', a: '#ff5a6a', x: ['rosa'] } }),
  B('malik', 'Škrat Malik', 'Zemlja', 'Škrat', 2, 1000, 900, 'redka', {
    fx: [zv('Škrat', 'onSummon', 'destroy', T('spell', 'opp', 'random'))], fl: 'Pod goro mu pravijo gospod, nad njo pa ne verjamejo vanj.', art: { c: '#5a4a6a', a: '#c8a03a', x: ['brada'] } }),
  B('hrast-starosta', 'Hrast starosta', 'Zemlja', 'Rastje', 4, 1100, 1900, 'navadna', {
    kw: ['straza'], fx: [fx('onWake', 'buff', T('this'), { atk: 500 }, PERM)], fl: 'Hodi samo takrat, ko ga nihče ne gleda.', art: { c: '#6b4e30', a: '#5f8f3a', x: ['obraz'] } }),
  B('lesnik', 'Lesnik', 'Zemlja', 'Duh', 4, 1700, 1300, 'navadna', {
    fx: [zv('Rastje', 'aura', 'buff', T('this'), { atk: 400 })], fl: 'Kdor seka brez prošnje, se iz gozda vrne po ovinku.', art: { c: '#4a6b3a', a: '#b8d88a', x: ['rogovi'] } }),
  B('jamski-medved', 'Jamski medved', 'Zemlja', 'Zver', 5, 2300, 1500, 'super', {
    fx: [fx('onDestroy', 'destroy', OPP('weakest'))], fl: 'Zadnjič se je prebudil, ko so ljudje še brusili kamen.', art: { c: '#6a4a34', a: '#d8b88a', x: [] } }),
  B('ajd', 'Ajd, zadnji velikan', 'Zemlja', 'Velikan', 7, 2600, 2500, 'ultra', {
    kw: ['edinstvena', 'straza'], fx: [fx('onWake', 'destroy', T('spell', 'opp', 'all')), fx('onWake', 'draw', 'self', 1)],
    fl: 'Z ene gore na drugo si je podajal kladivo. Zdaj nima več komu.', art: { c: '#7a6a5a', a: '#c8b890', x: ['kamni', 'smreke'] } }),

  /* ---------------------------------------------------------- ZRAK: močvirske ptice, mrčes, toča */
  B('kosec', 'Kosec', 'Zrak', 'Ptica', 1, 400, 500, 'navadna', {
    fx: [fx('onWake', 'draw', 'self', 1)], fl: 'Ponoči brusi koso, a trave ne pokosi.', art: { c: '#a07a4a', a: '#f0dcb0', b: 'Mocvirnica' } }),
  B('mali-podkovnjak', 'Mali podkovnjak', 'Zrak', 'Zver', 2, 1000, 400, 'navadna', {
    kw: ['krinka'], fx: [fx('onFlip', 'draw', 'self', 1)], fl: 'Visi z glavo navzdol in se čudi, zakaj mi ne.', art: { c: '#5a4a52', a: '#b89a9a', b: 'Netopir' } }),
  B('roj-komarjev', 'Roj komarjev', 'Zrak', 'Mrčes', 2, 1000, 300, 'navadna', {
    fx: [zv('Mrčes', 'onAttack', 'buff', T('this'), { atk: 500 }, TURN)], fl: 'Barjanski pozdrav: najprej brenčanje, potem tlesk.', art: { c: '#4a4a5a', a: '#e0e8f0', x: ['roj'] } }),
  B('crna-storklja', 'Črna štorklja', 'Zrak', 'Ptica', 3, 1400, 900, 'navadna', {
    fx: [zv('Ptica', 'onSummon', 'bounce', OPP('weakest'))], fl: 'Njena bela sestra nosi otroke. Ona nosi novice.', art: { c: '#26242e', a: '#d8382a', b: 'Mocvirnica', x: ['storklja'] } }),
  B('coprnica-tocarica', 'Coprnica točarica', 'Zrak', 'Coprnica', 4, 1600, 1200, 'redka', {
    fx: [fx('onSummon', 'buff', OPP('all'), { atk: -200, def: -200 }, PERM)], fl: 'V kotlu zmeša, nad njivo strese.', art: { c: '#4a5f7a', a: '#d8ecf8', x: ['toca'] } }),
  B('velika-uharica', 'Velika uharica', 'Zrak', 'Ptica', 5, 2100, 1400, 'super', {
    fx: [fx('onSummon', 'destroy', T('spell', 'opp', 'random')), fx('onSummon', 'draw', 'self', 1)], fl: 'Vidi, kar si skril. In sliši, kar si mislil.', art: { c: '#7a5a3a', a: '#ffb03a', b: 'Sova' } }),
  B('vodja-divje-jage', 'Vodja divje jage', 'Zrak', 'Duh', 7, 2700, 1800, 'ultra', {
    kw: ['edinstvena', 'prebojnost'], fx: [fx('onWake', 'buff', OWN('all'), { atk: 400 }, PERM)],
    fl: 'Ko zatuli nad strehami, lezi na tla in počakaj, da mimo odlaja zadnji pes.', art: { c: '#3a4a6a', a: '#c8e0ff', x: ['rogovi', 'tancica'] } }),

  /* ---------------------------------------------------------- SVETLOBA: lokvanji, čebele, varuhi */
  B('beli-lokvanj', 'Beli lokvanj', 'Svetloba', 'Rastje', 1, 200, 900, 'navadna', {
    fx: [zv('Rastje', 'onSummon', 'heal', 'self', 700)], fl: 'Zvečer se zapre in obdrži nekaj sonca zase.', art: { c: '#f4f6ff', a: '#ffd85a', x: ['lokvanj'] } }),
  B('kranjska-cebela', 'Kranjska čebela', 'Svetloba', 'Mrčes', 2, 900, 800, 'navadna', {
    fx: [zv('Mrčes', 'onSummon', 'heal', 'self', 500), fx('onDestroy', 'damage', 'opponent', 300)], fl: 'Krotka, marljiva in z enim samim svarilom.', art: { c: '#c8902a', a: '#e8f4ff', x: ['proge'] } }),
  B('zalik-zena', 'Žalik žena', 'Svetloba', 'Vila', 3, 1100, 1300, 'navadna', {
    fx: [fx('onWake', 'heal', 'self', 700)], fl: 'Iz skale kliče kmetom, kdaj naj sejejo bob.', art: { c: '#e8e0c8', a: '#c8a04a', x: ['zvezda'] } }),
  B('desetnica', 'Desetnica', 'Svetloba', 'Junak', 4, 1700, 1300, 'redka', {
    fx: [fx('onSummon', 'draw', 'self', 1, { condition: { oppMoreCreatures: true } })], fl: 'Deseta hči dobi v kruhu prstan in pred sabo vse poti sveta.', art: { c: '#b8a888', a: '#6a4a2a', x: ['palica'] } }),
  B('pehtra-baba', 'Pehtra baba', 'Svetloba', 'Duh', 5, 2000, 1800, 'super', {
    fx: [fx('onSummon', 'heal', 'self', 500), fx('onWake', 'draw', 'self', 1)], fl: 'S kravjimi zvonci odžene zimo, z metlo pa še tiste, ki niso pospravili.', art: { c: '#d8cfc0', a: '#a85a3a', b: 'Coprnica', x: ['metla', 'zvonec', 'ruta'] } }),
  B('bela-kaca', 'Bela kača s krono', 'Svetloba', 'Zver', 6, 2200, 2000, 'super', {
    fx: [fx('onSummon', 'search', T('deck', 'own', 'random', { type: 'urok' })), fx('onWake', 'heal', 'self', 800)], fl: 'Kdor jo pusti pri miru, razume, kaj govorijo živali.', art: { c: '#f4f2ea', a: '#ffd23a', b: 'Kaca', x: ['krona'] } }),
  B('krsnik', 'Krsnik', 'Svetloba', 'Junak', 7, 2500, 2300, 'ultra', {
    kw: ['edinstvena'], fx: [fx('onSummon', 'destroy', OPP('strongest', { maxLevel: 6 })), fx('onWake', 'heal', 'self', 800)],
    fl: 'Ponoči njegova duša v podobi živali odide na razpotje in se bori za letino vse vasi.', art: { c: '#c8b48a', a: '#ffcf5a', x: ['soncni-sij', 'mec'] } }),

  /* ---------------------------------------------------------- SENCA: coprniški zbor in sam Mrak */
  B('blodna-vesca', 'Blodna vešča', 'Senca', 'Duh', 1, 400, 200, 'navadna', {
    fx: [fx('onSummon', 'stun', OPP('strongest'), 2)], fl: 'Lučka, ki te vedno čaka tri korake naprej.', art: { c: '#4a5a8a', a: '#c8ffe0', b: 'Lucka' } }),
  B('krastaca-s-krima', 'Krastača s Krima', 'Senca', 'Zver', 2, 700, 1200, 'navadna', {
    fx: [fx('onDestroy', 'buff', OPP('strongest'), { atk: -500 }, PERM)], fl: 'Poljub ne pomaga. Preverjeno.', art: { c: '#6a5a3a', a: '#b8a04a', b: 'Zaba', x: ['bradavice'] } }),
  B('coprniska-vajenka', 'Coprniška vajenka', 'Senca', 'Coprnica', 2, 1000, 700, 'navadna', {
    fx: [zv('Coprnica', 'onSummon', 'draw', 'self', 1)], fl: 'Metla jo uboga. Večinoma.', art: { c: '#4a3a6a', a: '#a86ad8', x: ['metla'] } }),
  B('zeliscarka', 'Zeliščarka z roba Barja', 'Senca', 'Coprnica', 3, 1200, 1300, 'navadna', {
    fx: [fx('onTurnEnd', 'heal', 'self', 200)], fl: 'Podnevi ji nosijo jajca, ponoči jo opravljajo.', art: { c: '#3a5a4a', a: '#9ac86a', x: ['kosara', 'ruta'] } }),
  B('mocvirnik', 'Močvirnik', 'Senca', 'Vodni', 4, 1700, 1400, 'navadna', {
    fx: [fx('onWake', 'mill', 'opponent', 2)], fl: 'Škornji, ki jih je pobral, so še vedno na njem.', art: { c: '#4a4a34', a: '#8a9a5a', b: 'Blatnez' } }),
  B('torklja', 'Torklja', 'Senca', 'Coprnica', 4, 1700, 1200, 'redka', {
    fx: [fx('onWake', 'discard', 'opponent', 1)], fl: 'Kdor prede na kvatrni večer, mu preja zjutraj manjka.', art: { c: '#3a2a44', a: '#e8e0f0', x: ['vreteno', 'ruta'] } }),
  B('coprniski-kozel', 'Coprniški kozel', 'Senca', 'Zver', 5, 2000, 1400, 'super', {
    fx: [fx('onSummon', 'summonFrom', T('deck', 'own', 'random', { rod: 'Coprnica', maxLevel: 3 }))], fl: 'Na Slivnico pride pozno, a nikoli sam.', art: { c: '#2c2630', a: '#d85a3a', b: 'Kozel' } }),
  B('vrhovna-coprnica', 'Vrhovna coprnica s Slivnice', 'Senca', 'Coprnica', 6, 2300, 1900, 'ultra', {
    kw: ['edinstvena'], fx: [fx('onSummon', 'revive', T('pozaba', 'own', 'strongest', { rod: 'Coprnica', maxLevel: 4 })), fx('aura', 'buff', OWN(null, { rod: 'Coprnica' }), { atk: 200 })],
    fl: 'Ko se oblak nasloni na Slivnico, je seja že odprta.', art: { c: '#2a1a3a', a: '#ff5ac8', x: ['metla', 'luna', 'ogrlica'] } }),
  B('mrak', 'Mrak, duh Barja', 'Senca', 'Velikan', 8, 2900, 2700, 'ultra', {
    kw: ['edinstvena'], fx: [fx('onSummon', 'buff', OPP('all'), { atk: -500 }, PERM), fx('onWake', 'draw', 'self', 1)],
    fl: 'Najprej izgine Krim, potem trsje, potem tvoja roka.', art: { c: '#2a2648', a: '#8a9af0', b: 'Megla' } }),

  /* ---------------------------------------------------------- UROKI */
  U('goreca-metla', 'Goreča metla', 'hitri', 'navadna', 'Ogenj', {
    fx: [fx('onActivate', 'buff', OWN('choose'), { atk: 400 }, TURN), fx('onActivate', 'damage', 'opponent', 200)], fl: 'Hitra pot domov, če ne gledaš nazaj.', art: { obj: 'metla' } }),
  U('tleca-sota', 'Tleča šota', 'trajni', 'redka', 'Ogenj', {
    fx: [fx('onTurnStart', 'damage', 'opponent', 200)], fl: 'Dima ni videti. Ognja tudi ne. Še.', art: { obj: 'sota' } }),
  U('coprniski-kotel', 'Coprniški kotel', 'navadni', 'super', 'Ogenj', {
    fx: [fx('onActivate', 'damage', 'opponent', 600), fx('onActivate', 'draw', 'self', 1)], fl: 'Recept je kratek: vse, kar najdeš.', art: { obj: 'kotel' } }),
  U('presihanje', 'Presihanje jezera', 'navadni', 'redka', 'Voda', {
    fx: [fx('onActivate', 'bounce', OPP('weakest')), fx('onActivate', 'draw', 'self', 1)], fl: 'Včeraj so lovili ribe, danes kosijo.', art: { obj: 'poziralnik' } }),
  U('deblak', 'Deblak', 'navadni', 'navadna', 'Voda', {
    fx: [fx('onActivate', 'search', T('deck', 'own', 'random', { type: 'bitje', element: 'Voda' }))], fl: 'Eno deblo, dva vesla, pet tisoč let.', art: { obj: 'deblak' } }),
  U('barjanska-rosa', 'Barjanska rosa', 'hitri', 'navadna', 'Voda', {
    fx: [fx('onActivate', 'buff', OWN('choose'), { def: 700 }, TURN), fx('onActivate', 'heal', 'self', 300)], fl: 'Bosa noga jo pozna, škorenj ne.', art: { obj: 'rosa' } }),
  U('barjansko-kolo', 'Barjansko kolo', 'trajni', 'redka', 'Zemlja', {
    fx: [fx('aura', 'buff', OWN(null, { rod: 'Junak' }), { atk: 300, def: 300 })], fl: 'Pet tisoč let je čakalo v blatu in se še vedno vrti.', art: { obj: 'kolo' } }),
  U('objem-korenin', 'Objem korenin', 'navadni', 'navadna', 'Zemlja', {
    fx: [fx('onActivate', 'stun', OPP('choose'), 3)], fl: 'Gozd te prime za gleženj, če prehitro hodiš.', art: { obj: 'korenine' } }),
  U('cvetenje-barja', 'Cvetenje Barja', 'navadni', 'redka', 'Zemlja', {
    fx: [fx('onActivate', 'revive', T('pozaba', 'own', 'choose', { rod: 'Rastje' })), fx('onActivate', 'heal', 'self', 300)], fl: 'Kar je pod blatom, ni mrtvo. Samo čaka.', art: { obj: 'cvetje' } }),
  U('let-na-slivnico', 'Let na Slivnico', 'navadni', 'redka', 'Zrak', {
    fx: [fx('onActivate', 'summonFrom', T('deck', 'own', 'random', { rod: 'Coprnica', maxLevel: 3 }))], fl: 'Vzlet ob polnoči, pristanek po občutku.', art: { obj: 'let' } }),
  U('toca', 'Toča', 'navadni', 'super', 'Zrak', {
    fx: [fx('onActivate', 'buff', OPP('all'), { atk: -400, def: -400 }, PERM)], fl: 'Trka na strehe in ne počaka na odgovor.', art: { obj: 'toca' } }),
  U('juzni-veter', 'Južni veter', 'hitri', 'navadna', 'Zrak', {
    fx: [fx('onActivate', 'bounce', T('spell', 'opp', 'choose'))], fl: 'Prinese dež in odnese načrte.', art: { obj: 'veter' } }),
  U('piscal-iz-jame', 'Piščal iz Divjih bab', 'trajni', 'super', 'Svetloba', {
    kw: ['edinstvena'], fx: [fx('aura', 'buff', OWN(null), { atk: 200, def: 200 })], fl: 'Medvedja kost, dve luknjici in prva pesem.', art: { obj: 'piscal' } }),
  U('jutro-na-barju', 'Jutro na Barju', 'navadni', 'navadna', 'Svetloba', {
    fx: [fx('onActivate', 'heal', 'self', 1800, { condition: { vitBelow: 2500 } })], fl: 'Megla se dvigne in pokaže, da si ves čas stal na poti.', art: { obj: 'zora-barje' } }),
  U('mocvirska-logarica', 'Močvirska logarica', 'hitri', 'navadna', 'Svetloba', {
    fx: [fx('onActivate', 'buff', OWN('choose'), { atk: 300, def: 300 }, PERM)], fl: 'Cvet kot šahovnica: vsaka poteza šteje.', art: { obj: 'logarica' } }),
  U('blodne-luci', 'Blodne luči', 'navadni', 'navadna', 'Senca', {
    fx: [fx('onActivate', 'discard', 'opponent', 1)], fl: 'Ne hodi za njimi. Nikoli niso namenjene domov.', art: { obj: 'lucke' } }),
  U('coprniski-ples', 'Coprniški ples', 'trajni', 'redka', 'Senca', {
    fx: [fx('aura', 'buff', OWN(null, { rod: 'Coprnica' }), { atk: 400 })], fl: 'Trava v krogu zjutraj leži v napačno smer.', art: { obj: 'ples' } }),
  U('zli-pogled', 'Zli pogled', 'hitri', 'redka', 'Senca', {
    fx: [fx('onActivate', 'buff', OPP('choose'), { atk: -800 }, TURN)], fl: 'Pomagajo trije pljunki, oglje v vodi in trdna vera.', art: { obj: 'zlo-oko' } }),
  U('kupcija-na-razpotju', 'Kupčija na razpotju', 'navadni', 'redka', null, {
    fx: [fx('onActivate', 'draw', 'self', 2, { cost: { vit: 500 } })], fl: 'Preberi še tisto, kar ni napisano.', art: { obj: 'razpotje' } }),
  U('zbor-na-kolih', 'Zbor na kolih', 'navadni', 'navadna', null, {
    fx: [fx('onActivate', 'search', T('deck', 'own', 'random', { type: 'bitje', minLevel: 5 }))], fl: 'Ko se zberejo vsi, tla zaškripajo v znak strinjanja.', art: { obj: 'koli' } }),

  /* ---------------------------------------------------------- ZANKE */
  Z('sotni-pozar', 'Šotni požar', 'navadna', 'Ogenj', {
    fx: [fx('onOpponentAttack', 'buff', T('attacker'), { atk: -500 }, TURN), fx('onOpponentAttack', 'damage', 'opponent', 300)], fl: 'Tla so topla. Pretopla.', art: { obj: 'pozar' } }),
  Z('ognjeni-krog', 'Ognjeni krog', 'redka', 'Ogenj', {
    fx: [fx('onOpponentSummon', 'damage', 'opponent', 400), fx('onOpponentSummon', 'buff', T('summoned'), { atk: -400 }, PERM)], fl: 'Vstop prost, izstop opečen.', art: { obj: 'krog' } }),
  Z('zivo-blato', 'Živo blato', 'redka', 'Voda', {
    fx: [fx('onOpponentAttack', 'negate'), fx('onOpponentAttack', 'stun', T('attacker'), 2)], fl: 'Bolj ko hitiš, dlje ostaneš.', art: { obj: 'blato' } }),
  Z('skrita-struga', 'Skrita struga', 'navadna', 'Voda', {
    fx: [fx('onOpponentAttack', 'position', T('attacker'), 'def'), fx('onOpponentAttack', 'draw', 'self', 1)], fl: 'Reka s sedmimi imeni pozna tudi osmo pot.', art: { obj: 'struga' } }),
  Z('past-v-trsju', 'Past v trsju', 'navadna', 'Zemlja', {
    fx: [fx('onOpponentSummon', 'stun', T('summoned'), 3)], fl: 'Trsje se giblje, čeprav ni vetra.', art: { obj: 'trsje' } }),
  Z('gozd-se-zapre', 'Gozd se zapre', 'redka', 'Zemlja', {
    fx: [fx('onOpponentAttack', 'negate'), fx('onOpponentAttack', 'summonFrom', T('deck', 'own', 'random', { rod: 'Rastje', maxLevel: 2 }))], fl: 'Pot je bila tu. Zdaj je tu drevo.', art: { obj: 'gozd' } }),
  Z('jata-vran', 'Jata vran', 'navadna', 'Zrak', {
    fx: [fx('onOpponentSpell', 'discard', 'opponent', 1), fx('onOpponentSpell', 'damage', 'opponent', 200)], fl: 'Vse so videle in vse bodo povedale.', art: { obj: 'vrane' } }),
  Z('vihar-divje-jage', 'Vihar divje jage', 'super', 'Zrak', {
    fx: [fx('onOpponentAttack', 'bounce', OPP('all', { maxLevel: 4 }))], fl: 'Ko mine, manjka pol strehe in vsi klobuki.', art: { obj: 'vihar' } }),
  Z('jutranji-zvon', 'Jutranji zvon', 'redka', 'Svetloba', {
    fx: [fx('onOpponentSpell', 'negate'), fx('onOpponentSpell', 'heal', 'self', 300)], fl: 'Ob prvem udarcu padejo coprnice z metel.', art: { obj: 'zvon' } }),
  Z('sentjanzevke', 'Šentjanževke na vratih', 'navadna', 'Svetloba', {
    fx: [fx('onOpponentAttack', 'heal', 'self', 500), fx('onOpponentAttack', 'buff', T('defender'), { def: 500 }, TURN)], fl: 'Šopek nad vrati in huda ura gre mimo.', art: { obj: 'venec' } }),
  Z('coprniski-krog', 'Coprniški krog', 'redka', 'Senca', {
    fx: [fx('onOpponentSummon', 'buff', T('summoned'), { atk: -800 }, PERM)], fl: 'Gobe rastejo v krogu. Ne stopaj vanj.', art: { obj: 'gobe' } }),
  Z('mocvirje-vzame', 'Močvirje vzame', 'super', 'Senca', {
    fx: [fx('onOpponentSummon', 'exile', T('summoned'), null, { condition: { minLevel: 5 } })], fl: 'Barje ničesar ne pozabi in ničesar ne vrne.', art: { obj: 'tolmun' } }),
  Z('lazni-mejnik', 'Lažni mejnik', 'redka', null, {
    fx: [fx('onOpponentAttack', 'negate'), fx('onOpponentAttack', 'mill', 'opponent', 1)], fl: 'Včeraj je stal tam. Prisežem.', art: { obj: 'mejnik' } }),
  Z('trhla-brv', 'Trhla brv', 'super', null, {
    fx: [fx('onOpponentAttack', 'destroy', T('attacker', null, null, { maxAtk: 2000 })), fx('onOpponentAttack', 'draw', 'self', 1)], fl: 'Zdržala je vse, razen tebe.', art: { obj: 'brv' } }),
];
