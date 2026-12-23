/* VRAŽJA GOSTILNA — engine/tempo.js: trajanja vseh dogodkov, premisleka in mini iger (ms) v eni tabeli ter ocena dolžine partije. Brez ure. */

/** Koliko časa se predvaja dogodek; kar ni število, je odvisno od podrobnosti dogodka. */
export const TIMES = {
  round: e => (e.l ? 1700 : 0), places: 0, rule: 2600, dice: 950, step: 290, land: 120, boost: 900, key: 1900, poor: 1300, chest: 1300, bridge: 1600,
  duel: 2400, self: 1100, swap: 1400, debt: 1700, guess: 1100, taunt: 1500, six: 900, shop: 500, wet: 700, block: 1500, item: 1400, award: 2800, end: 900,
  coins: e => (e.why === 'davek' ? 700 : !e.d ? 0 : e.why === 'mini' ? 230 : 380),
  barrel: e => (e.edge ? 1600 : 0),
  bet: e => ({ dvojno: 1800, nase: 1100, posojilo: 1300, napoved: 1300, zastava: 1500, slepi: 1100, ne: 800 })[e.offer],
  buy: e => (e.item === 'ne' ? 0 : 1200),
};
export const duration = e => { const t = TIMES[e.type]; return (typeof t === 'function' ? t(e) : t) || 0; };
export const total = events => events.reduce((t, e) => t + duration(e), 0);

/** Premislek bota pred potezo, po fazi. */
export const THINK = { roll: 550, fork: 750, shop: 700, bet: 750, duel: 750, power: 1300 };
/** Najava mini igre in začetni pozdrav. */
export const ANNOUNCE = 900, HELLO = 1700;
/** Roki v sobi (ms): poteza, zadnje odštevanje, odsoten → bot, utrip hosta, ponovno pošiljanje, vrnitev (čakanje na odgovore), izgubljen host, vzklik. */
export const ROOM = { turn: 20000, warn: 8000, away: 20000, beat: 2000, resend: 1500, settle: 2500, host: 5000, emote: 3000 };

/** Mini igra v živo (ms): rok za »Pripravljen«, odštevanje, izid kroga, rezerva za omrežje, mesta, izpad iz mini igre, konec skupne igre, posnetek, ponovitev stanja,
    ponovno pošiljanje rezultata in sunka, zamik interpolacije; fair = delež povprečnega pinga drugih, za kolikor počakajo hostovi sunki. */
export const LIVE = { ready: 15000, delay: 1800, reveal: 1700, slack: 4000, result: 5000, out: 5000, hold: 700, snap: 1000 / 15, say: 1000, resend: 700, again: 150, interp: 100, fair: 0.5 };

/** Podelitev na TV-ju (ms): uvod, vsako mesto, nato koliko časa ostane. Telefoni izid pokažejo šele, ko ga razglasi TV. */
export const PODIUM = { first: 1500, each: 1100, stay: 40000 };
export const podiumTime = n => PODIUM.first + n * PODIUM.each;
/** TV predvaja nekoliko počasneje; zaostanek nadoknadi med premisleki. */
export const TV_PACE = 1.12;
/** Mini igre s prizorom in odgovorom (»Naročilo!«, »Kdo je še notri?«): premor pred gumbi in največ koliko telefon počaka na zamik TV-ja. */
export const SCENE_GAP = 250, TV_WAIT = 500;
/** Kdaj se po začetku kroga odprejo gumbi (ms). Ob TV-ju prizor teče počasneje in telefon počaka še ocenjeni zamik slike. */
export const sceneEnd = (time, delay = 0, tv = false) => time * (tv ? TV_PACE : 1) + SCENE_GAP + (tv ? Math.min(TV_WAIT, Math.max(0, delay)) : 0);

/* --- ocena (ni za predvajanje): človekov premislek, branje razlage in izida, povprečna dolžina mini igre --- */
export const HUMAN = { roll: 3000, item: 2500, fork: 4000, shop: 5000, bet: 5000, duel: 4000, power: 9000 };
export const MINI = { zdravje: 26000, pivo: 17000, pladenj: 22000, vrc: 42000, klop: 26000, misi: 21000, narocilo: 31000, vrata: 30000, cekin: 20000, runda: 29000, zamasek: 32000, sodi: 24000 }, INTRO = 8000, RESULT = 5000;

/** Ocena dolžine partije v ms iz dnevnika (engine/auto.js); človekov premislek o predmetu je dodaten; people = koliko sedežev od začetka vodijo ljudje. */
export function estimate(log, people) {
  let t = HELLO;
  for (const e of log) {
    if (e.type !== '@') t += duration(e);
    else if (e.phase === 'mini') t += ANNOUNCE + INTRO + MINI[e.mini] + RESULT;
    else if (e.player >= 0) t += (e.player < people ? HUMAN : THINK)[e.player < people && e.a.type === 'item' ? 'item' : e.phase];
  }
  return t;
}
