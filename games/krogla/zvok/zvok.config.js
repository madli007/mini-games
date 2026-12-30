// HRČKOVA KROGLA — zvok.config.js: seznam AI skladb za tools/zvok.mjs. Iste skladbe igrajo v Hrčkovi dirki in Rušilcu; katera tema dobi katero, je v ../glasba.js.
const G = (id, name, bpm, opis) => ({ id, name, vrsta: 'glasba', group: 'Glasba', trajanje: 66, prompt: `${opis} Tempo exactly ${bpm} BPM, 4/4, steady from the first beat to the last. Same energy throughout, no intro build-up, no ending, no fade-in or fade-out, no final hit: the music must be cut in the middle and loop seamlessly.` });

export default {
  title: 'Hrčkova krogla', exportName: 'POSNETKI',
  slog: {
    glasba: 'Instrumental background music for a playful 3D arcade game about a hamster rolling in a ball along floating obstacle courses. Cheerful, bouncy, clear catchy motif, warm light mix, leaves room for sound effects, not tiring when repeated. No vocals, no choir words, no sound effects.',
    ucinek: 'Dry close-up one-shot game sound effect, clean, short tail, no music, no voices.',
  },
  cilj: { glasba: -20, ucinek: -16 },
  najvecKB: { glasba: 920, ucinek: 90 },
  items: () => [
    G('vrt', 'Vrt', 116, 'Sunny garden stroll: ukulele strumming, pizzicato strings, whistling-like flute melody, light hand percussion and upright bass. C major.'),
    G('kuhinja', 'Kuhinja', 124, 'Playful kitchen swing: bouncy walking bass, clarinet melody, brushed drums, muted trumpet answers, xylophone and light wooden spoon-like percussion. F major.'),
    G('tovarna', 'Tovarna', 120, 'Quirky toy factory groove: mechanical metallic percussion played as rhythm, staccato bassoon and low synth bass, marimba ostinato, cheeky brass stabs. A minor, mischievous but light.'),
    G('led', 'Led', 108, 'Sparkling ice rink: celesta and glockenspiel melody, soft glassy synth pads, light electronic beat, gentle plucked bass, smooth gliding feeling. D major.'),
    G('nebo', 'Nebo', 112, 'High above the clouds: airy synth pads, harp arpeggios, soaring simple flute and strings melody, soft uplifting drums and warm bass. G major, wide and dreamy but with forward motion.'),
    G('arena', 'Arena', 132, 'Energetic arena showdown: driving electronic drums, punchy synth bass, bold catchy synth lead with brass hits, neon arcade feeling. E minor, exciting and competitive but still fun.'),
  ],
};
