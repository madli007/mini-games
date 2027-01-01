# Arkana

Zbirateljska igra s kartami iz slovenskih pripovedk. Bitja, uroki in zanke, daritve za močna bitja in odzivni sklad.
Del 1 (prompt 72): pravila (motor), set 1 »Zora« z 90 kartami, 6 prednastavljenih deckov, bot s tremi težavnostmi,
trening, peskovnik za decke in interaktivni vodič. Del 2 (prompt 73): iskre ✦, zbirka na strežniku, paketki z obredom
odpiranja, redkosti in različice s CSS holo, album, prah, začetni paket, decki iz zbirke. Del 3 (prompt 74): kampanja »Dežela arkan«.
Del 4 (prompt 75): dvoboj online in paketni turnir. Del 5 (prompt 76): menjava med igralci in tržnica. Del 6 (prompt 77):
2 proti 2, uganka dneva, 2. komplet »Mrak nad Barjem« in kozmetika.

<!-- ZEMLJEVID-MODULOV:BEGIN (ustvari: node tools/module-map.mjs <igra>) -->
## Zemljevid modulov

Ustvarjeno iz komentarjev na vrhu modulov (57 modulov, 15583 vrstic). Preberi to, nato samo module, ki jih spreminjaš
(`CLAUDE.md`, »Varčno s kontekstom«). Po spremembi modulov poženi `node tools/module-map.mjs arkana`.

| Modul | Vrstic | Vloga | Glavni izvozi |
|---|---|---|---|
| `bot/bot.js` | 271 | Arkana — bot. Vidi le viewFor (ne goljufa z nasprotnikovo roko ali deckom). Ocena stanja + iskanje 1–2 dejanj naprej po legalActions. Vajenec: … | `LEVELS`, `PERSONAS`, `evaluate`, `botConfig`, `chooseAction` |
| `bot/vzkliki.js` | 113 | vzkliki nasprotnikov med dvobojem (besedila in barva »glasu«) za bote treninga in šefe kampanje. | `QUIP_EVENTS`, `QUIP_GAP`, `QUIPS`, `QUIP_BY_NAME`, `quipPicker` |
| `campaign/data.js` | 425 | kampanja »Dežela arkan«: pokrajine, vozlišča, nasprotniki, decki, dialogi, pravila pokrajin. | `EXTRA`, `RESTRICT`, `PERSONA_ICON`, `REGIONS`, `NODES`, `MERCHANT_PRICE` … (+4) |
| `campaign/logic.js` | 194 | logika kampanje (čiste funkcije, brez DOM; testi v tests/arkana-kampanja.js). | `STAR`, `REPLAY_PER_DAY`, `REPLAY_GAP_SEC`, `popcount`, `deckOf`, `duelRules` … (+20) |
| `cards/index.js` | 15 | Arkana — register vseh kart (po id). | `SETS`, `ALL_CARDS`, `CARD` |
| `cards/kampanja.js` | 48 | ekskluzivne karte kampanje (set »kampanja«, 8 kart). | `KAMPANJA` |
| `cards/packs.js` | 205 | paketki, različice, prah, iskre (en vir resnice za klienta in strežnik). | `RARITIES`, `FINISHES`, `FINISH_NAME`, `ECONOMY`, `DUST`, `PACKS` … (+16) |
| `cards/set1.js` | 222 | 1. komplet »Zora arkan« (90 kart: 54 bitij, 20 urokov, 16 zank) Karte so podatki (ne koda). | `SET1` |
| `cards/set2.js` | 204 | 2. komplet »Mrak nad Barjem« (80 kart: 46 bitij, 20 urokov, 14 zank) Novi rodovi in mehaniki: Mrčes, Coprnica, Rastje · Zveza (condition.zveza) · … | `SET2` |
| `cards/zgodbe-pravila.js` | 96 | pravila odklepa zgodb (čiste funkcije, brez DOM; testi tests/arkana-zgodbe.js). | `NEED`, `ROD_MIN`, `PROSTE`, `odklepOf`, `prazno`, `checkZgodbe` … (+9) |
| `cards/zgodbe.js` | 281 | zgodbe kart in rodov iz slovenskega izročila (samo podatki; pravila odklepa: cards/zgodbe-pravila.js). | `ZGODBE_KART`, `ZGODBE_RODOV`, `ZGODBE`, `ZGODBA` |
| `cloud.js` | 121 | napredek online (shared/progress.js → hub.writeSave, tabela game_saves) Sloti: decki arkana:decks:<uid> (shranjeni decki iz peskovnika, do 20) … | `MAX_DECKS`, `keys`, `checkDeck`, `checkDecks`, `mergeDecks`, `STAT_KEYS` … (+6) |
| `collection.js` | 63 | stanje zbirke na klientu (samo prikaz; vse vrednosti hrani strežnik, supabase/games/arkana.sql). | `col`, `applyState`, `parseColl`, `loadCollection`, `owned`, `progress` … (+5) |
| `decks/presets.js` | 98 | Arkana — prednastavljeni decki (30 kart): 6 iz kompleta Zora arkan (en za vsak element, tudi začetni decki) in 2, ki mešata oba kompleta (set: … | `PRESETS`, `STARTER_PRESETS`, `presetById` |
| `decks/summary.js` | 64 | Arkana — decks/summary.js: povzetek decka za prikaz pri izbiri (element, glavna karta, krivulja ravni, slog igre). | `CURVE_MAX`, `deckElement`, `deckCurve`, `mainCard`, `deckStyle`, `deckSummary` |
| `draft/logic.js` | 161 | draft »vzemi in podaj«: paketki po 10 kart, podajanje, časovnik, bot drafter (čista logika, brez DOM). | `ELEMENTS`, `DRAFT`, `CARD_VAL`, `draftConfig`, `TOTAL`, `openPack` … (+11) |
| `engine/describe.js` | 231 | Arkana — besedilo karte iz učinkov (en vir resnice: JSON). | `KW`, `MECH`, `mechOf`, `TERMS`, `plural`, `effectText` … (+3) |
| `engine/game.js` | 1138 | motor pravil (čist JS, brez DOM-a, determinističen iz semena) createGame({ seed, players: [{ deck, name }], rules }) → stanje legalActions(state, … | `DEFAULT_RULES`, `TEAMS_2V2`, `RULES_2V2`, `defOf`, `teamOf`, `wonBy` … (+16) |
| `engine/hidden.js` | 244 | skrita informacija za dvoboj brez strežnika, ki bi delil karte (commit-reveal) 1. Vsak igralec i izbere zasebno seme seed_i in naključni prispevek … | `sha256hex`, `randomHex`, `canonDeck`, `commitOf`, `rcOf`, `sharedOf` … (+12) |
| `engine/rng.js` | 26 | Arkana — PRNG s stanjem v objektu (stanje dvoboja je navaden JSON, zato je dvoboj ponovljiv iz semena). | `rngFrom`, `rnd`, `rint`, `shuffle` |
| `engine/vocab.js` | 181 | Arkana — besednjak učinkov kart (gradniki JSON jezika) in validator. | `TYPES`, `SPELL_SUB`, `RARITIES`, `ELEMENTS`, `RODS`, `KEYWORDS` … (+17) |
| `game.js` | 809 | ovojnica igre: meni, trening, decki, statistika, pravila, rezultati. | `duelLogText` |
| `market/logic.js` | 210 | menjava in tržnica: konfiguracija (en vir za klienta in strežnik) in čista logika (prompt 76). | `MARKET`, `MSG_KEYS`, `priceBounds`, `feeOf`, `netOf`, `tradable` … (+11) |
| `music/score.js` | 138 | skladbe kot podatki (podlaga na element, meni, kampanja, jingla) in čista logika, ki iz njih naredi note. | `TRACKS`, `TABLE_TRACKS`, `pitch`, `parseMelody`, `compose`, `composeJingle` … (+2) |
| `music.js` | 193 | predvajalnik glasbe. | `scene`, `tense`, `release`, `finish`, `inJingle`, `info` |
| `online/duel-client.js` | 427 | dvoboj 1v1 in 2v2 prek stanja sobe (room.setState z expectedVersion), brez DOM-a. | `isoWeek`, `LEAVE_MS`, `GRACE_MS`, `newMatch`, `newGame`, `teamIn` … (+4) |
| `puzzle/logic.js` | 215 | uganka dneva: zapis, stanje, reševalec, izbor po dnevu, napredek (čiste funkcije, brez DOM). | `FILLER`, `DAY0`, `ARCHIVE_DAYS`, `dayNo`, `addDays`, `puzzleFor` … (+16) |
| `puzzle/puzzles.js` | 64 | Ustvarjeno: node tools/arkana-puzzles.mjs — ne urejaj ročno (zapis opisuje puzzle/logic.js). | `PUZZLES` |
| `sealed/logic.js` | 202 | paketni turnir (sealed): bazen, Osnova, pravila decka, samodejni deck za bote, pari turnirja. | `OSNOVA`, `IS_OSNOVA`, `SEALED`, `SEALED_RULES`, `SOLO_BOTS`, `poolFromSeeds` … (+16) |
| `sound.js` | 253 | zvoki dogodkov (Kenney CC0, sounds/ + ponovna raba iz kazina in motorista; rezerva je sinteza WebAudio), klici legend (AI posnetki), glasnosti … | `PREF_KEY`, `cleanPrefs`, `defaultMusic`, `isPhone`, `prefs`, `setPref` … (+21) |
| `ui/album.js` | 188 | album: vse karte kompleta po številki (001/090) + razdelek »Kampanja« (K1/7, nagrade šefov), manjkajoče kot temne silhuete z imenom, napredek po … | `albumScreen` |
| `ui/board.js` | 1430 | zaslon dvoboja (polje, roka, pregled karte, tarče, odzivi, animacije) new DuelView(root, opts) → .start() opts: { seed, players: [{ deck, name, … | `iconHTML`, `tableURL`, `deckElement`, `canMulligan`, `DuelView`, `LEVELS` … (+4) |
| `ui/campaign.js` | 398 | kampanja »Dežela arkan«: ilustriran zemljevid (SVG), uvod nasprotnika z dialogom, izbira decka, skrinje, trgovec, prikaz nagrad. | `camp`, `normProgress`, `applyCamp`, `loadCampaign`, `PERSONA`, `LEVEL_NAME` … (+12) |
| `ui/card.js` | 178 | Arkana — izris karte (okvir v HTML/CSS, ilustracija iz SVG sprite-a; če ima karta sliko v art/img/index.js, je slika čez SVG — ob napaki nalaganja … | `ELEMENT_ICON`, `elIcon`, `levelHTML`, `artImgHTML`, `ensureSprite`, `fitCard` … (+7) |
| `ui/deckbuilder.js` | 227 | urejanje decka: peskovnik (vse karte) ali »moj deck« iz zbirke (owned: karta → število izvodov) openDeckbuilder(root, { deck, onSave(deck), … | `deckWarnings`, `maxCopies`, `ownWarnings`, `openDeckbuilder` |
| `ui/deckcard.js` | 46 | Arkana — ui/deckcard.js: kartica decka za vse izbire decka (turnirski večer, dvoboj s prijatelji, trening, začetni deck). | `deckCardHTML`, `deckGridHTML`, `deckRowHTML` |
| `ui/draft-solo.js` | 142 | vadbeni draft: igralec in 7 botov (tri težavnosti), nato 3 dvoboji proti botom, ki so draftali ob njem. | `initDraftSolo`, `hasSolo`, `draftSolo` |
| `ui/draft.js` | 137 | miza drafta (zaslon): moj paketek, izbrane karte po ravneh, števec elementov, kdo še izbira; TV vidi le krog igralcev in paketkov, brez kart. | `draftTable` |
| `ui/fx-glsl.js` | 304 | senčilniki plasti učinkov (WebGL2, GLSL ES 3.00): udarec, sled, krog priklica, legenda, razpad karte, delci. | `QUAD_VS`, `IMPACT_FS`, `TRAIL_FS`, `SIGIL_FS`, `LEGEND_FS`, `SHARD_VS` … (+3) |
| `ui/fx-settings.js` | 77 | nastavitev »Učinki« (Samodejno / Polni / Manj / Izklopljeni) za plast ui/fx.js in 3D paketek: shranjena lokalno na napravo (arkana:fx, nikoli v … | `FX_KEY`, `FX_MODES`, `LESS`, `cleanFx`, `loadFx`, `setFxMode` … (+7) |
| `ui/fx.js` | 473 | plast učinkov čez mizo (WebGL2, brez knjižnic): napad, urok, prihod bitja, legendarni prihod in razpad karte po elementih. | `FX_ELEMENTS`, `NEUTRAL`, `elementOf`, `isLegend`, `causes`, `LEVELS_FX` … (+4) |
| `ui/market.js` | 572 | tržnica in menjava (prompt 76): zavihki Tržnica · Moji oglasi · Menjava · Pošta · Zgodovina. | `mk`, `ts`, `mkErr`, `loadMarket`, `loadTrade`, `unreadCount` … (+3) |
| `ui/menu.js` | 70 | Arkana — ui/menu.js: glavni meni (vhod v deželo): pokrajina dneva, gumb »Igraj«, ploščice načinov in zbirke, pomoč in nastavitve. | `PLAY`, `COLLECT`, `regionOfDay`, `duelsWins`, `menuHTML` |
| `ui/online.js` | 907 | dvoboj s prijatelji (soba 1v1 ali 2v2 — manjkajoče igralce zamenjajo boti): lobby, izbira in zaklep decka, DuelClient ↔ DuelView, časovnik, emote, … | `EMOTES`, `MODE_NAME`, `WATCH_SLOTS`, `CROWD`, `layoutPref`, `setLayoutPref` … (+19) |
| `ui/pack-demo.js` | 54 | testno odpiranje paketkov (?paketek=1). | `demoPack`, `packDemo` |
| `ui/pack3d-glsl.js` | 108 | senčilniki 3D paketka (WebGL2, GLSL ES 3.00): napihnjen ovitek iz folije, nazobčan rob, trak, ki se odlepi in odleti. | `TEAR_V`, `PACK_VS`, `PACK_FS` |
| `ui/pack3d.js` | 245 | 3D paketek pri odpiranju (WebGL2, brez knjižnic): obračanje za prstom, trganje folije, odlet traku, svetloba ob redkih kartah. | `wants3d`, `zoneOf`, `newTear`, `tearStart`, `tearMove`, `tearFront` … (+2) |
| `ui/packs.js` | 433 | paketki: trgovina (iskre, varovalka, verjetnosti), obred odpiranja, povzetek. | `bestOf`, `packHTML`, `walletHTML`, `pityText`, `oddsModal`, `shopScreen` … (+3) |
| `ui/puzzle.js` | 196 | uganka dneva (zaslon): ena pripravljena poteza na dan, »zmagaj to potezo«. Prvi poskus šteje (rešeno/ne, čas → lestvica s semenom uganka:<dan>), … | `initPuzzle`, `puzzleSeed`, `puzzleBadge`, `puzzleHome` |
| `ui/sealed.js` | 942 | paketni turnir (sealed): solo (3 boti, vedno močnejši; konec ob 2 porazih) in turnir v sobi (2–8 igralcev, boti zapolnijo mesta, 10 min za … | `BOTS`, `initSealed`, `sealedSolo`, `botDuel`, `builder`, `leaveSealedRoom` … (+3) |
| `ui/sound-settings.js` | 68 | okno »Zvok« (izklop, drsnika Glasba in Zvoki, vzkliki, govor), dostopno v meniju in med dvobojem. | `soundIcon`, `soundLabel`, `soundDialog` |
| `ui/tilt.js` | 63 | Arkana — nagib karte (holo): miška, žiroskop (deviceorientation, z gladenjem) ali počasno samodejno nihanje. | `attachTilt`, `tiltHTML`, `tiltAll` |
| `ui/tutorial.js` | 91 | interaktivni vodič (5 korakov na pripravljenem stanju, 3. poteza) Koraki: priklic · nastavitev zanke · napad · odziv z zanko · daritev za raven 7. … | `tutorialState`, `tutorialSteps`, `tutorialBot` |
| `ui/vecer.js` | 815 | turnirski večer v sobi (3–10 igralcev, TV neobvezen): lobby, izbira decka, žreb, krogi, lestvica, finale, podelitev. | `initEvening`, `createEvening`, `eveningHistory`, `eveningRoom`, `leaveEvening` |
| `ui/vzkliki.js` | 25 | vzkliki nasprotnika med dvobojem — oblaček s portretom in mrmranje (ali govor, sound.js). | `QUIET_KEY`, `quipsOff`, `talker` |
| `ui/zgodbe.js` | 130 | zgodbe kart in rodov — stanje (lokalno + cloud.js), obvestila ob odklepu, mreža v albumu, branje. | `initZgodbe`, `zgodbeStevec`, `zgodbaGumb`, `odkleniZgodbe`, `obvestiZgodbe`, `zgodbePoDvoboju` … (+2) |
| `vecer/logic.js` | 352 | turnirski večer: format in krogi, žreb parov, prosti krogi, odstopi, lestvica, finale, zgodovina. | `MIN_PLAYERS`, `MAX_PLAYERS`, `POINTS`, `BOT`, `DRAW_MS`, `BREAK_MS` … (+36) |

**Podatki:** `zvok/` (3 JSON).
**Testi:** `tests/arkana-2v2.js`, `tests/arkana-art.js`, `tests/arkana-decki.js`, `tests/arkana-draft.js`, `tests/arkana-dvoboj.js`, `tests/arkana-econ-sim.js`, `tests/arkana-fx.js`, `tests/arkana-kampanja.js`, `tests/arkana-klici.js`, `tests/arkana-kozmetika.js`, `tests/arkana-meni.js`, `tests/arkana-paketek.js`, `tests/arkana-set2.js`, `tests/arkana-sim.js`, `tests/arkana-trznica.js`, `tests/arkana-tv.js`, `tests/arkana-uganka.js`, `tests/arkana-vecer.js`, `tests/arkana-zbirka.js`, `tests/arkana-zgodbe.js`, `tests/arkana-zvok.js`, `tests/arkana.js` (`node tests/run-node.mjs arkana`).
**Orodja:** `tools/arkana-art.mjs`, `tools/arkana-draft-golden.mjs`, `tools/arkana-golden-text.mjs`, `tools/arkana-golden.mjs`, `tools/arkana-market-check.sql`, `tools/arkana-puzzles.mjs`, `tools/arkana-sql.mjs`.
<!-- ZEMLJEVID-MODULOV:END -->

## Pregled načinov

| Način | Igralci | Offline | Nagrada v iskrah |
|---|---|---|---|
| Trening | 1 proti botu | ✅ | 10 / 15 / 25 ✦ (Vajenec / Vešč / Mojster), 5 na dan |
| Dnevni izziv (uganka) | 1 | ✅ (brez lestvice) | — (XP, kovanci, niz, lestvica) |
| Kampanja »Dežela arkan« | 1 proti botu | — | prve zmage, zvezdice, skrinje, do 10 ponovitev na dan |
| Dvoboj 1 proti 1 | 2 | ✅ v zavihkih | 30 ✦, 5 na dan, največ 2 proti istemu nasprotniku |
| Dvoboj 2 proti 2 | 1–4 + boti | ✅ v zavihkih | 30 ✦ iz iste dnevne meje, če je v nasprotni ekipi človek |
| TV in gledalci (1v1, 2v2) | TV + igralci + do 6 gledalcev | ✅ v zavihkih | kot dvoboj; dosežek »Pred občinstvom« |
| Turnirski večer | 3–10 + TV in gledalci | ✅ v zavihkih (prednastavljeni decki) | vsak dvoboj kot dvoboj 1 proti 1 (ista dnevna meja); 3 dosežki |
| Paketni turnir (sealed) | 1 ali soba do 8 | — | 0 / 100 / 300 / 600 ✦ po zmagah |
| Vadbeni draft | 1 + 7 botov | ✅ | — (samo XP in kovanci); 3 dvoboji proti botom z mize |
| Draft »vzemi in podaj« | soba 2–8 + boti, TV | ✅ v zavihkih (vadba brez vstopnine) | kot paketni turnir (ista vstopnina, tedenska meja in nagrade) |
| Paketki, album, tržnica, menjava | — | — | prodaja kart na tržnici |

**Iskre ✦: viri** — začetek 300, dnevna nagrada 50, trening, dvoboji, kampanja, turnir, prodaja na tržnici.
**Ponori** — paketki (100), vstopnina turnirja (300), trgovec v kampanji, nakup na tržnici in provizija 5 %, kozmetika za iskre
(700–1200). Iskre se ne menjajo s kovanci v nobeno smer.

**Verjetnosti paketka** (enake za oba kompleta, varovalka za vsak komplet posebej): 7 navadnih; reža »redka ali boljša« 75 / 20 / 5 %;
zlata reža 50 / 32 / 18 % (redka / super / ultra); najkasneje vsak 10. paketek ima ultro; ultimativna ≈ 1 na 40, duh ≈ 1 na 300 paketkov.

## Pravila Arkane

**Cilj.** Vsak igralec ima 4000 vitalnosti. Zmaga, kdor nasprotnikovo vitalnost spravi na 0. Kdor mora vleči karto
iz praznega decka, izgubi. Predaja je poraz. (Varovalka: po 90 potezah zmaga višja vitalnost.)

**Deck.** 30–40 kart, največ 3 enake, karta z oznako *Edinstvena* le enkrat.

**Začetek.** Vsak vleče 5 kart in lahko enkrat zamenja poljubne izmed njih (premešajo se nazaj, vleče enako število).
Kdor začne, v prvi potezi ne vleče in ne napada.

**Poteza.** *Zora* (vlečeš karto, sprožijo se učinki »na začetku poteze«) → *Glavna faza* → *Boj* → *Mrak* (učinki
»ob koncu poteze«, v roki ostane največ 8 kart — odvečne odvržeš).

**Glavna faza.**
- **Priklic** — enkrat na potezo prikličeš bitje: odkrito v napad ali obrnjeno v obrambo. Bitja ravni 1–4 brez daritve.
  Za bitje ravni 5 ali več **daruješ** svoja bitja s polja, katerih ravni skupaj dosežejo raven novega bitja
  (npr. 4 + 3 za raven 7). Šteje vsota ravni, ne število bitij: dve bitji ravni 2 (skupaj 4) ne zadoščata za bitje ravni 5. Polje ima 5 mest za bitja.
- **Obrni** obrnjeno bitje (razkrije se v napad, sproži se »ob razkritju«) ali **spremeni položaj** (enkrat na potezo, ne
  v potezi priklica).
- **Uroki** — *navadni* delujejo enkrat in gredo v Pozabo, *trajni* ostanejo na polju, *hitri* se lahko odigrajo zdaj
  ali nastavijo obrnjeni in uporabijo kot odziv v nasprotnikovi potezi. 4 mesta za uroke in zanke.
- **Zanke** se nastavijo obrnjene in sprožijo na nasprotnikov napad, priklic ali urok — **šele od naslednje poteze**.

**Boj.** Vsako odkrito bitje v napadu enkrat napade.
- Napad proti napadu: šibkejše je uničeno, razlika gre od lastnikove vitalnosti; pri enakih sta uničeni obe.
- Napad proti obrambi: če je NAP večji od OBR, je branilec uničen (brez škode, razen s *Prebojnostjo*); če je manjši,
  razliko izgubi napadalec. Obrnjeno bitje se ob napadu razkrije.
- Nasprotnika brez bitij napadeš neposredno. Bitja s *Stražo* (odkrita) moraš napasti najprej.

**Odzivi in sklad.** Na napad, priklic ali urok se nasprotnik lahko odzove z zanko ali hitrim urokom, na ta odziv
spet prvi igralec … Ko nihče ne doda ničesar, se sklad razreši od zadnjega proti prvemu. *Preklic* ustavi člen pod sabo.
Okno za odziv se odpre le, če igralec ima veljaven odziv.

**Ključne besede.** *Straža*, *Prebojnost*, *Odmev* (učinek ob priklicu se ponovi ob uničenju), *Krinka* (obrnjeno ne
more biti tarča urokov in zank), *Edinstvena*. Vse učinke opisuje [`engine/effects.md`](engine/effects.md).

## Igranje

- **Trening**: izbereš svoj deck (prednastavljen ali svoj veljaven), nasprotnikov deck (ali naključen), težavnost
  (Vajenec, Vešč, Mojster) in kdo začne. Tapni karto → velik pregled z gumbi dejanj; tarče utripajo, neposreden napad
  je tap na nasprotnikovo vrstico. Na namizju lahko karto tudi povlečeš na polje ali na tarčo. Gumb »Hitro« pospeši bota
  in animacije, dnevnik dvoboja je pod mizo.
- **Osvežitev strani sredi dvoboja**: dvoboj se shrani lokalno (seme + dejanja) po vsakem dejanju. Meni ponudi
  »Nadaljuj« (dvoboj se obnovi do zadnjega dejanja) ali »Predaj« (šteje kot poraz s predajo). Vodič se ne shrani —
  osvežitev ga začne znova.
- **Rezultat**: statistika, »Znova« (nov dvoboj z enakimi nastavitvami), »Ponovi dvoboj« (ogled posnetka), »Kopiraj
  dnevnik« (berljiv dnevnik + koda za ponovitev v odložišče).
- **Decki**: peskovnik z vsemi kartami, filtri, krivulja ravni, števec 30–40, opozorila, kopija predloge, ime,
  izvoz/uvoz kode (`AK1.` + base64), do 20 shranjenih deckov.

**Kartica decka** (`ui/deckcard.js`, enaka pri vseh izbirah razen v kampanji): glavna karta, element, slog in krivulja ravni se
izračunajo iz kart (`decks/summary.js`), zato delujejo tudi za lastne decke. Zahtevnost je ročna (`diff` v `decks/presets.js`:
1 za začetnike, 2 srednje, 3 za izkušene) in ne vpliva na strežniški zaklep. Testi: `tests/arkana-decki.js`.

## Napredek

Online prek `shared/progress.js` (`cloud.js`): slot `decki` (shranjeni decki, z nagrobniki za izbrise) in slot
`napredek` (statistika, zmage po prednastavljenih deckih, opravljen vodič). Lokalno ostanejo le nastavitve (zvok,
hitrost, zadnja izbira) in tekoči dvoboj. Po vsakem dvoboju `hub.reportGame`, XP (15, +20 za zmago, +15 za zmago proti
Mojstru; v kampanji 20/+25/+45 za šefa), dogodka `arkana:win` in `arkana:big` (priklic ravni 6+) za naloge, dosežki iz `shared/achievements.js`.

## Bot

`bot/bot.js`: hevristična ocena stanja + iskanje. *Vajenec* gleda eno dejanje naprej in se v 25 % zmoti, *Vešč* izbere
najboljše dejanje po oceni, *Mojster* oceni cel načrt poteze (zaporedje dejanj) in nasprotnikov najboljši odgovor.
Bot vidi le `viewFor` (brez skritih kart). Odločitev traja < 15 ms (test: < 300 ms), med dejanji je ~0,65 s premora.
Mojster proti Vešču zmaga ~60 %, Vešč proti Vajencu ~61 %.

## Simulacija ravnotežja

`node tests/arkana-sim.js --n 200` — Vešč proti Vešču, 200 dvobojev na par (100 z vsako stranjo na začetku).
Test pade, če je kateri par izven 35–65 %. Zadnji zagon (12. 12. 2026), odstotek zmag vrstice proti stolpcu:

| | Ogenj | Voda | Zemlja | Zrak | Svetloba | Senca |
|---|---|---|---|---|---|---|
| **Kresni ogenj** | — | 45 % | 45 % | 59 % | 46 % | 56 % |
| **Globine Ljubljanice** | 55 % | — | 41 % | 37 % | 40 % | 56 % |
| **Pohorski škrati** | 55 % | 60 % | — | 55 % | 41 % | 41 % |
| **Vetrovi Nanosa** | 42 % | 63 % | 45 % | — | 43 % | 58 % |
| **Straža svita** | 54 % | 60 % | 60 % | 57 % | — | 43 % |
| **Nočna mora** | 44 % | 44 % | 59 % | 42 % | 57 % | — |

Prvi igralec zmaga 50,5 %, povprečno 9,1 poteze na igralca (3000 dvobojev, 8,4 s). En par (Voda : Zrak 37/63) je
izven ciljnih 40–60 %, a znotraj meje testa; Voda je najšibkejši deck (povprečno 46 %).

## Zbirka (prompt 73)

Samo online (`supabase/games/arkana.sql`, `hub.arkana(fn)`); offline: »Zbirka deluje samo s povezavo«, trening in peskovnik
delujeta naprej. Klient nikamor ne piše neposredno — vse gre skozi `private.*` (security definer) z `public` ovojnicami.

- **Iskre ✦** (`arkana_wallets`, dnevnik `arkana_ledger`) so zaprt sistem: s kovanci 🪙 se ne menjajo v nobeno smer. Viri: ob
  prvem obisku 300 ✦, dnevna nagrada 50 ✦, zmaga v treningu (Vajenec 10, Vešč 15, Mojster 25; največ 5 na dan, najmanj 45 s
  med njimi; `arkana_reward`) in kampanja (spodaj). Menjava 20 🪙 → 50 ✦ je bila odstranjena (dec. 2026), nagrade so dvignjene.
- **Paketek »Zora arkan«** (100 ✦, odpri 1 ali 5): 9 kart = 7 navadnih, reža »redka ali boljša« (redka 75 %, super 20 %,
  ultra 5 %) in zlata reža (50 / 32 / 18 %). V paketku se karta ne ponovi. Različica za vsako karto posebej: ultimativna 0,28 %
  (≈ 1 na 40 paketkov), duh 0,44 % samo pri super in ultra (≈ 1 na 300). **Varovalka:** najkasneje vsak 10. paketek ima ultro
  (števec je viden). Verjetnosti so javne (gumb »Verjetnosti«). Žreb teče v Postgresu (`private.arkana_roll`, mulberry32,
  seme iz `extensions.gen_random_bytes`), JS kopija v `cards/packs.js` je enaka do bajta (golden test, 198 primerov).
  `arkana_open_pack` v eni transakciji zaklene denarnico, porabi najprej neodprte paketke (`arkana_packs`), nato iskre,
  zapiše zbirko, varovalko, `arkana_pack_log` in `arkana_ledger`; omejitev 4 klicev na sekundo in 100 paketkov na dan.
- **Začetni paket** (`arkana_starter`, enkrat): karte enega od 6 deckov + 3 neodprti paketki.
- **Prah ◇**: razstavi 5 / 20 / 80 / 300 (navadna / redka / super / ultra), ultimativna ×4, duh ×20. »Razstavi odvečne«
  obdrži 3 izvode vsake karte in vse različice. Izdelava samo navadnih (50 ◇) in redkih (200 ◇) v osnovni različici, do 3 izvode.
- **Album**: številke 001/090, manjkajoče kot silhuete (z imenom), napredek po redkostih in različicah, filtri, podrobnosti
  z izdelavo/razstavljanjem, album prijatelja (samo branje).
- **Decki**: »Moji decki« samo iz zbirke (deckbuilder pokaže »imaš N«, ne doda kart, ki jih nimaš, ob shranjevanju opozori, kaj
  manjka) in »Peskovnik« (vse karte, samo trening). V treningu se moj deck z manjkajočimi kartami igra kot peskovnik.
- **Holo** samo s CSS (maske, gradienti, blend), nagib z miško, žiroskopom ali samodejnim zibanjem; na plošči zmanjšan;
  nastavitev »Holo učinki« ga izklopi; `prefers-reduced-motion` je spoštovan.

**Odločitve.** Zbirke so berljive vsem prijavljenim (RLS `select true`) zaradi albuma prijatelja in tržnice (76); denarnice,
paketki in dnevniki le lastniku. Strežnik hrani le povzetek karte (`cardData`: ime, vrsta, element, raven) — pravila in
besedila ostanejo v `set1.js`, `node tools/arkana-sql.mjs --write` obnovi blok, test preveri ujemanje.

**Gospodarstvo** (`node tests/arkana-econ-sim.js`, 300 igralcev; tipičen igralec brez kampanje: dnevna nagrada, 5 zmag Vešč):

| | rezultat | cilj (test) |
|---|---|---|
| iskre na dan | 125 ✦ (50 + 5×15) | |
| paketkov na dan | 1,33 | 1–2 |
| 50 % albuma | 1. dan (začetni deck + 3 paketki) | |
| 90 % albuma | 18. dan | 10–30 |
| 100 % albuma (mediana / 90. percentil) | 71. / 117. dan | 45–95 |
| ultra na paketek | 25,0 % z varovalko (23,3 % brez) | |
| ultimativna / duh | ≈ 1 na 40 / 1 na 303 paketkov | |

Prompt je predlagal 90 % v 4–6 tednih; s 7 navadnimi kartami na paketek in izdelavo navadnih je 90 % hitreje (~2 tedna),
zadnje super in ultra pa zahtevajo ~2 meseca, kar je bolj pomembno za dolgoročni cilj. Zato cilj 90 % 10–30 dni.

## Kampanja (prompt 74)

**Dežela arkan**: ilustriran SVG zemljevid (`ui/campaign.js`) s petimi pokrajinami — Pohorski gozd (Zemlja), Ljubljansko
barje (Voda), Kras (Zrak), Triglavsko pogorje (Svetloba), Morin grad (Senca). V vsaki so štirje nasprotniki in šef
(25 dvobojev), poleg tega trgovca (dnevna ponudba karte), trije izzivi z omejitvijo decka in pet skrinj. Vozlišča se
odklepajo po vrsti (naslednja pokrajina po šefu prejšnje), izzivi in skrinje z zvezdicami pokrajine. Zemljevid je
navpičen in se na telefonu drsi; ob odprtju se pomakne na naslednjega nasprotnika.

- **Podatki** (en vir): `campaign/data.js` — nasprotniki (ime, naziv, rod in barve za portret iz istega generatorja kot
  karte, opis, tematski deck, osebnost, raven bota, dialogi *pred dvobojem / ob prvi daritvi / ob zmagi / ob porazu*),
  pravila pokrajin, zvezdice, nagrade. `campaign/logic.js` — odklepanje, zvezdice, nagrade, omejitve deckov,
  `campaignConfig()` za strežnik (`tools/arkana-sql.mjs` → `public.arkana_config 'campaign'`).
- **Zvezdice** (bitna maska): zmaga · zmaga z vsaj X vitalnosti · dodatni pogoj (brez urokov, brez zank, brez daritev,
  deck iz zbirke, v N potezah, priklic ravni N). Skupaj 84 (25 dvobojev + 3 izzivi).
- **Pravila pokrajin** so parametri motorja (`rules.field`, `rules.vitBy`), ne posebna koda: aure (`+NAP/OBR` za element,
  rod, raven; za oba ali enega igralca), sprožilca `onTurnStart` in `onDestroy` (škoda, zdravljenje, vlečenje),
  različna začetna vitalnost. Validator `checkRules` v `engine/vocab.js`. Šefi: Škratji kralj (Zemlja +300 OBR),
  Barjanski zmaj (vsak izgubi 100 na začetku poteze), Erazem Predjamski (5000 vitalnosti, od 3. poteze karta več),
  Zeleni lovec (6000 vitalnosti), Morana (5000, Senca +300 NAP, uničeno bitje stane lastnika 200).
- **Ekskluzivne karte** (set `kampanja`, K1/7–K7/7, `cards/kampanja.js`): samo nagrade šefov — Krona Pohorja, Barjanski
  zmaj, Kolišče, Predjamski grad, Zeleni lovec, Morana, Ledeni dih. Niso v paketkih in jih ni mogoče izdelati; v albumu
  so v razdelku »Kampanja« z namigom, kateri šef jih podari.
- **Osebnosti bota** (`bot/bot.js` `PERSONAS`): *agresiven*, *previden*, *zankar*, *kombo*, *kaotičen* — uteži ocene
  stanja + pravila odločanja (prednost napadov, nastavljanja, velikih priklicev, varčevanje daritev, naključne napake).
  Vse je deterministično iz semena dvoboja. Bot pri mulliganu obdrži veliko bitje (kombo) in pozna pravilo pokrajine,
  ker ga motor upošteva v `stats` in oceni stanja. Šefe uglašuje še `random` (delež napak) in `reply: false` (Mojster
  brez pogleda na nasprotnikov odgovor).
- **Decki**: prednastavljeni in »moji decki« (iz zbirke; manjkajoče karte blokirajo z razlogom), peskovnik ne.
  Izzivi omejijo deck (največ raven 4 · en element · brez ultra).
- **Nagrade na strežniku** (`arkana_campaign_win`): prva zmaga 20–40 ✦ (šef 80 ✦ + 2 paketka + ekskluzivna karta),
  posamezni nasprotniki karto ali paketek, vsaka nova zvezdica 4–8 ✦, ponovitev 3–9 ✦ (največ 10 nagrajenih na dan,
  vsaj 45 s narazen), skrinje paketek/iskre/prah, trgovec redko 150 ✦ / super 450 ✦ (ena karta na dan). Strežnik preveri
  odklepanje, dvojno prvo nagrado, dnevne omejitve in velikost povzetka; shrani povzetek (prstni odtis decka, seme, poteze,
  vitalnost, dnevnik dejanj). Zvezdic strežnik ne more preveriti (časten način, kot lestvice) — zvezdica prinese le
  enkratno majhno nagrado.
- **Samo online** (odločitev): kampanja deli iskre in karte, zato je kot zbirka samo s povezavo (»Kampanja deluje samo s
  povezavo«); trening, predloge, peskovnik in vodič ostanejo offline. Tekoči dvoboj kampanje preživi osvežitev strani.
- **Hub**: `reportGame` po vsakem dvoboju, XP 20 (+25 zmaga, +45 šef), dogodka `arkana:camp` in `arkana:boss` (naloga
  »Premagaj šefa v kampanji Arkane«), dosežki `poglavje-1`…`-5`, `finale` (vseh 25), `vse-zvezdice`.

### Težavnost (simulacija `node tests/arkana-sim.js --campaign --n 100`)

Igralec je bot Mojster; »preset« = povprečje šestih prednastavljenih deckov, »dober« = uglašen deck za pokrajino
(`GOOD_DECKS`, z nagradami prejšnjih šefov). Cilji: 1. poglavje s predlogo 70–90 %, finale s predlogo < 30 %, z dobrim
deckom 45–70 %. Simulacija ne upošteva omejitev izzivov.

| Pokrajina | Nasprotnik | preset | dober |
|---|---|---|---|
| 1 | Škrat Pikec | 97 % | 100 % |
| 1 | Medvedka Mrmra | 65 % | 87 % |
| 1 | Smolar Jaka | 76 % | 92 % |
| 1 | Vila Pohorka | 94 % | 98 % |
| 1 | 👑 Škratji kralj | 72 % | 88 % |
| 2 | Koliščar Bor | 61 % | 68 % |
| 2 | Vešča Zalka | 80 % | 93 % |
| 2 | Povodna deklica Lina | 61 % | 69 % |
| 2 | Črni mlinar | 73 % | 89 % |
| 2 | 👑 Barjanski zmaj | 63 % | 75 % |
| 2 | ◆ izziv Megla nad Ižico | 86 % | 94 % |
| 3 | Kraški pastir Tone | 48 % | 90 % |
| 3 | Burjač | 72 % | 90 % |
| 3 | Človeška ribica Proteja | 53 % | 63 % |
| 3 | Jamska vila Škocjanka | 66 % | 80 % |
| 3 | 👑 Erazem Predjamski | 27 % | 62 % |
| 3 | ◆ izziv Vrtača brez dna | 60 % | 87 % |
| 4 | Trentar Andrej | 28 % | 72 % |
| 4 | Ajdovska deklica | 60 % | 82 % |
| 4 | Kresnica Mila | 46 % | 76 % |
| 4 | Bela žena s Komne | 33 % | 52 % |
| 4 | 👑 Zeleni lovec | 39 % | 75 % |
| 4 | ◆ izziv Severna stena | 41 % | 67 % |
| 5 | Volkodlak Rajko | 36 % | 65 % |
| 5 | Grobni čuvaj | 46 % | 79 % |
| 5 | Vedomec Mrak | 38 % | 72 % |
| 5 | Kralj Matjaž | 41 % | 65 % |
| 5 | 👑 Morana | 24 % | 53 % |

1. poglavje s predlogo povprečno 81 %. Erazem je bil sprva pretežak (7–12 % s predlogo): začetna vitalnost skoraj ne
vpliva, odločilna je raven bota, zato ima Mojster brez pogleda na odgovor in nekaj napak.

### Gospodarstvo s kampanjo (`node tests/arkana-econ-sim.js`)

Enkratne nagrade kampanje (6 pokrajin): ~1850 ✦ + 22 paketkov + 700 ◇ (≈ 40 paketkov). Igralec, ki dnevno odigra ~0,8 novega
vozlišča in 5 ponovitev, odpre ~2,4 paketka na dan in zbere album 1. kompleta v ~40 dneh (brez kampanje 71). Cilji: 20–45 paketkov,
album 30–85 dni, 1–2,6 paketka na dan.

## Dvoboj online (prompt 75)

Meni → »🤝 S prijatelji«: host ustvari sobo (koda ali povezava `?room=`), nasprotnik se pridruži. Host izbere
decke (**lastni** iz zbirke, **prednastavljeni**, **zrcalni** — oba isti prednastavljeni, **peskovnik** — vse karte),
čas za potezo (60/90/180 s ali brez), vitalnost (4000/6000) in najboljši iz 1 ali 3. Poteze gredo v `room_state`
(`setState` z `expectedVersion`, ob konfliktu klient ponovno prebere in poskusi znova; `pushMove` za dnevnik).
Igralec, ki zamudi čas, izgubi igro. Po osvežitvi se dvoboj nadaljuje. Če nasprotnik odide, teče odštevanje 2 minuti,
nato zmaga s predajo. Animacije so enake kot proti botu. Pet stalnih emotov (izklopljivih), brez klepeta.

Nagrade: zmaga z lastnim ali prednastavljenim deckom da iskre (`arkana_reward('duel', soba)`, dnevna meja in meja na
nasprotnika), peskovnik in zrcalni brez. Vsaka tekma kliče `hub.reportGame({ won, players: 2 })`, šteje v tedensko lestvico
zmag v dvobojih in v oceno (Elo) na profilu. Dosežki: `arkana:prvi-online`, `zmaga-online`, `10-zmag`, `3-0`.

Offline (`?offline=1`) deluje dvoboj v več zavihkih s prednastavljenimi, zrcalnimi decki in peskovnikom; lastni decki in
paketni turnir pokažeta »… deluje samo s povezavo«.

## TV, gledalci in krmilnik (prompt 99)

Soba dvoboja (1v1: 2 + 6 mest, 2v2: 4 + 6) ima `settings.watch`: **TV** (`hub.device`, `?tv=1`) in **gledalci**
(gumb »👀 Gledam« v lobbyju, `room.setWatching`) niso sedeži — ne štejejo v `minPlayers`, ne vodijo botov, ne zaklepajo deckov
in nikoli ne pišejo `room_state`. Gledalec se lahko pridruži tudi med tekmo (`hub.joinRoom(code, { watch: true })`, RPC
`join_room(p_code, p_watch)`), osvežitev ali pozen prihod ujameta stanje iz traku.

- **Javni pogled:** `engine/hidden.js` → `watchGame` (vsi `orders` = null) + `applyMove(state, mv, [])` na vsaki potezi traku;
  `publicView(state)` = `viewFor(state, -1)`. Gledalec pozna le karte, ki so bile **javno razkrite** (odigrane, razkrite iz roke).
  Test `tests/arkana-tv.js`: 20 dvobojev z gledalcem, 2v2 s poznim gledalcem (0 zapisov, enak zmagovalec).
- **TV pogled** (`DuelView` mode `'tv'`): lobby z veliko kodo in QR, miza 16:9 brez gumbov in stranskega panela, roke kot
  hrbti s številom, zadnja odigrana karta v velikem, počasnejše animacije (×1,6, brez »Hitro«), napisi dogodkov po enega,
  veliki emoti, »iz publike« (gledalci: 1 emote na 5 s), zvok glasneje (telefoni tiše), zaslon rezultatov s statistiko
  (najmočnejše bitje, škoda, odigrane karte, izgubljena bitja). Če je host TV, prvi sedež začne (»▶ Začni dvoboj«, sporočilo
  `ak-start`) in vpraša za revanšo (`ak-again`).
- **Krmilnik** (telefon, »🎮 Krmilnik«, lokalna nastavitev `arkana:layout`): velika roka in gumbi (≥ 44 px), majhno polje,
  375×812 brez drsenja.
- Dosežek `pred-obcinstvom`: zmaga v dvoboju, ki ga gleda TV ali vsaj en gledalec (TV dosežkov ne dobi).

## Turnirski večer (prompt 100)

Dvoboj s prijatelji → **»🏆 Nov večer«** (na TV-ju »🏆 Turnirski večer«). 3–10 igralcev, vsak zaklene en deck za cel večer.

- **Sobe:** soba večera hrani igralce, razpored, kode in rezultate (`room_state`, piše jo host). Vsak dvoboj teče v **svoji
  stranski sobi** (`hub.createSideRoom`), zato zaklep decka, `match_end` in nagrada delujejo kot v navadnem dvoboju. Shema baze
  je ista. Sobo dvoboja odpre prvi igralec para in kodo vpiše prek hosta; igralca vstopita sama.
- **Oblika** (`vecer/logic.js` → `planFor`): do 6 igralcev vsak z vsakim, od 7 švicarski sistem (3 krogi do 8, sicer 4), nato
  finale najboljših dveh (najboljši iz 3). Host lahko izbere tudi izločanje, število krogov, vitalnost, čas poteze in bota za liho mesto.
- **Točke:** zmaga 3. Pri enakih točkah odločijo medsebojni dvoboji (če so vsi izenačeni igrali med seboj), nato razlika
  vitalnosti, nato žreb. Prost krog v švicarskem sistemu šteje kot zmaga, pri vsak z vsakim ne prinese točk.
- **Odhod:** sredi dvoboja 2 min za vrnitev, nato predaja; kdor na začetku kroga manjka, ima 4 min. Kdor se vrne, igra naslednji
  krog. »Odstopam« je dokončno. Če odide host, vodenje prevzame naslednji; vodja lahko z ⚖ dvoboj ponovi ali ga odloči.
- **TV ni nujen.** Razpored, vitalnosti v živo (broadcast `vc-live`, brez baze) in lestvico vidi vsak. Kdor čaka, lahko gleda.
  TV kaže semafor, vrti dvoboje (»⏸ Ustavi vrtenje dvobojev«), najboljšo potezo kroga, finale in podelitev.
- **Shramba:** zgodovina večerov v slotu `vecer` (`cloud.js`). Dosežki `vecer-prvak`, `vecer-neporazen`, `vecer-organizator`.
- Testi: `tests/arkana-vecer.js` (vsi formati za 3–10 igralcev, odhodi, izenačenja, stranske sobe).

## Online in skrita informacija

Stanje sobe vidita oba igralca, zato v njem ni decka, roke ali vrstnega reda kart. Motor teče v načinu skrite informacije
(`engine/hidden.js`): vsak klient pozna le svoj deck; ko motor potrebuje karto, ki je drugi ne pozna (vlečenje, razkritje),
lastnik objavi njen id v dnevniku poteze (`pend` → odgovor). Pogled `viewFor(igralec)` nikoli ne vsebuje nasprotnikove roke
ali decka (test »viewFor no-leak«).

**Commit-reveal.** Pred igro vsak igralec objavi zavezo `sha256(seed|deck)` (seed je njegovo naključno število `r`), skupni
seed za mešanje pa je `sha256(r_A|r_B)` — nobeden ga ne more izbrati sam, ker `r` razkrije šele, ko je druga zaveza že
objavljena. Po koncu igre oba razkrijeta deck in `r`; klient preveri zavezo in ponovno odigra celoten dnevnik z resničnimi
decki. Neujemanje (drug deck, izmišljena karta, napačno mešanje) da izid »neveljavno«: brez nagrad in opozorilo obema.

**Strežnik.** `arkana_lock_deck` ob začetku tekme preveri lastništvo kart (lastni deck), ujemanje s predlogo
(prednastavljeni) ali z bazenom (sealed) in shrani hash decka; `arkana_match_reveal` vrne nasprotnikov deck šele, ko
sta oba zapisala konec (ali po časovni meji), prej le hash. Rezultat `arkana_match_end` šteje le, če se igralca strinjata
(sicer `disputed`, brez nagrade). Tabela `arkana_match_decks` za klienta ni berljiva.

**Znane omejitve.** Igralec pozna vrstni red svojega decka (izračuna ga iz skupnega seeda); nekaj id-jev kart, ki so
na mizi obrnjene, je v podatkih (čarovnik v konzoli jih lahko vidi). Goljufanje z decki in izidi pa se zazna.

## Paketni turnir (sealed)

- **Solo:** vstopnina 300 ✦ ali 1 vstopnica, 6 paketkov → bazen + neomejene karte Osnove, deck najmanj 20 kart, vitalnost
  4000. Trije dvoboji proti botom naraščajoče moči, konec ob 2 porazih. Bazen ostane, turnir se po osvežitvi nadaljuje.
- **Soba:** 2–8 igralcev, gradnja 10 min; do 4 igralci vsak z vsakim, 5–8 izločanje ali švicarski sistem (host izbere);
  prazna mesta zapolnijo boti. Igralec, ki odide, izgubi preostale dvoboje.
- **Nagrada:** vse karte iz bazena v zbirko + iskre po zmagah: 0 / 100 / 300 / 600 ✦ (0–3 zmage). Strežnik
  (`arkana_sealed_*`) hrani bazen in deck, preveri, da je deck iz bazena, in zahteva razmik med rezultati.

### Gospodarstvo (`node tests/arkana-econ-sim.js --sealed`)

Pričakovan povrnjen delež vstopnine v iskrah (60 turnirjev na igralca, igra se spreminja med zagoni za nekaj stotink): šibek igralec (Vajenec) 0,60× (povprečno 1,25 zmage), povprečen (Vešč) 0,81× (1,57), močan (Mojster) 0,96× (1,73); tri zmage dajo 2×.
Karte iz bazena (≈ 54) so vredne približno 600 ✦ prahu oziroma paketkov, zato se turnir vedno splača bolj kot nakup
6 paketkov, a iskre same niso vir dobička.

## Draft »vzemi in podaj« (prompt 101)

- **Pravila** (`draft/logic.js`, `DRAFT`): 3 paketki po 10 kart (8 navadnih + redka + zlata), vsak vzame eno in poda ostanek (levo, desno,
  levo) → 30 kart, deck 20–40 z Osnovo. Čas za izbiro 40 / 30 / 20 s po številu kart; ob izteku gre izbrana karta, sicer izbere bot.
  Dvoboji po draftu imajo **naključnega začetnika** (`DRAFT_RULES`; v paketnem turnirju proti botu začne igralec).
- **Boti** (Vajenec, Vešč, Mojster) ocenijo karto po vrednosti in že zbranih elementih; vse je določeno s semenom, enako v JS in SQL
  (`node tools/arkana-draft-golden.mjs` izpiše poizvedbo in md5).
- **Trening** (`ui/draft-solo.js`): brez povezave in vstopnine, shranjena lokalno, nadaljuje se po osvežitvi.
- **Soba** (`ui/sealed.js`, `mode: 'draft'`): vstop (90 s za vstopnino) → draft → gradnja → turnir. Do 4 igralci miza za 4, sicer za 8.
  Kdor manjka 20 s, zanj izbira bot; po vrnitvi izbira spet sam. TV kaže mizo in kdo še izbira, nikoli kart.
- **Strežnik** (`arkana_draft_begin`, `_state`, `_pick`; tabela `arkana_drafts` brez dostopa za odjemalca): paketke odpre in izbire preveri
  strežnik, igralec dobi samo svoj paketek. Stanje bere anketa na 4 s in sporočilo `ak-dr`, ko gredo paketki naprej. Nezačet draft vrne
  vstopnino po 10 min; začetega dokončajo boti; turnir, zapuščen 3 ure, se zaključi (karte v zbirko, iskre po zmagah).
- **Gospodarstvo** (`node tests/arkana-econ-sim.js --draft [--boti vajenec|vesc|mojster]`, 400 draftov): z boti Vešč šibek 0,71×, povprečen
  0,79×, močan 0,99× vstopnine; kart je 30 namesto 54, zato je prahu manj kot v paketnem turnirju.

## Menjava in tržnica (prompt 76)

Samo s povezavo (offline: »Deluje samo s povezavo«). Vse, kar premika karte ali iskre, je RPC v `supabase/games/arkana.sql`
(razdelek MENJAVA IN TRŽNICA); klient le prikazuje. Konfiguracija: `market/logic.js` (`MARKET`) → blok ARKANA_DATA
(`node tools/arkana-sql.mjs --write`), test preveri enakost.

- **Menjava:** izbereš igralca (vsi z zbirko), vidiš njegov album, sestaviš »Dam« / »Želim« (do 10 kart in 2000 ✦ na stran,
  vsaj ena karta) in sporočilo iz nabora. Ponujene karte in iskre gredo v zaklep (`arkana_escrow`); prejemnik sprejme,
  zavrne ali pošlje protiponudbo (stara se zapre), pošiljatelj lahko prekliče. Ponudba poteče po 3 dneh. Sprejem
  (`arkana_trade_accept`) atomarno preveri, da ima prejemnik zahtevano; sicer napaka, ponudba ostane. Opozorilo, če menjava
  vzame karto iz tvojega decka.
- **Tržnica:** oglas (karta + različica, cena ✦), karta zaklenjena, do 20 odprtih oglasov, potek po 7 dneh (leni zaključek
  v funkcijah, brez pg_cron). Nakup zaklene oglas in denarnico: prodajalec dobi ceno minus **provizijo 5 %** (navzgor,
  najmanj 1 ✦; izgine), kupec karto. Lastnega oglasa ne moreš kupiti; hkratni nakup uspe le enkrat.
- **Meje cen** (✦): navadna 5–200, redka 10–600, super 30–2000, ultra 100–8000; *ultimativna* ×3, *duh* ×5.
- Iskanje in filtri (ime, komplet, redkost, različica, element, vrsta, »samo manjkajoče«, cena/čas); pri vsaki karti
  najnižja ponudba, povprečje 7 dni, število prodaj in graf povprečne cene 30 dni. V albumu »Na tržnici od X ✦« in »Prodaj«.
- **Pošta** (zaprte in prejete ponudbe, prodani in potekli oglasi) z značko na gumbu Tržnica; ob vstopu v igro toast
  (»Prodano: … za 450 ✦«, »Nova ponudba od …«). **Zgodovina:** kupljeno, prodano, provizija, menjave.
- Omejitve: 30 dejanj na minuto, 50 nakupov na dan, 20 odprtih ponudb. Karte kampanje se ne menjajo. Iskre → kovanci ne obstaja.
- Dosežki: Prva menjava, Prva prodaja, Trgovec (10 prodaj), Zbiratelj duhov (kupi ali zamenjaj karto *duh*); tedenska naloga
  »Zamenjaj ali prodaj karto v Arkani«.
- Preverjanje strežnika: `tools/arkana-market-check.sql` (MCP `execute_sql`, vedno povrnjeno; konča z `ARKANA_MARKET_OK …`).

### Gospodarstvo (`node tests/arkana-econ-sim.js --market`)

Skupine po 8 igralcev, 120 dni: kupijo manjkajočo karto, če je cena pod njihovimi iskrami, presežke redka+ prodajo po 2×
vrednosti prahu. Ritem paketkov ostane (≈ 102 % brez tržnice), 100 % albuma prej (dan ≈ 48 namesto 60), provizija odtoči
≈ 0,3 % dohodka isker — tržnica ne zlomi ritma paketkov.

## Dvoboj 2 proti 2 (prompt 77)

»🤝 Dvoboj s prijatelji« → »👥 Soba 2 proti 2«. Motor je isti (`RULES_2V2`: `teams [0,1,0,1]`, skupna vitalnost 6000, 4 sedeži);
dvoboj 1 proti 1 se zaradi tega ni spremenil.

- Vsak ima svojo roko, deck, Pozabo in polje; vitalnost je skupna. Vrstni red A1 → B1 → A2 → B2, v prvem krogu nihče ne napada.
- Napadeš lahko polje kateregakoli nasprotnika; **Straža** varuje le svoje polje. Neposredni napad zahteva prazno polje izbranega nasprotnika.
- Zanke in hitri uroki ščitijo tudi soigralca. Na dejanje se po vrsti odzivajo nasprotniki.
- Predaja, prazen deck ali več kot 2 minuti odsotnosti enega člana je poraz ekipe.
- Prazna mesta zapolnijo boti. Njihov deck in seme sta javna, poteze pa vpisuje prvi prisotni človek po sedežih, zato igra preživi odhod hosta.
- Commit-reveal in preverjanje po koncu sta enaka kot v 1 proti 1, z zavezo vsakega sedeža. Strežnik (`arkana_lock_deck`, `arkana_match_end`) pozna
  ekipo, zaklene sestavo in nagradi vsakega zmagovalca posebej. 2 proti 2 ne šteje za Elo.
- Telefon: zavihki s tremi ostalimi igralci nad ploščo; namizje pokaže vsa štiri polja.

## Dnevni izziv (uganka) (prompt 77)

»Zmagaj v tej potezi«: vse karte so odkrite, nasprotnik se brani najbolje, kar zna. Ista uganka za vse (datum → `puzzle/puzzles.js`, 60 ugank od
20. 12. 2026, nato od začetka), arhiv zadnjih 30 dni. Šteje prvi poskus: lestvica dneva po času, niz dni, dosežka »Ena poteza« in »Teden ugank«.
Napredek je online (`game_saves`, slot `uganke`).

`node tools/arkana-puzzles.mjs --check` preveri vse uganke (rešitev obstaja in je dolga vsaj 3 dejanja), `--more 60 --write` jih doda na konec.
Uganke uporabljajo prave karte: po spremembi učinka ali vrednosti karte poženi `--check`.

## 2. komplet »Mrak nad Barjem« (prompt 77)

80 kart (46 bitij, 20 urokov, 14 zank; 40 navadnih, 20 redkih, 13 super, 7 ultra), novi rodovi **Mrčes**, **Coprnica** in **Rastje**.

- **Zveza (rod)** — učinek deluje le, če imaš na polju še eno odkrito bitje tega rodu.
- **Prebujenje** — enkrat, na začetku tvoje poteze, ko jo bitje prvič dočaka odkrito.
- Novi prednastavljeni decki: Coprniški zbor in Živo Barje (začetni paket ostane pri šestih deckih 1. kompleta).
- Kampanja: 6. pokrajina **Slivnica in jezero** (Ribič Drago, Polhar Jernej, Coprnica Neža, šefinja Strina Uršula, trgovec in skrinja), odklene se po zmagi nad
  Morano. Osma karta kampanje je Coprniška jama. Dosežek »finale« še vedno šteje prvih pet pokrajin.
- Težavnost 6. pokrajine (Mojster, 36 dvobojev na par; predloge / dober deck): Drago 19 / 42 %, Jernej 33 / 53 %, Neža 58 / 78 %, Uršula 19 / 50 %.

### Kako dodati nov komplet

1. `cards/set3.js` po vzoru `set2.js` (gradniki: `engine/effects.md`), vključi ga v `cards/index.js`. Nova mehanika gre v `engine/vocab.js`,
   `game.js` in `describe.js` (besedilo kart nastane samo), bot jo dobi prek ocene stanja.
2. `cards/packs.js`: vnos v `PACKS` in `SET_CARDS`; ime kompleta v albumu in ovitek v `ui/packs.js`.
3. Risbe: posebna telesa v `art/`, opisi za slike v `art/prompts*.js`.
4. `node tools/arkana-sql.mjs --write` in `node tools/arkana-golden.mjs`, nato migracija bloka podatkov na Supabase.
5. `node tests/arkana-sim.js --n 200`, `node tests/arkana-econ-sim.js`, `node tools/arkana-puzzles.mjs --check` in testi.

## Kozmetika (prompt 77)

Trgovina huba → »Igre« → Arkana: hrbtišče, podloga in ovitek (po 4). Cene v kovancih 🪙 80–700, trije predmeti samo za iskre (Mavrični ovitek 700,
Blodne luči 900, Vrh Slivnice 1200 ✦), trije z dosežkom. Vidijo jih tudi nasprotniki in soigralci. Za iskre plača strežnik
(`buy_item`, `currency = 'iskre'`, vpis v `arkana_ledger`); predmeti za iskre niso nikoli v dnevni ponudbi, offline se jih ne da kupiti.

## Učinki po elementih (POPRAVKI A4)

`ui/fx.js` je plast WebGL2 čez mizo (senčilniki v `ui/fx-glsl.js`). `DuelView` v `ui/board.js` jo pokliče ob napadu, uroku, prihodu
bitja, uničenju in spremembi vitalnosti; element vzame s karte (zanke in uroki brez elementa so nevtralni).

- **Rezerva:** vsak klic vrne `true` ali `false`; ob `false` (ni WebGL2, izgubljen kontekst, senčilniki še niso prevedeni) se predvaja
  stara animacija. Učinki ne podaljšujejo čakanja v dvoboju.
- **Legendarna bitja** (`bitje` redkosti `ultra`, 17 kart) imajo svoj večji prihod; pri »Hitro« krajši.
- **Poraba:** en kontekst na mizo (nova miza sprosti prejšnjo), zanka se v mirovanju ustavi, platno ne prestreza dotikov. Telefon ima manj
  delcev in omejen DPR.
- **Nastavitev »Učinki«** (`ui/fx-settings.js`; gumb 🎇 v meniju in med dvobojem, tudi na TV-ju): Samodejno (privzeto), Polni, Manj,
  Izklopljeni. Velja takoj, shranjena je samo na napravi (`arkana:fx`). »Izklopljeni« ne ustvari konteksta WebGL.
- **Samodejno** meri mediano časa sličic med učinki: nad 24 ms dvakrat zapored stopnjo niže, nad 60 ms takoj na »Manj« in nato izklop; na
  zadnji stopnji je meja 40 ms. Zaslon s 30 Hz ostane pri »Manj«. Brez grafične kartice (programski izris) začne brez WebGL. Znižanje si
  zapomni; vsaka ročna izbira (tudi ponovno Samodejno) ga pobriše.
- **Skrite karte:** učinek vidi samo javni pogled; obrnjena karta je brez elementa.
- `prefers-reduced-motion`: plast se sploh ne ustvari. Testi: `tests/arkana-fx.js`.

## 3D odpiranje paketkov (POPRAVKI A5)

`ritual` v `ui/packs.js` vodi potek (paketek → karte → trenutek → povzetek) in vse časovnike. Izgled je mešan: paketek, trganje, svetloba in
delci so WebGL2 (`ui/pack3d.js`, senčilniki `ui/pack3d-glsl.js`), karte ostanejo HTML (`cardHTML`) z debelino v CSS 3D (`.ak-solid`).

- **En kontekst:** `Pack3d` je podrazred `Fx` iz `ui/fx.js` (`createFx(Cls)`), zato si deli nastavitev »Učinki«, zavrnitev programskega izrisa,
  samodejno znižanje in delce. Nastane ob začetku obreda in se sprosti pred povzetkom.
- **Rezerva:** ovitek s CSS stoji pod platnom na istem mestu in lovi dotike. Pri »Izklopljeni«, `prefers-reduced-motion`, brez WebGL2, ob
  programskem ali prepočasnem izrisu in izgubi konteksta se spet pokaže (`onGone`), z enakim napredkom trganja. Karte razdeli `ritual`, ne plast 3D.
- **Vnos:** poteg čez zgornji rob (`zoneOf`) trga z leve ali desne do prsta (`tearMove`), tudi v več potegih; nižje paketek obrača; dotik, klik,
  Enter in presledek ga odprejo takoj. Tipkovnica pelje čez karte, trenutek in gumbe.
- **Redkost:** barva sija za paketkom je ista kot pri ovitku s CSS; folija in svetloba iz odprtine sta pri vseh paketkih kompleta enaki.
- **Poraba:** risanje do ~80 sličic/s med vnosom, 30/s v mirovanju, po 12 s brez vnosa se ustavi; med gledanjem kart platno miruje.
- **Nov komplet:** ovitek s CSS v `packHTML` (risbo SVG 3D prebere iz njega) in vnos v `LOOK` v `ui/pack3d.js`.
- Testi: `tests/arkana-paketek.js`.

Testna povezava: `games/arkana/?paketek=1` (`ui/pack-demo.js`) — brez prijave in strežnika, karte se ne shranijo. Izbira: komplet, zagotovljena
ultra redka, »duh«, 5 paketkov. Na objavljeni strani: https://madli007.github.io/mini-games/games/arkana/?paketek=1

## Glasba, zvoki in vzkliki (prompt 103)

- **Glasba** je proceduralna: `music/score.js` ima skladbe kot podatke (stopnje lestvice, akord na takt) za 6 elementov, meni in
  kampanjo ter jingla za zmago in poraz; `music.js` vsako enkrat izriše v zanko (29–38 s, `OfflineAudioContext`, 24 kHz mono) in jo ponavlja.
  Med igro tečeta največ dva vira, brez časovnikov; v pomnilniku ostanejo največ 4 posnetki (~3 MB vsak).
- **Podlaga** sledi elementu mize (`DuelView.element`). V spletnem dvoboju in na TV-ju decka ne poznamo, zato do prvega odkritega bitja igra
  tema menija. `MUS.scene(ključ, lastnik)` jo zamenja, `release` ob izhodu iz mize sprosti vire.
- **Napetost** (`isTense`): moja vitalnost pod 1000 (na TV-ju katerega koli igralca) ali odkrito bitje ravni 7+ → dodatna plast tolkal in višje oktave.
- **Kdaj igra:** po prvem dotiku, v vidnem zavihku. Privzeto 50 % na računalniku in TV-ju, 0 na telefonu in na napravah v sobi s TV-jem
  (`A.watchTv`); ko igralec premakne drsnik, velja njegova izbira.
- **Okno »Zvok«** (`ui/sound-settings.js`, gumb 🔊 v meniju in med dvobojem): izklop, drsnika Glasba in Zvoki, vzkliki, »Bot govori na glas«
  (brez slovenskega glasu na napravi je siva, z navodilom). Shranjeno na napravi: `arkana:mute`, `arkana:zvok`, `arkana:emotesOff`.
- **Vzkliki** (`bot/vzkliki.js`, `ui/vzkliki.js`): boti treninga, paketnega turnirja in večera ter šefi kampanje; največ eden na 8 s, zadnji (ob koncu
  dvoboja) sme prej. Glas je sintetizirano mrmranje, en zlog na samoglasnik.
- **Zvoki dogodkov:** `eventSounds` v `sound.js` pove, kateri dogodek dobi kateri zvok; vsak ima sintezo za primer brez datoteke.
- **Klici legend** (AI posnetki, `zvok/zvok.config.js`, `tools/zvok.mjs`): vsako ultra redko bitje (`isLegend`) ima svoj klic, id posnetka = id karte. `SND.call` ga
  predvaja ob pristanku, `SND.loadCalls` ga naloži šele v dvoboju; brez posnetka ostane zvok `big`. Nova ultra karta → vnos v seznam (preveri `tests/arkana-klici.js`).
- Nova skladba: vnos v `TRACKS`; test `tests/arkana-zvok.js` preveri takte, lestvico in ujemanje melodije z akordi.

## Zgodbe iz izročila (prompt 102)

62 zgodb (`cards/zgodbe.js`): vsaka super in ultra karta (te imajo lahko različico duh; med njimi so vse kampanjske), Kurentov plesalec in vseh
12 rodov. Besedila so naša, po ljudskih motivih (`motiv`, `kraj`); kjer je lik izmišljen za Arkano, to piše v motivu.

- **Odklep** (`cards/zgodbe-pravila.js`, čiste funkcije): karta odigrana 3-krat v katerem koli dvoboju (vsak izvod v dvoboju šteje enkrat; obrnjeno
  bitje ali zanka šele, ko se razkrije oziroma sproži) ali dobljena v paketku; kampanjska karta ob zmagi nad šefom, ki jo podari; rod ob zmagi z deckom z vsaj
  5 kartami rodu. Zlatorog in Kurent sta odklenjena takoj. Dnevni izziv (uganka), vodič in ponovitve ne štejejo.
- **Shramba:** `arkana:zgodbe:<uid>`, slot `zgodbe` (`cloud.js`), deluje brez povezave.
- **Prikaz** (`ui/zgodbe.js`): zavihek »Zgodbe« v albumu (brez povezave album pokaže samo njega), branje s puščicama, gumb »📖 Zgodba« ob karti
  (dvoboj, album), odlomek v uvodu šefa, obvestilo z gumbom »Preberi«.
- **Slike prizorov:** `art/zgodbe/` (4:3), opisi `art/zgodbe.js`, `node tools/art.mjs … arkana/zgodbe`. Brez slike: povečana ilustracija karte.
- Nova super, ultra ali kampanjska karta oziroma rod potrebuje zgodbo in opis prizora, sicer test pade. Testi: `tests/arkana-zgodbe.js`.

## Ilustracije kot slike

Karta lahko namesto proceduralnega SVG-ja pokaže sliko (npr. iz slikovnega modela). Slika je čez SVG v `.ak-art`
(`ui/card.js` → `artImgHTML`); okvir, ime, besedilo in holo ostanejo v CSS. Če slike ni ali se ne naloži, ostane SVG,
zato se slike dodajajo postopoma. Na kartah s sliko (`.ak-art--img`) je holo le blag lesk brez krogov. Igralec lahko v meniju
izbere »🖼 Ilustracije: slike / klasične« (lokalna nastavitev `arkana:settings.art`, razred `ak-svgart` na `<body>` skrije
slike in vrne poln holo); gumb se pokaže le, če obstaja vsaj ena slika.

Potek je skupen vsem igram (`CLAUDE.md` → »Grafika z AI«, orodje `tools/art.mjs`; `tools/arkana-art.mjs` je kratica):

1. Seznam slik: `art/art.config.js` (karte po elementih); skupni slog in ročni opisi v `art/prompts.js`, karte brez ročnega
   opisa dobijo osnutek iz podatkov.
2. `node tools/art.mjs run arkana --next 8` — Codex nariše naslednjih 8 (najprej »popravi«, nato manjkajoče), sledita
   manifest (`art/img/index.js`, hash vsebine) in `art/STATUS.md`. Ročno: `prompts arkana --next 8` → `art/PROMPTS.md`.
3. Pregled: sliko poglej in v `art/primerjava.html` (SVG levo, slika desno, vse tri velikosti, holo z miško), nato
   `node tools/art.mjs review arkana <id> ok|popravi "opomba"` (`art/review.json`).
4. Slika: 4:3, 768 × 576 px, WebP ~80, največ 150 KB, brez besedila in okvirja. Vir v `CREDITS.md`.

## Struktura

```
engine/   rng.js (mulberry32), vocab.js (besednjak + validator), game.js (motor), describe.js (besedilo kart), effects.md
cards/    set1.js (90 kart, set »zora«), set2.js (80 kart, set »mrak«), kampanja.js (8 ekskluzivnih kart), index.js
decks/    presets.js (8 deckov po 30 kart)
bot/      bot.js (Vajenec, Vešč, Mojster + osebnosti kampanje)
campaign/ data.js (pokrajine, nasprotniki, dialogi, nagrade), logic.js (odklepanje, zvezdice, decki, config za SQL)
art/      art.js (proceduralne SVG ilustracije), prompts.js (prompti za slikovni model), img/ (slike kart + index.js),
          PROMPTS.md (ustvarjeno), primerjava.html (SVG ↔ slika)
cards/    packs.js (paketki, gospodarstvo, prah, začetni decki — en vir za SQL in sim)
ui/       card.js (okvir, hrbet, redkosti/različice), board.js (dvoboj), fx.js + fx-glsl.js (učinki WebGL), fx-settings.js (nastavitev »Učinki«), pack3d.js + pack3d-glsl.js (3D paketek), deckbuilder.js, tutorial.js,
          packs.js (trgovina, obred, povzetek), album.js, tilt.js (nagib), campaign.js (zemljevid, uvod, skrinje, trgovec), online.js (dvoboj online),
          sealed.js (paketni turnir), vecer.js (turnirski večer), market.js (tržnica, menjava, pošta, zgodovina, okno »Prodaj«)
engine/hidden.js   skrita informacija, commit-reveal, preverjanje dvoboja
online/   duel-client.js (sinhronizacija tekme prek stanja sobe)
sealed/   logic.js (bazen, pari, lestvica, nagrade)
draft/    logic.js (draft: paketki, podajanje, bot, pogled sedeža) · ui/draft.js (miza, TV) · ui/draft-solo.js (vadba)
vecer/    logic.js (turnirski večer: oblika, krogi, rezultati, lestvica, odhodi, dosežki, zgodovina)
puzzle/   logic.js (izbira dneva, reševalnik, niz, zapis), puzzles.js (ustvarjeno: 60 ugank)
market/   logic.js (MARKET: provizija, meje cen, roki; ponudba, decki, cene, filtri, pošta)
cloud.js  napredek online, koda decka · collection.js (stanje zbirke) · sound.js (Kenney + WebAudio, glasnosti) · sounds/ (OGG)
music.js  predvajalnik glasbe · music/score.js (skladbe) · bot/vzkliki.js + ui/vzkliki.js (vzkliki) · ui/sound-settings.js (okno »Zvok«)
game.js   meni, trening, kampanja, rezultati, decki, statistika, pravila, zbirka, tržnica
```
