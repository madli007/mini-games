// Zemljevid modulov igre v games/<id>/README.md (pravilo »Varčno s kontekstom« v CLAUDE.md).
// Iz vsakega JS modula vzame prvi stavek komentarja na vrhu, število vrstic in glavne izvoze,
// doda mape s podatki in teste ter tabelo zapiše med oznaki ZEMLJEVID-MODULOV v README igre.
// Ročno besedilo zunaj oznak ostane nedotaknjeno.
// Uporaba: node tools/module-map.mjs <igra> [<igra> …]   → posodobi README
//          node tools/module-map.mjs <igra> --print      → samo izpiše tabelo
//          node tools/module-map.mjs --all               → vse igre, ki imajo README.md
// Modul brez komentarja na vrhu ima v tabeli »—«: dodaj mu enovrstični opis (»IGRA — ime.js: kaj dela.«).
import { readdirSync, readFileSync, statSync, existsSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';

const root = new URL('../', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const BEGIN = '<!-- ZEMLJEVID-MODULOV:BEGIN (ustvari: node tools/module-map.mjs <igra>) -->';
const END = '<!-- ZEMLJEVID-MODULOV:END -->';
// engine/ preskoči le, če je izvoz Godota (games/<id>/engine/index.pck); pinball ima pravi motor v src/engine/.
const isGodot = p => existsSync(join(p, 'index.pck')) || existsSync(join(p, 'manifest.json'));
const SKIP_DIRS = new Set(['img', 'node_modules', 'sounds', 'models', 'vendor', 'fonts', 'solutions', 'tests']);

const walk = (dir, acc = []) => {
  for (const f of readdirSync(dir).sort()) {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) { if (!SKIP_DIRS.has(f) && f !== 'art' && !(f === 'engine' && isGodot(p))) walk(p, acc); }
    else if (/\.(m?js)$/.test(f) && !/\.config\.js$/.test(f)) acc.push(p);
  }
  return acc;
};

/** Prvi stavek komentarja na vrhu datoteke, brez predpone »IGRA — ime.js:«. */
export function headOf(src) {
  const parts = [];
  for (const line of src.split('\n').slice(0, 25)) {
    if (/^\s*(import|export|const|let|var|function|class|async)\b/.test(line)) break;
    const t = line.replace(/^\s*(?:\/\/+|\/\*+|\*+)?/, '').replace(/\*\/\s*$/, '').trim();
    if (!t || /^[=\-*_#~\s]+$/.test(t) || /^(eslint|@ts|global )/.test(t)) continue;
    parts.push(t);
    if (parts.join(' ').length > 220) break;
  }
  let s = parts.join(' ').replace(/\s+/g, ' ');
  s = s.replace(/^[A-ZČŠŽ0-9 .-]{2,40}\s+[—–-]\s+(?:[\w./-]+\.m?js:?\s*)?/, '');   // »ALU OBRAMBA — sim.js: «
  const cut = s.search(/[\p{L})»][.!?](\s|$)/u);   // ne pri »z 2. krogom«
  if (cut > 15) s = s.slice(0, cut + 2);
  if (s.length > 150) s = s.slice(0, 147).replace(/\s+\S*$/, '') + ' …';
  return s.replace(/\|/g, '/');
}

/** Imena izvozov (funkcije, konstante, razredi, `export { … }`). */
export function exportsOf(src) {
  const a = [...src.matchAll(/^export\s+(?:default\s+)?(?:async\s+)?(?:function\*?|const|let|class)\s+([A-Za-z0-9_$]+)/gm)].map(m => m[1]);
  const b = [...src.matchAll(/^export\s*\{([^}]*)\}/gm)]
    .flatMap(m => m[1].split(',').map(s => s.trim().split(/\s+as\s+/).pop()).filter(Boolean));
  return [...new Set([...a, ...b])];
}

export function mapFor(id) {
  const base = join(root, 'games', id);
  const rows = walk(base).map(p => {
    const src = readFileSync(p, 'utf8');
    const ex = exportsOf(src);
    const shown = ex.slice(0, 6).map(e => '`' + e + '`').join(', ') + (ex.length > 6 ? ` … (+${ex.length - 6})` : '');
    return `| \`${relative(base, p).replace(/\\/g, '/')}\` | ${src.split('\n').length} | ${headOf(src) || '—'} | ${shown || '—'} |`;
  });
  const total = walk(base).reduce((n, p) => n + readFileSync(p, 'utf8').split('\n').length, 0);

  const data = readdirSync(base).filter(f => statSync(join(base, f)).isDirectory() && !SKIP_DIRS.has(f) && f !== 'art' && !(f === 'engine' && isGodot(join(base, f))))
    .map(f => {
      const files = readdirSync(join(base, f), { recursive: true }).map(String);
      const json = files.filter(x => x.endsWith('.json')).length;
      return json ? `\`${f}/\` (${json} JSON)` : null;
    }).filter(Boolean);
  const testDir = join(root, 'tests');
  const short = id.split('-')[0];
  const tests = readdirSync(testDir).filter(f => /\.m?js$/.test(f) && (f.startsWith(id) || f.startsWith(short + '.') || new RegExp(`^${short}\\d`).test(f)))
    .map(f => `\`tests/${f}\``);
  if (existsSync(join(base, 'tests'))) tests.push(`\`games/${id}/tests/\``);
  const tools = readdirSync(join(root, 'tools')).filter(f => f.startsWith(short)).map(f => `\`tools/${f}\``);

  return [
    BEGIN,
    '## Zemljevid modulov',
    '',
    `Ustvarjeno iz komentarjev na vrhu modulov (${rows.length} modulov, ${total} vrstic). Preberi to, nato samo module, ki jih spreminjaš`,
    '(`CLAUDE.md`, »Varčno s kontekstom«). Po spremembi modulov poženi `node tools/module-map.mjs ' + id + '`.',
    '',
    '| Modul | Vrstic | Vloga | Glavni izvozi |',
    '|---|---|---|---|',
    ...rows,
    '',
    data.length ? `**Podatki:** ${data.join(', ')}.` : null,
    tests.length ? `**Testi:** ${tests.join(', ')} (\`node tests/run-node.mjs ${id}\`).` : null,
    tools.length ? `**Orodja:** ${tools.join(', ')}.` : null,
    END,
  ].filter(l => l !== null).join('\n');
}

export function writeMap(id) {
  const file = join(root, 'games', id, 'README.md');
  if (!existsSync(file)) throw new Error(`games/${id}/README.md ne obstaja`);
  const md = readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
  const block = mapFor(id);
  let next;
  const a = md.indexOf(BEGIN), b = md.indexOf(END);
  if (a >= 0 && b > a) next = md.slice(0, a) + block + md.slice(b + END.length);
  else {
    const i = md.search(/^## /m);                         // pred prvi razdelek
    next = i < 0 ? md.trimEnd() + '\n\n' + block + '\n' : md.slice(0, i) + block + '\n\n' + md.slice(i);
  }
  if (next !== md) writeFileSync(file, next);
  return next !== md;
}

if (process.argv[1] && process.argv[1].endsWith('module-map.mjs')) {
  const args = process.argv.slice(2);
  const print = args.includes('--print');
  let ids = args.filter(a => !a.startsWith('--'));
  if (args.includes('--all')) ids = readdirSync(join(root, 'games')).filter(d => existsSync(join(root, 'games', d, 'README.md')));
  if (!ids.length) { console.error('Uporaba: node tools/module-map.mjs <igra> [--print] | --all'); process.exit(2); }
  for (const id of ids) {
    if (print) console.log(mapFor(id) + '\n');
    else console.log(`${id}: ${writeMap(id) ? 'posodobljeno' : 'brez sprememb'}`);
  }
}
