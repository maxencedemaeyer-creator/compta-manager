// =============================================================
//  Les catégories de compléments circonstanciels (CC).
//  Chaque catégorie a TOUJOURS le même émoji et la même couleur,
//  partout dans le jeu (boîtes, pastilles, boutons…).
//  `question` = la question que se pose le détective pour la trouver.
// =============================================================
export const CATEGORIES = [
  {
    id: 'lieu',
    nom: 'lieu',
    emoji: '📍',
    question: 'Où ?',
    couleur: '#38bdf8',
    indices: 'dans, sur, sous, devant, derrière, près de…',
    exemple: 'dans la bibliothèque',
  },
  {
    id: 'temps',
    nom: 'temps',
    emoji: '⏰',
    question: 'Quand ?',
    couleur: '#fbbf24',
    indices: 'hier, ce soir, pendant, après, à minuit…',
    exemple: 'hier soir',
  },
  {
    id: 'maniere',
    nom: 'manière',
    emoji: '🎭',
    question: 'Comment ?',
    couleur: '#f472b6',
    indices: 'avec, sans, en + -ant, à toute vitesse…',
    exemple: 'sans faire de bruit',
  },
  {
    id: 'cause',
    nom: 'cause',
    emoji: '🔍',
    question: 'Pourquoi ? (À cause de quoi ?)',
    couleur: '#fb923c',
    indices: 'parce que, à cause de, grâce à, comme, de (peur)…',
    exemple: 'à cause de la tempête',
  },
  {
    id: 'but',
    nom: 'but',
    emoji: '🎯',
    question: 'Pour quoi faire ?',
    couleur: '#a3e635',
    indices: 'pour, afin de, afin que, pour que…',
    exemple: 'pour trouver le coupable',
  },
  {
    id: 'condition',
    nom: 'condition',
    emoji: '🔑',
    question: 'À quelle condition ?',
    couleur: '#a78bfa',
    indices: 'si, à condition de, en cas de…',
    exemple: 'si tu trouves la clé',
  },
  {
    id: 'consequence',
    nom: 'conséquence',
    emoji: '💥',
    question: 'Avec quel résultat ?',
    couleur: '#f87171',
    indices: 'si bien que, de sorte que…',
    exemple: 'si bien que la sortie est annulée',
  },
  {
    id: 'opposition',
    nom: 'opposition',
    emoji: '⚔️',
    question: 'Malgré quoi ?',
    couleur: '#2dd4bf',
    indices: 'malgré, bien que, même si, contrairement à…',
    exemple: 'malgré la pluie',
  },
]

export const CAT = Object.fromEntries(CATEGORIES.map((c) => [c.id, c]))
export const TOUTES = CATEGORIES.map((c) => c.id)

// « CC de lieu », « CC de manière »…
export const libelleCC = (cat) => `CC de ${CAT[cat].nom}`

// Trois niveaux de départ (on peut aussi cocher les catégories une par une)
export const NIVEAUX = [
  { id: 1, nom: 'Apprenti détective', cats: ['lieu', 'temps', 'maniere'] },
  { id: 2, nom: 'Détective', cats: ['lieu', 'temps', 'maniere', 'cause', 'but'] },
  { id: 3, nom: 'Grand inspecteur', cats: TOUTES },
]

export const CATS_PAR_DEFAUT = NIVEAUX[0].cats
