/* ALUMINIJADA — protokol.js: tekma v sobi na eni napravi. Vsaka naprava igra isti motor; vodja poteze pošilja vnose, ostali jih predvajajo malo za njim. Brez DOM, čas in omrežje dobi od zunaj.
     zacetek  { v, gid, mandat, cfg, sedezi }                                      host; vsaka naprava sama kliče createGame
     vnos     { gid, poteza, epoha, od, m, c }                                     vodja poteze ~10× na sekundo (net/trak.js), s ponovljenimi zadnjimi koraki
     izid     { gid, poteza, epoha, n, odtis }                                     vodja ob koncu poteze: število korakov in odtis
     prevzem  { v, gid, mandat, epoha, poteza, odtis, zapis, vodi, isti, ods }     host: potrjeni začetek poteze (odtis stanja na začetku) in kdo jo nadaljuje
     daj      { gid, poteza?, epoha?, od?, nov? }                                  vrzel (od = prvi manjkajoči korak) ali celo stanje; nov = naprava nima ničesar
     posnetek { v, gid, mandat, h, epoha, poteza, cilj, vodi, odtis, stanje, zapis, sedezi, ods }   host: začetek poteze (stanje je besedilo JSON) in njen dosedanji zapis
     utrip    { v, gid, mandat, epoha, poteza, korakov, odtis, ods, konec }        host vsaki 2 s
     grem { gid } · vzklik { gid, i } · star { gid }                               odhod, vzklik, druga različica igre
     oznaka   { gid, poteza, i, x, y }                                             oznaka na karti za svojo stran; v motor in odtis ne gre, nasprotnik in TV jo zavržeta
     tempo    { gid, h }                                                           želja hostu: 1 ali 2 = hitrost botov, 0 = preskoči potezo bota, -1 = preskoči na podelitev
     karta, dajkarto                                                               karta igralca po oznaki (net/karte.js); zacetek in posnetek nosita samo oznako
     odmev    { gid, t, za? }                                                      merjenje omrežja do vodje poteze (samo ?debug=1)
   Paket `vnos` ima h, kadar hitrost ni 1 (2 = pospešeno, 0 = preskok: poteza pride v enem kosu).
   Epoha je en sam števec za celo tekmo: vsak prevzem jo poveča, paketi z drugo epoho ne veljajo. Mandat zraste ob menjavi hosta; višji vedno velja, pri enakem host z manjšim id. */
import { jeKarta, karta, register } from '../data/maps/index.js';
import { jeOznakaLastne } from '../engine/lastna.js';
import { attach, clone, createGame } from '../engine/state.js';
import { step } from '../engine/step.js';
import { activeUnit } from '../engine/turn.js';
import { hashGame } from '../engine/hash.js';
import { VERSION } from '../engine/version.js';
import { NIC } from '../play/viri.js';
import { samoBoti } from '../play/cakanje.js';
import { Trak } from './trak.js';
import { dodajOznako, OZNAKE, vidiOznako, ZAMIK } from './vloge.js';

/** Časi v ms, koraki v 1/60 s. */
export const CAS = {
  paket: 100, utrip: 2000, tisina: 5000, prvic: 12000, odsoten: 20000, host: 5000, hostTiho: 8000, umiri: 1500, prosnja: 600, zastoj: 700, vzklik: 3000, oznaka: 400, preskok: 150,
  zamik: ZAMIK.oboje, skok: 180, ponovi: 12, pospesek: 1.25, naDt: 250,
};
export const VZKLIKI = ['👏', '😂', '😱', '🔥'];
const KORAK = 1000 / 60, OMREZJE = { vrsta: 'omrezje', korak: () => null };

/**
 * uid = jaz, gid = tekma; hostId() in present() → host sobe in prisotni (po vrsti prihoda); send(vrsta, vsebina) vsem.
 * ustvari() → { cfg: podatki za createGame, sedezi: [{ uid | null, ime, obrat, stran, bot: { t, z } }] } za novo tekmo.
 * clovek = vir vnosa človeka te naprave, bot(stanje, sedež, i) → vir bota (play/viri.js); pripravljen() = prikaz je naložen.
 * zamik() → koliko korakov za vodjo predvaja ta naprava (net/vloge.js, ZAMIK); odloca() → kdo sme pospešiti bote (host ali, če je ta TV, prvi igralec).
 * dnevnik = play/dnevnik.js: dobi vsak korak, tudi ponovno odigran, in ali ga je dal človek te naprave.
 * karte = net/karte.js ali nič: karto igralca, ki je ta naprava nima, zahteva od drugih in začne, ko pride.
 * nazaj = vrnitev po osvežitvi (najprej vprašaj druge), shranjeno / shrani = shramba zavihka; naStar() enkrat, ko tekma teče z drugo različico; opozori(besedilo) ob razliki v odtisu.
 */
export function createSeja({ uid, gid, hostId, present, send, ustvari, clovek, bot, pripravljen = () => true, now = Date.now, ura = () => performance.now(), zamik = () => CAS.zamik, odloca = () => null, nazaj = false, shranjeno = null, shrani = () => {}, version = VERSION, naStar = () => {}, naKonec = () => {}, dnevnik = null, karte = null, opozori = t => console.warn(t) }) {
  let g = null, s = null, p = null, prej = null, na = null, lead = false, star = false, vir = null, virZa = '', pravica = '', kasneje = [];
  let acc = 0, polni = true, poslano = 0, poslanoOb = -1e9, zadnji = now(), glas = now(), slisan = now(), utripOb = -1e9, prosilOb = -1e9, prosilVse = -1e9, posnetekOb = -1e9, vzklikOb = -1e9, starOb = -1e9, hitro = 1, zeKonec = false, ziv = false;
  let cakamKarto = null;                                             // { id, t, q, from }: začetek ali posnetek na karti, ki je še ni tu
  const mapa = id => (jeOznakaLastne(id) ? (karte || register).karta(id) : jeKarta(id) ? karta(id) : null);
  let tuja = 1, dodatek = 0, zastalo = false, doKonca = false, potezaOb = -1e9, oznake = [], oznakaOb = -1e9, merim = null, vrh = 0, medpomnilnik = null, rtt = null;
  const rojen = now(), manjka = new Map(), odsli = new Map(), drugi = new Map(), vzkliki = new Map(), stevec = { poslano: 0, bajtov: 0, razlik: 0, prevzemov: 0, posnetkov: 0, zastojev: 0 };
  const poslji = (t, q) => { stevec.poslano++; stevec.zadnji = t; send(t, { gid, ...q }); };

  /* ---------- kdo vodi ---------- */
  const mojSedez = () => (g ? g.sedezi.findIndex(q => q.uid === uid) : -1);
  const sedezPoteze = () => { const u = s && activeUnit(s); return u ? g.sedezi[u.team] : null; };
  /** Vodja trenutne poteze: razglašen s prevzemom, sicer igralec na sedežu, za bote pa host. */
  const vodja = () => (g.cilj === p.poteza ? g.vodi : sedezPoteze()?.uid || g.h);
  const kljuc = () => `${g.epoha}/${p.poteza}`;
  const vodim = () => !!p && !p.konec && !star && vodja() === uid && pravica === kljuc();
  /** Ima tuje sporočilo hosta prednost pred tem, kar vem? */
  const visji = (mandat, h) => !g || mandat > g.mandat || (mandat === g.mandat && h < g.h);
  const isti = (mandat, h) => !!g && mandat === g.mandat && h === g.h;
  /** Kdo mora biti host: host sobe, razen če ima drugo različico ali je kot vodja obmolknil. */
  const nadomestek = () => {                                        // k-ti prisotni počaka k × 3 s, če je tudi prejšnji brez povezave
    const T = now(), k = present().filter(id => id !== g.h && !drugi.has(id)).indexOf(uid);
    return k >= 0 && T - slisan >= CAS.hostTiho + k * 3000;
  };
  const glavni = () => {
    const T = now(), slab = id => T - (drugi.get(id) ?? -1e9) < CAS.utrip * 3 || (g && !lead && id === g.h && id !== uid && (T - slisan >= CAS.hostTiho || odsli.has(id)));
    const h = hostId(); return h && !slab(h) ? h : [...new Set([...present(), uid])].find(id => !slab(id));
  };

  const ljudi = () => g.sedezi.filter(q => q.uid).length, vsiVen = () => !!g && samoBoti(s, g.sedezi, g.ods);
  /** Hitrost bota, ki ga vodi ta naprava; 0 = preskok cele poteze. */
  const hitrost = v => (v?.vrsta !== 'bot' ? 1 : v.preskok ? 0 : vsiVen() ? 2 : hitro);

  /* ---------- pošiljanje ---------- */
  const prosi = (q = null) => {
    const T = now(); if (T - (q ? prosilOb : prosilVse) < CAS.prosnja) return;
    if (q) prosilOb = T; else prosilVse = T;
    poslji('daj', q || (!g || brezZapisa() ? { nov: true } : {}));
  };
  /** Na vrsti sem, a nimam svojega zapisa poteze (vrnitev po osvežitvi): host mi mora potezo znova razglasiti. */
  const brezZapisa = () => !!p && !p.konec && !lead && g.h !== uid && vodja() === uid && !vodim();
  function posljiVnos(od = Math.max(0, poslano - CAS.ponovi)) {
    const h = hitrost(vir); poslanoOb = now(); poslano = p.trak.n;
    poslji('vnos', { poteza: p.poteza, epoha: g.epoha, ...p.trak.paket(od), ...(h !== 1 ? { h } : {}) });
  }
  const posljiIzid = q => poslji('izid', { poteza: q.poteza, epoha: q.epoha, n: q.trak.n, odtis: q.koncni });
  function posljiPosnetek(sila) {
    const T = now(); if (!sila && T - posnetekOb < 300) return;
    posnetekOb = T; stevec.posnetkov++;
    poslji('posnetek', { v: version, mandat: g.mandat, h: g.h, epoha: g.epoha, poteza: p.poteza, cilj: g.cilj, vodi: g.vodi, odtis: p.odtis, stanje: JSON.stringify(p.start), zapis: p.trak.paket(), sedezi: g.sedezi, ods: g.ods });
  }
  const posljiUtrip = () => { utripOb = now(); poslji('utrip', { v: version, mandat: g.mandat, epoha: g.epoha, poteza: p.poteza, korakov: p.trak.n, odtis: p.odtis, ods: g.ods, konec: p.konec }); };
  const zapomni = () => { try { shrani({ v: version, mandat: g.mandat, h: g.h, epoha: g.epoha, poteza: p.poteza, cilj: g.cilj, vodi: g.vodi, odtis: p.odtis, stanje: p.start, zapis: { od: 0, m: [], c: [] }, sedezi: g.sedezi, ods: g.ods }); } catch { /* shramba ni nujna */ } };

  /* ---------- motor ---------- */
  const novaPoteza = (start, odtis, trak = new Trak()) => ({ poteza: start.turn, start, odtis, trak, n: 0, izid: null, konec: false, koncni: null });
  function korak(tiho, brez = false) {
    if (!brez) na?.pred(s);
    const ev = step(s, p.trak.vnos(p.n)); p.n++;
    dnevnik?.korak(s, ev, ziv); const meja = ev.some(e => e.e === 'poteza' || e.e === 'konec');
    if (meja) konecPoteze(s.stage === 'konec');
    if (!brez) na?.po(s, ev, tiho);
  }
  function konecPoteze(konec) {
    const h = hashGame(s), sem = vodja0 === uid && pravica === kljuc();
    if (p.trak.n > p.n) { p.trak.m.length = p.n; }                     // po meji ni več korakov te poteze
    Object.assign(p, { koncni: h, vodja: vodja0, epoha: g.epoha });
    if (sem) { posljiVnos(); posljiIzid(p); }
    vir = null; virZa = '';
    if (konec) { p.konec = true; primerjaj(p); zapomni(); if (!zeKonec) { zeKonec = true; naKonec(s); } return; }
    prej = p; p = novaPoteza(clone(s), h); potezaOb = now(); merim = null;
    oznake = oznake.filter(o => o.poteza >= p.poteza); if (!zastalo) dodatek = Math.max(0, dodatek - 1); zastalo = false;
    poslano = 0; polni = true; glas = now(); pravica = kljuc();
    primerjaj(prej); zapomni();
    const q = kasneje; kasneje = []; for (const [t, v, od] of q) if (v.poteza >= p.poteza) sprejmi(t, v, od);
  }
  /** Vodja se določi pred korakom, ker se po meji spremeni sedež na potezi. */
  let vodja0 = null;
  const odigraj = (tiho, brez) => { vodja0 = vodja(); korak(tiho, brez); };

  /** Primerja izid vodje s svojim. Razlika pomeni napako v motorju: glasno opozorilo, nato velja hostovo stanje. */
  function primerjaj(q) {
    if (!q.izid || !q.koncni || (q.izid.odtis === q.koncni && q.izid.n === q.trak.n)) return;
    razlika(q.poteza, q.koncni, q.izid.odtis); q.izid = null;
  }
  function razlika(poteza, moj, tuj) {
    stevec.razlik++; opozori(`Aluminijada: stanje po potezi ${poteza} se razlikuje (tu ${moj}, prejeto ${tuj}).`);
    if (lead) { g.epoha++; if (!p.konec) { const v = vodja(); g.cilj = p.poteza; g.vodi = v; if (v === uid) pravica = kljuc(); } posljiPosnetek(true); } else { prosilVse = -1e9; prosi(); }
  }

  /** Stanje iz začetka poteze in zapisa, brez prikaza; do = korak, do katerega odigra takoj. */
  function odZacetka(doKoraka) {
    const q = p; s = clone(p.start); p.n = 0; acc = 0; polni = true; vir = null; virZa = ''; dnevnik?.zacni(s, mojSedez());
    while (p === q && !p.konec && p.n < doKoraka) odigraj(true, true);
    na?.zamenjan(s);
  }

  /* ---------- host ---------- */
  function zacni() {
    const { cfg, sedezi } = ustvari();
    g = { mandat: 1, h: uid, epoha: 0, cilj: -1, vodi: null, sedezi, ods: sedezi.map(() => false) };
    s = createGame(mapa(cfg.map), cfg); p = novaPoteza(clone(s), hashGame(s)); lead = true; cakamKarto = null; pravica = kljuc(); glas = slisan = now(); dnevnik?.zacni(s, mojSedez());
    poslji('zacetek', { v: version, mandat: 1, cfg, sedezi }); utripOb = now(); zapomni(); na?.zamenjan(s);
  }
  /** Razglasi, kdo nadaljuje potezo od prejetih korakov; isti = dosedanji vodja, ki ima celoten zapis. */
  function prevzemi(vodi, jeIsti = false) {
    g.epoha++; g.cilj = p.poteza; g.vodi = vodi; vir = null; virZa = ''; kasneje = []; glas = now(); stevec.prevzemov++;
    if (vodi === uid) { pravica = kljuc(); poslano = p.trak.n; }
    if (!jeIsti) p.izid = null;
    poslji('prevzem', { v: version, mandat: g.mandat, epoha: g.epoha, poteza: p.poteza, odtis: p.odtis, zapis: p.trak.paket(), vodi, isti: jeIsti, ods: g.ods });
    na?.vodja();
  }
  /** Ta naprava postane host in nadaljuje iz svojega stanja. */
  function postaniHost() {
    const v = p.konec ? null : vodja(), clovekVodi = v && sedezPoteze()?.uid === v, jaz = v === uid && pravica === kljuc();
    g.mandat++; g.h = uid; lead = true; slisan = now();
    if (p.konec) { g.epoha++; posljiUtrip(); return; }
    const g0 = glas; prevzemi(clovekVodi ? v : uid, clovekVodi && (v !== uid || jaz)); if (clovekVodi && v !== uid) glas = Math.max(g0, now() - CAS.tisina + CAS.umiri);
    posljiUtrip();
  }
  function odsotni() {
    const T = now(); let sprememba = false;
    g.ods = g.sedezi.map(({ uid: id }, i) => {
      if (!id || id === uid) return false;
      const od = manjka.get(id), o = odsli.has(id) || (od != null && (g.ods[i] || T - od >= CAS.odsoten)); if (o !== !!g.ods[i]) sprememba = true; return o;
    });
    if (sprememba) { posljiUtrip(); na?.vodja(); }
  }
  function nadzor() {
    const T = now(); if (!p.konec) odsotni();                         // po koncu ostane zapisano, kdo je bil ob njem tu (nagrade)
    if (T - utripOb >= CAS.utrip) posljiUtrip();
    if (p.konec) return;
    const v = vodja(); if (v === uid) { if (pravica !== kljuc()) prevzemi(uid); return; }
    const i = g.sedezi.findIndex(q => q.uid === v), celo = p.izid && p.trak.n >= p.izid.n;
    if (celo) return;                                                  // potezo imam v celoti, le odigrana še ni
    if (i < 0 || g.ods[i] || odsli.has(v) || (p.n >= p.trak.n && T - glas >= (p.poteza === 1 && !p.trak.n ? CAS.prvic : CAS.tisina))) prevzemi(uid);
  }

  /* ---------- sprejem ---------- */
  function sprejmiPosnetek(q, from) {
    // stanje potuje kot besedilo: Supabase Realtime preuredi ključe objektov, odtis pa je odvisen od njihovega vrstnega reda
    let stanje; try { stanje = JSON.parse(typeof q.stanje === 'string' ? q.stanje : JSON.stringify(q.stanje)); } catch { return; }
    const map = mapa(stanje?.map); if (!map || !Array.isArray(q.sedezi)) return;
    const start = attach(stanje, map), trak = Trak.iz(q.zapis), odtis = hashGame(start);
    if (odtis !== q.odtis) { opozori(`Aluminijada: posnetek poteze ${q.poteza} ima drug odtis (${odtis}, prejeto ${q.odtis}).`); return; }
    const mojTrak = g && p && q.epoha === g.epoha && q.poteza === p.poteza && vodim() ? p.trak : null;
    if (from !== uid && q.h !== uid) lead = false;
    g = { mandat: q.mandat, h: q.h, epoha: q.epoha, cilj: q.cilj, vodi: q.vodi, sedezi: q.sedezi, ods: q.ods || q.sedezi.map(() => false) };
    p = novaPoteza(start, odtis, mojTrak || trak); prej = null; kasneje = []; s = p.start; glas = slisan = now(); prosilVse = -1e9;
    // potezo smem voditi, če jo je host razglasil zame ali pa se še ni začela
    pravica = mojTrak || (from === q.h && q.cilj === q.poteza && q.vodi === uid) ? kljuc() : ''; if (pravica) poslano = 0;
    odZacetka(pravica ? p.trak.n : Math.max(0, p.trak.n - CAS.zamik)); zapomni(); na?.vodja();
  }
  function naPosnetek(q, from) {
    const vprasal = now() - prosilVse < 3000 || now() - prosilOb < 3000;
    if (from !== q.h && !vprasal) return;                              // kopijo od drugega sprejmem samo na svojo prošnjo
    if (lead) { if (!visji(q.mandat, q.h) && !(isti(q.mandat, q.h) && vprasal && (q.poteza > p.poteza && q.epoha === g.epoha))) return; } else if (g && !visji(q.mandat, q.h)) {
      if (!isti(q.mandat, q.h) || q.epoha < g.epoha || (q.epoha === g.epoha && (!vprasal || q.poteza < p.poteza || (q.poteza === p.poteza && q.odtis === p.odtis && q.zapis?.m?.reduce((a, b) => a + b[1], 0) <= p.trak.n)))) return;
    }
    const bil = lead; sprejmiPosnetek(q, from); if (bil && q.h === uid) lead = true;
  }
  function naPrevzem(q, from) {
    if (!g) { prosi(); return; }
    if (!(visji(q.mandat, from) || (isti(q.mandat, from) && q.epoha > g.epoha))) return;
    if (from !== uid) lead = false;
    const t = p.poteza === q.poteza ? p : prej?.poteza === q.poteza ? prej : null;
    if (!t || t.odtis !== q.odtis) { prosilVse = -1e9; prosi(); return; }
    const nov = Trak.iz(q.zapis), moj = vodim(), prejVodja = vodja();
    Object.assign(g, { mandat: q.mandat, h: from, epoha: q.epoha, cilj: q.poteza, vodi: q.vodi, ods: q.ods || g.ods }); glas = slisan = now(); kasneje = [];
    if (t === p && q.isti && !p.konec && prejVodja === q.vodi && p.trak.enak(nov)) {          // vodja ostane isti: nič se ne vrača, dopolni se samo krajši zapis
      p.trak.sprejmi(q.zapis);
      if (q.vodi === uid && moj) { pravica = kljuc(); poslano = Math.min(poslano, nov.n); }
    } else {
      const nazajNa = t !== p || p.konec || p.n > nov.n || !p.trak.enak(nov, p.n);
      if (t !== p) { p = novaPoteza(prej.start, prej.odtis); prej = null; }
      p.trak = nov; p.konec = false; p.koncni = null; p.izid = null; vir = null; virZa = '';
      if (q.vodi === uid) { pravica = kljuc(); poslano = nov.n; }
      if (nazajNa) odZacetka(nov.n);
    }
    na?.vodja();
  }
  function naVnos(q, from) {
    if (q.epoha > g.epoha) { prosi(); return; }
    if (q.epoha < g.epoha) return;
    if (q.poteza === p.poteza && !p.konec) {
      if (from !== vodja() || vodim()) return;
      const n = p.trak.sprejmi(q); tuja = q.h === 2 || q.h === 0 ? q.h : 1; if (n > 0) vrh = p.trak.n - p.n; if (n > 0 && !merim) merim = { n: p.trak.n, t: now() };
      if (n === 'vrzel') prosi({ poteza: p.poteza, epoha: g.epoha, od: p.trak.n }); else if (n > 0) glas = now();
    } else if (q.poteza > p.poteza && (q.poteza === p.poteza + 1 || lead) && kasneje.length < 120) kasneje.push(['vnos', q, from]);
    else if (q.poteza > p.poteza) prosi();
  }
  function naIzid(q, from) {
    if (q.epoha !== g.epoha || !Number.isInteger(q.n)) return;
    const izid = { n: q.n, odtis: q.odtis };
    if (q.poteza === p.poteza) { if (from !== (p.konec ? p.vodja : vodja()) || from === uid) return; p.izid = izid; if (p.konec) primerjaj(p); else if (p.trak.n < q.n) prosi({ poteza: p.poteza, epoha: g.epoha, od: p.trak.n }); }
    else if (prej && q.poteza === prej.poteza && from === prej.vodja && prej.epoha === q.epoha) { prej.izid = izid; primerjaj(prej); }
    else if (q.poteza === p.poteza + 1) kasneje.push(['izid', q, from]);
  }
  function naDaj(q, from) {
    odsli.delete(from); drugi.delete(from);
    if (!g) return;
    if (Number.isInteger(q.od) && q.epoha === g.epoha) {
      if (q.poteza === p.poteza && (vodim() || (p.konec && p.vodja === uid))) { posljiVnos(Math.min(q.od, p.trak.n)); if (p.konec) posljiIzid(p); }
      else if (prej && q.poteza === prej.poteza && prej.vodja === uid && prej.epoha === g.epoha) { poslji('vnos', { poteza: prej.poteza, epoha: prej.epoha, ...prej.trak.paket(Math.min(q.od, prej.trak.n)) }); posljiIzid(prej); }
      else if (q.poteza < p.poteza && (lead || (from === g.h && vodim()))) posljiPosnetek();
      else if (lead && p.konec && q.poteza === p.poteza) posljiPosnetek();
      return;
    }
    if (lead) {
      if (q.nov && !p.konec && vodja() === from) prevzemi(from);          // vodja se je vrnil brez zapisa: nadaljuje od tega, kar imam
      posljiPosnetek(q.nov);
    } else if ((from === g.h || from === hostId()) && (vodim() || present().find(id => id !== from) === uid)) posljiPosnetek();
  }
  function naUtrip(q, from) {
    if (visji(q.mandat, from)) { prosi(); return; }
    if (!isti(q.mandat, from)) { if (lead && now() - utripOb > 300) posljiUtrip(); return; }      // drugi host z nižjim mandatom naj me sliši
    if (from === uid) return;
    slisan = now(); if (Array.isArray(q.ods) && String(q.ods) !== String(g.ods)) { g.ods = q.ods; na?.vodja(); }
    if (q.epoha > g.epoha || q.poteza > p.poteza + 1 || (q.konec && !p.konec && q.poteza > p.poteza)) prosi();
    else if (q.epoha === g.epoha && q.poteza === p.poteza && q.odtis !== p.odtis) razlika(p.poteza - 1, p.odtis, q.odtis);
  }
  function naTempo(q, from) {
    if (!lead || p.konec || (from !== uid && from !== g.h && from !== odloca())) return;
    if (q.h === -1) { if (vsiVen()) doKonca = true; return; }
    if (ljudi() !== 1) return;
    if (q.h === 0) { if (vodim() && vir?.vrsta === 'bot') vir.preskok = true; } else if (q.h === 1 || q.h === 2) { hitro = q.h; na?.vodja(); }
  }
  function naOznako(q, from) {
    const i = g.sedezi.findIndex(k => k.uid === from), T = now();
    if (!vidiOznako(g.sedezi, mojSedez(), i) || !OZNAKE[q.i] || !Number.isFinite(q.x) || !Number.isFinite(q.y) || !Number.isInteger(q.poteza) || q.poteza < p.poteza || q.poteza > p.poteza + 1 || p.konec) return;
    if (q.poteza === p.poteza && activeUnit(s)?.team === i) return;                                   // kdor je na potezi, oznak ne pošilja
    const o = { sedez: i, i: q.i, x: Math.max(-200, Math.min(s.W + 200, q.x)), y: Math.max(-600, Math.min(s.H + 60, q.y)), poteza: q.poteza, t: T };
    oznake = dodajOznako(oznake, o); na?.oznaka?.(o);
  }
  /** Tuje sporočilo iz starejše ali novejše igre: te tekme ne igram. */
  function razlicica(q, from) {
    if (star || lead || from === uid || (g && !visji(q.mandat, from) && !isti(q.mandat, from))) return;
    star = true; naStar();
  }
  /** Oznaka karte v sporočilu, če je to karta igralca, ki je ta naprava še nima; sicer null. */
  function manjkaKarta(t, q) {
    if (g || !karte || (t !== 'zacetek' && t !== 'posnetek')) return null;
    let id = q.cfg?.map; if (t === 'posnetek') try { id = JSON.parse(q.stanje).map; } catch { return null; }
    return jeOznakaLastne(id) && !karte.ima(id) ? id : null;
  }
  function sprejmi(t, q, from) {
    if (t === 'zacetek' || t === 'prevzem' || t === 'posnetek' || t === 'utrip') {
      if (q.v !== version) { razlicica(q, t === 'posnetek' ? q.h : from); return; }
      if (!Number.isInteger(q.mandat)) return;
      const id = manjkaKarta(t, q); if (id) { if (cakamKarto?.id !== id || t === 'posnetek' || cakamKarto.t === 'zacetek') cakamKarto = { id, t, q, from }; karte.zahtevaj(id); return; }
    }
    switch (t) {
      case 'zacetek':
        if (g || !mapa(q.cfg?.map) || !Array.isArray(q.sedezi)) return;
        g = { mandat: q.mandat, h: from, epoha: 0, cilj: -1, vodi: null, sedezi: q.sedezi, ods: q.sedezi.map(() => false) };
        s = createGame(mapa(q.cfg.map), q.cfg); p = novaPoteza(clone(s), hashGame(s)); pravica = kljuc(); glas = slisan = now(); zapomni(); dnevnik?.zacni(s, mojSedez()); na?.zamenjan(s);
        for (const [a, b, c] of kasneje.splice(0)) sprejmi(a, b, c);
        break;
      case 'posnetek': naPosnetek(q, from); break;
      case 'prevzem': naPrevzem(q, from); break;
      case 'utrip': if (g) naUtrip(q, from); else prosi(); break;
      case 'vnos': if (g) naVnos(q, from); else if (kasneje.length < 120) kasneje.push([t, q, from]); break;
      case 'izid': if (g) naIzid(q, from); break;
      case 'daj': naDaj(q, from); break;
      case 'grem': odsli.set(from, now()); break;
      case 'star': drugi.set(from, now()); odsli.set(from, now()); break;
      case 'vzklik': {
        const i = g ? g.sedezi.findIndex(k => k.uid === from) : -1;
        if (i < 0 || !VZKLIKI[q.i] || now() - (vzkliki.get(from) ?? -1e9) < CAS.vzklik * 0.8) return;
        vzkliki.set(from, now()); na?.vzklik(i, q.i);
      } break;
      case 'oznaka': if (g) naOznako(q, from); break;
      case 'tempo': if (g) naTempo(q, from); break;
      case 'odmev': if (q.za === uid) rtt = rtt == null ? now() - q.t : rtt + (now() - q.t - rtt) * 0.3; else if (!q.za && g && vodim()) poslji('odmev', { t: q.t, za: from }); break;
      default:
    }
  }
  function onMessage(t, q, from) {
    if (!q || q.gid !== gid || star || from === uid) return;
    try { sprejmi(t, q, from); } catch (e) { opozori(`Aluminijada: neveljavno sporočilo ${t} (${e.message}).`); }
  }

  /* ---------- čas ---------- */
  function izberiVir() {
    if (virZa !== kljuc()) {
      virZa = kljuc(); const q = sedezPoteze(), i = activeUnit(s).team;
      vir = q.uid === uid ? clovek : bot(s, q, i);
      na?.vodja();
    }
    return vir;
  }
  function vodi(dt) {
    let q = p; const v = izberiVir();
    while (p === q && !p.konec && p.n < p.trak.n) odigraj(p.trak.n - p.n > 60);        // po prevzemu najprej to, kar je že znano
    if (p !== q || p.konec || !pripravljen()) return;
    const en = () => { p.trak.dodaj(v.korak(s)); ziv = v === clovek; try { odigraj(!!v.preskok); } finally { ziv = false; } };
    if (doKonca && v.vrsta === 'bot') { if (now() - potezaOb < CAS.preskok) return; v.preskok = true; }      // premor med potezami omeji število sporočil
    if (v.preskok) { const t0 = ura(), naj = doKonca ? 24 : 11; v.misli(naj); while (v.v && p === q && !p.konec && ura() - t0 < naj) { en(); if (!doKonca && s.stage === 'obracun') { v.preskok = false; break; } } acc = 0; if (doKonca) { if (p !== q || p.konec) na?.zamenjan(s); return; } } else {
      if (v.vrsta === 'bot') v.misli(8);
      acc += Math.min(dt, CAS.naDt) * hitrost(v);
      while (acc >= KORAK && p === q && !p.konec && !v.preskok) { acc -= KORAK; en(); }
    }
    if (p === q && !p.konec && now() - poslanoOb >= CAS.paket - 8 && p.trak.n > poslano) posljiVnos();
  }
  function sledi(dt) {
    const q = p, h = tuja || 1, Z = Math.min(ZAMIK.naj, zamik() + dodatek) * h; let z = p.trak.n - p.n;
    const celo = () => q.izid && q.trak.n >= q.izid.n;
    if (z > CAS.skok * h || (!tuja && z && celo())) { const cilj = tuja ? Z : 0; while (p === q && !p.konec && p.trak.n - p.n > cilj) odigraj(true, true); na?.zamenjan(s); if (p !== q || p.konec) return; z = p.trak.n - p.n; }
    if (polni && (z >= Z || (z && (celo() || now() - glas > 400)))) polni = false;
    if (!polni) {
      // kratek medpomnilnik (TV) meri zalogo ob prihodu paketa, ker ta niha za cel paket; daljši dohiteva šele ob večjem zaostanku
      const hitreje = Z < CAS.zamik ? (vrh > Z + 1 ? 1 + (vrh - Z) / 40 : 1) : z > Z + 6 * h ? 1 + (z - Z) / 120 : 1;
      acc += Math.min(dt, CAS.naDt) * h * Math.min(CAS.pospesek, hitreje);
      while (acc >= KORAK && p === q && !p.konec && p.n < p.trak.n) { acc -= KORAK; odigraj(false); }
      if (p !== q || p.konec) return;
      if (merim && p.n >= merim.n) { const d = now() - merim.t; medpomnilnik = medpomnilnik == null ? d : medpomnilnik + (d - medpomnilnik) * 0.1; merim = null; }
      if (p.n >= p.trak.n) { polni = true; acc = 0; if (!celo()) { zastalo = true; stevec.zastojev++; dodatek = Math.min(ZAMIK.naj - ZAMIK.tv, dodatek + ZAMIK.dodaj); } }
    }
    if (p.n >= p.trak.n && now() - glas > (tuja ? CAS.zastoj : 4000) && vodja() !== uid) prosi({ poteza: p.poteza, epoha: g.epoha, od: p.trak.n });
  }
  function tick() {
    const T = now(), dt = T - zadnji; zadnji = T;
    if (dt > 1000) { glas += dt; slisan += dt; for (const [k, v] of manjka) manjka.set(k, v + dt); }      // spala je ta naprava, ne drugi
    if (star) { if (T - starOb >= CAS.utrip) { starOb = T; poslji('star', {}); } return; }
    const tu = new Set(present()); tu.add(uid);
    for (const id of g ? new Set([...g.sedezi.map(q => q.uid).filter(Boolean), g.h]) : []) if (tu.has(id)) { manjka.delete(id); if (T - (odsli.get(id) ?? T) > 3000 && !drugi.has(id)) odsli.delete(id); } else if (!manjka.has(id)) manjka.set(id, T);
    for (const [id, t] of drugi) if (T - t > CAS.utrip * 3) drugi.delete(id);
    const mirno = !nazaj || T - rojen >= CAS.umiri;
    if (cakamKarto && !g) {                                            // karta je prišla: nadaljuj, kjer je sporočilo obstalo; če je nima nihče več, lahko host začne znova
      const k = cakamKarto; if (karte.ima(k.id)) { cakamKarto = null; prosilVse = k.t === 'posnetek' ? now() : prosilVse; onMessage(k.t, k.q, k.from); } else if (!(karte.obupal(k.id) && glavni() === uid)) return;
      if (g && k.t === 'zacetek') prosi();                             // medtem je tekma tekla: potrdi, da je začetek še pravi
    }
    if (!g) { if (mirno && glavni() === uid) zacni(); else if (nazaj || T - rojen > 250) prosi(); if (!g) return; } else if ((nazaj && !mirno && !lead) || brezZapisa()) prosi();
    if (lead) nadzor();
    else if (mirno && glavni() === uid && (g.h === uid || odsli.has(g.h) || T - (manjka.get(g.h) ?? T) >= CAS.host || T - slisan >= CAS.hostTiho) || mirno && nadomestek()) postaniHost();
    if (p.konec) return;
    if (vodim()) vodi(dt); else sledi(dt);
  }

  if (shranjeno?.v === version && shranjeno.stanje) {
    try { sprejmiPosnetek(shranjeno, uid); lead = false; pravica = ''; } catch (e) { opozori(`Aluminijada: shranjene tekme ni mogoče nadaljevati (${e.message}).`); g = s = p = null; }
  }
  return {
    gid, onMessage, tick, naprej: tick, get cakaKarto() { return cakamKarto?.id || null; }, vzkliki: VZKLIKI, stevec,
    /** Prikaz (Tekma) se priklopi, ko je naložen: { pred, po, zamenjan, vodja, vzklik }. */
    prikazi(h) { na = h; }, odklopi() { na = null; },
    zapusti() { poslji('grem', {}); },
    /** false, če je od prejšnjega premalo časa. */
    vzklik(i) { const T = now(); if (T - vzklikOb < CAS.vzklik || mojSedez() < 0) return false; vzklikOb = T; poslji('vzklik', { i }); na?.vzklik(mojSedez(), i); return true; },
    /** Oznaka na karti za soigralce med čakanjem; false, če je ni mogoče poslati. */
    oznaci(i, x, y) {
      const m = mojSedez(), T = now(); if (!g || m < 0 || p.konec || !OZNAKE[i] || activeUnit(s)?.team === m || T - oznakaOb < CAS.oznaka) return false;
      const q = { poteza: p.poteza, i, x: Math.round(x), y: Math.round(y) }; oznakaOb = T; poslji('oznaka', q); naOznako(q, uid); return true;
    },
    get oznake() { return oznake.filter(o => o.poteza === p.poteza); },
    /** 1 ali 2 = hitrost botov, 0 = preskoči potezo bota, -1 = preskoči na podelitev; odloči host. */
    tempo(h) { if (!g) return; if (lead) naTempo({ h }, uid); else poslji('tempo', { h }); },
    /** Sme ta naprava pospeševati bote? Samo, če igra en sam človek; ko igrajo samo še boti, tudi v družbi. */
    get odloca() { return !!g && (lead ? odloca() === uid || odloca() == null : odloca() === uid); }, get samoBoti() { return vsiVen(); }, get preskakuje() { return doKonca || tuja === 0; },
    /** Zamik predvajanja (ms): medpomnilnik in pol poti do vodje; za meritev v domačem omrežju. */
    meri() { if (g && !vodim()) poslji('odmev', { t: now() }); }, get zamik() { return { medpomnilnik: medpomnilnik && Math.round(medpomnilnik), pot: rtt == null ? null : Math.round(rtt / 2), korakov: Math.min(ZAMIK.naj, zamik() + dodatek), zastojev: stevec.zastojev }; },
    get s() { return s; }, get posnetek() { return p.start; }, get zapis() { return p.trak.zapis(); }, get mix() { return Math.min(1, acc / KORAK); },
    /** Kdo vodi potezo na tej napravi: človek, bot, omrežje ali nihče. */
    get vir() { return !p || p.konec ? NIC : vodim() ? izberiVir() : OMREZJE; },
    get hitro() { return lead ? hitro : tuja || 1; }, set hitro(v) { hitro = v; },
    get lead() { return lead; }, get host() { return g?.h; }, get mandat() { return g?.mandat || 0; }, get epoha() { return g?.epoha || 0; }, get poteza() { return p?.poteza || 0; }, get korakov() { return p?.trak.n || 0; }, get odigranih() { return p?.n || 0; },
    get vodja() { return p && !p.konec ? vodja() : null; }, get star() { return star; }, get konec() { return !!p?.konec; }, get odtis() { return s ? hashGame(s) : ''; },
    get sedezi() { return g?.sedezi || []; }, get sedez() { return mojSedez(); }, get ljudi() { return g ? g.sedezi.filter(q => q.uid).length : 0; },
    /** Po sedežih: bot, ki zdaj igra namesto igralca ali na praznem mestu, sicer null. */
    get boti() { return g ? g.sedezi.map((q, i) => (!q.uid || g.ods[i] || (p && !p.konec && g.cilj === p.poteza && g.vodi !== q.uid && activeUnit(s)?.team === i) ? q.bot || { t: 'kovinar' } : null)) : []; },
    /** Po sedežih: človek, ki je (ob koncu) tu. */
    get prisotni() { return g ? g.sedezi.map((q, i) => !!q.uid && (q.uid === uid && lead || !g.ods[i])) : []; },
    /** Vodje poteze ali hosta že nekaj časa ni slišati. */
    get tiho() { return !!p && tuja !== 0 && !p.konec && !vodim() && p.n >= p.trak.n && now() - glas > 2000; },
  };
}
