/* =====================================================================
   BOŽIČNA MIZA »Trije dobri možje« — PRAVILA (vtičnik jedra ../../pinball/src/engine/game.js)
   Prompt 23: skill shot (Z·V·O·N) in super skill shot (zgornji flipper »Kepa«), ball save, kickback,
   bonus X, Darilni multiball (Parklji → Dimnik → vreča, 3 locki) z jackpoti na rampah in orbitih in
   super jackpotom v Jelki, add-a-ball, combo, extra ball v nabiralniku »Pisma«, adventni venec, jelka.
   Prompt 24: 6 načinov (izbira v nabiralniku), 3 mini-wizardi, wizard »Polnoč« z »Novim letom«,
   Kepanje multiball in »Božična zmešnjava«, adventni koledar (24 vratc), Zvonček (množitelj mize),
   hurry-up po locku, Snežna veriga, bonus ob koncu žogice po postavkah.
   Brez DOM-a: teče enako v igri, testih, botu in merilcu strelov.
   ===================================================================== */
import { Rules, fmt } from '../../pinball/src/engine/game.js';
import { CFG, PAL, SHOTS, MODES, MINIS, MOZJE, VRATCA, NAPOVED } from './config.js';

const OPEN = { maxUp: 3400, maxAny: 3400 }, CLOSED = { maxUp: 0, maxAny: 0 };
const JP_SHOTS = ['orbitL', 'rampL', 'rampR', 'orbitR'];
const MAJOR = new Set(['orbitL', 'rampL', 'center', 'rampR', 'orbitR', 'kepa']);
const SNOW_JP = new Set(['kepa', 'orbitL', 'orbitR']);
const SKORNJI = ['orbitL', 'drops', 'rampL', 'center', 'rampR', 'orbitR'];
/** puščica (vstavek) za strel */
export const ARROW = { orbitL: 'arrOrbitL', drops: 'arrDrops', rampL: 'arrRampL', center: 'arrCenter', rampR: 'arrRampR', orbitR: 'arrOrbitR', kepa: 'kepaL' };
const pick = a => a[Math.floor(Math.random() * a.length) % a.length];
const round10k = v => Math.round(v / 10000) * 10000;
const modeColor = def => MOZJE[def.mož].barva;
const isOrbit = id => id === 'orbitL' || id === 'orbitR';
const isRamp = id => id === 'rampL' || id === 'rampR';

export class BozicRules extends Rules {
  init(g) {
    this.heat = 0.12; this.trainT = 0;
    this.spinner = g.T.spinners[0].state;
    this.kepa = g.T.flippers.find(f => f.id === 'kepa');
  }
  say(...a) { this.g.say(...a); }
  emit(n, d) { this.g.emit(n, d); }
  /** točke mize: Zvonček (×2/×3) in Novo leto (×2) pomnožita vse točke pravil */
  mulK() {
    let k = 1;
    if (this.zvoncek && this.g.time < this.zvoncek.until) k *= this.zvoncek.k;
    if (this.novoLeto) k *= 2;
    return k;
  }
  addScore(pts, x, y, b = 0) {
    const g = this.g, v = Math.round(pts * this.mulK());
    if (g.tilted || g.state !== 'play') return 0;
    g.addScore(v, x, y, b);
    if (this.mode) this.mode.sum += v;
    if (this.wiz) this.wiz.sum += v;
    if (this.polnoc) this.polnoc.sum += v;
    return v;
  }

  resetGame() {
    Object.assign(this, {
      // lock in Darilni multiball
      lockLit: false, locksLit: 0, mb: null, mbCount: 0, jackpotValue: CFG.jackpotZacetek, jackpots: 0, superJackpots: 0,
      addABallUsed: false,
      // skill shot
      skillValue: CFG.skillShot, skills: 0, superSkills: 0,
      // nabiralnik »Pisma«: pismo prižgano na začetku, extra ball po rampah
      letterLit: true, letters: 0, rampsToLetter: CFG.pismoPo, extraLit: false, extraGiven: false, extraMini: false, ramps: 0,
      // jelka in venec
      treeLights: 0, treeDone: 0, venec: [false, false, false, false], venecDone: 0, mysteryLit: false,
      kickback: true, spins: 0, comboBest: 0,
      // načini, mini-wizardi, Polnoč (krog = 1, po Polnoči 2, 3 …)
      mode: null, select: null, wiz: null, polnoc: null, polnocLit: false, novoLeto: false, round: 1,
      modesPlayed: {}, minisPlayed: {}, minisEver: {}, modesStarted: 0, modesCompleted: 0, minisStarted: 0, minisFull: 0, polnocs: 0, srecno: 0,
      modeLog: [],
      // Kepanje multiball, Božična zmešnjava
      snow: null, kepaHits: 0, kepaLit: false, kepanja: 0, zmesnjava: 0,
      // adventni koledar, Zvonček, hurry-up, Snežna veriga
      doors: 0, doorLog: [], zvoncek: { k: 1, until: 0 }, zvonLast: -99, zvonStreak: 0, zvoncki: 0,
      hurry: null, hurries: 0, veriga5: 0, veriga10: 0,
    });
  }
  resetBall() {
    Object.assign(this, { zvon: [false, false, false, false], skillLane: 0, skillArmed: false, skillUntil: 0,
      superArmed: false, superUntil: 0, superLanded: 0, postT: 0,
      bc: { rampe: 0, orbiti: 0, parklji: 0, svece: 0, pisma: 0, combo: 0 } });
    if (this.zvoncek) this.zvoncek.until = 0;
    if (this.g.T.byId) this.g.setPost('post', false);
  }
  isMulti() { return !!(this.mb || this.snow || this.wiz) || this.g.balls.length + this.g.pending > 1; }
  musicLevel() { return this.polnoc || this.novoLeto ? 4 : this.mb || this.snow || this.wiz ? 3 : this.mode ? 2 : 1; }
  /** glasbena tema (view.music): igra, vsak način, multiball, mini-wizardi, Polnoč */
  musicTheme() {
    if (this.polnoc || this.novoLeto) return 'polnoc';
    if (this.wiz) return this.wiz.def.id;
    if (this.mb || this.snow) return 'multiball';
    if (this.mode) return this.mode.def.id;
    return 'igra';
  }
  abort() {
    this.mb = null; this.mode = null; this.select = null; this.wiz = null; this.polnoc = null; this.snow = null;
    this.novoLeto = false; this.hurry = null;
  }

  /* ---------------- luknje v orbitih: odprte / zaprte ---------------- */
  anyMulti() { return !!(this.mb || this.snow || this.wiz || this.polnoc) || this.g.balls.length + this.g.pending > 1; }
  holes() {
    const g = this.g, T = g.T, play = g.state === 'play' && !g.tilted;
    const dim = T.saucers.find(s => s.id === 'dimnik'), pis = T.saucers.find(s => s.id === 'pisma');
    const m = this.mode, chim = m && m.running && m.def.id === 'dimniki' ? m.target : null;
    dim.capture = play && ((this.lockLit && !this.mb && !this.wiz && !this.polnoc) || chim === 'dimnik') ? OPEN : CLOSED;
    let p = false;
    if (play && !this.select) {
      if (chim === 'pisma') p = true;
      else if (!this.anyMulti()) p = this.extraLit || this.mysteryLit || this.kepaLit || (!m && this.letterLit);
      else if (this.mb && !this.snow && !this.wiz && !this.polnoc && this.kepaLit && !this.zmesnjava) p = true;
    }
    pis.capture = p ? OPEN : CLOSED;
  }

  /* ---------------- žogice ---------------- */
  onBallStart() {
    this.skillLane = Math.floor(Math.random() * 4);
    this.skillArmed = true;
    this.skillUntil = 0;
  }
  /** izstrelitev: levi flipper držan → super skill shot (up-post gor, fiksna moč do zgornjega flipperja) */
  onLaunch(p) {
    const g = this.g;
    if (!this.skillArmed || g.balls.length !== 1) return p;
    const L = g.T.flippers.find(f => f.side === 'L' && f.py > 800);
    if (!L || !L.pressed) return p;
    this.superArmed = true;
    this.superUntil = g.time + 6;
    this.superLanded = 0;
    g.setPost('post', true);
    this.postT = 3;
    this.say('SUPER SKILL SHOT', 'zadeni KEPO z zgornjim flipperjem', PAL.white, { dur: 1.6, small: true });
    return 0.68;
  }
  onBallEnd() {
    if (this.select) { this.select = null; }
    if (this.mode) this.endMode(false, true);
    if (this.wiz) this.endMini(true);
    this.mb = null; this.snow = null; this.hurry = null;
    const hadPolnoc = this.polnoc || this.novoLeto;
    if (this.polnoc) this.endPolnoc(true);
    this.novoLeto = false;
    if (hadPolnoc) this.newRound();
  }
  onLastBall() {
    if (this.mb) this.endMultiball();
    if (this.snow) this.endKepanje();
    if (this.wiz) this.endMini(false);
  }
  onTilt() {
    this.lockLit = false; this.hurry = null;
    if (this.select) { const s = this.select; this.select = null; this.g.after(0.5, () => this.g.ejectSaucer(s.sa, s.b)); }
    if (this.mode) this.endMode(false, true);
    if (this.wiz) this.endMini(true);
    if (this.polnoc) this.endPolnoc(true);
    this.holes();
  }
  onDrain() {}

  /* ---------------- stikala ---------------- */
  onSwitch(name, d) {
    const g = this.g;
    switch (name) {
      case 'sling': this.addScore(110, d.x, d.y, 50); this.emit('sling', { x: d.x, y: d.y, side: d.side }); break;
      case 'bumper': this.onBumper(d.c); break;
      case 'lane': this.onLane(d.idx); break;
      case 'drop': this.onDrop(d.s); break;
      case 'dropBank': this.onDropsComplete(); break;
      case 'venec': this.onVenec(d.idx, d.x, d.y); break;
      case 'okrasek': this.onCenter(); break;
      case 'orbitL': if (d.b.vy < 0) this.onMajor('orbitL', 60, 440); break;
      case 'orbitR': if (d.b.vy < 0) this.onMajor('orbitR', 520, 440); break;
      case 'rampLMade': this.onRamp('rampL'); break;
      case 'rampRMade': this.onRamp('rampR'); break;
      case 'zanka': if (d.b.vy < 0 || this.superArmed) this.onKepa(d.b); break;
      case 'dimnik': this.onDimnik(d.b, d.saucer); break;
      case 'pisma': this.onPisma(d.b, d.saucer); break;
      case 'spinner': this.onSpin(); break;
      case 'inlane': this.addScore(1000, d.x, d.y - 20, 500); this.emit('inlane', { x: d.x, y: d.y }); break;
      case 'outlane': this.addScore(5000, d.x, d.y - 20, 500); this.emit('outlane', { x: d.x, y: d.y, side: d.idx }); break;
      case 'jelka': this.addScore(500, d.x, d.y, 100); this.emit('toyHit', { x: d.x, y: d.y }); break;
      default: void g;
    }
  }

  onBumper(c) {
    this.skillArmed = false;
    this.addScore(1000, c.x, c.y - 30, 200);
    this.emit('bumper', { x: c.x, y: c.y, i: c.i });
    if (this.mode) this.modeEvent('bumper', 'pops', c.x, c.y);
  }

  onLane(idx) {
    const g = this.g, x = 230 + 50 * idx;
    if (this.skillArmed && idx === this.skillLane && !this.superArmed && (this.skillUntil === 0 || g.time < this.skillUntil + 5)) {
      const v = this.skillValue;
      this.addScore(v, x, 150, 5000);
      this.skills++;
      this.skillValue += CFG.skillShotKorak;
      this.say('SKILL SHOT!', 'Z·V·O·N · +' + fmt(v), PAL.white, { anim: 'zoom' });
      this.emit('skill', { x, y: 115 });
    }
    this.skillArmed = false;
    if (!this.zvon[idx]) { this.zvon[idx] = true; this.addScore(2000, x, 150, 1000); }
    else this.addScore(500, x, 150, 200);
    this.emit('lane', { i: idx, x, y: 113 });
    if (this.zvon.every(Boolean)) {
      this.zvon = [false, false, false, false];
      // Zvonček: Z·V·O·N dvakrat zapored (v 30 s) → ×2 vse točke za 30 s, tretjič → ×3
      this.zvonStreak = g.time - this.zvonLast < CFG.zvoncekOkno ? this.zvonStreak + 1 : 1;
      this.zvonLast = g.time;
      if (this.zvonStreak >= 2) {
        this.startZvoncek(this.zvonStreak >= 3 ? 3 : 2);
      } else if (g.mult < 6) { g.mult++; this.say('BONUS ×' + g.mult, 'Z·V·O·N zazvonil · še enkrat = ZVONČEK', PAL.gold); }
      else { this.addScore(50000, 305, 160); this.say('ZVONOVI', '+50.000 · še enkrat = ZVONČEK', PAL.gold); }
      this.emit('lanesComplete', { mult: g.mult });
    }
  }
  startZvoncek(k) {
    const g = this.g;
    this.zvoncek = { k: Math.max(k, g.time < this.zvoncek.until ? this.zvoncek.k : 1), until: g.time + CFG.zvoncekSek };
    this.zvoncki++;
    this.say('ZVONČEK ×' + this.zvoncek.k, 'vse točke ×' + this.zvoncek.k + ' · ' + CFG.zvoncekSek + ' s', PAL.gold, { anim: 'zvoncek', dur: 1.8 });
    this.emit('zvoncek', { k: this.zvoncek.k, x: 305, y: 120 });
  }

  onDrop(s) {
    this.addScore(5000, s.ax + 10, s.ay - 14, 2000);
    this.bc.parklji++;
    this.emit('drop', { x: s.ax, y: (s.ay + s.by) / 2, i: s.data.idx });
    const x = s.ax, y = (s.ay + s.by) / 2;
    if (this.wiz) this.miniEvent('drop', 'drops', x, y);
    if (this.mode) this.modeEvent('drop', 'drops', x, y);
  }
  onDropsComplete() {
    const g = this.g;
    this.addScore(25000, 139, 500, 5000);
    this.emit('dropsComplete', { x: 139, y: 516 });
    if (this.mode) this.modeEvent('bank', 'drops', 139, 516);
    if (this.wiz) {
      this.miniEvent('bank', 'drops', 139, 516);
      g.resetBank('parklji', this.wiz && this.wiz.def.id === 'miklavzevo' ? 0.4 : 1.2);
      return;
    }
    if (this.mb) {
      if (!this.addABallUsed) {
        this.addABallUsed = true;
        this.say('ADD-A-BALL', 'Miklavž prinese še eno darilo', PAL.miklavz, { anim: 'zoom' });
        this.emit('addABall', {});
        g.addABall(0.8, 6);
      } else {
        this.jackpotValue += 100000;
        this.say('PARKLJI UJETI', 'jackpot +100.000', PAL.miklavz, { dur: 1.4, small: !!this.mode });
      }
    } else if (!this.lockLit && !this.polnoc) {
      this.lockLit = true;
      // prvi multiball: dimnik ostane odprt za vse 3 locke; pozneje vsak lock znova odpre parklji
      this.locksLit = this.mbCount === 0 ? CFG.locki - g.T.byId.vreca.balls : 1;
      this.say('DIMNIK ODPRT', 'LOCK → ' + SHOTS.orbitL, PAL.green, { anim: 'zoom', small: !!this.mode });
      this.emit('lockLit', {});
    } else if (!this.mode) {
      this.say(SHOTS.drops.toUpperCase(), '+25.000', PAL.miklavz, { dur: 1.2, small: true });
    }
    if (!(this.mode && this.mode.def.id === 'parklji')) g.resetBank('parklji', 1.2);
    this.holes();
  }

  onVenec(idx, x, y) {
    this.addScore(this.venec[idx] ? 1500 : 5000, x, y + 20, 1000);
    this.emit('standup', { x, y, i: idx });
    if (this.mode) this.modeEvent('standup', 'venec', x, y);
    if (this.venec[idx]) return;
    this.venec[idx] = true;
    this.bc.svece++;
    this.letterStep();
    if (this.venec.every(Boolean)) this.onVenecComplete();
  }
  /** adventni venec: vse 4 sveče → adventni koledar (mystery) v nabiralniku */
  onVenecComplete() {
    this.venec = [false, false, false, false];
    this.venecDone++;
    this.addScore(50000, 282, 600, 10000);
    this.mysteryLit = true;
    this.say('ADVENTNI VENEC', 'vse 4 sveče gorijo · koledar ✉', PAL.violet, { anim: 'zoom', small: !!this.mode });
    this.emit('venecComplete', {});
    this.holes();
  }

  /** veliki strel (orbit, rampa, center, kepa): combo, Snežna veriga, načini, multiballi, Polnoč */
  onMajor(id, x, y) {
    const g = this.g;
    g.shot(id, x, y);
    this.bc.combo = Math.max(this.bc.combo, g.combo);
    if (g.combo >= 2) {
      this.comboBest = Math.max(this.comboBest, g.combo);
      if (g.combo === 5 || g.combo === 10) this.veriga(g.combo, x, y);
      else if (!this.mode && !this.polnoc) this.say('COMBO ×' + g.combo, '+' + fmt(25000 * Math.min(5, g.combo - 1)), PAL.white, { dur: 1.2, small: g.combo < 4 });
    }
    let handled = false;
    if (this.hurry && id === 'orbitL') handled = this.collectHurry(x, y);
    if (this.polnoc) { this.polnocShot(id, x, y); handled = true; }
    if (this.wiz && this.miniEvent('shot', id, x, y)) handled = true;
    if (this.snow && SNOW_JP.has(id)) { this.snowJackpot(id, x, y); handled = true; }
    if (this.mode && this.modeEvent('shot', id, x, y)) handled = true;
    if (this.mb && this.mb.jp[id]) { this.jackpot(id, x, y); handled = true; }
    if (handled) return true;
    if (isOrbit(id)) {
      this.addScore(15000, x, y, 3000);
      this.bc.orbiti++;
      if (g.combo < 2) this.say(id === 'orbitL' ? SHOTS.orbitL.toUpperCase() : 'DESNI ORBIT', '+15.000', PAL.ice, { dur: 1, small: true });
      this.emit('orbit', { combo: g.combo, x, y });
    }
    return false;
  }
  /** Snežna veriga: combo ×5 in ×10 */
  veriga(n, x, y) {
    const v = n >= 10 ? 2000000 : 300000;
    this.addScore(v, x, y - 30, 20000);
    if (n >= 10) this.veriga10++; else this.veriga5++;
    this.say('SNEŽNA VERIGA ×' + n, '+' + fmt(v), PAL.white, { anim: 'veriga', dur: 1.8, n });
    this.emit('veriga', { n, x, y });
  }

  onRamp(id) {
    const g = this.g;
    const p = id === 'rampL' ? [250, 430] : [318, 430];
    this.ramps++;
    this.bc.rampe++;
    if (id === 'rampR') this.trainT = g.time;          // vlakec odpelje (izris)
    this.emit('rampMade', { combo: 1, n: this.ramps, x: p[0], y: p[1], ramp: id });
    const handled = this.onMajor(id, p[0], p[1]);
    if (!handled) this.addScore(20000, p[0], p[1], 4000);
    if (!this.extraGiven && !this.extraLit && this.ramps >= CFG.rampZaExtraBall) {
      this.extraLit = true;
      this.say('EXTRA BALL PRIŽGAN', 'pobereš ga v nabiralniku', PAL.orange, { anim: 'zoom' });
      this.emit('extraBallLit', {});
    } else if (!this.letterLit) {
      this.letterStep(handled || g.combo >= 2 ? null : id);
    } else if (!handled && g.combo < 2) {
      this.say(id === 'rampL' ? SHOTS.rampL.toUpperCase() : SHOTS.rampR.toUpperCase(), '+20.000', id === 'rampL' ? PAL.ice : PAL.bozicek, { dur: 1, small: true });
    }
    this.holes();
  }

  /** pismo: rampe in nove sveče venca štejejo do naslednjega pisma */
  letterStep(sayId) {
    if (this.letterLit) return;
    this.rampsToLetter--;
    if (this.rampsToLetter <= 0) this.lightLetter();
    else if (sayId) this.say(sayId === 'rampL' ? SHOTS.rampL.toUpperCase() : SHOTS.rampR.toUpperCase(), 'še ' + this.rampsToLetter + '× do pisma', sayId === 'rampL' ? PAL.ice : PAL.bozicek, { dur: 1.1, small: true });
  }
  lightLetter(quiet) {
    if (this.letterLit) return;
    this.letterLit = true;
    this.rampsToLetter = CFG.pismoPo + Math.min(4, 2 * this.modesStarted);
    if (!quiet) this.say('PISMO PRIŽGANO', '✉ → desni orbit', PAL.silver, { dur: 1.6, small: !!(this.mode || this.anyMulti()) });
    this.emit('letterLit', {});
    this.holes();
  }

  /** center »Jelka«: ujeta žogica Okrasek doseže konec kanala */
  onCenter() {
    const g = this.g;
    if (this.polnocLit && !this.anyMulti() && !this.mode && !this.select) {
      g.shot('center', 282, 470);
      this.startPolnoc();
      return;
    }
    const handled = this.onMajor('center', 282, 470);
    this.emit('center', { x: 282, y: 400 });
    if (this.mb && this.mb.superLit) { this.superJackpot(); return; }
    if (this.mb && this.mb.jp.center) { this.jackpot('center', 282, 420); return; }
    if (handled) return;
    // jelka: vsak zadetek prižge eno luč (9), vse → zvezda in nagrada
    this.treeLights++;
    const v = 30000 + 10000 * this.treeLights;
    this.addScore(v, 282, 420, 5000);
    if (this.treeLights >= 9) this.treeComplete();
    else if (g.combo < 2) this.say(SHOTS.center.toUpperCase(), 'okrasek ' + this.treeLights + '/9 · +' + fmt(v), PAL.gold, { dur: 1.2, small: true });
    g.moveToy('jelka', { angle: (this.treeLights % 2 ? 1 : -1) * 0.05 });
  }
  treeComplete() {
    this.treeLights = 0;
    this.treeDone++;
    const b = 250000 * this.treeDone;
    this.addScore(b, 282, 230);
    this.say('JELKA OKRAŠENA', 'zvezda zasije · +' + fmt(b), PAL.gold, { anim: 'jelka', dur: 2.2, k: 9 });
    this.emit('treeComplete', { x: 282, y: 212 });
  }

  onKepa(b) {
    const g = this.g;
    if (this.superArmed && g.time < this.superUntil && this.superLanded && g.time - this.superLanded <= CFG.superSkillOkno) {
      this.superArmed = false;
      this.superSkills++;
      this.addScore(CFG.superSkillShot, 450, 120, 10000);
      this.say('SUPER SKILL SHOT!', 'KEPA · +' + fmt(CFG.superSkillShot), PAL.gold, { anim: 'jackpot', dur: 2.6 });
      this.emit('superSkill', { x: 450, y: 98 });
      g.setPost('post', false);
      return;
    }
    this.emit('snowball', { x: 450, y: 98, n: 10 });
    if (!this.snow && !this.kepaLit) {
      this.kepaHits++;
      if (this.kepaHits >= CFG.kepZaKepanje) {
        this.kepaLit = true;
        this.say('KEPANJE PRIŽGANO', '✉ nabiralnik → 2 žogici', PAL.snow, { anim: 'kepa', dur: 1.8, small: !!this.mode });
        this.emit('kepaLit', {});
        this.holes();
      }
    }
    if (this.onMajor('kepa', 450, 110)) return;
    this.addScore(25000, 450, 120, 3000);
    this.emit('kepa', { x: 450, y: 98 });
    if (g.combo < 2 && !this.kepaLit) this.say('KEPA ' + this.kepaHits + '/' + CFG.kepZaKepanje, '+25.000', PAL.snow, { dur: 1, small: true });
    void b;
  }

  onSpin() {
    const g = this.g;
    this.addScore(150, undefined, undefined, 50);
    this.spins++;
    this.emit('spin', {});
    if (this.spins % 40 === 0 && !this.kickback && g.state === 'play') {
      this.kickback = true;
      this.say('SANKAČ PRIPRAVLJEN', 'kickback v levem outlanu', PAL.green, { dur: 1.4, small: true });
      this.emit('kickbackLit', {});
    }
  }

  /* ---------------- Dimnik (VUK v Sankališču): lock v vrečo ---------------- */
  onDimnik(b, sa) {
    const g = this.g;
    g.shot('vuk', sa.x, sa.y);
    let delay = 0.6;
    if (this.mode && this.modeEvent('hole', 'dimnik', sa.x, sa.y)) delay = 1.0;
    if (this.hurry) { this.collectHurry(sa.x, sa.y); delay = 1.0; }
    if (!this.lockLit || this.mb || this.wiz || this.polnoc) {
      if (delay <= 0.6) this.addScore(10000, sa.x, sa.y);
      this.holes();
      g.after(delay, () => g.ejectSaucer(sa, b));
      return;
    }
    const n = g.lockBall('vreca', b);
    this.locksLit--;
    if (this.locksLit <= 0) this.lockLit = false;
    this.addScore(50000, sa.x + 30, sa.y, 10000);
    this.emit('lock', { n });
    if (n >= CFG.locki) { this.startMultiball(); return; }
    this.say('LOCK ' + n, n === CFG.locki - 1 ? 'še eno darilo do MULTIBALLA' : 'darilo v vreči · HURRY-UP v Sankališču', PAL.green, { anim: 'zoom' });
    this.hurry = { until: g.time + CFG.hurrySek, total: CFG.hurrySek };
    this.hurries++;
    g.spawnLater(1.4, () => g.serveBall());
    this.holes();
  }
  hurryValue() { return this.hurry ? round10k(150000 + 600000 * Math.max(0, (this.hurry.until - this.g.time) / this.hurry.total)) : 0; }
  collectHurry(x, y) {
    const v = this.hurryValue();
    this.hurry = null;
    if (!v) return false;
    this.addScore(v, x, y, 10000);
    this.say('HURRY-UP!', 'dimnik · +' + fmt(v), PAL.green, { anim: 'zoom', dur: 1.6 });
    this.emit('hurryUp', { value: v, x, y });
    return true;
  }

  /* ---------------- nabiralnik »Pisma« (luknja v desnem orbitu) ---------------- */
  onPisma(b, sa) {
    const g = this.g;
    g.shot('scoop', sa.x, sa.y);
    this.bc.pisma++;
    let delay = 0.8;
    if (this.mode && this.modeEvent('hole', 'pisma', sa.x, sa.y)) delay = 1.0;
    if (this.extraLit) {
      this.extraLit = false; this.extraGiven = true; g.extraBalls++;
      this.say('EXTRA BALL!', 'darilo za pridne', PAL.orange, { anim: 'darilo', dur: 2 });
      this.emit('extraBall', {});
      delay = Math.max(delay, 1.8);
    }
    if (this.mysteryLit && !this.anyMulti()) {
      this.mysteryLit = false;
      g.after(delay > 0.8 ? delay - 0.4 : 0, () => this.openDoor(sa));
      delay += 1.8;
    }
    if (this.kepaLit && (!this.anyMulti() || (this.mb && !this.snow && !this.wiz && !this.polnoc && !this.zmesnjava))) {
      g.ballSaveUntil = Math.max(g.ballSaveUntil, g.time + delay + 2);
      g.after(delay, () => this.startKepanje(sa, b));
      this.holes();
      return;
    }
    if (this.letterLit && !this.mode && !this.anyMulti()) {
      this.letterLit = false;
      this.letters++;
      const v = 100000 * this.letters;
      this.addScore(v, sa.x - 40, sa.y, 10000);
      this.emit('letter', { n: this.letters });
      const opts = this.options();
      if (opts.length) {
        this.select = { opts, idx: this.defaultOption(opts), t: CFG.izbiraSek + 1.2, b, sa, wait: delay };
        this.say('PISMO ' + this.letters, 'izberi dobrega moža · flipperja', PAL.silver, { anim: 'pismo', dur: 1.2 });
        this.emit('select', { n: opts.length });
        g.ballSaveUntil = Math.max(g.ballSaveUntil, g.time + 30);
        this.holes();
        return;
      }
      this.say(this.polnocLit ? 'POLNOČ ČAKA' : 'PISMO ' + this.letters, this.polnocLit ? 'zadeni ' + SHOTS.center.toUpperCase() : '+' + fmt(v), this.polnocLit ? PAL.gold : PAL.silver, { dur: 1.6 });
    } else if (delay <= 0.8) this.addScore(10000, sa.x, sa.y);
    this.holes();
    g.ballSaveUntil = Math.max(g.ballSaveUntil, g.time + delay + 2);
    g.after(delay, () => g.ejectSaucer(sa, b));
  }

  /* ---------------- izbira načina v nabiralniku ---------------- */
  /** prižgani načini (še neodigrani v tem krogu) in pripravljeni mini-wizardi */
  options() {
    if (this.polnocLit) return [];
    const out = [];
    for (const d of MINIS) if (this.miniReady(d)) out.push({ kind: 'mini', def: d });
    for (const d of MODES) if (!this.modesPlayed[d.id]) out.push({ kind: 'mode', def: d });
    return out;
  }
  miniReady(d) {
    return !this.minisPlayed[d.id] && MODES.filter(m => m.mož === d.mož).every(m => this.modesPlayed[m.id]);
  }
  /** privzeta izbira: mini-wizard, sicer način moža, ki ima že en način odigran */
  defaultOption(opts) {
    const mini = opts.findIndex(o => o.kind === 'mini');
    if (mini >= 0) return mini;
    // sicer krožno po dobrih možeh (Miklavž → Božiček → Dedek Mraz): igralec lahko sam izbere par za mini-wizard
    const men = ['miklavz', 'bozicek', 'mraz'];
    for (let k = 0; k < 3; k++) {
      const man = men[(this.modesStarted + k) % 3], j = opts.findIndex(o => o.def.mož === man);
      if (j >= 0) return j;
    }
    return 0;
  }
  selectTick(dt) {
    const s = this.select;
    s.t -= dt;
    if (s.t <= 0) this.confirmSelect();
  }
  confirmSelect() {
    const s = this.select;
    if (!s) return;
    this.select = null;
    const o = s.opts[s.idx];
    this.emit('selectDone', { id: o.def.id });
    if (o.kind === 'mini') this.startMini(o.def, s.b, s.sa);
    else this.startMode(o.def, s.b, s.sa);
  }

  /* ---------------- načini ---------------- */
  startMode(def, b, sa) {
    const g = this.g, i = MODES.indexOf(def);
    const color = modeColor(def);
    this.modesPlayed[def.id] = Math.max(1, this.modesPlayed[def.id] || 0);
    this.modesStarted++;
    const m = this.mode = { def, i, t: def.cas, total: def.cas, prog: 0, goal: def.cilj, value: 0, sum: 0, award: 0, running: false, done: false, color };
    const K = this.round;
    if (def.id === 'parklji') { m.value = 400000 * K; m.resetT = 6; m.cycle = -1; }
    if (def.id === 'skornji') { m.value = 200000 * K; m.lit = this.shuffle(SKORNJI).slice(0, 3); }
    if (def.id === 'sani') { m.value = 250000 * K; m.leg = 0; m.sleigh = 0; m.waitT = 0; }
    if (def.id === 'dimniki') { m.value = 3000000 * K; m.target = 'dimnik'; }
    if (def.id === 'jelka') { m.value = 50000 * K; }
    if (def.id === 'ognjemet') { m.value = 22000 * K; m.double = false; }
    this.emit('modeStart', { i, def, color, id: def.id });
    this.say(def.ime, def.opis, color, { anim: 'nacin', dur: 2.4, man: def.mož, id: def.id });
    g.ballSaveUntil = Math.max(g.ballSaveUntil, g.time + 30);
    g.after(2.2, () => {
      if (this.mode !== m) { g.ejectSaucer(sa, b); return; }
      m.running = true;
      if (def.id === 'parklji') g.resetBank('parklji');
      g.ballSaveUntil = g.time + CFG.nacinSave;
      this.holes();
      g.ejectSaucer(sa, b);
    });
    this.holes();
  }
  shuffle(a) {
    const r = a.slice();
    for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; }
    return r;
  }

  modeTick(dt) {
    const m = this.mode, g = this.g;
    if (!m.running) return;
    m.t -= dt;
    const id = m.def.id;
    if (id === 'dimniki') m.value = Math.max(200000 * this.round, m.value - 700000 * this.round * dt);
    if (id === 'parklji') {
      m.resetT -= dt;
      if (m.resetT <= 0) {
        m.resetT = 6;
        const bank = g.T.banks.find(k => k.id === 'parklji');
        if (bank.targets.some(d => !d.active)) {
          this.say(pick(NAPOVED.parkeljPobegnil), 'parklji spet stojijo', PAL.miklavz, { anim: 'parkelj', dur: 1.2, small: true });
          this.emit('chains', { x: 139, y: 516 });
        }
        g.resetBank('parklji');
        m.cycle = -1;
      }
    }
    if (id === 'sani') { m.sleigh += (m.leg / 4 - m.sleigh) * Math.min(1, dt * 1.5); m.waitT = Math.max(0, m.waitT - dt); }
    if (id === 'ognjemet' && !m.double && m.t <= 10) {
      m.double = true;
      this.say('ZADNJIH 10 S', 'vse ×2!', PAL.gold, { anim: 'ognjemet', dur: 1.4 });
      this.emit('firework', { x: 282, y: 260, color: PAL.gold, big: true });
    }
    if (m.t <= 0) this.endMode(false);
  }

  /** dogodek med načinom; vrne true, če je strel del načina (porabljen) */
  modeEvent(kind, id, x, y) {
    const m = this.mode, g = this.g;
    if (!m || !m.running) return false;
    const d = m.def, c = m.color;
    switch (d.id) {
      case 'parklji': {
        if (kind === 'drop') {
          if (m.cycle < 0) m.cycle = g.time;
          m.prog++;
          this.modeScore(m.value, x, y - 20);
          this.say(pick(NAPOVED.parkeljUjet), m.prog + '/' + m.goal + ' · +' + fmt(m.value), c, { anim: 'parkelj', dur: 1, small: true });
          this.emit('chains', { x, y });
          if (m.prog >= m.goal) { this.completeMode(); return true; }
          return true;
        }
        if (kind === 'bank') {
          if (m.cycle >= 0 && g.time - m.cycle <= 3) {
            const v = 500000 * this.round;
            this.modeScore(v, 139, 480);
            this.say(pick(NAPOVED.ujeti), 'vsi 3 v 3 s · +' + fmt(v), c, { anim: 'parkelj', dur: 1.6 });
            this.emit('firework', { x: 139, y: 420, color: c });
          }
          m.cycle = -1;
          m.resetT = 6;
          g.resetBank('parklji', 0.8);
        }
        return false;
      }
      case 'skornji': {
        const sid = kind === 'drop' ? 'drops' : kind === 'shot' ? id : null;
        if (!sid || !m.lit.includes(sid)) return false;
        m.prog++;
        this.modeScore(m.value, x, y - 20);
        this.say(pick(NAPOVED.skorenj), m.prog + '/' + m.goal + ' · +' + fmt(m.value), c, { anim: 'skorenj', dur: 1.2, small: true });
        this.emit('skorenj', { x, y });
        m.value += 75000 * this.round;
        const free = SKORNJI.filter(s => !m.lit.includes(s));
        m.lit[m.lit.indexOf(sid)] = free[Math.floor(Math.random() * free.length)];
        if (m.prog >= m.goal) this.completeMode();
        return true;
      }
      case 'sani': {
        if (kind !== 'shot') return false;
        const need = m.leg % 2 === 0 ? isOrbit : isRamp;
        if (!need(id)) {
          if (MAJOR.has(id) && m.waitT <= 0) { m.waitT = 2; this.say(pick(NAPOVED.saniCakajo), m.leg % 2 === 0 ? 'zdaj ORBIT' : 'zdaj RAMPA', c, { dur: 1, small: true }); }
          return false;
        }
        m.leg++; m.prog = m.leg;
        const v = m.value * m.leg;
        this.modeScore(v, x, y - 20);
        this.emit('sleighBells', { x, y });
        if (m.prog >= m.goal) { this.completeMode(); return true; }
        this.say(pick(NAPOVED.sani), m.prog + '/' + m.goal + ' · zdaj ' + (m.leg % 2 === 0 ? 'ORBIT' : 'RAMPA'), c, { anim: 'sani', dur: 1.4, k: m.leg / 4 });
        return true;
      }
      case 'dimniki': {
        if (kind !== 'hole' || id !== m.target) return false;
        const v = round10k(m.value);
        m.prog++;
        this.modeScore(v, x, y - 20);
        this.emit('chimney', { x, y });
        if (m.prog >= m.goal) {
          this.say('3 DIMNIKI ZAPORED', 'SUPER · +' + fmt(v), c, { anim: 'jackpot', dur: 1.8 });
          this.completeMode();
          return true;
        }
        m.target = m.target === 'dimnik' ? 'pisma' : 'dimnik';
        m.value = 3000000 * this.round;
        this.say(pick(NAPOVED.dimnik) + ' ' + fmt(v), 'še ' + (m.goal - m.prog === 1 ? 'en dimnik' : 'dva dimnika') + ' → ' + (m.target === 'dimnik' ? SHOTS.orbitL : 'desni orbit'), c, { anim: 'zoom', dur: 1.6 });
        this.holes();
        return true;
      }
      case 'jelka': {
        if (kind !== 'shot') return false;
        const n = id === 'center' ? 2 : 1;
        const before = m.prog;
        m.prog = Math.min(m.goal, m.prog + n);
        const v = (m.value + 15000 * this.round * m.prog) * (m.prog - before);
        this.modeScore(v, x, y - 20);
        this.emit('treeLight', { n: m.prog });
        if (m.prog >= m.goal) {
          this.say('ZVEZDA NA VRHU', 'dvojna nagrada!', PAL.gold, { anim: 'jelka', dur: 2, k: 9 });
          this.completeMode(2);
          return true;
        }
        this.say(pick(NAPOVED.jelka), m.prog + '/9 · +' + fmt(v), c, { anim: 'jelka', dur: 1.2, k: m.prog, small: true });
        return true;
      }
      case 'ognjemet': {
        let n = 0, k = 1;
        if (kind === 'bumper') n = 1;
        else if (kind === 'shot' && isRamp(id)) { n = 3; k = 3; }
        else if (kind === 'shot') { n = 1; k = 2; }
        if (!n) return false;
        const v = m.value * k * (m.double ? 2 : 1);
        m.prog += n;
        m.value += 3000 * this.round * n;
        this.modeScore(v, x, y - 20);
        this.emit('firework', { x: x + (Math.random() - 0.5) * 120, y: 140 + Math.random() * 260, color: pick([PAL.gold, PAL.red, PAL.green, PAL.ice, PAL.violet]) });
        if (kind === 'shot') this.say(pick(NAPOVED.ognjemet), '+' + fmt(v), c, { anim: 'ognjemet', dur: 0.8, small: true });
        if (!m.done && m.prog >= m.goal) {
          m.done = true;
          const b = d.nagrada * this.round;
          this.modeScore(b, 282, 400);
          this.modesPlayed[d.id] = 2;
          this.modesCompleted++;
          this.say('OGNJEMET USPEL', '+' + fmt(b) + ' · nadaljuj!', PAL.gold, { anim: 'ognjemet', dur: 1.6 });
          this.emit('modeComplete', { i: m.i, def: d, color: c, partial: true });
        }
        return kind === 'shot';
      }
    }
    return false;
  }

  /** točke načina (vsota »award« za uravnoteženje; »sum« = vse točke med načinom) */
  modeScore(v, x, y, b) { const got = this.addScore(v, x, y, b); if (this.mode) this.mode.award += got; return got; }
  completeMode(mult = 1) {
    const m = this.mode;
    const b = m.def.nagrada * this.round * mult;
    this.modeScore(b, 282, 560, 25000);
    if (this.modesPlayed[m.def.id] !== 2) this.modesCompleted++;
    this.modesPlayed[m.def.id] = 2;
    m.done = true;
    this.endMode(true);
  }
  endMode(completed, silent) {
    const m = this.mode, g = this.g;
    this.mode = null;
    this.modeLog.push({ id: m.def.id, sum: m.sum, award: m.award, done: m.done, t: Math.round(m.total - m.t) });
    if (completed) {
      this.say(m.def.ime, 'SKUPAJ ' + fmt(m.sum), m.color, { anim: 'jackpot', dur: 2.6 });
      this.emit('modeComplete', { i: m.i, def: m.def, color: m.color, total: m.sum });
    } else if (m.done) {
      if (!silent) this.say(m.def.ime, 'SKUPAJ ' + fmt(m.sum), m.color, { anim: 'jackpot', dur: 2.2 });
      this.emit('modeEnd', { i: m.i, total: m.sum });
    } else {
      if (!silent) this.say(pick(NAPOVED.konec), m.def.kratko + ' · skupaj ' + fmt(m.sum), PAL.red, { dur: 2.2 });
      this.emit('modeFail', { i: m.i, def: m.def, total: m.sum });
    }
    if (m.def.id === 'parklji') g.resetBank('parklji', 0.5);
    this.afterPlayed();
    this.holes();
  }
  /** po načinu: pripravljen mini-wizard (napoved) */
  afterPlayed() {
    for (const d of MINIS) if (this.miniReady(d) && !this['announced_' + d.id + this.round]) {
      this['announced_' + d.id + this.round] = true;
      this.g.after(2.8, () => this.say(d.ime + ' PRIPRAVLJEN', 'mini-wizard v nabiralniku (pismo)', MOZJE[d.mož].barva, { anim: 'zoom', dur: 2 }));
    }
  }

  /** strele, ki so del aktivnega načina → { strel: barva } (utripajoče puščice) */
  modeTargets() {
    const m = this.mode, out = {};
    if (!m || !m.running) return out;
    const c = m.color;
    switch (m.def.id) {
      case 'parklji': out.drops = c; break;
      case 'skornji': for (const s of m.lit) out[s] = c; break;
      case 'sani': for (const s of (m.leg % 2 === 0 ? ['orbitL', 'orbitR'] : ['rampL', 'rampR'])) out[s] = c; break;
      case 'dimniki': out[m.target === 'dimnik' ? 'orbitL' : 'orbitR'] = c; break;
      case 'jelka': for (const s of ['orbitL', 'rampL', 'center', 'rampR', 'orbitR', 'kepa']) out[s] = c; break;
      case 'ognjemet': out.rampL = c; out.rampR = c; break;
    }
    return out;
  }
  /** naslednji korak sani (zaporedje, ki ga kažejo puščice): [trenutni, naslednji] */
  modeInfo(m) {
    const K = s => fmt(Math.round(s));
    switch (m.def.id) {
      case 'parklji': return 'PARKLJI ' + m.prog + '/' + m.goal + ' · ' + K(m.value);
      case 'skornji': return 'ŠKORNJI ' + m.prog + '/' + m.goal + ' · ' + K(m.value);
      case 'sani': return (m.leg % 2 === 0 ? 'ORBIT' : 'RAMPA') + ' ' + m.prog + '/' + m.goal + ' · ' + K(m.value * (m.leg + 1));
      case 'dimniki': return (m.target === 'dimnik' ? 'DIMNIK' : 'PISMA') + ' ' + m.prog + '/3 · ' + K(round10k(m.value));
      case 'jelka': return 'LUČKE ' + m.prog + '/9 · ' + K(m.value + 15000 * this.round * (m.prog + 1));
      case 'ognjemet': return (m.double ? '×2 · ' : '') + m.prog + '/' + m.goal + ' · ' + K(m.value);
    }
    return '';
  }

  /* ---------------- mini-wizardi ---------------- */
  startMini(def, b, sa) {
    const g = this.g, k = MINIS.indexOf(def);
    const full = MODES.filter(m => m.mož === def.mož).every(m => this.modesPlayed[m.id] === 2);
    this.minisPlayed[def.id] = full ? 2 : 1;
    this.minisEver[def.id] = Math.max(this.minisEver[def.id] || 0, full ? 2 : 1);
    this.minisStarted++;
    if (full) this.minisFull++;
    const w = this.wiz = { def, i: 6 + k, t: CFG.miniSek, total: CFG.miniSek, jp: round10k(500000 * this.round * (full ? 1 : 0.6)), hits: 0, sum: 0, full, running: false, color: MOZJE[def.mož].barva };
    this.emit('wizardStart', { mini: true, id: def.id });
    this.say(def.ime, def.opis + (full ? '' : ' (delno: ½ vrednosti)'), w.color, { anim: 'mini', dur: 2.4, id: def.id, man: def.mož });
    g.ballSaveUntil = Math.max(g.ballSaveUntil, g.time + 30);
    g.after(2.2, () => {
      if (this.wiz !== w) { g.ejectSaucer(sa, b); return; }
      w.running = true;
      g.ballSaveUntil = g.time + CFG.miniSave;
      g.ejectSaucer(sa, b);
      g.addABall(0.6, 0);
      if (def.id === 'miklavzevo') g.resetBank('parklji');
      this.holes();
    });
    this.holes();
  }
  miniEvent(kind, id, x, y) {
    const w = this.wiz;
    if (!w || !w.running) return false;
    const d = w.def.id;
    if (d === 'miklavzevo' && kind === 'drop') { this.miniJackpot(x, y, 1); return true; }
    if (d === 'miklavzevo' && kind === 'bank') { this.miniJackpot(x, y - 30, 2, 'VSI PARKLJI'); return true; }
    if (d === 'svetivecer' && kind === 'shot' && isRamp(id)) { this.emit('sleighBells', { x, y }); this.miniJackpot(x, y, 1); return true; }
    if (d === 'sprejem' && kind === 'shot' && id === 'center') { this.miniJackpot(x, y, 3, 'SUPER JACKPOT'); this.emit('firework', { x: 282, y: 220, color: PAL.gold, big: true }); return true; }
    if (kind === 'shot' && MAJOR.has(id)) { this.addScore(50000 * this.round, x, y - 20); return false; }
    return false;
  }
  miniJackpot(x, y, k, label) {
    const w = this.wiz, g = this.g, v = w.jp * k;
    w.award = (w.award || 0) + this.addScore(v, x, y, 10000);
    g.maxJackpot = Math.max(g.maxJackpot, v);
    w.hits++;
    w.jp += 50000 * this.round;
    this.say(label || pick(NAPOVED.jackpot), fmt(v), w.color, { anim: 'jackpot', dur: k > 1 ? 2 : 1.4 });
    this.emit(k >= 3 ? 'superJackpot' : 'jackpot', { value: v, x, y, wizard: true });
  }
  endMini(silent) {
    const w = this.wiz;
    this.wiz = null;
    this.modeLog.push({ id: w.def.id, sum: w.sum, award: w.award || 0, done: w.full, t: Math.round(w.total - w.t) });
    if (!silent) this.say(w.def.ime, 'SKUPAJ ' + fmt(w.sum), w.color, { anim: 'jackpot', dur: 2.6 });
    this.emit('wizardEnd', { total: w.sum, mini: true });
    // 2. mini-wizard → extra ball · vsi trije → Polnoč v Jelki
    const n = MINIS.filter(d => this.minisPlayed[d.id]).length;
    if (n === 2 && !this.extraMini) {
      this.extraMini = true;
      if (!this.extraLit) { this.extraLit = true; this.g.after(2.6, () => this.say('EXTRA BALL PRIŽGAN', 'za drugi mini-wizard', PAL.orange, { anim: 'zoom' })); }
    }
    if (n === 3) {
      this.polnocLit = true;
      this.g.after(2.8, () => this.say('POLNOČ PRIŽGANA', 'zadeni ' + SHOTS.center.toUpperCase(), PAL.gold, { anim: 'polnoc', dur: 2.6, n: 10 }));
      this.emit('polnocLit', {});
    }
    this.holes();
  }

  /* ---------------- WIZARD »POLNOČ« in Novo leto ---------------- */
  startPolnoc() {
    const g = this.g;
    this.polnocLit = false;
    this.polnocs++;
    this.polnoc = { n: CFG.polnocOd, jp: 1000000 * this.round, sum: 0, hits: 0 };
    g.ballSaveUntil = g.time + CFG.polnocSave;
    this.say('POLNOČ', 'odštevanje: vsak velik strel −1 in JACKPOT', PAL.gold, { anim: 'polnoc', dur: 3, n: 10 });
    this.emit('wizardStart', { polnoc: true });
    for (let i = 0; i < 3; i++) g.spawnLater(1.2 + i * 0.7, () => g.autoLaunch());
    this.holes();
  }
  polnocShot(id, x, y) {
    const p = this.polnoc, g = this.g;
    if (!p || p.n <= 0) return;
    const v = p.jp;
    this.addScore(v, x, y, 10000);
    g.maxJackpot = Math.max(g.maxJackpot, v);
    p.hits++;
    p.jp += 100000 * this.round;
    p.n--;
    this.emit('jackpot', { value: v, x, y, wizard: true });
    this.emit('firework', { x, y: Math.min(y, 300), color: PAL.gold });
    if (p.n <= 0) { this.srecnoNovoLeto(); return; }
    this.say(String(p.n), p.n <= 3 ? pick(NAPOVED.polnoc) : 'JACKPOT ' + fmt(v), PAL.gold, { anim: 'polnoc', dur: 1.4, n: p.n });
  }
  srecnoNovoLeto() {
    const p = this.polnoc, g = this.g;
    const b = 10000000 * this.round;
    this.addScore(b, 282, 300);
    this.srecno++;
    this.say('SREČNO!', 'NOVO LETO · vse ×2 · +' + fmt(b + 0), PAL.gold, { anim: 'srecno', dur: 4 });
    this.emit('srecno', { x: 282, y: 300 });
    for (let i = 0; i < 8; i++) g.after(i * 0.25, () => this.emit('firework', { x: 80 + Math.random() * 420, y: 120 + Math.random() * 400, color: pick([PAL.gold, PAL.red, PAL.green, PAL.ice, PAL.violet, PAL.white]), big: true }));
    this.modeLog.push({ id: 'polnoc', sum: p.sum + 0, done: true, t: 0 });
    this.polnoc = null;
    this.novoLeto = true;
    this.emit('wizardEnd', { total: p.sum });
  }
  endPolnoc(silent) {
    const p = this.polnoc;
    this.polnoc = null;
    this.modeLog.push({ id: 'polnoc', sum: p.sum, done: false, t: 0 });
    if (!silent) this.say('POLNOČ', 'skupaj ' + fmt(p.sum), PAL.gold);
    this.emit('wizardEnd', { total: p.sum });
  }
  /** po Polnoči: načini in mini-wizardi znova, višje vrednosti */
  newRound() {
    this.round++;
    this.modesPlayed = {}; this.minisPlayed = {}; this.polnocLit = false; this.extraMini = false;
    this.letterLit = true;
    this.g.after(3.6, () => this.say('KROG ' + this.round, 'načini se začnejo znova · višje vrednosti', PAL.gold, { anim: 'zoom', dur: 2.2 }));
  }

  /* ---------------- Kepanje multiball (+ Božična zmešnjava) ---------------- */
  startKepanje(sa, b) {
    const g = this.g;
    this.kepaLit = false; this.kepaHits = 0;
    this.kepanja++;
    this.snow = { jp: 250000 * this.round, hits: 0 };
    g.ejectSaucer(sa, b);
    if (this.mb) this.zmesnjavaGo();
    else {
      this.say('KEPANJE!', 'Kepa in orbita = JACKPOT', PAL.snow, { anim: 'kepa', dur: 2.2 });
      g.addABall(0.7, 12);
    }
    this.emit('multiball', { kind: 'kepanje' });
    this.holes();
  }
  /** Božična zmešnjava: Kepanje + Darilni multiball hkrati → 5 žogic (enkrat na igro) */
  zmesnjavaGo() {
    const g = this.g;
    if (this.zmesnjava) return;
    this.zmesnjava = 1;
    const need = Math.max(0, 5 - g.live);
    for (let i = 0; i < need; i++) g.spawnLater(0.8 + i * 0.6, () => g.autoLaunch());
    g.ballSaveUntil = Math.max(g.ballSaveUntil, g.time + 15);
    this.addScore(1000000 * this.round, 282, 400);
    this.say('BOŽIČNA ZMEŠNJAVA', '5 žogic · vse gre!', PAL.gold, { anim: 'multiball', dur: 3 });
    this.emit('zmesnjava', {});
  }
  snowJackpot(id, x, y) {
    const s = this.snow, g = this.g, v = s.jp;
    this.addScore(v, x, y, 10000);
    g.maxJackpot = Math.max(g.maxJackpot, v);
    s.hits++;
    s.jp += 50000 * this.round;
    this.emit('snowball', { x, y, n: 24 });
    this.emit('jackpot', { value: v, x, y });
    this.say(s.hits % 2 ? 'KEPA V POLNO' : pick(NAPOVED.jackpot), fmt(v), PAL.snow, { anim: 'kepa', dur: 1.2 });
  }
  endKepanje() {
    this.snow = null;
    this.say('KONEC KEPANJA', '', PAL.snow, { dur: 1.4, small: true });
    this.emit('multiballEnd', { kind: 'kepanje' });
    this.holes();
  }

  /* ---------------- adventni koledar (mystery) ---------------- */
  openDoor(sa) {
    const g = this.g;
    if (this.doors >= CFG.vratca) {
      this.addScore(250000 * this.round, sa.x - 40, sa.y);
      this.say('KOLEDAR ODPRT', 'vseh 24 vratc · +250.000', PAL.violet, { dur: 1.6 });
      return;
    }
    this.doors++;
    const n = this.doors;
    let prize;
    if (n === CFG.vratca) prize = { id: 'bozic', ime: 'BOŽIČ!' };
    else {
      const ok = VRATCA.filter(p => !(p.id === 'extra' && (this.extraGiven || this.extraLit)) && !(p.id === 'lock' && (this.mb || this.lockLit))
        && !(p.id === 'pismo' && this.letterLit) && !(p.id === 'kickback' && this.kickback));
      let r = Math.random() * ok.reduce((a, p) => a + p.w, 0);
      prize = ok.find(p => (r -= p.w) < 0) || ok[0];
    }
    let sub = '';
    switch (prize.id) {
      case 'tocke': { const v = (100000 + 25000 * n) * this.round; this.addScore(v, sa.x - 40, sa.y); sub = '+' + fmt(v); break; }
      case 'save': g.ballSaveUntil = Math.max(g.ballSaveUntil, g.time + 20); sub = 'ball save 20 s'; break;
      case 'lock': this.lockLit = true; this.locksLit = Math.max(1, this.locksLit); sub = 'dimnik odprt'; break;
      case 'bonusx': g.mult = Math.min(6, g.mult + 1); sub = 'bonus ×' + g.mult; break;
      case 'pismo': this.lightLetter(true); sub = '✉ → desni orbit'; break;
      case 'zvoncek': this.zvoncek = { k: Math.max(2, g.time < this.zvoncek.until ? this.zvoncek.k : 1), until: g.time + CFG.zvoncekSek }; this.zvoncki++; sub = 'vse ×2 · 30 s'; break;
      case 'kickback': this.kickback = true; sub = 'kickback'; break;
      case 'jelka': this.treeLights = Math.min(8, this.treeLights + 3); sub = 'lučke ' + this.treeLights + '/9'; break;
      case 'extra': this.extraLit = true; sub = 'v nabiralniku'; break;
      case 'siba': sub = 'nič — za poredne :)'; break;
      case 'bozic': { const v = 2000000 * this.round; this.addScore(v, sa.x - 40, sa.y); sub = 'vsa vratca · +' + fmt(v); break; }
    }
    this.doorLog.push(prize.id);
    this.say('VRATCA ' + n, prize.ime + (sub ? ' · ' + sub : ''), PAL.violet, { anim: 'vratca', dur: 2.2, n, prize: prize.id });
    this.emit('mystery', { n, prize: prize.id });
    this.holes();
  }

  /* ---------------- Darilni multiball ---------------- */
  startMultiball() {
    const g = this.g;
    this.mbCount++;
    this.lockLit = false; this.locksLit = 0; this.addABallUsed = false; this.hurry = null;
    this.jackpotValue = CFG.jackpotZacetek + 250000 * (this.mbCount - 1);
    this.mb = { jp: { orbitL: true, rampL: true, rampR: true, orbitR: true }, superLit: false, jackpots: 0 };
    g.ballSaveUntil = g.time + CFG.multiballSaveSek;
    this.say('DARILNI MULTIBALL', 'rampi in orbita = JACKPOT', PAL.red, { anim: 'multiball', dur: 3 });
    this.emit('multiball', {});
    this.holes();
    g.after(0.6, () => g.releaseLock('vreca', 'all', 0.7));
    if (this.snow) g.after(2.8, () => this.zmesnjavaGo());
  }

  jackpot(id, x, y) {
    const g = this.g, v = this.jackpotValue;
    this.addScore(v, x, y, 10000);
    g.maxJackpot = Math.max(g.maxJackpot, v);
    this.mb.jp[id] = false;
    this.mb.jackpots++;
    this.jackpots++;
    this.jackpotValue += 100000;
    this.say(pick(NAPOVED.jackpot), fmt(v), PAL.red, { anim: 'jackpot', dur: 2.2 });
    this.emit('jackpot', { value: v, x, y });
    if (JP_SHOTS.every(s => !this.mb.jp[s])) {
      this.mb.superLit = true;
      g.after(2.2, () => { if (this.mb && this.mb.superLit) this.say('SUPER JACKPOT', 'prižgan → ' + SHOTS.center.toUpperCase(), PAL.gold); });
      this.emit('superLit', {});
    }
  }

  superJackpot() {
    const g = this.g;
    const v = Math.round(this.jackpotValue * 3 / 10000) * 10000;
    this.addScore(v, 282, 400, 25000);
    g.maxJackpot = Math.max(g.maxJackpot, v);
    this.superJackpots++;
    this.mb.superLit = false;
    for (const s of JP_SHOTS) this.mb.jp[s] = true;
    this.jackpotValue += 250000;
    this.say('SUPER JACKPOT', 'zvezda na jelki · ' + fmt(v), PAL.gold, { anim: 'jackpot', dur: 3 });
    this.emit('superJackpot', { value: v, x: 282, y: 300 });
  }

  endMultiball() {
    this.mb = null;
    this.say('KONEC MULTIBALLA', 'jackpot: ' + fmt(this.jackpotValue), PAL.red);
    this.emit('multiballEnd', {});
    this.holes();
  }

  /** merilec strelov: luknje zaprte, da mapa pokaže orbita (Pisma/Dimnik sta odprta luknja v istem strelu) */
  shotMapSetup() { this.letterLit = false; this.extraLit = false; this.lockLit = false; this.mysteryLit = false; this.kepaLit = false; this.holes(); }

  /* ---------------- vnos ---------------- */
  onFlipper(side) {
    const g = this.g;
    if (this.select) {
      const s = this.select, other = g.T.flippers.find(f => f.button === (side === 'L' ? 'R' : 'L') && f.py > 800);
      // oba flipperja hkrati = potrdi (premik prvega pritiska v zadnjih 0,3 s se razveljavi)
      if (other && other.pressed && s.t < CFG.izbiraSek + 0.9) {
        if (s.moved && g.time - s.moved.t < 0.3) s.idx = s.moved.prev;
        this.confirmSelect(); return;
      }
      s.moved = { t: g.time, prev: s.idx };
      s.idx = (s.idx + (side === 'L' ? s.opts.length - 1 : 1)) % s.opts.length;
      this.emit('selectMove', { idx: s.idx });
      return;
    }
    const waiting = g.balls.length === 1 && g.inPlunger(g.balls[0]) && this.skillArmed;
    if (waiting) this.skillLane = (this.skillLane + (side === 'L' ? 3 : 1)) % 4;
    else this.zvon = g.rotateLanes(this.zvon, side === 'L' ? -1 : 1);
  }

  /* ---------------- kickback »Sankač« v levem outlanu (Alu) ---------------- */
  ballTick(b) {
    const g = this.g;
    if (b.x < 55 && b.y > 880 && b.vy > 0 && this.kickback && !g.tilted && g.state === 'play') {
      b.x = 33; b.y = 900; b.vx = 0; b.vy = -2100; b.kickT = g.time;
      this.kickback = false;
      this.say('SANKAČ!', 'kickback · spinner ga spet napolni', PAL.green, { dur: 1.4, small: true });
      this.emit('kickback', { x: 37, y: 920 });
    }
    // super skill: žogica pristane na zgornjem flipperju
    if (this.superArmed && !this.superLanded && this.kepa) {
      const f = this.kepa, tx = f.px + Math.cos(f.angle) * f.len, ty = f.py + Math.sin(f.angle) * f.len;
      const t = Math.max(0, Math.min(1, ((b.x - f.px) * (tx - f.px) + (b.y - f.py) * (ty - f.py)) / (f.len * f.len)));
      if (Math.hypot(b.x - (f.px + (tx - f.px) * t), b.y - (f.py + (ty - f.py) * t)) < 26 && b.y < f.py + 10) {
        this.superLanded = g.time;
        g.setPost('post', false);
      }
    }
  }
  // ko žogica ob steni preleti vrh outlane vodila, jo usmeri poševno v igralno polje (kot Alu)
  substep() {
    const g = this.g;
    for (const b of g.balls) {
      if (b.kickT === undefined) continue;
      if (b.y < 672 && b.vy < 0) { b.vx = 1150; b.vy = -1750; b.kickT = undefined; }
      else if (g.time - b.kickT > 0.6) b.kickT = undefined;
    }
  }

  tick(dt) {
    const g = this.g;
    // dimnik: toplejši, ko je odprt (iskre, sij)
    const hot = (this.lockLit && !this.mb) || this.hurry || (this.mode && this.mode.def.id === 'dimniki') ? 0.55 : this.polnoc ? 0.8 : 0.12;
    this.heat += (hot - (this.heat || 0)) * Math.min(1, dt * 1.5);
    if (this.skillArmed && this.skillUntil === 0 && g.balls.some(b => !g.inPlunger(b) && b.y < 880)) this.skillUntil = g.time;
    if (this.skillArmed && this.skillUntil > 0 && g.time > this.skillUntil + 5) this.skillArmed = false;
    if (this.superArmed && (g.time > this.superUntil || (this.superLanded && g.time - this.superLanded > CFG.superSkillOkno))) {
      this.superArmed = false;
      g.setPost('post', false);
    }
    if (this.postT > 0) { this.postT -= dt; if (this.postT <= 0) g.setPost('post', false); }
    if (g.state === 'play' && !g.paused) {
      if (this.select) this.selectTick(dt);
      if (this.mode) this.modeTick(dt);
      if (this.wiz && this.wiz.running) { this.wiz.t -= dt; if (this.wiz.t <= 0) this.endMini(false); }
      if (this.hurry && g.time > this.hurry.until) this.hurry = null;
    }
    this.holes();
  }

  /* ---------------- vstavki ---------------- */
  lamps(set, t) {
    const g = this.g, mb = this.mb, P = PAL;
    const play = g.state === 'play' || g.state === 'bonus';
    const comboWin = play && t - g.lastMajorT < g.cfg.comboOkno;
    const nextCombo = s => comboWin && MAJOR.has(s);
    const modeT = this.modeTargets();
    const blink = Math.floor(t * 2.5);

    for (let i = 0; i < 4; i++) {
      const skill = this.skillArmed && this.skillLane === i && !this.superArmed;
      set('lane' + i, this.zvon[i] ? 1 : skill ? 3 : 0, skill ? P.white : this.zvoncek.until > t ? P.gold : null);
    }
    for (let k = 2; k <= 6; k++) set('mult' + k, g.mult >= k ? 1 : 0);

    // puščice: rdeča = jackpot · barva moža = način · bela = combo · zlata = Polnoč · snežna = Kepanje
    const arr = (shot, base) => {
      const id = ARROW[shot], c = [];
      if (this.polnoc && MAJOR.has(shot)) c.push(P.gold);
      if (this.novoLeto && MAJOR.has(shot)) c.push(P.gold);
      if (mb && mb.jp[shot]) c.push(P.red);
      if (this.snow && SNOW_JP.has(shot)) c.push(P.snow);
      if (modeT[shot]) c.push(modeT[shot]);
      const w = this.wiz;
      if (w && w.running && ((w.def.id === 'miklavzevo' && shot === 'drops') || (w.def.id === 'svetivecer' && isRamp(shot)) || (w.def.id === 'sprejem' && shot === 'center'))) c.push(w.color);
      if (c.length) { set(id, 3, c[blink % c.length]); return; }
      if (base) { set(id, base[0], base[1]); return; }
      if (nextCombo(shot)) set(id, 2, P.white);
      else set(id, 0, null);
    };
    arr('orbitL', !mb && this.hurry && play ? [3, P.green] : !mb && this.lockLit && play ? [2, P.green] : null);
    const multi = this.anyMulti();
    arr('orbitR', !multi && this.extraLit && play ? [2, P.orange] : !multi && this.kepaLit && play ? [2, P.snow]
      : !multi && this.mysteryLit && play ? [2, P.violet] : !multi && !this.mode && this.letterLit && play ? [2, P.silver]
        : mb && this.kepaLit && !this.zmesnjava ? [2, P.snow] : null);
    arr('rampL'); arr('rampR');
    arr('center', this.polnocLit && play ? [3, P.gold] : mb && mb.superLit ? [3, P.gold] : this.treeLights >= 8 && play ? [2, P.gold] : null);
    arr('drops', play && !this.lockLit && !mb && !this.mode && !this.wiz ? [2, P.miklavz] : mb && !this.addABallUsed ? [2, P.miklavz] : null);
    arr('kepa', this.superArmed ? [3, P.white] : null);

    for (const s of JP_SHOTS) {
      const k = s[0].toUpperCase() + s.slice(1);
      set('jp' + k, (mb && mb.jp[s]) || (this.snow && SNOW_JP.has(s)) ? 3 : 0, this.snow && SNOW_JP.has(s) && !(mb && mb.jp[s]) ? P.snow : null);
      set('cb' + k, nextCombo(s) ? 2 : 0);
    }
    set('superJ', (mb && mb.superLit) || this.polnocLit || this.polnoc ? 3 : 0);
    set('lockL', this.lockLit && !mb ? 3 : 0);
    set('pismo', this.letterLit && !mb && !this.mode ? 2 : this.select ? 3 : 0);
    set('extra', this.extraLit ? 3 : g.extraBalls > 0 ? 1 : 0);
    set('mystery', this.mysteryLit ? 2 : 0);
    for (let i = 0; i < 4; i++) set('svec' + i, this.venec[i] ? 1 : 0);
    const locked = g.T.byId.vreca.balls;
    for (let i = 0; i < 3; i++) set('vreca' + i, locked > i ? 1 : this.lockLit && locked === i ? 3 : 0);
    // jelka: lučke po napredku; med načinom Jelka napredek načina; Novoletni sprejem utripa; Polnoč odšteva
    const m = this.mode, jm = m && m.def.id === 'jelka';
    for (let i = 0; i < 9; i++) {
      let v;
      if (this.novoLeto) v = 3;
      else if (this.polnoc) v = i < this.polnoc.n - 1 ? 1 : 0;
      else if (this.wiz && this.wiz.def.id === 'sprejem') v = 3;
      else if (jm) v = m.prog > i ? (i === m.prog - 1 ? 3 : 1) : 2;
      else if (mb) v = 2;
      else v = this.treeLights > i ? 1 : 0;
      set('tree' + i, v);
    }
    set('star', this.novoLeto || (mb && mb.superLit) || this.polnocLit ? 3 : this.polnoc ? 2 : this.treeDone > 0 ? 1 : 0);
    // načini (vstavki nad bonus X): sveti = dokončan, utripa počasi = odigran, hitro = teče
    MODES.forEach((d, i) => {
      const run = m && m.def === d, st = this.modesPlayed[d.id];
      set('mode' + i, run ? 3 : st === 2 ? 1 : st ? 2 : 0, MOZJE[d.mož].barva);
    });
    MINIS.forEach((d, i) => {
      const run = this.wiz && this.wiz.def === d, st = this.minisPlayed[d.id];
      set('mini' + i, run ? 3 : st ? 1 : this.miniReady(d) ? 2 : 0, MOZJE[d.mož].barva);
    });
    set('kick', this.kickback && play ? 1 : 0);
    const saving = t < g.ballSaveUntil && g.state === 'play';
    set('save', saving ? (g.ballSaveUntil - t < 3 ? 3 : 2) : 0);
    set('spin', this.spinner.w > 2 ? 1 : 0);
    if (!(this.polnoc || this.snow || modeT.kepa || this.superArmed)) set('kepaL', nextCombo('kepa') ? 2 : this.kepaHits > 0 ? 1 : 0, P.white);
    for (let i = 0; i < 3; i++) {
      const jl = (mb && mb.jp.rampL) || modeT.rampL, jr = (mb && mb.jp.rampR) || modeT.rampR;
      set('rampLC' + i, jl ? 3 : comboWin ? 2 : 0, mb && mb.jp.rampL ? P.red : modeT.rampL || P.ice);
      set('rampRC' + i, jr ? 3 : comboWin ? 2 : 0, mb && mb.jp.rampR ? P.red : modeT.rampR || P.bozicek);
    }
    // parklji utripajo, dokler dimnik ni odprt (in med načinom Parklji ali Miklavževim)
    const dp = (!this.lockLit && !mb) || (m && m.def.id === 'parklji') || (this.wiz && this.wiz.def.id === 'miklavzevo');
    for (const d of g.T.drops) d.pulse = dp;
    for (const s of g.T.standups) s.lit = this.venec[s.data.idx];
  }

  /* ---------------- bonus ob koncu žogice (po postavkah) ---------------- */
  bonusLines() {
    const c = this.bc;
    return [
      ['RAMPE', c.rampe, 20000], ['ORBITI', c.orbiti, 15000], ['PARKLJI', c.parklji, 10000],
      ['SVEČE', c.svece, 15000], ['PISMA', c.pisma, 50000], ['COMBO', c.combo >= 2 ? c.combo : 0, 25000],
    ].filter(l => l[1] > 0).map(([n, k, v]) => [n, k, k * v]);
  }

  /* ---------------- DMD in paneli ---------------- */
  dmdIdle(s) {
    if (s.novoLeto) return { text: 'NOVO LETO ×2', gold: true };
    if (s.multiball) return { text: s.superLit ? 'SUPER JACKPOT!' : s.kepanje && s.darilni ? 'ZMEŠNJAVA' : s.kepanje ? 'KEPANJE' : 'MULTIBALL', gold: true };
    if (s.zvoncek > 0) return { text: 'ZVONČEK ×' + s.zvoncekK + ' ' + Math.ceil(s.zvoncek) + 'S', gold: true };
    if (s.hurry) return { text: 'HURRY ' + fmt(s.hurry) };
    if (s.combo >= 2) return { text: 'COMBO ×' + s.combo };
    if (s.polnocLit) return { text: 'POLNOČ → JELKA', gold: true };
    if (s.lockLit) return { text: 'LOCK ' + (s.locks + 1) };
    if (s.mult > 1) return { text: 'BONUS ×' + s.mult };
    return null;
  }
  summary() {
    const g = this.g, m = this.mode, w = this.wiz;
    const modeSum = m ? { i: m.i, id: m.def.id, name: m.def.ime, t: Math.max(0, m.running ? m.t : m.total), total: m.total, prog: m.prog, goal: m.goal,
      value: m.value, running: m.running, color: m.color, info: this.modeInfo(m) }
      : w ? { i: w.i, id: w.def.id, name: w.def.ime, t: Math.max(0, w.t), total: w.total, prog: w.hits, goal: 0, value: w.jp, running: w.running,
        color: w.color, info: 'JACKPOT ' + fmt(w.jp) + ' · ' + w.def.cilji.toUpperCase() } : null;
    const marks = [...MODES.map(d => this.modesPlayed[d.id] === 2 ? '✓' : this.modesPlayed[d.id] ? '½' : ''),
      ...MINIS.map(d => this.minisPlayed[d.id] === 2 ? '✓' : this.minisPlayed[d.id] ? '½' : '')];
    const lit = this.select || g.state !== 'play' ? [] : [...MODES.map(d => this.letterLit && !this.modesPlayed[d.id] && !this.polnocLit), ...MINIS.map(d => this.miniReady(d))];
    const zv = Math.max(0, this.zvoncek.until - g.time);
    return {
      locks: g.T.byId.vreca.balls, lockLit: this.lockLit, multiball: g.state === 'play' && this.isMulti(),
      darilni: !!this.mb, kepanje: !!this.snow, superLit: !!(this.mb && this.mb.superLit),
      jackpot: this.jackpotValue, jpLeft: this.mb ? JP_SHOTS.filter(s => this.mb.jp[s]).length : 0,
      letterLit: this.letterLit, rampsToLetter: this.rampsToLetter, extraLit: this.extraLit, ramps: this.ramps,
      kickback: this.kickback, treeLights: this.treeLights, venec: this.venec.filter(Boolean).length,
      skillArmed: this.skillArmed && g.ballWaiting(), superArmed: this.superArmed, mysteryLit: this.mysteryLit,
      mode: modeSum, modesDone: [...MODES.map(d => !!this.modesPlayed[d.id]), ...MINIS.map(d => !!this.minisPlayed[d.id])], modeMarks: marks, modeLitList: lit,
      select: this.select ? { idx: this.select.idx, t: Math.max(0, Math.min(CFG.izbiraSek, this.select.t)), intro: this.select.t > CFG.izbiraSek,
        opts: this.select.opts.map(o => ({ kind: o.kind, id: o.def.id, name: o.def.ime, man: o.def.mož, color: MOZJE[o.def.mož].barva, desc: o.def.opis })) } : null,
      wizard: !!(this.polnoc || this.novoLeto), wizardLit: this.polnocLit, polnoc: this.polnoc ? this.polnoc.n : null, polnocJp: this.polnoc ? this.polnoc.jp : 0,
      novoLeto: this.novoLeto, round: this.round, doors: this.doors, kepaHits: this.kepaHits, kepaLit: this.kepaLit,
      zvoncek: zv, zvoncekK: this.zvoncek.k, hurry: this.hurry ? this.hurryValue() : 0,
      minisPlayed: MINIS.filter(d => this.minisPlayed[d.id]).length,
      panelKey: [this.letterLit, this.extraLit, this.treeLights, this.venec.join(''), this.mb && this.mb.superLit, this.mb && JP_SHOTS.filter(x => this.mb.jp[x]).length,
        this.rampsToLetter, this.superArmed, this.doors, this.kepaHits, this.kepaLit, this.polnocLit, this.polnoc && this.polnoc.n, this.novoLeto,
        this.select && this.select.idx, Math.ceil(zv), this.hurry ? this.hurryValue() : 0, marks.join('')].join('|'),
    };
  }
  gameStats() {
    return { multiballs: this.mbCount, jackpots: this.jackpots, superJackpots: this.superJackpots, skills: this.skills,
      superSkills: this.superSkills, maxCombo: this.g.maxCombo, modes: this.modesStarted, modesCompleted: this.modesCompleted,
      minis: this.minisStarted, minisFull: this.minisFull, minisPlayed: Object.assign({}, this.minisEver), wizards: this.polnocs, srecno: this.srecno,
      letters: this.letters, doors: this.doors, kepanja: this.kepanja, zmesnjava: this.zmesnjava, veriga5: this.veriga5, veriga10: this.veriga10,
      zvoncki: this.zvoncki, hurries: this.hurries, rounds: this.round, modeLog: this.modeLog.slice() };
  }

  /* ---------------- razvojne bližnjice (?debug=1) ---------------- */
  /** žogico prestavi v nabiralnik in začne način / mini-wizard */
  debugStart(kind, id) {
    const g = this.g, sa = g.T.saucers.find(s => s.id === 'pisma');
    if (g.state !== 'play') return false;
    if (this.mode) this.endMode(false, true);
    if (this.wiz) this.endMini(true);
    this.select = null;
    let b = g.balls.find(x => !x.captured);
    if (!b) return false;
    b.x = sa.x; b.y = sa.y; b.vx = 0; b.vy = 0; b.layer = 0; b.captured = true; b.saucer = sa.id;
    for (const s of g.T.sensors) s.inside.delete(b.id);
    if (kind === 'mode') { const d = MODES.find(m => m.id === id); this.startMode(d, b, sa); }
    else { const d = MINIS.find(m => m.id === id); for (const m of MODES) if (m.mož === d.mož && !this.modesPlayed[m.id]) this.modesPlayed[m.id] = 2; this.startMini(d, b, sa); }
    return true;
  }
  debugActions() {
    return [
      ...MODES.map(d => ({ label: d.kratko, run: () => this.debugStart('mode', d.id) })),
      ...MINIS.map(d => ({ label: d.ime.split(' ')[0].slice(0, 9), run: () => this.debugStart('mini', d.id) })),
      { label: 'Polnoč prižgi', run: () => { for (const d of MODES) this.modesPlayed[d.id] = 2; for (const d of MINIS) this.minisPlayed[d.id] = 2; this.polnocLit = true; } },
      { label: 'Polnoč začni', run: () => { if (!this.anyMulti()) this.startPolnoc(); } },
      { label: 'Polnoč −3', run: () => { if (this.polnoc) for (let i = 0; i < 3 && this.polnoc; i++) this.polnocShot('rampL', 250, 430); } },
      { label: 'Kepanje', run: () => { this.kepaLit = true; this.holes(); } },
      { label: 'Lock ×2', run: () => { this.lockLit = true; this.locksLit = 3; this.holes(); } },
      { label: 'Vratca', run: () => this.openDoor(this.g.T.saucers.find(s => s.id === 'pisma')) },
      { label: 'Zvonček', run: () => this.startZvoncek(2) },
      { label: 'Pismo', run: () => this.lightLetter() },
      { label: 'Combo ×5', run: () => { this.g.combo = 4; this.g.lastMajorT = this.g.time; this.onMajor('rampL', 250, 430); } },
    ];
  }
}
