// Ilustracije kart Arkane — kratica za skupno orodje tools/art.mjs (glej tam in CLAUDE.md »Grafika z AI«).
//   node tools/arkana-art.mjs prompts [--pilot | --all | --ids a,b | --next N]
//   node tools/arkana-art.mjs manifest | status | next [N] | review <id> ok|popravi ["opomba"] | run [--next N]
import { cli } from './art.mjs';
import { PILOT } from '../games/arkana/art/prompts.js';

const [cmd, ...rest] = process.argv.slice(2);
const args = rest.includes('--pilot') ? ['--ids', PILOT.join(',')] : rest;
await cli([cmd || 'status', 'arkana', ...args]);
