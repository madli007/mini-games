# Arkana

Zbirateljska igra s kartami iz slovenskih pripovedk (prompt 72, del 1/6). Bitja, uroki in zanke, daritve za močna bitja
in odzivni sklad. Ta del: pravila (motor), set 1 »Zora« z 90 kartami, 6 prednastavljenih deckov, bot s tremi
težavnostmi, trening, peskovnik za decke in interaktivni vodič. Kampanja, paketki, album, dvoboji s prijatelji in
tržnica pridejo v promptih 73–77 (v meniju so označeni »Kmalu«).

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
  (npr. 4 + 3 za raven 7). Polje ima 5 mest za bitja.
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

## Napredek

Online prek `shared/progress.js` (`cloud.js`): slot `decki` (shranjeni decki, z nagrobniki za izbrise) in slot
`napredek` (statistika, zmage po prednastavljenih deckih, opravljen vodič). Lokalno ostanejo le nastavitve (zvok,
hitrost, zadnja izbira) in tekoči dvoboj. Po vsakem dvoboju `hub.reportGame`, XP (15, +20 za zmago, +15 za zmago proti
Mojstru), dogodka `arkana:win` in `arkana:big` (priklic ravni 6+) za naloge, dosežki iz `shared/achievements.js`.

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

## Struktura

```
engine/   rng.js (mulberry32), vocab.js (besednjak + validator), game.js (motor), describe.js (besedilo kart), effects.md
cards/    set1.js (90 kart, set »zora«), index.js
decks/    presets.js (6 deckov po 30 kart)
bot/      bot.js (Vajenec, Vešč, Mojster)
art/      art.js (proceduralne SVG ilustracije)
ui/       card.js (okvir, hrbet), board.js (dvoboj), deckbuilder.js, tutorial.js
cloud.js  napredek online, koda decka · sound.js (Kenney + WebAudio) · sounds/ (OGG)
game.js   meni, trening, rezultati, decki, statistika, pravila
```
