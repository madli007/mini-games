// SQL blok za Arkano iz games/arkana/cards/*.js in campaign/*.js (en vir resnice: katalog, paketki, gospodarstvo,
// začetni decki, kampanja — odklepanje, nagrade, trgovci).
// Uporaba: node tools/arkana-sql.mjs           → izpiše blok
//          node tools/arkana-sql.mjs --write   → zamenja blok ARKANA_DATA v supabase/games/arkana.sql
// (test »arkana: katalog in paketki = SQL« preveri, da se ujemata).
import { SET1 } from '../games/arkana/cards/set1.js';
import { SET2 } from '../games/arkana/cards/set2.js';
import { KAMPANJA } from '../games/arkana/cards/kampanja.js';
import { campaignConfig } from '../games/arkana/campaign/logic.js';
import { packConfig, PACKS, ECONOMY, DUST, STARTERS, PRESET_DECKS } from '../games/arkana/cards/packs.js';
import { sealedConfig } from '../games/arkana/sealed/logic.js';
import { draftConfig } from '../games/arkana/draft/logic.js';
import { DEFAULT_RULES } from '../games/arkana/engine/game.js';
import { MARKET } from '../games/arkana/market/logic.js';

/** Povzetek karte za strežnik (pravila in besedilo ostanejo v set1.js). */
export const cardData = c => ({ name: c.name, type: c.type, element: c.element, level: c.level });

const q = s => `'${String(s).replace(/'/g, "''")}'`;

export function arkanaSql() {
  const row = (c, i) => `  (${q(c.id)}, ${q(c.set)}, ${i + 1}, ${q(c.rarity)}, ${q(JSON.stringify(cardData(c)))}::jsonb)`;
  const cards = [...SET1.map(row), ...KAMPANJA.map(row), ...SET2.map(row)];
  const cfg = [
    ...Object.keys(PACKS).map(id => [id, packConfig(id)]),
    ['economy', { ...ECONOMY, dust: DUST }],
    ['starters', STARTERS],
    ['presets', PRESET_DECKS],
    ['campaign', campaignConfig()],
    ['sealed', sealedConfig()],
    ['draft', draftConfig()],
    ['market', MARKET],
    ['deckrules', { min: DEFAULT_RULES.deckMin, max: DEFAULT_RULES.deckMax, copies: DEFAULT_RULES.copies, unique: [...SET1, ...KAMPANJA, ...SET2].filter(c => c.keywords.includes('edinstvena')).map(c => c.id) }],
  ].map(([id, v]) => `  (${q(id)}, ${q(JSON.stringify(v))}::jsonb)`);
  return `-- ARKANA_DATA:BEGIN (ustvari: node tools/arkana-sql.mjs --write)
insert into public.arkana_cards (id, set, num, rarity, data) values
${cards.join(',\n')}
on conflict (id) do update set set = excluded.set, num = excluded.num, rarity = excluded.rarity, data = excluded.data;
insert into public.arkana_config (id, config) values
${cfg.join(',\n')}
on conflict (id) do update set config = excluded.config;
-- ARKANA_DATA:END`;
}

if (typeof process !== 'undefined' && /arkana-sql\.mjs$/.test(process.argv?.[1] || '')) {
  if (process.argv.includes('--write')) {
    const fs = await import('node:fs');
    const file = new URL('../supabase/games/arkana.sql', import.meta.url);
    const s = fs.readFileSync(file, 'utf8');
    fs.writeFileSync(file, s.replace(/-- ARKANA_DATA:BEGIN[\s\S]*?-- ARKANA_DATA:END/, () => arkanaSql()));
    console.log('arkana.sql: blok ARKANA_DATA posodobljen.');
  } else console.log(arkanaSql());
}
