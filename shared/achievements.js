/* =====================================================================
   MINI GAMES — katalog dosežkov (čist modul, brez DOM-a)

   Edini vir naslovov, ikon in opisov dosežkov. Igre odklepajo s
   hub.unlock('ključ') — naslov in ikona se vzameta iz kataloga.
   Igre, ki dosežke kažejo v svojem meniju, uporabijo gameAch('<igra>').

   Nov dosežek: dodaj vrstico v ACHIEVEMENTS (game, key, title, desc, icon, cat).
   Test (tests/tests.js + tests/run-node.mjs) preveri, da so vsi literalni
   ključi iz klicev unlock('…') v games/ v katalogu.
   ===================================================================== */

/** Kategorije (vrstni red prikaza znotraj igre). */
export const CATS = {
  splosno: 'Splošno',
  napredek: 'Napredek',
  klasika: 'Klasika',
  nacini: 'Načini',
  nizi: 'Nizi',
  sezone: 'Sezone',
  mojstrstvo: 'Mojstrstvo',
  skakalnice: 'Skakalnice',
  sefi: 'Šefi',
  tekme: 'Tekme',
  pokali: 'Pokali',
  razcepi: 'Razcepi',
  kariera: 'Kariera',
  wizardi: 'Mini-wizardi',
  sreca: 'Sreča',
  zbiranje: 'Zbiranje',
  druzba: 'Družba',
  dnevno: 'Dnevni izziv',
  skrito: 'Skrito',
};
const CAT_ORDER = Object.keys(CATS);

/** Kratek zapis: [key, title, icon, desc, cat, extra?] */
const T = (game, rows) => rows.map(([key, title, icon, desc, cat, extra]) => ({ game, key, title, icon, desc, cat, ...(extra || {}) }));
const H = { hidden: true };

export const ACHIEVEMENTS = [
  ...T('hub', [
    ['pogled-nazaj', 'Pogled nazaj', '🎁', 'Oglej si letni povzetek »Tvoje leto« do konca (odklene značko Letnik).', 'splosno'],
  ]),
  ...T('reakcija', [
    ['pod-200', 'Pod 200 ms', '⚡', 'Krog, hitrejši od 200 ms.', 'mojstrstvo'],
    ['mirna-roka', 'Mirna roka', '🧘', 'Dnevni izziv brez prezgodnjega klika.', 'mojstrstvo'],
    ['bliskovit', 'Bliskovit', '🚀', 'Povprečje dnevnega izziva pod 250 ms.', 'mojstrstvo'],
    ['zmaga-mp', 'Najhitrejši v sobi', '👑', 'Zmaga v multiplayerju.', 'druzba'],
    ['druzabnez', 'Družabnež', '🎉', 'Odigraj dvoboj s 4 ali več igralci.', 'druzba'],
  ]),
  ...T('bozicni-pinball', [
    ['prvi-multiball', 'Darilni multiball', '🎁', 'Sproži multiball.', 'napredek'],
    ['super-jackpot', 'Zvezda na jelki', '⭐', 'Zadeni super jackpot.', 'napredek'],
    ['super-skill', 'Kepa v polno', '❄️', 'Zadeni super skill shot.', 'napredek'],
    ['combo-5', 'Combo ×5', '🛷', 'Poveži 5 strelov v combo.', 'mojstrstvo'],
    ['veriga-10', 'Snežna veriga ×10', '⛓️', 'Snežna veriga z 10 členi.', 'mojstrstvo'],
    ['vsi-nacini', 'Vseh 6 načinov v eni igri', '✉️', 'V eni igri odigraj vseh 6 načinov.', 'mojstrstvo'],
    ['mini-miklavzevo', 'Miklavževo', '🎅', 'Odigraj mini-wizard Miklavževo.', 'wizardi'],
    ['mini-svetivecer', 'Sveti večer', '🛷', 'Odigraj mini-wizard Sveti večer.', 'wizardi'],
    ['mini-sprejem', 'Novoletni sprejem', '🎄', 'Odigraj mini-wizard Novoletni sprejem.', 'wizardi'],
    ['polnoc', 'Polnoč — SREČNO!', '🎆', 'Pridi do Polnoči (glavni wizard).', 'wizardi'],
    ['koledar-24', 'Vseh 24 vratc koledarja', '📅', 'Odpri vseh 24 vratc koledarja na mizi.', 'wizardi'],
    ['zmesnjava', 'Božična zmešnjava (5 žogic)', '❄️', 'Sproži Božično zmešnjavo s 5 žogicami.', 'wizardi'],
  ]),
  ...T('ladjice', [
    ['prva-krv', 'Prva krv', '🩸', 'Prvi zadetek v igri ladjic.', 'napredek'],
    ['pogodbenik', 'Plačanec', '📜', 'Izpolni 10 pogodb (skupno).', 'napredek'],
    ['vsi-kapitani', 'Flota legend', '⚓', 'Zmagaj z vsakim kapitanom vsaj enkrat.', 'zbiranje'],
    ['admiral', 'Admiral', '🎖️', 'Premagaj AI na težavnosti Admiral.', 'mojstrstvo'],
    ['brez-praske', 'Brez praske', '🛡️', 'Zmagaj dvoboj brez izgubljene ladje.', 'mojstrstvo'],
    ['comeback', 'Vstajenje', '🫀', 'Zmagaj z le še eno preživelo ladjo.', 'mojstrstvo'],
    ['torpedist', 'Torpedist', '🚀', 'Potopi ladjo z enim torpedom.', 'mojstrstvo'],
    ['vaba', 'Nasedli so', '🎈', 'Nasprotnik zadene tvojo vabo.', 'mojstrstvo'],
    ['snajper', 'Snajper', '🎯', 'Dnevni izziv v največ 30 strelih.', 'dnevno'],
    ['royale', 'Kralj morja', '👑', 'Zmagaj battle royale z vsaj 5 igralci.', 'druzba'],
    ['duh', 'Maščevanje iz groba', '👻', 'Kot duh z meteorjem potopi ladjo.', 'druzba'],
  ]),
  ...T('krogla', [
    ['prva-proga', 'Prvi koraki', '🐹', 'Končaj Ogrevanje.', 'napredek'],
    ['sklop-1', 'Prvi sklop', '🌱', 'Končaj 1. sklop v turnirju.', 'napredek'],
    ['sklop-2', 'Drugi sklop', '⚙️', 'Končaj 2. sklop v turnirju.', 'napredek'],
    ['turnir', 'Prvak turnirja', '🏆', 'Končaj turnir (Normalna ali Noro) — odklene zrcalni turnir.', 'napredek'],
    ['zrcalo', 'Skozi ogledalo', '🪞', 'Končaj zrcalni turnir.', 'napredek'],
    ['brez-padca', 'Trdna tla', '🧱', 'Končaj progo 6 ali kasnejšo (ali progo pokala s ★★★ ali več) brez padca.', 'mojstrstvo'],
    ['vse-zvezdice', 'Zvezdogled', '⭐', 'Poberi vseh 5 zvezdic na eni progi.', 'mojstrstvo'],
    ['noro', 'Noro!', '🔥', 'Končaj Klasični turnir na Noro.', 'mojstrstvo'],
    ['rezerva', 'Rezerva', '⏳', 'Končaj Klasični turnir z več kot 60 s preostanka.', 'mojstrstvo'],
    ['razcep', 'Bližnjica', '🌿', 'Zlato na Botaničnem vrtu po bližnjici.', 'mojstrstvo'],
    ['zlato-vse', 'Zlati hrček', '🥇', 'Zlato na vseh 12 klasičnih progah.', 'mojstrstvo'],
    ['zlato-nove', 'Zlata prihodnost', '🌟', 'Zlato na vseh 16 progah pokalov (13–28).', 'mojstrstvo'],
    ['pokal-hrcek', 'Hrčkov pokal', '🌱', 'Končaj Hrčkov pokal (Normalna ali Noro).', 'pokali'],
    ['pokal-sprint', 'Šprinter', '⚡', 'Končaj Sprint (Normalna ali Noro).', 'pokali'],
    ['pokal-turneja', 'Svetovni popotnik', '🧭', 'Končaj Svetovno turnejo (Normalna ali Noro).', 'pokali'],
    ['pokal-maraton', 'Maratonec', '🏃', 'Končaj Maraton (Normalna ali Noro).', 'pokali'],
    ['pokal-pekel', 'Iz pekla', '😈', 'Končaj Peklenski pokal (Normalna ali Noro).', 'pokali'],
    ['vsi-pokali', 'Zbiratelj pokalov', '🏅', 'Končaj vse pokale (razen tedenskega).', 'pokali'],
    ['tedenski', 'Vsak teden', '📅', 'Končaj Tedenski pokal v 3 različnih tednih.', 'pokali'],
    ['kljucavnica-vrtiljak', 'Ključavnica: Vrtiljak', '🗝️', 'Na eni od prog poišči skriti ključ arene Vrtiljak.', 'skrito', H],
    ['kljucavnica-oblak', 'Ključavnica: Oblak', '🗝️', 'Na eni od prog poišči skriti ključ arene Oblak.', 'skrito', H],
  ]),
  ...T('rusilec', [
    ['prvi-izriv', 'Prvi izriv', '💥', 'Izrini nasprotnika.', 'mojstrstvo'],
    ['hat-trick', 'Hat-trick', '🎩', '3 izrivi v 10 s.', 'mojstrstvo'],
    ['nedotakljiv', 'Nedotakljiv', '🛡️', 'Zmagaj rundo brez padca.', 'mojstrstvo'],
    ['biljard', 'Biljard', '🎱', 'Izriv z odbojem prek druge krogle.', 'mojstrstvo'],
    ['mascevanje', 'Maščevanje', '😤', 'Izrini tistega, ki je izrinil tebe.', 'mojstrstvo'],
    ['zadnji-trenutek', 'Zadnji trenutek', '⏱️', 'Izriv v zadnjih 3 s runde.', 'mojstrstvo'],
    ['zmaga', 'Rušilec', '🏆', 'Zmagaj igro z vsaj 3 ljudmi.', 'druzba'],
    ['osem', 'Polna arena', '🎉', 'Odigraj igro z 8 ljudmi.', 'druzba'],
    ['vse-arene', 'Popotnik', '🗺️', 'Igraj na vsaki areni.', 'zbiranje'],
    ['kljucavnica', 'Ključar', '🗝️', 'Odkleni skrivno areno (Hrčkova krogla).', 'zbiranje', H],
  ]),
  ...T('dirka', [
    ['prva-zmaga', 'Prvi v cilju', '🏁', 'Zmagaj dirko z vsaj še enim človekom.', 'druzba'],
    ['foto-finis', 'Foto finiš', '📸', 'Prvi ali drugi v dirki, ki jo odloči manj kot 0,05 s.', 'mojstrstvo'],
    ['brez-padca', 'Trdno na progi', '🧲', 'Zmagaj dirko z vsaj 3 hrčki brez enega samega padca.', 'mojstrstvo'],
    ['od-zadaj', 'Od zadaj', '🚀', 'Zmagaj z zadnjega startnega mesta (vsaj 3 hrčki).', 'mojstrstvo'],
    ['bliznjica', 'Bližnjica', '🔀', 'Zmagaj dirko (vsaj 3 hrčki), v kateri si peljal po tvegani poti razcepa.', 'mojstrstvo'],
    ['turnir', 'Prvak turnirja', '🏆', 'Zmagaj turnir treh prog z vsaj še enim človekom.', 'druzba'],
    ['polna-mreza', 'Polna mreža', '🎉', 'Dirkaj v igri z 8 ljudmi.', 'druzba'],
  ]),
  ...T('zaporedje', [
    ['prvi-koraki', 'Prvi koraki', '👣', 'Doseži zaporedje 5.', 'napredek'],
    ['slon', 'Spomin kot slon', '🐘', 'Doseži zaporedje 15.', 'napredek'],
    ['mojster', 'Mojster zaporedij', '🎼', 'Doseži zaporedje 25.', 'napredek'],
    ['genij', 'Človeški trdi disk', '💾', 'Doseži zaporedje 40.', 'napredek'],
    ['zrcalo', 'Skozi ogledalo', '🪞', 'V dnevnem z modifikatorjem Zrcalo doseži 10.', 'mojstrstvo'],
    ['posluh', 'Absolutni posluh', '👂', 'Z modifikatorjem Samo posluh doseži 10.', 'mojstrstvo'],
    ['strela', 'Strela', '⚡', 'Krog z 10+ koraki s povprečjem pod 300 ms.', 'mojstrstvo'],
    ['vztrajen', 'Vztrajen', '📅', 'Dnevni izziv 7 dni zapored.', 'dnevno'],
    ['dvoboj', 'Zadnji spomin', '👑', 'Zmagaj spominski dvoboj z vsaj 4 igralci.', 'druzba'],
    ['skladatelj', 'Skladatelj', '✍️', 'V štafeti dodaj korak, na katerem izpadeta vsaj 2.', 'druzba'],
  ]),
  ...T('herodle', [
    ['prvi-junak', 'Prvi junak', '🦸', 'Reši prvo uganko Herodla.', 'klasika'],
    ['jasnovidec', 'Jasnovidec', '🔮', 'Reši Klasiko v prvem poskusu.', 'klasika'],
    ['trojka', 'Hat-trick', '🎩', 'Reši Klasiko v največ 3 poskusih.', 'klasika'],
    ['lobanja', 'Brez milosti', '💀', 'Reši Klasiko v težkem načinu v največ 5 poskusih.', 'klasika'],
    ['oba-svetova', 'Multiverzum', '🌌', 'Isti dan reši Samo MCU in Samo DC.', 'klasika'],
    ['vikend-junak', 'Vikend junak', '🌶️', 'Reši Klasiko v soboto ali nedeljo v največ 4 poskusih.', 'klasika'],
    ['mcu-kronist', 'Kronist MCU', '🎬', 'V Samo MCU ugani lik, pri katerem je bil »Debi v MCU« zelen že v prvem poskusu.', 'klasika'],
    ['vse-zvezdice', 'Fanboy', '⭐', 'Dobi vse 3 ⭐ v bonusu.', 'klasika'],
    ['emoji-mojster', 'Emoji mojster', '😶‍🌫️', 'Reši Emoji, ko je viden samo 1 emoji.', 'nacini'],
    ['modni-kritik', 'Modni kritik', '🎨', 'Reši Kostum brez namigov (v največ 3 poskusih).', 'nacini'],
    ['detektiv', 'Detektiv', '🕵️', 'Reši Dosje s prvim namigom.', 'nacini'],
    ['prvi-stavek', 'Bralec misli', '💬', 'Reši Opis po prvem stavku.', 'nacini'],
    ['senca', 'Lovec na sence', '👤', 'Reši Silhueto, ko je še črna.', 'nacini'],
    ['oba-pogleda', 'Pogled in beseda', '👁️', 'Isti dan reši Opis in Silhueto v največ 3 poskusih.', 'nacini'],
    ['brez-napake', 'Brezhibno', '💎', 'Reši Skupine brez napake in brez namiga.', 'nacini'],
    ['kozmicna-prva', 'Kozmični vid', '🟪', 'V Skupinah najprej najdi najtežjo (kozmično) skupino.', 'nacini'],
    ['mega', 'Mega možgani', '🧠', 'Reši nedeljski mega izziv 5×5.', 'nacini'],
    ['mega-brez-napake', 'Popolna nedelja', '🧩', 'Reši mega izziv brez napake in brez namiga.', 'nacini'],
    ['pozorno-oko', 'Pozorno oko', '🔎', 'Najdi najtežjo skupino dneva, ki jo je našlo manj kot 25 % igralcev (vsaj 4 igralci).', 'nacini'],
    ['jastreb', 'Jastrebje oko', '🦅', 'V Vsiljivcu pravilno reši vseh 5 rund.', 'nacini'],
    ['blisk', 'Blisk', '⚡', 'V Vsiljivcu reši vseh 5 rund v manj kot 30 sekundah.', 'nacini'],
    ['zgodovinar', 'Zgodovinar', '⏳', 'Reši Časovni trak v prvem poskusu.', 'nacini'],
    ['skupinar', 'Skupinar', '👥', 'Reši Skupine 10 dni (ne nujno zapored).', 'nacini'],
    ['teden', 'Teden junaštva', '📅', 'Reši Klasiko 7 dni zapored.', 'nizi'],
    ['mesec', 'Mesečni ritual', '🗓️', 'Reši Klasiko 30 dni zapored.', 'nizi'],
    ['niz-30', 'Mesec junakov', '🦸', '30 dni zapored rešen Herodle (kateri koli način; odklene okvir).', 'nizi'],
    ['nad-povprecjem', 'Nad povprečjem', '📈', '7 dni zapored v Klasiki (kateri koli bazen) boljši od povprečja dneva.', 'nizi'],
    ['popolni-dan', 'Popolni dan', '🏆', 'Isti dan reši Klasiko, Emoji, Kostum in Dosje.', 'nizi'],
    ['super-dan', 'Super dan', '🌟', 'Isti dan popolni dan + Skupine.', 'nizi'],
    ['ultra-dan', 'Ultra dan', '💎', 'Isti dan reši vse dnevne načine (Vsiljivec z vsaj 4/5).', 'nizi'],
    ['herodex-25', 'Novinec', '📖', 'Odkrij 25 likov v Herodexu.', 'zbiranje'],
    ['herodex-100', 'Zbiratelj', '📚', 'Odkrij 100 likov v Herodexu (odklene temo Zlata doba).', 'zbiranje'],
    ['herodex-vsi', 'Popolni Herodex', '🏛️', 'Odkrij vse like v Herodexu (odklene naziv Zbiratelj junakov).', 'zbiranje'],
    ['zlata-ekipa', 'Zlata ekipa', '🥇', 'Vse like ene ekipe imej v Herodexu na 🥇.', 'zbiranje'],
    ['zgodba-1', 'Prva zgodba', '📜', 'Odkrij vse like ene ekipe in odkleni njeno zgodbo.', 'zbiranje'],
    ['zgodbe-5', 'Kronist', '📜', 'Odkleni 5 zgodb ekip (odklene značko Kronist).', 'zbiranje'],
    ['zgodbe-10', 'Arhivar ekip', '🛡️', 'Odkleni 10 zgodb ekip (odklene značko Arhivar ekip).', 'zbiranje'],
    ['zgodbe-vse', 'Vse zgodbe', '🦸', 'Odkleni zgodbe vseh ekip s 3 ali več liki (odklene značko Legenda ekip).', 'zbiranje'],
    ['holo-10', 'Bleščeča zbirka', '✨', 'Zberi 10 holo kart (liki na 🥇).', 'zbiranje'],
    ['holo-redka', 'Redka najdba', '💠', 'Dobi holo karto redkosti ★★★ (lik za poznavalce na 🥇).', 'zbiranje'],
    ['arhivar', 'Arhivar', '📚', 'Reši 10 arhivskih ugank.', 'zbiranje'],
    ['dvoboj', 'Prvak lige', '🦸‍♂️', 'Zmagaj dvoboj z vsaj 4 igralci.', 'druzba'],
    ['prvi-v-druzbi', 'Bliskovit vid', '⚡', 'Med prijatelji prvi najdi kozmično skupino dneva.', 'druzba'],
    ['sezona-kozmicni', 'Kozmični januar', '🪐', 'Doseži 🥇 v januarski sezoni »Kozmični januar« (odklene okvir).', 'sezone'],
    ['sezona-duo', 'Duo meseca', '⚔️', 'Doseži 🥇 v februarski sezoni »Duo meseca« (odklene okvir).', 'sezone'],
    ['sezona-mutantski', 'Mutantski marec', '🧬', 'Doseži 🥇 v marčevski sezoni »Mutantski marec« (odklene okvir).', 'sezone'],
    ['sezona-tehnicni', 'Tehnični april', '🤖', 'Doseži 🥇 v aprilski sezoni »Tehnični april« (odklene okvir).', 'sezone'],
    ['sezona-magicni', 'Magični maj', '🔮', 'Doseži 🥇 v majski sezoni »Magični maj« (odklene okvir).', 'sezone'],
    ['sezona-ulicni', 'Ulični junij', '🏙️', 'Doseži 🥇 v junijski sezoni »Ulični junij« (odklene okvir).', 'sezone'],
    ['sezona-bozanski', 'Bogovi poletja', '⚡', 'Doseži 🥇 v julijski sezoni »Bogovi poletja« (odklene okvir).', 'sezone'],
    ['sezona-gotham', 'Gotham in prijatelji', '🦇', 'Doseži 🥇 v avgustovski sezoni »Gotham in prijatelji« (odklene okvir).', 'sezone'],
    ['sezona-solski', 'Šolski september', '🎒', 'Doseži 🥇 v septembrski sezoni »Šolski september« (odklene okvir).', 'sezone'],
    ['sezona-grozljivi', 'Grozljivi oktober', '🎃', 'Doseži 🥇 v oktobrski sezoni »Grozljivi oktober« (odklene okvir).', 'sezone'],
    ['sezona-ekipni', 'Ekipni november', '🤝', 'Doseži 🥇 v novembrski sezoni »Ekipni november« (odklene okvir).', 'sezone'],
    ['sezona-zlobni', 'Zlobni december', '😈', 'Doseži 🥇 v decembrski sezoni »Zlobni december« (odklene okvir).', 'sezone'],
    ['sezona-prva', 'Prva sezona', '🗓️', 'Prvič doseži 🥇 na traku mesečne sezone.', 'sezone'],
    ['sezone-4', 'Letni časi', '🍀', 'Doseži 🥇 v 4 različnih mesečnih temah.', 'sezone'],
    ['liga-zmaga', 'Zmagovalec tedna', '👑', 'Zmagaj ligo tedna z vsaj 3 igralci (odklene značko Prvak lige).', 'druzba'],
    ['liga-3', 'Trikratni prvak', '🏆', 'Zmagaj ligo tedna 3-krat.', 'druzba'],
    ['liga-10', 'Dinastija', '🏰', 'Zmagaj ligo tedna 10-krat.', 'druzba'],
    ['liga-oder', 'Na odru', '🥉', 'Končaj teden lige med prvimi tremi (vsaj 3 igralci).', 'druzba'],
    ['vadba-10', 'Trening', '♾️', 'Reši 10 ugank v vadbi v enem dnevu.', 'zbiranje'],
    ['netflix-veteran', 'Ulični junak', '📺', 'Reši 5 likov iz Netflixovih serij (kateri koli način ali arhiv).', 'zbiranje'],
  ]),
  ...T('frnikole', [
    ['outsider', 'Outsider', '🐎', 'Zadeni stavo s kvoto vsaj 8.', 'mojstrstvo'],
    ['trojna', 'Trojna', '🎯', '3 zadete stave v eni dirki.', 'mojstrstvo'],
    ['foto', 'Foto finiš', '📸', 'Zadeni stavo v foto finišu.', 'mojstrstvo'],
    ['saboter', 'Saboter', '😈', 'Tvoj bočni sunek vrže favorita s proge, tvoja frnikola zmaga.', 'mojstrstvo'],
    ['milijonar', 'Milijonar', '💰', 'Končaj dan z vsaj 5000 točkami.', 'mojstrstvo'],
    ['brez-sunka', 'Mirne roke', '🧘', 'Zmagaj dan brez enega samega sunka.', 'mojstrstvo'],
  ]),
  ...T('skoki', [
    ['prvi-skok', 'Prvi skok', '🎿', 'Skoči svoj prvi skok.', 'napredek'],
    ['k-tocka', 'K-točka', '🎯', 'Prvič skoči do K-točke.', 'napredek'],
    ['hs', 'Do HS', '🚀', 'Skoči do HS brez padca.', 'napredek'],
    ['snezni-angel', 'Snežni angel', '👼', 'Prvi padec.', 'napredek'],
    ['stotica', 'Stotica', '💯', 'Skoči 100 skokov.', 'napredek'],
    ['padci-50', 'Snežni angel ×50', '☃️', '50 padcev (odklene dres Snežni angel).', 'napredek'],
    ['popoln-odriv', 'Popoln odriv', '✨', 'Odriv v oknu ±35 ms.', 'mojstrstvo'],
    ['telemark-19', 'Telemark za 19', '🧑‍⚖️', 'Vsaj štirje sodniki ti dajo 19 ali več.', 'mojstrstvo'],
    ['zavora', 'Zavora', '🪂', 'Pristani pred polovico K-točke.', 'mojstrstvo'],
    ['veter-v-hrbet', 'Veter v hrbet', '🌬️', 'Čez K s hrbtnim vetrom vsaj 2 m/s.', 'mojstrstvo'],
    ['letalec', 'Letalec', '🦅', 'Skok čez 200 m.', 'mojstrstvo'],
    ['orlovo-gnezdo', 'Orlovo gnezdo', '🪺', 'Čez HS na letalnici brez padca.', 'mojstrstvo'],
    ['vse-tri', 'Vse tri', '🏔️', 'Čez K na vseh treh skakalnicah.', 'skakalnice'],
    ['prava-k', 'Prava K-točka', '📐', 'Čez K na pravi skakalnici brez padca.', 'skakalnice'],
    ['rekord-skakalnice', 'Rekord skakalnice', '🏆', 'Daljše od pravega rekorda skakalnice, brez padca.', 'skakalnice'],
    ['vse-letalnice', 'Vse letalnice', '🛫', 'Čez K na vseh letalnicah.', 'skakalnice'],
    ['popotnik', 'Popotnik', '🧳', 'Skok na vseh pravih skakalnicah.', 'skakalnice'],
    ['vse-k', 'Zbiratelj K-točk', '🗺️', 'Čez K na vseh skakalnicah (brez Lune), brez padca.', 'skakalnice'],
    ['vse-hs', 'Do HS povsod', '⭐', 'Čez HS brez padca na vseh pravih velikih skakalnicah.', 'skakalnice'],
    ['luna', 'Mali korak', '🌕', 'Skok na Luni.', 'skakalnice', H],
    ['zmaga', 'Zmaga', '🥇', 'Prva zmaga na tekmi.', 'tekme'],
    ['deset', 'Deseterica', '🔟', 'Zmaga na tekmi z 10 ljudmi.', 'tekme'],
    ['obrat', 'Obrat', '🔄', 'Zmaga iz 4. mesta ali nižje po 1. seriji.', 'tekme'],
    ['zirija', 'Žirija!', '🚩', 'Skok, po katerem je žirija znižala zalet.', 'tekme'],
    ['zvoncek', 'Kravji zvonec', '🔔', 'Pošlji 100 reakcij.', 'tekme'],
    ['pokal-prvi', 'Prvi pokalni skok', '🏆', 'Skoči v svetovnem pokalu.', 'pokali'],
    ['pokal-zmaga', 'Zmaga v pokalu', '🥇', 'Zmagaj na postaji svetovnega pokala.', 'pokali'],
    ['rumena', 'Rumena majica', '🟡', 'Vodi v sezoni svetovnega pokala.', 'pokali'],
    ['sezona', 'Zmagovalec sezone', '👑', 'Zmagaj v sezoni svetovnega pokala.', 'pokali'],
    ['vsi-skoki', 'Vse postaje', '🗓️', 'Skoči na vseh postajah ene sezone.', 'pokali'],
    ['turneja', 'Zmagovalec turneje', '🎄', 'Zmagaj v skupni razvrstitvi Turneje 4 skakalnic.', 'pokali'],
    ['kariera-liga-2', 'Svetovni pokal kariere', '📈', 'V karieri napreduj v svetovni pokal.', 'kariera'],
    ['kariera-poleti', 'Poleti', '🛫', 'V karieri napreduj v ligo Poleti.', 'kariera'],
    ['kariera-prvak', 'Prvak kariere', '🏅', 'Zmagaj v sezoni najvišje lige kariere.', 'kariera'],
    ['garderoba', 'Garderoba', '🎽', 'Kupi 5 kosov opreme za skoke.', 'zbiranje'],
    ['dnevni-7', 'Teden izzivov', '📅', 'Dnevni izziv 7 dni zapored.', 'dnevno'],
  ]),
  ...T('ustavi-uro', [
    ['prvi-stop', 'Prvi stop', '⏱️', 'Odigraj rundo do konca.', 'napredek'],
    ['popolno', 'Popolno!', '✨', 'Krog z odstopanjem ≤ 10 ms.', 'mojstrstvo'],
    ['slepec', 'Na slepo', '🙈', 'Krog brez vidne ure, odstopanje ≤ 50 ms.', 'mojstrstvo'],
    ['pod-500', 'Natančen', '🎯', 'Runda Srednje ali težje pod 500 ms skupaj.', 'mojstrstvo'],
    ['pod-200', 'Švicarska ura', '⌚', 'Runda Srednje ali težje pod 200 ms skupaj.', 'mojstrstvo'],
    ['trije-popolni', 'Hat-trick', '🎩', '3 popolni krogi v eni rundi.', 'mojstrstvo'],
    ['dolga-pot', 'Dolga pot', '🛤️', 'Cilj 30 s ali več, odstopanje ≤ 200 ms.', 'mojstrstvo'],
    ['zadnji-stoji', 'Zadnji stoji', '🏆', 'Zmagaj Zadnji stoji z vsaj 4 igralci.', 'druzba'],
    ['dvoboj', 'Ura ne laže', '👑', 'Zmagaj dvoboj z vsaj 4 igralci.', 'druzba'],
    ['vztrajen', 'Točen kot ura', '📅', 'Dnevni izziv 7 dni zapored.', 'dnevno'],
  ]),
  ...T('optikova-hisa', [
    ['prva-soba', 'Prva vrata', '🔎', 'Reši prvo sobo.', 'napredek'],
    ['poglavje-1', 'Hiša', '🏠', 'Reši vse sobe 1. poglavja.', 'napredek'],
    ['poglavje-2', 'Klet', '🪜', 'Reši vse sobe 2. poglavja.', 'napredek'],
    ['poglavje-3', 'Leto 1974', '⏳', 'Reši vse sobe 3. poglavja.', 'napredek'],
    ['kampanja', 'Optikov vajenec', '🏆', 'Reši vseh 12 sob.', 'napredek'],
    ['velike-zvezde', 'Velike sobe', '🌟', 'Tri zvezdice v vseh velikih sobah (4, 8 in 12).', 'mojstrstvo'],
    ['vse-zvezde', 'Oster pogled', '👓', 'Tri zvezdice v vseh 12 sobah.', 'mojstrstvo'],
    ['premesana', 'Nove šifre', '🔀', 'Reši premešano sobo.', 'napredek'],
    ['premesana-sam', 'Brez plonka', '🧠', 'Reši premešano sobo brez namiga.', 'mojstrstvo'],
    ['prva-dnevna', 'Podstrešje', '🕯️', 'Reši dnevno sobo.', 'dnevno'],
    ['dnevna-sam', 'Bister dan', '☀️', 'Reši dnevno sobo brez namiga.', 'dnevno'],
    ['teden-dnevnih', 'Sedem ključev', '📅', 'Reši dnevno sobo 7 dni zapored.', 'dnevno'],
    ['skupaj', 'Povej, kaj vidiš', '🤝', 'Reši sobo v družbi.', 'druzba'],
    ['cetverica', 'Vsak svoje steklo', '👥', 'Reši sobo v četvero.', 'druzba'],
    ['peta-leca', 'Cel krog stekla', '💠', 'Sestavi, kar je razbito.', 'skrito', H],
    ['vse-poti', 'Vse poti', '🗝️', 'Poglej, kam vse vodi zadnja soba.', 'skrito', H],
  ]),
  ...T('vrazja-gostilna', [
    ['prvi-kljuc', 'Prvi ključ', '🗝️', 'Končaj partijo, v kateri si kupil ključ.', 'napredek'],
    ['prva-zmaga', 'Vrata so odprta', '🚪', 'Zmagaj partijo.', 'napredek'],
    ['vse-mini', 'Mojster vrčkov', '🍻', 'Dobi šest različnih mini iger (v končanih partijah).', 'napredek'],
    ['dvanajst', 'Stalni gost', '🎪', 'Dobi dvanajst različnih mini iger (v končanih partijah).', 'mojstrstvo'],
    ['zadnji-hip', 'Zadnji hip', '🚪', 'V eni igri »Še eno rundo?« trikrat odidi v zadnji sekundi, preden vrag zaloputne vrata.', 'mojstrstvo'],
    ['dva-kljuca', 'Šop ključev', '🔑', 'V enem krogu kupi dva ključa.', 'mojstrstvo'],
    ['macka', 'Prazna klet', '🐱', 'V »Mački v kleti« kot mačka polovi vse miši.', 'mojstrstvo'],
    ['sam-vrc', 'Sam svoj vrč', '🍺', 'V eni igri »Grabi vrč!« petkrat izberi vrč, ki ga ni nihče drug.', 'mojstrstvo'],
    ['zmaga-druzba', 'Drugi pomivajo', '🧽', 'Zmagaj partijo, v kateri je za mizo še vsaj en človek.', 'druzba'],
    ['polna-miza', 'Polna miza', '🪑', 'Zmagaj partijo z osmimi za mizo.', 'druzba'],
    ['drobni-tisk', 'Drobni tisk', '📜', 'Zmagaj, ne da bi kupil en sam ključ: dovolj sta vragovi nagradi.', 'skrito', H],
    ['dolznik', 'Dolžnik gre domov', '💸', 'Zmagaj partijo, v kateri si vzel vragovo posojilo.', 'skrito', H],
  ]),
  ...T('lane-wars', [
    ['vajenec', 'Vajenec na steni', '🎒', 'Odigraj vodič do konca.', 'napredek'],
    ['prva-zmaga', 'Prva baza pade', '🏹', 'Premagaj AI.', 'napredek'],
    ['vesolje', 'Od kija do laserja', '🚀', 'V eni partiji pridi od kamene dobe do vesolja.', 'napredek'],
    ['tezko', 'Trd nasprotnik', '💪', 'Premagaj AI na težavnosti Težko.', 'mojstrstvo'],
    ['brez-stolpov', 'Napad je obramba', '⚔️', 'Zmagaj brez postavljenega stolpa.', 'mojstrstvo'],
    ['zgodnja-doba', 'Napredek je precenjen', '🦴', 'Začni v kameni dobi in zmagaj, preden prideš čez srednji vek.', 'mojstrstvo'],
    ['nedotaknjen', 'Niti praske', '🏰', 'Zmagaj z vsaj 90 % HP baze.', 'mojstrstvo'],
    ['kovac', 'Mojster kovač', '🔨', 'Zmagaj z enim razredom na najvišji stopnji kovačnice.', 'mojstrstvo'],
    ['prodano', 'Vse na prodaj', '🪙', 'Postavi stolp, prodaj vse stolpe in zmagaj.', 'mojstrstvo'],
    ['dve-fronti', 'Na vseh frontah', '⛰️', 'Zmagaj na zemljevidu Trije prelazi.', 'mojstrstvo'],
    ['zastavonosa', 'Zastavonoša', '🚩', 'V eni partiji imej zastavo skupaj 3 minute.', 'mojstrstvo'],
    ['zmaga-gorjani', 'Trdni kot skala', '🐏', 'Zmagaj z Gorjani na težavnosti Srednje ali Težko.', 'napredek'],
    ['zmaga-brodarji', 'Dober ulov', '⚓', 'Zmagaj z Brodarji na težavnosti Srednje ali Težko.', 'napredek'],
    ['zmaga-stepnjaki', 'Veter v grivi', '🐎', 'Zmagaj s Stepnjaki na težavnosti Srednje ali Težko.', 'napredek'],
    ['poglavje-1', 'Beli mamut je padel', '🦣', 'Dokončaj prvo poglavje kampanje.', 'napredek'],
    ['kampanja', 'Skozi vse dobe', '🗺️', 'Zmagaj vseh 25 bitk kampanje.', 'napredek'],
    ['vse-zvezdice', 'Zvezdnato nebo', '🌟', 'Osvoji vse zvezdice v kampanji.', 'napredek'],
    ['ucenjak', 'Učenjak', '🎓', 'V drevesu znanja dokončaj eno vejo.', 'napredek'],
    ['dvoboj-zmaga', 'Človek proti človeku', '🤺', 'Zmagaj dvoboj.', 'druzba'],
    ['obrat', 'Prvi šteje samo za vajo', '🔄', 'Zmagaj dvoboj na dve zmagi po izgubljeni prvi igri.', 'druzba'],
    ['reziser', 'Režiser', '🎬', 'Poglej posnetek partije do konca.', 'napredek'],
  ]),
  ...T('aluminijada', [
    ['prva-zmaga', 'Prvo zlato obrata', '🥇', 'Zmagaj tekmo.', 'napredek'],
    ['v-hladilno', 'V hladilno vodo', '🔨', 'S kladivom porini nasprotnika v vodo.', 'napredek'],
    ['prvi-siht', 'Prvi šiht', '🪖', 'Končaj 1. poglavje kampanje.', 'napredek'],
    ['ogenj-v-peci', 'Ogenj v peči', '🔥', 'Končaj 2. poglavje kampanje.', 'napredek'],
    ['prek-luze', 'Prek luže', '🗽', 'Končaj 3. poglavje kampanje.', 'napredek'],
    ['sistem-spet-dela', 'Sistem spet dela', '🔌', 'Končaj 4. poglavje kampanje.', 'napredek'],
    ['velika-rja', 'Velika rja', '🏆', 'Končaj celo kampanjo.', 'napredek'],
    ['devetdeset-zvezdic', 'Devetdeset zvezdic', '🌟', 'Osvoji vse zvezdice v kampanji.', 'mojstrstvo'],
    ['vodja', 'Vodja na dopustu', '📋', 'Zmagaj proti botu s težavnostjo Vodja izmene.', 'mojstrstvo'],
    ['dva-na-mah', 'Dva na en mah', '💥', 'V eni potezi izloči dva nasprotnika.', 'mojstrstvo'],
    ['dalec', 'Dostava na dom', '📦', 'Zadeni nasprotnika z več kot 900 enot vodoravne razdalje.', 'mojstrstvo'],
    ['na-nitki', 'Zadnji v izmeni', '🩹', 'Zmagaj z enim samim živim kovinarjem, ki ima manj kot 10 točk zdravja.', 'mojstrstvo'],
    ['vsa-orozja', 'Cela omarica', '🧰', 'Izloči nasprotnika z vsakim od devetih napadalnih orožij.', 'mojstrstvo'],
    ['polna-omarica', 'Polna omarica', '🗄️', 'Izloči nasprotnika s 15 različnimi orožji.', 'mojstrstvo'],
    ['ena-in-konec', 'Ena in konec', '🧩', 'Reši vse naloge z enim strelom z vsemi zvezdicami.', 'mojstrstvo'],
    ['pet-od-petih', 'Pet od petih', '🎯', 'V dnevnem izzivu podri vseh pet tarč.', 'dnevno'],
    ['teden-v-hali', 'Teden v hali', '📅', 'Odigraj dnevni izziv 7 dni zapored.', 'dnevno'],
    ['arhitekt', 'Arhitekt', '📐', 'Objavi svojo prvo karto.', 'druzba'],
    ['domaci-teren', 'Domači teren', '🏡', 'Na svoji objavljeni karti odigraj tekmo s še vsaj enim človekom.', 'druzba'],
    ['polno-igrisce', 'Vseh deset obratov', '🏟️', 'Zmagaj tekmo z desetimi ekipami.', 'druzba'],
    ['sam-v-vodo', 'Varstvo pri delu', '🛟', 'V svoji potezi pristani v vodi.', 'skrito', H],
    ['vsi-na-malici', 'Vsi na malici', '🥪', 'Končaj tekmo, v kateri ne ostane nihče.', 'skrito', H],
  ]),
  ...T('svetisce', [
    ['pot', 'Na poti', '🥾', 'Končaj prvo preizkušnjo.', 'napredek'],
    ['vrata', 'Pred vrati', '🗿', 'Končaj vseh 7 preizkušenj.', 'napredek'],
    ['drugi-krog', 'Pot se ponovi', '🔁', 'Pridi v 2. krog.', 'napredek'],
    ['brez-napake', 'Brez praske', '✨', 'Končaj krog brez izgubljenega življenja.', 'mojstrstvo'],
    // 12 s = BRIDGE_FAST v games/svetisce/balance.js (test preveri)
    ['most-hitro', 'Lahke noge', '🌉', 'Prečkaj most v manj kot 12 s.', 'mojstrstvo'],
    ['spomin', 'Spomin kamnitih mask', '🧠', 'Vrata mask v 3. krogu brez napake.', 'mojstrstvo'],
    ['vse-11', 'Vseh enajst', '🧭', 'Opravi vseh 11 preizkušenj vsaj enkrat.', 'napredek'],
    ['tretji-cist', 'Pot brez madeža', '🌟', 'Končaj 3. ali višji krog brez izgubljenega življenja.', 'mojstrstvo'],
    ['dnevni', 'Dnevni romar', '📅', 'Končaj dnevni pohod.', 'dnevno'],
  ]),
  ...T('patrulja', [
    ['prvi-let', 'Prvi let', '✈️', 'Končaj 1. nivo.', 'napredek'],
    ['finale', 'Konec armade', '🏆', 'Premagaj finale in končaj 16. nivo.', 'napredek'],
    ['drugi-krog', 'Drugi krog', '🔁', 'Začni 2. krog kampanje.', 'napredek'],
    ['as', 'As Obalne patrulje', '🏅', '1000 sestrelov skupaj.', 'napredek'],
    ['velikan', 'Padec Velikana', '💥', 'Premagaj Velikana.', 'sefi'],
    ['trdnjava', 'Trdnjava v umiku', '🏰', 'Premagaj Letečo trdnjavo.', 'sefi'],
    ['morski-orel', 'Morski orel', '🦅', 'Premagaj Morskega orla.', 'sefi'],
    ['ostrostrelec', 'Ostrostrelec', '🎯', '100 % sestreljenih na nivoju.', 'mojstrstvo'],
    ['nedotaknjen', 'Nedotaknjen', '🛡️', 'Končaj nivo brez zadetka.', 'mojstrstvo'],
    ['brez-salta', 'Brez salta', '🧭', 'Končaj šefovski nivo (4., 8., 12. ali 16.) brez salta.', 'mojstrstvo'],
    ['eskadrilja', 'Eskadrilja', '🛩️', 'Oba spremljevalca in pahljača hkrati.', 'mojstrstvo'],
    ['krilni-par', 'Krilni par', '🛩️', 'Končaj nivo v co-opu, ne da bi kdo bil zadet.', 'druzba'],
    ['resitelj', 'Rešitelj', '🛟', 'V co-opu poberi značko rešitve za soigralca.', 'druzba'],
    ['zmagovalec-tekme', 'Zmagovalec tekme', '🏁', 'Zmagaj Patruljno tekmo s vsaj 3 igralci.', 'druzba'],
    ['dnevni', 'Dnevna patrulja', '📅', 'Končaj dnevni nivo.', 'dnevno'],
  ]),
  ...T('jamar', [
    ['prvi-lov', 'Prvi lov', '🍖', 'Končaj Robnik gozda (1-1).', 'napredek'],
    ['rilec', 'Merjasec na begu', '🐗', 'Premagaj Rilca.', 'sefi'],
    ['godrnjac', 'Kdo godrnja?', '🐻', 'Premagaj Godrnjača.', 'sefi'],
    ['polna-shramba', 'Polna shramba', '🧺', 'Končaj nivo z dvakratno kvoto hrane.', 'mojstrstvo'],
    ['iskalec', 'Iskalec skritih jam', '🔎', 'Najdi vse skrivnosti nivoja v enem poskusu.', 'mojstrstvo'],
    ['jamar', 'J-A-M-A-R', '🔤', 'Zberi vseh pet črk v enem nivoju.', 'mojstrstvo'],
    ['brez-praske', 'Brez praske', '✨', 'Končaj nivo brez poškodbe in izgubljenega življenja.', 'mojstrstvo'],
    ['pogo', 'Skakalna palica', '🏏', 'Odbij se s kijem petkrat zapored, ne da bi se dotaknil tal.', 'mojstrstvo'],
    ['niz', 'Polna usta', '🍇', 'Poberi hrano z nizom ×8.', 'mojstrstvo'],
    ['zlati-zob', 'Zlati zob', '🦷', 'Najdi zlati zob.', 'mojstrstvo'],
    ['100', 'Vse do zadnje jagode', '💯', 'Vse skrivnosti in črke v Pravem gozdu in Mračnih jamah (1-1 do 2-3).', 'mojstrstvo'],
    ['sablozob', 'Tiger na ledu', '🐅', 'Premagaj Sablozoba.', 'sefi'],
    ['ognjerog', 'Ukroti ogenj', '🌋', 'Premagaj Ognjeroga.', 'sefi'],
    ['pozeruh', 'Shramba je vrnjena', '🦖', 'Premagaj Požeruha in reši praznik vasi.', 'sefi'],
    ['drugi-lov', 'Drugi lov', '🔁', 'Končaj tudi 2. krog Poti.', 'napredek'],
    ['globoko', 'Globoko pod ledom', '🫧', 'Končaj nivo s plavanjem, ne da bi ti pod vodo zmanjkalo sape ali bi izgubil srček.', 'mojstrstvo'],
    ['jezdec', 'Jezdec neba', '🐉', 'Preleti nebo nad kraterjem brez poškodbe.', 'mojstrstvo'],
    ['menjalec', 'Stalna stranka', '🧺', 'Kupi vse nadgradnje vaškega menjalca.', 'napredek'],
    ['dnevni', 'Dnevni lov', '📅', 'Končaj dnevni nivo v prvem poskusu.', 'dnevno'],
    ['lovec-ghostov', 'Lovec ghostov', '👻', 'Premagaj ghosta prijatelja.', 'mojstrstvo'],
    ['100-vse', 'Niti drobtinice', '🏆', 'Vse skrivnosti in črke na vseh 13 nivojih.', 'mojstrstvo'],
  ]),
  ...T('kolo', [
    ['prvi-metri', 'Prvi metri', '🪨', 'Končaj 1. odsek (Gozdna pot).', 'napredek'],
    ['zar', 'Žar je doma', '🔥', 'Premagaj Grabeža in vrni žar.', 'napredek'],
    ['mrazoklun', 'Ledeni prelaz', '🧊', 'Preženi Mrazokluna (konec 2. sveta).', 'napredek'],
    ['koncni-zar', 'Končni žar', '🔥', 'Ujemi žar na Grabeževem vrhu (konec Poti).', 'napredek'],
    ['drugi-krog', 'Drugi krog', '🔁', 'Prevozi tudi 2. krog Poti.', 'napredek'],
    ['kolar', 'Kolar', '🛞', 'Prevozi 100 km skupaj.', 'napredek'],
    ['zelvji-most', 'Želvji most', '🐢', 'Prevozi Reko želv brez napake.', 'mojstrstvo'],
    ['skozi-temo', 'Skozi temo', '🔦', 'Prevozi Jamo brez napake.', 'mojstrstvo'],
    ['ubezal', 'Ubežal', '🏃', 'Prevozi Pobočje brez napake (valeči kamni).', 'mojstrstvo'],
    ['drsalec', 'Drsalec', '⛸️', 'Prevozi Zamrznjeno jezero brez napake.', 'mojstrstvo'],
    ['tarzan', 'Tarzan iz kamene dobe', '🌿', 'Prevozi Liane brez napake.', 'mojstrstvo'],
    ['zalet', 'Zalet', '💥', 'Razbij vse 3 Mrazoklunove stene v prvem poskusu.', 'mojstrstvo'],
    ['brez-zavore', 'Brez zavore', '⏩', 'Končaj odsek, ne da bi pritisnil zavoro.', 'mojstrstvo'],
    ['cista-pot', 'Čista pot', '✨', 'Prevozi vseh 18 odsekov Poti brez izgube življenja.', 'mojstrstvo'],
    ['sadjar', 'Nabiralec', '🍒', 'V enem teku poberi 10 sadežev.', 'mojstrstvo'],
    ['zmagovalec-dirke', 'Zmagovalec dirke', '🏁', 'Zmagaj v dirki v živo z vsaj 3 igralci.', 'druzba'],
    ['lovec-ghostov', 'Lovec na ghoste', '👻', 'Na odseku premagaj ghosta prijatelja.', 'druzba'],
    ['dnevni', 'Dnevna proga', '📅', 'Končaj dnevno progo.', 'dnevno'],
  ]),
  ...T('motorist', [
    ['prva-proga', 'Prvi kilometri', '🏍️', 'Prevozi prvo progo.', 'napredek'],
    ['brez-padca', 'Trdno v sedlu', '🧷', 'Prevozi progo sklopa 2 brez napake.', 'napredek'],
    ['zlati-sklop', 'Zlati sklop', '🏆', 'Osvoji zlato na vseh progah sklopa 1.', 'napredek'],
    ['ekstrem', 'Ekstrem', '🧗', 'Osvoji zlato na progi sklopa 4.', 'napredek'],
    ['tovarna', 'Izmenovodja', '🏭', 'Osvoji zlato na aluminijasti tovarni.', 'napredek'],
    ['salto', 'Salto', '🔄', 'Poln obrat v zraku in pristanek na kolesih.', 'mojstrstvo'],
    ['wheelie', 'Po zadnjem', '🦄', 'Pelji 5 sekund samo po zadnjem kolesu.', 'mojstrstvo'],
    ['ragdoll', 'Krpasta lutka', '🤕', 'Padi 10-krat v eni vožnji.', 'mojstrstvo'],
    ['kockar', 'Kockar', '🎲', 'Prevozi 10 različnih naključnih prog do cilja.', 'mojstrstvo'],
    ['nemogoce', 'Nemogoče', '💀', 'Prevozi naključno progo težavnosti Nemogoča.', 'mojstrstvo'],
    ['pokal-prvi', 'Prvi pokal', '🏆', 'Končaj turnir na Normalni ali Brez napake.', 'pokali'],
    ['pokal-velika', 'Velika nagrada', '🏁', 'Končaj Veliko nagrado na Normalni ali Brez napake.', 'pokali'],
    ['pokal-pekel', 'Iz pekla', '🔥', 'Končaj Peklenski pokal.', 'pokali'],
    ['pokal-brez', 'Brez napake', '💎', 'Končaj turnir na težavnosti Brez napake.', 'pokali'],
    ['pokal-tedni', 'Redni gost', '📅', 'Končaj tedenski pokal v 3 različnih tednih.', 'pokali'],
    ['pokal-zlato', 'Zlati pokal', '🥇', 'Osvoji zlato medaljo turnirja.', 'pokali'],
    ['vsaka-pot', 'Vsaka pot', '🔀', 'Na eni progi prevozi vse poti razcepov.', 'razcepi'],
    ['raziskovalec', 'Raziskovalec', '🧭', 'Prevozi vse poti na vseh progah sklopa Razcepi.', 'razcepi'],
    ['bliznjica', 'Bližnjica', '🕳️', 'Osvoji zlato po poti C.', 'razcepi'],
    ['zgornja-pot', 'Vedno zgoraj', '⛰️', 'Prevozi progo sklopa Razcepi brez napake, na vsakem razcepu po poti A.', 'razcepi'],
    ['zlati-razcepi', 'Zlati razcepi', '🌟', 'Osvoji zlato na vseh progah sklopa Razcepi.', 'razcepi'],
    ['zmaga-v-zivo', 'Prvi skozi cilj', '🏁', 'Zmagaj v dirki v živo z vsaj enim tekmecem.', 'tekme'],
    ['polna-soba', 'Polna soba', '🔟', 'Odpelji dirko v živo z 10 igralci.', 'tekme'],
    ['foto-finis', 'Foto finiš', '📸', 'Zmagaj v dirki v živo za manj kot 0,1 s.', 'tekme'],
    ['brez-padca-v-zivo', 'Mirna roka v živo', '🧷', 'Zmagaj v dirki v živo brez napake.', 'tekme'],
    ['prvak-sezone', 'Prvak sezone', '👑', 'Zmagaj v mesečni sezoni Motorista (vsaj dva igralca).', 'tekme'],
    ['urednik', 'Urednik', '✏️', 'Objavi svojo progo.', 'druzba'],
    ['priljubljena', 'Priljubljena proga', '💛', 'Tvojo progo je prevozilo 5 drugih igralcev.', 'druzba'],
    ['tedenski', 'Zmagovalec tedna', '📅', 'Zmagaj na progi tedna (vsaj dva igralca).', 'druzba'],
    ['dnevni-niz', 'Teden zapored', '🔥', 'Prevozi dnevno progo 7 dni zapored.', 'dnevno'],
  ]),
  ...T('gneca', [
    ['prvi-stolp', 'Prvi stolp', '🏰', 'Končaj prvi nivo.', 'napredek'],
    ['puscava', 'Gospodar puščave', '🏜️', 'Vse zvezdice v sklopu Puščava.', 'napredek'],
    ['sef', 'Šef je padel', '👑', 'Premagaj šefa Kanjona.', 'napredek'],
    ['tovarna', 'Konec izmene', '🏭', 'Premagaj šefa Tovarne.', 'napredek'],
    ['zima', 'Odjuga', '❄️', 'Premagaj šefa Zime.', 'napredek'],
    ['tisoc', 'Tisoč', '🌊', 'Imej 1000 tekačev hkrati (z združenimi vred).', 'mojstrstvo'],
    ['brez-izgub', 'Brez izgub', '🛡️', 'Zmagaj nivo, ne da bi tekač šel skozi vrata − ali ÷.', 'mojstrstvo'],
    ['velikan', 'Velikanski udarec', '🗿', 'Podri stolp samo z velikani.', 'mojstrstvo'],
    ['dnevni-3', 'Dnevne tri', '⭐', '3 zvezdice na dnevnem nivoju.', 'dnevno'],
  ]),
  ...T('alu-obramba', [
    ['prva-izmena', 'Prva izmena', '🏭', 'Končaj nivo 1-1.', 'napredek'],
    ['livarna', 'Livarna stoji', '🔥', 'Končaj vseh 10 nivojev Livarne.', 'napredek'],
    ['nocna-izmena', 'Nočna ptica', '🌙', 'Končaj vseh 10 nivojev Nočne izmene.', 'napredek'],
    ['zvezdice-20', 'Dvajset zvezdic', '🌟', 'Zberi 20 zvezdic v kampanji.', 'napredek'],
    ['prirocnik', 'Poln priročnik', '📖', 'Odkrij vse stroje in vse rjavce.', 'napredek'],
    ['brez-vilicarja', 'Viličar ima malico', '🚜', 'Zmagaj nivo, ne da bi viličar zapeljal.', 'mojstrstvo'],
    ['varcno', 'Varčna izmena', '🪙', 'Zmagaj nivo z največ dvema vrstama strojev.', 'mojstrstvo'],
    ['velikan', 'Velikan pometen', '🧹', 'Premagaj oksidnega velikana.', 'mojstrstvo'],
    ['dnevni-3', 'Dnevna norma', '⭐', '3 zvezdice na dnevnem izzivu.', 'dnevno'],
    ['kanal', 'Suhih nog', '🛟', 'Končaj vseh 10 nivojev Hladilnega kanala.', 'napredek'],
    ['dimna-hala', 'Čist zrak', '🌫️', 'Končaj vseh 10 nivojev Dimne hale.', 'napredek'],
    ['streha', 'Streha drži', '🏠', 'Končaj vseh 10 nivojev Strehe hale.', 'napredek'],
    ['kolos', 'Staro železo', '🤖', 'Premagaj Rjastega kolosa.', 'mojstrstvo'],
    ['nadurno', 'Nadure plačane', '⏰', 'Končaj vseh 50 nivojev Nadurnega dela.', 'mojstrstvo'],
    ['prezivetje-20', 'Dvajset valov', '🌊', 'Preživi 20 valov v Preživetju.', 'mojstrstvo'],
    ['prezivetje-50', 'Železna izmena', '⚓', 'Preživi 50 valov v Preživetju.', 'mojstrstvo'],
    ['mini-vse', 'Deklica za vse', '🎳', 'Zmagaj vseh osem mini-iger.', 'mojstrstvo'],
    ['uganke-vse', 'Inventura končana', '📦', 'Reši vseh devet ugank Razbij zaboje.', 'mojstrstvo'],
    ['obrnjena', 'Dvojni agent', '🦠', 'Reši vseh devet ugank Obrnjene izmene.', 'mojstrstvo'],
    ['nadgradnja', 'Tehnični pregled', '🔧', 'Postavi vseh šest nadgrajenih strojev.', 'napredek'],
    ['brez-strela', 'Brez strela', '🤫', 'Zmagaj nivo samo s talnimi, enkratnimi in proizvodnimi stroji.', 'mojstrstvo'],
    ['skupna-izmena', 'Skupna izmena', '🤝', 'Zmagaj co-op nivo z drugimi.', 'druzba'],
    ['cela-ekipa', 'Cela ekipa', '👷', 'Zmagaj co-op nivo s štirimi igralci.', 'druzba'],
    ['korozija-zmaga', 'Rja ne spi', '🦠', 'Zmagaj versus kot korozija.', 'tekme'],
    ['branilec-zmaga', 'Hala drži', '🛡️', 'Zmagaj versus kot branilec.', 'tekme'],
    ['obrat', 'Obrat', '🔄', 'Zmagaj versus serijo, potem ko si izgubil prvo igro.', 'tekme'],
    ['bot-tezek', 'Strojni mojster', '🤖', 'Premagaj težkega bota na obeh straneh.', 'mojstrstvo'],
    ['urednik', 'Risarska miza', '📐', 'Objavi svoj nivo.', 'druzba'],
    ['priljubljen', 'Priljubljen', '💜', 'Tvoj nivo zbere 10 všečkov.', 'druzba'],
    ['izbran', 'Izbran', '🗳️', 'Tvoj nivo postane tedenska izmena.', 'druzba'],
    ['skupnost-10', 'Gostujoči delavec', '🌈', 'Ubrani 10 nivojev drugih igralcev.', 'druzba'],
    ['tedenski-vrh', 'Vrh tedna', '👑', 'Končaj teden na prvem mestu tedenske izmene.', 'tekme'],
  ]),
  ...T('kazino', [
    ['prvi-vrtljaj', 'Prvi vrtljaj', '🎰', 'Zavrti avtomat.', 'sreca'],
    ['brezplacni', 'Zlati rog', '📯', 'Sproži brezplačne vrtljaje.', 'sreca'],
    ['bonus', 'Zakladi Triglava', '🏔️', 'Dokončaj bonus igro Zakladi Triglava.', 'sreca'],
    ['polna-skrinja', 'Polna skrinja', '🧰', 'V bonus igri odkrij največji zaklad.', 'sreca'],
    ['mega', 'Mega dobitek', '💥', 'Dobitek vsaj 400 enot v enem vrtljaju.', 'sreca'],
    ['x10', 'Množitelj ×10', '🔟', 'Dobitek z množiteljem ×10 v brezplačnih vrtljajih.', 'sreca'],
    ['jackpot', 'Skupni jackpot', '💎', 'Zadeni skupni jackpot.', 'sreca'],
  ]),
  ...T('minigolf3d', [
    ['ace', 'Hole in one', '⛳', 'Zadeni luknjo v enem udarcu.', 'mojstrstvo'],
    ['pod-par', 'Pod par', '🏌️', 'Odigraj celo igrišče pod parom.', 'mojstrstvo'],
    ['brez-kazni', 'Suha noga', '🦆', 'Celo igrišče brez kazni (voda ali izven igrišča).', 'mojstrstvo'],
    ['trik', 'Biljardni trik', '🎱', 'Luknja z udarcem z vsaj 3 odboji od roba (največ par + 1).', 'mojstrstvo'],
    ['mlin', 'Mlinar', '🌬️', 'Prebij se skozi mlin v prvem poskusu.', 'napredek'],
    ['druzba', 'Golf s prijatelji', '👨‍👩‍👧‍👦', 'Odigraj izmenično igrišče s 4 igralci.', 'druzba'],
  ]),
  ...T('arkana', [
    ['vodic', 'Učenec Arkane', '📜', 'Dokončaj vodič s pravili.', 'splosno'],
    ['prvi-dvoboj', 'Prvi dvoboj', '🃏', 'Odigraj prvi dvoboj do konca.', 'splosno'],
    ['prva-zmaga', 'Prva zmaga', '🏆', 'Zmagaj v dvoboju.', 'napredek'],
    ['mojster', 'Premaga mojstra', '🧙', 'Premagaj bota Mojster.', 'mojstrstvo'],
    ['daritev-8', 'Velika daritev', '🐉', 'Prikliči bitje ravni 8 ali več.', 'mojstrstvo'],
    ['vsi-decki', 'Šest poti', '🌈', 'Zmagaj z vsakim od 6 prednastavljenih deckov.', 'zbiranje'],
    ['brez-ran', 'Nedotaknjen', '🛡️', 'Zmagaj z vsaj 4000 vitalnosti.', 'mojstrstvo'],
    ['prvi-paketek', 'Prvi paketek', '🎴', 'Odpri svoj prvi paketek kart.', 'zbiranje'],
    ['ultra', 'Ultra redka', '✦', 'Potegni prvo ultra redko karto.', 'zbiranje'],
    ['duh', 'Duh v kartah', '✧', 'Potegni prvo karto v različici duh.', 'sreca'],
    ['album-50', 'Pol albuma', '📖', 'Zberi polovico kompleta Zora arkan.', 'zbiranje'],
    ['album-100', 'Popoln album', '📚', 'Zberi vseh 90 kart kompleta Zora arkan.', 'zbiranje'],
    ['album-barje', 'Luči na Barju', '🌫️', 'Zberi polovico kompleta Mrak nad Barjem.', 'zbiranje'],
    ['poglavje-1', 'Kralj Pohorja', '🌲', 'V kampanji premagaj Škratjega kralja.', 'napredek'],
    ['poglavje-2', 'Zmaj z barja', '🌫️', 'V kampanji premagaj Barjanskega zmaja.', 'napredek'],
    ['poglavje-3', 'Grad v skali', '🌬️', 'V kampanji premagaj Erazma Predjamskega.', 'napredek'],
    ['poglavje-4', 'Zeleni vrh', '⛰️', 'V kampanji premagaj Zelenega lovca.', 'napredek'],
    ['poglavje-5', 'Pomlad', '🏰', 'V kampanji premagaj Morano.', 'napredek'],
    ['poglavje-6', 'Juha je kuhana', '🧙', 'V kampanji premagaj Strino Uršulo na Slivnici.', 'napredek'],
    ['finale', 'Dežela arkan', '👑', 'Premagaj vseh 25 nasprotnikov prvih petih pokrajin kampanje.', 'mojstrstvo'],
    ['vse-zvezdice', 'Vse zvezdice', '⭐', 'Zberi vse zvezdice kampanje (tudi v izzivih).', 'mojstrstvo'],
    ['prvi-online', 'Dvoboj s prijateljem', '🤝', 'Odigraj prvi dvoboj s prijateljem do konca.', 'druzba'],
    ['zmaga-online', 'Prva zmaga v živo', '⚔️', 'Zmagaj v dvoboju s prijateljem.', 'druzba'],
    ['10-zmag', 'Deset zmag', '🏅', 'Zmagaj v 10 dvobojih s prijatelji.', 'mojstrstvo'],
    ['3-0', 'Čist paketni turnir', '🎁', 'V paketnem turnirju zmagaj vse 3 dvoboje.', 'mojstrstvo'],
    ['prva-menjava', 'Prva menjava', '🤝', 'Zamenjaj karte z drugim igralcem.', 'druzba'],
    ['prva-prodaja', 'Prvi kupec', '🏷️', 'Prodaj karto na tržnici.', 'druzba'],
    ['trgovec', 'Trgovec', '💰', 'Prodaj 10 kart na tržnici.', 'zbiranje'],
    ['zbiratelj-duhov', 'Zbiratelj duhov', '👻', 'Kupi ali zamenjaj karto v različici duh.', 'zbiranje'],
    ['ekipa', 'Z ramo ob rami', '👥', 'Zmagaj v ekipnem dvoboju 2 proti 2.', 'druzba'],
    ['pred-obcinstvom', 'Pred občinstvom', '📺', 'Zmagaj dvoboj, ki ga gleda TV ali vsaj en gledalec.', 'druzba'],
    ['vecer-prvak', 'Prvak večera', '🏆', 'Zmagaj na turnirskem večeru.', 'mojstrstvo'],
    ['vecer-neporazen', 'Neporažen večer', '💎', 'Zmagaj na turnirskem večeru brez poraza.', 'mojstrstvo'],
    ['vecer-organizator', 'Organizator', '📣', 'Pripelji do konca turnirski večer z vsaj 4 igralci.', 'druzba'],
    ['uganka', 'Ena poteza', '🧩', 'Reši uganko dneva v prvem poskusu.', 'napredek'],
    ['uganka-7', 'Teden ugank', '🧠', 'Reši uganko dneva v prvem poskusu 7 dni zapored.', 'mojstrstvo'],
  ]),
];

/**
 * Dinamični ključi (ne štejejo v »total«; prikažejo se v skupini igre pod svojim imenom).
 * Odklepi skakalnic so dosežki, da veljajo na vseh napravah.
 */
export const DYNAMIC = [
  { game: 'skoki', prefix: 'odklep-', label: 'Odklepi skakalnic', icon: '🔓' },
];

const INDEX = new Map(ACHIEVEMENTS.map(a => [a.game + ':' + a.key, a]));

/** Definicija dosežka ali null. */
export function def(game, key) {
  return INDEX.get(game + ':' + key) || null;
}

/** Dinamično pravilo za ključ ali null. */
export function dynamicOf(game, key) {
  return DYNAMIC.find(d => d.game === game && String(key).startsWith(d.prefix)) || null;
}

/** Ali katalog ključ pozna (tudi dinamično)? */
export function isKnown(game, key) {
  return !!(def(game, key) || dynamicOf(game, key));
}

/** Dosežki igre (privzeto brez skritih) — za sezname v igrah. */
export function gameAch(game, { hidden = false } = {}) {
  return ACHIEVEMENTS.filter(a => a.game === game && (hidden || !a.hidden));
}

/** Map igra → [dosežki] (vrstni red kataloga). */
export function byGame() {
  const m = new Map();
  for (const a of ACHIEVEMENTS) { if (!m.has(a.game)) m.set(a.game, []); m.get(a.game).push(a); }
  return m;
}

/** Vrstni red kategorij. */
export function catRank(cat) {
  const i = CAT_ORDER.indexOf(cat);
  return i < 0 ? CAT_ORDER.length : i;
}

/**
 * Napredek iz vrstic v bazi ([{ game, key, title?, icon?, unlocked_at? }]).
 * @param {Object[]} rows
 * @param {{order?:string[]}} [opt] order: vrstni red iger (npr. live igre iz games.json); 'hub' je vedno prvi
 * @returns {{ total:number, unlocked:number, byGame:{ game:string, total:number, unlocked:number,
 *   cats:{ cat:string, label:string, items:{ ...def, unlocked:boolean, at:string|null }[] }[],
 *   extra:{ game, key, title, icon, at, label }[] }[], other:Object[] }}
 *   extra: odklenjeni dinamični/neznani ključi igre (ne štejejo); other: vrstice iger, ki jih katalog ne pozna
 */
export function progress(rows = [], { order = null } = {}) {
  const have = new Map();
  for (const r of rows || []) if (r && r.game && r.key) have.set(r.game + ':' + r.key, r);
  const games = byGame();
  let ids = [...games.keys()];
  if (order) {
    const rank = g => (g === 'hub' ? -1 : order.indexOf(g) < 0 ? 1e6 : order.indexOf(g));
    ids = ids.filter(g => g === 'hub' || order.includes(g)).sort((a, b) => rank(a) - rank(b));
  }
  const out = [];
  let total = 0, unlocked = 0;
  for (const g of ids) {
    const list = games.get(g);
    const cats = new Map();
    let gu = 0;
    for (const a of list) {
      const row = have.get(g + ':' + a.key);
      const item = { ...a, unlocked: !!row, at: row?.unlocked_at || null };
      if (row) gu++;
      if (!cats.has(a.cat)) cats.set(a.cat, []);
      cats.get(a.cat).push(item);
    }
    total += list.length;
    unlocked += gu;
    out.push({
      game: g, total: list.length, unlocked: gu, extra: [],
      cats: [...cats].sort((a, b) => catRank(a[0]) - catRank(b[0])).map(([cat, items]) => ({ cat, label: CATS[cat] || cat, items })),
    });
  }
  const other = [];
  for (const r of have.values()) {
    if (def(r.game, r.key)) continue;
    const grp = out.find(x => x.game === r.game);
    const dyn = dynamicOf(r.game, r.key);
    const x = { game: r.game, key: r.key, title: r.title || r.key, icon: r.icon || (dyn?.icon) || '🏆', at: r.unlocked_at || null, label: dyn?.label || 'Ostalo' };
    if (grp) grp.extra.push(x); else other.push(x);
  }
  return { total, unlocked, byGame: out, other };
}

/** Indeks kozmetike, ki jo odklene dosežek: 'igra:ključ' → [predmeti]. */
export function rewardsIndex(items) {
  const m = new Map();
  for (const it of items || []) {
    const k = it?.unlock?.achievement;
    if (!k) continue;
    if (!m.has(k)) m.set(k, []);
    m.get(k).push(it);
  }
  return m;
}
