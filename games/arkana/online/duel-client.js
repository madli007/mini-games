/* =====================================================================
   ARKANA — dvoboj 1v1 in 2v2 prek stanja sobe (room.setState z expectedVersion), brez DOM-a.

   2v2: M.teams = [0, 1, 0, 1] (sedeži A1, B1, A2, B2), M.bots[p] = { level, preset, deck, name } ali null. Skupno seme je iz
   prispevkov vseh štirih. Botov deck in seme sta javna (setup[p].open), zato bota vodi kdorkoli — »voznik« je prvi prisotni
   človek (hook isDriver), ob prenosu hosta prevzame naslednji. Bot se odloča samo iz viewFor svojega sedeža.
   Rezultati (score, done.w) so po ekipah; v 1v1 je ekipa = sedež.
   Gledalec (TV, publika: me = -1) ne piše nikoli in ne pozna nobenega zasebnega podatka: motor H.watchGame, poteze s traku.

   Stanje dvoboja M (v room_state ali v podobjektu, npr. sealed turnir):
   { v, id, seats: [uidA, uidB], names, cfg: { mode, time, vit, bo, deckRules }, g, games: [G], done }
   G = { first, at, setup: [S, S], log: [{ a, t, claim? }], pend, end, reveal: [R, R], verdict: [V, V] }
     S = { c, rc, n, r? } · pend = { a, t, need, at } · end = { w, reason } · R = { seed, deck } · V = 'ok' | 'bad:…'

   Potek ene igre: zaveza (c, rc) → razkritje r (ko imata oba zavezo) → skupno seme → motor v skritem načinu →
   poteze (vsaka z razkritji na traku; če igralec ne pozna odgovora, potezo dokonča nasprotnik: pend) →
   konec → razkritje semena in decka → preverjanje (engine/hidden.js verifyDuel) → naslednja igra (najboljši iz 3).
   Zasebni podatki (seed_i, r_i, deck) so le v lokalni shrambi (osvežitev strani jih ohrani).
   Transport: { get() → {state, version}, set(state, expectedVersion) → version }; pri konfliktu ponovno preberi.
   ===================================================================== */
import * as H from '../engine/hidden.js';
import { legalActions, viewFor, RULES_2V2, TEAMS_2V2 } from '../engine/game.js';

const clone = x => (x == null ? x : JSON.parse(JSON.stringify(x)));
/** ISO teden (kot to_char(mg_today(), 'IYYY-IW') na strežniku) iz datuma 'YYYY-MM-DD'. */
export function isoWeek(day) {
  const [y, m, d] = day.split('-').map(Number);
  const t = new Date(Date.UTC(y, m - 1, d));
  t.setUTCDate(t.getUTCDate() + 4 - (t.getUTCDay() || 7));
  const y0 = Date.UTC(t.getUTCFullYear(), 0, 1);
  return `${t.getUTCFullYear()}-${String(Math.ceil(((t - y0) / 864e5 + 1) / 7)).padStart(2, '0')}`;
}
export const LEAVE_MS = 120000;   // odhod nasprotnika: po tem času zmaga s predajo
export const GRACE_MS = 25000;    // nasprotnik ni potegnil v času poteze (+ ta rezerva) → zmaga zaradi časa

/** Nova tekma (zapiše jo host). */
export function newMatch({ id, seats, names, cfg, bots = null }) {
  const n = seats.length;
  return { v: 1, id, seats, names, ...(n > 2 ? { teams: TEAMS_2V2.slice(), bots: bots || seats.map(() => null) } : {}), cfg: { mode: 'preset', time: 90, vit: 4000, bo: 1, ...cfg }, g: 0, games: [newGame('random', n)], done: null, score: [0, 0] };
}
export function newGame(first, n = 2) {
  const e = () => Array(n).fill(null);
  return { first, at: 0, setup: e(), log: [], pend: null, end: null, reveal: e(), verdict: e() };
}
/** Ekipa sedeža (1v1: sedež sam). */
export const teamIn = (M, p) => (M.teams ? M.teams[p] : p);
/** Pravila motorja za igro g. */
export const rulesFor = (M, G) => ({ ...(M.teams ? RULES_2V2 : {}), first: G.first, vit: M.cfg.vit || (M.teams ? RULES_2V2.vit : 4000) });
export const winsNeeded = M => (M.cfg.bo === 3 ? 2 : 1);
/** Rezultat tekme iz končanih (in preverjenih) iger. */
export function scoreOf(M) {
  const sc = [0, 0];
  for (const G of M.games) if (G.end && G.end.w != null) sc[teamIn(M, G.end.w)]++;
  return sc;
}

export class DuelClient {
  /**
   * @param {{transport, me:number, store:{load,save}, select?:(root)=>M, assign?:(root, M)=>root, hooks?:Object, now?:()=>number}} o
   */
  constructor(o) {
    this.t = o.transport;
    this.me = o.me;
    this.op = 1 - o.me;
    this.watch = o.me == null || o.me < 0;   // gledalec (TV, publika): ne piše, ne pozna zasebnih podatkov nikogar
    this.store = o.store;
    this.sel = o.select || (root => root);
    if (o.select && !o.assign) throw new Error('DuelClient: select brez assign bi prepisal celo stanje sobe');
    this.put = o.assign || ((root, M) => M);
    this.hooks = o.hooks || {};
    this.now = o.now || (() => Date.now());
    this.root = null; this.ver = 0; this.M = null;
    this.eng = null; this.engG = -1; this.applied = 0;
    this.priv = {};
    this.busy = false; this.dirty = false;
    this.verifying = false;
    this.err = null;
    this.live = false;   // poteze, ki pridejo po prvem branju, so »v živo« (animacija)
  }

  /* ------------------------------------------------------------ shramba zasebnih podatkov */
  key(g) { return `arkana:duel:${this.M.id}:${g}:${this.me}`; }
  loadPriv(g) { return this.priv[g] || (this.priv[g] = this.store.load(this.key(g), null)); }
  savePriv(g, v) { this.priv[g] = v; this.store.save(this.key(g), v); }
  /** Deck za tekmo (enak v vseh igrah). */
  get deck() { return this.M ? this.store.load(`arkana:duel:${this.M.id}:deck:${this.me}`, null) : null; }
  setDeck(deck, meta = {}) { this.store.save(`arkana:duel:${this.M.id}:deck:${this.me}`, deck); this.store.save(`arkana:duel:${this.M.id}:meta:${this.me}`, meta); this.kick(); }
  get deckMeta() { return this.M ? this.store.load(`arkana:duel:${this.M.id}:meta:${this.me}`, null) : null; }

  /* ------------------------------------------------------------ branje in pisanje */
  async start() {
    const { state, version } = await this.t.get();
    this.ingest(state, version, true);
    await this.idle();
    this.live = true;
    return this;
  }
  /** Novo stanje sobe (dogodek 'state' ali branje). */
  ingest(root, version, force = false) {
    if (!force && version <= this.ver) return;
    this.root = root; this.ver = version;
    this.M = root ? this.sel(root) : null;
    this.kick();
  }
  async refresh() { const { state, version } = await this.t.get(); this.ingest(state, version, true); }

  /** Atomarna sprememba M; mut(M) vrne true, če je kaj spremenil. Ob konfliktu ponovno prebere in poskusi znova. */
  async write(mut) {
    for (let k = 0; k < 8; k++) {
      const root = clone(this.root);
      const M = this.sel(root);
      if (!M || !mut(M)) return false;
      const next = this.put(root, M);
      try {
        const v = await this.t.set(next, this.ver);
        if (v > this.ver) { this.root = next; this.ver = v; this.M = this.sel(next); }
        return true;
      } catch (e) {
        if (e.code !== 'version_conflict') throw e;
        const { state, version } = await this.t.get();
        this.root = state; this.ver = version; this.M = this.sel(state);
        this.dirty = true;   // novo stanje je treba obdelati (njegov dogodek bo prezrt, ker je verzija že znana)
      }
    }
    throw Object.assign(new Error('preveč konfliktov'), { code: 'conflict' });
  }

  kick() {
    this.dirty = true;
    if (this.busy) return;
    this._loop = this.loop();
  }
  async loop() {
    this.busy = true;
    try {
      while (this.dirty) {
        this.dirty = false;
        let more = true, n = 0;
        while (more && n++ < 50) more = await this.step();
        this.hooks.onUpdate?.(this);
      }
      this.live = true;   // dohitevanje je končano, tudi če UI namesto start() pokliče ingest()
    } catch (e) {
      this.err = e;
      console.warn('[arkana duel]', e.code || '', e.message);
      this.hooks.onError?.(e);
    } finally { this.busy = false; }
  }
  /** Počakaj, da se obdelava ustavi (testi, zagon). */
  async idle() { while (this.busy) await this._loop; }

  /* ------------------------------------------------------------ stanje */
  get G() { return this.M?.games?.[this.M.g] || null; }
  get state() { return this.engG === this.M?.g ? this.eng : null; }
  get n() { return this.M?.seats.length || 2; }
  isBot(p) { return !!this.M?.bots?.[p]; }
  /** Sedeži, katerih skrite karte poznam: jaz in boti (njihovi podatki so javni). */
  get mine() { if (this.watch) return []; return this.M?.bots ? [this.me, ...this.M.bots.map((b, p) => (b ? p : -1)).filter(p => p >= 0)] : this.me; }
  knows(p) { return p === this.me || this.isBot(p); }
  get driver() { return !this.watch && !!this.M?.bots && (this.hooks.isDriver ? this.hooks.isDriver(this) : this.M.seats.findIndex((_, p) => !this.isBot(p)) === this.me); }
  /** Kdo mora zdaj ukrepati: seznam sedežev (mulligan: oba), [] = nihče. */
  actors() {
    const s = this.state;
    if (!s || s.winner != null) return [];
    if (this.G.pend) return [this.G.pend.need];
    return s.players.map((_, p) => p).filter(p => s.phase === 'mulligan' ? s.players[p].mull == null : legalActionsPublic(s, p));
  }

  /** En korak obdelave; vrne true, če je kaj naredil (in je smiselno ponoviti). */
  async step() {
    const M = this.M;
    if (!M || M.done?.invalidAll) return false;
    const g = M.g, G = this.G, me = this.me;
    if (!G) return false;
    if (this.watch) return this.watchStep(M, g, G);
    // 1. zaveza
    if (!G.setup[me]) {
      const deck = this.deck;
      if (!deck) { this.hooks.needDeck?.(this); return false; }
      let pv = this.loadPriv(g);
      if (!pv) { pv = { ...(await H.makeSetup(deck)), deck }; this.savePriv(g, pv); }
      return this.write(M2 => { const G2 = M2.games[g]; if (!G2 || G2.setup[me]) return false; G2.setup[me] = { c: pv.c, rc: pv.rc, n: pv.deck.length }; return true; });
    }
    const pv = this.loadPriv(g);
    if (!pv) { this.hooks.lostPriv?.(this); return false; }
    // 1b. boti: zavezo postavi voznik; seme in deck sta javna (setup.open)
    if (this.driver) {
      const p = M.bots.findIndex((b, i) => b && !G.setup[i]);
      if (p >= 0) {
        const deck = M.bots[p].deck, su = await H.makeSetup(deck);
        return this.write(M2 => { const G2 = M2.games[g]; if (!G2 || G2.setup[p]) return false; G2.setup[p] = { c: su.c, rc: su.rc, n: deck.length, r: su.r, open: { seed: su.seed, deck } }; return true; });
      }
    }
    // 2. razkritje prispevka r
    if (G.setup.every(Boolean) && G.setup[me].r == null) {
      return this.write(M2 => {
        const G2 = M2.games[g];
        if (!G2 || G2.setup[me].r != null || !G2.setup.every(Boolean)) return false;
        G2.setup[me].r = pv.r;
        if (G2.setup.every(x => x.r != null)) G2.at = this.now();
        return true;
      });
    }
    if (!G.setup.every(x => x?.r)) return false;
    // 3. motor za to igro
    if (this.engG !== g) {
      for (const [p, x] of G.setup.entries()) if (p !== me && await H.rcOf(x.r) !== x.rc) { await this.markInvalid(g, 'prispevek k semenu se ne ujema z zavezo'); return true; }
      const shared = await H.sharedOf(...G.setup.map(x => x.r));
      const orders = [];
      for (const [p, x] of G.setup.entries()) orders.push(p === me ? await H.privateOrder(pv.seed, shared, pv.deck) : x.open ? await H.privateOrder(x.open.seed, shared, x.open.deck) : null);
      this.shared = shared;
      this.eng = H.hiddenGame({ shared, sizes: G.setup.map(x => x.n), names: M.names, orders, rules: rulesFor(M, G) });
      this.engG = g; this.applied = 0;
      this.hooks.onGameStart?.(this, g);
      return true;
    }
    // 3b. igra razglašena za neveljavno že med igro (neujemajoča poteza) → tekma je neveljavna
    const badV = G.verdict.find(v => v && v !== 'ok');
    if (badV && G.end?.reason === 'invalid') {
      if (M.done) return false;
      return this.write(M2 => {
        if (M2.done) return false;
        const s2 = scoreOf(M2);
        M2.score = s2;
        M2.done = { invalid: true, reason: badV.slice(4), w: null, score: s2 };
        return true;
      });
    }
    // 4. nove poteze
    if (this.applied < G.log.length) {
      while (this.applied < G.log.length) {
        const mv = G.log[this.applied];
        const prev = this.eng;
        let r;
        try { r = H.applyMove(prev, mv, this.mine); }
        catch (e) { await this.markInvalid(g, 'poteza nasprotnika se ne ujema: ' + e.message); return true; }
        this.eng = r.state; this.applied++;
        this.hooks.onMove?.(this, { prev, next: r.state, events: r.events, a: mv.a, claim: mv.claim || null, live: this.live });
      }
      return true;
    }
    const s = this.eng;
    // 5. poteza čaka na moje znanje
    if (G.pend && G.pend.need === me && s.winner == null) {
      const p = G.pend;
      const r = H.propose(s, p.a, this.mine, p.t);
      const n0 = G.log.length;
      return this.write(M2 => {
        const G2 = M2.games[g];
        if (!G2 || !G2.pend || G2.log.length !== n0 || G2.pend.need !== me) return false;
        if (r.done) { G2.log.push({ a: p.a, t: r.tape }); G2.pend = null; G2.at = this.now(); }
        else G2.pend = { a: p.a, t: r.tape, need: r.need, at: this.now() };
        return true;
      });
    }
    // 6. konec igre → razkritje → preverjanje
    if (s.winner != null) {
      if (!G.end) return this.write(M2 => { const G2 = M2.games[g]; if (G2.end) return false; G2.end = { w: s.winner, reason: s.reason }; G2.pend = null; return true; });
      if (!G.reveal[me]) return this.write(M2 => { const G2 = M2.games[g]; if (G2.reveal[me]) return false; G2.reveal[me] = { seed: pv.seed, deck: pv.deck }; G2.setup.forEach((x, p) => { if (x.open) G2.reveal[p] = { seed: x.open.seed, deck: x.open.deck }; }); return true; });
      if (G.reveal.every(Boolean) && !G.verdict[me] && !this.verifying) {
        this.verifying = true;
        let v;
        try { v = await this.verify(g); } finally { this.verifying = false; }
        return this.write(M2 => { const G2 = M2.games[g]; if (G2.verdict[me]) return false; G2.verdict[me] = v.ok ? 'ok' : 'bad:' + v.reason; G2.setup.forEach((x, p) => { if (x.open) G2.verdict[p] = 'ok'; }); return true; });
      }
      // 7. naslednja igra ali konec tekme
      if (G.verdict.every(Boolean)) {
        const bad = G.verdict.find(x => x !== 'ok');
        const sc = scoreOf(M);
        const over = bad || Math.max(...sc) >= winsNeeded(M);
        if (over && !M.done) {
          return this.write(M2 => {
            if (M2.done) return false;
            const s2 = scoreOf(M2);
            M2.score = s2;
            M2.done = bad ? { invalid: true, reason: bad.slice(4), w: null, score: s2 } : { w: s2[0] > s2[1] ? 0 : 1, score: s2 };
            return true;
          });
        }
        if (!over && M.games.length === g + 1 && (M.bots ? this.driver : me === 0)) {
          return this.write(M2 => {
            if (M2.games.length !== g + 1 || M2.done) return false;
            M2.score = scoreOf(M2);
            M2.games.push(newGame(teamIn(M2, M2.games[g].end.w) === 0 ? 1 : 0, M2.seats.length));   // poraženec začne naslednjo igro
            M2.g = g + 1;
            return true;
          });
        }
      }
    }
    return false;
  }

  /** Gledalec: le motor brez zasebnih vrstnih redov in poteze s traku (nobenega zapisa v stanje sobe). */
  async watchStep(M, g, G) {
    if (!G.setup.every(x => x?.r)) return false;
    if (this.engG !== g) {
      this.shared = await H.sharedOf(...G.setup.map(x => x.r));
      this.eng = H.watchGame({ shared: this.shared, sizes: G.setup.map(x => x.n), names: M.names, rules: rulesFor(M, G) });
      this.engG = g; this.applied = 0;
      this.hooks.onGameStart?.(this, g);
      return true;
    }
    if (this.applied >= G.log.length) return false;
    while (this.applied < G.log.length) {
      const mv = G.log[this.applied], prev = this.eng;
      let r;
      try { r = H.applyMove(prev, mv, []); }
      catch (e) { this.err = e; console.warn('[arkana gledalec]', e.message); return false; }
      this.eng = r.state; this.applied++;
      this.hooks.onMove?.(this, { prev, next: r.state, events: r.events, a: mv.a, claim: mv.claim || null, live: this.live });
    }
    return true;
  }

  async markInvalid(g, reason) {
    await this.write(M2 => {
      const G2 = M2.games[g];
      if (G2.verdict[this.me]) return false;
      G2.verdict[this.me] = 'bad:' + reason;
      if (!G2.end) G2.end = { w: null, reason: 'invalid' };
      return true;
    });
  }

  /** Preveri igro g s polno informacijo (po razkritju). */
  async verify(g) {
    const M = this.M, G = M.games[g];
    const deckOk = (p, deck) => this.hooks.deckOk?.(p, deck, this) || null;
    return H.verifyDuel({
      setups: G.setup, reveals: G.reveal, log: G.log, names: M.names, rules: rulesFor(M, G),
      deckRules: M.cfg.deckRules || {}, deckOk, end: G.end?.w != null ? { w: G.end.w } : null,
    });
  }

  /* ------------------------------------------------------------ moja dejanja */
  /**
   * Moje dejanje. Vrne 'done' | 'pending' (čaka na nasprotnikovo razkritje) | false (ni mogoče zdaj).
   */
  async submit(a) {
    if (this.watch) return false;
    await this.idle();
    const s = this.state;
    const g = this.M?.g;
    if (!s || s.winner != null) return false;
    const G = this.G;
    if (a.type === 'concede') {
      const ok = await this.write(M2 => {
        const G2 = M2.games[g];
        if (!G2 || G2.end || G2.log.length !== this.applied) return false;
        G2.pend = null;
        G2.log.push({ a: { type: 'concede', p: a.p }, t: [], ...(a.p !== this.me ? { claim: a.claim || 'left' } : {}) });
        G2.at = this.now();
        return true;
      });
      this.kick();
      return ok ? 'done' : false;
    }
    // mulligan oddata oba hkrati: če je nasprotnikov zapis prehitel mojega, ga ponovim na novem stanju
    for (let k = 0; k < 4; k++) {
      const s1 = this.state, G1 = this.G;
      if (!s1 || s1.winner != null || this.M?.g !== g) return false;
      if (G1.pend || G1.log.length !== this.applied) return false;
      const r = H.propose(s1, a, this.mine);
      const n0 = G1.log.length;
      let moved = false;
      const ok = await this.write(M2 => {
        const G2 = M2.games[g];
        if (!G2 || G2.pend || G2.end) return false;
        if (G2.log.length !== n0) { moved = true; return false; }
        if (r.done) { G2.log.push({ a, t: r.tape }); G2.at = this.now(); }
        else G2.pend = { a, t: r.tape, need: r.need, at: this.now() };
        return true;
      });
      this.kick();
      if (ok) return r.done ? 'done' : 'pending';
      if (!moved || a.type !== 'mulligan') return false;
      await this.idle();
      if (this.state?.players[a.p].mull != null) return false;
    }
    return false;
  }

  /**
   * Poteza bota, če je na vrsti in sem voznik. choose(view, p, bot) → dejanje. Vrne true, če je bila zapisana.
   * (UI kliče z zamikom, da je poteza berljiva; dvojni zapis dveh voznikov prepreči dolžina dnevnika.)
   */
  async botMove(choose) {
    const s = this.state, G = this.G;
    if (!s || !this.driver || this.busy || s.winner != null || G.pend || G.log.length !== this.applied) return false;
    const p = this.actors().find(q => this.isBot(q));
    if (p == null) return false;
    const a = choose(viewFor(s, p), p, this.M.bots[p]) || H.timeoutAction(s, p);
    return a ? !!(await this.submit(a)) : false;
  }

  /** Časovnik: kliči ~1× na sekundo. Samodejno dejanje ob izteku mojega časa, trditev ob nasprotnikovem. */
  async tick() {
    const M = this.M, G = this.G, s = this.state;
    if (this.watch || !M || !G || !s || s.winner != null || this.busy || !M.cfg.time) return;
    const limit = M.cfg.time * 1000;
    const since = this.now() - (G.pend ? G.pend.at : G.at || this.now());
    const act = this.actors();
    if (act.includes(this.me) && !G.pend && since > limit) {
      const a = H.timeoutAction(s, this.me);
      if (a) await this.submit(a);
      return;
    }
    const late = act.find(p => !this.knows(p));
    if (act.length && act.every(p => p !== this.me) && late != null && since > limit + GRACE_MS) await this.submit({ type: 'concede', p: late, claim: 'time' });
  }
  /** Rok za trenutno potezo (ms od epohe) ali null. */
  deadline() {
    const M = this.M, G = this.G, s = this.state;
    if (!M?.cfg.time || !G || !s || s.winner != null) return null;
    return (G.pend ? G.pend.at : G.at) + M.cfg.time * 1000;
  }
}

/** Ali ima igralec p javno vidna dejanja (za nasprotnika ne poznamo roke — dovolj je »je na potezi«). */
function legalActionsPublic(s, p) {
  if (s.window) return s.window.p === p;
  if (s.pending) return s.pending.p === p;
  if (s.phase === 'glavna' || s.phase === 'boj') return s.active === p;
  return legalActions(s, p).length > 0;
}
