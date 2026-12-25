/* ALUMINIJADA — zvok.js: zvoki iz dogodkov motorja: vzorci Kenney (sounds/) in sintetizirani poki, izstrelek, voda, vrv; brez vzorca ostane sintetični ton. */
import { WEAPONS } from '../data/weapons.js';
import { ENOTE } from '../data/kampanja/enote.js';

/** Vrstni red prenosa: zvoki prvega kroga, nato ostali; zvoki kampanje samo v misijah in izzivih. Dokler vzorca ni, zaigra ton iz TON. */
export const PRVI = ['korak1', 'korak2', 'korak3', 'korak4', 'kovina', 'zemlja', 'kamenje', 'plosca', 'udarec', 'padec', 'zebelj', 'kljuka', 'klik', 'izbira', 'ura', 'poteza', 'zavrnjeno', 'prijava', 'poberi', 'rondela'], POZNI = ['zmaga', 'izenaceno', 'les', 'pisk', 'polje', 'blago', 'lonec', 'profil', 'nazaj', 'motor', 'propeler', 'racunalnik', 'virus', 'izbris', 'shrani', 'redko'], KAMPANJA = ['rjavec', 'rjavelik', 'kolospade', 'sluz', 'stikalo', 'uspeh', 'neuspeh', 'sefpada', 'zvezdica', 'vrstica', 'odklep'];
const REDKA = new Set(WEAPONS.filter(w => w.zaboj).map(w => w.id));
const TON = { rjavec: [420, 0.08], rjavelik: [170, 0.2], kolospade: [60, 0.9], sluz: [130, 0.15], stikalo: [900, 0.06], uspeh: [660, 0.7], neuspeh: [220, 0.7], sefpada: [780, 0.9], zvezdica: [1200, 0.18], vrstica: [520, 0.05], odklep: [880, 0.25], korak1: [160, 0.04], korak2: [140, 0.04], korak3: [260, 0.03], korak4: [230, 0.03], kovina: [820, 0.12], zemlja: [110, 0.09], kamenje: [90, 0.2], plosca: [300, 0.25], udarec: [80, 0.18], padec: [100, 0.14], zebelj: [500, 0.1], kljuka: [1200, 0.08], klik: [500, 0.04], izbira: [640, 0.06], ura: [900, 0.05], poteza: [660, 0.18], zmaga: [660, 0.7], izenaceno: [330, 0.7], rondela: [1100, 0.2], les: [210, 0.12], poberi: [780, 0.16], zavrnjeno: [190, 0.14], prijava: [600, 0.25], pisk: [980, 0.1], polje: [260, 0.5], blago: [180, 0.12], lonec: [420, 0.3], profil: [130, 0.25], nazaj: [740, 0.3], motor: [70, 0.2], propeler: [150, 0.2], racunalnik: [880, 0.4], virus: [320, 0.2], izbris: [240, 0.3], shrani: [700, 0.2], redko: [920, 0.5] };

export class Zvok {
  /** nacin: 'vse' | 'opozorila' (samo opozori(): na vrsti si, zadnje sekunde) | 'nic' */
  constructor(on = true, glasnost = 75, misija = false) { this.svezenj = [PRVI, misija ? [...KAMPANJA, ...POZNI] : POZNI]; this.moc = glasnost / 100; this.set(on); this.ctx = null; this.buf = {}; this.last = {}; this.x = 800; this.sir = 800; this.odpri = () => this.unlock(); for (const t of ['pointerdown', 'keydown']) addEventListener(t, this.odpri, { capture: true }); this.unlock(); }
  /** Brskalnik zvok dovoli šele po dejanju igralca. */
  unlock() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {}); return; }
    if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return;
    try {
      const c = this.ctx = new AudioContext();
      this.out = c.createGain(); this.out.gain.value = this.nacin === 'nic' ? 0 : this.moc;
      const k = c.createDynamicsCompressor(); k.threshold.value = -14; k.ratio.value = 5; this.out.connect(k).connect(c.destination);
      const b = this.sum = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const nalozi = n => fetch(new URL(`../sounds/${n}.ogg`, import.meta.url)).then(r => (r.ok ? r.arrayBuffer() : Promise.reject())).then(a => c.decodeAudioData(a)).then(q => { this.buf[n] = q; }).catch(() => {});
      const [prvi, drugi] = this.svezenj; Promise.all(prvi.map(nalozi)).then(() => { if (this.ctx === c && c.state !== 'closed') drugi.forEach(nalozi); });
    } catch { this.ctx = null; }
  }
  set(on) { const n = on === true ? 'vse' : on || 'nic'; this.nacin = n; this.on = n === 'vse'; if (this.ctx) this.out.gain.setTargetAtTime(n === 'nic' ? 0 : this.moc, this.ctx.currentTime, 0.03); }
  /** Skupna glasnost 0–100. */
  glasno(n) { this.moc = n / 100; if (this.ctx && this.nacin !== 'nic') this.out.gain.setTargetAtTime(this.moc, this.ctx.currentTime, 0.03); }
  /** Izhod z glasnostjo in lego glede na kamero. */
  izhod(v, x) { const c = this.ctx, g = c.createGain(); g.gain.value = v; if (x == null) { g.connect(this.out); return g; } const p = c.createStereoPanner(); p.pan.value = Math.max(-0.8, Math.min(0.8, (x - this.x) / this.sir)); g.connect(p).connect(this.out); return g; }
  /** Zvok, ki ga ima tudi telefon ob TV-ju. */
  opozori(n, v = 1, rate = 1) { if (this.nacin === 'nic') return; const on = this.on; this.on = true; this.play(n, v, rate); this.on = on; }
  play(n, v = 1, rate = 1, x) {
    if (!this.ctx || !this.on || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime; if (t - (this.last[n] ?? -1) < 0.045) return; this.last[n] = t;
    const g = this.izhod(v, x);
    if (this.buf[n]) { const s = this.ctx.createBufferSource(); s.buffer = this.buf[n]; s.playbackRate.value = rate * (0.95 + Math.random() * 0.1); s.connect(g); s.start(); return; }
    const [f, d] = TON[n], o = this.ctx.createOscillator(), q = this.ctx.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(f * rate, t); o.frequency.exponentialRampToValueAtTime(f * rate * 0.6, t + d); q.gain.setValueAtTime(0.4, t); q.gain.exponentialRampToValueAtTime(0.001, t + d); o.connect(q).connect(g); o.start(t); o.stop(t + d + 0.02);
  }
  /** Šum skozi filter: f0 → f1 v času d. */
  sumenje(v, d, f0, f1, tip = 'lowpass', x, q = 0.7, nabeg = 0.004) {
    if (!this.ctx || !this.on || this.ctx.state !== 'running') return;
    const c = this.ctx, t = c.currentTime, s = c.createBufferSource(), f = c.createBiquadFilter(), e = c.createGain(); s.buffer = this.sum; s.loop = true; f.type = tip; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + d);
    e.gain.setValueAtTime(0.0001, t); e.gain.exponentialRampToValueAtTime(1, t + nabeg); e.gain.exponentialRampToValueAtTime(0.0008, t + d); s.connect(f).connect(e).connect(this.izhod(v, x)); s.start(t, Math.random()); s.stop(t + d + 0.05);
  }
  bas(v, f0, f1, d, x) { if (!this.ctx || !this.on || this.ctx.state !== 'running') return; const c = this.ctx, t = c.currentTime, o = c.createOscillator(), e = c.createGain(); o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + d); e.gain.setValueAtTime(1, t); e.gain.exponentialRampToValueAtTime(0.001, t + d); o.connect(e).connect(this.izhod(v, x)); o.start(t); o.stop(t + d + 0.02); }
  /** Zanka motorja vozila; kliče se ob vsaki sliki. Ko vozila ni ali igra stoji, motor utihne. */
  motor(s, igra) {
    const v = igra && this.on && this.ctx?.state === 'running' ? s?.dej?.v : null, n = v ? (v.hod ? 'motor' : 'propeler') : '';
    if (this.mot && this.mot.n !== n) { const m = this.mot, t = this.ctx.currentTime; this.mot = null; m.g.gain.setTargetAtTime(0, t, 0.04); m.o.stop(t + 0.25); }
    if (!n) return;
    const c = this.ctx, t = c.currentTime;
    if (!this.mot) {
      const g = c.createGain(), p = c.createStereoPanner(); g.gain.value = 0; let o;
      if (this.buf[n]) { o = c.createBufferSource(); o.buffer = this.buf[n]; o.loop = true; o.loopStart = 0.15; o.loopEnd = Math.min(1.1, o.buffer.duration); } else { o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = TON[n][0]; }
      o.connect(g).connect(p).connect(this.out); o.start(); this.mot = { n, o, g, p }; g.gain.setTargetAtTime(0.42, t, 0.08);
    }
    const hit = Math.min(1, Math.hypot(v.vx, v.vy) / 110), r = (n === 'motor' ? 0.8 : 0.95) + hit * 0.45; (this.mot.o.playbackRate || this.mot.o.detune).setTargetAtTime(this.mot.o.playbackRate ? r : (r - 1) * 1200, t, 0.08); this.mot.p.pan.value = Math.max(-0.8, Math.min(0.8, (v.x - this.x) / this.sir));
  }
  /** Pok v treh velikostih: majhen (do 14), srednji (do 32), velik. */
  pok(r, x) {
    const k = r <= 14 ? 0 : r <= 32 ? 1 : 2;
    this.sumenje([0.4, 0.85, 1][k], [0.3, 0.9, 1.7][k], [2600, 1900, 1300][k], [220, 70, 42][k], 'lowpass', x); this.bas([0.45, 0.95, 1.1][k], [150, 120, 92][k], [55, 34, 24][k], [0.22, 0.6, 1.2][k], x);
    this.sumenje([0.12, 0.2, 0.25][k], 0.05, 6000, 3000, 'highpass', x);
    if (k) setTimeout(() => this.play('kamenje', 0.5 + k * 0.15, 0.85, x), 140);
  }
  /** snov(x, y) pove, v kaj se je kaj zaletelo. */
  dogodki(s, list, snov) {
    for (const e of list) switch (e.e) {
      case 'strel': if (e.w === 'kovicnik') { this.sumenje(0.55, 0.55, 900, 3200, 'bandpass', e.x, 0.8, 0.02); this.bas(0.4, 210, 70, 0.16, e.x); } else { this.sumenje(0.22, 0.22, 500, 1500, 'bandpass', e.x, 1, 0.05); } break;
      case 'eksplozija': this.pok(e.r, e.x); break;
      case 'zarek': this.sumenje(0.5, 0.12, 5000, 900, 'lowpass', e.x0); this.play('zebelj', 0.8, 1.1, e.x); break;
      case 'zamah':
        if (e.w === 'stiskalnica') { this.play('profil', 1, 0.9, e.x); this.bas(0.5, 130, 50, 0.22, e.x); if (e.hits.length) this.play('udarec', 0.9, 1, e.x); break; }
        if (e.w === 'gasilnik') { this.sumenje(0.6, 0.8, 5200, 1500, 'bandpass', e.x, 0.5, 0.03); break; }
        this.sumenje(0.3, 0.2, 500, 1600, 'bandpass', e.x, 1.2, 0.06); if (e.hits.length) { this.play('plosca', 0.9, 0.9, e.x); this.play('udarec', 0.9, 1, e.x); } break;
      case 'odlozeno': this.play(e.w === 'hrosc' ? 'zebelj' : 'padec', 0.5, e.w === 'hrosc' ? 1.7 : 1.1, e.x); break;
      case 'razlet': this.sumenje(0.45, 0.25, 7000, 1500, 'highpass', e.x); this.play('rondela', 0.7, 1.5, e.x); break;
      case 'uporaba': this.uporaba(e); break;
      case 'vname': this.sumenje(0.5, 1.6, 3800, 700, 'bandpass', e.x, 0.6, 0.05); this.bas(0.4, 160, 60, 0.3, e.x); break;
      case 'okuzba': this.play('virus', 0.9, 1, e.x); this.sumenje(0.35, 0.8, 2400, 500, 'bandpass', e.x, 1.4, 0.03); break;
      case 'izbris': this.play('izbris', 1, 0.8, e.x); this.sumenje(0.7, 1.1, 5200, 160, 'lowpass', e.x, 0.7, 0.02); this.play('kamenje', 0.8, 0.8, e.x); break;
      case 'obnovljen': this.play('shrani', 0.9, 1.25, e.x); this.play('prijava', 0.6, 0.9, e.x); break;
      case 'propadla': this.play('zavrnjeno', 0.8, 0.8, e.x); break;
      case 'vozskok': this.play('padec', 0.5, 1.4, e.x); break;
      case 'zadetek': if (e.w === 'posodobitev') this.play('racunalnik', 0.7, 1.2, e.x); this.play('udarec', 0.7, 1.1, e.x); break;
      case 'zidzadet': this.play('polje', 0.9, 1.5, e.x); break;
      case 'strgana': this.play('blago', 0.9, 1.3, e.x); this.sumenje(0.25, 0.2, 7000, 3000, 'highpass', e.x); break;
      case 'odpeto': this.play('blago', 0.6, 1.2, s.units[e.u].x); break;
      case 'zgrajeno': this.play('plosca', 0.9, 0.75, e.x); this.play('kovina', 0.7, 0.7, e.x); break;
      case 'skokvpn': this.play('prijava', 0.8, 1, e.x); break;
      case 'zavrnjeno': this.play('zavrnjeno', 0.6); break;
      case 'zaboj': this.sumenje(0.25, 0.7, 300, 900, 'bandpass', e.x, 0.8, 0.2); break;
      case 'poberi': if (REDKA.has(e.w)) this.play('redko', 1, 1, e.x); this.play('poberi', 0.7, 1, e.x); break;
      case 'dosezeno': if (s.misija?.cilj.some(c => c.stikala)) { this.play('stikalo', 1, 1, e.x); this.play('polje', 0.4, 1.4, e.x); break; } this.play('redko', 0.8, 1.1, e.x); break;
      case 'resen': this.play('redko', 0.8, 1.1, e.x); break;
      case 'skoda': { const u = s.units[e.u], k = ENOTE[u.vr]; if (k?.rja) this.play(k.sef ? 'rjavelik' : u.vr === 'gnezdo' || u.vr === 'kislina' ? 'sluz' : 'rjavec', 0.8, u.vr === 'mali' ? 1.3 : 1, u.x); break; }
      case 'izlocen': { const u = s.units[e.u], k = ENOTE[u.vr]; if (!k?.rja) break; if (u.vr === 'kolos' || u.vr === 'velikan') this.play('kolospade', 1, 1, e.x); else this.play(u.vr === 'gnezdo' ? 'sluz' : 'rjavec', 0.9, 0.7, e.x); this.sumenje(0.35, 0.7, 2600, 300, 'lowpass', e.x, 0.6, 0.02); break; }
      case 'vrnjen': this.play('prijava', 0.6, 0.9, e.x); break;
      case 'izgubljen': this.play('zavrnjeno', 0.8, 0.8); break;
      case 'poseg': this.pok(e.r, e.x); break;
      case 'prihod': this.play('kovina', 0.8, 0.7, e.x); break;
      case 'napis': if (e.zv === 'piscalka') { this.piscalka(); break; } this.play('prijava', 0.6, 1.1); break;
      case 'razbit': this.play('les', 0.9, 0.9, e.x); break;
      case 'mina': this.play('pisk', 0.9, 1.4, e.x); break;
      case 'opozorilo': this.sirena(1); break;
      case 'konecsihta': this.sirena(3); break;
      case 'trak': this.play('kljuka', 0.5, 0.6); this.sumenje(0.2, 4, 150, 190, 'bandpass', null, 3, 0.35); this.sumenje(0.07, 4, 1300, 1500, 'bandpass', null, 5, 0.4); break;
      case 'dvig': this.sumenje(0.3, 1.1, 260, 620, 'lowpass', null, 0.6, 0.3); break;
      case 'odboj': if (e.w === 'rondela' || e.w === 'kolut') { this.play('rondela', 0.8, e.w === 'kolut' ? 0.6 : 1 + (e.n || 0) * 0.12, e.x); break; } this.play(snov(e.x, e.y) > 1 ? 'kovina' : 'zemlja', 0.7, 1, e.x); break;
      case 'skok': this.sumenje(0.13, 0.16, 400, 1100, 'bandpass', s.units[e.u].x, 1.2, 0.03); break;
      case 'pristanek': this.play('padec', 0.35, 1.2, e.x); break;
      case 'udarec': this.play('padec', 0.7, 1, e.x); break;
      case 'padec': this.play('udarec', 0.9, 0.85, e.x); break;
      case 'vrv': this.play('kljuka', 0.8, 1, e.x); this.sumenje(0.16, 0.14, 1200, 2600, 'bandpass', e.x, 2, 0.01); break;
      case 'vrvmimo': this.sumenje(0.2, 0.25, 1500, 500, 'bandpass', e.x, 1.6, 0.02); break;
      case 'spust': this.play('kljuka', 0.35, 1.35, s.units[e.u].x); break;
      case 'pljusk': if (s.karta.tekocina === 'talina') { this.sumenje(0.4, 0.8, 6500, 1800, 'highpass', e.x, 0.6, 0.01); break; } this.sumenje(0.35, 0.5, 2400, 500, 'bandpass', e.x, 0.6, 0.01); break;
      case 'voda': if (s.karta.tekocina === 'talina') { this.sumenje(0.7, 1.6, 7000, 1500, 'highpass', e.x, 0.6, 0.012); this.bas(0.35, 120, 45, 0.5, e.x); break; } this.sumenje(0.7, 0.9, 2000, 300, 'bandpass', e.x, 0.5, 0.012); this.bas(0.3, 160, 60, 0.3, e.x); break;
      case 'orozje': this.play('izbira', 0.5); break;
      case 'poteza': this.play('poteza', 0.45); break;
      default:
    }
  }
  uporaba(e) {
    if (e.w === 'zid') this.play('polje', 0.9, 1, e.x);
    else if (e.w === 'ctrlz') { this.play('nazaj', 0.9, 1, e.x); this.sumenje(0.3, 0.6, 500, 3200, 'bandpass', e.x, 1, 0.3); }
    else if (e.w === 'folija' || e.w === 'padalo') this.play('blago', 0.9, e.w === 'folija' ? 1.15 : 0.8, e.x);
    else if (e.w === 'lonec') this.play('lonec', 0.9, 0.85);
    else if (e.w === 'dostava') this.play('prijava', 0.7, 1.3);
    else if (e.w === 'kopija') this.play('shrani', 0.9, 1, e.x);
    else if (e.w === 'kava') { this.sumenje(0.35, 0.5, 900, 2200, 'bandpass', e.x, 2.5, 0.08); setTimeout(() => this.sumenje(0.3, 0.45, 700, 1600, 'bandpass', e.x, 3, 0.05), 520); }
    else if (e.w === 'mainframe') this.play('racunalnik', 0.9, 0.9);
    else if (e.w === 'droptable') this.play('izbris', 0.8, 1.5);
    else if (e.w === 'gorilnik') this.sumenje(0.4, 0.5, 700, 3000, 'bandpass', e.x, 0.8, 0.08);
  }
  /** Piščalka delovodje: trije kratki piski s tresljajem. */
  piscalka() {
    if (!this.ctx || !this.on || this.ctx.state !== 'running') return; const c = this.ctx, g = this.izhod(0.22);
    for (let i = 0; i < 3; i++) { const t = c.currentTime + i * 0.24, d = i === 2 ? 0.5 : 0.16, o = c.createOscillator(), l = c.createOscillator(), q = c.createGain(), e = c.createGain(); o.type = 'square'; o.frequency.value = 2300; l.frequency.value = 34; q.gain.value = 160; l.connect(q).connect(o.frequency); e.gain.setValueAtTime(0.0001, t); e.gain.linearRampToValueAtTime(0.5, t + 0.015); e.gain.setValueAtTime(0.5, t + d - 0.03); e.gain.linearRampToValueAtTime(0.0001, t + d); o.connect(e).connect(g); o.start(t); l.start(t); o.stop(t + d + 0.02); l.stop(t + d + 0.02); }
  }
  /** Tovarniška sirena: n zavijanj. */
  sirena(n) {
    if (!this.ctx || !this.on || this.ctx.state !== 'running') return;
    const c = this.ctx, t = c.currentTime, o = c.createOscillator(), f = c.createBiquadFilter(), e = c.createGain(); o.type = 'sawtooth'; f.type = 'lowpass'; f.frequency.value = 900; e.gain.setValueAtTime(0.0001, t); o.frequency.setValueAtTime(220, t);
    for (let i = 0; i < n; i++) { const a = t + i * 1.1; o.frequency.linearRampToValueAtTime(430, a + 0.5); o.frequency.linearRampToValueAtTime(240, a + 1.05); e.gain.linearRampToValueAtTime(0.5, a + 0.2); e.gain.linearRampToValueAtTime(0.02, a + 1.08); }
    o.connect(f).connect(e).connect(this.izhod(0.35)); o.start(t); o.stop(t + n * 1.1 + 0.05);
  }
  /** Pisk sprožene mine in ure pri malici (kliče tekma ob koraku). */
  odstevaj(s) { if (s.dej && !s.dej.v && s.t % 12 === 0) this.sumenje(0.3, 0.3, 2600, 2100, 'bandpass', s.units[s.active].x, 0.7, 0.05); for (const i of s.items) if (i.t > 0 && i.k === 'mina' && i.t % (i.t < 60 ? 10 : 20) === 0) this.play('pisk', 0.5, 1.6, i.x); for (const q of s.shots) if (q.w === 'malica' && q.fuse % 60 === 0) this.play('ura', 0.8, q.fuse <= 60 ? 1.4 : 1, q.x); else if (q.w === 'hrosc' && q.lez && q.t % 9 === 0) this.play('zebelj', 0.12, 2.2, q.x); }
  korak(x, snov) { this.play((snov > 1 ? ['korak3', 'korak4'] : ['korak1', 'korak2'])[Math.random() * 2 | 0], 0.28, 1.15, x); }
  destroy() { for (const t of ['pointerdown', 'keydown']) removeEventListener(t, this.odpri, { capture: true }); setTimeout(() => this.ctx?.close().catch(() => {}), 60); }
}
