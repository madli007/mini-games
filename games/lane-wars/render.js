// LANE WARS — render.js: pogled od strani (moja baza levo): kamera po stezi, izris stanja, stresljaj, zaustavitev ob velikem udarcu in zemljevidek z močjo vojsk.
import { RULES as R, UNITS, SPECIALS } from './balance.js';
import { unitOf, unitsOf, defOf, towerOf } from './mods.js';
import { createSprites, createPen, ikoneIzSlik, naslikajIkono, isVehicle, COLORS, SIDES, FRAMES, INK } from './sprites.js';
import { createScene } from './scene.js';
import { createFx, STYLE } from './fx.js';
import { createLutke, narisi, narisiStolp, poljeZa, POLJE_STOLPA } from './lutke.js';
import { createGibalec } from './gibalec.js';
import { NAPAD, KLASIK, STRELJA, doUdarca, mirovanje, stolpGib, zamah } from './gibi.js';
import { LIKI } from './art/liki.js';
import { STOLPI } from './art/stolpi.js';
import { ERAS, TPS } from './balance.js';
import { power } from './stats.js';
import { front, furious, netted } from './sim.js';
import { narisiPrapor, PRIVZETO } from './oprema.js';

const MS = 1000 / TPS;                                // ms na korak simulacije
const VRH = (W, H) => (H < 330 && W >= 560 ? 56 : W >= 800 ? 70 : 104);      // koliko bojišča zgoraj prekriva vrstica z bazama (--top v game.css)

/** izberi(steza): igralec se je dotaknil steze ali vrstice zemljevidka. slike() pove, ali igralec želi risano grafiko; dokler slike lika, baze ali ozadja ni, se riše klasično. */
export function createView(cv, { calm = false, slike = () => true, izberi = () => {} } = {}) {
  const c = cv.getContext('2d'), sp = createSprites(), scene = createScene({ slike }), lutke = createLutke(SIDES), fx = createFx({ calm }), { box, line, ball, oval, round, poly } = createPen({ c });
  const odmiki = new Map();                              // ključ enote → prikazni odmik nazaj (enot lika), da se široki liki ne prekrivajo
  const prev = new Map(), seen = new Map(), lunge = new Map(), flash = new Map(), izstrel = new Map();   // ključ enote → prejšnji x · { x, y, u, side } · korak udarca · čas zadetka · korak udarca, za katerega je izstrelek že v zraku
  const gib = createGibalec((u, side, key, drza) => sp.risba(key && `${u}${side}${key}`, poljeZa(LIKI[u], key), (q) => narisi(q, LIKI[u], lutke.deli(u, side), drza())), { calm });
  const risan = (u) => slike() && lutke.ima(u), nalozeno = new Map();                  // stran:doba:ljudstvo → { side, units }
  let vrsta = [];                                       // še nepripravljene sličice
  let W = 0, H = 0, WW = 0, gy = 0, k = 1, pad = 150, cam = 0, follow = true, drag = null;
  // Steze od zgoraj navzdol: dolžina v simulaciji in višina tal; gy je višina tal pod bazo. MH = višina zemljevidka, camY = navpični premik, kadar steze ne gredo na zaslon.
  let steze = [{ len: R.length, gy: 0 }], izbrana = 0, MH = 34, camY = 0, maxY = 0, razmik = 0;
  let oprema = [PRIVZETO, PRIVZETO];                     // kozmetika strani 0 in 1 (oprema.js), samo videz
  let shake = 0, shakeT = 0, stop = 0, lastStop = 0, hurt = [-1e9, -1e9], fallen = null, lastPuff = 0, zadnjiCas = 0, cur = null;

  function resize() {
    const r = cv.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1);
    if (r.width < 10 || r.height < 10) return;
    W = r.width; H = r.height; cv.width = Math.round(W * d); cv.height = Math.round(H * d); c.setTransform(d, 0, 0, d, 0, 0);
    k = Math.max(0.72, Math.min(W < 700 ? 1.18 : 1.65, H / 330)); WW = Math.max(W, 1500);
    const n = steze.length; MH = 34; maxY = 0;
    if (n === 1) steze[0].gy = gy = Math.round(Math.min(H - MH - 30, H * 0.5 + 115 * k));
    else {                                              // lik je visok vsaj 40 px; če steze potem ne gredo na zaslon, se polje premika navpično
      const T = VRH(W, H); MH = 12 + n * (H < 330 ? 12 : 16);
      k = Math.max(0.9, Math.min(W < 700 ? 1.18 : 1.65, (H - MH - T) / (94 + 90 * (n - 1))));
      const y0 = T + 68 * k, dno = H - MH - 24 * k; razmik = Math.max(86 * k, Math.min(150 * k, (dno - y0) / (n - 1)));
      const prosto = Math.max(0, dno - y0 - razmik * (n - 1)); maxY = Math.max(0, y0 + razmik * (n - 1) - dno);
      steze.forEach((s, i) => { s.gy = Math.round(y0 + prosto * 0.7 + razmik * i); }); gy = Math.round((steze[0].gy + steze[n - 1].gy) / 2 + (n % 2 ? 0 : 26 * k));
    }
    pad = 108 * k + 10; camY = Math.min(camY, maxY); fx.tla = steze.map((s) => s.gy); fx.scale = k; sp.setScale(k * d); vrsta = []; for (const e of nalozeno.values()) ogrej(e); scene.resize({ W, WW, gy: steze[0].gy, steze: steze.map((s) => s.gy), visina: razmik, H: H + maxY, k, scale: Math.min(1.5, d) }); clamp();
  }
  /** Sličice likov dobe pripravi vnaprej, po malem na okvir, da prvi boj ne zastane. */
  function ogrej({ side, units }) { const speed = (u) => (cur ? unitOf(cur.sides[side], u) : UNITS[u]).speed; for (const u of units) if (risan(u)) for (const len of new Set(steze.map((s) => s.len))) vrsta.push(...gib.ogrej(u, side, speed(u) / len * (WW - 2 * pad) / k * TPS)); }
  /** Slike dobe: liki, baza in stolpa; ko so tu, dobijo tudi gumbi ikone iz istih delov. */
  function nalozi(era, e) {
    lutke.pripraviBazo(era); for (const t of ERAS[era].towers) stolp(t);
    ikone(e.units).then(() => ogrej(e));
  }
  /** Naloži like in jim nariše ikone za gumbe in kartice (obe strani). */
  const ikone = (units) => lutke.pripravi(units).then(() => { for (const u of units) if (lutke.ima(u)) for (const s of [0, 1]) vrsta.push(() => naslikajIkono('unit', u, s, LIKI[u].polje, (q) => narisi(q, LIKI[u], lutke.deli(u, s), mirovanje(u, LIKI[u].okostje, 0)))); });
  /** Slike naslednje dobe prenese prej, da se ob prehodu ne pokaže klasična grafika. */
  function vnaprej(era, units) { if (!ERAS[era] || !slike()) return;   // doba se je med čakanjem lahko že zamenjala
    const { towers } = ERAS[era]; scene.pripravi(era); lutke.pripravi(units); lutke.pripraviBazo(era); for (const t of towers) stolp(t); }
  const stolp = (t) => lutke.pripraviStolp(t).then((n) => { if (n) for (const s of [0, 1]) vrsta.push(() => naslikajIkono('tower', t, s, POLJE_STOLPA, (q) => { q.save(); q.beginPath(); q.rect(-24, -46, 80, 88); q.clip(); narisiStolp(q, STOLPI[t], lutke.stolp(t, s), stolpGib(STOLPI[t], STRELJA)); q.restore(); })); });
  const clamp = () => { cam = Math.max(0, Math.min(WW - W, cam)); };
  new ResizeObserver(resize).observe(cv); resize();

  /** Steza pod prstom: na zemljevidku po vrsticah, na bojišču najbližja tlom. */
  const vrstica = (y) => Math.max(0, Math.min(steze.length - 1, Math.floor((y - (H - MH + 7)) / ((MH - 12) / steze.length))));
  const stezaPri = (y) => steze.reduce((b, s, i) => (Math.abs(s.gy - 24 * k - y - camY) < Math.abs(steze[b].gy - 24 * k - y - camY) ? i : b), 0);
  // Kamera: vlečenje ali dotik zemljevidka; dvojni dotik spet sledi boju.
  cv.addEventListener('pointerdown', (e) => {
    const r = cv.getBoundingClientRect(), y = e.clientY - r.top, map = y > H - MH - 10;
    if (steze.length > 1 && map) izberi(vrstica(y));
    if (WW <= W && steze.length < 2) return;
    drag = { x: e.clientX, cam, map, y, tap: !map }; try { cv.setPointerCapture(e.pointerId); } catch { /* brez zajema */ }
    if (map) { follow = false; cam = (e.clientX - r.left) / W * WW - W / 2; clamp(); }
  });
  cv.addEventListener('pointermove', (e) => {
    if (!drag) return;
    if (drag.map) cam = (e.clientX - cv.getBoundingClientRect().left) / W * WW - W / 2;
    else { if (Math.abs(e.clientX - drag.x) > 6) { follow = false; drag.tap = false; } if (!follow) cam = drag.cam - (e.clientX - drag.x); }
    clamp();
  });
  for (const t of ['pointerup', 'pointercancel']) cv.addEventListener(t, () => { if (t === 'pointerup' && drag?.tap && steze.length > 1) izberi(stezaPri(drag.y)); drag = null; });
  cv.addEventListener('dblclick', () => { follow = true; });

  const px = (p, l) => pad + (WW - 2 * pad) * p / steze[l].len, posOf = (side, x, l) => px(side ? steze[l].len - x : x, l), wide = (r, l) => px(r, l) - px(0, l);   // steza → svet
  const key = (side, id) => side + ':' + id;
  const row = (id) => (id % 3 - 1) * 5 * k;                                     // rahel zamik v globino, da se kolona vidi po enotah
  const towerAt = (side, slot) => [side ? WW - 66 * k : 66 * k, gy - (62 + slot * 40) * k];
  const quake = (now, a) => { if (!calm) { shake = Math.max(shake * Math.max(0, 1 - (now - shakeT) / 320), a); shakeT = now; } };
  const hold = (now, ms) => { if (!calm && now - lastStop > 900) { stop = now + ms; lastStop = now; } };

  /** Pred korakom simulacije: položaji za gladek prehod med koraki. */
  function before(st) { cur = st;
    if (steze.length !== st.lanes.length || steze.some((s, l) => s.len !== st.lanes[l].len)) { steze = st.lanes.map((l) => ({ len: l.len, gy: 0 })); resize(); }
    st.sides.forEach((s, side) => {
      const key = `${side}:${s.era}:${s.faction || ''}`; if (!slike() || nalozeno.has(key)) return;
      const e = { side, units: unitsOf(s) }; nalozeno.set(key, e); nalozi(s.era, e); for (const w of s.towers) if (w) stolp(w.k); if (ERAS[s.era + 1]) { const n = s.era + 1, units = unitsOf(s, n); setTimeout(() => vnaprej(n, units), 6000); }
    });
    ikoneIzSlik(slike());
    prev.clear(); st.sides.forEach((s, i) => s.units.forEach((u) => prev.set(key(i, u.id), u.x))); }

  function events(evs, now) {
    for (const e of evs) {
      const id = key(e.side, e.id), p = seen.get(id), dir = e.side ? -1 : 1;
      if (e.e === 'attack' && p) {
        lunge.set(id, cur.t - 1); if (risan(p.u)) gib.udarec(id, cur.t - 1);
        const t = e.to ? seen.get(key(1 - e.side, e.to)) : null, big = UNITS[p.u].elite;
        const to = t ? [t.x, t.y - (UNITS[t.u].elite ? 34 : 22) * k] : [e.side ? 84 * k : WW - 84 * k, steze[p.lane].gy - 40 * k], style = STYLE[p.u];
        if (style) { if (izstrel.get(id) !== cur.t) { const [ox, oy] = (risan(p.u) && LIKI[p.u].izmet) || (big ? [46, -44] : [26, -27]); fx.shot(now, [p.x + dir * ox * k, p.y + oy * k], to, style); } } else fx.slash(now, to[0] - dir * 8 * k, to[1], dir);
        if (e.charge) { quake(now, 4); hold(now, 60); fx.ring(now, to[0], p.y, 60 * k, '#ffb03a', 420); }
      } else if (e.e === 'shot') {
        const t = seen.get(key(1 - e.side, e.to)), a = towerAt(e.side, e.slot); if (t) fx.shot(now, [a[0] + dir * 24 * k, a[1] - 8 * k], [t.x, t.y - 22 * k], STYLE[cur?.sides[e.side].towers[e.slot]?.k] || 'kamen');
      } else if (e.e === 'boom') { fx.boom(now, posOf(e.side, e.x, e.lane), steze[e.lane].gy - 14 * k, wide(e.r, e.lane) * (e.big ? 0.95 : 0.6), e.big); if (e.big) { quake(now, 6); hold(now, 45); } }
      else if (e.e === 'hit' && p) {
        flash.set(id, now); const y = p.y - (UNITS[p.u].elite ? 66 : 42) * k;
        if (e.splash) continue;
        if (e.strong || e.charge) fx.spark(now, p.x, y + 16 * k, '#ffe14d', 6); else if (e.field || e.shield) fx.spark(now, p.x, y + 16 * k, '#8ff3ff', 4);
        const [s, col, size] = e.charge ? [' zalet', '#ffb03a', 17] : e.strong ? ['!', '#ffe14d', 16] : e.field ? [' polje', '#9ff5ff', 12] : e.shield ? [' ščit', '#a9e4ff', 12] : e.thorns ? [' odboj', '#d9c4ff', 12] : e.pierce ? [' prebod', '#a5f2ea', 12] : e.rage ? [' bes', '#ff9d5c', 14] : e.cover ? [' kritje', '#dbe8b0', 12] : ['', '#fff', 12];
        fx.text(now, p.x + (Math.random() - 0.5) * 16, y, e.dmg + s, col, size);
      } else if (e.e === 'heal' && p) { fx.text(now, p.x, p.y - 44 * k, '+' + e.hp, '#8df09a', 12); fx.spark(now, p.x, p.y - 26 * k, '#8df09a', 2); }
      else if (e.e === 'death' && p) {
        if (e.as === 'karavana') { fx.boom(now, p.x, p.y - 18 * k, 40 * k, true); quake(now, 6); continue; }
        if (e.loot) fx.text(now, p.x, p.y - 58 * k, `plen +${e.loot}`, '#ffd45e', 15);
        const big = UNITS[e.u].elite, car = isVehicle(e.u); if (risan(e.u)) fx.padec(now, p.x, p.y, (ms) => gib.padec(e.u, e.side, ms), e.side, gib.trajanjePadca); else fx.fall(now, p.x, p.y, sp.unit(e.u, e.side, 'mir', 0), e.side, car); fx.dust(now, p.x, p.y, big ? 8 : 3);
        if (car || big) { fx.boom(now, p.x, p.y - 18 * k, 34 * k, big); if (big) { quake(now, 5); hold(now, 70); } }
      } else if (e.e === 'base') {
        if (now - hurt[e.side] > 250) quake(now, 2.5); hurt[e.side] = now; const x = e.side ? WW - 84 * k : 84 * k;
        fx.text(now, x + (Math.random() - 0.5) * 50, gy - 70 * k, '−' + e.dmg, '#ffb03a', 17); fx.spark(now, x, gy - 36 * k, '#d8c8ae', 5);
      } else if (e.e === 'evolve') { const x = e.side ? WW - 45 * k : 45 * k; fx.pillar(now, x, 110 * k, e.side ? '#ff9a80' : '#8fd0ff'); fx.doba(now, e.side ? WW : 0, gy, oprema[e.side].doba, e.side); fx.ring(now, x, gy, 230 * k, '#ffe28a', 900); quake(now, 5); }
      else if (e.e === 'flag') { const x = WW / 2, y = steze[e.lane].gy; fx.ring(now, x, y, 90 * k, e.side ? '#ff9a80' : '#8fd0ff', 800); fx.dust(now, x, y, 4); }
      else if (e.e === 'tower') { const [x, y] = towerAt(e.side, e.slot); fx.dust(now, x, y + 8 * k, 6); }
      else if (e.e === 'special') quake(now, 4);
      else if (e.e === 'over') { fallen = { t: now, side: e.winner === 0 ? 1 : e.winner === 1 ? 0 : -1, next: 0 }; quake(now, 8); follow = true; }
    }
  }

  /** Poškodovana baza se kadi in gori; ob koncu se sesede. */
  function base(s, i, now, f) {
    const q = s.base / s.maxBase, gone = fallen && fallen.side === i && s.base <= 0 ? Math.min(1, (now - fallen.t) / 1700) : 0, x = i ? WW : 0, dir = i ? -1 : 1;
    const j = !calm && now - hurt[i] < 180 ? Math.sin(now / 9) * 2.5 : 0;
    c.save(); if (gone) { c.beginPath(); c.rect(-50, -50, WW + 100, gy + 50 + 4 * k); c.clip(); }
    c.translate(x + j, gy + gone * 130 * k); c.scale(dir * k, k); if (gone) c.rotate(-0.12 * gone); const slika = slike() && lutke.baza(s.era, i); put(slika || sp.base(s.era, i));
    narisiPrapor(c, oprema[i].prapor, i, calm ? 0 : now);
    if (s.faction) { c.save(); c.translate(25, -150); c.scale(dir, 1); put(sp.znak(s.faction)); c.restore(); }      // barva strani ostane na zidu in zastavi
    if (q < 0.66) crack(36, -92, 1); if (q < 0.33) { crack(4, -132, -1); crack(74, -64, 1); }
    c.restore();
    if (gone >= 1) return;
    for (let n = 0; n < s.slots; n++) {
      const [tx, ty] = towerAt(i, n), w = s.towers[n], d = w && towerOf(s, w.k); c.save(); c.translate(tx, ty + gone * 40 * k); if (gone) c.globalAlpha = 1 - gone; c.scale(dir * k, k);
      const vid = w ? w.k : ERAS[s.era].towers[0], D = slike() && lutke.stolp(vid, i), j = w ? Math.round(Math.min(STRELJA, (d.cd - w.cd + f) * MS) / 30) : -1;
      put(D ? sp.risba(`stolp${vid}${i}:${j}`, POLJE_STOLPA, (q) => narisiStolp(q, STOLPI[vid], D, w && stolpGib(STOLPI[vid], j * 30))) : sp.tower(w ? w.k : 'prazno', i, w && w.cd > d.cd * 0.7 ? 1 : 0)); c.restore();
    }
  }
  /** Kovačnica in rudnik pred bazo: vsaka stopnja doda piko (nakovalo s kladivom, voziček z rudo). */
  function works(s, i, now) {
    const lv = s.smith.pehota + s.smith.strelec + s.smith.oklep; if (!lv && !s.mine) return;
    c.save(); c.translate(i ? WW : 0, gy + 14 * k); c.scale((i ? -1 : 1) * k, k);
    const dots = (x, n) => { for (let q = 0; q < n; q++) ball(x + (q % 5) * 6, 5 + (q > 4 ? 6 : 0), 2.3, '#ffd45e'); };
    if (lv) { const up = calm ? 0 : Math.max(0, Math.sin(now / 260)) * 7; box(14, -8, 12, 8, INK); poly([6, -16, 34, -16, 28, -8, 12, -8], '#5d6573'); line(20, -20 - up, 34, -26 - up, 3, '#8f5f36'); box(15, -25 - up, 9, 7, '#b4bac4'); dots(8, lv); }
    if (s.mine) { poly([50, -14, 80, -14, 75, -2, 55, -2], '#6a4426'); ball(58, -16, 5, '#ffd45e'); ball(66, -18, 6, '#e0a92e'); ball(73, -16, 4.5, '#ffd45e'); ball(59, 0, 3.5, INK); ball(71, 0, 3.5, INK); dots(58, s.mine); }
    c.restore();
  }
  function crack(x, y, d) { line(x, y, x + 9 * d, y + 13, 3, '#1d1a18'); line(x + 9 * d, y + 13, x + 2 * d, y + 25, 3, '#1d1a18'); line(x + 2 * d, y + 25, x + 13 * d, y + 41, 2, '#1d1a18'); }
  const put = (e) => c.drawImage(e.img, e.x, e.y, e.w, e.h);

  function puffs(st, now) {
    if (now - lastPuff < (calm ? 500 : 130)) return;
    lastPuff = now;
    st.sides.forEach((s, i) => {
      const q = s.base / s.maxBase, x = (a) => (i ? WW - a * k : a * k);
      if (fallen && fallen.side === i && now - fallen.t < 1800) { for (let n = 0; n < 2; n++) fx.boom(now, x(10 + Math.random() * 80), gy - Math.random() * 120 * k, 40 * k, n === 0); quake(now, 5); return; }
      if (q < 0.6) fx.smoke(now, x(20 + Math.random() * 14), gy - 150 * k, 7 * k); if (q < 0.25) { fx.flame(now, x(46 + Math.random() * 30), gy - 92 * k, 7 * k); fx.flame(now, x(10 + Math.random() * 20), gy - 120 * k, 8 * k); }
    });
  }

  /** Posebni napad: območje ali val, dokler traja. */
  function special(f, now) {
    const l = f.lane, gy = steze[l].gy, d = SPECIALS[f.k], x = posOf(f.side, f.x, l), dir = f.side ? -1 : 1;
    if (d.kind === 'cona') {
      const a = posOf(f.side, 0, l), w = wide(d.reach, l) * dir; box(Math.min(a, a + w), gy - 2, Math.abs(w), 9 * k, '#3a1d0c'); box(Math.min(a, a + w), gy - 1, Math.abs(w), 4 * k, '#ff9d2e');
      for (let q = 0; q < 34; q++) { const z = (now / 620 + q * 0.37) % 1; ball(a + w * ((q * 0.137) % 1), gy + 4 - z * 46 * k, (8 - 6 * z) * k, z < 0.35 ? '#ffe28aee' : z < 0.7 ? '#ff9d2ecc' : '#d9481bb0'); }
    } else if (d.kind === 'val') {
      for (let q = 0; q < 8; q++) { const p = f.x - q * 190; if (p < 0) continue; const y = gy + ((q * 7) % 3 - 1) * 6 * k; c.save(); c.translate(posOf(f.side, p, l), y - Math.abs(Math.sin(now / 90 + q)) * 7 * k); c.scale(dir * k * 1.15, k * 1.15); put(sp.unit('zver', f.side, 'hoja', (Math.floor(now / 45) + q * 3) % FRAMES.hoja)); c.restore(); if (Math.random() < 0.25) fx.dust(now, posOf(f.side, p, l), y, 1); }
    } else if (d.kind === 'dim' || d.kind === 'salva') {
      const r = wide(d.r, l), n = f.left % d.every; if (d.kind === 'dim') for (let q = 0; q < 20; q++) oval(x - r + 2 * r * ((q * 0.171) % 1), gy - (10 + (q * 37) % 44) * k + Math.sin(now / 400 + q) * 4, (20 + q % 4 * 4) * k, (13 + q % 4 * 3) * k, '#dfe2dd4d');
      if (n < 7) for (const o of d.kind === 'dim' ? [-0.6, 0.1, 0.7] : [0]) { const y = gy - n * 34 * k; line(x + o * r - dir * 26 * k, y - 62 * k, x + o * r, y, 5 * k, '#ffd06a80'); ball(x + o * r, y, 7 * k, INK); ball(x + o * r, y, 5 * k, '#ff8a2a'); }
    } else if (d.kind === 'zarek') {
      const vrh = l ? steze[l - 1].gy + 8 * k : 0, r = wide(d.r, l), g = c.createLinearGradient(x - r, 0, x + r, 0); g.addColorStop(0, '#8ff3ff00'); g.addColorStop(0.3, '#8ff3ff90'); g.addColorStop(0.5, '#ffffff'); g.addColorStop(0.7, '#8ff3ff90'); g.addColorStop(1, '#8ff3ff00');
      c.fillStyle = g; c.fillRect(x - r, vrh, 2 * r, gy + 4 - vrh); oval(x, gy + 2, r * 1.2, 11 * k, '#ffffffc0'); if (Math.random() < 0.6) fx.spark(now, x, gy, '#c8fbff', 2);
    }
  }

  /** Čas zamaha klasičnih likov v ms (0 = udarec) ali null. */
  const casKlasik = (id, T, cez) => { const od = (T - (lunge.get(id) ?? -1e9)) * MS; return od >= 0 && od < KLASIK.do ? od : -cez * MS >= KLASIK.od ? -cez * MS : null; };

  /** Znak razreda nad enoto: moj je poln in svetel, nasprotnikov temen z obrobo (loči se tudi brez barv). */
  function badge(cls, x, y, r, side) {
    c.beginPath(); if (cls === 'pehota') c.arc(x, y, r, 0, 7); else if (cls === 'oklep') c.rect(x - r, y - r, 2 * r, 2 * r); else { c.moveTo(x, y - r * 1.3); c.lineTo(x + r * 1.3, y + r); c.lineTo(x - r * 1.3, y + r); c.closePath(); }
    c.lineJoin = 'round'; c.lineWidth = 3.5; c.strokeStyle = side ? '#ff7a66' : INK; c.stroke(); c.fillStyle = side ? '#3b0d0a' : '#dff1ff'; c.fill();
  }

  /** Izstrelek, ki mora prileteti ob udarcu v simulaciji, zapusti orožje prej. */
  function izmet(u, id, i, foe, x, y, tau, T, cez, rate, now) {
    const let_ = NAPAD[u.u].let; if (!let_ || tau === null || tau < -let_ || tau >= 0) return;
    const korak = Math.round(T + cez) + 1; if (izstrel.get(id) === korak) return;
    izstrel.set(id, korak);
    const { len, gy } = steze[u.lane], dir = i ? -1 : 1, [ox, oy] = LIKI[u.u].izmet, b = foe && seen.get(key(1 - i, foe.id)), blizu = foe && len - u.x - foe.x <= unitOf(cur.sides[i], u.u).range;
    const to = blizu && b ? [b.x, b.y - (UNITS[b.u].elite ? 34 : 22) * k] : [i ? 84 * k : WW - 84 * k, gy - 40 * k];
    fx.shot(now, [x + dir * ox * k, y + oy * k], to, STYLE[u.u], -tau / rate);
  }
  function unit(u, i, s, f, now, foe, foeX, rate, odmik) {
    const { len, gy } = steze[u.lane], d = defOf(s, u), id = key(i, u.id), z = u.as === 'sef' ? 1.4 : 1, voz = u.as === 'karavana', x0 = prev.get(id) ?? u.x, nov = !voz && risan(u.u), x = posOf(i, x0 + (u.x - x0) * f, u.lane) - (nov ? (i ? -1 : 1) * odmik * k : 0), y = gy + 5 * k + row(u.id), moving = u.x !== x0 && !cur.over;
    const T = cur.t - 1 + f, n = cur.over ? Infinity : doUdarca(d, u, len, foe, x0, foeX), cez = n - f;                                 // risani liki so širši, zato stojijo malo za svojo točko, da se borca ne prekrivata
    seen.set(id, { x, y, u: u.u, side: i, lane: u.lane });
    let e; const tau = voz ? null : nov ? gib.casNapada(id, u.u, T, cez) : casKlasik(id, T, cez);
    if (nov) {
      izmet(u, id, i, foe, x, y, tau, T, cez, rate, now);
      e = gib.lik(id, u.u, i, { T, x: (x0 + (u.x - x0) * f) / len * (WW - 2 * pad) / k, v: d.speed / len * (WW - 2 * pad) / k * TPS, tau, hodi: moving, zalet: !!d.traits?.zalet && u.run >= d.traits.zalet, now, faza: u.id * 0.37 });
    } else e = tau !== null && zamah(tau) > 0.05 ? sp.unit(u.u, i, 'napad', Math.round((1 - zamah(tau)) * (FRAMES.napad - 2)) + 1) : moving ? sp.unit(u.u, i, 'hoja', Math.floor(now / (d.elite ? 95 : 70) + u.id * 3) % FRAMES.hoja) : sp.unit(u.u, i, 'mir', 0);
    const charge = d.traits?.zalet && u.run >= d.traits.zalet, bob = nov ? 0 : moving ? Math.abs(Math.sin(now / 140 + u.id)) * 2 : Math.sin(now / 500 + u.id) * 0.6;
    oval(x, y, (d.elite ? 34 : 17) * k * z, 4.5 * k, '#0000004d');
    if (charge) { for (const o of [-46, -30, -14]) line(x - (i ? -44 : 44) * k, y + o * k, x - (i ? -72 : 72) * k, y + o * k, 3, '#ffb03a'); if (Math.random() < 0.12) fx.dust(now, x, y, 1); }
    const q0 = (now - (flash.get(id) ?? -1e9)) / 180, sunek = q0 < 1 && !calm ? Math.sin(q0 * Math.PI) * (d.elite ? 0.4 : 1) : 0;
    c.save(); c.translate(x + (!nov && tau !== null && tau > -50 && tau < 90 ? (i ? -4 : 4) * k : 0), y - bob); c.scale(i ? -k : k, k); if (sunek) { c.translate(-4 * sunek, 0); c.rotate(-0.12 * sunek); } if (z > 1) c.scale(z, z); if (voz) vozicek(now, x, moving, s.era); else put(e);
    if (!voz && now - (flash.get(id) ?? -1e9) < 80) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.7; put(e); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; }
    if (u.sh > 0) { c.globalAlpha = 0.15 + 0.45 * u.sh / d.traits.polje; c.strokeStyle = '#8ff3ff'; c.lineWidth = 3; c.beginPath(); c.ellipse(0, d.elite ? -38 : -22, d.elite ? 46 : 27, d.elite ? 48 : 32, 0, 0, 7); c.stroke(); c.globalAlpha = 1; }
    if (furious(d, u)) for (let n = 0; n < 5; n++) { const z = calm ? 0.4 : (now / 520 + n * 0.23 + u.id * 0.3) % 1; c.globalAlpha = 0.8 * (1 - z); ball((n - 2) * (d.elite ? 13 : 7), -4 - z * (d.elite ? 60 : 40), (d.elite ? 6 : 4) * (1 - z * 0.6), n % 2 ? '#ffb03a' : '#ff5a2a'); c.globalAlpha = 1; }
    if (netted(u, cur.t)) { const w = d.elite ? 40 : 20, h = d.elite ? 74 : 48; for (const [lw, col] of [[3, '#15171d90'], [1.4, '#f1e3bf']]) for (let n = -2; n <= 2; n++) { line(-w + (n + 2) * w * 0.3, -2, n * w * 0.24 + w * 0.5, -h, lw, col); line(w - (n + 2) * w * 0.3, -2, n * w * 0.24 - w * 0.5, -h, lw, col); } }
    if (d.traits?.kritje && u.still) for (const [a, b] of [[14, 0], [24, 0], [19, -8]]) { round(a - 6, b - 8, 13, 9, 4, INK); round(a - 5, b - 7, 11, 7, 3, '#b7a676'); }
    c.restore();
    const top = y - (d.elite ? (u.u === 'mech' ? 100 : voz ? 66 : 92) : 58) * k * z, w = (d.elite ? 44 : 26) * z, q = Math.min(1, Math.max(0, u.hp / d.hp));
    if (q < 1 || d.elite) { box(x - w / 2 - 1.5, top - 1.5, w + 3, 7, INK); box(x - w / 2, top, w * q, 4, q > 0.5 ? '#7bea86' : q > 0.25 ? '#ffd45e' : '#ff6b5e'); }
    if (u.as) { // šef in voz imata ime, šef še krono
      if (z > 1) { const h = top - 9; poly([x - 13, h, x - 16, h - 15, x - 7, h - 9, x, h - 19, x + 7, h - 9, x + 16, h - 15, x + 13, h], INK); poly([x - 11, h - 2, x - 13, h - 11, x - 6, h - 6, x, h - 15, x + 6, h - 6, x + 13, h - 11, x + 11, h - 2], '#ffd45e'); }
      const h = top - (z > 1 ? 33 : 8); c.font = `700 ${Math.round(13 * Math.max(1, k * 0.9))}px 'Barlow Condensed','Arial Narrow',sans-serif`; c.textAlign = 'center'; c.lineWidth = 4; c.lineJoin = 'round'; c.strokeStyle = INK; c.strokeText(d.name, x, h); c.fillStyle = i ? '#ffb3a3' : '#cfe9ff'; c.fillText(d.name, x, h);
      return;
    }
    badge(d.cls, x, top - 9, d.elite ? 5.5 : 4, i);
  }

  /** Voz karavane: škatla s ponjavo na dveh kolesih, zastavica v barvi strani; kolesa se vrtijo po prevoženi poti. */
  function vozicek(now, x, moving, era) {
    const bob = moving && !calm ? Math.sin(now / 110) * 1.2 : 0, kov = era >= 3, a = x / (11 * k);
    c.save(); c.translate(0, bob); round(-33, -34, 66, 22, 4, INK); round(-31, -32, 62, 18, 3, kov ? '#6f7a72' : '#8a5f38'); for (const q of [-16, 0, 16]) line(q, -31, q, -15, 2, kov ? '#4d564f' : '#5f3f22');
    c.beginPath(); c.moveTo(-31, -32); c.quadraticCurveTo(-28, -60, 0, -60); c.quadraticCurveTo(28, -60, 31, -32); c.closePath(); c.fillStyle = kov ? '#aeb8c4' : '#e9dcc0'; c.fill(); c.strokeStyle = INK; c.lineWidth = 2.5; c.stroke(); for (const q of [-12, 12]) line(q, -56, q * 1.2, -34, 1.6, '#00000040');
    line(27, -34, 27, -74, 3, INK); poly([27, -74, 45, -68, 27, -61], INK); poly([28, -72, 41, -68, 28, -63], COLORS[0]); line(31, -20, 46, -16, 3.5, INK); c.restore();
    for (const q of [-19, 19]) { ball(q, -10, 11, INK); ball(q, -10, 8.5, kov ? '#8d949c' : '#b98a55'); for (let n = 0; n < 4; n++) { const w = a + n * Math.PI / 4; line(q - Math.cos(w) * 8, -10 - Math.sin(w) * 8, q + Math.cos(w) * 8, -10 + Math.sin(w) * 8, 1.8, INK); } ball(q, -10, 3, INK); }
  }

  /** Odmiki nazaj po vrsti od čela: elita (naslikana) potrebuje prostor pred nasprotnikom in za seboj. Samo za prikaz. */
  function razmakni(s, i, l, foe, dt) {
    const { len } = steze[l], pot = s.units.filter((u) => u.lane === l).sort((a, b) => b.x - a.x), sirok = (u) => (!risan(u.u) ? 0 : UNITS[u.u].elite ? (isVehicle(u.u) ? 32 : 22) : isVehicle(u.u) ? 9 : u.u === 'konjenik' ? 12 : 0), blizu = foe && pot.length && len - foe.x - pot[0].x < 1400; let dod = blizu ? sirok(foe) : 0;
    pot.forEach((u, n) => {
      if (n && pot[n - 1].x - u.x < 900) dod = Math.min(120, dod + Math.max(sirok(u), sirok(pot[n - 1]) * 1.4));
      const id = key(i, u.id), cilj = (UNITS[u.u].elite ? 18 : 7) + dod * Math.min(1, u.x / 1500), z = odmiki.get(id) ?? cilj;
      odmiki.set(id, z + Math.max(-dt * 0.03, Math.min(dt * 0.03, cilj - z)));
    });
  }

  /** Izbrana steza: medeninast rob tal in znak ob levem robu zaslona, zato se pozna tudi brez barv. */
  function oznaci(now) {
    const y = steze[izbrana].gy, h = 20 * k, z = 11 * k, g = c.createLinearGradient(cam, 0, cam + W, 0); g.addColorStop(0, '#ffe9a8b0'); g.addColorStop(1, '#ffe9a840');
    c.fillStyle = g; c.fillRect(cam, y - 3 * k, W, h); for (const q of [y - 4 * k, y + h - 3 * k]) { box(cam, q - 1, W, 4, INK); box(cam, q, W, 2, '#ffd45e'); }
    for (let q = 0; q < 3; q++) { const x = cam + 14 * k + q * 13 * k + (calm ? 0 : (now / 90) % 13), t = y + h / 2 - 3 * k; line(x, t - z * 0.5, x + 6 * k, t, 4.5, INK); line(x + 6 * k, t, x, t + z * 0.5, 4.5, INK); line(x, t - z * 0.5, x + 6 * k, t, 2.2, '#fff'); line(x + 6 * k, t, x, t + z * 0.5, 2.2, '#fff'); }
  }
  /** Zastava na sredini steze: moja je svetla in kaže desno, nasprotnikova temna in kaže levo, nikogaršnja visi ob drogu. */
  function zastava(f, now) {
    const y = steze[f.lane].gy + 3 * k, o = f.owner, w = calm ? 0 : Math.sin(now / 240) * 3; c.save(); c.translate(WW / 2, y); c.scale((o === 1 ? -0.82 : 0.82) * k, 0.82 * k);
    oval(0, 0, 17, 5, '#0005'); poly([-13, 0, -8, -8, 8, -8, 13, 0], INK); poly([-10, -1, -7, -6, 7, -6, 10, -1], '#8f8778'); line(0, -6, 0, -84, 6, INK); line(0, -6, 0, -83, 3, '#c9a35a'); ball(0, -86, 5, INK); ball(0, -86, 3.4, '#ffd45e');
    c.beginPath(); if (o < 0) { c.moveTo(1, -81); c.quadraticCurveTo(16, -74, 9, -46); c.lineTo(1, -50); } else { c.moveTo(1, -81); c.quadraticCurveTo(22, -84 + w, 44, -76 - w); c.lineTo(35, -65 - w * 0.5); c.lineTo(44, -53 - w); c.quadraticCurveTo(22, -56 + w, 1, -50); } c.closePath();
    c.fillStyle = o < 0 ? '#d9d4c6' : COLORS[o]; c.fill(); c.strokeStyle = INK; c.lineWidth = 2.5; c.stroke(); if (o >= 0) { ball(16, -66, 6, INK); ball(16, -66, 4.4, '#ffd45e'); } c.restore();
  }
  /** Obzidje povezuje bazo z vsemi stezami. */
  function obzidje(s, i) {
    if (steze.length < 2) return;
    const a = steze[0].gy - 30 * k, b = steze[steze.length - 1].gy + 9 * k, w = 26 * k, x = i ? WW - w : 0, [m, t] = [['#8a6238', '#6b4a29'], ['#a9a294', '#857e71'], ['#a5644f', '#82493a'], ['#85897c', '#656a5f'], ['#6b63a6', '#4f4884']][s.era];
    box(x - 2, a - 2, w + 4, b - a + 4, INK); box(x, a, w, b - a, m); for (let y = a + 9 * k, q = 0; y < b; y += 11 * k, q++) { box(x, y, w, 2, t); box(x + (q % 2 ? 0.3 : 0.65) * w, y - 9 * k, 2, 9 * k, t); }
    steze.forEach((z) => { box(x - 3 * k, z.gy - 42 * k, w + 6 * k, 7 * k, INK); box(x - 2 * k, z.gy - 41 * k, w + 4 * k, 5 * k, COLORS[i]); });
  }

  /** rate = hitrost simulacije (×1, ×2), da izstrelki letijo usklajeno z njo. */
  function draw(st, f, now, rate = 1) {
    if (!W) return;
    if (!cur) before(st); cur = st;
    const ena = steze.length === 1, na = (s) => (ena ? s.units : s.units.filter((u) => u.lane === izbrana)), len = steze[izbrana].len;      // kamera sledi boju na izbrani stezi
    const [A, B] = st.sides, uA = na(A), uB = na(B), far = (l) => l.reduce((n, u) => Math.max(n, u.x), 0), xa = px(far(uA), izbrana), xb = px(len - far(uB), izbrana);
    if (follow && WW > W) { // Boj na sredino; ko sta čeli daleč narazen, gleda na moje čelo (ali na napadalca pred mojo bazo).
      const mine = uA.length ? xa + W * 0.2 : uB.length ? xb : 0;
      const goal = fallen ? (fallen.side === 0 ? 0 : WW) : (uA.length && uB.length && xb - xa < W * 0.7 ? (xa + xb) / 2 : mine) - W / 2;
      cam += (goal - cam) * (fallen ? 0.12 : 0.06); clamp();
    }
    if (maxY) camY += (maxY * izbrana / (steze.length - 1) - camY) * 0.15; else camY = 0;
    scene.draw(c, Math.max(A.era, B.era), cam, now, camY);
    const q = Math.max(0, 1 - (now - shakeT) / 320), a = shake * q; if (!q) shake = 0;
    c.save(); c.translate(-cam + Math.sin(now / 17) * a, Math.cos(now / 13) * a * 0.7 - camY);
    if (!ena) oznaci(now); if (st.flag) zastava(st.flag, now);
    st.sides.forEach((s, i) => { obzidje(s, i); base(s, i, now, f); works(s, i, now); }); puffs(st, now);
    for (const x of st.fx) if (SPECIALS[x.k].kind === 'cona') special(x, now);
    const dno = steze[steze.length - 1].gy; fx.draw(c, now, dno, true);
    const cela = st.sides.map((s) => steze.map((_, l) => front(s.units, l)));
    const dt = Math.min(100, now - zadnjiCas); zadnjiCas = now; steze.forEach((_, l) => {
      st.sides.forEach((s, i) => razmakni(s, i, l, cela[1 - i][l], dt));
      st.sides.forEach((s, i) => { const foe = cela[1 - i][l]; for (let n = s.units.length - 1; n >= 0; n--) if (s.units[n].lane === l) unit(s.units[n], i, s, f, now, foe, foe && prev.get(key(1 - i, foe.id)), rate, odmiki.get(key(i, s.units[n].id))); });
    });
    for (const x of st.fx) if (SPECIALS[x.k].kind !== 'cona') special(x, now);
    fx.draw(c, now, dno, false); c.restore();
    map(st, now);
    for (const t0 = performance.now(); vrsta.length && performance.now() - t0 < 2;) vrsta.shift()();
    if (seen.size > 300) { const live = new Set(st.sides.flatMap((s, i) => s.units.map((u) => key(i, u.id)))); for (const id of seen.keys()) if (!live.has(id)) { seen.delete(id); lunge.delete(id); flash.delete(id); izstrel.delete(id); odmiki.delete(id); } gib.pocisti(live); }
  }

  /** Ali nasprotnik pred mojo bazo na tej stezi prekaša mojo vojsko? */
  const ogrozena = (st, l) => { const v = (s, f) => s.units.reduce((n, u) => n + (u.lane === l && f(u) ? UNITS[u.u].cost : 0), 0), near = v(st.sides[1], (u) => u.x > steze[l].len - 3500); return near > 0 && near > v(st.sides[0], () => true); };
  /** Zemljevidek vseh stez (vsaka v svoji vrstici, vse enako široke), nad njim tehtnica moči obeh vojsk (cena živih enot glede na preostali HP). */
  function map(st, now) {
    const y = H - MH - 3, w = W - 12, m = (x) => 14 + x / WW * (W - 28), [a, b] = st.sides.map(power), q = a + b ? a / (a + b) : 0.5;
    round(4, y, W - 8, MH, 7, '#10131be0'); if (WW > W) round(m(cam), y + 9, W / WW * (W - 28), MH - 11, 4, '#ffffff2e');
    box(8, y + 3, w - 4, 5, '#3a4050'); if (a + b) { box(8, y + 3, (w - 4) * q, 5, '#8fd0ff'); box(8 + (w - 4) * q, y + 3, (w - 4) * (1 - q), 5, '#c4382a'); box(7 + (w - 4) * q, y + 1, 2.5, 9, '#fff'); }
    if (steze.length > 1) {
      const h = (MH - 12) / steze.length, r = Math.min(2.8, h / 5);
      steze.forEach((_, l) => {
        const t = y + 10 + h * l, s = t + h / 2, nevarno = ogrozena(st, l);
        if (nevarno && (calm || now % 700 < 400)) box(7, t, W - 14, h - 1, '#d8402cb0');
        if (l === izbrana) { c.strokeStyle = '#ffd45e'; c.lineWidth = 2; c.strokeRect(8, t + 0.5, W - 16, h - 2); poly([10, s - 4, 16, s, 10, s + 4], '#fff'); }
        line(m(0) + 6, s, m(WW) - 6, s, 1.5, '#5a6275'); if (st.flag?.lane === l) { const x = m(WW / 2), o = st.flag.owner; line(x, t + 1, x, t + h - 2, 1.5, '#fff'); poly([x, t + 1, x + (o === 1 ? -9 : 9), t + h * 0.3, x, t + h * 0.55], o < 0 ? '#d9d4c6' : o ? '#ff7a66' : '#8fd0ff'); }
      });
      round(m(0) - 1, y + 11, 6, MH - 14, 2, '#8fd0ff'); round(m(WW) - 4, y + 11, 6, MH - 14, 2, COLORS[1]);
      st.sides.forEach((s, i) => { for (const u of s.units) { if (u.as) ball(m(posOf(i, u.x, u.lane)), y + 10 + h * (u.lane + 0.5), r * 2.4, '#ffd45e'); badge(UNITS[u.u].cls, m(posOf(i, u.x, u.lane)), y + 10 + h * (u.lane + 0.5), UNITS[u.u].elite ? r * 1.5 : r, i); } });
      return;
    }
    line(m(0) + 6, y + 28, m(WW) - 6, y + 28, 2, '#5a6275'); round(m(0) - 5, y + 14, 9, 15, 2, '#8fd0ff'); round(m(WW) - 4, y + 14, 9, 15, 2, COLORS[1]);
    st.sides.forEach((s, i) => { for (const u of s.units) { if (u.as) ball(m(posOf(i, u.x, 0)), y + 20, 8, '#ffd45e'); badge(UNITS[u.u].cls, m(posOf(i, u.x, 0)), y + 20, UNITS[u.u].elite ? 4.5 : 2.8, i); } });
  }

  return {
    before, events, draw,
    /** Pripravi ikone enot, ki jih v partiji (še) ni, na primer za kartico ljudstva v meniju. */
    pripraviIkone(units, stolpi = []) { if (slike()) { ikone(units); for (const t of stolpi) stolp(t); } },
    /** Kozmetika obeh strani, kot ju vidim: [moja, nasprotnikova] (opremaIz v oprema.js); null = privzeta. */
    oprema(l) { oprema = [0, 1].map((i) => l?.[i] || PRIVZETO); },
    /** Steza, ki jo je izbral igralec; kamera spet sledi boju na njej. */
    izbrana(l) { izbrana = l; follow = true; },
    /** Igralec je preklopil med slikami in klasično grafiko. */
    osvezi() { nalozeno.clear(); ikoneIzSlik(slike()); scene.osvezi(); },
    /** Kratka zaustavitev ob velikem udarcu: do kdaj naj igra počaka (ms). */
    holdUntil: () => stop,
    reset() { fx.clear(); for (const m of [prev, seen, lunge, flash, izstrel, odmiki]) m.clear(); gib.pocisti(); cur = null; cam = 0; camY = 0; izbrana = 0; follow = true; shake = 0; stop = 0; fallen = null; hurt = [-1e9, -1e9]; scene.reset(); },
  };
}
