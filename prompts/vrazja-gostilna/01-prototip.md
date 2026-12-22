# Vražja gostilna 01 — prototip glavnega kroga

> **Stanje:** ✅ izvedeno 22. 12. 2026. Uglašene številke in odstopanja: dnevnik v [`NACRT.md`](NACRT.md).

**Najprej preberi [`NACRT.md`](NACRT.md)**, predvsem »Pravila« in »Arhitektura«.

## Cilj

Cela partija (približno 10 minut), ki odgovori na eno vprašanje:

> **Ali je krog kocka → polje → mini igra → sprememba plošče zabaven?**

## Obseg

- `prototypes/vrazja-gostilna/`: `rules/` (čista pravila), `mini/`, `view/`, `tests/`, `sounds/`. Brez Three.js in knjižnic.
- Plošča z 20 polji in razcepi, premični most, sod, selitev ključa, 7 vragovih pravil, 3 stave, dvoboj.
- Tri mini igre: Na zdravje!, Toči do črte, S pladnja! Vsaka se da vaditi iz menija.
- Človek in trije boti; hitrost ×2, zvok, telefon pokončno in ležeče, namizje, tipkovnica.

**Ne spada zraven:** sobe, TV, trgovina, lestvice, kovanci, napredek, vnos v `games.json`.

## Preverjanje

- `node prototypes/vrazja-gostilna/tests/run-node.mjs`; `--sim 500` za ravnovesje. Cilji: razlika v ključih ≤ 1 v vsaj 75 % partij,
  zmagovalec 2–3 ključe, noben igralec nad 35 % zmag, pladenj 10–30 s.
- V brskalniku: `?boti=1&krogi=2` (igra sama), `?mini=pladenj`, `?seed=4`; konzola brez napak pri 375×812, 812×375 in 1280×800.
