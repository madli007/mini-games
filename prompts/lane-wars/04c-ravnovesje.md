# Lane wars 04c — ravnovesje in preverjanje pred objavo

> **Stanje:** ✅ narejeno 26. 12. 2026 (`fa488cf`, `eaf4e09`); rezultati in zgrešeni cilji v dnevniku [NACRT.md](NACRT.md)
>
> **Priporočen effort:** `medium`

**Najprej preberi [`NACRT.md`](NACRT.md)**, predvsem cilje v zadnjem vnosu dnevnika za fazo 04. Najprej upoštevaj uporabnikove pripombe po igranju, šele nato številke. Hash se tu sme spremeniti; novega zapiši.

## Popravi

| Kaj | Izmerjeno po 04 | Cilj |
|---|---|---|
| Pozne elite (vitez, top, tank, mech) | AI jih kupi ≤ 0,06 na partijo; ali se splačajo igralcu, ni znano | igralec jih lahko doseže in se mu splačajo; AI na Težko vsako občasno kupi |
| Preskok med težavnostma | Srednje premaga Lahko v 95 % | 70–90 % |
| Stolpar proti zbiralcu, Težko | 23 % | 30–70 % |
| Težko brez ostrostrelca | 66 % (šum med krogi je velik, najprej ponovi z več partijami) | ≤ 53 % |
| Stalna mešanica proti sami pehoti, vse dobe | 10 % | najprej presodi, ali je cilj smiseln |

O zadnji vrstici: prilagodljivi AI samo pehoto premaga vedno, ponavljanje ene enote pa proti Težko zmaga največ v 33 %. Slabost je torej v mešanici, ki se ne odziva. Nevarno je le, če lahko **človek** zmaguje samo s pehoto (uporabnik je po fazi 02 dvakrat zmagal večinoma z njo). Če to drži, popravi; sicer cilj v načrtu zamenjaj in napiši zakaj.

Za elite poskusi po vrsti: krajša izdelava, daljše varčevanje AI ob prednosti, nižja cena. Po vsakem poskusu preveri, da ponavljanje elite ni spet prevladujoče. Največ trije krogi; česar ne popraviš, pošteno zapiši.

## Preveri
- Vsi prejšnji cilji še držijo (`node tools/lane-wars-tune.mjs`), 200 dnevnih izzivov ima pot do zmage, testi igre.
- Zmaga v brskalniku in sličice na sekundo v **vidnem** oknu.
- Shranjevanje dnevnega poskusa v pravo bazo: preizkus zapiše podatke v uporabnikov račun, zato **prej vprašaj**.

Dnevnik, stanja, `PROGRESS.md`, commit brez pusha. Nato objava (odločitev B) po korakih na koncu [04](04-ekonomija-objava.md).
