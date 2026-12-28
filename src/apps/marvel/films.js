// =============================================================
//  MARVEL : les longs métrages de l'univers cinématographique Marvel (MCU),
//  d'après la liste de Wikipédia (« Univers cinématographique Marvel », fr.wikipedia.org, consultée le 21/12/2026).
//
//  Pour chaque film :
//   - id        : identifiant stable (sert à enregistrer « vu »), ne jamais le changer
//   - titre     : titre français ; vo : titre original
//   - sortie    : date de sortie en France / Belgique (AAAA-MM-JJ)
//   - phase     : phase du MCU (1 à 6)
//   - saga      : voir SAGAS ci-dessous
//   - type      : 'serie' (pastille « Série »), 'hors-mcu' (pastille « Hors MCU », sans phase
//                 ni place dans ORDRE_CHRONO ; studio + lien avec le MCU), absent pour un film du MCU
//   - epoque    : quand se passe l'histoire
//   - wiki      : titre de l'article Wikipédia anglais (pour l'affiche)
//   - wikiFr    : titre de l'article Wikipédia français (lien « En savoir plus »)
//   - duree     : en minutes (null si inconnu) ; séries : saisons et episodes
//   - persos    : [personnage, acteur·rice]
//
//  Ajouter un film ou une série : ajouter un objet ici (l'affiche se charge toute seule)
//  ET placer son id dans ORDRE_CHRONO (ordre de l'histoire).
// =============================================================

export const PHASES = {
  1: { nom: 'Phase 1', annees: '2008 – 2012', saga: 'Saga de l’Infini' },
  2: { nom: 'Phase 2', annees: '2013 – 2015', saga: 'Saga de l’Infini' },
  3: { nom: 'Phase 3', annees: '2016 – 2019', saga: 'Saga de l’Infini' },
  4: { nom: 'Phase 4', annees: '2021 – 2022', saga: 'Saga du Multivers' },
  5: { nom: 'Phase 5', annees: '2023 – 2025', saga: 'Saga du Multivers' },
  6: { nom: 'Phase 6', annees: '2025 – 2027', saga: 'Saga du Multivers' },
}

// Sagas (« par film »), dans l'ordre d'affichage
export const SAGAS = [
  { id: 'avengers', nom: 'Avengers', couleur: '#e23636' },
  { id: 'iron-man', nom: 'Iron Man', couleur: '#f2b134' },
  { id: 'captain-america', nom: 'Captain America', couleur: '#3b82f6' },
  { id: 'thor', nom: 'Thor', couleur: '#38bdf8' },
  { id: 'loki', nom: 'Loki', couleur: '#16a34a' },
  { id: 'hulk', nom: 'Hulk', couleur: '#22c55e' },
  { id: 'spider-man', nom: 'Spider-Man', couleur: '#ef4444' },
  { id: 'daredevil', nom: 'Daredevil', couleur: '#991b1b' },
  { id: 'gardiens', nom: 'Les Gardiens de la Galaxie', couleur: '#a855f7' },
  { id: 'ant-man', nom: 'Ant-Man', couleur: '#f97316' },
  { id: 'doctor-strange', nom: 'Doctor Strange', couleur: '#14b8a6' },
  { id: 'wandavision', nom: 'WandaVision', couleur: '#e11d48' },
  { id: 'black-panther', nom: 'Black Panther', couleur: '#8b5cf6' },
  { id: 'captain-marvel', nom: 'Captain Marvel', couleur: '#eab308' },
  { id: 'black-widow', nom: 'Black Widow', couleur: '#64748b' },
  { id: 'hawkeye', nom: 'Hawkeye', couleur: '#7c3aed' },
  { id: 'shang-chi', nom: 'Shang-Chi', couleur: '#dc2626' },
  { id: 'eternels', nom: 'Les Éternels', couleur: '#d4a017' },
  { id: 'deadpool', nom: 'Deadpool', couleur: '#b91c1c' },
  { id: 'x-men', nom: 'X-Men', couleur: '#facc15' },
  { id: 'sony-spider', nom: 'Univers Spider-Man de Sony', couleur: '#475569' },
  { id: 'blade', nom: 'Blade', couleur: '#57534e' },
  { id: 'thunderbolts', nom: 'Thunderbolts*', couleur: '#94a3b8' },
  { id: 'fantastiques', nom: 'Les Quatre Fantastiques', couleur: '#60a5fa' },
]

export const FILMS = [
  // ---------------- Phase 1 ----------------
  {
    id: 'iron-man', titre: 'Iron Man', vo: 'Iron Man', sortie: '2008-04-30', phase: 1, saga: 'iron-man',
    epoque: '2009', realisation: 'Jon Favreau', duree: 126,
    wiki: 'Iron Man (2008 film)', wikiFr: 'Iron Man (film)',
    resume: 'Tony Stark, génie milliardaire et marchand d’armes, est enlevé en Afghanistan. Pour s’échapper, il construit une armure de métal… et revient décidé à changer de vie. Le film qui a tout lancé.',
    persos: [['Tony Stark / Iron Man', 'Robert Downey Jr.'], ['Pepper Potts', 'Gwyneth Paltrow'], ['James « Rhodey » Rhodes', 'Terrence Howard'], ['Obadiah Stane', 'Jeff Bridges'], ['Phil Coulson', 'Clark Gregg'], ['Nick Fury', 'Samuel L. Jackson']],
  },
  {
    id: 'incroyable-hulk', titre: 'L’Incroyable Hulk', vo: 'The Incredible Hulk', sortie: '2008-07-23', phase: 1, saga: 'hulk',
    epoque: '2010', realisation: 'Louis Leterrier', duree: 112,
    wiki: 'The Incredible Hulk (film)', wikiFr: 'L\'Incroyable Hulk (film)',
    resume: 'En fuite au Brésil, le scientifique Bruce Banner cherche un remède au monstre vert qui sommeille en lui, pendant que l’armée du général Ross le traque et crée une créature encore plus terrible : l’Abomination.',
    persos: [['Bruce Banner / Hulk', 'Edward Norton'], ['Betty Ross', 'Liv Tyler'], ['Général Thaddeus Ross', 'William Hurt'], ['Emil Blonsky / L’Abomination', 'Tim Roth'], ['Samuel Sterns', 'Tim Blake Nelson']],
  },
  {
    id: 'iron-man-2', titre: 'Iron Man 2', vo: 'Iron Man 2', sortie: '2010-04-28', phase: 1, saga: 'iron-man',
    epoque: '2010', realisation: 'Jon Favreau', duree: 124,
    wiki: 'Iron Man 2', wikiFr: 'Iron Man 2',
    resume: 'Le monde sait désormais que Tony Stark est Iron Man. Mais le réacteur qui le maintient en vie l’empoisonne, le gouvernement veut son armure et un ennemi venu de Russie, Whiplash, veut sa peau.',
    persos: [['Tony Stark / Iron Man', 'Robert Downey Jr.'], ['Pepper Potts', 'Gwyneth Paltrow'], ['James Rhodes / War Machine', 'Don Cheadle'], ['Natasha Romanoff / Black Widow', 'Scarlett Johansson'], ['Ivan Vanko / Whiplash', 'Mickey Rourke'], ['Justin Hammer', 'Sam Rockwell'], ['Nick Fury', 'Samuel L. Jackson']],
  },
  {
    id: 'thor', titre: 'Thor', vo: 'Thor', sortie: '2011-04-27', phase: 1, saga: 'thor',
    epoque: '2011', realisation: 'Kenneth Branagh', duree: 115,
    wiki: 'Thor (film)', wikiFr: 'Thor (film)',
    resume: 'Trop arrogant, le dieu du tonnerre est banni d’Asgard par son père Odin et envoyé sur Terre sans ses pouvoirs. Pendant qu’il apprend l’humilité au Nouveau-Mexique, son frère Loki complote pour prendre le trône.',
    persos: [['Thor', 'Chris Hemsworth'], ['Loki', 'Tom Hiddleston'], ['Jane Foster', 'Natalie Portman'], ['Odin', 'Anthony Hopkins'], ['Darcy Lewis', 'Kat Dennings'], ['Clint Barton / Hawkeye', 'Jeremy Renner'], ['Heimdall', 'Idris Elba']],
  },
  {
    id: 'captain-america-first-avenger', titre: 'Captain America: First Avenger', vo: 'Captain America: The First Avenger', sortie: '2011-08-17', phase: 1, saga: 'captain-america',
    epoque: '1943 – 1945 / 2011', realisation: 'Joe Johnston', duree: 124,
    wiki: 'Captain America: The First Avenger', wikiFr: 'Captain America: First Avenger',
    resume: 'En pleine Seconde Guerre mondiale, le frêle Steve Rogers devient un super-soldat grâce à un sérum expérimental. Avec son bouclier, il affronte Crâne Rouge et l’organisation HYDRA, qui veut utiliser le pouvoir du Tesseract.',
    persos: [['Steve Rogers / Captain America', 'Chris Evans'], ['Peggy Carter', 'Hayley Atwell'], ['Bucky Barnes', 'Sebastian Stan'], ['Johann Schmidt / Crâne Rouge', 'Hugo Weaving'], ['Howard Stark', 'Dominic Cooper'], ['Colonel Phillips', 'Tommy Lee Jones']],
  },
  {
    id: 'avengers', titre: 'Avengers', vo: 'The Avengers', sortie: '2012-04-25', phase: 1, saga: 'avengers',
    epoque: '2012', realisation: 'Joss Whedon', duree: 143,
    wiki: 'The Avengers (2012 film)', wikiFr: 'Avengers (film)',
    resume: 'Loki revient avec une armée extraterrestre pour conquérir la Terre. Nick Fury rassemble Iron Man, Captain America, Thor, Hulk, Black Widow et Hawkeye… à condition qu’ils arrivent à s’entendre. Bataille de New York à la clé.',
    persos: [['Tony Stark / Iron Man', 'Robert Downey Jr.'], ['Steve Rogers / Captain America', 'Chris Evans'], ['Thor', 'Chris Hemsworth'], ['Bruce Banner / Hulk', 'Mark Ruffalo'], ['Natasha Romanoff / Black Widow', 'Scarlett Johansson'], ['Clint Barton / Hawkeye', 'Jeremy Renner'], ['Loki', 'Tom Hiddleston'], ['Nick Fury', 'Samuel L. Jackson']],
  },

  // ---------------- Phase 2 ----------------
  {
    id: 'iron-man-3', titre: 'Iron Man 3', vo: 'Iron Man 3', sortie: '2013-04-24', phase: 2, saga: 'iron-man',
    epoque: '2013', realisation: 'Shane Black', duree: 130,
    wiki: 'Iron Man 3', wikiFr: 'Iron Man 3',
    resume: 'Traumatisé par la bataille de New York, Tony Stark ne dort plus et enchaîne les armures. Quand un terroriste, le Mandarin, détruit sa maison, il doit se débrouiller presque sans armure pour remonter la piste.',
    persos: [['Tony Stark / Iron Man', 'Robert Downey Jr.'], ['Pepper Potts', 'Gwyneth Paltrow'], ['James Rhodes / Iron Patriot', 'Don Cheadle'], ['Aldrich Killian', 'Guy Pearce'], ['Trevor Slattery', 'Ben Kingsley'], ['Harley Keener', 'Ty Simpkins']],
  },
  {
    id: 'thor-monde-des-tenebres', titre: 'Thor : Le Monde des ténèbres', vo: 'Thor: The Dark World', sortie: '2013-10-30', phase: 2, saga: 'thor',
    epoque: '2013', realisation: 'Alan Taylor', duree: 112,
    wiki: 'Thor: The Dark World', wikiFr: 'Thor : Le Monde des ténèbres',
    resume: 'Les Elfes noirs de Malekith veulent plonger l’univers dans les ténèbres grâce à l’Éther, une force qui s’est logée en Jane Foster. Thor doit s’allier à son frère Loki, enfermé pour ses crimes, pour les arrêter.',
    persos: [['Thor', 'Chris Hemsworth'], ['Loki', 'Tom Hiddleston'], ['Jane Foster', 'Natalie Portman'], ['Malekith', 'Christopher Eccleston'], ['Odin', 'Anthony Hopkins'], ['Frigga', 'Rene Russo']],
  },
  {
    id: 'captain-america-soldat-de-l-hiver', titre: 'Captain America : Le Soldat de l’hiver', vo: 'Captain America: The Winter Soldier', sortie: '2014-03-26', phase: 2, saga: 'captain-america',
    epoque: '2014', realisation: 'Anthony et Joe Russo', duree: 136,
    wiki: 'Captain America: The Winter Soldier', wikiFr: 'Captain America : Le Soldat de l\'hiver',
    resume: 'Steve Rogers travaille pour le SHIELD à Washington. Quand Nick Fury est attaqué, il découvre que l’organisation est rongée de l’intérieur et se retrouve face à un tueur mystérieux : le Soldat de l’hiver.',
    persos: [['Steve Rogers / Captain America', 'Chris Evans'], ['Natasha Romanoff / Black Widow', 'Scarlett Johansson'], ['Sam Wilson / Le Faucon', 'Anthony Mackie'], ['Bucky Barnes / Le Soldat de l’hiver', 'Sebastian Stan'], ['Alexander Pierce', 'Robert Redford'], ['Nick Fury', 'Samuel L. Jackson']],
  },
  {
    id: 'gardiens-de-la-galaxie', titre: 'Les Gardiens de la Galaxie', vo: 'Guardians of the Galaxy', sortie: '2014-08-13', phase: 2, saga: 'gardiens',
    epoque: '2014', realisation: 'James Gunn', duree: 121,
    wiki: 'Guardians of the Galaxy (film)', wikiFr: 'Les Gardiens de la Galaxie (film)',
    resume: 'Peter Quill, enlevé sur Terre enfant, vole un mystérieux orbe convoité par le terrible Ronan. Il forme malgré lui une équipe de bras cassés : une tueuse, un raton laveur, un arbre et un colosse. Sur fond de cassette des années 70.',
    persos: [['Peter Quill / Star-Lord', 'Chris Pratt'], ['Gamora', 'Zoe Saldaña'], ['Drax', 'Dave Bautista'], ['Rocket (voix)', 'Bradley Cooper'], ['Groot (voix)', 'Vin Diesel'], ['Ronan', 'Lee Pace'], ['Nebula', 'Karen Gillan'], ['Yondu', 'Michael Rooker']],
  },
  {
    id: 'avengers-ere-d-ultron', titre: 'Avengers : L’Ère d’Ultron', vo: 'Avengers: Age of Ultron', sortie: '2015-04-22', phase: 2, saga: 'avengers',
    epoque: '2015', realisation: 'Joss Whedon', duree: 141,
    wiki: 'Avengers: Age of Ultron', wikiFr: 'Avengers : L\'Ère d\'Ultron',
    resume: 'Tony Stark et Bruce Banner créent Ultron, une intelligence artificielle censée protéger la Terre. Mais Ultron décide que la paix passe par la fin de l’humanité. Les Avengers affrontent aussi les jumeaux Maximoff.',
    persos: [['Tony Stark / Iron Man', 'Robert Downey Jr.'], ['Steve Rogers / Captain America', 'Chris Evans'], ['Thor', 'Chris Hemsworth'], ['Bruce Banner / Hulk', 'Mark Ruffalo'], ['Wanda Maximoff', 'Elizabeth Olsen'], ['Pietro Maximoff', 'Aaron Taylor-Johnson'], ['Vision', 'Paul Bettany'], ['Ultron (voix)', 'James Spader']],
  },
  {
    id: 'ant-man', titre: 'Ant-Man', vo: 'Ant-Man', sortie: '2015-07-14', phase: 2, saga: 'ant-man',
    epoque: '2015', realisation: 'Peyton Reed', duree: 117,
    wiki: 'Ant-Man (film)', wikiFr: 'Ant-Man (film)',
    resume: 'Scott Lang, cambrioleur sympathique qui veut se racheter auprès de sa fille, est recruté par le scientifique Hank Pym : avec une combinaison qui rétrécit, il doit voler une technologie dangereuse. Un film de casse… à taille de fourmi.',
    persos: [['Scott Lang / Ant-Man', 'Paul Rudd'], ['Hank Pym', 'Michael Douglas'], ['Hope van Dyne', 'Evangeline Lilly'], ['Darren Cross / Yellowjacket', 'Corey Stoll'], ['Luis', 'Michael Peña'], ['Cassie Lang', 'Abby Ryder Fortson']],
  },

  // ---------------- Phase 3 ----------------
  {
    id: 'captain-america-civil-war', titre: 'Captain America: Civil War', vo: 'Captain America: Civil War', sortie: '2016-04-27', phase: 3, saga: 'captain-america',
    epoque: '2016', realisation: 'Anthony et Joe Russo', duree: 147,
    wiki: 'Captain America: Civil War', wikiFr: 'Captain America: Civil War',
    resume: 'Les gouvernements veulent contrôler les Avengers. Iron Man est pour, Captain America contre, d’autant que son ami Bucky est accusé d’un attentat. L’équipe se déchire, et deux nouveaux venus entrent en scène : Black Panther et Spider-Man.',
    persos: [['Steve Rogers / Captain America', 'Chris Evans'], ['Tony Stark / Iron Man', 'Robert Downey Jr.'], ['Bucky Barnes / Le Soldat de l’hiver', 'Sebastian Stan'], ['T’Challa / Black Panther', 'Chadwick Boseman'], ['Peter Parker / Spider-Man', 'Tom Holland'], ['Natasha Romanoff / Black Widow', 'Scarlett Johansson'], ['Helmut Zemo', 'Daniel Brühl']],
  },
  {
    id: 'doctor-strange', titre: 'Doctor Strange', vo: 'Doctor Strange', sortie: '2016-10-26', phase: 3, saga: 'doctor-strange',
    epoque: '2016 – 2017', realisation: 'Scott Derrickson', duree: 115,
    wiki: 'Doctor Strange (2016 film)', wikiFr: 'Doctor Strange (film)',
    resume: 'Brillant neurochirurgien, Stephen Strange perd l’usage de ses mains dans un accident. Au Népal, l’Ancien lui ouvre les portes des arts mystiques, des dimensions parallèles… et d’un combat contre Dormammu.',
    persos: [['Stephen Strange', 'Benedict Cumberbatch'], ['L’Ancien', 'Tilda Swinton'], ['Mordo', 'Chiwetel Ejiofor'], ['Wong', 'Benedict Wong'], ['Christine Palmer', 'Rachel McAdams'], ['Kaecilius', 'Mads Mikkelsen']],
  },
  {
    id: 'gardiens-de-la-galaxie-2', titre: 'Les Gardiens de la Galaxie Vol. 2', vo: 'Guardians of the Galaxy Vol. 2', sortie: '2017-04-26', phase: 3, saga: 'gardiens',
    epoque: '2014', realisation: 'James Gunn', duree: 136,
    wiki: 'Guardians of the Galaxy Vol. 2', wikiFr: 'Les Gardiens de la Galaxie Vol. 2',
    resume: 'Les Gardiens, devenus une famille un peu bancale, croisent la route d’Ego, un être céleste qui affirme être le père de Peter Quill. Les retrouvailles sont belles… trop belles.',
    persos: [['Peter Quill / Star-Lord', 'Chris Pratt'], ['Gamora', 'Zoe Saldaña'], ['Drax', 'Dave Bautista'], ['Rocket (voix)', 'Bradley Cooper'], ['Bébé Groot (voix)', 'Vin Diesel'], ['Ego', 'Kurt Russell'], ['Mantis', 'Pom Klementieff'], ['Yondu', 'Michael Rooker']],
  },
  {
    id: 'spider-man-homecoming', titre: 'Spider-Man: Homecoming', vo: 'Spider-Man: Homecoming', sortie: '2017-07-12', phase: 3, saga: 'spider-man',
    epoque: '2016', realisation: 'Jon Watts', duree: 133,
    wiki: 'Spider-Man: Homecoming', wikiFr: 'Spider-Man: Homecoming',
    resume: 'Après l’aventure avec les Avengers, Peter Parker, 15 ans, retourne au lycée en rêvant de prouver sa valeur à Tony Stark. L’occasion se présente avec le Vautour, un trafiquant d’armes fabriquées avec des débris extraterrestres.',
    persos: [['Peter Parker / Spider-Man', 'Tom Holland'], ['Adrian Toomes / Le Vautour', 'Michael Keaton'], ['Tony Stark / Iron Man', 'Robert Downey Jr.'], ['Ned Leeds', 'Jacob Batalon'], ['Michelle « MJ »', 'Zendaya'], ['May Parker', 'Marisa Tomei'], ['Happy Hogan', 'Jon Favreau']],
  },
  {
    id: 'thor-ragnarok', titre: 'Thor : Ragnarok', vo: 'Thor: Ragnarok', sortie: '2017-10-25', phase: 3, saga: 'thor',
    epoque: '2017', realisation: 'Taika Waititi', duree: 130,
    wiki: 'Thor: Ragnarok', wikiFr: 'Thor : Ragnarok',
    resume: 'Sans son marteau, prisonnier sur une planète-poubelle où il doit combattre en arène… contre Hulk, Thor doit rentrer à temps pour empêcher Hela, déesse de la mort, de détruire Asgard. Le Thor le plus drôle.',
    persos: [['Thor', 'Chris Hemsworth'], ['Loki', 'Tom Hiddleston'], ['Bruce Banner / Hulk', 'Mark Ruffalo'], ['Hela', 'Cate Blanchett'], ['Valkyrie', 'Tessa Thompson'], ['Le Grand Maître', 'Jeff Goldblum'], ['Korg', 'Taika Waititi']],
  },
  {
    id: 'black-panther', titre: 'Black Panther', vo: 'Black Panther', sortie: '2018-02-14', phase: 3, saga: 'black-panther',
    epoque: '2016', realisation: 'Ryan Coogler', duree: 134,
    wiki: 'Black Panther (film)', wikiFr: 'Black Panther (film)',
    resume: 'T’Challa rentre au Wakanda, royaume africain caché et ultra-moderne grâce au vibranium, pour devenir roi. Son trône est menacé par Killmonger, un ennemi venu d’Amérique qui a un lien avec sa famille.',
    persos: [['T’Challa / Black Panther', 'Chadwick Boseman'], ['Erik Killmonger', 'Michael B. Jordan'], ['Nakia', 'Lupita Nyong’o'], ['Okoye', 'Danai Gurira'], ['Shuri', 'Letitia Wright'], ['M’Baku', 'Winston Duke'], ['Ulysses Klaue', 'Andy Serkis']],
  },
  {
    id: 'avengers-infinity-war', titre: 'Avengers: Infinity War', vo: 'Avengers: Infinity War', sortie: '2018-04-25', phase: 3, saga: 'avengers',
    epoque: '2018', realisation: 'Anthony et Joe Russo', duree: 149,
    wiki: 'Avengers: Infinity War', wikiFr: 'Avengers: Infinity War',
    resume: 'Thanos part à la recherche des six Pierres d’Infinité pour anéantir la moitié de l’univers d’un claquement de doigts. Avengers et Gardiens de la Galaxie unissent leurs forces pour l’en empêcher.',
    persos: [['Thanos', 'Josh Brolin'], ['Tony Stark / Iron Man', 'Robert Downey Jr.'], ['Thor', 'Chris Hemsworth'], ['Steve Rogers / Captain America', 'Chris Evans'], ['Stephen Strange', 'Benedict Cumberbatch'], ['Peter Parker / Spider-Man', 'Tom Holland'], ['Peter Quill / Star-Lord', 'Chris Pratt'], ['Gamora', 'Zoe Saldaña']],
  },
  {
    id: 'ant-man-et-la-guepe', titre: 'Ant-Man et la Guêpe', vo: 'Ant-Man and the Wasp', sortie: '2018-07-18', phase: 3, saga: 'ant-man',
    epoque: '2018', realisation: 'Peyton Reed', duree: 118,
    wiki: 'Ant-Man and the Wasp', wikiFr: 'Ant-Man et la Guêpe',
    resume: 'Assigné à résidence depuis Civil War, Scott Lang reprend du service avec Hope, devenue la Guêpe, pour aller chercher sa mère Janet perdue dans le monde quantique. Une mystérieuse Ghost s’en mêle.',
    persos: [['Scott Lang / Ant-Man', 'Paul Rudd'], ['Hope van Dyne / La Guêpe', 'Evangeline Lilly'], ['Hank Pym', 'Michael Douglas'], ['Janet van Dyne', 'Michelle Pfeiffer'], ['Ava Starr / Ghost', 'Hannah John-Kamen'], ['Bill Foster', 'Laurence Fishburne'], ['Luis', 'Michael Peña']],
  },
  {
    id: 'captain-marvel', titre: 'Captain Marvel', vo: 'Captain Marvel', sortie: '2019-03-06', phase: 3, saga: 'captain-marvel',
    epoque: '1995', realisation: 'Anna Boden et Ryan Fleck', duree: 123,
    wiki: 'Captain Marvel (film)', wikiFr: 'Captain Marvel (film)',
    resume: 'Dans les années 90, Vers, guerrière kree sans souvenirs, s’écrase sur Terre en pleine guerre contre les Skrulls. Avec un jeune Nick Fury, elle découvre qui elle était vraiment : Carol Danvers. Avec un chat très spécial.',
    persos: [['Carol Danvers / Captain Marvel', 'Brie Larson'], ['Nick Fury', 'Samuel L. Jackson'], ['Talos', 'Ben Mendelsohn'], ['Yon-Rogg', 'Jude Law'], ['Maria Rambeau', 'Lashana Lynch'], ['L’Intelligence Suprême', 'Annette Bening'], ['Phil Coulson', 'Clark Gregg']],
  },
  {
    id: 'avengers-endgame', titre: 'Avengers: Endgame', vo: 'Avengers: Endgame', sortie: '2019-04-24', phase: 3, saga: 'avengers',
    epoque: '2018 / 2023', realisation: 'Anthony et Joe Russo', duree: 181,
    wiki: 'Avengers: Endgame', wikiFr: 'Avengers: Endgame',
    resume: 'Après le claquement de doigts de Thanos, les Avengers survivants tentent l’impossible pour réparer ce qui a été fait. Le grand final de la Saga de l’Infini, onze ans d’histoires réunies.',
    persos: [['Tony Stark / Iron Man', 'Robert Downey Jr.'], ['Steve Rogers / Captain America', 'Chris Evans'], ['Thor', 'Chris Hemsworth'], ['Natasha Romanoff / Black Widow', 'Scarlett Johansson'], ['Bruce Banner / Hulk', 'Mark Ruffalo'], ['Clint Barton / Ronin', 'Jeremy Renner'], ['Scott Lang / Ant-Man', 'Paul Rudd'], ['Thanos', 'Josh Brolin']],
  },
  {
    id: 'spider-man-far-from-home', titre: 'Spider-Man: Far From Home', vo: 'Spider-Man: Far From Home', sortie: '2019-07-03', phase: 3, saga: 'spider-man',
    epoque: '2024', realisation: 'Jon Watts', duree: 129,
    wiki: 'Spider-Man: Far From Home', wikiFr: 'Spider-Man: Far From Home',
    resume: 'Peter Parker part en voyage scolaire en Europe et espère y déclarer sa flamme à MJ. Mais Nick Fury le rattrape : des créatures élémentaires attaquent, et un nouveau héros, Mystério, a besoin de lui.',
    persos: [['Peter Parker / Spider-Man', 'Tom Holland'], ['Quentin Beck / Mystério', 'Jake Gyllenhaal'], ['Michelle « MJ » Jones', 'Zendaya'], ['Ned Leeds', 'Jacob Batalon'], ['Nick Fury', 'Samuel L. Jackson'], ['Happy Hogan', 'Jon Favreau'], ['May Parker', 'Marisa Tomei']],
  },

  // ---------------- Phase 4 ----------------
  {
    id: 'black-widow', titre: 'Black Widow', vo: 'Black Widow', sortie: '2021-07-07', phase: 4, saga: 'black-widow',
    epoque: '2016', realisation: 'Cate Shortland', duree: 134,
    wiki: 'Black Widow (2021 film)', wikiFr: 'Black Widow (film)',
    resume: 'En cavale après Civil War, Natasha Romanoff est rattrapée par son passé : sa « famille » d’espions russes et la Chambre Rouge, le programme qui a fait d’elle une Veuve noire.',
    persos: [['Natasha Romanoff / Black Widow', 'Scarlett Johansson'], ['Yelena Belova', 'Florence Pugh'], ['Alexeï Shostakov / Red Guardian', 'David Harbour'], ['Melina Vostokoff', 'Rachel Weisz'], ['Dreykov', 'Ray Winstone'], ['Taskmaster', 'Olga Kurylenko']],
  },
  {
    id: 'shang-chi', titre: 'Shang-Chi et la Légende des Dix Anneaux', vo: 'Shang-Chi and the Legend of the Ten Rings', sortie: '2021-09-01', phase: 4, saga: 'shang-chi',
    epoque: '2024', realisation: 'Destin Daniel Cretton', duree: 132,
    wiki: 'Shang-Chi and the Legend of the Ten Rings', wikiFr: 'Shang-Chi et la Légende des Dix Anneaux',
    resume: 'Shang-Chi mène une vie tranquille de voiturier à San Francisco, jusqu’à ce que son père Wenwu, chef millénaire de l’organisation des Dix Anneaux, le rattrape. Arts martiaux, dragons et village caché.',
    persos: [['Shang-Chi', 'Simu Liu'], ['Katy', 'Awkwafina'], ['Xu Wenwu', 'Tony Leung'], ['Xialing', 'Meng’er Zhang'], ['Ying Nan', 'Michelle Yeoh'], ['Wong', 'Benedict Wong']],
  },
  {
    id: 'les-eternels', titre: 'Les Éternels', vo: 'Eternals', sortie: '2021-11-03', phase: 4, saga: 'eternels',
    epoque: '2024', realisation: 'Chloé Zhao', duree: 156,
    wiki: 'Eternals (film)', wikiFr: 'Les Éternels (film, 2021)',
    resume: 'Depuis 7 000 ans, des êtres immortels venus d’ailleurs veillent en secret sur l’humanité. Quand les Déviants, leurs ennemis, réapparaissent, ils doivent se réunir et découvrir la vérité sur leur mission.',
    persos: [['Sersi', 'Gemma Chan'], ['Ikaris', 'Richard Madden'], ['Thena', 'Angelina Jolie'], ['Ajak', 'Salma Hayek'], ['Kingo', 'Kumail Nanjiani'], ['Gilgamesh', 'Ma Dong-seok'], ['Druig', 'Barry Keoghan'], ['Dane Whitman', 'Kit Harington']],
  },
  {
    id: 'spider-man-no-way-home', titre: 'Spider-Man: No Way Home', vo: 'Spider-Man: No Way Home', sortie: '2021-12-15', phase: 4, saga: 'spider-man',
    epoque: '2024', realisation: 'Jon Watts', duree: 148,
    wiki: 'Spider-Man: No Way Home', wikiFr: 'Spider-Man: No Way Home',
    resume: 'Le monde entier sait que Peter Parker est Spider-Man. Il demande au Docteur Strange un sort pour que tout le monde l’oublie, mais le sort tourne mal et ouvre le multivers : d’anciens méchants débarquent.',
    persos: [['Peter Parker / Spider-Man', 'Tom Holland'], ['Michelle « MJ » Jones', 'Zendaya'], ['Stephen Strange', 'Benedict Cumberbatch'], ['Ned Leeds', 'Jacob Batalon'], ['Norman Osborn / Le Bouffon vert', 'Willem Dafoe'], ['Otto Octavius / Docteur Octopus', 'Alfred Molina'], ['Electro', 'Jamie Foxx'], ['May Parker', 'Marisa Tomei']],
  },
  {
    id: 'doctor-strange-multiverse-of-madness', titre: 'Doctor Strange in the Multiverse of Madness', vo: 'Doctor Strange in the Multiverse of Madness', sortie: '2022-05-04', phase: 4, saga: 'doctor-strange',
    epoque: '2024', realisation: 'Sam Raimi', duree: 126,
    wiki: 'Doctor Strange in the Multiverse of Madness', wikiFr: 'Doctor Strange in the Multiverse of Madness',
    resume: 'Stephen Strange protège America Chavez, une adolescente capable de voyager entre les univers, poursuivie par une force redoutable. Il demande de l’aide à Wanda Maximoff… Un Marvel aux accents de film d’horreur.',
    persos: [['Stephen Strange', 'Benedict Cumberbatch'], ['Wanda Maximoff / La Sorcière rouge', 'Elizabeth Olsen'], ['America Chavez', 'Xochitl Gomez'], ['Wong', 'Benedict Wong'], ['Christine Palmer', 'Rachel McAdams'], ['Karl Mordo', 'Chiwetel Ejiofor']],
  },
  {
    id: 'thor-love-and-thunder', titre: 'Thor: Love and Thunder', vo: 'Thor: Love and Thunder', sortie: '2022-07-13', phase: 4, saga: 'thor',
    epoque: '2025', realisation: 'Taika Waititi', duree: 119,
    wiki: 'Thor: Love and Thunder', wikiFr: 'Thor: Love and Thunder',
    resume: 'Thor cherche le sens de sa vie quand Gorr, le Boucher des dieux, se met à tuer les divinités de l’univers. Il retrouve Valkyrie, Korg… et Jane Foster, qui manie désormais son ancien marteau.',
    persos: [['Thor', 'Chris Hemsworth'], ['Jane Foster / Mighty Thor', 'Natalie Portman'], ['Gorr le Boucher des dieux', 'Christian Bale'], ['Valkyrie', 'Tessa Thompson'], ['Korg', 'Taika Waititi'], ['Zeus', 'Russell Crowe']],
  },
  {
    id: 'black-panther-wakanda-forever', titre: 'Black Panther: Wakanda Forever', vo: 'Black Panther: Wakanda Forever', sortie: '2022-11-09', phase: 4, saga: 'black-panther',
    epoque: '2025', realisation: 'Ryan Coogler', duree: 161,
    wiki: 'Black Panther: Wakanda Forever', wikiFr: 'Black Panther: Wakanda Forever',
    resume: 'Le Wakanda pleure son roi T’Challa. Affaibli, le royaume doit faire face à Namor et à Talokan, une civilisation sous-marine aussi puissante que lui. Shuri, Ramonda et Okoye prennent la relève.',
    persos: [['Shuri', 'Letitia Wright'], ['Reine Ramonda', 'Angela Bassett'], ['Namor', 'Tenoch Huerta Mejía'], ['Okoye', 'Danai Gurira'], ['Nakia', 'Lupita Nyong’o'], ['M’Baku', 'Winston Duke'], ['Riri Williams', 'Dominique Thorne']],
  },

  // ---------------- Phase 5 ----------------
  {
    id: 'ant-man-quantumania', titre: 'Ant-Man et la Guêpe : Quantumania', vo: 'Ant-Man and the Wasp: Quantumania', sortie: '2023-02-15', phase: 5, saga: 'ant-man',
    epoque: '2026', realisation: 'Peyton Reed', duree: 125,
    wiki: 'Ant-Man and the Wasp: Quantumania', wikiFr: 'Ant-Man et la Guêpe : Quantumania',
    resume: 'Toute la famille de Scott Lang est aspirée dans le royaume quantique, un monde étrange où vit en exil Kang le Conquérant, un homme qui voyage dans le temps et menace tout le multivers.',
    persos: [['Scott Lang / Ant-Man', 'Paul Rudd'], ['Hope van Dyne / La Guêpe', 'Evangeline Lilly'], ['Kang le Conquérant', 'Jonathan Majors'], ['Cassie Lang', 'Kathryn Newton'], ['Janet van Dyne', 'Michelle Pfeiffer'], ['Hank Pym', 'Michael Douglas'], ['M.O.D.O.K.', 'Corey Stoll']],
  },
  {
    id: 'gardiens-de-la-galaxie-3', titre: 'Les Gardiens de la Galaxie Vol. 3', vo: 'Guardians of the Galaxy Vol. 3', sortie: '2023-05-03', phase: 5, saga: 'gardiens',
    epoque: '2026', realisation: 'James Gunn', duree: 150,
    wiki: 'Guardians of the Galaxy Vol. 3', wikiFr: 'Les Gardiens de la Galaxie Vol. 3',
    resume: 'Rocket est gravement blessé. Pour le sauver, les Gardiens partent affronter le Maître de l’évolution, le savant fou qui l’a créé. On découvre enfin le passé de Rocket. Le dernier tour de piste de l’équipe.',
    persos: [['Peter Quill / Star-Lord', 'Chris Pratt'], ['Rocket (voix)', 'Bradley Cooper'], ['Gamora', 'Zoe Saldaña'], ['Drax', 'Dave Bautista'], ['Nebula', 'Karen Gillan'], ['Mantis', 'Pom Klementieff'], ['Groot (voix)', 'Vin Diesel'], ['Le Maître de l’évolution', 'Chukwudi Iwuji'], ['Adam Warlock', 'Will Poulter']],
  },
  {
    id: 'the-marvels', titre: 'The Marvels', vo: 'The Marvels', sortie: '2023-11-08', phase: 5, saga: 'captain-marvel',
    epoque: '2026', realisation: 'Nia DaCosta', duree: 105,
    wiki: 'The Marvels', wikiFr: 'The Marvels',
    resume: 'Carol Danvers, Monica Rambeau et Kamala Khan (Miss Marvel) échangent de place dès qu’elles utilisent leurs pouvoirs. Obligées de faire équipe, elles affrontent Dar-Benn, une Kree qui veut se venger.',
    persos: [['Carol Danvers / Captain Marvel', 'Brie Larson'], ['Monica Rambeau', 'Teyonah Parris'], ['Kamala Khan / Miss Marvel', 'Iman Vellani'], ['Dar-Benn', 'Zawe Ashton'], ['Nick Fury', 'Samuel L. Jackson']],
  },
  {
    id: 'deadpool-et-wolverine', titre: 'Deadpool et Wolverine', vo: 'Deadpool & Wolverine', sortie: '2024-07-24', phase: 5, saga: 'deadpool',
    epoque: '2024 (Terre-10005 et hors du temps)', realisation: 'Shawn Levy', duree: 128,
    wiki: 'Deadpool & Wolverine', wikiFr: 'Deadpool et Wolverine',
    resume: 'Le Tribunal des variations anachroniques (TVA) menace l’univers de Deadpool. Pour le sauver, Wade Wilson va chercher une variante de Wolverine… pas vraiment ravie de faire équipe. Déconseillé aux jeunes enfants.',
    persos: [['Wade Wilson / Deadpool', 'Ryan Reynolds'], ['Logan / Wolverine', 'Hugh Jackman'], ['Cassandra Nova', 'Emma Corrin'], ['Mr. Paradox', 'Matthew Macfadyen'], ['Vanessa', 'Morena Baccarin'], ['Al l’aveugle', 'Leslie Uggams']],
  },
  {
    id: 'captain-america-brave-new-world', titre: 'Captain America: Brave New World', vo: 'Captain America: Brave New World', sortie: '2025-02-12', phase: 5, saga: 'captain-america',
    epoque: '2027', realisation: 'Julius Onah', duree: 118,
    wiki: 'Captain America: Brave New World', wikiFr: 'Captain America: Brave New World',
    resume: 'Sam Wilson porte désormais le bouclier de Captain America. Après un incident international à la Maison-Blanche, il enquête sur un complot qui vise le nouveau président des États-Unis, Thaddeus Ross.',
    persos: [['Sam Wilson / Captain America', 'Anthony Mackie'], ['Président Thaddeus Ross / Red Hulk', 'Harrison Ford'], ['Joaquin Torres / Le Faucon', 'Danny Ramirez'], ['Isaiah Bradley', 'Carl Lumbly'], ['Ruth Bat-Seraph', 'Shira Haas'], ['Samuel Sterns / Le Leader', 'Tim Blake Nelson']],
  },
  {
    id: 'thunderbolts', titre: 'Thunderbolts*', vo: 'Thunderbolts*', sortie: '2025-04-30', phase: 5, saga: 'thunderbolts',
    epoque: '2027', realisation: 'Jake Schreier', duree: 127,
    wiki: 'Thunderbolts*', wikiFr: 'Thunderbolts*',
    resume: 'Piégés par Valentina Allegra de Fontaine, des anti-héros abîmés par la vie (Yelena, Bucky, Red Guardian, U.S. Agent…) se retrouvent à devoir travailler ensemble face à une menace qui les dépasse : Bob.',
    persos: [['Yelena Belova', 'Florence Pugh'], ['Bucky Barnes', 'Sebastian Stan'], ['Alexeï Shostakov / Red Guardian', 'David Harbour'], ['John Walker / U.S. Agent', 'Wyatt Russell'], ['Ava Starr / Ghost', 'Hannah John-Kamen'], ['Bob / Sentry', 'Lewis Pullman'], ['Valentina Allegra de Fontaine', 'Julia Louis-Dreyfus']],
  },

  // ---------------- Phase 6 ----------------
  {
    id: 'les-4-fantastiques-premiers-pas', titre: 'Les Quatre Fantastiques : Premiers pas', vo: 'The Fantastic Four: First Steps', sortie: '2025-07-23', phase: 6, saga: 'fantastiques',
    epoque: '1964 (Terre-828)', realisation: 'Matt Shakman', duree: 115,
    wiki: 'The Fantastic Four: First Steps', wikiFr: 'Les Quatre Fantastiques : Premiers pas',
    resume: 'Dans un monde rétro-futuriste inspiré des années 60, la famille des Quatre Fantastiques protège la Terre. Alors que Sue attend un bébé, Galactus, dévoreur de planètes, et son héraut le Surfer d’argent arrivent.',
    persos: [['Reed Richards / Mister Fantastic', 'Pedro Pascal'], ['Sue Storm / La Femme invisible', 'Vanessa Kirby'], ['Johnny Storm / La Torche humaine', 'Joseph Quinn'], ['Ben Grimm / La Chose', 'Ebon Moss-Bachrach'], ['Shalla-Bal / Le Surfer d’argent', 'Julia Garner'], ['Galactus', 'Ralph Ineson']],
  },
  {
    id: 'spider-man-brand-new-day', titre: 'Spider-Man: Brand New Day', vo: 'Spider-Man: Brand New Day', sortie: '2026-07-29', phase: 6, saga: 'spider-man',
    epoque: '2028', realisation: 'Destin Daniel Cretton', duree: null,
    wiki: 'Spider-Man: Brand New Day', wikiFr: 'Spider-Man: Brand New Day',
    resume: 'Depuis que le monde l’a oublié, Peter Parker vit seul et se consacre entièrement à son rôle de Spider-Man, dans les rues de New York. Une nouvelle vie… et de nouvelles menaces.',
    persos: [['Peter Parker / Spider-Man', 'Tom Holland'], ['Michelle « MJ » Jones', 'Zendaya'], ['Ned Leeds', 'Jacob Batalon'], ['Bruce Banner / Hulk', 'Mark Ruffalo'], ['Frank Castle / Le Punisher', 'Jon Bernthal'], ['Mac Gargan / Le Scorpion', 'Michael Mando']],
  },
  {
    id: 'avengers-doomsday', titre: 'Avengers: Doomsday', vo: 'Avengers: Doomsday', sortie: '2026-12-16', phase: 6, saga: 'avengers',
    epoque: '2028', realisation: 'Anthony et Joe Russo', duree: null,
    wiki: 'Avengers: Doomsday', wikiFr: 'Avengers: Doomsday',
    resume: 'Le multivers est en danger et un ennemi redoutable se dresse : Victor von Fatalis, alias Docteur Fatalis. Avengers, Quatre Fantastiques, Thunderbolts et X-Men doivent unir leurs forces.',
    persos: [['Victor von Fatalis / Docteur Fatalis', 'Robert Downey Jr.'], ['Thor', 'Chris Hemsworth'], ['Sam Wilson / Captain America', 'Anthony Mackie'], ['Steve Rogers', 'Chris Evans'], ['Reed Richards / Mister Fantastic', 'Pedro Pascal'], ['Shuri / Black Panther', 'Letitia Wright'], ['Charles Xavier / Professeur X', 'Patrick Stewart'], ['Loki', 'Tom Hiddleston']],
  },
  {
    id: 'avengers-secret-wars', titre: 'Avengers: Secret Wars', vo: 'Avengers: Secret Wars', sortie: '2027-12-15', phase: 6, saga: 'avengers',
    epoque: 'Pas encore connu', realisation: 'Anthony et Joe Russo', duree: null,
    wiki: 'Avengers: Secret Wars', wikiFr: 'Avengers: Secret Wars',
    resume: 'Le grand final de la Saga du Multivers, qui fait suite à Avengers: Doomsday. L’histoire est encore gardée secrète.',
    persos: [],
  },

  // ---------------- Séries (Disney+) ----------------
  {
    id: 'serie-wandavision', type: 'serie', titre: 'WandaVision', vo: 'WandaVision', sortie: '2021-01-15', phase: 4, saga: 'wandavision',
    epoque: '2023', realisation: 'Jac Schaeffer (création), Matt Shakman', saisons: 1, episodes: 9,
    wiki: 'WandaVision', wikiFr: 'WandaVision',
    resume: 'Wanda et Vision mènent une vie de couple parfaite dans la petite ville de Westview, façon sitcom qui change d’époque à chaque épisode. Mais Vision est mort dans Infinity War… Que se passe-t-il vraiment à Westview ?',
    persos: [['Wanda Maximoff', 'Elizabeth Olsen'], ['Vision', 'Paul Bettany'], ['Agatha Harkness', 'Kathryn Hahn'], ['Monica Rambeau', 'Teyonah Parris'], ['Jimmy Woo', 'Randall Park'], ['Darcy Lewis', 'Kat Dennings']],
  },
  {
    id: 'serie-falcon-et-le-soldat-de-l-hiver', type: 'serie', titre: 'Falcon et le Soldat de l’hiver', vo: 'The Falcon and the Winter Soldier', sortie: '2021-03-19', phase: 4, saga: 'captain-america',
    epoque: '2024', realisation: 'Malcolm Spellman (création), Kari Skogland', saisons: 1, episodes: 6,
    wiki: 'The Falcon and the Winter Soldier', wikiFr: 'Falcon et le Soldat de l\'hiver',
    resume: 'Sam Wilson a reçu le bouclier de Steve Rogers mais n’ose pas devenir Captain America. Avec Bucky, il affronte les Flag Smashers, pendant que le gouvernement choisit son propre Captain America : John Walker.',
    persos: [['Sam Wilson / Le Faucon', 'Anthony Mackie'], ['Bucky Barnes / Le Soldat de l’hiver', 'Sebastian Stan'], ['Helmut Zemo', 'Daniel Brühl'], ['John Walker', 'Wyatt Russell'], ['Karli Morgenthau', 'Erin Kellyman'], ['Sharon Carter', 'Emily VanCamp'], ['Isaiah Bradley', 'Carl Lumbly'], ['Valentina Allegra de Fontaine', 'Julia Louis-Dreyfus']],
  },
  {
    id: 'serie-loki', type: 'serie', titre: 'Loki', vo: 'Loki', sortie: '2021-06-09', phase: 4, saga: 'loki',
    epoque: 'Hors de l’espace-temps', realisation: 'Michael Waldron (création), Kate Herron, Justin Benson et Aaron Moorhead', saisons: 2, episodes: 12,
    wiki: 'Loki (TV series)', wikiFr: 'Loki (série télévisée)',
    resume: 'Pendant Avengers: Endgame, un Loki de 2012 s’enfuit avec le Tesseract… et se fait arrêter par le TVA, la police qui surveille le fil du temps. Il doit l’aider à traquer une autre version de lui-même. La série qui ouvre le multivers (saison 1 en 2021, saison 2 en octobre 2023).',
    persos: [['Loki', 'Tom Hiddleston'], ['Mobius', 'Owen Wilson'], ['Sylvie', 'Sophia Di Martino'], ['Ravonna Renslayer', 'Gugu Mbatha-Raw'], ['Hunter B-15', 'Wunmi Mosaku'], ['Ouroboros « O.B. »', 'Ke Huy Quan'], ['Celui qui demeure', 'Jonathan Majors']],
  },
  {
    id: 'serie-hawkeye', type: 'serie', titre: 'Hawkeye', vo: 'Hawkeye', sortie: '2021-11-24', phase: 4, saga: 'hawkeye',
    epoque: '2024', realisation: 'Jonathan Igla (création), Rhys Thomas, Bert & Bertie', saisons: 1, episodes: 6,
    wiki: 'Hawkeye (2021 TV series)', wikiFr: 'Hawkeye (série télévisée)',
    resume: 'À Noël, à New York, Clint Barton veut juste rentrer fêter Noël en famille. Mais Kate Bishop, jeune archère qui l’admire, réveille malgré elle son passé de Ronin… et attire des ennemis redoutables.',
    persos: [['Clint Barton / Hawkeye', 'Jeremy Renner'], ['Kate Bishop', 'Hailee Steinfeld'], ['Yelena Belova', 'Florence Pugh'], ['Maya Lopez', 'Alaqua Cox'], ['Wilson Fisk / Le Caïd', 'Vincent D’Onofrio'], ['Eleanor Bishop', 'Vera Farmiga']],
  },
  {
    id: 'serie-miss-marvel', type: 'serie', titre: 'Miss Marvel', vo: 'Ms. Marvel', sortie: '2022-06-08', phase: 4, saga: 'captain-marvel',
    epoque: '2025', realisation: 'Bisha K. Ali (création), Adil El Arbi et Bilall Fallah', saisons: 1, episodes: 6,
    wiki: 'Ms. Marvel (TV series)', wikiFr: 'Miss Marvel (série télévisée)',
    resume: 'Kamala Khan, lycéenne de Jersey City, est la plus grande fan de Captain Marvel. Un bracelet de famille lui donne des pouvoirs… liés à des secrets sur ses origines. Elle rejoint ensuite son idole dans The Marvels.',
    persos: [['Kamala Khan / Miss Marvel', 'Iman Vellani'], ['Bruno Carrelli', 'Matt Lintz'], ['Nakia Bahadir', 'Yasmeen Fletcher'], ['Muneeba Khan', 'Zenobia Shroff'], ['Kamran', 'Rish Shah'], ['Najma', 'Nimra Bucha']],
  },
  {
    id: 'serie-daredevil-born-again', type: 'serie', titre: 'Daredevil: Born Again', vo: 'Daredevil: Born Again', sortie: '2025-03-04', phase: 5, saga: 'daredevil',
    epoque: '2026 – 2028', realisation: 'Dario Scardapane (showrunner), Michael Cuesta, Justin Benson et Aaron Moorhead', saisons: 2, episodes: 17,
    wiki: 'Daredevil: Born Again', wikiFr: 'Daredevil: Born Again',
    resume: 'Matt Murdock, avocat aveugle et justicier masqué de Hell’s Kitchen, voit son vieil ennemi Wilson Fisk, le Caïd, devenir maire de New York. Saison 2 en mars 2026 ; une saison 3 est annoncée pour 2027.',
    persos: [['Matt Murdock / Daredevil', 'Charlie Cox'], ['Wilson Fisk / Le Caïd', 'Vincent D’Onofrio'], ['Frank Castle / Le Punisher', 'Jon Bernthal'], ['Karen Page', 'Deborah Ann Woll'], ['Foggy Nelson', 'Elden Henson'], ['Vanessa Fisk', 'Ayelet Zurer'], ['Benjamin Poindexter / Bullseye', 'Wilson Bethel']],
  },

  // ---------------- Hors MCU (Fox, Sony, Universal…) ----------------
  // lien : ce qui relie le film au MCU (souvent via le multivers)
  {
    id: 'hors-blade', type: 'hors-mcu', titre: 'Blade', vo: 'Blade', sortie: '1998-11-18', saga: 'blade', studio: 'New Line Cinema',
    epoque: '1998', realisation: 'Stephen Norrington', duree: 120,
    wiki: 'Blade (film)', wikiFr: 'Blade (film, 1998)',
    resume: 'Mi-homme mi-vampire, Blade chasse les vampires qui vivent cachés parmi les humains, dont l’ambitieux Deacon Frost.',
    lien: 'Wesley Snipes reprend le rôle de Blade dans Deadpool et Wolverine.',
    persos: [['Blade', 'Wesley Snipes'], ['Deacon Frost', 'Stephen Dorff'], ['Abraham Whistler', 'Kris Kristofferson'], ['Karen Jenson', 'N’Bushe Wright']],
  },
  {
    id: 'hors-blade-2', type: 'hors-mcu', titre: 'Blade 2', vo: 'Blade II', sortie: '2002-06-19', saga: 'blade', studio: 'New Line Cinema',
    epoque: '2002', realisation: 'Guillermo del Toro', duree: 117,
    wiki: 'Blade II', wikiFr: 'Blade 2',
    resume: 'Blade doit s’allier aux vampires qu’il pourchasse pour affronter les Faucheurs, une nouvelle race de monstres qui se nourrit aussi des vampires.',
    lien: 'Le Blade de Wesley Snipes revient dans Deadpool et Wolverine.',
    persos: [['Blade', 'Wesley Snipes'], ['Abraham Whistler', 'Kris Kristofferson'], ['Nyssa', 'Leonor Varela'], ['Reinhardt', 'Ron Perlman'], ['Nomak', 'Luke Goss']],
  },
  {
    id: 'hors-blade-trinity', type: 'hors-mcu', titre: 'Blade: Trinity', vo: 'Blade: Trinity', sortie: '2004-12-08', saga: 'blade', studio: 'New Line Cinema',
    epoque: '2004', realisation: 'David S. Goyer', duree: 113,
    wiki: 'Blade: Trinity', wikiFr: 'Blade: Trinity',
    resume: 'Accusé de meurtre, Blade fait équipe avec les Nightstalkers pour affronter Dracula, réveillé par les vampires.',
    lien: 'Le Blade de Wesley Snipes revient dans Deadpool et Wolverine.',
    persos: [['Blade', 'Wesley Snipes'], ['Abigail Whistler', 'Jessica Biel'], ['Hannibal King', 'Ryan Reynolds'], ['Drake (Dracula)', 'Dominic Purcell']],
  },
  {
    id: 'hors-x-men', type: 'hors-mcu', titre: 'X-Men', vo: 'X-Men', sortie: '2000-08-16', saga: 'x-men', studio: '20th Century Fox',
    epoque: 'Univers des X-Men de la Fox', realisation: 'Bryan Singer', duree: 104,
    wiki: 'X-Men (film)', wikiFr: 'X-Men (film)',
    resume: 'Malicia et Wolverine rejoignent l’école du professeur Xavier, où les X-Men protègent un monde qui a peur des mutants, face à Magnéto et sa Confrérie.',
    lien: 'Plusieurs X-Men de cette saga (Patrick Stewart, Ian McKellen, James Marsden…) sont annoncés dans Avengers: Doomsday.',
    persos: [['Logan / Wolverine', 'Hugh Jackman'], ['Charles Xavier / Professeur X', 'Patrick Stewart'], ['Erik Lehnsherr / Magnéto', 'Ian McKellen'], ['Jean Grey', 'Famke Janssen'], ['Scott Summers / Cyclope', 'James Marsden'], ['Malicia', 'Anna Paquin'], ['Tornade', 'Halle Berry']],
  },
  {
    id: 'hors-x-men-2', type: 'hors-mcu', titre: 'X-Men 2', vo: 'X2', sortie: '2003-04-30', saga: 'x-men', studio: '20th Century Fox',
    epoque: 'Univers des X-Men de la Fox', realisation: 'Bryan Singer', duree: 133,
    wiki: 'X2 (film)', wikiFr: 'X-Men 2',
    resume: 'Le colonel Stryker attaque l’école de Xavier. X-Men et Magnéto doivent s’allier, pendant que Wolverine découvre des pans de son passé.',
    lien: 'Les X-Men de cette saga sont annoncés dans Avengers: Doomsday.',
    persos: [['Logan / Wolverine', 'Hugh Jackman'], ['Charles Xavier', 'Patrick Stewart'], ['Magnéto', 'Ian McKellen'], ['Jean Grey', 'Famke Janssen'], ['Diablo', 'Alan Cumming'], ['William Stryker', 'Brian Cox'], ['Mystique', 'Rebecca Romijn']],
  },
  {
    id: 'hors-hulk', type: 'hors-mcu', titre: 'Hulk', vo: 'Hulk', sortie: '2003-07-02', saga: 'hulk', studio: 'Universal Pictures',
    epoque: '2003', realisation: 'Ang Lee', duree: 138,
    wiki: 'Hulk (film)', wikiFr: 'Hulk (film)',
    resume: 'Exposé à des radiations dans son laboratoire, le scientifique Bruce Banner se transforme en géant vert dès qu’il est en colère. Un film d’auteur qui fouille aussi sa relation avec son père.',
    lien: 'Aucun lien direct : c’est la première version de Hulk au cinéma, remplacée par L’Incroyable Hulk (2008), qui ouvre le MCU.',
    persos: [['Bruce Banner / Hulk', 'Eric Bana'], ['Betty Ross', 'Jennifer Connelly'], ['Général Ross', 'Sam Elliott'], ['David Banner', 'Nick Nolte'], ['Glenn Talbot', 'Josh Lucas']],
  },
  {
    id: 'hors-spider-man', type: 'hors-mcu', titre: 'Spider-Man', vo: 'Spider-Man', sortie: '2002-06-12', saga: 'spider-man', studio: 'Columbia Pictures (Sony)',
    epoque: 'Univers de Sam Raimi', realisation: 'Sam Raimi', duree: 121,
    wiki: 'Spider-Man (2002 film)', wikiFr: 'Spider-Man (film)',
    resume: 'Mordu par une araignée génétiquement modifiée, le lycéen Peter Parker obtient des super-pouvoirs… et apprend qu’un grand pouvoir implique de grandes responsabilités face au Bouffon vert.',
    lien: 'Le Bouffon vert de Willem Dafoe et le Peter Parker de Tobey Maguire reviennent dans Spider-Man: No Way Home.',
    persos: [['Peter Parker / Spider-Man', 'Tobey Maguire'], ['Norman Osborn / Le Bouffon vert', 'Willem Dafoe'], ['Mary Jane Watson', 'Kirsten Dunst'], ['Harry Osborn', 'James Franco'], ['J. Jonah Jameson', 'J. K. Simmons']],
  },
  {
    id: 'hors-spider-man-2', type: 'hors-mcu', titre: 'Spider-Man 2', vo: 'Spider-Man 2', sortie: '2004-07-14', saga: 'spider-man', studio: 'Columbia Pictures (Sony)',
    epoque: 'Univers de Sam Raimi', realisation: 'Sam Raimi', duree: 127,
    wiki: 'Spider-Man 2', wikiFr: 'Spider-Man 2',
    resume: 'Peter Parker n’arrive plus à concilier études, amour et vie de héros. Pendant ce temps, une expérience ratée transforme le docteur Otto Octavius en Docteur Octopus.',
    lien: 'Docteur Octopus (Alfred Molina) revient dans Spider-Man: No Way Home.',
    persos: [['Peter Parker / Spider-Man', 'Tobey Maguire'], ['Otto Octavius / Docteur Octopus', 'Alfred Molina'], ['Mary Jane Watson', 'Kirsten Dunst'], ['Harry Osborn', 'James Franco'], ['May Parker', 'Rosemary Harris']],
  },
  {
    id: 'hors-elektra', type: 'hors-mcu', titre: 'Elektra', vo: 'Elektra', sortie: '2005-03-09', saga: 'daredevil', studio: '20th Century Fox',
    epoque: '2005', realisation: 'Rob Bowman', duree: 97,
    wiki: 'Elektra (2005 film)', wikiFr: 'Elektra (film, 2005)',
    resume: 'Revenue d’entre les morts, l’assassin Elektra Natchios doit protéger une adolescente et son père de la Main, une organisation de ninjas.',
    lien: 'Jennifer Garner reprend le rôle d’Elektra dans Deadpool et Wolverine.',
    persos: [['Elektra Natchios', 'Jennifer Garner'], ['Mark Miller', 'Goran Višnjić'], ['Abby Miller', 'Kirsten Prout'], ['Stick', 'Terence Stamp']],
  },
  {
    id: 'hors-daredevil', type: 'hors-mcu', titre: 'Daredevil', vo: 'Daredevil', sortie: '2003-03-19', saga: 'daredevil', studio: '20th Century Fox',
    epoque: '2003', realisation: 'Mark Steven Johnson', duree: 99,
    wiki: 'Daredevil (film)', wikiFr: 'Daredevil (film)',
    resume: 'Aveugle depuis l’enfance mais doté de sens surdéveloppés, l’avocat Matt Murdock devient la nuit Daredevil, justicier de Hell’s Kitchen, face au Caïd et à Bullseye.',
    lien: 'Elektra (Jennifer Garner) revient dans Deadpool et Wolverine. Daredevil, lui, a été repris par le MCU avec Charlie Cox.',
    persos: [['Matt Murdock / Daredevil', 'Ben Affleck'], ['Elektra Natchios', 'Jennifer Garner'], ['Wilson Fisk / Le Caïd', 'Michael Clarke Duncan'], ['Bullseye', 'Colin Farrell']],
  },
  {
    id: 'hors-quatre-fantastiques-2005', type: 'hors-mcu', titre: 'Les Quatre Fantastiques', vo: 'Fantastic Four', sortie: '2005-07-20', saga: 'fantastiques', studio: '20th Century Fox',
    epoque: '2005', realisation: 'Tim Story', duree: 105,
    wiki: 'Fantastic Four (2005 film)', wikiFr: 'Les Quatre Fantastiques (film, 2005)',
    resume: 'Quatre astronautes touchés par un nuage cosmique gagnent chacun un pouvoir. Ils deviennent les Quatre Fantastiques face à Victor von Fatalis, touché lui aussi.',
    lien: 'Chris Evans y joue Johnny Storm, la Torche humaine, rôle qu’il reprend dans Deadpool et Wolverine.',
    persos: [['Reed Richards', 'Ioan Gruffudd'], ['Sue Storm', 'Jessica Alba'], ['Johnny Storm / La Torche humaine', 'Chris Evans'], ['Ben Grimm / La Chose', 'Michael Chiklis'], ['Victor von Fatalis', 'Julian McMahon']],
  },
  {
    id: 'hors-x-men-affrontement-final', type: 'hors-mcu', titre: 'X-Men : L’Affrontement final', vo: 'X-Men: The Last Stand', sortie: '2006-05-24', saga: 'x-men', studio: '20th Century Fox',
    epoque: 'Univers des X-Men de la Fox', realisation: 'Brett Ratner', duree: 104,
    wiki: 'X-Men: The Last Stand', wikiFr: 'X-Men : L\'Affrontement final',
    resume: 'Un « remède » capable de supprimer les pouvoirs mutants divise les mutants, et Jean Grey revient, transformée en Phénix.',
    lien: 'Le Fauve de Kelsey Grammer apparaît dans la scène après le générique de The Marvels.',
    persos: [['Logan / Wolverine', 'Hugh Jackman'], ['Jean Grey / Phénix', 'Famke Janssen'], ['Magnéto', 'Ian McKellen'], ['Charles Xavier', 'Patrick Stewart'], ['Hank McCoy / Le Fauve', 'Kelsey Grammer'], ['Tornade', 'Halle Berry']],
  },
  {
    id: 'hors-spider-man-3', type: 'hors-mcu', titre: 'Spider-Man 3', vo: 'Spider-Man 3', sortie: '2007-05-01', saga: 'spider-man', studio: 'Columbia Pictures (Sony)',
    epoque: 'Univers de Sam Raimi', realisation: 'Sam Raimi', duree: 139,
    wiki: 'Spider-Man 3', wikiFr: 'Spider-Man 3',
    resume: 'Un symbiote extraterrestre noir s’accroche à Peter Parker et réveille son côté sombre, pendant qu’il affronte l’Homme-sable et son ami Harry.',
    lien: 'Le Peter Parker de Tobey Maguire et l’Homme-sable reviennent dans Spider-Man: No Way Home.',
    persos: [['Peter Parker / Spider-Man', 'Tobey Maguire'], ['Mary Jane Watson', 'Kirsten Dunst'], ['Harry Osborn', 'James Franco'], ['Flint Marko / L’Homme-sable', 'Thomas Haden Church'], ['Eddie Brock / Venom', 'Topher Grace']],
  },
  {
    id: 'hors-quatre-fantastiques-surfer', type: 'hors-mcu', titre: 'Les Quatre Fantastiques et le Surfer d’argent', vo: 'Fantastic Four: Rise of the Silver Surfer', sortie: '2007-08-08', saga: 'fantastiques', studio: '20th Century Fox',
    epoque: '2007', realisation: 'Tim Story', duree: 92,
    wiki: 'Fantastic Four: Rise of the Silver Surfer', wikiFr: 'Les Quatre Fantastiques et le Surfer d\'argent',
    resume: 'Alors que Reed et Sue préparent leur mariage, le Surfer d’argent arrive sur Terre, annonçant l’arrivée de Galactus, dévoreur de planètes.',
    lien: 'La Torche humaine de Chris Evans revient dans Deadpool et Wolverine.',
    persos: [['Reed Richards', 'Ioan Gruffudd'], ['Sue Storm', 'Jessica Alba'], ['Johnny Storm', 'Chris Evans'], ['Ben Grimm', 'Michael Chiklis'], ['Le Surfer d’argent', 'Doug Jones (voix : Laurence Fishburne)']],
  },
  {
    id: 'hors-x-men-origins-wolverine', type: 'hors-mcu', titre: 'X-Men Origins: Wolverine', vo: 'X-Men Origins: Wolverine', sortie: '2009-04-29', saga: 'x-men', studio: '20th Century Fox',
    epoque: '1845 – 1979', realisation: 'Gavin Hood', duree: 107,
    wiki: 'X-Men Origins: Wolverine', wikiFr: 'X-Men Origins: Wolverine',
    resume: 'Les origines de Logan : son enfance au XIXᵉ siècle, ses guerres aux côtés de son frère Victor, et le programme Weapon X qui recouvre son squelette d’adamantium.',
    lien: 'La toute première apparition de Ryan Reynolds en Deadpool, dont Deadpool et Wolverine se moque volontiers.',
    persos: [['Logan / Wolverine', 'Hugh Jackman'], ['Victor Creed / Dents-de-sabre', 'Liev Schreiber'], ['William Stryker', 'Danny Huston'], ['Wade Wilson', 'Ryan Reynolds'], ['Gambit', 'Taylor Kitsch']],
  },
  {
    id: 'hors-x-men-commencement', type: 'hors-mcu', titre: 'X-Men : Le Commencement', vo: 'X-Men: First Class', sortie: '2011-06-01', saga: 'x-men', studio: '20th Century Fox',
    epoque: '1962', realisation: 'Matthew Vaughn', duree: 131,
    wiki: 'X-Men: First Class', wikiFr: 'X-Men : Le Commencement',
    resume: 'Dans les années 60, en pleine crise des missiles de Cuba, le jeune Charles Xavier et Erik Lehnsherr réunissent les premiers X-Men… avant que leurs chemins se séparent.',
    lien: 'Pas de lien direct ; c’est le début de la « jeune » génération des X-Men de la Fox.',
    persos: [['Charles Xavier', 'James McAvoy'], ['Erik Lehnsherr / Magnéto', 'Michael Fassbender'], ['Raven / Mystique', 'Jennifer Lawrence'], ['Hank McCoy / Le Fauve', 'Nicholas Hoult'], ['Sebastian Shaw', 'Kevin Bacon']],
  },
  {
    id: 'hors-amazing-spider-man', type: 'hors-mcu', titre: 'The Amazing Spider-Man', vo: 'The Amazing Spider-Man', sortie: '2012-07-04', saga: 'spider-man', studio: 'Columbia Pictures (Sony)',
    epoque: 'Univers de Marc Webb', realisation: 'Marc Webb', duree: 136,
    wiki: 'The Amazing Spider-Man (2012 film)', wikiFr: 'The Amazing Spider-Man (film)',
    resume: 'Peter Parker enquête sur la disparition de ses parents et devient Spider-Man, tandis que le docteur Curt Connors se transforme en Lézard.',
    lien: 'Le Lézard (Rhys Ifans) et le Peter Parker d’Andrew Garfield reviennent dans Spider-Man: No Way Home.',
    persos: [['Peter Parker / Spider-Man', 'Andrew Garfield'], ['Gwen Stacy', 'Emma Stone'], ['Curt Connors / Le Lézard', 'Rhys Ifans'], ['Capitaine Stacy', 'Denis Leary'], ['May Parker', 'Sally Field']],
  },
  {
    id: 'hors-wolverine-combat-immortel', type: 'hors-mcu', titre: 'Wolverine : Le Combat de l’immortel', vo: 'The Wolverine', sortie: '2013-07-24', saga: 'x-men', studio: '20th Century Fox',
    epoque: 'Univers des X-Men de la Fox', realisation: 'James Mangold', duree: 126,
    wiki: 'The Wolverine (film)', wikiFr: 'Wolverine : Le Combat de l\'immortel',
    resume: 'Rongé par la mort de Jean Grey, Logan part au Japon, où un vieil homme qu’il a sauvé pendant la guerre lui propose de le débarrasser de son immortalité.',
    lien: 'Pas de lien direct avec le MCU.',
    persos: [['Logan / Wolverine', 'Hugh Jackman'], ['Mariko Yashida', 'Tao Okamoto'], ['Yukio', 'Rila Fukushima'], ['Vipère', 'Svetlana Khodchenkova']],
  },
  {
    id: 'hors-amazing-spider-man-2', type: 'hors-mcu', titre: 'The Amazing Spider-Man : Le Destin d’un héros', vo: 'The Amazing Spider-Man 2', sortie: '2014-04-30', saga: 'spider-man', studio: 'Columbia Pictures (Sony)',
    epoque: 'Univers de Marc Webb', realisation: 'Marc Webb', duree: 141,
    wiki: 'The Amazing Spider-Man 2', wikiFr: 'The Amazing Spider-Man : Le Destin d\'un héros',
    resume: 'Peter Parker jongle entre Gwen Stacy et sa vie de héros, quand un employé d’Oscorp devient Electro et que son ami Harry Osborn change dangereusement.',
    lien: 'Electro (Jamie Foxx) et le Peter Parker d’Andrew Garfield reviennent dans Spider-Man: No Way Home.',
    persos: [['Peter Parker / Spider-Man', 'Andrew Garfield'], ['Gwen Stacy', 'Emma Stone'], ['Max Dillon / Electro', 'Jamie Foxx'], ['Harry Osborn', 'Dane DeHaan'], ['May Parker', 'Sally Field']],
  },
  {
    id: 'hors-x-men-days-of-future-past', type: 'hors-mcu', titre: 'X-Men: Days of Future Past', vo: 'X-Men: Days of Future Past', sortie: '2014-05-21', saga: 'x-men', studio: '20th Century Fox',
    epoque: '1973 / futur', realisation: 'Bryan Singer', duree: 131,
    wiki: 'X-Men: Days of Future Past', wikiFr: 'X-Men: Days of Future Past',
    resume: 'Dans un futur où les robots Sentinelles exterminent les mutants, Wolverine renvoie son esprit en 1973 pour changer l’histoire. Les deux générations d’X-Men se rejoignent.',
    lien: 'Les X-Men de cette saga sont annoncés dans Avengers: Doomsday.',
    persos: [['Logan / Wolverine', 'Hugh Jackman'], ['Charles Xavier (jeune / âgé)', 'James McAvoy / Patrick Stewart'], ['Magnéto (jeune / âgé)', 'Michael Fassbender / Ian McKellen'], ['Mystique', 'Jennifer Lawrence'], ['Bolivar Trask', 'Peter Dinklage'], ['Vif-Argent', 'Evan Peters']],
  },
  {
    id: 'hors-quatre-fantastiques-2015', type: 'hors-mcu', titre: 'Les 4 Fantastiques', vo: 'Fantastic Four', sortie: '2015-08-05', saga: 'fantastiques', studio: '20th Century Fox',
    epoque: '2015', realisation: 'Josh Trank', duree: 100,
    wiki: 'Fantastic Four (2015 film)', wikiFr: 'Les 4 Fantastiques (film, 2015)',
    resume: 'Quatre jeunes scientifiques se téléportent dans une autre dimension et en reviennent transformés. Une version plus sombre, très mal reçue à sa sortie.',
    lien: 'Pas de lien direct avec le MCU.',
    persos: [['Reed Richards', 'Miles Teller'], ['Sue Storm', 'Kate Mara'], ['Johnny Storm', 'Michael B. Jordan'], ['Ben Grimm', 'Jamie Bell'], ['Victor von Fatalis', 'Toby Kebbell']],
  },
  {
    id: 'hors-deadpool', type: 'hors-mcu', titre: 'Deadpool', vo: 'Deadpool', sortie: '2016-02-10', saga: 'deadpool', studio: '20th Century Fox',
    epoque: 'Univers des X-Men de la Fox', realisation: 'Tim Miller', duree: 108,
    wiki: 'Deadpool (film)', wikiFr: 'Deadpool (film)',
    resume: 'Atteint d’un cancer, l’ancien mercenaire Wade Wilson suit un traitement expérimental qui le rend quasi immortel… et défiguré. Devenu Deadpool, il traque l’homme qui lui a fait ça. Interdit aux moins de 12 ans, humour très cru.',
    lien: 'Deadpool et Wolverine en est la suite directe : ce Deadpool arrive dans le MCU.',
    persos: [['Wade Wilson / Deadpool', 'Ryan Reynolds'], ['Vanessa', 'Morena Baccarin'], ['Ajax', 'Ed Skrein'], ['Colossus (voix)', 'Stefan Kapičić'], ['Negasonic Teenage Warhead', 'Brianna Hildebrand'], ['Weasel', 'T. J. Miller']],
  },
  {
    id: 'hors-x-men-apocalypse', type: 'hors-mcu', titre: 'X-Men: Apocalypse', vo: 'X-Men: Apocalypse', sortie: '2016-05-18', saga: 'x-men', studio: '20th Century Fox',
    epoque: '1983', realisation: 'Bryan Singer', duree: 144,
    wiki: 'X-Men: Apocalypse', wikiFr: 'X-Men: Apocalypse',
    resume: 'En 1983, Apocalypse, premier et plus puissant des mutants, se réveille après des millénaires et veut détruire le monde. Les jeunes X-Men l’affrontent.',
    lien: 'Pas de lien direct avec le MCU.',
    persos: [['Charles Xavier', 'James McAvoy'], ['Magnéto', 'Michael Fassbender'], ['Mystique', 'Jennifer Lawrence'], ['Apocalypse', 'Oscar Isaac'], ['Jean Grey', 'Sophie Turner'], ['Cyclope', 'Tye Sheridan']],
  },
  {
    id: 'hors-logan', type: 'hors-mcu', titre: 'Logan', vo: 'Logan', sortie: '2017-03-01', saga: 'x-men', studio: '20th Century Fox',
    epoque: '2029', realisation: 'James Mangold', duree: 137,
    wiki: 'Logan (film)', wikiFr: 'Logan (film)',
    resume: 'En 2029, les mutants ont presque disparu. Logan, vieilli et usé, cache un Charles Xavier malade, jusqu’à l’arrivée de Laura, une jeune mutante traquée qui lui ressemble beaucoup. Film sombre et violent.',
    lien: 'Deadpool et Wolverine s’ouvre sur la tombe du Logan de ce film.',
    persos: [['Logan / Wolverine', 'Hugh Jackman'], ['Charles Xavier', 'Patrick Stewart'], ['Laura / X-23', 'Dafne Keen'], ['Donald Pierce', 'Boyd Holbrook'], ['Caliban', 'Stephen Merchant']],
  },
  {
    id: 'hors-deadpool-2', type: 'hors-mcu', titre: 'Deadpool 2', vo: 'Deadpool 2', sortie: '2018-05-16', saga: 'deadpool', studio: '20th Century Fox',
    epoque: 'Univers des X-Men de la Fox', realisation: 'David Leitch', duree: 119,
    wiki: 'Deadpool 2', wikiFr: 'Deadpool 2',
    resume: 'Deadpool monte une équipe, X-Force, pour protéger un jeune mutant de Cable, un soldat venu du futur. Toujours aussi déjanté (déconseillé aux enfants).',
    lien: 'Deadpool et Wolverine reprend ce Deadpool, sa bande et le TVA.',
    persos: [['Wade Wilson / Deadpool', 'Ryan Reynolds'], ['Cable', 'Josh Brolin'], ['Domino', 'Zazie Beetz'], ['Russell / Firefist', 'Julian Dennison'], ['Vanessa', 'Morena Baccarin']],
  },
  {
    id: 'hors-venom', type: 'hors-mcu', titre: 'Venom', vo: 'Venom', sortie: '2018-10-10', saga: 'sony-spider', studio: 'Columbia Pictures (Sony)',
    epoque: 'Univers Spider-Man de Sony', realisation: 'Ruben Fleischer', duree: 112,
    wiki: 'Venom (2018 film)', wikiFr: 'Venom (film, 2018)',
    resume: 'Le journaliste Eddie Brock est contaminé par un symbiote extraterrestre. Ensemble, ils deviennent Venom, un « protecteur » aussi drôle que violent.',
    lien: 'Pas encore de lien : il viendra avec la suite.',
    persos: [['Eddie Brock / Venom', 'Tom Hardy'], ['Anne Weying', 'Michelle Williams'], ['Carlton Drake / Riot', 'Riz Ahmed']],
  },
  {
    id: 'hors-spider-man-new-generation', type: 'hors-mcu', titre: 'Spider-Man: New Generation', vo: 'Spider-Man: Into the Spider-Verse', sortie: '2018-12-12', saga: 'spider-man', studio: 'Sony Pictures Animation',
    epoque: 'Spider-Verse (animation)', realisation: 'Bob Persichetti, Peter Ramsey, Rodney Rothman', duree: 117,
    wiki: 'Spider-Man: Into the Spider-Verse', wikiFr: 'Spider-Man: New Generation',
    resume: 'Miles Morales, ado de Brooklyn, devient Spider-Man au moment où le Caïd ouvre des portes vers d’autres univers… d’où débarquent d’autres Spider-Men. Un film d’animation (Oscar).',
    lien: 'Pas de lien direct avec le MCU, mais un multivers des araignées.',
    persos: [['Miles Morales / Spider-Man', 'Shameik Moore'], ['Peter B. Parker', 'Jake Johnson'], ['Gwen Stacy / Spider-Gwen', 'Hailee Steinfeld'], ['Wilson Fisk / Le Caïd', 'Liev Schreiber']],
  },
  {
    id: 'hors-x-men-dark-phoenix', type: 'hors-mcu', titre: 'X-Men: Dark Phoenix', vo: 'Dark Phoenix', sortie: '2019-06-05', saga: 'x-men', studio: '20th Century Fox',
    epoque: '1992', realisation: 'Simon Kinberg', duree: 113,
    wiki: 'Dark Phoenix (film)', wikiFr: 'X-Men: Dark Phoenix',
    resume: 'Lors d’une mission dans l’espace, Jean Grey absorbe une force cosmique qui la rend surpuissante et incontrôlable.',
    lien: 'Pas de lien direct avec le MCU.',
    persos: [['Jean Grey / Phénix', 'Sophie Turner'], ['Charles Xavier', 'James McAvoy'], ['Magnéto', 'Michael Fassbender'], ['Mystique', 'Jennifer Lawrence'], ['Vuk', 'Jessica Chastain']],
  },
  {
    id: 'hors-nouveaux-mutants', type: 'hors-mcu', titre: 'Les Nouveaux Mutants', vo: 'The New Mutants', sortie: '2020-08-26', saga: 'x-men', studio: '20th Century Studios',
    epoque: 'Univers des X-Men de la Fox', realisation: 'Josh Boone', duree: 94,
    wiki: 'The New Mutants (film)', wikiFr: 'Les Nouveaux Mutants (film)',
    resume: 'Cinq jeunes mutants sont retenus dans un hôpital isolé, où leurs pires peurs prennent vie. Un film de super-héros façon horreur.',
    lien: 'Pas de lien direct avec le MCU.',
    persos: [['Danielle Moonstar', 'Blu Hunt'], ['Illyana Raspoutine', 'Anya Taylor-Joy'], ['Rahne Sinclair', 'Maisie Williams'], ['Sam Guthrie', 'Charlie Heaton'], ['Dr Cecilia Reyes', 'Alice Braga']],
  },
  {
    id: 'hors-venom-carnage', type: 'hors-mcu', titre: 'Venom: Let There Be Carnage', vo: 'Venom: Let There Be Carnage', sortie: '2021-10-20', saga: 'sony-spider', studio: 'Columbia Pictures (Sony)',
    epoque: 'Univers Spider-Man de Sony', realisation: 'Andy Serkis', duree: 97,
    wiki: 'Venom: Let There Be Carnage', wikiFr: 'Venom: Let There Be Carnage',
    resume: 'Eddie et Venom se disputent comme un vieux couple, quand le tueur Cletus Kasady devient Carnage, un symbiote encore plus monstrueux.',
    lien: 'Dans la scène après le générique, Eddie et Venom sont projetés dans le MCU, juste avant No Way Home.',
    persos: [['Eddie Brock / Venom', 'Tom Hardy'], ['Cletus Kasady / Carnage', 'Woody Harrelson'], ['Frances Barrison / Shriek', 'Naomie Harris'], ['Anne Weying', 'Michelle Williams']],
  },
  {
    id: 'hors-morbius', type: 'hors-mcu', titre: 'Morbius', vo: 'Morbius', sortie: '2022-03-30', saga: 'sony-spider', studio: 'Columbia Pictures (Sony)',
    epoque: 'Univers Spider-Man de Sony', realisation: 'Daniel Espinosa', duree: 104,
    wiki: 'Morbius (film)', wikiFr: 'Morbius (film)',
    resume: 'Pour guérir d’une maladie du sang, le docteur Michael Morbius s’injecte de l’ADN de chauve-souris… et devient une sorte de vampire.',
    lien: 'Le Vautour de Michael Keaton (Spider-Man: Homecoming) atterrit dans cet univers après No Way Home.',
    persos: [['Michael Morbius', 'Jared Leto'], ['Milo', 'Matt Smith'], ['Martine Bancroft', 'Adria Arjona'], ['Adrian Toomes / Le Vautour', 'Michael Keaton']],
  },
  {
    id: 'hors-across-the-spider-verse', type: 'hors-mcu', titre: 'Spider-Man: Across the Spider-Verse', vo: 'Spider-Man: Across the Spider-Verse', sortie: '2023-05-31', saga: 'spider-man', studio: 'Sony Pictures Animation',
    epoque: 'Spider-Verse (animation)', realisation: 'Joaquim Dos Santos, Kemp Powers, Justin K. Thompson', duree: 141,
    wiki: 'Spider-Man: Across the Spider-Verse', wikiFr: 'Spider-Man: Across the Spider-Verse',
    resume: 'Miles Morales retrouve Gwen et découvre la Spider-Society, une armée de Spider-Men de tout le multivers, dirigée par Miguel O’Hara. Suite en 2027.',
    lien: 'Clins d’œil au MCU : on y voit le Rôdeur de Spider-Man: Homecoming et on évoque les événements de No Way Home.',
    persos: [['Miles Morales / Spider-Man', 'Shameik Moore'], ['Gwen Stacy / Spider-Woman', 'Hailee Steinfeld'], ['Miguel O’Hara / Spider-Man 2099', 'Oscar Isaac'], ['Peter B. Parker', 'Jake Johnson'], ['La Tache', 'Jason Schwartzman']],
  },
  {
    id: 'hors-madame-web', type: 'hors-mcu', titre: 'Madame Web', vo: 'Madame Web', sortie: '2024-02-14', saga: 'sony-spider', studio: 'Columbia Pictures (Sony)',
    epoque: '2003', realisation: 'S. J. Clarkson', duree: 116,
    wiki: 'Madame Web (film)', wikiFr: 'Madame Web (film)',
    resume: 'Ambulancière à New York, Cassandra Webb commence à voir l’avenir. Elle protège trois jeunes femmes traquées par un homme aux pouvoirs d’araignée.',
    lien: 'Pas de lien direct avec le MCU.',
    persos: [['Cassandra Webb', 'Dakota Johnson'], ['Julia Cornwall', 'Sydney Sweeney'], ['Mattie Franklin', 'Celeste O’Connor'], ['Anya Corazón', 'Isabela Merced'], ['Ben Parker', 'Adam Scott']],
  },
  {
    id: 'hors-venom-last-dance', type: 'hors-mcu', titre: 'Venom: The Last Dance', vo: 'Venom: The Last Dance', sortie: '2024-10-30', saga: 'sony-spider', studio: 'Columbia Pictures (Sony)',
    epoque: 'Univers Spider-Man de Sony', realisation: 'Kelly Marcel', duree: 109,
    wiki: 'Venom: The Last Dance', wikiFr: 'Venom: The Last Dance',
    resume: 'Renvoyés dans leur univers après No Way Home, Eddie et Venom sont en cavale, traqués à la fois par l’armée et par les créatures de Knull, le créateur des symbiotes.',
    lien: 'Commence juste après le passage de Venom dans le MCU (Venom 2 et No Way Home).',
    persos: [['Eddie Brock / Venom', 'Tom Hardy'], ['Rex Strickland', 'Chiwetel Ejiofor'], ['Dr Teddy Paine', 'Juno Temple'], ['Knull', 'Andy Serkis']],
  },
  {
    id: 'hors-kraven', type: 'hors-mcu', titre: 'Kraven the Hunter', vo: 'Kraven the Hunter', sortie: '2024-12-18', saga: 'sony-spider', studio: 'Columbia Pictures (Sony)',
    epoque: 'Univers Spider-Man de Sony', realisation: 'J. C. Chandor', duree: 127,
    wiki: 'Kraven the Hunter (film)', wikiFr: 'Kraven le chasseur',
    resume: 'Fils d’un mafieux russe, Sergei Kravinoff gagne des pouvoirs après une attaque de lion et devient le plus grand chasseur du monde.',
    lien: 'Pas de lien direct avec le MCU (dernier film de l’univers Spider-Man de Sony).',
    persos: [['Sergei Kravinoff / Kraven', 'Aaron Taylor-Johnson'], ['Nikolai Kravinoff', 'Russell Crowe'], ['Calypso', 'Ariana DeBose'], ['Dmitri / Le Caméléon', 'Fred Hechinger'], ['Aleksei Sytsevich / Le Rhino', 'Alessandro Nivola']],
  },
]

// Ordre de l'histoire (tableaux « Chronologie filmique » et « Chronologie télévisuelle » de Wikipédia,
// séries intercalées d'après l'année où elles se passent)
export const ORDRE_CHRONO = [
  'captain-america-first-avenger', 'captain-marvel', 'iron-man', 'iron-man-2', 'incroyable-hulk', 'thor', 'avengers',
  'thor-monde-des-tenebres', 'iron-man-3', 'captain-america-soldat-de-l-hiver', 'gardiens-de-la-galaxie', 'gardiens-de-la-galaxie-2',
  'avengers-ere-d-ultron', 'ant-man', 'captain-america-civil-war', 'black-panther', 'black-widow', 'spider-man-homecoming',
  'doctor-strange', 'thor-ragnarok', 'ant-man-et-la-guepe', 'avengers-infinity-war', 'avengers-endgame',
  'les-4-fantastiques-premiers-pas', 'deadpool-et-wolverine', 'serie-loki',
  'serie-wandavision', 'serie-falcon-et-le-soldat-de-l-hiver',
  'les-eternels', 'shang-chi', 'spider-man-far-from-home', 'spider-man-no-way-home', 'serie-hawkeye',
  'doctor-strange-multiverse-of-madness', 'black-panther-wakanda-forever', 'thor-love-and-thunder', 'serie-miss-marvel',
  'ant-man-quantumania', 'gardiens-de-la-galaxie-3', 'the-marvels', 'captain-america-brave-new-world', 'thunderbolts',
  'serie-daredevil-born-again', 'spider-man-brand-new-day', 'avengers-doomsday', 'avengers-secret-wars',
]
for (const f of FILMS) f.chrono = ORDRE_CHRONO.indexOf(f.id) + 1 // 0 = hors MCU

export const estSerie = (f) => f.type === 'serie'
export const estHorsMcu = (f) => f.type === 'hors-mcu'

// ---------- Tris ----------
export const TRIS = [
  { id: 'sortie', nom: 'Sortie' },
  { id: 'saga', nom: 'Par film' },
  { id: 'chrono', nom: 'Chronologie' },
]

const parSortie = (a, b) => a.sortie.localeCompare(b.sortie)

// Groupes de films à afficher selon le tri : [{ cle, titre, sousTitre, couleur, films }]
export function grouper(films, tri) {
  if (tri === 'saga') {
    return SAGAS
      .map((s) => ({ cle: s.id, titre: s.nom, couleur: s.couleur, films: films.filter((f) => f.saga === s.id).sort(parSortie) }))
      .filter((g) => g.films.length)
  }
  const hors = { cle: 'hors-mcu', titre: 'Hors MCU', sousTitre: 'Films Marvel de Fox, Sony et Universal, liés au multivers', films: films.filter((f) => f.type === 'hors-mcu').sort(parSortie) }
  if (tri === 'chrono') {
    const liste = films.filter((f) => f.chrono).sort((a, b) => a.chrono - b.chrono)
    return [{ cle: 'chrono', titre: 'Dans l’ordre de l’histoire', sousTitre: 'Chronologie de Wikipédia', films: liste }, hors]
      .filter((g) => g.films.length)
  }
  return Object.entries(PHASES)
    .map(([n, p]) => ({ cle: `phase-${n}`, titre: p.nom, sousTitre: `${p.annees} · ${p.saga}`, films: films.filter((f) => f.phase === Number(n)).sort(parSortie) }))
    .concat([hors])
    .filter((g) => g.films.length)
}

// Liste à plat dans l'ordre affiché (pour « film précédent / suivant » et « prochain à voir »)
export function ordonner(films, tri) {
  return grouper(films, tri).flatMap((g) => g.films)
}

export function estSorti(film, aujourdhui = new Date()) {
  return film.sortie <= dateIso(aujourdhui)
}

export function dateIso(d = new Date()) {
  const p = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

const MOIS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.']
const MOIS_LONGS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre']

export function dateCourte(iso) {
  const [a, m, j] = iso.split('-').map(Number)
  return `${j} ${MOIS[m - 1]} ${a}`
}

export function dateLongue(iso) {
  const [a, m, j] = iso.split('-').map(Number)
  return `${j === 1 ? '1er' : j} ${MOIS_LONGS[m - 1]} ${a}`
}

export function dureeTexte(min) {
  if (!min) return null
  const h = Math.floor(min / 60)
  const m = min % 60
  return `${h} h ${String(m).padStart(2, '0')}`
}

export function sagaDe(film) {
  return SAGAS.find((s) => s.id === film.saga)
}
