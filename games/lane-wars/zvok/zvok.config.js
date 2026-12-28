// LANE WARS — zvok.config.js: seznam AI posnetkov (glasba in učinki) za tools/zvok.mjs; id učinka je ime v audio.js, z dodatkom »-različica«, kadar jih je več.
const G = (id, name, bpm, opis) => ({ id, name, vrsta: 'glasba', group: 'Glasba', trajanje: 66, prompt: `${opis} Tempo exactly ${bpm} BPM, 4/4, steady from the first beat to the last. Same energy throughout, no intro build-up, no ending, no fade-in or fade-out, no final hit: the music must be cut in the middle and loop seamlessly.` });
const U = (group, id, name, trajanje, najvec, opis, o = {}) => ({ id, name, vrsta: 'ucinek', group, trajanje, najvec, prompt: `${opis} Starts immediately.`, ...o });
const O = 'Orožja', P = 'Posebni napadi', D = 'Dogodki', stereo = { stereo: true }, motiv = { stereo: true, slog: 'motiv' };

export default {
  title: 'Lane wars', exportName: 'POSNETKI',
  /* skupni slog je v vsakem navodilu */
  slog: {
    glasba: 'Instrumental background music for a cartoon side-view battle strategy game. Clear memorable motif, warm punchy mix, leaves room for sound effects, not overpowering. No vocals, no choir words, no sound effects, no battle noise.',
    ucinek: 'Dry close-up one-shot game sound effect, punchy and slightly cartoonish, clean, short tail, no music, no voices, no background ambience, no reverb hall.',
    motiv: 'Short one-shot musical game sting, orchestral and slightly cartoonish, punchy, clean ending, no vocals, no background ambience.',
  },
  /* ciljna glasnost v LUFS: glasba povprečje, učinki najglasnejših 100 ms */
  cilj: { glasba: -20, ucinek: -16 },
  najvecKB: { glasba: 920, ucinek: 90 },
  /** Za primerjavo na strani za poslušanje: isti zvok iz sinteze igre. */
  async sinteza() { const { createAudio } = await import('../audio.js'), a = createAudio(); return (id) => { a.wake(); const [ime, r] = id.split('-'); setTimeout(() => a.play(ime, 0, { les: 0, kovina: 1, moderno: 3 }[r] ?? 1), 80); }; },
  items: () => [
    G('srednji', 'Srednji vek', 112, 'Medieval war march: deep war drums with a driving gallop, low brass, bold horn melody, rhythmic low strings and a light plucked lute layer. Heroic, D minor.'),
    G('meni', 'Meni', 84, 'Calm heroic main theme: soft French horns, harp arpeggios, warm strings and gentle frame drum. Hopeful, adventurous, C major.'),
    G('kamena', 'Kamena doba', 104, 'Prehistoric tribal groove: skin drums, hollow log drums, clicking bones and shakers, simple primitive bone flute motif. Playful but fierce, A minor pentatonic.'),
    G('smodnik', 'Doba smodnika', 116, 'Eighteenth century military march: crisp snare drum rolls, fifes, bright brass, bass drum and strings. Proud and determined, G minor.'),
    G('moderna', 'Moderna doba', 120, 'Tense modern military action score: pulsing low strings ostinato, tight percussion, metallic hits, muted brass, subtle bass pulse. Serious, E minor.'),
    G('vesolje', 'Vesoljska doba', 124, 'Futuristic space battle music: analog synthesizer arpeggio, deep synth bass, electronic drums, wide pads and a simple heroic synth lead. F minor.'),
    // najprej učinki prve dobe za potrditev (srednji vek)
    U(O, 'udarec-kovina', 'Udarec: kovina', 1, 0.45, 'One quick sword blade strike on a metal shield, bright steel clang, very short.'),
    U(O, 'puscica', 'Puščica', 1, 0.45, 'One bow release: string twang and a fast arrow whoosh, light and very short.'),
    U(O, 'kamen', 'Kamen', 1, 0.45, 'One stone thrown from a leather sling: quick snap and a short airy whoosh, very short.'),
    U(O, 'boom', 'Eksplozija ob zadetku', 1.5, 1.1, 'One heavy impact explosion: deep thump, debris and dirt scattering, short tail.'),
    U(D, 'padec', 'Padec enote', 1, 0.6, 'One armoured soldier falling to the ground: dull body thud with a light clatter of gear, no voice.'),
    U(P, 'olje', 'Vrelo olje', 4.5, 4.4, 'Boiling oil poured from a castle wall: heavy liquid splash at the start, then loud sizzling and bubbling fire that fades out at the end. Continuous for four seconds.', stereo),
    U(D, 'doba', 'Nova doba', 3, 2.9, 'Triumphant age-up fanfare: short bright brass and bell chord rising upwards with a shimmering sparkle, celebratory, ends cleanly.', motiv),
    // ostala orožja
    U(O, 'udarec-les', 'Udarec: les in kamen', 1, 0.45, 'One blow with a wooden club with a stone head: dull woody knock, very short.'),
    U(O, 'udarec-moderno', 'Udarec: moderno', 1, 0.45, 'One hit with an electric stun baton: sharp electric zap with a metallic thud, very short.'),
    U(O, 'mocno', 'Močan udarec', 1, 0.6, 'One extra strong critical hit: heavy crunchy smash with a low punch, short.'),
    U(O, 'skala', 'Skala', 1.2, 0.8, 'One wooden catapult arm releasing a heavy boulder: wooden creak-thunk and a low whoosh, short.'),
    U(O, 'krogla', 'Mušketa', 1, 0.6, 'One flintlock musket shot: sharp crack with a small puff of powder, short.'),
    U(O, 'bomba', 'Top', 1.5, 1, 'One cannon shot: deep powerful boom with a short rumble tail.'),
    U(O, 'granata', 'Granata', 1, 0.6, 'One mortar launch: hollow metallic tube "thoomp", short.'),
    U(O, 'sled', 'Strojnica', 1, 0.35, 'One very short burst of two or three modern rifle shots, tight and dry.'),
    U(O, 'zarek', 'Laser', 1, 0.45, 'One sci-fi laser blaster shot: fast descending zap, crisp, very short.'),
    U(O, 'mreza', 'Mreža', 1, 0.6, 'One fishing net thrown: rope and cloth fluttering whoosh with small weights rattling, short.', { prag: -28 }),
    U(O, 'harpuna', 'Harpuna', 1, 0.6, 'One harpoon launched: heavy spring thunk, steel spear whoosh, short.'),
    // posebni napadi: trajanje ustreza dogajanju na stezi
    U(P, 'creda', 'Čreda', 6, 4.4, 'Long stampede of mammoths: continuous thundering heavy hooves and ground rumble at full strength for five seconds without a pause, with one mammoth trumpet call in the first second.', { stereo: true, bledi: 1 }),
    U(P, 'salva', 'Topovska salva', 1.5, 0.85, 'One incoming cannonball: a single falling whistle, high to low pitch, lasting almost one second. Only the whistle, no explosion.', stereo),   // igra ga zaigra trikrat, za vsak udarec posebej (audio.js, PONOVI)
    U(P, 'topnistvo', 'Topniški napad', 4.5, 4.2, 'Modern artillery barrage: distant heavy guns firing and several incoming shell whistles overlapping for four seconds, fades out at the end.', stereo),
    U(P, 'orbita', 'Orbitalni žarek', 8.5, 8.3, 'Giant orbital laser beam: fast energy charge-up for half a second, then a powerful continuous humming and burning beam sweeping along the ground for seven seconds, powers down at the end.', { stereo: true, kakovost: 2 }),
    // dogodki
    U(D, 'elita', 'Elita', 1.8, 1.5, 'Short war horn call of two rising notes announcing an elite champion, powerful, ends cleanly.', motiv),
    U(D, 'baza', 'Zadetek baze', 1, 0.7, 'One heavy hit on a fortress wall: deep stone and wood crack with small debris, short.'),
    U(D, 'zaostritev', 'Zaostritev', 2.5, 2.3, 'Ominous warning: deep low brass drone with three big war drum hits, tension rising, ends cleanly.', motiv),
    U(D, 'zrusi', 'Padec baze', 3.5, 3.4, 'A fortress collapsing: huge explosion, crumbling walls and falling rubble, dust settling at the end.', stereo),
    U(D, 'zmaga', 'Zmaga', 3.5, 3.4, 'Victory fanfare: joyful brass and timpani, short rising melody with a bright final chord.', motiv),
    U(D, 'poraz', 'Poraz', 3, 2.9, 'Defeat sting: slow sad descending low brass and strings phrase, gentle, ends quietly.', motiv),
  ],
};
