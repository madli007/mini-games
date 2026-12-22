/* OPTIKOVA HIŠA — play.js: ena odigrana soba: dejanja gredo v motor, dogodki v prikaz in zvok; vodi čas, pogled, leče in zanko izrisa.
   V co-opu (net iz net/table.js) gredo dejanja v omrežje, nazaj pa pridejo skozi step(); solo tega dela ne uporablja. */
import { EXIT, LENSES, PAUSE_MS, applyAction, canPair, canTake, choiceOf, choicesOf, hintCount, inventory, isOpen, isSolved, itemOf, missing, open, pairKey, takesGlass, toolsOf } from '../engine/room.js';
import { HINT_MS } from '../daily/attempt.js';
import { hintsOf, nextHint, pick as pickShard } from '../rooms/shards.js';
import { createCamera } from './camera.js';
import { createInput } from './input.js';
import { createLenses } from './lenses.js';
import { createRings } from './rings.js';
import { addShard } from './shards.js';
import * as sound from './sound.js';

const io = k => (k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2);
export const modalOpen = () => !!document.querySelector('.mg-modal-back');

/** hooks: { save(nujno), done(), notes(seznam), home() (nazaj v hišo z obiska), shard(id) → koliko jih je zdaj, fifth() → igralec ima celo peto lečo } */
export function createPlayer(canvas, makeHud, hooks) {
  const C = createCamera(), L = createLenses(canvas, C.cam), anims = new Set(), timers = new Set();
  let room = null, S = null, state = null, dirty = true, busy = false, calm = false, last = 0, game = 0, usedLens = false;
  let stale = null;                                                                               // teksture prejšnje sobe (stage.dispose)
  let visit = null, bits = null;                                                                  // obisk rešene sobe: { shard, data, s } in drobec v prikazu (view/shards.js)
  let net = null, flow = 0;                                                                       // co-op; flow: konec sobe prekine moj pogled na odprtje
  const rings = createRings(document.getElementById('rings'), C.cam);
  let scene = false, skipped = false, hurry = null;                                                // prizor ob koncu sobe
  let ms = 0, since = null;                                                                       // čas sobe teče samo, ko je stran vidna

  const elapsed = () => (net ? Math.round(net.elapsed()) : Math.round(ms + (since === null ? 0 : performance.now() - since)));
  /** Leče, skozi katere lahko gledam (v co-opu samo moje). */
  const mine = () => (net ? net.lenses() : state.lenses), lensBar = () => hud.lenses(state, pick, net, mate, room.era);
  let pick = 'oko', base = 'oko', mate = null;                                                    // moji leči (ena ali »a+b«), prva od njiju in soigralčeva leča, zložena čez mojo
  const run = on => { if (on === (since !== null)) return; if (on) since = performance.now(); else { ms = elapsed(); since = null; } };
  const later = (f, t) => { const id = setTimeout(() => { timers.delete(id); f(); }, t); timers.add(id); };
  /** Čaka in se ne nadaljuje, če igralec medtem zapusti sobo. */
  const wait = t => new Promise(r => { later(r, skipped ? 0 : calm ? Math.min(t, 1200) : t); hurry = r; });
  /** Prizor ob koncu sobe se odvije takoj do konca. */
  function skip() { if (!scene || skipped) return; skipped = true; for (const a of anims) a.ms = 1; hurry?.(); }
  function anim(t, f, done) { anims.add({ t: performance.now(), ms: calm ? 1 : t, f, done }); }
  const spotOf = id => S.spots.find(s => s.id === id), lockSpot = id => S.spots.find(s => s.lock === id);
  const said = t => (typeof t === 'function' ? t(state) : t);                                      // besedilo mesta je lahko odvisno od stanja
  /** Izhod je v drugem času: skozi gre le, kdor ga vidi (room.exit.through = leča). */
  const shut = () => !!room.exit.through && !parts(pick).includes(room.exit.through);
  const nameOf = s => (typeof s.name === 'function' ? s.name(state) : s.name);
  const here = () => C.focus && spotOf(C.focus.id);
  const names = () => hud.spots(S.spots.map(s => ({ id: s.id, name: nameOf(s) })), enter);
  const viewOf = s => (s.after && s.lock && isSolved(state, s.lock) ? s.after : s.view);

  const hud = makeHud({
    lens: setLens, stack, split: () => wear(base), back, pin, act, quit, tell: i => { const it = itemOf(room, i); hud.say((net && it.sayNet) || it.say || `${it.name}.`, 5000); }, hint: () => { if (busy) return; if (visit) hud.shardHints(visit.shard.name, hintsOf(visit.shard, visit.data), () => visit.s, () => { visit.s = nextHint(visit.s); }); else if (!net?.watch) hud.hints(room, () => state, askHint); }, ask: m => net?.ask(m),
    button: a => (a.t === 'skip' ? skip() : act(a)), sound: () => hooks.sound(),
  }, (list, changed) => { if (changed) hooks.notes(list); refit(); });

  /* ---------- prikaz stanja ---------- */
  function sync(now = false) {
    S.set(state); S.refresh?.(state);
    for (const [id, l] of Object.entries(S.locks)) { l.sync(state.values[id], now); if (now) l.first?.(); }
    dirty = true;
  }
  function acts() {
    const s = here(), out = [];
    if (net?.watch && !scene) return void hud.acts(s?.text.note ? [{ note: said(s.text.note) }] : out);
    if (scene) return void hud.acts(skipped ? [] : [{ label: 'Preskoči', a: { t: 'skip' } }]);
    if (!s) return void hud.acts(out);
    const T = s.text, id = s.lock, left = id && id !== EXIT ? Math.ceil((state.until[id] - elapsed()) / 1000) : 0;
    const lying = S.items.filter(i => i.spot === s.id && canTake(room, state, i.id)).map(i => i.id);
    if (T.note) out.push({ note: said(T.note) });
    if (visit && bits.spot === s) { const rest = Math.ceil((visit.s.until - elapsed()) / 1000); if (rest > 0) { out.push({ note: `Premor\u00a0${rest}\u00a0s` }); clearTimeout(acts.t); acts.t = setTimeout(() => S && acts(), 250); } }
    if (visit && id === EXIT) out.push({ label: 'Nazaj v hišo', a: { t: 'home' }, main: true });
    else if (id && !busy && !state.done) {
      const solved = id !== EXIT && isSolved(state, id), tool = missing(room, state, id);
      if (solved) { if (!lying.length && T.done) out.push({ note: said(T.done) }); if (canInsert(id)) out.push({ label: 'Vstavi peto lečo', a: { t: 'glass' }, main: true }); } else if (!isOpen(room, state, id)) { if (T.closed) out.push({ note: said(T.closed) }); } else if (tool) {
        if (state.items[tool] === 'inv') out.push({ label: T.use || `Uporabi: ${itemOf(room, tool).name}`, a: { t: 'use', item: tool, on: id }, main: true }); else if (T.missing) out.push({ note: said(T.missing) });
      } else {
        for (const x of S.locks[id]?.acts?.() || []) out.push(x.set ? { label: x.label, a: { t: 'set', id, ...x.set } } : x);
        const go = T.try || 'Poskusi';
        if (left > 0) out.push(room.puzzles.find(p => p.id === id).lock.type === 'order' ? { note: `Premor ${left} s` } : { label: `Premor ${left} s`, main: true, off: true });
        else if (id === EXIT && shut()) out.push({ note: said(T.shut) }); else if (id === EXIT && room.exit.choice) for (const c of choicesOf(room, state)) { const who = net?.votes(c.id) || []; out.push({ label: c.label, a: { t: 'exit', choice: c.id }, who, main: who.includes('Ti') }); } else if (id === EXIT) out.push({ label: go, a: { t: 'exit' }, main: true }); else if (room.puzzles.find(p => p.id === id).lock.type !== 'order') out.push({ label: go, a: { t: 'try', id }, main: true });
      }
    }
    for (const i of lying) out.push({ label: `Vzemi: ${itemOf(room, i).name.toLowerCase()}`, a: { t: 'take', item: i }, main: true });
    hud.acts(out);
    if (left > 0) { clearTimeout(acts.t); acts.t = setTimeout(() => S && acts(), 250); }
  }
  /** Peta leča gre v okvir, ki odpre pot do izbire; ponudi jo samo igralcu, ki jo ima. */
  const canInsert = id => takesGlass(room) && room.exit.needs.includes(id) && !state.glass && !busy && hooks.fifth();
  function draw() { acts(); hud.focus(!!C.focus); hud.inv(room, state); lensBar(); dirty = true; }

  /* ---------- leče in pogledi ---------- */
  const dim = () => S.spots.forEach(s => { s.sparkle.visible = false; });
  const parts = m => (m === 'oko' ? [] : m.split('+'));
  const findMate = () => (net && !net.watch && !scene && !state.done && parts(pick).length === 1 ? net.mate(C.focus?.id, pick) : null);
  /** Nastavi moji leči; če soigralec skozi drugo lečo istega para gleda isto mesto, se zloži še njegova. */
  function wear(next) {
    pick = next;
    net?.look(C.focus?.id || null, parts(pick));
    mate = findMate();
    const shown = mate ? pairKey([pick, mate.lens]) : pick;
    lensBar(); if (room.exit.through) acts(); refit();
    if (shown === L.mode) return;
    dim(); L.set(shown, performance.now()); sound.lensSound(shown); if (!calm) hud.edge(); dirty = true;
  }
  function setLens(m, auto = false) {
    if ((busy && !auto) || (m !== 'oko' && !auto && !mine().includes(m))) return;
    const on = parts(pick), next = !auto && on.includes(m) ? on.find(x => x !== m) || 'oko' : m;
    if (next === pick) return;
    sound.unlock();
    if (!auto) { usedLens = true; hud.call(false); navigator.vibrate?.(8); }
    base = next; wear(next);
  }
  /** Dolg pritisk: lečo zloži čez tisto, ki je že vklopljena. */
  function stack(m) {
    if (busy || !mine().includes(m)) return;
    if (pick === 'oko' || base === m || !room.pairs) return void (parts(pick).includes(m) || setLens(m));
    if (!canPair(room, state)) { hud.say('Dveh stekel hkrati ne moreš držati. Potrebuješ držalo.'); sound.play('wrong'); return; }
    const next = pairKey([base, m]);
    if (next === pick) return;
    sound.unlock(); navigator.vibrate?.([8, 40, 12]); wear(next); sound.play('clip', { gain: 0.7 });
  }
  const blur = () => Object.values(S.locks).forEach(l => l.blur());
  function look(s, t) { C.go(s ? viewOf(s) : null, performance.now(), t); if (net) wear(pick); blur(); draw(); refit(); }
  async function enter(id) {
    const s = spotOf(id);
    if (busy || !s || C.focus?.id === id) return;
    dim(); sound.unlock(); look(s);
    for (const tool of s.lock && isOpen(room, state, s.lock) ? toolsOf(room, s.lock) : []) {                                       // predmeti se uporabijo sami
      if (!inventory(state).includes(tool)) continue;
      await wait(calm ? 50 : 700);
      if (C.focus?.id !== id || busy) return;
      act({ t: 'use', item: tool, on: s.lock });
    }
  }
  let backAt = -1e4;
  function back() { if (C.focus && !busy) { look(null); backAt = performance.now(); } }
  /** × stoji tam, kjer je bil prej »Nazaj«: dvojni dotik ali držan Escape ne sme zapreti sobe. */
  function quit() { if (performance.now() - backAt > 600) hooks.quit(); }

  /* ---------- dejanja in dogodki ---------- */
  function act(a) {
    if (busy || !S || state.done) return;
    sound.unlock();
    if (visit) { if (a.t === 'shard') found(a.i); else if (a.t === 'exit' || a.t === 'home') hooks.home(); return; }
    if (a.t === 'touch') { const tool = missing(room, state, a.id); if (!tool) return; a = state.items[tool] === 'inv' ? { t: 'use', item: tool, on: a.id } : { t: 'try', id: a.id }; }
    if (net?.watch) return;
    if (a.t === 'exit' && isOpen(room, state, EXIT) && shut()) { hud.say(said(textOf(EXIT).shut)); sound.play('tick'); return; }
    const r = applyAction(room, state, { ...a, at: elapsed() });
    if (net && !(r.events.length && r.events.every(e => LOCAL.includes(e.t)))) return void net.act(a);   // o vsem, kar spremeni sobo, odloči host
    if (!r.events.length) return;
    state = r.state;
    sync();
    for (const e of r.events) EV[e.t]?.(e);
    draw();
    hooks.save(r.events.some(e => !['set', 'paused', 'missing', 'locked'].includes(e.t)));
  }
  /** Obisk: dotik ene od enakih stvari. Drobec se zapiše takoj, šele nato se dvigne; osmi se z drugimi zloži v lečo. */
  async function found(i) {
    const at = elapsed(), { s, event } = pickShard(visit.shard, visit.data, visit.s, i, at), mine = game;
    visit.s = s;
    if (event === 'empty') { sound.play('tick'); hud.say('Tu ni ničesar.', 1800); }
    if (event === 'pause') { sound.play('wrong'); hud.say(`Tu ni ničesar. Premor ${PAUSE_MS / 1000} sekund.`, 2600); }
    if (event === 'paused') sound.play('tick');
    draw();
    if (event !== 'found') return;
    const { count, all } = hooks.shard(visit.shard.id);
    busy = true; sound.play('shard'); hud.say(`Drobec stekla. ${count} od ${all}.`, 4000);
    await bits.rise(i, film.anim); if (mine !== game) return;
    if (count === all) {
      hud.hush(); setLens('oko', true); scene = true; skipped = false; draw();
      const clean = await bits.whole(film); if (mine !== game) return;
      clean(); scene = false; look(null, 1); hud.say('Peta leča je cela. Okvir čaka.', 7000);
    }
    busy = false; draw();
  }
  /** Kar dobijo prizori: gib, čakanje, pogled in zvok; preskok jih odvije takoj. */
  const film = { anim: (t, f) => new Promise(r => anim(skipped ? 1 : t, k => f(io(k)), r)), sound: (n, o) => { if (!skipped) sound.play(n, o); }, get calm() { return calm; }, wait, look: (v, ms = 900) => { C.go(typeof v === 'string' ? viewOf(spotOf(v)) : v, performance.now(), ms); dirty = true; } };
  const LOCAL = ['locked', 'missing', 'incomplete', 'paused', 'choose'];
  /** Namig: v co-opu počaka, da ga host odpre vsem. */
  async function askHint(id) {
    const n = state.hints[id];
    act({ t: 'hint', id, level: n + 1 });
    for (let k = 0; net && k < 40 && state.hints[id] === n; k++) await new Promise(r => setTimeout(r, 100));
  }
  /** Co-op: novo stanje z omrežja. Svoje dogodke predvajam kot solo, tuji ne premaknejo moje kamere in ne povozijo mojih sporočil. */
  function step(events) {
    if (!S) return;
    state = net.state();
    sync();
    for (const e of events) if (e.by === net.me || e.t === 'end') EV[e.t]?.(e); else THEIRS[e.t]?.(e);
    const have = parts(pick).filter(l => mine().includes(l));
    if (have.length < parts(pick).length && !scene && !state.done) setLens(have[0] || 'oko', true);            // steklo ima zdaj kdo drug
    draw();
  }
  const near = id => here()?.lock === id;
  const THEIRS = {
    set(e) { if (near(e.id)) EV.set(e); },
    take({ item }) { sound.play('take', { gain: 0.5 }); const it = itemOf(room, item); if (it.pair) hud.say(it.sayNet || it.say, 9000); },
    use(e) { EV.use(e); },
    wrong(e) { if (near(e.id)) EV.wrong(e); },
    pause(e) { if (near(e.id)) EV.pause(e); },
    vote() { sound.play('point', { gain: 0.6 }); },
    glass() { EV.glass(); },
    solved({ id }) { names(); reveal(id, false); },
  };
  const textOf = id => lockSpot(id)?.text || {};
  const EV = {
    set({ id, i, by }) { const l = S.locks[id]; if (l.heard) return void l.heard(i, !!net && by !== net.me); const [name, o] = l.sound; if (i === undefined) return void sound.play('tick'); l.pressed?.(i); sound.play(name, o(i)); },
    locked({ id }) { hud.say(said(textOf(id).closed) || 'Zaprto.'); sound.play('wrong'); },
    missing({ id }) { hud.say(said(textOf(id).missing) || 'Nekaj manjka.'); sound.play('wrong'); },
    incomplete({ id }) { hud.say(textOf(id).incomplete || 'Ni še vse na svojem mestu.', 2200); sound.play('tick'); },
    choose() { hud.say('Izberi, kaj narediš.'); },
    vote() { sound.play('tick'); },
    glass() { sound.play('whole'); hud.say('Peta leča je v okvirju.', 5000); S.inserted?.(anim); },
    take({ item, lens }) { sound.play('take'); const it = itemOf(room, item); hud.say((net && it.sayNet) || it.say || (lens ? `${it.name}. Poglej skozenj.` : `${it.name}.`), it.pair ? 9000 : lens ? 5000 : 3200); if (lens) later(() => { lensBar(); hud.call(true); refit(); }, 0); },
    use({ item }) {
      const g = S.items.find(i => i.id === item)?.used, k = g?.scale.x;
      sound.play('metal', { gain: 0.7, rate: 1.4 });
      if (g) { g.scale.setScalar(0.01); anim(350, x => g.scale.setScalar(k * (0.01 + 0.99 * io(x)))); }
    },
    wrong({ id, n }) {
      sound.play('wrong'); if (S.wrongSound?.[id]) sound.play(S.wrongSound[id]);
      if (S.shake?.[id]) shake(S.shake[id], 0.006);
      S.locks[id].wrong?.();
      if (n < 3) hud.say(textOf(id).wrong || 'Narobe.', 2600);
    },
    pause() { hud.say(`Trije napačni poskusi. Premor ${PAUSE_MS / 1000} sekund.`, 2600); },
    paused() { sound.play('tick'); },
    solved({ id }) { names(); reveal(id); },
    end() { finish(); },
  };
  function shake(o, d) { if (o.userData.shaking) return; const x = o.position.x; o.userData.shaking = true; anim(280, k => { o.position.x = x + d * Math.sin(k * 28) * (1 - k); }, () => { o.position.x = x; o.userData.shaking = false; }); }
  /** Predvaja odprtje: zvok, gib in po potrebi pogled na to, kar se je odprlo. Neobvezno v poses: raw (gib brez pojemanja),
      cues [[ms, zvok, možnosti]], film { view, follow(k, view) } (kamera sledi gibu, nato pokaže look). */
  async function reveal(id, own = true) {
    const p = S.poses[id] || {}, mine = game, turn = flow, other = p.look && spotOf(p.look), film = p.film;
    if (p.say && (own || near(id))) later(() => { const t = said(p.say); if (t) hud.say(t, 5200); }, p.sayAt ?? 900);
    const go = () => { (p.sound || []).forEach((n, i) => later(() => sound.play(n), i * 60)); if (p.f) anim(p.ms || 600, k => { p.f(p.raw ? k : io(k)); if (film && !calm) { film.follow(k, film.view); C.touch(); } }, () => S.shadows()); if (!calm) for (const [t, n, o] of p.cues || []) later(() => sound.play(n, o), t); };
    if (id !== EXIT) { later(() => sound.play('good'), 320); if (room.era === 1974) later(() => hud.nudge('blink'), 1500); }       // posledica je vidna skozi rumeno steklo
    if (!other || !own) { go(); const s = lockSpot(id); if (s?.after && C.focus?.id === s.id) C.go(s.after, performance.now(), 800); return; }
    busy = true;
    await wait(900); if (mine !== game) return; if (turn !== flow) { p.f?.(1); return; }
    if (film && !calm) { film.follow(0, film.view); C.go(film.view, performance.now(), 800); blur(); draw(); } else look(other, 700);
    await wait(film ? 850 : 650); if (mine !== game) return; if (turn !== flow) { p.f?.(1); return; }
    go(); await wait((calm ? 1 : p.ms || 600) + 60); if (mine !== game || turn !== flow) return;
    if (film && !calm) { await wait(500); if (mine !== game || turn !== flow) return; look(other, 900); }
    busy = false; draw();
  }
  async function finish() {
    const mine = game;
    flow++; busy = true; run(false); hooks.solved(); draw();
    if (S.leave) {
      scene = true; skipped = false; draw();
      await S.leave({ ...film, end: state.end, mode: () => L.mode, lens: m => setLens(m, true), glass: hud.glass });
      if (mine !== game) return;
      scene = false; draw();
    } else if (L.mode !== 'oko') { setLens('oko', true); await wait(400); if (mine !== game) return; }
    reveal(EXIT);
    await wait(calm ? 300 : (S.poses[EXIT]?.ms || 0) + 400); if (mine !== game) return;
    sound.play(choiceOf(room, state.end, state)?.sound || (room.chapter ? room.chapter.sound || 'chapter' : 'end')); hooks.done();
  }

  function pin() {
    if (busy) return;
    if (hud.notes.full) { hud.say('Beležka je polna. Izbriši katero od slik.'); return; }
    C.update(performance.now(), true); L.frame(performance.now() + 1e4, true);                    // čista slika brez stekla na poti
    const f = hud.free(!!C.focus);
    let x = 0, y = f.top, w = canvas.clientWidth, h = canvas.clientHeight - f.top - f.bottom;
    if (C.focus) {                                                                                // samo predmet, ne cel zaslon
      const k = Math.min((w * 0.97) / C.focus.w, h / C.focus.h), a = Math.min(w, C.focus.w * k * 1.05), b = Math.min(h, C.focus.h * k * 1.05);
      x = (w - a) / 2; y += (h - b) / 2; w = a; h = b;
    }
    hud.notes.pin(canvas, { x, y, w, h }, L.mode, C.focus ? nameOf(here()) : 'Soba', room.era);
    sound.unlock(); sound.play('pin'); hud.say('Pripeto v beležko.', 1200); dirty = true;
  }

  /* ---------- vnos ---------- */
  const input = createInput(canvas, C, { stage: () => S, busy: () => busy, enter, act, canTake: i => !net?.watch && canTake(room, state, i), points: () => !!net && !net.watch && !busy, point: (id, at) => net.point(id, at) });
  let inModal = false;                                                                            // okno se zapre, še preden tipka pride do igre: Esc v oknu ne sme zapustiti sobe
  addEventListener('keydown', () => { inModal = modalOpen(); }, true);
  addEventListener('keydown', e => {
    if (!S || e.ctrlKey || e.metaKey || e.altKey || inModal || modalOpen()) return;
    if (scene) { if (['Escape', 'Enter', ' '].includes(e.key)) { e.preventDefault(); skip(); } return; }
    const k = e.key, lock = S.locks[here()?.lock], onButton = document.activeElement?.tagName === 'BUTTON', digit = +(/^(?:Digit|Numpad)([1-4])$/.exec(e.code)?.[1] || /^[1-4]$/.exec(k)?.[0] || 0);
    if (digit) (e.shiftKey ? stack : setLens)(LENSES[digit - 1]);
    else if (k === 'Escape') { if (hud.notes.open) hud.notes.toggle(false); else if (C.focus) back(); else quit(); } else if (/^p$/i.test(k)) pin(); else if (/^b$/i.test(k)) hud.notes.toggle();
    else if (/^k$/i.test(k) && net && C.focus) net.point(C.focus.id, here().mesh.getWorldPosition(C.cam.position.clone()).toArray());
    else if (/^n$/i.test(k)) document.getElementById('bHint').click();
    else if (k.startsWith('Arrow')) {
      e.preventDefault();
      const dx = (k === 'ArrowRight') - (k === 'ArrowLeft'), dy = (k === 'ArrowDown') - (k === 'ArrowUp');
      if (onButton) document.activeElement.blur();
      if (!C.focus) { C.drag(-dx * 14, dy * 12); C.orbit.vaz = 0; } else if (!busy) lock?.key(dx, dy, false);
      acts(); dirty = true;
    } else if ((k === 'Enter' || k === ' ') && !onButton) { e.preventDefault(); if (!busy && !lock?.key(0, 0, true)) hud.main(); acts(); dirty = true; }
  });
  function resize() { const f = hud.free(!!C.focus); L.resize(innerWidth, innerHeight); C.resize(innerWidth, innerHeight, f.top, f.bottom); dirty = true; }
  function refit() { if (!S) return; const f = hud.free(!!C.focus); C.resize(innerWidth, innerHeight, f.top, f.bottom, true); dirty = true; }
  addEventListener('resize', () => S && resize());
  document.addEventListener('visibilitychange', () => { if (S && !state.done) run(!document.hidden); });

  /* ---------- pomoč brez besed ---------- */
  const IDLE = 20000;
  let still = 0;                                                                                  // čas zadnjega dejanja igralca
  for (const t of ['pointerdown', 'pointermove', 'wheel', 'keydown']) addEventListener(t, e => { if (t !== 'pointermove' || e.buttons) still = performance.now(); }, { passive: true, capture: true });
  function flash(s, k) {
    if (L.mode !== 'oko' || C.focus) return;                                                      // skozi leče bi bil sij videti kot sled
    s.sparkle.visible = true;
    if (calm) { s.sparkle.material.opacity = k * 0.7; dirty = true; later(() => { s.sparkle.visible = false; dirty = true; }, 1600); } else anim(1700, x => { s.sparkle.material.opacity = k * Math.sin(x * Math.PI) ** 2; }, () => { s.sparkle.visible = false; });
  }
  /** Po 20 s mirovanja utripne nekaj, kar je zdaj na vrsti: predmet za vzeti, sicer odprta ključavnica. Uganke ne razloži. */
  function nudge() {
    if (visit) return;                                                                            // drobec se nikoli ne izda
    const lying = S.items.find(i => canTake(room, state, i.id)), ids = open(room, state);
    if (!lying && mine().length && !usedLens && !state.solved.length) { hud.say('Spodaj so stekla. Poglej skozi katero.', 6000); hud.call(true); return; }
    const s = lying ? spotOf(lying.spot) : lockSpot(ids[Math.floor(Math.random() * ids.length)]);
    if (s) flash(s, 0.6);
  }

  /* ---------- zanka ---------- */
  let ticked = 0;
  /** Dnevna soba: čas z minuto za vsak namig, sproti. */
  function tickClock() { const s = Math.floor((elapsed() + hintCount(state) * HINT_MS) / 1000); hud.clock(`${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`); }
  function loop(now) {
    if (!S) return;
    requestAnimationFrame(loop);
    const dt = Math.min(50, now - (last || now)); last = now;
    for (const a of anims) { const k = Math.min(1, Math.max(0, (performance.now() - a.t) / a.ms)); a.f(k); dirty = true; if (k >= 1) { anims.delete(a); a.done?.(); } }
    for (const [id, l] of Object.entries(S.locks)) if (l.step(dt, calm, here()?.lock === id, L.mode)) dirty = true;
    if (room.daily && now - ticked > 200) { ticked = now; tickClock(); }
    if (now - still > IDLE) { still = now; if (!busy && !state.done && !document.hidden && !modalOpen()) nudge(); }
    if (S.fifth) S.fifth.live = C.focus?.id === 'okvir' || C.focus?.id === 'peta';
    if (C.update(now, input.held)) { dirty = true; S.cutWalls(C.cam.position); }
    rings.draw(innerWidth, innerHeight);
    if (L.frame(now, dirty)) { dirty = false; stats.frames++; }
  }
  const stats = { frames: 0 };

  return {
    hud, L, C, stats, elapsed, step, enter,
    /** Obroč »poglej sem« za 4 s. */
    ring(at, color, name) { if (S) { rings.add(at, color, name); sound.play('point', { gain: 0.8 }); } },
    refresh() { if (S) draw(); },
    /** Co-op: soigralec je prišel k istemu mestu, odšel ali zamenjal lečo. */
    pairUp() { if (!S || busy) return; const m = findMate(); if (m?.id !== mate?.id || m?.lens !== mate?.lens) wear(pick); },
    /** Pokliče pozornost na izbirnik leč (dobil sem novo). */
    call() { hud.call(false); requestAnimationFrame(() => hud.call(true)); refit(); },
    get state() { return state; },
    get room() { return room; },
    get stage() { return S; },
    get busy() { return busy; },
    /** Obisk rešene sobe: { shard, data, s } ali null. */
    get visit() { return visit; },
    set calm(v) { calm = C.calm = L.calm = v; },
    /** Odpre sobo: build iz view/rooms/<id>.js, stanje in že porabljeni čas; link = co-op, tour = obisk { shard, data, s, tint }. */
    start(nextRoom, build, nextState, spent, link = null, tour = null) {
      this.stop(); skipped = false;
      net = link; visit = tour; room = nextRoom; state = nextState; ms = spent; since = null; game++;
      S = build(room, state.data); bits = visit && addShard(S, { ...visit, found: () => visit.s.found, pick: i => act({ t: 'shard', i }) }); S.act = act; S.poke = () => { acts(); dirty = true; };
      sync(true);
      for (const id of state.solved) S.poses[id]?.f?.(1);
      C.reset(S.size || 1); resize(); C.update(performance.now(), true); S.cutWalls(C.cam.position); S.shadows();
      L.show(S); stale?.forEach(t => t.dispose()); stale = null;
      names(); hud.hush(); hud.clock(null); draw(); resize();
      busy = scene = false; pick = base = 'oko'; mate = null; lensBar(); usedLens = false; last = 0; run(!document.hidden);
      requestAnimationFrame(loop);
      still = performance.now();
      if (room.intro && elapsed() < 4000 && !state.solved.length) later(() => { hud.nudge('turn'); hud.say(room.intro, 6000); }, 900);
      S.spots.forEach((s, i) => later(() => {                                                      // ob vstopu se predmeti enkrat narahlo zasvetijo
        if (!calm) flash(s, 0.42);
      }, 900 + i * 260));
    },
    /** Zapre sobo in sprosti pomnilnik grafične kartice. */
    stop() {
      if (!S) return;
      run(false); game++; rings.clear(); clearTimeout(acts.t); hud.glass(false); timers.forEach(clearTimeout); timers.clear(); anims.clear(); input.reset(); hud.call(false); hud.hush();
      L.show(null); stale = S.dispose(); S = null; L.renderer.renderLists.dispose();
    },
    pause(on) { if (S && !state.done) run(!on); },
  };
}
