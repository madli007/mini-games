/* =====================================================================
   Arkana — uglasitev gospodarstva zbiranja (prompt 73).
   node tests/arkana-econ-sim.js [--n 300] [--quiet]
   Tipičen igralec: dnevna nagrada, 5 zmag treninga (Vešč) na dan (brez kampanje); odpre vse, kar lahko,
   razstavi odvečne (nad 3) in izdela manjkajoče navadne/redke. Uporablja isto konfiguracijo in isti žreb
   kot strežnik (games/arkana/cards/packs.js = private.arkana_roll).
   Kampanja (prompt 74): drugi igralec poleg tega vsak dan premaga ~0,8 novega vozlišča kampanje (prva zmaga +
   povprečno 1,5 dodatne zvezdice, skrinje) in 5 nagrajenih ponovitev; nagrade iz campaign/data.js (= strežnik).
   Paketni turnir (prompt 75, --sealed): igralec (bot Vešč = povprečen igralec, Vajenec = šibek, Mojster = močan) s
   samodejnim deckom iz bazena 6 paketkov proti trem vedno močnejšim botom (solo) → porazdelitev zmag, pričakovane iskre
   in vrednost kart; cilj: povprečen igralec dobi v iskrah malo manj od vstopnine (+ karte), 3 zmage očitno več.
   Draft (prompt 101, --draft [--boti vesc]): ista vstopnina in nagrade kot paketni turnir, bazen pa iz mize s 4 mesti
   (igralec in 3 boti izbirajo iz podanih paketkov); vsi trije dvoboji so proti botom, ki so draftali zraven.
   Tržnica (prompt 76, --market): skupina prijateljev (8) deli tržnico; odvečne redke/super/ultra (nad 3 izvode) ponudijo
   po ~2× vrednosti prahu, manjkajoče kupijo, preden odprejo paketke; provizija 5 % izgine. Primerja z enako skupino
   brez tržnice: ritem paketkov se ne sme porušiti, odtok mora biti majhen, album ne prehiter.
   Test pade (exit 1), če je rezultat izven dogovorjenih razponov (TARGETS).
   ===================================================================== */
import { ECONOMY, DUST, PACKS, STARTERS, packConfig, rollPack, surplus, dustValue, craftCost, albumProgress } from '../games/arkana/cards/packs.js';
import { SET1 } from '../games/arkana/cards/set1.js';
import { rngFrom, rnd } from '../games/arkana/engine/rng.js';
import { NODES, isDuel } from '../games/arkana/campaign/data.js';
import { SEALED, SEALED_RULES, SOLO_BOTS, poolFromSeeds, autoDeck, botDeck, rewardFor } from '../games/arkana/sealed/logic.js';
import { newDraft, advance, draftDeck, seedsFrom, rivals, DRAFT_RULES, TOTAL } from '../games/arkana/draft/logic.js';
import { duel } from './arkana-sim.js';
import { MARKET, feeOf, priceBounds } from '../games/arkana/market/logic.js';

export const TARGETS = {
  packsPerDay: [1, 2],          // tipičen igralec
  days90: [10, 30],             // 90 % kompleta v ~2–4 tednih (7 navadnih na paketek: hitreje od predloga 4–6 tednov, glej README)
  days100: [45, 95],            // 100 % (brez različic) v ~1,5–3 mesecih
  campPacks: [20, 45],          // enkratne nagrade kampanje v paketkih (paketki + iskre/cena)
  campDays100: [30, 85],        // s kampanjo album hitreje, a ne prehitro
  campPacksPerDay: [1, 2.6],
  sealedAvgEv: [0.6, 1.0],      // povprečen igralec: iskre / vstopnina (malo pod vstopnino; karte so dodatek)
  sealedTopEv: [1.6, 3],        // 3 zmage: iskre / vstopnina (očitno nad)
  sealedWeakEv: [0, 0.75],      // šibek igralec izgubi več isker
  mkPackRatio: [0.7, 1.05],     // tržnica: paketkov na dan / brez tržnice (iskre gredo deloma za karte, a ne preveč)
  mkFeeShare: [0.002, 0.1],     // provizija / dnevni dohodek isker (odtok obstaja, a je majhen)
  mkDays100: [30, 95],          // album s tržnico ne sme biti prehiter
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
const PER_DAY = ECONOMY.daily + ECONOMY.trainingPerDay * ECONOMY.training.vesc;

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
    iskre += ECONOMY.trainingPerDay * ECONOMY.training.vesc;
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
    `iskre na dan: ${r.perDayIskre} ✦ (${ECONOMY.daily} dnevna + ${ECONOMY.trainingPerDay}×${ECONOMY.training.vesc} trening), paketek ${PACKS.zora.price} ✦`,
    `paketkov na dan: ${r.packsPerDay.toFixed(2)}`,
    `album (mediana ${r.n} igralcev): 50 % ${r.d50}. dan, 90 % ${r.d90}. dan, 100 % ${r.d100}. dan (90. percentil ${r.d100p90}.)`,
    `ultra na paketek: ${(r.ultRate * 100).toFixed(1)} % z varovalko, ${(r.ultRateNo * 100).toFixed(1)} % brez; 100 % brez varovalke: ${r.noPityD100 ?? "—"}. dan`,
    `prva ultimativna: mediana ${r.firstUlt}. paketek (pričakovano 1 na ${r.ultPerPack.toFixed(0)}), duh: do konca albuma (povprečno ${r.packsAvg.toFixed(0)} paketkov) ga dobi ${(r.duhShare * 100).toFixed(0)} % igralcev (1 na ${r.duhPerPack.toFixed(0)} paketkov)`,
    ...(r.camp ? [`kampanja: enkratno ${r.camp.iskre} ✦ + ${r.camp.packs} paketkov + ${r.camp.prah} ◇ (≈ ${r.camp.packEq.toFixed(1)} paketka); z ${CAMP.nodesPerDay} vozlišča/dan in ${CAMP.replaysPerDay} ponovitvami: ${r.camp.packsPerDay.toFixed(2)} paketka/dan, 90 % ${r.camp.d90}. dan, 100 % ${r.camp.d100}. dan`] : []),
    `prah: razstavi ${Object.entries(DUST.value).map(([k, v]) => `${k} ${v}`).join(', ')}; izdelaj navadna ${DUST.craft.navadna}, redka ${DUST.craft.redka} (vrednost ultra duh ${dustValue('ultra', 'duh')})`,
  ].join('\n');
}

/* ------------------------------------------------------------ paketni turnir (solo) */
/** En solo turnir: igralec z bazenom 6 paketkov in samodejnim deckom proti SOLO_BOTS (konec ob 2 porazih). */
export function sealedRun(i, level = 'vesc') {
  const r = rngFrom('sealed-sim:' + i);
  const pool = poolFromSeeds(Array.from({ length: SEALED.packs }, () => Math.floor(rnd(r) * 4294967296)));
  const deck = autoDeck(pool, { seed: i });
  let wins = 0, losses = 0;
  for (let k = 0; k < SEALED.maxMatches && losses < SEALED.maxLosses; k++) {
    const res = duel(deck, botDeck(`sim:${i}:${k}`), `sealed-sim:${i}:${k}`, [level, SOLO_BOTS[k]], { rules: { vit: SEALED_RULES.vit } });
    if (res.winner === 0) wins++; else losses++;
  }
  return { wins, losses, iskre: rewardFor(wins) };
}
/** Porazdelitev zmag in pričakovane iskre za tri vrste igralcev. */
export function runSealed({ n = 60 } = {}) {
  const out = {};
  for (const level of ['vajenec', 'vesc', 'mojster']) {
    const runs = Array.from({ length: n }, (_, i) => sealedRun(i, level));
    const dist = [0, 1, 2, 3].map(w => runs.filter(x => x.wins === w).length / n);
    out[level] = { dist, ev: mean(runs.map(x => x.iskre)), wins: mean(runs.map(x => x.wins)) };
  }
  const packValue = PACKS.zora.price;
  return { n, entry: SEALED.entry, rewards: SEALED.rewards, cardsValue: SEALED.packs * packValue, ...out };
}
export function checkSealed(r) {
  const bad = [];
  const inR = (v, [a, b]) => v >= a && v <= b;
  if (!inR(r.vesc.ev / r.entry, TARGETS.sealedAvgEv)) bad.push(`sealed: povprečen igralec ${r.vesc.ev.toFixed(0)} ✦ (${(r.vesc.ev / r.entry).toFixed(2)}× vstopnine) izven ${TARGETS.sealedAvgEv.join('–')}`);
  if (!inR(rewardFor(3) / r.entry, TARGETS.sealedTopEv)) bad.push(`sealed: 3 zmage ${rewardFor(3)} ✦ izven ${TARGETS.sealedTopEv.join('–')}× vstopnine`);
  if (!inR(r.vajenec.ev / r.entry, TARGETS.sealedWeakEv)) bad.push(`sealed: šibek igralec ${r.vajenec.ev.toFixed(0)} ✦ izven ${TARGETS.sealedWeakEv.join('–')}× vstopnine`);
  if (!(r.vajenec.ev <= r.vesc.ev && r.vesc.ev <= r.mojster.ev)) bad.push('sealed: boljši igralec mora v povprečju dobiti več');
  return bad;
}
export function formatSealed(r) {
  const row = (name, x) => `  ${name}: zmage 0/1/2/3 = ${x.dist.map(p => Math.round(p * 100) + ' %').join(' / ')} · povprečno ${x.wins.toFixed(2)} zmag · ${x.ev.toFixed(0)} ✦ (${(x.ev / r.entry).toFixed(2)}× vstopnine)`;
  return [`paketni turnir (solo, ${r.n} turnirjev na igralca): vstopnina ${r.entry} ✦, nagrade ${r.rewards.join('/')} ✦, karte ${SEALED.packs} paketkov (≈ ${r.cardsValue} ✦ v trgovini)`,
    row('šibek (Vajenec)', r.vajenec), row('povprečen (Vešč)', r.vesc), row('močan (Mojster)', r.mojster)].join('\n');
}


/* ------------------------------------------------------------ tržnica (prompt 76) */
/** Prodajna cena simuliranega igralca: ~2× vrednost prahu, v mejah tržnice. */
export const simPrice = (rar, fin = 'osnovna') => { const [a, b] = priceBounds(rar, fin); return Math.min(b, Math.max(a, 2 * dustValue(rar, fin))); };

/** Ena skupina size igralcev, days dni; market = ali uporabljajo tržnico. */
export function marketGroup(g, { size = 8, days = 120, market = true } = {}) {
  const cfg = packConfig();
  const ps = Array.from({ length: size }, (_, i) => {
    const r = rngFrom('mk:' + g + ':' + i);
    const coll = new Map();
    const starters = Object.keys(STARTERS);
    for (const [id, n] of Object.entries(STARTERS[starters[Math.floor(rnd(r) * starters.length)]])) coll.set(id + '|osnovna', n);
    return { r, coll, iskre: ECONOMY.start, unopened: ECONOMY.starterPacks, dust: 0, pity: 0, packs: 0, d100: null, bought: 0, sold: 0 };
  });
  const add = (p, id, f, n) => p.coll.set(id + '|' + f, (p.coll.get(id + '|' + f) || 0) + n);
  const rows = p => [...p.coll].map(([k, qty]) => { const [card, finish] = k.split('|'); return { card, finish, qty }; }).filter(x => x.qty > 0);
  const has = (p, id) => rows(p).some(x => x.card === id);
  let listings = [];             // { seller, card, price, day }
  let fees = 0, moved = 0, income = 0;
  for (let day = 1; day <= days; day++) {
    for (const p of ps) {
      if (p.d100) continue;
      const inc = (day > 1 ? ECONOMY.daily : 0) + ECONOMY.trainingPerDay * ECONOMY.training.vesc;
      p.iskre += inc; income += inc;
      // nakup manjkajočih (najcenejše najprej), dokler ostane vsaj za paketek ali do polovice isker
      if (market) {
        listings.sort((a, b) => a.price - b.price);
        for (const l of listings.slice()) {
          if (l.seller === p || has(p, l.card) || l.price > p.iskre) continue;
          p.iskre -= l.price;
          const fee = feeOf(l.price);
          l.seller.iskre += l.price - fee; fees += fee; moved += l.price;
          add(p, l.card, 'osnovna', 1);
          p.bought++; l.seller.sold++;
          listings.splice(listings.indexOf(l), 1);
        }
      }
      while (p.unopened > 0 || p.iskre >= cfg.price) {
        if (p.unopened > 0) p.unopened--; else p.iskre -= cfg.price;
        const pk = rollPack(cfg, Math.floor(rnd(p.r) * 4294967296), p.pity);
        p.pity = pk.pity; p.packs++;
        for (const c of pk.cards) add(p, c.id, c.f, 1);
      }
      // odvečne: redke+ na tržnico (osnovna), ostalo v prah
      const s = surplus(rows(p), id => RAR[id]);
      for (const it of s.items) {
        add(p, it.card, it.finish, -it.qty);
        const rar = RAR[it.card];
        if (market && it.finish === 'osnovna' && rar !== 'navadna' && listings.filter(l => l.seller === p).length < MARKET.listingsMax) {
          const k = Math.min(it.qty, 1);
          listings.push({ seller: p, card: it.card, price: simPrice(rar), day });
          p.dust += dustValue(rar, it.finish) * (it.qty - k);
        } else p.dust += dustValue(rar, it.finish) * it.qty;
      }
      const hv = new Set(rows(p).map(x => x.card));
      for (const rar of ['redka', 'navadna']) for (const c of SET1) {
        if (c.rarity !== rar || hv.has(c.id)) continue;
        if (p.dust >= craftCost(rar)) { p.dust -= craftCost(rar); add(p, c.id, 'osnovna', 1); hv.add(c.id); }
      }
      if (albumProgress(rows(p)).all[0] >= SET1.length) p.d100 = day;
    }
    // potečeni oglasi: karta se vrne in razstavi
    for (const l of listings.filter(l => day - l.day >= MARKET.listingDays)) l.seller.dust += dustValue(RAR[l.card]);
    listings = listings.filter(l => day - l.day < MARKET.listingDays);
  }
  return { ps, fees, moved, income, days };
}

export function runMarket({ groups = 6, size = 8, days = 120 } = {}) {
  const res = { mk: [], no: [] };
  for (let g = 0; g < groups; g++) { res.mk.push(marketGroup(g, { size, days, market: true })); res.no.push(marketGroup(g, { size, days, market: false })); }
  const ppd = runs => mean(runs.flatMap(r => r.ps.map(p => p.packs / (p.d100 || r.days))));
  const d100 = runs => median(runs.flatMap(r => r.ps.map(p => p.d100 || r.days)));
  const sum = (runs, k) => runs.reduce((a, r) => a + r[k], 0);
  return {
    packsMk: ppd(res.mk), packsNo: ppd(res.no), ratio: ppd(res.mk) / ppd(res.no),
    d100Mk: d100(res.mk), d100No: d100(res.no),
    feeShare: sum(res.mk, 'fees') / sum(res.mk, 'income'), movedShare: sum(res.mk, 'moved') / sum(res.mk, 'income'),
    sales: mean(res.mk.flatMap(r => r.ps.map(p => p.sold))), n: groups * size,
  };
}
export function checkMarket(r) {
  const bad = [];
  const inR = (v, [a, b]) => v != null && v >= a && v <= b;
  if (!inR(r.ratio, TARGETS.mkPackRatio)) bad.push(`tržnica: paketki ${r.ratio.toFixed(2)}× brez tržnice, izven ${TARGETS.mkPackRatio.join('–')}`);
  if (!inR(r.feeShare, TARGETS.mkFeeShare)) bad.push(`tržnica: provizija ${(r.feeShare * 100).toFixed(2)} % dohodka, izven ${TARGETS.mkFeeShare.map(x => x * 100 + ' %').join('–')}`);
  if (!inR(r.d100Mk, TARGETS.mkDays100)) bad.push(`tržnica: 100 % albuma v ${r.d100Mk} dneh, izven ${TARGETS.mkDays100.join('–')}`);
  return bad;
}
export function formatMarket(r) {
  return [
    `tržnica (${r.n} igralcev v skupinah po 8, provizija ${MARKET.fee} %): paketkov na dan ${r.packsMk.toFixed(2)} (brez tržnice ${r.packsNo.toFixed(2)}, ${(r.ratio * 100).toFixed(0)} %)`,
    `album 100 %: ${r.d100Mk}. dan (brez tržnice ${r.d100No}.), prodaj na igralca ${r.sales.toFixed(1)}`,
    `promet ${(r.movedShare * 100).toFixed(1)} % dohodka isker, provizija (odtok) ${(r.feeShare * 100).toFixed(2)} % dohodka`,
  ].join('\n');
}

/* ------------------------------------------------------------ draft v sobi */
/** En draft: igralec (level) in 3 boti za mizo, nato 3 dvoboji proti njim (vsak z vsakim, brez izpada). */
export function draftRun(i, level = 'vesc', bots = 'vesc') {
  const seats = [level, bots, bots, bots].map((l, k) => ({ id: 's' + k, bot: l }));
  const st = newDraft({ seats, seeds: seedsFrom('sim:' + i, 4), timed: false });
  advance(st, 0);
  const decks = st.picks.map((p, k) => draftDeck(p, `${i}:${k}`));
  let wins = 0;
  rivals(4).forEach((o, k) => { if (duel(decks[0], decks[o], `draft-sim:${i}:${k}`, [level, bots], { rules: DRAFT_RULES }).winner === 0) wins++; });
  return { wins, iskre: rewardFor(wins), picks: st.picks[0] };
}
export function runDraft({ n = 60, bots = 'vesc' } = {}) {
  const out = {};
  for (const level of ['vajenec', 'vesc', 'mojster']) {
    const runs = Array.from({ length: n }, (_, i) => draftRun(i, level, bots));
    const dist = [0, 1, 2, 3].map(w => runs.filter(x => x.wins === w).length / n);
    out[level] = { dist, ev: mean(runs.map(x => x.iskre)), wins: mean(runs.map(x => x.wins)), dust: mean(runs.map(x => x.picks.reduce((a, c) => a + dustValue(SET1.find(d => d.id === c.id).rarity, c.v), 0))) };
  }
  return { n, bots, entry: SEALED.entry, rewards: SEALED.rewards, ...out };
}
export const checkDraft = r => checkSealed(r).map(b => b.replace('sealed:', 'draft:'));
export function formatDraft(r) {
  const [, ...rows] = formatSealed({ ...r, cardsValue: 0 }).split('\n');
  return [`draft (4 za mizo, boti ${r.bots}, ${r.n} draftov na igralca): vstopnina ${r.entry} ✦, nagrade ${r.rewards.join('/')} ✦, ${TOTAL} kart (prah ${r.vesc.dust.toFixed(0)} ◇)`, ...rows].join('\n');
}

const isMain = typeof process !== 'undefined' && process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, '/').split('/').pop());
if (isMain) {
  const i = process.argv.indexOf('--n');
  const t0 = Date.now();
  if (process.argv.includes('--market')) {
    const r = runMarket({ groups: i > 0 ? +process.argv[i + 1] : 6 });
    console.log(formatMarket(r));
    console.log(`(${((Date.now() - t0) / 1000).toFixed(1)} s)`);
    const bad = checkMarket(r);
    for (const b of bad) console.log('✘ ' + b);
    process.exit(bad.length ? 1 : 0);
  }
  if (process.argv.includes('--sealed')) {
    const r = runSealed({ n: i > 0 ? +process.argv[i + 1] : 60 });
    console.log(formatSealed(r));
    console.log(`(${((Date.now() - t0) / 1000).toFixed(1)} s)`);
    const bad = checkSealed(r);
    for (const b of bad) console.log('✘ ' + b);
    process.exit(bad.length ? 1 : 0);
  }
  if (process.argv.includes('--draft')) {
    const b = process.argv.indexOf('--boti');
    const r = runDraft({ n: i > 0 ? +process.argv[i + 1] : 400, bots: b > 0 ? process.argv[b + 1] : 'vesc' });
    console.log(formatDraft(r));
    console.log(`(${((Date.now() - t0) / 1000).toFixed(1)} s)`);
    const bad = checkDraft(r);
    for (const x of bad) console.log('✘ ' + x);
    process.exit(bad.length ? 1 : 0);
  }
  const r = runEcon({ n: i > 0 ? +process.argv[i + 1] : 300 });
  console.log(formatEcon(r));
  console.log(`(${((Date.now() - t0) / 1000).toFixed(1)} s)`);
  const bad = checkTargets(r);
  for (const b of bad) console.log('✘ ' + b);
  process.exit(bad.length ? 1 : 0);
}
