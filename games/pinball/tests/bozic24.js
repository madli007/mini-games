/* =====================================================================
   TESTI BOŽIČNE MIZE — prompt 24: izbira načina v nabiralniku, vseh 6 načinov (začni, dokončaj, izgubi),
   mini-wizardi, Polnoč in Novo leto, nov krog, adventni koledar, Kepanje in Božična zmešnjava,
   Zvonček, hurry-up, Snežna veriga, tilt med načinom, bonus po postavkah, dosežki in dogodki.
   ===================================================================== */
import { makeGame, seeded, FRAME } from '../src/engine/bot.js';
import BOZIC from '../../bozicni-pinball/table/index.js';
import { MODES, MINIS, CFG } from '../../bozicni-pinball/table/config.js';

function fresh() {
  const { g, bus, T } = makeGame(BOZIC);
  const ev = {}, msgs = [];
  bus.on('*', (d, n) => { ev[n] = (ev[n] || 0) + 1; if (n === 'msg') msgs.push(d.text); });
  g.startGame();
  const run = sec => { for (let t = 0; t < sec; t += FRAME) g.update(FRAME); };
  // žogica iz plungerja na sredino mize (da ne čaka v plungerju)
  const free = () => { const b = g.balls[0]; if (b) { b.x = 282; b.y = 650; b.vx = 0; b.vy = 0; } return b; };
  return { g, T, ev, msgs, run, R: g.rules, free };
}
const withSeed = (seed, fn) => { const s = Math.random; Math.random = seeded(seed); try { return fn(); } finally { Math.random = s; } };
function sink(g, id) {
  const sa = g.T.saucers.find(s => s.id === id);
  const b = g.balls.find(x => !x.captured) || g.newBall(sa.x, sa.y);
  b.x = sa.x; b.y = sa.y; b.vx = 0; b.vy = -300; b.saucerCool = 0; b.layer = 0;
  return g.captureSaucer(id, b);
}
/** začne način prek nabiralnika (pismo → izbira → potrditev z obema flipperjema) */
function startVia(f, id) {
  const { g, R, run } = f;
  R.letterLit = true; R.holes();
  sink(g, 'pisma'); run(1.3);
  const i = R.select.opts.findIndex(o => o.def.id === id);
  while (R.select.idx !== i) { g.setFlipper('R', true); g.setFlipper('R', false); }
  g.setFlipper('L', true); g.setFlipper('R', true); g.setFlipper('R', false); g.setFlipper('L', false);
  run(2.4);
  return R.mode;
}
const shot = (R, id) => {
  if (id === 'rampL' || id === 'rampR') R.onSwitch(id + 'Made', { b: {} });
  else if (id === 'center') R.onSwitch('okrasek', {});
  else if (id === 'kepa') R.onSwitch('zanka', { b: { vy: -500 } });
  else R.onSwitch(id, { b: { vy: -500 } });
};
const tick = (g, s) => { g.time += s; };

export function bozic24Test() {
  const res = [];
  const ok = (name, cond, info = '') => res.push({ name, ok: !!cond, info });
  withSeed(24, () => {
    // ---- izbira načina v nabiralniku ----
    {
      const f = fresh(), { g, R, ev, run, free } = f;
      run(0.2); free();
      ok('pismo prižgano na začetku → nabiralnik odprt', R.letterLit && g.T.saucers.find(s => s.id === 'pisma').capture.maxUp > 0);
      sink(g, 'pisma'); run(0.2);
      ok('pismo v nabiralniku → izbira načina (6 možnosti), žogica počaka', R.select && R.select.opts.length === 6 && g.balls[0].captured, R.select && R.select.opts.length);
      const i0 = R.select.idx;
      g.setFlipper('R', true); g.setFlipper('R', false);
      ok('desni flipper → naslednja možnost', R.select.idx === (i0 + 1) % 6);
      g.setFlipper('L', true); g.setFlipper('L', false);
      ok('levi flipper → prejšnja možnost', R.select.idx === i0);
      run(CFG.izbiraSek + 1.5);
      ok('izbira se po času potrdi sama (privzeta možnost)', R.mode && R.mode.def.id === MODES[0].id && ev.modeStart === 1, R.mode && R.mode.def.id);
      run(2.4);
      ok('po uvodu način teče, žogica izvržena, ball save 10 s', R.mode.running && !g.balls[0].captured && g.ballSaveUntil > g.time + 7);
      ok('med načinom je nabiralnik za pisma zaprt', (() => { R.letterLit = true; R.holes(); return g.T.saucers.find(s => s.id === 'pisma').capture.maxUp === 0; })());
      ok('DMD: povzetek načina (ime, čas, napredek, vrednost)', (() => { const s = g.summary(); return s.mode && s.mode.name && s.mode.t > 0 && /\d/.test(s.mode.info); })(), g.summary().mode && g.summary().mode.info);
      ok('puščica Parkljev utripa v barvi Miklavža', g.lamps.arrDrops.v === 3);
    }
    {
      const f = fresh(), { R, free, run } = f;
      run(0.2); free();
      const m = startVia(f, 'sani');
      ok('oba flipperja hkrati potrdita izbrano (Vožnja s sanmi)', m && m.def.id === 'sani' && m.running);
    }

    // ---- vsak način: začni in dokončaj ----
    const modeRun = (id, play) => {
      const f = fresh();
      f.run(0.2); f.free();
      const m = startVia(f, id);
      play(f, m);
      return f;
    };
    {
      const f = modeRun('parklji', ({ g, T, R }) => {
        const bank = T.banks.find(k => k.id === 'parklji');
        for (let k = 0; k < 2; k++) { for (const d of bank.targets) d.active = true; for (const d of bank.targets) g.hitDrop(d, g.balls[0]); }
      });
      ok('Parklji na pohodu: 6 parkljev → dokončan, končna nagrada', f.R.modesPlayed.parklji === 2 && f.ev.modeComplete === 1 && !f.R.mode);
      ok('Parklji: »Ujeti!« ob vseh 3 v 3 s', f.msgs.some(t => /UJETI|VERIGI|ZADOVOLJEN/.test(t)));
    }
    {
      const f = fresh(); f.run(0.2); f.free();
      startVia(f, 'parklji');
      const bank = f.T.banks.find(k => k.id === 'parklji');
      f.g.hitDrop(bank.targets[0], f.g.balls[0]);
      f.run(6.2);
      ok('Parklji: banka se vsakih 6 s ponastavi (»Parkelj pobegnil«)', bank.targets.every(d => d.active) && f.msgs.some(t => /POBEGNIL|UŠEL|SPET GOR/.test(t)));
    }
    {
      let lit0 = null;
      const f = modeRun('skornji', ({ R }) => {
        lit0 = R.mode.lit.slice();
        ok('Polni škornji: 3 prižgani streli', lit0.length === 3 && new Set(lit0).size === 3);
        const v0 = R.mode.value;
        const s = lit0[0] === 'drops' ? lit0[1] : lit0[0];
        shot(R, s);
        ok('Polni škornji: zadeti strel se premakne, vrednost raste', R.mode.prog === 1 && !R.mode.lit.includes(s) && R.mode.value > v0);
        for (let k = 0; k < 10 && R.mode; k++) { const t = R.mode.lit.find(x => x !== 'drops'); shot(R, t); }
      });
      ok('Polni škornji: 6 škornjev → dokončan', f.R.modesPlayed.skornji === 2 && f.ev.modeComplete === 1);
    }
    {
      const f = modeRun('sani', ({ R, g }) => {
        shot(R, 'rampL');
        ok('Vožnja s sanmi: napačen strel (rampa namesto orbita) = sani počakajo', R.mode.leg === 0);
        ok('Vožnja s sanmi: puščici orbitov kažeta pot', g.lamps.arrOrbitL.v === 3 && g.lamps.arrOrbitR.v === 3 && g.lamps.arrRampL.v !== 3);
        shot(R, 'orbitL'); shot(R, 'rampR'); shot(R, 'orbitR');
        ok('Vožnja s sanmi: zaporedje orbit → rampa → orbit', R.mode.leg === 3);
        shot(R, 'rampL');
      });
      ok('Vožnja s sanmi: orbit → rampa → orbit → rampa → dokončan', f.R.modesPlayed.sani === 2 && f.ev.sleighBells >= 3);
    }
    {
      const f = modeRun('dimniki', ({ g, R, T, run }) => {
        ok('Dimnik za dimnikom: dimnik (luknja v Sankališču) odprt, vrednost 3 mio pada', T.saucers.find(s => s.id === 'dimnik').capture.maxUp > 0 && R.mode.value < 3000000);
        sink(g, 'dimnik'); run(1.2);
        ok('Dimnik za dimnikom: nato se prižge naslednji (Pisma v desnem orbitu)', R.mode.prog === 1 && R.mode.target === 'pisma' && T.saucers.find(s => s.id === 'pisma').capture.maxUp > 0 && R.mode.value > 2000000, R.mode.prog + ' ' + R.mode.target + ' ' + Math.round(R.mode.value));
        sink(g, 'pisma'); run(1.2);
        sink(g, 'dimnik'); run(0.1);
      });
      ok('Dimnik za dimnikom: 3 dimniki zapored → super, dokončan', f.R.modesPlayed.dimniki === 2 && f.msgs.some(t => /3 DIMNIKI/.test(t)));
    }
    {
      const f = modeRun('jelka', ({ R, g }) => {
        shot(R, 'center');
        ok('Novoletna jelka: Jelka prižge 2 lučki, ostali streli 1', R.mode.prog === 2);
        ok('Novoletna jelka: lučke jelke na mizi sledijo napredku', g.lamps.tree0.v >= 1 && g.lamps.tree1.v >= 1 && g.lamps.tree5.v === 2);
        for (const s of ['rampL', 'rampR', 'orbitL', 'orbitR', 'kepa', 'rampL', 'center']) if (R.mode) shot(R, s);
      });
      ok('Novoletna jelka: zvezda na vrhu → dokončan z dvojno nagrado', f.R.modesPlayed.jelka === 2 && f.msgs.some(t => /ZVEZDA NA VRHU/.test(t)));
    }
    {
      const f = fresh(); f.run(0.2); f.free();
      startVia(f, 'ognjemet');
      const { R, g, T, run } = f;
      const v0 = R.mode.value;
      for (let i = 0; i < 5; i++) R.onBumper(T.bumpers[0]);
      ok('Ognjemet: snežaki dajejo naraščajoče točke, vsak zadetek izstreli ognjemet', R.mode.value > v0 && f.ev.firework >= 5);
      R.mode.t = 10.05; run(0.2);
      ok('Ognjemet: zadnjih 10 s ×2', R.mode.double);
      const s0 = g.score; R.onBumper(T.bumpers[0]);
      ok('Ognjemet: ×2 velja za točke', g.score - s0 >= 2 * v0);
      for (let i = 0; i < 12; i++) shot(R, i % 2 ? 'rampL' : 'rampR');
      ok('Ognjemet: dosežen cilj → dokončan, a teče do konca časa', R.modesPlayed.ognjemet === 2 && R.mode);
      run(11);
      ok('Ognjemet: po času konec s seštevkom', !R.mode && f.msgs.some(t => t === 'OGNJEMET'));
    }

    // ---- izgubi: čas poteče, drain, tilt ----
    {
      const f = fresh(); f.run(0.2); f.free();
      startVia(f, 'skornji');
      f.run(46);
      ok('način: čas poteče → konec (odigran, ne dokončan = ½)', !f.R.mode && f.ev.modeFail === 1 && f.R.modesPlayed.skornji === 1 && f.g.summary().modeMarks[1] === '½');
      ok('po načinu se pismo prižge po rampah/svečah', (() => { const n = f.R.rampsToLetter; for (let i = 0; i < n; i++) { tick(f.g, 5); shot(f.R, 'rampL'); } return f.R.letterLit; })(), 'ramp ' + f.R.rampsToLetter);
    }
    {
      const f = fresh(); f.run(0.2); f.free();
      startVia(f, 'sani');
      f.g.ballSaveUntil = 0;
      for (const b of f.g.balls.slice()) f.g.drain(b);
      ok('način: izguba žogice konča način', !f.R.mode && f.g.state === 'bonus');
    }
    {
      const f = fresh(); f.run(0.2); f.free();
      startVia(f, 'jelka');
      for (let i = 0; i < 12 && !f.g.tilted; i++) { f.g.nudge(1); }
      ok('tilt med načinom: način se konča, luknje zaprte', f.g.tilted && !f.R.mode && f.g.T.saucers.every(s => s.capture.maxUp === 0));
    }
    {
      const f = fresh(); f.run(0.2); f.free();
      sink(f.g, 'pisma'); f.run(0.3);
      for (let i = 0; i < 12 && !f.g.tilted; i++) f.g.nudge(1);
      f.run(1);
      ok('tilt med izbiro: izbira prekinjena, žogica izvržena', f.g.tilted && !f.R.select && !f.g.balls.some(b => b.captured));
    }

    // ---- multiball med načinom, način med multiballom ----
    {
      const f = fresh(); f.run(0.2); f.free();
      startVia(f, 'sani');
      const { R, g, run } = f;
      R.lockLit = true; R.locksLit = 3; R.holes();
      for (let i = 0; i < 3; i++) { sink(g, 'dimnik'); run(2); if (g.balls.find(b => g.inPlunger(b))) f.free(); }
      ok('Darilni multiball med načinom je dovoljen (način teče naprej)', R.mb && R.mode && R.mode.def.id === 'sani');
      run(50);
      R.letterLit = true; R.holes();
      ok('način med multiballom ne: nabiralnik zaprt za pismo', !R.mb || g.T.saucers.find(s => s.id === 'pisma').capture.maxUp === 0);
    }

    // ---- mini-wizard, extra ball, Polnoč, Novo leto, nov krog ----
    {
      const f = fresh(); f.run(0.2); f.free();
      const { R, g, run, ev } = f;
      R.modesPlayed.parklji = 2; R.modesPlayed.skornji = 1;
      R.letterLit = true; R.holes();
      sink(g, 'pisma'); run(0.2);
      ok('oba Miklavževa načina odigrana → mini-wizard Miklavževo med možnostmi (privzet)', R.select.opts[R.select.idx].def.id === 'miklavzevo');
      run(CFG.izbiraSek + 1.5); run(2.6);
      ok('mini-wizard: multiball z 2 žogicama', R.wiz && R.wiz.def.id === 'miklavzevo' && g.live === 2, 'žogic ' + g.live);
      ok('mini-wizard: delno (½), ker škornji niso dokončani', R.wiz && !R.wiz.full);
      const jp0 = ev.jackpot || 0;
      const bank = g.T.banks.find(k => k.id === 'parklji');
      g.hitDrop(bank.targets[0], g.balls[0]);
      ok('Miklavževo: vsaka drop tarča je jackpot', (ev.jackpot || 0) === jp0 + 1);
      run(CFG.miniSek);
      ok('mini-wizard: po času konec', !R.wiz && R.minisPlayed.miklavzevo === 1);
      // drugi mini → extra ball
      for (const m of MODES) R.modesPlayed[m.id] = 2;
      R.debugStart('mini', 'svetivecer'); run(2.6);
      const rj = ev.jackpot || 0;
      shot(R, 'rampL');
      ok('Sveti večer: rampa = jackpot', (ev.jackpot || 0) === rj + 1);
      R.wiz.t = 0.01; run(0.1);
      ok('2. mini-wizard → extra ball prižgan', R.extraLit);
      R.debugStart('mini', 'sprejem'); run(2.6);
      const sj = ev.superJackpot || 0;
      shot(R, 'center');
      ok('Novoletni sprejem: Jelka = super jackpot', (ev.superJackpot || 0) === sj + 1);
      R.wiz.t = 0.01; run(0.1);
      ok('vsi trije mini-wizardi → Polnoč prižgana v Jelki (zlata puščica)', R.polnocLit && g.lamps.arrCenter.v === 3);
      g.ballSaveUntil = 0;
      while (g.balls.length > 1) g.drain(g.balls[g.balls.length - 1]);
      run(1.5); f.free();
      shot(R, 'center');
      ok('Jelka → POLNOČ: 4 žogice, odštevanje od 10', R.polnoc && R.polnoc.n === 10);
      run(4);
      ok('Polnoč: 4 žogice v igri', g.live === 4, 'žogic ' + g.live);
      const sc0 = g.score, n0 = R.polnoc ? R.polnoc.n : -1;
      shot(R, 'rampL');
      ok('Polnoč: velik strel odšteje 1 in je jackpot (1 mio)', R.polnoc && R.polnoc.n === n0 - 1 && g.score - sc0 >= 1000000);
      for (let i = 0; i < 12 && R.polnoc; i++) shot(R, i % 2 ? 'orbitL' : 'rampR');
      ok('Polnoč: pri 0 »SREČNO!« in Novo leto', !R.polnoc && R.novoLeto && f.msgs.includes('SREČNO!') && R.srecno === 1);
      const s1 = g.score;
      R.onSwitch('inlane', { x: 100, y: 800 });
      ok('Novo leto: vse točke ×2', g.score - s1 === 2000);
      g.ballSaveUntil = 0;
      while (g.balls.length) g.drain(g.balls[g.balls.length - 1]);
      run(0.2);
      ok('po izgubi žogic: nov krog (načini znova, višje vrednosti)', R.round === 2 && !R.novoLeto && Object.keys(R.modesPlayed).length === 0 && R.letterLit);
      const st = R.gameStats();
      const ach = BOZIC.achievements(st).map(a => a.key);
      ok('dosežki: mini-wizardi in Polnoč', ['mini-miklavzevo', 'mini-svetivecer', 'mini-sprejem', 'polnoc'].every(k => ach.includes(k)), ach.join(','));
      ok('dogodek za tedensko nalogo »Doseži Polnoč«', BOZIC.events(st).some(e => e.name === 'bozicni-pinball:polnoc' && e.times === 1));
    }

    // ---- adventni koledar ----
    {
      const f = fresh(); f.run(0.2); f.free();
      const { R, g, run, ev } = f;
      R.letterLit = false;
      for (let i = 0; i < 4; i++) R.onSwitch('venec', { idx: i, x: 0, y: 0 });
      run(0.05);
      ok('adventni venec (4 sveče) → koledar v nabiralniku (vijolična puščica)', R.mysteryLit && g.lamps.arrOrbitR.c === BOZIC.PAL.violet);
      sink(g, 'pisma'); run(2.8);
      ok('koledar: vratca 1 odprta, nagrada, žogica izvržena', R.doors === 1 && ev.mystery === 1 && !g.balls[0].captured);
      for (let i = 0; i < 30; i++) R.openDoor(g.T.saucers[1]);
      ok('koledar: največ 24 vratc na igro, 24. = Božič', R.doors === 24 && R.doorLog[23] === 'bozic');
      ok('koledar: nagrade so različne (ne le točke)', new Set(R.doorLog).size >= 5, [...new Set(R.doorLog)].join(','));
      ok('dosežek: vseh 24 vratc', BOZIC.achievements(R.gameStats()).some(a => a.key === 'koledar-24'));
    }

    // ---- Kepanje in Božična zmešnjava ----
    {
      const f = fresh(); f.run(0.2); f.free();
      const { R, g, run } = f;
      R.letterLit = false; R.holes();
      for (let i = 0; i < 5; i++) R.onSwitch('zanka', { b: { vy: -500 } });
      ok('Kepa 5× → Kepanje prižgano v nabiralniku', R.kepaLit && g.T.saucers.find(s => s.id === 'pisma').capture.maxUp > 0);
      sink(g, 'pisma'); run(2);
      ok('Kepanje: 2 žogici', R.snow && g.live === 2, 'žogic ' + g.live);
      const j0 = f.ev.jackpot || 0;
      R.onSwitch('zanka', { b: { vy: -500 } }); R.onSwitch('orbitL', { b: { vy: -500 } });
      ok('Kepanje: jackpot na Kepi in orbitih, kepe letijo', (f.ev.jackpot || 0) === j0 + 2 && f.ev.snowball >= 2);
      R.lockLit = true; R.locksLit = 3; R.holes();
      for (let i = 0; i < 3; i++) { sink(g, 'dimnik'); run(2.2); }
      run(4);
      ok('Kepanje + Darilni multiball → Božična zmešnjava, 5 žogic', R.zmesnjava === 1 && g.live === 5, 'žogic ' + g.live);
      ok('dosežek: Božična zmešnjava', BOZIC.achievements(R.gameStats()).some(a => a.key === 'zmesnjava'));
    }

    // ---- Zvonček, hurry-up, Snežna veriga, bonus po postavkah ----
    {
      const f = fresh(); f.run(0.2); f.free();
      const { R, g, run } = f;
      R.skillArmed = false;
      for (let k = 0; k < 2; k++) for (let i = 0; i < 4; i++) R.onSwitch('lane', { idx: i });
      ok('Z·V·O·N dvakrat zapored → Zvonček ×2', R.mulK() === 2);
      const s0 = g.score; R.onSwitch('inlane', { x: 1, y: 1 });
      ok('Zvonček: točke ×2', g.score - s0 === 2000);
      for (let i = 0; i < 4; i++) R.onSwitch('lane', { idx: i });
      ok('tretjič → ×3', R.mulK() === 3);
      run(CFG.zvoncekSek + 0.5);
      ok('Zvonček po 30 s ugasne', R.mulK() === 1);
      R.lockLit = true; R.locksLit = 1; R.holes();
      sink(g, 'dimnik'); run(0.2);
      ok('po locku: hurry-up v Sankališču (zelena puščica utripa)', R.hurry && R.hurryValue() > 600000 && g.lamps.arrOrbitL.v === 3);
      const h0 = g.score; tick(g, 5); R.onSwitch('orbitL', { b: { vy: -500 } });
      ok('hurry-up: vrednost pada, Sankališče jo pobere', !R.hurry && g.score - h0 >= 150000 && g.score - h0 < 750000);
      g.combo = 4; g.lastMajorT = g.time;
      const v0 = R.veriga5;
      shot(R, 'rampL');
      ok('combo ×5 → Snežna veriga', R.veriga5 === v0 + 1 && f.msgs.some(t => /SNEŽNA VERIGA/.test(t)));
      R.bc = { rampe: 3, orbiti: 2, parklji: 0, svece: 1, pisma: 1, combo: 5 };
      const L = R.bonusLines();
      ok('bonus ob koncu žogice po postavkah (rampe, orbiti, sveče, pisma, combo)', L.length === 5 && L[0][0] === 'RAMPE' && L[0][2] === 60000);
      g.ballSaveUntil = 0;
      while (g.balls.length) g.drain(g.balls[g.balls.length - 1]);
      ok('bonus: jedro sešteje postavke × bonus X', f.ev.endOfBall === 1);
    }

    // ---- razvojne bližnjice ----
    {
      const f = fresh(); f.run(0.2);
      const acts = f.R.debugActions();
      ok('?debug=1: bližnjice za vse načine, mini-wizarde in Polnoč', acts.length >= 12 && MODES.every(m => acts.some(a => a.label === m.kratko)));
      acts.find(a => a.label === 'Dimniki').run(); f.run(2.4);
      ok('bližnjica začne način', f.R.mode && f.R.mode.def.id === 'dimniki' && f.R.mode.running);
      void MINIS;
    }
  });
  return res;
}
