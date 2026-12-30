// KAZINO — zvok.config.js: seznam AI posnetkov (glasbena podlaga in fanfare za največje dobitke) za tools/zvok.mjs; ostali učinki so Kenney in sinteza (../sound.js).
const fanfara = (id, name, trajanje, najvec, prompt) => ({ id, name, vrsta: 'ucinek', group: 'Fanfare', trajanje, najvec, stereo: true, prompt: `${prompt} Starts immediately at full energy and ends with a clear final chord and a short natural tail.` });

export default {
  title: 'Kazino', exportName: 'POSNETKI',
  slog: {
    glasba: 'Instrumental background music for a friendly play-money slot machine game with an alpine fairy-tale theme. Original melody, clear but relaxed motif, warm polished mix, leaves room for sound effects, not tiring when repeated. No vocals, no choir words, no sound effects, no coins, no slot machine noises, no crowd.',
    ucinek: 'Short celebratory instrumental fanfare for a win in a friendly play-money slot machine game with an alpine fairy-tale theme. Original melody, bright, joyful, polished, recorded at full level, D major. No vocals, no speech, no crowd, no applause, no background ambience.',
  },
  /* ciljna glasnost v LUFS: glasba povprečje, fanfare najglasnejših 100 ms */
  cilj: { glasba: -20, ucinek: -16 },
  najvecKB: { glasba: 920, ucinek: 110 },
  items: () => [
    { id: 'podlaga', name: 'Podlaga', vrsta: 'glasba', group: 'Glasba', trajanje: 66, prompt: 'Relaxed swinging lounge groove: walking upright bass, brushed drums, vibraphone and mellow electric piano, a playful accordion hook and light plucked zither answers. Cosy, elegant, slightly cheeky, D major. Tempo exactly 112 BPM, 4/4, steady from the first beat to the last. Same energy throughout, no intro build-up, no ending, no fade-in or fade-out, no final hit: the music must be cut in the middle and loop seamlessly.' },
    fanfara('fanfara-mega', 'Mega dobitek', 5, 3.2, 'Quick rising brass and accordion fanfare with glockenspiel sparkle and one timpani roll, about three seconds.'),
    fanfara('fanfara-epic', 'Epski dobitek', 6, 4.5, 'Big triumphant fanfare: full brass, alpine horns, accordion runs, timpani and crash cymbal, sparkling bells climbing upwards, about four seconds.'),
    fanfara('fanfara-jackpot', 'Skupni jackpot', 9, 7, 'The grandest jackpot fanfare of all: a dramatic timpani roll, blazing brass and alpine horns, racing accordion and strings, church-like bells and a shower of glittering chimes, a huge final chord, about seven seconds.'),
  ],
};
