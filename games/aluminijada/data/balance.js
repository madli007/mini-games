/* ALUMINIJADA — balance.js: vse številke fizike in pravil (enote, sekunde). Motor jih bere iz B, drsniki v ?debug=1 jih spreminjajo. */
export const B = {
  g: 420,                 // težnost, enot/s²
  /* hoja */
  walk: 55,               // enot/s
  turnDelay: 4,           // korakov: kratek pritisk v drugo smer samo obrne
  step: 4,                // samodejni korak čez stopnico (zaobljena stopala prestopijo oviro do 9)
  slope: 1.2,             // največji klanec (dy/dx, ~50°)
  snap: 5,                // koliko navzdol se še drži tal
  iceGrip: 0.035,         // oprijem na ledu (drugje 1)
  /* skok */
  jumpV: 195, jumpVx: 65, // naprej: ~45 visoko, ~60 daleč
  highV: 245, highVx: 24, // dvojni pritisk: ~75 visoko
  doubleT: 17,            // korakov za drugi pritisk
  airA: 130,              // rahlo popravljanje smeri v zraku, enot/s²
  /* padec */
  fallFree: 60, fallPer: 3, fallMax: 40,
  /* odriv */
  knockBounce: 0.35, knockSlide: 0.93, knockHit: 0.78, knockStop: 38, skid: 110,
  /* vrv */
  ropeMax: 260, ropeMin: 14, ropeReel: 120, ropeSwing: 300, ropeDamp: 0.9985, ropeV: 420, ropeBounce: 0.45, ropeHooks: 5,
  /* padalo: hitrost padanja, veter (enot/s na točko), krmiljenje, hitrost padca, pri kateri se v roki odpre samo */
  chuteV: 75, chuteWind: 6, chuteSteer: 40, chuteAuto: 260,
  /* žar na tleh: škoda na obračun in doseg */
  emberDmg: 8, emberR: 12,
  /* izstrelki */
  windA: 11,              // pospešek na točko vetra
  shotMax: 1200,          // korakov, potem izgine
  /* poteza, sekunde */
  tReady: 2, tTurn: 45, tRetreat: 4, tSettleMin: 0.4, tSettleMax: 12, tCount: 2, tCountNone: 0.4,
  tEvent: 1.2,            // dogodek: zaboj ali dvig vode (konča se, ko zaboj pristane)
  hp: 100,
  /* zaboji, mine, sodi, konec šihta */
  crateP: 35, crateFrom: 2, crateMax: 3, crateV: 85, crateHp: 25, crateTouch: 8,
  mineNear: 20, mineT: 3,
  waterFrom: 12, waterUp: 12,
  /* začetna mesta */
  apart: 60, shore: 40,
};
export const B0 = { ...B };
