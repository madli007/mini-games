/* ALUMINIJADA — meni.js: meni igre — začetni zaslon z »Igraj« in ploščicami načinov, proti botom ali na eni napravi (postavitev strani, ekipe, karta, pravila tekme, ocena trajanja), trening in pravila z orožji. */
import { OBRATI, OBRAT, STRANI } from '../data/obrati.js';
import { SKUPINE, WEAPONS } from '../data/weapons.js';
import { TEZAVNOSTI, TEZAVNOST } from '../data/boti.js';
import { KAKOVOST, VRSTNI } from '../view/kakovost.js';
import { izberiKarto, IZBIRE, jeIzbiraKarte, jeSeme, MAX_IME, novoSeme, OPISI, POSTAVITVE, privzeto, veljavne, zaShrambo } from './nastavitve.js';
import { dostopnostHTML, drugo, glasnostHTML, izbirnikHTML, kodaIz, kopiraj, narisiPredoglede } from './karta.js';
import { najljubse } from './nagrade.js';
import { gameAch } from '../../../shared/achievements.js';
import { postaviMeni } from '../../../shared/meni.js';

/** Pogledi za začetnim zaslonom (»doma«) in njihovi naslovi. */
const POGLEDI = [['solo', 'Proti botom'], ['kampanja', 'Kampanja'], ['izzivi', 'Dnevni izziv in naloge'], ['soba', 'S prijatelji'], ['tekma', 'Na eni napravi'], ['vadba', 'Trening'], ['moje', 'Moji rezultati'], ['pravila', 'Pravila']];
const cas = m => (m < 1 ? 1 : Math.round(m));

export class Meni {
  /** o: { esc, set: shranjene nastavitve (objekt), shrani(), tekma(cfg), vadba(cfg), ustvariSobo(), vSobo(koda), gost, naprava, vloga(v) = preklop v profil ali TV, obvesti(besedilo), uvod(), stat() → statistika, dosezeni() → Set ključev, objavljena(), oprema: povezava v trgovino ali nič, skupnost: play/skupnost.js ali nič }; tekma in vadba dobita še izbiro karte */
  constructor(el, o) {
    this.el = el; this.o = o; this.zavihek = o.naprava ? 'soba' : 'doma'; this._c = {};
    el.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b || b.disabled) return; if (b.type === 'submit') e.preventDefault(); this.klik(b); });
    el.addEventListener('change', e => { const t = e.target; if (t.dataset.kampobrat != null) this.o.kampanja.zamenjajObrat(t.value); if (t.dataset.obrat != null) this.obrat(+t.dataset.obrat, t.value); if (t.dataset.bot != null) this.spremeni(r => { r.ekipe[+t.dataset.bot].bot = t.value; }); });
    el.addEventListener('input', e => { const t = e.target; if (t.dataset.glasnost != null) { this.o.set.glasnost = +t.value; t.nextElementSibling.textContent = t.value + ' %'; this.o.shrani(); this.o.godba?.(); } if (t.dataset.glasba != null) { this.o.set.glasba = +t.value; t.nextElementSibling.textContent = t.value + ' %'; this.o.shrani(); this.o.godba?.(); } if (t.dataset.ime != null) { this.c.ekipe[+t.dataset.ime].ime = t.value.slice(0, MAX_IME); this.zapisi(); } });
  }
  get kljuc() { return ['solo', 'doma'].includes(this.zavihek) ? 'solo' : 'tekma'; }
  get c() { const k = this.kljuc; return this._c[k] || (this._c[k] = veljavne({ ...this.o.set[k], seme: jeSeme(this.o.set[k]?.seme) ? this.o.set[k].seme : novoSeme() }, k === 'solo')); }
  zapisi() { this.o.set[this.kljuc] = zaShrambo(this.c); this.o.shrani(); }
  /** Izbira karte za vadbo: { map, seme }. */
  get v() { const v = this.o.set.vadba; if (!jeIzbiraKarte(v?.map) || !jeSeme(v.seme)) this.o.set.vadba = { map: jeIzbiraKarte(v?.map) ? v.map : 'auto', seme: novoSeme() }; return this.o.set.vadba; }
  get idKarte() { return this.zavihek === 'vadba' ? izberiKarto(this.v.map, this.v.seme, 2, 1) : this.c.dejansko.map; }
  spremeniKarto(f) { if (this.zavihek === 'vadba') { f(this.v); this.o.shrani(); this.risi(); } else this.spremeni(f); }
  /** Odigrano ozemlje se ne ponovi samo od sebe: meni po tekmi pokaže novo. */
  novoOzemlje() { const c = this.c; c.seme = novoSeme(); this._c[this.kljuc] = veljavne(zaShrambo(c), this.kljuc === 'solo'); this.zapisi(); }
  /** Sprememba nastavitev: preveri, shrani in nariši. */
  spremeni(f) { const r = zaShrambo(this.c); f(r); this._c[this.kljuc] = veljavne(r, this.kljuc === 'solo'); this.zapisi(); this.risi(); }
  obrat(i, id) { this.spremeni(r => { const j = r.ekipe.findIndex(t => t.obrat === id); if (j >= 0) r.ekipe[j].obrat = r.ekipe[i].obrat; r.ekipe[i].obrat = id; }); }
  klik(b) {
    const { a, v, k } = b.dataset;
    if (b.closest('[data-skupnost]')) return;                          // svoj del ureja play/skupnost.js
    if (this.o.kampanja?.klik(a, v) || this.o.izzivi?.klik(a, v)) return;
    if (a === 'zavihek') this.odpri(v);
    else if (a === 'post') this.spremeni(r => { r.postavitev = v; });
    else if (a === 'izb') this.spremeni(r => { r[k] = +v; });
    else if (a === 'karta') this.spremeniKarto(r => { r.map = v; });
    else if (a === 'drugo') this.spremeniKarto(drugo);
    else if (a === 'koda') { const id = kodaIz(this.el.querySelector('#kodaKarte').value); if (id) this.spremeniKarto(r => { r.map = id; }); else this.o.obvesti('Te kode ne poznam. Primer: o:grici:m:k7f2q9'); }
    else if (a === 'kopiraj') kopiraj(this.idKarte);
    else if (a === 'nasprot') this.spremeni(r => { r.ekipe.length = Math.min(r.ekipe.length, +v + 1); while (r.ekipe.length < +v + 1) r.ekipe.push({ bot: r.ekipe.at(-1).bot }); });
    else if (a === 'vsibot') this.spremeni(r => { for (const t of r.ekipe) if (t.bot) t.bot = v; });
    else if (a === 'bot') this.spremeni(r => { r.ekipe[+v].bot = r.ekipe[+v].bot ? '' : 'kovinar'; });
    else if (a === 'dodaj') this.spremeni(r => { r.ekipe.push({}); });
    else if (a === 'brisi') this.spremeni(r => { r.ekipe.splice(+v, 1); });
    else if (a === 'stran') this.spremeni(r => { r.ekipe[+v].stran = (r.ekipe[+v].stran + 1) % 5; });
    else if (a === 'hitra') this.spremeni(r => Object.assign(r, privzeto(this.c.aktivne.length, true)));
    else if (a === 'privzeto') this.spremeni(r => Object.assign(r, { units: 0, hp: 100, tTurn: 0, zaboji: 35, mine: 1, voda: 0 }));
    else if (a === 'kakovost') { this.o.set.kakovost = v; this.o.shrani(); this.risi(); }
    else if (a === 'ozadja') { this.o.set.ozadja = v; this.o.shrani(); this.risi(); }
    else if (/^(veliki|dva)-[01]$/.test(a)) { const [i, n] = a.split('-'); this.o.set[i] = n === '1'; this.o.shrani(); this.risi(); }
    else if (a === 'uvod') this.o.uvod();
    else if (a === 'ustvari') this.o.ustvariSobo();
    else if (a === 'vloga') this.o.vloga(v || null);
    else if (a === 'vstopi') this.o.vSobo(this.el.querySelector('#koda').value);
    else if (a === 'start') this.zacni();
    else if (a === 'vadba') this.o.vadba({ map: this.idKarte, teams: [{ obrat: this.c.ekipe[0].obrat, ime: '', imena: OBRAT[this.c.ekipe[0].obrat].imena }], units: 1, vadba: true, voda: 0, zaboji: 35 }, this.v.map);
  }
  izbira(naslov, k, f) { const c = this.c; return `<div><span class="mg-label">${naslov}</span><div class="mg-tabs">${IZBIRE[k].map(v => `<button type="button" class="mg-tab" aria-selected="${c[k] === v}" data-a="izb" data-k="${k}" data-v="${v}">${f(v)}</button>`).join('')}</div></div>`; }
  soba() {
    const { gost, naprava } = this.o;
    return `<section class="mg-card mg-stack"><h2 class="mg-title">Vsak na svoji napravi</h2><p>2 do 10 igralcev, vsak na svojem telefonu ali računalniku. Prazna mesta vodijo boti. Obrat in stran izbere vsak sam.</p>${gost ? '<p class="al-opomba">Kot gost v sobo ne moreš. Izberi vzdevek ali to napravo uporabi kot skupni zaslon.</p><button type="button" class="mg-btn mg-btn--cyan mg-btn--block" data-a="vloga" data-v="">Izberi vzdevek</button>' : ''}
      <button type="button" class="mg-btn mg-btn--primary mg-btn--big mg-btn--block" data-a="ustvari" ${gost ? 'disabled' : ''}>Ustvari sobo</button>
      <form class="mg-row" onsubmit="return false"><input class="mg-input al-koda" id="koda" maxlength="6" placeholder="Koda sobe" aria-label="Koda sobe" autocomplete="off" autocapitalize="characters" spellcheck="false"><button type="submit" class="mg-btn mg-btn--cyan" data-a="vstopi" ${gost ? 'disabled' : ''}>Pridruži se</button></form></section>
      <section class="mg-card mg-stack"><h2 class="mg-title">📺 Bojišče na TV-ju</h2>${naprava ? '<p>Ta naprava je skupni zaslon in ne zaseda sedeža. Ustvari sobo ali vpiši kodo; igralci se pridružijo s telefoni.</p><button type="button" class="mg-btn mg-btn--small mg-btn--ghost" data-a="vloga" data-v="">Igram na tej napravi</button>' : '<p>Prenosnik ali TV kaže bojišče, vsak igra s svojim telefonom. Na napravi ob TV-ju odpri to stran in pritisni spodnji gumb.</p><button type="button" class="mg-btn mg-btn--block" data-a="vloga" data-v="naprava">Ta naprava je samo zaslon</button>'}</section>${this.upravljanje()}`;
  }
  solo() { return this.tekma(true); }
  kampanja() { return this.o.kampanja.html(); }
  izzivi() { return this.o.izzivi.html(); }
  odpri(v) { this.zavihek = v; this.risi(); scrollTo(0, 0); }
  zacni() { const cfg = this.c.tekma(); this.o.tekma(cfg, this.c.map); this.novoOzemlje(); }
  /** Začetni zaslon: »Igraj« začne tekmo proti botom z zadnjimi nastavitvami, vse drugo je za ploščicami. */
  doma() {
    return `<div data-nacini></div><div class="mg-row al-vec"><button type="button" class="mg-btn mg-btn--small" data-a="zavihek" data-v="pravila">Pravila in orožja</button><button type="button" class="mg-btn mg-btn--small" data-a="zavihek" data-v="moje">Moji rezultati</button>${this.o.oprema ? `<a class="mg-btn mg-btn--small mg-btn--ghost al-oprema" href="${this.o.oprema}" title="Dodatki na čeladi in pokali v trgovini">👕 Oprema</a>` : ''}</div>`;
  }
  nacini(el) {
    const c = this.c, { kampanja, izzivi } = this.o, boti = c.aktivne.filter(t => t.bot), ravni = [...new Set(boti.map(t => t.bot))], p = kampanja?.predlog, d = izzivi?.dnevni.stanje, v = id => () => this.odpri(id);
    postaviMeni(el, {
      igraj: { id: 'go', opis: `Proti botom: ${boti.length}, ${ravni.length === 1 ? TEZAVNOST[ravni[0]].ime : 'različno močni'}, približno ${cas(c.ocena.min)} min`, klik: () => this.zacni() },
      nacini: [
        izzivi && { nacin: 'dnevni', opis: 'Pet strelov v pet tarč. Zraven so naloge z enim strelom.', klik: v('izzivi'), stanje: d?.besedilo, novo: d?.novo },
        kampanja && { nacin: 'kampanja', klik: v('kampanja'), stanje: p ? `${p.zacetek ? 'začni' : 'nadaljuj'}: ${p.id} ${p.ime}` : '' },
        { nacin: 'boti', ime: 'Nastavi tekmo', opis: 'Število in moč botov, ekipe, karta in pravila.', klik: v('solo') },
        { nacin: 'prijatelji', opis: '2–10 igralcev, vsak na svoji napravi.', klik: v('soba') },
        { nacin: 'naprava', klik: v('tekma') },
        { nacin: 'trening', opis: 'Vsa orožja brez omejitve in brez ure.', klik: v('vadba') },
      ],
    });
  }
  tekma(solo = false) {
    const c = this.c, { esc } = this.o, d = c.dejansko, n = c.aktivne.length, vsi = POSTAVITVE.find(p => p.id === c.postavitev), prosta = !vsi.n, skupaj = d.stevilo.reduce((a, b) => a + b, 0), m = cas(c.ocena.min), neenako = new Set(d.stevilo).size > 1;
    const vrsta = (t, i) => { const o = OBRAT[t.obrat], q = STRANI[c.strani[i]]; return `<li style="--c:${o.barva}">${c.ekipna || !vsi.stran ? `<${vsi.stran ? 'span' : `button type="button" data-a="stran" data-v="${i}" aria-label="Stran ${q.znak}, zamenjaj"`} class="al-stran al-stran--b" style="--s:${q.barva}">${q.znak}</${vsi.stran ? 'span' : 'button'}>` : ''}
      <span class="al-ekipa__o"><i aria-hidden="true">${o.znak}&#xFE0E;</i><select data-obrat="${i}" aria-label="Obrat ${i + 1}. ekipe">${OBRATI.map(x => `<option value="${x.id}" ${x.id === t.obrat ? 'selected' : ''}>${esc(x.ime)}</option>`).join('')}</select></span>
      ${t.bot ? `<select class="al-bot" data-bot="${i}" aria-label="Težavnost ${i + 1}. ekipe">${TEZAVNOSTI.map(q => `<option value="${q.id}" ${q.id === t.bot ? 'selected' : ''}>${q.ime}</option>`).join('')}</select>` : `<input class="mg-input" data-ime="${i}" maxlength="${MAX_IME}" value="${esc(t.ime)}" placeholder="${solo ? 'Ti' : 'Ime'}" aria-label="Ime igralca ${i + 1}. ekipe" autocomplete="off">`}
      ${solo ? '' : `<button type="button" class="al-x" data-a="bot" data-v="${i}" aria-pressed="${!!t.bot}" aria-label="Ekipo ${i + 1} vodi ${t.bot ? 'bot, zamenjaj z igralcem' : 'igralec, zamenjaj z botom'}" title="${t.bot ? 'Vodi bot' : 'Vodi igralec'}">${t.bot ? '🤖' : '👤'}</button>`}
      ${neenako ? `<small title="Kovinarjev">${d.stevilo[i]}×</small>` : ''}${prosta && n > 2 && !solo ? `<button type="button" class="al-x" data-a="brisi" data-v="${i}" aria-label="Odstrani ekipo">✕</button>` : ''}</li>`; };
    return `<section class="mg-card"><h2 class="mg-title">${solo ? 'Ti in boti' : 'Ekipe'}</h2>
      <div class="mg-tabs al-post">${POSTAVITVE.map(p => `<button type="button" class="mg-tab" aria-selected="${c.postavitev === p.id}" data-a="post" data-v="${p.id}">${p.ime}</button>`).join('')}</div>
      ${solo && prosta ? `<div class="al-nasp"><span class="mg-label">Botov</span><div class="mg-tabs">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(k => `<button type="button" class="mg-tab" aria-selected="${n - 1 === k}" data-a="nasprot" data-v="${k}">${k}</button>`).join('')}</div></div>` : ''}
      ${c.boti ? `<div class="al-nasp"><span class="mg-label">Težavnost vseh botov</span><div class="mg-tabs">${TEZAVNOSTI.map(q => `<button type="button" class="mg-tab" aria-selected="${c.aktivne.every(t => !t.bot || t.bot === q.id)}" data-a="vsibot" data-v="${q.id}" title="${q.opis}">${q.ime}</button>`).join('')}</div>${new Set(c.aktivne.filter(t => t.bot).map(t => t.bot)).size === 1 ? `<small class="mg-muted">${TEZAVNOST[c.aktivne.find(t => t.bot).bot].opis}</small>` : ''}</div>` : ''}
      <ul class="al-ekipe ${solo && !c.ekipna ? '' : 'is-polna'}">${c.aktivne.map(vrsta).join('')}</ul>
      ${prosta && n < 10 && !solo ? '<button type="button" class="mg-btn mg-btn--small" data-a="dodaj">+ Dodaj ekipo</button>' : ''}
      ${c.ekipna ? `<p class="mg-muted al-op">Soigralci si delijo zmago, na vrsti so izmenično po straneh. Strel zadene tudi svoje. Manjša stran dobi več kovinarjev.${c.postavitev === 'skupaj' ? ' Vsi boti so na isti strani proti ' + (solo ? 'tebi' : 'igralcem') + '; za bota kot soigralca izberi 2 proti 2 ali »Po meri«.' : ''}</p>` : ''}</section>
    <section class="mg-card"><h2 class="mg-title">Karta</h2>${izbirnikHTML(c.map, d.map, n, !!this.o.skupnost)}</section>
    <section class="mg-card"><h2 class="mg-title">Tekma</h2><div class="al-izbire">
      ${Object.keys(OPISI).map(k => this.izbira(OPISI[k].ime, k, OPISI[k].v)).join('')}
      <div><span class="mg-label">Ozadja</span><div class="mg-tabs">${[['slike', 'Slike'], ['klasicna', 'Klasična']].map(([v, t]) => `<button type="button" class="mg-tab" aria-selected="${this.o.set.ozadja === v}" data-a="ozadja" data-v="${v}">${t}</button>`).join('')}</div></div>
      <div><span class="mg-label">Kakovost slike</span><div class="mg-tabs">${['samo', ...VRSTNI].map(v => `<button type="button" class="mg-tab" aria-selected="${this.o.set.kakovost === v}" data-a="kakovost" data-v="${v}">${v === 'samo' ? 'Samodejno' : KAKOVOST[v].ime}</button>`).join('')}</div></div>${glasnostHTML(this.o.set.glasnost, this.o.set.glasba)}${dostopnostHTML(this.o.set)}</div>
      <div class="al-ocena"><span><b>~${m} min</b> ${n} ekip${n === 2 ? 'i' : n < 5 ? 'e' : ''} · ${skupaj} ${skupaj === 2 ? 'kovinarja' : skupaj < 5 ? 'kovinarji' : 'kovinarjev'} · ${d.tTurn} s na potezo · voda po ${d.voda}. krogu</span><button type="button" class="mg-btn mg-btn--small" data-a="hitra">Krajša tekma</button><button type="button" class="mg-btn mg-btn--small mg-btn--ghost" data-a="privzeto">Privzeto</button></div>
      <button type="button" class="mg-btn mg-btn--primary mg-btn--big mg-btn--block" data-a="start" id="go">Začni tekmo</button></section>`;
  }
  vadba() {
    return `<section class="mg-card"><h2 class="mg-title">Trening</h2><p>En sam kovinar, vsa orožja brez omejitve in brez ure. Preizkusi hojo, vrv, veter in orožja, ki potrebujejo mesto na karti.</p>${izbirnikHTML(this.v.map, this.idKarte, 0, !!this.o.skupnost)}
      <button type="button" class="mg-btn mg-btn--primary mg-btn--big mg-btn--block" data-a="vadba" id="go">Začni trening</button></section>${this.upravljanje()}`;
  }
  /** Statistika tekem, v katerih na tej napravi igra en sam človek, in dosežki. */
  moje() {
    const s = this.o.stat(), w = najljubse(s), imam = this.o.dosezeni(), vsi = gameAch('aluminijada', { hidden: true }), c = (v, t) => `<div><dt>${t}</dt><dd>${v}</dd></div>`;
    return `<section class="mg-card"><h2 class="mg-title">Moji rezultati</h2>${this.o.objavljena() ? '' : '<p class="al-opomba">Igra še ni objavljena, zato se rezultati, XP in dosežki še ne beležijo.</p>'}
      <dl class="al-moje">${c(s.tekme || 0, 'Tekem')}${c(s.zmage || 0, 'Zmag')}${c(s.izloceni || 0, 'Izločenih')}${c(s.naj || 0, 'Najboljša poteza')}${c(w ? `<span aria-hidden="true">${w.w.icon}</span> ${w.w.name}` : '—', w ? `Najljubše orožje (${w.n}×)` : 'Najljubše orožje')}</dl>
      <p class="mg-muted al-op">Štejejo tekme proti botom in v sobi. Ko vas več igra na eni napravi, igra ne ve, čigav je profil, zato dobite samo XP za odigrano tekmo.</p></section>
      <section class="mg-card"><h2 class="mg-title">Dosežki: ${vsi.filter(a => imam.has(a.key)).length} od ${vsi.length}</h2><ul class="al-orozja">${vsi.map(a => { const da = imam.has(a.key), skrit = a.hidden && !da; return `<li class="${da ? 'is-da' : ''}"><i aria-hidden="true">${skrit ? '❔' : a.icon}</i><div><b>${skrit ? 'Skrit dosežek' : a.title}${da ? ' ✔' : ''}</b><span>${skrit ? 'Odkrij ga med igro.' : a.desc}</span></div></li>`; }).join('')}</ul></section>`;
  }
  upravljanje() {
    return `<section class="mg-card"><h2 class="mg-title">Upravljanje</h2><div class="mg-grid mg-grid--2 al-help"><div><b>Tipkovnica in miška</b><ul><li><kbd>A</kbd> <kbd>D</kbd> ali <kbd>←</kbd> <kbd>→</kbd> hoja</li><li><kbd>Enter</kbd> ali <kbd>W</kbd> skok, dvakrat visok skok</li><li><kbd>↑</kbd> <kbd>↓</kbd> ali miška: namerjanje</li><li>drži <kbd>preslednico</kbd> za moč in spusti</li><li>ali z miško potegni v smer strela, nato klikni</li><li><kbd>Q</kbd> ali desni klik: omarica, <kbd>1</kbd>–<kbd>9</kbd> pogosta orožja, <kbd>T</kbd> vžigalnik</li><li><kbd>K</kbd> po strelu: končaj umik</li><li><kbd>Tab</kbd> gumbi na zaslonu, <kbd>Esc</kbd> premor ali zapri okno</li><li>kolesce in vlečenje z desnim gumbom: pogled</li></ul></div>
      <div><b>Telefon</b><ul><li>gumbi levo: hoja in skok</li><li>potegni po polju: smer strela, ▲ ▼ jo fino nastavita</li><li>drži »Ogenj« za moč in spusti</li><li>dva prsta: pogled in povečava</li></ul><b>Kljuka (vrv)</b><ul><li>← → niha, ↑ ↓ krajša in daljša, skok spusti</li><li>do 5 pripetij zapored, dokler se ne dotakneš tal</li></ul><b>Orožja z mestom na karti</b><ul><li>z miško ali prstom izberi mesto: zeleno gre, rdeče s križcem ne</li><li>↑ ↓ zavrti nosilec in požarni zid, <kbd>Shift</kbd> in puščice premikajo mesto</li></ul><b>Omarica</b><ul><li>po njej se premikaš s puščicami, <kbd>Enter</kbd> izbere</li></ul></div></div>${this.zavihek === 'soba' || this.zavihek === 'vadba' || this.zavihek === 'pravila' ? `<div class="al-izbire">${dostopnostHTML(this.o.set)}</div>` : ''}<p class="mg-muted al-op">Ogenj z dvema dotikoma: prvi pritisk začne nabirati moč, drugi ustreli. Viličar in dron takrat peljeta naprej, dokler smeri ne pritisneš še enkrat.</p></section>`;
  }
  pravila() {
    const { esc } = this.o, st = w => [w.salvo ? `${w.salvo} × ${w.dmg}` : w.drobci || w.nebo ? `${(w.drobci || w.nebo).n} × ${w.dmg}` : w.dmgMin ? `${w.dmgMin}–${w.dmg}` : w.okuzi ? `${w.dmg} na krog` : w.dmg || 'brez', w.zaboj ? 'samo iz zaboja' : w.ammo < 0 ? '∞' : w.ammo, w.od + '. krog'];
    return `<section class="mg-card"><h2 class="mg-title">Pravila</h2><ul class="al-pravila">
      <li><b>Cilj:</b> zadnja ekipa (ali stran) z živim kovinarjem zmaga. Kdor pade v vodo ali talino, je takoj izločen.</li>
      <li><b>Poteza:</b> premakni se, izberi orožje, pomeri in ustreli. Po strelu imaš nekaj sekund za umik. Če med potezo dobiš škodo, je poteze konec.</li>
      <li><b>Veter</b> je ob vsaki potezi nov in zanaša samo raketo iz kovičnika.</li>
      <li><b>Padec</b> do 60 enot je brez škode, višji boli, največ 40 točk.</li>
      <li><b>Zaboji</b> padajo od 2. kroga: orožje, pripomočki ali malica (+25 zdravja). Pobereš jih z dotikom, eksplozija jih uniči.</li>
      <li><b>Mina</b> se sproži, ko se približaš, in poči po 3 s. <b>Sod</b> poči, ko ga kaj zadene.</li>
      <li><b>Tla:</b> zemlja se koplje, kovina ima manjši krater, jeklo je neuničljivo.</li>
      <li><b>Prizorišča:</b> dvanajst krajev, vsak s svojo posebnostjo. V Livarni je namesto vode talina. V Valjarni in Sevojnu po vsakem strelu za 4 s stečejo trakovi in odpeljejo vse, kar je na njih, v smeri puščic. V Strežniški sobi in Menzi pošiljke z neba zadenejo strop. Jeklene celice v Razvoju se ne razstrelijo, v Menzi že na začetku čakajo tri malice, na ledu na Pohorju pa ti drsi.</li>
      <li><b>Konec šihta:</b> po izbranem krogu (običajno 12., na nekaterih prizoriščih prej) se voda dvigne po vsaki potezi.</li>
      <li><b>Strani:</b> soigralci zmagajo skupaj, tudi če je kdo že izločen. Škoda soigralcu ne šteje v tvojo statistiko.</li>
      <li><b>Žar</b> Livarskega lonca opeče vsakogar, ki ob obračunu stoji na njem (8 točk). Po dveh obračunih ugasne.</li>
      <li><b>Poteze ne končajo</b> Kljuka, Folija, Ctrl+Z, Padalo in Kava: po njih lahko še ustreliš.</li>
      <li><b>Redka orožja</b> (DROP TABLE, Mainframe, Viličar) dobiš samo iz zabojev z orožjem.</li>
      <li><b>Virus 🦠</b> vzame 8 točk ob koncu vsakega kroga in lahko izloči. Ozdravi ga zaboj z malico.</li>
      <li><b>Posodobitev ⏳:</b> zadeti v svoji naslednji potezi ne more hoditi, skakati ali voziti, strelja pa lahko.</li>
      <li><b>Kopija 💾:</b> kovinar se po izločitvi enkrat vrne na shranjeno mesto s 40 točkami, če so tam še tla.</li>
      <li><b>Vozili:</b> kovinar med vožnjo ostane na mestu. Če je zadet, izgubi nadzor nad vozilom.</li>
      <li><b>Prva poteza:</b> ekipa, ki začne tekmo, v njej še nima VPN.</li></ul><button type="button" class="mg-btn mg-btn--small al-uvodgumb" data-a="uvod">Ponovi uvod</button></section>
      <section class="mg-card"><h2 class="mg-title">Orožja</h2>${SKUPINE.map(([k, ime]) => `<h3 class="al-sk">${ime}</h3><ul class="al-orozja">${WEAPONS.filter(w => w.sk === k).map(w => { const [a, b, c] = st(w); return `<li><i aria-hidden="true">${w.icon}</i><div><b>${esc(w.name)}</b><span>${esc(w.opis)}</span><small>škoda ${a} · zaloga ${b} · ${w.zaboj ? 'redko' : w.od > 1 ? 'od ' + c.replace(' krog', ' kroga') : 'od začetka'}</small></div></li>`; }).join('')}</ul>`).join('')}</section>${this.upravljanje()}`;
  }
  risi() {
    const y = scrollY, f = document.activeElement?.dataset;
    const doma = this.zavihek === 'doma'; this.el.innerHTML = !doma ? `<div class="mg-row al-nazaj"><button type="button" class="mg-btn mg-btn--small mg-btn--ghost" data-a="zavihek" data-v="doma">← Meni</button><b>${POGLEDI.find(([id]) => id === this.zavihek)[1]}</b></div>${this[this.zavihek]()}` : `<section class="mg-card mg-card--glow mg-cover al-hero"><div class="mg-cover__icon" aria-hidden="true">🚀</div><h1 class="mg-title">Aluminijada</h1><p>Letne igre med obrati. Pomeri, upoštevaj veter in razstreli tla pod nasprotniki.</p></section>${this[this.zavihek]()}`;
    if (doma) this.nacini(this.el.querySelector('[data-nacini]'));
    const sk = this.el.querySelector('[data-skupnost]'); if (sk) this.o.skupnost.vstavi(sk, { izbrana: this.zavihek === 'vadba' ? this.v.map : this.c.map, izberi: id => this.spremeniKarto(r => { r.map = id; }) });
    narisiPredoglede(this.el); if (['kampanja', 'izzivi'].includes(this.zavihek)) this.o[this.zavihek]?.poIzrisu(this.el);
    scrollTo(0, y);
    if (f?.a) [...this.el.querySelectorAll(`[data-a="${f.a}"]`)].find(b => b.dataset.v === f.v && b.dataset.k === f.k)?.focus({ preventScroll: true });
  }
}
