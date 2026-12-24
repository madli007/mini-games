/* ALUMINIJADA — protokol.js: tekma v sobi na eni napravi. Vsaka naprava igra isti motor; vodja poteze pošilja vnose, ostali jih predvajajo malo za njim. Brez DOM, čas in omrežje dobi od zunaj.
     zacetek  { v, gid, mandat, cfg, sedezi }                                      host; vsaka naprava sama kliče createGame
     vnos     { gid, poteza, epoha, od, m, c }                                     vodja poteze ~10× na sekundo (net/trak.js), s ponovljenimi zadnjimi koraki
     izid     { gid, poteza, epoha, n, odtis }                                     vodja ob koncu poteze: število korakov in odtis
     prevzem  { v, gid, mandat, epoha, poteza, odtis, zapis, vodi, isti, ods }     host: potrjeni začetek poteze (odtis stanja na začetku) in kdo jo nadaljuje
     daj      { gid, poteza?, epoha?, od?, nov? }                                  vrzel (od = prvi manjkajoči korak) ali celo stanje; nov = naprava nima ničesar
     posnetek { v, gid, mandat, h, epoha, poteza, cilj, vodi, odtis, stanje, zapis, sedezi, ods }   host: začetek poteze in njen dosedanji zapis
     utrip    { v, gid, mandat, epoha, poteza, korakov, odtis, ods, konec }        host vsaki 2 s
     grem { gid } · vzklik { gid, i } · star { gid }                               odhod, vzklik, druga različica igre
   Epoha je en sam števec za celo tekmo: vsak prevzem jo poveča, paketi z drugo epoho ne veljajo. Mandat zraste ob menjavi hosta; višji vedno velja, pri enakem host z manjšim id. */
import { jeKarta, karta } from '../data/maps/index.js';
import { attach, clone, createGame } from '../engine/state.js';
import { step } from '../engine/step.js';
import { activeUnit } from '../engine/turn.js';
import { hashGame } from '../engine/hash.js';
import { VERSION } from '../engine/version.js';
import { NIC } from '../play/viri.js';
import { Trak } from './trak.js';

/** Časi v ms, koraki v 1/60 s. */
export const CAS = {
  paket: 100, utrip: 2000, tisina: 5000, prvic: 12000, odsoten: 20000, host: 5000, hostTiho: 8000, umiri: 1500, prosnja: 600, zastoj: 700, vzklik: 3000,
  zamik: 18, skok: 180, ponovi: 12, pospesek: 1.25, naDt: 250,
};
export const VZKLIKI = ['👏', '😂', '😱', '🔥'];
const KORAK = 1000 / 60, OMREZJE = { vrsta: 'omrezje', korak: () => null };

/**
 * uid = jaz, gid = tekma; hostId() in present() → host sobe in prisotni (po vrsti prihoda); send(vrsta, vsebina) vsem.
 * ustvari() → { cfg: podatki za createGame, sedezi: [{ uid | null, ime, obrat, stran, bot: { t, z } }] } za novo tekmo.
 * clovek = vir vnosa človeka te naprave, bot(stanje, sedež, i) → vir bota (play/viri.js); pripravljen() = prikaz je naložen.
 * nazaj = vrnitev po osvežitvi (najprej vprašaj druge), shranjeno / shrani = shramba zavihka; naStar() enkrat, ko tekma teče z drugo različico; opozori(besedilo) ob razliki v odtisu.
 */
export function createSeja({ uid, gid, hostId, present, send, ustvari, clovek, bot, pripravljen = () => true, now = Date.now, ura = () => performance.now(), nazaj = false, shranjeno = null, shrani = () => {}, version = VERSION, naStar = () => {}, naKonec = () => {}, opozori = t => console.warn(t) }) {
  let g = null, s = null, p = null, prej = null, na = null, lead = false, star = false, vir = null, virZa = '', pravica = '', kasneje = [];
  let acc = 0, polni = true, poslano = 0, poslanoOb = -1e9, zadnji = now(), glas = now(), slisan = now(), utripOb = -1e9, prosilOb = -1e9, prosilVse = -1e9, posnetekOb = -1e9, vzklikOb = -1e9, starOb = -1e9, hitro = 1, zeKonec = false;
  const rojen = now(), manjka = new Map(), odsli = new Map(), drugi = new Map(), vzkliki = new Map(), stevec = { poslano: 0, bajtov: 0, razlik: 0, prevzemov: 0, posnetkov: 0 };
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

  /* ---------- pošiljanje ---------- */
  const prosi = (q = null) => {
    const T = now(); if (T - (q ? prosilOb : prosilVse) < CAS.prosnja) return;
    if (q) prosilOb = T; else prosilVse = T;
    poslji('daj', q || (!g || brezZapisa() ? { nov: true } : {}));
  };
  /** Na vrsti sem, a nimam svojega zapisa poteze (vrnitev po osvežitvi): host mi mora potezo znova razglasiti. */
  const brezZapisa = () => !!p && !p.konec && !lead && g.h !== uid && vodja() === uid && !vodim();
  function posljiVnos(od = Math.max(0, poslano - CAS.ponovi)) {
    poslanoOb = now(); poslano = p.trak.n;
    poslji('vnos', { poteza: p.poteza, epoha: g.epoha, ...p.trak.paket(od) });
  }
  const posljiIzid = q => poslji('izid', { poteza: q.poteza, epoha: q.epoha, n: q.trak.n, odtis: q.koncni });
  function posljiPosnetek(sila) {
    const T = now(); if (!sila && T - posnetekOb < 300) return;
    posnetekOb = T; stevec.posnetkov++;
    poslji('posnetek', { v: version, mandat: g.mandat, h: g.h, epoha: g.epoha, poteza: p.poteza, cilj: g.cilj, vodi: g.vodi, odtis: p.odtis, stanje: p.start, zapis: p.trak.paket(), sedezi: g.sedezi, ods: g.ods });
  }
  const posljiUtrip = () => { utripOb = now(); poslji('utrip', { v: version, mandat: g.mandat, epoha: g.epoha, poteza: p.poteza, korakov: p.trak.n, odtis: p.odtis, ods: g.ods, konec: p.konec }); };
  const zapomni = () => { try { shrani({ v: version, mandat: g.mandat, h: g.h, epoha: g.epoha, poteza: p.poteza, cilj: g.cilj, vodi: g.vodi, odtis: p.odtis, stanje: p.start, zapis: { od: 0, m: [], c: [] }, sedezi: g.sedezi, ods: g.ods }); } catch { /* shramba ni nujna */ } };

  /* ---------- motor ---------- */
  const novaPoteza = (start, odtis, trak = new Trak()) => ({ poteza: start.turn, start, odtis, trak, n: 0, izid: null, konec: false, koncni: null });
  function korak(tiho, brez = false) {
    if (!brez) na?.pred(s);
    const ev = step(s, p.trak.vnos(p.n)); p.n++;
    const meja = ev.some(e => e.e === 'poteza' || e.e === 'konec');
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
    prej = p; p = novaPoteza(clone(s), h);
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
    const q = p; s = clone(p.start); p.n = 0; acc = 0; polni = true; vir = null; virZa = '';
    while (p === q && !p.konec && p.n < doKoraka) odigraj(true, true);
    na?.zamenjan(s);
  }

  /* ---------- host ---------- */
  function zacni() {
    const { cfg, sedezi } = ustvari();
    g = { mandat: 1, h: uid, epoha: 0, cilj: -1, vodi: null, sedezi, ods: sedezi.map(() => false) };
    s = createGame(karta(cfg.map), cfg); p = novaPoteza(clone(s), hashGame(s)); lead = true; pravica = kljuc(); glas = slisan = now();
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
    const T = now(); odsotni();
    if (T - utripOb >= CAS.utrip) posljiUtrip();
    if (p.konec) return;
    const v = vodja(); if (v === uid) { if (pravica !== kljuc()) prevzemi(uid); return; }
    const i = g.sedezi.findIndex(q => q.uid === v), celo = p.izid && p.trak.n >= p.izid.n;
    if (celo) return;                                                  // potezo imam v celoti, le odigrana še ni
    if (i < 0 || g.ods[i] || odsli.has(v) || (p.n >= p.trak.n && T - glas >= (p.poteza === 1 && !p.trak.n ? CAS.prvic : CAS.tisina))) prevzemi(uid);
  }

  /* ---------- sprejem ---------- */
  function sprejmiPosnetek(q, from) {
    if (!jeKarta(q.stanje?.map) || !Array.isArray(q.sedezi)) return;
    const start = attach(JSON.parse(JSON.stringify(q.stanje)), karta(q.stanje.map)), trak = Trak.iz(q.zapis), odtis = hashGame(start);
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
      const n = p.trak.sprejmi(q);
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
  /** Tuje sporočilo iz starejše ali novejše igre: te tekme ne igram. */
  function razlicica(q, from) {
    if (star || lead || from === uid || (g && !visji(q.mandat, from) && !isti(q.mandat, from))) return;
    star = true; naStar();
  }
  function sprejmi(t, q, from) {
    if (t === 'zacetek' || t === 'prevzem' || t === 'posnetek' || t === 'utrip') {
      if (q.v !== version) { razlicica(q, t === 'posnetek' ? q.h : from); return; }
      if (!Number.isInteger(q.mandat)) return;
    }
    switch (t) {
      case 'zacetek':
        if (g || !jeKarta(q.cfg?.map)) return;
        g = { mandat: q.mandat, h: from, epoha: 0, cilj: -1, vodi: null, sedezi: q.sedezi, ods: q.sedezi.map(() => false) };
        s = createGame(karta(q.cfg.map), q.cfg); p = novaPoteza(clone(s), hashGame(s)); pravica = kljuc(); glas = slisan = now(); zapomni(); na?.zamenjan(s);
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
    const en = () => { p.trak.dodaj(v.korak(s)); odigraj(!!v.preskok); };
    if (v.preskok) { const t0 = ura(); v.misli(11); while (v.v && p === q && !p.konec && ura() - t0 < 11) { en(); if (s.stage === 'obracun') { v.preskok = false; break; } } acc = 0; } else {
      if (v.vrsta === 'bot') v.misli(8);
      acc += Math.min(dt, CAS.naDt) * (v.vrsta === 'bot' ? hitro : 1);
      while (acc >= KORAK && p === q && !p.konec && !v.preskok) { acc -= KORAK; en(); }
    }
    if (p === q && !p.konec && now() - poslanoOb >= CAS.paket && p.trak.n > poslano) posljiVnos();
  }
  function sledi(dt) {
    const q = p; let z = p.trak.n - p.n;
    const celo = () => q.izid && q.trak.n >= q.izid.n;
    if (z > CAS.skok) { while (p === q && !p.konec && p.trak.n - p.n > CAS.zamik) odigraj(true, true); if (p === q) na?.zamenjan(s); else { na?.zamenjan(s); return; } z = p.trak.n - p.n; }
    if (polni && (z >= CAS.zamik || (z && (celo() || now() - glas > 400)))) polni = false;
    if (!polni) {
      acc += Math.min(dt, CAS.naDt) * (z > CAS.zamik + 6 ? Math.min(CAS.pospesek, 1 + (z - CAS.zamik) / 120) : 1);
      while (acc >= KORAK && p === q && !p.konec && p.n < p.trak.n) { acc -= KORAK; odigraj(false); }
      if (p !== q || p.konec) return;
      if (p.n >= p.trak.n) { polni = true; acc = 0; }
    }
    if (p.n >= p.trak.n && now() - glas > CAS.zastoj && vodja() !== uid) prosi({ poteza: p.poteza, epoha: g.epoha, od: p.trak.n });
  }
  function tick() {
    const T = now(), dt = T - zadnji; zadnji = T;
    if (dt > 1000) { glas += dt; slisan += dt; for (const [k, v] of manjka) manjka.set(k, v + dt); }      // spala je ta naprava, ne drugi
    if (star) { if (T - starOb >= CAS.utrip) { starOb = T; poslji('star', {}); } return; }
    const tu = new Set(present()); tu.add(uid);
    for (const id of g ? new Set([...g.sedezi.map(q => q.uid).filter(Boolean), g.h]) : []) if (tu.has(id)) { manjka.delete(id); if (T - (odsli.get(id) ?? T) > 3000 && !drugi.has(id)) odsli.delete(id); } else if (!manjka.has(id)) manjka.set(id, T);
    for (const [id, t] of drugi) if (T - t > CAS.utrip * 3) drugi.delete(id);
    const mirno = !nazaj || T - rojen >= CAS.umiri;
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
    gid, onMessage, tick, naprej: tick, vzkliki: VZKLIKI, stevec,
    /** Prikaz (Tekma) se priklopi, ko je naložen: { pred, po, zamenjan, vodja, vzklik }. */
    prikazi(h) { na = h; }, odklopi() { na = null; },
    zapusti() { poslji('grem', {}); },
    /** false, če je od prejšnjega premalo časa. */
    vzklik(i) { const T = now(); if (T - vzklikOb < CAS.vzklik || mojSedez() < 0) return false; vzklikOb = T; poslji('vzklik', { i }); na?.vzklik(mojSedez(), i); return true; },
    get s() { return s; }, get posnetek() { return p.start; }, get zapis() { return p.trak.zapis(); }, get mix() { return Math.min(1, acc / KORAK); },
    /** Kdo vodi potezo na tej napravi: človek, bot, omrežje ali nihče. */
    get vir() { return !p || p.konec ? NIC : vodim() ? izberiVir() : OMREZJE; },
    get hitro() { return hitro; }, set hitro(v) { hitro = v; },
    get lead() { return lead; }, get host() { return g?.h; }, get mandat() { return g?.mandat || 0; }, get epoha() { return g?.epoha || 0; }, get poteza() { return p?.poteza || 0; }, get korakov() { return p?.trak.n || 0; }, get odigranih() { return p?.n || 0; },
    get vodja() { return p && !p.konec ? vodja() : null; }, get star() { return star; }, get konec() { return !!p?.konec; }, get odtis() { return s ? hashGame(s) : ''; },
    get sedezi() { return g?.sedezi || []; }, get sedez() { return mojSedez(); }, get ljudi() { return g ? g.sedezi.filter(q => q.uid).length : 0; },
    /** Po sedežih: bot, ki zdaj igra namesto igralca ali na praznem mestu, sicer null. */
    get boti() { return g ? g.sedezi.map((q, i) => (!q.uid || g.ods[i] || (p && !p.konec && g.cilj === p.poteza && g.vodi !== q.uid && activeUnit(s)?.team === i) ? q.bot || { t: 'kovinar' } : null)) : []; },
    /** Vodje poteze ali hosta že nekaj časa ni slišati. */
    get tiho() { return !!p && !p.konec && !vodim() && p.n >= p.trak.n && now() - glas > 2000; },
  };
}
