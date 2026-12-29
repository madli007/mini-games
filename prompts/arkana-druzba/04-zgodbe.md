# Arkana za družbo 04 (prompt 102) — Zgodbe kart iz izročila

> **Stanje:** ✅ narejeno 29. 12. 2026 (`027ec1d`, slike v naslednjem commitu). Predpogoji 72–77 ✅.
>
> Uporaba: **»Preberi prompts/arkana-druzba/NACRT.md in v celoti izvedi prompts/arkana-druzba/04-zgodbe.md.«**

**Najprej preberi [`NACRT.md`](NACRT.md)** (O5). Nato zemljevid modulov in samo: `cards/set1.js`, `cards/set2.js`,
`cards/kampanja.js` (polja `fl`, `art`), `ui/album.js`, del `ui/board.js` s pregledom karte (`infoFor`, `peek`),
`art/kampanja.js` (slog in `STYLE_BASE`), `cloud.js`. Grafika: `CLAUDE.md`, »Grafika z AI«.

## Cilj

Arkana je zgrajena na slovenskem izročilu, a igralec tega skoraj ne vidi (le ena vrstica `fl`). Vsaka **ultra redka,
duh in kampanjska karta** ter vsak **rod** (Vila, Škrat, Zmaj …) dobi kratko zgodbo (5–10 stavkov) in ilustracijo prizora.
Zgodbe se odklepajo z igranjem, zato jih je vredno zbirati.

## Obseg

### Besedila (`cards/zgodbe.js`, podatki)
- `{ id, naslov, besedilo, motiv, kraj?, odklep }` za vsako ultra / duh / kampanjsko karto (preštej iz podatkov) in vsak rod.
- **Besedilo je naše**, napisano po motivih ljudskega izročila (Zlatorog, Kurent, Povodni mož, Rojenice, Lintvern s
  Šmarne gore, Pehta, Mora …). Ne prepisuj knjig ali spletnih zbirk; v `motiv` zapiši, za kateri motiv gre (npr.
  »pripovedka o Zlatorogu, Trenta«), v `CREDITS.md` splošno navedbo virov motivov. Pravilni šumniki, kratki odstavki, primerno za vse starosti.
- Zgodba se ne sme sklicevati na mehaniko igre; mehaniko pojasni besedilo karte.
- Test: vsaka ultra/duh/kampanjska karta in vsak rod ima zgodbo, dolžina v mejah, ni podvojenih naslovov.

### Odklep
- Pravila (čiste funkcije, test): zgodba karte se odklene, ko karto **odigraš 3-krat** (priklic ali urok v katerem koli
  dvoboju, tudi treningu) ali jo dobiš v paketku; zgodba roda ob zmagi z deckom, v katerem je vsaj 5 kart tega roda;
  kampanjske ob zmagi nad šefom. Prvi dve zgodbi (Zlatorog, Kurent) sta odklenjeni takoj za pokušino.
- Števci in odklepi prek `cloud.js` (`hub.writeSave`, ključ npr. `arkana:zgodbe`), lokalno le predpomnilnik. Offline: odklep
  dela lokalno in se sinhronizira, ko je povezava (vzorec obstoječega `cloudSync`).
- Toast »Nova zgodba: Zlatorog« ob odklepu, z gumbom »Preberi«.

### Prikaz
- Album: zavihek **»Zgodbe«** — mreža zgodb (zaklenjene kot silhueta z namigom, kako jih odkleneš), branje v knjižnem
  pogledu: slika čez celo širino, naslov, besedilo, karta ob strani, puščici naprej/nazaj. Telefon: brez drsenja vodoravno.
- Pregled karte (peek ob strani in na telefonu) pokaže gumb »📖 Zgodba«, če je odklenjena.
- Neobvezno: v kampanji pred šefom kratek odlomek njegove zgodbe.

### Ilustracije (Codex)
- `art/zgodbe/art.config.js` (4:3, 1024×768 webp, `STYLE_BASE` iz `art/kampanja.js`), opisi prizorov v `art/zgodbe.js`
  (ročno, ne iz podatkov), konfiguracija v `CONFIGS` v `tests/art-tools.js`.
- Skupine po 6–8, najprej prvih 8 (pregled sloga), nato ostale. Ko zmanjka porabe Codexa, se ustavi in zapiše stanje
  (`CLAUDE.md`); zgodbe brez slike pokažejo ilustracijo karte povečano (rezerva).
- Slike pokaži uporabniku pred commitom.

## Ne spada sem
- Glasovno branje zgodb (05 lahko doda), nove karte.

## Kenney asseti
Kenney: ne, ker so slike Codexove, zvok pa obstoječi `page.ogg`.

## Preverjanje
- `node tests/run-node.mjs arkana` in `node tests/run-node.mjs art`.
- `?offline=1`: odigraj karto 3-krat v treningu → toast in odklep; album Zgodbe na 375×812 in namizju; manjkajoča slika →
  rezerva; konzola brez napak.
