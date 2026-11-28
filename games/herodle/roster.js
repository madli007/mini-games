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
