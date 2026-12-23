# Arkana — besednjak učinkov kart

Učinki so podatki (JSON), ne koda. Karta ima `effects: [učinek, …]`; motor (`engine/game.js`) jih izvaja,
`engine/describe.js` iz njih napiše slovensko besedilo, `engine/vocab.js` jih preverja (`validateCard`, test
`tests/arkana.js`). Nova karta = nova vrstica v `cards/set1.js`, brez nove kode, dokler uporablja ta besednjak.

```js
{ trigger: 'onSummon', action: 'destroy', target: { zone: 'creature', side: 'opp', pick: 'weakest', filter: { maxLevel: 4 } } }
{ trigger: 'onActivate', action: 'buff', target: { zone: 'creature', side: 'own', pick: 'choose' }, amount: { atk: 700 }, duration: 'turn' }
{ trigger: 'onOpponentAttack', action: 'negate' }
```

## Polja učinka

| Polje | Vrednosti | Pomen |
|---|---|---|
| `trigger` | glej »Sprožilci« | kdaj se učinek sproži |
| `action` | glej »Dejanja« | kaj naredi |
| `target` | `'opponent'` / `'self'` ali izbirnik | koga zadene (igralca ali karte) |
| `amount` | število, `{ atk, def }`, `'atk'`/`'def'` | koliko (škoda, karte, okrepitev, položaj, poteze omame) |
| `duration` | `turn` · `perm` | trajanje okrepitve (`turn` = do konca te poteze) |
| `condition` | `{ vitBelow, vitAbove, oppMoreCreatures, noCreatures, minLevel, pozabaMin, zveza }` | učinek se izvede le, če pogoj drži |
| `cost` | `{ discard: n }` · `{ vit: n }` | strošek uroka (odvrzi karte / plačaj vitalnost) |

## Sprožilci

| Sprožilec | Na karti | Kdaj |
|---|---|---|
| `onSummon` | bitje | ob priklicu (odkrit navaden ali poseben priklic) |
| `onFlip` | bitje | ob razkritju obrnjenega bitja (obrne ga lastnik ali je napadeno) |
| `onDestroy` | bitje | ko je bitje uničeno (s polja v Pozabo) |
| `onAttack` | bitje | ko bitje napade, pred izračunom boja |
| `onDamage` | bitje | ko bitje v boju nasprotniku zada škodo |
| `onWake` | bitje | **Prebujenje** (2. komplet): enkrat, na začetku prve lastnikove poteze, ki jo bitje dočaka odkrito (za `onTurnStart`); po vrnitvi v roko in novem priklicu se lahko prebudi znova |
| `onTurnStart` / `onTurnEnd` | bitje, trajni urok | na začetku / koncu lastnikove poteze |
| `aura` | bitje, trajni urok | stalno, dokler je karta odkrita na polju (le `buff`, brez trajanja) |
| `onActivate` | urok | ob aktivaciji uroka |
| `onOpponentAttack` | zanka | odziv na nasprotnikov napad |
| `onOpponentSummon` | zanka | odziv na nasprotnikov priklic |
| `onOpponentSpell` | zanka | odziv na nasprotnikov urok |

## Zveza (2. komplet)

Pogoj `condition: { zveza: 'Coprnica' }` drži, če ima lastnik učinka na polju **še eno** odkrito bitje tega rodu (vir učinka
ne šteje; v 2v2 soigralčeva bitja ne štejejo). Če ob sprožitvi ne drži, motor javi dogodek `noeffect` (dnevnik in napis ob karti). Dela pri vseh sprožilcih, tudi pri `aura` (okrepitev izgine, ko zveze ni več):

```js
{ trigger: 'onSummon', action: 'draw', target: 'self', amount: 1, condition: { zveza: 'Coprnica' } }
{ trigger: 'aura', action: 'buff', target: { zone: 'this' }, amount: { atk: 400 }, condition: { zveza: 'Mrčes' } }
```

## Dejanja

| Dejanje | Tarča | `amount` | Učinek |
|---|---|---|---|
| `damage` | igralec | število | odvzame vitalnost |
| `heal` | igralec | število | doda vitalnost |
| `draw` | igralec | število | vleče karte |
| `discard` | igralec | število | odvrže naključne karte iz roke |
| `mill` | igralec | število | vrhnje karte decka v Pozabo |
| `destroy` | karta | — | uniči bitje ali urok/zanko (v Pozabo; sproži `onDestroy`) |
| `bounce` | karta | — | vrne karto v lastnikovo roko |
| `exile` | karta | — | odstrani karto iz igre (iz polja ali Pozabe) |
| `buff` | bitje | `{ atk, def }` | okrepi/oslabi (`duration` obvezen, razen pri `aura`) |
| `position` | bitje | `'atk'`/`'def'` | spremeni položaj (v napad tudi razkrije) |
| `stun` | bitje | 1–3 | bitje ne more napadati (1 = do konca poteze, 2 = še v naslednji lastnikovi potezi …) |
| `flipUp` | bitje | — | razkrije obrnjeno bitje (sproži `onFlip`) |
| `revive` | karta v Pozabi | — | poseben priklic iz Pozabe |
| `summonFrom` | karta v decku/roki | — | poseben priklic iz decka ali roke |
| `search` | karta v decku | — | karta iz decka v roko (deck se premeša) |
| `negate` | — | — | prekliče člen sklada pod sabo (napad, priklic ali urok) |

## Izbirnik tarč (`target` kot objekt)

| Polje | Vrednosti | Pomen |
|---|---|---|
| `zone` | `creature` · `spell` · `pozaba` · `deck` · `hand` · `this` · `attacker` · `summoned` · `defender` | kje iščemo; zadnje tri obstajajo le v odzivu (bitje, ki napada / je priklicano / je napadeno) |
| `side` | `own` · `opp` · `any` | čigave karte |
| `pick` | `choose` · `all` · `strongest` · `weakest` · `random` | `choose` izbere igralec ob aktivaciji (le uroki in zanke), ostalo samodejno |
| `filter` | `maxLevel`, `minLevel`, `element`, `rod`, `maxAtk`, `minAtk`, `type`, `down` | omejitev kandidatov |

Pravila izbirnika: iz decka se ne izbira ročno (skrita informacija), Pozaba je le za `revive`/`exile`, deck le za
`summonFrom`/`search`. Obrnjena bitja so lahko izbrana tarča brez preverjanja filtra in Krinke — preveri se šele ob
razrešitvi (tako legalna dejanja ne izdajo, kaj je obrnjena karta).

## Ključne besede (`keywords`)

| Ključ | Ime | Pravilo |
|---|---|---|
| `straza` | Straža | dokler je odkrita, nasprotnik lahko napade le bitja s Stražo |
| `prebojnost` | Prebojnost | presežek napada nad obrambo gre v nasprotnikovo vitalnost |
| `odmev` | Odmev | učinek ob priklicu se ponovi ob uničenju |
| `krinka` | Krinka | dokler je obrnjeno, ne more biti tarča urokov in zank (preveri se ob razrešitvi) |
| `edinstvena` | Edinstvena | v decku je lahko le en izvod |

## Razponi vrednosti (validator)

Bitje ravni L: NAP ≤ 300·L + 800, OBR ≤ 300·L + 800, NAP + OBR ≤ 550·L + 1400, vse v korakih po 50.
Ravni 1–8. Zanka ima natanko en sprožilec odziva; preklic (`negate`) le pri zankah in hitrih urokih; strošek le pri urokih.
