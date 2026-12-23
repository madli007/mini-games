# Vražja gostilna 08 — grafika, zvok in objava

> **Stanje:** ✅ izvedeno 23. 12. 2026, commit `c7d6cc7`. Igra je v živo.
>
> Uporaba: v novi seji (delovna mapa `D:\Git\Brainstorm\mini-games`) napiši
> **»Preberi prompts/vrazja-gostilna/NACRT.md in v celoti izvedi prompts/vrazja-gostilna/08-objava.md.«**

**Najprej preberi [`NACRT.md`](NACRT.md)** (»Objava«), `CLAUDE.md` (»Grafika z AI«, »Nova igra — kontrolni seznam«) in v `shared/README.md` »XP in nivoji«,
»Dosežki«, »Kovanci, naloge« ter »Tema igre«.

## Cilj

Igra izgleda dokončano in je na nadzorni plošči. **V `"live"` jo prestavi šele, ko uporabnik potrdi**; do takrat pripravi vse drugo.

## Obseg

### 1. Slike (Codex, `node tools/art.mjs`)
- `games/vrazja-gostilna/art/` z `art.config.js` in vpisom v `CONFIGS` v `tests/art-tools.js`; razmerja v podmapah. Slog je en sam niz: topla
  gostilna ob svečah, gvaš, lesene in rdeče barve; vrag je hudomušen, ne grozljiv.

| Skupina | Slike | Razmerje |
|---|---|---|
| vrag | 5 izrazov (zvit, smeh, jeza, vzklik, poraz), prozorno ozadje | 1:1 |
| ozadja | gostilniška miza za ploščo, klet, podelitev | 16:9 |
| predmeti | 6 predmetov iz faze 07, prozorno ozadje | 1:1 |
| naslovna slika | `vrazja-gostilna` v `games/hub/art` (opis že obstaja) | 16:9 |

- **Najprej samo prva skupina (vrag)**; pokaži jo uporabniku, nato ostale. Izrazi morajo biti isti lik. Slike commitaj po potrditvi.
- Rezerva je obvezna: brez slik ostanejo sedanji SVG in emoji. Plošča, poti, oznake in številke ostanejo narisane v SVG, da so ostre in
  berljive čez sliko. Kontrast preveri na TV-ju pri 1280×720.
- Če Codexu zmanjka porabe, objava ne čaka: nadaljuj z rezervno grafiko in zapiši stanje.

### 2. Zvok
- Kratka glasbena podlaga (sintetizirana, v zanki, tiha), hitrejša v zadnjem krogu; samo na TV-ju ali v solo igri, s svojim stikalom.
- Zvoki za predmete, nova pravila in tri nove mini igre. Brez posnetega govora.

### 3. Hub
- **Po vsaki končani partiji** `hub.reportGame({ won, players, score })`: `players` so **samo ljudje**, zato zmaga proti botom ni zmaga v igri za
  več igralcev; `score` = ključi. Vsaka naprava odda zase enkrat, tudi po osvežitvi ali prenosu hosta (ključ partije v `sessionStorage`). TV in gost ne
  oddata ničesar. Predčasno zapuščena partija in vaja mini iger ne štejeta.
- **XP:** 40 za partijo, +60 za zmago proti vsaj enemu človeku, +20 za zmago proti botom, kratka partija polovico.
- **Dosežki** (8–10) v `shared/achievements.js`, npr. prvi ključ, zmaga brez ključa z nagradama, zmaga po posojilu, trije ključi v enem krogu,
  mačka polovi vse, en sam pravi vrč petkrat, zmaga z 8 za mizo, vse mini igre dobljene vsaj enkrat. Vsaj dva skrita. Napredek, ki traja več
  partij, shrani s `shared/progress.js`, ne samo lokalno.
- **Naloge** v `games.json` (`quests`, 6–8 v stopnjah e/m/h/w; vzorec `ustavi-uro`), dogodki prek `hub.reportEvent`.
- Lestvice ni: rezultat je odvisen od družbe. V meni dodaj svojo statistiko (partije, zmage, ključi, najboljša mini igra).
- `THEMES` v `shared/themes.js`, naslovna kartica `mg-cover`, v `HUB_GAMES` prestavi igro iz `soon` v `live`.
- Kozmetike v trgovini še ni (faza 12).

### 4. Pred objavo
- Prvi obisk: kratka razlaga v največ 4 korakih, ki se da preskočiti. Pravila so kadarkoli dosegljiva.
- Dostopnost: `prefers-reduced-motion`, barva nikoli edina oznaka, fokus na gumbih, glasnost posebej za glasbo in učinke.
- Preizkus na pravem Supabase: soba z dvema profiloma (`?igralec=2`) in TV-jem do konca, prevzem hosta, nagrade zapisane enkrat. To ustvari prave
  zapise pri testnih profilih, zato uporabnika prej vprašaj. Med preizkusom igra ostane `"soon"`.
- `README.md` (seznam iger, »Struktura«), `CREDITS.md`, zemljevid modulov, `PROGRESS.md`, `PREDLOGI-VELIKE-IGRE.md`.

### 5. Objava
Uporabniku napiši, kaj je preverjeno in kaj ni, ter ga vprašaj, ali igra gre v `"live"`. Po potrditvi spremeni status, poženi vse teste in commitaj. **Push
samo na uporabnikovo željo.**

## Ne spada sem
Nove mini igre (09, 10), druga plošča (11), izbira lika in kozmetika (12), težavnost botov (13).

## Kenney asseti
Zadoščajo prenešeni paketi. **Neobvezno:** [UI Audio](https://kenney.nl/assets/ui-audio) za drobne zvoke menija; brez njega uporabi Interface Sounds.

## Preverjanje
- **Pogoj objave iz načrta:** cela partija z 2, 4 in 8 igralci, 6 mini iger, TV in telefoni, prenos hosta, solo in `?offline=1`, konzola brez napak.
- Testi: nagrada natanko enkrat (osvežitev, prenos hosta, vrnitev), TV in gost brez nagrade, boti niso šteti kot igralci, vsak `hub.unlock` ima vnos v
  katalogu, vsaka naloga ima dogodek, ki ga igra res pošlje.
- Brez slik (blokirana mapa `art/img`) je igra v celoti uporabna. Prvo nalaganje slik na telefonu pod 1,5 MB.
- Telefon 375×812 in 812×375, namizje, TV 1280×720 in 1920×1080. Nadzorna plošča pokaže kartico, naloge in dosežke.
- Vsi testi (`node tests/run-node.mjs`) enkrat pred zadnjim commitom.
