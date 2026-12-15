/* =====================================================================
   ALU OBRAMBA — audio.js: učinki (Kenney OGG v sounds/, CC0) z rezervno sintezo
   in glasbena zanka iz WebAudio (bas na takt, kovinski klink na dobo, ob velikem
   valu hitrejša). Glasnosti: glasba in učinki ločeno (nastavitve igre).
   ===================================================================== */
const FILES = ['zadetek1', 'zadetek2', 'tresk', 'ploscevina', 'oprema', 'griz', 'udarec', 'pok', 'postavi', 'izbira', 'poberi', 'napaka', 'odstrani', 'klik', 'poraz', 'val', 'zmaga', 'nov', 'led', 'zaboj', 'kegelj', 'sef', 'voda'];
/** Motivi hal: bas in melodija (polton od A1, 16 korakov = 2 takta; v basu -1 in v melodiji 0 = premor),
    up = premiki akorda po taktih, step = dolžina koraka, lead = barva melodije. */
const SONGS = {
  1: { bass: [0, -1, 0, -1, 3, -1, 0, -1, 5, -1, 5, -1, 3, -1, -2, -1], lead: [12, 0, 15, 0, 0, 19, 0, 17, 0, 15, 0, 12, 0, 0, 10, 0], up: [0, 0, -4, -2], step: 0.155, wave: 'square' },
  2: { bass: [0, -1, -1, 0, -1, -1, 3, -1, 2, -1, -1, 2, -1, -1, -2, -1], lead: [12, 0, 0, 15, 0, 0, 14, 0, 0, 12, 0, 0, 7, 0, 10, 0], up: [0, -4, 0, -5], step: 0.168, wave: 'triangle' },
  3: { bass: [0, -1, 7, -1, 12, -1, 7, -1, 5, -1, 12, -1, 9, -1, 5, -1], lead: [24, 0, 19, 21, 0, 19, 0, 16, 0, 19, 0, 24, 0, 21, 0, 0], up: [0, 5, 0, -2], step: 0.16, wave: 'sine' },
  4: { bass: [0, -1, -1, -1, 1, -1, 0, -1, -1, -1, 6, -1, 5, -1, 1, -1], lead: [12, 0, 13, 0, 0, 0, 18, 0, 17, 0, 0, 13, 0, 12, 0, 0], up: [0, 0, 1, -2], step: 0.18, wave: 'triangle' },
  5: { bass: [0, -1, 0, 7, -1, 7, 0, -1, 3, -1, 3, 10, -1, 10, 5, -1], lead: [19, 0, 17, 15, 0, 12, 0, 15, 0, 17, 0, 22, 0, 19, 0, 17], up: [0, 3, -4, -2], step: 0.148, wave: 'square' },
  sef: { bass: [0, 0, -1, 0, 1, -1, 0, 0, -1, 0, 6, -1, 5, -1, 1, -1], lead: [12, 0, 0, 13, 0, 18, 0, 17, 12, 0, 0, 13, 0, 6, 0, 0], up: [0, 0, 3, 1], step: 0.128, wave: 'sawtooth' },
};

export class Audio {
  /** @param {{music:number, sfx:number, mute:boolean}} set */
  constructor(set) { this.set = set; this.ctx = null; this.buf = {}; this.last = {}; this.fast = false; this.playing = false; this.song = SONGS[1]; }
  /** Motiv hale (1–5) ali 'sef'. */
  hall(id) { this.song = SONGS[id] || SONGS[1]; }

  /** Ustvari kontekst ob prvi interakciji. */
  unlock() {
    if (this.ctx) { if (this.ctx.state === 'suspended' && !document.hidden) this.ctx.resume(); return; }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      const c = this.ctx = new AC();
      this.sfx = c.createGain(); this.mus = c.createGain();
      this.sfx.connect(c.destination); this.mus.connect(c.destination);
      const n = c.sampleRate * 0.5;
      this.noiseBuf = c.createBuffer(1, n, c.sampleRate);
      const d = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
      this.apply();
      for (const f of FILES) this.fetchSound(f);
    } catch { this.ctx = null; }
  }
  async fetchSound(f) {
    try {
      const r = await fetch(new URL(`sounds/${f}.ogg`, import.meta.url));
      if (r.ok) this.buf[f] = await this.ctx.decodeAudioData(await r.arrayBuffer());
    } catch { /* ostane sinteza */ }
  }
  apply() {
    if (!this.ctx) return;
    this.sfx.gain.value = this.set.mute ? 0 : this.set.sfx;
    this.mus.gain.value = this.set.mute ? 0 : this.set.music * 0.5;
  }

  _ok(key, gap) {
    if (!this.ctx || this.set.mute || !this.set.sfx) return false;
    const t = performance.now();
    if (t - (this.last[key] || -1e9) < gap) return false;
    this.last[key] = t;
    return true;
  }
  /** Predvajaj datoteko; če je ni, rezervno sintezo. */
  play(f, { vol = 0.5, gap = 40, rate = 1, alt = null } = {}) {
    if (!this._ok(f, gap)) return;
    const b = this.buf[f];
    if (!b) { alt?.(); return; }
    const s = this.ctx.createBufferSource(), g = this.ctx.createGain();
    s.buffer = b; s.playbackRate.value = rate * (0.95 + Math.random() * 0.1); g.gain.value = vol;
    s.connect(g); g.connect(this.sfx); s.start();
  }
  _tone(f, dur, { type = 'sine', vol = 0.2, slide = 0, at = 0, out = this.sfx } = {}) {
    const c = this.ctx, t = at || c.currentTime, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, f * slide), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + 0.02);
  }
  _noise(dur, { vol = 0.2, freq = 1200, q = 1, at = 0, out = this.sfx } = {}) {
    const c = this.ctx, t = at || c.currentTime, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.noiseBuf; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(out); s.start(t); s.stop(t + dur + 0.02);
  }

  /* ---------------------------------------------------------- glasba */

  music(on) {
    if (on === this.playing) return;
    this.playing = on;
    clearInterval(this.timer);
    if (!on || !this.ctx) { if (!this.ctx) this.playing = false; return; }
    this.i = 0; this.next = this.ctx.currentTime + 0.1;
    this.timer = setInterval(() => this.schedule(), 60);
  }
  schedule() {
    const c = this.ctx;
    if (c.state !== 'running') return;
    if (this.next < c.currentTime - 0.3) this.next = c.currentTime + 0.05;
    while (this.next < c.currentTime + 0.18) {
      const k = this.i % 16, bar = Math.floor(this.i / 16), t = this.next, hz = n => 55 * Math.pow(2, n / 12), out = this.mus, { bass: BASS, lead: LEAD, up: U, wave } = this.song;
      const up = U[bar % 4];
      if (this.set.music > 0 && !this.set.mute) {
        if (BASS[k] !== -1) this._tone(hz(BASS[k] + up), 0.2, { type: 'triangle', vol: 0.5, at: t, out });
        if (k % 4 === 0) this._noise(0.06, { vol: 0.35, freq: 130, q: 0.8, at: t, out });                         // boben stroja
        if (k % 4 === 2) { this._tone(2093, 0.07, { type: 'square', vol: 0.045, slide: 0.98, at: t, out }); this._tone(3136, 0.11, { vol: 0.05, at: t, out }); }   // klink
        if (this.fast && k % 2 === 1) this._noise(0.03, { vol: 0.12, freq: 6000, q: 2, at: t, out });
        if (LEAD[k] && bar % 4 > 1) this._tone(hz(LEAD[k] + 12 + up), 0.16, { type: wave, vol: wave === 'square' ? 0.06 : wave === 'sawtooth' ? 0.05 : 0.13, at: t, out });
      }
      this.next += this.song.step * (this.fast ? 0.76 : 1);
      this.i++;
    }
  }

  /* ---------------------------------------------------------- učinki */

  click() { this.play('klik', { vol: 0.4, alt: () => this._tone(880, 0.04, { type: 'square', vol: 0.05 }) }); }
  select() { this.play('izbira', { vol: 0.4, alt: () => this._tone(620, 0.06, { type: 'triangle', vol: 0.12 }) }); }
  error() { this.play('napaka', { vol: 0.35, gap: 200, alt: () => this._tone(170, 0.14, { type: 'square', vol: 0.08 }) }); }
  unlockUnit() { this.play('nov', { vol: 0.6, alt: () => [523, 784].forEach((f, i) => this._tone(f, 0.2, { type: 'triangle', vol: 0.15, at: this.ctx.currentTime + i * 0.12 })) }); }

  events(evs) {
    if (!this.ctx || this.set.mute) return;
    const now = () => this.ctx.currentTime;
    for (const e of evs) switch (e.t) {
      case 'strel': if (this._ok('strel', 70)) { if (e.u === 'ventilator') this._noise(0.09, { vol: 0.06, freq: 2600, q: 1.5 }); else this._tone(300 + Math.random() * 50, 0.05, { type: 'square', vol: 0.035, slide: 0.5 }); } break;
      case 'zadetek':
        if (e.gear && e.gear !== 'kramp') this.play(Math.random() < 0.5 ? 'zadetek1' : 'zadetek2', { vol: 0.22, gap: 60, alt: () => this._noise(0.05, { vol: 0.1, freq: 2400, q: 4 }) });
        else this.play('tresk', { vol: 0.3, gap: 60, alt: () => this._noise(0.06, { vol: 0.12, freq: 500 }) });
        break;
      case 'postavljen': this.play('postavi', { vol: 0.6, alt: () => this._noise(0.1, { vol: 0.25, freq: 400 }) }); break;
      case 'odstranjen': this.play('odstrani', { vol: 0.5, alt: () => this._tone(300, 0.1, { slide: 0.5 }) }); break;
      case 'pobran': this.play('poberi', { vol: 0.28, rate: e.kind === 'vijak' ? 1.4 : 1.15, alt: () => this._tone(1200, 0.08, { vol: 0.12, slide: 1.5 }) }); break;
      case 'oprema': this.play('oprema', { vol: 0.5, alt: () => this._noise(0.2, { vol: 0.25, freq: 1600, q: 5 }) }); break;
      case 'griz': this.play('griz', { vol: 0.13, gap: 180, rate: 1.2, alt: () => this._noise(0.05, { vol: 0.08, freq: 900 }) }); break;
      case 'unicen': this.play('ploscevina', { vol: 0.6, alt: () => this._noise(0.25, { vol: 0.3, freq: 700 }) }); break;
      case 'pok': case 'kalup': this.play('pok', { vol: 0.9 }); this._noise(0.5, { vol: 0.5, freq: 180, q: 0.6 }); this._tone(80, 0.45, { vol: 0.4, slide: 0.4 }); break;
      case 'udarec': this.play('udarec', { vol: 0.8, alt: () => this._noise(0.3, { vol: 0.4, freq: 250 }) }); break;
      case 'rez': this.play('udarec', { vol: 0.5, rate: 1.7, alt: () => this._noise(0.1, { vol: 0.3, freq: 3000, q: 3 }) }); break;
      case 'plamen': if (this._ok('plamen', 120)) this._noise(0.28, { vol: 0.12, freq: 900, q: 0.7 }); break;
      case 'magnet': if (this._ok('magnet', 120)) this._tone(140, 0.3, { type: 'sawtooth', vol: 0.07, slide: 3 }); break;
      case 'mraz': if (this._ok('mraz', 150)) this._tone(1800, 0.12, { vol: 0.04, slide: 1.4 }); break;
      case 'kislina': if (this._ok('kislina', 150)) this._noise(0.2, { vol: 0.1, freq: 3400, q: 1 }); break;
      case 'skok': if (this._ok('skok', 150)) this._tone(280, 0.3, { type: 'triangle', vol: 0.15, slide: 2.4 }); break;
      case 'odboj': this.play('ploscevina', { vol: 0.7 }); break;
      case 'smrt': if (this._ok('smrt', 60)) this._noise(0.22, { vol: 0.13, freq: 420, q: 0.8 }); break;
      case 'vilicar': if (this._ok('vilicar', 100)) { this._tone(520, 0.12, { type: 'square', vol: 0.1 }); this._tone(520, 0.2, { type: 'square', vol: 0.1, at: now() + 0.18 }); this._tone(70, 1.1, { type: 'sawtooth', vol: 0.14, slide: 1.8 }); } break;
      case 'kopac': if (this._ok('kopac', 200)) this._noise(0.5, { vol: 0.25, freq: 200 }); break;
      case 'velikval': this.play('val', { vol: 0.7, alt: () => [220, 220, 330].forEach((f, i) => this._tone(f, 0.2, { type: 'sawtooth', vol: 0.12, at: now() + i * 0.22 })) }); this.fast = true; break;
      case 'val': this.fast = !!e.big; break;
      case 'iskra': if (this._ok('iskra', 80)) { this._noise(0.16, { vol: 0.16, freq: 5200, q: 2 }); this._tone(900, 0.12, { type: 'sawtooth', vol: 0.05, slide: 0.3 }); } break;
      case 'zmrzal': this.play('led', { vol: 0.8, rate: 0.8, alt: () => this._tone(2400, 0.5, { vol: 0.12, slide: 0.5 }) }); this._noise(0.9, { vol: 0.2, freq: 5200, q: 0.7 }); break;
      case 'posesan': this._noise(1.2, { vol: 0.35, freq: 700, q: 0.8 }); this._tone(90, 1.1, { type: 'sawtooth', vol: 0.12, slide: 3.4 }); break;
      case 'srk': this.play('voda', { vol: 0.9, rate: 0.7 }); this._tone(420, 0.5, { vol: 0.2, slide: 0.2 }); break;
      case 'plusk': case 'potop': this.play('voda', { vol: 0.2, gap: 260, rate: 1.2, alt: () => this._noise(0.12, { vol: 0.07, freq: 1500 }) }); break;
      case 'pristal': this.play(e.k === 'talina' ? 'udarec' : 'ploscevina', { vol: e.hit ? 0.35 : 0.18, gap: 70, rate: e.k === 'kovica' ? 1.9 : 1.2, alt: () => this._noise(0.1, { vol: 0.2, freq: 800 }) }); break;
      case 'odbit': this.play('zadetek1', { vol: 0.35, gap: 70, rate: 1.5 }); break;
      case 'balon': if (this._ok('balon', 80)) { this._noise(0.07, { vol: 0.4, freq: 2600, q: 0.6 }); this._tone(700, 0.35, { vol: 0.08, slide: 0.3 }); } break;
      case 'pisk': if (this._ok('pisk', 200)) { this._tone(2300, 0.16, { type: 'square', vol: 0.06 }); this._tone(2300, 0.4, { type: 'square', vol: 0.06, at: now() + 0.2 }); } break;
      case 'kegelj': this.play('kegelj', { vol: 0.8, gap: 40, rate: 1 + Math.min(6, e.n) * 0.08, alt: () => this._noise(0.1, { vol: 0.35, freq: 900, q: 2 }) }); break;
      case 'kolut': if (this._ok('kolut', 100)) this._noise(0.6, { vol: 0.12, freq: 160, q: 0.8 }); break;
      case 'strela': this._noise(0.8, { vol: 0.45, freq: 260, q: 0.4 }); this._noise(0.1, { vol: 0.4, freq: 4200, q: 0.6 }); break;
      case 'sodpok': this.play('pok', { vol: 0.7, rate: 1.2 }); this._noise(0.35, { vol: 0.35, freq: 220, q: 0.6 }); break;
      case 'razzrt': case 'pogasen': this._noise(0.5, { vol: 0.2, freq: 3600, q: 0.9 }); break;
      case 'napad': if (e.a !== 'poslji') this._tone(150, 0.5, { type: 'sawtooth', vol: 0.12, slide: 1.8 }); break;
      case 'preobremenjen': this.play('sef', { vol: 0.8, alt: () => this._tone(110, 0.9, { type: 'sawtooth', vol: 0.2, slide: 0.5 }) }); break;
      case 'zaboj': this.play('zaboj', { vol: 0.8, alt: () => this._noise(0.15, { vol: 0.35, freq: 600 }) }); break;
      case 'poslan': this.play('izbira', { vol: 0.4, rate: 0.7, alt: () => this._tone(200, 0.1, { vol: 0.1 }) }); break;
      case 'prebito': case 'popravljen': case 'premor': this.unlockUnit(); break;
      case 'ukraden': if (this._ok('ukraden', 120)) this._tone(420, 0.18, { type: 'triangle', vol: 0.1, slide: 0.5 }); break;
      case 'razkrit': if (this._ok('razkrit', 150)) this._tone(980, 0.16, { type: 'triangle', vol: 0.1, slide: 1.4 }); break;
      case 'napaka': this.error(); break;
      case 'zmaga': this.play('zmaga', { vol: 0.8, alt: () => [523, 659, 784, 1047].forEach((f, i) => this._tone(f, 0.25, { type: 'triangle', vol: 0.16, at: now() + i * 0.13 })) }); break;
      case 'poraz': this.play('poraz', { vol: 0.8, alt: () => [392, 330, 262].forEach((f, i) => this._tone(f, 0.25, { type: 'triangle', vol: 0.14, at: now() + i * 0.2 })) }); break;
      default:
    }
  }
}
