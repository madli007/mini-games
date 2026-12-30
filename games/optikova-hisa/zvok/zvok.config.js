// OPTIKOVA HIŠA — zvok.config.js: seznam AI posnetkov (trije ambienti hiše) za tools/zvok.mjs; glasba je sinteza (../view/music.js), učinki so Kenney in sinteza (../view/sound.js).
/* Ambient ne sme posnemati zvokov igre: brez zvoncev, ur, tiktakanja, klikov, trkanja, korakov, glasov in radia (sicer bi igralec v njem iskal namig). */
const ZANKA = 'Recorded close with a sensitive microphone at a full, healthy recording level: every element is clearly audible and detailed, never near-silent room tone and no low rumble. Even level from start to end, no fade-in or fade-out, must loop seamlessly.';
const ambient = (id, name, prompt) => ({ id, name, vrsta: 'glasba', slog: 'ambient', group: 'Ambient', trajanje: 50, stereo: true, prompt: `${prompt} ${ZANKA}` });

export default {
  title: 'Optikova hiša', exportName: 'POSNETKI',
  slog: {
    ambient: 'Realistic detailed nature and place ambience for a calm mystery puzzle game in an old house. Warm and slightly mysterious. No music, no voices, no footsteps, no bells, no clocks, no knocking.',
  },
  /* ciljna povprečna glasnost v LUFS; v igri je ambient precej tišji (view/music.js, AMBIENT) */
  cilj: { glasba: -24, ucinek: -16 },
  najvecKB: { glasba: 700, ucinek: 90 },
  items: () => [
    ambient('hisa', 'Hiša in delavnica', 'Steady light rain falling on the window panes and roof of an old wooden house, heard from inside, with a soft breathy wind around the walls and occasional slow creaks of old timber.'),
    ambient('klet', 'Klet', 'A large empty vaulted stone wine cellar: a deep hollow draught of air humming through the vaults, clearly audible, and single soft round water drops falling into a still puddle one at a time, a few seconds apart, each with a gentle stone echo. No running water, no stream, no rain, no hiss.'),
    ambient('vrt', 'Zimski vrt', 'A small stone fountain splashing gently in an old glass conservatory full of plants, large leaves rustling in a light breeze, soft night crickets outside the glass.'),
  ],
};
