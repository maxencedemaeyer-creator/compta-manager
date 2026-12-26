// =============================================================
//  GOÛTS EN CONCERT : la liste de départ, à adapter pour un autre lecteur.
//  FAVORIS et REFUSES se voient et se corrigent dans l'écran « Mes goûts ».
//  Un artiste inconnu d'ici reste affiché : dans le doute, on montre.
// =============================================================

// Vus et adorés : toujours en premier
export const COUPS_DE_COEUR = ['Myd', 'Orelsan', 'Yungblud', 'The Hives', 'The Offspring', 'Salut c’est cool', 'Roland Cristal']

// Déjà vus en concert : liste de départ de l'écran « Déjà vus »
export const DEJA_VUS = [
  ...COUPS_DE_COEUR, 'Mezerg', 'Kid Francescoli', 'Bob Dylan', 'Papa Roach', 'Fall Out Boy', 'French 79', 'Henri PFR', 'Tenacious D', 'OMD', 'The Darkness', 'Groundation', 'Mumford & Sons', 'Triggerfinger', 'Billy Talent', 'Two Door Cinema Club', 'Dropkick Murphys', 'deadmau5', 'Soulwax', 'Vitalic',
]

export const FAVORIS = [
  ...COUPS_DE_COEUR,
  // Déjà vus, ou envie de voir
  'Groundation', 'Mumford & Sons', 'Triggerfinger', 'Two Door Cinema Club', 'Dropkick Murphys', 'deadmau5', 'Mezerg', 'Kid Francescoli', 'The Prodigy', 'Bob Dylan', 'Papa Roach', 'Fall Out Boy', 'French 79', 'Henri PFR', 'Tenacious D', 'OMD', 'The Darkness', 'The Subs',
  'The Rolling Stones', 'Angèle', 'Dua Lipa', 'Fontaines D.C.', 'Meute', 'Feu! Chatterton', 'Royal Blood', 'Green Day', 'Justice', 'The Blaze', 'Lomepal', 'Stromae',
  // Très présents dans les titres likés
  'Imagine Dragons', 'The Kooks', 'Tame Impala', 'Rosalía', 'P!nk', 'The All-American Rejects', 'Santa', 'Benson Boone', 'Ed Sheeran', 'Nada Surf', 'Olivia Rodrigo', 'Lily Allen',
  'Billy Talent', 'Damiano David', 'Radiohead', 'The Weeknd', 'Billie Eilish', 'Charlotte Cardin', 'Bon Entendeur', 'Gorillaz', 'Lenny Kravitz', 'Coldplay', 'Emma Peters', 'Pomme',
  'Adèle Castillon', 'Helena', 'Damien Rice', 'Muse', 'Disclosure', 'Arctic Monkeys', 'The Ting Tings', 'The Killers', 'Avril Lavigne', 'Vampire Weekend', 'Empire Of The Sun',
  'Lewis Capaldi', 'Robbie Williams', 'Pommelien Thijs', 'Linkin Park', 'Girls In Hawaii', 'Polo & Pan',
]

export const REFUSES = ['Mylène Farmer', 'Vitalic', 'Soulwax']

// Proches de ses goûts, avec la raison affichée sur la carte
export const A_DECOUVRIR = {
  Idles: 'Punk anglais intense, dans la lignée de Fontaines D.C.',
  'Viagra Boys': 'Punk suédois déjanté, chanteur incontrôlable',
  'Amyl and the Sniffers': 'Punk australien, chanteuse survoltée',
  'Electric Callboy': 'Metal et techno, costumes et perruques',
  'Ultra Vomit': 'Metal parodique français, très drôle',
  Airbourne: 'Rock à fond du début à la fin, façon AC/DC',
  'Frank Carter': 'Punk anglais, souvent au milieu du public',
  'Frank Carter & The Rattlesnakes': 'Punk anglais, souvent au milieu du public',
  Turnstile: 'Punk hardcore, énorme énergie dans la salle',
  'Lambrini Girls': 'Punk anglais, chanteuse souvent dans la foule',
  'The Chats': 'Punk australien court, rapide et drôle',
  'The Interrupters': 'Ska punk très festif, pour fans de The Offspring',
  'Palaye Royale': 'Rock théâtral, pour fans de Yungblud',
  'The Dead South': 'Bluegrass canadien, en bretelles et sans batterie',
  Heilung: 'Rituel nordique avec costumes, os et tambours',
  'The Cat Empire': 'Fanfare, ska et rythmes latins, très dansant',
  'Jungle By Night': 'Collectif néerlandais, cuivres et électro joués en live',
}

export const SHOW = [
  'The Hives', 'Yungblud', 'Salut c’est cool', 'Dropkick Murphys', 'The Prodigy', 'Tenacious D', 'The Darkness', 'P!nk', 'The Rolling Stones', 'Robbie Williams',
  'Viagra Boys', 'Amyl and the Sniffers', 'Electric Callboy', 'Ultra Vomit', 'Airbourne', 'Frank Carter', 'Frank Carter & The Rattlesnakes', 'Turnstile', 'Idles', 'Lambrini Girls', 'The Cat Empire',
]
export const ATYPIQUE = ['Mezerg', 'Meute', 'Salut c’est cool', 'Roland Cristal', 'Tenacious D', 'Electric Callboy', 'Viagra Boys', 'Ultra Vomit', 'The Dead South', 'Heilung']

// €€€ : places en général à plus de 80 €. Sert seulement quand aucun agenda ne donne le prix : c'est une estimation.
export const CHERS = [
  'The Rolling Stones', 'Bob Dylan', 'Dua Lipa', 'Imagine Dragons', 'Ed Sheeran', 'Olivia Rodrigo', 'P!nk', 'Radiohead', 'The Weeknd', 'Billie Eilish', 'Coldplay', 'Muse', 'Green Day',
  'Arctic Monkeys', 'Linkin Park', 'Robbie Williams', 'Rosalía', 'Lenny Kravitz',
]

// Pas des concerts, ou styles jamais voulus (titre de l'événement, style donné par la salle)
export const TITRES_REFUSES = /nuits botanique|obsidian dust|emigrason|\bfest(ival)?\b|com[ée]die musicale|\bmusical\b|rom[ée]o\s*(&|et)\s*juliette|\bballet\b|swan lake|lac des cygnes|carmina burana|nutcracker|cassenoisette|notenkraker|cin[ée].?concert|\bwwe\b|rocky in concert|lord of the rings|home alone/i
// Humoristes et spectacles que la salle ne distingue pas des concerts
export const PAS_CONCERTS = ['Alex Vizorek', 'Booder', 'Philippe Caverivière', 'Gabriel Iglesias', 'Jeff Dunham', 'Jimmy Carr', 'Ilyes Djadel', 'Ilyes Djaldel', 'Muriel Robin', 'Les Folies de Jarry', 'Michaël Gregorio Symphonique', 'Redouanne Bougheraba']
export const STYLES_REFUSES = ['Classique']
