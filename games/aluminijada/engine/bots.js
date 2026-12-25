/* ALUMINIJADA — bots.js: bot izbere mesto, orožje, kot in moč ter vrne zapis poteze (iste vnose kot človek). Naključje je iz semena in stanja tekme.
   Potek: poti → groba mreža strelov z istim letom kot v igri → izboljšava → preizkus najboljših v kopiji motorja → napaka roke → umik → zapis.
   mislec je generator: vsak yield je kratek kos dela, da slika med računanjem ne zastane. */
import { B } from '../data/balance.js';
import { WEAPON, WEAPONS } from '../data/weapons.js';
import { ZNACAJI, botOf } from '../data/boti.js';
import { clone } from './state.js';
import { step } from './step.js';
import { activeUnit, alive, canUse, mestoKopije, sideOf } from './turn.js';
import { cos, sin } from './trig.js';
import { next, seedOf } from './rng.js';
import { bodyDist, damageOf, drop, flyShot, launch, traceRay } from './shots.js';
import { at, ray, JEKLO } from './terrain.js';
import { targetError } from './target.js';
import { dolzinaProfila, naProfilu, vOblaku } from './posebna.js';
import { omeji } from './dejanje.js';
import { naZaru } from './zar.js';
import { surfaces } from './spots.js';
import { hodi, okolje, spadalom, zamahi } from './pot.js';
import { createZapis, vnosi, zapisi } from './zapis.js';
import { MID, najHp } from './unit.js';
import { ENOTE, delezOdriva } from '../data/kampanja/enote.js';
import { ZAMIK_POKA } from './vozila.js';
import { izbris, kopija, let_, omara, voznja, vrednostPosodobitve, vrednostVirusa } from './bots-vozila.js';

const S0 = 60;
/** Orožja, ki jih bot sproži naravnost in jih zato preizkusi samo enkrat. */
const ENKRAT = ['blizina', 'odlozeno', 'dejanje', 'vozilo'];
/** Pripomočki, ki poteze ne končajo in jih bot uporabi pred strelom. */
const PRED = ['folija', 'kava'];
/** Naključje okoli 0 v obliki zvona, približno od −2,6 do 2,6 (odklon ~1). */
const zvon = r => (next(r) + next(r) + next(r) + next(r) - 2) * 1.73;
/** Kot od točke do točke brez atan2: med 1024 koti izbere najbližjega. */
export function kotProti(dx, dy) { let a = 0, best = -Infinity; for (let i = 0; i < 1024; i++) { const v = cos(i) * dx - sin(i) * dy; if (v > best) { best = v; a = i; } } return a; }

/** Lega (0–7), pri kateri zid ali nosilec stoji pravokotno na smer. */
const pravokotno = a => Math.round(((a + 256) & 511) / 64) & 7;
/** Prva trdna točka pod nebom v stolpcu x. */
const strop = (s, x) => { let y = 0; while (y < s.water && !at(s.T, x, y)) y += 2; return y; };

/** Dopolni stanje do začetka stopnje »poteza« (kopija). */
function doPoteze(s) { const q = clone(s); for (let i = 0; i < 400 && q.stage === 'priprava'; i++) step(q, null); return q; }

/** Kako blizu vode je kovinar v vsako smer (0 = daleč, 1 = tik ob robu). */
function robovi(s, u) {
  return [-1, 1].map(d => { for (let i = 1; i <= 7; i++) { let y = u.y - 20, x = u.x + d * i * 14; while (y < s.water && !at(s.T, x, y)) y += 3; if (y >= s.water - 4) return 1 - i / 9; } return 0; });
}

class Mislec {
  constructor(s, bot, spomin, prej = []) {
    this.s = s; this.bot = bot; this.prej = prej; this.u = activeUnit(s); this.team = s.teams[this.u.team]; this.spomin = spomin; Object.assign(this, botOf(bot)); if (this.u.vr && ENOTE[this.u.vr].z) this.z = ZNACAJI[ENOTE[this.u.vr].z];
    this.r = { rng: seedOf(`${s.rng}/${s.turn}/${this.u.id}/${this.t.id}`) };
    this.wind = Math.round(s.wind * this.t.veter);
    if (bot?.zna) this.t = { ...this.t, znanje: 1 };                                             // šef v kampanji ne pozabi na svoja orožja
    this.my = sideOf(s, this.u); this.sovr = s.units.filter(q => alive(q) && sideOf(s, q) !== this.my && q.vr !== 'ujet'); this.svoji = s.units.filter(q => alive(q) && sideOf(s, q) === this.my && q !== this.u);
    this.rob = new Map(this.sovr.map(q => [q.id, robovi(s, q).map(v => v * delezOdriva(q))]));
    this.orozja = WEAPONS.filter(w => canUse(s, this.team.id, w) && (w.sk === 'osnovna' || next(this.r) < this.t.znanje) && !(this.u.pos === 2 && ['vrv', 'padalo', 'vozilo'].includes(w.kind)));
    if (bot?.samo) { this.orozja = [WEAPON[bot.samo]]; this.samo = bot.samo; if (bot.stoji) this.t = { ...this.t, mest: 1, vrv: false }; }      // meritve v simulatorju
    this.prvo = canUse(s, this.team.id, WEAPON.kovicnik) ? WEAPON.kovicnik : this.orozja.find(w => w.moc) || null;      // s čim oceni mesta; v kampanji ekipa morda nima Kovičnika
    this.o = okolje(s);
    const cilj = bot?.cilj ? s.misija?.oz[bot.cilj] : null; this.tar = cilj != null && alive(s.units[cilj]) ? cilj : -1;      // rjavci v kampanji gredo na pokal, strežnik ali dvigalo
    this.nevarno = s.cfg.voda && s.round >= s.cfg.voda - 1;
  }
  /** Okolje leta s kovinarjem na drugem mestu. */
  env(m) { const me = { ...this.u, ...m.u, x: m.x, y: m.y, m: 'tla' }; return { T: this.s.T, water: this.s.water, wind: this.wind, items: this.s.items, zidovi: this.s.zidovi, me, units: this.s.units.filter(alive).map(q => (q === this.u ? me : q)) }; }
  robVoda(m) { const r = robovi(this.s, m); return r[0] + r[1]; }
  /** Teža škode nasprotniku: tarča iz bota.cilj šteje več kot kovinarji okoli nje. */
  tuja(q) { return q.id === this.tar ? this.z.skoda * 2.4 : this.z.skoda; }
  /** Tarče na svoji strani in ujeti sodelavci pri oceni ne štejejo. */
  prezri(q) { return q.vr === 'ujet' || (q.vr === 'tarca' && sideOf(this.s, q) === this.my); }
  /** Približna vrednost poka (brez motorja): škoda, izločitev, rob vode, lastna in soigralčeva škoda, bližina kot sled za iskanje. */
  pok(env, x, y, w, dmg = w.dmg) {
    let v = 0, near = 1e9;
    if (w.okuzi) {
      for (const q of env.units) { const d = bodyDist(q, x, y), tuj = sideOf(this.s, q) !== this.my; if (tuj && !q.vir && d < near) near = d; if (d <= w.okuzi && !q.vir) v += vrednostVirusa(this, q) * (tuj ? this.z.skoda : q === env.me ? -this.z.jaz : -1.4); }
      return v - Math.min(near, 900) * 0.02;
    }
    const reach = w.drobci ? 62 : w.reach, moc = w.drobci ? 34 : dmg;
    for (const q of env.units) {
      if (q.vr && this.prezri(q)) continue;
      const d = bodyDist(q, x, y), tuj = sideOf(this.s, q) !== this.my;
      if (tuj && d < near && (this.tar < 0 || q.id === this.tar)) near = d;
      if (d >= reach) continue;
      const n = (d <= 6 ? moc : moc * (1 - d / reach)) * (q.fol ? 0.5 : 1), h = Math.min(n, q.hp);
      if (tuj) { const r = this.rob.get(q.id), b = r[q.x >= x ? 1 : 0]; v += h * this.tuja(q) + (n >= q.hp ? 28 : 0) + (b ? b * 34 * (1 - d / reach) : 0) + (w.posodobi && !q.pos ? vrednostPosodobitve(this, q) : 0); }
      else v -= h * (q === env.me ? this.z.jaz : 1.4) + (n >= q.hp ? 70 : 0);
    }
    return v - Math.min(near, 900) * 0.02;
  }
  /** Termit: škoda ob rovu in bonus, če rov odpre vodo pod nasprotnikom. */
  rovDol(env, x, y, w) {
    let v = 0, near = 1e9, dno = -1;
    for (const q of env.units) {
      if (q.vr && this.prezri(q)) continue;
      const tuj = sideOf(this.s, q) !== this.my, d = bodyDist(q, x, Math.max(y, Math.min(q.y, y + w.vrta.g))); if (tuj && d < near) near = d;
      if (d > w.reach) continue;
      if (dno < 0) { dno = y; while (dno < y + w.vrta.g && at(env.T, x, dno) !== JEKLO) dno += 4; }
      const n = Math.min(w.dmg * (q.fol ? 0.5 : 1), q.hp), voda = dno >= env.water && Math.abs(q.x - x) < 14 ? 45 : 0;
      if (tuj) v += n * this.z.skoda + (n >= q.hp ? 28 : 0) + voda; else v -= n * (q === env.me ? this.z.jaz : 1.4) + (n >= q.hp || voda ? 70 : 0);
    }
    return v - Math.min(near, 900) * 0.02;
  }
  /** Vrednost enega strela: { v, fuse }. */
  strel(env, w, a, p) {
    if (w.fuse) {
      const q = launch(env.T, w, env.me, a, p, w.fuse[1]); let best = { v: -1e9, fuse: 3 };
      for (let i = 1; i <= w.fuse[1] * S0; i++) { const r = flyShot(q, env); if (r && r.k !== 'cas') break; if (i % S0 === 0) { const v = this.pok(env, q.x, q.y, w); if (v > best.v) best = { v, fuse: i / S0 }; } if (r) break; }
      return best;
    }
    const q = launch(env.T, w, env.me, a, p, 3);
    for (let i = 0; i < 620; i++) { const r = flyShot(q, env); if (!r) continue; return { v: r.k === 'voda' || r.k === 'ven' || r.k === 'zid' ? -60 : w.vrta ? this.rovDol(env, r.x, r.y, w) : this.pok(env, r.x, r.y, w, damageOf(w, q)) }; }
    return { v: -60 };
  }
  /** Mreža in izboljšava za orožje z nastavljivo močjo; vrne najboljše različne strele. */
  * isci(m, w, gost, koliko) {
    const env = this.env(m), out = [], da = Math.round(20 / gost), dp = 14 / gost;
    let dela = 0;
    for (let a = -70 + Math.floor(next(this.r) * da); a <= 582; a += da) for (let p = 100 - next(this.r) * 6; p >= 24; p -= dp) {
      const P = Math.round(p), r = this.strel(env, w, a & 1023, P); out.push({ m, w, a: a & 1023, p: P, ...r });
      if (++dela % 10 === 0) yield;
    }
    out.sort((x, y) => y.v - x.v);
    const top = [];
    for (const c of out) { if (top.length >= koliko) break; if (!top.some(q => Math.abs(q.a - c.a) < da * 2 && Math.abs(q.p - c.p) < dp * 1.5)) top.push(c); }
    for (const c of top) for (const [x, y] of [[8, 5], [4, 3], [2, 1], [1, 1]]) {
      for (const [i, j] of [[x, 0], [-x, 0], [0, y], [0, -y]]) {
        const a = (c.a + i) & 1023, p = Math.max(10, Math.min(100, c.p + j)), r = this.strel(env, w, a, p);
        if (r.v > c.v) Object.assign(c, { a, p }, r);
      }
      yield;
    }
    return top;
  }
  /** Orožja brez moči: kandidati po sovražnikih. */
  * posebni(m, w) {
    const env = this.env(m), me = env.me, out = [];
    if (w.kind === 'odlozeno') { 
      for (const d of [1, -1]) {
        let v = -99; const jaz = { ...me, dir: d }, q = drop(env.T, w, jaz);
        if (w.leze) for (let i = 0; i < w.zivi * S0 + 5; i++) { const r = flyShot(q, env); if (r) { v = r.k === 'voda' || r.k === 'ven' || r.k === 'zid' ? -99 : this.pok(env, r.x, r.y, w); break; } }
        else v = this.pok({ units: env.units.filter(u => u !== me) }, q.x, q.y + 6, w);
        out.push({ m, w, a: d > 0 ? 0 : 512, p: 60, v }); yield;
      }
      return out;
    }
    if (w.kind === 'vozilo') return (yield* (w.voz.leti ? let_ : voznja)(this, env, w)).map(c => ({ m, w, p: 60, ...c }));
    if (w.cilj === 'nebo') {                           // nad nasprotnika ali med dva blizu skupaj; streha ga varuje
      const sir = w.nebo ? w.nebo.n * w.nebo.raz : w.reach || w.pas, oceni = w.pas ? x => izbris(this, env, w, x) : w.prebija ? x => omara(this, env, w, x) : x => this.izNeba(env, w, x),
        xs = this.sovr.map(q => Math.round(q.x)); for (const p of this.sovr) for (const q of this.sovr) if (p.id < q.id && Math.abs(p.x - q.x) < sir) xs.push(Math.round((p.x + q.x) / 2));
      for (const x of xs.slice(0, 24)) { if (x < 8 || x > this.s.W - 8) continue; out.push({ m, w, x, y: Math.max(4, Math.min(strop(this.s, x), this.s.water - 6)), a: 0, p: 60, v: oceni(x) }); yield; }
      return out.sort((a, b) => b.v - a.v).slice(0, 3);
    }
    if (w.oblak) { const z = naZaru(this.s, me); if (z) out.push({ m, w, a: me.dir > 0 ? 0 : 512, p: 60, v: 14 }); }      // stoji na žaru
    for (const q of this.sovr) {
      if (w.profil || w.oblak || w.kind === 'dejanje') {
        const naj = w.profil ? w.profil.l : w.oblak ? w.oblak.l : 150, dx = q.x - me.x; if (Math.abs(dx) + Math.abs(q.y - me.y) > naj * 1.5) continue;
        const k = kotProti(dx, q.y - me.y), smeri = w.kind === 'dejanje' ? [omeji(k, w.rov.kot)] : [k, (k + (dx >= 0 ? 60 : -60)) & 1023];
        for (const a of smeri) {
          const zadene = w.profil ? naProfilu(me, q, w, a, dolzinaProfila(env.T, me, w, a)) : w.oblak ? vOblaku(env.T, me, w, a, q.x, q.y - MID) : Math.abs((me.y - q.y) * cos(a) - Math.abs(dx) * sin(a)) < 22;
          if (zadene) out.push({ m, w, a, p: 60, v: Math.min(w.dmg, q.hp) + this.rob.get(q.id)[dx >= 0 ? 0 : 1] * 50 * w.odriv / 300 + (w.dmg >= q.hp ? 28 : 0) });
        }
        yield; continue;
      }
      if (w.kind === 'blizina') {
        if (bodyDist(q, me.x, me.y - MID) > w.reach + 4) continue;
        const a0 = q.x >= me.x ? 0 : 512;
        for (const d of [0, 60, 120]) { const a = a0 ? 512 - d : d, r = w.reach / 2 + 2; if (bodyDist(q, me.x + cos(a) * r, me.y - MID - sin(a) * r) <= r) out.push({ m, w, a, p: 60, v: Math.min(w.dmg, q.hp) + this.rob.get(q.id)[a0 ? 0 : 1] * 50 + (w.dmg >= q.hp ? 28 : 0) }); }
      } else if (w.kind === 'zarek') {
        const dx = q.x - me.x, dy = q.y - me.y; if (dx * dx + dy * dy > w.range * w.range) continue;
        const a = kotProti(dx, dy), h = traceRay({ T: env.T, units: env.units, items: env.items, zidovi: env.zidovi, water: env.water }, me, w, a);
        if (h.k === 'enota' && h.u === q.id) { const n = w.dmg * w.salvo, L = Math.sqrt(dx * dx + dy * dy); out.push({ m, w, a, p: 60, tarca: q.id, v: (Math.min(n, q.hp) + (n >= q.hp ? 28 : 0)) * Math.min(1, 1.15 - L / 900) }); }
      }
      yield;
    }
    return out;
  }
  /** Približna škoda pošiljke z neba s središčem x. */
  izNeba(env, w, x) {
    const k = WEAPON[w.nebo.w], dobil = new Map();
    for (let i = 0; i < w.nebo.n; i++) {
      const X = x + (i - (w.nebo.n - 1) / 2) * w.nebo.raz; let y = strop(this.s, X); if (y >= this.s.water) continue;
      for (const q of env.units) if (Math.abs(q.x - X) < 6 && q.y - 22 < y) y = q.y - 22;
      for (const q of env.units) { const d = bodyDist(q, X, y); if (d < k.reach) dobil.set(q, (dobil.get(q) || 0) + (d <= 6 ? k.dmg : k.dmg * (1 - d / k.reach))); }
    }
    let v = 0; for (const [q, n0] of dobil) { if (q.vr && this.prezri(q)) continue; const n = Math.min(q.hp, n0 * (q.fol ? 0.5 : 1)); v += sideOf(this.s, q) !== this.my ? n * this.tuja(q) + (n >= q.hp ? 28 : 0) : -n * (q === env.me ? this.z.jaz : 1.4) - (n >= q.hp ? 70 : 0); }
    return v;
  }
  /** Vrednost končnega stanja glede na začetno z očmi bota. */
  izid(q) {
    const s = this.s; let v = 0;
    for (const u of q.units) {
      const old = s.units[u.id]; if (!old || !alive(old) || (u.vr && this.prezri(u))) continue;
      const moj = sideOf(s, u) === this.my, vrne = u.kop && mestoKopije(q, u.kop[0], u.kop[1]) != null;
      const hp = alive(u) ? Math.max(0, u.hp - u.dmg) : 0;
      if (u.hpv) { v += (moj ? -this.z.jaz : this.z.skoda) * (old.hp - u.hpv); continue; }                  // šef iz tekočine se vrne z manj zdravja
      if (hp <= 0 && vrne) { v += (moj ? -1.3 : 1) * Math.max(3, (old.hp - 40) * 0.8); continue; }      // vrne se s 40 točkami
      if (!vrne && old.kop && hp > 0) v += moj ? -10 : 10;                                           // kopija nima več kam
      if (u.vir && !old.vir && hp > 0) v += vrednostVirusa(this, u) * (moj ? (u.id === this.u.id ? -this.z.jaz : -1.4) : this.z.skoda); else if (!u.vir && old.vir && hp > 0) v += moj ? 18 : -12;
      if (u.pos && !old.pos && hp > 0) v += vrednostPosodobitve(this, u) * (moj ? -1 : 1);
      const n = old.hp - hp, ven = hp <= 0;
      if (!ven && q.zar.length && naZaru(q, u)) v += sideOf(s, u) !== this.my ? 4 : -6;      // naslednji obračun ga še opeče
      if (sideOf(s, u) !== this.my) v += n * this.tuja(u) + (ven ? 32 : 0);
      else if (u.id === this.u.id) v -= n > 0 ? n * this.z.jaz + (ven ? 90 : 0) : n * 0.6;
      else v -= n * 1.4 + (ven ? 60 : 0);
    }
    return v;
  }
  /** Mesto po koncu poteze: višina nad vodo, rob in bližina nasprotnikov. */
  mesto(q) {
    const u = q.units[this.u.id]; if (!alive(u)) return -100;
    const h = q.water - u.y, r = robovi(q, u); let near = 1e9;
    for (const v of q.units) if (alive(v) && sideOf(q, v) !== this.my && (this.tar < 0 || v.id === this.tar || !alive(q.units[this.tar]))) near = Math.min(near, Math.abs(v.x - u.x) + Math.abs(v.y - u.y));
    return -(r[0] + r[1]) * 9 - (h < 40 ? (40 - h) * 0.5 : 0) + (this.nevarno ? Math.min(h, 420) * 0.09 : 0) + (near < 70 ? -7 : 0) - Math.min(near, 900) * this.z.blizu;
  }
  /** Strel v kopiji stanja; brez namerjanja in čakanja. umik = vnosi po strelu. */
  * poskus(zacetek, c, a, p, umik, veter) {
    const q = clone(zacetek); if (veter != null) q.wind = veter; q.rng = (q.rng ^ this.r.rng) >>> 0;
    yield* this.sprozi(q, c, a, p, k => step(q, k), umik, true);
    return q;
  }
  /** Od izbire orožja do konca umika; daj(vnos) naredi en korak. V preizkusu (hitro) se vsakih nekaj deset korakov ustavi, da je kos računanja kratek. */
  * sprozi(q, c, a, p, daj, umik, hitro) {
    const w = c.w, u = q.units[this.u.id], t = q.turn, moja = () => q.turn === t && alive(u), K = (m, k) => daj({ m, c: k || null }); let kos = 0; const dih = () => ++kos % 70 === 0;
    if (t !== this.s.turn || q.stage !== 'poteza') return;
    for (let i = 0; i < 700 && q.caka && moja() && q.stage === 'poteza'; i++) { K(0); if (dih()) yield; }      // po kavi počaka, da se vse umiri
    if (q.teams[this.team.id].w !== w.id) K(0, { k: 'orozje', id: w.id });
    if (w.fuse) K(0, { k: 'cas', n: c.fuse });
    if (w.cilj) { if (!hitro) for (let i = 0; i < 40; i++) K(0); K(0, { k: 'tarca', x: c.x, y: c.y, a: c.lega || 0 }); }
    else {
      if (!hitro) this.nameri(q, u, a, w.moc ? p : null, K);
      K(0, { k: 'ogenj', a, p });
      if (c.vozi && q.dej?.v) {                         // vožnja po načrtu; napaka roke premakne trenutek poka
        const n = Math.max(ZAMIK_POKA + 1, c.vozi.length + (c.zam || 0)); for (let i = 0; i < n && q.dej && moja(); i++) { K(c.vozi[Math.min(i, c.vozi.length - 1)] ?? 0); if (dih()) yield; }
        if (q.dej && moja()) K(0, { k: 'ogenj' });
        for (let i = 0; i < 640 && q.dej && moja(); i++) { K(0); if (dih()) yield; }
      }
      for (let i = 0, z = 0; i < 260 && q.dej && moja(); i++) { if (c.doZadetka && q.dej.z.length && ++z > 5) K(0, { k: 'ogenj' }); else K(0); if (dih()) yield; }      // gorilnik teče sam; po zadetku ga ustavi
      if (q.salvo) {                                   // drugi strel: počakaj, da se tarča umiri, in pomeri znova
        for (let i = 0; i < 200 && moja() && q.stage === 'poteza' && (i < 24 || q.units.some(v => v.m === 'leti' || v.m === 'zrak')); i++) { K(0); if (dih()) yield; }
        const T = q.units[c.tarca]; let b = a;
        const vidna = v => { const k = kotProti(v.x - u.x, v.y - u.y), h = traceRay(q, u, w, k); return h.k === 'enota' && h.u === v.id ? k : null; };
        if (T) { let k = alive(T) && T.hp > T.dmg ? vidna(T) : null; if (k == null) for (const v of this.sovr) { const z = q.units[v.id]; if (alive(z) && z.hp > z.dmg && (k = vidna(z)) != null) break; } if (k != null) b = (k + Math.round((c.nap || 0) * 0.6)) & 1023; }
        if (moja() && q.stage === 'poteza') { if (!hitro) this.nameri(q, u, b, null, K); K(0, { k: 'ogenj', a: b, p }); }
      }
    }
    // umik, nato predčasen konec, ko nič več ne leti
    for (let i = 0; i < 900 && moja() && q.stage === 'umik'; i++) {
      const k = umik && i < umik.length ? umik[i] : null;
      if (!k && u.m === 'tla' && !q.shots.length && i > (hitro ? 2 : 36) && q.items.every(v => v.t < 0)) { K(0, { k: 'konec' }); break; }
      K(k ? k.m : 0, k?.c?.k === 'smer' ? k.c : null); if (dih()) yield;
    }
    if (hitro) for (let i = 0; i < 1100 && q.turn === t && (q.stage === 'umiritev' || q.stage === 'umik' || q.stage === 'poteza'); i++) { step(q, null); if (dih()) yield; }
  }
  /** Vidno namerjanje: cev se v nekaj korakih približa cilju. */
  nameri(q, u, a, p, K) {
    const t = q.teams[u.team], a0 = u.a, p0 = t.p, n = 22 + Math.floor(next(this.r) * 22);
    let d = (a - a0) & 1023; if (d > 512) d -= 1024;
    for (let i = 1; i <= n; i++) { const e = i / n, g = e * e * (3 - 2 * e); K(0, i % 2 ? null : { k: 'meri', a: (a0 + Math.round(d * g)) & 1023, ...(p == null ? {} : { p: Math.round(p0 + (p - p0) * g) }) }); }
    for (let i = 0; i < 9; i++) K(0);
  }
  /** Napaka roke; ponovljen strel v isto tarčo z istega mesta je natančnejši. */
  napaka(c, tarca) {
    const z = this.spomin?.[this.u.id], isti = z && tarca != null && z.tarca === tarca && z.w === c.w.id && Math.abs(z.x - c.m.x) < 60;
    let f = 1; if (isti) for (let i = 0; i < Math.min(3, z.n); i++) f *= this.t.popravek;
    return { f, n: isti ? z.n + 1 : 1 };
  }
  roka(c, f) {
    const na = zvon(this.r) * this.t.kot * f, np = zvon(this.r) * this.t.moc * f;
    const ravno = c.w.kind === 'zarek' ? 0.55 : 1;
    if (c.w.cilj === 'nebo') return { a: 0, p: c.p, nap: 0, x: Math.max(8, Math.min(this.s.W - 8, c.x + Math.round(na * 1.6))) };
    if (c.w.kind === 'vozilo') return { a: c.a, p: c.p, nap: 0, zam: Math.round((next(this.r) * 2 - 1) * this.t.kot * 2.5 * f) };
    if (['blizina', 'odlozeno', 'dejanje'].includes(c.w.kind)) return { a: c.a, p: c.p, nap: 0 };
    return { a: (c.a + Math.round(na * ravno)) & 1023, p: Math.max(5, Math.min(100, Math.round(c.p * (1 + np)))), nap: Math.round(na * ravno) };
  }

  * misli() {
    const { s, u, t, z, r } = this, cas = Math.min(s.clock * 0.42, (u.vr && ENOTE[u.vr].hoja) || 420), zacetek = { n: 0, keys: [], x: u.x, y: u.y, u: { ...u }, zaboji: 0 };
    if (!this.sovr.length) return yield* this.posnemi(null, [zacetek], () => 0);                      // v kampanji včasih nasprotnika (še) ni
    /* 1. mesta, kamor lahko pride */
    let mesta = [zacetek];
    if (u.m === 'tla' && u.pos !== 2) for (const d of [1, -1]) {
      const p = yield* hodi(this.o, u, d, cas); yield;
      let zadnja = u.x, zab = 0;
      for (const q of p.tocke) {
        const blizu = this.sovr.some(v => Math.abs(v.x - q.x) < 24 && Math.abs(v.y - q.y) < 24);
        if (q.zaboji === zab && !blizu && Math.abs(q.x - zadnja) < 34) continue;
        zadnja = q.x; zab = q.zaboji; mesta.push({ ...q, keys: p.keys, blizu, zdrav: u.vir && q.malic ? 24 : 0 });
      }
    }
    if (t.vrv && this.orozja.includes(WEAPON.kljuka) && s.clock > 900 && u.m === 'tla' && (this.nevarno || next(r) < 0.45)) for (const q of zamahi(this.o, u)) { yield; if (q && !mesta.some(v => Math.abs(v.x - q.x) + Math.abs(v.y - q.y) < 40)) mesta.push(q); }
    const padalo = WEAPON.padalo;
    if ((t.vrv || t.padalo) && this.orozja.includes(padalo) && u.m === 'tla' && (this.nevarno || next(r) < 0.9)) for (const q of spadalom(this.o, u, cas + 60)) { yield; if (q && !mesta.some(v => Math.abs(v.x - q.x) + Math.abs(v.y - q.y) < 40)) mesta.push(q); }
    const najblizji = m => { let d = 1e9; for (const q of this.sovr) if (this.tar < 0 || q.id === this.tar) d = Math.min(d, Math.abs(q.x - m.x) + Math.abs(q.y - m.y)); return d; };
    for (const m of mesta) m.v = m.zaboji * z.zaboj + (m.zdrav || 0) - m.n * 0.012 - Math.min(900, najblizji(m)) * z.blizu - (m.vrv ? 3 : m.pad ? -4 : 0) - (s.zar.length && naZaru(s, m.u) ? 8 : 0) + (this.nevarno ? Math.min(420, s.water - m.y) * 0.08 : 0) + (m.blizu ? 16 : 0);
    // malo mest po vrednosti, nekaj po razpršenosti
    const izb = [zacetek], ost = mesta.slice(1).sort((a, b) => b.v - a.v);
    while (izb.length < t.mest && ost.length) { const i = izb.length % 2 ? 0 : Math.floor(next(r) * ost.length); izb.push(ost.splice(i, 1)[0]); }
    /* 2. kako dobro je s posameznega mesta (s kovičnikom ali prvim orožjem, ki ga ima) */
    for (const m of izb) { const top = !this.prvo ? [] : yield* this.isci(m, this.prvo, 0.6 * t.iskanje, 2); m.top = top; m.sk = m.v + Math.max(0, top[0]?.v ?? 0) + (m.blizu ? 14 : 0); }
    izb.sort((a, b) => b.sk - a.sk);
    const dobra = izb.slice(0, t.mest > 4 ? 3 : 2), bok = izb.find(m => m.blizu && !dobra.includes(m)); if (bok) dobra.push(bok);      // ob nasprotniku pride prav kladivo
    /* 3. vsa orožja z najboljših mest */
    let kand = [];
    for (const m of dobra) {
      if (!this.samo) kand.push(...m.top);
      for (const w of this.orozja) {
        if (w.moc) { if (w === this.prvo && m !== dobra[0] && !this.samo) continue; kand.push(...(yield* this.isci(m, w, (m === dobra[0] ? 1 : 0.75) * t.iskanje, 2))); }
        else if ((w.dmg || w.pas) && ((w.cilj !== 'nebo' && !w.voz?.leti) || m === dobra[0])) for (const c of yield* this.posebni(m, w)) { if (w.kind === 'dejanje') c.doZadetka = 1; kand.push(c); }
      }
    }
    const cena = w => (w.ammo > 0 ? Math.max(1, 7 - s.round * 0.4) / Math.max(1, this.team.ammo[w.id]) : 0);
    for (const c of kand) c.g = (c.v > 0 ? c.v * (1 + (next(r) - 0.5) * t.muha) : c.v) - cena(c.w) + c.m.v;
    kand.sort((a, b) => b.g - a.g);
    const naj = [], st = {};
    for (const c of kand) { if (naj.length >= t.izbor) break; const k = c.w.id; if ((st[k] = (st[k] || 0) + 1) <= 2 && c.v > -30) naj.push(c); }
    for (const w of this.orozja) if ((w.ammo > 0 || w.zaboj) && (w.dmg || w.pas) && !st[w.id]) { const c = kand.find(q => q.w === w && q.v > (w.oblak || w.profil || w.kind === 'dejanje' ? 4 : 12)); if (c) naj.push(c); }      // vsako posebno orožje dobi priložnost
    /* 4. najboljše preizkusi v motorju, z verjetno napako roke */
    for (const c of naj) {
      c.z = this.priprava(c.m); yield;
      if (!c.z) { c.val = -999; continue; }
      let v = 0; const zad = {}, umik = c.w.kind === 'odlozeno' ? yield* this.umiki(c, c.z) : [null]; if (umik.length > 1) yield;
      const ponovi = ENKRAT.includes(c.w.kind) ? 1 : t.poskusi;
      let naju = null;
      for (const um of umik) {
        let sum = 0;
        for (let i = 0; i < ponovi; i++) {
          const h = this.roka(c, i ? 0.9 : ponovi > 1 ? 0.45 : 0), q = yield* this.poskus(c.z, { ...c, nap: h.nap, zam: h.zam, x: h.x ?? c.x }, h.a, h.p, um, this.wind); yield;
          sum += this.izid(q) / ponovi;
          for (const e of this.sovr) { const n = e.hp - (alive(q.units[e.id]) ? q.units[e.id].hp - q.units[e.id].dmg : 0); if (n > 0) zad[e.id] = (zad[e.id] || 0) + n; }
        }
        if (naju == null || sum > v) { v = sum; naju = um; c.umik = um; }
      }
      c.tarca2 = +Object.keys(zad).sort((a, b) => zad[b] - zad[a])[0]; if (Number.isNaN(c.tarca2)) c.tarca2 = null;
      c.cisto = v; c.val = (v > 0 ? v * (1 + (next(r) - 0.5) * t.muha * 0.7) : v) - cena(c.w) + c.m.v;
    }
    naj.sort((a, b) => b.val - a.val);
    let c = naj.find(q => q.cisto > 3) || null;
    /* 5. brez dobrega strela: prestavitev z VPN, zaklon z nosilcem, približevanje ali kopanje proti nasprotniku */
    if (!this.samo && (!c || (this.nevarno && s.water - c.m.y < 60 && c.cisto < 35))) c = (yield* this.brezStrela(mesta, najblizji)) || c || naj.find(q => q.cisto > -1) || null;
    else if (!this.samo && c && c.cisto < 14) { const z = this.zaklon() || (c.cisto < 13 ? yield* this.rov(c.m, najblizji) : null); if (z) c = z; }
    if (!this.samo && this.orozja.includes(WEAPON.kopija) && !this.s.kava) { const k = kopija(this, mesta); if (k && k.v > (c?.cisto ?? 0) && !c?.w.nadaljuj) c = { m: k.m, w: WEAPON.kopija, a: 0, p: 60 }; }
    if (c && !this.samo && c.w.id !== 'kopija') { c.folija = yield* this.zavijem(c); c.kava = this.popijem(c, naj); }
    return yield* this.posnemi(c, mesta, najblizji);
  }
  /** Stanje v motorju, ko kovinar pride na mesto (null, če se je na poti kaj zgodilo). */
  priprava(m) {
    if (m.stanje !== undefined) return m.stanje;
    const q = clone(this.s); q.wind = this.wind;
    for (let i = 0; i < m.n; i++) step(q, m.keys[i]);
    const v = q.units[this.u.id];
    return (m.stanje = q.stage === 'poteza' && v.m === 'tla' && Math.abs(v.x - m.x) < 6 && Math.abs(v.y - m.y) < 6 ? q : null);
  }
  /** Možni umiki po strelu s tega mesta. */
  * umiki(c, q) {
    const u = q.units[this.u.id], o = { ...okolje(q), trak: 1 }, naj = Math.round((c.w.umik ?? B.tRetreat) * S0) - 8, out = [];
    for (const d of [1, -1]) { const p = yield* hodi(o, u, d, naj); for (const k of [0.5, 1]) { const T = p.tocke.filter(v => v.n <= naj * k).pop(); if (T && !out.some(v => v.length === T.n && v.d === d)) { const a = p.keys.slice(0, T.n); a.d = d; out.push(a); } } }
    return out.length ? [...out, null] : [null];
  }
  /** Požarni zid med ranjenim kovinarjem in najbližjim nasprotnikom, ali null. */
  zaklon() {
    const { s, u } = this, w = WEAPON.zid; if (!this.orozja.includes(w) || !this.sovr.length || u.hp >= 65 || next(this.r) > (this.z.blizu > 0 ? 0.3 : 0.85)) return null;
    const d = q => Math.abs(q.x - u.x) + Math.abs(q.y - u.y), e = this.sovr.reduce((a, b) => (d(b) < d(a) ? b : a)), a = kotProti(e.x - u.x, e.y - u.y - 40);      // streli priletijo malo od zgoraj
    for (const r of [44, 34, 60]) { const c = { m: { n: 0, keys: [], x: u.x, y: u.y, u: { ...u }, zaboji: 0 }, w, x: Math.round(u.x + cos(a) * r), y: Math.round(u.y - MID - sin(a) * r), lega: pravokotno(a), a: 0, p: 60 }; if (!targetError(s, u, w, c.x, c.y, c.lega)) return c; }
    return null;
  }
  /** Ali se pred strelom zavije v folijo: ranjen ali na očeh vsaj dveh nasprotnikov. */
  * zavijem(c) {
    const { s, u } = this; if (!this.orozja.includes(WEAPON.folija) || u.fol || c.w.cilj === 'mesto') return 0;
    let vidi = 0; const me = { ...u, x: c.m.x, y: c.m.y };
    if (u.hp >= 60) for (const q of this.sovr) { if (!ray(s.T, me.x, me.y - MID, q.x, q.y - MID, 0)) vidi++; yield; }
    return (u.hp < 60 || vidi >= 2) && next(this.r) < (this.z.jaz > 2 ? 0.8 : 0.45) ? 1 : 0;
  }
  /** Dva strela po 60 % se splačata, ko eden ne izloči in je drugi skoraj enako dober (isto neomejeno orožje ali drugo z istega mesta). */
  popijem(c, naj) {
    const { s } = this, w = WEAPON.kava; if (!this.orozja.includes(w) || s.kava || !c.w.dmg || !(c.cisto > 11) || c.w.okuzi) return 0;
    const tarca = this.sovr.find(q => q.id === c.tarca2), n = tarca ? c.cisto / this.z.skoda : 0; if (tarca && n >= tarca.hp) return 0;
    const drugi = this.team.ammo[c.w.id] !== 1 ? c.cisto : Math.max(0, ...naj.filter(q => q.w !== c.w && q.m === c.m && q.cisto > 0).map(q => q.cisto)), dokonca = tarca && n * 1.2 >= tarca.hp;
    return (dokonca || drugi > c.cisto * 0.75) && next(this.r) < (dokonca ? 0.95 : 0.6) ? 1 : 0;
  }
  /** Rov proti nasprotniku, kadar je zaprt med stene: v motorju mora priti vsaj 60 enot bliže in brez škode. */
  * rov(m, najblizji) {
    const { s, u } = this, w = WEAPON.gorilnik; if (!this.orozja.includes(w) || this.nevarno) return null;
    const d = q => Math.abs(q.x - m.x) + Math.abs(q.y - m.y), e = this.sovr.reduce((a, b) => (d(b) < d(a) ? b : a)), a = omeji(kotProti(e.x - m.x, e.y - m.y), w.rov.kot);
    if (d(e) < 90 || !ray(s.T, m.x, m.y - MID, m.x + cos(a) * 50, m.y - MID - sin(a) * 50, 0)) return null;
    const z = this.priprava(m); yield; if (!z) return null;
    const c = { m, w, a, p: 60 }, q = yield* this.poskus(z, c, a, 60, null, this.wind); yield;
    return this.izid(q) >= -2 && najblizji(q.units[u.id]) < najblizji(m) - 60 ? c : null;
  }
  * brezStrela(mesta, najblizji) {
    const { s, u } = this, vpn = WEAPON.vpn, nos = WEAPON.nosilec, out = [];
    if (this.orozja.includes(vpn) && (this.nevarno || najblizji(u) > 420 || this.t.vrv)) {
      const tla = surfaces(s.T, { voda: s.water }); yield;
      let best = null;
      for (let i = 0; i < Math.min(14, tla.length); i++) {
        const [x, y0] = tla[Math.floor(next(this.r) * tla.length)], y = y0 - 1, d = najblizji({ x, y });
        const v = (this.nevarno ? (s.water - y) * 0.4 : 0) - Math.abs(d - 260) * 0.06;
        if ((!best || v > best.v) && !targetError(s, u, vpn, x, y) && !this.o.mine.some(([a, b]) => Math.abs(a - x) + Math.abs(b - y) < 50)) best = { m: mesta[0], w: vpn, x, y, v };
      }
      if (best) out.push(best);
    }
    if (!out.length) { const z = this.zaklon(); if (z) out.push(z); }
    if (!out.length) { const m = mesta.filter(v => !v.vrv && !v.pad).reduce((a, b) => (najblizji(b) < najblizji(a) ? b : a)), c = yield* this.rov(m, najblizji); if (c) out.push(c); }
    if (!out.length && this.orozja.includes(nos) && !this.nevarno && (this.z.jaz > 2 || u.hp < najHp(s, u) * 0.5)) {
      const e = this.sovr.reduce((a, b) => (najblizji(a) || 0, Math.abs(b.x - u.x) < Math.abs(a.x - u.x) ? b : a)), d = e.x >= u.x ? 1 : -1;
      for (const [dx, dy] of [[34, 30], [44, 36], [26, 40]]) { const c = { m: mesta[0], w: nos, x: Math.round(u.x + d * dx), y: Math.round(u.y - dy), lega: 4 }; if (!targetError(s, u, nos, c.x, c.y, 4)) { out.push(c); break; } }
    }
    return out[0] || null;
  }
  /** Napaka, umik in zapis celotne poteze iz pravega stanja. */
  * posnemi(c, mesta, najblizji) {
    const { s } = this, z = createZapis(), q = clone(s), daj = v => { zapisi(z, v); step(q, v); };
    for (const v of this.prej) zapisi(z, v);
    if (!c) {                                          // nič pametnega: približaj se in končaj
      const m = mesta.filter(v => !v.vrv && !v.pad).reduce((a, b) => (najblizji(b) + (this.nevarno ? b.y : 0) < najblizji(a) + (this.nevarno ? a.y : 0) ? b : a));
      for (let i = 0; i < m.n; i++) daj(m.keys[i]);
      if (q.stage === 'poteza') daj({ m: 0, c: { k: 'konec' } });
      return { zapis: z, opis: { w: null, x: m.x, y: m.y } };
    }
    const { f, n } = this.napaka(c, c.tarca2), h = c.w.dmg ? this.roka(c, f) : { a: 0, p: 60, nap: 0 };
    c.nap = h.nap; c.zam = h.zam; if (h.x != null) c.x = h.x;
    const pred = clone(s); for (let i = 0; i < c.m.n; i++) step(pred, c.m.keys[i]);
    yield;
    /* umik izbere po tem, kaj se po strelu res zgodi (človek to vidi) */
    let umik = c.umik || null;
    if (c.w.dmg && pred.stage === 'poteza') {
      let best = -1e9;
      const moznosti = c.w.kind === 'odlozeno' && this.t.poskusi < 2 ? [c.umik] : yield* this.umiki(c, pred);
      yield;
      for (const um of moznosti) { const e = yield* this.poskusPravi(pred, c, h, um), v = this.izid(e) + this.mesto(e) + (e.teams[this.team.id].st.zab - pred.teams[this.team.id].st.zab) * this.z.zaboj * 0.7 + (um ? 0 : 0.5); yield; if (v > best) { best = v; umik = um; } }
    }
    for (let i = 0; i < c.m.n; i++) daj(c.m.keys[i]);
    if (c.m.n) for (let i = 0; i < 10; i++) daj(null);
    for (const id of PRED) if (c[id] && q.stage === 'poteza' && q.units[this.u.id].m === 'tla') { daj({ m: 0, c: { k: 'orozje', id } }); for (let i = 0; i < 12; i++) daj(null); daj({ m: 0, c: { k: 'ogenj' } }); for (let i = 0; i < 16; i++) daj(null); }
    yield* this.sprozi(q, c, h.a, h.p, daj, umik, false);
    if (q.kava === 1 && q.stage === 'poteza') {        // drugi strel s kavo načrtuje iz stanja po prvem
      for (let i = 0; i < 700 && q.caka && q.stage === 'poteza'; i++) { daj(null); if (i % 70 === 69) yield; }
      if (q.stage === 'poteza' && q.turn === s.turn && alive(q.units[this.u.id])) {
        if (this.spomin) this.spomin[this.u.id] = { tarca: c.tarca2, w: c.w.id, x: Math.round(c.m.x), n };
        const d = new Mislec(q, this.bot, this.spomin, [...vnosi(z)]); if (!d.sovr.length) return { zapis: z, opis: { w: c.w.id, x: c.m.x, y: c.m.y, a: h.a, p: h.p, tarca: c.tarca2, kava: 1 } };
        d.t = { ...d.t, mest: Math.min(2, d.t.mest), izbor: Math.min(4, d.t.izbor) }; const r = yield* d.misli(); return { zapis: r.zapis, opis: { ...r.opis, w: c.w.id, kava: 1, w2: r.opis.w } };
      }
    }
    if (this.spomin) this.spomin[this.u.id] = { tarca: c.tarca2, w: c.w.id, x: Math.round(c.m.x), n };
    return { zapis: z, opis: { w: c.w.id, x: c.m.x, y: c.m.y, a: h.a, p: h.p, tarca: c.tarca2, vrednost: c.val, vrv: !!c.m.vrv, pad: !!c.m.pad } };
  }
  * poskusPravi(pred, c, h, um) { const q = clone(pred); yield* this.sprozi(q, c, h.a, h.p, k => step(q, k), um, true); return q; }
}

/* ---------- Ctrl+Z: pred vsem drugim, ker poteze ne konča ---------- */
/** Kako varno stoji stran my (nasprotniki štejejo obratno). */
function varnost(s, my) {
  let v = 0;
  for (const u of s.units) { if (!alive(u)) continue; const r = robovi(s, u), h = s.water - u.y, n = -(r[0] + r[1]) * 12 - (h < 60 ? (60 - h) * 0.5 : 0) + Math.min(h, 420) * 0.12; v += sideOf(s, u) === my ? n : -n * 0.6; }
  return v;
}
/** Vnosi, ki razveljavijo prejšnjo potezo, če to bolj pomaga svojim kot nasprotnikom; sicer null. */
function* razveljavi(s, bot) {
  const u = activeUnit(s), w = WEAPON.ctrlz; if (bot?.samo || u?.m !== 'tla' || !canUse(s, u.team, w)) return null;
  const { t } = botOf(bot), r = { rng: seedOf(`z${s.rng}/${s.turn}`) }; if (next(r) > t.znanje) return null;
  const my = sideOf(s, u), mesta = [], prej = varnost(s, my); let best = null;
  for (const o of s.ops) if (o.t === s.turn - 1 && o.k !== 'vrni') { const x = Math.round(((o.x2 ?? o.x) + o.x) / 2), y = Math.round(Math.max(5, Math.min(s.H, ((o.y2 ?? o.y) + o.y) / 2))); if (!mesta.some(q => Math.abs(q[0] - x) + Math.abs(q[1] - y) < 24)) mesta.push([x, y, o.k]); }
  for (const [x, y, k] of mesta.slice(0, 5)) {
    yield; if (targetError(s, u, w, x, y)) continue;
    const vnosi = [{ m: 0, c: { k: 'orozje', id: w.id } }, ...Array(34).fill(null), { m: 0, c: { k: 'tarca', x, y, a: 0 } }, ...Array(30).fill(null)], q = clone(s); for (const v of vnosi) step(q, v); yield;
    const v = varnost(q, my) - prej + (k === 'pravokotnik' ? 6 : 0); if (q.stage === 'poteza' && v > 4 && (!best || v > best.v)) best = { v, q, vnosi };
  }
  return best;
}

/**
 * Bot razmišlja po kosih. s = stanje na začetku poteze (se ne spremeni), bot = { t: težavnost, z: značaj }, spomin = navaden objekt ekipe med potezami.
 * Vrne { zapis, opis }; prvi vnos zapisa velja za prvi korak stopnje »poteza«.
 */
export function* mislec(s, bot, spomin = null) { const q = doPoteze(s); yield; const z = yield* razveljavi(q, bot); return yield* new Mislec(z ? z.q : q, bot, spomin, z?.vnosi).misli(); }
/** Ista poteza brez premorov (testi, simulator). */
export function potezaBota(s, bot, spomin) { const g = mislec(s, bot, spomin); for (;;) { const r = g.next(); if (r.done) return r.value; } }
/** Odigra celo potezo bota v motorju do začetka naslednje; na(dogodki, stanje) po vsakem koraku. Vrne { opis, zapis }. */
export function odigrajPotezo(s, bot, spomin, na = () => {}) {
  const t = s.turn, r = potezaBota(s, bot, spomin), v = vnosi(r.zapis);
  for (let i = 0; i < 9000 && s.turn === t && s.stage !== 'konec'; i++) { const k = s.stage === 'priprava' ? null : v.next().value || null, st = s.stage; na(step(s, k), st); }
  return r;
}
