// LANE WARS — glasba.js: predvajalnik zank (meni in doba): naloži šele, ko skladbo igra, preliv ob menjavi, naslednja doba vnaprej, v pomnilniku največ dve skladbi.
const PRELIV = 2.5, VNAPREJ = 15;                     // s; naslednjo skladbo naloži, ko trenutna igra že toliko časa
const NAPETO = 1.25, TIHO = 0.25;                     // zaostritev glasbo malo okrepi, pavza jo utiša

export const DOBE = ['kamena', 'srednji', 'smodnik', 'moderna', 'vesolje'];
/** Kaj naj igra: v meniju svoja skladba, v partiji doba strani, ki jo gledam; naslednja = kaj pripraviti vnaprej. */
export const skladba = (meni, era) => (meni ? { id: 'meni', naslednja: null } : { id: DOBE[era], naslednja: DOBE[era + 1] || null });

/** ac = AudioContext, izhod = vozlišče, seznam = manifest posnetkov, nalozi(id) → Promise<AudioBuffer>. */
export function createGlasba({ ac, izhod, seznam, nalozi }) {
  const g = ac.createGain(); g.gain.value = 0; g.connect(izhod);
  const shramba = new Map(), slabe = new Set();       // shramba: id → AudioBuffer; slabe = ni se naložila, ne poskušaj znova
  let igra = null, odhaja = null, nalaga = null, nivo = -1;
  const ustavi = (s) => { try { s.src.stop(); } catch { /* že ustavljena */ } s.src.disconnect(); s.g.disconnect(); };
  function odpusti(preliv = PRELIV) {
    if (!igra) return; const s = igra, t = ac.currentTime; igra = null; odhaja = s; s.konec = t + preliv;
    s.g.gain.cancelScheduledValues(t); s.g.gain.setValueAtTime(s.g.gain.value, t); s.g.gain.linearRampToValueAtTime(0, t + preliv);
  }
  function zaigraj(id) {
    const buf = shramba.get(id), z = seznam[id].zanka || [0, buf.duration], t = ac.currentTime; odpusti();
    const src = ac.createBufferSource(), v = ac.createGain(); src.buffer = buf; src.loop = true; src.loopStart = z[0]; src.loopEnd = Math.min(z[1], buf.duration);
    v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(1, t + PRELIV); src.connect(v); v.connect(g); src.start(t, z[0]); igra = { id, src, g: v, od: t };
  }
  function pripravi(id) {
    if (nalaga || odhaja || shramba.has(id) || slabe.has(id) || !seznam[id]) return;
    for (const k of shramba.keys()) if (k !== igra?.id) shramba.delete(k);
    nalaga = id; nalozi(id).then((b) => { shramba.set(id, b); }, () => { slabe.add(id); }).finally(() => { nalaga = null; });
  }
  return {
    /** Kliče se vsako sličico; id null = tišina. glasnost 0–1. */
    osvezi(id, { naslednja = null, glasnost = 1, tiho = false, napeto = false, skrito = false } = {}) {
      const t = ac.currentTime, n = skrito ? 0 : glasnost * (tiho ? TIHO : napeto ? NAPETO : 1);
      if (n !== nivo) { nivo = n; g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(n, t, 0.25); }
      if (odhaja && t >= odhaja.konec) { ustavi(odhaja); odhaja = null; }
      if (!id || !seznam[id] || slabe.has(id)) { if (!odhaja) odpusti(); return; }
      if (igra?.id === id) { if (naslednja && t - igra.od > VNAPREJ) pripravi(naslednja); }
      else if (!shramba.has(id)) pripravi(id); else if (!odhaja) zaigraj(id);
    },
    /** Takoj utihne in sprosti pomnilnik (izklopljena glasba). */
    izklopi() { for (const s of [igra, odhaja]) if (s) ustavi(s); igra = odhaja = null; shramba.clear(); },
    get igra() { return igra?.id || null; },
    get vPomnilniku() { return new Set([...shramba.keys(), ...(odhaja ? [odhaja.id] : []), ...(nalaga ? [nalaga] : [])]).size; },
  };
}
