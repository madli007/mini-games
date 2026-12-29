/* =====================================================================
   HERODLE — zamrznjeni seznami likov za OFFLINE razpored (različice).

   ROSTER_V1 = urejeni id-ji vsakega bazena, kot so bili pred promptom 41 (180 likov,
   stara vrednost inMcu). Velja za dneve PRED ROSTER_V2_FROM (logic.js), da se pretekli
   in današnji liki offline ne spremenijo, ko dodamo like ali popravimo inMcu.
   NE SPREMINJAJ. Nova različica = nov zamrznjen seznam + nov datum (glej README).
   ===================================================================== */

export const ROSTER_V1 = Object.freeze({
  'klasika': [
    'abomination', 'adam-warlock', 'agatha-harkness', 'amanda-waller', 'ant-man', 'apocalypse', 'aquaman',
    'ares', 'atom', 'bane', 'baron-mordo', 'batgirl', 'batman', 'beast', 'beast-boy', 'black-adam', 'black-bolt',
    'black-canary', 'black-manta', 'black-panther', 'black-widow', 'blade', 'blue-beetle', 'booster-gold',
    'brainiac', 'bullseye', 'cable', 'captain-america', 'captain-boomerang', 'captain-cold', 'captain-marvel',
    'carnage', 'catwoman', 'cheetah', 'constantine', 'cyborg', 'cyclops', 'daredevil', 'darkseid', 'deadpool',
    'deadshot', 'deathstroke', 'doctor-doom', 'doctor-fate', 'doctor-octopus', 'doctor-strange', 'doomsday',
    'dormammu', 'drax', 'ebony-maw', 'electro', 'elektra', 'emma-frost', 'etrigan', 'falcon', 'flash',
    'galactus', 'gambit', 'gamora', 'general-zod', 'ghost-rider', 'gorilla-grodd', 'green-arrow', 'green-goblin',
    'green-lantern', 'groot', 'guy-gardner', 'harley-quinn', 'hawkeye', 'hawkgirl', 'hawkman', 'hela',
    'hercules', 'high-evolutionary', 'howard-the-duck', 'hulk', 'ikaris', 'invisible-woman', 'iron-fist',
    'iron-man', 'jean-grey', 'joker', 'jonah-hex', 'juggernaut', 'kang', 'killer-croc', 'killmonger',
    'king-shark', 'kingpin', 'kraven', 'krypto', 'lex-luthor', 'lizard', 'lobo', 'loki', 'luke-cage', 'magneto',
    'mandarin', 'mantis', 'martian-manhunter', 'mephisto', 'mera', 'metamorpho', 'miles-morales',
    'mister-fantastic', 'mister-terrific', 'moon-knight', 'mr-freeze', 'ms-marvel', 'mxyzptlk', 'mysterio',
    'mystique', 'namor', 'nebula', 'nick-fury', 'nightcrawler', 'nightwing', 'ocean-master', 'odin', 'okoye',
    'peacemaker', 'penguin', 'plastic-man', 'poison-ivy', 'professor-x', 'psylocke', 'punisher', 'quicksilver',
    'ras-al-ghul', 'raven', 'red-guardian', 'red-hood', 'red-skull', 'reverse-flash', 'rhino', 'riddler',
    'rocket', 'rogue', 'ronan', 'sabretooth', 'sandman', 'scarecrow', 'scarlet-witch', 'sersi', 'shang-chi',
    'shazam', 'she-hulk', 'shuri', 'silver-surfer', 'sinestro', 'spider-gwen', 'spider-man', 'star-lord',
    'starfire', 'steppenwolf', 'storm', 'supergirl', 'superman', 'swamp-thing', 'talia-al-ghul', 'terra',
    'thanos', 'thor', 'trigon', 'two-face', 'ultron', 'us-agent', 'venom', 'vision', 'vulture', 'war-machine',
    'wasp', 'winter-soldier', 'wolverine', 'wonder-woman', 'wong', 'yelena-belova', 'yondu', 'zatanna', 'zemo',
  ],
  'klasika-mcu': [
    'abomination', 'adam-warlock', 'agatha-harkness', 'ant-man', 'baron-mordo', 'beast', 'black-bolt',
    'black-panther', 'black-widow', 'bullseye', 'captain-america', 'captain-marvel', 'daredevil', 'deadpool',
    'doctor-octopus', 'doctor-strange', 'dormammu', 'drax', 'ebony-maw', 'electro', 'elektra', 'falcon',
    'galactus', 'gambit', 'gamora', 'green-goblin', 'groot', 'hawkeye', 'hela', 'hercules', 'high-evolutionary',
    'howard-the-duck', 'hulk', 'ikaris', 'invisible-woman', 'iron-man', 'kang', 'killmonger', 'kingpin',
    'lizard', 'loki', 'mandarin', 'mantis', 'mister-fantastic', 'moon-knight', 'ms-marvel', 'mysterio', 'namor',
    'nebula', 'nick-fury', 'odin', 'okoye', 'professor-x', 'punisher', 'quicksilver', 'red-guardian',
    'red-skull', 'rocket', 'ronan', 'sabretooth', 'sandman', 'scarlet-witch', 'sersi', 'shang-chi', 'she-hulk',
    'shuri', 'silver-surfer', 'spider-man', 'star-lord', 'thanos', 'thor', 'ultron', 'us-agent', 'vision',
    'vulture', 'war-machine', 'wasp', 'winter-soldier', 'wolverine', 'wong', 'yelena-belova', 'yondu', 'zemo',
  ],
  'klasika-dc': [
    'amanda-waller', 'aquaman', 'ares', 'atom', 'bane', 'batgirl', 'batman', 'beast-boy', 'black-adam',
    'black-canary', 'black-manta', 'blue-beetle', 'booster-gold', 'brainiac', 'captain-boomerang',
    'captain-cold', 'catwoman', 'cheetah', 'constantine', 'cyborg', 'darkseid', 'deadshot', 'deathstroke',
    'doctor-fate', 'doomsday', 'etrigan', 'flash', 'general-zod', 'gorilla-grodd', 'green-arrow',
    'green-lantern', 'guy-gardner', 'harley-quinn', 'hawkgirl', 'hawkman', 'joker', 'jonah-hex', 'killer-croc',
    'king-shark', 'krypto', 'lex-luthor', 'lobo', 'martian-manhunter', 'mera', 'metamorpho', 'mister-terrific',
    'mr-freeze', 'mxyzptlk', 'nightwing', 'ocean-master', 'peacemaker', 'penguin', 'plastic-man', 'poison-ivy',
    'ras-al-ghul', 'raven', 'red-hood', 'reverse-flash', 'riddler', 'scarecrow', 'shazam', 'sinestro',
    'starfire', 'steppenwolf', 'supergirl', 'superman', 'swamp-thing', 'talia-al-ghul', 'terra', 'trigon',
    'two-face', 'wonder-woman', 'zatanna',
  ],
});

/**
 * ROSTER_V2 = zamrznjeni LIKI DNEVA (ne seznam likov) za vsak način od 29. 11. 2026 (Opis in Silhueta od 8. 12.) do 29. 12. 2026,
 * zadnjega dne pred ROSTER_V3_FROM (prompt 71). Močnejše od zamrznjenega seznama: ne spremeni jih niti popravek `fame` ali `inMcu`.
 * NE SPREMINJAJ (tests/fixtures/herodle-offline-v3.json).
 */
export const ROSTER_V2 = Object.freeze({
  'klasika': [
    'taskmaster', 'shazam', 'valkyrie', 'constantine', 'lizard', 'iron-fist', 'leader',
    'kate-bishop', 'thor', 'daredevil', 'adam-warlock', 'namor', 'batgirl', 'echo',
    'plastic-man', 'iron-man', 'pepper-potts', 'captain-carter', 'shang-chi', 'hercules', 'hellcat',
    'kilgrave', 'catwoman', 'flash', 'rhino', 'x-23', 'lobo', 'starfox',
    'werewolf-by-night', 'wong', 'two-face',
  ],
  'klasika-mcu': [
    'ayesha', 'thing', 'invisible-woman', 'heimdall', 'red-hulk', 'hank-pym', 'jessica-jones',
    'cassandra-nova', 'red-skull', 'venom', 'howard-the-duck', 'sylvie', 'wiccan', 'proxima-midnight',
    'man-thing', 'vision', 'doctor-octopus', 'hawkeye', 'doctor-doom', 'juggernaut', 'malekith',
    'jigsaw', 'valkyrie', 'pepper-potts', 'iron-fist', 'black-bolt', 'mephisto', 'taskmaster',
    'black-knight', 'blade', 'human-torch',
  ],
  'klasika-dc': [
    'jonah-hex', 'darkseid', 'scarecrow', 'ras-al-ghul', 'mera', 'doctor-fate', 'hawkman',
    'king-shark', 'cyborg', 'joker', 'deadshot', 'mr-freeze', 'amanda-waller', 'atom',
    'beast-boy', 'catwoman', 'shazam', 'constantine', 'superman', 'killer-croc', 'swamp-thing',
    'plastic-man', 'penguin', 'wonder-woman', 'two-face', 'cheetah', 'brainiac', 'terra',
    'gorilla-grodd', 'general-zod', 'green-arrow',
  ],
  'emoji': [
    'hellcat', 'lex-luthor', 'darkseid', 'wiccan', 'kate-bishop', 'sif', 'killer-croc',
    'namor', 'aquaman', 'iron-man', 'agatha-harkness', 'bane', 'martian-manhunter', 'starfox',
    'engineer', 'okoye', 'penguin', 'wolverine', 'hulk', 'jessica-jones', 'rhino',
    'cassie-lang', 'thor', 'riddler', 'ms-marvel', 'falcon', 'beast-boy', 'sylvie',
    'tombstone', 'hawkeye', 'hela',
  ],
  'kostum': [
    'grandmaster', 'she-hulk', 'iron-man', 'punisher', 'falcon', 'blue-beetle', 'thena',
    'luke-cage', 'two-face', 'ultron', 'thing', 'gorr', 'captain-carter', 'red-hulk',
    'ebony-maw', 'silver-surfer', 'ant-man', 'black-bolt', 'apocalypse', 'collector', 'john-stewart',
    'crossbones', 'vision', 'ghost-rider', 'galactus', 'krypto', 'swamp-thing', 'yon-rogg',
    'kilgrave', 'nightwing', 'captain-marvel',
  ],
  'dosje': [
    'wonder-man', 'daredevil', 'miles-morales', 'cyborg', 'ms-marvel', 'taskmaster', 'proxima-midnight',
    'captain-carter', 'black-adam', 'wong', 'apocalypse', 'ronan', 'gorr', 'kilgrave',
    'death', 'rocket', 'captain-america', 'mephisto', 'amanda-waller', 'doctor-fate', 'blue-beetle',
    'lobo', 'nebula', 'deadshot', 'sylvie', 'sif', 'echo', 'red-hulk',
    'mbaku', 'nick-fury', 'killmonger',
  ],
  'opis': [
    'harley-quinn', 'mysterio', 'ebony-maw', 'sabretooth', 'mandarin', 'echo', 'mr-freeze',
    'jean-grey', 'deadshot', 'cable', 'ms-marvel', 'man-thing', 'yellowjacket', 'iron-man',
    'thor', 'scorpion', 'ronan', 'sandman', 'ocean-master', 'starfire', 'batman',
    'star-lord',
  ],
  'silhueta': [
    'killmonger', 'groot', 'captain-boomerang', 'mbaku', 'mephisto', 'mera', 'nebula',
    'gambit', 'john-stewart', 'adam-warlock', 'talos', 'emma-frost', 'martian-manhunter', 'mister-fantastic',
    'scarecrow', 'namor', 'echo', 'x-23', 'moon-knight', 'sylvie', 'two-face',
    'shazam',
  ],
});
