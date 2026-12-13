/* =====================================================================
   ARKANA — prompti za slikovni model (ilustracije kart kot slike).
   promptFor(card) → { id, name, prompt, draft } · PILOT: 6 poskusnih kart (ena na element).
   Prompti so v angleščini (slikovni modeli jo razumejo najbolje); imena in pregovori ostanejo slovenski.
   Karta s ročnim opisom v SUBJECTS ima draft: false; ostale dobijo samodejni osnutek iz podatkov karte
   (rod, element, dodatki, barve, pregovor) — pred risanjem ga preglej in raje dopiši opis v SUBJECTS.
   Seznam slik za tools/art.mjs: art.config.js (node tools/art.mjs prompts arkana …). Brez DOM-a.
   ===================================================================== */

/** Skupni slog za vse karte (en sam vir: enak v vsakem promptu, sicer slog med kartami leze narazen). */
export const STYLE = [
  'Painted fantasy trading-card illustration, flat gouache look with a limited palette, visible soft brush texture,',
  'bold readable silhouette, gentle warm rim light, Slovenian / Slavic folk-tale atmosphere.',
  'Folk-art ornament appears only where it would really exist: embroidered on clothing or carved on objects a character wears or holds.',
  'Never put ornaments, symbols or decorative patterns in the sky or background, and never on an animal\'s fur, feathers or skin.',
  'One clear subject, centered and fully inside the frame (no wings, horns or limbs touching or cut by the edge), with generous empty margin on all sides (the image is cropped to a wider or taller window on small cards).',
  'Landscape 4:3 composition. Simple atmospheric background, no clutter.',
].join(' ');

/** Česa ne sme biti. */
export const AVOID = 'No text, no letters, no numbers, no card frame, no border, no logo, no watermark, no signature; not photorealistic, not a 3D render, not anime.';

/** Tehnične zahteve (za človeka in za README). */
export const SPEC = {
  aspect: '4:3 (ležeče)',
  export: '768 × 576 px',
  format: 'WebP (kakovost ~80); PNG/JPG gre, a je večje',
  maxKB: 150,
  name: '<id karte>.webp v games/arkana/art/img/',
};

const ELEMENT = {
  Ogenj: { en: 'fire', scene: 'summer night with bonfires, glowing embers and sparks' },
  Voda: { en: 'water', scene: 'river, lake or marsh with mist, reeds and reflections' },
  Zemlja: { en: 'earth', scene: 'beech forest, mossy rocks, mine tunnels or mountain stone' },
  Zrak: { en: 'air', scene: 'windswept karst plateau or high sky with the bora wind and fast clouds' },
  Svetloba: { en: 'light', scene: 'Julian Alps at dawn, golden morning light, alpine flowers' },
  Senca: { en: 'shadow', scene: 'moonlit night, fog and dark forest' },
};

const ROD = {
  Duh: 'spirit', Zver: 'beast', 'Škrat': 'gnome', Junak: 'hero', Vila: 'fairy (vila)', Ptica: 'bird',
  Zmaj: 'dragon', Vodni: 'water creature', Velikan: 'giant',
};

const EXTRA = {
  plamen: 'flames', rep: 'long tail', kapa: 'pointed cap', rogovi: 'horns', zvonec: 'large cowbells', krila: 'wings',
  greben: 'big comb', krona: 'crown', sulica: 'spear', 'soncni-sij': 'sun halo', klesce: 'big claws', plavuti: 'fins',
  kristali: 'ice crystals', proga: 'striped face', kramp: 'pickaxe', luc: 'small lantern', brada: 'long beard',
  kamni: 'stone body', drevo: 'uprooted tree', smreke: 'spruces growing on the shoulders', mec: 'sword', prstan: 'stolen ring',
  griva: 'flowing mane', tancica: 'veil', scit: 'shield', nit: 'thread of fate', 'zlati-rogovi': 'golden horns',
  zvezda: 'morning star', ovratnica: 'spiked collar',
};

const OBJ = {
  kres: 'a tall bonfire', plamen: 'a burst of flame', zvonec: 'kurent cowbells', val: 'a great wave', megla: 'drifting fog',
  skala: 'a falling rockslide', skrinja: 'a buried treasure chest', kamen: 'a solid boulder', vrtinec: 'a whirlwind',
  pero: 'a feather in the wind', krilo: 'a single great wing', vrc: 'a clay jug of spring water', roza: 'a mountain flower',
  scit: 'a glowing shield', svitek: 'an old scroll', sveca: 'a black candle', oko: 'an evil eye', rog: 'a golden horn',
  napoj: 'a potion bottle with herbs', razpoka: 'a cracking ground', 'zid-ognja': 'a wall of fire', slama: 'a straw bale catching a spark',
  'vrtinec-vode': 'a river whirlpool', jama: 'a cave entrance', zid: 'a stone wall', sonce: 'a blinding sun', zanka: 'a noose of shadow',
  mreza: 'a spider web', ogledalo: 'an ornate mirror', verige: 'heavy chains', sod: 'an empty wooden barrel',
};

/** Ročni opisi (najboljši rezultat). Ključ = id karte. */
export const SUBJECTS = {
  'kresna-noc': 'Midsummer night (kres): a tall bonfire on a hilltop, sparks spiralling into a starry sky, other small bonfires glowing on distant hills, a ring of wildflower wreaths on the grass around the fire. No people in focus.',
  'povodni-moz': 'Povodni mož, the Slovenian water man, rising waist-deep from a dark river: tall, blue-green skin, long dripping beard of river weed, fins on the forearms, a crown of shells and river pebbles, pale cyan glowing eyes, a swirling current around him, one hand reaching out invitingly. Regal and menacing.',
  perkmandeljc: 'Perkmandeljc, the mine gnome of Idrija: a small old miner with a long white beard, red pointed cap and leather miner\'s apron, holding a little oil lamp, standing in a timber-propped mine tunnel with red cinnabar veins in the rock; a piece of bread left on a rock ledge as an offering.',
  'orel-s-triglava': 'A golden eagle seen from the side, gliding with wings fully spread across the frame, close to the viewer. Behind it, clearly recognisable, Mount Triglav in the Julian Alps: one massive grey limestone mountain with a broad, slightly rounded summit flanked by two lower shoulders (three "heads"), a huge steep rock wall on its north face and patches of snow in the gullies. Far below, three green glacial valleys meet in light haze. Clear open sky with a few wind-torn clouds; the sky is empty of any symbols, ornaments or decorations.',
  zlatorog: 'Zlatorog, a white Alpine chamois (Rupicapra rupicapra), NOT a goat: slender, sure-footed body, short smooth white coat without a beard or long fur, a slim neck and a small head with a dark facial stripe softened to pale grey; two short horns that rise straight up and hook sharply backwards at the tips, made of shining gold. He stands on a narrow limestone ledge below Triglav at dawn, looking out over the valley; small pink Triglav roses (alpine cinquefoil) grow from cracks in the rock where drops of his blood once fell; a soft golden glow comes from the horns only.',
  mora: 'Mora, the nightmare spirit: a gaunt shadowy woman in a long dark veil with glowing magenta eyes, crouching over a sleeping person in a dim old farmhouse bedroom; moonlight through a small window; wisps of dreams drawn out like smoke toward her.',
};

/** Poskusne karte: ena na element, različne redkosti, en urok. */
export const PILOT = ['kresna-noc', 'povodni-moz', 'perkmandeljc', 'orel-s-triglava', 'zlatorog', 'mora'];

function autoSubject(card) {
  const el = ELEMENT[card.element];
  if (card.type === 'bitje') {
    const extras = (card.art?.x || []).map(x => EXTRA[x]).filter(Boolean);
    return `"${card.name}" from Slovenian folklore: a ${el ? el.en + ' ' : ''}${ROD[card.rod] || 'creature'}${extras.length ? ' with ' + extras.join(', ') : ''}. Mood from its card saying (Slovenian): "${card.flavor}".`;
  }
  const obj = OBJ[card.art?.obj] || 'a magical object';
  const kind = card.type === 'urok' ? 'spell' : 'trap';
  return `A ${kind} card "${card.name}": ${obj} as the central motif${el ? `, ${el.en} magic` : ''}. Mood from its card saying (Slovenian): "${card.flavor}".`;
}

/** Prompt za eno karto. */
export function promptFor(card) {
  const el = ELEMENT[card.element];
  const manual = SUBJECTS[card.id];
  const palette = card.art?.c ? ` Palette hint: main colour ${card.art.c}, accent ${card.art.a || card.art.c}.` : '';
  const scene = el ? ` Setting: ${el.scene}.` : ' Setting: neutral misty twilight.';
  const rare = card.rarity === 'ultra' || card.rarity === 'super' ? ' Epic, legendary presence.' : '';
  return {
    id: card.id, name: card.name, rarity: card.rarity, element: card.element || '—', draft: !manual,
    prompt: `${manual || autoSubject(card)}${scene}${palette}${rare} ${STYLE} ${AVOID}`,
  };
}
