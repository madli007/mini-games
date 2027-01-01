# Pregled grafike — kje pomaga AI (Codex)

Stanje 13. 12. 2026. Potek in pravila: `CLAUDE.md` → »Grafika z AI«, orodje `tools/art.mjs`, vzorec `games/arkana/art/`.
Vsaka nadgradnja ima **rezervno grafiko** (sedanji izris ostane, slika ga le nadomesti), zato je lahko postopna.

Stanje: ✅ narejeno · ⬜ odprto (ob izvedbi točke dopiši commit). Ocena: **vrednost** (koliko igra pridobi) · **obseg** (število slik) · **delo** (koliko kode za vključitev).

## Prednostni vrstni red

| # | Stanje | Kaj | Igra | Slik | Vrednost | Delo | Zakaj |
|---|:---:|---|---|---:|---|---|---|
| 1 | ✅ | Ilustracije vseh kart (1. komplet) | Arkana | 97 | visoka | nič | Narejeno 13. 12. 2026 (`8f01592`): 13 paketov, ~53 % 5-urnega okna Codexa. 2. komplet: prompt 77. |
| 2 | ✅ | Naslovne slike iger na nadzorni plošči | hub | 34 (19 live + 15 »kmalu«) | visoka | majhno | Narejeno 13. 12. 2026 (`4ed3fce`): `games/hub/art/`, pas 16:9 na vrhu kartice, emoji ostane kot rezerva; 5 paketov, ~15 % 5-urnega okna Codexa. |
| 3 | ✅ | Portreti nasprotnikov in ozadja pokrajin v kampanji | Arkana | 25 + 5 | visoka | majhno | Narejeno 13. 12. 2026 (`f5179d8`): `games/arkana/art/portreti/` (1:1) in `pokrajine/` (4:3), opisi v `art/kampanja.js`, pregled `art/kampanja.html`; portret v uvodu, oblačku in na zemljevidu, ozadje pod pasom zemljevida in v glavi uvoda, SVG ostane kot rezerva; 4 paketi, ~16 % 5-urnega okna Codexa. |
| 4 | ✅ | Simboli in ozadje avtomata | Kazino | 10 + 1 + 3 | srednja–visoka | srednje | Narejeno 13. 12. 2026 (`fc6c5b6`): `games/kazino/art/simboli/` (1:1, prozorno, `spec.alpha`), `visoki/` (wild čez kolut 1:3), `ozadja/` (osnovna, brezplačni, bonus 3:2); opisi `art/opisi.js`, prikaz `render/art.js`, pregled `art/pregled.html`, SVG ostane rezerva, stikalo Slike/Klasična v Pravilih; ~9 % 5-urnega okna Codexa. |
| 5 | ⬜ | Panorame ozadja skakalnic | Smučarski skoki | ~20 | srednja–visoka | srednje | Gore v ozadju so proceduralne (`render/world.js`); prepoznavna panorama (Planica, Kulm …) kot oddaljena ploskev. Široko razmerje (~3:1). |
| 6 | ⬜ | Ikone powerupov, kart in vremena | Potapljanje ladjic | ~14 | srednja | majhno | Zdaj emoji (📡 🚀 🛡️ 🌫️ …); naslikane ikone v enotnem slogu. |
| 7 | ⬜ | Nebo (skybox) po temah | Krogla, Rušilec, Motorist, Gneča, Minigolf 3D | ~5–10 | srednja | srednje | Minigolf 3D ima od 1. 1. 2027 svoje nebo iz Blenderja. Ena panorama 2:1 na temo; tveganje: šiv na robu panorame in velikost datoteke. |
| 8 | ⬜ | Ozadja prog in portreti komentatorjev | Dirka frnikol | ~5 + 2 | srednja | majhno | 2D izris prog; ozadje in obraz komentatorja dodata vzdušje. |
| 9 | ✅ | Naslovnica mize in »backglass« | Alu / Božični pinball | 4 | srednja | srednje | Narejeno 20. 12. 2026 (`15d1ec2`): `games/pinball/art/` (16:9, obe mizi), prikaz `src/engine/backglass.js`; naslovnica na vrhu menija, backglass v desnem stolpcu oziroma na telefonu kot pas nad DMD-jem; brez slik ostane prejšnji videz. Sama miza ostane WebGL. |
| 10 | ⬜ | AI avatarji in okvirji kot kozmetika | trgovina / profil | po potrebi | srednja | srednje | Avatarji so emoji; slikani avatarji bi bili nova vrsta predmeta v trgovini (`shared/cosmetics.js`, `shop_items`). |
| 11 | ✅ | Liki po delih, ozadja, baze in stolpi | Lane wars | 50 | visoka | veliko | Narejeno 26. 12. 2026 (`fec488d`): `games/lane-wars/art/` (`liki` 1:1 z ločenimi deli, `ozadja` 3:1, `zgradbe`, `stolpi`), gibe sestavi koda, klasična grafika ostane kot rezerva in na izbiro; pregled `art/pregled.html`. |
| 12 | ✅ | Prizori zgodb iz izročila | Arkana | 62 | visoka | majhno | Narejeno 29. 12. 2026 (prompt 102, igra `027ec1d`): `games/arkana/art/zgodbe/` (4:3), opisi v `art/zgodbe.js`; album »Zgodbe« in branje, brez slike ostane ilustracija karte. 9 paketov s popravki, ~70 % 5-urnega okna Codexa. |

## Kjer AI slike ne pomagajo (ali niso dovoljene)

| Igra | Zakaj ne |
|---|---|
| **Herodle** | Liki Marvel/DC so avtorsko zaščiteni; igra je namenoma brez slik in logotipov. Slik likov **ne** generiramo. |
| Pot v svetišče, Letalska patrulja, Kamnito kolo | Namerni retro slog (lastni sprite-i, 8×8 pisava, SID); AI ne dela natančne pixel art. Kvečjemu naslovna slika v slogu »škatle igre«. |
| Reakcija, Zaporedje, Ustavi uro | Minimalistične igre, kjer je čista grafika del izkušnje; morda le ozadje tem. |

## Nove igre

Predloga `prompts/TEMPLATE-igra.md` ima vrstico »Grafika z AI«: v promptu nove igre se odloči, katere slike (in kakšna
rezerva brez njih), igra pa dobi `art/art.config.js`. Igre »kmalu« z očitno koristjo: Kresnik (folklorni platformer —
ozadja in liki), Obramba gradu in Plemena (portreti enot, ozadja), Riši in ugibaj (ne: tam riše igralec), Kviz (slike
k vprašanjem, previdno z avtorskimi pravicami).

## Poraba

6 slik Arkane je vzelo ~3 % 5-urne omejitve Codexa (ChatGPT račun). Prvih pet točk zgoraj je ~170 slik, torej
približno 1,5–2 okni; z `tools/art.mjs run` se po prekinitvi nadaljuje samo od sebe (napredek so slike, `art/STATUS.md`).
