# SQL posameznih iger

Če igra potrebuje svoje tabele (poleg skupnih `game_scores`, `rooms`, `room_state`, `moves` …),
gre njen SQL v `supabase/games/<id>.sql`:

- idempotentno (`create table if not exists`, `create or replace function`, `drop policy if exists`);
- RLS vklopljen na vsaki tabeli, pravila po vzoru `supabase/schema.sql`;
- imena tabel s predpono igre (npr. `plemena_villages`);
- `security definer` funkcije v shemo `private`, v `public` le `security invoker` ovojnice;
- po zagonu preveri Supabase advisors (security in performance).

## Datoteke

| Datoteka | Vsebina |
|---|---|
| `krogla.sql` | ghosti, zlati časi, proge skupnosti (vzorec za `hub.saveGhost`, `hub.publishLevel`) |
| `alu-obramba.sql` | nivoji igralcev, poskusi in zmage, všečki, prijave, nivo tedna. **Pognano 28. 12. 2026** (`alu_obramba_nivoji_tabele`, `alu_obramba_nivoji_funkcije`) |
| `motorist.sql` | ghosti, proge skupnosti, všečki, proga tedna, zlati časi (blok TRACKS zapiše `tools/motorist-tracks.mjs`) |
| `skoki.sql` | ghosti (več je bolje), pokal (`hub.cupSubmit`) |
| `patrulja.sql` | ghosti Letalske patrulje (več je bolje: dnevni nivo in kampanja, posnetki vnosov ≤ 14.000 znakov) |
| `aluminijada.sql` | karte igralcev Aluminijade: objavljene karte in števec igranj (`hub.publishLevel`, `hub.levelPlayed`) |
| `kolo.sql` | ghosti Kamnitega kolesa (`odsek:<n>` manj je bolje z najmanjšim mogočim časom iz bloka SECTIONS, `dnevna:<datum>` več je bolje) |
| `herodle*.sql` | dnevni junak, namigi, napredek Herodla |
| `kazino.sql` | žetoni, motor avtomatov v plpgsql, RPC `kazino_state`, `kazino_spin`, `kazino_exchange` (menjava) … (blok avtomatov: `tools/kazino-sql.mjs`) |
| `gneca.sql` | samo zgodovina: `gneca_saves` je prenesena v skupno tabelo **`game_saves`** (`schema.sql`) |

Shranjen napredek (`hub.loadSave` / `hub.writeSave`, `shared/progress.js`) ima **ena skupna tabela `game_saves`** v
`supabase/schema.sql` — igra zanj ne potrebuje svojega SQL-a.
