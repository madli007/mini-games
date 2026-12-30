// GNEČA — zvok.config.js: seznam AI posnetkov (glasba, veliki dogodki) za tools/zvok.mjs; id učinka je ime zvoka v ../audio.js.
const U = (id, name, trajanje, najvec, opis, o = {}) => ({ id, name, vrsta: 'ucinek', group: 'Dogodki', trajanje, najvec, stereo: true, prompt: `${opis} Starts immediately.`, ...o });
const ZANKA = 'Same energy throughout, no intro build-up, no ending, no fade-in or fade-out, no final hit: the music must be cut in the middle and loop seamlessly.';

export default {
  title: 'Gneča', exportName: 'POSNETKI',
  slog: {
    glasba: 'Instrumental background music for a colourful casual 3D arcade game about a cannon that shoots crowds of tiny cartoon runners. Clear memorable motif, clean punchy mix, leaves room for sound effects, not tiring when repeated. No vocals, no choir words, no sound effects.',
    ucinek: 'Dry close-up one-shot game sound effect, punchy and cartoonish, clean, short tail, no music, no voices, no background ambience, no reverb hall.',
    motiv: 'Short one-shot musical game sting, playful brass and percussion, cartoonish, punchy, clean ending, no vocals, no background ambience.',
  },
  /* ciljna glasnost v LUFS: glasba povprečje, učinki najglasnejših 100 ms */
  cilj: { glasba: -20, ucinek: -16 },
  najvecKB: { glasba: 920, ucinek: 90 },
  /** Za primerjavo na strani za poslušanje: isti zvok iz sinteze igre. */
  async sinteza() { const { Audio } = await import('../audio.js'); const a = new Audio(); return (id) => { a.muted = false; a.unlock({ posnetki: false }); setTimeout(() => a[id]?.(), 80); }; },
  items: () => [
    { id: 'meni', name: 'Meni', vrsta: 'glasba', group: 'Glasba', trajanje: 66, prompt: `Relaxed cheerful map-screen groove: plucked pizzicato strings, marimba, soft round bass, light finger snaps and shaker, a whistling-like flute hook. Sunny, curious, G major. Tempo exactly 100 BPM, 4/4, steady from the first beat to the last. ${ZANKA}` },
    { id: 'igra', name: 'Igra', vrsta: 'glasba', group: 'Glasba', trajanje: 66, prompt: `Driving playful battle march: marching snare and toms, bouncy synth bass, staccato brass stabs and a catchy marimba and pluck hook. Energetic, mischievous, forward-pushing, E minor. Tempo exactly 128 BPM, 4/4, steady from the first beat to the last. ${ZANKA}` },
    U('giant', 'Moj velikan', 2, 1.1, 'One friendly giant launched from a big cannon: deep hollow cannon thump followed by one heavy earth-shaking footstep with a low rumble.'),
    U('egiant', 'Sovražni velikan', 2.5, 1.5, 'One hostile stone giant arriving: a single menacing low brass-like monster growl with one heavy stomp and gravel rattle.'),
    U('crash', 'Padec stolpa', 3.5, 2.6, 'One tall stone tower collapsing: sharp crack, then big stone blocks tumbling and crashing down with a deep rumble and settling debris.'),
    U('fanfare', 'Zmaga', 3.5, 3, 'Victory fanfare: quick joyful rising brass melody with snare roll and a bright final chord.', { slog: 'motiv' }),
    U('lose', 'Poraz', 3, 2.4, 'Defeat sting: funny sad descending muted trombone phrase, gentle, ends quietly.', { slog: 'motiv' }),
  ],
};
