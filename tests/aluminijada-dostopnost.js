// Testi: Aluminijada 16 — dostopnost: ogenj z dvema dotikoma, vožnja brez držanja, besedila za bralnik zaslona, znaki ob barvah.
import { createGame } from '../games/aluminijada/engine/state.js';
import { step } from '../games/aluminijada/engine/step.js';
import { DESNO, GOR, LEVO } from '../games/aluminijada/engine/unit.js';
import { TLA } from '../games/aluminijada/engine/terrain.js';
import { OBRATI, POSEBNE, STRANI } from '../games/aluminijada/data/obrati.js';
import { Vnos } from '../games/aluminijada/play/vnos.js';
import { besedilo, Uvod, uvodnaTekma } from '../games/aluminijada/play/uvod.js';
import { karta } from '../games/aluminijada/data/maps/index.js';
import { Bralnik } from '../games/aluminijada/view/bralnik.js';

const ravna = { id: 'x', W: 1200, H: 720, voda: 700, oblike: [{ k: 'prav', m: TLA, x: 0, y: 500, w: 1200, h: 220 }], mesta: [[200, 400], [900, 400]] };
const nova = (o = {}) => { const s = createGame(ravna, { seed: 1, teams: [0, 1].map(i => ({ obrat: OBRATI[i].id, imena: OBRATI[i].imena })), units: 1, zaboji: 0, ...o }); for (let i = 0; i < 6000 && s.stage !== 'poteza'; i++) step(s, null); return s; };

/** Vnos z navideznim gumbom in tipkovnico. */
function naprava(s, dva, f) {
  const imel = 'window' in globalThis, staro = globalThis.window; if (!imel) globalThis.window = new EventTarget();
  try {
    const gumb = () => Object.assign(new EventTarget(), { setPointerCapture() {}, classList: { toggle() {}, add() {}, remove() {} } }), ogenj = gumb(), levo = gumb(), desno = gumb(), gor = gumb();
    const v = new Vnos(Object.assign(new EventTarget(), { getBoundingClientRect: () => ({ left: 0, top: 0 }), setPointerCapture() {} }), { state: () => s, cam: { w: 800, h: 400 }, active: () => true, onHint() {}, onArmory() {} });
    v.dva = dva; v.fireButton(ogenj, () => true); v.button(levo, LEVO); v.button(desno, DESNO); v.button(gor, GOR);
    const po = (el, t) => el.dispatchEvent(Object.assign(new Event(t, { cancelable: true }), { pointerId: 1, pointerType: 'touch', button: 0 }));
    const dotik = el => { po(el, 'pointerdown'); po(el, 'pointerup'); }, tipka = (code, on) => v.key({ code, target: {}, preventDefault() {}, repeat: false }, on);
    const teci = n => Array.from({ length: n }, () => JSON.stringify(v.sample()));
    f({ v, ogenj, levo, desno, gor, po, dotik, tipka, teci }); v.destroy();
  } finally { if (!imel) delete globalThis.window; else globalThis.window = staro; }
}

export function aluminijadaDostopnostTests(test, { eq, ok }) {
  const T = (ime, f) => test('aluminijada dostopnost: ' + ime, f);
  T('dva dotika dasta isti zapis vnosov kot držanje, na dotik in s preslednico', () => {
    const zapis = {};
    for (const nacin of ['dotik', 'tipka']) for (const dva of [false, true]) naprava(nova(), dva, q => {
      const zacni = () => (nacin === 'dotik' ? (dva ? q.dotik(q.ogenj) : q.po(q.ogenj, 'pointerdown')) : (q.tipka('Space', true), dva && q.tipka('Space', false)));
      const konec = () => (nacin === 'dotik' ? (dva ? q.dotik(q.ogenj) : q.po(q.ogenj, 'pointerup')) : dva ? (q.tipka('Space', true), q.tipka('Space', false)) : q.tipka('Space', false));
      const out = q.teci(5); zacni(); out.push(...q.teci(37)); konec(); out.push(...q.teci(4)); zapis[nacin + dva] = out;
    });
    eq(zapis.dotiktrue, zapis.dotikfalse); eq(zapis.tipkatrue, zapis.tipkafalse); eq(zapis.dotiktrue.filter(q => q.includes('ogenj')).length, 1); ok(zapis.dotiktrue.some(q => q.includes('"p":46')), 'moč 37 korakov');
  });
  T('drugi dotik takoj po prvem ne ustreli; brez drugega dotika ustreli šele iztek ure; menjava orožja nabiranje prekine', () => {
    const s = nova(); naprava(s, true, q => {
      q.dotik(q.ogenj); q.teci(3); q.dotik(q.ogenj); eq(q.teci(20).filter(t => t.includes('ogenj')).length, 0); ok(q.v.charge > 20, 'nabira naprej');
      q.v.cmd({ k: 'orozje', id: 'rondela' }); eq(q.v.charge, null); q.teci(1); q.dotik(q.ogenj); eq(q.teci(300).filter(t => t.includes('ogenj')).length, 0); eq(q.v.charge, 100);
      s.clock = 2; eq(q.teci(2).filter(t => t.includes('ogenj')).length, 1);
    });
  });
  T('vožnja brez držanja: smer ostane vklopljena, nasprotna jo zamenja, po vožnji se izklopi; hoja se ne zapne', () => {
    const s = nova(); naprava(s, true, q => {
      q.dotik(q.desno); eq(q.v.sample().m, 0, 'peš se dotik ne zapne');
      const t = s.teams[s.units[s.active].team]; t.w = 'vilicar'; s.dej = { k: 'vilicar', v: { x: 1, y: 1 }, t: 600 };
      q.dotik(q.desno); eq(q.v.sample().m, DESNO); q.dotik(q.gor); eq(q.v.sample().m, DESNO | GOR, 'dve osi hkrati'); q.dotik(q.levo); eq(q.v.sample().m, LEVO | GOR); q.dotik(q.levo); eq(q.v.sample().m, GOR);
      q.tipka('ArrowRight', true); q.tipka('ArrowRight', false); eq(q.v.sample().m, DESNO | GOR); s.dej = null; eq(q.v.sample().m, 0); eq(q.v.zap.size, 0);
    });
    const r = nova(); naprava(r, false, q => { r.dej = { k: 'vilicar', v: { x: 1, y: 1 }, t: 600 }; q.po(q.desno, 'pointerdown'); eq(q.v.sample().m, DESNO); q.po(q.desno, 'pointerup'); eq(q.v.sample().m, 0, 'privzeto ostane držanje'); });
  });
  T('tabulatorka: Enter in preslednica odpreta izbrani gumb, ne ustrelita; tipka za hojo vrne igro', () => {
    naprava(nova(), false, q => {
      let ustavljeno = 0; const gumb = { closest: s => (s === 'button' ? { blur() {} } : null) }, tip = (code, on = true) => q.v.key({ code, target: gumb, preventDefault() { ustavljeno++; }, repeat: false }, on);
      tip('Tab'); tip('Space'); tip('Enter'); eq([ustavljeno, q.v.charge], [0, null]); tip('ArrowRight'); tip('ArrowRight', false); tip('Space'); ok(q.v.charge === 0, 'preslednica spet nabira moč');
    });
  });
  T('bralnik zaslona: med letom molči, ob menjavi poteze pove izid in kdo je na vrsti, na koncu zmagovalca', () => {
    const s = nova(), b = new Bralnik(), a = s.units[s.active], u = s.units.find(q => q !== a); s.wind = -4;
    eq(b.dogodki(s, [{ e: 'strel', w: 'kovicnik', u: a.id }]), ''); eq(b.dogodki(s, [{ e: 'eksplozija', hits: [] }]), ''); eq(b.dogodki(s, [{ e: 'poteza', u: u.id }], { clovek: true }), `Strel mimo. Na vrsti si: ${u.name}, ${OBRATI.find(o => o.id === s.teams[u.team].obrat).ime}, zdravje 100. Veter 4 v levo.`);
    u.hp = 58; eq(b.dogodki(s, [{ e: 'strel', u: a.id }, { e: 'skoda', u: u.id, n: 40 }, { e: 'skoda', u: u.id, n: 2 }]), ''); const t = b.dogodki(s, [{ e: 'poteza', u: a.id }]); ok(t.includes('izgubi 42 točk, ostane 58.') && t.includes('Na vrsti je:'), t);
    eq(b.dogodki(s, [{ e: 'poteza', u: a.id }], { napis: '2. strel: Kovičnik, veter 3 →' }), '2. strel: Kovičnik, veter 3 →.');
    b.dogodki(s, [{ e: 'strel', u: a.id }, { e: 'skoda', u: u.id, n: 58 }, { e: 'izlocen', u: u.id }]); s.winner = s.teams[a.team].stran; const k = b.dogodki(s, [{ e: 'konec', winner: s.winner }]); ok(/izločen\. Konec\. Zmaga /.test(k) && !k.includes('izgubi'), k);
    for (const [n, x] of [[1, '1 točko'], [2, '2 točki'], [3, '3 točke'], [5, '5 točk'], [12, '12 točk'], [101, '101 točko']]) { b.dogodki(s, [{ e: 'skoda', u: u.id, n }]); ok(b.izid(s).includes(`izgubi ${x},`), x); }
  });
  T('barva ni edini znak: vsak obrat in vsaka stran imata svoj znak', () => {
    const z = [...OBRATI, ...POSEBNE].map(o => o.znak); eq(new Set(z).size, z.length); eq(new Set(STRANI.map(q => q.znak)).size, STRANI.length);
  });
  T('uvod pri ogenju z dvema dotikoma ne govori o držanju', () => {
    const c = uvodnaTekma('llt'), s = createGame(karta(c.map), c), u = new Uvod(s); u.i = 2;
    for (const dotik of [true, false]) { ok(/[Dd]rži/.test(besedilo(u, s, dotik))); const t = besedilo(u, s, dotik, true); ok(!/[Dd]rži/.test(t) && t.includes('še enkrat'), t); }
  });
}
