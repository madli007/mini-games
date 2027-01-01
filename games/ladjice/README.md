# Potapljanje ladjic

Dvoboj, battle royale do 10 igralcev in dnevni izziv; kapitani, mana in powerupi. Multiplayer vodi host (opis na vrhu `game.js`).

**Zvok:** `audio.js` predvaja AI posnetke iz `sounds/` (seznam `zvok/zvok.config.js`, orodje `tools/zvok.mjs`), brez njih WebAudio sintezo.
Zvoki gumbov, odštevanja in začetka poteze so vedno iz kode. Novo ime v `SOUNDS` → posnetek v seznam ali izjema v `tests/ladjice-zvok.js`.

<!-- ZEMLJEVID-MODULOV:BEGIN (ustvari: node tools/module-map.mjs <igra>) -->
## Zemljevid modulov

Ustvarjeno iz komentarjev na vrhu modulov (7 modulov, 3204 vrstic). Preberi to, nato samo module, ki jih spreminjaš
(`CLAUDE.md`, »Varčno s kontekstom«). Po spremembi modulov poženi `node tools/module-map.mjs ladjice`.

| Modul | Vrstic | Vloga | Glavni izvozi |
|---|---|---|---|
| `ai.js` | 266 | AI (čista logika). | `LEVELS`, `densityMap`, `bestShot`, `chooseAction`, `isFreeAction`, `aiStep` … (+1) |
| `audio.js` | 168 | učinki (AI posnetek iz sounds/, brez njega WebAudio sinteza), glasba dvoboja in morje v ozadju, stikali za zvok in glasbo. | `isMuted`, `isGlasba`, `setMuted`, `setGlasba`, `setScena`, `unlockAudio` … (+3) |
| `cloud.js` | 22 | napredek online (shared/progress.js → game_saves, slot »napredek«) ladjice:daily:<uid>:<seed> true dnevni izziv odigran (šteje prvi poskus) → ali … | `RULES`, `startCloud` |
| `content.js` | 151 | — | `CAPTAINS`, `CAPTAIN_IDS`, `ITEMS`, `ITEM_IDS`, `MODIFIERS`, `MODIFIER_IDS` … (+7) |
| `fx.js` | 211 | neon ocean (canvas), projektil po loku, pljusk, eksplozija, potop, tresenje, vibracija, SVG silhuete ladij; zvok je v audio.js. | `reduced`, `vibrate`, `startOcean`, `shipSvg`, `projectile`, `torpedoRun` … (+4) |
| `game.js` | 1537 | UI, načini igre, multiplayer (host vodi igro). | — |
| `logic.js` | 849 | čista logika pravil (brez DOM-a, testirana). | `MANA_MAX`, `MANA`, `INV_MAX`, `GHOST_EVERY`, `PLACE_SEC`, `TURN_SEC` … (+40) |

**Podatki:** `zvok/` (3 JSON).
**Testi:** `tests/ladjice-zvok.js` (`node tests/run-node.mjs ladjice`).
<!-- ZEMLJEVID-MODULOV:END -->
