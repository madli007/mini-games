/* =====================================================================
   Arkana — uglasitev gospodarstva zbiranja (prompt 73).
   node tests/arkana-econ-sim.js [--n 300] [--quiet]
   Tipičen igralec: dnevna nagrada, 5 zmag treninga (Vešč), 1 menjava kovancev na dan; odpre vse, kar lahko,
   razstavi odvečne (nad 3) in izdela manjkajoče navadne/redke. Uporablja isto konfiguracijo in isti žreb
   kot strežnik (games/arkana/cards/packs.js = private.arkana_roll).
   Kampanja (prompt 74): drugi igralec poleg tega vsak dan premaga ~0,8 novega vozlišča kampanje (prva zmaga +
   povprečno 1,5 dodatne zvezdice, skrinje) in 5 nagrajenih ponovitev; nagrade iz campaign/data.js (= strežnik).
   Test pade (exit 1), če je rezultat izven dogovorjenih razponov (TARGETS).
   ===================================================================== */
import { ECONOMY, DUST, PACKS, STARTERS, packConfig, rollPack, surplus, dustValue, craftCost, albumProgress } from '../games/arkana/cards/packs.js';
import { SET1 } from '../games/arkana/cards/set1.js';
import { rngFrom, rnd } from '../games/arkana/engine/rng.js';
import { NODES, isDuel } from '../games/arkana/campaign/data.js';

export const TARGETS = {
  packsPerDay: [1, 2],          // tipičen igralec
  days90: [10, 30],             // 90 % kompleta v ~2–4 tednih (7 navadnih na paketek: hitreje od predloga 4–6 tednov, glej README)
  days100: [45, 95],            // 100 % (brez različic) v ~1,5–3 mesecih
  campPacks: [20, 45],          // enkratne nagrade kampanje v paketkih (paketki + iskre/cena)
  campDays100: [30, 85],        // s kampanjo album hitreje, a ne prehitro
  campPacksPerDay: [1, 2.6],
};
export const CAMP = { nodesPerDay: 0.8, extraStars: 1.5, replaysPerDay: 5 };

/** Vrstni red enkratnih nagrad kampanje (dvoboji, izzivi, skrinje v vrstnem redu zemljevida). */
export function campaignGains() {
  return NODES.filter(n => isDuel(n) || n.kind === 'chest').map(n => isDuel(n)
    ? { iskre: n.reward.iskre + Math.round(CAMP.extraStars * n.starReward), packs: n.reward.packs | 0, prah: 0, replay: n.replay }
    : { iskre: n.reward.iskre | 0, packs: n.reward.packs | 0, prah: n.reward.prah | 0, replay: 0 });
}
export function campaignTotals() {
  const g = campaignGains();
  const iskre = g.reduce((a, x) => a + x.iskre, 0), packs = g.reduce((a, x) => a + x.packs, 0), prah = g.reduce((a, x) => a + x.prah, 0);
  return { iskre, packs, prah, packEq: packs + iskre / PACKS.zora.price };
}

const RAR = Object.fromEntries(SET1.map(c => [c.id, c.rarity]));
const PER_DAY = ECONOMY.daily + ECONOMY.trainingPerDay * ECONOMY.training.vesc + ECONOMY.exchange.iskre;

/** En igralec do 100 % (ali maxDays). Vrne { d50, d90, d100, packs, firstUlt, firstDuh }. */
export function player(seed, { maxDays = 200, cfg = packConfig(), pityOn = true, camp = false } = {}) {
  const gains = camp ? campaignGains() : [];
  let gi = 0, acc = 0, lastReplay = 0;
  const r = rngFrom('econ:' + seed);
  const coll = new Map();     // 'id|finish' → qty
  const add = (id, f = 'osnovna', n = 1) => coll.set(id + '|' + f, (coll.get(id + '|' + f) || 0) + n);
  const rows = () => [...coll].map(([k, qty]) => { const [card, finish] = k.split('|'); return { card, finish, qty }; }).filter(x => x.qty > 0);
  const starters = Object.keys(STARTERS);
  for (const [id, n] of Object.entries(STARTERS[starters[Math.floor(rnd(r) * starters.length)]])) add(id, 'osnovna', n);
  let iskre = ECONOMY.start, unopened = ECONOMY.starterPacks, dust = 0, pity = 0, packs = 0;
  let firstUlt = null, firstDuh = null, ultras = 0;
  const res = { d50: null, d90: null, d100: null };
  for (let day = 1; day <= maxDays; day++) {
    if (day > 1) iskre += ECONOMY.daily;
    iskre += ECONOMY.trainingPerDay * ECONOMY.training.vesc + ECONOMY.exchange.iskre;
    if (camp) {
      if (day > 1) iskre += CAMP.replaysPerDay * lastReplay;
      for (acc += CAMP.nodesPerDay; acc >= 1 && gi < gains.length; acc--) {
        const g = gains[gi++];
        iskre += g.iskre; unopened += g.packs; dust += g.prah;
        if (g.replay) lastReplay = g.replay;
      }
    }
    while (unopened > 0 || iskre >= cfg.price) {
      if (unopened > 0) unopened--; else iskre -= cfg.price;
      const p = rollPack(cfg, Math.floor(rnd(r) * 4294967296), pityOn ? pity : 0);
      pity = p.pity;
      packs++;
      for (const c of p.cards) {
        add(c.id, c.f);
        if (c.r === 'ultra') ultras++;
        if (c.f === 'ultimativna' && firstUlt == null) firstUlt = packs;
        if (c.f === 'duh' && firstDuh == null) firstDuh = packs;
      }
    }
    // razstavi odvečne, izdelaj manjkajoče (najprej redke — dražje, nato navadne)
    const s = surplus(rows(), id => RAR[id]);
    for (const it of s.items) add(it.card, it.finish, -it.qty);
    dust += s.dust;
    const have = new Set(rows().map(x => x.card));
    for (const rar of ['redka', 'navadna']) {
      for (const c of SET1) {
        if (c.rarity !== rar || have.has(c.id)) continue;
        if (dust >= craftCost(rar)) { dust -= craftCost(rar); add(c.id); have.add(c.id); }
      }
    }
    const pr = albumProgress(rows());
    const f = pr.all[0] / pr.all[1];
    if (res.d50 == null && f >= 0.5) res.d50 = day;
    if (res.d90 == null && f >= 0.9) res.d90 = day;
    if (res.d100 == null && f >= 1) { res.d100 = day; break; }
  }
  return { ...res, packs, firstUlt, firstDuh, ultras };
}

const median = a => { const s = a.filter(x => x != null).sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)] : null; };
const mean = a => a.reduce((x, y) => x + y, 0) / a.length;

/** Pričakovano število paketkov do prve različice (analitično iz verjetnosti na karto). */
export function finishOdds(cfg = packConfig()) {
  const W = 10000;
  const pr = slot => Object.fromEntries(['navadna', 'redka', 'super', 'ultra'].map(k => [k, (slot.w[k] || 0) / W]));
  let pDuh = 0, cards = 0;
  for (const s of cfg.slots) { const p = pr(s); cards += s.n; pDuh += s.n * ((p.super + p.ultra) * cfg.finish.duh.w / W); }
  const pUlt = cards * cfg.finish.ultimativna.w / W;
  return { ultPerPack: 1 / pUlt, duhPerPack: 1 / pDuh };
}

export function runEcon({ n = 300 } = {}) {
  const all = Array.from({ length: n }, (_, i) => player(i));
  const noPity = Array.from({ length: n }, (_, i) => player(i, { pityOn: false, maxDays: 200 }));
  const withCamp = Array.from({ length: n }, (_, i) => player(i, { camp: true }));
  const cDays = withCamp.map(p => p.d100 || 200);
  const days = all.map(p => p.d100 || 200);
  const packsPerDay = mean(all.map((p, i) => p.packs / days[i]));
  const ultRate = mean(all.map(p => p.ultras / p.packs)), ultRateNo = mean(noPity.map(p => p.ultras / p.packs));
  return {
    perDayIskre: PER_DAY, packsPerDay,
    d50: median(all.map(p => p.d50)), d90: median(all.map(p => p.d90)), d100: median(all.map(p => p.d100)),
    d100p90: (() => { const s = days.slice().sort((a, b) => a - b); return s[Math.floor(s.length * 0.9)]; })(),
    noPityD100: median(noPity.map(p => p.d100)),
    firstUlt: median(all.map(p => p.firstUlt)), firstDuh: median(all.map(p => p.firstDuh)),
    duhShare: all.filter(p => p.firstDuh != null).length / all.length, packsAvg: all.reduce((a, p) => a + p.packs, 0) / all.length,
    ultRate, ultRateNo, ...finishOdds(), n,
    camp: { ...campaignTotals(), d90: median(withCamp.map(p => p.d90)), d100: median(withCamp.map(p => p.d100)), packsPerDay: mean(withCamp.map((p, i) => p.packs / cDays[i])) },
  };
}

export function checkTargets(r) {
  const bad = [];
  const inR = (v, [a, b]) => v != null && v >= a && v <= b;
  if (!inR(r.packsPerDay, TARGETS.packsPerDay)) bad.push(`paketkov na dan ${r.packsPerDay.toFixed(2)} izven ${TARGETS.packsPerDay.join('–')}`);
  if (!inR(r.d90, TARGETS.days90)) bad.push(`90 % kompleta v ${r.d90} dneh, izven ${TARGETS.days90.join('–')}`);
  if (!inR(r.d100, TARGETS.days100)) bad.push(`100 % kompleta v ${r.d100} dneh, izven ${TARGETS.days100.join('–')}`);
  if (r.camp) {
    if (!inR(r.camp.packEq, TARGETS.campPacks)) bad.push(`kampanja: enkratne nagrade ${r.camp.packEq.toFixed(1)} paketka, izven ${TARGETS.campPacks.join('–')}`);
    if (!inR(r.camp.d100, TARGETS.campDays100)) bad.push(`kampanja: 100 % v ${r.camp.d100} dneh, izven ${TARGETS.campDays100.join('–')}`);
    if (!inR(r.camp.packsPerDay, TARGETS.campPacksPerDay)) bad.push(`kampanja: ${r.camp.packsPerDay.toFixed(2)} paketka/dan, izven ${TARGETS.campPacksPerDay.join('–')}`);
  }
  return bad;
}

export function formatEcon(r) {
  return [
    `iskre na dan: ${r.perDayIskre} ✦ (${ECONOMY.daily} dnevna + ${ECONOMY.trainingPerDay}×${ECONOMY.training.vesc} trening + ${ECONOMY.exchange.iskre} menjava), paketek ${PACKS.zora.price} ✦`,
    `paketkov na dan: ${r.packsPerDay.toFixed(2)}`,
    `album (mediana ${r.n} igralcev): 50 % ${r.d50}. dan, 90 % ${r.d90}. dan, 100 % ${r.d100}. dan (90. percentil ${r.d100p90}.)`,
    `ultra na paketek: ${(r.ultRate * 100).toFixed(1)} % z varovalko, ${(r.ultRateNo * 100).toFixed(1)} % brez; 100 % brez varovalke: ${r.noPityD100 ?? "—"}. dan`,
    `prva ultimativna: mediana ${r.firstUlt}. paketek (pričakovano 1 na ${r.ultPerPack.toFixed(0)}), duh: do konca albuma (povprečno ${r.packsAvg.toFixed(0)} paketkov) ga dobi ${(r.duhShare * 100).toFixed(0)} % igralcev (1 na ${r.duhPerPack.toFixed(0)} paketkov)`,
    ...(r.camp ? [`kampanja: enkratno ${r.camp.iskre} ✦ + ${r.camp.packs} paketkov + ${r.camp.prah} ◇ (≈ ${r.camp.packEq.toFixed(1)} paketka); z ${CAMP.nodesPerDay} vozlišča/dan in ${CAMP.replaysPerDay} ponovitvami: ${r.camp.packsPerDay.toFixed(2)} paketka/dan, 90 % ${r.camp.d90}. dan, 100 % ${r.camp.d100}. dan`] : []),
    `prah: razstavi ${Object.entries(DUST.value).map(([k, v]) => `${k} ${v}`).join(', ')}; izdelaj navadna ${DUST.craft.navadna}, redka ${DUST.craft.redka} (vrednost ultra duh ${dustValue('ultra', 'duh')})`,
  ].join('\n');
}

const isMain = typeof process !== 'undefined' && process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, '/').split('/').pop());
if (isMain) {
  const i = process.argv.indexOf('--n');
  const t0 = Date.now();
  const r = runEcon({ n: i > 0 ? +process.argv[i + 1] : 300 });
  console.log(formatEcon(r));
  console.log(`(${((Date.now() - t0) / 1000).toFixed(1)} s)`);
  const bad = checkTargets(r);
  for (const b of bad) console.log('✘ ' + b);
  process.exit(bad.length ? 1 : 0);
}
