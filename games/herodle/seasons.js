/* =====================================================================
   HERODLE — sezone 🗓️ (prompt 71), čista logika: 12 mesečnih tem, sezonske točke (SP) iz zgodovine, naloge, stopnje.
   Brez DOM-a in shrambe; testi v tests/herodle11.js. Prikaz: season-ui.js.

   Tema = predikat nad heroes.js (vsaj 20 likov), ponavlja se vsako leto v istem koledarskem mesecu.
   Isti seznami gredo v public.herodle_season_heroes (tools/herodle-sql.mjs) za rahlo prednost v razporedu
   (logic.v2Pick in private.herodle_fill). heroes.js in groups.js tega modula ne uvozita (logic.js ga, zato brez uvoza logic.js).
   ===================================================================== */

const any = (list, xs) => list.some(x => xs.includes(x));
const SCHOOL = ['spider-man', 'miles-morales', 'spider-gwen', 'ms-marvel', 'ironheart', 'shazam', 'supergirl', 'batgirl', 'blue-beetle', 'white-tiger', 'x-23'];
const SPOOKY = ['ghost-rider', 'blade', 'mephisto', 'werewolf-by-night', 'man-thing', 'elsa-bloodstone', 'swamp-thing', 'etrigan', 'constantine', 'moon-knight',
  'khonshu', 'death', 'hela', 'dormammu', 'lizard', 'scarecrow', 'killer-croc', 'clayface', 'abomination', 'agatha-harkness', 'ghost', 'muse', 'raven', 'trigon', 'doomsday'];

/**
 * Teme po mesecih (indeks 0 = januar). theme je del ključa dosežka sezona-<theme> in okvirja frame-herodle-<theme>.
 * test(h, byId) → ali lik sodi v temo; cats = kategorije Skupin (groups.js), ki sodijo k temi.
 */
export const THEMES = [
  { theme: 'kozmicni', name: 'Kozmični januar', emoji: '🪐', color: '#7c5cff', desc: 'Mesec vesoljcev, varuhov galaksije in moči, ki pridejo od zvezd.',
    test: h => ['Vesoljec', 'Eternal'].includes(h.species) || h.origins.includes('Kozmično') || any(h.teams, ['Guardians', 'Black Order', 'Green Lantern Corps']),
    cats: ['species:Vesoljec', 'species:Eternal', 'origin:Kozmično', 'team:Guardians', 'team:Black Order', 'team:Eternals', 'home:Knowhere'] },
  { theme: 'duo', name: 'Duo meseca', emoji: '⚔️', color: '#ff5fa2', desc: 'Liki, ki so drug drugemu največji nasprotniki. Vsak plašč potrebuje svojo senco.',
    test: (h, byId) => !!h.nemesis && byId.get(h.nemesis)?.nemesis === h.id,
    cats: ['nemesis:thanos', 'nemesis:thor', 'nemesis:captain-america', 'nemesis:doctor-doom', 'nemesis:daredevil', 'nemesis:spider-man', 'nemesis:superman', 'nemesis:batman', 'nemesis:flash', 'r:dvojcki', 'r:sorojenci'] },
  { theme: 'mutantski', name: 'Mutantski marec', emoji: '🧬', color: '#ffd23f', desc: 'Mutanti in njihove ekipe: učenci, uporniki in tisti vmes.',
    test: h => h.species === 'Mutant' || any(h.teams, ['X-Men', 'X-Force', 'Bratovščina']),
    cats: ['species:Mutant', 'team:X-Men', 'team:Bratovščina', 'team1:Bratovščina', 'home:Westchester'] },
  { theme: 'tehnicni', name: 'Tehnični april', emoji: '🤖', color: '#4de1ff', desc: 'Oklepi, čipi in izumi iz garaže. Moč teh likov ima navodila za uporabo.',
    test: h => h.origins.includes('Tehnologija') || h.species === 'Android',
    cats: ['origin:Tehnologija', 'r:kovinsko-telo', 'r:znanstveniki'] },
  { theme: 'magicni', name: 'Magični maj', emoji: '🔮', color: '#c084fc', desc: 'Uroki, amuleti in druge dimenzije. Znanost ta mesec počiva.',
    test: h => h.origins.includes('Magija'), cats: ['origin:Magija'] },
  { theme: 'ulicni', name: 'Ulični junij', emoji: '🏙️', color: '#ff8a1f', desc: 'Junaki in zlikovci z domačega pločnika, brez vesoljskih ladij.',
    test: h => h.medium === 'netflix' || h.teams.includes('Defenders'),
    cats: ['medium:netflix', 'team:Defenders', 'team1:Defenders', 'nemesis:daredevil'] },
  { theme: 'bozanski', name: 'Bogovi poletja', emoji: '⚡', color: '#f5c542', desc: 'Bogovi, polbogovi in Eternali na počitnicah pri smrtnikih.',
    test: h => ['Bog', 'Polbog', 'Eternal'].includes(h.species) || h.origins.includes('Božanski') || h.teams.includes('Eternals') || ['Asgard', 'Olimp', 'Novi Asgard'].includes(h.home),
    cats: ['species:Bog', 'species:Eternal', 'team:Eternals', 'origin:Božanski', 'home:Asgard'] },
  { theme: 'gotham', name: 'Gotham in prijatelji', emoji: '🦇', color: '#5b8cff', desc: 'Ves mesec univerzum DC: od temnih streh do sončnih mest.',
    test: h => h.universe === 'DC',
    cats: ['home:Gotham', 'home:Metropolis', 'nemesis:batman', 'nemesis:superman', 'nemesis:flash', 'team:Batova družina', 'team:Justice League', 'team1:Justice League',
      'team:Justice Society', 'team:Teen Titans', 'team1:Teen Titans', 'team:Suicide Squad', 'team:Legion of Doom'] },
  { theme: 'solski', name: 'Šolski september', emoji: '🎒', color: '#39d98a', desc: 'Najstniki, učenci in njihovi mentorji. Domača naloga: reši svet.',
    test: h => any(h.teams, ['Teen Titans', 'Young Avengers']) || h.home === 'Westchester' || SCHOOL.includes(h.id),
    cats: ['team:Teen Titans', 'team1:Teen Titans', 'team:Young Avengers', 'home:Westchester'] },
  { theme: 'grozljivi', name: 'Grozljivi oktober', emoji: '🎃', color: '#ff6b1a', desc: 'Demoni, pošasti in vse, kar škriplje pod posteljo.',
    test: h => ['Demon', 'Simbiot'].includes(h.species) || SPOOKY.includes(h.id),
    cats: ['species:Demon', 'r:posasti', 'r:rogovi'] },
  { theme: 'ekipni', name: 'Ekipni november', emoji: '🤝', color: '#3fa7ff', desc: 'Avengers in Justice League: dva dolga seznama članov, ena velika miza.',
    test: h => any(h.teams, ['Avengers', 'Justice League']),
    cats: ['team:Avengers', 'team1:Avengers', 'team:Justice League', 'team1:Justice League'] },
  { theme: 'zlobni', name: 'Zlobni december', emoji: '😈', color: '#e0245e', desc: 'Zlobci in antijunaki prevzamejo koledar. Pridni pridejo na vrsto januarja.',
    test: h => h.alignment !== 'Junak',
    cats: ['side:Zlobec', 'side:Antijunak', 'team:Sinister Six', 'team:Legion of Doom', 'team:Black Order', 'team:Bratovščina', 'team1:Bratovščina', 'team:Suicide Squad'] },
];
export const themeByKey = k => THEMES.find(t => t.theme === k) || null;

/** Prva sezona (tekoči december 2026: prikaz, naloge in trak; prednost v razporedu šele od logic.ROSTER_V3_FROM). */
export const FIRST_SEASON = '2026-12';

/**
 * Sezona (koledarski mesec) za ljubljanski datum 'YYYY-MM-DD'.
 * @returns {{id:string, month:number, theme:string, name:string, emoji:string, color:string, desc:string, from:string, to:string}}
 */
export function seasonOf(date) {
  const [y, m] = date.split('-').map(Number);
  const id = date.slice(0, 7);
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const { theme, name, emoji, color, desc } = THEMES[m - 1];
  return { id, month: m, theme, name, emoji, color, desc, from: `${id}-01`, to: `${id}-${last}` };
}
/** Sezona pred dano (ali null pred prvo). */
export function prevSeason(s) {
  const y = +s.id.slice(0, 4), m = s.month === 1 ? 12 : s.month - 1;
  const id = `${s.month === 1 ? y - 1 : y}-${String(m).padStart(2, '0')}`;
  return id < FIRST_SEASON ? null : seasonOf(`${id}-01`);
}
export const daysLeft = (s, date) => +s.to.slice(8) - +date.slice(8);

const memo = new WeakMap();
/** Množica id-jev likov teme za mesec 1–12. */
export function themeIds(month, heroes) {
  let m = memo.get(heroes);
  if (!m) { m = new Map(); memo.set(heroes, m); }
  if (!m.has(month)) {
    const byId = new Map(heroes.map(h => [h.id, h]));
    m.set(month, new Set(heroes.filter(h => THEMES[month - 1].test(h, byId)).map(h => h.id)));
  }
  return m.get(month);
}

/* ------------------------------------------------------------------ sezonske točke */

export const SP = { MODE: 3, HERO: 2, PERFECT: 5, GROUP: 2, QUEST: 10 };
/** Arhiv in vadba: vsak lik teme šteje enkrat na sezono in največ toliko likov (sicer bi vadba dala 🥇 v enem večeru). */
export const EXTRA_HERO_MAX = 15;
/** Trak: pragovi so izmerjeni (tests/herodle11.js: 3 načini na dan → 🥇 v ~3 tednih). */
export const TIERS = [
  { t: 1, icon: '🥉', name: 'bron', at: 30, coins: 20 },
  { t: 2, icon: '🥈', name: 'srebro', at: 100, coins: 40 },
  { t: 3, icon: '🥇', name: 'zlato', at: 220, coins: 0 },
];
export const GOLD_AT = TIERS[2].at;
export const tierOf = sp => TIERS.reduce((a, x) => (sp >= x.at ? x.t : a), 0);

/** Naloge sezone (3): napredek iz zgodovine, nagrada SP.QUEST. */
export const SEASON_QUESTS = [
  { id: 'liki', text: 'Ugani 5 likov teme', target: 5 },
  { id: 'tezki', text: 'Reši Herodla na 3 težke dneve 🌶️🌶️🌶️', target: 3 },
  { id: 'novi', text: 'Odkrij 3 nove like teme v Herodexu', target: 3 },
];

const isWeekend = date => [0, 6].includes(new Date(date + 'T00:00:00Z').getUTCDay());

/**
 * Sezonske točke, izračunane iz zgodovine (brez števca, zato odporno na več naprav).
 * @param {{season:object, today:string, ids:Set<string>, groupLabels?:Set<string>, entries:{kind,mode,date,game}[], perfect?:string[],
 *   hits?:string[], fresh?:string[], coll?:object}} o
 *   hits: '<sezona>|<lik>' rešeni liki teme v arhivu / vadbi · fresh: '<sezona>|<lik>' novi liki v Herodexu · coll: zbirka (at = datum prvega vnosa)
 * @returns {{sp:number, tier:number, parts:Record<string, number>, quests:{id,text,target,n,done}[]}}
 */
export function seasonPoints({ season, today, ids, groupLabels = new Set(), entries, perfect = [], hits = [], fresh = [], coll = {} }) {
  const end = today < season.to ? today : season.to;
  const inSeason = d => !!d && d >= season.from && d <= end;
  let modes = 0, daily = 0, groups = 0;
  const heroes = new Set(), hard = new Set();
  for (const { kind, mode, date, game: g } of entries || []) {
    if (kind !== 'g' || !inSeason(date) || !g?.solved || g.gaveUp) continue;
    modes++;
    if (isWeekend(date)) hard.add(date);
    if (g.heroId && ids.has(g.heroId)) { daily++; heroes.add(g.heroId); }
    if ((mode === 'skupine' || mode === 'skupine-mega') && (g.found || []).some(x => groupLabels.has(x?.label))) groups++;
  }
  const own = list => [...new Set(list)].filter(k => k.startsWith(season.id + '|')).map(k => k.slice(season.id.length + 1)).filter(id => ids.has(id));
  const extra = own(hits);
  extra.forEach(id => heroes.add(id));
  const found = new Set(own(fresh));
  for (const [id, e] of Object.entries(coll)) if (e?.t >= 1 && ids.has(id) && inSeason(e.at)) found.add(id);
  const n = { liki: heroes.size, tezki: hard.size, novi: found.size };
  const quests = SEASON_QUESTS.map(q => ({ ...q, n: Math.min(q.target, n[q.id]), done: n[q.id] >= q.target }));
  const parts = {
    modes: modes * SP.MODE,
    heroes: (daily + Math.min(EXTRA_HERO_MAX, extra.length)) * SP.HERO,
    perfect: [...new Set(perfect)].filter(inSeason).length * SP.PERFECT,
    groups: groups * SP.GROUP,
    quests: quests.filter(q => q.done).length * SP.QUEST,
  };
  const sp = Object.values(parts).reduce((a, x) => a + x, 0);
  return { sp, tier: tierOf(sp), parts, quests };
}

/** Združi shranjene rezultate sezon { '<sezona>': { sp, tier } } — vedno obvelja več (lokalno in druga naprava). */
export function mergeSeasons(a = {}, b = {}) {
  const out = { ...a };
  for (const [id, r] of Object.entries(b || {})) out[id] = { sp: Math.max(out[id]?.sp | 0, r?.sp | 0), tier: Math.max(out[id]?.tier | 0, r?.tier | 0) };
  return out;
}

/** Stopnje, ki še niso nagrajene (claimed: '<sezona>:<stopnja>'). */
export const dueTiers = (seasonId, tier, claimed) => TIERS.filter(x => x.t <= tier && !claimed.includes(`${seasonId}:${x.t}`));

/** Dosežki iz rezultatov sezon: 🥇 teme, prva 🥇, 🥇 v 4 različnih temah. */
export function seasonAchievements(results) {
  const gold = new Set(Object.entries(results || {}).filter(([, r]) => r?.tier >= 3).map(([id]) => seasonOf(id + '-01').theme));
  return [...[...gold].map(t => `sezona-${t}`), ...(gold.size ? ['sezona-prva'] : []), ...(gold.size >= 4 ? ['sezone-4'] : [])];
}
