// SMUČARSKI SKOKI — zvok.config.js: seznam AI posnetkov (glasba v meniju, zanke prizorišča in učinki) za tools/zvok.mjs; raba v audio.js.
/* Zanka je za orodje »glasba« (sklene jo in zapiše loopStart/loopEnd), le slog ima svoj. Višino in glasnost ji v igri določa hitrost. */
const Z = (id, name, trajanje, opis) => ({ id, name, vrsta: 'glasba', slog: 'zanka', group: 'Zanke prizorišča', trajanje, zanka: { preliv: 1.5, isci: 2 }, prompt: `${opis} Constant level and character from the first moment to the last, no fade-in, no fade-out, no single standout events: it must loop seamlessly.` });
const U = (group, id, name, trajanje, najvec, opis, o = {}) => ({ id, name, vrsta: 'ucinek', group, trajanje, najvec, prompt: `${opis} Starts immediately.`, ...o });
const S = 'Skok', P = 'Publika', publika = { stereo: true, slog: 'publika', bledi: 0.8 };

export default {
  title: 'Smučarski skoki', exportName: 'POSNETKI',
  /* skupni slog je v vsakem navodilu */
  slog: {
    glasba: 'Instrumental background music for a ski jumping game menu. Clear friendly motif, warm mix, not overpowering. No vocals, no sound effects, no crowd.',
    zanka: 'Continuous realistic ambience bed for a ski jumping game, no music, no announcer, no intelligible speech.',
    publika: 'Realistic outdoor crowd recording at a ski jumping event, a few thousand spectators heard from the outrun, no music, no announcer, no intelligible words.',
    ucinek: 'Realistic dry close-up one-shot sound effect for a ski jumping game, clean, no music, no voices, no background ambience.',
    motiv: 'Short one-shot musical sting for a winter sports broadcast, clean ending, no vocals, no background ambience.',
  },
  /* ciljna glasnost v LUFS: glasba in zanke povprečje, učinki najglasnejših 100 ms */
  cilj: { glasba: -20, ucinek: -16 },
  najvecKB: { glasba: 750, ucinek: 90 },
  /** Za primerjavo na strani za poslušanje: isti zvok iz sinteze igre. */
  async sinteza() {
    const { Audio } = await import('../audio.js'), a = new Audio({ posnetki: null });
    const kako = { vzklik: () => a.cheer(1.2), ploskanje: () => a.cheer(0.5), razocaranje: () => a.groan(), zvonci: () => a.bells(14), start: () => a.whoosh(), odriv: () => a.takeoff(false), pristanek: () => a.land(0.3), padec: () => a.crash(), fanfara: () => a.fanfare() };
    return (id) => { a.unlock(); setTimeout(() => kako[id]?.(), 80); };
  },
  items: () => [
    { id: 'meni', name: 'Meni', vrsta: 'glasba', group: 'Glasba', trajanje: 66, prompt: 'Uplifting alpine winter sports theme: light acoustic guitar and plucked strings, soft accordion and warm horns, gentle brushed drums, sparkling glockenspiel. Fresh mountain morning, relaxed anticipation, G major. Tempo exactly 96 BPM, 4/4, steady from the first beat to the last. Same energy throughout, no intro build-up, no ending, no fade-in or fade-out, no final hit: the music must be cut in the middle and loop seamlessly.' },
    Z('veter', 'Veter v letu', 16, 'Strong steady wind rushing past the ears of a ski jumper in flight: full airy roar with a low body, no whistling tone.'),
    Z('smuci', 'Drsenje smuči', 16, 'Two jumping skis gliding fast in an icy inrun track: steady smooth hissing and fine scraping of snow and ice, close-up, no turns, no steps, no wind.'),
    Z('publika', 'Šum prizorišča', 24, 'Large outdoor crowd waiting at a ski jumping stadium: steady lively murmur of thousands of people, a few very distant cowbells blended into the background, no cheering, no clapping.'),
    U(P, 'vzklik', 'Vzklik', 6, 5, 'Crowd erupts in a big joyful cheer after a very long jump: instant roar, whistles and applause, gradually fading at the end.', publika),
    U(P, 'ploskanje', 'Ploskanje', 4.5, 3.5, 'Crowd gives friendly moderate applause with a few cheers after a decent jump, fading at the end.', publika),
    U(P, 'razocaranje', 'Razočaranje', 4, 3, 'Crowd reacts to a fall with one collective disappointed "ohhh" groan, falling in pitch, then quiets down.', publika),
    U(P, 'zvonci', 'Kravji zvonci', 5, 4.2, 'Spectators vigorously shaking several large Alpine cowbells of different sizes: rhythmic metallic clanking at full strength for four seconds, only the bells.', { stereo: true, bledi: 0.6 }),
    U(S, 'start', 'Štart z zaletišča', 1.5, 0.9, 'A ski jumper pushes off the start bar and the skis drop into the icy track: soft wooden knock and a short accelerating snow swish.'),
    U(S, 'odriv', 'Odriv z mize', 1.2, 0.7, 'A ski jumper leaps off the end of the table: a quick powerful clap of skis leaving the ice and a short burst of air.'),
    U(S, 'pristanek', 'Pristanek', 1.5, 1, 'Two long skis landing hard on packed snow: deep thump with a sharp slap of skis and a short spray of snow.'),
    U(S, 'padec', 'Padec', 3.5, 2.6, 'A ski jumper crashes and tumbles down the packed snow slope: heavy body thuds, clattering skis and sliding snow, slowing to a stop, no voice.', { bledi: 0.5 }),
    U('Dogodki', 'fanfara', 'Fanfara', 3.5, 2.9, 'Bright celebratory brass fanfare with timpani: short rising four-note call ending on a proud held chord, C major.', { stereo: true, slog: 'motiv', bledi: 0.4 }),
  ],
};
