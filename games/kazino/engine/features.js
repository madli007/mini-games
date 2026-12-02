/* =====================================================================
   KAZINO — funkcije avtomatov kot vtičniki.
   Kavlji (vsi neobvezni, kličejo se v vrstnem redu cfg.features):
     before(ctx, feat)     pred žrebom: ctx.mode ('base'|'free'), ctx.mult
     afterGrid(ctx, feat)  spremeni ctx.grid
     evaluate(ctx, feat)   prišteje ctx.units (pred množiteljem), doda ctx.events
     afterSpin(ctx, feat)  novo ctx.state, sprožitve (ctx.units je končen znesek)
   Vsak vtičnik svoje stanje hrani v ctx.state[<tip>] in ga vedno ZAMENJA
   (ne spreminja na mestu). Naključje samo prek ctx.rng (isti vrstni red v SQL).
   Dvojnik v SQL: private.kazino_f_<tip z malimi črkami>.
   ===================================================================== */

/** Vrednost tabele po številu simbolov; nad koncem velja zadnja. */
const at = (arr, n) => arr?.[Math.min(n, arr.length - 1)] || 0;

/** Vse celice s simbolom, kot indeksi kolut × vrstice + vrstica. */
function cellsOf(ctx, sym) {
  const out = [];
  ctx.grid.forEach((col, c) => col.forEach((s, r) => { if (s === sym) out.push(c * ctx.cfg.rows + r); }));
  return out;
}

/** Wildi iz brezplačnih vrtljajev ostanejo na mestu do konca funkcije. */
const stickyWilds = {
  afterGrid(ctx) {
    if (ctx.mode !== 'free') return;
    const R = ctx.cfg.rows;
    for (const i of ctx.state.stickyWilds || []) ctx.grid[Math.floor(i / R)][i % R] = ctx.cfg.wild;
  },
  afterSpin(ctx) {
    delete ctx.state.stickyWilds;
    if (ctx.mode !== 'free' || !ctx.state.freeSpins) return;
    const cells = cellsOf(ctx, ctx.cfg.wild);
    if (cells.length) ctx.state.stickyWilds = cells;
  },
};

/** Wild na izbranih kolutih (feat.reels) prekrije cel kolut. */
const expandingWild = {
  afterGrid(ctx, feat) {
    for (const c of feat.reels) {
      const from = [];
      ctx.grid[c].forEach((s, r) => { if (s === ctx.cfg.wild) from.push(r); });
      if (!from.length || from.length === ctx.cfg.rows) continue;
      ctx.grid[c] = ctx.grid[c].map(() => ctx.cfg.wild);
      ctx.events.push({ type: 'expand', reel: c, from });
    }
  },
};

/** Brezplačni vrtljaji: scatterji plačajo in sprožijo; množitelj raste z dobitki. */
const freeSpins = {
  before(ctx) {
    const fs = ctx.state.freeSpins;
    if (fs) { ctx.mode = 'free'; ctx.mult = fs.mult; }
  },
  evaluate(ctx, feat) {
    const cells = cellsOf(ctx, ctx.cfg.scatter);
    ctx.scatters = cells.length;
    if (cells.length < feat.min) return;
    const units = at(feat.pays, cells.length);
    ctx.units += units;
    ctx.events.push({ type: 'scatter', n: cells.length, cells, units });
  },
  afterSpin(ctx, feat) {
    const hit = ctx.scatters >= feat.min;
    if (ctx.mode !== 'free') {
      if (hit) {
        const spins = at(feat.awards, ctx.scatters);
        ctx.state.freeSpins = { left: spins, total: spins, mult: 1, won: 0, spins: 0 };
        ctx.events.push({ type: 'freeStart', spins, n: ctx.scatters });
      }
      return;
    }
    const fs = { ...ctx.state.freeSpins };
    fs.left--;
    fs.spins++;
    const room = feat.maxWin - fs.won;                  // zgornja meja ene funkcije (v enotah)
    const capped = ctx.units >= room;
    if (capped) ctx.units = room;
    fs.won += ctx.units;
    if (ctx.units > 0) fs.mult = Math.min(feat.maxMult, fs.mult + feat.step);
    if (capped) fs.left = 0;
    else if (hit) {
      fs.left += feat.retrigger;
      fs.total += feat.retrigger;
      ctx.events.push({ type: 'retrigger', spins: feat.retrigger });
    }
    if (fs.left <= 0) {
      delete ctx.state.freeSpins;
      ctx.events.push({ type: 'freeEnd', won: fs.won, spins: fs.spins, capped });
    } else ctx.state.freeSpins = fs;
  },
};

/** Bonus z izbiro: skrinja na vsakem od kolutov feat.reels (samo osnovna igra) → čakajoč bonus. */
const pickBonus = {
  afterSpin(ctx, feat) {
    if (ctx.mode !== 'base') return;
    const cells = cellsOf(ctx, ctx.cfg.bonus);
    if (!feat.reels.every(c => ctx.grid[c].includes(ctx.cfg.bonus))) return;
    // vsi kamni so premešani že zdaj: k-ta izbira razkrije k-to nagrado (izbira kamna je kozmetična)
    const order = feat.stones.slice();
    for (let i = order.length - 1; i > 0; i--) {
      const j = ctx.rng.int(i + 1);
      [order[i], order[j]] = [order[j], order[i]];
    }
    ctx.state.pickBonus = { order, picks: [], left: feat.picks, won: 0 };
    ctx.events.push({ type: 'bonusStart', cells, picks: feat.picks });
  },
};

/** Skupni jackpot: verjetnost je sorazmerna z vložkom (ctx.state.bet); znesek izplača strežnik iz bazena. */
const jackpot = {
  afterSpin(ctx, feat) {
    if (ctx.mode !== 'base') return;
    if (ctx.rng() < (ctx.state.bet || 0) * feat.perChip) ctx.events.push({ type: 'jackpot' });
  },
};

/**
 * Razkrij en kamen (dvojnik v SQL: private.kazino_bonus_reveal). Nagrada 0 = kamen »+ dodatna izbira«
 * (ne porabi izbire in doda še eno). Vrne novo stanje; ob neveljavni izbiri null.
 */
export function revealStone(pb, pick) {
  if (!Number.isInteger(pick) || pick < 0 || pick >= pb.order.length || pb.picks.includes(pick) || pb.left <= 0) return null;
  const value = pb.order[pb.picks.length];
  return { ...pb, picks: [...pb.picks, pick], left: pb.left + (value ? -1 : 1), won: pb.won + value };
}

export const FEATURES = { freeSpins, stickyWilds, expandingWild, pickBonus, jackpot };
