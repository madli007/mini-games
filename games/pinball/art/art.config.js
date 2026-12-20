/* =====================================================================
   PINBALL — naslovnica in »backglass« vsake mize (node tools/art.mjs … pinball; potek: CLAUDE.md → »Grafika z AI«).
   Naslovnica: vrh začetnega menija (čez spodnji del pride naslov). Backglass: slika ohišja nad DMD-jem; na telefonu se
   pokaže le srednji pas slike, zato je motiv na sredini višine. Prikaz in rezerva: ../src/engine/backglass.js.
   ===================================================================== */

/** Skupni slog (enak v vsakem promptu). */
export const STYLE = [
  'Painted pinball-machine artwork in the spirit of a classic arcade translite, in one cohesive modern style: bold clean shapes,',
  'rich saturated colours, dramatic rim light, soft painterly shading, gentle bloom on light sources, as if lit from behind.',
  'Deep dark background that fades almost to black toward all four edges. Wide 16:9 landscape composition, clear silhouettes, uncluttered.',
].join(' ');

/** Česa ne sme biti. */
export const AVOID = [
  'No text, no letters, no numbers or digits anywhere, no score display, no UI, no logo, no brand name, no trademark, no watermark,',
  'no signature, no frame or border, no pinball cabinet around the picture. No copyrighted characters, no recognisable real people. Not photorealistic, not anime.',
].join(' ');

const COVER = 'The lower third of the picture is calm and dark, because a title is laid over it; the subject sits in the upper two thirds.';
const GLASS = 'The scene fills the whole 16:9 frame edge to edge with real, sharp detail at the top and bottom too (never a narrow panorama padded with blurred, mirrored or empty bands). The main subjects are vertically centred with comfortable space above them and nothing cropped, because the middle of the picture is also shown as a wider strip.';

export default {
  title: 'Pinball — naslovnice in backglass',
  imgDir: 'img/', exportName: 'PINBALL_ART',
  manifestNote: 'Naslovnice in backglass miz (ustvari: node tools/art.mjs manifest pinball — ne urejaj ročno).',
  sourceHint: 'games/pinball/art/art.config.js',
  spec: { w: 1280, h: 720, aspect: '16:9', orientation: 'ležeče', maxKB: 180, format: 'webp' },
  style: STYLE, avoid: AVOID,
  rules: ['Vir in licenco orodja vpiši v `CREDITS.md`.'],
  items: () => [
    { id: 'alu-naslovnica', name: 'Alu Pinball — naslovnica', group: 'Alu', prompt: 'A polished chrome steel pinball bursting upward out of a splash of glowing orange molten aluminium, bright droplets and sparks flying around it, the foundry reflected in its surface; behind it a tilted casting ladle pours a stream of molten metal in a dark industrial hall. Molten orange against cold steel blue. No people. ' + COVER },
    { id: 'alu-backglass', name: 'Alu Pinball — backglass', group: 'Alu', prompt: 'A panorama of an aluminium works told left to right: on the left a casting ladle pouring glowing orange molten metal; in the centre a large chrome pinball racing toward the viewer with orange and cyan light trails and sparks; on the right big shiny rolls of aluminium foil in cool cyan light and, behind them, a dark server rack with small green lights. No people. ' + GLASS },
    { id: 'bozic-naslovnica', name: 'Božični pinball — naslovnica', group: 'Božič', prompt: 'A polished chrome steel pinball rolling down a snowy village lane at night like a snowball, throwing up powder snow and golden sparks, warm fairy lights and a decorated fir tree reflected in its surface; small alpine houses with lit windows, wrapped gift boxes at the side of the lane, large soft snowflakes. Warm red and gold against deep night blue. No people. ' + COVER },
    { id: 'bozic-backglass', name: 'Božični pinball — backglass', group: 'Božič', prompt: 'The three gift-bringers of Slovenian December standing side by side, friendly and dignified, shown from the waist up, above a snowy alpine village at night. Left: Saint Nicholas, an old bishop with a white beard, white robe, red and gold cope, tall red mitre and a golden crozier. Centre: Santa Claus with a white beard in a plain red coat and red cap with white fur, a sack of wrapped gifts over the shoulder. Right: Grandfather Frost, an old man with a long white beard in a long blue coat with silver embroidery and a round grey fur hat, holding a small fir tree. Falling snow, warm fairy lights, a few distant fireworks. Exactly three people, traditional folklore look, not like any film or advertisement character. ' + GLASS },
  ],
};
