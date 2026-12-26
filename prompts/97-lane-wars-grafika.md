# Prompt za AI agenta: Lane wars — grafika, zvok, vodič in kozmetika (7. del od 8, neobvezen)

> **Stanje:** 🔁 nadomeščeno 26. 12. 2026 — **ne izvajaj**; gradivo za fazo 10 [načrta](lane-wars/NACRT.md). Kjer se razlikujeta, velja načrt (popravki: »Gradivo za poznejše faze«).

> Uporaba: v novi seji (delovna mapa `D:\Git\Brainstorm\mini-games`) napiši
> **»Preberi prompts/97-lane-wars-grafika.md in ga v celoti izvedi.«**
>
> Ozadje: serija Lane wars, načrt v [`prompts/lane-wars/NACRT.md`](lane-wars/NACRT.md). Igra je po prejšnjih delih
> cela; ta del jo **olepša in olajša začetek**: AI slike z rezervo, boljši zvok, vodič za nove igralce in kozmetika
> v trgovini huba. Brez novih pravil igre.

---

## Najprej
- Preberi `prompts/lane-wars/NACRT.md`, `games/lane-wars/README.md`, sekcijo v `PROGRESS.md`, razdelke »Spoznanja«
  spodaj in v `CLAUDE.md` razdelek **»Grafika z AI (Codex)«** ter »Prompti« → Kenney. Vzorec: `games/arkana/art/`,
  `games/alu-obramba/art/`. Preveri, kateri od 92–96 so narejeni, in grafiko pripravi le za to, kar obstaja.

## A. AI grafika (Codex) z obvezno rezervo
- `games/lane-wars/art/art.config.js` (dodaj v `CONFIGS` v `tests/art-tools.js`), slike v `art/img/`, manifest.
  Skupen slog v enem nizu za vse prompte (npr. »ploskovita poslikana ilustracija, mehka svetloba, berljive silhuete,
  brez besedila«). Nič zaščitenih likov ali znamk; slog ne sme posnemati nobene obstoječe igre.
- **Kaj:** ozadja dob za paralakso (5 × 2–3 plasti, ali ena široka slika na dobo, odloči glede na izris), ilustracije
  ljudstev za kartico izbire (3, če 94 obstaja), pokrajine poglavij za zemljevid kampanje (5, če 92 obstaja), ikone
  enot za gumbe (20 + 15 unikatnih, `spec.alpha: true`), ikone stolpov in sposobnosti.
- **Enote na stezi ostanejo proceduralne** (animacija, barve strani in ljudstva, zmogljivost) — slika je le za gumbe,
  info in ozadja, razen če se izkaže, da je sprite iz slike res boljši in enako hiter (meri).
- Potek po `CLAUDE.md`: skupine po 6–8 slik (`node tools/art.mjs run --next 8 lane-wars`), pregled vsake slike,
  `review`, ob zmanjkanju porabe Codexa ustavi in zapiši stanje. **Commit slik šele po potrditvi uporabnika.**
- Nastavitev **»Grafika: slike / klasična«** (lokalna). Brez slike ali ob napaki nalaganja ostane proceduralna rezerva.

## B. Zvok
- Ohrani WebAudio sintezo kot rezervo; Kenney OGG zvoki kot nadgradnja (udarci, streli, eksplozije, gumbi, fanfara
  dobe). Glasba: kratka zanka na dobo (sinteza) ali Kenney jingli za začetek/zmago/poraz. Ločena drsnika za zvoke in
  glasbo (lokalna nastavitev). Zvoki ne smejo prekriti drug drugega pri 40 enotah (omejitev hkratnih zvokov).

### Kenney asseti (CC0)
| Paket | Povezava | Za kaj | Nujno? | Brez njega |
|---|---|---|---|---|
| Impact Sounds | https://kenney.nl/assets/impact-sounds | udarci, padci, zadetki | neobvezno (zip je že v `D:/Git/Brainstorm/kenney/`) | sinteza |
| Interface Sounds | https://kenney.nl/assets/interface-sounds | gumbi, napake, potrditve | neobvezno (zip je že) | sinteza |
| Music Jingles | https://kenney.nl/assets/music-jingles | nova doba, zmaga, poraz | neobvezno (zip je že) | sinteza |
| Sci-fi Sounds | https://kenney.nl/assets/sci-fi-sounds | laserji in žarki dobe Vesolje | neobvezno (prenesi) | sinteza |
| RPG Audio | https://kenney.nl/assets/rpg-audio | meči, loki, oklepi (Srednji vek) | neobvezno (prenesi) | sinteza |

Vsebine paketa, ki je nisi videl, ne navajaj kot dejstvo: odpri zip, izberi datoteke, poslušaj (ali preveri dolžino in
glasnost). V repo samo uporabljene datoteke (`games/lane-wars/sounds/`) + vir v `CREDITS.md`, zipov ne. Manjkajoč zip
ne ustavi dela.

## C. Vodič za nove igralce
- **Uvodna bitka** (3–4 min, kratki namigi ob pravem trenutku): pošlji enoto → protiukrep → stolp → nova doba →
  sposobnost (→ kovačnica/rudnik in steza, če obstajata). Namigi so neobvezni, preskočljivi, ne pojavijo se več po
  koncu (napredek online kot ostalo).
- **Priročnik** v meniju: enote po dobah z razredom in protiukrepi (tabela iz `balance.js`, ne ročno prepisana),
  ljudstva, stolpi, sposobnosti.

## D. Kozmetika v trgovini huba
- 6–10 predmetov za Lane wars: barve baze, zastave na bazi, sled enot ob napredovanju v dobo, okvir za portret v
  dvoboju. Katalog v `shared/cosmetics.js` in `shop_items` v `supabase/schema.sql` prek `node tools/shop-sql.mjs`
  (morata se ujemati). Kozmetika ne vpliva na igro in je vidna nasprotniku v dvoboju (če 95 obstaja).

## Hub
- Dosežek `ucenec` (konec vodiča) in naloga »Dokončaj vodič Lane wars« (enkratna). Brez drugih sprememb.

## Testi
- `tests/art-tools.js` s konfiguracijo, rezerva brez slik (izris brez napake, če `art/img/index.js` manjka).
- Kozmetika: shema in ujemanje s `shop_items` (obstoječi test).
- Vodič: zaporedje namigov kot čista logika.

---

## Fiksni del (ne spreminjaj)

**Delaj v enem kosu, do konca**, razen pri slikah: tam pokaži uporabniku in počakaj potrditev pred commitom slik.
Vprašaj samo, če si res blokiran. Sproti vodi `PROGRESS.md` (sekcija »Lane wars«). Pravila repoja (`CLAUDE.md`) veljajo v celoti.

### Obvezna preverjanja (pred commitom)
1. Strežnik prek `.claude/launch.json` (`mini-games`, port 8124); vse preizkusi v brskalniku.
2. **Konzola brez napak** v igri, v trgovini in na dashboardu.
3. `node tests/run-node.mjs` in `tests.html` uspešni.
4. Igra s slikami in s »klasično« grafiko, vodič od začetka do konca, nakup in oprema kozmetike (`?offline=1` in online).
5. FPS s slikami ni slabši od proceduralne različice (meritev v `PROGRESS.md`).
6. Izgled na **telefonu (375×812)** in **namizju**: posnetki, preglej in popravi.
7. Posodobi `PROGRESS.md`, `games/lane-wars/README.md`, `CREDITS.md`, `PREGLED-GRAFIKE.md` (če ima točko), korenski
   `README.md` in **stanje prompta**: vrstica na vrhu → ✅ s commitom, `prompts/README.md` in »Kaj lahko poženem zdaj«,
   tabela in dnevnik v `prompts/lane-wars/NACRT.md`, oznaka pri točki 3 v `PREDLOGI-IGER.md` (✅, če so vsi prompti narejeni).
8. Na koncu `NACRT.md` dopolni oceno za **2. del** (kaj se je pri igranju izkazalo za najbolj zanimivo).
9. **Commit** na `main` z opisnim sporočilom. Ne pushaj.

V končnem odgovoru kratko povzemi: kaj je narejeno, katere slike in zvoki so dodani, kaj čaka potrditev in kaj ni bilo preverjeno.

---

## Spoznanja iz prejšnjih delov
_(26 doda sklic na »Spoznanja iz 1. dela« v 92; 96 dopiše »Spoznanja iz 6. dela«)_
