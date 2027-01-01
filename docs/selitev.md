# Selitev Mini Games na miniigre.si

**Stanje 1. 1. 2027 po potrditvi lastnika.** Glavni naslov je [miniigre.si](https://miniigre.si/). [www.miniigre.si](https://www.miniigre.si/) preusmeri nanj. V živo so potrjeni prenos anonimnega profila s kodo, ohranitev XP in kovancev, prijava po e-pošti in delovanje Minigolfa 3D po vključitvi [seznama lukenj](../godot/minigolf3d/holes/index.json).

Oba portala uporabljata isti projekt Supabase. Ohranimo isti ID igralca in podatke v bazi. Lokalnih nastavitev, gosta in napredka, ki obstaja samo na napravi, prenos ne kopira.

## Igralci

- Na [starem portalu](https://madli007.github.io/mini-games/) odpri Prenos v glavi ali v obvestilu. Pred tem končaj igro in zapri ostale zavihke z igrami.
- Za dostop na obeh naslovih poveži e-pošto in jo potrdi. Na [novem naslovu](https://miniigre.si/) se prijavi z isto e-pošto. Če je že povezana, se samo prijavi.
- Za premik anonimne prijave brez e-pošte na starem naslovu ustvari kodo in pusti zavihek odprt. Na novem v oknu »Kdo igra?« izberi »Prenesi profil« pred ustvarjanjem igralca. Vnesi kodo, primerjaj oznaki in samo ob ujemanju potrdi na starem naslovu. Kode ne deli. Če na cilju že imaš igralca, uporabi drug profil brskalnika.
- Če se povezava prekine po potrditvi, najprej preveri profil na cilju. Ne briši podatkov brskalnika. Brez dostopa do stare prijave kode ni mogoče ustvariti.

## Objava in prehodno obdobje

- Push na `main` sproži objavo Workerja `mini-games` iz korena projekta. Polje Build command ostane prazno. Ukaz `npx wrangler deploy` prek [konfiguracije](../wrangler.jsonc) zažene `node tools/objava.mjs`. [Živa Bistrica](https://bistrica.miniigre.si/) ima ločen Worker.
- Supabase [Site URL](https://supabase.com/docs/guides/auth/redirect-urls) je `https://miniigre.si/`. Med selitvijo ohrani dovoljene povratne naslove za obe strani.
- GitHub Pages ostaja dostopen brez samodejne preusmeritve. Stari portal z zahtevo HEAD za `https://miniigre.si/shared/prenos.js` preveri glavo `X-Mini-Games: prenos`. Če preverjanje ne uspe, se možnost prenosa na starem portalu skrije.
- V začetku februarja 2027 je predlagan pregled selitve. Datum izklopa še ni določen. Pred ukinitvijo starega naslova preveri, ali ga igralci še potrebujejo. Za spremembo vidnosti repozitorija preveri [pogoje GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages) in dostop Cloudflare do zasebnega repozitorija. O obeh spremembah odloči lastnik.

## Izvedba in lokalni preizkusi 1. 1. 2027

- [Prenos](../shared/prenos.js) uporablja kodo iz 16 naključnih bajtov v 8 skupinah po 4 znake, veljavno največ 5 minut. Cilj prošnjo ponovi vsakih 5 sekund do prevzema ali prekinitve. To so odločitve projekta. Koda se ne pošilja v URL-ju ali zapisuje v bazo.
- Sporočila so šifrirana z AES-GCM. Cilj ustvari začasen par RSA-OAEP, izvor po potrditvi 8-mestne oznake javnega ključa z njim zaščiti osvežitveni žeton in potrdilo. Cilj obnovi [sejo Supabase](https://supabase.com/docs/guides/auth/sessions). Izvor lokalno prijavo odstrani šele po prejemu potrdila. To ni preklic drugih odprtih sej. Sprememba sheme ni potrebna.
- [Omejitev Workers](https://developers.cloudflare.com/workers/platform/limits/) je 25 MiB na statično datoteko. [Gradnja](../tools/objava.mjs) razdeli minigolfov WASM na dva dela. [Worker](../tools/worker.mjs) ju vrne na izvirni poti. Lokalna primerjava vseh 32.012.415 bajtov je uspela.
- `node --test tests/prenos.mjs` preveri potrjen prenos, preklic, nepravilno kodo in zaščito profila na cilju. Preizkus v brskalniku je uporabljal simulirana Auth in Realtime.
