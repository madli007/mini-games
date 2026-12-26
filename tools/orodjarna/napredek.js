/* ORODJARNA — napredek.js: zavihek Napredek — kaj teče zdaj, poraba Codexa, zadnji zagoni (podatki: /api/napredek, tools/lib/napredek.mjs).
   Zgornji del je čista logika (testi). */
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

/** 0:41, 12:05, 1:02:09 */
export function trajanje(ms) {
  const s = Math.max(0, Math.round(ms / 1000)), h = Math.floor(s / 3600), d = n => String(n).padStart(2, '0');
  return h ? `${h}:${d(Math.floor(s / 60) % 60)}:${d(s % 60)}` : `${Math.floor(s / 60)}:${d(s % 60)}`;
}
/** Preostali čas v ms ali null, če ga ni iz česa oceniti. */
export function preostane(o, zdaj) {
  const t = zdaj - o.zacetek;
  if (o.ostane != null) return Math.max(0, o.ostane - (zdaj - (o.zdajOd || zdaj)));
  if (o.vrsta === 'slike' && o.n > 0) return Math.max(0, o.od * ((o.slike || []).reduce((v, s) => Math.max(v, s.m || 0), o.zacetek) - o.zacetek) / o.n - t);
  return o.prej ? Math.max(0, o.prej - t) : null;
}
/** Odstotek 0–100 ali null (neznan): po številu enot, sicer po trajanju prejšnjega zagona (največ 95). */
export function odstotek(o, zdaj) {
  if (o.od) return Math.round(100 * (o.n || 0) / o.od);
  return o.prej ? Math.min(95, Math.round(100 * (zdaj - o.zacetek) / o.prej)) : null;
}
export function ostaneBesedilo(ms) {
  if (ms == null) return 'preostali čas še ni znan';
  if (ms < 5000) return 'vsak hip';
  return ms < 60000 ? 'še manj kot minuto' : `še približno ${Math.round(ms / 60000)} min`;
}
/** Izid zagona: [razred, besedilo]. */
export function izid(o) {
  if (o.tece) return ['', 'teče'];
  if (!o.konec) return ['wa', 'prekinjeno'];
  return [{ ok: 'dobro', ustavljeno: 'wa' }[o.izid] || 'er', o.povzetek || { ok: 'končano', ustavljeno: 'ustavljeno' }[o.izid] || 'napaka'];
}
export function kdaj(ms, zdaj) {
  const a = new Date(ms), b = new Date(zdaj), ura = `${a.getHours()}:${String(a.getMinutes()).padStart(2, '0')}`;
  const dni = Math.round((new Date(b.getFullYear(), b.getMonth(), b.getDate()) - new Date(a.getFullYear(), a.getMonth(), a.getDate())) / 864e5);
  return dni === 0 ? ura : dni === 1 ? `včeraj ${ura}` : `${a.getDate()}. ${a.getMonth() + 1}. ${ura}`;
}

/** 950, 12 tisoč, 3,4 mio */
export function zetoni(n) { return n < 1000 ? String(n) : n < 999500 ? `${Math.round(n / 1000)} tisoč` : `${(n / 1e6).toFixed(n < 1e7 ? 1 : 0).replace('.', ',')} mio`; }

/* ------------------------------------------------------------ izris */
const crta = (p, r = '') => `<div class="bar ${r}${p == null ? ' neznano' : ''}"><i style="width:${p ?? 30}%"></i></div>`;
const napake = l => (l?.length ? `<div class="fail"><b class="er">Neuspešno: ${l.length}</b>${l.map(n => `<code>${esc(n)}</code>`).join('')}</div>` : '');

function zdajHtml(o, zdaj) {
  const p = odstotek(o, zdaj), veliko = o.vrsta === 'godot' ? `Korak ${Math.min(o.od, o.n + 1)} od ${o.od}` : o.od ? `${o.n || 0} / ${o.od}` : p == null ? 'Teče' : `približno ${p} %`;
  const slike = o.slike ? `<div class="thumbs">${o.slike.map((s, i) => (s.p ? `<img src="../../${esc(s.p)}?v=${s.m}" alt="${esc(s.ime)}" title="${esc(s.ime)}">`
    : `<div class="wait${i === o.slike.findIndex(x => !x.p) ? ' on' : ''}">${esc(s.ime)}</div>`)).join('')}</div>` : '';
  return `<div class="box"><div class="now-h"><strong>${esc(o.ime)}</strong><span class="dim num">teče ${trajanje(zdaj - o.zacetek)}</span></div>
    <div class="big num">${veliko}</div>${crta(p, o.napake?.length ? 'bad' : '')}
    <div class="now-h num"><span class="zdaj">${o.zdaj ? `${o.vrsta === 'slike' ? 'Na vrsti' : 'Zdaj'}: ${esc(o.zdaj)}${o.zdajOd && zdaj - o.zdajOd > 2000 && o.vrsta !== 'slike' ? ` (${trajanje(zdaj - o.zdajOd)})` : ''}` : ''}</span><span>${ostaneBesedilo(preostane(o, zdaj))}</span></div>
    ${slike}${napake(o.napake)}</div>`;
}
/** Kaj Claude dela: [naslov, čas, pojasnilo]. */
export function deloBesedilo(s, zdaj) {
  if (!s.tece) return [`Claude: ${s.projekt}`, `končal ob ${kdaj(s.t, zdaj)}`, 'čaka nate ali na opravilo v ozadju'];
  const korak = s.vseh ? `Korak ${Math.min(s.vseh, s.n + 1)} od ${s.vseh}${s.korak ? `: ${s.korak}` : ''}` : 'brez seznama korakov';
  return [`Claude dela: ${s.projekt}`, `že ${trajanje(zdaj - s.od)}`, s.vprasanje ? 'čaka na tvoj odgovor' : zdaj - s.t > 120000 ? `${korak} (zadnji znak ob ${kdaj(s.t, zdaj)})` : korak];
}
function deloHtml(l, zdaj) {
  return l.map(s => { const [a, b, c] = deloBesedilo(s, zdaj); return `<div class="box delo"><div class="now-h"><strong>${esc(a)}</strong><span class="dim num">${b}</span></div>${s.tece && s.vseh ? crta(Math.round(100 * s.n / s.vseh)) : ''}<div class="zdaj${s.tece ? '' : ' dim'}">${esc(c)}</div></div>`; }).join('');
}
function porabaHtml(u, zdaj) {
  if (!u) return '<p class="dim">Še ni podatka. Zapiše se ob zagonu AI slik.</p>';
  const r = p => (p >= 90 ? 'bad' : p >= 75 ? 'warn' : ''), mimo = Date.parse(u.reset) < zdaj;
  const del = (n, p, pod) => `<div class="now-h num"><span>${n}</span><b>${p == null ? '–' : p + ' %'}</b></div>${p == null ? '' : crta(p, r(p))}<div class="dim">${pod}</div>`;
  return `${del('5-urno okno', mimo ? 0 : u.h5, mimo ? 'okno se je že ponastavilo' : `ponastavitev ob ${kdaj(Date.parse(u.reset), zdaj)}`)}<br>${del('Teden', u.week, `stanje ob zadnjem zagonu AI slik, ${kdaj(Date.parse(u.t.replace(' ', 'T') + 'Z'), zdaj)}`)}`;
}
/* Glavna številka so novi žetoni (vhod, zapis v predpomnilnik, izhod); branje iz predpomnilnika je veliko, a ceneje, zato posebej. */
function claudeHtml(c, zdaj) {
  if (c === undefined || (c && !c.delo)) return '<p>Orodjarna še teče s staro kodo. Zapri njeno okno in jo znova zaženi (orodjarna.cmd).</p>';
  if (!c) return '<p class="dim">Berem dnevnike Claude Code …</p>';
  if (!c.dni7.novi && !c.dni7.izhod) return '<p class="dim">V zadnjih 7 dneh ni zapisov Claude Code na tem računalniku.</p>';
  const okno = (n, v) => `<tr><td>${n}</td><td class="num"><b>${zetoni(v.novi + v.izhod)}</b></td><td class="num dim">${zetoni(v.pred)}</td></tr>`;
  const max = c.projekti[0].novi + c.projekti[0].izhod;
  return `<table class="cl"><thead><tr><th>Žetoni</th><th>Novi</th><th>Iz predpomnilnika</th></tr></thead><tbody>${okno('Zadnjih 5 ur', c.ur5)}${okno('Danes', c.danes)}${okno('Zadnjih 7 dni', c.dni7)}</tbody></table>
    <h3>Projekti, 7 dni</h3>${c.projekti.map(p => `<div class="now-h num"><span class="zdaj">${esc(p.ime)}</span><b>${zetoni(p.novi + p.izhod)}</b></div>${crta(Math.round(100 * (p.novi + p.izhod) / max))}`).join('')}
    <details data-seje><summary>Največje seje, 7 dni</summary>${c.seje.map(s => `<div class="now-h num"><span class="zdaj">${esc(s.projekt)} <span class="dim">${kdaj(s.od, zdaj)}</span></span><b>${zetoni(s.novi + s.izhod)}</b></div>`).join('')}</details>
    <p class="dim">Samo Claude Code na tem računalniku. Odstotek omejitve paketa vidiš v aplikaciji Claude.</p>`;
}
function vrstica(o, zdaj) {
  const [r, b] = izid(o);
  return `<tr><td class="num">${kdaj(o.zacetek, zdaj)}</td><td>${esc(o.ime)}${o.args && o.vrsta === 'simulacija' ? ` <span class="dim">${esc(o.args)}</span>` : ''}${o.napake?.length ? `<details><summary>Kaj ni uspelo</summary>${o.napake.map(n => `<code>${esc(n)}</code>`).join('')}</details>` : ''}</td>
    <td class="num">${o.konec ? trajanje(o.konec - o.zacetek) : '–'}</td><td class="${r}">${esc(b)}</td></tr>`;
}

let ura = 0, vklopljeno = false;
const zadnje = new Map();
function vstavi(el, html) { if (zadnje.get(el) !== html) { el.innerHTML = html; zadnje.set(el, html); } }

/** Vklopi ali izklopi osveževanje. el: { zdaj, poraba, claude, zagoni, stanje }. */
export function napredek(on, el) {
  vklopljeno = on; clearTimeout(ura);
  if (on) osvezi(el); else document.title = 'Orodjarna';
}
async function osvezi(el) {
  let tecejo = [];
  try {
    const r = await fetch('/api/napredek');
    if (!r.ok) throw new Error(r.status === 404 ? 'strežnik ne pozna napredka, znova ga zaženi' : await r.text());
    const d = await r.json();
    if (!vklopljeno) return;
    tecejo = d.opravila.filter(o => o.tece);
    const seje = d.claude?.delo || [], dela = seje.find(s => s.tece);
    vstavi(el.zdaj, tecejo.map(o => zdajHtml(o, d.zdaj)).join('') + deloHtml(seje, d.zdaj) || '<div class="box"><div class="now-h"><strong>Nič ne teče</strong></div><p class="dim">Ko poženeš teste, AI slike, Godot izvoz ali simulacijo ali ko Claude dela, se napredek pokaže tukaj.</p></div>');
    vstavi(el.poraba, porabaHtml(d.poraba, d.zdaj));
    const odprto = el.claude.querySelector('[data-seje]')?.open;
    vstavi(el.claude, claudeHtml(d.claude, d.zdaj));
    if (odprto) el.claude.querySelector('[data-seje]')?.setAttribute('open', '');
    vstavi(el.zagoni, d.opravila.filter(o => !o.tece).map(o => vrstica(o, d.zdaj)).join('') || '<tr><td colspan="4" class="dim">Še ni zagonov.</td></tr>');
    el.stanje.textContent = '';
    const p = tecejo[0] && odstotek(tecejo[0], d.zdaj);
    document.title = tecejo[0] ? `${p == null ? '' : p + ' % · '}${tecejo[0].ime}` : dela ? `Claude dela · ${dela.projekt}` : 'Orodjarna';
  } catch (e) { if (vklopljeno) el.stanje.textContent = `Napredka ni mogoče prebrati: ${e.message === 'Failed to fetch' ? 'strežnik ne teče (node tools/orodjarna.mjs)' : e.message}`; }
  if (vklopljeno) { clearTimeout(ura); ura = setTimeout(() => osvezi(el), tecejo.length ? 1000 : 2000); }
}
