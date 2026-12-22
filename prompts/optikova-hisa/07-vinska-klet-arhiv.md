# Optikova hiša 07 — sobi 7 in 8: Vinska klet in Arhiv stekel

> **Stanje:** ✅ izvedeno 22. 12. 2026, commit `COMMIT07`. Odstopanja in meritve: dnevnik v [`NACRT.md`](NACRT.md). ⚠️ Ta datoteka vsebuje **rešitve ugank**. Kdor želi sobi igrati brez predznanja, naj je ne bere.
>
> Uporaba: v novi seji (delovna mapa `D:\Git\Brainstorm\mini-games`) napiši
> **»Preberi prompts/optikova-hisa/NACRT.md in v celoti izvedi prompts/optikova-hisa/07-vinska-klet-arhiv.md.«**

**Najprej preberi [`NACRT.md`](NACRT.md)**, posebej dnevnik faze 06 (dve leči hkrati). Kar je tam motilo, tu upoštevaj.

## Cilj

Poglavje 2 je celo. Vinska klet prinese spremembo, ki jo vidiš **samo skozi lečo**, Arhiv pa zaključek poglavja: projektor sestavi sliko hiše in pokaže sobo, ki je ni na načrtu.

## 1. Nova ključavnica `pour` in lastnost `sees`

- `{ type: 'pour', caps: [12, 8, 5, 3], start: [12, 0, 0, 0] }`: vrednost so količine v sodih. Premik `{ i, value }` pretoči iz soda `i` v sod `value`, dokler prvi ni prazen ali drugi poln; premik brez učinka vrne `null`.
  `all` so vsa dosegljiva stanja: 144 (izračunano, zato pravilo o vsaj 100 možnostih velja). `moves` je najkrajša pot (iskanje v širino), ne razlika po delih. `start` je vedno isti.
- Ker gre v največji sod vsa tekočina, se da iz vsakega stanja vrniti na začetek: igralec se **ne more zaplesti**. Pri drugih merah mora test to preveriti.
- `sees: ['rentgen']` na ključavnici: leča, brez katere igralec vrednosti ne vidi. Šteje v `uses`, ne pa med namige; test »brez leče ostane več rešitev« jo preskoči in namesto tega preveri, da prikaz brez nje ne izda količin (tudi napis za bralnik zaslona ne).
- V družbi se pretakanja ne seštevajo: hkratna dejanja se izvedejo po vrsti pri hostu, napoved pri igralcu se nato uskladi. Dodaj test z dvema igralcema, ki pretakata hkrati.

## 2. Soba 7: Vinska klet (`klet`)

Trije oboki, štirje sodi s pipami, miza s kozarci, vrata z reliefom trte. `pairs`: toplota + preteklost.

| Uganka | Odprta | Leče | Ključavnica | Da |
|---|---|---|---|---|
| `kozarci` | od začetka | UV + rentgen | `place`: 5 na 5 (120) | tolkalo za vrata |
| `sodi` | od začetka | rentgen (`sees`) + UV + preteklost | `pour`: 4 sodi (144) | umakne sod izpred vrat |
| `grozd` | po obeh | toplota + preteklost | `wheels`: 3 × 9 (729) | izhod |

- **`kozarci`:** edina uganka s **sklepanjem**. Rentgen pokaže, kateri znak je vtisnjen v dno katerega kozarca; UV na podstavkih izpiše 4–5 pravil z risbami (»luna levo od zvezde«, »kaplja in križ sta soseda«, »med srcem in luno je en kozarec«).
  `vary` izbere najkrajši nabor pravil z eno rešitvijo (izračun: 4 ali 5 pravil). Brez katerekoli leče 120 možnosti.
- **`sodi` (samo tu):** sodi so zaprti, zato vsebino in vsako spremembo vidiš le skozi rentgen (višina ob obročih, enota je en obroč). UV pokaže ciljno črto na dveh sodih, preteklost na drugih dveh. `vary` izbere cilj, ki je od začetka oddaljen 6–8 potez in ima brez
  vsake od leč UV in preteklost vsaj 2 možnosti (izračun: takih ciljev je dovolj, možnosti 2–9). Gumb »Pretoči vse nazaj« vrne začetek.
- **`grozd`:** na vratih je deset grozdov, danes obrabljenih. Preteklost pokaže število jagod (1–9) na vsakem, toplota tri tople grozde; kolesca nastaviš po ohlajanju (najhladnejši prvi). Brez toplote več kot 40, brez preteklosti 729 možnosti.
- **Zgodba:** na mizi je leta 1974 šest kozarcev, danes pet. Šesti je v 4. sobi, pri praznem krožniku.

## 3. Soba 8: Arhiv stekel (`arhiv`, velika)

Regali s stekli, optična klop, kartoteka, projektor in platno. `pairs`: vsi, ki jih slika potrebuje.

| Uganka | Odprta | Leče | Ključavnica | Da |
|---|---|---|---|---|
| `predali` | od začetka | rentgen + preteklost | `order`: 3 od 12 (1.320) | nosilec za stekla |
| `klop` | od začetka | UV + toplota | `wheels`: 2 × 16 (256) | žarnica |
| `projektor` | po obeh | vse štiri | `wheels`: 4 × 6 (1.296) | izhod |

- **`predali`:** leta 1974 arhivar drži kartico s tremi risbami; rentgen pokaže risbo na steklu v vsakem od dvanajstih zaprtih predalov. Odpri jih po vrsti s kartice.
- **`klop`:** listek razloži: »Prvi nosilec na goriščno razdaljo prvega stekla, drugi za prvim na razdaljo drugega.« UV pokaže število na robu petih stekel (2–7), toplota dve stekli, ki sta bili nazadnje na klopi (hladnejše je bilo prvo). Rešitev je `[a, a + b]`.
  Brez toplote največ 20 možnosti, brez UV 256.
- **`projektor` (samo tu):** v projektor gredo vsa štiri igralčeva stekla. Vsako vržeš na platno zavrteno v eno od šestih leg, svoj del risbe pa pokaže samo skozi svojo lečo. Lega je prava, ko se črte ujamejo z okvirjem platna. Brez vsake leče ostane 6 možnosti.
  V družbi vsak vrti svoje steklo: to je trenutek, ko sodelujejo vsi.
- Slika na platnu je **načrt hiše z eno sobo preveč**. Izhod: platno je prehod, za njim gori luč trgovine.
- **Zaključek poglavja** (do 20 s, preskočljiv): igralec stopi skozi platno; tla so nova, zvonec nad vrati trgovine se še niha.

## Skupno
- Pregled vseh 24 ugank poglavij 1 in 2: ali sta v sosednjih sobah dve občutno enaki? Spremeni predstavitev ali ključavnico in zapiši.
- V obeh sobah pusti prosto mesto za drobec (faza 10) in ga vpiši v dnevnik.

## Ne spada sem
Poglavje 3 (08, 09), drobci (10), premešane sobe (11), nagrade huba (12), AI grafika.

## Kenney asseti
Pretakanje, steklo in predali: Impact Sounds; projektor in kolesca: Interface Sounds; melodija ob koncu poglavja: Music Jingles (vsi trije zipi so že v `D:/Git/Brainstorm/kenney/`). 3D modeli: ne (glej 06).

## Preverjanje
- Testi: obe sobi z 200 semeni, `pour` (dosegljivost, vrnitev na začetek, `moves` pripelje do cilja, obnova shranjenega stanja sredi pretakanja), co-op v navideznem omrežju z 2–4 igralci. Celoten test igre do 10 s.
- `node tools/optikova-hisa-delitev.mjs`: nihče brez dela.
- Obe sobi samo iz zaslonskih slik (dotik 375×812, miška 1280×800). Celo poglavje 2 na profilu, ki ima rešeno poglavje 1, z osvežitvijo sredi pretakanja.
- Obe sobi v družbi s 3 igralci do konca; zaključek z »Manj gibanja«. Sličice in pomnilnik v Arhivu; konzola brez napak.
- Uporabniku daj povezavo brez opisa ugank.
