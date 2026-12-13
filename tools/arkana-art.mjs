// Ilustracije kart Arkane kot slike.
//   node tools/arkana-art.mjs prompts [--pilot | --all | --ids a,b]   → games/arkana/art/PROMPTS.md
//   node tools/arkana-art.mjs manifest                                → games/arkana/art/img/index.js (+ preverjanje slik)
import { readFile, writeFile, readdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { ALL_CARDS } from '../games/arkana/cards/index.js';
import { promptFor, PILOT, SPEC, STYLE, AVOID } from '../games/arkana/art/prompts.js';

const root = new URL('../', import.meta.url);
const IMG_DIR = new URL('games/arkana/art/img/', root);
const EXT = /^([a-z0-9-]+)\.(webp|png|jpe?g)$/;

/** Širina in višina iz glave slike (WebP, PNG, JPEG) ali null. */
export function imageSize(b) {
  if (b.length > 30 && b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP') {
    const k = b.toString('ascii', 12, 16);
    if (k === 'VP8X') return { w: 1 + b.readUIntLE(24, 3), h: 1 + b.readUIntLE(27, 3) };
    if (k === 'VP8 ') return { w: b.readUInt16LE(26) & 0x3fff, h: b.readUInt16LE(28) & 0x3fff };
    if (k === 'VP8L') { const n = b.readUInt32LE(21); return { w: (n & 0x3fff) + 1, h: ((n >> 14) & 0x3fff) + 1 }; }
  }
  if (b.length > 24 && b.readUInt32BE(0) === 0x89504e47) return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) };
  if (b.length > 4 && b[0] === 0xff && b[1] === 0xd8) {
    let i = 2;
    while (i + 9 < b.length) {
      if (b[i] !== 0xff) { i++; continue; }
      const m = b[i + 1];
      if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) return { w: b.readUInt16BE(i + 7), h: b.readUInt16BE(i + 5) };
      i += 2 + b.readUInt16BE(i + 2);
    }
  }
  return null;
}

/** Markdown s prompti za izbrane karte. */
export function promptsMarkdown(cards) {
  const lines = [
    '# Arkana — prompti za ilustracije kart', '',
    'Ustvari: `node tools/arkana-art.mjs prompts ' + (cards.length === ALL_CARDS.length ? '--all' : '--pilot') + '` (ne urejaj ročno; opise popravi v `games/arkana/art/prompts.js`).', '',
    '## Zahteve za sliko', '',
    `- Razmerje **${SPEC.aspect}**, izvozi **${SPEC.export}**, ${SPEC.format}, največ **${SPEC.maxKB} KB**.`,
    `- Ime: \`${SPEC.name}\`. Potem \`node tools/arkana-art.mjs manifest\` in osveži igro.`,
    '- Brez besedila, okvirja in podpisa (okvir, ime in holo nariše igra). Glavni motiv na sredini z robom — na majhnih kartah se slika obreže.',
    '- Vir in licenco orodja vpiši v `CREDITS.md`.', '',
    '## Skupni slog (je že v vsakem promptu)', '', '> ' + STYLE, '>', '> ' + AVOID, '',
    '## Karte', '',
  ];
  for (const c of cards) {
    const p = promptFor(c);
    lines.push(`### ${p.name} · \`${p.id}\``, '', `${p.element} · ${p.rarity}${p.draft ? ' · **osnutek — preglej opis**' : ''}`, '', '```text', p.prompt, '```', '');
  }
  return lines.join('\n');
}

/** Manifest iz datotek v mapi: { id: { f, v } } + opozorila. */
export function buildManifest(files, ids = new Set(ALL_CARDS.map(c => c.id))) {
  const images = {}, warn = [];
  for (const { name, buf } of files) {
    const m = EXT.exec(name);
    if (!m) { if (name !== 'index.js') warn.push(`${name}: ni oblike <id>.webp|png|jpg — preskočeno`); continue; }
    if (!ids.has(m[1])) { warn.push(`${name}: karta »${m[1]}« ne obstaja — preskočeno`); continue; }
    if (images[m[1]]) { warn.push(`${name}: karta ima že sliko ${images[m[1]].f} — preskočeno`); continue; }
    const sz = imageSize(buf);
    if (!sz) { warn.push(`${name}: ni berljiva slika — preskočeno`); continue; }
    if (Math.abs(sz.w / sz.h - 4 / 3) > 0.03) warn.push(`${name}: razmerje ${sz.w}×${sz.h} ni 4:3 (slika se bo obrezala)`);
    if (sz.w < 600) warn.push(`${name}: le ${sz.w} px široka (priporočeno 768)`);
    if (buf.length > SPEC.maxKB * 1024) warn.push(`${name}: ${Math.round(buf.length / 1024)} KB (več kot ${SPEC.maxKB} KB)`);
    images[m[1]] = { f: name, v: createHash('sha1').update(buf).digest('hex').slice(0, 8) };
  }
  return { images, warn };
}

export function manifestJs(images) {
  const keys = Object.keys(images).sort();
  const body = keys.length ? '{\n' + keys.map(k => `  '${k}': { f: '${images[k].f}', v: '${images[k].v}' },`).join('\n') + '\n}' : '{}';
  return `/* Ilustracije kart kot slike (ustvari: node tools/arkana-art.mjs manifest — ne urejaj ročno).
   id karte → { f: datoteka v tej mapi, v: kratek hash vsebine za osvežitev predpomnilnika }.
   Karta brez vnosa (ali z napako pri nalaganju) pokaže proceduralni SVG iz art/art.js. */
export const ART_IMAGES = ${body};
`;
}

if (typeof process !== 'undefined' && /arkana-art\.mjs$/.test(process.argv?.[1] || '')) {
  const [cmd, ...rest] = process.argv.slice(2);
  if (cmd === 'prompts') {
    const ix = rest.indexOf('--ids');
    const pick = rest.includes('--all') ? ALL_CARDS
      : ix >= 0 ? rest[ix + 1].split(',').map(id => ALL_CARDS.find(c => c.id === id) || (() => { throw new Error('Ni karte: ' + id); })())
      : PILOT.map(id => ALL_CARDS.find(c => c.id === id));
    await writeFile(new URL('games/arkana/art/PROMPTS.md', root), promptsMarkdown(pick));
    console.log(`PROMPTS.md: ${pick.length} kart (${pick.filter(c => promptFor(c).draft).length} osnutkov).`);
  } else if (cmd === 'manifest') {
    const names = (await readdir(IMG_DIR)).filter(n => !n.startsWith('.'));
    const files = await Promise.all(names.map(async name => ({ name, buf: await readFile(new URL(name, IMG_DIR)) })));
    const { images, warn } = buildManifest(files);
    await writeFile(new URL('index.js', IMG_DIR), manifestJs(images));
    for (const w of warn) console.warn('⚠ ' + w);
    console.log(`art/img/index.js: ${Object.keys(images).length} slik od ${ALL_CARDS.length} kart.`);
  } else {
    console.log('Uporaba: node tools/arkana-art.mjs prompts [--pilot | --all | --ids a,b] | manifest');
  }
}
