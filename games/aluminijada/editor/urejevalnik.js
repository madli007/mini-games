/* ALUMINIJADA — editor/urejevalnik.js: stran urejevalnika kart — orodja, bližnjice, lastnosti, preverjanje v živo, samodejno shranjevanje osnutka. Okna so v okna.js, risanje v platno.js, spremembe zapisa v model.js.
   URL: ?osnutek=<mesto> odpre osnutek; brez njega ponudi seznam ali novo karto. */
import { hub, ui } from '../../../shared/hub.js';
import * as S from '../../../shared/storage.js';
import { VIDEZI } from '../data/maps/videz.js';
import { VELIKOSTI } from '../engine/ozemlja.js';
import { besediloNapake, cistoIme, MEJE, oznakaZapisa, preveriObliko } from '../engine/lastna.js';
import * as M from './model.js';
import { createNaloge } from './naloge.js';
import { createOkna } from './okna.js';
import { Osnutki } from './osnutki.js';
import { barvaSnovi, Platno } from './platno.js';
import { createVnos } from './vnos.js';

const $ = s => document.querySelector(s), { esc } = ui;
await hub.init({ gameId: 'aluminijada' });
$('#nazaj').href = hub.link('games/aluminijada/index.html');

const ikona = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const ORODJA = [
  ['izberi', 'Izberi in premakni', '<path d="M5 3l14 8-6 2-3 6z"/>'], ['copic', 'Čopič', '<path d="M4 20c4 0 5-2 5-4a3 3 0 0 1 4 0M9 15L19 4l1 1-9 12"/>'], ['pravokotnik', 'Pravokotnik', '<rect x="4" y="6" width="16" height="12"/>'], ['krog', 'Krog', '<circle cx="12" cy="12" r="8"/>'],
  ['mnogokotnik', 'Mnogokotnik', '<path d="M4 17L7 6l8-2 6 8-6 8z"/>'], ['radirka', 'Radirka', '<path d="M8 20h12M5 15l8-10 6 5-8 10H8z"/>'], ['trak', 'Tekoči trak', '<path d="M4 9h16a3 3 0 0 1 0 6H4a3 3 0 0 1 0-6zM9 12h5m-2-2l2 2-2 2"/>'], ['mesto', 'Začetno mesto', '<circle cx="12" cy="6" r="3"/><path d="M8 20v-7h8v7M3 21h18"/>'],
];
const NAMIG = { izberi: 'Dotakni se oblike, traku ali mesta in povleci.', trak: 'Povleci vodoravno, 120 do 360 enot.', mesto: 'Dotakni se tal, kjer naj kovinar začne.' };
const SNOVI = [[1, 'Zemlja'], [2, 'Kovina'], [3, 'Jeklo'], [4, 'Led'], [0, 'Izreži']], DEBELINE = [8, 16, 32];
const nast = { mreza: true, orodje: 'copic', snov: 1, deb: 1, gladko: 1, smer: 1, ...S.load('aluminijada:urejevalnik', {}) }; if (!ORODJA.some(o => o[0] === nast.orodje)) nast.orodje = 'copic';
const zvokVklopljen = () => (S.load('aluminijada:nastavitve', {}) || {}).zvok !== false, zvoki = {};
const zvok = n => { if (!zvokVklopljen()) return; try { const a = (zvoki[n] ||= new Audio(new URL(`../sounds/${n}.ogg`, import.meta.url))); a.volume = 0.35; a.currentTime = 0; a.play()?.catch(() => {}); } catch { /* brez zvoka */ } };

const naloga = createNaloge(), platno = new Platno($('#platno'));
let n = 0, zg = null, izbor = null, poli = [], poteza = null, napake = [], preverjeno = null, seme = 1, casShrani = 0, casPreveri = 0, tece = null;
const zdaj = () => zg.zdaj;

/* ---------- osnutki ---------- */
const osnutki = new Osnutki({ hub, shramba: S, spremenjeno(menjave = []) {
  const m = menjave.find(q => q.stari === n && q.novi !== n); if (m) { n = m.novi; naslov(); if (m.spor) ui.toast('To karto je spremenila tudi druga naprava. Ohranjeni sta obe, tvoja je zdaj kopija.', { icon: '📋' }); }
  // osnutek je z druge naprave prišel novejši, tu pa ga ta čas nihče ni spreminjal
  const o = osnutki.daj(n); if (zg && o && !casShrani && oznakaZapisa(o.zapis) !== oznakaZapisa(zdaj()) && menjave.some(q => q.stari === n && q.novi === n)) odpri(n, true); else if (zg && o && m) { zg.l[zg.i] = { ...zdaj(), ime: o.zapis.ime }; $('#ime').value = o.zapis.ime; }
  okna.osvezi(); stanjeShrambe();
} });
function naslov() { try { const u = new URL(location.href); u.searchParams.set('osnutek', n); history.replaceState(null, '', u); } catch { /* ni nujno */ } }
function stanjeShrambe() { const e = $('#shranjeno'), t = casShrani ? 'Shranjujem …' : { shranjeno: 'Shranjeno', lokalno: 'Shranjeno na tej napravi', 'čaka': 'Shranjeno …', napaka: 'Shranjeno na tej napravi, brez povezave' }[osnutki.stanje] || ''; if (e.textContent !== t) e.textContent = t; }
setInterval(stanjeShrambe, 1000);
function shrani() { clearTimeout(casShrani); casShrani = 0; if (!n || !zg) return; const o = osnutki.daj(n); if (o && JSON.stringify(o.zapis) === JSON.stringify(zdaj())) return; if (!osnutki.shrani(n, { zapis: zdaj() })) { n = osnutki.nov(zdaj()) || n; naslov(); } stanjeShrambe(); }
const shraniKmalu = () => { clearTimeout(casShrani); casShrani = setTimeout(shrani, 700); };
addEventListener('pagehide', () => { shrani(); osnutki.izprazni(); }); document.addEventListener('visibilitychange', () => { if (document.hidden) { shrani(); osnutki.izprazni(); } });
function odpri(mesto, tiho = false) {
  const o = osnutki.daj(mesto); if (!o) return false; if (!tiho) shrani();
  n = mesto; zg = new M.Zgodovina(o.zapis); izbor = null; poli = []; napake = []; naslov(); $('#ime').value = o.zapis.ime; platno.q = null; pokazi(); preveri(0); return true;
}
/** Nov osnutek in takoj odpri; false, če jih je že 20. */
function nov(zapis) { shrani(); const m = osnutki.nov(zapis); if (!m) { ui.toast('Imaš že 20 osnutkov. Izbriši enega.', { icon: '📁' }); return false; } return odpri(m, true); }

/* ---------- spremembe ---------- */
/** Vsaka sprememba gre skozi iste meje kot tuj zapis; prevelike ne sprejme in pove, zakaj. */
function spremeni(q) {
  if (!q || q === zdaj()) { pokazi(); return false; }
  const r = preveriObliko(q); if (!r.q) { zvok('zavrnjeno'); ui.toast(besediloNapake(r.napake[0])); pokazi(); return false; }
  zg.dodaj(q); if (!M.obstaja(q, izbor)) izbor = null; pokazi(); shraniKmalu(); preveri(); return true;
}
function preveri(zamik = 300) {
  clearTimeout(casPreveri); casPreveri = setTimeout(async () => {
    const q = zdaj(); tece?.preklici(); tece = naloga('preveri', { zapis: q }); const r = await tece.izid.catch(() => null); if (!r || q !== zdaj()) return;
    // mesta sledijo spremenjenim tlom; to ni svoj korak v zgodovini
    if (r.q && !poteza && JSON.stringify(r.q.mesta) !== JSON.stringify(q.mesta)) { zg.l[zg.i] = { ...q, mesta: r.q.mesta }; shraniKmalu(); }
    napake = r.napake; preverjeno = zdaj(); pokazi();
  }, zamik);
}
/** Samo predogled med potegom; v zgodovino gre ob spustu. */
const predogled = q => platno.karta(q);

/* ---------- prikaz ---------- */
function pokazi() {
  const q = zdaj(), s = platno.stanje; s.izbor = izbor; s.mreza = nast.mreza; s.nedokoncan = poli.length ? poli : null; s.slaba = new Map(napake.filter(e => e.i != null && e.x != null).map(e => [e.i, e.txt])); s.osnutek = null; platno.karta(q);
  $('[data-a="razveljavi"]').disabled = !zg.nazaj && !poli.length; $('[data-a="uveljavi"]').disabled = !zg.naprej; S.save('aluminijada:urejevalnik', nast);
  const b = $('#napake'); b.classList.toggle('is-slaba', !!napake.length); const t = !preverjeno ? 'Preverjam …' : napake.length ? `⚠ ${napake.length > 1 ? `${napake.length} ${napake.length === 2 ? 'napaki' : napake.length < 5 ? 'napake' : 'napak'}: ` : ''}${napake[0].txt}` : '✓ Karta je pripravljena.'; if (b.textContent !== t) b.textContent = t;
  orodja(); moznosti(); plosca();
}
const pisi = (el, html) => { if (el.dataset.h === html) return; const f = el.contains(document.activeElement) && document.activeElement.dataset; el.dataset.h = html; el.innerHTML = html; if (f) (f.n ? el.querySelector(`[data-n="${f.n}"]`) : f.a ? el.querySelector(`[data-a="${f.a}"]${f.v ? `[data-v="${f.v}"]` : ''}`) : null)?.focus({ preventScroll: true }); };
const orodja = () => pisi($('#orodja'), ORODJA.map(([id, ime, d], i) => `<button type="button" data-a="orodje" data-v="${id}" aria-pressed="${nast.orodje === id}" aria-label="${ime}" title="${ime} (${i + 1})">${ikona(d)}</button>`).join(''));
const snovi = (zdajM, zIzrezom) => SNOVI.filter(s => s[0] || zIzrezom).map(([m, ime]) => `<button type="button" class="ed-snov" data-a="snov" data-v="${m}" aria-pressed="${zdajM === m}" aria-label="${ime}" title="${ime}"><i style="background:${m ? barvaSnovi(m) : 'repeating-conic-gradient(#fff 0 25%, #889 0 50%) 0 / 12px 12px'}"></i></button>`).join('');
const debeline = () => DEBELINE.map((r, i) => `<button type="button" class="ed-deb" data-a="deb" data-v="${i}" aria-pressed="${nast.deb === i}" aria-label="Debelina ${r * 2}" title="Debelina ${r * 2}"><i style="width:${[8, 15, 24][i]}px;height:${[8, 15, 24][i]}px"></i></button>`).join('');
function moznosti() {
  const o = nast.orodje, gumb = (a, t, on) => `<button type="button" data-a="${a}" ${on == null ? '' : `aria-pressed="${on}"`}>${t}</button>`; let h;
  if (o === 'copic') h = snovi(nast.snov || 1) + debeline(); else if (o === 'radirka') h = debeline() + '<p>Radirka odstrani tla.</p>'; else if (o === 'pravokotnik' || o === 'krog') h = snovi(nast.snov, true);
  else if (o === 'mnogokotnik') h = poli.length ? gumb('koncaj', '✓ Zaključi') + gumb('opusti', '✕ Opusti') + gumb('gladko', '〰 Gladko', !!nast.gladko) : snovi(nast.snov, true) + gumb('gladko', '〰 Gladko', !!nast.gladko);
  else if (o === 'trak') h = gumb('smer', nast.smer > 0 ? '→ Desno' : '← Levo') + `<p>${NAMIG.trak}</p>`; else if (o === 'mesto') h = gumb('predlagaj', '✨ Predlagaj mesta') + `<p>${NAMIG.mesto}</p>`;
  else if (izbor) { const slaba = izbor.k === 'mesto' && platno.stanje.slaba.get(izbor.i); h = (izbor.k === 'oblika' ? snovi(zdaj().map[izbor.i][1], true) : izbor.k === 'trak' ? gumb('smer', zdaj().trakovi[izbor.i][3] > 0 ? '→ Desno' : '← Levo') : `<p>${esc(slaba || (preverjeno ? '✓ Mesto je dobro.' : ''))}</p>`) + gumb('izbrisi', '🗑 Izbriši'); } else h = `<p>${NAMIG.izberi}</p>`;
  pisi($('#moznosti'), h);
}
function plosca() {
  const q = zdaj(), izb = (k, ime, l, cel) => `<label class="${cel ? 'is-cel' : ''}">${ime}<select data-n="${k}">${l.map(([v, t]) => `<option value="${v}" ${String(q[k]) === String(v) ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label>`, do8 = [...Array(9)].map((_, i) => [i, i]);
  pisi($('#plosca'), `<div class="mg-row mg-row--between"><h2>${napake.length ? 'Kaj je treba popraviti' : 'Karta'}</h2><button type="button" class="mg-btn mg-btn--small mg-btn--ghost ed-zapri" data-a="zapri">Zapri</button></div>
    ${napake.length ? `<ul class="ed-seznam">${napake.slice(0, 12).map((e, i) => `<li><button type="button" data-a="napaka" data-v="${i}">${esc(e.txt)}</button></li>`).join('')}</ul>` : preverjeno ? '<p class="ed-dobro">✓ Brez napak, karto lahko preizkusiš.</p>' : '<p>Preverjam …</p>'}
    <h2>Lastnosti</h2><div class="ed-polja">${izb('vel', 'Velikost', [['s', 'S – majhna'], ['m', 'M – srednja'], ['l', 'L – velika']])}${izb('talina', 'Tekočina', [[0, 'Voda'], [1, 'Talina']])}${izb('videz', 'Videz', Object.entries(VIDEZI).map(([k, v]) => [k, v.ime]), true)}
      <label class="is-cel">Višina gladine<input type="range" data-n="voda" min="${MEJE.voda[0]}" max="${MEJE.voda[1]}" step="2" value="${q.voda}" style="direction:rtl"></label>${izb('mine', 'Mine', do8)}${izb('sodi', 'Sodi', do8)}${izb('strop', 'Strop', [[0, 'Brez'], [1, 'Zaprta karta']], true)}</div>
    <div class="ed-gumbi"><button type="button" class="mg-btn" data-a="zrcali">Zrcali levo → desno</button><button type="button" class="mg-btn" data-a="predlagaj">Predlagaj mesta</button><button type="button" class="mg-btn" data-a="mreza" aria-pressed="${nast.mreza}">${nast.mreza ? '✓ ' : ''}Mreža</button><button type="button" class="mg-btn" data-a="izvozi">Shrani v datoteko</button></div>
    <p class="ed-pop">Oblik ${q.map.length} od ${MEJE.oblik}, mest ${q.mesta.length}. Beli obris ob kazalcu je kovinar v pravi velikosti, črta nad njim pa višina skoka.</p>`);
}

/* ---------- orodja na platnu ---------- */
const naMrezo = v => (nast.mreza ? Math.round(v / 20) * 20 : v), rob = () => Math.max(3, 20 / platno.v.k);
function dodajTocko(x, y) {
  const p = [naMrezo(x), naMrezo(y)]; if (poli.length > 2 && Math.hypot(p[0] - poli[0][0], p[1] - poli[0][1]) <= Math.max(10, rob())) { zakljuci(); return false; }
  if (poli.length && poli.at(-1)[0] === p[0] && poli.at(-1)[1] === p[1]) return false; poli = [...poli, p]; return true;
}
function zakljuci() { const o = M.mnogokotnik(zdaj(), nast.snov, nast.gladko, poli); poli = []; if (o && spremeni(M.dodajObliko(zdaj(), o))) zvok(nast.snov ? 'oblika' : 'radirka'); else pokazi(); }
const kazalec = (x, y) => { const o = nast.orodje; platno.stanje.kazalec = x == null || !zg ? null : { x, y, r: o === 'copic' || o === 'radirka' ? DEBELINE[nast.deb] : 0, m: o === 'radirka' ? 0 : 1 }; platno.osvezi(); };
const ziva = o => { platno.stanje.osnutek = o; platno.osvezi(); };
const poteg = { // vmesna oblika med potegom: (začetek, zdaj) → oblika
  pravokotnik: (p, x, y) => M.pravokotnik(zdaj(), nast.snov, naMrezo(p.x), naMrezo(p.y), naMrezo(x), naMrezo(y)),
  krog: (p, x, y) => M.krog(zdaj(), nast.snov, p.x, p.y, Math.hypot(x - p.x, y - p.y)),
};
const trakIz = (p, x) => { const W = M.sirina(zdaj()), a = naMrezo(p.x), w = Math.max(MEJE.trak[0], Math.min(MEJE.trak[1], Math.abs(naMrezo(x) - a))); return [Math.round(Math.max(0, Math.min(W - w, x < p.x ? a - w : a))), Math.round(Math.max(40, Math.min(700, naMrezo(p.y)))), w, nast.smer]; };
createVnos($('#platno'), platno, {
  zacni(x, y, e) {
    if (!zg) return 'pogled'; const o = nast.orodje; $('#plosca').classList.remove('is-odprta'); poteza = { x, y, o }; kazalec(x, y);
    if (o === 'izberi') { izbor = M.podTocko(zdaj(), x, y, e.pointerType === 'mouse' ? 4 / platno.v.k : rob()); if (!izbor) { poteza = null; pokazi(); return 'pogled'; } poteza.izbor = izbor; pokazi(); }
    else if (o === 'copic' || o === 'radirka') { poteza.p = [[x, y]]; poteza.m = o === 'radirka' ? 0 : nast.snov || 1; ziva(M.copic(zdaj(), poteza.m, DEBELINE[nast.deb], poteza.p)); }
    else if (o === 'mnogokotnik') { poteza.prej = poli; if (!dodajTocko(x, y)) poteza.prej = null; if (zg) pokazi(); }
    else if (o === 'trak') predogled({ ...zdaj(), trakovi: [...zdaj().trakovi, trakIz(poteza, x)] });
    else if (o === 'mesto') predogled({ ...zdaj(), mesta: [...zdaj().mesta, [x, y]] });
    return 'risi';
  },
  vleci(x, y) {
    const p = poteza; if (!p) return; kazalec(x, y);
    if (p.p) { const [a, b] = p.p.at(-1); if (Math.hypot(x - a, y - b) < Math.max(1.5, 2 / platno.v.k)) return; p.p.push([x, y]); ziva(M.copic(zdaj(), p.m, DEBELINE[nast.deb], p.p)); }
    else if (poteg[p.o]) ziva(poteg[p.o](p, x, y)); else if (p.o === 'trak') predogled({ ...zdaj(), trakovi: [...zdaj().trakovi, trakIz(p, x)] }); else if (p.o === 'mesto') predogled({ ...zdaj(), mesta: [...zdaj().mesta, [x, y]] });
    else if (p.o === 'mnogokotnik' && p.prej && poli.length) { poli = [...poli.slice(0, -1), [naMrezo(x), naMrezo(y)]]; platno.stanje.nedokoncan = poli; platno.osvezi(); }
    else if (p.izbor && Math.hypot(x - p.x, y - p.y) * platno.v.k + (p.premik ? 99 : 0) > 4) { p.premik = 1; const k = nast.mreza && p.izbor.k === 'oblika' ? 10 : 1; predogled(M.premakni(zdaj(), p.izbor, Math.round((x - p.x) / k) * k, Math.round((y - p.y) / k) * k)); }
  },
  koncaj(x, y) {
    const p = poteza; poteza = null; if (!p) return; let q = null; platno.stanje.osnutek = null;
    if (p.p) q = M.dodajObliko(zdaj(), M.copic(zdaj(), p.m, DEBELINE[nast.deb], p.p)); else if (poteg[p.o]) { const o = poteg[p.o](p, x, y); q = o && M.dodajObliko(zdaj(), o); } else if (p.o === 'trak') q = { ...zdaj(), trakovi: [...zdaj().trakovi, trakIz(p, x)] };
    else if (p.o === 'mesto') { const W = M.sirina(zdaj()); q = { ...zdaj(), mesta: [...zdaj().mesta, [Math.max(0, Math.min(W, Math.round(x))), Math.max(0, Math.min(720, Math.round(y)))]] }; } else if (p.premik) q = platno.q; else { pokazi(); return; }
    if (spremeni(q)) { zvok((p.p ? p.m : poteg[p.o] ? nast.snov : 1) ? 'oblika' : 'radirka'); if (p.o === 'mesto') preveri(0); }
  },
  preklici() { const p = poteza; poteza = null; if (p?.o === 'mnogokotnik' && p.prej) poli = p.prej; if (zg) pokazi(); },
  lebdi: kazalec,
});

/* ---------- ukazi ---------- */
async function predlagaj() { const q = zdaj(), r = await naloga('predlagaj', { zapis: q, seme: seme++ }).izid.catch(() => null); if (!r || q !== zdaj()) return; if (r.mesta.length < MEJE.mest[0]) ui.toast('Na karti ni dovolj ravnih tal za začetna mesta. Dodaj zemljo.'); if (r.mesta.length) { spremeni({ ...q, mesta: r.mesta }); preveri(0); } }
const UKAZI = {
  razveljavi() { if (poli.length) { poli = poli.slice(0, -1); pokazi(); return; } if (!zg.nazaj) return; zg.razveljavi(); poKoraku(); }, uveljavi() { if (!zg.naprej) return; zg.uveljavi(); poKoraku(); },
  orodje(v) { if (poli.length > 2) zakljuci(); poli = []; nast.orodje = v; if (v !== 'izberi') izbor = null; platno.stanje.kazalec = null; pokazi(); },
  snov(v) { if (nast.orodje === 'izberi' && izbor?.k === 'oblika') { spremeni(M.prebarvaj(zdaj(), izbor.i, +v)); return; } nast.snov = +v; pokazi(); }, deb(v) { nast.deb = +v; pokazi(); }, gladko() { nast.gladko = nast.gladko ? 0 : 1; pokazi(); },
  smer() { if (nast.orodje === 'izberi' && izbor?.k === 'trak') { const i = izbor.i; spremeni({ ...zdaj(), trakovi: zdaj().trakovi.map((t, j) => (j === i ? [t[0], t[1], t[2], -t[3]] : t)) }); return; } nast.smer = -nast.smer; pokazi(); },
  koncaj: zakljuci, opusti() { poli = []; pokazi(); }, izbrisi() { if (izbor) { const i = izbor; izbor = null; if (spremeni(M.izbrisi(zdaj(), i))) zvok('radirka'); } }, predlagaj,
  zrcali() { spremeni(M.zrcali(zdaj())); }, mreza() { nast.mreza = !nast.mreza; pokazi(); }, plus() { platno.povecaj(1.4); }, minus() { platno.povecaj(1 / 1.4); }, vsa() { platno.vsa(); },
  lastnosti() { $('#plosca').classList.toggle('is-odprta'); }, zapri() { $('#plosca').classList.remove('is-odprta'); }, napake() { if (napake.length === 1) UKAZI.napaka(0); else $('#plosca').classList.toggle('is-odprta'); },
  napaka(v) { const e = napake[v]; $('#plosca').classList.remove('is-odprta'); if (e?.x == null) { if (napake.length === 1 && e) ui.toast(e.txt); return; } if (e.i != null) { nast.orodje = 'izberi'; izbor = { k: 'mesto', i: e.i }; } platno.pokazi(e.x, e.y); pokazi(); },
  izvozi() { const q = zdaj(), a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(q)], { type: 'application/json' })); a.download = `aluminijada-${q.ime.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'karta'}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); },
  karte: () => okna.karte(), preizkusi: () => poPreverbi(okna.preizkusi), objavi: () => poPreverbi(okna.objavi),
};
function poKoraku() { $('#ime').value = zdaj().ime; if (!M.obstaja(zdaj(), izbor)) izbor = null; pokazi(); shraniKmalu(); preveri(); }
let preverja = false;
async function poPreverbi(okno) { if (preverja) return; preverja = true; shrani(); const da = await veljavna(); preverja = false; if (da && !document.querySelector('.mg-modal-back')) okno(n, zdaj()); }
async function veljavna() { if (poli.length) UKAZI.orodje(nast.orodje); const r = await naloga('preveri', { zapis: zdaj() }).izid.catch(() => null); if (r && !r.napake.length) return true; napake = r?.napake || []; preverjeno = zdaj(); pokazi(); ui.toast(napake[0]?.txt || 'Karte ni mogoče preveriti.', { icon: '⚠️' }); return false; }
document.addEventListener('click', e => { const b = e.target.closest('.ed-glava [data-a], .ed-dno [data-a], .ed-sredina [data-a]'); if (b && !b.disabled && zg) UKAZI[b.dataset.a]?.(b.dataset.v); });
$('#plosca').addEventListener('change', e => { const k = e.target.dataset.n; if (!k) return; const v = ['vel', 'videz'].includes(k) ? e.target.value : +e.target.value; if (k === 'vel') { spremeni(M.velikost(zdaj(), v)); return; } spremeni({ ...zdaj(), [k]: v }); });
$('#plosca').addEventListener('input', e => { if (e.target.dataset.n === 'voda') predogled({ ...zdaj(), voda: +e.target.value }); });
$('#ime').addEventListener('change', e => { const t = cistoIme(e.target.value) || 'Nova karta'; e.target.value = t; if (t !== zdaj().ime) spremeni({ ...zdaj(), ime: t }); }); $('#ime').addEventListener('keydown', e => { if (e.key === 'Enter') e.target.blur(); });
addEventListener('keydown', e => {
  if (!zg || document.querySelector('.mg-modal-back') || /^(INPUT|SELECT|TEXTAREA)$/.test(document.activeElement?.tagName)) return; const c = e.ctrlKey || e.metaKey, k = e.key.toLowerCase(); let u = null;
  if (c && k === 'z') u = [e.shiftKey ? 'uveljavi' : 'razveljavi']; else if (c && k === 'y') u = ['uveljavi']; else if (c) return; else if (k === 'delete' || k === 'backspace') u = ['izbrisi']; else if (k >= '1' && k <= '8') u = ['orodje', ORODJA[+k - 1][0]]; else if (k === '9') u = ['vsa']; else if (k === 'enter' && poli.length > 2) u = ['koncaj']; else if (k === 'escape') { if (poli.length) u = ['opusti']; else { izbor = null; pokazi(); return; } }
  if (u) { e.preventDefault(); UKAZI[u[0]](u[1]); }
});

const okna = createOkna({ osnutki, naloga, nov, odpri, zdaj: () => n, zapri: () => { n = 0; zg = null; }, izprazni: () => osnutki.izprazni(), velikosti: VELIKOSTI });
if (new URLSearchParams(location.search).has('debug')) window.ured = { platno, get q() { return zg?.zdaj; }, get napake() { return napake; }, get osnutki() { return osnutki; }, spremeni, nov };
if (!odpri(+new URLSearchParams(location.search).get('osnutek')) ) okna.karte(true);
osnutki.uskladiVse().catch(() => {}); stanjeShrambe();
