# Lane wars skozi dobe — načrt serije

> **Stanje:** 📝 načrt napisan (21. 12. 2026) — 1. del (opcija 1) ima 8 promptov: 26, 92–98; nobeden še ni izveden.
> 2. del (velika razširitev) je samo smer, brez promptov.

Ta dokument velja za vse prompte Lane wars. Vsak prompt serije ga prebere **najprej**, nato **zemljevid modulov** v `games/lane-wars/README.md` in samo tiste module v
`games/lane-wars/`, ki jih spreminja (`CLAUDE.md`, »Varčno s kontekstom«), ter razdelke »Spoznanja« v svojem promptu. Kjer se koda razlikuje od načrta, velja koda,
razlika pa gre v **dnevnik sprememb** na dnu.

Žanr: dve bazi na koncih steze, enote same korakajo in se bijejo, igralec z izkušnjami napreduje skozi dobe.
**Ime, enote, ljudstva, grafika, zvok in sposobnosti so naši** — ne posnemamo nobene obstoječe igre (imena, videz
enot, napisi, vrstni red enot, zvoki, zemljevidi).

---

## Cilj serije

**1. del (opcija 1, 8 promptov):** iz preproste igre proti AI zrasti v »napredno« strateško igro: kampanja,
trajne nadgradnje, ljudstva, dvoboj online, več stez, 2v2, grafika in zvok.

**Vsak prompt pusti igro dokončano.** Igra je `live` že po 26. Vsak naslednji prompt doda zaokrožen kos.
Ni gumbov »kmalu«, ni menijev za funkcije iz poznejših promptov. Serijo lahko ustaviš po katerem koli promptu.

## Tabela promptov (1. del)

| # | Prompt | Cilj v enem stavku | Predpogoj | Na koncu deluje | Stanje | Commit |
|---|---|---|---|---|---|---|
| 1/8 | [26-lane-wars](../26-lane-wars.md) | Deterministična simulacija, 5 dob, enote, stolpi, sposobnosti, AI na 3 težavnostih, dnevni izziv | 01 ✅ | cela igra proti AI in dnevni izziv, `live` | ⬜ | |
| 2/8 | [92-lane-wars-kampanja](../92-lane-wars-kampanja.md) | Kampanja s 5 poglavji (po dobah), misije z različnimi cilji, zvezdice, AI osebnosti | 26 | 20 bitk + 5 šefov, napredek online | ⬜ | |
| 3/8 | [93-lane-wars-nadgradnje](../93-lane-wars-nadgradnje.md) | V igri kovačnica in rudnik, zunaj igre tehnološko drevo z valuto Znanje | 92 | globlja ekonomija v vsaki igri, drevo v kampanji in proti AI | ⬜ | |
| 4/8 | [94-lane-wars-ljudstva](../94-lane-wars-ljudstva.md) | 3 ljudstva z bonusi in unikatnimi enotami, balans z matriko AI proti AI | 26 (92, 93 priporočena) | izbira ljudstva povsod, ljudstva v kampanji | ⬜ | |
| 5/8 | [95-lane-wars-dvoboj](../95-lane-wars-dvoboj.md) | 1v1 online (lockstep), gledalci, liga tedna, posnetki iger | 26 (94 priporočen) | dvoboj s prijatelji, posnetki | ⬜ | |
| 6/8 | [96-lane-wars-steze](../96-lane-wars-steze.md) | Zemljevidi z 2–3 stezami, zastava na sredini, AI na več stezah | 95 | strateška izbira steze v vseh načinih | ⬜ | |
| 7/8 | [97-lane-wars-grafika](../97-lane-wars-grafika.md) | AI grafika z rezervo, Kenney zvoki, vodič, kozmetika v trgovini (neobvezen) | 26 (najbolje zadnji) | lepša igra, vodič za nove igralce | ⬜ | |
| 8/8 | [98-lane-wars-2v2](../98-lane-wars-2v2.md) | 2v2 online: 4 strani, skupna baza, darilo zlata, boti kot soigralci | 96 | 2v2 s prijatelji ali z boti | ⬜ | |

Priporočen vrstni red: 26 → 92 → 93 → 94 → 95 → 96 → 98 → 97 (97 je lahko tudi pred 98). Kjer predpogoj dopušča, je vrstni red lahko drugačen;
prompt mora preveriti, kaj že obstaja, in se temu prilagoditi.

**Najbolj vredni, če hočeš krajše:** 92 (kampanja), 93 (nadgradnje), 96 (več stez).

---

## Pravila igre (skupna vsem delom)

Podrobno so v promptu 26. Na kratko:
- Steza (ali več stez od 96), baza na vsakem koncu (1000 HP + po dobah). Igra se konča, ko baza pade (ali cilj misije v kampanji).
- **Zlato:** pasivni dohodek + nagrada za uboj. **XP:** za uboje in škodo bazi; z XP napreduješ v naslednjo dobo.
- **Dobe (5):** Kamena → Srednji vek → Smodnik → Moderna → Vesolje. Vsaka: 3 enote + 1 elitna, 2 stolpa, 1 posebna sposobnost.
- **Razredi:** `pehota`, `strelec`, `oklep` s protiukrepi ×1,25 (tabela v `balance.js`). Višja doba dobi +10 % na razliko dob.
- Stolpi: 3 mesta na bazi (2 odklenjeni), prodaja vrne 50 %.
- Igra traja 8–15 min proti srednjemu AI.

## Arhitektura (pripravljena v 26 za vse dele)

Moduli v `games/lane-wars/` (26 jih ustvari, poznejši deli dodajajo):

| Modul | Vloga | Kdo ga razširi |
|---|---|---|
| `balance.js` | vse številke: dobe, enote, stolpi, sposobnosti, ekonomija, protiukrepi | vsi |
| `sim.js` | čista deterministična simulacija, brez DOM-a: `createState(opts)`, `step(st, ukazi)`, `hashState(st)` | vsi |
| `commands.js` | validacija ukazov (`canTrain`, `canEvolve` …), vrne `''` ali razlog | 93, 94, 96 |
| `mods.js` | modifikatorji: seznam `{ target, stat, mul \| add }`, uporabljeni ob `createState` | 92, 93, 94 |
| `ai.js` | AI kot generator ukazov z istimi pravili kot igralec, osebnosti in težavnosti | vsi |
| `daily.js` | seed → AI, modifikator, točkovanje | 94, 96 |
| `campaign.js` + `missions/*.json` | kampanja (92) | 93, 94, 96 |
| `tech.js` | tehnološko drevo (93) | 94 |
| `net.js`, `mp.js` | lockstep (95) | 96, 98 |
| `replay.js` | posnetki iz ukazov (95) | |
| `render.js`, `sprites.js`, `audio.js`, `ui-bar.js`, `game.js` | izris, zvok, gumbi, vstop | vsi, 97 |
| `cloud.js` | napredek online prek `shared/progress.js` (vzorec `games/skoki/cloud.js`) | 92, 93, 94 |

**Odločitve, ki jih 26 pripravi, da poznejši deli ne zahtevajo predelave** (brez UI za njih, samo oblika podatkov):
1. **Strani in ekipe:** `st.sides[]` (v 26 dve), vsaka z `team`; baza pripada ekipi (`st.bases[team]`). V 2v2 (98) so strani
   štiri, ekipi dve. Vsak ukaz nosi `side`.
2. **Steze:** `st.lanes[]` (v 26 ena), enota ima `lane`. Mesta za stolpe so vezana na stezo. 96 doda več stez.
3. **Modifikatorji:** vse spremembe pravil (modifikator dneva, misija, tehnološko drevo, ljudstvo) gredo skozi **en**
   mehanizem `mods`, ki se uporabi ob `createState` za vsako stran posebej. Simulacija med igro ne bere ničesar zunaj stanja.
4. **Ljudstvo:** `side.faction` (v 26 `null` = osnovni nabor). Enote v `balance.js` imajo `id`, `age`, `class` in neobvezno
   `faction`. 94 doda ljudstva kot podatke in mode.
5. **Cilji igre:** `createState({ goals })`, privzeto `[{ t: 'baza' }]`. Simulacija ob vsakem koraku preveri cilje in
   nastavi `st.result`. 92 doda druge cilje.
6. **Determinizem:** fiksen korak 20 tickov/s, celoštevilska aritmetika (pozicije v enotah 0–10000 na stezo, HP celo
   število), naključje samo iz seeda v stanju, brez `Math.random` in brez odvisnosti od FPS. Stanje je čist JSON
   (posnetek = `JSON.stringify`). To potrebujejo testi, dnevni izziv, posnetki (95) in lockstep (95, 96).
7. **Ukazi:** `{ t, side, … }`, npr. `train(unitId, lane?)`, `cancel(slot)`, `tower(slot, towerId)`, `sell(slot)`, `buySlot`,
   `evolve`, `special`. 93 doda `smith(cls)`, `mine`. `step` jih izvede v vrstnem redu seznama.

## Shranjevanje
- **Online napredek** (pravilo repoja): zvezdice kampanje, Znanje in drevo, odklenjena ljudstva, dnevni poskus → `hub.loadSave` /
  `hub.writeSave` prek `shared/progress.js`. `localStorage` je samo predpomnilnik. Lokalne so le nastavitve (zvok, hitrost, pogled).
- Lastne tabele niso potrebne. Če 95 ali 96 res potrebuje svoje (npr. skupni posnetki), gredo v `supabase/games/lane-wars.sql`.

## Enaki pogoji
- **Dnevni izziv, dvoboj 1v1, 2v2 in liga:** brez tehnološkega drevesa in brez trajnih nadgradenj. V igri so vsem na voljo
  kovačnica, rudnik in vsa ljudstva.
- **Kampanja in igra proti AI:** drevo velja (nastavitev »Brez drevesa« za čisto igro).
- AI nikoli ne goljufa z zlatom ali informacijami; višja težavnost sme hitreje reagirati in bolje izbirati.

## Glavna tveganja in kje se preverijo

| Tveganje | Kje | Kako |
|---|---|---|
| Igra ni zabavna (»samo spamaš enote«) | 26 | AI proti AI, igra uporabnika; protiukrepi in stolpi morajo šteti |
| Razhajanje simulacije med odjemalci | 26 (testi), 95 | isti hash po 5000 tickih, kopija stanja sredi igre |
| Balans pri ljudstvih in drevesu | 93, 94 | matrika AI proti AI, razmerje zmag 45–55 % |
| Zmogljivost na telefonu (več stez, 4 strani) | 26, 96, 98 | ≥ 40 FPS na telefonu, meritve v `PROGRESS.md` |
| Preglednost na telefonu pri 2–3 stezah in 4 straneh | 96, 98 | posnetki zaslonov 375×812, steze kot stolpci |

---

## 2. del: velika razširitev (samo smer, brez promptov)

Če se 1. del izkaže za zabavnega in ga igrate, se serija lahko nadaljuje kot **velika serija** v tej mapi
(`prompts/lane-wars/01-…`, faze ne porabijo skupnih številk, pravila v `prompts/README.md`, »Velike serije«).
Prompte piši sproti po 3–4 faze, šele ko je 1. del izveden, in najprej preberi dejansko kodo.

| Sklop | Faze (ocena) | Ideje |
|---|---|---|
| B. Globina | 4–5 | heroji/generali z nivoji in sposobnostmi, ukazi enotam (napad / drži / umik), formacije, ozemlje na stezi |
| C. Vsebina | 3–4 | 4. ljudstvo, vmesne dobe, dogodki na stezi (vreme, nevtralne pošasti), zemljevidi z različnimi oblikami stez |
| D. Kampanja 2 | 2–3 | zgodbena kampanja z izbirami, izzivi in mutatorji tedna |
| E. Tekmovalno | 2–3 | sezone lige, turnirji v sobi, analiza posnetka (graf zlata, časovnica) |
| F. Polish | 2–3 | animacije in delci, glasba, dostopnost, nastavitve |
| G. Skupnost | 1–2 | urejevalnik misij, deljenje s kodo, misija tedna |

Skupaj približno 15–20 faz. Odločitev o 2. delu sprejme uporabnik po 1. delu; zapiši jo spodaj.

---

## Dnevnik sprememb

Kaj se je med izvedbo izkazalo drugače, kot piše v načrtu (datum, prompt, sprememba).

- 21. 12. 2026 — načrt napisan. Prompt 26 olajšan: 1v1 online prestavljen v 95.
- 21. 12. 2026 — prompt 96 razdeljen na 96 (več stez) in 98 (2v2), ker bi en prompt posegel v simulacijo, AI in omrežje
  hkrati in se med izvedbo večkrat kompaktiral. Dodano pravilo »Varčno s kontekstom« v `CLAUDE.md` (zemljevid modulov v README igre).
