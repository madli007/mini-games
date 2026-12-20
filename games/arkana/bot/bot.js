/* =====================================================================
   Arkana — bot. Vidi le viewFor (ne goljufa z nasprotnikovo roko ali deckom).
   Ocena stanja + iskanje 1–2 dejanj naprej po legalActions.
     Vajenec: plitko, ~25 % naključnih odločitev
     Vešč:    1 dejanje naprej, pazi na zanke
     Mojster: 2 dejanji naprej, mulligan, varčuje z daritvami
   Osebnosti (kampanja, PERSONAS): uteži v oceni stanja + pravila odločanja, ista koda za vse.
   ===================================================================== */
import { legalActions, applyAction, defOf, stats, oppOf, opponents, teamOf, wonBy, firstAttackTurn, locate } from '../engine/game.js';
import { rnd, rint } from '../engine/rng.js';

export const LEVELS = {
  vajenec: { name: 'Vajenec', depth: 1, random: 0.25, risk: 0, tribute: 0, mull: false },
  vesc: { name: 'Vešč', depth: 1, random: 0, risk: 1, tribute: 0, mull: false },
  mojster: { name: 'Mojster', depth: 2, random: 0, risk: 1, tribute: 200, mull: true, reply: true },
};

const has = (d, k) => d.keywords && d.keywords.includes(k);

/** Privzete uteži ocene (osebnost jih pomnoži). */
const W0 = { myVit: 1, oppVit: 1, expose: 1, threat: 1, hand: 1, set: 1, open: 1, level: 1, def: 1, field: 1 };

/**
 * Osebnosti bota: w = uteži v evaluate, prio = prednost vrst dejanj, cfg = popravki težavnosti
 * (random = delež naključnih odločitev, noise = šum ocene, tribute = cena daritve, risk = previdnost pred zankami),
 * keepBig = mulligan obdrži velika bitja (kombo).
 */
export const PERSONAS = {
  uravnotezen: { name: 'Uravnotežen', desc: 'Igra preudarno, brez posebnosti.', w: {}, prio: {} },
  agresiven: { name: 'Agresiven', desc: 'Napada vedno, ko lahko, in hiti proti tvoji vitalnosti.', w: { oppVit: 1.35, expose: 0.35, threat: 0.6, set: 0.7, def: 0.7 }, prio: { attack: 260, battle: 220, summon: 30 }, cfg: { risk: 0.3 } },
  previden: { name: 'Previden', desc: 'Gradi obrambo, nastavlja zanke in ne tvega.', w: { myVit: 1.3, expose: 1.6, def: 1.35, set: 1.3 }, prio: { setCard: 40 }, cfg: { risk: 1.8 } },
  zankar: { name: 'Zankar', desc: 'Polno zank in obrnjenih bitij — nikoli ne veš, kaj blefira.', w: { set: 2.1, open: 0.8 }, prio: { setCard: 160, summonSet: 140 }, cfg: { risk: 1.2 } },
  kombo: { name: 'Kombo', desc: 'Varčuje bitja za daritve in čaka na priklic velikega bitja.', w: { level: 2.4, hand: 1.25, field: 1.1 }, prio: { summonBig: 300 }, cfg: { tribute: 0 }, keepBig: true },
  kaoticen: { name: 'Kaotičen', desc: 'Nepredvidljiv: včasih genialen, včasih čisto zgrešen.', w: { oppVit: 1.1 }, prio: {}, cfg: { random: 0.16, noise: 420 } },
};

function slotValue(s, x, owner, w = W0) {
  const d = defOf(s, x.uid, 'creature');
  const st = stats(s, x.uid);
  // začasne spremembe (do konca poteze) štejejo le, če bitje ta potezo še lahko napade
  let ta = 0, td = 0;
  for (const m of x.mods) if (m.until) { ta += m.atk | 0; td += m.def | 0; }
  const canHit = owner === s.active && s.turn >= firstAttackTurn(s) && !x.att && !x.down && x.pos === 'atk' && !x.stun && (s.phase === 'glavna' || s.phase === 'boj');
  const atk = Math.max(0, st.atk - (canHit ? 0.2 * ta : ta)), def = Math.max(0, st.def - (owner !== s.active ? 0 : td));
  let v = x.pos === 'atk' ? atk * 0.8 + def * 0.3 * w.def : atk * 0.55 + def * 0.6 * w.def;
  v += (d.level | 0) * 60 * w.level;
  if (x.down) v += 120;
  if (has(d, 'straza')) v += 120;
  if (has(d, 'prebojnost')) v += 100;
  if (d.effects.some(f => f.trigger === 'aura')) v += 250;
  if (d.effects.some(f => f.trigger === 'onTurnStart')) v += 200;
  if (!x.awake && d.effects.some(f => f.trigger === 'onWake')) v += 160;   // Prebujenje še pride
  if (x.stun) v -= 150;
  return v;
}

/**
 * Ocena stanja z vidika igralca p (več je bolje).
 * @param {Object} s stanje (pogled)
 * @param {number} p
 */
export function evaluate(s, p, w = W0) {
  if (s.winner != null) return wonBy(s, p) ? 1e7 - s.turn : -1e7 + s.turn;
  if (s.rules.teams) return evaluateTeam(s, p, w);
  const q = oppOf(s, p);
  const me = s.players[p], op = s.players[q];
  let v = 0;
  // vitalnost: nižja je dražja (nelinearno)
  const vitV = x => (x <= 0 ? -5000 : x * 1.0 - Math.max(0, 1500 - x) * 0.8);
  v += vitV(me.vit) * w.myVit - vitV(op.vit) * w.oppVit;
  const myF = me.field.filter(Boolean), opF = op.field.filter(Boolean);
  for (const x of myF) v += slotValue(s, x, p, w) * w.field;
  for (const x of opF) v -= slotValue(s, x, q, w);
  // izpostavljenost: moja bitja v napadu, ki jih nasprotnik lahko premaga (in obratno)
  const maxAtk = F => Math.max(0, ...F.filter(x => !x.down && x.pos === 'atk').map(x => stats(s, x.uid).atk));
  const oppMax = maxAtk(opF), myMax = maxAtk(myF);
  for (const x of myF) if (!x.down && x.pos === 'atk') { const a = stats(s, x.uid).atk; if (oppMax > a) v -= ((oppMax - a) * 0.35 + 150) * w.expose; }
  for (const x of opF) if (!x.down && x.pos === 'atk') { const a = stats(s, x.uid).atk; if (myMax > a) v += (myMax - a) * 0.2; }
  // grožnja: nasprotnikov napad na prazno polje
  if (!myF.length && oppMax) v -= Math.min(oppMax, me.vit) * 0.5 * w.threat;
  if (!opF.length && myMax) v += Math.min(myMax, op.vit) * 0.3;
  // karte
  v += Math.min(me.hand.length, 8) * 260 * w.hand - Math.min(op.hand.length, 8) * 260;
  for (const x of me.spells) if (x) v += x.down ? 220 * w.set : 380 * w.open;
  for (const x of op.spells) if (x) v -= x.down ? 220 : 380;
  if (me.deck.length < 4) v -= (4 - me.deck.length) * 300;
  if (op.deck.length < 4) v += (4 - op.deck.length) * 300;
  return v;
}

/**
 * Ocena za 2v2: skupna vitalnost, moja polja, soigralčevo polje (nekoliko manj) in obe nasprotnikovi.
 * Grožnje šteje po nasprotnikih: odprto polje enega člana ekipe je luknja za oba.
 */
function evaluateTeam(s, p, w) {
  const opps = opponents(s, p), team = s.players.map((_, q) => q).filter(q => teamOf(s, q) === teamOf(s, p));
  const vitV = x => (x <= 0 ? -5000 : x - Math.max(0, 2000 - x) * 0.8);
  let v = vitV(s.players[p].vit) * w.myVit - vitV(s.players[opps[0]].vit) * w.oppVit;
  const atkOf = x => stats(s, x.uid).atk;
  const maxAtk = L => Math.max(0, ...L.flatMap(q => s.players[q].field.filter(x => x && !x.down && x.pos === 'atk').map(atkOf)));
  const oppMax = maxAtk(opps), myMax = maxAtk(team);
  for (const q of team) {
    const k = q === p ? 1 : 0.8, F = s.players[q].field.filter(Boolean);
    for (const x of F) {
      v += slotValue(s, x, q, w) * w.field * k;
      if (!x.down && x.pos === 'atk') { const a = atkOf(x); if (oppMax > a) v -= ((oppMax - a) * 0.35 + 150) * w.expose * k; }
    }
    if (!F.length && oppMax) v -= Math.min(oppMax, s.players[p].vit) * 0.4 * w.threat;
    for (const x of s.players[q].spells) if (x) v += (x.down ? 220 * w.set : 380 * w.open) * k;
  }
  for (const q of opps) {
    const F = s.players[q].field.filter(Boolean);
    for (const x of F) {
      v -= slotValue(s, x, q, w);
      if (!x.down && x.pos === 'atk') { const a = atkOf(x); if (myMax > a) v += (myMax - a) * 0.15; }
    }
    if (!F.length && myMax) v += Math.min(myMax, s.players[q].vit) * 0.2;
    for (const x of s.players[q].spells) if (x) v -= x.down ? 220 : 380;
    v -= Math.min(s.players[q].hand.length, 8) * 130;
  }
  v += Math.min(s.players[p].hand.length, 8) * 260 * w.hand;
  if (s.players[p].deck.length < 4) v -= (4 - s.players[p].deck.length) * 300;
  return v;
}

/** Rahla prednost pri enaki oceni (napad pred menjavo položaja ipd.). */
const PRIO = { attack: 3, battle: 2, summon: 1, cast: 1, position: -25, flip: -5, setCard: -3, end: -1 };

function riskOf(s, a, p, cfg) {
  if (!cfg.risk) return 0;
  const set = (s.rules.teams ? opponents(s, p) : [oppOf(s, p)]).reduce((n, q) => n + s.players[q].spells.filter(x => x && x.down).length, 0);
  if (!set) return 0;
  if (a.type === 'attack') {
    const L = locate(s, a.uid);
    const x = L && s.players[L.p].field[L.i];
    return x ? Math.min(1, 0.2 * set) * slotValue(s, x, p) * 0.35 * cfg.risk : 0;
  }
  if (a.type === 'summon' && (defOf(s, a.uid).level | 0) >= 5 && a.pos === 'atk') return Math.min(1, 0.15 * set) * 600;
  return 0;
}

function sim(s, a) {
  try { return applyAction(s, a, { trusted: true }).state; } catch { return null; }
}

/** Ali je po dejanju še vedno na vrsti isti igralec (za iskanje 2 dejanj). */
const stillMine = (s, p) => s.winner == null && !s.window && !s.pending && s.active === p && (s.phase === 'glavna' || s.phase === 'boj');

/** Nasprotnikov odgovor z znanimi kartami na polju (roka je skrita): požrešno do konca njegove poteze. */
function replyOf(s, p, w = W0) {
  let cur = s;
  const q = cur.active;
  for (let k = 0; k < 8 && cur.winner == null && cur.active === q && !cur.window && !cur.pending; k++) {
    let bb = null, bv = -Infinity, bs = null;
    for (const b of legalActions(cur, q)) {
      if (b.type === 'end' && k === 0) continue;
      const s2 = sim(cur, b);
      if (!s2) continue;
      const x = (b.type === 'end' ? evaluate(cur, q) : evaluate(s2, q)) + (PRIO[b.type] || 0);
      if (x > bv) { bv = x; bb = b; bs = s2; }
    }
    if (!bb || bb.type === 'end') break;
    cur = bs;
  }
  return cur;
}

/** Prednost dejanja po osebnosti (attack, battle, setCard, summonSet = obrnjen priklic, summonBig = raven 5+). */
function prioOf(s, a, P) {
  let v = PRIO[a.type] || 0;
  if (!P) return v;
  v += P[a.type] || 0;
  if (a.type === 'summon' && a.pos === 'set') v += P.summonSet || 0;
  if (a.type === 'summon' && a.tributes) v += P.summonBig || 0;
  return v;
}

function scoreAction(s, a, p, cfg, depth) {
  const w = cfg.w || W0, P = cfg.prio;
  const s1 = sim(s, a);
  if (!s1) return -Infinity;
  let v = evaluate(s1, p, w) - riskOf(s, a, p, cfg);
  if (a.tributes && cfg.tribute) v -= a.tributes.length * cfg.tribute;
  if (depth > 1 && a.type !== 'end' && stillMine(s1, p)) {
    // načrt poteze: po dejanju a nadaljuj s požrešno politiko (1 dejanje naprej) do konca poteze
    let cur = s1, risk = riskOf(s, a, p, cfg) + (a.tributes && cfg.tribute ? a.tributes.length * cfg.tribute : 0);
    for (let k = 0; k < 10 && stillMine(cur, p); k++) {
      let bb = null, bv = -Infinity, bs = null, br = 0;
      for (const b of legalActions(cur, p)) {
        const s2 = sim(cur, b);
        if (!s2) continue;
        const r = riskOf(cur, b, p, cfg) + (b.tributes && cfg.tribute ? b.tributes.length * cfg.tribute : 0);
        const x = evaluate(s2, p, w) - r + prioOf(cur, b, P);
        if (x > bv) { bv = x; bb = b; bs = s2; br = r; }
      }
      if (!bb) break;
      cur = bs; risk += br;
      if (bb.type === 'end') break;
    }
    if (cfg.reply && cur.winner == null && cur.active !== p) cur = replyOf(cur, p);
    v = evaluate(cur, p, w) - risk;
  } else if (depth > 1 && a.type === 'end' && cfg.reply && s1.winner == null) {
    v = evaluate(replyOf(s1, p), p, w);
  }
  return v;
}

function mulligan(s, p, cfg) {
  const hand = s.players[p].hand;
  if (!cfg.mull) return { type: 'mulligan', p, idx: [] };
  const lows = hand.filter(u => { const d = defOf(s, u); return d.type === 'bitje' && d.level <= 4; });
  if (lows.length >= 2) return { type: 'mulligan', p, idx: [] };
  const idx = [];
  let big = 0;
  hand.forEach((u, i) => {
    const d = defOf(s, u);
    // kombo obdrži eno veliko bitje (čaka nanj), ostali zamenjajo vsa
    if (d.type === 'bitje' && d.level >= 5 && !(cfg.keepBig && big++ === 0)) idx.push(i);
  });
  if (!lows.length) hand.forEach((u, i) => { const d = defOf(s, u); if (d.type !== 'bitje' && idx.length < 3) idx.push(i); });
  return { type: 'mulligan', p, idx };
}

function cardKeep(s, u) {
  const d = defOf(s, u);
  if (d.type === 'bitje') return (d.atk | 0) * (d.level <= 4 ? 1 : 0.75) + 200;
  return d.type === 'urok' ? 900 : 800;
}

/** Nastavitve bota: težavnost + osebnost + popravki vozlišča ({ random: 0.1 } = več napak, { reply: false } = brez odgovora). */
export function botConfig(level = 'vesc', opts = {}) {
  const base = LEVELS[level] || LEVELS.vesc;
  const P = PERSONAS[opts.persona] || null;
  const cfg = { ...base, ...(P?.cfg || {}), ...(P?.keepBig ? { keepBig: true } : {}) };
  if (P?.cfg?.random != null) cfg.random = Math.max(base.random, P.cfg.random);
  if (opts.random != null) cfg.random = opts.random;
  if (opts.reply != null) cfg.reply = !!opts.reply;   // Mojster brez predvidevanja odgovora = vmesna stopnja
  if (P) { cfg.w = { ...W0, ...P.w }; cfg.prio = P.prio; }
  return cfg;
}

/**
 * Izberi dejanje.
 * @param {Object} view viewFor(state, p)
 * @param {number} p
 * @param {'vajenec'|'vesc'|'mojster'} level
 * @param {{s:number}} rng stanje PRNG bota (se spremeni)
 * @param {{persona?:string, random?:number, reply?:boolean}} [opts] osebnost in popravki (kampanja); deterministično iz rng
 */
export function chooseAction(view, p, level = 'vesc', rng = { s: 1 }, opts = {}) {
  const cfg = opts.persona || opts.random != null || opts.reply != null ? botConfig(level, opts) : LEVELS[level] || LEVELS.vesc;
  const list = legalActions(view, p);
  if (!list.length) return null;
  if (list[0].type === 'mulligan') return mulligan(view, p, cfg);
  if (list[0].type === 'discard') {
    return list.slice().sort((a, b) => cardKeep(view, a.uid) - cardKeep(view, b.uid))[0];
  }
  if (list.length === 1) return list[0];
  if (cfg.random && rnd(rng) < cfg.random) {
    const pool = list.filter(a => a.type !== 'end' && a.type !== 'pass');
    if (pool.length && rnd(rng) < 0.7) return pool[rint(rng, pool.length)];
  }
  let best = null, bestV = -Infinity;
  for (const a of list) {
    let v = scoreAction(view, a, p, cfg, cfg.depth) + prioOf(view, a, cfg.prio);
    if (cfg.noise) v += (rnd(rng) - 0.5) * cfg.noise;
    if (v > bestV + 1e-6) { bestV = v; best = a; }
  }
  return best || list[list.length - 1];
}
