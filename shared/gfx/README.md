# Skupna grafična osnova (`shared/gfx/`)

Za 3D igre na **`three@0.187.0`** (WebGL; importmap kot v `games/gneca/index.html`). Uporabljata jo Gneča in Skoki; ostale 3D igre so
na isti verziji, a s svojim izrisom (`POPRAVKI.md`, »3D igre«). Vzorec uporabe: `games/gneca/render.js`.

| Datoteka | Kaj |
|---|---|
| `izris.js` | `Izris`: WebGLRenderer, stopnje kakovosti, velikost, sence, samodejno zniževanje, posnetek slike |
| `kakovost.js` | `STOPNJE`, `IMENA`, začetna izbira po napravi, merilec FPS (čista logika brez three.js, testi `tests/gfx.js`) |
| `obdelava.js` | `Obdelava`: HDR z MSAA → sij → barve in vinjeta → tonska preslikava. Naloži se šele na stopnji, ki jo rabi |
| `oblike.js` | `part`, `join`, `spremeni`: geometrije z barvami ploskev, združene v en klic risanja |
| `cevi.js` | `cevi`: gladko telo figure iz cevi, ki sledijo sklepom (voznik v Motoristu, skakalec v Skokih) |
| `nebo.js` | proceduralno nebo in okolje za odseve: `makeSky`, `envFor`, `sunDirection` |

```js
const izris = new Izris(canvas, { scena, kamera, sonce, kakovost: 'auto', stopnje: { low: { delci: 0.4 } } });
await izris.pripravljen;                 // obdelava je naložena
izris.nastaviVidez({ sij: [0.2, 0.5, 1.15], nasicenost: 1.08, vinjeta: 0.2 }, 1.0);
izris.osvezi();                          // po menjavi prizora (sence na novih materialih)
izris.slicica(dt);                       // dt = 0 med pavzo
```

- **Stopnje:** Ultra ima naknadno obdelavo, Visoka je enaka brez nje, Srednja manjše sence in ločljivost, Nizka brez senc. `izris.q` so
  nastavitve trenutne stopnje, skupaj z lastnimi nastavitvami igre.
- **`'auto'`** začne po napravi (telefon največ Srednja) in po dveh sekundah pod 45 FPS preklopi stopnjo nižje. Ročna izbira se ne spreminja.
- **Megla z obdelavo:** meša se v linearnem HDR in je precej močnejša; gostoto približno prepolovi, ko je `izris.obdelava` vklopljena.
- **Prag sija** je v HDR: svetle površine (sneg) presežejo 1, zato naj bo prag tam višji (Zima v Gneči: 1,5).
- **AO ni vključen:** `GTAOPass` je v three.js 0.188 odstranjen.
