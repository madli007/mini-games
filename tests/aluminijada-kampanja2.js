/* ALUMINIJADA — testi kampanje (faza 13): rjavci in šefi 3.–5. poglavja, zavezniki, poseg skripte, stikala, vrh jaška, okuženi ujeti, Kolos in Oksid, karte mest, zgodba, napredek 30 misij, vse zvezdice. */
import { MISIJE, POGLAVJA, misija, nastavitveMisije, opravljena, vseZvezde } from '../games/aluminijada/data/kampanja/index.js';
import { ENOTE } from '../games/aluminijada/data/kampanja/enote.js';
import { GOVORCI } from '../games/aluminijada/data/kampanja/besedila.js';
import { DIAPOZITIVI, KONEC, PRED_MISIJO } from '../games/aluminijada/data/kampanja/zgodba.js';
import { karta } from '../games/aluminijada/data/maps/index.js';
import { OBRATI } from '../games/aluminijada/data/obrati.js';
import { attach, createGame } from '../games/aluminijada/engine/state.js';
import { step } from '../games/aluminijada/engine/step.js';
import { izloci } from '../games/aluminijada/engine/turn.js';
import { napredek, pogoj } from '../games/aluminijada/engine/misija.js';
import { dig, push } from '../games/aluminijada/engine/shots.js';
import { odigrajPotezo } from '../games/aluminijada/engine/bots.js';
import { hashGame } from '../games/aluminijada/engine/hash.js';
import { preveriKampanjo, prazen } from '../games/aluminijada/play/napredek.js';
import { VSE_ZVEZDICE, createNagrade, nagradaMisije } from '../games/aluminijada/play/nagrade.js';

const RAVNO = { id: 'k:test', W: 800, H: 720, voda: 676, mine: 0, sodi: 0, mesta: [], oblike: [{ k: 'prav', m: 1, x: 0, y: 500, w: 500, h: 220 }] };
const O = { kovicnik: -1, sodcek: -1 };
const SOVRAG = (o = {}) => ({ obrat: 'rja', stran: 1, bot: { t: 'vajenec', z: 'napadalen' }, zaloga: { kladivo: -1, sodcek: -1, rondela: -1, zebljalnik: -1, ostruzki: 3, virus: 1, hrosc: 2, kovicnik: -1 }, enote: [{ x: 400, y: 500 }], ...o });
const igra = (o = {}, map = RAVNO) => { const d = { id: '9-9', karta: 'k:test', seme: 't', jaz: { enote: [{ x: 100, y: 500 }], zaloga: O }, cilj: [{ k: 'izloci' }], zvezdici: [{ k: 'brez-izgub' }, { k: 'krog', n: 3 }], ...o }; return createGame(map, { ...nastavitveMisije(d), map: map.id }); };
const doPoteze = s => { for (let i = 0; i < 3000 && s.stage !== 'poteza' && s.stage !== 'konec'; i++) step(s, null); return s; };
const konec = s => { const ev = [], t = s.turn; doPoteze(s); step(s, { m: 0, c: { k: 'konec' } }); for (let i = 0; i < 5000 && s.stage !== 'konec' && (s.turn === t || s.stage === 'priprava'); i++) ev.push(...step(s, null)); return ev; };
const ven = (s, i, kako = 'malica') => izloci(s, s.units[i], kako, []);

export function aluminijadaKampanja2Tests(test, { eq, ok }) {
  const T = (ime, f) => test('aluminijada kampanja 2: ' + ime, f);

  T('vsaka vrsta rjavca: zdravje, samo svoja orožja, bot odigra potezo', () => {
    for (const vr of ['mali', 'rjavec', 'celada', 'kislina', 'plavalec']) {
      const s = igra({ drugi: [SOVRAG({ enote: [{ x: 190, y: 500, vr }] })] }), e = ENOTE[vr], u = s.units[1]; eq([u.hp, u.hpm, u.vr, u.fol ? 1 : 0], [e.hp, e.hp === 100 ? undefined : e.hp, vr, e.folija || 0]); konec(s);
      eq(s.units[s.active].id, 1); ok(e.orozja.includes(s.teams[1].w), `${vr}: začne z ${s.teams[1].w}`); doPoteze(s); step(s, { m: 0, c: { k: 'orozje', id: 'kovicnik' } }); ok(e.orozja.includes(s.teams[1].w), vr + ' ne sme do kovičnika');
      const t = s.turn, r = odigrajPotezo(s, { t: 'kovinar', z: 'napadalen' }, {}); ok(s.turn > t || s.stage === 'konec', vr); ok(r.opis.w == null || e.orozja.includes(r.opis.w), `${vr}: ${r.opis.w}`);
    }
  });
  T('plavalec: tekočina mu ne vzame ničesar in ga vrne domov, v vodi in v talini', () => {
    for (const tekocina of [undefined, 'talina']) {
      const s = doPoteze(igra({ drugi: [SOVRAG({ enote: [{ x: 300, y: 500, vr: 'plavalec' }] })] }, { ...RAVNO, tekocina })), u = s.units[1]; u.x = 700; u.y = 700; u.m = 'leti'; step(s, null); konec(s); eq([u.m, u.hp, Math.round(u.x), s.misija.st.sk], ['tla', 50, 300, 0]);
    }
  });
  T('šefi: odriv in tekočina po podatkih; gnezdo in strežnik se ne premakneta', () => {
    for (const vr of ['delovodja', 'velikan', 'kolos', 'oksid', 'gnezdo', 'streznik', 'pokal']) { const s = doPoteze(igra({ drugi: [SOVRAG({ enote: [{ x: 300, y: 500, vr }] })] })), u = s.units[1], k = ENOTE[vr].odriv; push(s, u, 200, -100); eq([Math.round(u.vx), Math.round(u.vy)], k ? [Math.round(200 * k), Math.round(-100 * k)] : [0, 0]); }
  });
  T('zavezniki: igrajo za isto stran, njihova izguba ne kvari pogoja brez izgub, izločeni štejejo posebej', () => {
    const s = doPoteze(igra({ drugi: [{ obrat: 'zveza', stran: 0, bot: { t: 'vajenec', z: 'previden' }, zaloga: O, enote: [{ x: 60, y: 500, obrat: 'pcp', ime: 'Pomočnik' }] }, SOVRAG({ enote: [{ x: 300, y: 500 }, { x: 400, y: 500 }] })] }));
    eq([s.units[1].ob, s.teams[1].stran], ['pcp', 0]); ven(s, 1); ok(pogoj(s, { k: 'brez-izgub' })); s.teams[0].st.out = 1; ok(pogoj(s, { k: 'sam', n: 1 }) && !pogoj(s, { k: 'sam', n: 2 })); ven(s, 2); ven(s, 3); konec(s); eq(s.misija.izid, 'uspeh');
    const p = doPoteze(igra({ drugi: [{ obrat: 'zveza', stran: 0, bot: { t: 'vajenec', z: 'previden' }, zaloga: O, enote: [{ x: 60, y: 500 }] }, SOVRAG()] })); ven(p, 0); konec(p); eq([p.misija.izid, p.winner], ['ekipa', 1]);
  });
  T('poseg skripte: tla izginejo med potezama, Ctrl+Z jih vrne, posnetek teče enako naprej', () => {
    const o = { jaz: { enote: [{ x: 100, y: 500 }], zaloga: { ...O, ctrlz: 1 } }, drugi: [SOVRAG()], skripte: [{ ko: { krog: 2 }, naredi: [{ k: 'poseg', kje: [{ k: 'krog', x: 200, y: 505, r: 30, p: 1 }] }] }] };
    const s = igra(o); konec(s); eq(s.T.m[505 * s.W + 200], 1); const ev = konec(s); ok(ev.some(e => e.e === 'poseg' && e.x === 200)); eq(s.T.m[505 * s.W + 200], 0);
    const p = attach(JSON.parse(JSON.stringify(s)), s.karta); for (const q of [s, p]) { doPoteze(q); step(q, { m: 0, c: { k: 'orozje', id: 'ctrlz' } }); step(q, { m: 0, c: { k: 'tarca', x: 200, y: 505 } }); }
    eq(s.T.m[505 * s.W + 200], 1); konec(s); konec(p); eq(hashGame(s), hashGame(p));
  });
  T('stikala: vrstni red je obvezen, tema ne vpliva na motor', () => {
    const mesta = [{ x: 140, y: 450, w: 40, h: 60 }, { x: 60, y: 450, w: 30, h: 60 }], o = { cilj: [{ k: 'pridi', stikala: 1, mesta }] }, s = doPoteze(igra({ ...o, pravila: { tema: 1 } })), p = doPoteze(igra(o)); eq([s.misija.tema, 'tema' in p.misija], [1, false]);
    for (const q of [s, p]) { for (let i = 0; i < 40; i++) step(q, { m: 1 }); eq(q.misija.pot, [0]); for (let i = 0; i < 160 && !q.misija.pot[0]; i++) step(q, { m: 2 }); eq(q.misija.pot, [1]); for (let i = 0; i < 300 && q.stage === 'poteza'; i++) step(q, { m: 1 }); doPoteze(q); eq(q.misija.izid, 'uspeh'); } eq(Math.round(s.units[0].x), Math.round(p.units[0].x));
  });
  T('vrh jaška: kdor pride, je na varnem in ne šteje kot izguba', () => {
    const o = { jaz: { enote: [{ x: 100, y: 500 }, { x: 300, y: 500 }], zaloga: O }, cilj: [{ k: 'zgoraj', x: 130, y: 440, w: 60, h: 70, n: 1 }], zvezdici: [{ k: 'zgoraj', n: 2 }, { k: 'zgoraj', n: 2, zdravi: 1 }] }, s = doPoteze(igra(o));
    for (let i = 0; i < 80 && s.units[0].m !== 'ven'; i++) step(s, { m: 2 }); eq([s.units[0].out, s.misija.st.izg, napredek(s, 0).ima], ['resen', 0, 1]); doPoteze(s); if (s.stage !== 'konec') { ven(s, 1, 'voda'); konec(s); } eq([s.misija.izid, s.misija.z], ['uspeh', 1]);
  });
  T('okuženi ujeti: virus ga izloči pred rešitvijo in misija ve, da ga ni več', () => {
    const o = { drugi: [{ obrat: 'zveza', stran: 0, miruje: 1, enote: [{ x: 300, y: 500, vr: 'ujet', hp: 16, vir: 9 }, { x: 420, y: 500, vr: 'ujet', hp: 60 }] }], cilj: [{ k: 'resi', n: 2 }] }, s = igra(o); eq(s.units[1].vir, { ek: null, n: 9 }); konec(s); eq(s.units[1].hp, 7); konec(s); eq([s.units[1].m, s.misija.izid], ['ven', 'ujet']);
    const p = igra({ ...o, cilj: [{ k: 'resi', n: 1 }] }); konec(p); konec(p); eq(p.stage === 'konec', false);                                       // eden še zadošča
  });
  T('5-6: Oksid pride v potezi, ko pade Kolos; njegova Kopija ga vrne; hkraten konec je uspeh', () => {
    const c = nastavitveMisije(misija('5-6')), nov = () => doPoteze(createGame(karta(c.map), c)), oks = s => s.units[s.misija.oz.oksid], s = nov(); ven(s, s.misija.oz.kolos); const ev = konec(s); ok(ev.some(e => e.e === 'prihod') && s.stage !== 'konec'); const u = oks(s); eq([u.vr, u.hp, u.team, s.teams[2].ammo.vilicar, s.teams[2].ammo.kopija], ['oksid', 100, 2, 3, 1]);
    eq([napredek(s, 0).ima, napredek(s, 1).ima], [1, 0]); u.kop = [u.x, u.y]; izloci(s, u, 'malica', []); konec(s); ok(u.m !== 'ven' && u.hp > 0 && s.stage !== 'konec', 'kopija ga vrne'); izloci(s, u, 'malica', []); konec(s); eq(s.misija.izid, 'uspeh');
    const p = nov(); ven(p, p.misija.oz.kolos); konec(p); for (const q of p.units) if (q.m !== 'ven' && (q.team === 0 || q.vr === 'oksid')) { q.kop = null; izloci(p, q, 'malica', []); } konec(p); eq([p.misija.izid, p.misija.z & 2], ['uspeh', 0]);
  });
  T('bot z nalogo: v obrambi meri v varovano enoto; brez naloge se ne spremeni nič', () => {
    const o = cilj => ({ drugi: [{ obrat: 'stroji', stran: 0, miruje: 1, enote: [{ x: 300, y: 500, vr: 'streznik', oz: 'st' }] }, SOVRAG({ bot: { t: 'mojster', z: 'napadalen', ...(cilj ? { cilj } : {}) }, zaloga: { sodcek: -1 }, enote: [{ x: 400, y: 500 }] })], cilj: [{ k: 'varuj', kdo: 'st', n: 5 }] }), s = igra(o('st')); s.units[0].hp = 30; konec(s); odigrajPotezo(s, s.teams[2].bot || { t: 'mojster', z: 'napadalen', cilj: 'st' }, {}); ok(s.units[1].hp < 150, 'strežnik je zadet');
    const teci = b => { const p = igra(o(null)); konec(p); odigrajPotezo(p, b, {}); return hashGame(p); }; eq(teci({ t: 'mojster', z: 'napadalen' }), teci({ t: 'mojster', z: 'napadalen', cilj: undefined }));
  });
  T('vsaka misija: posnetek po štirih potezah teče enako naprej', () => {
    for (const id of ['3-6', '4-6', '5-1', '5-6']) { const c = nastavitveMisije(misija(id)), teci = (s, n) => { const sp = c.teams.map(() => ({})); for (let i = 0; i < n && s.stage !== 'konec'; i++) { const e = s.units[s.active].team; odigrajPotezo(s, c.teams[e].bot || { t: 'vajenec', z: 'previden' }, sp[e]); } return s; }, a = teci(createGame(karta(c.map), c), 4), b = attach(JSON.parse(JSON.stringify(a)), a.karta); teci(a, 2); teci(b, 2); eq([id, hashGame(a)], [id, hashGame(b)]); }
  });
  T('besedila: 2–5 vrstic pogovora, znani govorci, namig in zaveznik ni igralčev obrat', () => {
    for (const m of MISIJE) for (const k of ['prej', 'potem']) { const v = m.pogovor[k]; ok(v.length >= 1 && v.length <= 5, `${m.id} ${k}: ${v.length}`); for (const [kdo, t] of v) ok(kdo in GOVORCI && t.length <= 130, `${m.id} ${kdo}: ${t.length}`); ok(m.namig, m.id); }
    for (const m of MISIJE) for (const { id } of OBRATI) { const c = nastavitveMisije(m, { obrat: id }); eq([m.id, c.teams.filter(t => t.obrat === id).length], [m.id, 1]); ok(!c.misija.drugi?.some(t => t.enote.some(e => e.obrat === id)), `${m.id}: ${id} je dvakrat`); }
  });
  T('zgodba: diapozitiv pred vsakim poglavjem, razkritje in konec obstajajo', () => {
    eq(Object.keys(PRED_MISIJO), POGLAVJA.map(p => p.misije[0].id)); const vsi = [...Object.values(PRED_MISIJO).flat(), ...KONEC]; eq([...vsi].sort(), Object.keys(DIAPOZITIVI).sort()); for (const d of Object.values(DIAPOZITIVI)) ok(d.naslov && d.vrstice.length === 2);
  });
  T('napredek: zapis faze 12 ostane, 30 misij je pod 4 kB, vse zvezdice in konec', () => {
    const star = { v: 1, obrat: 'ft', m: Object.fromEntries(MISIJE.slice(0, 12).map(q => [q.id, { z: 7, n: 2, p: 3 }])), vid: MISIJE.slice(0, 12).map(q => q.id) }, a = preveriKampanjo(star); eq(a, star); eq([vseZvezde(a.m).ima, opravljena(a.m)], [36, false]);
    const cel = { v: 1, obrat: 'stampal', m: Object.fromEntries(MISIJE.map(q => [q.id, { z: 7, n: 999, p: 99 }])), vid: MISIJE.map(q => q.id) }; eq(preveriKampanjo(cel), cel); ok(JSON.stringify(cel).length < 4000, 'velikost ' + JSON.stringify(cel).length); eq([vseZvezde(cel.m), opravljena(cel.m)], [{ ima: 90, vseh: 90 }, true]); eq(vseZvezde(prazen().m).ima, 0);
  });
  T('faza 16: popravljene misije (šibkejši šefi, blažji zvezdici), star zapis z vsemi zvezdicami velja naprej', () => {
    eq(['2-6', '3-6', '4-6'].map(id => misija(id).drugi.flatMap(t => t.enote).find(e => e.oz === 'sef').hp), [185, 130, 200]);
    for (const id of ['4-6', '5-6']) { eq(misija(id).zvezdici[0], { k: 'izgub', n: 1 }); const c = nastavitveMisije(misija(id)), s = createGame(karta(c.map), c); s.misija.st.izg = 1; ok(pogoj(s, misija(id).zvezdici[0])); s.misija.st.izg = 2; ok(!pogoj(s, misija(id).zvezdici[0])); }
    const m = misija('5-1'), rj = m.drugi.find(t => t.obrat === 'rja').enote.length; eq(rj, 6); ok(/šestim/.test(m.opis) && /šest /.test(m.cilj[0].txt)); eq(m.pravila.voda, 8); ok(/Od osmega kroga/.test(m.namig));
    const star = { v: 1, obrat: 'ft', m: Object.fromEntries(MISIJE.map(q => [q.id, { z: 7, n: 2, p: 3 }])), vid: MISIJE.map(q => q.id) }; eq(preveriKampanjo(star), star); eq(vseZvezde(preveriKampanjo(star).m), { ima: 90, vseh: 90 });
  });
  T('nagrade: zadnji šef da 100 več, devetdeset zvezdic se odda enkrat, tudi po združitvi naprav', async () => {
    const d = misija('5-6'), k = nagradaMisije({ d, uspeh: true, potez: 9, prva: true, novih: 3, vse: true }); eq(k[0][1], 145); eq(k.slice(2), [['unlock', 'velika-rja'], ['unlock', VSE_ZVEZDICE]]); eq(nagradaMisije({ d, uspeh: true, potez: 9 }).length, 3); eq(nagradaMisije({ d: misija('4-6'), uspeh: true, potez: 9, prva: true, novih: 3 })[0][1], 105);
    const v = {}, klici = [], hub = { userId: 'u', unlock: async q => { klici.push(q); } }, N = createNagrade({ hub, shramba: { load: (q, p) => v[q] ?? p, save: (q, x) => { v[q] = JSON.parse(JSON.stringify(x)); } }, objavljena: () => true }); N.vseZvezdice(); N.vseZvezdice(); await N.placaj(); eq(klici, [VSE_ZVEZDICE]);
  });
}
