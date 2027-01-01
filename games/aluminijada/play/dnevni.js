/* ALUMINIJADA — dnevni.js: dnevni izziv petih strelov — zapis poskusov (oblačni slot 'dnevni'), nadaljevanje po osvežitvi, vrstica med igro, izid, deljenje izida, lestvica in ogled strelov drugih.
   Postavitev in točke dneva naredi engine/dnevni.js. Zapis: { [dan]: { v: različica motorja, strel: [[kot, moč], …], tock, t: čas prvega strela, oddan } }; od dni pred zadnjimi 30 ostanejo samo točke { tock }. */
import { WEAPON } from '../data/weapons.js';
import { nastavitveMisije } from '../data/kampanja/index.js';
import { karta } from '../data/maps/index.js';
import { dnevni, jeDan, NAJ_TOCK, stevec, STRELOV } from '../engine/dnevni.js';
import { createGame } from '../engine/state.js';
import { step } from '../engine/step.js';
import { VERSION } from '../engine/version.js';

export const SLOT = 'dnevni', kljucDnevni = uid => `aluminijada:dnevni:${uid}`, DNI = 30, NIZ = 7;
const cel = (v, a, b) => Number.isInteger(v) && v >= a && v <= b, NAJ_DNI = 400;
const MES = ['januarja', 'februarja', 'marca', 'aprila', 'maja', 'junija', 'julija', 'avgusta', 'septembra', 'oktobra', 'novembra', 'decembra'];
export const lepDan = dan => `${+dan.slice(8)}. ${MES[dan.slice(5, 7) - 1]}`;

/* ---------- zapis ---------- */
export const veljavniStreli = (l, n = STRELOV) => Array.isArray(l) && l.length <= n && l.every(q => Array.isArray(q) && q.length === 2 && cel(q[0], 0, 1023) && cel(q[1], 1, 100));
/** Je poskus tega dneva končan (vseh pet strelov ali star zapis samo s točkami)? */
export const koncan = q => !!q && (!q.strel || q.strel.length === STRELOV);
/** Zavrže neveljavno; starejšim od zadnjih 30 odigranih dni pusti samo točke, nedokončane stare izpusti. */
export function preveriDnevne(v) {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return undefined;
  const out = {}, dni = Object.keys(v).filter(jeDan).sort().slice(-NAJ_DNI);
  dni.forEach((dan, i) => {
    const q = v[dan]; if (!q || typeof q !== 'object') return; const tock = cel(q.tock, 0, NAJ_TOCK) ? q.tock : 0;
    if (!q.strel) { out[dan] = { tock }; return; }
    if (!veljavniStreli(q.strel) || !q.strel.length) return;
    if (i < dni.length - DNI) { if (q.strel.length === STRELOV) out[dan] = { tock }; return; }
    out[dan] = { v: cel(q.v, 1, 1e6) ? q.v : 1, strel: q.strel.map(([a, p]) => [a, p]), tock, t: cel(q.t, 0, 1e15) ? q.t : 0, ...(q.oddan === true ? { oddan: true } : {}) };
  });
  return out;
}
/** Dva poskusa istega dne: velja tisti z več streli, pri enakem številu zgodnejši; točke se ne združujejo. Oddan je, če ga je oddala katerakoli naprava. */
export function zdruziDneva(a, b) {
  if (!a || !b) return a || b; if (!a.strel || !b.strel) return a.strel ? b : b.strel ? a : a.tock >= b.tock ? a : b;
  const q = a.strel.length !== b.strel.length ? (a.strel.length > b.strel.length ? a : b) : b.t < a.t || (b.t === a.t && b.tock > a.tock) ? b : a;
  return a.oddan || b.oddan ? { ...q, oddan: true } : q;
}
export function zdruziDnevne(a, b) { const x = preveriDnevne(a) || {}, y = preveriDnevne(b) || {}, o = {}; for (const d of new Set([...Object.keys(x), ...Object.keys(y)])) o[d] = zdruziDneva(x[d], y[d]); return preveriDnevne(o); }
const prej = dan => new Date(Date.parse(dan + 'T12:00:00Z') - 864e5).toISOString().slice(0, 10);
/** Koliko dni zapored, vključno s tem, je izziv končan. */
export function niz(z, dan) { let n = 0; for (let d = dan; koncan(z[d]); d = prej(d)) n++; return n; }

/** Zapis na tej napravi in v oblaku; gost in naprava brez igralca imata samo lokalnega. */
export class ZapisDnevnih {
  constructor({ hub, shramba, cloudSync, spremenjen = () => {} }) {
    this.k = kljucDnevni(hub.userId || 'gost'); this.S = shramba;
    this.cloud = hub.userId && !hub.guest && !hub.device ? cloudSync(hub, { slot: SLOT, rules: [{ name: 'dnevni', key: kljucDnevni, check: preveriDnevne, merge: zdruziDnevne }], onRemote: spremenjen }) : null;
    this.ready = this.cloud ? this.cloud.ready : Promise.resolve();
  }
  get vsi() { return preveriDnevne(this.S.load(this.k, null)) || {}; }
  dan(d) { return this.vsi[d] || null; }
  pisi(d, q) { this.S.save(this.k, preveriDnevne({ ...this.vsi, [d]: q })); }
  /** Vpiše strel št. n (od 1); false, če je zapis medtem spremenil drug zavihek ali druga naprava. */
  strel(d, n, prejsnji, a, p) {
    const q = this.dan(d) || { v: VERSION, strel: [], tock: 0, t: Date.now() };
    if (n > STRELOV || !q.strel || q.strel.length !== n - 1 || JSON.stringify(q.strel) !== JSON.stringify(prejsnji)) return false;
    this.pisi(d, { ...q, strel: [...q.strel, [a, p]] }); return true;
  }
  tocke(d, tock) { const q = this.dan(d); if (q?.strel) this.pisi(d, { ...q, tock }); }
  oddan(d) { const q = this.dan(d); if (q?.strel) this.pisi(d, { ...q, oddan: true }); }
}

/* ---------- ponovno igranje shranjenih strelov ---------- */
/** Na stanju s odigra strele brez prikaza; st = števec točk. Ustavi se, ko je na vrsti naslednji strel ali je konec. */
export function odigraj(s, strel, st) {
  const dalje = () => { for (let i = 0; i < 6000 && s.stage !== 'poteza' && s.stage !== 'konec'; i++) st.korak(s, step(s, null)); };
  dalje(); for (const [a, p] of strel) { if (s.stage !== 'poteza') break; st.korak(s, step(s, { m: 0, c: { k: 'ogenj', a, p } })); dalje(); }
  return s;
}
export const zacniDan = (dan, obrat) => { const d = dnevni(dan).d; return { d, cfg: nastavitveMisije(d, { obrat }) }; };
/** Točke shranjenih strelov, izračunane znova: { tock, streli }. */
export function izracunaj(dan, strel) { const { cfg } = zacniDan(dan), st = stevec(); odigraj(createGame(karta(cfg.map), cfg), strel, st); return { tock: st.tock, streli: st.streli }; }

/* ---------- besedila ---------- */
export const znakStrela = q => (q.zadeta ? '🎯' : q.tock >= 50 ? '🟡' : '⚪');
/** Brez kotov in moči, da ne izda rešitve. */
export const besediloIzida = (dan, streli, tock) => `Aluminijada ${+dan.slice(8)}. ${+dan.slice(5, 7)}.: ${streli.map(znakStrela).join('')} ${tock}`;
const vetrovno = v => (v ? `veter ${Math.abs(v)} ${v < 0 ? '←' : '→'}` : 'brez vetra');

/** Strele drugega igralca odigra pred očmi: pomeri, počaka in ustreli. */
export class Posnetek {
  constructor(strel) { this.vrsta = 'posnetek'; this.strel = strel; this.n = 0; this.k = 0; }
  korak(s) {
    if (s.stage !== 'poteza') return null; if (this.n !== s.turn) { this.n = s.turn; this.k = 0; }
    const q = this.strel[s.turn - 1]; if (!q) return null; const [a, p] = q; this.k++;
    return this.k === 25 ? { m: 0, c: { k: 'meri', a, p } } : this.k === 75 ? { m: 0, c: { k: 'ogenj', a, p } } : null;
  }
}

/* ---------- zavihek in potek ---------- */
export class Dnevni {
  /** o: { hub, ui, zapis: ZapisDnevnih, obrat(), start(cfg, on), igra(), meni(), risi(), oddaj(podatki) → XP, placaj() → obljuba, dan(): datum (preizkus) } */
  constructor(o) { this.o = o; this.pripravljen = false; o.zapis.ready.then(() => { this.pripravljen = true; this.dokoncaj(); o.risi(); }); }
  get dan() { return this.o.dan?.() || this.o.hub.dailySeed(); }
  /** Dan, ki ga je mogoče odigrati ali dokončati: včerajšnji začeti poskus ima prednost. */
  get naVrsti() { const vceraj = prej(this.dan), q = this.o.zapis.dan(vceraj); return q && !koncan(q) ? vceraj : this.dan; }
  /** Kratek podatek za ploščico v meniju: { besedilo, novo } ali null, dokler zapis ni prebran. */
  get stanje() {
    if (!this.pripravljen) return null;
    const q = this.o.zapis.dan(this.naVrsti);
    return koncan(q) ? { besedilo: `danes ${q.tock} točk`, novo: false } : { besedilo: q?.strel?.length ? 'začet poskus te čaka' : 'en poskus na dan', novo: true };
  }
  /** Pet strelov je shranjenih, izid pa ni bil oddan (stran se je zaprla med petim strelom). */
  dokoncaj() { for (const [dan, q] of Object.entries(this.o.zapis.vsi)) if (q.strel?.length === STRELOV && !q.oddan) this.oddaj(dan); this.o.placaj(); }
  /** Točke za lestvico se vedno izračunajo iz shranjenih strelov, ne iz prikaza. */
  oddaj(dan) {
    const z = this.o.zapis, q = z.dan(dan); if (!q || q.oddan || q.strel?.length !== STRELOV) return 0;
    const r = q.v === VERSION ? izracunaj(dan, q.strel) : { tock: q.tock, streli: [] }, { streli, tock } = r; z.tocke(dan, tock);
    const xp = this.o.oddaj({ dan, tock, v: q.v, strel: q.strel, vse: streli.length === STRELOV && streli.every(x => x.zadeta), niz: niz(z.vsi, dan) });
    z.oddan(dan); return xp;
  }

  html() {
    if (!this.pripravljen) return '<section class="mg-card"><div class="mg-empty"><span class="mg-spin"></span> Nalagam dnevni izziv …</div></section>';
    const dan = this.naVrsti, q = this.o.zapis.dan(dan), kon = koncan(q), { d, streli, map } = dnevni(dan), n = q?.strel?.length || 0, z = this.o.zapis.vsi, zap = niz(z, kon ? dan : prej(dan));
    const izid = kon && q.strel && q.v === VERSION ? (this.zadnji?.dan === dan ? this.zadnji : (this.zadnji = { dan, ...izracunaj(dan, q.strel) })) : null;
    return `<section class="mg-card al-dnevni"><h2 class="mg-title"><span aria-hidden="true">🎯</span> ${dan === this.dan ? 'Dnevni izziv' : 'Včerajšnji izziv'} <small>${lepDan(dan)}</small></h2>
      <p>${kon ? 'Današnji poskus je oddan. Jutri te čaka nova postavitev.' : 'Pet strelov, pet tarč, za vse enako. Šteje en sam poskus na dan.'}${zap > 1 ? ` <b>🔥 ${zap} dni zapored</b>` : ''}</p>
      <ol class="al-streli">${streli.map((s, i) => { const x = izid?.streli[i]; return `<li class="${x ? 'is-da' : i < n ? 'is-da' : ''}"><i aria-hidden="true">${WEAPON[s.w].icon}</i><b>${WEAPON[s.w].name}</b><small>${vetrovno(s.veter)}</small>${x ? `<em>${znakStrela(x)} ${x.tock}</em>` : i < n ? '<em>✔</em>' : ''}</li>`; }).join('')}</ol>
      ${kon ? `<p class="al-tocke"><b>${q.tock}</b> od ${NAJ_TOCK} točk</p><div class="mg-row"><button type="button" class="mg-btn mg-btn--cyan" data-a="dnvadi">Začni trening</button>${izid ? '<button type="button" class="mg-btn" data-a="dnkopiraj">Kopiraj izid</button>' : ''}</div><p class="mg-muted">Vadba ne šteje za lestvico in ne prinese nagrad.</p>`
        : `<button type="button" class="mg-btn mg-btn--primary mg-btn--big mg-btn--block" data-a="dngo" id="go">${n ? `Nadaljuj pri ${n + 1}. strelu` : 'Začni izziv'}</button><p class="mg-muted">${map.ime} · do 100 točk za bližino in še 100 za podrto tarčo. Poskus se začne s prvim strelom, do takrat lahko odideš.</p>`}
      ${this.o.hub.guest ? '<p class="al-opomba">Igraš kot gost: izid ostane samo na tej napravi.</p>' : ''}</section>
      <section class="mg-card"><div data-dnlestvica></div><p class="mg-muted al-op">${koncan(z[this.dan]) ? 'Klikni igralca na današnji lestvici in poglej njegovih pet strelov.' : 'Strele drugih lahko pogledaš, ko končaš svoj poskus.'}</p></section>`;
  }
  poIzrisu(el) {
    const e = el.querySelector('[data-dnlestvica]'); if (!e) return; const dan = this.dan, smem = koncan(this.o.zapis.dan(dan)), danes = { label: 'Danes', seed: dan };
    this.board = this.o.ui.leaderboard(e, { title: 'Lestvica', format: s => `${s} točk`, tabs: [danes, { label: 'Teden', period: 'week' }], ...(smem ? { onRow: (r, tr, t) => { if (t === danes) this.streliOd(dan, r); }, rowHint: (r, t) => (t === danes ? ' <span aria-hidden="true">👀</span>' : '') } : {}) });
  }
  klik(a) {
    if (a === 'dngo') { this.zacni(this.naVrsti); return true; }
    if (a === 'dnvadi') { this.zacni(this.naVrsti, { vadba: true }); return true; }
    if (a === 'dnkopiraj') { if (this.zadnji) this.kopiraj(this.zadnji); return true; }
    return false;
  }
  async kopiraj({ dan, streli, tock }) { const t = besediloIzida(dan, streli, tock); try { await navigator.clipboard.writeText(t); this.o.ui.toast('Izid kopiran.', { icon: '📋' }); } catch { this.o.ui.toast(t, { duration: 8000 }); } }

  /** Vrstica med igro: napis, desni napis in razkritje s točkami po strelih. */
  opis(d, dan, st, kdo) {
    const { streli } = dnevni(dan);
    return { ...d, brez: true, napis: s => [`Strel ${Math.min(STRELOV, s.turn)}/${STRELOV} · ${st.tock} točk`, kdo || ''], vec: () => `<p>${WEAPON[streli[Math.min(STRELOV - 1, st.streli.length)].w].name}: zadeni tarčo.</p><ul>${streli.map((q, i) => `<li><i aria-hidden="true">${st.streli[i] ? znakStrela(st.streli[i]) : '·'}</i>${WEAPON[q.w].name}<small>${st.streli[i] ? st.streli[i].tock : vetrovno(q.veter)}</small></li>`).join('')}</ul>` };
  }
  obvestiStrel(g, q) { g.hud.obvesti({ txt: `${q.zadeta ? 'Tarča je podrta!' : q.tock >= 50 ? 'Blizu!' : q.tock ? 'Mimo.' : 'Precej mimo.'} +${q.tock}`, teza: 9 }); if (q.zadeta) g.zvok.play('zvezdica', 0.7); }
  async zacni(dan, { vadba = false } = {}) {
    const z = this.o.zapis, q = vadba ? null : z.dan(dan); if (!vadba && koncan(q)) { this.o.risi(); return; }
    const { d, cfg } = zacniDan(dan, this.o.obrat()), st = stevec(), prejsnji = q?.strel ? [...q.strel] : []; let pokazanih = 0, xp = 0, drugje = false;
    const igraj = await this.o.start(cfg, {
      misija: this.opis(d, dan, st, vadba ? 'vadba' : ''), izhod: 'Izzivi', brezZnova: !vadba, naVrsti: s => `${s.turn}. strel: ${WEAPON[s.teams[0].w].name}, ${vetrovno(s.wind)}`,
      zacetek: s => { odigraj(s, prejsnji, st); pokazanih = st.streli.length; },
      exit: () => this.o.meni(), again: () => this.zacni(dan, { vadba }),
      po: (s, ev) => {
        const e = ev.find(x => x.e === 'strel');
        if (e && !vadba) { if (z.strel(dan, s.turn, prejsnji, e.a, e.p)) prejsnji.push([e.a, e.p]); else { drugje = true; this.o.ui.toast('Izziv se je nadaljeval drugje, nalagam zadnje stanje.'); setTimeout(() => { this.o.meni(); this.zacni(dan); }, 0); } }
        if (drugje) return;
        st.korak(s, ev); if (st.streli.length > pokazanih) { pokazanih = st.streli.length; if (!vadba) z.tocke(dan, st.tock); this.obvestiStrel(this.o.igra(), st.streli.at(-1)); }
      },
      izid: () => { if (!vadba) xp = this.oddaj(dan); }, konecMisije: () => this.izid(dan, st, { vadba, xp }),
    });
    if (igraj && vadba) this.o.igra().hud.hint('Trening: ta izid ne šteje', 2600);
  }
  izid(dan, st, { vadba, xp, kdo }) {
    const g = this.o.igra(), r = { dan, streli: st.streli, tock: st.tock }; if (!vadba && !kdo) this.zadnji = r; this.o.placaj().then(() => this.board?.refresh?.());
    g.ustavi(`<div class="al-card al-izid"><small>${kdo ? this.o.ui.esc(kdo) : vadba ? 'Trening' : 'Dnevni izziv'} · ${lepDan(dan)}</small><h2>${st.tock} točk</h2><p class="al-znaki" aria-hidden="true">${st.streli.map(znakStrela).join('')}</p>
      <ol class="al-streli">${st.streli.map(q => `<li class="is-da"><i aria-hidden="true">${WEAPON[q.w].icon}</i><b>${WEAPON[q.w].name}</b><em>${q.tock}</em></li>`).join('')}</ol>${xp ? `<p class="al-xp">+${xp} XP</p>` : ''}
      <div class="mg-row" style="justify-content:center"><button type="button" class="mg-btn mg-btn--primary" data-do="exit">Lestvica</button>${kdo ? '<button type="button" class="mg-btn" data-do="znova">Še enkrat</button>' : `${vadba ? '' : '<button type="button" class="mg-btn" data-do="kopiraj">Kopiraj izid</button>'}<button type="button" class="mg-btn mg-btn--cyan" data-do="vadi">Začni trening</button>`}</div></div>`,
    { exit: () => this.o.meni(true), kopiraj: () => this.kopiraj(r), vadi: () => this.zacni(dan, { vadba: true }), znova: () => this.poglej(dan, this.gledam.strel, kdo) });
  }

  /* ---------- streli drugih ---------- */
  async streliOd(dan, r) {
    if (!koncan(this.o.zapis.dan(dan))) return; let q = null;
    try { q = (await this.o.hub.getTopScores({ seed: dan, limit: 100, order: 'desc' })).find(x => x.user_id === r.user_id); } catch (e) { console.warn('streli:', e); }
    const m = q?.meta, dober = m && m.v === VERSION && veljavniStreli(m.strel) && m.strel.length === STRELOV && izracunaj(dan, m.strel).tock === q.score;
    if (!dober) { this.o.ui.toast('Posnetek ni na voljo.'); return; }
    this.poglej(dan, m.strel, r.nickname);
  }
  async poglej(dan, strel, kdo) {
    const { d, cfg } = zacniDan(dan, this.o.obrat()), st = stevec(); let pokazanih = 0; this.gledam = { strel };
    await this.o.start(cfg, {
      misija: this.opis(d, dan, st, kdo), izhod: 'Izzivi', vir: new Posnetek(strel), naVrsti: s => `${kdo}: ${s.turn}. strel`, exit: () => this.o.meni(true), again: () => this.poglej(dan, strel, kdo),
      po: (s, ev) => { st.korak(s, ev); if (st.streli.length > pokazanih) { pokazanih = st.streli.length; this.obvestiStrel(this.o.igra(), st.streli.at(-1)); } }, konecMisije: () => this.izid(dan, st, { kdo }),
    });
  }
}
