/* =====================================================================
   ARKANA — bot/vzkliki.js: vzkliki nasprotnikov med dvobojem (besedila in barva »glasu«) za bote treninga in šefe kampanje.
   Id = id prednastavljenega decka (art/dvoboj.js, BOTS) ali id vozlišča šefa (campaign/data.js). Prikaz: ui/vzkliki.js.
   voice: f = višina (Hz), form = barva (Hz), rate = zlogov na sekundo, type = oblika vala.
   ===================================================================== */
/** Dogodki: začetek, njegov velik priklic (raven 7+), uničeno njegovo bitje, njegova zmaga, njegov poraz. */
export const QUIP_EVENTS = ['start', 'big', 'lost', 'win', 'lose'];
/** Najmanj toliko ms med vzklikoma (zadnji, ob koncu dvoboja, sme prej). */
export const QUIP_GAP = 8000;

export const QUIPS = {
  /* ---------------------------------------------------------------- trening */
  'kresni-ogenj': {
    voice: { f: 125, form: 700, rate: 8 },
    start: ['Zvonci zvonijo, zima beži!', 'Naj zagori kres!'], big: ['Hej, od tega se trese vsa vas!'], lost: ['Au, moj kožuh se kadi!'],
    win: ['Zima je pregnana, ti pa z njo!'], lose: ['Zvonci so utihnili. Vidiva se za pusta!'],
  },
  'globine-ljubljanice': {
    voice: { f: 105, form: 520, rate: 5 },
    start: ['Voda je globoka, prijatelj. Kar bliže.', 'Kdo mi meče kamne v reko?'], big: ['Iz globine prihaja nekaj velikega.'], lost: ['Reka vzame, reka vrne.'],
    win: ['Potonil si. Nič hudega, prostora je dovolj.'], lose: ['Voda je upadla. Tokrat.'],
  },
  'pohorski-skrati': {
    voice: { f: 235, form: 1100, rate: 9 },
    start: ['Tok, tok! Kdo trka na mojo jamo?', 'Prinesi malico, pa ti pokažem zlato!'], big: ['Pozor, podira se! Ha, to je moj!'], lost: ['Hej, to je bil moj najboljši kopač!'],
    win: ['Zlato ostane pod zemljo, hihi!'], lose: ['No prav, eno žilo ti pokažem.'],
  },
  'vetrovi-nanosa': {
    voice: { f: 290, form: 1300, rate: 6, type: 'triangle' },
    start: ['Slišiš burjo? Poje zate.', 'Drži se, z Nanosa piha!'], big: ['Poglej v nebo!'], lost: ['Odnesel ga je veter …'],
    win: ['Burja te je odpihnila.'], lose: ['Veter se je obrnil. Lepo igraš.'],
  },
  'straza-svita': {
    voice: { f: 210, form: 900, rate: 5, type: 'triangle' },
    start: ['Tvojo nit že držim v rokah.', 'Sedi, otrok. Poglejva, kaj ti je usojeno.'], big: ['Tako je bilo zapisano ob rojstvu.'], lost: ['Ena nit se je pretrgala.'],
    win: ['Usoda je imela tokrat raje mene.'], lose: ['Tega pa nisem napovedala. Bravo!'],
  },
  'nocna-mora': {
    voice: { f: 170, form: 600, rate: 4 },
    start: ['Zapri oči. Samo za hip …', 'Ššš. Jaz sem, tvoja mora.'], big: ['Zdaj pa poskusi zaspati.'], lost: ['Sanje se vedno vrnejo.'],
    win: ['Lahko noč.'], lose: ['Zbudil si se. Kako dolgočasno.'],
  },
  'coprniski-zbor': {
    voice: { f: 200, form: 1200, rate: 8 },
    start: ['Metla je pripravljena, kotel pa vroč!', 'Pridi bliže, da te dam v lonec. Šala. Mogoče.'], big: ['Hihi, tale je ušel iz kotla!'], lost: ['Moj krastač! No, imam še druge.'],
    win: ['Zdaj si pa žaba. Skoraj.'], lose: ['Kdo mi je zamenjal zelišča?!'],
  },
  'zivo-barje': {
    voice: { f: 185, form: 750, rate: 5, type: 'triangle' },
    start: ['Previdno stopaj. Barje posluša.', 'Sledi lučkam. Kar sledi jim.'], big: ['Barje se je prebudilo.'], lost: ['Šota vse povrne.'],
    win: ['Barje te ne bo več izpustilo.'], lose: ['Našel si trdna tla. Redkim uspe.'],
  },
  vedomec: {
    voice: { f: 145, form: 850, rate: 6 },
    start: ['Moje telo spi, jaz pa igram.', 'Kresnik me še išče. Medtem imam čas zate.'], big: ['To pa ni več senca!'], lost: ['Samo dih je bil.'],
    win: ['Zjutraj boš utrujen in ne boš vedel, zakaj.'], lose: ['Petelin poje. Moram domov.'],
  },
  /* ---------------------------------------------------------------- šefi kampanje */
  'pohorje-sef': {
    voice: { f: 150, form: 1000, rate: 6 },
    start: ['Kralj igra prvi. Tudi kadar je drugi.'], big: ['Priklonite se kraljevi straži!'], lost: ['To ti bom zaračunal v zlatu!'],
    win: ['Krona ostane na pravi glavi.'], lose: ['Škratje, ne glejte! To se ni zgodilo.'],
  },
  'barje-sef': {
    voice: { f: 78, form: 420, rate: 4 },
    start: ['Hmmm. Zbudil si me.'], big: ['Čutiš, kako se trese šota?'], lost: ['Luska več ali manj …'],
    win: ['Zdaj bo spet mir.'], lose: ['Utrujen sem. Vzemi si zmago.'],
  },
  'kras-sef': {
    voice: { f: 135, form: 850, rate: 7 },
    start: ['Dobrodošel pred gradom. Ključa ne dobiš!'], big: ['To je prišlo skozi skrivni rov!'], lost: ['Leto dni obleganja sem preživel, tudi to bom.'],
    win: ['Hočeš češenj? Sveže so.'], lose: ['Nekdo je izdal moj rov!'],
  },
  'triglav-sef': {
    voice: { f: 115, form: 750, rate: 6 },
    start: ['Tiho. Lov se je začel.'], big: ['Takega plena še nisi videl!'], lost: ['Zgrešil sem. Ne bom še enkrat.'],
    win: ['Še ena trofeja za na steno.'], lose: ['Gora me spet kaznuje.'],
  },
  'morin-sef': {
    voice: { f: 160, form: 520, rate: 4, type: 'triangle' },
    start: ['Zebe te. Vidim ti v očeh.'], big: ['Zima ima mnogo obrazov.'], lost: ['Tudi led se kdaj prelomi.'],
    win: ['Zdaj je zima za vedno.'], lose: ['Pomlad … spet ta pomlad.'],
  },
  'slivnica-sef': {
    voice: { f: 190, form: 1150, rate: 7 },
    start: ['Sedi. In ne dotikaj se žlice!'], big: ['Ta je pa zrasel iz moje juhe!'], lost: ['Joj, presolila sem.'],
    win: ['Toča bo ob treh. Kot sem rekla.'], lose: ['Juha se je prismodila. Zaradi tebe!'],
  },
};
/** Imena botov, ki niso v seznamu BOTS (paketni turnir), → id vzklikov. */
export const QUIP_BY_NAME = { Kurent: 'kresni-ogenj', 'Povodni mož': 'globine-ljubljanice', Perkmandeljc: 'pohorski-skrati', 'Vila z Nanosa': 'vetrovi-nanosa', Rojenica: 'straza-svita', Mora: 'nocna-mora', Vedomec: 'vedomec' };

/**
 * Pravilo prikaza (čista logika): next(dogodek, čas ms) → besedilo ali null. Največ en vzklik na QUIP_GAP; konec dvoboja sme prej.
 * Vrstice istega dogodka se menjajo, začne pri pick (semenu dvoboja).
 */
export function quipPicker(id, pick = 0) {
  const Q = QUIPS[id], n = {};
  let last = -Infinity;
  const free = (t, end) => end || t - last >= QUIP_GAP;
  return {
    next(ev, t) {
      const L = Q?.[ev];
      if (!L || !free(t, ev === 'win' || ev === 'lose')) return null;
      last = t;
      n[ev] = (n[ev] ?? pick) + 1;
      return L[(n[ev] - 1) % L.length];
    },
    /** Besedilo od drugod (dialog kampanje) porabi isti razmik. */
    take(t) { if (!free(t)) return false; last = t; return true; },
  };
}
