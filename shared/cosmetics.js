/* =====================================================================
   MINI GAMES — katalog kozmetike (čista logika, brez DOM-a).

   Vsak predmet: { id, kind, name, desc, rarity, price, unlock, value?, anim? }
     kind    — slot: emoji · bg · frame · name · title · badge · win · banner
     rarity  — common · rare · epic · legendary
     price   — v kovancih ali žetonih (0 = brezplačno ali odklep s pogojem)
     currency — 'coins' (privzeto) | 'chips' (žetoni kazina: samo online, nikoli v dnevni ponudbi)
     unlock  — null | { free: true } | { level: N } | { achievement: 'igra:ključ' } | { streak: N }
               | { advent: N, year: 2026 } (prevzeta okenca adventnega koledarja tega leta; shared/advent.js)
     value   — emoji / CSS ozadje / besedilo naslova / ime učinka (odvisno od vrste)
     anim    — animirano (spoštuje prefers-reduced-motion)
   Izgled: shared/cosmetics.css (razredi mgc-<id>).

   MORA se ujemati s tabelo public.shop_items v supabase/schema.sql
   (test »katalog = SQL«). SQL blok ustvari: node tools/shop-sql.mjs
   ===================================================================== */

import { rng } from './util.js';
import { COINS, offerPrice } from './economy.js';

/** Sloti opreme (vrstni red = zavihki v trgovini). */
export const SLOTS = ['frame', 'emoji', 'bg', 'name', 'title', 'badge', 'win', 'banner'];

export const SLOT_LABEL = {
  frame: 'Okvirji', emoji: 'Emoji', bg: 'Ozadja', name: 'Vzdevek',
  title: 'Naslovi', badge: 'Značke', win: 'Učinki', banner: 'Pasice',
};
/** Ednina (za »Opremljen okvir« ipd.). */
export const SLOT_ONE = {
  frame: 'okvir', emoji: 'emoji', bg: 'ozadje', name: 'barva vzdevka',
  title: 'naslov', badge: 'značka', win: 'učinek ob zmagi', banner: 'pasica',
};

export const RARITIES = ['common', 'rare', 'epic', 'legendary'];
export const RARITY_LABEL = { common: 'Navadno', rare: 'Redko', epic: 'Epsko', legendary: 'Legendarno' };

const C = 'common', R = 'rare', E = 'epic', L = 'legendary';
const FREE = { free: true };

/* eslint-disable max-len */
/** @type {{id:string, kind:string, name:string, desc:string, rarity:string, price:number, currency?:'coins'|'chips', unlock:Object|null, value?:string, anim?:boolean, active?:boolean}[]} */
export const CATALOG = [
  /* ---------------------------------------------------------------- okvirji */
  { id: 'frame-thin', kind: 'frame', name: 'Tanek rob', desc: 'Preprost bel rob.', rarity: C, price: 0, unlock: FREE },
  { id: 'frame-thin-cyan', kind: 'frame', name: 'Tanek modri', desc: 'Tanek rob v cian barvi.', rarity: C, price: 50, unlock: null },
  { id: 'frame-thin-pink', kind: 'frame', name: 'Tanek roza', desc: 'Tanek rob v roza barvi.', rarity: C, price: 50, unlock: null },
  { id: 'frame-double', kind: 'frame', name: 'Dvojni', desc: 'Dvojni rumen rob.', rarity: C, price: 120, unlock: null },
  { id: 'frame-neon-pink', kind: 'frame', name: 'Neon roza', desc: 'Žareč roza neon.', rarity: R, price: 250, unlock: null },
  { id: 'frame-neon-cyan', kind: 'frame', name: 'Neon modri', desc: 'Žareč cian neon.', rarity: R, price: 250, unlock: null },
  { id: 'frame-neon-green', kind: 'frame', name: 'Neon zeleni', desc: 'Žareč zelen neon.', rarity: R, price: 250, unlock: null },
  { id: 'frame-neon-yellow', kind: 'frame', name: 'Neon rumeni', desc: 'Žareč rumen neon.', rarity: R, price: 300, unlock: { level: 5 } },
  { id: 'frame-pixel', kind: 'frame', name: '8-bit', desc: 'Pikselni rob s stopničastimi vogali.', rarity: R, price: 400, unlock: null },
  { id: 'frame-bolt', kind: 'frame', name: 'Strela', desc: 'Za tiste s hitrimi prsti.', rarity: R, price: 0, unlock: { achievement: 'reakcija:bliskovit' } },
  { id: 'frame-streak', kind: 'frame', name: 'Vroč niz', desc: '7 dni zapored igranja.', rarity: E, price: 0, unlock: { streak: 7 } },
  { id: 'frame-herodle', kind: 'frame', name: 'Mesec junakov', desc: 'Dosežek: 30 dni zapored rešen Herodle.', rarity: E, price: 0, unlock: { achievement: 'herodle:niz-30' } },
  { id: 'frame-herodle-kozmicni', kind: 'frame', name: 'Kozmični januar', desc: 'Sezona v Herodlu (vsak januar): doseži 🥇 na traku.', rarity: E, price: 0, unlock: { achievement: 'herodle:sezona-kozmicni' } },
  { id: 'frame-herodle-duo', kind: 'frame', name: 'Duo meseca', desc: 'Sezona v Herodlu (vsak februar): doseži 🥇 na traku.', rarity: E, price: 0, unlock: { achievement: 'herodle:sezona-duo' } },
  { id: 'frame-herodle-mutantski', kind: 'frame', name: 'Mutantski marec', desc: 'Sezona v Herodlu (vsak marec): doseži 🥇 na traku.', rarity: E, price: 0, unlock: { achievement: 'herodle:sezona-mutantski' } },
  { id: 'frame-herodle-tehnicni', kind: 'frame', name: 'Tehnični april', desc: 'Sezona v Herodlu (vsak april): doseži 🥇 na traku.', rarity: E, price: 0, unlock: { achievement: 'herodle:sezona-tehnicni' } },
  { id: 'frame-herodle-magicni', kind: 'frame', name: 'Magični maj', desc: 'Sezona v Herodlu (vsak maj): doseži 🥇 na traku.', rarity: E, price: 0, unlock: { achievement: 'herodle:sezona-magicni' } },
  { id: 'frame-herodle-ulicni', kind: 'frame', name: 'Ulični junij', desc: 'Sezona v Herodlu (vsak junij): doseži 🥇 na traku.', rarity: E, price: 0, unlock: { achievement: 'herodle:sezona-ulicni' } },
  { id: 'frame-herodle-bozanski', kind: 'frame', name: 'Bogovi poletja', desc: 'Sezona v Herodlu (vsak julij): doseži 🥇 na traku.', rarity: E, price: 0, unlock: { achievement: 'herodle:sezona-bozanski' } },
  { id: 'frame-herodle-gotham', kind: 'frame', name: 'Gotham in prijatelji', desc: 'Sezona v Herodlu (vsak avgust): doseži 🥇 na traku.', rarity: E, price: 0, unlock: { achievement: 'herodle:sezona-gotham' } },
  { id: 'frame-herodle-solski', kind: 'frame', name: 'Šolski september', desc: 'Sezona v Herodlu (vsak september): doseži 🥇 na traku.', rarity: E, price: 0, unlock: { achievement: 'herodle:sezona-solski' } },
  { id: 'frame-herodle-grozljivi', kind: 'frame', name: 'Grozljivi oktober', desc: 'Sezona v Herodlu (vsak oktober): doseži 🥇 na traku.', rarity: E, price: 0, unlock: { achievement: 'herodle:sezona-grozljivi' } },
  { id: 'frame-herodle-ekipni', kind: 'frame', name: 'Ekipni november', desc: 'Sezona v Herodlu (vsak november): doseži 🥇 na traku.', rarity: E, price: 0, unlock: { achievement: 'herodle:sezona-ekipni' } },
  { id: 'frame-herodle-zlobni', kind: 'frame', name: 'Zlobni december', desc: 'Sezona v Herodlu (vsak december): doseži 🥇 na traku.', rarity: E, price: 0, unlock: { achievement: 'herodle:sezona-zlobni' } },
  { id: 'frame-ice', kind: 'frame', name: 'Ledeni', desc: 'Hladen sij in snežinka.', rarity: E, price: 700, unlock: null, anim: true },
  { id: 'frame-arcade', kind: 'frame', name: 'Arkadni', desc: 'Utripa kot stari avtomat.', rarity: E, price: 800, unlock: null, anim: true },
  { id: 'frame-fire', kind: 'frame', name: 'Plameni', desc: 'Plapolajoč ognjeni sij.', rarity: E, price: 900, unlock: null, anim: true },
  { id: 'frame-crown', kind: 'frame', name: 'Krona', desc: 'Zlat rob s krono v kotu.', rarity: E, price: 950, unlock: { level: 10 } },
  { id: 'frame-gold', kind: 'frame', name: 'Zlati z bleščico', desc: 'Kovinsko zlato, ki se zaiskri.', rarity: E, price: 1000, unlock: null, anim: true },
  { id: 'frame-rainbow', kind: 'frame', name: 'Mavrični', desc: 'Animiran mavrični obroč.', rarity: L, price: 3500, unlock: null, anim: true },
  { id: 'frame-pixel-rainbow', kind: 'frame', name: 'Pikselna mavrica', desc: '8-bit rob, ki menja barve.', rarity: L, price: 4000, unlock: null, anim: true },
  { id: 'frame-lucke', kind: 'frame', name: 'Lučke', desc: 'Adventni koledar: odpri 18 okenc (2026). Utripajoče praznične lučke.', rarity: E, price: 0, unlock: { advent: 18, year: 2026 }, anim: true },

  /* ---------------------------------------------------------------- emoji */
  { id: 'emoji-dino', kind: 'emoji', name: 'Dino', desc: 'Rjovi!', rarity: C, price: 80, unlock: null, value: '🦖' },
  { id: 'emoji-penguin', kind: 'emoji', name: 'Pingvin', desc: 'Vedno v fraku.', rarity: C, price: 60, unlock: null, value: '🐧' },
  { id: 'emoji-owl', kind: 'emoji', name: 'Sova', desc: 'Nočna ptica.', rarity: C, price: 60, unlock: null, value: '🦉' },
  { id: 'emoji-donut', kind: 'emoji', name: 'Krof', desc: 'Sladko.', rarity: C, price: 60, unlock: null, value: '🍩' },
  { id: 'emoji-bee', kind: 'emoji', name: 'Čebela', desc: 'Bzz.', rarity: C, price: 70, unlock: null, value: '🐝' },
  { id: 'emoji-otter', kind: 'emoji', name: 'Vidra', desc: 'Igriva.', rarity: C, price: 90, unlock: null, value: '🦦' },
  { id: 'emoji-flamingo', kind: 'emoji', name: 'Flamingo', desc: 'Na eni nogi.', rarity: C, price: 90, unlock: null, value: '🦩' },
  { id: 'emoji-guitar', kind: 'emoji', name: 'Kitara', desc: 'Rock zvezda.', rarity: C, price: 100, unlock: null, value: '🎸' },
  { id: 'emoji-cowboy', kind: 'emoji', name: 'Kavboj', desc: 'Najhitrejši na divjem zahodu.', rarity: C, price: 120, unlock: null, value: '🤠' },
  { id: 'emoji-shark', kind: 'emoji', name: 'Morski pes', desc: 'Lovi rekorde.', rarity: R, price: 250, unlock: null, value: '🦈' },
  { id: 'emoji-wolf', kind: 'emoji', name: 'Volk', desc: 'Lovi v tropu.', rarity: R, price: 250, unlock: null, value: '🐺' },
  { id: 'emoji-eagle', kind: 'emoji', name: 'Orel', desc: 'Pogled od zgoraj.', rarity: R, price: 250, unlock: null, value: '🦅' },
  { id: 'emoji-vampire', kind: 'emoji', name: 'Vampir', desc: 'Igra samo ponoči.', rarity: R, price: 300, unlock: null, value: '🧛' },
  { id: 'emoji-skull', kind: 'emoji', name: 'Lobanja', desc: 'Game over.', rarity: R, price: 300, unlock: null, value: '💀' },
  { id: 'emoji-rainbow', kind: 'emoji', name: 'Mavrica', desc: 'Vse barve.', rarity: R, price: 350, unlock: null, value: '🌈' },
  { id: 'emoji-ninja', kind: 'emoji', name: 'Nindža', desc: 'Tiho in hitro.', rarity: R, price: 400, unlock: null, value: '🥷' },
  { id: 'emoji-wizard', kind: 'emoji', name: 'Čarovnik', desc: 'Pozna vse trike.', rarity: E, price: 600, unlock: null, value: '🧙' },
  { id: 'emoji-ufo', kind: 'emoji', name: 'NLP', desc: 'Od drugod.', rarity: E, price: 700, unlock: null, value: '🛸' },
  { id: 'emoji-dragon', kind: 'emoji', name: 'Zmaj', desc: 'Varuh zakladov.', rarity: E, price: 900, unlock: null, value: '🐉' },
  { id: 'emoji-crown', kind: 'emoji', name: 'Kralj', desc: 'Za vladarje sobe.', rarity: E, price: 0, unlock: { achievement: 'reakcija:zmaga-mp' }, value: '👑' },

  /* ---------------------------------------------------------------- ozadja */
  { id: 'bg-mint', kind: 'bg', name: 'Meta', desc: 'Svež zelen preliv.', rarity: C, price: 80, unlock: null, value: 'linear-gradient(135deg,#1d6b54,#39ff88)' },
  { id: 'bg-sunset', kind: 'bg', name: 'Sončni zahod', desc: 'Oranžno-roza preliv.', rarity: C, price: 100, unlock: null, value: 'linear-gradient(135deg,#ff8a1f,#ff4fd8)' },
  { id: 'bg-ocean', kind: 'bg', name: 'Ocean', desc: 'Globoko modro.', rarity: C, price: 120, unlock: null, value: 'linear-gradient(160deg,#0d2a6b,#4de1ff)' },
  { id: 'bg-dots', kind: 'bg', name: 'Pike', desc: 'Retro pikčast vzorec.', rarity: R, price: 250, unlock: null, value: 'radial-gradient(#ff4fd8 22%,transparent 24%) 0 0/8px 8px,#2a1240' },
  { id: 'bg-stripes', kind: 'bg', name: 'Črte', desc: 'Poševne arkadne črte.', rarity: R, price: 250, unlock: null, value: 'repeating-linear-gradient(45deg,#1b2a6e 0 5px,#2f49b8 5px 10px)' },
  { id: 'bg-checker', kind: 'bg', name: 'Šahovnica', desc: 'Ciljna zastava.', rarity: R, price: 300, unlock: null, value: 'conic-gradient(#222 25%,#555 0 50%,#222 0 75%,#555 0) 0 0/10px 10px' },
  { id: 'bg-silver', kind: 'bg', name: 'Srebro', desc: 'Brušena kovina.', rarity: R, price: 350, unlock: null, value: 'linear-gradient(135deg,#6d7486,#e9eef7 45%,#8d95a8 55%,#d5dbe6)' },
  { id: 'bg-gold', kind: 'bg', name: 'Zlato', desc: 'Polirano zlato.', rarity: E, price: 800, unlock: null, value: 'linear-gradient(135deg,#8a5a00,#ffe27a 45%,#c99a10 55%,#fff1b0)' },
  { id: 'bg-galaxy', kind: 'bg', name: 'Galaksija', desc: 'Zvezde in meglica.', rarity: E, price: 900, unlock: { level: 8 }, value: 'radial-gradient(circle at 30% 30%,#fff 0 1px,transparent 2px) 0 0/9px 9px,radial-gradient(circle at 70% 60%,#7b4dff,transparent 60%),#0a0630' },
  { id: 'bg-aurora', kind: 'bg', name: 'Aurora', desc: 'Animiran sij severnega neba.', rarity: E, price: 1000, unlock: null, value: 'linear-gradient(120deg,#0b3d2e,#39ff88,#4de1ff,#a78bfa,#0b3d2e) 0 0/400% 400%', anim: true },
  { id: 'bg-snezni-metez', kind: 'bg', name: 'Snežni metež', desc: 'Adventni koledar: odpri 12 okenc (2026).', rarity: E, price: 0, unlock: { advent: 12, year: 2026 }, value: 'radial-gradient(circle at 20% 30%,#fff 0 1.5px,transparent 2px) 0 0/11px 13px,radial-gradient(circle at 70% 60%,#ffffffaa 0 1px,transparent 1.5px) 0 0/7px 9px,linear-gradient(170deg,#1b3a6b,#5f8fc9 60%,#dff0ff)' },

  /* ---------------------------------------------------------------- barva vzdevka */
  { id: 'name-yellow', kind: 'name', name: 'Rumena', desc: 'Arkadno rumen vzdevek.', rarity: C, price: 60, unlock: null },
  { id: 'name-cyan', kind: 'name', name: 'Cian', desc: 'Moder vzdevek.', rarity: C, price: 60, unlock: null },
  { id: 'name-pink', kind: 'name', name: 'Roza', desc: 'Roza vzdevek.', rarity: C, price: 60, unlock: null },
  { id: 'name-green', kind: 'name', name: 'Zelena', desc: 'Zelen vzdevek.', rarity: C, price: 60, unlock: null },
  { id: 'name-sunset', kind: 'name', name: 'Preliv zahod', desc: 'Oranžno-roza preliv.', rarity: R, price: 300, unlock: null },
  { id: 'name-ice', kind: 'name', name: 'Preliv led', desc: 'Belo-moder preliv.', rarity: R, price: 300, unlock: null },
  { id: 'name-neon', kind: 'name', name: 'Neon sij', desc: 'Žareč neonski napis.', rarity: E, price: 700, unlock: null },
  { id: 'name-gold', kind: 'name', name: 'Zlati lesk', desc: 'Zlat napis z bleskom.', rarity: E, price: 900, unlock: null, anim: true },
  { id: 'name-rainbow', kind: 'name', name: 'Mavrični', desc: 'Animirana mavrica.', rarity: L, price: 4500, unlock: null, anim: true },

  /* ---------------------------------------------------------------- naslovi */
  { id: 'title-novinec', kind: 'title', name: 'Novinec', desc: 'Vsak začne nekje.', rarity: C, price: 0, unlock: FREE, value: 'Novinec' },
  { id: 'title-nocna-ptica', kind: 'title', name: 'Nočna ptica', desc: 'Igra, ko drugi spijo.', rarity: C, price: 100, unlock: null, value: 'Nočna ptica' },
  { id: 'title-mirna-roka', kind: 'title', name: 'Mirna roka', desc: 'Dosežek: brez prezgodnjega klika.', rarity: C, price: 0, unlock: { achievement: 'reakcija:mirna-roka' }, value: 'Mirna roka' },
  { id: 'title-bliskovit', kind: 'title', name: 'Bliskovit', desc: 'Dosežek: povprečje pod 250 ms.', rarity: R, price: 0, unlock: { achievement: 'reakcija:bliskovit' }, value: 'Bliskovit' },
  { id: 'title-party', kind: 'title', name: 'Party žival', desc: 'Dosežek: igra s 4+ igralci.', rarity: R, price: 250, unlock: { achievement: 'reakcija:druzabnez' }, value: 'Party žival' },
  { id: 'title-kralj-sobe', kind: 'title', name: 'Kralj sobe', desc: 'Dosežek: zmaga v dvoboju.', rarity: R, price: 300, unlock: { achievement: 'reakcija:zmaga-mp' }, value: 'Kralj sobe' },
  { id: 'title-flipper', kind: 'title', name: 'Flipper car', desc: 'Za mojstre pinballa.', rarity: R, price: 350, unlock: null, value: 'Flipper car' },
  { id: 'title-zbiratelj', kind: 'title', name: 'Zbiratelj', desc: 'Ima vse.', rarity: R, price: 400, unlock: null, value: 'Zbiratelj' },
  { id: 'title-neustavljiv', kind: 'title', name: 'Neustavljiv', desc: '7 dni zapored igranja.', rarity: E, price: 0, unlock: { streak: 7 }, value: 'Neustavljiv' },
  { id: 'title-veteran', kind: 'title', name: 'Veteran', desc: 'Nivo 10.', rarity: E, price: 0, unlock: { level: 10 }, value: 'Veteran' },
  { id: 'title-pikselni-vitez', kind: 'title', name: 'Pikselni vitez', desc: 'Ščit iz 8 bitov.', rarity: E, price: 600, unlock: null, value: 'Pikselni vitez' },
  { id: 'title-arkadni-mojster', kind: 'title', name: 'Arkadni mojster', desc: 'Žetoni so zate drobiž.', rarity: E, price: 800, unlock: null, value: 'Arkadni mojster' },
  { id: 'title-prvak-motorista', kind: 'title', name: 'Prvak Motorista', desc: 'Dosežek: zmaga v mesečni sezoni Motorista.', rarity: E, price: 0, unlock: { achievement: 'motorist:prvak-sezone' }, value: 'Prvak Motorista' },
  { id: 'title-zbiratelj-junakov', kind: 'title', name: 'Zbiratelj junakov', desc: 'Dosežek: popolni Herodex (vsi liki).', rarity: E, price: 0, unlock: { achievement: 'herodle:herodex-vsi' }, value: 'Zbiratelj junakov' },
  { id: 'title-legenda', kind: 'title', name: 'Legenda', desc: 'Nivo 15 in globok žep.', rarity: L, price: 4000, unlock: { level: 15 }, value: 'Legenda' },
  { id: 'title-adventni-mojster', kind: 'title', name: 'Adventni mojster', desc: 'Adventni koledar: odpri vseh 24 okenc (2026).', rarity: E, price: 0, unlock: { advent: 24, year: 2026 }, value: 'Adventni mojster' },

  /* ---------------------------------------------------------------- značke */
  { id: 'badge-pad', kind: 'badge', name: 'Igralec', desc: 'Igralni plošček.', rarity: C, price: 0, unlock: FREE, value: '🎮' },
  { id: 'badge-star', kind: 'badge', name: 'Zvezdica', desc: 'Za dober občutek.', rarity: C, price: 60, unlock: null, value: '⭐' },
  { id: 'badge-moon', kind: 'badge', name: 'Luna', desc: 'Nočna izmena.', rarity: C, price: 70, unlock: null, value: '🌙' },
  { id: 'badge-bolt', kind: 'badge', name: 'Strela', desc: 'Hitro!', rarity: C, price: 80, unlock: null, value: '⚡' },
  { id: 'badge-target', kind: 'badge', name: 'Tarča', desc: 'Natančno v center.', rarity: C, price: 90, unlock: null, value: '🎯' },
  { id: 'badge-fire', kind: 'badge', name: 'Ogenj', desc: 'V formi.', rarity: C, price: 100, unlock: null, value: '🔥' },
  { id: 'badge-rocket', kind: 'badge', name: 'Raketa', desc: 'Na poti navzgor.', rarity: C, price: 120, unlock: null, value: '🚀' },
  { id: 'badge-clover', kind: 'badge', name: 'Detelja', desc: 'Sreča pride prav.', rarity: R, price: 250, unlock: null, value: '🍀' },
  { id: 'badge-invader', kind: 'badge', name: 'Vesoljček', desc: 'Klasika.', rarity: R, price: 300, unlock: null, value: '👾' },
  { id: 'badge-trophy', kind: 'badge', name: 'Pokal', desc: 'Nivo 5.', rarity: R, price: 300, unlock: { level: 5 }, value: '🏆' },
  { id: 'badge-diamond', kind: 'badge', name: 'Diamant', desc: 'Redek in trd.', rarity: E, price: 800, unlock: null, value: '💎' },
  { id: 'badge-smrecica', kind: 'badge', name: 'Smrečica', desc: 'Adventni koledar: odpri 6 okenc (2026).', rarity: E, price: 0, unlock: { advent: 6, year: 2026 }, value: '🎄' },
  { id: 'badge-kronist', kind: 'badge', name: 'Kronist', desc: 'Herodle: odkleni 5 zgodb ekip.', rarity: R, price: 0, unlock: { achievement: 'herodle:zgodbe-5' }, value: '📜' },
  { id: 'badge-arhivar-ekip', kind: 'badge', name: 'Arhivar ekip', desc: 'Herodle: odkleni 10 zgodb ekip.', rarity: E, price: 0, unlock: { achievement: 'herodle:zgodbe-10' }, value: '🛡️' },
  { id: 'badge-legenda-ekip', kind: 'badge', name: 'Legenda ekip', desc: 'Herodle: odkleni zgodbe vseh ekip.', rarity: E, price: 0, unlock: { achievement: 'herodle:zgodbe-vse' }, value: '🦸' },
  { id: 'badge-prvak-lige', kind: 'badge', name: 'Prvak lige', desc: 'Herodle: zmagaj ligo tedna.', rarity: E, price: 0, unlock: { achievement: 'herodle:liga-zmaga' }, value: '🏆' },
  { id: 'badge-letnik-2026', kind: 'badge', name: 'Letnik 2026', desc: 'Letni povzetek: oglej si »Tvoje leto 2026« do konca.', rarity: E, price: 0, unlock: { achievement: 'hub:pogled-nazaj' }, value: '🎁' },

  /* ---------------------------------------------------------------- učinki ob zmagi */
  { id: 'win-stars', kind: 'win', name: 'Zvezdice', desc: 'Dež zvezdic ob zmagi.', rarity: C, price: 150, unlock: null, value: 'stars', anim: true },
  { id: 'win-confetti', kind: 'win', name: 'Konfeti', desc: 'Barvni konfeti ob zmagi.', rarity: R, price: 300, unlock: null, value: 'confetti', anim: true },
  { id: 'win-gg', kind: 'win', name: 'GG', desc: 'Velik pikselni napis GG.', rarity: R, price: 350, unlock: null, value: 'gg', anim: true },
  { id: 'win-pixelrain', kind: 'win', name: 'Pikselni dež', desc: 'Padajoči pikseli v barvah arkade.', rarity: E, price: 700, unlock: null, value: 'pixelrain', anim: true },
  { id: 'win-fireworks', kind: 'win', name: 'Ognjemet', desc: 'Pravi ognjemet nad stopničkami.', rarity: E, price: 1000, unlock: null, value: 'fireworks', anim: true },
  { id: 'win-snezenje', kind: 'win', name: 'Sneženje', desc: 'Adventni koledar: odpri vseh 24 okenc (2026). Snežinke ob zmagi.', rarity: E, price: 0, unlock: { advent: 24, year: 2026 }, value: 'snow', anim: true },

  /* ---------------------------------------------------------------- pasice */
  { id: 'banner-dots', kind: 'banner', name: 'Pike', desc: 'Pikčasta pasica.', rarity: C, price: 100, unlock: null, value: 'radial-gradient(#ffffff22 20%,transparent 22%) 0 0/14px 14px,linear-gradient(135deg,#25105a,#5a1a6b)' },
  { id: 'banner-sunset', kind: 'banner', name: 'Zahod', desc: 'Topel preliv.', rarity: C, price: 100, unlock: null, value: 'linear-gradient(180deg,#ff8a1f 0%,#ff4fd8 55%,#3b1366 100%)' },
  { id: 'banner-stripes', kind: 'banner', name: 'Dirkalne črte', desc: 'Hitrost.', rarity: C, price: 120, unlock: null, value: 'repeating-linear-gradient(-45deg,#15183a 0 14px,#1f2a7a 14px 28px)' },
  { id: 'banner-synthwave', kind: 'banner', name: 'Synthwave', desc: 'Mreža in sonce iz osemdesetih.', rarity: R, price: 300, unlock: null, value: 'linear-gradient(transparent 55%,#ff4fd855 55% 56%,transparent 56%) 0 0/100% 100%,repeating-linear-gradient(90deg,#ff4fd833 0 1px,transparent 1px 24px),radial-gradient(circle at 50% 62%,#ffd23f 0 18%,transparent 19%),linear-gradient(#1a0638,#5a136b 55%,#12052b 56%)' },
  { id: 'banner-night', kind: 'banner', name: 'Zvezdna noč', desc: 'Mirno nebo.', rarity: R, price: 350, unlock: null, value: 'radial-gradient(circle,#fff 0 1px,transparent 1.5px) 0 0/23px 19px,radial-gradient(circle,#fff8 0 1px,transparent 1.5px) 7px 11px/31px 27px,linear-gradient(#050822,#16205a)' },
  { id: 'banner-aurora', kind: 'banner', name: 'Aurora', desc: 'Animiran severni sij.', rarity: E, price: 900, unlock: null, value: 'linear-gradient(120deg,#0b3d2e,#39ff88,#4de1ff,#a78bfa,#0b3d2e) 0 0/400% 400%', anim: true },
  { id: 'banner-gold', kind: 'banner', name: 'Zlata', desc: 'Za tiste z globokim žepom.', rarity: E, price: 1000, unlock: null, value: 'linear-gradient(135deg,#5a3a00,#ffe27a 30%,#b8860b 50%,#fff1b0 70%,#7a5200)' },
  { id: 'banner-rainbow', kind: 'banner', name: 'Mavrica', desc: 'Animirana legendarna mavrica.', rarity: L, price: 3800, unlock: null, value: 'linear-gradient(90deg,#ff3b5c,#ff8a1f,#ffd23f,#39ff88,#4de1ff,#a78bfa,#ff4fd8,#ff3b5c) 0 0/300% 100%', anim: true },

  /* ---------------------------------------------------------------- kazino (samo za žetone; cene: tests/kazino-sim.js) */
  { id: 'badge-kazino', kind: 'badge', name: 'Avtomat', desc: 'Za stalne goste kazina.', rarity: R, price: 10000, currency: 'chips', unlock: null, value: '🎰' },
  { id: 'bg-kazino', kind: 'bg', name: 'Kazino noč', desc: 'Nočno nebo, polno zlatih lučk.', rarity: R, price: 15000, currency: 'chips', unlock: null, value: 'radial-gradient(circle at 30% 30%,#ffd23f 0 1px,transparent 1.8px) 0 0/13px 11px,radial-gradient(circle at 70% 60%,#ff4fd8 0 1px,transparent 1.8px) 0 0/17px 19px,radial-gradient(circle at 50% 110%,#c9348a,transparent 65%),linear-gradient(160deg,#160a33,#43156b)' },
  { id: 'banner-kazino', kind: 'banner', name: 'Zlatorogov zaklad', desc: 'Zlato sonce nad vijoličnim Triglavom.', rarity: E, price: 20000, currency: 'chips', unlock: null, value: 'linear-gradient(to top right,#1d0d3d 49.5%,transparent 50%) 100% 100%/50% 75% no-repeat,linear-gradient(to top left,#2c1458 49.5%,transparent 50%) 0 100%/51% 76.5% no-repeat,radial-gradient(circle at 50% 30%,#fff1b0 0 10%,#ffc531 24%,transparent 55%),linear-gradient(180deg,#7a2f5e,#c96a2c)' },
  { id: 'win-coins', kind: 'win', name: 'Dež zlatnikov', desc: 'Ob zmagi se vsujejo zlatniki.', rarity: E, price: 25000, currency: 'chips', unlock: null, value: 'coins', anim: true },
  { id: 'frame-zlati-rog', kind: 'frame', name: 'Zlati rog', desc: 'Zlat obroč, ki kroži, in Zlatorogov rog.', rarity: E, price: 35000, currency: 'chips', unlock: null, anim: true },
  { id: 'title-high-roller', kind: 'title', name: 'High roller', desc: 'Najvišji naslov kazina. Zlat, s sijajem.', rarity: L, price: 45000, currency: 'chips', unlock: null, value: 'High roller', anim: true },
];
/* eslint-enable max-len */

/* =====================================================================
   PREDMETI ZA POSAMEZNE IGRE (»Za igre«) — samo videz, fizika je za vse enaka.
   { id, kind: 'game', game: '<id igre>', slot, name, desc, rarity, price, unlock, value }
   Opremljeni so v equipped.games.<igra>.<slot>; opremljanje: hub.equip('<igra>.<slot>', id).
   Igra jih bere s hub.gameItem(igra, slot) (moja oprema) ali gameItemOf(p.equipped, igra, slot) (drug igralec).
   SQL: blok GAME_ITEMS v schema.sql (node tools/shop-sql.mjs). Niso v dnevni ponudbi.
   ===================================================================== */

/** Sloti po igrah (vrstni red = podzavihki v trgovini). */
export const GAME_SLOTS = { skoki: ['suit', 'helmet', 'skis', 'flag'], herodle: ['theme', 'reveal'], patrulja: ['plane', 'trail', 'loop'], kolo: ['wheel', 'outfit', 'trail'], motorist: ['bike', 'helmet', 'suit', 'trail'], jamar: ['outfit', 'club', 'trail'], arkana: ['back', 'mat', 'sleeve'], 'optikova-hisa': ['drzalo'], aluminijada: ['helmet', 'trophy'], 'lane-wars': ['prapor', 'doba'], 'alu-obramba': ['vilicar', 'stroji', 'izstrelki', 'tla', 'zastava'], gneca: ['cannon', 'runner'], svetisce: ['oblacilo', 'pokrivalo', 'zaslon', 'sled'] };
export const GAME_NAMES = { skoki: 'Smučarski skoki', herodle: 'Herodle', patrulja: 'Letalska patrulja', kolo: 'Kamnito kolo', motorist: 'Motorist', jamar: 'Jamar', arkana: 'Arkana', 'optikova-hisa': 'Optikova hiša', aluminijada: 'Aluminijada', 'lane-wars': 'Lane wars', 'alu-obramba': 'Alu obramba', gneca: 'Gneča', svetisce: 'Pot v svetišče' };
export const GAME_ICONS = { skoki: '🎿', herodle: '🦸', patrulja: '✈️', kolo: '🪨', motorist: '🏍️', jamar: '🍖', arkana: '🌙', 'optikova-hisa': '🔎', aluminijada: '🚀', 'lane-wars': '🏹', 'alu-obramba': '🏭', gneca: '🏃', svetisce: '🗿' };
export const GAME_SLOT_LABEL = { suit: 'Dresi', helmet: 'Čelade', skis: 'Smuči', flag: 'Zastavice', theme: 'Teme', reveal: 'Razkritja', plane: 'Letala', trail: 'Sledi', loop: 'Salti', wheel: 'Kolesa', outfit: 'Krzna', bike: 'Motorji', club: 'Kiji', back: 'Hrbtišča', mat: 'Podlage', sleeve: 'Ovitki', drzalo: 'Držala', trophy: 'Pokali', prapor: 'Praporji', doba: 'Nova doba', vilicar: 'Viličarji', stroji: 'Sloj strojev', izstrelki: 'Izstrelki', tla: 'Tla', zastava: 'Zastave', cannon: 'Topovi', runner: 'Kostumi', oblacilo: 'Oblačila', pokrivalo: 'Pokrivala', zaslon: 'Zasloni', sled: 'Sledi skoka' };
export const GAME_SLOT_ONE = { suit: 'dres', helmet: 'čelada', skis: 'smuči', flag: 'zastavica', theme: 'tema', reveal: 'razkritje', plane: 'letalo', trail: 'sled', loop: 'salto', wheel: 'kolo', outfit: 'krzno', bike: 'motor', club: 'kij', back: 'hrbtišče', mat: 'podlaga', sleeve: 'ovitek', drzalo: 'držalo', trophy: 'pokal', prapor: 'prapor', doba: 'učinek nove dobe', vilicar: 'viličar', stroji: 'sloj strojev', izstrelki: 'sled izstrelkov', tla: 'tla', zastava: 'zastava', cannon: 'top', runner: 'kostum', oblacilo: 'oblačilo', pokrivalo: 'pokrivalo', zaslon: 'zaslon', sled: 'sled skoka' };

const sk = (slot, key, name, desc, rarity, price, unlock, value) => ({ id: `skoki-${slot}-${key}`, kind: 'game', game: 'skoki', slot, name, desc, rarity, price, unlock, value });
const ACH = a => ({ achievement: 'skoki:' + a });
const hd = (slot, key, name, desc, rarity, price, unlock, value) => ({ id: `herodle-${slot}-${key}`, kind: 'game', game: 'herodle', slot, name, desc, rarity, price, unlock, value });
const pt = (slot, key, name, desc, rarity, price, unlock, value) => ({ id: `patrulja-${slot}-${key}`, kind: 'game', game: 'patrulja', slot, name, desc, rarity, price, unlock, value });
const PT_ACH = a => ({ achievement: 'patrulja:' + a });
const kl = (slot, key, name, desc, rarity, price, unlock, value) => ({ id: `kolo-${slot}-${key}`, kind: 'game', game: 'kolo', slot, name, desc, rarity, price, unlock, value });
const KL_ACH = a => ({ achievement: 'kolo:' + a });
const mo = (slot, key, name, desc, rarity, price, unlock, value) => ({ id: `motorist-${slot}-${key}`, kind: 'game', game: 'motorist', slot, name, desc, rarity, price, unlock, value });
const MO_ACH = a => ({ achievement: 'motorist:' + a });
const ja = (slot, key, name, desc, rarity, price, unlock, value) => ({ id: `jamar-${slot}-${key}`, kind: 'game', game: 'jamar', slot, name, desc, rarity, price, unlock, value });
const al = (slot, key, name, desc, rarity, price, unlock, icon, anim) => ({ id: `aluminijada-${slot}-${key}`, kind: 'game', game: 'aluminijada', slot, name, desc, rarity, price, unlock, value: { key, icon }, ...(anim ? { anim } : {}) });
const lw = (slot, key, name, desc, rarity, price, unlock, icon, anim) => ({ id: `lane-wars-${slot}-${key}`, kind: 'game', game: 'lane-wars', slot, name, desc, rarity, price, unlock, value: { key, icon }, ...(anim ? { anim } : {}) });
const ao = (slot, key, name, desc, rarity, price, unlock, icon, value, anim) => ({ id: `alu-obramba-${slot}-${key}`, kind: 'game', game: 'alu-obramba', slot, name, desc, rarity, price, unlock, value: { key, icon, ...value }, ...(anim ? { anim } : {}) });
const AO_ACH = a => ({ achievement: 'alu-obramba:' + a });
const gn = (slot, key, name, desc, rarity, price, unlock, icon) => ({ id: `gneca-${slot}-${key}`, kind: 'game', game: 'gneca', slot, name, desc, rarity, price, unlock, value: { key, icon } });
const sv = (slot, key, name, desc, rarity, price, unlock, icon) => ({ id: `svetisce-${slot}-${key}`, kind: 'game', game: 'svetisce', slot, name, desc, rarity, price, unlock, value: { key, icon } });
const SV_ACH = a => ({ achievement: 'svetisce:' + a });
const GN_ACH = a => ({ achievement: 'gneca:' + a });
const AL_ACH = a => ({ achievement: 'aluminijada:' + a });
const JA_ACH = a => ({ achievement: 'jamar:' + a });
/** Arkana: value.key izbere risbo hrbtišča (ui/card.js BACKS) oz. razred podlage/ovitka (.ak-mat--key, .ak-sl--key v game.css).
    currency 'iskre': plača se samo z iskrami ✦ iz Arkane (strežnik), nikoli v dnevni ponudbi. */
const ak = (slot, key, name, desc, rarity, price, unlock, value, currency) => ({ id: `arkana-${slot}-${key}`, kind: 'game', game: 'arkana', slot, name, desc, rarity, price, unlock, ...(currency ? { currency } : {}), value: { key, ...value } });
const AK_ACH = a => ({ achievement: 'arkana:' + a });
/** Optikova hiša: okvir gumbov s stekli in rob zaslona ob menjavi stekla: value.rim = [glavna, svetla, temna] (ui/hud.js). */
const oh = (key, name, desc, rarity, price, unlock, icon, ...rim) => ({ id: `optikova-hisa-drzalo-${key}`, kind: 'game', game: 'optikova-hisa', slot: 'drzalo', name, desc, rarity, price, unlock, value: { icon, rim, swatch: `linear-gradient(135deg,${rim[2]},${rim[0]} 35%,${rim[1]} 50%,${rim[0]} 65%,${rim[2]})` } });
/** Motorist: motor { frame, tank, accent, metal?, glow? }, čelada { helmet, visor, metal? }, dres { suit, suit2 }, sled { trail } (barve CSS). */
const moSw = (...hex) => `linear-gradient(135deg,${hex.map((h, i) => `${h} ${Math.round(i * 100 / hex.length)}% ${Math.round((i + 1) * 100 / hex.length)}%`).join(',')})`;
/** Kamnito kolo: barve kolesa { rim, hub, spot } in krzna { fur, dot, cap } so imena barv iz shared/retro/palette.js. */
const klW = (rim, hub, spot) => ({ rim, hub, spot });
/** Letalska patrulja: barvna shema Lastovke (imena barv iz shared/retro/palette.js — v igri 16-barvna paleta). */
const ptPlane = (w, a, L, y, b) => ({ w, a, L, y, b });
const ptSw = (...hex) => `linear-gradient(90deg,${hex.map((h, i) => `${h} ${Math.round(i * 100 / hex.length)}% ${Math.round((i + 1) * 100 / hex.length)}%`).join(',')})`;
/* eslint-disable max-len */
export const GAME_ITEMS = [
  // dresi: { suit, suit2 }
  sk('suit', 'klasika', 'Klasični', 'Modro-bel dres, kot ga poznamo.', C, 80, null, { suit: '#1e66ff', suit2: '#ffffff' }),
  sk('suit', 'rdeca', 'Rdeča puščica', 'Rdeč dres s temno modrimi rokavi.', C, 100, null, { suit: '#e63946', suit2: '#1d3557' }),
  sk('suit', 'polnoc', 'Polnočni', 'Temno moder s cian robovi.', C, 120, null, { suit: '#14183a', suit2: '#4de1ff' }),
  sk('suit', 'neon', 'Neonski', 'Zelen neon z roza črtami — vidiš ga z Lune.', R, 250, null, { suit: '#39ff88', suit2: '#ff4fd8' }),
  sk('suit', 'zima', 'Zimski vzorec', 'Bel dres z ledeno modrimi vzorci.', R, 280, null, { suit: '#e9f4ff', suit2: '#4d8fd6' }),
  sk('suit', 'retro', 'Retro 80-ih', 'Oranžno-vijoličen, kot s stare kasete.', R, 320, null, { suit: '#ff8a1f', suit2: '#7b2ff7' }),
  sk('suit', 'orel', 'Orel', 'Rjav dres z zlatimi krili.', E, 750, null, { suit: '#5a3a1a', suit2: '#ffd23f' }),
  sk('suit', 'angel', 'Snežni angel', 'Dosežek: 50 padcev. Kdor pade, vstane.', R, 0, ACH('padci-50'), { suit: '#ffffff', suit2: '#a8d8ff' }),
  sk('suit', 'luna', 'Lunin', 'Dosežek: skok na Luni.', E, 0, ACH('luna'), { suit: '#c9ccd6', suit2: '#3b3f55' }),
  sk('suit', 'zlati', 'Zlati', 'Dosežek: zmaga v sezoni svetovnega pokala.', E, 0, ACH('sezona'), { suit: '#d4a017', suit2: '#fff1b0' }),
  // čelade: { helmet }
  sk('helmet', 'bela', 'Bela', 'Preprosta bela čelada.', C, 60, null, { helmet: '#f4f6fb' }),
  sk('helmet', 'crna', 'Črna', 'Mat črna.', C, 80, null, { helmet: '#15161c' }),
  sk('helmet', 'neon', 'Neon roza', 'Žareča roza čelada.', R, 220, null, { helmet: '#ff4fd8' }),
  sk('helmet', 'plamen', 'Plamen', 'Oranžna kot ogenj.', R, 300, null, { helmet: '#ff6a00' }),
  sk('helmet', 'krom', 'Krom', 'Zrcalna kovinska čelada.', E, 700, null, { helmet: '#c8d0e0', goggles: '#4de1ff' }),
  sk('helmet', 'rumena', 'Rumena', 'Dosežek: vodstvo v sezoni pokala.', E, 0, ACH('rumena'), { helmet: '#ffd400' }),
  // smuči: { skis, skiTip }
  sk('skis', 'bele', 'Bele', 'Bele smuči z rdečimi konicami.', C, 60, null, { skis: '#f4f6fb', skiTip: '#e63946' }),
  sk('skis', 'crne', 'Črne', 'Črne smuči z zelenimi konicami.', C, 90, null, { skis: '#111318', skiTip: '#39ff88' }),
  sk('skis', 'les', 'Lesene', 'Retro smuči iz jesena.', R, 250, null, { skis: '#8b5a2b', skiTip: '#f2d7a6' }),
  sk('skis', 'mavrica', 'Vijolične', 'Vijolične z rumenimi konicami.', R, 300, null, { skis: '#7b2ff7', skiTip: '#ffd23f' }),
  sk('skis', 'ogenj', 'Ognjene', 'Rdeče-rumene, za najhitrejši zalet (le na videz).', E, 650, null, { skis: '#ff3b1f', skiTip: '#ffd23f' }),
  sk('skis', 'letalec', 'Letalec', 'Dosežek: skok čez 200 m.', E, 0, ACH('letalec'), { skis: '#1b2a6e', skiTip: '#ffffff' }),
  // zastavice: { code, emoji, colors } — na čeladi, ob imenu in v publiki
  sk('flag', 'si', 'Slovenija', 'Zastavica na čeladi in v publiki.', C, 40, null, { code: 'si', emoji: '🇸🇮', colors: ['#ffffff', '#1e66ff', '#e3263a'] }),
  sk('flag', 'at', 'Avstrija', 'Zastavica na čeladi in v publiki.', C, 60, null, { code: 'at', emoji: '🇦🇹', colors: ['#ed2939', '#ffffff', '#ed2939'] }),
  sk('flag', 'de', 'Nemčija', 'Zastavica na čeladi in v publiki.', C, 60, null, { code: 'de', emoji: '🇩🇪', colors: ['#000000', '#dd0000', '#ffce00'] }),
  sk('flag', 'no', 'Norveška', 'Zastavica na čeladi in v publiki.', C, 60, null, { code: 'no', emoji: '🇳🇴', colors: ['#ba0c2f', '#ffffff', '#00205b'] }),
  sk('flag', 'pl', 'Poljska', 'Zastavica na čeladi in v publiki.', C, 60, null, { code: 'pl', emoji: '🇵🇱', colors: ['#ffffff', '#dc143c', '#dc143c'] }),
  sk('flag', 'fi', 'Finska', 'Zastavica na čeladi in v publiki.', C, 60, null, { code: 'fi', emoji: '🇫🇮', colors: ['#ffffff', '#003580', '#ffffff'] }),
  sk('flag', 'jp', 'Japonska', 'Zastavica na čeladi in v publiki.', C, 60, null, { code: 'jp', emoji: '🇯🇵', colors: ['#ffffff', '#bc002d', '#ffffff'] }),
  sk('flag', 'ch', 'Švica', 'Zastavica na čeladi in v publiki.', C, 60, null, { code: 'ch', emoji: '🇨🇭', colors: ['#d52b1e', '#ffffff', '#d52b1e'] }),
  sk('flag', 'pirat', 'Piratska', 'Za tiste, ki skačejo po svoje.', R, 200, null, { code: 'pirat', emoji: '🏴‍☠️', colors: ['#111111', '#ffffff', '#111111'] }),
  sk('flag', 'mavrica', 'Mavrična', 'Vse barve na tribuni.', R, 200, null, { code: 'mavrica', emoji: '🏳️‍🌈', colors: ['#e40303', '#ffed00', '#004dff'] }),
  // Herodle — teme igre (samo videz; barve primerjave ostanejo ločljive): { theme, icon, swatch }
  hd('theme', 'klasika', 'Klasična', 'Privzeta temna tema Herodla.', C, 0, FREE, { theme: 'klasika', icon: '🦸', swatch: 'radial-gradient(circle at 20% 0%,#3a1458,transparent 60%),#0b0716' }),
  hd('theme', 'strip', 'Stripovski papir', 'Rumenkast papir, rasterske pike in debele obrobe.', C, 120, null, { theme: 'strip', icon: '💥', swatch: 'radial-gradient(#d8b25a 22%,transparent 24%) 0 0/7px 7px,#f6e7c1' }),
  hd('theme', 'noir', 'Noir', 'Črno-belo z rdečim poudarkom.', R, 280, null, { theme: 'noir', icon: '🕵️', swatch: 'linear-gradient(135deg,#0c0c0c 60%,#d7192a 60% 66%,#e9e9e9 66%)' }),
  hd('theme', 'neon', 'Neon', 'Žareči cian in roza robovi na temni mreži.', R, 320, null, { theme: 'neon', icon: '⚡', swatch: 'repeating-linear-gradient(90deg,#ff4fd833 0 1px,transparent 1px 12px),repeating-linear-gradient(0deg,#4de1ff33 0 1px,transparent 1px 12px),#07051a' }),
  hd('theme', 'kozmos', 'Kozmos', 'Animirano zvezdno ozadje (miruje, če so animacije izklopljene).', E, 750, null, { theme: 'kozmos', icon: '🌌', swatch: 'radial-gradient(circle,#fff 0 1px,transparent 1.5px) 0 0/13px 11px,radial-gradient(circle at 70% 30%,#6b3cff88,transparent 55%),#050318' }),
  hd('theme', 'zlata', 'Zlata doba', 'Topli retro toni starih stripov. Dosežek: 100 likov v Herodexu.', E, 0, { achievement: 'herodle:herodex-100' }, { theme: 'zlata', icon: '📜', swatch: 'linear-gradient(135deg,#3b2410,#8a5a24 50%,#e0b060)' }),
  // Herodle — animacija razkritja lika: { reveal, icon }
  hd('reveal', 'pow', 'POW!', 'Privzeti stripovski pok.', C, 0, FREE, { reveal: 'pow', icon: '💥' }),
  hd('reveal', 'strela', 'Strela', 'Blisk in grom čez zaslon.', C, 100, null, { reveal: 'strela', icon: '⚡' }),
  hd('reveal', 'zig', 'Odtis žiga', 'Rdeč žig »RAZKRITO« kot na tajnem dosjeju.', R, 220, null, { reveal: 'zig', icon: '🗂️' }),
  hd('reveal', 'portal', 'Portal', 'Iskreč krog, iz katerega stopi junak.', R, 350, null, { reveal: 'portal', icon: '🌀' }),
  // Letalska patrulja — barvna shema in oznake Lastovke: { plane: { w, a, L, y, b }, icon, swatch } (samo videz; hitbox in hitrost enaka)
  pt('plane', 'lastovka', 'Obalna Lastovka', 'Privzeta bela Lastovka z modrimi krili in rumenim repom.', C, 0, FREE, { plane: ptPlane('white', 'blue', 'lblue', 'yellow', 'blue'), icon: '✈️', swatch: ptSw('#f2f0e4', '#7c78d8', '#3a3a9a', '#d6d47c') }),
  pt('plane', 'zelena', 'Otoška zelena', 'Zelena kot gozdovi Sinjega otočja.', C, 120, null, { plane: ptPlane('lgreen', 'green', 'green', 'yellow', 'blue'), icon: '🌴', swatch: ptSw('#a6e28c', '#56a447', '#56a447', '#d6d47c') }),
  pt('plane', 'koralna', 'Koralna', 'Rožnata krila in bel trup, kot greben ob oseki.', C, 150, null, { plane: ptPlane('white', 'pink', 'pink', 'purple', 'dgrey'), icon: '🪸', swatch: ptSw('#f2f0e4', '#c87468', '#c87468', '#8c4f9c') }),
  pt('plane', 'ledena', 'Ledena', 'Bela s cian krili za Ledeno morje.', R, 260, null, { plane: ptPlane('white', 'cyan', 'cyan', 'lblue', 'blue'), icon: '🧊', swatch: ptSw('#f2f0e4', '#6cc4c0', '#6cc4c0', '#7c78d8') }),
  pt('plane', 'soncna', 'Sončni zahod', 'Rumen trup, oranžna krila in rdeč rep.', R, 300, null, { plane: ptPlane('yellow', 'orange', 'orange', 'red', 'blue'), icon: '🌅', swatch: ptSw('#d6d47c', '#946a2c', '#946a2c', '#8f3c2c') }),
  pt('plane', 'nocna', 'Nočna patrulja', 'Temno siva z vijoličnimi krili — skoraj nevidna ponoči (le na videz).', E, 650, null, { plane: ptPlane('dgrey', 'black', 'purple', 'lblue', 'cyan'), icon: '🌙', swatch: ptSw('#4a4a4a', '#000000', '#8c4f9c', '#7c78d8') }),
  pt('plane', 'zlata', 'Zlata Lastovka', 'Dosežek: premagaj Letečo trdnjavo v finalu.', E, 0, PT_ACH('finale'), { plane: ptPlane('yellow', 'brown', 'orange', 'white', 'brown'), icon: '🏆', swatch: ptSw('#d6d47c', '#5b4714', '#946a2c', '#f2f0e4') }),
  // sled za letalom: { trail, icon, swatch }
  pt('trail', 'brez', 'Brez sledi', 'Čisto nebo za tabo.', C, 0, FREE, { trail: 'brez', icon: '▫️', swatch: '#3a3a9a' }),
  pt('trail', 'dim', 'Dim', 'Sivi oblački iz motorja.', C, 100, null, { trail: 'dim', icon: '💨', swatch: 'radial-gradient(circle,#b0b0b0 0 30%,transparent 32%) 0 0/14px 14px,#3a3a9a' }),
  pt('trail', 'iskre', 'Iskre', 'Rumene in oranžne iskre za repom.', R, 240, null, { trail: 'iskre', icon: '✨', swatch: 'radial-gradient(circle,#d6d47c 0 18%,transparent 20%) 0 0/9px 9px,radial-gradient(circle,#946a2c 0 18%,transparent 20%) 4px 4px/9px 9px,#000' }),
  pt('trail', 'mehurcki', 'Mehurčki', 'Mehurčki, kot da letiš pod morjem.', R, 280, null, { trail: 'mehurcki', icon: '🫧', swatch: 'radial-gradient(circle,transparent 0 35%,#7c78d8 37% 45%,transparent 47%) 0 0/12px 12px,#6cc4c0' }),
  pt('trail', 'mavrica', 'Mavrična sled', 'Dosežek: dosezi 2. krog kampanje.', E, 0, PT_ACH('drugi-krog'), { trail: 'mavrica', icon: '🌈', swatch: ptSw('#8f3c2c', '#946a2c', '#d6d47c', '#56a447', '#7c78d8', '#8c4f9c') }),
  // učinek salta: { loopFx, icon, swatch }
  pt('loop', 'klasika', 'Klasični salto', 'Salto brez okrasja, kot na starem avtomatu.', C, 0, FREE, { loopFx: 'klasika', icon: '🔄', swatch: '#3a3a9a' }),
  pt('loop', 'zvezdice', 'Zvezdice', 'Med saltom okoli letala zaplešejo zvezdice.', C, 120, null, { loopFx: 'zvezdice', icon: '⭐', swatch: 'radial-gradient(circle,#d6d47c 0 20%,transparent 22%) 0 0/10px 10px,#000' }),
  pt('loop', 'mavrica', 'Mavrični lok', 'Salto pusti mavrični lok.', R, 320, null, { loopFx: 'mavrica', icon: '🌈', swatch: 'radial-gradient(circle at 50% 100%,transparent 0 30%,#8c4f9c 31% 38%,#7c78d8 39% 46%,#56a447 47% 54%,#d6d47c 55% 62%,#8f3c2c 63% 70%,transparent 71%),#000' }),
  pt('loop', 'srcki', 'Srčki', 'Ker letenje je ljubezen.', R, 260, null, { loopFx: 'srcki', icon: '💗', swatch: '#c87468' }),
  pt('loop', 'ognjemet', 'Ognjemet', 'Dosežek: zmagaj Patruljno tekmo s vsaj 3 igralci.', E, 0, PT_ACH('zmagovalec-tekme'), { loopFx: 'ognjemet', icon: '🎆', swatch: 'radial-gradient(circle,#f2f0e4 0 8%,#d6d47c 10% 22%,#8f3c2c 24% 30%,transparent 32%),#000' }),
  // Kamnito kolo — kamnito kolo Kremena: { wheel: { rim, hub, spot }, icon, swatch } (samo videz; hitbox in hitrost enaka)
  kl('wheel', 'granit', 'Granitno kolo', 'Privzeto sivo kolo iz granita, kot ga je izklesal Kremen.', C, 0, FREE, { wheel: klW('dgrey', 'grey', 'lgrey'), icon: '🪨', swatch: ptSw('#4a4a4a', '#7a7a7a', '#b0b0b0') }),
  kl('wheel', 'bazalt', 'Bazaltno kolo', 'Črn vulkanski kamen z rdečo žilo.', C, 120, null, { wheel: klW('black', 'dgrey', 'red'), icon: '⚫', swatch: ptSw('#000000', '#4a4a4a', '#8f3c2c') }),
  kl('wheel', 'mah', 'Mahovito kolo', 'Staro kolo, obraslo z mahom.', C, 150, null, { wheel: klW('green', 'grey', 'lgreen'), icon: '🌿', swatch: ptSw('#56a447', '#7a7a7a', '#a6e28c') }),
  kl('wheel', 'ledeno', 'Ledeno kolo', 'Izklesano iz ledu Mrazoklunovega prelaza (ne drsi bolj kot drugo).', R, 280, null, { wheel: klW('cyan', 'white', 'lblue'), icon: '🧊', swatch: ptSw('#6cc4c0', '#f2f0e4', '#7c78d8') }),
  kl('wheel', 'zlato', 'Zlato kolo', 'Dosežek: prevozi 2. krog Poti.', E, 0, KL_ACH('drugi-krog'), { wheel: klW('yellow', 'orange', 'white'), icon: '🏆', swatch: ptSw('#d6d47c', '#946a2c', '#f2f0e4') }),
  kl('wheel', 'zarece', 'Žareče kolo', 'Dosežek: ujemi končni žar na Grabeževem vrhu.', E, 0, KL_ACH('koncni-zar'), { wheel: klW('red', 'orange', 'yellow'), icon: '🔥', swatch: ptSw('#8f3c2c', '#946a2c', '#d6d47c') }),
  // krzno Kremena: { outfit: { fur, dot, cap }, icon, swatch }
  kl('outfit', 'rjavo', 'Rjavo krzno', 'Privzeto krzno s pegami.', C, 0, FREE, { outfit: { fur: 'orange', dot: 'brown', cap: '' }, icon: '🦴', swatch: ptSw('#946a2c', '#5b4714') }),
  kl('outfit', 'sivo', 'Volčje sivo', 'Toplo sivo krzno za mrzle noči.', C, 100, null, { outfit: { fur: 'grey', dot: 'dgrey', cap: '' }, icon: '🐺', swatch: ptSw('#7a7a7a', '#4a4a4a') }),
  kl('outfit', 'belo', 'Snežno belo', 'Belo krzno — v Ledeni dobi skoraj nevidno.', C, 140, null, { outfit: { fur: 'white', dot: 'lgrey', cap: '' }, icon: '❄️', swatch: ptSw('#f2f0e4', '#b0b0b0') }),
  kl('outfit', 'tiger', 'Sabljezobi', 'Rumeno krzno s črnimi progami.', R, 260, null, { outfit: { fur: 'yellow', dot: 'black', cap: '' }, icon: '🐯', swatch: ptSw('#d6d47c', '#000000', '#d6d47c') }),
  kl('outfit', 'mamut', 'Mamutova lobanja', 'Čelada iz mamutove lobanje in rjavo krzno.', R, 320, null, { outfit: { fur: 'brown', dot: 'orange', cap: 'lobanja' }, icon: '🦣', swatch: ptSw('#f2f0e4', '#5b4714', '#946a2c') }),
  kl('outfit', 'pero', 'Perje Grabeža', 'Vijolično krzno z rdečim perjem na glavi.', E, 600, null, { outfit: { fur: 'purple', dot: 'lblue', cap: 'pero' }, icon: '🪶', swatch: ptSw('#8c4f9c', '#7c78d8', '#8f3c2c') }),
  // sled za kolesom: { trail, icon, swatch }
  kl('trail', 'prah', 'Prah', 'Oblaček prahu za kolesom.', C, 0, FREE, { trail: 'prah', icon: '💨', swatch: 'radial-gradient(circle,#b0b0b0 0 30%,transparent 32%) 0 0/14px 14px,#5b4714' }),
  kl('trail', 'iskre', 'Iskre', 'Kamen na kamnu kreše iskre.', C, 120, null, { trail: 'iskre', icon: '✨', swatch: 'radial-gradient(circle,#d6d47c 0 18%,transparent 20%) 0 0/9px 9px,radial-gradient(circle,#946a2c 0 18%,transparent 20%) 4px 4px/9px 9px,#000' }),
  kl('trail', 'snezinke', 'Snežinke', 'Za tabo naletava sneg.', R, 240, null, { trail: 'snezinke', icon: '🌨️', swatch: 'radial-gradient(circle,#f2f0e4 0 18%,transparent 20%) 0 0/10px 10px,#7c78d8' }),
  kl('trail', 'listje', 'Listje', 'Zeleni listi iz pragozda.', R, 240, null, { trail: 'listje', icon: '🍃', swatch: 'radial-gradient(circle,#a6e28c 0 22%,transparent 24%) 0 0/11px 11px,radial-gradient(circle,#56a447 0 18%,transparent 20%) 5px 5px/11px 11px,#5b4714' }),
  // Jamar — krzno { fur }, kij { club }, sled { trail }: ključi iz games/jamar/sprites.js in looks.js (samo videz; doseg in moč enaka)
  ja('outfit', 'rjavo', 'Rjavo krzno', 'Privzeto krzno jamskega lovca.', C, 0, FREE, { fur: 'rjavo', icon: '🦴', swatch: ptSw('#e08030', '#8a4a20') }),
  ja('outfit', 'leopardje', 'Leopardje krzno', 'Rumeno krzno s temnimi lisami.', C, 120, null, { fur: 'leopardje', icon: '🐆', swatch: ptSw('#f0c040', '#5c3c20', '#f0c040') }),
  ja('outfit', 'snezno', 'Snežno belo krzno', 'Toplo belo krzno iz Ledene dobe.', C, 150, null, { fur: 'snezno', icon: '❄️', swatch: ptSw('#f4f4ec', '#a8c8e0') }),
  ja('outfit', 'mamutovo', 'Mamutovo krzno', 'Dolga temno rjava dlaka prednika.', R, 280, null, { fur: 'mamutovo', icon: '🦣', swatch: ptSw('#5c3c20', '#8a5a30', '#3a2414') }),
  ja('outfit', 'ognjeno', 'Ognjeno krzno', 'Dosežek: premagaj Ognjeroga.', E, 0, JA_ACH('ognjerog'), { fur: 'ognjeno', icon: '🔥', swatch: ptSw('#d83828', '#f08028', '#f8d048') }),
  ja('outfit', 'zlato', 'Zlato krzno', 'Dosežek: končaj Drugi lov.', E, 0, JA_ACH('drugi-lov'), { fur: 'zlato', icon: '🏆', swatch: ptSw('#f8d048', '#c08820', '#fff4c0') }),
  // kij: { club, icon, swatch }
  ja('club', 'grcasti', 'Grčasti kij', 'Privzeti kij iz stare korenine.', C, 0, FREE, { club: 'grcasti', icon: '🏏', swatch: ptSw('#8a5a30', '#5c3c20') }),
  ja('club', 'kost', 'Velika kost', 'Ostanek včerajšnje večerje.', C, 100, null, { club: 'kost', icon: '🦴', swatch: ptSw('#f4f0dc', '#c8c0a0') }),
  ja('club', 'bat', 'Kamniti bat', 'Kamen, privezan na palico. Videti je težji, kot je.', R, 260, null, { club: 'bat', icon: '🔨', swatch: ptSw('#8c8c94', '#5c5c64', '#8a5a30') }),
  ja('club', 'ledeni', 'Ledeni kij', 'Dosežek: premagaj Sablozoba.', E, 0, JA_ACH('sablozob'), { club: 'ledeni', icon: '🧊', swatch: ptSw('#a8e0f8', '#58a8e0', '#f4fcff') }),
  ja('club', 'obsidian', 'Obsidianski kij', 'Črno vulkansko steklo z žarečim robom.', E, 600, null, { club: 'obsidian', icon: '🌋', swatch: ptSw('#1c1828', '#4c3c68', '#f08028') }),
  // sled pri skoku: { trail, icon, swatch }
  ja('trail', 'brez', 'Brez sledi', 'Za Jamarjem ostane samo prah.', C, 0, FREE, { trail: '', icon: '💨', swatch: 'radial-gradient(circle,#c8b088 0 30%,transparent 32%) 0 0/14px 14px,#5c3c20' }),
  ja('trail', 'listi', 'Listi', 'Ob skoku zaplešejo listi.', C, 120, null, { trail: 'listi', icon: '🍃', swatch: 'radial-gradient(circle,#88c850 0 22%,transparent 24%) 0 0/11px 11px,#2c5c34' }),
  ja('trail', 'snezinke', 'Snežinke', 'Ob skoku naletava sneg.', R, 240, null, { trail: 'snezinke', icon: '🌨️', swatch: 'radial-gradient(circle,#f4f4ec 0 18%,transparent 20%) 0 0/10px 10px,#4878b8' }),
  ja('trail', 'iskre', 'Iskre', 'Ob skoku se utrnejo iskre.', R, 240, null, { trail: 'iskre', icon: '✨', swatch: 'radial-gradient(circle,#f8d048 0 18%,transparent 20%) 0 0/9px 9px,#401818' }),
  // Motorist — motor: { frame, tank, accent, metal?, glow?, icon, swatch } (samo videz; fizika enaka za vse)
  mo('bike', 'tovarniski', 'Tovarniški', 'Privzeti motor: bel okvir, roza rezervoar.', C, 0, FREE, { frame: '#e8e8f0', tank: '#ff3d6e', accent: '#ffd23f', icon: '🏍️', swatch: moSw('#e8e8f0', '#ff3d6e', '#ffd23f') }),
  mo('bike', 'crni', 'Polnočni', 'Črn okvir, temno siv rezervoar in oranžni poudarki.', C, 120, null, { frame: '#2a2b33', tank: '#3b3d48', accent: '#ff8a1f', icon: '🌑', swatch: moSw('#2a2b33', '#3b3d48', '#ff8a1f') }),
  mo('bike', 'gozdni', 'Gozdar', 'Zelen rezervoar in peščen okvir za blatne proge.', C, 150, null, { frame: '#c9b98f', tank: '#2f8f46', accent: '#f4f6fb', icon: '🌲', swatch: moSw('#c9b98f', '#2f8f46', '#f4f6fb') }),
  mo('bike', 'ledeni', 'Ledeni', 'Bel okvir z ledeno modrim rezervoarjem.', R, 260, null, { frame: '#f4f8ff', tank: '#4da3ff', accent: '#bfe8ff', icon: '🧊', swatch: moSw('#f4f8ff', '#4da3ff', '#bfe8ff') }),
  mo('bike', 'neon', 'Neonski', 'Rezervoar in poudarki žarijo v temi.', R, 320, null, { frame: '#1a1630', tank: '#ff4fd8', accent: '#39ff88', glow: true, icon: '⚡', swatch: moSw('#1a1630', '#ff4fd8', '#39ff88') }),
  mo('bike', 'krom', 'Kromirani', 'Zrcalni okvir in rezervoar (samo na videz hitrejši).', E, 700, null, { frame: '#d8dee8', tank: '#aab4c4', accent: '#4de1ff', metal: true, icon: '🪞', swatch: moSw('#f4f8ff', '#8a94a6', '#d8dee8') }),
  mo('bike', 'zmagovalec', 'Zlati zmagovalec', 'Dosežek: zmaga v dirki v živo.', E, 0, MO_ACH('zmaga-v-zivo'), { frame: '#1d1d24', tank: '#d4a017', accent: '#fff1b0', metal: true, icon: '🏆', swatch: moSw('#1d1d24', '#d4a017', '#fff1b0') }),
  // čelada: { helmet, visor, metal?, icon, swatch }
  mo('helmet', 'roza', 'Roza', 'Privzeta čelada.', C, 0, FREE, { helmet: '#ff3d6e', visor: '#1a2238', icon: '⛑️', swatch: moSw('#ff3d6e', '#1a2238') }),
  mo('helmet', 'bela', 'Bela', 'Bela čelada s temnim vizirjem.', C, 60, null, { helmet: '#f4f6fb', visor: '#1a2238', icon: '⚪', swatch: moSw('#f4f6fb', '#1a2238') }),
  mo('helmet', 'crna', 'Mat črna', 'Črna čelada s svetlo modrim vizirjem.', C, 90, null, { helmet: '#15161c', visor: '#8fd8ff', icon: '⚫', swatch: moSw('#15161c', '#8fd8ff') }),
  mo('helmet', 'plamen', 'Plamen', 'Oranžna kot ogenj, z zlatim vizirjem.', R, 220, null, { helmet: '#ff6a00', visor: '#ffd23f', icon: '🔥', swatch: moSw('#ff6a00', '#ffd23f') }),
  mo('helmet', 'krom', 'Kromirana', 'Zrcalna kovinska čelada.', E, 650, null, { helmet: '#c8d0e0', visor: '#4de1ff', metal: true, icon: '🪖', swatch: moSw('#c8d0e0', '#4de1ff') }),
  mo('helmet', 'prvak', 'Prvakova', 'Dosežek: prvak mesečne sezone.', E, 0, MO_ACH('prvak-sezone'), { helmet: '#d4a017', visor: '#14183a', metal: true, icon: '👑', swatch: moSw('#d4a017', '#14183a') }),
  // dres: { suit, suit2, icon, swatch }
  mo('suit', 'modri', 'Modri', 'Privzeti modro-beli dres.', C, 0, FREE, { suit: '#2b6cff', suit2: '#f4f6ff', icon: '🦺', swatch: moSw('#2b6cff', '#f4f6ff') }),
  mo('suit', 'rdeci', 'Rdeča puščica', 'Rdeč dres s črnimi rokavi.', C, 100, null, { suit: '#e63946', suit2: '#1d1d24', icon: '🔴', swatch: moSw('#e63946', '#1d1d24') }),
  mo('suit', 'gozdni', 'Gozdni', 'Olivno zelen z rjavimi rokavi.', C, 120, null, { suit: '#5b6b2f', suit2: '#8b5a2b', icon: '🌿', swatch: moSw('#5b6b2f', '#8b5a2b') }),
  mo('suit', 'neon', 'Neonski', 'Zelen neon z roza rokavi — vidiš ga z Lune.', R, 250, null, { suit: '#39ff88', suit2: '#ff4fd8', icon: '💚', swatch: moSw('#39ff88', '#ff4fd8') }),
  mo('suit', 'retro', 'Retro 80-ih', 'Oranžno-vijoličen, kot s stare kasete.', R, 300, null, { suit: '#ff8a1f', suit2: '#7b2ff7', icon: '📼', swatch: moSw('#ff8a1f', '#7b2ff7') }),
  mo('suit', 'usnje', 'Usnjeni', 'Črno usnje z zlatimi šivi.', E, 700, null, { suit: '#17151c', suit2: '#d4a017', icon: '🧥', swatch: moSw('#17151c', '#d4a017') }),
  mo('suit', 'trdno', 'Brez padca', 'Dosežek: zmaga v dirki v živo brez padca.', R, 0, MO_ACH('brez-padca-v-zivo'), { suit: '#f4f6fb', suit2: '#39c0ff', icon: '🧷', swatch: moSw('#f4f6fb', '#39c0ff') }),
  // sled za motorjem: { trail, icon, swatch } — dim, iskre, sneg, mavrica, ogenj, konfeti
  mo('trail', 'brez', 'Brez sledi', 'Samo prah izpod koles.', C, 0, FREE, { trail: 'brez', icon: '▫️', swatch: '#3b3d48' }),
  mo('trail', 'dim', 'Dim', 'Sivi oblački iz izpuha.', C, 100, null, { trail: 'dim', icon: '💨', swatch: 'radial-gradient(circle,#b0b0b0 0 30%,transparent 32%) 0 0/14px 14px,#3b3d48' }),
  mo('trail', 'iskre', 'Iskre', 'Rumene in oranžne iskre za zadnjim kolesom.', C, 150, null, { trail: 'iskre', icon: '✨', swatch: 'radial-gradient(circle,#ffd23f 0 18%,transparent 20%) 0 0/9px 9px,radial-gradient(circle,#ff8a1f 0 18%,transparent 20%) 4px 4px/9px 9px,#17151c' }),
  mo('trail', 'sneg', 'Sneg', 'Za tabo naletavajo snežinke.', R, 240, null, { trail: 'sneg', icon: '🌨️', swatch: 'radial-gradient(circle,#fff 0 18%,transparent 20%) 0 0/10px 10px,#4d8fd6' }),
  mo('trail', 'mavrica', 'Mavrica', 'Mavrična sled iz izpuha.', R, 320, null, { trail: 'mavrica', icon: '🌈', swatch: moSw('#e63946', '#ff8a1f', '#ffd23f', '#39ff88', '#4da3ff', '#7b2ff7') }),
  mo('trail', 'ogenj', 'Ogenj', 'Plameni iz izpuha (gorijo samo na videz).', E, 600, null, { trail: 'ogenj', icon: '🔥', swatch: moSw('#7a1d0c', '#ff6a00', '#ffd23f') }),
  mo('trail', 'konfeti', 'Konfeti', 'Dosežek: dirka s polno sobo (10 igralcev).', E, 0, MO_ACH('polna-soba'), { trail: 'konfeti', icon: '🎉', swatch: 'radial-gradient(circle,#ff4fd8 0 16%,transparent 18%) 0 0/9px 9px,radial-gradient(circle,#4de1ff 0 16%,transparent 18%) 4px 5px/9px 9px,radial-gradient(circle,#ffd23f 0 16%,transparent 18%) 2px 2px/7px 7px,#17151c' }),
  // Arkana — hrbtišče kart (vidi ga tudi nasprotnik)
  ak('back', 'jezero', 'Jezerska gladina', 'Hrbtišče z valovi Cerkniškega jezera.', C, 100, null, { icon: '🌊', swatch: 'radial-gradient(circle at 50% 45%,#3fb6c9,#0a2a3a)' }),
  ak('back', 'lipa', 'Vaška lipa', 'Hrbtišče z lipovim listom in zlatim robom.', R, 260, null, { icon: '🌿', swatch: 'radial-gradient(circle at 50% 45%,#5fae5a,#10301a)' }),
  ak('back', 'lucke', 'Blodne luči', 'Na hrbtišču plapola močvirska lučka. Samo za iskre ✦.', E, 900, null, { icon: '✨', swatch: 'radial-gradient(circle at 50% 45%,#b6ffcf 0 12%,#1f6b55 30%,#07161a)' }, 'iskre'),
  ak('back', 'mojster', 'Mojstrov pečat', 'Dosežek: premagaj bota Mojster.', E, 0, AK_ACH('mojster'), { icon: '🧙', swatch: 'radial-gradient(circle at 50% 45%,#ffd36b,#5a1030 60%,#1a0612)' }),
  // podlaga za igro (pod mojo polovico mize)
  ak('mat', 'gozd', 'Gozdna jasa', 'Zelena podlaga z mahom.', C, 120, null, { icon: '🌲', swatch: 'radial-gradient(ellipse,#3d7a3a,#12261a)' }),
  ak('mat', 'zvezde', 'Zvezdna noč', 'Temna podlaga, na kateri mežikajo zvezde.', E, 700, null, { icon: '🌌', swatch: 'radial-gradient(circle,#fff 0 8%,transparent 10%) 0 0/16px 16px,linear-gradient(160deg,#0a1038,#2b1458)' }),
  ak('mat', 'slivnica', 'Vrh Slivnice', 'Vijolična megla in zeleni sij kotla. Samo za iskre ✦.', E, 1200, null, { icon: '🧹', swatch: 'linear-gradient(180deg,#3a1a5e,#160a26 60%,#1f7a4a)' }, 'iskre'),
  ak('mat', 'dezela', 'Dežela arkan', 'Dosežek: premagaj vse nasprotnike prvih petih pokrajin.', E, 0, AK_ACH('finale'), { icon: '👑', swatch: 'conic-gradient(#c8452a,#d8a53a,#3d8a4a,#2f7fb0,#6a4ab0,#c8452a)' }),
  // ovitek (rob okrog mojih kart)
  ak('sleeve', 'modri', 'Modri ovitek', 'Karte v preprostem modrem ovitku.', C, 80, null, { icon: '🟦', swatch: 'linear-gradient(135deg,#4d9bff,#1b3f8a)' }),
  ak('sleeve', 'zlati', 'Zlati ovitek', 'Zlat rob okrog vsake karte.', R, 320, null, { icon: '🟨', swatch: 'linear-gradient(135deg,#fff1b0,#d4a017 50%,#8a6010)' }),
  ak('sleeve', 'mavrica', 'Mavrični ovitek', 'Rob se počasi preliva v vseh barvah. Samo za iskre ✦.', R, 700, null, { icon: '🌈', swatch: 'conic-gradient(#ff6a6a,#ffd36b,#7dff9a,#6ad8ff,#b38aff,#ff6a6a)' }, 'iskre'),
  ak('sleeve', 'ekipa', 'Ovitek zaveznikov', 'Dosežek: zmaga v ekipnem dvoboju 2 proti 2.', R, 0, AK_ACH('ekipa'), { icon: '🤝', swatch: 'linear-gradient(135deg,#4ad295 0 50%,#ff8ad0 50%)' }),
  // Optikova hiša: držalo stekel (samo videz)
  oh('medenina', 'Medeninasto držalo', 'Tako, kot ga je pustil Vid.', C, 0, { free: true }, '🔎', '#c79a45', '#f3d58c', '#6e4f1c'),
  oh('oreh', 'Orehovo držalo', 'Temen les, zglajen od let uporabe.', C, 100, null, '🌰', '#8a5634', '#c98f5e', '#40230f'),
  oh('nikelj', 'Nikljano držalo', 'Hladen sijaj stare ordinacije.', C, 180, null, '🥄', '#9aa7ad', '#eef4f6', '#4b565c'),
  oh('baker', 'Bakreno držalo', 'Topel baker z zeleno patino na robu.', R, 280, null, '🪙', '#c46a3c', '#f2a878', '#2f6f5e'),
  oh('emajl', 'Emajlirano držalo', 'Kobaltno moder emajl z zlatim robom.', E, 600, null, '💙', '#2f55b8', '#e8c869', '#172a66'),
  oh('vajenec', 'Vajenčevo držalo', 'Dosežek: rešenih vseh 12 sob.', E, 0, { achievement: 'optikova-hisa:kampanja' }, '🏅', '#e8dcc0', '#fffaf0', '#c79a45'),
  // Aluminijada — dodatek na čeladi in pokal: { key, icon }, risbe v games/aluminijada/view/oprema.js (samo videz; barva in znak obrata ostaneta)
  al('helmet', 'nausniki', 'Naušniki', 'V hali je glasno. Tudi brez raket.', C, 60, null, '🎧'),
  al('helmet', 'svetilka', 'Naglavna svetilka', 'Za nočno izmeno in temne rove.', C, 80, null, '🔦'),
  al('helmet', 'svincnik', 'Svinčnik za ušesom', 'Mojster brez svinčnika ni mojster.', C, 100, null, '✏️'),
  al('helmet', 'ocala', 'Zaščitna očala', 'Na čeladi, kjer najbolj pomagajo.', C, 120, null, '🥽'),
  al('helmet', 'maska', 'Varilska maska', 'Dvignjena, da vidiš, kam meriš.', R, 250, null, '👨‍🏭'),
  al('helmet', 'zimska', 'Zimska kapa', 'Pletena, s cofom, čez čelado.', R, 280, null, '🧶'),
  al('helmet', 'propeler', 'Propeler', 'Vrti se. Letiš zaradi njega ne.', R, 320, null, '🚁', true),
  al('helmet', 'kuharska', 'Kuharska kapa', 'Danes se kuha talina.', E, 700, null, '👨‍🍳'),
  al('helmet', 'trnek', 'Trnek z malico', 'Dosežek: končaj 1. poglavje kampanje. Sendvič, ki ga nikoli ne ujameš.', C, 0, AL_ACH('prvi-siht'), '🎣'),
  al('helmet', 'talina', 'Lonček taline', 'Dosežek: končaj 2. poglavje kampanje. Previdno, vroče.', R, 0, AL_ACH('ogenj-v-peci'), '🫕'),
  al('helmet', 'antena', 'Antena', 'Dosežek: končaj 4. poglavje kampanje. Signal je odličen.', R, 0, AL_ACH('sistem-spet-dela'), '📡'),
  al('helmet', 'venec', 'Lovorov venec', 'Dosežek: končaj celo kampanjo.', E, 0, AL_ACH('velika-rja'), '🌿'),
  al('trophy', 'skodelica', 'Kositrna skodelica', 'Za drugo mesto in za prvo kavo.', C, 60, null, '☕'),
  al('trophy', 'matica', 'Zlata matica', 'Drži skupaj cel obrat.', C, 120, null, '🔩'),
  al('trophy', 'ingot', 'Kristalni ingot', 'Najčistejša šarža leta.', R, 280, null, '🧊'),
  al('trophy', 'kovicnik', 'Zlati kovičnik', 'Ne strelja več, samo še sveti.', R, 320, null, '🏅'),
  al('trophy', 'lonec', 'Zlati livarski lonec', 'Poln do roba in še topel.', E, 700, null, '⚱️'),
  al('trophy', 'rondela', 'Vrteča se rondela', 'Odbija poglede, ne raket.', E, 900, null, '💿', true),
  al('trophy', 'vabilo', 'Vabilo Mojstra Oksida', 'Dosežek: končaj celo kampanjo. Zapečateno z rjo.', R, 0, AL_ACH('velika-rja'), '💌'),
  al('trophy', 'zvezdni', 'Zvezdni pokal', 'Dosežek: osvoji vse zvezdice v kampanji.', L, 0, AL_ACH('devetdeset-zvezdic'), '🌟'),
  al('trophy', 'puscice', 'Pet puščic', 'Dosežek: v dnevnem izzivu podri vseh pet tarč.', R, 0, AL_ACH('pet-od-petih'), '🎯'),
  // Lane wars — prapor na bazi in učinek nove dobe: { key, icon }, risbe v games/lane-wars/oprema.js (samo videz; barva strani, znak razreda in ljudstva ostanejo)
  lw('prapor', 'zastavica', 'Preprosta zastavica', 'Kos blaga na palici. Vsaka vojska začne tako.', C, 0, { free: true }, '🚩', true),
  lw('prapor', 'lastovka', 'Lastovičji rep', 'Dolg prapor z razcepljenim koncem in svetlo črto.', C, 60, null, '🎏', true),
  lw('prapor', 'rese', 'Prapor z resami', 'Visi s prečke, rob krasijo zlate rese.', C, 120, null, '📜', true),
  lw('prapor', 'zmaj', 'Zmajev rep', 'Platnen zmaj, ki se zvija v vetru.', R, 280, null, '🐉', true),
  lw('prapor', 'plamen', 'Goreči prapor', 'Gori in nikoli ne zgori.', E, 650, null, '🔥', true),
  lw('prapor', 'okla', 'Okla belega mamuta', 'Dosežek: dokončaj prvo poglavje kampanje.', R, 0, { achievement: 'lane-wars:poglavje-1' }, '🦣', true),
  lw('doba', 'steber', 'Steber svetlobe', 'Novo dobo naznani svetloba nad bazo.', C, 0, { free: true }, '✨', true),
  lw('doba', 'konfeti', 'Konfeti', 'Napredek je treba proslaviti.', R, 250, null, '🎊', true),
  lw('doba', 'ognjemet', 'Ognjemet', 'Pet raket nad bazo, tudi v kameni dobi.', E, 600, null, '🎆', true),
  lw('doba', 'ura', 'Ura vseh dob', 'Dosežek: zmagaj vseh 25 bitk kampanje. Kazalca preletita stoletja.', E, 0, { achievement: 'lane-wars:kampanja' }, '🕰️', true),
  // Alu obramba — videz hale: risbe v games/alu-obramba/oprema.js (samo videz; barve viličarjev so druge kot v skladišču igre)
  ao('vilicar', 'turkizen', 'Turkizni viličar', 'Barva, ki je ostala od kopalnice.', C, 60, null, '🚜', { color: '#1fb5b0' }),
  ao('vilicar', 'roza', 'Rožnati viličar', 'V vrsti ga ne spregleda nihče.', C, 80, null, '🌸', { color: '#f07ab8' }),
  ao('vilicar', 'grafit', 'Grafitni viličar', 'Mat siv, za resne izmene.', C, 100, null, '🖤', { color: '#6b7482' }),
  ao('vilicar', 'limeta', 'Viličar limeta', 'Kislo zelen, da rjavcem vzame tek.', R, 250, null, '🍋', { color: '#a9d62b' }),
  ao('vilicar', 'staro', 'Predelani kolos', 'Dosežek: premagaj Rjastega kolosa. Skovan iz njegovega oklepa.', R, 0, AO_ACH('kolos'), '🤖', { color: '#b06a3a' }),
  ao('stroji', 'zelena', 'Stara tovarna', 'Zelena, kot so bili vsi stroji nekoč.', C, 150, null, '🟢', { tint: '#4f8f6a', a: 0.8 }),
  ao('stroji', 'modro', 'Modro eloksirano', 'Hladen moder sijaj čez vse stroje.', R, 250, null, '🔵', { tint: '#2f7fe0', a: 0.75 }),
  ao('stroji', 'crno', 'Črno eloksirano', 'Temni stroji za svetle zmage.', R, 320, null, '⚫', { tint: '#6a7180', a: 0.85, op: 'multiply' }),
  ao('stroji', 'zlato', 'Eloksirano zlato', 'Ne sveti se vse, kar je zlato. Tole se.', E, 700, null, '🟡', { tint: '#eaa51a', a: 0.9, lift: '#ffc94a' }),
  ao('stroji', 'vijola', 'Šarža ljubljencev', 'Dosežek: tvoj nivo zbere 10 všečkov.', R, 0, AO_ACH('priljubljen'), '💜', { tint: '#a35fe0', a: 0.75 }),
  ao('izstrelki', 'blescica', 'Bleščica', 'Aluminijasti opilki se lepo svetijo.', C, 120, null, '✨', { trail: 'blescica', colors: ['#ffffff', '#ffe9a8', '#bfe9ff'] }, true),
  ao('izstrelki', 'zvezdice', 'Zvezdice', 'Vsak strel pusti rep iz zvezdic.', R, 250, null, '⭐', { trail: 'zvezdice', colors: ['#ffd23f', '#ff8ad0', '#7fd6ff'] }, true),
  ao('izstrelki', 'iskre', 'Varilne iskre', 'Leti in brizga, kot da nekdo vari.', E, 600, null, '🎇', { trail: 'iskre', colors: ['#ff9d2e', '#fff3b0', '#ff5a2e'] }, true),
  ao('izstrelki', 'krone', 'Kronice', 'Dosežek: bodi prvi na lestvici tedenske izmene.', E, 0, AO_ACH('tedenski-vrh'), '👑', { trail: 'krone', colors: ['#ffd23f', '#ffb02e'] }, true),
  ao('tla', 'sah', 'Šahovnica', 'Svetle in temne plošče, menjalnica za kralje.', C, 100, null, '♟️', { plates: ['#dfe6ee', '#7f90a6'] }),
  ao('tla', 'les', 'Lesen pod', 'Smrekove deske, ki pod viličarjem malo zaškripajo.', C, 120, null, '🪵', { plates: ['#d2a878', '#bf9262'] }),
  ao('tla', 'smaragd', 'Epoksi', 'Zeleno premazan pod, čist kot v laboratoriju.', R, 260, null, '🧪', { plates: ['#8fcbb0', '#7ab99d'] }),
  ao('tla', 'zlate', 'Zlate plošče', 'Dosežek: končaj vseh 10 nivojev Strehe hale.', E, 0, AO_ACH('streha'), '🥇', { plates: ['#ecd28a', '#d9b862'] }),
  ao('zastava', 'delovna', 'Delovna zastava', 'Kos blaga, ki ga je mojster našel v omari.', C, 0, { free: true }, '🏳️', { colors: ['#f4f6fb', '#9fb4c7'] }, true),
  ao('zastava', 'opozorilna', 'Pozor, delo', 'Rumeno-črna. Rjavci je sicer ne znajo prebrati.', C, 80, null, '🚧', { colors: ['#f2b632', '#1b2433', '#f2b632', '#1b2433'] }, true),
  ao('zastava', 'malica', 'Malica', 'Ko visi, se ne dela. Zato visi redko.', R, 220, null, '🥪', { colors: ['#e0503f', '#ffffff', '#e0503f'], sign: '🥪' }, true),
  ao('zastava', 'nacrt', 'Risarjeva zastava', 'Dosežek: objavi svoj nivo.', C, 0, AO_ACH('urednik'), '📐', { colors: ['#4d8fd6'], sign: '📐' }, true),
  ao('zastava', 'mavrica', 'Zastava skupnosti', 'Dosežek: ubrani 10 nivojev drugih igralcev.', R, 0, AO_ACH('skupnost-10'), '🌈', { colors: ['#e0503f', '#f28f32', '#f2d432', '#3fae6a', '#3f8fe0', '#9566d6'] }, true),
  // Gneča — top in kostum tekačev: { key, icon }, barve in risbe v games/gneca/oprema.js, 3D v render/skins.js (samo videz; tekači ostanejo modri)
  gn('cannon', 'sliva', 'Slivov top', 'Vijoličen in zrel za strel.', C, 60, null, '🟣'),
  gn('cannon', 'limeta', 'Top limeta', 'Kislo zelen. Sovražniki se namrdnejo.', C, 80, null, '🟢'),
  gn('cannon', 'sod', 'Sodarski top', 'Hrastove doge, železni obroči, nič puščanja.', C, 120, null, '🛢️'),
  gn('cannon', 'kornet', 'Kornet', 'Jagodna kepica na vrhu. Tekači pridejo ven malo lepljivi.', R, 260, null, '🍦'),
  gn('cannon', 'raketa', 'Raketni top', 'S krilci in oknom. Leti ne, pokaže pa se.', R, 320, null, '🚀'),
  gn('cannon', 'zlat', 'Zlati top', 'Strelja enako. Sveti se pa bolj.', E, 750, null, '🏆'),
  gn('cannon', 'parni', 'Parni top', 'Dosežek: premagaj šefa Tovarne. Sestavljen iz njegovih kotlov.', R, 0, GN_ACH('tovarna'), '🏭'),
  gn('cannon', 'ledeni', 'Ledeni top', 'Dosežek: premagaj šefa Zime. Ne taja se niti v puščavi.', E, 0, GN_ACH('zima'), '🧊'),
  gn('runner', 'slamnik', 'Slamniki', 'Za tek po puščavi ob poldnevu.', C, 80, null, '👒'),
  gn('runner', 'cof', 'Kape s cofom', 'Vsak cof poskakuje po svoje.', C, 100, null, '🧶'),
  gn('runner', 'ocala', 'Sončna očala', 'Šeststo tekačev, vsi preveč kul.', C, 130, null, '😎'),
  gn('runner', 'celada', 'Gradbene čelade', 'Na gradbišču velja red, na stezi pa čelada.', R, 240, null, '👷'),
  gn('runner', 'kiklop', 'Kiklopi', 'Eno oko, en cilj: stolp.', R, 280, null, '👁️'),
  gn('runner', 'cilinder', 'Cilindri', 'Gospodje gredo na stolp.', R, 320, null, '🎩'),
  gn('runner', 'gusar', 'Gusarji', 'Klobuk, preveza in nič spoštovanja do vrat.', E, 600, null, '🏴‍☠️'),
  gn('runner', 'krona', 'Kronana gneča', 'Kjer so vsi kralji, ni nihče na čelu.', E, 800, null, '👑'),
  gn('runner', 'kavboj', 'Kavboji', 'Dosežek: vse zvezdice v sklopu Puščava.', R, 0, GN_ACH('puscava'), '🤠'),
  gn('runner', 'mojster', 'Mojstri izmene', 'Dosežek: zmagaj nivo brez izgub v − in ÷. Bela čelada, temna očala.', R, 0, GN_ACH('brez-izgub'), '🦺'),
  gn('runner', 'snezak', 'Smučarji', 'Dosežek: premagaj šefa Zime. Naušniki in smučarska očala.', E, 0, GN_ACH('zima'), '🎿'),
  // Pot v svetišče — { key, icon }, risbe v games/svetisce/oprema.js (samo videz; hitbox in hitrost enaka)
  sv('oblacilo', 'puscava', 'Peščeno oblačilo', 'Barva poti, po kateri še ni hodil nihče suh.', C, 80, null, '🏜️'),
  sv('oblacilo', 'mocvirje', 'Močvirsko oblačilo', 'Zeleno od glave do pete. Kopja te vseeno najdejo.', C, 100, null, '🌿'),
  sv('oblacilo', 'opeka', 'Opečnato oblačilo', 'Rdeče kot tempeljski zid ob sončnem zahodu.', C, 120, null, '🧱'),
  sv('oblacilo', 'polnoc', 'Polnočno oblačilo', 'Vijolična, modra in nič sence na vesti.', R, 240, null, '🌌'),
  sv('oblacilo', 'megla', 'Meglena halja', 'Bela kot jutro nad otokom.', R, 280, null, '🌫️'),
  sv('oblacilo', 'zlato', 'Zlata oprava', 'Maske te vidijo že od daleč.', E, 650, null, '✨'),
  sv('pokrivalo', 'slamnik', 'Slamnik', 'Pomaga proti soncu, proti kamnom pa ne.', C, 80, null, '👒'),
  sv('pokrivalo', 'celada', 'Raziskovalna čelada', 'Klasika vsake odprave.', C, 130, null, '🪖'),
  sv('pokrivalo', 'lonec', 'Lonec', 'Kosilo je bilo že včeraj.', R, 220, null, '🍲'),
  sv('pokrivalo', 'svetilka', 'Kapa s svetilko', 'V rovu sveti točno toliko kot bakla. Torej nič več.', R, 260, null, '🔦'),
  sv('pokrivalo', 'listje', 'Venec iz listja', 'Nabran med drugo in tretjo preizkušnjo.', R, 300, null, '🍃'),
  sv('pokrivalo', 'lesena', 'Lesena maska', 'Kipi mislijo, da si eden izmed njih. Skoraj.', E, 600, null, '👺'),
  sv('pokrivalo', 'zlata', 'Zlata maska', 'Dosežek: končaj 3. ali višji krog brez izgubljenega življenja.', E, 0, SV_ACH('tretji-cist'), '👑'),
  sv('pokrivalo', 'kamnita', 'Kamnita maska', 'Dosežek: opravi vseh 11 preizkušenj.', R, 0, SV_ACH('vse-11'), '🗿'),
  sv('zaslon', 'sivi', 'Sivinski zaslon', 'Kot na stari televiziji v kuhinji.', C, 120, null, '📺'),
  sv('zaslon', 'zeleni', 'Zeleni monitor', 'Fosfor, ki pomni.', R, 220, null, '🟢'),
  sv('zaslon', 'jantar', 'Jantarni monitor', 'Topla svetloba za dolge večere.', R, 220, null, '🟠'),
  sv('zaslon', 'led', 'Ledeni monitor', 'Modrikast in čisto hladen.', R, 260, null, '🔵'),
  sv('zaslon', 'skrlat', 'Škrlatni monitor', 'Vse je videti nevarneje.', E, 550, null, '🔴'),
  sv('sled', 'prah', 'Prah', 'Oblaček za vsakim skokom.', C, 80, null, '💨'),
  sv('sled', 'listje', 'Padajoče listje', 'Džungla skače s tabo.', C, 120, null, '🍂'),
  sv('sled', 'iskre', 'Iskre', 'Kot bi kresal kamen ob kamen.', R, 260, null, '🎇'),
  sv('sled', 'duh', 'Duhovi skoka', 'Pretekli ti malo zaostajajo.', E, 600, null, '👻'),
  sv('sled', 'mavrica', 'Mavrica', 'Šest barv, ena parabola.', E, 700, null, '🌈'),
];
/* eslint-enable max-len */

const BY_ID = new Map([...CATALOG, ...GAME_ITEMS].map(i => [i.id, i]));

/** Predmet po id-ju (ali undefined) — kozmetika profila ali predmet za igro. */
export function item(id) { return id ? BY_ID.get(id) : undefined; }

/** Slot za igro v obliki '<igra>.<slot>' → { game, slot } ali null. */
export function parseGameSlot(s) {
  const m = /^([a-z0-9-]{1,32})\.([a-z]{1,16})$/.exec(String(s || ''));
  return m && GAME_SLOTS[m[1]]?.includes(m[2]) ? { game: m[1], slot: m[2] } : null;
}

/** Opremljen predmet za igro iz equipped (drug igralec: room.players[i].equipped, vrstica lestvice …) ali null. */
export function gameItemOf(equipped, game, slot) {
  const it = item(equipped?.games?.[game]?.[slot]);
  return it && it.kind === 'game' && it.game === game && it.slot === slot ? it : null;
}

/** Ali je predmet opremljen v equipped (profil ali igra)? */
export function isEquipped(equipped, it) {
  if (!it) return false;
  return it.kind === 'game' ? equipped?.games?.[it.game]?.[it.slot] === it.id : equipped?.[it.kind] === it.id;
}

/** Prazna oprema. */
export function emptyEquipped() {
  return Object.fromEntries(SLOTS.map(s => [s, null]));
}

/** Valuta predmeta: 'coins', 'chips' (žetoni kazina) ali 'iskre' (Arkana). */
export function currencyOf(it) { return it?.currency === 'chips' || it?.currency === 'iskre' ? it.currency : 'coins'; }

/** Ali je predmet brezplačen brez pogoja (lahko ga opremi vsak, tudi brez inventarja)? */
export function isFree(it) { return !!it && it.price === 0 && (!it.unlock || it.unlock.free); }

/**
 * Ali igralec izpolnjuje pogoj predmeta?
 * @param {Object|null} unlock
 * @param {{level:number, achievements:Set<string>|string[], streak:number}} st achievements: 'igra:ključ'
 * @returns {{ok:boolean, reason:string|null}} reason: »Odkleni na nivoju 10« ipd.
 */
export function checkUnlock(unlock, { level = 1, achievements = [], streak = 0, advent = null } = {}) {
  if (!unlock || unlock.free) return { ok: true, reason: null };
  if (unlock.advent != null) {
    // advent: { [leto]: število prevzetih okenc }; brez podatka (npr. prikaz pogoja) → brez napredka v besedilu
    const n = advent ? Math.max(0, advent[unlock.year] | 0) : null;
    if (n != null && n >= unlock.advent) return { ok: true, reason: null };
    return { ok: false, reason: `Odpri ${unlock.advent} okenc adventnega koledarja${n != null ? ` (${Math.min(n, unlock.advent)}/${unlock.advent})` : ''}` };
  }
  if (unlock.level != null) return level >= unlock.level ? { ok: true, reason: null } : { ok: false, reason: `Odkleni na nivoju ${unlock.level}` };
  if (unlock.streak != null) return streak >= unlock.streak ? { ok: true, reason: null } : { ok: false, reason: `Odkleni z nizom ${unlock.streak} dni` };
  if (unlock.achievement) {
    const has = (achievements instanceof Set ? achievements : new Set(achievements)).has(unlock.achievement);
    return has ? { ok: true, reason: null } : { ok: false, reason: 'Odkleni z dosežkom' };
  }
  return { ok: false, reason: 'Zaklenjeno' };
}

/** Predmeti, ki lahko pridejo v dnevno ponudbo (plačljivi s kovanci, aktivni), urejeni po id-ju (kot v SQL: collate "C"). */
export function offerPool(catalog = CATALOG) {
  return catalog.filter(i => i.price > 0 && currencyOf(i) === 'coins' && i.active !== false).map(i => i.id)
    .sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
}

/**
 * Dnevna ponudba: 4 predmeti s 25 % popustom, isti za vse (rng(dan + ':shop')).
 * Enak algoritem je v SQL (private.mg_daily_offer).
 * @param {string} day 'YYYY-MM-DD' (hub.dailySeed())
 * @returns {string[]} id-ji
 */
export function dailyOffer(day, catalog = CATALOG) {
  return rng(day + ':shop').shuffle(offerPool(catalog)).slice(0, COINS.OFFER_SIZE);
}

/** Cena predmeta danes (upošteva dnevno ponudbo). */
export function priceToday(it, offerIds) {
  return offerIds.includes(it.id) ? offerPrice(it.price) : it.price;
}
