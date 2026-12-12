/* =====================================================================
   ARKANA — 1. komplet »Zora arkan« (90 kart: 54 bitij, 20 urokov, 16 zank)
   Karte so podatki (ne koda). Gradniki učinkov: engine/effects.md.
   Besedilo karte nastane iz učinkov (engine/describe.js).
   art: parametri proceduralne ilustracije (art/art.js) — c glavna barva, a poudarek,
        x dodatki (rogovi, krila, rep, krona, kapa, plamen, luc, kosa, scit, sulica …), obj predmet uroka/zanke.
   ===================================================================== */

const SET = 'zora';
const T = (zone, side, pick, filter) => ({ zone, side, ...(pick ? { pick } : {}), ...(filter ? { filter } : {}) });
const OPP = (pick, filter) => T('creature', 'opp', pick, filter);
const OWN = (pick, filter) => T('creature', 'own', pick, filter);
const fx = (trigger, action, target, amount, extra = {}) => ({ trigger, action, ...(target != null ? { target } : {}), ...(amount != null ? { amount } : {}), ...extra });

function B(id, name, element, rod, level, atk, def, rarity, o = {}) {
  return { id, set: SET, name, type: 'bitje', subtype: null, rarity, level, atk, def, element, rod, keywords: o.kw || [], effects: o.fx || [], flavor: o.fl || '', art: o.art || {} };
}
function U(id, name, subtype, rarity, element, o = {}) {
  return { id, set: SET, name, type: 'urok', subtype, rarity, level: 0, atk: 0, def: 0, element, rod: null, keywords: o.kw || [], effects: o.fx || [], flavor: o.fl || '', art: o.art || {} };
}
function Z(id, name, rarity, element, o = {}) {
  return { id, set: SET, name, type: 'zanka', subtype: null, rarity, level: 0, atk: 0, def: 0, element, rod: null, keywords: o.kw || [], effects: o.fx || [], flavor: o.fl || '', art: o.art || {} };
}

export const SET1 = [
  /* ---------------------------------------------------------- OGENJ: agresija, neposredna škoda */
  B('iskrica', 'Iskrica', 'Ogenj', 'Duh', 1, 500, 200, 'navadna', {
    fx: [fx('onSummon', 'damage', 'opponent', 300)], fl: 'Iskra, ki ne zna mirovati.', art: { c: '#ffb347', a: '#ff5a36', x: ['plamen'] } }),
  B('ognjeni-lisjak', 'Ognjeni lisjak', 'Ogenj', 'Zver', 2, 1100, 500, 'navadna', {
    kw: ['prebojnost'], fl: 'Kjer teče, ostane le sled pepela.', art: { c: '#e2552c', a: '#ffd27a', x: ['rep'] } }),
  B('plamenski-skrat', 'Plamenski škrat', 'Ogenj', 'Škrat', 2, 900, 400, 'navadna', {
    fx: [fx('onDestroy', 'damage', 'opponent', 400)], fl: 'Ko ugasne, še zadnjič poči.', art: { c: '#b33a2a', a: '#ffcc4d', x: ['kapa', 'plamen'] } }),
  B('kurentov-plesalec', 'Kurentov plesalec', 'Ogenj', 'Junak', 3, 1300, 900, 'navadna', {
    fx: [fx('onDamage', 'damage', 'opponent', 300)], fl: 'Zvonci odganjajo zimo, koraki prinašajo ogenj.', art: { c: '#6b3b2a', a: '#ff6a3d', x: ['rogovi', 'zvonec'] } }),
  B('kresna-vila', 'Kresna vila', 'Ogenj', 'Vila', 3, 1100, 800, 'redka', {
    fx: [fx('onSummon', 'buff', OWN('all', { element: 'Ogenj' }), { atk: 300 }, { duration: 'turn' })], fl: 'Na kresno noč pleše okrog vsakega kresa hkrati.', art: { c: '#ff7a59', a: '#ffe08a', x: ['krila', 'plamen'] } }),
  B('ognjeni-petelin', 'Ognjeni petelin', 'Ogenj', 'Ptica', 4, 1800, 1000, 'navadna', {
    fl: 'Njegov klic prižge jutranjo zarjo.', art: { c: '#d8432f', a: '#ffc94a', x: ['greben'] } }),
  B('kresnik', 'Kresnik, sin sonca', 'Ogenj', 'Junak', 6, 2400, 1700, 'ultra', {
    kw: ['edinstvena', 'prebojnost'], fx: [fx('onSummon', 'damage', 'opponent', 500)], fl: 'Ko zmaga nad temo, se vrne pomlad.', art: { c: '#c4362a', a: '#ffd54a', x: ['krona', 'sulica', 'soncni-sij'] } }),
  B('lintvern', 'Lintvern', 'Ogenj', 'Zmaj', 7, 2600, 2000, 'super', {
    fx: [fx('onSummon', 'destroy', OPP('weakest'))], fl: 'Iz močvirja se dviga dim njegovega diha.', art: { c: '#5f8f3a', a: '#ff7a3d', x: ['krila', 'rep', 'rogovi'] } }),
  B('zmaj-smarne-gore', 'Zmaj s Šmarne gore', 'Ogenj', 'Zmaj', 8, 3000, 2200, 'ultra', {
    kw: ['edinstvena', 'prebojnost'], fx: [fx('onAttack', 'buff', T('this'), { atk: 300 }, { duration: 'turn' })], fl: 'Vrh gore je še topel od njegovega spanja.', art: { c: '#a32323', a: '#ffb02e', x: ['krila', 'rep', 'rogovi', 'plamen'] } }),

  /* ---------------------------------------------------------- VODA: vračanje v roko, obramba */
  B('rakec-iz-potoka', 'Rakec iz potoka', 'Voda', 'Zver', 1, 300, 1000, 'navadna', {
    kw: ['straza'], fl: 'Klešče ima večje od poguma.', art: { c: '#c8563f', a: '#6fd3ff', x: ['klesce'] } }),
  B('vodna-vila', 'Vodna vila', 'Voda', 'Vila', 2, 800, 1200, 'navadna', {
    fx: [fx('onSummon', 'heal', 'self', 300)], fl: 'Njen smeh zveni kot kapljanje v jami.', art: { c: '#5cc6e8', a: '#e9fbff', x: ['krila'] } }),
  B('vidra-s-krke', 'Vidra s Krke', 'Voda', 'Zver', 3, 1500, 1000, 'navadna', {
    kw: ['krinka'], fl: 'Pod slapovi je ne vidi nihče.', art: { c: '#7a5a3e', a: '#8fe3ff', x: ['rep'] } }),
  B('vodomec', 'Vodomec', 'Voda', 'Ptica', 3, 1400, 900, 'navadna', {
    fx: [fx('onDamage', 'draw', 'self', 1)], fl: 'Moder blisk nad gladino.', art: { c: '#2f8fd8', a: '#ff8a3d', x: [] } }),
  B('bistriski-povodnjak', 'Bistriški povodnjak', 'Voda', 'Vodni', 4, 1700, 1600, 'redka', {
    fx: [fx('onFlip', 'bounce', OPP('strongest'))], fl: 'Kar odnese tok, ne vrne nihče.', art: { c: '#2b7c8a', a: '#a4f0e0', x: ['plavuti'] } }),
  B('duh-jezera', 'Duh presihajočega jezera', 'Voda', 'Duh', 4, 1500, 1700, 'redka', {
    fx: [fx('onFlip', 'bounce', OPP('strongest'))], fl: 'Jezero je tu, in potem ga ni več.', art: { c: '#7fb8d6', a: '#ffffff', x: [] } }),
  B('kacja-kraljica', 'Kačja kraljica', 'Voda', 'Zmaj', 5, 1900, 2200, 'super', {
    fx: [fx('onSummon', 'position', OPP('all'), 'def')], fl: 'Zlata krona na glavi, vsi pred njo klečijo.', art: { c: '#3f9a7a', a: '#ffd24a', x: ['krona'] } }),
  B('povodni-moz', 'Povodni mož iz Ljubljanice', 'Voda', 'Vodni', 6, 2300, 2400, 'ultra', {
    kw: ['edinstvena'], fx: [fx('onSummon', 'bounce', OPP('strongest'))], fl: 'Kdor pleše z njim, pleše do dna reke.', art: { c: '#2a6f8f', a: '#9be8ff', x: ['krona', 'plavuti'] } }),
  B('ledeni-velikan', 'Ledeni velikan', 'Voda', 'Velikan', 7, 2500, 2700, 'super', {
    kw: ['straza'], fl: 'Ko stopi, zamrzne potok do izvira.', art: { c: '#a8dcf0', a: '#3f7fb0', x: ['kristali'] } }),

  /* ---------------------------------------------------------- ZEMLJA: visoka obramba, Straža */
  B('jazbec-varuh', 'Jazbec varuh', 'Zemlja', 'Zver', 1, 200, 1100, 'navadna', {
    fx: [fx('onDestroy', 'draw', 'self', 1)], fl: 'Njegov rov ima vedno še en izhod.', art: { c: '#6d6a66', a: '#f0ece4', x: ['proga'] } }),
  B('rudarski-skrat', 'Rudarski škrat', 'Zemlja', 'Škrat', 2, 700, 1300, 'navadna', {
    kw: ['straza'], fl: 'Trka po skali, da rudarji najdejo pot.', art: { c: '#8a5a32', a: '#ffd36b', x: ['kapa', 'kramp'] } }),
  B('skrat-z-lucko', 'Škrat z lučko', 'Zemlja', 'Škrat', 2, 900, 800, 'navadna', {
    fx: [fx('onFlip', 'destroy', T('spell', 'opp', 'random'))], fl: 'Njegova lučka posveti v vsako past.', art: { c: '#6f7a3a', a: '#ffe07a', x: ['kapa', 'luc'] } }),
  B('perkmandeljc', 'Škrat Perkmandeljc', 'Zemlja', 'Škrat', 3, 1100, 1500, 'redka', {
    fx: [fx('onSummon', 'search', T('deck', 'own', 'random', { rod: 'Škrat', maxLevel: 2 }))], fl: 'Idrijski rudarji mu puščajo kruh na pragu rova.', art: { c: '#a13b2f', a: '#e8d6a8', x: ['kapa', 'brada', 'luc'] } }),
  B('kamniti-moz', 'Kamniti mož', 'Zemlja', 'Velikan', 4, 700, 1900, 'navadna', {
    kw: ['straza'], fl: 'Na gorskem grebenu kaže pot že tisoč let.', art: { c: '#8d8a80', a: '#c9c4b0', x: ['kamni'] } }),
  B('medved-s-sneznika', 'Medved s Snežnika', 'Zemlja', 'Zver', 4, 1800, 1200, 'navadna', {
    fl: 'Gozd utihne, ko se prebudi.', art: { c: '#5a3d2a', a: '#c7a57a', x: [] } }),
  B('peter-klepec', 'Peter Klepec', 'Zemlja', 'Junak', 5, 2200, 1600, 'super', {
    fx: [fx('onSummon', 'destroy', T('spell', 'opp', 'all'))], fl: 'Drevo izruje kot travno bilko.', art: { c: '#4f6b3a', a: '#e0c08a', x: ['drevo'] } }),
  B('gorski-velikan', 'Gorski velikan', 'Zemlja', 'Velikan', 6, 2000, 2600, 'super', {
    kw: ['straza'], fx: [fx('aura', 'buff', OWN(null, { element: 'Zemlja' }), { def: 200 })], fl: 'Na njegovih ramenih rastejo smreke.', art: { c: '#6e6352', a: '#7fae5a', x: ['kamni', 'smreke'] } }),
  B('speci-kralj', 'Speči kralj pod goro', 'Zemlja', 'Junak', 8, 2600, 3000, 'ultra', {
    kw: ['edinstvena', 'straza'], fx: [fx('onSummon', 'heal', 'self', 1000)], fl: 'Ko mu brada devetkrat obkroži mizo, se zbudi.', art: { c: '#5b4a8a', a: '#e8c35a', x: ['krona', 'brada', 'mec'] } }),

  /* ---------------------------------------------------------- ZRAK: hitri uroki in vlek */
  B('lastovka', 'Lastovka', 'Zrak', 'Ptica', 1, 300, 300, 'navadna', {
    fx: [fx('onSummon', 'draw', 'self', 1)], fl: 'Prinese pomlad in še kakšno novico.', art: { c: '#26345e', a: '#f3e6d8', x: [] } }),
  B('sraka-tatica', 'Sraka tatica', 'Zrak', 'Ptica', 2, 800, 500, 'navadna', {
    fx: [fx('onDamage', 'discard', 'opponent', 1)], fl: 'Kar se sveti, je njeno.', art: { c: '#1f2433', a: '#eaf2ff', x: ['prstan'] } }),
  B('vila-z-nanosa', 'Vila z Nanosa', 'Zrak', 'Vila', 3, 1000, 1000, 'redka', {
    fx: [fx('onSummon', 'draw', 'self', 1)], fl: 'Šepeta burji, kam naj piha.', art: { c: '#9fd8e8', a: '#ffffff', x: ['krila'] } }),
  B('duh-burje', 'Duh burje', 'Zrak', 'Duh', 4, 1500, 800, 'navadna', {
    fx: [fx('onAttack', 'buff', T('this'), { atk: 300 }, { duration: 'turn' })], fl: 'Udari brez opozorila in odnese strehe.', art: { c: '#b9d6e6', a: '#5d7f99', x: [] } }),
  B('veternica', 'Veternica', 'Zrak', 'Vila', 4, 1500, 1100, 'navadna', {
    fx: [fx('onFlip', 'bounce', OPP('weakest'))], fl: 'Zavrti se in vse odnese s seboj.', art: { c: '#7fc7c0', a: '#f6fff8', x: ['krila'] } }),
  B('orel-s-triglava', 'Orel s Triglava', 'Zrak', 'Ptica', 4, 1700, 900, 'navadna', {
    kw: ['prebojnost'], fl: 'Z vrha vidi vse tri doline hkrati.', art: { c: '#6b4a2e', a: '#f2d9a6', x: [] } }),
  B('vedomec', 'Vedomec', 'Zrak', 'Duh', 5, 2000, 1500, 'super', {
    fx: [fx('onSummon', 'draw', 'self', 1), fx('onSummon', 'discard', 'opponent', 1)], fl: 'Medtem ko spi, njegova duša potuje z vetrom.', art: { c: '#8fa0d6', a: '#e8ecff', x: [] } }),
  B('zlati-ptic', 'Zlati ptič', 'Zrak', 'Ptica', 6, 2300, 1600, 'super', {
    fx: [fx('onSummon', 'draw', 'self', 2)], fl: 'Kdor sliši njegovo pesem, ne pozabi več.', art: { c: '#e0b04a', a: '#fff4c8', x: ['krona'] } }),
  B('vetrni-zmaj', 'Vetrni zmaj z Nanosa', 'Zrak', 'Zmaj', 7, 2600, 1900, 'ultra', {
    kw: ['edinstvena'], fx: [fx('onSummon', 'bounce', T('spell', 'opp', 'all'))], fl: 'Ko zamahne s krili, z miz poletijo prti.', art: { c: '#8fc9e8', a: '#ffffff', x: ['krila', 'rep', 'rogovi'] } }),

  /* ---------------------------------------------------------- SVETLOBA: zdravljenje in zaščita */
  B('soncni-sokol', 'Sončni sokol', 'Svetloba', 'Ptica', 1, 400, 700, 'navadna', {
    kw: ['straza'], fl: 'Leti tako visoko, da ga obsije prvi žarek.', art: { c: '#c98a3a', a: '#fff3c2', x: ['soncni-sij'] } }),
  B('svetlobna-vila', 'Svetlobna vila', 'Svetloba', 'Vila', 2, 600, 1000, 'navadna', {
    fx: [fx('onSummon', 'heal', 'self', 400)], fl: 'Kjer stopi, zacvetijo marjetice.', art: { c: '#fff1c9', a: '#ffd36b', x: ['krila'] } }),
  B('danica', 'Danica', 'Svetloba', 'Vila', 3, 1100, 1100, 'navadna', {
    fx: [fx('onTurnStart', 'heal', 'self', 200)], fl: 'Zadnja ugasne in prva posveti.', art: { c: '#e7e2ff', a: '#ffe58a', x: ['krila', 'zvezda'] } }),
  B('beli-konj', 'Beli konj', 'Svetloba', 'Zver', 3, 1300, 800, 'navadna', {
    fx: [fx('onSummon', 'buff', OWN('all'), { def: 300 }, { duration: 'perm' })], fl: 'Na njegovem hrbtu jezdi jutro.', art: { c: '#f2f0ea', a: '#f0c75a', x: ['griva'] } }),
  B('bela-zena', 'Bela žena', 'Svetloba', 'Duh', 4, 1300, 1800, 'redka', {
    fx: [fx('onSummon', 'heal', 'self', 600)], fl: 'Prikaže se le tistim, ki jih varuje.', art: { c: '#f4f6ff', a: '#b9c7ff', x: ['tancica'] } }),
  B('vitez-svetle-sulice', 'Vitez svetle sulice', 'Svetloba', 'Junak', 4, 1800, 1200, 'navadna', {
    fl: 'Njegova sulica je narejena iz jutranje zarje.', art: { c: '#d8d2c2', a: '#ffd36b', x: ['sulica', 'scit'] } }),
  B('rojenice', 'Rojenice', 'Svetloba', 'Vila', 5, 1800, 2000, 'super', {
    fx: [fx('onSummon', 'search', T('deck', 'own', 'random', { type: 'urok' }))], fl: 'Ob zibelki določijo usodo, ob tebi pa srečo.', art: { c: '#f6e7ff', a: '#d6a84a', x: ['krila', 'nit'] } }),
  B('zarja', 'Zarja, hči sonca', 'Svetloba', 'Junak', 6, 2300, 2000, 'super', {
    fx: [fx('aura', 'buff', OWN(null, { element: 'Svetloba' }), { atk: 200 })], fl: 'Ko odpre oči, se začne dan.', art: { c: '#ffcf7a', a: '#fff7e0', x: ['krona', 'soncni-sij'] } }),
  B('zlatorog', 'Zlatorog', 'Svetloba', 'Zver', 7, 2500, 2300, 'ultra', {
    kw: ['edinstvena', 'odmev'], fx: [fx('onSummon', 'heal', 'self', 800)], fl: 'Iz kapljic njegove krvi zrastejo rože, ki ga ozdravijo.', art: { c: '#f5f2e8', a: '#ffcc33', x: ['rogovi', 'zlati-rogovi'] } }),

  /* ---------------------------------------------------------- SENCA: Pozaba, posebni priklici, zanke */
  B('nocna-vesca', 'Nočna vešča', 'Senca', 'Ptica', 1, 200, 400, 'navadna', {
    fx: [fx('onSummon', 'mill', 'self', 2)], fl: 'Leti proti luči, ki je ni.', art: { c: '#5a4a6e', a: '#d8c8ff', x: [] } }),
  B('nocni-skrat', 'Nočni škrat', 'Senca', 'Škrat', 2, 900, 700, 'navadna', {
    kw: ['krinka'], fx: [fx('onFlip', 'damage', 'opponent', 300)], fl: 'Ponoči skrije čevlje, zjutraj pa še pot.', art: { c: '#3a3550', a: '#b28cff', x: ['kapa'] } }),
  B('crni-macek', 'Črni maček', 'Senca', 'Zver', 3, 1200, 900, 'navadna', {
    fx: [fx('onDestroy', 'summonFrom', T('deck', 'own', 'random', { element: 'Senca', maxLevel: 1 }))], fl: 'Ima devet življenj in vsa so sumljiva.', art: { c: '#1c1a24', a: '#a6ff5a', x: ['rep'] } }),
  B('grobni-duh', 'Grobni duh', 'Senca', 'Duh', 3, 1000, 1300, 'redka', {
    fx: [fx('onFlip', 'revive', T('pozaba', 'own', 'strongest', { maxLevel: 3 }))], fl: 'Pozabljene kliče po imenu.', art: { c: '#6e7f8a', a: '#cbe6ff', x: [] } }),
  B('mora', 'Mora', 'Senca', 'Duh', 4, 1400, 1000, 'super', {
    kw: ['krinka'], fx: [fx('onFlip', 'discard', 'opponent', 1)], fl: 'Sede na prsi in ukrade sanje.', art: { c: '#3b2a52', a: '#ff6ad5', x: ['tancica'] } }),
  B('volkodlak', 'Volkodlak', 'Senca', 'Zver', 4, 1600, 600, 'navadna', {
    fx: [fx('onDamage', 'buff', T('this'), { atk: 200 }, { duration: 'perm' })], fl: 'Polna luna mu nariše novo senco.', art: { c: '#4a4450', a: '#ffd25a', x: ['rep'] } }),
  B('pesoglavec', 'Pesoglavec', 'Senca', 'Velikan', 5, 2100, 1300, 'super', {
    fx: [fx('onSummon', 'mill', 'opponent', 2)], fl: 'Na koncu sveta laja na zvezde.', art: { c: '#4b3b30', a: '#d65a3a', x: ['ovratnica'] } }),
  B('hudi-duh-ursljegore', 'Hudi duh z Uršlje gore', 'Senca', 'Duh', 6, 2200, 1600, 'super', {
    fx: [fx('onSummon', 'revive', T('pozaba', 'own', 'strongest', { maxLevel: 4 }))], fl: 'Kar je padlo v megli, v megli tudi vstane.', art: { c: '#2e2a3e', a: '#7affd8', x: ['rogovi'] } }),
  B('trot', 'Trot, zmaj teme', 'Senca', 'Zmaj', 8, 3000, 2400, 'ultra', {
    kw: ['edinstvena'], fx: [fx('onSummon', 'destroy', OPP('strongest'))], fl: 'Večni tekmec sonca, ki vsako noč pogoltne zvezdo.', art: { c: '#241c33', a: '#c44dff', x: ['krila', 'rep', 'rogovi'] } }),

  /* ---------------------------------------------------------- UROKI */
  U('kresna-noc', 'Kresna noč', 'trajni', 'super', 'Ogenj', {
    fx: [fx('aura', 'buff', OWN(null, { element: 'Ogenj' }), { atk: 300 })], fl: 'Najkrajša noč, najdaljši plameni.', art: { obj: 'kres' } }),
  U('ognjeni-dih', 'Ognjeni dih', 'navadni', 'navadna', 'Ogenj', {
    fx: [fx('onActivate', 'damage', 'opponent', 700)], fl: 'Vroče kot pečica pri peki potice.', art: { obj: 'plamen' } }),
  U('kurentov-ples', 'Kurentov ples', 'hitri', 'redka', 'Ogenj', {
    fx: [fx('onActivate', 'buff', OWN('choose'), { atk: 700 }, { duration: 'turn' })], fl: 'Ko zazvonijo zvonci, se zemlja strese.', art: { obj: 'zvonec' } }),
  U('plima', 'Plima', 'navadni', 'redka', 'Voda', {
    fx: [fx('onActivate', 'bounce', OPP('choose'))], fl: 'Morje vzame, kar hoče.', art: { obj: 'val' } }),
  U('jutranja-megla', 'Jutranja megla', 'hitri', 'navadna', 'Voda', {
    fx: [fx('onActivate', 'buff', OWN('choose'), { def: 800 }, { duration: 'turn' })], fl: 'V megli je vsak ščit dvakrat debelejši.', art: { obj: 'megla' } }),
  U('zemeljski-plaz', 'Zemeljski plaz', 'navadni', 'super', 'Zemlja', {
    fx: [fx('onActivate', 'destroy', OPP('choose', { maxLevel: 4 }))], fl: 'Gora se premakne samo enkrat.', art: { obj: 'skala' } }),
  U('skratov-zaklad', 'Škratov zaklad', 'navadni', 'navadna', 'Zemlja', {
    fx: [fx('onActivate', 'search', T('deck', 'own', 'random', { type: 'bitje', maxLevel: 4 }))], fl: 'Zakopan pod tremi koreninami.', art: { obj: 'skrinja' } }),
  U('kamnita-koza', 'Kamnita koža', 'trajni', 'navadna', 'Zemlja', {
    fx: [fx('aura', 'buff', OWN(null), { def: 300 })], fl: 'Kar je trdno, zdrži.', art: { obj: 'kamen' } }),
  U('burja', 'Burja', 'hitri', 'redka', 'Zrak', {
    fx: [fx('onActivate', 'destroy', T('spell', 'opp', 'choose'))], fl: 'Na Vipavskem odnese tudi skrivnosti.', art: { obj: 'vrtinec' } }),
  U('vrtinec-misli', 'Vrtinec misli', 'navadni', 'navadna', 'Zrak', {
    fx: [fx('onActivate', 'draw', 'self', 2)], fl: 'Misli letijo kot listje v vetru.', art: { obj: 'pero' } }),
  U('krila-vetra', 'Krila vetra', 'hitri', 'navadna', 'Zrak', {
    fx: [fx('onActivate', 'buff', OWN('choose'), { atk: 500 }, { duration: 'turn' })], fl: 'Veter v hrbet, sovražnik v obraz.', art: { obj: 'krilo' } }),
  U('studenec-zivljenja', 'Studenec življenja', 'navadni', 'navadna', 'Svetloba', {
    fx: [fx('onActivate', 'heal', 'self', 1000)], fl: 'Kdor pije, pozabi na rane.', art: { obj: 'vrc' } }),
  U('triglavska-roza', 'Triglavska roža', 'navadni', 'redka', 'Svetloba', {
    fx: [fx('onActivate', 'revive', T('pozaba', 'own', 'choose', { maxLevel: 4 }))], fl: 'Zraste le tam, kjer je kaplja padla na skalo.', art: { obj: 'roza' } }),
  U('svetli-scit', 'Svetli ščit', 'trajni', 'navadna', 'Svetloba', {
    fx: [fx('onTurnStart', 'heal', 'self', 200)], fl: 'Vsako jutro malo močnejši.', art: { obj: 'scit' } }),
  U('klic-iz-pozabe', 'Klic iz Pozabe', 'navadni', 'redka', 'Senca', {
    fx: [fx('onActivate', 'revive', T('pozaba', 'any', 'choose', { maxLevel: 4 }))], fl: 'Ime, izgovorjeno trikrat, odpre vrata.', art: { obj: 'svitek' } }),
  U('temni-obred', 'Temni obred', 'navadni', 'navadna', 'Senca', {
    fx: [fx('onActivate', 'draw', 'self', 2, { cost: { discard: 1 } })], fl: 'Nekaj daš, nekaj dobiš.', art: { obj: 'sveca' } }),
  U('prekletstvo', 'Prekletstvo', 'navadni', 'redka', 'Senca', {
    fx: [fx('onActivate', 'buff', OPP('choose'), { atk: -500 }, { duration: 'perm' })], fl: 'Senca se prilepi in ne odide več.', art: { obj: 'oko' } }),
  U('zlatorogov-rog', 'Zlatorogov rog', 'navadni', 'redka', null, {
    fx: [fx('onActivate', 'buff', OWN('all'), { atk: 400 }, { duration: 'turn' })], fl: 'En zvok roga in vsa dolina se zbudi.', art: { obj: 'rog' } }),
  U('carobni-napoj', 'Čarobni napoj', 'navadni', 'navadna', null, {
    fx: [fx('onActivate', 'heal', 'self', 500), fx('onActivate', 'draw', 'self', 1)], fl: 'Babičin recept: tri zelišča in ena skrivnost.', art: { obj: 'napoj' } }),
  U('potres', 'Potres', 'navadni', 'redka', null, {
    fx: [fx('onActivate', 'destroy', T('creature', 'any', 'all', { maxAtk: 1000 }))], fl: 'Zemlja se strese in vse drobno pade.', art: { obj: 'razpoka' } }),

  /* ---------------------------------------------------------- ZANKE */
  Z('ognjeni-zid', 'Ognjeni zid', 'redka', 'Ogenj', {
    fx: [fx('onOpponentAttack', 'negate'), fx('onOpponentAttack', 'damage', 'opponent', 400)], fl: 'Kdor gre skozi, gre opečen.', art: { obj: 'zid-ognja' } }),
  Z('iskre-v-slami', 'Iskre v slami', 'navadna', 'Ogenj', {
    fx: [fx('onOpponentSummon', 'damage', 'opponent', 600)], fl: 'Ena iskra je dovolj.', art: { obj: 'slama' } }),
  Z('vrtinec', 'Vrtinec', 'redka', 'Voda', {
    fx: [fx('onOpponentAttack', 'bounce', T('attacker'))], fl: 'Reka se zavrti in napadalca ni več.', art: { obj: 'vrtinec-vode' } }),
  Z('poplava', 'Poplava', 'redka', 'Voda', {
    fx: [fx('onOpponentSummon', 'bounce', T('summoned'), null, { condition: { minLevel: 4 } })], fl: 'Velike odnese najprej.', art: { obj: 'val' } }),
  Z('medvedja-jama', 'Medvedja jama', 'redka', 'Zemlja', {
    fx: [fx('onOpponentAttack', 'destroy', T('attacker', null, null, { maxLevel: 4 }))], fl: 'Vhod je vedno širši od izhoda.', art: { obj: 'jama' } }),
  Z('kamniti-zid', 'Kamniti zid', 'navadna', 'Zemlja', {
    fx: [fx('onOpponentAttack', 'negate')], fl: 'Zgrajen v eni noči, stoji sto let.', art: { obj: 'zid' } }),
  Z('protiveter', 'Protiveter', 'redka', 'Zrak', {
    fx: [fx('onOpponentSpell', 'negate')], fl: 'Vsaka beseda se vrne k tistemu, ki jo je rekel.', art: { obj: 'vrtinec' } }),
  Z('vetrna-past', 'Vetrna past', 'navadna', 'Zrak', {
    fx: [fx('onOpponentAttack', 'buff', T('attacker'), { atk: -800 }, { duration: 'turn' })], fl: 'Napad v veter je napad v prazno.', art: { obj: 'pero' } }),
  Z('blescava', 'Bleščava', 'navadna', 'Svetloba', {
    fx: [fx('onOpponentAttack', 'negate'), fx('onOpponentAttack', 'heal', 'self', 200)], fl: 'Kdor gleda v sonce, ne vidi tarče.', art: { obj: 'sonce' } }),
  Z('scit-svetlobe', 'Ščit svetlobe', 'redka', 'Svetloba', {
    fx: [fx('onOpponentAttack', 'buff', T('defender'), { atk: 800, def: 800 }, { duration: 'turn' })], fl: 'Svetloba ne napada. Svetloba zdrži.', art: { obj: 'scit' } }),
  Z('senca-zanka', 'Senčna zanka', 'redka', 'Senca', {
    fx: [fx('onOpponentSummon', 'destroy', T('summoned'), null, { condition: { minLevel: 6 } })], fl: 'Večja ko je senca, trdneje se zadrgne.', art: { obj: 'zanka' } }),
  Z('pajkova-mreza', 'Pajkova mreža', 'navadna', 'Senca', {
    fx: [fx('onOpponentAttack', 'negate'), fx('onOpponentAttack', 'position', T('attacker'), 'def')], fl: 'Kdor se ujame, ne pleše več.', art: { obj: 'mreza' } }),
  Z('vstajenje-iz-megle', 'Vstajenje iz megle', 'navadna', 'Senca', {
    fx: [fx('onOpponentAttack', 'revive', T('pozaba', 'own', 'strongest', { maxLevel: 3 }), 'def')], fl: 'Megla vrne, kar je vzela.', art: { obj: 'megla' } }),
  Z('zrcalo-resnice', 'Zrcalo resnice', 'redka', null, {
    fx: [fx('onOpponentAttack', 'destroy', T('attacker'))], fl: 'Pokaže napadalcu, kdo v resnici je.', art: { obj: 'ogledalo' } }),
  Z('verige', 'Verige', 'navadna', null, {
    fx: [fx('onOpponentSummon', 'stun', T('summoned'), 2)], fl: 'Kovane v kovačnici pod Storžičem.', art: { obj: 'verige' } }),
  Z('prazen-sod', 'Prazen sod', 'navadna', null, {
    fx: [fx('onOpponentSpell', 'damage', 'opponent', 600)], fl: 'Prazen sod najbolj grmi.', art: { obj: 'sod' } }),
];
