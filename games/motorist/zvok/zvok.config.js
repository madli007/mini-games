// MOTORIST — zvok.config.js: seznam AI skladb za tools/zvok.mjs, ena na temo prog (katera tema dobi katero, je v ../glasba.js). Imena ne smejo biti enaka posnetkom Kenney v ../sounds/ (land, crash …).
// zanka: dolžina mora biti celo število taktov in cela fraza; privzeto iskanje je pri treh skladbah izbralo 26,08, 31 in 29,5 takta.
const G = (id, name, bpm, opis, zanka) => ({ id, name, vrsta: 'glasba', group: 'Glasba', trajanje: 66, zanka, prompt: `${opis} Tempo exactly ${bpm} BPM, 4/4, steady from the first beat to the last. Same energy throughout, no intro build-up, no ending, no fade-in or fade-out, no final hit: the music must be cut in the middle and loop seamlessly.` });

export default {
  title: 'Motorist', exportName: 'POSNETKI',
  slog: {
    glasba: 'Instrumental background music for a side-view motorcycle trials game: balancing a dirt bike over obstacles, focused, rhythmic and quietly adventurous. A constantly running engine sound occupies the low range (50-400 Hz), so keep the bass light and short, no sustained low drones, no buzzy sawtooth or distorted guitar chords; let clear mid and high instruments carry a short memorable motif with plenty of space. Not tiring when repeated many times. No vocals, no choir, no sound effects, no engine or vehicle sounds.',
    ucinek: 'Dry close-up one-shot game sound effect, clean, short tail, no music, no voices.',
  },
  cilj: { glasba: -20, ucinek: -16 },
  najvecKB: { glasba: 920, ucinek: 90 },
  items: () => [
    G('kamnolom', 'Kamnolom', 104, 'Sunny dusty quarry, laid-back desert blues rock: clean twangy slide guitar motif, muted acoustic guitar picking, shaker, hand claps, light dry drum kit. E minor pentatonic, warm and confident.', { isci: 12 }),
    G('gozd', 'Gozd', 112, 'Lively forest trail, folk adventure: picked banjo and mandolin, light fiddle motif, bodhran-like soft hand drum, tambourine. G major, fresh and outdoorsy.'),
    G('gradbisce', 'Gradbišče', 116, 'Busy sunny construction site, cheeky funk: clean wah guitar, short clavinet riff, cowbell and woodblock groove, tight drums, small brass section stabs used sparingly. D dorian, playful swagger.'),
    G('tovarna', 'Tovarna', 120, 'Glowing aluminium foundry at dusk, light industrial groove: metallic pitched percussion ostinato, plucked synth motif, crisp hi-hats, dry snare, airy tense strings high above. A minor, determined and hypnotic, not aggressive.', { preliv: 4, isci: 2 }),
    G('zima', 'Zima', 100, 'Crisp snowy mountain ridge: glassy electric piano and bells motif, soft plucked harp, airy pads in the high register, brushed electronic beat. B minor, calm, cold and concentrated with gentle forward motion.'),
    G('neon', 'Neonska noč', 118, 'Neon city rooftops at night, synthwave: bright arpeggiated synth, glossy bell-like lead motif, gated snare, crisp electronic drums, short plucked bass notes. F sharp minor, cool and driving.', { preliv: 6, isci: 4 }),
  ],
};
