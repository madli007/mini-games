// SHARED — glasba.js: predvajalnik posnetih zank (AI glasba, tools/zvok.mjs) za vse igre. Naloži šele, ko skladbo igra, preliv ob menjavi, v pomnilniku največ dve skladbi.
//   createSkladbe  … za igre, ki povedo le »igraj« in »ustavi« (vzorec games/krogla/audio.js)
//   createUcinki   … kratki posneti učinki z rezervo iz kode (vzorec games/gneca/audio.js)
//   createGlasba   … jedro, ki ga igra osvežuje sama vsako sličico (vzorec games/lane-wars/audio.js)
const PRELIV = 2.5, VNAPREJ = 15;                     // s; naslednjo skladbo naloži, ko trenutna igra že toliko časa
const NAPETO = 1.25, TIHO = 0.25;                     // napet del glasbo malo okrepi, pavza jo utiša

/** Nalagalnik posnetkov: mapa = URL mape s posnetki, seznam = manifest (sounds/index.js). */
export const naloziIz = (ac, seznam, mapa) => async (id) => {
  const p = seznam[id], r = await fetch(new URL(`${p.f}?v=${p.v}`, mapa)); if (!r.ok) throw new Error(String(r.status));
  return ac.decodeAudioData(await r.arrayBuffer());
};

/** ac = AudioContext, izhod = vozlišče, seznam = manifest posnetkov, nalozi(id) → Promise<AudioBuffer>, preliv v s. */
export function createGlasba({ ac, izhod, seznam, nalozi, preliv = PRELIV }) {
  const g = ac.createGain(); g.gain.value = 0; g.connect(izhod);
  const shramba = new Map(), slabe = new Set();       // shramba: id → AudioBuffer; slabe = ni se naložila, ne poskušaj znova
  let igra = null, odhaja = null, nalaga = null, nivo = -1;
  const ustavi = (s) => { try { s.src.stop(); } catch { /* že ustavljena */ } s.src.disconnect(); s.g.disconnect(); };
  function odpusti() {
    if (!igra) return; const s = igra, t = ac.currentTime; igra = null; odhaja = s; s.konec = t + preliv;
    s.g.gain.cancelScheduledValues(t); s.g.gain.setValueAtTime(s.g.gain.value, t); s.g.gain.linearRampToValueAtTime(0, t + preliv);
  }
  function zaigraj(id) {
    const buf = shramba.get(id), z = seznam[id].zanka || [0, buf.duration], t = ac.currentTime; odpusti();
    const src = ac.createBufferSource(), v = ac.createGain(); src.buffer = buf; src.loop = true; src.loopStart = z[0]; src.loopEnd = Math.min(z[1], buf.duration);
    v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(1, t + preliv); src.connect(v); v.connect(g); src.start(t, z[0]); igra = { id, src, g: v, od: t, hitrost: 1 };
  }
  function pripravi(id) {
    if (nalaga || odhaja || shramba.has(id) || slabe.has(id) || !seznam[id]) return;
    for (const k of shramba.keys()) if (k !== igra?.id) shramba.delete(k);
    nalaga = id; nalozi(id).then((b) => { shramba.set(id, b); }, () => { slabe.add(id); }).finally(() => { nalaga = null; });
  }
  return {
    /** Kliče se vsako sličico; id null = tišina. glasnost 0–1, hitrost 1 = kot posneto (višina gre z njo). */
    osvezi(id, { naslednja = null, glasnost = 1, tiho = false, napeto = false, skrito = false, hitrost = 1 } = {}) {
      const t = ac.currentTime, n = skrito ? 0 : glasnost * (tiho ? TIHO : napeto ? NAPETO : 1);
      if (n !== nivo) { nivo = n; g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(n, t, 0.25); }
      if (odhaja && t >= odhaja.konec) { ustavi(odhaja); odhaja = null; }
      if (!id || !seznam[id] || slabe.has(id)) { if (!odhaja) odpusti(); return; }
      if (igra?.id === id) { if (naslednja && t - igra.od > VNAPREJ) pripravi(naslednja); }
      else if (!shramba.has(id)) pripravi(id); else if (!odhaja) zaigraj(id);
      if (igra && igra.hitrost !== hitrost) { igra.hitrost = hitrost; igra.src.playbackRate.setTargetAtTime(hitrost, t, 0.4); }
    },
    /** Takoj utihne in sprosti pomnilnik (izklopljena glasba). */
    izklopi() { for (const s of [igra, odhaja]) if (s) ustavi(s); igra = odhaja = null; shramba.clear(); },
    /** Skladbe ni ali se ni naložila: igra naj predvaja svojo rezervo. */
    manjka: (id) => !seznam[id] || slabe.has(id),
    get igra() { return igra?.id || null; },
    get miruje() { return !igra && !odhaja && !nalaga; },
    get vPomnilniku() { return new Set([...shramba.keys(), ...(odhaja ? [odhaja.id] : []), ...(nalaga ? [nalaga] : [])]).size; },
  };
}

/** Predvajalnik s svojo uro: v skritem zavihku utihne sam. mapa = new URL('./sounds/', import.meta.url); obNapaki(id) se pokliče, ko se
 *  želena skladba ne naloži (igra vklopi rezervo). nalozi in preliv sta neobvezna. */
export function createSkladbe({ ac, izhod, seznam, mapa, nalozi = naloziIz(ac, seznam, mapa), preliv = 1.2, obNapaki = null }) {
  const g = createGlasba({ ac, izhod, seznam, nalozi, preliv });
  let id = null, o = {}, vklop = true, ura = null;
  function tik() {
    const zelim = vklop ? id : null; g.osvezi(zelim, { ...o, skrito: typeof document !== 'undefined' && document.hidden });
    if (zelim && g.manjka(zelim)) { id = null; obNapaki?.(zelim); }
    if (!(vklop && id) && g.miruje) { clearInterval(ura); ura = null; }
  }
  const pozeni = () => { ura ??= setInterval(tik, 150); tik(); };
  return {
    /** Ista skladba teče naprej; druga se prelije. moznosti: naslednja, glasnost, tiho, napeto, hitrost. */
    igraj(novi, moznosti = {}) { id = novi; o = moznosti; pozeni(); },
    /** Spremeni možnosti skladbe, ki že igra (npr. { hitrost: 1.08 }). */
    nastavi(moznosti) { o = { ...o, ...moznosti }; if (ura) tik(); },
    ustavi() { id = null; if (ura) tik(); },
    /** Stikalo glasbe: izklop takoj utihne in ničesar več ne nalaga, vklop nadaljuje želeno skladbo. */
    vklopi(on) { if (vklop === on) return; vklop = on; if (!on) g.izklopi(); if (id) pozeni(); },
    manjka: g.manjka,
    get igra() { return g.igra; },
    get vPomnilniku() { return g.vPomnilniku; },
  };
}

/** Kratki posneti učinki. db = { id: glasnost v dB }, niha = id-ji z naključno višino. Dokler posnetka ni, predvajaj vrne false (igra zaigra sintezo). */
export function createUcinki({ ac, izhod, seznam, mapa, nalozi = naloziIz(ac, seznam, mapa), db = {}, niha = [] }) {
  const buf = new Map(), pester = new Set(niha); let nalagam = false;      // id → AudioBuffer ali null (ni se naložil)
  return {
    /** Naloži učinke enega za drugim (zank ne); ponoven klic je neškodljiv. */
    async nalozi() {
      if (nalagam) return; nalagam = true;
      for (const id of Object.keys(seznam)) if (!seznam[id].zanka && !buf.has(id)) buf.set(id, await nalozi(id).catch(() => null));
      nalagam = false;
    },
    /** glasnost 0–1 (poleg db), zamik v s. */
    predvajaj(id, { glasnost = 1, zamik = 0 } = {}) {
      const b = buf.get(id); if (!b) return false;
      const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; g.gain.value = glasnost * 10 ** ((db[id] ?? 0) / 20);
      if (pester.has(id)) s.playbackRate.value = 0.94 + Math.random() * 0.12;
      s.connect(g); g.connect(izhod); s.onended = () => g.disconnect(); s.start(ac.currentTime + zamik); return true;
    },
    get stevilo() { return [...buf.values()].filter(Boolean).length; },
  };
}
