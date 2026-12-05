/* =====================================================================
   LETALSKA PATRULJA — vse številke na enem mestu (?debug=1 jih lahko spreminja v pomnilniku).
   Enote: piksli igralnega polja (160×224), sličice (60 Hz).
   ===================================================================== */
export const FPS = 60;
/** Igralno polje (pokončno): 160×224, celoštevilsko povečano. Odločitev: na telefonu 375 px → ×7/dpr 3 = 373 px. */
export const W = 160, H = 224;

/** Igralec: konstantna hitrost brez pospeška (»trdo« kot na C64), hitbox manjši od sprite-a (16×16). */
export const PLAYER = {
  speed: 1.25,          // px/sličico v osnih smereh
  diag: 0.9,            // px/sličico na os pri diagonali
  hitR: 3,              // polmer hitboxa (sprite 16×16; običajno v žanru)
  minX: 7, maxX: 153, minY: 18, maxY: 214,
  startY: 190,
  respawn: 90,          // sličic po sestrelu do ponovnega prihoda
  invuln: 120,          // nedotakljivost ob ponovnem prihodu
};

/** Streljanje: samodejni ogenj v ritmu, največ `maxShots` izstrelkov igralca hkrati (C64 omejitev). */
export const SHOT = { every: 6, speed: 5, maxShots: 6, fanVX: 1.1, dmg: 1, r: 2 };

/** Salto: 3 na nivo, 1,2 s nedotakljivosti, nato kratek zamik brez strela. */
export const LOOP = { perLevel: 3, frames: 72, after: 12, bonus: 1000, max: 9 };

export const LIVES = { start: 3, first: 20000, every: 50000, max: 9 };

/** Sovražni izstrelki: počasnejši od igralca in dobro vidni. */
export const EBULLET = { speed: 1.35, r: 2 };

/** Poštenost: nič se ne pojavi bližje kot `spawnMin` od igralca; strel le, če je igralec dlje kot `fireMin`. */
export const FAIR = { spawnMin: 24, fireMin: 40 };

/** Opozorilo pred prihodom od zadaj / s strani (sličice): nivo 1–4 ≥ 0,5 s, višji in dnevni nikoli pod 0,35 s. */
export const WARN = { base: 36, perLevel: 2, min: 22 };
export const warnFor = diff => Math.max(WARN.min, WARN.base - WARN.perLevel * (Math.max(1, diff) - 1));

/** Zgornja meja sovražnih izstrelkov na sekundo (drseče okno 60 sličic) po težavnosti 1–8. */
export const BULLET_CAP = [0, 4, 5, 6, 7, 8, 9, 10, 11];
export const capFor = diff => BULLET_CAP[Math.max(1, Math.min(8, diff | 0))];

/** Pogostost strela: faktor po težavnosti (manj = pogosteje). */
export const fireMul = diff => Math.max(0.4, 1 - 0.085 * (Math.max(1, diff) - 1));

/** Hitrost drsenja ozadja (morje, otoki), px/sličico. */
export const SCROLL = 0.5;

/** Točke po tipu sovražnika in bonusi. */
export const SCORE = {
  osa: 100, srsen: 150, galeb: 300, cmrlj: 500, kragulj: 3000, topovnjaca: 400,
  albatros: 600, mina: 50, reflektor: 500, oklepnica: 1500, balon: 200, ploscad: 1000, jastreb: 400,
  formation: 500,       // sestrel cele formacije
  badgePts: 5000,       // značka »bonus točke«
  part: 1000,           // uničen del šefa
  velikan: 10000, trdnjava: 20000, orel: 15000, finale: 50000,
  noHit: 5000,          // nivo brez zadetka
  pct: [[100, 10000], [90, 6000], [75, 3000], [50, 1000]],   // stopničasto
};

/** Šefi: časovna omejitev (s) in zdravje delov. `hpMul` za dnevni nivo (nižja težavnost). */
export const BOSS = {
  velikan: { limit: 75, engine: 24, cockpit: 50 },
  trdnjava: { limit: 100, tower: 16, hangar: 50, core: 70 },
  kragulj: { limit: 25, hp: 20 },
  orel: { limit: 85, engine: 18, hull: 40, air: 330, water: 260, move: 60 },
  finale: { limit: 150, tower: 14, hangar: 28, cannon: 60, core: 90 },
};

/** 2. krog (in naprej): hitrejši sovražni izstrelki, gostejši valovi (z zgornjo mejo), točke ×2. */
export const ROUND = { bullet: 0.18, bulletMax: 1.45, dens: 0.18, densMax: 1.4, scoreMul: 2 };
export const roundBullet = r => Math.min(ROUND.bulletMax, 1 + ROUND.bullet * (Math.max(1, r) - 1));
export const roundDens = r => Math.min(ROUND.densMax, 1 + ROUND.dens * (Math.max(1, r) - 1));
export const roundScore = r => (r > 1 ? ROUND.scoreMul : 1);

/** Co-op: gost ima rahlo manjši hitbox (host preverja zadetke po svojem stanju); razmik letal ob prihodu. */
export const COOP = { guestHit: 0.8, spread: 24 };

/** Ovire 2. dela: veter in strele (13), reflektorji (10), mine (9). */
export const HAZ = {
  windMax: 0.32,                     // px/sličico zanašanja
  boltWarn: 54, boltStrike: 12, boltEvery: [150, 250], boltR: 5,
  beamLen: 120, beamHalf: 0.17, beamSpot: 30, beamCd: 200,
};
/** Zaključna sekvenca po finalu (sličice; preskok po `skip`). */
export const ENDING = { frames: 1500, skip: 120 };
export const DAILY = { length: 90, hpMul: 0.75, diff: 5 };

/** Trajanje faz (sličice). */
export const PH = { intro: 150, landing: 480, landSkip: 40, clearWait: 240, bossOut: 120 };

export const MAX = { enemies: 48, ebullets: 96, shots: 16, fx: 40 };
