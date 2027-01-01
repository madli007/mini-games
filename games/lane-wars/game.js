// LANE WARS — game.js: vstop (hub, meni, izbira težavnosti in zemljevida, kartica nasprotnika), zanka s pavzo in ×1/×2, konec igre z rezultati, potek kampanje in vodiča, oder za dvoboj.
// Naslov: ?ai=napadalec|zbiralec|stolpar&tezavnost=lahko|srednje|tezko začne takoj (še zemljevid=, ljudstvo=, njegovo=) · ?bitka=1-3 odpre list bitke · ?room=KODA vstopi v sobo dvoboja · #posnetek=KODA predvaja posnetek · ?debug=1 orodja za preizkušanje (v kampanji odklene vse in ničesar ne shrani). Oddaja v hub je do objave izklopljena (report.js).
import { hub, ui } from '../../shared/hub.js';
import { postaviMeni } from '../../shared/meni.js';
import * as S from '../../shared/storage.js';
import { ERAS, G, TPS } from './balance.js';
import { FACTIONS, FACTION_IDS } from './factions.js';
import { unitsOf } from './mods.js';
import { createState, step, hashState, pressure } from './sim.js';
import { check } from './commands.js';
import { createAi, PERSONAS, LEVELS } from './ai.js';
import { createView } from './render.js';
import { createBar } from './ui-bar.js';
import { sign, icon } from './sprites.js';
import { PAVZA, NAPREJ, zvok, znakLjudstva } from './znaki.js';
import { createAudio } from './audio.js';
import { skladba } from './glasba.js';
import { POSNETKI } from './sounds/index.js';
import { createMoments, nameOf } from './moments.js';
import { createHints } from './hints.js';
import { createTally, clock, advice } from './stats.js';
import { dailyOf, dailyScore } from './daily.js';
import { createTries, createCampaign, createTech, createLiga, createVodicZapis, startCloud } from './cloud.js';
import { tockeZa, sestevek, NAJVEC } from './liga.js';
import { isoWeek } from '../../shared/quests.js';
import { missionOf, missionOpts } from './missions.js';
import { current, starsOf, maskOf, unlocked, nextOf, easyOffered, achievements, record, stars, count } from './campaign.js';
import { ocisti, izberi as izberiVozlisce, modsOf, kajKupiti, celaVeja } from './tech.js';
import { zaslonDrevesa, gumbDrevesa } from './drevo.js';
import { zemljevid, listBitke, povzetekKampanje, createCilj, konecBitke } from './kampanja.js';
import { reportOf, reportDuel, prvic, send, LIVE } from './report.js';
import { createDvoboj } from './dvoboj.js';
import { snemaj, sestavi, createPosnetki } from './replay.js';
import { createPredvajalnik, deli } from './predvajalnik.js';
import { pogled, pogledDogodkov } from './pogled.js';
import { MAPS, mapOpts, laneName } from './maps.js';
import { vodicOpts, novVodic, preveri, sprejmi, createKartica } from './vodic.js';
import { odpriPrirocnik } from './prirocnik.js';
import { opremaIz } from './oprema.js';

const $ = (id) => document.getElementById(id), Q = new URLSearchParams(location.search), DEBUG = Q.get('debug') === '1';
const CATCH_UP = 10000;                              // po skritem zavihku nadoknadi največ toliko ms, nato počaka na igralca
const pickOf = (o, k, d) => (Object.hasOwn(o, k) ? k : d);
const NAKLJUCNO = 'nakljucno', TIPI = { [NAKLJUCNO]: { name: 'Naključno', desc: 'Kdo te čaka, izveš tik pred bojem.' }, ...PERSONAS };
const LJUDSTVA = { brez: { name: 'Brez', desc: 'Osnovne enote, brez prednosti in slabosti.' }, [NAKLJUCNO]: { name: 'Naključno', desc: 'Ljudstvo določi žreb tik pred bojem.' }, ...FACTIONS };
const odst = (v, d) => (Number.isFinite(v) ? Math.max(0, Math.min(100, v)) : d);      // glasnost v odstotkih
const saved = S.load('lane-wars:nastavitve', {}) || {};
const set = { level: pickOf(LEVELS, saved.level, 'lahko'), tip: pickOf(PERSONAS, saved.tip, NAKLJUCNO), ljudstvo: pickOf(LJUDSTVA, saved.ljudstvo, 'brez'), njegovo: pickOf(LJUDSTVA, saved.njegovo, 'brez'), muted: !!saved.muted, map: pickOf(MAPS, saved.map, 'ena'), speed: saved.speed === 2 ? 2 : 1, grafika: saved.grafika === 'klasicna' ? 'klasicna' : 'slike', hints: saved.hints !== false, zvok: saved.zvok === 'klasicni' ? 'klasicni' : 'posnetki', glasba: saved.glasba !== false, glasnostG: odst(saved.glasnostG, 60), glasnostU: odst(saved.glasnostU, 100), steze: !!saved.steze, poVodicu: !!saved.poVodicu, brezDrevesa: !!saved.brezDrevesa };      // steze = navodilo za izbiro steze je že videl, poVodicu = opravljen vodič je na tej napravi že izklopil namige
const store = () => S.save('lane-wars:nastavitve', { ...set, speed: Math.min(2, set.speed) });
const glasnosti = () => ({ ucinki: set.glasnostU / 100, glasba: set.glasba ? set.glasnostG / 100 : 0, vklop: set.zvok === 'posnetki' });
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const view = createView($('cv'), { calm, slike: () => set.grafika === 'slike', izberi: (l) => izberi(l) }), audio = createAudio(set.muted, { posnetki: POSNETKI, ...glasnosti() }), moments = createMoments({ banner: $('banner'), field: $('field'), feed: $('feed') }, audio);
let st = null, ai = null, pending = [], paused = true, acc = 0, lastT = 0, tally = createTally(), round = 0;
let peoples = [null, null];                                       // ljudstvi te partije [moje, njegovo], null = brez
let rival = null, intro = false, more = false;                     // rival = tip nasprotnika te partije, intro = kartica pred bojem je odprta, more = odprto »Več možnosti«
let ligaNapis = '';                                                // kaj je zadnji dvoboj prinesel v ligi tedna
let snemalnik = null, zadnji = '';                                 // snemalnik teče partije (ne v ozadju menija), zadnji = koda zadnjega posnetka dvoboja
let zunanji = null;                                                // partija, ki jo vodi nekdo drug (dvoboj); st je takrat pogled z moje strani
let lane = 0;                                                      // izbrana steza za nove enote in posebni napad
let kampanja = null, napredek = null, bitka = null, izbrana = null;   // kampanja = shramba, napredek = zadnji prebrani zapis, bitka = { m, easy, faction, mask } med bojem, izbrana = bitka na odprtem listu
let drevo = null, izbor = [], odprtoDrevo = null;                      // drevo = shramba, izbor = shranjena vozlišča, odprtoDrevo = kam vodi »nazaj«: 'meni', 'zemljevid' ali id bitke
const znanje = () => (DEBUG ? 75 : stars(napredek || {})), mojeDrevo = () => ocisti(izbor, znanje());      // z manj zvezdicami odpadejo vozlišča na koncu
const gumb = () => gumbDrevesa(drevo && mojeDrevo(), znanje(), set.brezDrevesa);
let vodic = null, zapisVodica = null;                               // vodic = stanje vodene partije (vodic.js), zapisVodica = shramba, ali je opravljen ali preskočen
let cloud = null, daily = null, tries = null;                      // daily = { …dailyOf, at: začetek poskusa, ki šteje (0 = vadba), score }; tries pride po prijavi v hub

for (const t of ['pointerdown', 'keydown']) addEventListener(t, audio.wake);

// ---------- ukazi in gumbi ----------
let msgT = 0;
function say(s, stay = false) { $('msg').textContent = s; $('msg').classList.add('on'); clearTimeout(msgT); if (!stay) msgT = setTimeout(() => $('msg').classList.remove('on'), 1300); }
function order(c) {
  if (!st || st.over || (zunanji ? zunanji.stoji() : paused && !vodic?.caka)) return;
  c.side = 0; if (c.t === 'train' || c.t === 'special') c.lane = lane;
  const why = vodic ? sprejmi(vodic, c, st) : check(st, c); if (vodic && !why && paused) { if (c.t === 'smith') bar.zapri(); paused = false; acc = 0; $('pause').disabled = false; kartica.pokazi(vodic, st); }
  if (why) { say(why); audio.play('ne'); } else { if (zunanji) zunanji.ukaz(c); else pending.push(c); if (c.t === 'train' || c.t === 'buySlot') audio.play('nakup'); else if (c.t === 'cancel') audio.play('klik'); }
}
/** Izbere stezo (dotik, zemljevidek, tipki ↑ in ↓); na eni stezi ne naredi ničesar. */
function izberi(l) {
  const n = st?.lanes.length || 1; if (n < 2 || l < 0 || l >= n) return;
  if (l !== lane) audio.play('klik'); lane = l; view.izbrana(l); $('cv').setAttribute('aria-label', `Bojišče, izbrana ${laneName(n, l)} steza`);
}
const playing = () => st && !st.over && !intro && !$('over').classList.contains('on') && !document.querySelector('.mg-modal');
function pause(on = !paused, text = 'Pavza') {
  if (!playing()) return;
  if (zunanji) return zunanji.prosiPavzo();
  if (vodic?.caka) return;
  paused = on; pauseIcon(); document.body.classList.toggle('lw-pavza', on);
  if (on) say(text, true); else $('msg').classList.remove('on');
}
const cilj = createCilj($('cilj'));
const bar = createBar({ order, keys: () => playing() && !zunanji?.imena, pause: () => pause(), steza: (d) => izberi(lane + d) });
const hints = createHints({ el: $('hint'), mark: bar.mark, finished() { set.hints = false; store(); } });
const kartica = createKartica({ el: $('vodic'), mark: bar.mark, preskoci() { zapisVodica?.set('preskocen'); cloud?.flush(); round++; menu(); } });
const prirocnik = () => odpriPrirocnik(ui, { doba: st?.sides[0].era || 0, pripravi: view.pripraviIkone });
$('odpriPr').onclick = prirocnik;
function pauseIcon() { if (!paused) document.body.classList.remove('lw-pavza'); $('pause').innerHTML = paused ? NAPREJ : PAVZA; $('pause').setAttribute('aria-label', paused ? 'Nadaljuj' : 'Pavza'); }
const labels = () => {
  $('speed').textContent = '×' + set.speed; $('speed').setAttribute('aria-label', `Hitrost igre ×${set.speed}`);
  $('sound').innerHTML = zvok(!set.muted); $('sound').setAttribute('aria-label', set.muted ? 'Vklopi zvok' : 'Izklopi zvok');
};
$('pause').onclick = () => pause();
$('speed').onclick = () => { set.speed = set.speed === 1 ? 2 : set.speed === 2 && DEBUG ? 4 : 1; labels(); store(); };
$('sound').onclick = () => { set.muted = audio.muted = !set.muted; labels(); store(); };
labels();

// ---------- zanka ----------
/** Glasba: meni ali doba strani, ki jo gledam; na pavzi in po koncu tišja, v skritem zavihku tiho. */
function zaigraj() {
  const meni = document.body.classList.contains('lw-menu'), s = skladba(meni, st.sides[0].era);
  audio.glasba(s.id, { naslednja: s.naslednja, tiho: !meni && (st.over || (zunanji ? zunanji.miruje() : paused && !intro && !vodic?.caka)), napeto: !meni && pressure(st.t) > 0, skrito: document.hidden });
}
document.addEventListener('visibilitychange', () => { if (st) zaigraj(); });
function frame(now) {
  requestAnimationFrame(frame);
  if (!st) return;
  zaigraj();
  const gone = now - lastT, dt = Math.min(CATCH_UP, gone); lastT = now;
  if (zunanji) { zunanji.tick(now); if (zunanji) { bar.update(st); view.draw(st, zunanji.part(), now); } return; }
  if (!paused && !st.over && now >= view.holdUntil()) {
    acc += dt * set.speed;
    let left = Math.floor(acc * TPS / 1000);
    acc -= left * 1000 / TPS;
    while (left-- > 0 && !st.over) {
      view.before(st);
      const cmds = pending.concat(ai.think(st)); pending = []; snemalnik?.ukazi(st.t + 1, cmds);
      const evs = step(st, cmds);
      tally.add(evs, st);
      if (vodic && preveri(vodic, st)) { left = 0; paused = true; acc = 0; $('pause').disabled = true; }
      if (left < 5) { view.events(evs, now); moments.react(evs, st); }                      // nadoknada zadnje korake pokaže, prejšnjih ne
    }
    bar.update(st); hints.update(st); if (bitka) cilj.update(bitka.m, st, tally, bitka.easy); if (vodic && !st.over) kartica.pokazi(vodic, st);
    if (st.over) { hints.stop(); settle(); const n = round; setTimeout(() => { if (n === round) finish(); }, calm ? 1200 : 2600); } else if (gone > CATCH_UP) pause(true, 'Igra te je počakala. Nadaljuj z ▶');
    if (DEBUG) debugInfo();
  }
  view.draw(st, st.over ? 1 : Math.min(1, acc * TPS / 1000), now, set.speed);
}

// ---------- oder: prikaz partije, ki jo vodi dvoboj ----------
const moj = (s) => (zunanji.obrni ? pogled(s) : s);
const oder = {
  /** z: { oprema: [moja, nasprotnikova] (equipped, kot ju vidim) ali null, obrni: gledam s strani 1, imena: [stran 0, 1] za gledalca ali null, nasprotnik: ime, ukaz(c), tick(now), part(), stoji(): ukazi ne veljajo, miruje(): čas stoji, prosiPavzo() } */
  odpri(z, s) {
    round++; zunanji = z; bitka = daily = null; koncajVodic(); view.oprema(z.oprema?.map(opremaIz)); intro = false; paused = false; pauseIcon(); hints.stop(); cilj.show(false); $('vs').classList.remove('on'); $('msg').classList.remove('on');
    document.body.classList.add('lw-dvoboj'); document.body.classList.toggle('lw-gledam', !!z.imena); moments.gledalec(z.imena); bar.gledalec(z.imena);
    $('meName').textContent = z.imena ? z.imena[0] : 'Ti'; $('foeName').textContent = z.imena ? z.imena[1] : z.nasprotnik; tally = createTally(); oder.nalozi(s); lane = 0; izberi(st.lanes.length >> 1); moments.reset(); screen(false);
  },
  /** Novo stanje brez prehoda: začetek ali posnetek. */
  nalozi(s) { st = moj(s); view.reset(); view.izbrana(lane); bar.reset(); bar.update(st); },
  pred(s) { view.before(moj(s)); },
  po(s, evs, pokazi) { st = moj(s); const e = zunanji.obrni ? pogledDogodkov(evs) : evs; tally.add(e, st); if (pokazi) { view.events(e, performance.now()); moments.react(e, st); } },
  vid: () => st,
  zapri() { if (!zunanji) return; zunanji = null; document.body.classList.remove('lw-dvoboj', 'lw-gledam'); moments.gledalec(null); bar.gledalec(null); $('meName').textContent = 'Ti'; start(null, { ozadje: true, takoj: true }); paused = true; },
};

// ---------- zasloni ----------
const screen = (on) => { $('over').classList.toggle('on', !!on); document.body.classList.toggle('lw-menu', on === 'menu'); if (on) document.body.classList.remove('lw-pavza'); };
const koncajVodic = () => { vodic = null; kartica.skrij(); $('pause').disabled = false; document.body.classList.remove('lw-vodic'); };
const mojaOprema = () => view.oprema([opremaIz(hub.profile?.equipped)]);
/** Naslikani liki se lahko še nalagajo: dokler velja alive(), zamenja klasične sličice v el z naslikanimi. */
function osvezuj(el, srcs, alive, tudi) {
  const id = setInterval(() => { if (!alive()) return clearInterval(id); tudi?.(); const all = el.querySelectorAll('img'); srcs().forEach((s, i) => { if (all[i] && all[i].src !== s) all[i].src = s; }); }, 250);
}
/** Kartica pred bojem: kdo je nasprotnik in kako igra. Boj začne gumb ali čas; v skritem zavihku počaka na gumb. */
function meet(then) {
  const P = PERSONAS[rival], E = ERAS[st.sides[1].era], units = unitsOf(st.sides[1]), run = round, el = $('vs'), [mine, his] = peoples;
  const novo = mine && (daily || set.ljudstvo === NAKLJUCNO);      // svoje ljudstvo pove samo, če ga ni izbral igralec
  const img = () => (rival === 'stolpar' ? [icon('tower', E.towers[0], 1)] : (rival === 'napadalec' ? [0] : [0, 1, 2]).map((n) => icon('unit', units[n], 1)));
  el.innerHTML = `<small>Nasprotnik</small><b>${P.name}</b><div>${img().map((s) => `<img src="${s}" alt="">`).join('')}</div><p>${P.desc}</p>${his ? `<p class="lj">${znakLjudstva(his)}<b>${FACTIONS[his].name}.</b> ${FACTIONS[his].desc}</p>` : ''}${novo ? `<p class="lj">Ti vodiš: ${znakLjudstva(mine)}<b>${FACTIONS[mine].name}</b></p>` : ''}${daily ? `<p class="mod"><b>${daily.mod.name}.</b> ${daily.mod.text}</p>` : ''}<button>V boj</button>`;
  const go = () => { if (!intro || run !== round) return; intro = false; el.classList.remove('on'); paused = false; acc = 0; pauseIcon(); then(); };
  intro = paused = true; pauseIcon(); el.classList.add('on'); el.querySelector('button').onclick = go; el.querySelector('button').focus({ preventScroll: true });
  osvezuj(el, img, () => intro && run === round, () => bar.update(st));
  setTimeout(() => { if (!document.hidden) go(); }, daily ? 7000 : 4500);
}
/** day: dnevni izziv tega dne; brez njega navadna partija. Naključni tip se izžreba v meniju, »Še enkrat« (again) ga obdrži. */
function start(day = null, { ozadje = false, again = false, takoj = false, boj = null, uci = false } = {}) {      // ozadje: partija je samo ozadje menija, takoj: brez kartice nasprotnika, boj: { m, easy, faction } bitka kampanje, uci: vodič
  store(); round++; koncajVodic(); mojaOprema();
  const seed = 1 + Math.floor(Math.random() * 1e6), run = round;
  daily = day ? { ...dailyOf(day), at: DEBUG ? 0 : tries.begin(day), score: 0 } : null;
  if (daily?.at) cloud?.flush();
  bitka = boj && { ...boj, mask: 0 };
  if (uci) { vodic = novVodic(); document.body.classList.add('lw-vodic'); }
  if (vodic) rival = 'napadalec'; else if (bitka) rival = bitka.m.foe.persona || 'napadalec'; else if (daily) rival = daily.persona; else if (set.tip !== NAKLJUCNO) rival = set.tip;
  else if (!again || !rival) { const drugi = Object.keys(PERSONAS).filter((k) => k !== rival); rival = drugi[Math.floor(Math.random() * drugi.length)]; }
  if (vodic) peoples = [null, null]; else if (bitka) peoples = [bitka.faction, bitka.m.foe.faction || null]; else if (daily) peoples = daily.factions || [null, null];
  else if (!again) peoples = [set.ljudstvo, set.njegovo].map((k) => (k === 'brez' ? null : k === NAKLJUCNO ? FACTION_IDS[Math.floor(Math.random() * FACTION_IDS.length)] : k));
  const tech = daily || set.brezDrevesa ? [] : modsOf(mojeDrevo());      // drevo velja samo zame, v dnevnem izzivu nikoli
  if (vodic) { st = createState(vodicOpts(seed)); ai = { think: () => [] }; }
  else if (bitka) { const { m } = bitka; st = createState(missionOpts(m, { seed, faction: bitka.faction, easy: bitka.easy, tech })); ai = m.foe.persona ? createAi(1, rival, m.foe.level, seed, m.foe.ai) : { think: () => [] }; }
  else { st = createState(daily ? daily.opts : mapOpts(set.map, { seed, ...(tech.length && { tech: [tech, []] }), ...(peoples.some(Boolean) && { factions: peoples }) })); ai = daily ? createAi(1, rival, daily.level, daily.seed) : createAi(1, rival, set.level, seed); }
  snemalnik = ozadje || vodic ? null : snemaj({ vrsta: bitka ? 'bitka' : daily ? 'dnevni' : 'ai', map: bitka || daily ? 'ena' : set.map, f: peoples.map((x) => x || null), seed, dan: daily?.day || '', bitka: bitka?.m.id || '', lahko: !!bitka?.easy, drevo: daily || set.brezDrevesa ? [] : mojeDrevo(), imena: [ime(), bitka && !bitka.m.foe.persona ? 'Valovi' : PERSONAS[rival].name] });
  pending = []; acc = 0; tally = createTally(); paused = false; pauseIcon(); $('msg').classList.remove('on');
  $('foeName').textContent = vodic ? 'Valovi' : bitka ? (bitka.m.foe.persona ? PERSONAS[rival].name : 'Valovi') : `${PERSONAS[rival].name} · ${daily ? 'dnevni' : LEVELS[set.level].name.toLowerCase()}`;
  view.reset(); lane = 0; izberi(st.lanes.length >> 1); moments.reset(); bar.reset(); screen(false); bar.update(st); hints.start(set.hints && !vodic); cilj.show(!!bitka); if (bitka) cilj.update(bitka.m, st, tally, bitka.easy);
  const first = st.lanes.length > 1 && !set.steze, navodilo = () => {
    if (!first) return;
    set.steze = true; store(); say('Dotakni se steze (ali\u00a0↑\u00a0↓): tja gredo nove enote in posebni napad.', true);
    setTimeout(() => { if (run === round && !paused) $('msg').classList.remove('on'); }, 7000);
  };
  if (ozadje || vodic) return; if (takoj || bitka) navodilo(); else meet(navodilo);
}
/** Takoj ob koncu: vpiše dnevni poskus in odda partijo (oddaja je do objave izklopljena). */
/** Shrani posnetek na napravo; posnetka, ki se ne ponovi enako, ni. */
const shrani = (p) => (p && !hub.device ? createPosnetki(hub.userId, S).dodaj(p) : '');
const ime = () => (hub.profile?.nickname || 'Igralec').slice(0, 24);
/** Vodič je pri koncu: brez partije, XP in nalog; zapiše se, izklopi namige in odklene dosežek. */
function opraviVodic() {
  kartica.skrij(); zapisVodica?.set('opravljen'); cloud?.flush(); set.hints = false; set.poVodicu = true; store();
  if (!DEBUG && !hub.device) hub.unlock('vajenec');
}
async function konecVodica() {
  moments.finale(0);
  const v = await ui.modal({ title: 'Vodič je opravljen', dismissible: false, html: `<p>Znaš vse, kar potrebuješ: pravi razred proti pravemu nasprotniku, stolp na bazi, nova doba, posebni napad in kovačnica.</p><p>Številke vseh enot so v <b>Priročniku</b>, v meniju in na pavzi.</p>`,
    actions: [{ label: 'Meni', value: 'meni' }, { label: 'Kampanja', value: 'kampanja' }, { label: 'Proti AI', value: 'ai', kind: 'primary' }] });
  if (v === 'ai') start(); else { menu(); if (v === 'kampanja') odpriZemljevid(); }
}
let earned = 0;   // XP te partije za zaslon ob koncu (profile.xp je seštevek vseh)
function settle() {
  if (vodic) return opraviVodic();
  let counts = false; shrani(snemalnik?.koncaj(st)); snemalnik = null;
  if (daily) { daily.score = dailyScore(st); counts = daily.counted = !!tries?.finish(daily.day, daily.at, daily.score); if (counts) cloud?.flush(); }
  earned = 0;
  if (bitka) {
    const { m, easy } = bitka, prej = maskOf(napredek || {}, m.id); bitka.mask = starsOf(m, st, tally, easy);
    napredek = DEBUG || !kampanja ? record(napredek || {}, m.id, bitka.mask, st.t, easy) : kampanja.record(m.id, bitka.mask, st.t, easy); bitka.novo = count(maskOf(napredek, m.id)) - count(prej); if (!DEBUG) cloud?.flush();
    if (DEBUG) return;
    const r = reportOf(st, tally, easy ? 'lahko' : m.foe.level || 'lahko', null, 0, { mask: bitka.mask, all: maskOf(napredek, m.id), ach: bitka.mask ? achievements(napredek) : [] }); earned = r.xp; send(hub, r); return;
  }
  if (!DEBUG) { const r = reportOf(st, tally, daily ? daily.level : set.level, daily && { day: daily.day, score: daily.score, counts }, daily?.era || 0); earned = r.xp; send(hub, r); }
}
/** Meni, dokler je na zaslonu: stanja načinov se vpišejo, ko se naložijo. */
let zacetek = null;
const points = (n) => `${n.toLocaleString('sl')} točk`;
function drawDaily() {
  const el = $('daily'); if (!el) return;
  if (!tries) { el.innerHTML = '<h2>Dnevni izziv</h2><p class="hint">Nalagam …</p>'; return; }
  const day = hub.dailySeed(), d = dailyOf(day), t = tries.get(day);
  zacetek?.stanje('dnevni', t ? 'danes odigrano' : 'prvi poskus šteje', !t);
  el.innerHTML = `<h2>Dnevni izziv</h2><p><b>${d.mod.name}.</b> ${d.mod.text} Velja za oba.</p><p class="hint">${PERSONAS[d.persona].name} · ${LEVELS[d.level].name.toLowerCase()} · začetek: ${ERAS[d.era].name.toLowerCase()} · zemljevid: ${MAPS[d.map].name}.${d.factions ? ` Ti: ${FACTIONS[d.factions[0]].name}, on: ${FACTIONS[d.factions[1]].name}.` : ''} ${!t ? 'Šteje samo prvi poskus, porabi se ob začetku.' : t.done ? `Današnji poskus: <b>${points(t.score)}</b>.` : 'Današnji poskus je porabljen, ni bil dokončan.'}</p>
    <button class="go" data-daily="${day}">${t ? 'Ponovi za trening' : 'Začni dnevni izziv'}</button><div id="board"></div>`;
  if (LIVE) ui.leaderboard($('board'), { tabs: [{ label: 'Danes', seed: day }], title: '', limit: 5, format: points });
}
const list = (o) => Object.entries(o).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${nameOf(k).toLowerCase()} ${n}`).join(', ') || '—';
const opts = (o, kind) => `<div class="opts" data-n="${Object.keys(o).length}">${Object.entries(o).map(([k, a]) => `<button data-${kind}="${k}" aria-pressed="${set[kind] === k}">${a.name}</button>`).join('')}</div><p class="hint">${o[set[kind]].desc}</p>`;
/** Kartica izbranega ljudstva: slog, prednosti, slabost in njegovih pet enot. */
const ljudstvo = (id, side) => { const F = FACTIONS[id]; return `<div class="ljudstvo" style="--l:${F.color}" data-lj="${side}"><p>${znakLjudstva(id)}<b>${F.name}.</b> ${F.desc}</p><ul>${F.plus.map((x) => `<li class="plus">${x}</li>`).join('')}<li class="minus">${F.minus}</li></ul><div>${F.own.map((u) => `<figure><img src="${icon('unit', u, side)}" alt=""><figcaption>${nameOf(u)}</figcaption></figure>`).join('')}</div></div>`; };
const izbiraLjudstva = (kind, side) => (FACTIONS[set[kind]] ? opts(LJUDSTVA, kind).replace(/<p class="hint">.*$/, '') + ljudstvo(set[kind], side) : opts(LJUDSTVA, kind));
/** Izbire, ki niso privzete, se vidijo tudi ob zaprtem »Več možnosti«. */
const povzetek = () => [set.ljudstvo !== 'brez' && 'ti: ' + LJUDSTVA[set.ljudstvo].name, set.njegovo !== 'brez' && 'on: ' + LJUDSTVA[set.njegovo].name, set.tip !== NAKLJUCNO && 'nasprotnik: ' + PERSONAS[set.tip].name.toLowerCase(), set.brezDrevesa && mojeDrevo().length > 0 && 'brez drevesa'].filter(Boolean).join(' · ');
/** Kartice ljudstev na odprtem zaslonu dobijo naslikane enote, ko se naložijo. */
function slikeLjudstev() {
  for (const el of $('card').querySelectorAll('.ljudstvo')) {
    const side = +el.dataset.lj, F = FACTIONS[side ? set.njegovo : set.ljudstvo]; view.pripraviIkone(F.own);
    osvezuj(el, () => F.own.map((u) => icon('unit', u, side)), () => el.isConnected);
  }
}
const nastavitveZvoka = () => `<fieldset class="zvok"><legend>Zvok</legend>
    <label><input type="checkbox" data-zvok="glasba" ${set.glasba ? 'checked' : ''}> Glasba <input type="range" min="0" max="100" step="5" value="${set.glasnostG}" data-zvok="glasnostG" aria-label="Glasnost glasbe" ${set.glasba ? '' : 'disabled'}></label>
    <label>Učinki <input type="range" min="0" max="100" step="5" value="${set.glasnostU}" data-zvok="glasnostU" aria-label="Glasnost učinkov"></label>
    <label>Zvok učinkov <select data-zvok="zvok"><option value="posnetki">posnetki</option><option value="klasicni" ${set.zvok === 'klasicni' ? 'selected' : ''}>klasični</option></select></label></fieldset>`;
/** Sprememba v razdelku Zvok; ob učinkih zaigra vzorec. */
function nastaviZvok(e) {
  const k = e.target.dataset.zvok; if (!k) return;
  set[k] = k === 'glasba' ? e.target.checked : k === 'zvok' ? e.target.value : +e.target.value; audio.nastavi(glasnosti());
  if (k === 'glasba') $('card').querySelector('[data-zvok="glasnostG"]').disabled = !set.glasba;
  if (e.type === 'change') { store(); if (k === 'glasnostU' || k === 'zvok') audio.play('udarec', 0, 1); }
}
$('card').addEventListener('input', nastaviZvok); $('card').addEventListener('change', nastaviZvok);
/** Vodič in priročnik v meniju; vodič se ponudi samo, kdor še ni ničesar odigral ali odločil. */
const pomoc = () => (zapisVodica && napredek && !zapisVodica.get() && !stars(napredek) && set.hints ? '<p><b>Prvič tu?</b> Kratka vodena partija pokaže, kako se igra.</p><button class="go" data-vodic="1">Začni vodič</button><button data-brez-vodica="1">Ne zdaj</button>' : '<button data-vodic="1">Vodič</button><button data-prirocnik="1">Priročnik</button>');
const osveziPomoc = () => { if ($('pomoc')) $('pomoc').innerHTML = pomoc(); };
function menu() {
  izbrana = odprtoDrevo = null; cilj.show(false); $('card').classList.remove('siroka');
  hints.stop(); koncajVodic(); paused = true; $('msg').classList.remove('on');
  $('card').innerHTML = `<div class="mg-card mg-card--glow mg-cover"><span class="mg-cover__icon">🏹</span><h1 class="mg-title">Lane wars skozi dobe</h1>
    <p>Podri nasprotnikovo bazo. Enote korakajo in se bijejo same, ti izbiraš, <b>koga</b> poslati, <b>kdaj</b> varčevati in kdaj sprožiti posebni napad.</p>
    <p>${sign('pehota')} pehota premaga ${sign('oklep')} oklep, ta ${sign('strelec')} strelca, strelec pa pehoto.</p></div><div id="pomoc">${pomoc()}</div>
    <div id="nacini"></div>${gumb()}<div class="set" id="daily" hidden></div>
    <div class="set" id="pBoti" hidden><h2>Težavnost</h2>${opts(LEVELS, 'level')}<h2>Zemljevid</h2>${opts(MAPS, 'map')}<button class="go" data-go="1">Začni</button>
    <details ${more ? 'open' : ''}><summary>Več možnosti<span>${povzetek()}</span></summary><h2>Tvoje ljudstvo</h2>${izbiraLjudstva('ljudstvo', 0)}<h2>Nasprotnikovo ljudstvo</h2>${izbiraLjudstva('njegovo', 1)}<h2>Način igre nasprotnika</h2>${opts(TIPI, 'tip')}
    <label><input type="checkbox" id="hints" ${set.hints ? 'checked' : ''}> Pokaži namige v naslednji partiji</label>
    <label><input type="checkbox" data-brez="1" ${set.brezDrevesa ? 'checked' : ''}> Igraj brez drevesa znanja</label>
    <label>Grafika: <select id="grafika"><option value="slike">slike</option><option value="klasicna" ${set.grafika === 'klasicna' ? 'selected' : ''}>klasična</option></select></label><button data-posnetki="1">Posnetki partij</button></details></div>
    <div class="set splosno">${nastavitveZvoka()}
    <p class="hint">Stezo premikaš z vlečenjem, dvojni dotik spet sledi boju. Dolg pritisk ali desni klik na enoto pokaže podatke. Pri več stezah z dotikom izbereš, kam gredo nove enote. Tipke: 1–4 enote, ↑ ↓ steza, Q W E stolpi, Z X C kovačnica, M rudnik, R nova doba, preslednica posebni napad, P pavza.</p></div>`;
  const bitkaZdaj = () => napredek && current(napredek);
  zacetek = postaviMeni($('nacini'), {
    igraj: { opis: `Kampanja: ${povzetekKampanje(napredek)}`, klik: () => { const m = bitkaZdaj(); if (m) odpriBitko(m.id); else odpriZemljevid(); } },
    nacini: [
      { nacin: 'dnevni', opis: 'Danes isti nasprotnik in pravilo za vse.', panel: $('daily') },
      { nacin: 'kampanja', ime: 'Zemljevid kampanje', opis: 'Izberi bitko, ponovi že dobljene za več zvezdic.', klik: () => odpriZemljevid() },
      { nacin: 'boti', ime: 'Proti računalniku', opis: 'Izberi težavnost, zemljevid in ljudstvo.', panel: $('pBoti') },
      { nacin: 'prijatelji', opis: 'Dvoboj, vsak na svoji napravi.', klik: () => dvoboj.vstop() },
    ],
  });
  slikeLjudstev();
  drawDaily(); screen('menu'); $('card').querySelector('.mg-igraj').focus({ preventScroll: true });
}
/** Zemljevid kampanje; na = id bitke, h kateri se pomakne (sicer prva nedobljena). */
function odpriZemljevid(na) {
  if (!napredek) return say('Nalagam napredek …');
  hints.stop(); paused = true; izbrana = odprtoDrevo = null; $('msg').classList.remove('on'); cilj.show(false);
  $('card').classList.add('siroka'); $('card').innerHTML = zemljevid(napredek, DEBUG, gumb()); screen('menu'); $('card').scrollTop = 0;
  const b = (na && $('card').querySelector(`[data-bitka="${na}"]`)) || $('card').querySelector('.zdaj'); if (b) { b.focus({ preventScroll: true }); if (b.closest('section').dataset.doba !== '0') b.scrollIntoView({ block: 'center' }); }
}
/** Drevo znanja; od = kam vodi »nazaj«: 'meni', 'zemljevid' ali id bitke. */
function odpriDrevo(od) {
  if (!drevo) return say('Nalagam napredek …');
  hints.stop(); paused = true; izbrana = null; odprtoDrevo = od; $('msg').classList.remove('on'); cilj.show(false);
  $('card').classList.add('siroka'); $('card').innerHTML = zaslonDrevesa(mojeDrevo(), znanje(), set.brezDrevesa, od === 'meni' ? 'Meni' : 'Zemljevid'); screen('menu');
}
/** Shrani izbiro in osveži zaslon na istem mestu. */
function shraniDrevo(v, fokus) {
  izbor = v; if (!DEBUG) { drevo.set(v); if (celaVeja(v)) hub.unlock('ucenjak'); }
  const y = $('card').scrollTop; odpriDrevo(odprtoDrevo); $('card').scrollTop = y; $('card').querySelector(fokus)?.focus({ preventScroll: true });
}
function odpriBitko(id) {
  const m = missionOf(id); if (!m || !napredek || (!DEBUG && !unlocked(napredek, id))) return odpriZemljevid();
  hints.stop(); paused = true; izbrana = m; if (set.ljudstvo === NAKLJUCNO) set.ljudstvo = 'brez'; $('msg').classList.remove('on'); cilj.show(false);
  const { [NAKLJUCNO]: _, ...brezZreba } = LJUDSTVA;
  $('card').classList.remove('siroka'); $('card').innerHTML = listBitke(m, napredek, FACTIONS[set.ljudstvo] ? opts(brezZreba, 'ljudstvo').replace(/<p class="hint">.*$/, '') + ljudstvo(set.ljudstvo, 0) : opts(brezZreba, 'ljudstvo'), mojeDrevo().length ? ` Drevo znanja: ${set.brezDrevesa ? 'izklopljeno' : 'velja'}.` : '');
  slikeLjudstev(); screen('menu'); $('card').scrollTop = 0; $('card').querySelector('.go').focus({ preventScroll: true });
}
const vBoj = (m, easy) => start(null, { boj: { m, easy, faction: FACTIONS[set.ljudstvo] ? set.ljudstvo : null } });
async function konecKampanje() {
  const { m, easy, mask } = bitka, next = mask ? nextOf(m.id) : null, lazje = !mask && !easy && easyOffered(napredek, m.id), uci = bitka.novo > 0 && kajKupiti(mojeDrevo(), znanje()), w = mask ? 0 : 1, me = st.sides[0], best = tally.best();
  moments.finale(w);
  const v = await ui.modal({
    title: `${mask ? 'Zmaga!' : 'Poraz'} · ${m.name}`, wide: true, dismissible: false,
    html: `${konecBitke(m, st, mask, maskOf(napredek, m.id), easy, bitka.novo)}${mask ? '' : `<p class="lw-tip"><b>Za naslednjič</b>${advice(tally, me)}</p>`}${lazje ? '<p class="mg-center">Lahko poskusiš tudi lažje: z več zlata in trdnejšo bazo.</p>' : ''}
      ${best ? `<div class="lw-best"><img src="${icon('unit', best.u)}" alt=""><span>Najkoristnejša enota<b>${nameOf(best.u)}</b>poslanih ${tally.sent[best.u] || 0}, vrednost zadetkov ${best.worth}</span></div>` : ''}
      <p class="mg-center">Čas ${clock(st.t)} · ubojev ${me.stats.kills} · izgub ${me.stats.lost}${earned ? ` · <b>+${earned} XP</b>` : ''}</p>`,
    actions: [{ label: 'Zemljevid', value: 'zemljevid' }, ...(uci ? [{ label: 'Drevo', value: 'drevo' }] : []), { label: 'Še enkrat', value: 'again', ...(!next && !lazje && { kind: 'primary' }) }, ...(lazje ? [{ label: 'Lažje', value: 'lazje', kind: 'primary' }] : []), ...(next ? [{ label: 'Naslednja', value: 'next', kind: 'primary' }] : [])],
  });
  if (v === 'again') vBoj(m, easy); else if (v === 'lazje') vBoj(m, true); else if (v === 'next') odpriBitko(next.id); else if (v === 'drevo') { odpriDrevo(m.id); $('card').scrollTop = 0; } else odpriZemljevid(m.id);
}
async function finish() {
  if (vodic) return konecVodica();
  if (bitka) return konecKampanje();
  const [me, foe] = st.sides, a = me.stats, b = foe.stats, w = st.winner, best = tally.best(), ai2 = $('foeName').textContent;
  const row = (n, x, y) => `<tr><td>${n}</td><td>${x}</td><td>${y}</td></tr>`;
  const invested = (s) => `${Object.values(s.smith).reduce((x, y) => x + y, 0)} · ${s.mine}`;
  moments.finale(w);
  const mine = { id: 'jaz', nickname: 'Ti', ...hub.profile, xp: earned, scoreText: `${a.kills} ${a.kills === 1 ? 'uboj' : 'ubojev'}` }, his = { id: 'ai', nickname: ai2, avatar: { emoji: '🤖', color: '#7f1b15' }, scoreText: `${b.kills} ${b.kills === 1 ? 'uboj' : 'ubojev'}` };
  const v = await ui.results(w === 1 ? [his, mine] : [mine, his], {
    title: `${w === 0 ? 'Zmaga!' : w === 1 ? 'Poraz' : 'Neodločeno'} · ${clock(st.t)}`, exit: 'Drug nasprotnik',
    extraHtml: `<p class="mg-center">${st.reason === 'cas' ? 'Čas je potekel, odloča delež baze.' : w === 0 ? 'Nasprotnikova baza je padla.' : 'Tvoja baza je padla.'}</p>
      ${daily ? `<p class="mg-center"><b>${points(daily.score)}</b> · ${daily.counted ? 'današnji poskus, ki šteje' : 'trening, ne šteje'}</p>` : ''}
      ${w === 1 ? `<p class="lw-tip"><b>Za naslednjič</b>${advice(tally, me)}</p>` : ''}
      ${best ? `<div class="lw-best"><img src="${icon('unit', best.u)}" alt=""><span>Najkoristnejša enota<b>${nameOf(best.u)}</b>poslanih ${tally.sent[best.u] || 0}, vrednost zadetkov ${best.worth}</span></div>` : ''}
      <table class="lw-end"><tr><th></th><th>Ti</th><th>On</th></tr>${peoples.some(Boolean) ? row('Ljudstvo', ...peoples.map((k) => (k ? FACTIONS[k].name : '—'))) : ''}${row('Doba', ERAS[me.era].name, ERAS[foe.era].name)}${row('Uboji', a.kills, b.kills)}${row('Škoda bazi', a.baseDmg, b.baseDmg)}${st.flag ? row('Zastava', clock(tally.held[0]), clock(tally.held[1])) : ''}${row('Porabljeno zlato', a.spent, b.spent)}${row('Kovačnica · rudnik', invested(me), invested(foe))}${row('Posebni napadi', a.specials, b.specials)}</table>
      <p><b>Poslal si:</b> ${list(tally.sent)}</p><p><b>Tvoje enote so padle zaradi:</b> ${list(tally.causes)}</p>`,
  });
  if (v === 'again') start(daily?.day, { again: true }); else if (v === 'exit') menu();
}
/** Vodič, opravljen na drugi napravi, tudi tu enkrat izklopi namige. */
function poVodicu() { if (zapisVodica.get() !== 'opravljen' || set.poVodicu) return; set.poVodicu = true; set.hints = false; store(); if ($('hints')) $('hints').checked = false; osveziPomoc(); }
const osveziGumb = () => { const b = $('card').querySelector('.drevo-gumb'); if (b) b.outerHTML = gumb(); };
$('card').addEventListener('click', (e) => {
  const b = e.target.closest('button'), s = e.target.closest('summary'); if (s) { more = !s.parentElement.open; return; } if (!b) return;
  if (b.dataset.vodic) { b.blur(); start(null, { uci: true }); }
  else if (b.dataset.prirocnik) prirocnik();
  else if (b.dataset.brezVodica) { zapisVodica.set('preskocen'); cloud?.flush(); osveziPomoc(); $('pomoc').firstChild.focus(); }
  else if (b.dataset.dvoboj) dvoboj.vstop();
  else if (b.dataset.posnetki) predvajalnik.seznam();
  else if (b.dataset.deli) deli(zadnji);
  else if (b.dataset.kampanja || b.dataset.zemljevid) odpriZemljevid(izbrana?.id);
  else if (b.dataset.drevo) { odpriDrevo($('card').querySelector('.kamp') ? 'zemljevid' : 'meni'); $('card').scrollTop = 0; $('card').querySelector('.nazaj').focus({ preventScroll: true }); }
  else if (b.dataset.nazaj) { if (odprtoDrevo === 'meni') menu(); else odpriZemljevid(odprtoDrevo === 'zemljevid' ? undefined : odprtoDrevo); }
  else if (b.dataset.vozlisce) { const prej = mojeDrevo(), v = izberiVozlisce(prej, b.dataset.vozlisce, znanje()); if (v !== prej) { audio.play('nakup'); shraniDrevo(v, `[data-vozlisce="${b.dataset.vozlisce}"]`); } }
  else if (b.dataset.ponastavi) { audio.play('klik'); shraniDrevo([], '.nazaj'); }
  else if (b.dataset.meni) menu();
  else if (b.dataset.bitka) odpriBitko(b.dataset.bitka);
  else if (b.dataset.boj) { b.blur(); vBoj(izbrana, b.dataset.boj === '2'); }
  else if (b.dataset.go) { if (!drevo && performance.now() < 6000) return void setTimeout(() => b.isConnected && b.click(), 200); b.blur(); start(); }      // drevo se še nalaga: počaka, a brez povezave ne zadrži igre
  else if (b.dataset.daily) { b.blur(); start(hub.dailySeed()); }
  else for (const k of ['level', 'tip', 'map', 'ljudstvo', 'njegovo']) if (b.dataset[k]) { set[k] = b.dataset[k]; store(); const y = $('card').scrollTop; if (izbrana) odpriBitko(izbrana.id); else menu(); $('card').scrollTop = y; $('card').querySelector(`[data-${k}="${set[k]}"]`).focus({ preventScroll: true }); }
});
$('card').addEventListener('change', (e) => { if (e.target.dataset.brez) { set.brezDrevesa = e.target.checked; store(); $('card').querySelector('.drevo')?.classList.toggle('brez', set.brezDrevesa); if (!odprtoDrevo) { osveziGumb(); $('card').querySelector('summary span').textContent = povzetek(); } } else if (e.target.id === 'hints') { set.hints = e.target.checked; store(); } else if (e.target.id === 'grafika') { set.grafika = e.target.value; store(); view.osvezi(); } });

// ---------- dvoboj ----------
const teden = () => isoWeek(hub.dailySeed());
function risiLigo() {
  const el = $('liga'); if (!el || !LIVE) return;
  const l = createLiga(hub.userId).get(teden());
  el.innerHTML = `<h2>Liga tedna</h2><p>Zmaga 3 točke, odigran poraz ali neodločeno 1, predaja 0. Šteje prvih ${NAJVEC} dvobojev v tednu.${l.length ? ` Do zdaj: <b>${l.length} od ${NAJVEC}</b>, seštevek ${sestevek(l)}.` : ''}</p><div></div>`;
  ui.leaderboard(el.lastChild, { tabs: [{ label: 'Ta teden', seed: 'liga:' + teden() }], title: '', limit: 10, format: (n) => `${n} ${n % 100 === 1 ? 'točka' : n % 100 === 2 ? 'točki' : [3, 4].includes(n % 100) ? 'točke' : 'točk'}` });
}
/** Končan dvoboj (niz) vpiše v ligo in odda nov seštevek; vsak dvoboj samo enkrat. */
function vLigo({ id, zmaga, predaja }) {
  if (DEBUG || hub.device) return; const t = teden(), l = createLiga(hub.userId).dodaj(t, id, tockeZa({ zmaga, predaja })); if (!l) return;
  cloud?.flush(); const n = sestevek(l); ligaNapis = `<p class="hint">Liga tedna: +${tockeZa({ zmaga, predaja })}, seštevek ${n} (${l.length} od ${NAJVEC} dvobojev).</p>`;
  if (n) hub.submitScore(n, { seed: 'liga:' + t, meta: { dvobojev: l.length } });
}
const dvoboj = createDvoboj({
  oder, card: $('card'), zaslon: screen, meni: menu, prirocnik, kartica: (f) => ljudstvo(f, 0),
  slike() { for (const e of $('card').querySelectorAll('.ljudstvo')) { const F = Object.values(FACTIONS).find((x) => x.name + '.' === e.querySelector('b').textContent); if (!F) continue; view.pripraviIkone(F.own); osvezuj(e, () => F.own.map((u) => icon('unit', u, 0)), () => e.isConnected); } },
  /** Odda partijo enkrat (tudi po osvežitvi) in vrne XP; naprava (TV) in ?debug=1 nič. */
  porocaj(vid, { id, ...r }) { moments.finale(r.zmaga ? 0 : 1); if (DEBUG || hub.device || !prvic(S, hub.userId, id)) return 0; const p = reportDuel(vid, r); send(hub, p); return p.xp; },
  dodatki: () => '<button data-posnetki="1">Posnetki</button><div id="liga"></div>', poVstopu: risiLigo, konecNiza: vLigo,
  konec(s, m) { zadnji = ligaNapis = ''; if (s.side >= 0) zadnji = shrani(sestavi({ vrsta: 'dvoboj', map: m.map, f: m.f, seed: m.seed, imena: m.igralci.map((p) => String(p.nickname || '').slice(0, 24)), stran: s.side }, s.client.log, s.st)); },
  poPartiji: () => ligaNapis + (zadnji ? '<button data-deli="1">Deli posnetek</button>' : ''),
});
const predvajalnik = createPredvajalnik({ oder, card: $('card'), zaslon: screen, meni: menu, plosca: $('pred'), posnetki: () => createPosnetki(hub.userId, S), oprema: () => hub.profile?.equipped, ogledan() { if (!DEBUG) hub.unlock('reziser'); } });
addEventListener('hashchange', () => { if (!dvoboj.vSobi) predvajalnik.izNaslova(); });

// ---------- ?debug=1 ----------
let info = null;
function debugInfo() {
  info.textContent = `t ${st.t} · seme ${st.seed} · hash ${hashState(st)}\n` + st.sides.map((s, i) => `${i ? 'on' : 'ti'}: doba ${s.era + 1}, 🪙 ${Math.floor(s.gold / G)}, ✨ ${Math.floor(s.xp / G)}, enot ${s.units.length}, vrsta ${s.queue.length}, stolpi ${s.towers.map((w) => w?.k || '–').join(' ')}`).join('\n');
}
if (DEBUG) {
  const add = (name, f) => { const b = document.createElement('button'); b.textContent = name; b.onclick = () => { if (st && !st.over) f(); b.blur(); }; $('debug').append(b); };
  const evolve = (side) => { const s = st.sides[side], next = ERAS[s.era].next; if (next) { s.xp = Math.max(s.xp, next * G); pending.push({ t: 'evolve', side }); } };
  add('×4', () => { set.speed = 4; labels(); }); add('+1000 🪙', () => { st.sides[0].gold += 1000 * G; }); add('Doba', () => evolve(0)); add('Njegova doba', () => evolve(1)); add('Napad', () => { st.sides[0].specialAt = -1e6; });
  add('Stanje', () => console.log(JSON.stringify(st)));
  info = document.createElement('pre'); $('debug').append(info); $('debug').classList.add('on');
  window.LW = { get st() { return st; }, order, audio, view, dvoboj, predvajalnik };
}

// ---------- vstop ----------
set.map = pickOf(MAPS, Q.get('zemljevid'), set.map);
const direct = Object.hasOwn(PERSONAS, Q.get('ai') || '');
for (const k of ['ljudstvo', 'njegovo']) set[k] = pickOf(LJUDSTVA, Q.get(k), set[k]);
if (direct) { set.tip = Q.get('ai'); set.level = pickOf(LEVELS, Q.get('tezavnost'), set.level); }
start(null, { ozadje: !direct, takoj: true });
if (!direct) { paused = true; menu(); }
requestAnimationFrame((t) => { lastT = t; frame(t); });
await hub.init({ gameId: 'lane-wars', requireProfile: false }); if (!zunanji) mojaOprema();
if (hub.roomFromUrl()) dvoboj.pridruzi(hub.roomFromUrl()); else predvajalnik.izNaslova();                     // povezava v sobo ali osvežitev sredi dvoboja
cloud = startCloud(hub, () => { if (kampanja) napredek = kampanja.get(); if (zapisVodica) poVodicu(); if (drevo && !DEBUG) { izbor = drevo.get(); if (odprtoDrevo) odpriDrevo(odprtoDrevo); else osveziGumb(); } });
await cloud.ready;                                   // najprej poskusi z drugih naprav
tries = createTries(hub.userId); drawDaily();
kampanja = createCampaign(hub.userId); napredek = kampanja.get();
zapisVodica = createVodicZapis(hub.userId); poVodicu(); osveziPomoc();
drevo = createTech(hub.userId); izbor = drevo.get(); osveziGumb();
zacetek?.igraj({ opis: `Kampanja: ${povzetekKampanje(napredek)}` });
if (missionOf(Q.get('bitka'))) odpriBitko(Q.get('bitka'));
ui.header({ title: 'Lane wars', parent: document.body });
