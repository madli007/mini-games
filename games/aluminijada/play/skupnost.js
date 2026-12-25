/* ALUMINIJADA — skupnost.js: karte igralcev v izbirniku — moji osnutki in objave, objavljene karte drugih (novo, največ igrane), predogledi po vidnosti, umik objave. V meniju in lobbyju isti element.
   Karta iz baze je tuj vnos: gre skozi preveriZapis, ime in vzdevek pa sta povsod samo besedilo. */
import { hub, ui } from '../../../shared/hub.js';
import * as S from '../../../shared/storage.js';
import { dodajLastno, register } from '../data/maps/index.js';
import { besediloNapake, preveriZapis } from '../engine/lastna.js';
import { Osnutki } from '../editor/osnutki.js';
import { predogled } from './predogled.js';

const { esc } = ui, HKRATI = 4, IZBRANE = 'aluminijada:lastne', NAJ_IZBRANIH = 6;
const ZAVIHKI = [['moje', 'Moje karte'], ['new', 'Novo'], ['popular', 'Največ igrane']];

/* ---------- izbrane karte ostanejo znane tudi po osvežitvi (lokalno) ---------- */
export function zapomniIzbrano(id) { const z = register.zapis(id); if (!z) return; const l = beriIzbrane().filter(q => q.id !== id); S.save(IZBRANE, [{ id, z, m: register.meta(id) }, ...l].slice(0, NAJ_IZBRANIH)); }
const beriIzbrane = () => { const l = S.load(IZBRANE, []); return Array.isArray(l) ? l.filter(q => q && typeof q.z === 'string') : []; };
export function naloziIzbrane() { for (const q of beriIzbrane().reverse()) try { dodajLastno(JSON.parse(q.z), { objava: q.m?.objava, avtor: q.m?.avtor, avtorIme: q.m?.avtorIme }); } catch { /* pokvarjen vnos izpusti */ } }

export class Skupnost {
  constructor() {
    this.el = document.createElement('div'); this.el.className = 'al-skupnost'; this.zavihek = 'moje'; this.seznami = new Map(); this.podatki = new Map(); this.caka = []; this.tece = 0; this.osnutki = new Osnutki({ hub, shramba: S, spremenjeno: () => this.risi() }); this.usklajeno = false;
    this.el.addEventListener('click', e => { const b = e.target.closest('button[data-s]'); if (b && !b.disabled) this.klik(b.dataset); });
    this.oko = 'IntersectionObserver' in globalThis ? new IntersectionObserver(l => { for (const e of l) if (e.isIntersecting) { this.oko.unobserve(e.target); this.pokazi(e.target); } }, { rootMargin: '120px' }) : null;
  }
  /** Vstavi se v izbirnik; izbrana = shranjena izbira karte, izberi(oznaka) po dotiku; vSobi = urejevalnik v novem zavihku, da igralec ne zapusti sobe. */
  vstavi(mesto, { izbrana, izberi, vSobi = false }) {
    this.izbrana = izbrana; this.cilj = vSobi ? ' target="_blank"' : ''; this.izberi = izberi; mesto.replaceChildren(this.el); this.osnutki.beri(); this.risi();
    if (!this.usklajeno) { this.usklajeno = true; this.osnutki.uskladiVse().catch(() => {}); this.nalozi('moje'); }
  }
  get povezava() { return hub.link('games/aluminijada/editor.html'); }
  /** Seznam objavljenih; napaka (ni povezave ali tabele) ostane v tem delu in ne ustavi izbirnika. */
  async nalozi(k) {
    if (k === 'moje' && (!hub.userId || hub.guest)) { this.seznami.set(k, []); this.risi(); return; }
    this.seznami.set(k, null); this.risi();
    try { this.seznami.set(k, await hub.listLevels(k === 'moje' ? { userId: hub.userId, limit: 30 } : { sort: k, limit: 60 })); } catch (e) { console.warn('karte igralcev:', e?.message || e); this.seznami.set(k, 'napaka'); }
    this.risi();
  }
  osvezi() { this.seznami.clear(); this.nalozi(this.zavihek); if (this.zavihek !== 'moje') this.nalozi('moje'); }

  /** Moje karte: osnutki in moje objave, ki tu nimajo osnutka. */
  moje() {
    const l = this.seznami.get('moje'), objave = Array.isArray(l) ? l : [], os = this.osnutki.seznam, vzete = new Set();
    return [...os.map(o => { const q = objave.find(x => x.id === o.objava?.id); if (q) vzete.add(q.id); return { k: 'o' + o.n, osnutek: o, objava: q || null }; }), ...objave.filter(q => !vzete.has(q.id)).map(q => ({ k: q.id, osnutek: null, objava: q }))];
  }
  /** Podatki ene kartice: { r: rezultat preveriZapis, meta } ali null, dokler jih ni. */
  daj(k) {
    if (k[0] === 'o' && /^o\d+$/.test(k)) {
      const o = this.osnutki.daj(+k.slice(1)); if (!o) return null; const kl = o.zig; let v = this.podatki.get(kl); if (!v) { v = { r: preveriZapis(o.zapis), meta: {} }; this.podatki.set(kl, v); }
      if (o.objava && v.r.karta?.id === o.objava.oznaka) v.meta = { objava: o.objava.id, avtor: hub.userId, avtorIme: hub.profile?.nickname }; return v;
    }
    return this.podatki.get(k) || null;
  }
  async prenesi(k) {
    let v; try { const L = await hub.getLevel(k); v = L ? { r: preveriZapis({ ...L.data, ime: L.name }), meta: { objava: L.id, avtor: L.user_id, avtorIme: L.nickname } } : { ni: 'Karta je umaknjena.' }; } catch { return { ni: 'Karte ni bilo mogoče naložiti.', znova: 1 }; }
    this.podatki.set(k, v); return v;
  }
  /** Predogled kartice, ko pride v bližino zaslona; največ štirje prenosi hkrati. */
  pokazi(c) {
    const k = c.dataset.k, v = this.daj(k); if (v) { this.narisi(c, v); return; }
    this.caka.push(c); this.naprej();
  }
  naprej() {
    while (this.tece < HKRATI && this.caka.length) {
      const c = this.caka.shift(); if (!c.isConnected) continue; this.tece++;
      this.prenesi(c.dataset.k).then(v => { for (const x of this.el.querySelectorAll('canvas[data-k]')) if (x.dataset.k === c.dataset.k) this.narisi(x, v); }).finally(() => { this.tece--; this.naprej(); });
    }
  }
  narisi(c, v) {
    const b = c.closest('.al-prizorisce'), n = b?.querySelector('[data-napaka]'); if (v.r?.karta) { predogled(c, v.r.karta); b?.setAttribute('aria-pressed', this.izbrana === v.r.karta.id); return; }
    const e = v.r?.napake?.[0]; if (n) n.textContent = v.ni || (e?.k === 'novejsa' ? 'Za to karto osveži igro.' : c.dataset.k[0] === 'o' && !v.ni ? 'Dokončaj jo v urejevalniku.' : 'Te karte ni mogoče igrati.'); b?.classList.add('is-slaba');
    if (e && c.dataset.k[0] === 'o') c.title = besediloNapake(e);
  }
  async klik({ s, v }) {
    if (s === 'zavihek') { this.zavihek = v; if (this.seznami.get(v) === undefined || this.seznami.get(v) === 'napaka') this.nalozi(v); else this.risi(); }
    else if (s === 'znova') this.nalozi(this.zavihek);
    else if (s === 'umakni') {
      const q = this.seznami.get('moje')?.find?.(x => x.id === v); if (!q || !await ui.confirm(`Karta »${q.name}« ne bo več na seznamu skupnosti. Tvoj osnutek ostane.`, { title: 'Umik karte', yes: 'Umakni', danger: true })) return;
      try { await hub.deleteLevel(v); for (const o of this.osnutki.seznam) if (o.objava?.id === v) this.osnutki.shrani(o.n, { objava: null }); this.podatki.delete(v); ui.toast('Karta je umaknjena.', { icon: '🗑️' }); this.osvezi(); } catch { ui.toast('Umik ni uspel. Preveri povezavo in poskusi znova.'); }
    } else if (s === 'izberi') {
      const d = this.daj(v) || await this.prenesi(v), r = d.r?.karta ? dodajLastno(d.r.q, d.meta) : null;
      if (!r?.karta) { ui.toast(d.ni || besediloNapake(d.r.napake[0])); return; }
      zapomniIzbrano(r.karta.id); this.izbrana = r.karta.id; this.izberi(r.karta.id);
    }
  }
  kartica({ k, osnutek: o, objava: q }, moje) {
    const ime = o?.zapis.ime || q?.name || '', vel = o ? o.zapis.vel.toUpperCase() : { 60: 'S', 80: 'M', 120: 'L' }[q?.width] || '', n = q?.plays || 0;
    const igr = `${n} ${n === 1 ? 'igralec' : n === 2 ? 'igralca' : n === 3 || n === 4 ? 'igralci' : 'igralcev'}`;
    return `<div class="al-kartica"><button type="button" class="al-prizorisce" data-s="izberi" data-v="${esc(k)}" aria-pressed="false"><canvas width="200" height="90" data-k="${esc(k)}" aria-hidden="true"></canvas><b>${esc(ime)}</b>${moje ? `<span>${q ? '🌍 Objavljeno' : 'Osnutek'}</span>` : `<span class="al-avtor">${ui.who(q, 'sm', { link: false, title: false })}</span>`}<em data-napaka></em><small>${vel}${q ? ` · ${igr}` : ''}</small></button>
      ${moje ? `<div class="al-kartica__g">${o ? `<a class="mg-btn mg-btn--small mg-btn--ghost"${this.cilj} href="${esc(this.povezava + (this.povezava.includes('?') ? '&' : '?') + 'osnutek=' + o.n)}">Uredi</a>` : ''}${q ? `<button type="button" class="mg-btn mg-btn--small mg-btn--ghost" data-s="umakni" data-v="${esc(q.id)}">Umakni</button>` : ''}</div>` : ''}</div>`;
  }
  risi() {
    if (!this.izberi) return;
    const moje = this.zavihek === 'moje', l = this.seznami.get(this.zavihek), kartice = moje ? this.moje() : Array.isArray(l) ? l.map(q => ({ k: q.id, osnutek: null, objava: q })) : [];
    const sporocilo = l === 'napaka' ? `<p class="al-opomba">Karte skupnosti trenutno niso dosegljive.${moje ? ' Svoje osnutke lahko igraš tudi brez povezave.' : ' Svoje karte in prizorišča lahko igraš tudi brez povezave.'} <button type="button" class="mg-btn mg-btn--small" data-s="znova">Poskusi znova</button></p>` : l === null && !kartice.length ? '<p class="mg-muted">Nalagam karte …</p>' : !kartice.length ? `<p class="mg-muted">${moje ? 'Tu še ni nobene karte. Nariši prvo v urejevalniku.' : 'Nihče še ni objavil karte. Bodi prvi!'}</p>` : '';
    this.el.innerHTML = `<div class="mg-tabs al-vrste">${ZAVIHKI.map(([v, t]) => `<button type="button" class="mg-tab" aria-selected="${this.zavihek === v}" data-s="zavihek" data-v="${v}">${t}</button>`).join('')}<a class="mg-btn mg-btn--small mg-btn--cyan"${this.cilj} href="${esc(this.povezava)}">✏️ Nariši karto</a></div>${sporocilo}<div class="al-prizorisca">${kartice.map(q => this.kartica(q, moje)).join('')}</div>`;
    this.caka = []; for (const c of this.el.querySelectorAll('canvas[data-k]')) { if (this.oko && !this.podatki.has(c.dataset.k)) this.oko.observe(c); else this.pokazi(c); }
  }
}
