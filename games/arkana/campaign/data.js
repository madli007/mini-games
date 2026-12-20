/* =====================================================================
   ARKANA — kampanja »Dežela arkan«: pokrajine, vozlišča, nasprotniki, decki, dialogi, pravila pokrajin.
   En vir resnice: UI (campaign/map.js, game.js), simulacija (tests/arkana-sim.js) in strežnik
   (tools/arkana-sql.mjs → konfiguracija 'campaign' v supabase/games/arkana.sql: odklepanje in nagrade).

   Vozlišča (kind):
     duel     nasprotnik (4 na pokrajino, linearno) ali šef (boss: true) — 3 zvezdice
     izziv    neobvezen dvoboj z omejitvijo decka (odklenejo ga zvezdice)
     chest    skrinja (odklenejo jo zvezdice pokrajine): paketki ali prah
     merchant trgovec: vsak dan ena ponudba karte (izbere jo strežnik)
   Zvezdice so bitna maska: 1 = zmaga, 2 = zmaga z vsaj `stars.vit` vitalnosti, 4 = dodatni pogoj `stars.extra`.
   Osebnosti bota: bot/bot.js PERSONAS. Pravila pokrajin: rules.field (engine/vocab.js checkRules) in rules.vitBy.
   ===================================================================== */
import { PRESETS } from '../decks/presets.js';

const preset = id => PRESETS.find(p => p.id === id).cards;
/** Deck iz predloge s spremembami ({ karta: ±n }). */
function D(base, delta = {}) {
  const out = { ...(base ? preset(base) : {}) };
  for (const [id, n] of Object.entries(delta)) {
    out[id] = (out[id] || 0) + n;
    if (out[id] <= 0) delete out[id];
  }
  return out;
}

/** Dodatni pogoji tretje zvezdice (besedilo za UI; izračun v campaign/logic.js). */
export const EXTRA = {
  noSpells: () => 'zmaga brez urokov',
  noTraps: () => 'zmaga brez zank',
  noTribute: () => 'zmaga brez daritev',
  ownDeck: () => 'zmaga z deckom iz zbirke (ne prednastavljenim)',
  turns: n => `zmaga v ${n} potezah ali manj`,
  bigSummon: n => `prikliči bitje ravni ${n} ali več in zmagaj`,
};

/** Omejitve decka (izzivi). */
export const RESTRICT = {
  maxLevel: n => `samo bitja ravni ${n} ali manj`,
  oneElement: () => 'samo karte enega elementa (in nevtralne)',
  noUltra: () => 'brez ultra redkih kart',
};

export const PERSONA_ICON = { agresiven: '⚔', previden: '🛡', zankar: '🕸', kombo: '🐉', kaoticen: '🌀', uravnotezen: '⚖' };

export const REGIONS = [
  { id: 'pohorje', n: 1, name: 'Pohorski gozd', element: 'Zemlja', icon: '🌲', theme: 'gozd',
    desc: 'Temne smreke, škratji rovi in steze, ki se ponoči premikajo. Tu se začne vsaka pot.' },
  { id: 'barje', n: 2, name: 'Ljubljansko barje', element: 'Voda', icon: '🌫️', theme: 'barje',
    desc: 'Megla, kolišča in šota, ki pogoltne neprevidne. Pravijo, da v globini spi zmaj.' },
  { id: 'kras', n: 3, name: 'Kras', element: 'Zrak', icon: '🌬️', theme: 'kras',
    desc: 'Burja, vrtače in jame brez dna. Kar ne odnese veter, skrijejo podzemne reke.' },
  { id: 'triglav', n: 4, name: 'Triglavsko pogorje', element: 'Svetloba', icon: '⛰️', theme: 'gore',
    desc: 'Ostri grebeni, zlati rogovi in sonce, ki peče skozi led. Gore ne odpuščajo.' },
  { id: 'morin', n: 5, name: 'Morin grad', element: 'Senca', icon: '🏰', theme: 'grad',
    desc: 'Grad večne zime na robu sveta. Tu kraljuje Morana in čaka, da se vrne tema.' },
  { id: 'slivnica', n: 6, name: 'Slivnica in jezero', element: 'Senca', icon: '🧙', theme: 'jezero', set: 'mrak',
    desc: 'Cerkniško jezero pride in gre, kadar hoče. Nad njim se na Slivnici zbirajo coprnice — in Morana jih ni povabila.' },
];

/* Nagrade po pokrajini n (1–6) — strežnik jih bere iz konfiguracije, ki nastane iz teh vozlišč. */
const firstIskre = n => 15 + 5 * n;           // 20 … 45 ✦ (šef 80 ✦)
const starIskre = n => 3 + n;                 // 4 … 9 ✦ za vsako novo dodatno zvezdico
const replayIskre = (n, boss) => 2 + n + (boss ? 2 : 0);   // 3 … 10 ✦ (največ 10 nagrajenih ponovitev na dan)

function duel(region, order, o) {
  const R = REGIONS.find(r => r.id === region);
  const boss = !!o.boss;
  return {
    id: boss ? `${region}-sef` : `${region}-${order}`, kind: 'duel', region, order, boss,
    name: o.name, title: o.title || '', rod: o.rod, element: o.element || R.element, art: o.art || {},
    desc: o.desc, persona: o.persona, level: o.level, random: o.random ?? null, reply: o.reply ?? null,
    deck: o.deck, rules: o.rules || null, ruleText: o.ruleText || null, restrict: o.restrict || null,
    stars: o.stars, dialog: o.dialog,
    reward: { iskre: boss ? 80 : firstIskre(R.n), packs: o.packs ?? (boss ? 2 : 0), cards: o.cards || [] },
    starReward: starIskre(R.n), replay: replayIskre(R.n, boss),
    req: o.req,
  };
}
const side = (region, kind, o) => ({ id: `${region}-${o.key || kind}`, kind, region, name: o.name, desc: o.desc, req: o.req, reward: o.reward || null, ...(o.extra || {}) });

/* ------------------------------------------------------------------ vozlišča */
export const NODES = [
  /* ============================ 1. POHORSKI GOZD (Zemlja) ============================ */
  duel('pohorje', 1, {
    name: 'Škrat Pikec', title: 'varuh prve steze', rod: 'Škrat', art: { c: '#7a5a32', a: '#ffd36b', x: ['kapa', 'luc'] },
    desc: 'Najmlajši škrat Pohorja. Vsakemu popotniku zastavi isto uganko — in vsakemu pove odgovor.',
    persona: 'previden', level: 'vajenec',
    deck: D('pohorski-skrati', { 'peter-klepec': -1, 'gorski-velikan': -1, 'speci-kralj': -1, 'zemeljski-plaz': -2, 'medvedja-jama': -1, 'jazbec-varuh': 1, 'kamniti-moz': 1, 'skratov-zaklad': 2, 'carobni-napoj': 1, 'studenec-zivljenja': 1 }),
    stars: { vit: 2000, extra: ['turns', 12] },
    dialog: { intro: 'Hej, popotnik! Kdor hoče čez Pohorje, mora najprej mimo mene. Pa brez strahu, nisem hud.', tribute: 'Oho, daritev! Tega me še niso naučili.', win: 'Uh, pa sem mislil, da poznam vse bližnjice. Pojdi, steza je tvoja.', lose: 'Hihi! Vrni se, ko boš bolje poznal gozd.' },
    req: { nodes: [] },
  }),
  duel('pohorje', 2, {
    name: 'Medvedka Mrmra', title: 'gospodarica malin', rod: 'Zver', art: { c: '#5a3d2a', a: '#e0a070', x: [] },
    desc: 'Ne mara tistih, ki trgajo njene maline. Ne mara niti tistih, ki jih ne trgajo.',
    persona: 'agresiven', level: 'vajenec',
    deck: { 'medved-s-sneznika': 3, 'ognjeni-lisjak': 3, 'rudarski-skrat': 2, 'jazbec-varuh': 2, 'ognjeni-petelin': 3, 'kurentov-plesalec': 2, 'plamenski-skrat': 2, 'iskrica': 2, 'skrat-z-lucko': 2, 'kamniti-moz': 1, 'ognjeni-dih': 2, 'zlatorogov-rog': 2, 'kurentov-ples': 1, 'kamniti-zid': 2, 'iskre-v-slami': 1 },
    stars: { vit: 2000, extra: ['noSpells'] },
    dialog: { intro: 'Mrrr! Kdo stopa po moji jasi? Pokaži, kaj imaš, preden te pošljem nazaj v dolino!', tribute: 'Mrrr, žrtvuješ prijatelje? Grrrdo.', win: 'Mrrr … dobro, dobro. Vzemi si eno malino. Samo eno!', lose: 'Ha! Gozd je moj, maline so moje!' },
    req: { nodes: ['pohorje-1'] },
  }),
  duel('pohorje', 3, {
    name: 'Smolar Jaka', title: 'ki kuha smolo pod Rogljo', rod: 'Junak', art: { c: '#4f6b3a', a: '#e0c08a', x: ['brada'] },
    desc: 'Potrpežljiv kot smola, ki se cedi iz smreke. Čaka, čaka … in potem pride velikan.',
    persona: 'kombo', level: 'vajenec', random: 0.18,
    deck: D('pohorski-skrati', { 'speci-kralj': -1, 'verige': -2, 'kamnita-koza': -1, 'jazbec-varuh': 1, 'kamniti-moz': 1, 'carobni-napoj': 1, 'skratov-zaklad': 1 }),
    stars: { vit: 1800, extra: ['ownDeck'] }, cards: ['gorski-velikan'],
    dialog: { intro: 'Počasi, počasi. Smola ne teče hitreje, če jo priganjaš. Sedi in igraj.', tribute: 'No vidiš — iz malega zraste veliko.', win: 'Hm. Prehitel si me. Vzemi tega velikana, meni je itak predolgo spal.', lose: 'Kdor čaka, dočaka. Si videl?' },
    req: { nodes: ['pohorje-2'] },
  }),
  duel('pohorje', 4, {
    name: 'Vila Pohorka', title: 'z jezera pod Črnim vrhom', rod: 'Vila', element: 'Svetloba', art: { c: '#9fd8a8', a: '#fff3c4', x: ['krila', 'zvezda'] },
    desc: 'Pleše na Lovrenških jezerih in spleta zanke iz megle. Nasmeh ima lep, karte pa nevarne.',
    persona: 'zankar', level: 'vajenec', random: 0.15,
    deck: { 'svetlobna-vila': 3, 'rudarski-skrat': 3, 'soncni-sokol': 2, 'perkmandeljc': 2, 'skrat-z-lucko': 2, 'kamniti-moz': 2, 'bela-zena': 2, 'beli-konj': 2, 'medved-s-sneznika': 2, 'blescava': 2, 'kamniti-zid': 2, 'medvedja-jama': 2, 'verige': 2, 'studenec-zivljenja': 1, 'svetli-scit': 1 },
    stars: { vit: 2000, extra: ['noTraps'] }, packs: 1,
    dialog: { intro: 'Pazi, kam stopiš, dragi moj. Vsak kamen na jezeru ni kamen.', tribute: 'Tako velika žrtev za tako majhno vilo?', win: 'Ah, ujel si mojo zanko in me zvezal z njo. Lepo plešeš.', lose: 'Kdo bi si mislil — pa sem le malo pomežiknila.' },
    req: { nodes: ['pohorje-3'] },
  }),
  duel('pohorje', 5, {
    boss: true, name: 'Škratji kralj', title: 'gospodar Pohorja', rod: 'Škrat', art: { c: '#8a3b2f', a: '#ffd54a', x: ['krona', 'brada', 'luc'] },
    desc: 'Pod Pohorjem ima rove do Drave in zaklade do kolen. Kdor ga premaga, dobi njegovo krono.',
    persona: 'previden', level: 'vesc', random: 0.08,
    deck: D('pohorski-skrati', { 'jazbec-varuh': -2, 'skrat-z-lucko': -2, 'gorski-velikan': 1, 'peter-klepec': 1, 'pohorska-krona': 1, 'zemeljski-plaz': 1 }),
    rules: { field: { auras: [{ filter: { element: 'Zemlja' }, def: 300 }] } },
    ruleText: 'Stari gozd: vsa bitja Zemlje (obeh igralcev) imajo +300 OBR.',
    stars: { vit: 1500, extra: ['turns', 16] }, cards: ['pohorska-krona'],
    dialog: { intro: 'Na kolena pred kraljem Pohorja! Moji škratje so mi povedali o tebi … nič dobrega.', tribute: 'Daritev v mojem gozdu? Korenine si bodo zapomnile.', win: 'Nemogoče! … Dobro. Krona je tvoja. Pazi nanjo — teža je večja, kot se zdi.', lose: 'Gozd je star, popotnik. Starejši od tvojih trikov.' },
    req: { nodes: ['pohorje-4'] },
  }),
  side('pohorje', 'merchant', { key: 'trgovec', name: 'Glažutar Miha', desc: 'Pihal je steklo za cesarja, zdaj pa prodaja karte. Vsak dan ima nekaj novega.', req: { nodes: ['pohorje-1'] } }),
  side('pohorje', 'chest', { key: 'skrinja', name: 'Škratja skrinja', desc: 'Odpre jo 8 zvezdic Pohorskega gozda.', req: { stars: { region: 'pohorje', n: 8 } }, reward: { packs: 1, iskre: 30 } }),

  /* ============================ 2. LJUBLJANSKO BARJE (Voda / Senca) ============================ */
  duel('barje', 1, {
    name: 'Koliščar Bor', title: 'ki ribari z brvi', rod: 'Junak', art: { c: '#6b5a3a', a: '#8fe3ff', x: ['sulica'] },
    desc: 'Njegova hiša stoji na kolih že pet tisoč let. Nikamor se mu ne mudi.',
    persona: 'previden', level: 'vesc', random: 0.14,
    deck: D('globine-ljubljanice', { 'povodni-moz': -1, 'ledeni-velikan': -1, 'kacja-kraljica': -1, 'rakec-iz-potoka': 1, 'vodna-vila': 1, 'carobni-napoj': 1 }),
    stars: { vit: 2000, extra: ['noSpells'] },
    dialog: { intro: 'Brv sem dvignil, ko sem te zagledal. Če hočeš čez, boš moral igrati.', tribute: 'Tudi kole zabijaš globoko, ne?', win: 'Spuščam brv. Pazi na meglo — zunaj kolišča ni nobenih poti.', lose: 'Voda je mirna, jaz tudi. Pridi spet.' },
    req: { nodes: ['pohorje-sef'] },
  }),
  duel('barje', 2, {
    name: 'Vešča Zalka', title: 'nabiralka šote', rod: 'Vila', element: 'Senca', art: { c: '#3a2f4f', a: '#c9a0ff', x: ['tancica'] },
    desc: 'Pobira šoto in sanje. Šoto prodaja, sanje pa obdrži.',
    persona: 'zankar', level: 'vesc', random: 0.12,
    deck: D('nocna-mora', { 'trot': -1, 'pesoglavec': -1, 'hudi-duh-ursljegore': -1, 'pajkova-mreza': 1, 'verige': 2 }),
    stars: { vit: 1800, extra: ['turns', 14] }, cards: ['klic-iz-pozabe'],
    dialog: { intro: 'Ššš … slišiš? Tu pod šoto nekdo sanja. Mogoče ti.', tribute: 'Mmm, daritev. Diši po starih sanjah.', win: 'Zbudil si se iz moje sanje. Redki to zmorejo.', lose: 'Spi, popotnik. Barje te bo zibalo.' },
    req: { nodes: ['barje-1'] },
  }),
  duel('barje', 3, {
    name: 'Povodna deklica Lina', title: 'iz Ljubljanice', rod: 'Vodni', art: { c: '#4fa8c8', a: '#e9fbff', x: ['plavuti', 'krona'] },
    desc: 'Nikoli ne veš, ali bo zapela ali te potegnila v vodo. Pogosto ne ve niti sama.',
    persona: 'kaoticen', level: 'vesc',
    deck: { 'vodna-vila': 3, 'vidra-s-krke': 3, 'vodomec': 3, 'lastovka': 2, 'vila-z-nanosa': 2, 'bistriski-povodnjak': 2, 'duh-jezera': 2, 'veternica': 2, 'kacja-kraljica': 1, 'plima': 2, 'krila-vetra': 2, 'burja': 1, 'vrtinec': 2, 'poplava': 2, 'protiveter': 1 },
    stars: { vit: 2000, extra: ['noTribute'] },
    dialog: { intro: 'Hihi, plešiva! Ali pa ne. Ali pa vseeno. Kaj misliš?', tribute: 'Ojoj, kam je šel? Pod vodo?', win: 'Joj, zmagal si! Ali sem jaz? Ne, ti si. Hihi.', lose: 'Splash! Spet sem zmagala, sploh ne vem kako.' },
    req: { nodes: ['barje-2'] },
  }),
  duel('barje', 4, {
    name: 'Črni mlinar', title: 'z mlina na Ižici', rod: 'Junak', element: 'Senca', art: { c: '#2a2433', a: '#ff6a3d', x: ['rogovi'] },
    desc: 'Melje moko ponoči, ko kolo poganja nekdo, ki ga nihče ne vidi.',
    persona: 'agresiven', level: 'vesc', random: 0.08,
    deck: D('nocna-mora', { 'nocna-vesca': -2, 'grobni-duh': -1, 'vstajenje-iz-megle': -1, 'ognjeni-lisjak': 2, 'ognjeni-dih': 2 }),
    stars: { vit: 1500, extra: ['ownDeck'] },
    dialog: { intro: 'Kolo se vrti, moka se melje. Danes zmeljem tebe!', tribute: 'Ha! Še eno zrno v mlin!', win: 'Kolo je obstalo … Prvič po sto letih. Pojdi, preden se spet zavrti.', lose: 'Vse se zmelje. Vse.' },
    req: { nodes: ['barje-3'] },
  }),
  duel('barje', 5, {
    boss: true, name: 'Barjanski zmaj', title: 'ki spi pod barjem', rod: 'Zmaj', art: { c: '#3b6e5a', a: '#b8f0d0', x: ['krila', 'rep', 'plavuti'] },
    desc: 'Argonavti so ga premagali. Tako vsaj pravijo Argonavti. Zmaj pravi drugače.',
    persona: 'kombo', level: 'vesc',
    deck: D('globine-ljubljanice', { 'vidra-s-krke': -1, 'kamniti-zid': -1, 'rakec-iz-potoka': -1, 'jutranja-megla': -1, 'barjanski-zmaj': 1, 'kolisce': 2, 'ledeni-velikan': 1 }),
    rules: { field: { onTurnStart: [{ action: 'damage', who: 'active', amount: 100 }] } },
    ruleText: 'Barjanska megla: na začetku vsake poteze igralec na potezi izgubi 100 vitalnosti.',
    stars: { vit: 1500, extra: ['noSpells'] }, cards: ['barjanski-zmaj', 'kolisce'],
    dialog: { intro: 'Kdo me budi? Tri tisoč let sem sanjal o tišini, potem prideš ti.', tribute: 'Daruješ? Megla vzame vse, kar daruješ.', win: 'Hmmm. Ne Jazon ne ti me nista premagala — samo utrudila sta me. Vzemi moj lusk in odidi.', lose: 'Megla je moja odeja. Spi z mano.' },
    req: { nodes: ['barje-4'] },
  }),
  side('barje', 'izziv', {
    key: 'izziv', name: 'Megla nad Ižico', desc: 'Vešča Zalka te čaka v najgostejši megli. Velikih bitij tja ne moreš vzeti.',
    req: { nodes: ['barje-2'], stars: { region: 'barje', n: 4 } },
    extra: { duel: { persona: 'zankar', level: 'vesc', name: 'Vešča Zalka', rod: 'Vila', element: 'Senca', art: { c: '#3a2f4f', a: '#c9a0ff', x: ['tancica', 'zvezda'] },
      deck: D('nocna-mora', { 'trot': -1, 'pesoglavec': -1, 'hudi-duh-ursljegore': -1, 'pajkova-mreza': 1, 'verige': 2 }),
      restrict: { maxLevel: 4 }, stars: { vit: 2000, extra: ['noTraps'] },
      dialog: { intro: 'V megli so velikani nerodni. Pridi brez njih.', tribute: 'Daritev? Tukaj ni nikogar, ki bi jo slišal.', win: 'Megla se dviga. Res znaš videti v temi.', lose: 'Izgubil si se. V megli se vsi.' } } },
    reward: { iskre: 40, packs: 1 },
  }),
  side('barje', 'chest', { key: 'skrinja', name: 'Potopljen čoln', desc: 'Odpre ga 8 zvezdic Ljubljanskega barja.', req: { stars: { region: 'barje', n: 8 } }, reward: { prah: 300, iskre: 30 } }),

  /* ============================ 3. KRAS (Zrak) ============================ */
  duel('kras', 1, {
    name: 'Kraški pastir Tone', title: 'z gmajne', rod: 'Junak', art: { c: '#7a6a4a', a: '#cfe8ff', x: ['sulica'] },
    desc: 'Ovce mu odnese burja, on pa jih vedno najde. Ve, kam piha veter.',
    persona: 'agresiven', level: 'vesc', random: 0.08,
    deck: D('vetrovi-nanosa', { 'vetrni-zmaj': -1, 'zlati-ptic': -1, 'vedomec': -1, 'ognjeni-lisjak': 2, 'ognjeni-petelin': 1 }),
    stars: { vit: 2000, extra: ['turns', 12] },
    dialog: { intro: 'Burja piha od Nanosa. Če te ne odnese ona, te bom jaz!', tribute: 'Hoj, to je bil dober oven!', win: 'Uh, kot bi me zaneslo v vrtačo. Dober si.', lose: 'Veter je na moji strani, prijatelj.' },
    req: { nodes: ['barje-sef'] },
  }),
  duel('kras', 2, {
    name: 'Burjač', title: 'duh, ki nosi burjo', rod: 'Duh', art: { c: '#b8d8f0', a: '#ffffff', x: ['krila'] },
    desc: 'Nihče ne ve, ali piha zato, ker je jezen, ali zato, ker se mu dolgočasi.',
    persona: 'kaoticen', level: 'vesc',
    deck: D('vetrovi-nanosa', {}),
    stars: { vit: 1800, extra: ['noTraps'] }, cards: ['zlati-ptic'],
    dialog: { intro: 'Vuuuuu! Kam boš? Sem? Tja? Nikamor!', tribute: 'Vuuu, odpihnil ga je!', win: 'Uff … utihnil sem. Za danes.', lose: 'VUUUUU! Odneslo te je!' },
    req: { nodes: ['kras-1'] },
  }),
  duel('kras', 3, {
    name: 'Človeška ribica Proteja', title: 'iz Postojnske jame', rod: 'Vodni', element: 'Voda', art: { c: '#f0c8c0', a: '#ffe8e0', x: ['plavuti'] },
    desc: 'Sto let lahko čaka brez hrane. Tudi s tvojo potezo ne bo hitela.',
    persona: 'previden', level: 'vesc',
    deck: D('globine-ljubljanice', { 'vodomec': -2, 'jutranja-megla': -1, 'rakec-iz-potoka': 1, 'kamniti-moz': 2 }),
    stars: { vit: 2000, extra: ['noTribute'] },
    dialog: { intro: '… … … (Proteja te gleda brez oči. Nekako ve, kje si.)', tribute: '… (Rahlo zamigne z repom.)', win: '… (Počasi se umakne v temo. Pustila ti je prehod.)', lose: '… (Čaka. Še sto let, če bo treba.)' },
    req: { nodes: ['kras-2'] },
  }),
  duel('kras', 4, {
    name: 'Jamska vila Škocjanka', title: 'iz Škocjanskih jam', rod: 'Vila', art: { c: '#8fb0d8', a: '#fff7e0', x: ['krila', 'zvezda'] },
    desc: 'Njena dvorana je večja od katedrale. Njene zanke so globlje od Reke.',
    persona: 'zankar', level: 'vesc',
    deck: D('vetrovi-nanosa', { 'lastovka': -1, 'sraka-tatica': -1, 'duh-burje': -1, 'vrtinec-misli': -1, 'vetrna-past': 1, 'protiveter': 1, 'zrcalo-resnice': 2 }),
    stars: { vit: 1800, extra: ['ownDeck'] },
    dialog: { intro: 'Slišiš Reko pod nama? Tja padejo vsi, ki stopijo narobe.', tribute: 'Daritev odmeva v jami … sedemkrat.', win: 'Našel si pot skozi mojo jamo. Malokdo pride ven.', lose: 'Odmev bo ostal. Ti ne.' },
    req: { nodes: ['kras-3'] },
  }),
  duel('kras', 5, {
    boss: true, name: 'Erazem Predjamski', title: 'vitez iz gradu v skali', rod: 'Junak', art: { c: '#5a5a6a', a: '#ffcf5a', x: ['sulica', 'scit'] },
    desc: 'Leto dni je zdržal obleganje cesarske vojske. Skrivni rov, češnje iz Vipave in zanke na vsakem koraku.',
    persona: 'zankar', level: 'mojster', reply: false, random: 0.12,
    deck: D('vetrovi-nanosa', { 'lastovka': -1, 'prazen-sod': -1, 'predjamski-grad': 1, 'vetrna-past': 1 }),
    rules: { vitBy: [4000, 5000], field: { onTurnStart: [{ action: 'draw', who: 'active', amount: 1, from: 3 }] } },
    ruleText: 'Burja raznaša karte: od 3. poteze vsak igralec na začetku poteze vleče eno karto več. Erazem v svojem gradu začne s 5000 vitalnosti.',
    stars: { vit: 1500, extra: ['turns', 15] }, cards: ['predjamski-grad'],
    dialog: { intro: 'Cesarjevi so me oblegali leto in dan. Misliš, da me boš ti v enem dvoboju?', tribute: 'Daritev, pravi vitez! Ampak moj grad ima več vrat, kot si misliš.', win: 'Zadel si me tam, kjer je zid najtanjši. Grad je tvoj — pazi na skrivni rov.', lose: 'Češnje iz Vipave so sladke. Hočeš eno, preden odideš?' },
    req: { nodes: ['kras-4'] },
  }),
  side('kras', 'merchant', { key: 'trgovec', name: 'Teranar Lojze', desc: 'Za kozarček terana ti pove vse kraške skrivnosti. Za iskre ti proda karto.', req: { nodes: ['kras-1'] } }),
  side('kras', 'izziv', {
    key: 'izziv', name: 'Vrtača brez dna', desc: 'Burjač ti v vrtači dovoli le karte enega elementa.',
    req: { nodes: ['kras-2'], stars: { region: 'kras', n: 4 } },
    extra: { duel: { persona: 'kaoticen', level: 'vesc', name: 'Burjač', rod: 'Duh', element: 'Zrak', art: { c: '#b8d8f0', a: '#ffffff', x: ['krila', 'zvezda'] },
      deck: D('vetrovi-nanosa', { 'lastovka': -1, 'zrcalo-resnice': 1 }),
      restrict: { oneElement: true }, stars: { vit: 2000, extra: ['noTribute'] },
      dialog: { intro: 'V vrtači piha iz vseh smeri. Izberi eno in se je drži!', tribute: 'Vuu, globoko je padel!', win: 'Iz vrtače si splezal. Še nihče ni.', lose: 'Vrtača je globoka. Hihi, vuuu.' } } },
    reward: { iskre: 50, packs: 1 },
  }),
  side('kras', 'chest', { key: 'skrinja', name: 'Skrinja v jami', desc: 'Odpre jo 8 zvezdic Krasa.', req: { stars: { region: 'kras', n: 8 } }, reward: { packs: 1, iskre: 30 } }),

  /* ============================ 4. TRIGLAVSKO POGORJE (Svetloba / Ogenj) ============================ */
  duel('triglav', 1, {
    name: 'Trentar Andrej', title: 'vodnik pod Triglavom', rod: 'Junak', art: { c: '#5a6b7a', a: '#fff7e0', x: ['sulica'] },
    desc: 'Vsako steno pozna na pamet. Vsak dvoboj tudi.',
    persona: 'previden', level: 'mojster', random: 0.1,
    deck: D('straza-svita', {}),
    stars: { vit: 1800, extra: ['turns', 15] },
    dialog: { intro: 'Gora ni nikamor ušla že deset tisoč let. Ne mudi se nama.', tribute: 'Dobro varovanje, to. Vrv drži.', win: 'Prav si se navezal. Pot do vrha je odprta.', lose: 'Gora se ne zmoti. Ljudje se.' },
    req: { nodes: ['kras-sef'] },
  }),
  duel('triglav', 2, {
    name: 'Ajdovska deklica', title: 'velikanka iz Prisojnika', rod: 'Velikan', element: 'Zemlja', art: { c: '#8d8a80', a: '#e9d8b0', x: ['kamni'] },
    desc: 'Njen obraz je vklesan v steno. Ko se prebudi, se treseta Trenta in Vrata.',
    persona: 'kombo', level: 'mojster', random: 0.08,
    deck: D('pohorski-skrati', { 'jazbec-varuh': -2, 'gorski-velikan': 1, 'peter-klepec': 1 }),
    stars: { vit: 1500, extra: ['noSpells'] }, cards: ['zarja'],
    dialog: { intro: 'Kdo trka na mojo steno? Že sto let sem kamen. Daj, da se pretegnem.', tribute: 'Ko velikan vstane, mali padejo.', win: 'Spet bom kamen. A tvoje ime bom pomnila.', lose: 'Prisojnik je visok. Ti si bil majhen.' },
    req: { nodes: ['triglav-1'] },
  }),
  duel('triglav', 3, {
    name: 'Kresnica Mila', title: 'ki prižiga kresove', rod: 'Vila', element: 'Ogenj', art: { c: '#ff7a59', a: '#ffe08a', x: ['krila', 'plamen'] },
    desc: 'Na kresno noč prižge vse kresove od Bohinja do Kranjske Gore. Hitro.',
    persona: 'agresiven', level: 'mojster', random: 0.06,
    deck: D('kresni-ogenj', {}),
    stars: { vit: 1500, extra: ['noTribute'] },
    dialog: { intro: 'Plamen ne čaka! Hitro, hitro, preden ugasne!', tribute: 'Še več drv na ogenj!', win: 'Pfff … ugasnila sem. Do naslednjega kresa.', lose: 'Gori, gori, vse gori!' },
    req: { nodes: ['triglav-2'] },
  }),
  duel('triglav', 4, {
    name: 'Bela žena s Komne', title: 'varuhinja zlatih rogov', rod: 'Duh', element: 'Svetloba', art: { c: '#e8e8f4', a: '#ffd54a', x: ['tancica', 'soncni-sij'] },
    desc: 'Bele žene so pasle Zlatoroge, dokler ljudje niso postali pohlepni. Ona ni pozabila.',
    persona: 'zankar', level: 'mojster', random: 0.12,
    deck: D('straza-svita', { 'soncni-sokol': -2, 'studenec-zivljenja': -1, 'blescava': 1, 'scit-svetlobe': 1, 'verige': 1 }),
    stars: { vit: 1500, extra: ['ownDeck'] },
    dialog: { intro: 'Si prišel po zlati rog? Vsi pridejo po zlati rog.', tribute: 'Daritev … Vsaj ne streljaš na Zlatoroga.', win: 'Tvoje srce ni pohlepno. Pojdi do vrha.', lose: 'Rožice bodo zrasle tam, kjer si padel.' },
    req: { nodes: ['triglav-3'] },
  }),
  duel('triglav', 5, {
    boss: true, name: 'Zeleni lovec', title: 'ki je ustrelil Zlatoroga', rod: 'Junak', element: 'Ogenj', art: { c: '#3f6b2f', a: '#ffcf5a', x: ['sulica', 'rogovi'] },
    desc: 'Hotel je zlati rog in zaklad pod Bogatinom. Gora mu je vzela vse, razen jeze.',
    persona: 'agresiven', level: 'mojster',
    deck: D('kresni-ogenj', { 'iskrica': -2, 'plamenski-skrat': -1, 'kresna-vila': 1, 'zeleni-lovec': 1, 'zlatorogov-rog': 1 }),
    rules: { vitBy: [4000, 6000] },
    ruleText: 'Na vrhu Triglava: Zeleni lovec začne s 6000 vitalnosti.',
    stars: { vit: 1500, extra: ['turns', 16] }, cards: ['zeleni-lovec'],
    dialog: { intro: 'Še en, ki hoče zaklad? Zaklad je MOJ! Gora mi ga dolguje!', tribute: 'Daruj, kolikor hočeš — moja puška ne zgreši!', win: 'Rožice … spet rožice. Zakaj vedno rožice? … Vzemi mojo puško. Meni ne prinaša sreče.', lose: 'Na vrhu je prostora le za enega!' },
    req: { nodes: ['triglav-4'] },
  }),
  side('triglav', 'izziv', {
    key: 'izziv', name: 'Severna stena', desc: 'Trentar Andrej te vodi čez steno. Le z enim elementom in brez ultra redkih kart.',
    req: { nodes: ['triglav-2'], stars: { region: 'triglav', n: 4 } },
    extra: { duel: { persona: 'previden', level: 'mojster', name: 'Trentar Andrej', rod: 'Junak', element: 'Svetloba', art: { c: '#5a6b7a', a: '#fff7e0', x: ['sulica', 'zvezda'] },
      deck: D('straza-svita', { 'zlatorog': -1, 'scit-svetlobe': 1 }),
      restrict: { oneElement: true, noUltra: true }, stars: { vit: 1500, extra: ['turns', 15] },
      dialog: { intro: 'Severna stena ne mara prtljage. Vzemi samo to, kar res potrebuješ.', tribute: 'Previdno! Vsak klin šteje.', win: 'Stena je tvoja. Malokdo jo prepleza v enem dnevu.', lose: 'Stena je zmagala. Kot vedno.' } } },
    reward: { iskre: 60, packs: 1 },
  }),
  side('triglav', 'chest', { key: 'skrinja', name: 'Zaklad pod Bogatinom', desc: 'Odpre ga 9 zvezdic Triglavskega pogorja.', req: { stars: { region: 'triglav', n: 9 } }, reward: { packs: 1, iskre: 40 } }),

  /* ============================ 5. MORIN GRAD (finale, Senca) ============================ */
  duel('morin', 1, {
    name: 'Volkodlak Rajko', title: 'čuvaj grajskega mostu', rod: 'Zver', art: { c: '#3a3040', a: '#ffcf5a', x: ['rep'] },
    desc: 'Podnevi je pek v vasi pod gradom. Ponoči … ne peče kruha.',
    persona: 'agresiven', level: 'mojster',
    deck: D('nocna-mora', { 'nocna-vesca': -2, 'ognjeni-lisjak': 2 }),
    rules: { field: { auras: [{ filter: { element: 'Senca' }, atk: 200 }] } }, ruleText: 'Mraz Morinega gradu: bitja Sence imajo +200 NAP.',
    stars: { vit: 1500, extra: ['turns', 14] },
    dialog: { intro: 'Auuuu! Luna je polna in jaz sem lačen!', tribute: 'Mmm, diši po daritvi … Auuu!', win: 'Grrr … jutro prihaja. Pojdi čez most, dokler sem še pek.', lose: 'Auuuuu! Polna luna, polna skleda!' },
    req: { nodes: ['triglav-sef'] },
  }),
  duel('morin', 2, {
    name: 'Grobni čuvaj', title: 'iz grajske kripte', rod: 'Duh', art: { c: '#4a4a5a', a: '#9be8ff', x: ['luc'] },
    desc: 'Šteje kosti v kripti. Vedno mu ena manjka.',
    persona: 'previden', level: 'mojster',
    deck: D('nocna-mora', { 'volkodlak': -2, 'crni-macek': -1, 'kamniti-zid': 2, 'vstajenje-iz-megle': 1 }),
    rules: { field: { auras: [{ filter: { element: 'Senca' }, atk: 200 }] } }, ruleText: 'Mraz Morinega gradu: bitja Sence imajo +200 NAP.',
    stars: { vit: 1500, extra: ['noSpells'] },
    dialog: { intro: 'Ena, dve, tri … Ti si štirinajst tisoč tristo dvaindvajset.', tribute: 'Še ena kost za mojo zbirko.', win: 'Zdaj mi spet ena manjka. Tvoja.', lose: 'Štirinajst tisoč tristo dvaindvajset. Popolno.' },
    req: { nodes: ['morin-1'] },
  }),
  duel('morin', 3, {
    name: 'Vedomec Mrak', title: 'ki hodi po sanjah', rod: 'Duh', element: 'Zrak', art: { c: '#4a3a6a', a: '#c9a0ff', x: ['krila', 'zvezda'] },
    desc: 'Rojen z zobmi, hodi po tujih sanjah in se bojuje z vetrovi. Nikoli ne veš, iz katere smeri pride.',
    persona: 'kaoticen', level: 'mojster',
    deck: { 'nocni-skrat': 3, 'crni-macek': 3, 'mora': 2, 'volkodlak': 2, 'duh-burje': 3, 'orel-s-triglava': 2, 'vila-z-nanosa': 2, 'vedomec': 1, 'pesoglavec': 1, 'hudi-duh-ursljegore': 1, 'burja': 2, 'temni-obred': 2, 'prekletstvo': 2, 'senca-zanka': 2, 'protiveter': 2 },
    rules: { field: { auras: [{ filter: { element: 'Senca' }, atk: 200 }] } }, ruleText: 'Mraz Morinega gradu: bitja Sence imajo +200 NAP.',
    stars: { vit: 1500, extra: ['noTribute'] }, cards: ['pesoglavec'],
    dialog: { intro: 'Sanjal sem te. V sanjah si izgubil. Poglejva, ali so bile sanje resnične.', tribute: 'V sanjah daritve nič ne stanejo …', win: 'Prebudil si se. Prehitro.', lose: 'Kot v sanjah. Točno tako.' },
    req: { nodes: ['morin-2'] },
  }),
  duel('morin', 4, {
    name: 'Kralj Matjaž', title: 'ki spi pod Peco', rod: 'Junak', element: 'Svetloba', art: { c: '#c9a04a', a: '#fff7e0', x: ['krona', 'brada', 'mec'] },
    desc: 'Brada mu je devetkrat obrasla mizo. Ko zraste desetič, vstane. Morana mu je pokradla sanje.',
    persona: 'kombo', level: 'mojster',
    deck: D('straza-svita', { 'soncni-sokol': -2, 'svetli-scit': -1, 'speci-kralj': 1, 'gorski-velikan': 1, 'kamniti-moz': 1 }),
    stars: { vit: 1500, extra: ['ownDeck'] },
    dialog: { intro: 'Kdo me budi? Je že čas? … Ne, ni še. Ampak dvoboj bo, to pa.', tribute: 'Moja vojska vstaja!', win: 'Še ni čas, vem. Pojdi do Morane in ji povej, da kralj Matjaž še spi — a ne več dolgo.', lose: 'Spim, a ne trdno. Nikoli trdno.' },
    req: { nodes: ['morin-3'] },
  }),
  duel('morin', 5, {
    boss: true, name: 'Morana', title: 'gospa zime', rod: 'Duh', art: { c: '#2a3550', a: '#cfe8ff', x: ['krona', 'kristali'] },
    desc: 'Vsako pomlad jo utopijo v potoku. Vsako zimo se vrne. Letos se je vrnila za vedno.',
    persona: 'kombo', level: 'mojster',
    deck: D('nocna-mora', { 'nocna-vesca': -3, 'prekletstvo': -2, 'pajkova-mreza': -1, 'morana': 1, 'ledeni-dih': 2, 'pesoglavec': 1, 'hudi-duh-ursljegore': 1, 'zrcalo-resnice': 1 }),
    rules: { vitBy: [4000, 5000], field: { auras: [{ filter: { element: 'Senca' }, atk: 300 }], onDestroy: [{ action: 'damage', who: 'active', amount: 200 }] } },
    ruleText: 'Večna zima: Morana začne s 5000 vitalnosti, bitja Sence imajo +300 NAP, ob uničenju bitja njegov lastnik izgubi 200 vitalnosti.',
    stars: { vit: 1000, extra: ['turns', 18] }, cards: ['morana', 'ledeni-dih'],
    dialog: { intro: 'Prišel si skozi gozd, barje, burjo in gore. Lepo. Tu se vse konča — v snegu.', tribute: 'Daruj, daruj. Zima vzame vse in ne vrne ničesar.', win: 'Pomlad … Spet pomlad. Utopi me v potoku, če moraš. Vrnila se bom. Vedno se vrnem.', lose: 'Sneg pokrije vse sledi. Tudi tvoje.' },
    req: { nodes: ['morin-4'] },
  }),
  side('morin', 'chest', { key: 'skrinja', name: 'Moranina skrinja', desc: 'Odpre jo 9 zvezdic Morinega gradu.', req: { stars: { region: 'morin', n: 9 } }, reward: { packs: 1, prah: 400 } }),

  /* ============================ 6. SLIVNICA IN JEZERO (2. komplet »Mrak nad Barjem«) ============================ */
  duel('slivnica', 1, {
    name: 'Ribič Drago', title: 'z Otoka na Cerkniškem jezeru', rod: 'Junak', element: 'Voda', art: { c: '#3f5a6a', a: '#d8b46a', x: ['brada', 'sulica'] },
    desc: 'Spomladi tu lovi ščuke, poleti kosi travo. Na istem mestu.',
    persona: 'previden', level: 'mojster', random: 0.1,
    deck: D('globine-ljubljanice', { 'vidra-s-krke': -1, 'rakec-iz-potoka': -1, 'ledeni-velikan': -1, 'som-iz-ljubljanice': 1, 'gospodar-jezera': 1, 'mostiscar': 1 }),
    rules: { field: { auras: [{ filter: { element: 'Voda' }, def: 300 }] } }, ruleText: 'Jezero prihaja: bitja Vode (obeh igralcev) imajo +300 OBR.',
    stars: { vit: 1500, extra: ['turns', 16] },
    dialog: { intro: 'Danes je jezero. Jutri ga mogoče ne bo. Hitro vrzi karto, preden odteče.', tribute: 'Veliko ribo loviš z veliko vabo.', win: 'Požiralniki so se odprli … in jaz sem ostal na suhem. Pojdi gor, na Slivnico. Če si upaš.', lose: 'Riba, ki je ušla, je bila vedno največja. Ti si bil srednji.' },
    req: { nodes: ['morin-sef'] },
  }),
  duel('slivnica', 2, {
    name: 'Polhar Jernej', title: 'iz snežniških gozdov', rod: 'Junak', element: 'Zemlja', art: { c: '#5a4630', a: '#8a6a3a', x: ['brada', 'luc'] },
    desc: 'Ponoči hodi po bukovih gozdovih s kapo iz polhovine. Trdi, da ga hrasti pozdravljajo po imenu.',
    persona: 'kombo', level: 'mojster', random: 0.05,
    deck: D('zivo-barje', {}),
    stars: { vit: 1500, extra: ['noSpells'] }, cards: ['hrast-starosta'],
    dialog: { intro: 'Pssst! Polhi spijo. Igrajva potiho … dokler se ne zbudijo.', tribute: 'Gozd nikoli ne pozabi, kdo mu je kaj dal.', win: 'Zdaj si jih zbudil. Vse. Hvala lepa. Vzemi hrasta, mene ne posluša več.', lose: 'Vidiš? Kdor zaspi, zamudi. Razen polhov.' },
    req: { nodes: ['slivnica-1'] },
  }),
  duel('slivnica', 3, {
    name: 'Coprnica Neža', title: 'ki se še uči leteti', rod: 'Coprnica', art: { c: '#5a3a7a', a: '#ff9ad8', x: ['metla'] },
    desc: 'Trikrat je padla v jezero in enkrat v kotel. Zdaj vadi na popotnikih.',
    persona: 'kaoticen', level: 'mojster',
    deck: D('coprniski-zbor', {}),
    stars: { vit: 1500, extra: ['noTribute'] },
    dialog: { intro: 'Pozor, pristajam! … Joj, oprosti. Si v redu? Super, potem pa igrajva!', tribute: 'Ooo, tega se še nismo učile!', win: 'Nič ne povej strini Uršuli! Prosim! Tja gor, za oblakom, pa ne skozi dimnik.', lose: 'Juhu! Prva zmaga, pri kateri nisem padla z metle!' },
    req: { nodes: ['slivnica-2'] },
  }),
  duel('slivnica', 4, {
    boss: true, name: 'Strina Uršula', title: 'ki vodi zbor na Slivnici', rod: 'Coprnica', art: { c: '#2a1a3a', a: '#b8f06a', x: ['luna', 'ogrlica'] },
    desc: 'Kadar se Slivnica pokrije z oblakom, Uršula meša točo. Pravi, da je samo juha.',
    persona: 'zankar', level: 'mojster',
    deck: D('coprniski-zbor', { 'krastaca-s-krima': -1, 'blodna-vesca': -1, 'volkodlak': -1, 'coprniska-jama': 1, 'pesoglavec': 1, 'coprnica-tocarica': 1 }),
    rules: { vitBy: [4000, 4500], field: { auras: [{ filter: { rod: 'Coprnica' }, atk: 100, def: 200 }] } },
    ruleText: 'Polnočni zbor: Uršula začne s 4500 vitalnosti, vse Coprnice (obeh igralcev) imajo +100 NAP in +200 OBR.',
    stars: { vit: 1000, extra: ['turns', 18] }, cards: ['coprniska-jama'],
    dialog: { intro: 'Torej ti si premagal Morano. Sedi, juha bo kmalu. Ne glej v kotel.', tribute: 'Pravilno. Vsaka dobra juha potrebuje žrtev.', win: 'No prav. Jama je tvoja, ampak kotel ostane meni. In vreme do nedelje tudi.', lose: 'Toča bo ob treh. Dežnik ti ne bo pomagal.' },
    req: { nodes: ['slivnica-3'] },
  }),
  side('slivnica', 'merchant', { key: 'trgovec', name: 'Krošnjar Matevž', desc: 'Od Cerknice do Vrhnike nosi karte, nogavice in govorice. Karte so najbolj zanesljive.', req: { nodes: ['slivnica-1'] } }),
  side('slivnica', 'chest', { key: 'skrinja', name: 'Skrinja na dnu jezera', desc: 'Ko jezero odteče, jo odpre 8 zvezdic Slivnice.', req: { stars: { region: 'slivnica', n: 8 } }, reward: { packs: 2, iskre: 40 } }),
];

/* izzivi: dvoboj + nagrada izziva (zvezdice in ponovitve kot pri nasprotniku pokrajine) */
for (const nd of NODES) {
  if (nd.kind !== 'izziv') continue;
  const R = REGIONS.find(r => r.id === nd.region);
  Object.assign(nd, nd.duel, { title: nd.name, name: nd.duel.name, challenge: nd.name, element: nd.duel.element || R.element, rules: nd.duel.rules || null, ruleText: null, boss: false,
    reward: { iskre: nd.reward.iskre, packs: nd.reward.packs | 0, cards: [] }, starReward: starIskre(R.n), replay: replayIskre(R.n, false), random: null });
  delete nd.duel;
}
/* trgovci: dnevna ponudba iz kart elementa pokrajine (redke in super), izbere jo strežnik iz datuma */
export const MERCHANT_PRICE = { redka: 150, super: 450 };

export const NODE = Object.fromEntries(NODES.map(n => [n.id, n]));
export const regionOf = id => REGIONS.find(r => r.id === id);
export const DUEL_KINDS = ['duel', 'izziv'];
export const isDuel = n => DUEL_KINDS.includes(n.kind);
