/* =====================================================================
   MINIGOLF 3D — zvok.js: glasba, ptiči in veter ter odzivi publike v HTML ovojnici (AI posnetki iz sounds/).
   Udarce, odboje, padec v luknjo in kratke melodije ob njej predvaja Godot (posnetki skupine »Luknja« so v godot/minigolf3d/audio/). Brez datotek je tu tišina, igra zveni kot prej.
   ===================================================================== */
import { createSkladbe, createUcinki } from '../../shared/glasba.js';
import { POSNETKI } from './sounds/index.js';

const MAPA = new URL('./sounds/', import.meta.url);
/** Glasnost odzivov v dB (v datotekah so izenačeni). */
const DB = { aplavz: -12, navdusenje: -9, vzdih: -12 };
/** Samo odzivi publike: posnetkov za Godota tu ne nalagamo. */
const PUBLIKA = Object.fromEntries(Object.entries(POSNETKI).filter(([id, p]) => p.zanka || id in DB));
/** Glasnost glasbe in narave po delih igre. */
const SCENE = { meni: [0.16, 0.1], igra: [0.13, 0.2] };

/** Odziv publike na končano luknjo (sporočilo holeDone): id posnetka ali null. */
export function odzivZa({ strokes, par, ace, capped } = {}) {
  if (ace) return 'navdusenje';
  if (capped || strokes >= par + 2) return 'vzdih';
  return strokes < par ? 'aplavz' : null;
}

export function createZvok({ sound = true, music = true } = {}) {
  let ac = null, glasba = null, narava = null, ucinki = null, scena = 'meni', tiho = false;
  function osvezi() {
    if (!ac) return;
    const [g, n] = SCENE[scena];
    glasba.vklopi(sound && music); narava.vklopi(sound);
    glasba.igraj('igrisce', { glasnost: g, tiho }); narava.igraj('narava', { glasnost: n, tiho });
    if (sound) ucinki.nalozi();
  }
  return {
    /** Ob prvem dotiku (brskalnik prej zvoka ne dovoli). */
    unlock() {
      try {
        if (!ac) {
          const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
          ac = new AC();
          const o = { ac, izhod: ac.destination, seznam: POSNETKI, mapa: MAPA };
          glasba = createSkladbe(o); narava = createSkladbe(o); ucinki = createUcinki({ ...o, seznam: PUBLIKA, db: DB });
          osvezi();
        }
        if (ac.state === 'suspended') ac.resume().catch(() => {});
      } catch { ac = null; }
    },
    /** sound = ves zvok, music = samo glasba. */
    nastavi(s) { sound = s.sound; music = s.music; osvezi(); },
    /** 'meni' | 'igra'; tiho = premor. */
    setScena(s, o = {}) { scena = s; tiho = !!o.tiho; osvezi(); },
    /** Publika se oglasi malo za melodijo ob luknji. */
    odziv(d) { const id = odzivZa(d); if (id && ac && sound) ucinki.predvajaj(id, { zamik: 0.35 }); },
    get stanje() { return { scena, glasba: glasba?.igra || null, narava: narava?.igra || null, ucinkov: ucinki?.stevilo || 0 }; },
  };
}
