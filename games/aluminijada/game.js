/* ALUMINIJADA — game.js: vstop — meni (play/meni.js), prvi obisk (play/uvod.js), začetek tekme ali vadbe, nagrade (play/nagrade.js). V hub ne pošlje ničesar, dokler igra v games.json ni "live".
   URL: ?debug=1 drsniki, trki, preskok poteze; ?debug=1&misija=2-3 odpre misijo brez zapisa napredka; ?debug=1&dan=2026-12-31 dnevni izziv drugega dne; ?nagrade=1 oddaja nagrad še pred objavo (preizkus z ?offline=1); ?offline=1; ?preizkus=1 karta iz urejevalnika; ?room=KODA; ?zamik=ms&izguba=% slabo omrežje za preizkus sobe. */
import { hub, ui } from '../../shared/hub.js';
import * as S from '../../shared/storage.js';
import { cloudSync, merge } from '../../shared/progress.js';
import { B, B0 } from './data/balance.js';
import { KAKOVOST } from './view/kakovost.js';
import { opremaOd } from './view/oprema.js';
import { Meni } from './play/meni.js';
import { Kampanja } from './play/kampanja.js';
import { Napredek } from './play/napredek.js';
import { Dnevni, ZapisDnevnih } from './play/dnevni.js';
import { Izzivi } from './play/izzivi.js';
import { Naloge } from './play/naloge.js';
import { drugo, nakljucna, spremenljiva } from './play/karta.js';
import { izberiKarto, veljavne } from './play/nastavitve.js';
import { unitCounts } from './engine/state.js';
import { beri, dodajLastno, oznaka, register } from './data/maps/index.js';
import { jeOznakaLastne } from './engine/lastna.js';
import { Skupnost, naloziIzbrane } from './play/skupnost.js';
import { createSoba } from './net/soba.js';
import { slaboOmrezje } from './net/ura.js';
import { Dnevnik } from './play/dnevnik.js';
import { glasba, PRIVZETO } from './view/glasba.js';
import { createNagrade, kljucDnevnika, kljucStat, kljucUvoda, nagradaDnevnega, nagradaNaloge, preveriStat } from './play/nagrade.js';
import { besedilo, KORAKI, pojasnilo, prvaTekma, Uvod, uvodnaTekma } from './play/uvod.js';

const $ = s => document.querySelector(s), Q = new URLSearchParams(location.search), DEBUG = Q.has('debug'), OBJAVA = 'aluminijada:objavljena';
const dotik = () => $('#play').classList.contains('is-touch') || matchMedia('(pointer: coarse)').matches;
await hub.init({ gameId: 'aluminijada' });
ui.header({ title: 'Aluminijada' });
naloziIzbrane();

const saved = S.load('aluminijada:nastavitve', {}) || {};
// starejši zapis (faza 02) je imel samo dva obrata: a in b
const set = { solo: saved.solo || null, tekma: saved.tekma || (saved.a ? { ekipe: [{ obrat: saved.a }, { obrat: saved.b }] } : null), vadba: saved.vadba || null, zvok: saved.zvok !== false, zvokKrm: ['opozorila', 'vse', 'nic'].includes(saved.zvokKrm) ? saved.zvokKrm : 'opozorila', gumbi: saved.gumbi === true, kakovost: KAKOVOST[saved.kakovost] ? saved.kakovost : 'samo', ozadja: saved.ozadja === 'klasicna' ? 'klasicna' : 'slike', glasnost: saved.glasnost >= 0 && saved.glasnost <= 100 ? Math.round(saved.glasnost) : 75, videna: Array.isArray(saved.videna) ? saved.videna : [], glasba: saved.glasba >= 0 && saved.glasba <= 100 ? Math.round(saved.glasba) : PRIVZETO, veliki: saved.veliki === true, dva: saved.dva === true };
const shrani = () => S.save('aluminijada:nastavitve', set);
let game = null, zadnja = null, izbira = 'auto', dosezeni = new Set(), dotaknjen = false;

/* ---------- nagrade in napredek ---------- */
let objavljena = S.load(OBJAVA, false) === true;
const nagrade = createNagrade({ hub, shramba: S, objavljena: () => objavljena || Q.get('nagrade') === '1', lastna: id => { if (!jeOznakaLastne(id)) return null; const m = register.meta(id); return { objava: m.objava || null, moja: !!m.avtor && m.avtor === hub.userId }; } });
/** Zapiše končano tekmo; če podelitve nihče ne odpre (skrit zavihek), jo odda čez nekaj sekund sam. */
const oddaj = o => { const xp = nagrade.zapisi(o); if (xp) setTimeout(placaj, 9000); return xp; };
const placaj = () => nagrade.placaj().then(beriDosezke);
async function beriDosezke() {
  if (!nagrade.sme() || hub.guest) return;
  try { dosezeni = new Set((await hub.getAchievements()).map(a => a.key)); } catch { /* brez povezave ostanejo zadnji znani */ }
  if (!$('#menu').classList.contains('mg-hidden') && meni.zavihek === 'moje') meni.risi();
}
const uvodViden = () => S.load(kljucUvoda(hub.userId), false) === true, oznaciUvod = () => S.save(kljucUvoda(hub.userId), true);
const pojasniOrozje = id => { const t = pojasnilo(id, set.videna, dotik()); if (t) { set.videna = [...set.videna, id].slice(-20); shrani(); } return t; };
async function brezPrikaza() {
  const sveze = await ui.modal({ title: 'Bojišča ni bilo mogoče naložiti', html: '<p>Prikaz se naloži z interneta (cdn.jsdelivr.net), zdaj pa ni dosegljiv. Preveri povezavo ali blokiranje oglasov, nato osveži stran. Meni in pravila delujejo tudi brez njega.</p>', actions: [{ label: 'Osveži stran', value: true, kind: 'primary' }, { label: 'Nazaj', value: false }] });
  if (sveze) location.reload();
}

const kampanja = hub.device || hub.tvView() ? null : new Kampanja({
  napredek: new Napredek({ hub, shramba: S, cloudSync, spremenjen: () => { kampanja?.osvezeno(); osveziKampanjo(); } }), gost: hub.guest, ime: () => hub.profile?.nickname || '', privzetObrat: () => set.solo?.ekipe?.[0]?.obrat || 'llt',
  start: (cfg, on) => start(cfg, on), igra: () => game, meni: kam => { if (kam) meni.zavihek = 'kampanja'; menu(); if (kam) $('#kartica')?.scrollIntoView({ block: 'center' }); }, risi: () => osveziKampanjo(),
  pokal: () => opremaOd(hub.profile?.equipped)?.pokal || null, slike: () => set.ozadja !== 'klasicna', vseZvezdice: () => nagrade.vseZvezdice(),
  oddaj: o => nagrade.zapisiMisijo('k-' + Math.random().toString(36).slice(2, 12), o), placaj,
});
/* dnevni izziv in naloge: enako kot kampanja samo za igralca, ne za TV */
const osveziIzzive = () => { if (!$('#menu').classList.contains('mg-hidden') && ['izzivi', 'doma'].includes(meni.zavihek)) meni.risi(); };
const vIzzive = lestvica => { meni.zavihek = 'izzivi'; menu(); if (lestvica) $('[data-dnlestvica]')?.scrollIntoView({ block: 'center' }); };
const izzivi = hub.device || hub.tvView() ? null : new Izzivi(new Dnevni({
  hub, ui, zapis: new ZapisDnevnih({ hub, shramba: S, cloudSync, spremenjen: osveziIzzive }), obrat: () => kampanja.obrat, dan: () => DEBUG && Q.get('dan'),
  start: (cfg, on) => start(cfg, on), igra: () => game, meni: vIzzive, risi: osveziIzzive, oddaj: o => nagrade.zapisiKorake('d-' + o.dan, nagradaDnevnega(o)), placaj,
}), new Naloge({
  hub, ui, shramba: S, cloudSync, obrat: () => kampanja.obrat, start: (cfg, on) => start(cfg, on), igra: () => game, meni: () => { vIzzive(); $('#nkartica')?.scrollIntoView({ block: 'center' }); }, risi: osveziIzzive,
  oddaj: o => nagrade.zapisiKorake(`n-${o.id}-${Math.random().toString(36).slice(2, 10)}`, nagradaNaloge(o)), placaj,
}));
function osveziKampanjo() { if (!$('#menu').classList.contains('mg-hidden') && ['kampanja', 'doma'].includes(meni.zavihek)) meni.risi(); }
const skupnost = hub.device || hub.tvView() ? null : new Skupnost();
const meni = new Meni($('#menu'), { skupnost, godba: () => godba(), esc: ui.esc, set, shrani, tekma: (cfg, k) => { izbira = k; start(cfg); }, vadba: (cfg, k) => { izbira = k; start(cfg); }, kampanja, izzivi, uvodViden, obvesti: t => ui.toast(t), ustvariSobo: () => soba.ustvari(), vSobo: k => soba.pridruzi(k), gost: hub.guest, oprema: hub.guest || hub.device ? null : hub.link('shop.html') + '#igre:aluminijada', naprava: hub.device, vloga: v => hub.switchRole(v), uvod: () => uvod(), stat: () => nagrade.stat(), dosezeni: () => dosezeni, objavljena: () => nagrade.sme() });
/** Viden je en sam zaslon: meni, lobby sobe ali igra. */
function zaslon(k) {
  document.body.classList.toggle('al-on', k === 'play'); for (const id of ['menu', 'soba', 'play']) $('#' + id).classList.toggle('mg-hidden', id !== k);
}
// na TV-ju se gumbi lobbyja pokažejo ob premiku miške
if (hub.tvView()) { let t = 0; addEventListener('pointermove', e => { if (!e.movementX && !e.movementY) return; document.body.classList.add('al-mis'); clearTimeout(t); t = setTimeout(() => document.body.classList.remove('al-mis'), 6000); }); }
const godba = () => glasba.nastavi({ zvok: set.zvok, glasnost: set.glasnost, glasba: set.glasba, premor: false });
const nastavi = (k, v) => { set[k] = v; shrani(); };
const soba = createSoba({ el: $('#soba'), zaslon, meni: () => menu(), moznosti: () => ({ zvok: set.zvok, zvokKrm: set.zvokKrm, gumbi: set.gumbi, kakovost: set.kakovost, ozadja: set.ozadja, glasnost: set.glasnost, glasba: set.glasba, veliki: set.veliki, dva: set.dva, debug: DEBUG, nastavi, pojasnilo: pojasniOrozje }), brezPrikaza, skupnost, nagrade: { kljuc: () => kljucDnevnika(hub.userId), oddaj, placaj }, list: { treba: () => !uvodViden() && !S.load('aluminijada:nastavitve', null), videl: oznaciUvod }, slabo: slaboOmrezje(Q) });
function menu() {
  const izIgre = !!game; game?.destroy(); game = null;
  zaslon('menu'); godba(); glasba.scena('meni');
  meni.risi(); placaj(); if (izIgre) $('#go')?.focus({ preventScroll: true });
}

/** Ponovitev tekme: isto ozemlje ali novo iste izbire. */
function znova(novo) {
  if (!novo || !(spremenljiva(izbira) || nakljucna(zadnja.map))) return start(zadnja);
  const r = drugo({ map: izbira }); izbira = r.map;
  const n = zadnja.teams.length, kovinarjev = unitCounts(zadnja.teams.map((t, i) => t.stran ?? i), zadnja.units || 1).reduce((a, b) => a + b, 0), id = izberiKarto(r.map, r.seme, n, kovinarjev), nova = beri(id), prej = beri(zadnja.map);
  return start({ ...zadnja, map: nova && prej ? oznaka(nova.vrsta, prej.vel, r.seme) : id });
}
/** Na eni napravi nosi opremo samo ekipa prijavljenega igralca (prva človeška). */
const mojaOprema = cfg => { const jaz = cfg.teams.findIndex(t => !t.bot), o = opremaOd(hub.profile?.equipped); return cfg.teams.map((t, i) => (i === jaz ? o : null)); };
let nalaga = false;
async function start(cfg, on = {}) {
  if (nalaga) return false;
  nalaga = true; dotaknjen = true; if (!cfg.uvod && !cfg.misija && !cfg.preizkus) zadnja = cfg;
  const go = $('#go'), napis = go?.textContent; if (go) { go.disabled = true; go.textContent = 'Pripravljam bojišče …'; }
  let Tekma;
  // Three.js pride s CDN šele ob začetku tekme, zato meni dela tudi brez njega
  try { ({ Tekma } = await import('./play/tekma.js')); } catch (e) { console.error(e); }
  nalaga = false;
  if (!Tekma) { if (go) { go.disabled = false; go.textContent = napis; } brezPrikaza(); return false; }
  game?.destroy(); game = null;
  zaslon('play');
  try {
    game = new Tekma({ ...cfg, seed: cfg.uvod || cfg.misija ? cfg.seed : DEBUG ? Q.get('seme') || 'debug' : crypto.getRandomValues(new Uint32Array(1))[0] }, { exit: menu, again: znova, menja: () => !cfg.uvod && spremenljiva(izbira), nastavi, pojasnilo: pojasniOrozje, oprema: () => mojaOprema(cfg), ...belezi(cfg), ...on }, { debug: DEBUG, zvok: set.zvok, kakovost: set.kakovost, ozadja: set.ozadja, glasnost: set.glasnost, glasba: set.glasba, veliki: set.veliki, dva: set.dva });
  } catch (e) { console.error(e); menu(); ui.toast('Tekme ni bilo mogoče začeti. Naprava mora podpirati WebGL.'); return false; }
  if (DEBUG) { debugPanel(); window.alu = game; }
  return true;
}
/** Dnevnik in oddaja tekme na eni napravi; vadba in uvod ne štejeta. */
function belezi(cfg) {
  if (cfg.vadba || cfg.misija || cfg.preizkus) return {};
  const ljudje = cfg.teams.flatMap((t, i) => (t.bot ? [] : [i])), jaz = ljudje.length === 1 ? ljudje[0] : -1, dnevnik = new Dnevnik(jaz), kljuc = 'e-' + Math.random().toString(36).slice(2, 12); let xp = 0;
  return { dnevnik, izid: s => { xp = oddaj({ kljuc, s, jaz, tu: cfg.teams.map(t => !t.bot), bot: cfg.teams.map(t => t.bot || null), d: dnevnik.povzetek() }); }, nagrada: () => { placaj(); return xp; } };
}

/* ---------- preizkus karte iz urejevalnika: brez nagrad, statistike in dnevnika ---------- */
async function preizkus() {
  const p = S.load('aluminijada:preizkus', null, 'session'), r = p ? dodajLastno(p.zapis) : null, nazaj = () => { const u = hub.link('games/aluminijada/editor.html'); location.href = `${u}${u.includes('?') ? '&' : '?'}osnutek=${encodeURIComponent(p?.n || '')}`; };
  if (!r?.karta) { ui.toast('Karte za preizkus ni. Odpri jo v urejevalniku.'); return; }
  const id = r.karta.id, c = veljavne({ v: 5, postavitev: 'vsi', map: id, seme: 'impol', ekipe: [{ obrat: set.solo?.ekipe?.[0]?.obrat }, { bot: 'kovinar' }] }, true), cfg = p.nacin === 'vadba' ? { map: id, teams: [c.tekma().teams[0]], units: 1, vadba: true, voda: 0, zaboji: 35 } : c.tekma();
  izbira = id; const on = { exit: nazaj, izhod: 'Nazaj v urejevalnik', menja: () => false, kartica: { mali: 'Preizkus', naslov: ui.esc(r.karta.ime), opis: 'Vsa orožja, brez ure in brez dviga vode.', drugi: '' } };
  on.again = () => start({ ...cfg, preizkus: true }, on); if (!await start({ ...cfg, preizkus: true }, on)) $('#menu').insertAdjacentHTML('afterbegin', `<p class="al-opomba"><a class="mg-btn" href="${ui.esc(hub.link('games/aluminijada/editor.html'))}">Nazaj v urejevalnik</a></p>`);
}

/* ---------- prvi obisk ---------- */
async function uvod() {
  const obrat = (set.solo?.ekipe?.[0] || set.tekma?.ekipe?.[0])?.obrat || 'llt';
  let u = null, cas = 0;
  const konec = () => { clearTimeout(cas); oznaciUvod(); menu(); };
  const kaj = s => game.uvod.pokazi(`${u.i + 1}/${KORAKI.length}`, besedilo(u, s, dotik(), set.dva), { napis: 'Preskoči', ob: konec });
  const okno = padel => { if (!game || game.dead) return; game.ustavi(padel
    ? '<div class="al-card"><h2>Ups!</h2><p>Tvoj kovinar je izločen. V tekmi se to zgodi tudi najboljšim.</p><div class="mg-row" style="justify-content:center"><button type="button" class="mg-btn mg-btn--primary" data-do="znova">Še enkrat</button><button type="button" class="mg-btn mg-btn--ghost" data-do="meni">Preskoči</button></div></div>'
    : '<div class="al-card"><small>Uvod končan</small><h2>To je vse!</h2><p>Zdaj pa zares: tekma proti enemu Vajencu, najlažjemu botu. Ostala orožja najdeš v omarici, pravila v meniju.</p><div class="mg-row" style="justify-content:center"><button type="button" class="mg-btn mg-btn--primary" data-do="tekma">Tekma proti Vajencu</button>' + (kampanja ? '<button type="button" class="mg-btn" data-do="kampanja">Kampanja</button>' : '') + '<button type="button" class="mg-btn mg-btn--ghost" data-do="meni">Meni</button></div></div>',
  { znova: () => uvod(), meni: konec, kampanja: () => { meni.zavihek = 'kampanja'; konec(); }, tekma: () => { oznaciUvod(); const c = prvaTekma(crypto.getRandomValues(new Uint32Array(1))[0].toString(36).slice(0, 6)); if (!set.solo) { set.solo = { v: 5, postavitev: 'vsi', seme: c.seme, ekipe: [{}, { bot: 'vajenec' }] }; shrani(); meni._c = {}; } izbira = 'auto'; start(c.tekma()); } }); };
  const da = await start(uvodnaTekma(obrat), {
    kartica: { mali: 'Prvič tukaj?', naslov: 'Štirje kratki koraki', opis: 'Premik, namerjanje, veter in umik. Tarča ne strelja nazaj.', drugi: '<button type="button" class="mg-btn mg-btn--ghost" data-do="meni">Preskoči</button>', on: { meni: konec } },
    po: (s, ev) => { if (!u || cas) return; if (u.po(s, ev) || ev.some(e => e.e === 'poteza')) { if (u.padel || u.konec) { cas = setTimeout(() => okno(u.padel), u.padel ? 1500 : 2200); if (u.konec) game.uvod.pokazi('✓', 'Odlično, umik je uspel.', { napis: 'Naprej', ob: () => { clearTimeout(cas); okno(false); } }); } else kaj(s); } },
  });
  if (da) { u = new Uvod(game.s); kaj(game.s); }
}

/** ?debug=1: drsniki za fiziko (spremenijo B v živo), preskok poteze. */
function debugPanel() {
  const el = $('#debug'), R = { walk: [20, 120], g: [200, 800], jumpV: [120, 300], jumpVx: [20, 140], highV: [150, 360], airA: [0, 400], ropeSwing: [60, 700], ropeReel: [40, 300], ropeV: [200, 800], ropeMax: [120, 500], windA: [0, 30], knockBounce: [0, 0.8] };
  el.classList.remove('mg-hidden');
  el.innerHTML = `<details><summary>Fizika</summary>${Object.entries(R).map(([k, [a, b]]) => `<label>${k} <output>${B[k]}</output><input type="range" min="${a}" max="${b}" step="${b <= 1 ? 0.01 : 1}" value="${B[k]}" data-b="${k}"></label>`).join('')}<button type="button" data-a="skip">Preskoči potezo</button><button type="button" data-a="reset">Ponastavi</button><button type="button" data-a="copy">Izpiši spremembe</button></details>`;
  el.oninput = e => { const k = e.target.dataset.b; B[k] = +e.target.value; e.target.previousElementSibling.textContent = e.target.value; };
  el.onclick = e => {
    const a = e.target.dataset.a;
    if (a === 'skip') game.vnos.cmd({ k: 'konec' });
    if (a === 'reset') { Object.assign(B, B0); debugPanel(); }
    if (a === 'copy') console.log(JSON.stringify(Object.fromEntries(Object.entries(B).filter(([k, v]) => v !== B0[k]))));
  };
}
const prvic = !uvodViden() && !S.load('aluminijada:nastavitve', null) && !hub.device && !hub.tvView() && !Q.has('preizkus');
addEventListener('pointerdown', () => { dotaknjen = true; }, { once: true, capture: true });
menu();
const koda = hub.roomFromUrl(), poskus = DEBUG && Q.get('misija');
if (poskus) kampanja?.zacni(poskus, { poskusno: true });
if (koda) soba.pridruzi(koda); else if (Q.has('preizkus')) preizkus();
/** Objavo prebere v ozadju, da zagon ne čaka. Napredek gre v hub šele po objavi. */
hub.games().then(async l => {
  objavljena = l.some(g => g.id === 'aluminijada' && g.status === 'live'); S.save(OBJAVA, objavljena);
  if (nagrade.sme() && !hub.guest) await cloudSync(hub, { slot: 'napredek', rules: [{ name: 'statistika', key: kljucStat, check: preveriStat, merge: merge.maxBy }, { name: 'uvod', key: kljucUvoda, check: v => (v === true ? true : undefined), merge: merge.or }], onRemote: () => { if (!dotaknjen && meni.zavihek === 'moje') meni.risi(); } }).ready;
}).catch(e => console.warn('games.json:', e)).then(() => { placaj(); if (prvic && !koda && !dotaknjen && !uvodViden()) uvod(); });
