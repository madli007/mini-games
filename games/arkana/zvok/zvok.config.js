// ARKANA — zvok.config.js: seznam AI posnetkov (klic vsakega legendarnega bitja ob priklicu) za tools/zvok.mjs; ostali učinki so Kenney in sinteza (../sound.js), glasba je iz kode (../music.js).
/* id = id karte; klic dobi vsako bitje, za katero velja isLegend (../ui/fx.js: ultra redko). Brez besed: posnetki niso govor. */
const klic = (group, id, name, prompt) => ({ id, name, group, vrsta: 'ucinek', trajanje: 4, najvec: 2.4, prompt: `${prompt} Starts immediately, then a short natural tail.` });

export default {
  title: 'Arkana', exportName: 'POSNETKI',
  slog: {
    ucinek: 'One-shot signature sound for the arrival of a legendary creature in a fantasy card game based on Slovenian folk tales. Cinematic, powerful, distinct character, clearly audible and recorded at full level. A single short sound event of about two seconds. No words, no speech, no singing, no music bed, no background ambience.',
  },
  /* ciljna glasnost v LUFS najglasnejših 100 ms */
  cilj: { glasba: -20, ucinek: -16 },
  najvecKB: { glasba: 920, ucinek: 60 },
  items: () => [
    klic('Zmaji', 'zmaj-smarne-gore', 'Zmaj s Šmarne gore', 'A huge old fire dragon waking up: a deep rumbling growl opening into a roar with a burst of flame.'),
    klic('Zmaji', 'vetrni-zmaj', 'Vetrni zmaj z Nanosa', 'A slender wind dragon: a high piercing screech carried by a strong gust of wind and two beats of huge feathered wings.'),
    klic('Zmaji', 'trot', 'Trot, zmaj teme', 'A monstrous dragon of darkness: a very low, hollow, menacing roar that seems to suck the air in, with a dark sub-bass swell.'),
    klic('Zmaji', 'barjanski-zmaj', 'Barjanski zmaj', 'A marsh dragon rising from a swamp: a wet gurgling growl turning into a roar, heavy water splashing off its body.'),
    klic('Junaki', 'kresnik', 'Kresnik, sin sonca', 'A radiant sun hero appears: a bright metallic golden shimmer swelling into a warm burst of solar fire and a ringing golden disc.'),
    klic('Junaki', 'speci-kralj', 'Speči kralj pod goro', 'A sleeping king awakens under a mountain: stone cracking and grinding open, then a heavy sword drawn slowly from its scabbard with a long ring.'),
    klic('Junaki', 'zeleni-lovec', 'Zeleni lovec', 'A mountain hunter: one short bold call of an old hunting horn echoing between alpine rock walls.'),
    klic('Junaki', 'krsnik', 'Krsnik', 'A good shaman turning into a spirit animal: a quick whoosh of white light, a sharp clear bell-like strike and a short fierce wolf-like snarl.'),
    klic('Zveri in duhovi', 'zlatorog', 'Zlatorog', 'A magical white chamois with golden horns: a sharp proud animal snort, hooves striking rock twice, and a pure ringing shimmer of gold.'),
    klic('Zveri in duhovi', 'morana', 'Morana, gospa zime', 'The lady of winter and death: an icy breath of wind, frost crackling quickly over a surface and a cold ghostly female sigh without words.'),
    klic('Zveri in duhovi', 'ognjeni-mejas', 'Ognjeni mejaš', 'A burning ghost of a man: a flame igniting with a roar, crackling embers and a tormented hollow ghostly moan without words.'),
    klic('Zveri in duhovi', 'vodja-divje-jage', 'Vodja divje jage', 'The wild hunt rushing through the night sky: storm wind, a ghostly horse neighing and spectral hounds howling as they sweep past.'),
    klic('Zveri in duhovi', 'vrhovna-coprnica', 'Vrhovna coprnica s Slivnice', 'The head witch: a short sinister cackling laugh without words, a crack of magic and a swirling whoosh.'),
    klic('Vode in velikani', 'povodni-moz', 'Povodni mož iz Ljubljanice', 'A water man rising from a deep river: a rush of water and bubbles, a big splash and a deep gurgling growl.'),
    klic('Vode in velikani', 'gospodar-jezera', 'Gospodar Cerkniškega jezera', 'The lord of a vanishing karst lake: water roaring up from underground caves in a mighty surge with a deep booming resonance.'),
    klic('Vode in velikani', 'ajd', 'Ajd, zadnji velikan', 'The last stone giant: one colossal ground-shaking footstep, rocks tumbling and a deep slow groan of a giant.'),
    klic('Vode in velikani', 'mrak', 'Mrak, duh Barja', 'A giant shadow spirit of a foggy marsh: a very deep eerie drone growl swelling out of the fog with a whispering, breathy hiss, no words.'),
  ],
};
