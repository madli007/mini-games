/* =====================================================================
   HERODLE — ročne kategorije za način Skupine 👥 (prompt 43).

   Vsaka kategorija: { id, label, d, ids, unsure }
     label   ime skupine (pokaže se šele, ko je skupina najdena ali razkrita)
     d       težavnost kategorije 1 (ime ali videz) … 5 (poznavalsko)
     ids     liki, ki ZANESLJIVO ustrezajo
     unsure  dvomljivi (morda ustrezajo): generator jih ne uporabi kot člane IN jih ne postavi na
             mrežo v drugo skupino, kadar je ta kategorija izbrana (rešitev ostane enolična)
     phrase  povedek za razlago po koncu (PHRASE spodaj; nova kategorija ga mora imeti)
   Test (tests/herodle5.js): samo obstoječi id-ji, vsaj 4 v ids, ids ∩ unsure = ∅, ≥ 40 kategorij.
   Preverjeno z WebSearch, kjer ni bilo očitno (Ronanovo »Universal Weapon« je kladivo, bionska roka
   Misty Knight v Luke Cage 2, Wiccanov dvojček Speed, Ben Grimm kot pilot rakete). Kar ni zanesljivo,
   je v unsure. Kategorije so naše; nič ni prepisano iz drugih iger.
   ===================================================================== */

/** Povedek za razlago po koncu (»Batman nosi plašč kot ta četverica, a spada v …«): tretja oseba, sedanjik, brez spola. */
const PHRASE = {
  sciti: 'nosi ščit', kladivo: 'ima kladivo ali sekiro', mec: 'se bori z mečem', puscice: 'uporablja puščice', kremplji: 'ima kremplje',
  'kovinsko-telo': 'ima kovinske ali robotske dele telesa', plasc: 'nosi plašč', letijo: 'leti brez tehnologije', telepati: 'bere misli',
  teleport: 'odpira portale ali se teleportira', oblika: 'spreminja obliko ali se raztegne', ogenj: 'se igra z ognjem', strele: 'udarja s strelo',
  velikost: 'spremeni velikost', kamni: 'je v MCU med tistimi, ki so držali kamen neskončnosti,', rep: 'ima rep', zivali: 'je žival (ali skoraj)',
  rastline: 'je rastlinski lik', 'zelena-koza': 'ima zeleno kožo', 'modra-koza': 'ima modro kožo ali dlako', rogovi: 'nosi rogove', plesasti: 'nima las',
  'ime-ptic': 'ima v imenu ptico', 'ime-zuzelk': 'ima v imenu žuželko ali pajka', 'ime-mack': 'ima v imenu mačko', 'ime-crna': 'ima v imenu »Black«',
  'ime-rdeca': 'ima v imenu »Red«', 'ime-kovina': 'ima v imenu kovino', 'ime-captain': 'ima v imenu »Captain«', 'ime-doktor': 'ima v imenu »Doctor«',
  'ime-mister': 'ima v imenu »Mister«, »Mr.« ali »Ms.«', 'ime-man': 'ima v imenu »-man« ali »-woman«', vladarji: 'vlada svojemu kraljestvu',
  znanstveniki: 'sodi med znanstvenike in izumitelje', milijarderji: 'sodi med milijarderje', piloti: 'sodi med pilote',
  sorojenci: 'ima v igri brata ali sestro', starsi: 'ima v igri starša ali otroka', posasti: 'lovi pošasti', placanci: 'sodi med plačance in lovce na glave',
  morje: 'živi v morju', dvojcki: 'ima dvojčka',
};
const C = (id, label, d, ids, unsure = []) => ({ id: 'r:' + id, label, d, ids, unsure, phrase: PHRASE[id] });

export const CURATED = [
  // --- orožje in oprema
  C('sciti', 'Nosijo ščit', 2, ['captain-america', 'captain-carter', 'us-agent', 'isaiah-bradley'],
    ['falcon', 'winter-soldier', 'wonder-woman', 'red-guardian', 'black-knight']),
  C('kladivo', 'Imajo kladivo ali sekiro', 3, ['thor', 'ronan', 'steppenwolf', 'harley-quinn'],
    ['captain-america', 'vision', 'hercules', 'odin', 'nebula', 'valkyrie']),
  C('mec', 'Borijo se z mečem', 3, ['valkyrie', 'sif', 'black-knight', 'deadpool', 'deathstroke', 'blade', 'heimdall', 'colleen-wing', 'gamora', 'wonder-woman', 'ras-al-ghul'],
    ['hela', 'gorr', 'corvus-glaive', 'elektra', 'thena', 'talia-al-ghul', 'kaecilius', 'okoye', 'proxima-midnight', 'iron-fist', 'shang-chi', 'x-23', 'sylvie', 'nebula', 'malekith', 'yon-rogg', 'killmonger']),
  C('puscice', 'Orožje: puščice', 2, ['hawkeye', 'kate-bishop', 'green-arrow', 'yondu'], ['black-canary', 'echo']),
  C('kremplji', 'Imajo kremplje', 2, ['wolverine', 'x-23', 'sabretooth', 'black-panther', 'catwoman', 'cheetah'],
    ['killmonger', 'white-tiger', 'lizard', 'killer-croc', 'hellcat', 'kraven', 'beast', 'shuri']),
  C('kovinsko-telo', 'Imajo kovinske ali robotske dele telesa', 3, ['winter-soldier', 'cyborg', 'cable', 'nebula', 'misty-knight', 'ultron'],
    ['vision', 'wolverine', 'x-23', 'brainiac', 'adam-warlock', 'doctor-octopus', 'rocket', 'red-guardian', 'metamorpho', 'deathstroke']),
  C('plasc', 'Nosijo plašč', 2, ['superman', 'supergirl', 'doctor-strange', 'thor', 'vision', 'shazam', 'batman', 'doctor-fate', 'black-adam', 'magneto', 'doctor-doom', 'moon-knight', 'mysterio'],
    ['loki', 'odin', 'kang', 'sylvie', 'black-knight', 'mephisto', 'sentry', 'black-bolt', 'darkseid', 'mxyzptlk', 'hela', 'agatha-harkness', 'ronan', 'zatanna', 'raven', 'constantine', 'batgirl', 'nightwing', 'kaecilius', 'baron-mordo', 'wong', 'clea', 'death', 'the-hood', 'krypto', 'khonshu', 'arthur-harrow', 'apocalypse', 'cassandra-nova', 'namor', 'trigon', 'galactus', 'heimdall', 'grandmaster', 'collector', 'elsa-bloodstone', 'werewolf-by-night', 'wiccan', 'professor-x', 'dormammu']),
  // --- moči in sposobnosti
  C('letijo', 'Letijo brez tehnologije', 2, ['superman', 'supergirl', 'captain-marvel', 'vision', 'martian-manhunter', 'starfire', 'human-torch', 'storm', 'sentry', 'ikaris', 'shazam', 'black-adam', 'jean-grey', 'magneto', 'monica-rambeau', 'krypto'],
    ['wonder-woman', 'thor', 'silver-surfer', 'hawkgirl', 'hawkman', 'doctor-strange', 'scarlet-witch', 'wiccan', 'wonder-man', 'galactus', 'ego', 'odin', 'hela', 'loki', 'raven', 'doomsday', 'general-zod', 'darkseid', 'mxyzptlk', 'adam-warlock', 'dormammu', 'mephisto', 'trigon', 'clea', 'death', 'zatanna', 'doctor-fate', 'mantis', 'titania', 'sersi', 'thena', 'kingo', 'druig', 'phastos', 'starfox', 'agatha-harkness', 'apocalypse', 'ghost', 'ultron', 'brainiac', 'namor', 'sylvie', 'khonshu', 'gorr', 'ayesha', 'lobo', 'steppenwolf', 'ares', 'sinestro', 'proxima-midnight', 'ebony-maw', 'thanos', 'cassandra-nova', 'professor-x', 'emma-frost', 'psylocke', 'etrigan', 'the-hood', 'ms-marvel', 'america-chavez']),
  C('telepati', 'Telepati', 3, ['professor-x', 'jean-grey', 'emma-frost', 'psylocke', 'martian-manhunter', 'cassandra-nova'],
    ['mantis', 'raven', 'kilgrave', 'mxyzptlk', 'gorilla-grodd', 'ebony-maw', 'apocalypse', 'scarlet-witch', 'wiccan', 'druig', 'mephisto', 'dormammu', 'ego', 'brainiac', 'leader', 'starfox', 'muse', 'cable', 'agatha-harkness']),
  C('teleport', 'Odpirajo portale ali se teleportirajo', 3, ['nightcrawler', 'america-chavez', 'doctor-strange', 'wong'],
    ['kaecilius', 'baron-mordo', 'loki', 'sylvie', 'raven', 'mxyzptlk', 'black-bolt', 'death', 'clea', 'dormammu', 'agatha-harkness', 'scarlet-witch', 'wiccan', 'zatanna', 'doctor-fate', 'constantine', 'kang', 'darkseid', 'steppenwolf', 'trigon', 'mephisto', 'heimdall', 'ronan', 'cable', 'the-hood', 'khonshu', 'magneto', 'cassandra-nova', 'kingo', 'starfox', 'thor', 'odin', 'thanos', 'ebony-maw', 'proxima-midnight', 'etrigan', 'malekith', 'gorr']),
  C('oblika', 'Spreminjajo obliko ali se raztegnejo', 3, ['mister-fantastic', 'plastic-man', 'mystique', 'martian-manhunter', 'clayface', 'talos', 'metamorpho', 'beast-boy'],
    ['mxyzptlk', 'loki', 'sylvie', 'ms-marvel', 'venom', 'carnage', 'raven', 'ego', 'sandman', 'man-thing', 'werewolf-by-night', 'etrigan', 'mephisto', 'trigon', 'dormammu', 'death', 'sersi', 'yon-rogg', 'agatha-harkness', 'black-adam', 'shazam', 'hulk', 'she-hulk', 'red-hulk', 'king-shark']),
  C('ogenj', 'Igrajo se z ognjem', 2, ['human-torch', 'ghost-rider', 'pyro', 'dormammu', 'etrigan'],
    ['jean-grey', 'starfire', 'mephisto', 'trigon', 'hela', 'the-hood', 'phastos', 'ikaris', 'superman', 'supergirl', 'general-zod', 'krypto', 'magneto', 'doctor-strange', 'scarlet-witch', 'kaecilius', 'black-adam', 'mandarin', 'captain-marvel', 'monica-rambeau', 'apocalypse', 'raven', 'zatanna', 'doctor-fate', 'sinestro', 'darkseid', 'loki', 'agatha-harkness']),
  C('strele', 'Udarjajo s strelo', 2, ['electro', 'black-adam', 'shazam', 'thor', 'storm'],
    ['flash', 'reverse-flash', 'odin', 'black-bolt', 'captain-marvel', 'monica-rambeau', 'scarlet-witch', 'loki', 'whiplash', 'darkseid', 'mxyzptlk', 'raven', 'cyborg', 'zatanna', 'doctor-fate', 'sentry', 'starfire', 'ghost-rider', 'mysterio', 'magneto', 'ironheart', 'iron-man', 'war-machine', 'mephisto', 'trigon', 'hela', 'sylvie', 'kang']),
  C('velikost', 'Spremenijo velikost', 2, ['ant-man', 'wasp', 'hank-pym', 'cassie-lang', 'yellowjacket', 'atom'],
    ['ms-marvel', 'hulk', 'she-hulk', 'red-hulk', 'galactus', 'metamorpho', 'plastic-man', 'mister-fantastic', 'martian-manhunter', 'beast-boy', 'mystique', 'loki', 'mxyzptlk', 'clayface', 'sandman', 'ego', 'groot', 'titania', 'abomination', 'ghost']),
  C('kamni', 'Držali so kamen neskončnosti (MCU)', 4, ['thanos', 'iron-man', 'hulk', 'vision', 'doctor-strange', 'red-skull', 'ronan', 'malekith'],
    ['loki', 'star-lord', 'gamora', 'drax', 'rocket', 'groot', 'mantis', 'nebula', 'captain-marvel', 'scarlet-witch', 'collector', 'black-widow', 'hawkeye', 'war-machine', 'captain-america', 'spider-man', 'thor', 'ant-man', 'black-panther', 'wong', 'nick-fury', 'arnim-zola', 'ebony-maw', 'proxima-midnight', 'corvus-glaive', 'sylvie', 'kang', 'yondu', 'captain-carter', 'agatha-harkness', 'odin', 'kaecilius', 'dormammu', 'winter-soldier', 'falcon', 'okoye', 'shuri']),
  // --- telo in videz
  C('rep', 'Imajo rep', 3, ['nightcrawler', 'lizard', 'rocket', 'krypto', 'cosmo', 'king-shark'],
    ['killer-croc', 'beast', 'beast-boy', 'mystique', 'howard-the-duck', 'gorilla-grodd', 'cheetah', 'catwoman', 'werewolf-by-night', 'man-thing', 'swamp-thing', 'trigon', 'etrigan', 'mephisto', 'doomsday', 'venom', 'carnage', 'scorpion', 'sabretooth', 'hellcat', 'white-tiger', 'talos', 'clayface', 'metamorpho', 'plastic-man', 'martian-manhunter', 'mxyzptlk', 'black-panther', 'dormammu']),
  C('zivali', 'Živali (ali skoraj)', 2, ['rocket', 'cosmo', 'krypto', 'howard-the-duck', 'gorilla-grodd', 'king-shark'],
    ['groot', 'beast', 'beast-boy', 'lizard', 'killer-croc', 'werewolf-by-night', 'man-thing', 'swamp-thing', 'nightcrawler', 'cheetah', 'mantis', 'talos', 'doomsday']),
  C('rastline', 'Rastlinski liki', 3, ['groot', 'swamp-thing', 'man-thing', 'poison-ivy'], ['mantis']),
  C('zelena-koza', 'Imajo zeleno kožo', 2, ['hulk', 'she-hulk', 'gamora', 'martian-manhunter', 'beast-boy', 'abomination', 'leader', 'swamp-thing', 'lizard'],
    ['man-thing', 'killer-croc', 'drax', 'mantis', 'groot', 'gorr', 'loki', 'sylvie', 'talos', 'mxyzptlk', 'doomsday', 'etrigan', 'trigon', 'raven', 'poison-ivy', 'king-shark', 'brainiac', 'green-goblin', 'gorilla-grodd', 'kang', 'yon-rogg']),
  C('modra-koza', 'Imajo modro kožo ali dlako', 2, ['mystique', 'beast', 'nightcrawler', 'nebula', 'yondu', 'ronan'],
    ['kang', 'ebony-maw', 'proxima-midnight', 'corvus-glaive', 'drax', 'mantis', 'brainiac', 'silver-surfer', 'man-thing', 'king-shark', 'martian-manhunter', 'yon-rogg', 'malekith', 'adam-warlock', 'thanos', 'electro', 'mr-freeze', 'captain-cold', 'blue-beetle', 'raven', 'starfire', 'darkseid', 'steppenwolf', 'doomsday', 'metamorpho', 'beast-boy', 'vision', 'ultron', 'loki', 'sylvie', 'dormammu', 'talos', 'ayesha', 'gorr', 'ego', 'grandmaster', 'collector', 'hela', 'mephisto', 'trigon', 'etrigan', 'cosmo', 'rocket', 'groot', 'gamora']),
  C('rogovi', 'Nosijo rogove (na glavi ali čeladi)', 2, ['loki', 'mephisto', 'trigon', 'daredevil', 'sylvie', 'steppenwolf', 'hela'],
    ['etrigan', 'wolverine', 'black-bolt', 'magneto', 'killmonger', 'darkseid', 'thor', 'odin', 'valkyrie', 'dormammu', 'khonshu', 'moon-knight', 'werewolf-by-night', 'rhino', 'doomsday', 'gorr', 'malekith', 'mxyzptlk', 'batman', 'hawkman', 'hawkgirl', 'ares', 'cable', 'x-23', 'sabretooth', 'juggernaut', 'apocalypse', 'scarlet-witch', 'agatha-harkness', 'mysterio', 'vulture', 'scorpion', 'ghost-rider', 'doctor-fate', 'black-adam', 'corvus-glaive', 'proxima-midnight', 'ebony-maw', 'thanos', 'ronan', 'yondu', 'star-lord', 'nightcrawler', 'beast', 'heimdall', 'sif', 'death', 'wiccan', 'catwoman', 'green-goblin', 'kraven', 'red-skull']),
  C('plesasti', 'Plešasti', 3, ['professor-x', 'thanos', 'lex-luthor', 'ebony-maw', 'drax', 'red-skull', 'nebula', 'kingpin', 'cassandra-nova', 'gorr'],
    ['vision', 'darkseid', 'ronan', 'tombstone', 'yondu', 'ultron', 'mandarin', 'kang', 'brainiac', 'doomsday', 'leader', 'juggernaut', 'proxima-midnight', 'corvus-glaive', 'malekith', 'yon-rogg', 'high-evolutionary', 'arnim-zola', 'abomination', 'red-hulk', 'hulk', 'she-hulk', 'thing', 'cyborg', 'martian-manhunter', 'metamorpho', 'man-thing', 'swamp-thing', 'groot', 'killer-croc', 'king-shark', 'lizard', 'apocalypse', 'mystique', 'bane', 'mephisto', 'dormammu', 'etrigan', 'trigon', 'galactus', 'silver-surfer', 'ego', 'mxyzptlk', 'adam-warlock', 'phastos', 'black-bolt', 'sentry', 'moon-knight', 'khonshu', 'ghost-rider', 'nick-fury', 'baron-mordo', 'kaecilius', 'doctor-octopus', 'mysterio', 'rhino', 'steppenwolf', 'sinestro', 'gorilla-grodd', 'electro']),
  // --- ime lika
  C('ime-ptic', 'V imenu je ptica', 1, ['hawkeye', 'falcon', 'vulture', 'penguin', 'black-canary', 'hawkman', 'hawkgirl', 'raven', 'howard-the-duck'],
    ['nightwing', 'red-hood', 'jean-grey']),
  C('ime-zuzelk', 'V imenu je žuželka ali pajek', 1, ['ant-man', 'wasp', 'yellowjacket', 'scorpion', 'blue-beetle', 'mantis', 'spider-man', 'spider-gwen', 'black-widow'],
    ['miles-morales', 'cassie-lang', 'hank-pym']),
  C('ime-mack', 'V imenu je mačka', 1, ['black-panther', 'catwoman', 'cheetah', 'white-tiger', 'hellcat'], ['sabretooth']),
  C('ime-crna', 'V imenu je »Black«', 1, ['black-widow', 'black-panther', 'black-bolt', 'black-canary', 'black-manta', 'black-adam', 'black-knight'], ['ebony-maw', 'darkseid']),
  C('ime-rdeca', 'V imenu je »Red«', 1, ['red-guardian', 'red-skull', 'red-hood', 'red-hulk'], ['scarlet-witch', 'carnage']),
  C('ime-kovina', 'V imenu je kovina', 1, ['iron-man', 'iron-fist', 'ironheart', 'silver-surfer', 'booster-gold', 'quicksilver'], ['war-machine']),
  C('ime-captain', 'V imenu je »Captain«', 1, ['captain-america', 'captain-marvel', 'captain-cold', 'captain-boomerang', 'captain-carter'], ['monica-rambeau']),
  C('ime-doktor', 'V imenu je »Doctor«', 1, ['doctor-strange', 'doctor-doom', 'doctor-octopus', 'doctor-fate'], ['professor-x', 'mister-fantastic']),
  C('ime-mister', 'V imenu je »Mister«, »Mr.« ali »Ms.«', 1, ['mister-fantastic', 'mister-terrific', 'mr-freeze', 'ms-marvel'], ['mxyzptlk', 'invisible-woman', 'professor-x']),
  C('ime-man', 'V imenu je »-man« ali »-woman«', 1, ['iron-man', 'ant-man', 'spider-man', 'wonder-woman', 'invisible-woman', 'batman', 'superman', 'aquaman', 'hawkman', 'plastic-man', 'wonder-man', 'man-thing', 'catwoman', 'sandman'],
    ['martian-manhunter', 'she-hulk', 'miles-morales', 'spider-gwen', 'war-machine', 'mister-fantastic', 'swamp-thing', 'beast-boy']),
  // --- življenje in družina
  C('vladarji', 'Vladarji svojega kraljestva', 3, ['black-panther', 'namor', 'aquaman', 'black-bolt', 'odin', 'mera', 'doctor-doom', 'darkseid'],
    ['thor', 'hela', 'loki', 'mbaku', 'ocean-master', 'black-adam', 'king-shark', 'kingpin', 'talos', 'ayesha', 'ego', 'galactus', 'dormammu', 'mephisto', 'trigon', 'malekith', 'thanos', 'ronan', 'grandmaster', 'kang', 'apocalypse', 'magneto', 'ras-al-ghul', 'shuri', 'killmonger', 'valkyrie', 'starfire', 'general-zod', 'steppenwolf', 'ares', 'khonshu', 'emma-frost', 'brainiac', 'mxyzptlk', 'sinestro', 'gorilla-grodd', 'death']),
  C('znanstveniki', 'Znanstveniki in izumitelji', 3, ['hulk', 'mister-fantastic', 'hank-pym', 'doctor-octopus', 'lizard', 'mr-freeze', 'arnim-zola', 'high-evolutionary', 'iron-man', 'shuri', 'leader', 'beast', 'poison-ivy'],
    ['ironheart', 'phastos', 'brainiac', 'lex-luthor', 'doctor-doom', 'ultron', 'ant-man', 'cyborg', 'rocket', 'cassie-lang', 'yellowjacket', 'atom', 'mister-terrific', 'blue-beetle', 'booster-gold', 'reverse-flash', 'flash', 'captain-cold', 'gorilla-grodd', 'scarecrow', 'harley-quinn', 'professor-x', 'cassandra-nova', 'wasp', 'klaue', 'whiplash', 'mysterio', 'vulture', 'kang', 'doctor-strange', 'invisible-woman', 'engineer', 'black-manta', 'zemo', 'red-skull', 'batman', 'red-hulk', 'abomination', 'she-hulk', 'riddler', 'pepper-potts', 'cable', 'apocalypse', 'magneto', 'emma-frost', 'thing', 'human-torch', 'collector', 'grandmaster', 'electro', 'rhino', 'scorpion', 'green-goblin', 'tombstone', 'the-hood', 'wonder-man', 'ghost', 'monica-rambeau', 'hawkman', 'hawkgirl', 'metamorpho', 'swamp-thing', 'man-thing', 'baron-mordo', 'kaecilius', 'mandarin', 'killmonger', 'black-panther', 'deathstroke', 'bane', 'amanda-waller', 'sinestro', 'vision', 'sentry', 'nebula', 'ebony-maw', 'ego']),
  C('milijarderji', 'Milijarderji', 3, ['iron-man', 'batman', 'lex-luthor', 'green-arrow', 'iron-fist'],
    ['pepper-potts', 'emma-frost', 'kingpin', 'black-panther', 'doctor-doom', 'mister-terrific', 'talia-al-ghul', 'yellowjacket', 'moon-knight', 'namor', 'professor-x', 'ras-al-ghul', 'penguin', 'collector', 'grandmaster', 'ego', 'hank-pym', 'mister-fantastic', 'black-knight', 'kate-bishop', 'booster-gold', 'mandarin', 'zemo', 'mysterio', 'green-goblin', 'tombstone', 'wonder-man', 'elsa-bloodstone', 'arthur-harrow', 'high-evolutionary', 'black-adam', 'catwoman', 'two-face', 'shuri', 'odin', 'thor', 'loki', 'aquaman', 'mera', 'ocean-master', 'klaue', 'mbaku', 'killmonger', 'darkseid', 'brainiac', 'the-hood', 'cottonmouth', 'muse', 'jigsaw', 'white-tiger', 'echo', 'kilgrave', 'apocalypse', 'magneto', 'cassandra-nova', 'engineer', 'amanda-waller', 'doctor-octopus', 'vulture', 'red-skull', 'arnim-zola', 'whiplash', 'riddler', 'joker', 'scarecrow', 'bane', 'deathstroke', 'peacemaker', 'deadshot', 'harley-quinn', 'gambit']),
  C('piloti', 'Piloti', 3, ['captain-marvel', 'green-lantern', 'war-machine', 'star-lord', 'thing'],
    ['falcon', 'rocket', 'yondu', 'monica-rambeau', 'mister-fantastic', 'invisible-woman', 'human-torch', 'nebula', 'gamora', 'drax', 'mantis', 'groot', 'nick-fury', 'black-widow', 'hawkeye', 'captain-america', 'winter-soldier', 'iron-man', 'shuri', 'okoye', 'black-panther', 'killmonger', 'valkyrie', 'thor', 'cosmo', 'adam-warlock', 'john-stewart', 'guy-gardner', 'hawkman', 'hawkgirl', 'batman', 'booster-gold', 'blue-beetle', 'cyborg', 'lobo', 'amanda-waller', 'talos', 'yon-rogg', 'ronan', 'kang', 'us-agent', 'captain-carter', 'red-guardian', 'yelena-belova', 'ghost', 'pepper-potts', 'ironheart', 'peacemaker', 'deadshot', 'mister-terrific', 'atom', 'engineer']),
  C('sorojenci', 'Njihov brat ali sestra je tudi v igri', 4, ['thor', 'loki', 'hela', 'gamora', 'nebula', 'quicksilver', 'scarlet-witch', 'human-torch', 'invisible-woman', 'grandmaster', 'collector', 'professor-x', 'cassandra-nova', 'aquaman', 'ocean-master', 'juggernaut', 'black-panther', 'shuri'],
    ['wiccan', 'sylvie', 'red-hood', 'nightwing', 'batgirl', 'superman', 'supergirl', 'krypto', 'talia-al-ghul', 'black-widow', 'yelena-belova', 'killmonger', 'starfire', 'raven', 'magneto', 'mystique', 'nightcrawler', 'rogue', 'cyclops', 'cable', 'jean-grey', 'wolverine', 'x-23', 'sabretooth', 'thanos', 'starfox', 'sersi', 'ikaris', 'thena', 'kingo', 'druig', 'phastos', 'odin', 'darkseid', 'steppenwolf', 'ares', 'wonder-woman', 'hercules', 'kate-bishop', 'hawkeye', 'black-bolt', 'mister-fantastic', 'thing', 'cassie-lang', 'ant-man', 'shang-chi', 'mandarin', 'ego', 'star-lord', 'mantis', 'kang', 'beast-boy', 'terra', 'deathstroke', 'ras-al-ghul', 'rocket', 'cosmo']),
  C('starsi', 'Njihov starš ali otrok je tudi v igri', 4, ['odin', 'thor', 'hela', 'ego', 'star-lord', 'ras-al-ghul', 'talia-al-ghul', 'ant-man', 'cassie-lang', 'wolverine', 'x-23', 'thanos', 'gamora', 'nebula', 'cable', 'cyclops'],
    ['loki', 'magneto', 'quicksilver', 'scarlet-witch', 'wiccan', 'vision', 'jean-grey', 'red-guardian', 'yelena-belova', 'black-widow', 'red-hood', 'nightwing', 'batman', 'batgirl', 'hank-pym', 'wasp', 'mystique', 'nightcrawler', 'rogue', 'sabretooth', 'trigon', 'raven', 'deathstroke', 'terra', 'darkseid', 'starfox', 'black-panther', 'shuri', 'killmonger', 'aquaman', 'mera', 'ocean-master', 'superman', 'supergirl', 'general-zod', 'mister-fantastic', 'invisible-woman', 'doctor-doom', 'yondu', 'mantis', 'ayesha', 'adam-warlock', 'professor-x', 'cassandra-nova', 'juggernaut', 'mephisto', 'ghost-rider', 'wonder-woman', 'ares', 'hercules', 'mandarin', 'shang-chi', 'kingpin', 'echo', 'sylvie', 'kang', 'agatha-harkness', 'death', 'blade', 'elsa-bloodstone', 'peacemaker', 'beast-boy']),
  C('posasti', 'Lovci na pošasti', 3, ['blade', 'elsa-bloodstone', 'constantine', 'werewolf-by-night'],
    ['ghost-rider', 'moon-knight', 'man-thing', 'etrigan', 'doctor-strange', 'wong', 'doctor-fate', 'zatanna', 'swamp-thing', 'kraven', 'jonah-hex', 'lobo', 'the-hood', 'khonshu', 'agatha-harkness', 'punisher', 'white-tiger']),
  C('placanci', 'Plačanci in lovci na glave', 3, ['deadpool', 'deadshot', 'deathstroke', 'taskmaster', 'lobo', 'jonah-hex', 'yondu', 'bullseye', 'crossbones'],
    ['star-lord', 'kraven', 'cable', 'punisher', 'elektra', 'black-widow', 'yelena-belova', 'red-guardian', 'us-agent', 'ghost', 'winter-soldier', 'zemo', 'gamora', 'nebula', 'rocket', 'groot', 'drax', 'peacemaker', 'captain-boomerang', 'harley-quinn', 'king-shark', 'killer-croc', 'catwoman', 'talia-al-ghul', 'bane', 'black-manta', 'klaue', 'whiplash', 'echo', 'the-hood', 'jigsaw', 'tombstone', 'typhoid-mary', 'mysterio', 'vulture', 'scorpion', 'rhino', 'electro', 'sandman', 'luke-cage', 'jessica-jones', 'misty-knight', 'colleen-wing', 'elsa-bloodstone', 'blade', 'moon-knight', 'okoye', 'mbaku', 'killmonger', 'cosmo', 'mantis', 'proxima-midnight', 'corvus-glaive', 'ebony-maw', 'cottonmouth', 'kingpin', 'muse', 'ras-al-ghul', 'amanda-waller', 'engineer']),
  C('morje', 'Živijo v morju', 2, ['aquaman', 'mera', 'namor', 'ocean-master', 'black-manta', 'king-shark'], ['killer-croc', 'swamp-thing', 'man-thing', 'cottonmouth']),
  C('dvojcki', 'Imajo dvojčka', 3, ['quicksilver', 'scarlet-witch', 'professor-x', 'cassandra-nova', 'wiccan'],
    ['sylvie', 'loki', 'kang', 'ghost', 'jigsaw', 'two-face', 'talos', 'x-23', 'wolverine', 'mystique', 'clayface', 'typhoid-mary', 'thor', 'hela', 'grandmaster', 'collector']),
];
