/* =====================================================================
   MINIGOLF 3D — HTML ovojnica: hub, meni, lestvice, kartica rezultatov, napredek online.
   Godot (engine/) dela samo igro na luknji; pogovarjata se prek bridge.js.

   Razvojni parametri: ?hole=N (takoj odpri luknjo), ?bot=1 (udarja referenčna rešitev), ?q=low|high
   ===================================================================== */
import { hub, ui } from '../../shared/hub.js';
import { postaviMeni } from '../../shared/meni.js';
import * as S from '../../shared/storage.js';
import { cloudSync, merge as M } from '../../shared/progress.js';
import { gameAch } from '../../shared/achievements.js';
import * as L from './logic.js';
import { createBridge, startEngine } from './bridge.js';
import { createZvok } from './zvok.js';

const $ = s => document.querySelector(s);
const esc = ui.esc;
const params = new URLSearchParams(location.search);
const DEV_HOLE = parseInt(params.get('hole'), 10) || 0;
const BOT = params.get('bot') === '1';
const Q_PARAM = ['low', 'high'].includes(params.get('q')) ? params.get('q') : null;

const ACH = gameAch(L.GAME);
const achDef = k => ACH.find(a => a.key === k);
const unlock = k => (achDef(k) ? hub.unlock(k, { title: achDef(k).title, icon: achDef(k).icon }) : null);
const bridge = createBridge();

await hub.init({ gameId: L.GAME, scoreOrder: 'asc' });
ui.header({ title: 'Minigolf 3D' });

const uid = hub.userId || 'anon';
const K = {
  played: `minigolf3d:played:${uid}`, best: `minigolf3d:best:f${L.FIZIKA}:${uid}`, daily: `minigolf3d:daily:${uid}`,
  ghost: `minigolf3d:ghost:f${L.FIZIKA}:${uid}`, run: `minigolf3d:run:f${L.FIZIKA}:${uid}`, settings: 'minigolf3d:settings',
};
const cloud = cloudSync(hub, { slot: 'napredek', rules: L.cloudRules(M), shrink: L.shrinkBag, onRemote: () => refreshMenu() });
await cloud.ready;

let HOLES = [];
try {
  HOLES = L.parseHoleIndex(await (await fetch(L.HOLES_URL, { cache: 'no-cache' })).json());
} catch (e) {
  console.error(e);
  await ui.modal({ title: 'Ne gre', html: '<p>Seznama lukenj ni mogoče naložiti. Osveži stran.</p>' });
}
const holeById = id => HOLES.find(h => h.id === id);
const holeNum = id => HOLES.findIndex(h => h.id === id) + 1;
let devGhost = null;
fetch('dev-ghost.json', { cache: 'no-cache' }).then(r => (r.ok ? r.json() : null)).then(j => { devGhost = j; }).catch(() => {});

/* ===================================================================== */
/*  Nastavitve (lokalne)                                                 */
/* ===================================================================== */

const isPhone = matchMedia('(pointer: coarse)').matches || /Android|iPhone|iPad/i.test(navigator.userAgent);
function settings() {
  const s = S.load(K.settings, {}) || {};
  return { quality: ['auto', 'low', 'high'].includes(s.quality) ? s.quality : 'auto', sound: s.sound !== false, music: s.music !== false, aimAssist: s.aimAssist !== false };
}
const effectiveQuality = () => Q_PARAM || (settings().quality === 'auto' ? (isPhone ? 'low' : 'high') : settings().quality);
const zvok = createZvok(settings());
addEventListener('pointerdown', () => zvok.unlock(), { passive: true, capture: true });
addEventListener('keydown', () => zvok.unlock(), { passive: true, capture: true });
bridge.on('holeDone', d => zvok.odziv(d));
function pushSettings() {
  const s = settings();
  zvok.nastavi(s);
  bridge.send('setSettings', { quality: effectiveQuality(), sound: s.sound, aimAssist: s.aimAssist });
}

/* ===================================================================== */
/*  Meni                                                                 */
/* ===================================================================== */

let board = null;

function show(id) {
  for (const s of document.querySelectorAll('.mg3-screen')) s.classList.toggle('mg-hidden', s.id !== id);
  document.body.classList.toggle('mg3-playing', id === 'play');
  zvok.setScena(id === 'play' ? 'igra' : 'meni');
  if (id !== 'play') window.scrollTo({ top: 0 });
}

function dailyInfo() {
  const day = hub.dailySeed();
  const pick = L.dailyPick(hub.rng, day, HOLES);
  const d = S.load(K.daily, null);
  const st = d && d.day === day ? d : { day, used: false, best: null, reported: false };
  return { day, pick, st };
}

const meni = postaviMeni($('#nacini'), {
  igraj: { id: 'btnCourse', opis: '9 lukenj', klik: () => startCourse() },
  nacini: [
    { nacin: 'dnevni', opis: 'Izbrane luknje s pogojem dneva, enako za vse.', panel: '#pDnevni' },
    { nacin: 'poseben', id: 'btnContinue', ikona: '⏩', ime: 'Nadaljuj začeto igro', opis: 'Shranjena po zadnji končani luknji.', klik: () => { run = L.checkRun(S.load(K.run, null)); if (run) continueRun(); } },
    { nacin: 'naprava', opis: '2–4 igralci na enem telefonu, udarjate po vrsti.', panel: '#pNaprava' },
    { nacin: 'trening', opis: 'Posamezna že odigrana luknja, neomejeno udarcev. Ne šteje na lestvico.', panel: '#pTrening' },
  ],
});
function refreshMenu() {
  if (!HOLES.length) return;
  const par = L.coursePar(HOLES);
  const best = S.load(K.best, null);
  meni.igraj({ opis: `9 lukenj, par ${par}${best ? ` · rekord ${best} (${L.relPar(best - par)})` : ''}` });
  const run = L.checkRun(S.load(K.run, null));
  const zaceta = !!run && run.idx < run.holes.length;
  $('#btnContinue').classList.toggle('mg-hidden', !zaceta);
  if (zaceta) meni.stanje('btnContinue', `${{ igrisce: 'igrišče', dnevno: 'dnevni izziv', izmenicno: 'na eni napravi' }[run.mode]}, luknja ${run.idx + 1} od ${run.holes.length}`, true);
  const { pick, st } = dailyInfo();
  $('#dailyInfo').innerHTML = `<div class="mg3-mod"><span>${pick.mod.icon}</span><div><b>${esc(pick.mod.name)}</b>
      <span class="mg-small mg-muted">${esc(pick.mod.desc)}</span></div></div>
    <p class="mg-small mg-muted" style="margin:6px 0 0">Luknje: ${pick.holes.map(id => holeNum(id)).join(', ')} · par ${pick.holes.reduce((s, id) => s + holeById(id).par, 0)}
    · ${st.used ? `danes že odigrano${st.best ? ` (<b>${st.best}</b>)` : ''} — nov poskus je trening` : 'prvi poskus šteje za lestvico'}</p>`;
  meni.stanje('dnevni', st.used ? `danes odigrano${st.best ? `, ${st.best} udarcev` : ''}` : 'prvi poskus šteje', !st.used);
  $('#btnDaily').textContent = st.used ? 'Ponovi za trening' : 'Začni dnevni izziv';
  // trening: odigrane luknje
  const played = new Set(L.checkPlayed(S.load(K.played, [])) || []);
  $('#practiceSel').innerHTML = HOLES.map((h, i) => `<option value="${h.id}" ${played.has(h.id) ? '' : 'disabled'}>${i + 1}. ${esc(h.name)} (par ${h.par})${played.has(h.id) ? '' : ' — še ni odigrana'}</option>`).join('');
  const firstPlayed = HOLES.find(h => played.has(h.id));
  if (firstPlayed) $('#practiceSel').value = firstPlayed.id;
  $('#btnPractice').disabled = !firstPlayed;
  // lestvica
  if (!board) {
    board = ui.leaderboard($('#board'), {
      title: 'Lestvica', format: s => `${s} udarcev`,
      tabs: [{ label: 'Dnevni izziv', seed: hub.dailySeed(), period: 'today' }, { label: 'Igrišče', seed: L.COURSE_SEED }],
    });
  } else board.refresh();
  hub.getAchievements().then(list => {
    const mine = new Set(list.map(a => a.key));
    $('#achList').innerHTML = ACH.map(a => `<div class="mg3-ach__item ${mine.has(a.key) ? '' : 'locked'}"><span>${a.icon}</span>
      <div><b>${esc(a.title)}</b><span class="mg-small mg-muted">${esc(a.desc)}</span></div></div>`).join('');
  });
  const s = settings();
  $('#setQuality').value = s.quality;
  $('#setSound').checked = s.sound;
  $('#setMusic').checked = s.music;
  $('#setAim').checked = s.aimAssist;
}

$('#setQuality').addEventListener('change', e => { S.save(K.settings, { ...settings(), quality: e.target.value }); pushSettings(); });
$('#setSound').addEventListener('change', e => { S.save(K.settings, { ...settings(), sound: e.target.checked }); pushSettings(); });
$('#setMusic').addEventListener('change', e => { S.save(K.settings, { ...settings(), music: e.target.checked }); pushSettings(); });
$('#setAim').addEventListener('change', e => { S.save(K.settings, { ...settings(), aimAssist: e.target.checked }); pushSettings(); });

/* ===================================================================== */
/*  Godot: nalaganje in plast igre                                       */
/* ===================================================================== */

const canvas = $('#gd');
const loader = $('#loader');
let engineReady = null;

function setLoad(text, pct) {
  $('#loaderText').textContent = text;
  $('#loaderBar').style.width = pct + '%';
  $('#engineStatus').textContent = text;
}

function ensureEngine({ background = false } = {}) {
  if (!background) loader.classList.remove('mg-hidden');
  if (engineReady) {
    if (!background) engineReady.then(() => loader.classList.add('mg-hidden'), () => {});
    return engineReady;
  }
  setLoad('Nalagam igrišče …', 0);
  engineReady = (async () => {
    try {
      let started = false;
      await startEngine(canvas, (cur, total) => {
        if (started) return;   // Godot sporoča napredek še po zagonu
        const pct = total > 0 ? Math.min(100, Math.round(cur / total * 100)) : 0;
        setLoad(total > 0
          ? `Nalagam igrišče … ${pct} % (${(cur / 1048576).toFixed(1)} / ${(total / 1048576).toFixed(1)} MB)`
          : `Nalagam igrišče … ${(cur / 1048576).toFixed(1)} MB`, pct);
      });
      await bridge.ready;
      started = true;
      pushSettings();
      loader.classList.add('mg-hidden');
      $('#engineStatus').textContent = 'Igrišče je pripravljeno.';
    } catch (e) {
      engineReady = null;
      loader.classList.add('mg-hidden');
      console.warn('[minigolf3d] zagon ni uspel', e);
      const why = e.code === 'webgl2' ? esc(e.message)
        : 'Igra se ni naložila. Morda telefonu zmanjkuje pomnilnika ali brskalnik ne podpira WebGL 2.';
      await ui.modal({ title: 'Igrišče se ni naložilo', html: `<p>${why}</p><p class="mg-small mg-muted">Poskusi zapreti druge zavihke in osvežiti stran.</p>` });
      throw e;
    }
  })();
  return engineReady;
}

bridge.on('error', d => console.warn('[minigolf3d] Godot:', d.message));

/* ===================================================================== */
/*  Igranje lukenj                                                       */
/* ===================================================================== */

let run = null;          // trenutno igrišče (L.checkRun oblika)
let playing = false;
let practiceHole = null;
let abortHole = null;    // prekinitev čakanja na luknjo (Zapusti)
const runGhost = {};     // id luknje → ghost tega kroga (igralec 0)

bridge.on('ghostFrame', d => { if (run && run.mode === 'igrisce' && d.player === 0 && typeof d.data === 'string') runGhost[d.holeId] = d.data; });
bridge.on('shot', () => updateBar());

function saveRun() {
  if (!run) return;
  run.t = Date.now();
  S.save(K.run, run);
}

function meIndex() { return run ? Math.max(0, run.players.findIndex(p => p.me)) : 0; }

function ghostsFor(holeId) {
  if (!run || run.mode !== 'igrisce') return [];
  const out = [];
  const g = L.checkGhost(S.load(K.ghost, null));
  if (g?.holes[holeId]) out.push({ data: g.holes[holeId], label: `rekord ${g.score}`, color: '#ffffff' });
  if (devGhost?.holes?.[holeId]) out.push({ data: devGhost.holes[holeId], label: 'razvijalec', color: '#ffd23f' });
  return out;
}

/** Vrstni red na luknji idx (indeksi igralcev). */
function orderFor(idx) {
  let order = run.players.map((_, i) => i);
  for (let k = 1; k <= idx; k++) order = L.holeOrder(order, run.cards.map(c => c[k - 1]));
  return order;
}

function updateBar() {
  if (!run) { $('#barScore').textContent = practiceHole ? 'Trening' : ''; return; }
  const me = meIndex();
  const holes = run.holes.map(holeById);
  const t = L.totals(run.cards[me], holes);
  $('#barScore').textContent = `${run.idx + 1}/${run.holes.length} · ${t.played ? `${t.total} (${t.text})` : 'E'}`;
}

/** Odigra eno luknjo v Godotu; vrne izide po igralcih (indeks v run.players). */
async function playHole(holeId, { players, mods = {}, ghosts = [] }) {
  await ensureEngine();
  show('play');
  updateBar();
  const results = [];
  const offDone = bridge.on('holeDone', d => { if (d.holeId === holeId) results[d.player] = d; });
  const done = new Promise(resolve => {
    abortHole = () => resolve(null);
    bridge.once('holeComplete', d => d.holeId === holeId).then(() => resolve(true));
  });
  bridge.send('startHole', {
    hole: holeNum(holeId), holeId, players, mods, ghosts, bot: BOT,
    seed: Math.floor(Math.random() * 1e9),
  });
  canvas.focus();
  const ok = await done;
  abortHole = null;
  offDone();
  if (!ok) return null;
  await new Promise(r => setTimeout(r, 900));
  return results;
}

async function startRun(newRun) {
  run = newRun;
  saveRun();
  await continueRun();
}

async function continueRun() {
  if (!run || playing) return;
  playing = true;
  try {
    while (run && run.idx < run.holes.length) {
      const idx = run.idx;
      const holeId = run.holes[idx];
      const order = orderFor(idx);
      const players = order.map(i => ({ name: run.players[i].name, color: L.BALL_COLORS[i % 4], index: i }));
      const res = await playHole(holeId, { players, mods: run.mod?.mods || {}, ghosts: ghostsFor(holeId) });
      if (!res || !run) return;
      // izidi so po položaju v `order` → nazaj na indeks igralca
      run.results[idx] = run.results[idx] || {};
      order.forEach((pi, pos) => {
        const r = res[pos];
        if (!r) return;
        run.cards[pi][idx] = r.strokes;
        run.results[idx][pi] = { strokes: r.strokes, par: r.par, penalties: r.penalties, ace: r.ace, wallBounces: r.wallBounces, capped: r.capped, mill: r.mill };
      });
      run.idx = idx + 1;
      saveRun();
      onHoleFinished(holeId, run.results[idx][meIndex()]);
      if (run.idx < run.holes.length) {
        const v = await scorecard({ final: false });
        if (v === 'exit') { show('menu'); refreshMenu(); return; }
      }
    }
    await finishRun();
  } finally {
    playing = false;
  }
}

function onHoleFinished(holeId, mine) {
  const played = new Set(L.checkPlayed(S.load(K.played, [])) || []);
  if (!played.has(holeId)) { played.add(holeId); S.save(K.played, [...played].sort()); }
  hub.reportEvent('minigolf3d:luknja', 1);
  if (mine?.ace) {
    hub.reportEvent('minigolf3d:ace', 1);
    unlock('ace');
  }
  const ach = L.achievementsFor({ results: mine ? [mine] : [], complete: false, players: run.players.length });
  for (const k of ach) unlock(k);
}

function cardTable() {
  const holes = run.holes.map(holeById);
  const head = holes.map(h => `<th>${holeNum(h.id)}</th>`).join('');
  const parRow = holes.map(h => `<td>${h.par}</td>`).join('');
  const rows = run.players.map((p, i) => {
    const t = L.totals(run.cards[i], holes);
    return `<tr class="${p.me ? 'mg-me' : ''}"><td class="mg3-card__name"><i style="background:${L.BALL_COLORS[i % 4]}"></i>${esc(p.name)}</td>
      ${holes.map((h, k) => {
        const s = run.cards[i][k];
        return `<td>${s != null ? `<span class="mg3-sc mg3-sc--${L.scoreClass(s, h.par)}" title="${esc(L.scoreName(s, h.par))}">${s}</span>` : '·'}</td>`;
      }).join('')}<td class="mg-num"><b>${t.total}</b> <span class="mg-small">${t.played ? t.text : ''}</span></td></tr>`;
  }).join('');
  return `<div class="mg3-card"><table class="mg-table mg3-card__table"><thead><tr><th>Luknja</th>${head}<th>Skupaj</th></tr></thead>
    <tbody><tr class="mg3-card__par"><td>Par</td>${parRow}<td class="mg-num">${L.coursePar(holes)}</td></tr>${rows}</tbody></table></div>`;
}

async function scorecard({ final }) {
  const idx = run.idx - 1;
  const h = holeById(run.holes[idx]);
  const me = meIndex();
  const s = run.cards[me][idx];
  const title = run.players.length > 1 ? `Luknja ${holeNum(h.id)} · ${h.name}` : `${L.scoreName(s, h.par)} — luknja ${holeNum(h.id)}`;
  return ui.modal({
    title, wide: true, dismissible: false,
    html: cardTable(),
    actions: final ? [{ label: 'Naprej', value: 'next', kind: 'primary' }]
      : [{ label: 'Prekini (shrani)', value: 'exit' }, { label: `Luknja ${run.idx + 1}/${run.holes.length} →`, value: 'next', kind: 'primary' }],
  });
}

async function finishRun() {
  const r = run;
  const holes = r.holes.map(holeById);
  const me = meIndex();
  const mine = r.cards[me];
  const tot = L.totals(mine, holes);
  await scorecard({ final: true });
  run = null;
  S.remove(K.run);
  const daily = r.mode === 'dnevno';
  const counting = daily && r.daily === hub.dailySeed() && r.counting;
  // lestvice in napredek
  if (r.mode === 'igrisce') {
    await hub.submitScore(tot.total, { seed: L.COURSE_SEED, meta: { shots: mine } });
    const best = S.load(K.best, null);
    if (!best || tot.total < best) S.save(K.best, tot.total);
    const g = L.checkGhost(S.load(K.ghost, null));
    if (Object.keys(runGhost).length === r.holes.length && (!g || tot.total < g.score)) {
      const ng = L.checkGhost({ score: tot.total, holes: { ...runGhost } });
      if (ng) S.save(K.ghost, ng);
    }
  }
  if (daily) {
    const st = dailyInfo().st;
    if (counting) await hub.submitScore(tot.total, { seed: r.daily, meta: { shots: mine, mod: r.mod?.id } });
    S.save(K.daily, { ...st, used: true, best: st.best == null ? tot.total : Math.min(st.best, tot.total), reported: true });
  }
  const results = r.results.map(x => x?.[me]).filter(Boolean);
  const ach = L.achievementsFor({ results, complete: true, players: r.players.length });
  for (const k of ach) unlock(k);
  if (ach.includes('pod-par')) hub.reportEvent('minigolf3d:pod-par', 1);
  const standing = L.standings(r.cards.map(c => ({ strokes: c })), holes);
  const won = r.players.length > 1 ? standing[0].i === me : L.soloWon(mine, holes);
  const xp = L.xpFor(mine, holes);
  const { granted } = await hub.awardXp(xp, `minigolf3d: ${r.mode}`);
  hub.reportGame({ won, players: r.players.length, score: tot.total, daily });
  // končni zaslon
  const list = standing.map(s => {
    const p = r.players[s.i];
    const base = p.me ? { id: hub.userId, nickname: hub.profile?.nickname || p.name, avatar: hub.profile?.avatar, equipped: hub.profile?.equipped }
      : { id: 'gost-' + s.i, nickname: p.name, avatar: { emoji: '⛳', color: L.BALL_COLORS[s.i % 4] } };
    return { ...base, scoreText: `${s.total} (${s.text})`, xp: p.me ? granted : 0 };
  });
  const v = await ui.results(list, {
    title: r.mode === 'dnevno' ? (counting ? 'Dnevni izziv' : 'Dnevni izziv (trening)') : r.mode === 'izmenicno' ? 'Izmenična igra' : 'Igrišče',
    again: 'Še enkrat', exit: 'Meni',
    extraHtml: `${r.mod ? `<p class="mg-center mg-small mg-muted">Dodatek: ${r.mod.name}</p>` : ''}${r.mode === 'igrisce' ? `<p class="mg-center mg-small mg-muted">Par igrišča ${L.coursePar(holes)}</p>` : ''}`,
  });
  show('menu');
  refreshMenu();
  if (v === 'again') {
    if (r.mode === 'igrisce') startCourse();
    else if (r.mode === 'dnevno') startDaily();
    else startAlternating(r.players.map(p => p.name));
  }
}

/* ===================================================================== */
/*  Načini                                                               */
/* ===================================================================== */

const myName = () => hub.profile?.nickname || 'Jaz';

function newRun(mode, holeIds, players, extra = {}) {
  return { t: Date.now(), mode, holes: holeIds, idx: 0, players, cards: players.map(() => holeIds.map(() => null)), results: [], ...extra };
}

async function confirmReplace() {
  const old = L.checkRun(S.load(K.run, null));
  if (!old || old.idx >= old.holes.length) return true;
  return ui.confirm('Začeto igrišče bo izgubljeno. Začnem novo?', { yes: 'Začni novo' });
}

async function startCourse() {
  if (!(await confirmReplace())) return;
  for (const k of Object.keys(runGhost)) delete runGhost[k];
  await startRun(newRun('igrisce', HOLES.map(h => h.id), [{ name: myName(), me: true }]));
}

async function startDaily() {
  if (!(await confirmReplace())) return;
  const { day, pick, st } = dailyInfo();
  const counting = !st.used;
  // prvi ZAČETI poskus dneva šteje: označimo ga takoj (osvežitev ali odhod ga ne ponovi)
  S.save(K.daily, { ...st, used: true });
  await startRun(newRun('dnevno', pick.holes, [{ name: myName(), me: true }], { daily: day, counting, mod: { id: pick.mod.id, name: pick.mod.name, mods: pick.mod.mods } }));
}

async function startAlternating(names) {
  if (!(await confirmReplace())) return;
  const players = names.map((n, i) => ({ name: String(n).slice(0, 20), me: i === 0 }));
  await startRun(newRun('izmenicno', HOLES.map(h => h.id), players));
}

async function startPractice(holeId) {
  run = null;
  practiceHole = holeId;
  try {
    await playHole(holeId, { players: [{ name: myName() }], mods: { practice: true } });
  } finally {
    practiceHole = null;
  }
  show('menu');
  refreshMenu();
}

/* ------------------------------------------------------------ izmenično: imena */

function renderPlayers(n) {
  const box = $('#mpNames');
  const old = [...box.querySelectorAll('input')].map(i => i.value);
  box.innerHTML = `<div class="mg3-player"><i style="background:${L.BALL_COLORS[0]}"></i>${ui.who(hub.profile || { nickname: myName() }, 'sm', { link: false })}</div>`
    + Array.from({ length: n - 1 }, (_, k) => `<div class="mg3-player"><i style="background:${L.BALL_COLORS[k + 1]}"></i>
      <input class="mg-input" maxlength="20" placeholder="Gost ${k + 1}" value="${esc(old[k] || '')}" aria-label="Vzdevek gosta ${k + 1}"></div>`).join('');
}
$('#mpCount').addEventListener('change', e => renderPlayers(+e.target.value));

/* ------------------------------------------------------------ gumbi */

$('#btnDaily').addEventListener('click', () => startDaily());
$('#btnAlt').addEventListener('click', () => {
  const inputs = [...$('#mpNames').querySelectorAll('input')];
  const names = [myName(), ...inputs.map((i, k) => i.value.trim() || `Gost ${k + 1}`)];
  startAlternating(names);
});
$('#btnPractice').addEventListener('click', () => startPractice($('#practiceSel').value));

// gumbi med igro
$('#btnPause').addEventListener('click', () => pauseMenu());
$('#btnMap').addEventListener('click', () => { bridge.send('map'); canvas.focus(); });
$('#btnUndo').addEventListener('click', () => { bridge.send(practiceHole ? 'undo' : 'recenter'); canvas.focus(); });
document.addEventListener('keydown', e => {
  if (!document.body.classList.contains('mg3-playing') || document.querySelector('.mg-modal-back')) return;
  if (e.key === 'p' || e.key === 'P') pauseMenu();
});

async function pauseMenu() {
  bridge.send('pause');
  zvok.setScena('igra', { tiho: true });
  const v = await ui.modal({
    title: 'Premor', dismissible: true,
    html: `<p class="mg-small mg-muted">${run ? 'Napredek igrišča je shranjen — lahko nadaljuješ tudi pozneje.' : 'Trening: neomejeno udarcev, ↺ ponovi udarec.'}</p>
      <div class="mg3-help"><b>Udarec:</b> primi kjerkoli in povleci nazaj, spusti za udarec (nazaj na začetek = preklic).<br>
      <b>Kamera:</b> dva prsta ali desni klik vrtita, razmik prstov ali kolešček približa (tudi Q/E) · ←/→ (Shift = fino) · preslednica drži za moč · 🗺️/Tab pogled od zgoraj.</div>`,
    actions: [{ label: 'Zapusti', value: 'exit' }, { label: 'Nadaljuj', value: 'go', kind: 'primary' }],
  });
  if (v === 'exit') {
    bridge.send('pause');
    abortHole?.();
    playing = false;
    run = null;
    practiceHole = null;
    show('menu');
    refreshMenu();
    return;
  }
  zvok.setScena('igra');
  bridge.send('resume');
  canvas.focus();
}

// Plast igre ob zapustitvi luknje ostane naložena; ob vrnitvi v meni Godot počiva (pause).
const observer = new MutationObserver(() => {
  if (!document.body.classList.contains('mg3-playing') && engineReady) bridge.send('pause');
});
observer.observe(document.body, { attributes: true, attributeFilter: ['class'] });

/* ===================================================================== */
/*  Zagon                                                                */
/* ===================================================================== */

renderPlayers(+$('#mpCount').value);
show('menu');
refreshMenu();
// Godot naložimo v ozadju takoj (prenos ~30 MB je največji del čakanja); igra se začne ob kliku.
if (!params.has('lazy')) setTimeout(() => ensureEngine({ background: true }).catch(() => {}), 300);

if (DEV_HOLE && HOLES[DEV_HOLE - 1]) {
  const id = HOLES[DEV_HOLE - 1].id;
  run = null;
  startPractice(id);
}
