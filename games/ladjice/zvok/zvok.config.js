// POTAPLJANJE LADJIC — zvok.config.js: seznam AI posnetkov (glasba, morje, učinki) za tools/zvok.mjs; id učinka je ime zvoka v ../audio.js.
const U = (group, id, name, trajanje, najvec, opis, o = {}) => ({ id, name, vrsta: 'ucinek', group, trajanje, najvec, prompt: `${opis} Starts immediately.`, ...o });
const O = 'Orožja', M = 'Morje in ladje', D = 'Oprema in dogodki', stereo = { stereo: true }, motiv = { stereo: true, slog: 'motiv' };

export default {
  title: 'Potapljanje ladjic', exportName: 'POSNETKI',
  slog: {
    glasba: 'Instrumental background music for a turn-based naval battle board game at night on a neon-lit ocean. Clear memorable motif, warm mix, leaves room for sound effects, not tiring when repeated. No vocals, no choir words, no sound effects, no waves, no explosions.',
    morje: 'Realistic calm nature ambience for the background of a game. No music, no voices, no birds, no thunder, no engine.',
    ucinek: 'Dry close-up one-shot game sound effect, punchy and slightly cartoonish, clean, short tail, no music, no voices, no background ambience, no reverb hall.',
    motiv: 'Short one-shot musical game sting, orchestral with a nautical feeling, slightly cartoonish, punchy, clean ending, no vocals, no background ambience.',
  },
  /* ciljna glasnost v LUFS: glasba in morje povprečje, učinki najglasnejših 100 ms */
  cilj: { glasba: -20, ucinek: -16 },
  najvecKB: { glasba: 920, ucinek: 90 },
  /** Za primerjavo na strani za poslušanje: isti zvok iz sinteze igre. */
  async sinteza() { const a = await import('../audio.js'); return (id) => { a.unlockAudio({ zOzadjem: false }); setTimeout(() => a.sfx(id, { sinteza: true }), 80); }; },
  items: () => [
    { id: 'dvoboj', name: 'Dvoboj', vrsta: 'glasba', group: 'Glasba', trajanje: 66, zanka: { preliv: 3.53, isci: 0.06 }, prompt: 'Tense but playful naval duel: low pulsing strings and soft synth bass ostinato, light ticking percussion, muted timpani, a sneaky clarinet and French horn motif with sparse sonar-like bell notes. Strategic, suspenseful, adventurous, D minor. Tempo exactly 100 BPM, 4/4, steady from the first beat to the last. Same energy throughout, no intro build-up, no ending, no fade-in or fade-out, no final hit: the music must be cut in the middle and loop seamlessly.' },
    { id: 'morje', name: 'Morje v ozadju', vrsta: 'glasba', slog: 'morje', group: 'Ambient', trajanje: 45, prompt: 'Open sea at night heard from a ship deck: gentle steady waves lapping against the wooden hull, soft water swishes and a light even breeze. Constant level throughout, no single loud wave, no fade-in or fade-out, must loop seamlessly.' },
    U(O, 'shot', 'Strel', 1.5, 0.7, 'One naval deck gun firing: tight deep cannon boom with a sharp crack, short.'),
    U(O, 'whistle', 'Izstrelek v zraku', 1, 0.45, 'One incoming shell: a single quick falling whistle from high to low pitch, less than half a second. Only the whistle, no explosion.'),
    U(O, 'torpedo', 'Torpedo', 3, 1.2, 'Torpedo running under water: a short compressed air launch burst, then a continuous fast whirring propeller with rushing bubbles at full strength for two seconds, fading away at the very end. No explosion.', stereo),
    U(O, 'meteor', 'Meteor', 1.5, 0.75, 'One fiery meteor falling from the sky: roaring burning whoosh with descending pitch, short, no impact, no explosion.', stereo),
    U(O, 'emp', 'EMP', 1.5, 1, 'One electromagnetic pulse blast: electric surge zap followed by crackling and electronics powering down.', stereo),
    U(M, 'splash', 'Pljusk ob zgrešenem', 1.5, 0.9, 'One cannon shell plunging into the sea: big deep splash with water drops falling back, no explosion.'),
    U(M, 'hit', 'Zadetek', 1.5, 1, 'One shell hitting a steel warship: powerful explosion with metallic crunch and a little debris, short tail.'),
    U(M, 'sink', 'Potop', 3.5, 2.4, 'One ship sinking: groaning bending steel hull, rushing water and big air bubbles rising, fading out at the end. Continuous for two and a half seconds.', stereo),
    U(M, 'decoy', 'Vaba', 1.2, 0.6, 'One inflatable rubber balloon decoy popping and quickly deflating with a funny squeaky raspberry, short.'),
    U(D, 'ping', 'Sonar', 2.5, 1.7, 'One classic submarine sonar ping: a single clear high tone with a soft underwater echo tail.'),
    U(D, 'shield', 'Ščit', 1.5, 0.8, 'One energy shield deflecting: bright metallic glassy ding with a short humming shimmer.'),
    U(D, 'repair', 'Popravilo', 2, 1, 'Ship repair: a ratchet wrench clicking rapidly and continuously for one second while tightening a steel bolt, ends with a solid metallic clunk.'),
    U(D, 'crate', 'Zaboj', 1.5, 0.9, 'One reward pickup: a small wooden crate cracks open followed by a bright cheerful rising chime.', stereo),
    U(D, 'win', 'Zmaga', 3.5, 3.2, 'Victory fanfare: joyful brass, timpani and a ship bell, short rising melody with a bright final chord.', motiv),
    U(D, 'lose', 'Poraz', 3, 2.8, 'Defeat sting: slow sad descending low brass and accordion phrase, gentle, ends quietly.', motiv),
  ],
};
