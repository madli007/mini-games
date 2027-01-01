# Selitev Mini Games na miniigre.si

Pripravljeno 1. 1. 2027. Oba portala uporabljata isti projekt Supabase. Ohranimo isti ID igralca in podatke v bazi. Lokalnih nastavitev, gosta in napredka, ki obstaja samo na napravi, prenos ne kopira.

## Igralci

- Na [starem portalu](https://madli007.github.io/mini-games/) odpri Prenos v glavi ali v obvestilu. Pred tem končaj igro in zapri ostale zavihke z igrami.
- Za dostop na obeh naslovih poveži e-pošto in jo potrdi. Na [novem naslovu](https://miniigre.si/) se prijavi z isto e-pošto. Če je že povezana, se samo prijavi.
- Za premik anonimne prijave brez e-pošte na starem naslovu ustvari kodo in pusti zavihek odprt. Na novem v oknu »Kdo igra?« izberi »Prenesi profil« pred ustvarjanjem igralca. Vnesi kodo, primerjaj oznaki in samo ob ujemanju potrdi na starem naslovu. Kode ne deli. Če na cilju že imaš igralca, uporabi drug profil brskalnika.
- Če se povezava prekine po potrditvi, najprej preveri profil na cilju. Ne briši podatkov brskalnika. Brez dostopa do stare prijave kode ni mogoče ustvariti.

## Objava

1. V Supabase pod Authentication → URL Configuration obdrži stari naslov in dodaj novega. Dovoli povratne povezave `https://madli007.github.io/mini-games/**` in `https://miniigre.si/**`. Preveri ponudnika Email, anonimne prijave in dostop do kanalov Realtime Broadcast. [Navodila za URL-je](https://supabase.com/docs/guides/auth/redirect-urls).
2. V Workers poveži repozitorij, vejo `main`, koren projekta in Node.js 24. Build command pusti prazen, za Deploy command uporabi `npx wrangler@4.177.0 deploy`. [Konfiguracija](../wrangler.jsonc) sama zažene `node tools/objava.mjs`. Naslovi workers.dev in predogledi so izključeni.
3. Preveri, da stari naslov github.io ostaja dostopen brez preusmeritve. Če je v GitHub Pages nastavljena lastna domena, uskladi njeno odstranitev s preklopom DNS. Pred posegom shrani trenutne zapise. Šele ob preklopu sprosti nasprotujoče zapise A za glavno domeno in v Workerju pod Domains → Add Domain poveži `miniigre.si`. Za www načrtuj preusmeritev na glavni naslov. Ohrani verifikacijski TXT in zapise Bistrice.
4. Preveri HTTPS in s testnima profiloma izvedi oba postopka v živo. Primerjaj vzdevek, XP in rezultate tudi po osvežitvi. Preizkusi preklic in zavrnitev ponovne uporabe kode. Stari portal ob nalaganju preveri odgovor HEAD za /shared/prenos.js na miniigre.si. Obvestilo in prenos prikaže samo ob uspehu z glavo X-Mini-Games enako prenos.
5. Stare strani med selitvijo ne preusmerjaj samodejno. Pred spremembo vidnosti repozitorija preveri [pogoje GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages) in dostop Cloudflare do zasebnega repozitorija.

## Izvedba in lokalni preizkusi 1. 1. 2027

- [Prenos](../shared/prenos.js) uporablja kodo iz 16 naključnih bajtov v 8 skupinah po 4 znake, veljavno največ 5 minut. Cilj prošnjo ponovi vsakih 5 sekund do prevzema ali prekinitve. To so odločitve projekta. Koda se ne pošilja v URL-ju ali zapisuje v bazo.
- Sporočila so šifrirana z AES-GCM. Cilj ustvari začasen par RSA-OAEP, izvor po potrditvi 8-mestne oznake javnega ključa z njim zaščiti osvežitveni žeton in potrdilo. Cilj obnovi [sejo Supabase](https://supabase.com/docs/guides/auth/sessions). Izvor lokalno prijavo odstrani šele po prejemu potrdila. To ni preklic drugih odprtih sej. Sprememba sheme ni potrebna.
- [Omejitev Workers](https://developers.cloudflare.com/workers/platform/limits/) je 25 MiB na statično datoteko. [Gradnja](../tools/objava.mjs) razdeli minigolfov WASM na dva dela. [Worker](../tools/worker.mjs) ju vrne na izvirni poti. Lokalna primerjava vseh 32.012.415 bajtov je uspela.
- `node --test tests/prenos.mjs` preveri potrjen prenos, preklic, nepravilno kodo in zaščito profila na cilju. Preizkus v brskalniku je uporabljal simulirana Auth in Realtime. Dostava e-pošte in prenos s pravim Supabase še zahtevata preizkus.
