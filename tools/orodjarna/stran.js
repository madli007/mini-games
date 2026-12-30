/* ORODJARNA — stran.js: zavihki (Napredek je v napredek.js, Primerjave so stran primerjave/three-187/) in pregled assetov po igrah (slike, zvoki, glasba iz kode, 3D modeli); popis bere z /api/asseti (tools/orodjarna.mjs). */
import { GLASBA } from './skladbe.js';
import { napredek } from './napredek.js';

const $ = s => document.querySelector(s), KOREN = '../../';
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const ime = p => p.split('/').pop();
const url = a => `${KOREN}${a.p}?v=${a.m}`;
const velikost = b => (b >= 1048576 ? (b / 1048576).toFixed(1).replace('.', ',') + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB');
const STANJE = { ok: ['✅', 'potrjeno'], pregled: ['👀', 'čaka na pregled'], popravi: ['🔁', 'za popravek'] };
const VRSTE = [['vse', 'Vse'], ['slika', 'Slike'], ['zvok', 'Zvoki'], ['glasba', 'Glasba iz kode'], ['model', '3D modeli'], ['delo', 'Za pregled'], ['neraba', 'Neuporabljeni'], ['manjka', 'Manjkajoči']];

let D = null, surovo = '', skladbe = [], zadnjic = 0, vidni = [];
const h = new URLSearchParams(location.hash.slice(1));
let pogled = h.get('pogled') || (h.get('igra') ? 'asseti' : 'napredek');
const f = { g: h.get('igra') || '*', t: VRSTE.some(v => v[0] === h.get('vrsta')) ? h.get('vrsta') : 'vse', q: '' };

/* ------------------------------------------------------------ podatki */
async function osvezi() {
  $('[data-stanje]').textContent = D ? 'Osvežujem …' : 'Berem mape iger …';
  try {
    const r = await fetch('/api/asseti');
    if (!r.ok) throw new Error(r.status === 404 ? 'ni strežnika' : await r.text());
    const s = await r.text();
    zadnjic = Date.now();
    if (s !== surovo) { D = JSON.parse(s); surovo = s; if (f.g !== '*' && !igre().includes(f.g)) f.g = '*'; izris(); }
    $('[data-stanje]').textContent = D.opozorila.length ? `⚠ ${D.opozorila.join(' · ')}` : '';
  } catch (e) {
    $('[data-stanje]').textContent = D ? `Osvežitev ni uspela: ${e.message}` : '';
    if (!D) $('[data-seznam]').innerHTML = `<p>Popisa ni bilo mogoče prebrati (${esc(e.message)}). V mapi repoja poženi <code>node tools/orodjarna.mjs</code> in odpri <code>http://localhost:8125/</code>.</p>`;
  }
}
async function naloziSkladbe() {
  const l = await Promise.all(Object.entries(GLASBA).map(async ([g, x]) => (await x.seznam().catch(e => { console.warn('Glasba', g, e); return []; })).map(s => ({ ...s, g, vir: x.vir }))));
  skladbe = l.flat();
  if (D) izris();
}
const igre = () => [...new Set([...D.assets, ...D.manjka, ...skladbe].map(a => a.g))].sort((a, b) => naziv(a)[1].localeCompare(naziv(b)[1], 'sl'));
const naziv = g => D.imena[g] || ['🎮', g];

/* ------------------------------------------------------------ seznam */
const isce = (...s) => s.join(' ').toLowerCase().includes(f.q.trim().toLowerCase());
const vrsta = (a, t) => t === 'vse' || (t === 'delo' ? a.s === 'pregled' || a.s === 'popravi' : t === 'neraba' ? !!a.neraba : a.t === t);
const gumb = (attr, v, on, html, title = '') => `<button ${attr}="${esc(v)}" aria-pressed="${on}"${title ? ` title="${esc(title)}"` : ''}>${html}</button>`;

function izris() {
  const vIgri = l => l.filter(a => f.g === '*' || a.g === f.g);
  const A = vIgri(D.assets), S = vIgri(skladbe), M = vIgri(D.manjka);
  const stevilo = t => (t === 'glasba' ? S.length : t === 'manjka' ? M.length : A.filter(a => vrsta(a, t)).length + (t === 'vse' ? S.length : 0));
  $('[data-igre]').innerHTML = [['*', '📦', 'Vse igre'], ...igre().map(g => [g, ...naziv(g)])].map(([g, i, n]) =>
    gumb('data-g', g, g === f.g, `<span>${esc(i)}</span><span>${esc(n)}</span><span class="num">${g === '*' ? D.assets.length + skladbe.length : D.assets.filter(a => a.g === g).length + skladbe.filter(a => a.g === g).length}</span>`, n)).join('');
  $('[data-vrste]').innerHTML = VRSTE.map(([t, n]) => gumb('data-t', t, t === f.t, `${n} <span class="num">${stevilo(t)}</span>`)).join('');

  const l = ['glasba', 'manjka'].includes(f.t) ? [] : A.filter(a => vrsta(a, f.t) && isce(a.p, a.naslov, a.vir));
  const s = ['vse', 'glasba'].includes(f.t) ? S.filter(x => isce(x.ime, x.id, x.vir, x.opis)) : [];
  const m = ['vse', 'manjka'].includes(f.t) ? M.filter(x => isce(x.p, x.kje)) : [];
  vidni = l.filter(a => a.t !== 'zvok');
  const zvoki = l.filter(a => a.t === 'zvok');
  $('[data-vsota]').textContent = l.length ? `Datotek: ${l.length} · skupaj ${velikost(l.reduce((v, a) => v + a.b, 0))}` : '';
  $('[data-seznam]').innerHTML =
    (m.length ? `<section class="gl"><h2>Manjkajoči</h2>${m.map(x => `<div class="mk"><b>${esc(x.p)}</b><div class="dim">${esc(x.zakaj)} · ${esc(x.kje)}</div></div>`).join('')}</section>` : '') +
    (vidni.length ? `<div class="grid">${vidni.map(kartica).join('')}</div>` : '') +
    (s.length ? `<section class="gl"><h2>Glasba iz kode</h2>${s.map(skladba).join('')}</section>` : '') +
    (zvoki.length ? `<section class="gl"><h2>Zvoki</h2>${zvoki.map(zvok).join('')}</section>` : '') ||
    `<p class="dim">${f.q ? 'Iskanje nima zadetkov.' : { neraba: 'Vse datoteke so v rabi.', manjka: 'Nič ne manjka.', delo: 'Vse slike so pregledane.' }[f.t] || 'Tu ni datotek te vrste.'}</p>`;
  oznaciPredvajanje(); opazuj();
}
const kartica = a => `<button class="im" data-p="${esc(a.p)}">${a.t === 'model' ? `<span data-model="${esc(a.p)}">🧊</span>` : `<img class="chk" loading="lazy" src="${esc(url(a))}" alt="">`}
  <div><b title="${esc(a.p)}">${esc(ime(a.p))}</b><span class="dim num">${velikost(a.b)}${a.s ? ` <span title="${STANJE[a.s][1]}">${STANJE[a.s][0]}</span>` : ''}</span>${a.neraba ? '<br><span class="wa">neuporabljeno?</span>' : ''}</div></button>`;
const igraIme = g => (f.g === '*' ? `${naziv(g)[1]} · ` : '');
const zvok = a => `<div class="so"><button data-zvok="${esc(a.p)}" data-n="${esc(ime(a.p))}"></button>
  <div><b title="${esc(a.p)}">${esc(ime(a.p))}</b><span class="dim">${a.neraba ? '<span class="wa">neuporabljeno?</span> · ' : ''}${esc(igraIme(a.g))}${esc(a.vir || 'vir ni naveden v CREDITS.md')}</span></div><span class="dim num">${velikost(a.b)}</span></div>`;
const skladba = s => `<div class="so"><button data-skladba="${esc(s.g)}:${esc(s.id)}:0" data-n="${esc(s.ime)}"></button>
  <div><b>${esc(s.ime)}</b><span class="dim">${esc(igraIme(s.g))}${esc(s.opis ? s.opis + ' · ' : '')}${esc(s.vir)}</span></div>${s.napeto ? `<button class="nap" data-skladba="${esc(s.g)}:${esc(s.id)}:1" data-n="${esc(s.ime)}, napeto">Napeto</button>` : '<span></span>'}</div>`;

/* 3D sličice šele, ko so kartice na zaslonu */
const oko = new IntersectionObserver(v => { for (const e of v) if (e.isIntersecting) { oko.unobserve(e.target); narisi(e.target); } }, { rootMargin: '200px' });
function opazuj() { oko.disconnect(); document.querySelectorAll('[data-model]').forEach(e => oko.observe(e)); }
async function narisi(e) {
  const a = D.assets.find(x => x.p === e.dataset.model);
  try { const s = await (await import('./modeli.js')).slicica(url(a)); if (e.isConnected) e.innerHTML = `<img src="${s}" alt="" width="100%">`; } catch (x) { console.warn('Model', a.p, x); }
}

/* ------------------------------------------------------------ predvajanje: naenkrat ena stvar */
const zv = new Audio(); let igraZdaj = null, okvir = null, ura = 0;
function ustavi() { zv.pause(); okvir?.remove(); okvir = null; clearTimeout(ura); igraZdaj = null; oznaciPredvajanje(); }
function predvajaj(k, zagon) { const isti = igraZdaj === k; ustavi(); if (!isti) { igraZdaj = k; zagon(); oznaciPredvajanje(); } }
function oznaciPredvajanje() {
  document.querySelectorAll('[data-zvok], [data-skladba]').forEach(b => {
    const on = igraZdaj === (b.dataset.zvok || b.dataset.skladba);
    b.classList.toggle('on', on); b.setAttribute('aria-label', `${on ? 'Ustavi' : 'Predvajaj'}: ${b.dataset.n}`);
    if (!b.classList.contains('nap')) b.textContent = on ? '⏹' : '▶';
  });
}
zv.onended = ustavi;
function igrajZvok(a) { zv.src = url(a); zv.play().catch(e => { if (e.name !== 'AbortError') { ustavi(); $('[data-stanje]').textContent = `Zvoka ni mogoče predvajati: ${ime(a.p)}`; } }); }
function igrajSkladbo(k) {
  const [igra, id, napeto] = k.split(':'), s = skladbe.find(x => x.g === igra && x.id === id);
  okvir = document.createElement('iframe'); okvir.hidden = true; okvir.allow = 'autoplay'; okvir.src = `glasba.html?${new URLSearchParams({ igra, id, napeto })}`;
  document.body.append(okvir);
  if (s.konec) ura = setTimeout(ustavi, s.konec * 1000);
}
addEventListener('message', e => {
  if (e.origin !== location.origin || !e.data?.orodjarna || e.source !== okvir?.contentWindow || !e.data.napaka) return;
  ustavi(); $('[data-stanje]').textContent = `Skladbe ni mogoče predvajati: ${e.data.napaka}`;
});

/* ------------------------------------------------------------ okno s podrobnostmi */
const okno = $('[data-okno]'); let pogled3d = null, odprt = null;
function pocisti() { pogled3d?.zapri(); pogled3d = null; odprt = null; }
async function pokazi(p) {
  const a = D.assets.find(x => x.p === p);
  pocisti(); odprt = p;
  okno.innerHTML = `<div class="dl">${a.t === 'model' ? '<div class="tri" data-tri><span class="dim">Nalagam model …</span></div>' : `<img class="chk" src="${esc(url(a))}" alt="${esc(a.naslov || ime(p))}">`}
    <div><h2>${esc(a.naslov || ime(p))}</h2><div data-deli></div>
    <dl><dt>Pot</dt><dd>${esc(p)}</dd><dt>Velikost</dt><dd>${velikost(a.b)}${a.w ? ` · ${a.w} × ${a.h}` : ''}</dd><dt>Vir</dt><dd>${esc(a.vir || 'ni naveden v CREDITS.md')}</dd>
    ${a.s ? `<dt>Pregled</dt><dd>${STANJE[a.s].join(' ')}${a.opomba ? `<br>${esc(a.opomba)}` : ''}</dd>` : ''}${a.neraba ? `<dt>Raba</dt><dd class="wa">morda neuporabljeno: ${esc(a.neraba)}</dd>` : ''}</dl>
    ${a.prompt ? `<details><summary>Prompt</summary>${esc(a.prompt)}</details>` : ''}
    <div class="gumbi"><button class="mg-btn mg-btn--ghost mg-btn--small" data-korak="-1" aria-label="Prejšnja">←</button><button class="mg-btn mg-btn--ghost mg-btn--small" data-korak="1" aria-label="Naslednja">→</button><button class="mg-btn mg-btn--small" data-zapri>Zapri</button></div></div></div>`;
  if (!okno.open) okno.showModal();
  if (a.t !== 'model') return;
  const el = okno.querySelector('[data-tri]');
  try {
    const v = await (await import('./modeli.js')).pogled(el, url(a));
    if (odprt !== p || !el.isConnected) { v.zapri(); return; }
    pogled3d = v;
    if (v.deli.length > 1) {
      const d = okno.querySelector('[data-deli]');
      d.innerHTML = `<select aria-label="Del modela"><option value="-1">Vsi deli (${v.deli.length})</option>${v.deli.map((n, i) => `<option value="${i}">${esc(n)}</option>`).join('')}</select>`;
      d.firstChild.onchange = e => v.pokazi(+e.target.value);
    }
  } catch (e) { console.warn(e); if (el.isConnected) el.textContent = 'Modela ni mogoče prikazati (za 3D je potreben internet).'; }
}
function korak(n) { const i = vidni.findIndex(a => a.p === odprt); if (i >= 0 && vidni.length > 1) pokazi(vidni[(i + n + vidni.length) % vidni.length].p); }
okno.onclose = pocisti;
okno.onclick = e => { const k = e.target.closest('[data-korak]'); if (k) { const n = k.dataset.korak; korak(+n); okno.querySelector(`[data-korak="${n}"]`).focus(); } else if (e.target === okno || e.target.closest('[data-zapri]')) okno.close(); };
okno.onkeydown = e => { if (e.target.tagName !== 'SELECT' && /^Arrow(Left|Right)$/.test(e.key)) { e.preventDefault(); korak(e.key === 'ArrowLeft' ? -1 : 1); } };

/* ------------------------------------------------------------ vnos */
const naslov = () => history.replaceState(null, '', '#' + new URLSearchParams(pogled === 'asseti' ? { pogled, igra: f.g, vrsta: f.t } : { pogled }));
function izberi(k, v) { f[k] = v; naslov(); izris(); $(`[data-${k}="${CSS.escape(v)}"]`)?.focus(); }
$('[data-igre]').onclick = e => { const b = e.target.closest('button'); if (b) izberi('g', b.dataset.g); };
$('[data-vrste]').onclick = e => { const b = e.target.closest('button'); if (b) izberi('t', b.dataset.t); };
$('[data-isci]').oninput = e => { f.q = e.target.value; if (D) izris(); };
$('[data-osvezi]').onclick = osvezi;
$('[data-seznam]').onclick = e => {
  const z = e.target.closest('[data-zvok]'), s = e.target.closest('[data-skladba]'), p = e.target.closest('[data-p]');
  if (z) predvajaj(z.dataset.zvok, () => igrajZvok(D.assets.find(a => a.p === z.dataset.zvok)));
  else if (s) predvajaj(s.dataset.skladba, () => igrajSkladbo(s.dataset.skladba));
  else if (p) pokazi(p.dataset.p);
};
/* ob vrnitvi na stran pokaži nove datoteke (npr. sveže slike Codexa) */
addEventListener('focus', () => { if (D && pogled === 'asseti' && Date.now() - zadnjic > 5000) osvezi(); });

/* zavihka: popis assetov se prebere šele ob prvem ogledu */
function odpri(v) {
  pogled = v === 'asseti' || v === 'primerjave' ? v : 'napredek'; naslov();
  document.querySelectorAll('[data-pogled]').forEach(e => { e.hidden = e.dataset.pogled !== pogled; });
  document.querySelectorAll('[data-pogledi] button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === pogled));
  $('[data-osvezi]').hidden = pogled !== 'asseti'; $('[data-stanje]').textContent = '';
  napredek(pogled === 'napredek', { zdaj: $('[data-zdaj]'), poraba: $('[data-poraba]'), claude: $('[data-claude]'), zagoni: $('[data-zagoni]'), stanje: $('[data-stanje]') });
  if (pogled === 'asseti') { if (!skladbe.length) naloziSkladbe(); osvezi(); } else ustavi();
  const pr = $('[data-primerjava]'); if (pogled === 'primerjave' && !pr.src) pr.src = '/primerjave/three-187/';
}
$('[data-pogledi]').onclick = e => { const v = e.target.dataset.v; if (v && v !== pogled) odpri(v); };
odpri(pogled);
