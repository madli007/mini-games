/* ALUMINIJADA — glasba.js: predvajalnik glasbe. Skladbo (data/skladbe.js) enkrat izriše v posnetek (view/sinteza.js, po koščkih do 6 ms) in ga ponavlja: tečeta največ dva vira, podlaga in plast napetosti.
   Med potezo se ne izrisuje nič: podlaga in napetost se pripravita ob začetku tekme. Tišina je v skritem zavihku, premoru, pred prvim dotikom, pri izklopljenem zvoku in na telefonu ob TV-ju. Brez WebAudio ne naredi nič. */
import { compose } from '../data/skladbe.js';
import { ENOTE } from '../data/kampanja/enote.js';
import { RATE, sestavi } from './sinteza.js';

const NAJVEC = 3, GLASNOST = { osnova: 0.06, napetost: 0.034 };   // posnetkov v pomnilniku; enaka povprečna glasnost vseh podlag
export const PRIVZETO = 40;

/** Glasnost izhoda 0–1; 0 pomeni tišino in ustavljen kontekst. o: { zvok, glasnost, glasba, premor, skrit, krmilnik } */
export const jakost = o => (!o.zvok || o.premor || o.skrit || o.krmilnik ? 0 : (o.glasnost / 100) * (o.glasba / 100));

const HALE = 'livarna stiskalnica valjarna kovacija skladisce menza sevojno proga izpit veriga kokile rov pec zajemalka stolpnica jasek'.split(' '), STREZNIKI = 'alcad razvoj tema mostova jaski izmena'.split(' ');
/** Skladba za karto; rja = v tekmi so rjavci ali šef. Karte igralcev in odprta ozemlja dobijo skladbo narave. */
export function skladbaZa(map, rja = false) {
  const m = String(map).replace(/^k:/, '');
  return rja ? 'rjavci' : STREZNIKI.includes(m) ? 'alcad' : HALE.includes(m) || /^o:(hala|jama)\b/.test(m) ? 'tovarna' : 'narava';
}
/** V tekmi so rjavci ali šef. */
export const jeRja = s => !!s.misija && s.units.some(u => u.vr && (ENOTE[u.vr]?.rja || ENOTE[u.vr]?.sef));
/** Voda že narašča ali ima ena stran samo še zadnjega kovinarja (začela pa jih je z več). */
export function jeNapeto(s) {
  if (s.cfg.vadba || s.misija?.str) return false; if (s.cfg.voda && s.round > s.cfg.voda) return true;
  const n = new Map(); for (const u of s.units) { if (u.vr && ENOTE[u.vr]?.miruje) continue; const k = s.teams[u.team].stran, q = n.get(k) || [0, 0]; q[0]++; if (u.m !== 'ven') q[1]++; n.set(k, q); }
  return [...n.values()].some(([vseh, zivih]) => vseh > 1 && zivih === 1);
}

/** Skladba in njen del ('osnova' | 'napetost') → AudioBuffer. */
async function izrisi(id, del) {
  const s = compose(id), r = await sestavi(s[del], s.trajanje, s.odmev, { rms: GLASNOST[del], oddih: () => new Promise(ok => setTimeout(ok, 0)) }), buf = new AudioBuffer({ length: r.d.length, sampleRate: RATE, numberOfChannels: 1 });
  buf.copyToChannel(r.d, 0); return buf;
}

export class Glasba {
  constructor() {
    this.o = { zvok: true, glasnost: 75, glasba: PRIVZETO, premor: false, krmilnik: false, skrit: false }; this.zelim = null; this.napeto = false; this.umik = false; this.vnaprej = new Map(); this.tece = null; this.ctx = null; this.vrsta = Promise.resolve();
    if (typeof document === 'undefined' || !globalThis.AudioContext) return;
    this.dela = true; const odpri = () => this.odpri(); for (const t of ['pointerdown', 'pointerup', 'keydown']) addEventListener(t, odpri, { capture: true });
    document.addEventListener('visibilitychange', () => this.nastavi({ skrit: document.hidden }));
  }
  /** Zvok je dovoljen šele po dejanju igralca. */
  odpri() {
    if (!this.dela) return;
    if (!this.ctx) { try { this.ctx = new AudioContext(); this.izhod = this.ctx.createGain(); this.izhod.gain.value = 0; this.izhod.connect(this.ctx.destination); } catch { this.dela = false; this.ctx = null; return; } } else if (this.ctx.state === 'running') return;
    this.osvezi();
  }
  nastavi(o) { Object.assign(this.o, o); this.osvezi(); }
  posnetek(id, del) {
    const k = `${id}:${del}`; let p = this.vnaprej.get(k); if (p) { this.vnaprej.delete(k); this.vnaprej.set(k, p); return p; }
    // izrisi gredo drug za drugim, da ne tekmujejo za procesor
    p = this.vrsta = this.vrsta.then(() => izrisi(id, del)).catch(e => { console.warn('glasba:', e?.message); return null; });
    this.vnaprej.set(k, p); for (const q of this.vnaprej.keys()) { if (this.vnaprej.size <= NAJVEC) break; this.vnaprej.delete(q); } return p;
  }
  /** Želena podlaga ali null za tišino. */
  scena(id) { if (this.zelim === id) return; this.zelim = id; this.napeto = false; this.osvezi(); }
  napetost(da) { if (this.napeto !== !!da) { this.napeto = !!da; this.osvezi(); } }
  /** Med namerjanjem se umakne. */
  umakni(da) { if (this.umik !== !!da) { this.umik = !!da; this.jakost(); } }
  /** Ob vsaki sliki tekme: skladba in napetost po stanju, umik ob namerjanju, tišina v premoru in med napevom ob koncu (tiho). */
  tekma(s, { konec = false, tiho = false, premor = false, meri = false }) {
    if (premor !== this.o.premor) this.nastavi({ premor }); this.scena(tiho ? null : konec ? 'podelitev' : skladbaZa(s.map, jeRja(s))); this.napetost(!konec && !tiho && jeNapeto(s)); this.umakni(meri);
  }
  jakost(cas = 0.12) { if (this.ctx) this.izhod.gain.setTargetAtTime(jakost(this.o) * (this.umik ? 0.6 : 1), this.ctx.currentTime, cas); }
  osvezi() {
    if (!this.dela || !this.ctx) return;
    const j = jakost(this.o); this.jakost(j ? 0.12 : 0.03); clearTimeout(this.ustavi);
    if (!j) { this.ustavi = setTimeout(() => { if (!jakost(this.o)) this.ctx.suspend().catch(() => {}); }, 150); return; }       // premor in skrit zavihek: skladba se nadaljuje, kjer je obstala
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    if (this.tece && this.tece.id !== this.zelim) { this.ugasni(this.tece.a); this.ugasni(this.tece.b); this.tece = null; }
    if (this.zelim && !this.tece) {
      const jaz = this.tece = { id: this.zelim };
      this.posnetek(jaz.id, 'osnova').then(b => { if (this.tece !== jaz) return; if (!b) return; jaz.a = this.vir(b, 0, 0.4); jaz.od = this.ctx.currentTime; this.osvezi(); });
      if (!['meni', 'podelitev'].includes(jaz.id)) this.posnetek(jaz.id, 'napetost');
    }
    const q = this.tece; if (!q?.a) return;
    if (this.napeto && !q.b) { const b = q.b = {}; this.posnetek(q.id, 'napetost').then(buf => { if (this.tece !== q || q.b !== b || !buf) return; if (!this.napeto) { q.b = null; return; } Object.assign(b, this.vir(buf, (this.ctx.currentTime - q.od) % buf.duration, 1.5)); }); } else if (!this.napeto && q.b) { this.ugasni(q.b); q.b = null; }
  }
  vir(buf, od, nabeg) { const c = this.ctx, s = c.createBufferSource(), g = c.createGain(); s.buffer = buf; s.loop = true; g.gain.setValueAtTime(0, c.currentTime); g.gain.linearRampToValueAtTime(1, c.currentTime + nabeg); s.connect(g).connect(this.izhod); s.start(0, od); return { s, g }; }
  ugasni(v) { if (!v?.s) return; const t = this.ctx.currentTime; v.g.gain.cancelScheduledValues(t); v.g.gain.setTargetAtTime(0, t, 0.25); v.s.stop(t + 1.2); }
  /** Za preizkus. */
  get stanje() { return { zelim: this.zelim, igra: this.tece?.a ? this.tece.id : null, napeto: !!this.tece?.b?.s, posnetkov: this.vnaprej.size, kontekst: this.ctx?.state || null, jakost: jakost(this.o) }; }
}
export const glasba = new Glasba();
