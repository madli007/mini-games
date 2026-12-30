// DIRKA FRNIKOL — zvok.config.js: seznam AI posnetkov (napeta podlaga, tribuna, stava, cilj) za tools/zvok.mjs; id učinka je ime zvoka v ../sound.js.
const U = (group, id, name, trajanje, najvec, opis, o = {}) => ({ id, name, vrsta: 'ucinek', group, trajanje, najvec, stereo: true, prompt: `${opis} Starts immediately.`, ...o });
const T = 'Tribuna', D = 'Stava in cilj', publika = { slog: 'publika' }, motiv = { slog: 'motiv' };

export default {
  title: 'Dirka frnikol', exportName: 'POSNETKI',
  slog: {
    glasba: 'Instrumental background music for a glass marble race that players bet on. Clear memorable motif, clean mix, leaves room for sound effects, not tiring when repeated. No vocals, no choir words, no sound effects, no crowd.',
    tribuna: 'Realistic stadium crowd ambience for the background of a game. No music, no intelligible words, no announcer, no horns, no whistles.',
    publika: 'Realistic grandstand crowd reaction, one-shot game sound effect, clean, no music, no intelligible words, no announcer, no horns.',
    ucinek: 'Dry close-up one-shot game sound effect, punchy, clean, short tail, no music, no voices, no background ambience, no reverb hall.',
    motiv: 'Short one-shot musical game sting, race-day brass and percussion, playful, punchy, clean ending, no vocals, no background ambience.',
  },
  /* ciljna glasnost v LUFS: glasba in tribuna povprečje, učinki najglasnejših 100 ms */
  cilj: { glasba: -20, ucinek: -16 },
  najvecKB: { glasba: 920, ucinek: 90 },
  /** Za primerjavo na strani za poslušanje: isti zvok iz sinteze igre. */
  async sinteza() { const { RaceAudio } = await import('../sound.js'); const a = new RaceAudio(); return (id) => { a.unlock({ posnetki: false }); setTimeout(() => a.play(id), 80); }; },
  items: () => [
    { id: 'dirka', name: 'Dirka', vrsta: 'glasba', group: 'Glasba', trajanje: 66, prompt: 'Tense but playful race underscore: fast pulsing synth bass ostinato, tight hi-hats and light toms, glassy mallet arpeggios, short staccato strings and a sneaky pluck hook. Suspenseful, exciting, A minor. Tempo exactly 132 BPM, 4/4, steady from the first beat to the last. Same energy throughout, no intro build-up, no ending, no fade-in or fade-out, no final hit: the music must be cut in the middle and loop seamlessly.' },
    { id: 'tribuna', name: 'Šum tribune', vrsta: 'glasba', slog: 'tribuna', group: 'Ambient', trajanje: 30, prompt: 'Medium-sized excited grandstand murmur before and during a race, steady chatter with light distant clapping. Constant level throughout, no single loud shout, no fade-in or fade-out, must loop seamlessly.' },
    U(T, 'navijanje', 'Navijanje', 4, 2.8, 'Grandstand crowd bursting into one excited cheer that swells quickly and fades out naturally, about two and a half seconds.', publika),
    U(D, 'stava', 'Stava', 1.5, 0.7, 'One bet placed: a small stack of casino chips dropped on a wooden table with a quick coin clink.'),
    U(D, 'cilj', 'Cilj', 3, 2.2, 'Finish line sting: one quick bright rising brass and bell flourish with a cymbal hit.', motiv),
    U(D, 'zmaga', 'Dobljena stava', 3.5, 3, 'Winning bet fanfare: joyful quick rising brass melody with coins cascading and a bright final chord.', motiv),
    U(D, 'poraz', 'Izgubljena stava', 2.5, 2, 'Lost bet sting: short funny descending muted trombone and pizzicato phrase, gentle, ends quietly.', motiv),
  ],
};
