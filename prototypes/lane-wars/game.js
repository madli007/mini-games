// LANE WARS (prototip) — game.js: zanka, gumbi, tipke, zvok, dnevnik smrti ter začetni in končni zaslon.
// Naslov: ?ai=napadalec|zbiralec|stolpar začne takoj.
import { RULES as R, UNITS, TOWERS, SPECIALS, ERAS, BEATS, G, TPS } from './balance.js';
import { createState, step, check, pressure } from './sim.js';
import { createAi, AI_TYPES } from './ai.js';
import { createView, sign } from './view.js';

const $ = (id) => document.getElementById(id);
const view = createView($('cv'));
let st = null, ai = null, type = 'zbiralec', pending = [], speed = 1, paused = true, acc = 0, lastT = 0, era = -1, causes = {}, sent = {};

// ---------- zvok ----------
let ac = null, muted = false, lastHit = 0;
function tone(f0, f1, dur, vol, kind = 'square') {
  if (muted || !ac) return;
  const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain();
  o.type = kind; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(ac.destination); o.start(t); o.stop(t + dur);
}
const wake = () => { try { ac ||= new AudioContext(); if (ac.state === 'suspended') ac.resume(); } catch { /* brez zvoka */ } };
addEventListener('pointerdown', wake); addEventListener('keydown', wake);

// ---------- ukazi igralca ----------
let msgT = 0;
function say(s) { $('msg').textContent = s; $('msg').classList.add('on'); clearTimeout(msgT); msgT = setTimeout(() => $('msg').classList.remove('on'), 1300); }
function order(c) {
  if (!st || st.over || paused) return;
  c.side = 0;
  const why = check(st, c);
  if (why) { say(why); return; }
  pending.push(c);
}
const unitAt = (n) => order({ t: 'train', u: ERAS[st.sides[0].era].units[n] });
/** Mesto za stolp: zaklenjeno → dokup, prazno → stolp, zasedeno → prodaja (z drugim pritiskom v 2 s). */
let sellAt = [0, 0, 0];
function slotAct(i) {
  const me = st.sides[0];
  if (i >= me.slots) { order({ t: 'buySlot' }); return; }
  if (!me.towers[i]) { order({ t: 'tower', slot: i }); return; }
  if (performance.now() - sellAt[i] < 2000) { sellAt[i] = 0; order({ t: 'sell', slot: i }); } else sellAt[i] = performance.now();
}

$('units').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) unitAt(+b.dataset.n); });
$('queue').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) order({ t: 'cancel', slot: +b.dataset.n }); });
for (const i of [0, 1, 2]) $('t' + i).onclick = () => slotAct(i);
$('evolve').onclick = () => order({ t: 'evolve' });
$('special').onclick = () => order({ t: 'special' });
$('speed').onclick = () => { speed = speed === 1 ? 2 : 1; $('speed').textContent = '×' + speed; };
$('sound').onclick = () => { muted = !muted; $('sound').textContent = muted ? '🔇' : '🔊'; };
const pause = (on = !paused) => { if (!st || st.over || $('over').classList.contains('on')) return; paused = on; $('pause').textContent = paused ? '▶' : '⏸'; if (paused) { $('msg').textContent = 'Pavza'; $('msg').classList.add('on'); clearTimeout(msgT); } else $('msg').classList.remove('on'); };
$('pause').onclick = () => pause();
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(true); });
addEventListener('keydown', (e) => {
  if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || !st || $('over').classList.contains('on')) return;
  const k = e.key.toLowerCase();
  const map = { 1: () => unitAt(0), 2: () => unitAt(1), 3: () => unitAt(2), 4: () => unitAt(3), q: () => $('t0').click(), w: () => $('t1').click(), e: () => $('t2').click(), r: () => $('evolve').click(), ' ': () => $('special').click(), p: () => pause() };
  if (map[k]) { e.preventDefault(); map[k](); }
});

// ---------- vmesnik ----------
const html = (el, s) => { if (el._h !== s) { el._h = s; el.innerHTML = s; } };
const cls = (el, name, on) => el.classList.toggle(name, !!on);
const clock = (t) => `${Math.floor(t / TPS / 60)}:${String(Math.floor(t / TPS) % 60).padStart(2, '0')}`;

function hud() {
  const me = st.sides[0], foe = st.sides[1], E = ERAS[me.era], gold = Math.floor(me.gold / G), xp = Math.floor(me.xp / G), press = pressure(st.t);
  st.sides.forEach((s, i) => { $('hp' + i).style.width = 100 * s.base / s.maxBase + '%'; $('hpt' + i).textContent = `${s.base} / ${s.maxBase}`; });
  html($('clock'), clock(st.t) + (press ? `<small>zaostritev ${press}</small>` : '')); cls($('clock'), 'hot', press);
  const n = { pehota: 0, strelec: 0, oklep: 0 }; for (const u of foe.units) n[UNITS[u.u].cls]++;
  html($('foeArmy'), '<b>Njegovi:</b> ' + Object.entries(n).map(([k, v]) => `<span>${sign(k, '#ff6b5e')}${v}</span>`).join(''));
  $('gold').textContent = `🪙 ${gold}`; $('xp').textContent = `✨ ${xp}`;
  html($('queue'), me.queue.map((q, i) => `<button data-n="${i}" aria-label="Prekliči: ${UNITS[q.u].name}">${sign(UNITS[q.u].cls, UNITS[q.u].elite ? '#ffd45e' : '#4da3ff')}${i ? '' : `<em style="width:${Math.round(20 * (1 - q.left / UNITS[q.u].build)) * 5}%"></em>`}</button>`).join(''));
  if (era !== me.era) {
    era = me.era;
    $('units').innerHTML = E.units.map((u, i) => { const d = UNITS[u]; return `<button data-n="${i}"><span>${sign(d.cls, d.elite ? '#ffd45e' : '#4da3ff')}</span>${d.name}<strong>${d.cost}</strong><small>${d.traits?.zalet ? 'zalet ' : d.traits?.scit ? 'ščit ' : ''}×1,5 ${sign(BEATS[d.cls], '#b9c1d0')}</small></button>`; }).join('');
  }
  [...$('units').children].forEach((b, i) => cls(b, 'no', check(st, { t: 'train', side: 0, u: E.units[i] })));
  for (const i of [0, 1, 2]) {
    const b = $('t' + i), has = me.towers[i], sell = has && performance.now() - sellAt[i] < 2000;
    if (i >= me.slots) html(b, `<span>🔒 Mesto</span><small>🪙 ${R.slotCost[i]}</small>`);
    else if (has) html(b, `<span>${sell ? 'Prodaj?' : TOWERS[has.k].name}</span><small>${sell ? '🪙 +' + TOWERS[has.k].cost * R.sell / 100 : 'stoji'}</small>`);
    else html(b, `<span>${TOWERS[E.tower].name}</span><small>🪙 ${TOWERS[E.tower].cost}</small>`);
    cls(b, 'no', i > me.slots || (!has && check(st, i >= me.slots ? { t: 'buySlot', side: 0 } : { t: 'tower', side: 0, slot: i })));
  }
  const fill = (v) => `<em style="width:${Math.min(20, Math.floor(20 * v)) * 5}%"></em>`;
  html($('evolve'), E.next ? `${fill(xp / E.next)}<span>Nova doba</span><small>✨ ${E.next}</small>` : '<span>Zadnja doba</span>');
  const wait = Math.ceil((R.specialCd - st.t + me.specialAt) / TPS);
  html($('special'), `${fill(1 - wait * TPS / R.specialCd)}<span>${SPECIALS[E.special].name}</span><small>${wait > 0 ? wait + ' s' : 'pripravljena'}</small>`);
  for (const k of ['evolve', 'special']) { const no = check(st, { t: k, side: 0 }); cls($(k), 'no', no); cls($(k), 'go', !no); }
}

const nameOf = (k) => (UNITS[k] || TOWERS[k] || SPECIALS[k]).name;
function react(evs) {
  for (const e of evs) {
    if (e.e === 'hit' && performance.now() - lastHit > 70) { lastHit = performance.now(); if (e.strong || e.charge) tone(260, 90, 0.09, 0.05); else tone(170, 80, 0.06, 0.025); }
    if (e.e === 'spawn' && e.side === 0) { const u = st.sides[0].units.find((a) => a.id === e.id); if (u) sent[u.u] = (sent[u.u] || 0) + 1; }
    if (e.e === 'evolve') { tone(260, 780, 0.5, 0.09, 'triangle'); say(e.side ? 'Nasprotnik je v srednjem veku!' : 'Nova doba: srednji vek'); }
    if (e.e === 'special') { tone(120, 45, 0.6, 0.1, 'sawtooth'); say((e.side ? 'Nasprotnik: ' : '') + SPECIALS[e.k].name + '!'); }
    if (e.e === 'death') {
      const why = e.charge ? 'zalet' : e.strong ? '×1,5' : '';
      if (e.side === 0) causes[e.by] = (causes[e.by] || 0) + 1;
      const d = document.createElement('div'); d.className = e.side ? 'theirs' : 'mine';
      d.innerHTML = `${e.side ? 'njegov' : 'tvoj'} ${nameOf(e.u).toLowerCase()} ✖ ${nameOf(e.by).toLowerCase()} ${why ? `<b>${why}</b>` : ''}`;
      $('feed').append(d); while ($('feed').children.length > 4) $('feed').firstChild.remove();
    }
  }
}

function frame(now) {
  requestAnimationFrame(frame);
  if (!st) return;
  const dt = Math.min(200, now - lastT); lastT = now;
  if (!paused && !st.over) {
    acc += dt * speed;
    while (acc >= 1000 / TPS && !st.over) {
      acc -= 1000 / TPS;
      view.before(st);
      const cmds = pending.concat(ai.think(st)); pending = [];
      const evs = step(st, cmds);
      view.events(evs, now); react(evs);
    }
    hud();
    if (st.over) finish();
  }
  view.draw(st, st.over ? 1 : Math.min(1, acc * TPS / 1000), now);
}

// ---------- zasloni ----------
function start(t) {
  type = t; st = createState(); ai = createAi(1, t, 1 + Math.floor(Math.random() * 1e6));
  pending = []; acc = 0; era = -1; causes = {}; sent = {}; paused = false; $('feed').textContent = ''; $('pause').textContent = '⏸'; $('foeName').textContent = AI_TYPES[t].name;
  view.reset(); $('over').classList.remove('on'); hud();
}
const list = (o) => Object.entries(o).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${nameOf(k).toLowerCase()} ${n}`).join(', ') || '—';
const choices = () => Object.entries(AI_TYPES).map(([k, a]) => `<button data-ai="${k}">${a.name}<small>${a.desc}</small></button>`).join('');
function menu() {
  $('card').innerHTML = `<h1>Lane wars · prototip</h1>
    <p>Podri nasprotnikovo bazo. Enote korakajo in se bijejo same, spredaj vedno prva v koloni. Ti izbiraš enote, stolpe na bazi, trenutek za posebni napad in kdaj varčevati 🪙.</p>
    <p>${sign('pehota')} pehota premaga ${sign('oklep')} oklep, ta ${sign('strelec')} strelca, strelec pa pehoto.</p>
    <p>Izkušnje ✨ iz bojev odprejo <b>novo dobo</b>. Posebni napad je brezplačen, a se polni eno minuto. Stolp prodaš z dvema pritiskoma.</p><p>Po stezi se premikaš z vlečenjem, dvojni dotik spet sledi boju.</p><p>Izberi nasprotnika:</p>${choices()}`;
  $('over').classList.add('on');
}
function finish() {
  const a = st.sides[0].stats, b = st.sides[1].stats, w = st.winner;
  const row = (n, x, y) => `<tr><td>${n}</td><td>${x}</td><td>${y}</td></tr>`, ev = (s) => (s.evolveAt ? clock(s.evolveAt) : '—');
  tone(w === 0 ? 330 : 220, w === 0 ? 880 : 70, 0.8, 0.1, 'triangle');
  $('card').innerHTML = `<h1>${w === 0 ? 'Zmaga!' : w === 1 ? 'Poraz' : 'Neodločeno'}</h1><p>${st.reason === 'cas' ? 'Čas je potekel, odloča delež baze' : 'Baza je padla'} · ${clock(st.t)} · ${AI_TYPES[type].name}</p>
    <table><tr><th></th><th>Ti</th><th>On</th></tr>${row('Uničene enote', a.kills, b.kills)}${row('Škoda bazi', a.baseDmg, b.baseDmg)}${row('Porabljeno zlato', a.spent, b.spent)}${row('Nova doba ob', ev(a), ev(b))}${row('Posebni napadi', a.specials, b.specials)}</table>
    <p><b>Poslal si:</b> ${list(sent)}</p><p><b>Tvoje enote so padle zaradi:</b> ${list(causes)}</p>
    <button data-ai="${type}">Še enkrat</button><button data-menu="1">Drug nasprotnik</button>`;
  $('over').classList.add('on');
}
$('card').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; b.blur(); if (b.dataset.menu) menu(); else start(b.dataset.ai); });

window.LW = { get st() { return st; } };       // samo za pregled v konzoli
requestAnimationFrame((t) => { lastT = t; frame(t); });
const q = new URLSearchParams(location.search).get('ai');
if (AI_TYPES[q]) start(q); else { start('zbiralec'); paused = true; menu(); }
