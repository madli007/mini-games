// VRAŽJA GOSTILNA — zvok.config.js: seznam AI posnetkov (glasba plošče in mini iger, žamor z ognjem, vragov smeh, vrata) za tools/zvok.mjs; ostali zvoki so Kenney in sinteza (../view/sound.js).
const V = 'Vrag', ZANKA = 'Same energy throughout, no intro build-up, no ending, no fade-in or fade-out, no final hit: the music must be cut in the middle and loop seamlessly.';
const smeh = (id, name, trajanje, najvec, opis) => ({ id, name, vrsta: 'ucinek', group: V, trajanje, najvec, slog: 'smeh', prompt: `${opis} Starts immediately.` });

export default {
  title: 'Vražja gostilna', exportName: 'POSNETKI',
  slog: {
    glasba: 'Instrumental background music for a humorous party board game set in a devil\'s old alpine wine tavern at night. Original melody, clear memorable motif, warm acoustic mix, leaves room for sound effects, not tiring when repeated. No vocals, no choir words, no sound effects, no crowd.',
    zamor: 'Realistic cosy interior ambience for the background of a game. No music, no intelligible words, no single voice standing out, no footsteps close to the microphone.',
    smeh: 'Dry close-up one-shot cartoon character voice effect: a sly, mischievous but funny male devil innkeeper laughing. Only laughter, absolutely no words, no music, no background ambience, no reverb hall.',
    ucinek: 'Dry close-up one-shot game sound effect, punchy and slightly cartoonish, clean, short tail, no music, no voices, no background ambience, no reverb hall.',
  },
  /* ciljna glasnost v LUFS: glasba in žamor povprečje, učinki najglasnejših 100 ms */
  cilj: { glasba: -20, ucinek: -16 },
  najvecKB: { glasba: 920, ucinek: 90 },
  /** Za primerjavo na strani za poslušanje: dosedanji smeh in loputa vrat. */
  async sinteza() { const s = await import('../view/sound.js'); return (id) => { s.unlock({ posnetki: false }); setTimeout(() => (id === 'vrata' ? s.slam() : s.laugh()), 300); }; },
  items: () => [
    { id: 'plosca', name: 'Plošča', vrsta: 'glasba', group: 'Glasba', trajanje: 66, zanka: { preliv: 2, isci: 16 }, prompt: `Sly mysterious tavern waltz: accordion melody, plucked zither and acoustic guitar, upright bass on the first beat, soft clarinet answers. Cunning, cosy, a little spooky, D minor. Tempo exactly 126 BPM, 3/4 waltz time, steady from the first beat to the last. ${ZANKA}` },
    { id: 'mini', name: 'Mini igre', vrsta: 'glasba', group: 'Glasba', trajanje: 66, prompt: `Fast cheeky tavern polka for quick mini games: bouncy tuba and upright bass, off-beat accordion chops, quick clarinet and fiddle hook, hand claps, woodblock and brushed snare. Hectic, funny, competitive, D minor. Tempo exactly 144 BPM, 4/4, steady from the first beat to the last. ${ZANKA}` },
    { id: 'gostilna', name: 'Žamor in ogenj', vrsta: 'glasba', slog: 'zamor', group: 'Ambient', trajanje: 45, prompt: 'Small old wooden tavern in the evening: a crackling fireplace nearby, a low indistinct murmur of a few guests in the background, rare quiet clinks of mugs. Constant level throughout, no loud single event, no fade-in or fade-out, must loop seamlessly.' },
    smeh('smeh1', 'Smeh, kratek', 2, 1.3, 'One short sly chuckle, "heh-heh-heh" rhythm, low and raspy.'),
    smeh('smeh2', 'Smeh, škodoželjen', 3, 2.2, 'One gleeful gloating cackle that rises and then falls, raspy.'),
    smeh('smeh3', 'Smeh, globok', 3, 2, 'One deep booming belly laugh, theatrical and self-satisfied.'),
    { id: 'vrata', name: 'Vrata se zaloputnejo', vrsta: 'ucinek', group: 'Dogodki', trajanje: 2, najvec: 1.2, prompt: 'One heavy old wooden tavern door slammed shut with a big thud and an iron latch rattling into place. Starts immediately.' },
  ],
};
