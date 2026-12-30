// MINIGOLF 3D — zvok.config.js: seznam AI posnetkov (glasba, narava, publika) za tools/zvok.mjs; predvaja jih HTML ovojnica (../zvok.js), udarce Godot.
const U = (id, name, trajanje, najvec, opis) => ({ id, name, vrsta: 'ucinek', group: 'Publika', trajanje, najvec, stereo: true, prompt: `${opis} Starts immediately.` });

export default {
  title: 'Minigolf 3D', exportName: 'POSNETKI',
  slog: {
    glasba: 'Instrumental background music for a relaxed colourful minigolf game. Clear memorable motif, warm soft mix, leaves room for sound effects, not tiring when repeated. No vocals, no choir words, no sound effects, no birds.',
    narava: 'Realistic calm nature ambience for the background of a game. No music, no voices, no traffic, no thunder, no insects buzzing close to the microphone.',
    ucinek: 'Realistic outdoor crowd reaction of a small friendly minigolf audience of about twenty people, one-shot game sound effect, clean, no music, no intelligible words, no whistles, no reverb hall.',
  },
  /* ciljna glasnost v LUFS: glasba in narava povprečje, učinki najglasnejših 100 ms */
  cilj: { glasba: -20, ucinek: -16 },
  najvecKB: { glasba: 920, ucinek: 90 },
  items: () => [
    { id: 'igrisce', name: 'Igrišče', vrsta: 'glasba', group: 'Glasba', trajanje: 66, prompt: 'Laid-back sunny afternoon tune: nylon guitar and ukulele, soft vibraphone melody, warm upright bass, brushed drums. Calm, friendly, a little playful, F major. Tempo exactly 92 BPM, 4/4, steady from the first beat to the last. Same energy throughout, no intro build-up, no ending, no fade-in or fade-out, no final hit: the music must be cut in the middle and loop seamlessly.' },
    { id: 'narava', name: 'Ptiči in veter', vrsta: 'glasba', slog: 'narava', group: 'Ambient', trajanje: 45, prompt: 'Quiet park on a summer morning: a few small songbirds chirping at a distance, gentle light breeze in tree leaves. Constant level throughout, no single loud bird, no fade-in or fade-out, must loop seamlessly.' },
    U('aplavz', 'Aplavz', 4, 2.8, 'Light warm applause for a good shot, about two and a half seconds, fading out naturally.'),
    U('navdusenje', 'Navdušenje', 5, 4, 'Sudden excited cheer and enthusiastic applause for a hole-in-one, about four seconds, fading out naturally.'),
    U('vzdih', 'Vzdih', 3, 1.8, 'One short collective sympathetic disappointed "ohh" sigh after a missed shot, fading out naturally.'),
  ],
};
