/* VRAŽJA GOSTILNA — net/mini.js: sodnik in udeleženec mini igre na eni napravi: stopnje, vzporedni krogi, skupna simulacija s posnetki, napoved, izpadli in prevzem hosta. Brez DOM.
   Isti modul teče v sobi (net/protocol.js) in v solo igri (mini/frame.js). Logiko posamezne igre pozna samo engine/minis.js.
     mini { m, t, t0, c, p }              vodja: stanje mini igre, ms od začetka kroga in od začetka igre, žig ure, zakasnitve sedežev; ob spremembi in vsako sekundo
     mi   { mid, ok | out | r, x | n, x, y | e }   igralec: pripravljen, samo gledam, rezultat kroga r, sunek n, odmev žiga
     pos  { mid, s, t, d, a, e }          vodja 15× na sekundo: posnetek skupne igre, zadnji upoštevani sunki, dogodki zadnjih treh posnetkov
   m = { mid, v, id, seed, sides (stran vsakega sedeža ali null), k (0, po prevzemu skupne igre 1), stage: 'uvod' | 'igra' | 'izid', ready, play, out (izpadli po vrsti), round, res, got, scores, places } */
import { placesOf } from '../engine/game.js';
import { LOGIC, revealOf, tally } from '../engine/minis.js';
import { LIVE } from '../engine/tempo.js';

const FADE = 0.12, JUMP = 0.7, r3 = v => Math.round(v * 1000) / 1000;

/**
 * lead() = ali vodim, seat() = moj sedež ali −1, skills() = spretnosti sedežev, humans() = sedeži, ki jih zdaj vodijo ljudje, here(i) = človek je prisoten,
 * away(i) = človek je izpadel; send(vrsta, podatki) vsem; onChange() ob vsaki spremembi stanja; finish(places) na koncu (brez njega izid ostane na zaslonu).
 */
export function createMini({ now, send, lead, seat, skills, humans, here = () => true, away = () => false, onChange = () => {}, finish = null }) {
  const born = now();
  let m = null, atR = 0, at0 = 0;
  /* vodja */
  let vals = {}, w = null, rands = null, bots = [], last = 0, acc = 0, queue = [], acks = [], rtt = [], snapN = 0, snapAt = 0, sayAt = -1e9, dirty = false, log = [], logN = 0, endAt = 0;
  /* jaz */
  let my = { mid: null }, buf = [], off = null, inputs = [], inN = 0, sentN = 0, events = [], seen = 0, slip = { x: 0, y: 0, at: 0 }, lag = [];

  const L = () => LOGIC[m.id], playing = i => m?.stage === 'igra' && m.play.includes(i) && !m.out.includes(i);
  const active = () => m.play.filter(i => !m.out.includes(i));
  const wire = () => ({ m, t: now() - atR, t0: now() - at0, c: now(), p: lag });
  const say = () => { sayAt = now(); dirty = false; send('mini', wire()); };
  /** Sprememba stanja; urgent = false počaka na naslednji tik, da se potrditve združijo. */
  const bump = (urgent = true) => { m.v++; note(); if (urgent) say(); else dirty = true; onChange(); };

  /** Nov mid: pozabi vse svoje. Kdor je stran odprl po začetku igre, je samo gledalec. */
  function note() {
    const known = my.mid === m.mid;
    if (!known) my = { mid: m.mid, ok: false, raw: {}, watch: false, began: false, sent: -1e9 };
    if (m.stage === 'igra' && !my.began) { my.began = true; my.watch = born >= at0; }
    if (known) return;
    buf = []; off = null; inputs = []; inN = sentN = seen = 0; events = []; slip = { x: 0, y: 0, at: 0 };
  }
  const deliver = p => { p = { mid: m.mid, ...p }; if (lead()) receive(seat(), p); else send('mi', p); };

  /* ------------------------------------------------------------ vodja */
  function open({ at, id, seed, since, sides = null }) {
    m = { mid: `${at}.0`, v: 1, id, seed, sides, k: 0, stage: 'uvod', ready: [], play: [], out: [], round: 0, res: [], got: [] };
    atR = at0 = since; vals = {}; w = null; rtt = []; lag = [];
    note(); onChange();
  }
  function begin() {
    Object.assign(m, { stage: 'igra', play: [...new Set([...humans(), ...m.out])].sort((a, b) => a - b) });
    atR = at0 = now(); vals = {};
    if (L().kind === 'skupna') {
      const n = skills().length;
      w = L().create(n, m.seed, LIVE.delay / 1000, m.sides); rands = L().rands(m.seed, n);
      bots = skills().map((k, i) => (m.play.includes(i) ? null : k));
      m.out.forEach(i => L().remove(w, i));
      w.events.length = 0; queue = []; acks = Array(n).fill(0); snapN = logN = acc = endAt = 0; log = []; last = snapAt = now();
    }
  }
  /** Skupna igra brez starega hosta: še enkrat od začetka, z novim mid. Kdor je še vedno odsoten, ostane zadnji. */
  function restart() {
    Object.assign(m, { mid: m.mid.replace(/\.\d+$/, '.1'), seed: m.seed + ':1', k: 1, out: m.out.filter(away) });
    begin();
  }
  function drop(i) {
    if (!playing(i)) return;
    m.out.push(i);
    if (w) L().remove(w, i);
    bump();
  }
  function receive(i, p) {
    if (!m || i < 0 || p?.mid !== m.mid) return;
    if (p.e != null) { const d = Math.max(0, Math.min(400, now() - p.e)); if (Number.isFinite(d)) rtt[i] = rtt[i] == null ? d : rtt[i] + (d - rtt[i]) * 0.3; }
    if (p.ok && m.stage === 'uvod' && !m.ready.includes(i)) { m.ready.push(i); bump(false); }
    if (p.out) drop(i);
    if (!playing(i)) return;
    if (L().kind === 'vzporedna' && p.r === m.round && !(i in vals)) {
      const x = L().clean(p.x, skills().length, m.round);
      if (x != null) { vals[i] = x; m.got.push(i); bump(false); }
    }
    // hostovi sunki počakajo za povprečno pot drugih, da host nima prednosti
    if (w && p.n > acks[i] && Number.isFinite(p.x) && Number.isFinite(p.y) && !queue.some(q => q.i === i && q.n >= p.n)) queue.push({ i, n: p.n, x: p.x, y: p.y, at: now() + (i === seat() ? lag[i] || 0 : 0) });
  }
  function closeRound() {
    m.res.push(skills().map((k, i) => (!m.play.includes(i) ? L().bot(m.seed, m.round, i, k, skills().length) : m.out.includes(i) ? null : vals[i] ?? L().none)));
    m.round++; m.got = []; vals = {}; atR = now();
    bump();
  }
  /** Mesta: izpadli so za vsemi, prej izpadli za kasneje izpadlimi. */
  function result(scores) {
    const low = Math.min(0, ...scores) - m.out.length - 1;
    Object.assign(m, { stage: 'izid', scores, places: placesOf(scores.map((s, i) => (m.out.includes(i) ? low + m.out.indexOf(i) : s))) });
    atR = now(); w = null;
    bump();
  }
  function snapshot() {
    const fresh = log.filter(e => e[0] > snapN - 3).map(e => e[1]);
    const p = { mid: m.mid, s: ++snapN, t: Math.round(w.t * 1000), d: L().pack(w), a: acks.slice(), e: fresh };
    send('pos', p);
    if (!direct()) absorb(p);
  }
  /** Sam z boti ali TV brez sedeža: slika naravnost iz simulacije, brez zamika. */
  const direct = () => !!w && lead() && (seat() < 0 || active().every(i => i === seat()));
  function simulate() {
    const T = now(), rate = active().some(i => L().alive(w, i)) ? 1 : 1.7;            // samo še boti: hitreje do konca
    acc = Math.min(3, acc + Math.max(0, T - last) / 1000 * rate); last = T;
    for (; acc >= L().DT && !L().done(w); acc -= L().DT) {
      if (queue.length) queue = queue.filter(q => { if (q.at > T || (L().input(w, q.i, q.x, q.y) == null && T - q.at < 250)) return true; acks[q.i] = q.n; return false; });
      L().step(w, bots, rands);
    }
    for (const e of w.events.splice(0)) {
      if (direct() && events.push(e) > 40) events.shift();
      const x = L().event(e);
      if (x) log.push([snapN, [++logN, ...x]]);
    }
    while (log.length && log[0][0] <= snapN - 4) log.shift();
    const over = L().done(w) && !endAt;
    if (over) endAt = T;
    if (T >= snapAt || over) { snapAt = T - snapAt > LIVE.snap ? T + LIVE.snap : snapAt + LIVE.snap; snapshot(); }
    if (endAt && T - endAt >= LIVE.hold) result(L().scores(w));
  }
  function referee() {
    const e = now() - atR;
    if (m.stage === 'uvod') {
      const wait = humans().filter(here);
      if (e >= LIVE.ready || (e >= 0 && wait.length && wait.every(i => m.ready.includes(i)))) { begin(); bump(); }
    } else if (m.stage === 'igra') {
      for (const i of active()) if (away(i)) drop(i);
      if (L().kind === 'skupna') simulate();
      else if (m.round >= L().rounds) { if (e >= revealOf(m.id)) result(tally(m.id, m.seed, m.res, skills().length, m.sides)); } else {
        const on = active(), lead = m.round ? revealOf(m.id) : LIVE.delay, full = lead + L().length(m.seed, m.round);
        if (on.length ? on.every(i => i in vals) || e >= full + LIVE.slack : e >= full) closeRound();
      }
    } else if (finish && e >= LIVE.result) { finish(m.places); return; }
    if (!m) return;
    const others = rtt.filter((v, i) => v != null && i !== seat() && !m.out.includes(i));
    lag = skills().map((_, i) => (i === seat() ? Math.round(others.reduce((s, v) => s + v, 0) / (others.length || 1) * LIVE.fair) : Math.round(rtt[i] ?? 120)));
    if (now() - sayAt >= LIVE.say || (dirty && now() - sayAt >= 100)) say();
  }
  /** Prevzem: krog vzporedne igre se nadaljuje (naprave rezultate pošljejo znova), skupna se enkrat ponovi. Stanje pošlje klicatelj. */
  function takeOver() {
    if (!m) return;
    vals = {}; w = null; queue = []; rtt = [];
    if (m.stage === 'uvod') m.ready = [];
    if (m.stage === 'igra') {
      for (const i of active()) if (away(i)) m.out.push(i);
      if (L().kind === 'vzporedna') { m.got = []; atR = now(); } else if (!m.k) restart();
      else { result(buf.length ? L().scores(buf.at(-1)) : skills().map(() => 0)); return; }
    }
    m.v++; dirty = true;
    note(); my.sent = -1e9;
    onChange();
  }

  /* ------------------------------------------------------------ vsi */
  /** Stanje od vodje; force = nov mandat ali nova poteza (v se ne primerja). */
  function take(p, force = false) {
    if (!p?.m) return;
    if (force || !m || p.m.v > m.v) {
      m = p.m; atR = now() - p.t; at0 = now() - p.t0;
      if (!lead()) w = null;
      note();
      if (force) my.sent = -1e9;
      onChange();
    }
    if (p.p) lag = p.p;
    if (p.c != null && !lead() && seat() >= 0 && p.m.mid === m.mid && L().kind === 'skupna' && m.stage !== 'izid') deliver({ e: p.c });
  }
  function close() { if (m) { m = w = null; onChange(); } }
  /** Pošlji, česar vodja še ni potrdil. */
  function pulse() {
    const i = seat();
    if (!m || i < 0) return;
    if (inputs.length && now() - sentN >= LIVE.again) { sentN = now(); const s = inputs.at(-1); deliver({ n: s.n, x: s.x, y: s.y }); }
    if (now() - my.sent < LIVE.resend) return;
    const p = m.stage === 'uvod' ? my.ok && !m.ready.includes(i) && { ok: 1 }
      : !playing(i) ? null : my.watch ? { out: 1 } : m.round in my.raw && !m.got.includes(i) && { r: m.round, x: my.raw[m.round] };
    if (p) { my.sent = now(); deliver(p); }
  }
  function tick() { if (!m) return; pulse(); if (m && lead()) referee(); }

  /* --- skupna igra: posnetki, interpolacija in napoved --- */
  const clock = () => now() / 1000 + (off ?? 0), ping = () => (lag[seat()] ?? 120) / 1000;
  const mine = () => L().ahead(buf.at(-1), seat(), inputs, clock() + ping());
  const predicted = () => playing(seat()) && buf.length > 0 && L().alive(buf.at(-1), seat());
  function absorb(p) {
    if (!m || p.mid !== m.mid || m.stage !== 'igra' || (buf.length && p.s <= buf.at(-1).s)) return;
    const was = predicted() ? mine() : null, snap = Object.assign(L().unpack(p.d, p.t / 1000, m), { s: p.s }), o = snap.t - now() / 1000;
    off = off == null || Math.abs(o - off) > 0.5 ? o : off + (o - off) * (o > off ? 0.3 : 0.05);          // hitrejši posnetek je bližje resnici
    buf.push(snap);
    if (buf.length > 20) buf.shift();
    inputs = inputs.filter(s => s.n > p.a[seat()] && clock() - s.t < 1);
    if (was && predicted()) { const is = mine(), T = now(), k = Math.exp(-(T - slip.at) / 1000 / FADE); slip = { x: slip.x * k + was.x - is.x, y: slip.y * k + was.y - is.y, at: T }; if (Math.hypot(slip.x, slip.y) > JUMP) slip = { x: 0, y: 0, at: T }; }
    for (const [n, ...e] of p.e) if (n > seen) { seen = n; events.push(L().readEvent(e)); }
    if (events.length > 40) events.splice(0, events.length - 40);
  }
  /** Svet za prikaz ob tem trenutku (null, dokler ni prvega posnetka); events so novi dogodki, lead = za koliko s je moj napovedani lik pred ostalo sliko. */
  function view() {
    if (!m || m.stage !== 'igra') return null;
    if (lead() && w) { simulate(); if (!m || !w) return null; }
    if (w && direct()) return { ...w, events: events.splice(0) };
    if (!buf.length) return null;
    pulse();
    const t = clock() - LIVE.interp / 1000, k = buf.findIndex(s => s.t > t), out = k < 0 ? L().mix(buf.at(-1), null, t) : k === 0 ? L().mix(buf[0], buf[0], t) : L().mix(buf[k - 1], buf[k], t);
    if (predicted()) { const p = mine(), f = Math.exp(-(now() - slip.at) / 1000 / FADE); Object.assign(L().bodies(out)[seat()], p, { x: p.x + slip.x * f, y: p.y + slip.y * f }); out.lead = clock() + ping() - t; }
    out.events = events.splice(0);
    return out;
  }
  /** Moj sunek; false, če ga zdaj ne morem narediti. */
  function push(x, y) {
    if (!m || !playing(seat()) || my.watch) return false;
    if (w && direct()) return !!L().input(w, seat(), x, y);
    if (!predicted() || clock() < 0 || !L().ready(mine()) || Math.hypot(x, y) < 0.05) return false;
    inputs.push({ n: ++inN, x: r3(x), y: r3(y), t: clock(), at: clock() + ping() });
    sentN = -1e9; pulse();
    return true;
  }
  return {
    open, takeOver, take, close, tick, wire, receive, absorb, view, push,
    get m() { return m; },
    get since() { return now() - atR; },
    /** Ali zdaj teče skupna simulacija pri meni (potrebuje pogost tik). */
    get busy() { return !!w; },
    get seat() { return seat(); },
    get playing() { return playing(seat()) && !my.watch; },
    get waiting() { return !m ? [] : m.stage === 'uvod' ? humans().filter(i => here(i) && !m.ready.includes(i)) : m.stage === 'igra' ? active().filter(i => !m.got.includes(i)) : []; },
    get lag() { return lag; },
    ready() { if (m?.stage === 'uvod' && !my.ok) { my.ok = true; my.sent = -1e9; tick(); onChange(); } },
    get ok() { return !!my.ok; },
    /** Rezultat kroga r; zapomni si ga, ker ga nov host morda zahteva znova. */
    submit(r, x) { if (!m || !playing(seat()) || my.watch || r in my.raw) return; my.raw[r] = x; my.sent = -1e9; tick(); },
  };
}
