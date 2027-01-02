/* =====================================================================
   SMUČARSKI SKOKI — physics.js: deterministična 2D simulacija skoka.
   Brez DOM-a, brez Date/performance/Math.random, trigonometrija iz dmath.js.

   Skok je določen s: skakalnico, parametri (physics-params.json), zaletnim
   mestom, konfiguracijo vetra (seed) in zaporedjem vnosov po tickih.
   Vnos na tick: { btn: 0|1|2 (število pritisnjenih gumbov), pitch: popravek nagiba v stopinjah (korak 0,5°) }.
     zalet: skakalec se sam spusti v držo; OBA GUMBA HKRATI (btn 2) tik pred koncem mize = odriv. Noge se iztegujejo
            takeoff.lead sekund, zato je najboljši pritisk toliko pred robom; z mize gre skakalec šele na robu.
            Odriv je mogoč kjerkoli v zaletu: kdor skoči prezgodaj, pade nazaj na smučino in se zdrsi po skakalnici (fallen 'inrun').
            Gumba z zamikom (btn 1, nato 2) = neuravnotežen odriv (šibkejši, zibanje v levo in desno).
     let (fizika 9, po zgledu DSJ 4): telo in smuči sta ločena. s.lean = nagib telesa (gležnji → glava), s.pitch = smuči.
            Po odrivu se telo vrti naprej, konice smuči sunejo navzgor (vrh ~0,35 s) in se umirijo. pitch = nagib telesa
            (+ = nazaj, − = naprej). Smer leta se med letom obrača navzdol, telo pa ji samo sledi le delno (body.follow),
            zato mora igralec ves let počasi dodajati nagib naprej. Preveč naprej = zrak pritisne na smuči od zgoraj
            in skakalca prevrne; premalo = vzravna se in zavira.
            prvi pritisk = priprava na pristanek; oba gumba (btn 2) pred stikom = telemark, en gumb = dve nogi
   Tick 0 = štart z zaletnega mesta (čakanje na semafor je stvar igre).
   ===================================================================== */
import { DEG, sin, cos, atan2, hypot, clamp, lerp, table } from './dmath.js';
import { createWind } from './wind.js';

export const STEP = 1 / 120;
export const TPS = 120;
export const MAX_TICKS = 120 * 40;

const KMH = 3.6;

/** Kvantizacija vnosa (enako v igri, botu in ghostu). */
export const quantPitch = p => Math.round(clamp(p, -60, 80) * 2) / 2;

/**
 * Kakovost odriva iz napake tajminga (s; − = prezgodaj, + = prepozno).
 * @returns {{q:number, perfect:boolean, good:boolean}}
 */
export function takeoffQuality(err, T) {
  const a = Math.abs(err);
  if (a <= T.perfect) return { q: 1, perfect: true, good: true };
  const gd = T.goodDrop ?? 0.12;   // padec kakovosti v oknu »dobro«
  if (a <= T.good) return { q: 1 - gd * (a - T.perfect) / (T.good - T.perfect), perfect: false, good: true };
  const lim = err < 0 ? T.earlyLimit : T.lateLimit;
  const u = clamp((a - T.good) / (lim - T.good), 0, 1);
  return { q: lerp(1 - gd, T.minQ, u), perfect: false, good: false };
}

/** Kakovost telemarka iz časa med pritiskom in stikom. */
export function teleQuality(dt, L) {
  if (dt < L.teleMin) return 0;
  if (dt <= L.teleIdeal) return lerp(0.55, 1, (dt - L.teleMin) / (L.teleIdeal - L.teleMin));
  if (dt <= L.teleMax) return lerp(1, 0.55, (dt - L.teleIdeal) / (L.teleMax - L.teleIdeal));
  return clamp(0.55 - (dt - L.teleMax) * 0.8, 0.15, 0.55);
}

/**
 * Ustvari skok.
 * @param {{hill:Object, P:Object, gate:number, wind:Object, record?:number}} o
 *   record: vsakih koliko tickov shrani točko v sled (0 = brez sledi)
 */
export function createJump({ hill, P, gate, wind, record = 0, mods = null }) {
  // parametri skakalnice (hills/<id>.json → physics): gravity, airDensity, liftScale, noAir (brez zraka: ni vzgona,
  // upora ne vetra). Skakalnice brez bloka physics računajo natanko kot prej (iste vrednosti, isti vrstni red operacij).
  //   thermals: toplotni stebri (navpični sunki od spodaj na stalnih mestih, puščava).
  // mods (dnevni izziv): inrunMu = faktor trenja v smučini, gust = faktor sunkov vetra.
  const HP = hill.def?.physics || {};
  const PW = mods?.gust ? { ...P, wind: { ...P.wind, gustAmp: P.wind.gustAmp * mods.gust, vertical: P.wind.vertical * mods.gust } } : P;
  const W = createWind(HP.noAir ? { mode: 'off', seed: 0 } : wind, PW);
  const therm = HP.thermals ? x => { if (x <= 5) return 0; const u = Math.max(0, sin((x - 5) / 22 * Math.PI)), u2 = u * u; return HP.thermals * 1.6 * u2 * u2 * u2; } : null;
  const A = P.aero, B = P.body, L = P.landing, IR = P.inrun;
  // takeoffWindow: širša okna odriva (mala skakalnica: kratka miza pri majhni hitrosti, 0,1 s je le ~1 m);
  // < 1 (prave skakalnice): ožji okni »popoln« in »dober« — natančen odriv šteje več; meji za »prezgodaj« in »padeš z mize«
  // ostaneta (faktor ≥ 1 se obnaša natanko kot prej)
  const TW = HP.takeoffWindow, T0 = P.takeoff;
  const T = TW ? { ...T0, perfect: T0.perfect * TW, good: T0.good * TW, earlyLimit: T0.earlyLimit * Math.max(1, TW), lateLimit: T0.lateLimit * Math.max(1, TW) } : T0;
  const g = HP.gravity != null ? HP.gravity : P.g, m = P.mass;
  const rho = HP.noAir ? 0 : HP.airDensity != null ? P.rho * HP.airDensity : P.rho;
  const liftScale = HP.liftScale != null ? A.liftScale * HP.liftScale : A.liftScale;
  const vPush = HP.pushScale != null ? T.vPush * HP.pushScale : T.vPush;   // odriv (na Luni noge »nesejo« več)
  // pogoji dneva (dnevni izziv): mods.inrunMu = faktor trenja v smučini
  const mu = mods?.inrunMu ? IR.mu * mods.inrunMu : IR.mu;
  const windPts = [0.25, 0.45, 0.65, 0.85, 1.0].map(f => hill.landAt(hill.k * f).x);

  const s = {
    phase: 'inrun', tick: 0, gate,
    d: hill.gateD(gate), v: IR.startSpeed, crouch: 0,
    x: 0, y: 0, vx: 0, vy: 0, pitch: 0, omega: 0, alpha: 0, gamma: 0, speed: 0, hag: 0,
    target: B.startPitch, lean: B.crouchLean * DEG, skiOm: 0, ext: 0, push: null, hop: null, fallTick: -1, slid: 0, groundTh: 0, oneTick: -1, roll: 0, rollV: 0, gam0: 0, btn: 0, prevBtn: 2, gs: 0,   // prevBtn=2: štartni pritisk ni odriv
    tableSpeed: 0, edgeTick: -1, airTick: -1,
    takeoff: null, prep: null, landing: null, fallen: null,
    wobble: 0, flail: 0, flightTime: 0, maxHag: 0, windSamples: [], windIdx: 0,
    outS: 0, outV: 0, outTick: 0, dist: 0,
    lift: 0, drag: 0, torque: 0, vn: 0, wind: { h: 0, v: 0 },
    pos: { x: 0, y: 0 },
  };
  const p0 = hill.inrunAt(s.d);
  s.x = p0.x; s.y = p0.y; s.pitch = -p0.theta;
  const ev = [];
  const trace = [];

  /* ---------------- odriv */
  /** Zamik med gumboma (0 = hkrati … 1 = zelo narazen). */
  function asymmetry() {
    if (s.oneTick < 0) return 0;
    return clamp(((s.tick - s.oneTick) * STEP - T.syncFree) / (T.syncFull - T.syncFree), 0, 1);
  }
  /** Skakalec zapusti mizo (ali se odrine že v zraku). err: napaka glede na najboljši trenutek, asym: zamik gumbov. */
  function doTakeoff(err, asym = 0, rest = null) {
    const tq = takeoffQuality(err, T);
    const a = hill.alpha;
    const q = tq.q * (1 - T.syncLoss * asym);
    const push = rest ?? vPush * q;   // rest: preostala hitrost navzgor, če je skočil že v zaletu in je še v zraku
    s.vx += push * sin(a); s.vy += push * cos(a);
    const gam = atan2(s.vy, s.vx);
    s.gs = gam; s.gam0 = gam; s.gamma = gam;
    s.auto = gam / DEG + B.autoAlpha; s.target = s.auto;
    s.lean = (T.lean0 - a / DEG) * DEG;          // iztegnjeno telo, nagnjeno naprej glede na mizo
    s.pitch = -a; s.skiOm = 0;                   // smuči so še vzporedne z mizo
    s.omega = -(T.spin + (err > 0 ? T.spinLate * err : T.spinEarly * err)) * (0.7 + 0.3 * tq.q);   // prepozno = bolj čez smuči
    s.rollV = asym * T.syncRoll * (s.tick % 2 ? 1 : -1);
    s.takeoff = { err: Math.round(err * 1000) / 1000, q, perfect: tq.perfect && asym === 0, good: tq.good, asym: Math.round(asym * 100) / 100, tick: s.tick };
    s.ext = 1;
    s.phase = 'air'; s.airTick = s.tick;
    ev.push({ type: 'takeoff', ...s.takeoff });
  }

  /* ---------------- zalet */
  function stepInrun(inp) {
    const chord = inp.btn >= 2 && s.prevBtn < 2;   // oba gumba hkrati
    const tte = s.v > 0.1 ? s.d / s.v : 9;   // čas do roba
    if (chord && !s.push && s.tick > 30) s.push = { tick: s.tick, asym: asymmetry(), early: tte > T.earlyLimit + T.lead };
    if (s.fallen) return slideInrun();
    if (s.push) s.ext = clamp((s.tick - s.push.tick) * STEP / T.lead, 0, 1);
    s.crouch = s.push ? 1 - s.ext * 0.7 : clamp(s.crouch + IR.crouchRate * STEP, 0, 1);
    const pt = hill.inrunAt(s.d);
    const w = W.at(s.tick * STEP, pt.x).h * IR.windEffect;
    const cda = lerp(IR.cdaUp, IR.cdaCrouch, s.crouch);
    const vr = s.v + w;
    // prezgodnji odriv: ko so noge iztegnjene, ga dvigne s smučine; ko pade nazaj nanjo, je padec
    if (s.push?.early && s.ext >= 1) {
      if (!s.hop) s.hop = { h: 0, v: vPush * (1 - T.syncLoss * s.push.asym) };
      s.hop.v -= g * cos(pt.theta) * STEP; s.hop.h += s.hop.v * STEP;
      if (s.hop.h <= 0) { fallInrun(tte); return; }
    }
    const acc = g * sin(pt.theta) - (s.hop ? 0 : mu) * (g * cos(pt.theta) + s.v * s.v * pt.kappa) - 0.5 * rho * cda * vr * (vr < 0 ? -vr : vr) / m;
    s.v = Math.max(0, s.v + acc * STEP);
    s.d -= s.v * STEP;
    if (s.d <= 0) {
      const a = hill.alpha;
      s.tableSpeed = Math.round(s.v * KMH * 10) / 10;
      s.edgeTick = s.tick;
      s.x = 0; s.y = 0; s.vx = s.v * cos(a); s.vy = -s.v * sin(a);
      s.pitch = -a; s.omega = 0; s.skiOm = 0;
      if (s.hop) { s.x = s.hop.h * sin(a); s.y = s.hop.h * cos(a); doTakeoff(T.lead - (s.tick - s.push.tick) * STEP, s.push.asym, Math.max(-1, s.hop.v)); return; }
      if (s.push) { doTakeoff(T.lead - (s.tick - s.push.tick) * STEP, s.push.asym); return; }
      s.lean = B.crouchLean * DEG - a;
      s.phase = 'air'; s.airTick = s.tick;
      ev.push({ type: 'edge' });   // čez rob brez odriva: »padeš z mize«
      return;
    }
    const q = hill.inrunAt(s.d);
    const h = s.hop ? s.hop.h : 0;
    s.x = q.x + h * sin(q.theta); s.y = q.y + h * cos(q.theta); s.pitch = -q.theta;
    s.speed = s.v;
  }

  /** Padec v zaletu: odriv na sredini skakalnice. */
  function fallInrun(tte) {
    s.fallen = 'inrun'; s.fallTick = s.tick; s.hop = null;
    s.takeoff = { err: -Math.round(tte * 1000) / 1000, q: 0, perfect: false, good: false, asym: 0, tick: s.tick };
    ev.push({ type: 'crash', how: 'inrun' });
  }
  /** Drsenje po smučini do roba in čez; če se ustavi prej, je skok končan pri 0 m. */
  function slideInrun() {
    const pt = hill.inrunAt(s.d);
    s.v = Math.max(0, s.v + (g * sin(pt.theta) - IR.fallMu * g * cos(pt.theta)) * STEP);
    s.d -= s.v * STEP; s.speed = s.v; s.slid += s.v * STEP;
    if (s.d <= 0) {
      const a = hill.alpha;
      s.tableSpeed = Math.round(s.v * KMH * 10) / 10; s.edgeTick = s.tick; s.airTick = s.tick;
      s.x = 0; s.y = 0; s.vx = s.v * cos(a); s.vy = -s.v * sin(a); s.pitch = -a; s.lean = s.pitch; s.omega = 0; s.skiOm = 0;
      s.phase = 'air';
      ev.push({ type: 'edge' });
      return;
    }
    const q = hill.inrunAt(s.d);
    s.x = q.x; s.y = q.y; s.pitch = -q.theta;
    if (s.v < 0.3 && s.tick - s.fallTick > 60) {
      s.landing = { tick: s.tick, type: 'fall', hEq: 0, skiRel: 0, teleQ: 0, timing: null, dist: 0, windAvg: 0, x: s.x };
      s.phase = 'done';
      ev.push({ ...s.landing, kind: 'fall', type: 'land' }, { type: 'done' });
    }
  }

  /* ---------------- let */
  function stepAir(inp) {
    const pressed = inp.btn >= 1 && s.prevBtn === 0, chord = inp.btn >= 2 && s.prevBtn < 2;
    if (!s.takeoff) {
      const late = (s.tick - s.edgeTick) * STEP;
      if (chord) doTakeoff(T.lead + late, asymmetry());
      else if (late > T.lateLimit) doTakeoff(T.lateLimit * 2.5);
      if (s.takeoff) return;
    } else if (!s.prep && (pressed || chord) && !s.fallen) {
      s.prep = { tick: s.tick, type: 'press', clicks: chord ? 2 : 1 };
      ev.push({ type: 'prep' });
    } else if (chord && s.prep && s.prep.type === 'press' && s.prep.clicks === 1) {
      s.prep.clicks = 2;   // oba gumba = telemark
      ev.push({ type: 'tele' });
    } else if ((pressed || chord) && s.prep && s.prep.type === 'reflex') {
      s.prep.late = true;   // klik šele po refleksu: prepozno za telemark
    }

    const t = s.tick * STEP;
    let w = W.at(t, s.x);
    if (therm) w = { h: w.h, v: w.v + therm(s.x) };
    s.wind = w;
    // veter piha vzdolž pobočja (čelni ima zato tudi komponento navzgor) + navpični sunki
    const gw = hill.groundAt(s.x).theta;
    const rx = s.vx + w.h * cos(gw), ry = s.vy - w.h * sin(gw) * P.wind.updraft - w.v;
    const V = hypot(rx, ry) || 1e-6;
    const gam = atan2(ry, rx);
    const air = s.takeoff ? (s.tick - s.takeoff.tick) * STEP : 0;
    const prepU = s.prep ? clamp((s.tick - s.prep.tick) * STEP / L.prepTime, 0, 1) : 0;
    // napadna kota smuči in telesa (telo prišteto na smuči: v letalni drži sta enaka); s.alpha = povprečje
    const aS = s.pitch - gam, aB = lerp(s.lean - B.bodySki * DEG - gam, aS, prepU);
    const alpha = (aS + aB) / 2;
    s.alpha = alpha; s.gamma = gam; s.speed = V;
    // nagib telesa: samodejno sledi smeri leta le delno, ostalo je igralčevo (vse v »kotu smuči« v stopinjah)
    if (s.takeoff) {
      s.gs += (gam - s.gs) * Math.min(1, STEP / B.autoLag);
      s.auto = (s.gam0 + (s.gs - s.gam0) * B.follow) / DEG + B.autoAlpha;
      s.target = clamp(s.auto + inp.pitch, B.pitchMin, B.pitchMax);
    }
    const ad = alpha / DEG;
    const q = 0.5 * rho * V * V;
    let lm = s.takeoff ? lerp(A.openStart, 1, clamp(air / A.openTime, 0, 1)) : 0.5, dm = 1;
    if (s.prep) {
      lm *= lerp(1, L.prepLift, prepU); dm *= lerp(1, L.prepDrag, prepU);
    }
    if (s.fallen) { lm = 0.1; dm = 1.6; }
    // zibanje (neuravnotežen odriv): dušeno nihanje, ki jemlje vzgon
    s.rollV += (-B.rollK * s.roll - B.rollC * s.rollV) * STEP; s.roll += s.rollV * STEP;
    lm *= 1 - Math.min(0.3, Math.abs(s.roll) * B.rollLift);
    const dS = aS / DEG, dB = aB / DEG, mix = (t, k) => table(t, dS) * k + table(t, dB) * (1 - k);
    const Lf = q * mix(A.lift, A.skiShare) * liftScale * lm;
    const Df = q * mix(A.drag, A.skiShare) * A.dragScale * dm;
    s.lift = Lf; s.drag = Df;
    const ax = (Lf * (-ry / V) + Df * (-rx / V)) / m;
    const ay = (Lf * (rx / V) - Df * (ry / V)) / m - g;

    // telo: zračni navor ga potiska stran od ravnotežja, mišice (omejen navor) ga držijo na ciljnem nagibu
    const gr = hill.groundAt(s.x);
    const Ma = q * table(A.moment, ad) * A.momentScale * (s.fallen ? 0 : 1);
    s.torque = Ma;
    if (s.fallen) {
      // prevračanje: vrtenje se nadaljuje proti zmerni hitrosti, telo in smuči skupaj
      const w1 = s.fallen === 'back' ? 2.6 : s.fallen === 'inrun' ? -0.5 : -3;
      s.omega += (w1 - s.omega) * Math.min(1, STEP * 5);
      s.skiOm = s.omega;
    } else if (s.prep) {
      // priprava na pristanek: smuči se poravnajo s pobočjem (omejena hitrost vrtenja), telo se vzravna
      // (fizika 9) smuči ostanejo v letalni drži do skiDrop sekund pred stikom, nato se hitro položijo na sneg
      const ttc = s.vn > 0.1 ? s.hag / s.vn : 9;
      if (ttc < L.skiDrop || s.prep.drop) { s.prep.drop = true; s.skiOm = clamp((-gr.theta + L.prepPitch * DEG - s.pitch) / 0.04, -L.skiRate, L.skiRate); }
      else s.skiOm *= 0.9;
      s.omega = clamp((-gr.theta + L.prepLean * DEG - s.lean) / 0.12, -L.prepRate, L.prepRate);
    } else if (s.takeoff) {
      const hold = lerp(B.holdStart, 1, clamp(air / B.holdTime, 0, 1));   // takoj po odrivu telo nosi še vrtenje odriva
      const Mc = clamp(B.kp * hold * ((s.target + B.bodySki) * DEG - s.lean) - B.kd * s.omega, -B.maxTorque, B.maxTorque);
      s.omega += (Ma + Mc) / B.inertia * STEP;
      // smuči: gležnji jih vlečejo k telesu (moč raste), zrak pod njimi jih dviga, zrak od zgoraj tišči konice dol
      const grip = lerp(B.ankleStart, 1, clamp(air / B.ankleTime, 0, 1));
      const press = q / 400 * (clamp(dS, -25, 30) - (rho ? B.skiTrim : 0)) * DEG;
      s.skiOm += (B.ankleK * grip * (s.lean - B.bodySki * DEG - s.pitch) + B.skiAir * press - B.ankleC * s.skiOm) * STEP;
    }
    s.pitch += s.skiOm * STEP;
    s.lean += s.omega * STEP;

    s.vx += ax * STEP; s.vy += ay * STEP;
    s.x += s.vx * STEP; s.y += s.vy * STEP;

    // statistika leta (za sodnike)
    if (s.takeoff && !s.prep && !s.fallen && air > J0) {
      s.wobble += s.omega * s.omega * STEP;
      if (Math.abs(Ma) > B.maxTorque * 0.8) s.flail += STEP;
    }
    if (s.takeoff) s.flightTime += STEP;
    const g2 = hill.groundAt(s.x);
    s.hag = s.y - g2.y; s.groundTh = g2.theta;
    if (s.hag > s.maxHag) s.maxHag = s.hag;
    while (s.windIdx < windPts.length && s.x >= windPts[s.windIdx]) { s.windSamples.push(w.h); s.windIdx++; }

    // padec v zraku: na nos ali nazaj
    if (s.takeoff && !s.fallen && !s.prep && air > 0.2) {
      if (ad < B.noseCrash || s.lean < B.bodySki * DEG - Math.PI / 2) { s.fallen = 'nose'; ev.push({ type: 'crash', how: 'nose' }); }
      else if (ad > B.backCrash) { s.fallen = 'back'; ev.push({ type: 'crash', how: 'back' }); }
    }
    // refleks: brez priprave tik pred tlemi skakalec sam začne pristajati (prepozno)
    s.vn = -s.vy + s.vx * slope(g2.theta);   // hitrost približevanja tlom
    if (s.takeoff && !s.prep && !s.fallen && s.vn > 0.1 && s.hag / s.vn < L.reflex) {
      s.prep = { tick: s.tick, type: 'reflex' }; ev.push({ type: 'reflex' });
    }
    if (s.hag <= 0 && s.x > -hill.tableLen) land(inp, g2);
  }

  const J0 = P.judges.settle;   // s po odrivu, ko sodniki začnejo gledati mirnost leta
  const slope = th => -sin(th) / cos(th);   // dy/dx tal (negativno navzdol)

  /* ---------------- pristanek */
  function land(inp, gr) {
    const th = gr.theta;
    const nx = sin(th), ny = cos(th);
    const vn = -(s.vx * nx + s.vy * ny);
    const hEq = vn > 0 ? vn * vn / (2 * P.g) : 0;   // meje pristanka v »zemeljskih« metrih (tudi na Luni)
    const skiRel = (s.pitch + th) / DEG;
    const sLand = Math.max(0, gr.s);
    const dist = Math.floor(sLand * 2) / 2;
    let type, teleQ = 0, timing = null, lateTele = 0;
    if (s.fallen) type = 'fall';
    else {
      // paramsVersion 7: brez klika (le refleks tik pred tlemi) ali klik šele po refleksu (prepozno) = PADEC
      if (!s.prep || s.prep.type === 'reflex') type = 'fall';
      else {
        timing = (s.tick - s.prep.tick) * STEP;
        if (s.prep.clicks >= 2) {
          teleQ = teleQuality(timing, L);
          type = 'tele';
        } else type = 'two';
        // prepozen klik: telemarka ni več mogoče narediti → pristanek na obe nogi; skrajno pozen (< lateTouch) = padec
        if (timing < L.teleMin) { if (timing < (L.lateTouch ?? L.teleMin * 0.6)) lateTele = 2; else { type = 'two'; teleQ = 0; } }
      }
      // letalnice (paramsVersion 6): za HS se doskočišče izravna, udarec hitro raste — večja toleranca, da je čist pristanek
      // mogoč do ~HS + 10 (rekordne daljave), dlje dotik, nato padec
      const fly = hill.def?.size === 'letalnica' ? (L.flyFactor ?? 1) : 1;
      const lim = (type === 'tele' ? L.hTele : type === 'two' ? L.hTwo : L.hNone) * fly;
      const ar = Math.abs(skiRel);
      if (type === 'fall') { /* brez priprave: padec ne glede na udarec */ }
      else if (hEq > lim * L.touchMargin || ar > L.pitchTouch || lateTele === 2) type = 'fall';
      else if (hEq > lim || ar > L.pitchOk || lateTele === 1) type = 'touch';
    }
    const wind = s.windSamples.slice();
    while (wind.length < windPts.length) wind.push(s.wind.h);
    const windAvg = Math.round(wind.reduce((a, b) => a + b, 0) / wind.length * 100) / 100;
    s.landing = { tick: s.tick, type, hEq: Math.round(hEq * 100) / 100, skiRel: Math.round(skiRel * 10) / 10, teleQ, timing, dist, windAvg, x: s.x };
    s.dist = dist;
    if (type === 'fall' && !s.fallen) s.fallen = 'land';
    if (s.fallen) { const w = (s.pitch + th) / (2 * Math.PI); s.pitch -= Math.round(w) * 2 * Math.PI; s.landSlid = s.slid; }   // cele obrate odštej, da se ne odvrti nazaj
    s.phase = 'out';
    s.outS = sLand;
    s.outV = s.vx * cos(th) - s.vy * sin(th);
    s.outTick = s.tick;
    s.y = gr.y;
    ev.push({ ...s.landing, kind: type, type: 'land' });
  }

  /* ---------------- iztek */
  function stepOut() {
    const pt = hill.landAt(s.outS);
    const mu = s.fallen ? L.fallMu : L.outrunMu;
    const acc = g * sin(pt.theta) - mu * g * cos(pt.theta) - 0.5 * rho * 0.5 * s.outV * s.outV / m;
    s.outV = Math.max(0, s.outV + acc * STEP);
    s.outS += s.outV * STEP;
    if (s.fallen) s.slid += s.outV * STEP;
    const q = hill.landAt(s.outS);
    s.x = q.x; s.y = q.y; s.groundTh = q.theta;
    const tgt = -q.theta + (s.fallen ? 0 : 0);
    s.pitch += (tgt - s.pitch) * (s.fallen ? 0.05 : 0.25);
    s.lean = s.pitch + L.prepLean * DEG;
    s.speed = s.outV;
    if ((s.tick - s.outTick) * STEP >= L.outrunTime || (s.outV < 0.5 && s.tick - s.outTick > 60)) { s.phase = 'done'; ev.push({ type: 'done' }); }
  }

  return {
    s, hill, P, wind: W, trace, ev,
    get done() { return s.phase === 'done'; },
    /** En tick simulacije. */
    step(inp) {
      if (s.phase === 'done') return;
      s.btn = inp.btn >= 2 ? 2 : inp.btn ? 1 : 0;
      if (s.btn === 0) s.oneTick = -1; else if (s.btn === 1 && s.oneTick < 0) s.oneTick = s.tick;   // kdaj je bil pritisnjen prvi gumb
      if (s.phase === 'inrun') stepInrun(inp);
      else if (s.phase === 'air') stepAir(inp);
      else if (s.phase === 'out') stepOut();
      s.prevBtn = s.btn;
      if (record && s.tick % record === 0) {
        trace.push([s.tick, s.x, s.y, s.phase === 'air' ? s.alpha / DEG : 0, s.speed, s.phase === 'air' ? s.hag : 0, s.target, s.btn, s.pitch / DEG]);
      }
      s.tick++;
      if (s.tick > MAX_TICKS && s.phase !== 'done') { s.phase = 'done'; ev.push({ type: 'done' }); }
    },
  };
}

/**
 * Celoten skok iz funkcije vnosov (za teste, bote in ghoste).
 * @param {Object} o kot createJump + input: (state, tick) => {btn, pitch}
 */
export function simulate(o) {
  const J = createJump(o);
  while (!J.done) { const inp = o.input(J.s, J.s.tick); J.step(inp); J.ev.length = 0; }
  return J;
}

/**
 * Akumulator fiksnega koraka: advance(dt, onTick) pokliče onTick tolikokrat, kolikor tickov je minilo.
 * Vrne delež do naslednjega ticka (za interpolacijo izrisa). Največ 30 tickov na klic (po pavzi ne »dohiteva«).
 */
export function makeClock() {
  let acc = 0;
  return {
    advance(dt, onTick) {
      acc += Math.min(dt, 0.25);
      let n = 0;
      while (acc >= STEP && n < 30) { acc -= STEP; onTick(); n++; }
      if (n >= 30) acc = 0;
      return acc / STEP;
    },
    reset() { acc = 0; },
  };
}
