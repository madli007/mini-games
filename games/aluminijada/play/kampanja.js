/* ALUMINIJADA — kampanja.js: zavihek Kampanja (poglavja, kartica misije, izbira svojega obrata) in potek misije — pogovor, igra, izid, ponovitev, namig po treh neuspehih. */
import { POGLAVJA, KMALU, misija, nadaljuj, naslednja, nastavitveMisije, odprta, poglavje, zvezdic } from '../data/kampanja/index.js';
import { cilji, GOVORCI, pogojBesedilo, potez, razlog, VRSTE } from '../data/kampanja/besedila.js';
import { OBRAT, OBRATI } from '../data/obrati.js';
import { WEAPONS } from '../data/weapons.js';

const NAMIG_PO = 3, esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
/** Tri zvezdice iz bitov; nove = biti, ki so bili osvojeni zdaj (za animacijo). */
export const zvezdeHTML = (z, nove = 0) => { const n = zvezdic(z); return `<span class="al-zv3" role="img" aria-label="Zvezdice: ${n} od 3">${[1, 2, 4].map(b => `<i class="${z & b ? 'is-da' : ''} ${nove & b ? 'is-nova' : ''}">${z & b ? '★' : '☆'}</i>`).join('')}</span>`; };
const vrstica = (da, txt, ob = '') => `<li class="${da ? 'is-da' : ''}"><i aria-hidden="true">${da ? '★' : '☆'}</i><span>${txt}</span>${ob ? `<small>${ob}</small>` : ''}</li>`;

export class Kampanja {
  /** o: { napredek (play/napredek.js), gost, ime(): vzdevek, start(cfg, on) → obljuba, igra(): trenutna Tekma, meni(): nazaj v meni, risi(): nariše zavihek, oddaj(podatki) → XP, placaj(), privzetObrat() } */
  constructor(o) { this.o = o; this.izbrana = null; this.zapored = {}; this.pripravljen = false; o.napredek.ready.then(() => { this.pripravljen = true; o.risi(); }); }
  get obrat() { return this.o.napredek.zapis.obrat || this.o.privzetObrat(); }
  /** Kratek predlog za druge zavihke: { id, ime, zacetek } ali null, ko je vse opravljeno. */
  get predlog() { if (!this.pripravljen) return null; const m = this.o.napredek.m, d = nadaljuj(m); return d ? { id: d.id, ime: d.ime, zacetek: !Object.keys(m).length } : null; }
  izberi(id) { this.izbrana = id; }

  /* ---------- zavihek ---------- */
  html() {
    if (!this.pripravljen) return '<section class="mg-card"><div class="mg-empty"><span class="mg-spin"></span> Nalagam napredek …</div></section>';
    const m = this.o.napredek.m, d = misija(this.izbrana) || nadaljuj(m) || misija('1-1'); this.izbrana = d.id;
    return `<section class="mg-card al-kobrat"><label class="mg-label" for="kampObrat">Tvoj obrat</label><span class="al-ekipa__o" style="--c:${OBRAT[this.obrat].barva}"><i aria-hidden="true">${OBRAT[this.obrat].znak}&#xFE0E;</i><select id="kampObrat" data-kampobrat>${OBRATI.map(x => `<option value="${x.id}" ${x.id === this.obrat ? 'selected' : ''}>${esc(x.ime)}</option>`).join('')}</select></span>${this.o.gost ? '<p class="al-opomba">Igraš kot gost: napredek kampanje ostane samo na tej napravi.</p>' : ''}</section>
      ${POGLAVJA.map(p => this.poglavje(p, m, d)).join('')}<section class="mg-card al-kmalu"><h2 class="mg-title">Kmalu</h2><p class="mg-muted">${KMALU.join(' · ')}</p></section>`;
  }
  poglavje(p, m, d) {
    const zv = p.misije.reduce((a, q) => a + zvezdic(m[q.id]?.z || 0), 0);
    return `<section class="mg-card al-pogl"><h2 class="mg-title">${p.id}. ${p.ime} <small>${zv}/${p.misije.length * 3} ★</small></h2><p class="mg-muted">${p.opis}</p>
      <ol class="al-pot">${p.misije.map(q => { const o = odprta(q.id, m), z = m[q.id]?.z || 0, v = VRSTE[q.vrsta]; return `<li class="${z & 1 ? 'is-da' : ''}"><button type="button" class="al-postaja ${q.vrsta === 'sef' ? 'is-sef' : ''} ${o ? '' : 'is-zaprta'}" data-a="misija" data-v="${q.id}" aria-pressed="${q.id === d.id}" aria-label="${q.id} ${esc(q.ime)}, ${o ? `zvezdic: ${zvezdic(z)}` : 'zaklenjena'}"><i aria-hidden="true">${o ? v[0] : '🔒'}</i><b>${q.id}</b></button>${zvezdeHTML(z)}</li>`; }).join('')}</ol>
      ${p.misije.includes(d) ? this.kartica(d, m) : ''}</section>`;
  }
  kartica(d, m) {
    const o = odprta(d.id, m), q = m[d.id] || { z: 0, n: 0 }, v = VRSTE[d.vrsta], prej = POGLAVJA.flatMap(p => p.misije).find(x => naslednja(x.id) === d), p = d.pravila || {}, orozja = WEAPONS.filter(w => d.jaz.zaloga[w.id]);
    return `<div class="al-misija" id="kartica"><small><span aria-hidden="true">${v[0]}</span> ${v[1]} · ${d.id}</small><h3>${esc(d.ime)}</h3><p>${esc(d.opis)}</p>
      <ul class="al-pogoji">${vrstica(q.z & 1, cilji(d))}${d.zvezdici.map((c, i) => vrstica(q.z & (2 << i), pogojBesedilo(d, c))).join('')}</ul>
      <p class="al-zaloga">${orozja.length ? orozja.map(w => `<span title="${esc(w.name)}"><i aria-hidden="true">${w.icon}</i>${esc(w.name)}${d.jaz.zaloga[w.id] > 0 ? ` ×${d.jaz.zaloga[w.id]}` : ''}</span>`).join('') : '<span>Brez orožij</span>'}</p>
      ${p.najPotez ? `<p class="mg-muted">Na voljo ${p.najPotez === 1 ? 'je ena sama poteza' : `je največ ${potez(p.najPotez)}`}.</p>` : ''}${q.p != null ? `<p class="mg-muted">Tvoj najboljši izid: ${potez(q.p)}.</p>` : ''}
      ${o ? `<button type="button" class="mg-btn mg-btn--primary mg-btn--big mg-btn--block" data-a="misijago" data-v="${d.id}" id="go">Začni</button>` : `<p class="al-opomba">🔒 Odpre se, ko opraviš misijo ${prej.id} ${esc(prej.ime)} (dovolj je ena zvezdica).</p>`}</div>`;
  }
  /** Vrne true, če je klik njen. */
  klik(a, v) {
    if (a === 'misija') { this.izbrana = v; this.o.risi(); document.querySelector('#kartica')?.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); return true; }
    if (a === 'misijago') { if (odprta(v, this.o.napredek.m)) this.zacni(v); return true; }
    return false;
  }
  zamenjajObrat(id) { this.o.napredek.obrat(id); this.o.risi(); }

  /* ---------- potek ---------- */
  govorci(cfg) {
    const n = cfg.teams.find(t => t.stran && !t.bot?.t?.includes('mirna'))?.obrat || 'pcp', g = (ime, obrat) => ({ ime, obrat });
    return { joze: g(GOVORCI.joze, 'joze'), livar: g(GOVORCI.livar, 'llt'), jaz: g(this.o.ime() || 'Ti', cfg.teams[0].obrat), nasprotnik: g(OBRAT[n].ime, n) };
  }
  /** poskusno: ?debug=1&misija=… — napredka in nagrad ne zapiše. */
  async zacni(id, { poskusno = false, brezPogovora = false } = {}) {
    const d = misija(id); if (!d) return; this.izbrana = id;
    const cfg = nastavitveMisije(d, { obrat: this.obrat }), govorci = this.govorci(cfg); let r = null;
    const da = await this.o.start(cfg, {
      misija: d, exit: () => this.vMeni(), again: () => this.zacni(id, { poskusno, brezPogovora: true }),
      izid: s => { r = this.zapisi(d, s, poskusno); }, konecMisije: () => this.izid(d, r, govorci, poskusno),
    });
    if (!da) return;
    const n = this.o.napredek; if (brezPogovora || (!poskusno && n.zapis.vid.includes(id))) return;
    this.o.igra().govori({ vrstice: d.pogovor.prej, govorci, konec: () => { if (!poskusno) n.videl(id); } });
  }
  vMeni() { this.o.meni(true); }
  zapisi(d, s, poskusno) {
    const { izid, z, st } = s.misija, uspeh = izid === 'uspeh', o = { uspeh, z, potez: st.potez, razlog: izid, xp: 0, prva: false, novih: 0, prej: 0 };
    this.zapored[d.id] = uspeh ? 0 : (this.zapored[d.id] || 0) + 1; if (poskusno) return o;
    Object.assign(o, this.o.napredek.izid(d.id, o)); o.xp = this.o.oddaj({ d, uspeh, potez: st.potez, prva: o.prva, novih: o.novih }); return o;
  }
  izid(d, r, govorci, poskusno) {
    const g = this.o.igra(), sled = naslednja(d.id), kartica = () => {
      this.o.placaj();                                                   // obvestila o nagradah šele zdaj, da ne prekrijejo pogovora
      const kaj = (b, t) => vrstica(r.z & b, t, r.z & b ? '' : (r.prej & b) ? 'že osvojeno' : 'manjka'), namig = this.zapored[d.id] >= NAMIG_PO;
      const html = r.uspeh ? `<div class="al-card al-izid" style="--c:var(--mg-yellow)"><small>${d.id} ${esc(d.ime)}</small><h2>Misija opravljena!</h2>${zvezdeHTML(r.z, r.z & ~r.prej)}<ul class="al-pogoji">${kaj(1, cilji(d))}${d.zvezdici.map((c, i) => kaj(2 << i, pogojBesedilo(d, c))).join('')}</ul>${r.xp ? `<p class="al-xp">+${r.xp} XP</p>` : ''}${r.prva && sled && !poskusno ? `<p class="al-odklep">🔓 ${poglavje(sled.id) !== poglavje(d.id) ? `Novo poglavje: ${poglavje(sled.id).ime}` : `Odprta je misija ${sled.id} ${esc(sled.ime)}`}</p>` : ''}${!sled ? '<p>To je za zdaj konec poti. Naslednja poglavja še nastajajo.</p>' : ''}
        <div class="mg-row" style="justify-content:center">${sled ? '<button type="button" class="mg-btn mg-btn--primary" data-do="naprej">Naprej</button>' : ''}<button type="button" class="mg-btn" data-do="znova">Še enkrat</button><button type="button" class="mg-btn mg-btn--ghost" data-do="exit">Kampanja</button></div></div>`
        : `<div class="al-card al-izid" style="--c:#ff8a7a"><small>${d.id} ${esc(d.ime)}</small><h2>Ni uspelo</h2><p>${esc(razlog(d, r.razlog))}</p>${namig ? `<p class="al-namig"><b>💡 Namig</b> ${esc(d.namig)}</p>` : ''}<div class="mg-row" style="justify-content:center"><button type="button" class="mg-btn mg-btn--primary" data-do="znova">Še enkrat</button><button type="button" class="mg-btn mg-btn--ghost" data-do="exit">Kampanja</button></div></div>`;
      g.ustavi(html, { znova: () => this.zacni(d.id, { poskusno, brezPogovora: true }), exit: () => this.vMeni(), naprej: () => { this.izbrana = sled.id; this.vMeni(); } });
      if (r.uspeh) [1, 2, 4].filter(b => r.z & b).forEach((b, i) => setTimeout(() => { if (!g.dead) g.zvok.play('zvezdica', 0.7, 1 + i * 0.14); }, 700 + i * 260)); if (r.prva && sled) setTimeout(() => { if (!g.dead) g.zvok.play('odklep', 0.6); }, 1700);
    };
    // uganka z enim strelom: postavitev se takoj ponovi, kartica z namigom pride šele po treh zgrešenih
    if (!r.uspeh && d.pravila?.najPotez === 1 && this.zapored[d.id] % NAMIG_PO) { g.hud.hint(`${razlog(d, r.razlog)} Postavljam znova …`, 1500); setTimeout(() => { if (!g.dead && this.o.igra() === g) this.zacni(d.id, { poskusno, brezPogovora: true }); }, 1300); return; }
    if (r.uspeh && (r.prva || poskusno)) g.govori({ vrstice: d.pogovor.potem, govorci, konec: kartica }); else kartica();
  }
}
