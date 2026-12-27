// LANE WARS — audio.js: zvoki iz WebAudio sinteze po orožjih in dobah, s skupno glasnostjo, omejitvijo hkratnih glasov in utišanjem (glasba pride v fazi 10).
const LOUD = 1.7, SMALL = 3.2;                       // skupna glasnost in dodatek kratkim zvokom (izmerjeno: vrhovi 0,1–0,5)
const VOICES = 14;                                    // hkratnih glasov; pomembni zvoki imajo prednost
/** Najmanjši razmik istega zvoka v ms, da gneča ne postane šum. */
const GAP = { udarec: 70, kamen: 80, skala: 120, puscica: 70, krogla: 80, bomba: 120, granata: 120, sled: 60, zarek: 80, mreza: 90, harpuna: 80, boom: 90, padec: 90, baza: 160, mocno: 110 };
// akord nove dobe: vsaka doba ima svojo barvo in lestvico
const CHORD = [[['triangle'], [147, 220, 294, 440]], [['triangle'], [196, 294, 392, 587]], [['sawtooth'], [220, 330, 440, 660]], [['square'], [196, 247, 392, 494]], [['sine'], [262, 392, 523, 988]]];

export function createAudio(muted = false) {
  let ac = null, out = null, hiss = null, live = 0, amp = 1;
  const last = {};
  function wake() {
    try {
      if (!ac) {
        ac = new (window.AudioContext || window.webkitAudioContext)();
        const comp = ac.createDynamicsCompressor(); comp.threshold.value = -20; comp.ratio.value = 6;
        out = ac.createGain(); out.gain.value = LOUD; out.connect(comp).connect(ac.destination);
        hiss = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      }
      if (ac.state === 'suspended') ac.resume();
    } catch { ac = null; }
  }
  function voice(src, dur, vol, delay, pan, mid) {
    const t = ac.currentTime + delay, g = ac.createGain(); live++;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol * amp, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    let n = src; if (mid) n = n.connect(mid); n = n.connect(g);
    if (pan && ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = pan; n = n.connect(p); }
    n.connect(out); src.start(t); src.stop(t + dur + 0.02); src.onended = () => { live--; g.disconnect(); };
  }
  const tone = (type, f0, f1, dur, vol, delay = 0, pan = 0) => { const o = ac.createOscillator(), t = ac.currentTime + delay; o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur); voice(o, dur, vol, delay, pan); };
  const noise = (type, f0, f1, dur, vol, delay = 0, pan = 0, q = 0.8) => { const s = ac.createBufferSource(), f = ac.createBiquadFilter(), t = ac.currentTime + delay; s.buffer = hiss; s.loop = true; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur); voice(s, dur, vol, delay, pan, f); };

  /* p = panorama, era = doba tistega, ki zvok povzroči */
  const SOUND = {
    udarec: (p, era) => { if (era === 0) { tone('triangle', 210, 90, 0.08, 0.16, 0, p); noise('lowpass', 900, 300, 0.05, 0.1, 0, p); } else if (era < 3) { tone('triangle', 1500 + 200 * Math.random(), 1100, 0.09, 0.045, 0, p); noise('bandpass', 3200, 1800, 0.06, 0.1, 0, p, 2); } else { tone('sawtooth', 520, 180, 0.12, 0.06, 0, p); tone('sine', 900, 300, 0.1, 0.05, 0, p); } },
    mocno: (p) => { tone('square', 320, 70, 0.12, 0.09, 0, p); noise('lowpass', 1800, 300, 0.1, 0.16, 0, p); },
    kamen: (p) => { noise('bandpass', 700, 1500, 0.12, 0.3, 0, p, 1.2); tone('sine', 420, 260, 0.07, 0.06, 0, p); },
    skala: (p) => { tone('triangle', 150, 70, 0.18, 0.14, 0, p); noise('lowpass', 500, 200, 0.16, 0.12, 0, p); },
    puscica: (p) => { tone('triangle', 420, 190, 0.06, 0.09, 0, p); noise('highpass', 2500, 5200, 0.12, 0.05, 0.02, p); },
    krogla: (p) => { noise('lowpass', 4200, 500, 0.13, 0.22, 0, p); tone('square', 190, 60, 0.07, 0.07, 0, p); },
    bomba: (p) => { tone('sine', 130, 38, 0.32, 0.3, 0, p); noise('lowpass', 1500, 160, 0.28, 0.24, 0, p); },
    granata: (p) => { tone('sine', 300, 110, 0.14, 0.12, 0, p); noise('lowpass', 900, 300, 0.1, 0.1, 0, p); },
    sled: (p) => { noise('bandpass', 2600, 900, 0.07, 0.16, 0, p, 0.7); tone('square', 240, 90, 0.04, 0.05, 0, p); },
    zarek: (p) => { tone('sawtooth', 1700, 380, 0.13, 0.05, 0, p); tone('sine', 2300, 700, 0.11, 0.05, 0, p); },
    mreza: (p) => { noise('bandpass', 500, 1300, 0.2, 0.22, 0, p, 0.9); tone('triangle', 260, 180, 0.08, 0.05, 0, p); },
    harpuna: (p) => { tone('triangle', 300, 110, 0.1, 0.13, 0, p); noise('highpass', 1800, 4200, 0.14, 0.07, 0.01, p); },
    boom: (p) => { tone('sine', 110, 34, 0.35, 0.26, 0, p); noise('lowpass', 1100, 110, 0.35, 0.26, 0, p); },
    padec: (p) => { tone('triangle', 260, 75, 0.17, 0.08, 0, p); noise('lowpass', 600, 180, 0.14, 0.09, 0.06, p); },
    baza: (p) => { tone('square', 92, 44, 0.2, 0.13, 0, p); noise('lowpass', 700, 150, 0.22, 0.2, 0, p); },
    nakup: () => { tone('triangle', 520, 640, 0.06, 0.09); tone('triangle', 780, 820, 0.08, 0.07, 0.05); },
    ne: () => tone('square', 170, 120, 0.1, 0.06),
    klik: () => tone('triangle', 620, 520, 0.04, 0.06),
    stolp: () => { for (const d of [0, 0.09, 0.18]) { tone('triangle', 330, 150, 0.06, 0.13, d); noise('lowpass', 1600, 500, 0.05, 0.1, d); } },
    prodaja: () => { for (const [i, f] of [660, 880, 1100].entries()) tone('triangle', f, f, 0.08, 0.07, i * 0.05); },
    elita: (p, era) => { const f = era < 3 ? 147 : 110; for (const [d, m] of [[0, 1], [0.2, 1.5]]) { tone('sawtooth', f * m, f * m * 0.98, 0.34, 0.09, d, p); tone('triangle', f * m * 2, f * m * 2, 0.34, 0.07, d, p); } },
    doba: (p, era) => { const [[type], notes] = CHORD[era]; notes.forEach((f, i) => { tone(type, f, f, 0.7 - i * 0.05, type === 'triangle' || type === 'sine' ? 0.12 : 0.05, i * 0.1); tone('sine', f / 2, f / 2, 0.6, 0.07, i * 0.1); }); noise('bandpass', 400, 4000, 0.7, 0.05); },
    alarm: () => { for (const d of [0, 0.24, 0.48]) tone('square', 660, 440, 0.18, 0.07, d); },
    zaostritev: () => { tone('sawtooth', 98, 98, 0.9, 0.1); tone('sawtooth', 104, 104, 0.9, 0.08); for (const d of [0, 0.3, 0.6]) tone('sine', 82, 40, 0.24, 0.3, d); },
    creda: () => { for (let i = 0; i < 16; i++) tone('sine', 95 + Math.random() * 30, 45, 0.11, 0.2, i * 0.11 + Math.random() * 0.03); tone('sawtooth', 160, 90, 0.6, 0.08); },
    olje: () => { noise('lowpass', 500, 2600, 0.7, 0.16); noise('highpass', 3000, 1800, 2.2, 0.07, 0.4); },
    salva: () => { for (const d of [0, 0.75, 1.5]) tone('sine', 1500, 420, 0.5, 0.05, d); },
    topnistvo: () => { for (let i = 0; i < 4; i++) tone('sine', 1250, 380, 0.45, 0.04, i * 0.5); noise('lowpass', 300, 900, 1.2, 0.1); },
    orbita: () => { tone('sawtooth', 70, 210, 2.6, 0.08); tone('sine', 420, 1260, 2.6, 0.06); noise('bandpass', 900, 3200, 2.6, 0.06); },
    zrusi: () => { tone('sine', 90, 26, 1.6, 0.34); noise('lowpass', 1300, 70, 1.8, 0.34); for (const d of [0.35, 0.8, 1.2]) noise('lowpass', 900, 120, 0.4, 0.24, d); },
    zmaga: () => { [262, 330, 392, 523, 659].forEach((f, i) => { tone('triangle', f, f, 0.6, 0.13, i * 0.13); tone('square', f / 2, f / 2, 0.4, 0.03, i * 0.13); }); },
    poraz: () => { [330, 277, 220, 165].forEach((f, i) => tone('triangle', f, f * 0.97, 0.55, 0.13, i * 0.22)); },
  };

  return {
    wake,
    get muted() { return muted; },
    set muted(v) { muted = v; if (out) out.gain.value = v ? 0 : LOUD; },
    get voices() { return live; },
    /** name iz SOUND; pan −1…1; pogosti zvoki (GAP) se v gneči preskočijo. */
    play(name, pan = 0, era = 0) {
      if (muted || !ac || ac.state !== 'running' || !SOUND[name]) return false;
      const now = performance.now(), gap = GAP[name];
      if (gap && (now - (last[name] || -1e9) < gap || live >= VOICES)) return false;
      last[name] = now; amp = gap || name === 'klik' || name === 'nakup' || name === 'ne' || name === 'alarm' ? SMALL : 1; SOUND[name](Math.max(-0.7, Math.min(0.7, pan)), era); return true;
    },
  };
}
