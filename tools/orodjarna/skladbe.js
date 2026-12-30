/* ORODJARNA — skladbe.js: glasba, ki nastane v kodi iger. Vsaka vrstica: id, ime, neobvezno napeto (druga različica), konec (s; skladba se ne ponavlja).
   `igraj(id, napeto)` teče v okvirju glasba.html; ustavi se tako, da se okvir odstrani. Nova igra z glasbo: dodaj vnos v GLASBA. */
const igraMapa = '../../games/';
const uvozi = p => import(new URL(igraMapa + p, import.meta.url).href);
/** Retro sintetizatorja (SID, FM): modul igre s playSong(ime). */
const retro = p => async id => { const m = await uvozi(p); m.unlock(); await tekoc(() => m.ready?.() ?? true); m.playSong(id); };
const cakaj = ms => new Promise(r => { setTimeout(r, ms); });
async function tekoc(f) { for (let i = 0; i < 40 && !f(); i++) await cakaj(50); }

export const GLASBA = {
  aluminijada: {
    vir: 'games/aluminijada/data/skladbe.js',
    seznam: async () => { const { SKLADBE, VRSTNI_RED } = await uvozi('aluminijada/data/skladbe.js'); return VRSTNI_RED.map(id => ({ id, ime: SKLADBE[id].ime, opis: SKLADBE[id].kje, napeto: true })); },
    igraj: async (id, napeto) => {
      const { compose } = await uvozi('aluminijada/data/skladbe.js'), { RATE, sestavi } = await uvozi('aluminijada/view/sinteza.js');
      const c = new AudioContext(), s = compose(id), deli = [['osnova', 0.06], ...(napeto ? [['napetost', 0.034]] : [])];
      const posnetki = await Promise.all(deli.map(([d, rms]) => sestavi(s[d], s.trajanje, s.odmev, { rms }))), t = c.currentTime + 0.05;
      for (const r of posnetki) { const b = c.createBuffer(1, r.d.length, RATE), v = c.createBufferSource(); b.copyToChannel(r.d, 0); v.buffer = b; v.loop = true; v.connect(c.destination); v.start(t); }
    },
  },
  arkana: {
    vir: 'games/arkana/music/score.js',
    seznam: async () => { const { TRACKS, TABLE_TRACKS } = await uvozi('arkana/music/score.js');
      return [...Object.keys(TRACKS).map(id => ({ id, ime: { meni: 'Meni', kampanja: 'Kampanja' }[id] || `Miza: ${id}`, napeto: TABLE_TRACKS.includes(id) })), { id: 'zmaga', ime: 'Zmaga', konec: 9 }, { id: 'poraz', ime: 'Poraz', konec: 12 }]; },
    igraj: async (id, napeto) => {
      const S = await uvozi('arkana/sound.js'), M = await uvozi('arkana/music.js');
      S.setMuted(false); S.setPref('music', 60); S.unlock(); await tekoc(S.running);
      if (id === 'zmaga' || id === 'poraz') M.finish(id === 'zmaga'); else { M.scene(id); if (napeto) M.tense(true); }
    },
  },
  'alu-obramba': {
    vir: 'games/alu-obramba/audio.js',
    seznam: async () => [...[1, 2, 3, 4, 5].map(n => ({ id: String(n), ime: `Hala ${n}`, napeto: true })), { id: 'sef', ime: 'Šef', napeto: true }],
    igraj: async (id, napeto) => { const { Audio } = await uvozi('alu-obramba/audio.js'), a = new Audio({ music: 0.7, sfx: 0, mute: false }); a.unlock(); a.hall(id); a.fast = napeto; a.music(true); },
  },
  'optikova-hisa': {
    vir: 'games/optikova-hisa/view/music.js',
    seznam: async () => [1, 2, 3].map(n => ({ id: String(n), ime: `Poglavje ${n}` })),
    igraj: async id => { const S = await uvozi('optikova-hisa/view/sound.js'), M = await uvozi('optikova-hisa/view/music.js'); S.unlock(); M.synthOnly(); M.set({ enabled: true, vol: 0.8 }); M.play(+id); },
  },
  'vrazja-gostilna': {
    vir: 'games/vrazja-gostilna/view/music.js',
    seznam: async () => [{ id: 'mirno', ime: 'Gostilna' }, { id: 'zadnji', ime: 'Zadnji krog' }],
    igraj: async id => { const S = await uvozi('vrazja-gostilna/view/sound.js'), M = await uvozi('vrazja-gostilna/view/music.js'); S.unlock(); M.synthOnly(); M.set({ enabled: true, vol: 0.7 }); M.play(id); },
  },
  krogla: {
    vir: 'games/krogla/audio.js',
    seznam: async () => [1, 2, 3].map(n => ({ id: String(n), ime: `Sklop ${n}` })),
    igraj: async id => { const { Audio } = await uvozi('krogla/audio.js'), a = new Audio(); a.unlock(); a.set = +id; a._synth(); },
  },
  skoki: {
    vir: 'games/skoki/audio.js',
    seznam: async () => [{ id: 'meni', ime: 'Meni' }],
    igraj: async () => { const { Audio } = await uvozi('skoki/audio.js'), a = new Audio(); a.unlock(); a.menuMusic(true); },
  },
  jamar: {
    vir: 'games/jamar/audio.js',
    seznam: async () => { const { SONGS } = await uvozi('jamar/audio.js'), I = { sef: 'Šef', stetje: 'Štetje' };
      return Object.entries(SONGS).map(([id, s]) => ({ id, ime: I[id] || id[0].toUpperCase() + id.slice(1), ...(s.loop ? {} : { konec: 15 }) })); },
    igraj: retro('jamar/audio.js'),
  },
  kolo: {
    vir: 'games/kolo/audio.js',
    seznam: async () => [['title', 'Naslov'], ['ride', 'Vožnja'], ['cave', 'Jama'], ['ice', 'Led'], ['jungle', 'Džungla'], ['boss', 'Šef'], ['map', 'Zemljevid', 12], ['finale', 'Finale', 20], ['tally', 'Štetje', 12], ['win', 'Zmaga', 15], ['over', 'Konec', 15]].map(vrstica),
    igraj: retro('kolo/audio.js'),
  },
  patrulja: {
    vir: 'games/patrulja/audio.js',
    seznam: async () => [['title', 'Naslov'], ['march', 'Koračnica'], ['boss', 'Šef'], ['landing', 'Pristanek', 12], ['over', 'Konec', 12]].map(vrstica),
    igraj: retro('patrulja/audio.js'),
  },
  svetisce: {
    vir: 'games/svetisce/audio.js',
    seznam: async () => [['title', 'Naslov'], ['trial', 'Preizkušnja'], ['round', 'Krog', 10], ['fanfare', 'Fanfare', 10], ['over', 'Konec', 12]].map(vrstica),
    igraj: retro('svetisce/audio.js'),
  },
};
function vrstica([id, ime, konec]) { return { id, ime, ...(konec ? { konec } : {}) }; }
