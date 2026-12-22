// node prototypes/optikova-hisa/tests/run-node.mjs
import { readFile } from 'node:fs/promises';
import { runAll } from './tests.js';

const res = await runAll(f => readFile(new URL(`../${f}`, import.meta.url), 'utf8'));
const bad = res.filter(r => r.error);
for (const r of bad) console.log(`✗ ${r.name}\n    ${r.error}`);
console.log(`${res.length - bad.length}/${res.length} testov uspešnih`);
process.exit(bad.length ? 1 : 0);
