# Analiza DSJ 4 (posnetki, 2. 1. 2027)

Izhodišče za videz, kamero in fiziko Skokov. Posnetki:
- [Loty, HS210, nočna](https://youtu.be/lunL2OeOjac?t=125) (2:05–4:05): **vzor za grafiko**
- [Planica 2005, 244 m s padcem](https://www.youtube.com/watch?v=o6-xqHqWXoU)
- [Kulm, 219 m](https://www.youtube.com/watch?v=-CXB1D8SN58) (posnet skoraj s strani, najboljši za kote)
- [Kubikal, velika skakalnica v mraku](https://youtu.be/STedNF2wBgA?t=103) (1:43–2:43): **pristanek**

Koti DSJ 4 so ocenjeni s slike (± nekaj stopinj), naši so iz simulacije z botom 1,0 brez vetra (paramsVersion 8, Kulm).
Predvajanje v posnetkih morda ni povsem v realnem času.

## Fizika

| Čas po robu | Smučke DSJ 4 | Smučke pri nas (f8) | Telo pri nas (`lean`) |
|---|---|---|---|
| 0,1 s | ≈ −5° | −12° | 55° |
| 0,2 s | ≈ +3° | −12° | 49° |
| 0,3 s | **≥ +20° (vrh)** | −10° | 43° |
| 0,5 s | ≈ +13°, umirjeno | +1° | 34° |
| 0,8 s | ≈ +12° | +14° | 28° |

- **Smučke:** konice takoj po robu sunejo navzgor in se nato umirijo (vsi trije posnetki; na nočnem umiritev traja ~0,7 s). Pri nas
  visijo in zamujajo ~0,4 s. Parametri: `body.ankle*`, `skiAir`, `skiTrim`.
- **Telo:** nagib naprej je skoraj enak, ne spreminjaj.
- **Izteg nog:** DSJ 4 vidno 0,15–0,25 s, pri nas `takeoff.lead` = 0,08 s.
- **Hitrost leta:** DSJ 4 204 m v 6,3 s, 219 m v 7,0 s, 244 m v 7,5 s; pri nas 232 m v 7,8 s (Kulm) in 240 m v 8,1 s (Planica),
  torej 5–9 % počasneje. Hitrost na mizi: HS210 102,5 km/h, pri nas 99 km/h.
- **Konec leta:** smučke v DSJ 4 ostanejo približno vodoravne, pri nas gredo do −9° (manj zanesljivo, kamera gleda od zgoraj).
- **Pristanek:** telo se vzravna ~0,2 s pred stikom, smučke se šele tik pred tlemi poravnajo s pobočjem, nato počep.

### Pristanek po sličicah (posnetek Kubikal)

| Čas glede na stik | DSJ 4 |
|---|---|
| do −0,15 s | polna letalna drža, smučke v V |
| −0,1 … 0 s | noge narazen, roke se razpirajo, smučke se hitro položijo na sneg |
| +0,1 s | najgloblji počep, oblak snega za smučmi |
| +0,2 … 2 s | telemark, roke široko vstran, snežna sled |
| 2–2,5 s | zravnava, roke ob telo |
| od ~3 s | plug do ustavitve |

Na tem posnetku se potrdijo tudi izteg nog (~0,2 s) in konice smučk navzgor (vrh ~0,3 s po robu, umirjeno po 0,8 s).
**Narejeno v fiziki 9:** smučke, izteg nog, hitrost leta in pristanek. Zgornja tabela kaže staro stanje (f8).

## Grafika (nočni posnetek)

1. **Kontrast:** svetel, hladno moder sneg; gozd in nebo skoraj črna; svetloba stran od skakalnice hitro pada.
2. **Zaletišče:** svetlo betonsko korito, mrežasta ograja z modrim ročajem, modri stebri, napis na stranici mize, rdeča tabla na startu.
3. **Oznake:** smrekove vejice na razpršeni modri barvi (prečno in vzdolžno), na Kulmu rdeča cona za K.
4. **Robna deska:** siv trak z vsakim metrom; ob njej stojijo merilci daljav.
5. **Smreke:** temne, drobne veje, malo snega.
6. **Mir:** brez pisanih panojev, tabel in zračnih črt; na snegu raztresene iglice, ki dajo občutek hitrosti.
7. **TV napisi:** ime, zastava, osebni rekord, »to beat«, hitrost na mizi, ocene sodnikov; pojavijo se in izginejo.

## Kamera

Skakalec je ves čas skoraj na istem mestu slike (sredina, malo nad polovico), smučke merijo ~11 % širine slike.
1. Start: od strani, zaletišče diagonalno.
2. ~1–2 s po startu rez: od spredaj in zgoraj; do mize se zvezno obrne na pogled od strani.
3. ~1 s po odrivu rez: višji in širši pogled do konca izteka.

**Odločitev uporabnika (2. 1. 2027):** teh rezov ne posnemamo, naša »TV od strani« ostane zvezna.

## Načrt

1. Grafika (`theme.slog: "tv"`, `render/tv-slog.js`): narejene vse nočne (Reflektor, Ruka, Falun, Bischofshofen, Vikersund); dnevne potrebujejo svojo svetlobo. Rekordi ostanejo.
2. ✅ TV napisi (`tv-napisi.js`, na vseh skakalnicah): ime, cilj, hitrost na mizi, ocene sodnikov.
3. ✅ Smučke, izteg nog, hitrost leta in pristanek: spremeni skoke, zato paramsVersion 9 in lestvice f9.
