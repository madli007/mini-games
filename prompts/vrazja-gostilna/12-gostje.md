# Vražja gostilna 12 — gostje: izbira lika in kozmetika

> **Stanje:** ⬜ pripravljeno 23. 12. 2026.
>
> Uporaba: v novi seji (delovna mapa `D:\Git\Brainstorm\mini-games`) napiši
> **»Preberi prompts/vrazja-gostilna/NACRT.md in v celoti izvedi prompts/vrazja-gostilna/12-gostje.md.«**

**Najprej preberi [`NACRT.md`](NACRT.md)** (tudi »Po objavi«), nato `CLAUDE.md` (»Grafika z AI«), v `shared/README.md` predmete za igre (`GAME_ITEMS`), `engine/bots.js` (`GUESTS`),
`net/roles.js`, `view/board.js` (`mugSVG`, `dieHTML`) in za vzorec `games/jamar/looks.js`.

## Cilj

Vsak igralec izbere, kdo je v gostilni, in si za kovance polepša vrček in kocko. Vse je **samo videz**: noben lik in noben predmet ne vpliva na pravila.

## Obseg

### 1. Osem gostov
- Isti, ki jih že igrajo boti: Micka, Jaka, Berta, Lojze, Zofka, Franc, Nace, Urša. Igralec obdrži svoj vzdevek, gost je njegova podoba ob imenu, v mini igrah z imeni in na podelitvi.
- Barva sedeža in črka na vrčku ostaneta, ker po njiju igralci ločijo vrčke. Gost je dodatek, ne nadomestilo.
- **Izbira:** soba za igralca nima svojih podatkov, `equipped` pa že potuje v presence. Zato je gost brezplačen predmet v slotu `gost`; velja na vseh napravah in brez spremembe skupne kode. Preveri, da oprema brezplačnega
  predmeta deluje tudi offline.
- Dva enaka: gosta obdrži, kdor je prišel prej, drugi dobi prostega; odloči host ob začetku in zapiše v `who`. Boti dobijo preostale. Kdor ne izbere, dobi prostega.
- Izbiro ponudi meni igre in lobby (velike slike, 4 × 2 na telefonu), ne samo trgovina.

### 2. Slike (Codex)
- Seznam `vrazja-gostilna/gostje`: 8 portretov 1:1 s prozornim ozadjem, isti slog kot vrag (`STYLE` v `art/opisi.js`). Topli, šaljivi liki, brez posmeha videzu, starosti ali poklicu; nihče ni podoben resnični osebi.
- **Najprej 2 portreta** (Micka, Jaka), ki ju pokaži uporabniku ob vragu, nato ostalih 6. Commit slik po potrditvi.
- Rezerva brez slik je sedanji emoji. Vse slike igre skupaj na telefonu ostanejo pod 1,5 MB.

### 3. Kozmetika

| Slot | Kaj spremeni | Predmeti |
|---|---|---|
| `vrcek` | material in ročaj vrčka na plošči in na pladnju (glina, steklo, kositer, rog …) | 6: privzeti, 4 za kovance, 1 za dosežek |
| `kocka` | videz kocke, ko mečeš ti | 6: privzeta, 4 za kovance, 1 za dosežek |

- Barva sedeža mora biti pri vsakem vrčku jasno vidna, pike na kocki pa berljive na TV-ju. Prekleta šestica in Nabita kocka ohranita svojo oznako.
- Cene in redkosti primerjaj z drugimi igrami v `GAME_ITEMS`. Dopolni `GAME_SLOTS`, `GAME_NAMES`, `GAME_ICONS` in oznake slotov, nato `node tools/shop-sql.mjs --write`.
- V sobo pošlji samo tri potrebne id-je, ne celotnega `equipped` (ta nosi opremo vseh iger); `korak` ostane pod 4 kB.
- **Pred vpisom v pravo bazo** vprašaj uporabnika: v `shop_items` dodaš samo nove vrstice, shema se ne spremeni. Dokler vpisa ni, nakup v živo ne deluje, zato pred njim ne pushaj.

## Ne spada sem
Posebne moči likov, oblačila po delih, animirani liki, videz plošče, značaj botov (13).

## Kenney asseti
Ne: podobe rišeta Codex in SVG.

## Preverjanje
- Testi: dodelitev gostov (enaki, brez izbire, 8 ljudi, boti, vrnitev igralca), vsak predmet ima videz, neznan id pokaže privzetega, katalog se ujema s `schema.sql`, velikost `koraka`, partija z istim semenom je z opremo in brez nje enaka.
- Brez slik in z napako nalaganja je vse uporabno.
- Brskalnik z `?offline=1`: izbira, nakup in oprema, soba s tremi igralci (dva z istim gostom) in TV-jem, trgovina s predogledom; 375×812, 1280×720 in TV; konzola brez napak.
- Preizkus na pravi Supabase samo po uporabnikovem dovoljenju; testne profile nato izbriši po id-ju.
