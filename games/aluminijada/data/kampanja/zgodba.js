/* ALUMINIJADA — kampanja/zgodba.js: diapozitivi zgodbe (uvodi v poglavja, razkritje, konec) in zaključni napisi. id je hkrati ime slike v art/zgodba; brez slike se nariše prizor iz kode (view/zgodba.js). */
/** fokus: vodoravno žarišče slike v odstotkih (pokončni telefon pokaže le izrez). */
export const DIAPOZITIVI = {
  'uvod-1': { fokus: 42, naslov: 'Prvi šiht', vrstice: ['Ponedeljek, šest zjutraj. V Kidričevem nekdo išče čelado.', 'Aluminijada se začne čez pet tednov, mojster Jože pa nima ekipe. Zdaj ima tebe.'] },
  'uvod-2': { fokus: 14, naslov: 'Livarna', vrstice: ['V livarni je toplo, včasih malo preveč.', 'Zadnje čase se stroji sami prižigajo. In nekdo je pustil sled rje.'] },
  'uvod-3': { fokus: 86, naslov: 'Po svetu', vrstice: ['Kovčki, čelade in malica: Aluminijada gre na pot.', 'Sevojno, Šibenik, New York. V morju pa nekaj plava, kar ni na seznamu ekip.'] },
  'uvod-4': { fokus: 38, naslov: 'Izpad v Alcadu', vrstice: ['Rezultati iger so izginili. Nato še luči.', 'V Alcadu prisegajo, da niso ničesar posodabljali. Tokrat imajo prav.'] },
  'uvod-5': { fokus: 62, naslov: 'Velika rja', vrstice: ['V dnevniku strežnika je ostal podpis: Mojster Oksid.', 'Prvič so vsi obrati na isti strani. Kladiva nosi vsak svoja.'] },
  oksid: { fokus: 24, naslov: 'Mojster Oksid', vrstice: ['»Vse ste povabili. Vse! Samo mene ne.«', 'Rjavci so mu hoteli pomagati, zdaj pa ne ubogajo nikogar več. Tudi njega ne.'] },
  'konec-1': { fokus: 44, naslov: 'Vabilo', vrstice: ['Oksid je dobil nazaj svojo metlo. In zraven ovojnico.', '»Vabljen na Aluminijado. Ekipa: Rjavci. Prosimo, da ne rjavite po tatamiju.«'] },
  'konec-2': { fokus: 50, naslov: 'Podelitev', vrstice: ['Pokal je en sam, dvignili pa so ga vsi.', 'Rjavci so bili zadnji in najglasnejši. Drugo leto spet!'] },
};
/** Diapozitivi pred prvim pogovorom misije. */
export const PRED_MISIJO = { '1-1': ['uvod-1'], '2-1': ['uvod-2'], '3-1': ['uvod-3'], '4-1': ['uvod-4'], '5-1': ['uvod-5', 'oksid'] };
export const KONEC = ['konec-1', 'konec-2'];
/** Šaljivi zaključni napisi (brez resničnih imen). */
export const NAPISI = [['Vodja izmene', 'mojster Jože'], ['Zlobnež, zdaj hišnik', 'Mojster Oksid'], ['Izpad sistema', 'sedem rjavcev in ena vtičnica'], ['Malica', 'je bila ob desetih'], ['Med snemanjem ni zarjavel', 'noben aluminij']];
