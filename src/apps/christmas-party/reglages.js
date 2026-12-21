// =============================================================
//  CHRISTMAS PARTY : réglages (seul endroit où apparaissent les noms Firestore).
//   partyConfig/questions          : { liste: [question…], supprimees: [id…] }  (banque modifiable dans l'admin)
//   partyConfig/actuelle           : { code }    (partie affichée par l'écran de projection)
//   partyParties/<CODE>            : état de la partie (défis tirés, étape, chrono, résultats)
//   partyParties/<CODE>/joueurs/<uid>      : { nom, avatar, couleur, rejointLe }
//   partyParties/<CODE>/reponses/<i>_<t>_<uid> : { uid, i, t, choix | nombre | valeur, ms, … }
// =============================================================
export const DOC_QUESTIONS = ['partyConfig', 'questions']
export const DOC_ACTUELLE = ['partyConfig', 'actuelle']
export const COLLECTION_PARTIES = 'partyParties'

// Adresse publique (sans code PIN) que les invités ouvrent avec le QR code
export const CHEMIN_PUBLIC = '/party'

// Copie locale du joueur (nom, avatar) pour rejoindre en un geste
export const CLE_LOCALE_JOUEUR = 'party:joueur'

// Temps laissé après le chrono avant de passer d'office à la réponse
export const MARGE_MS = 1200

// Durée de l'écran d'annonce d'un défi (questions ; les mini-jeux attendent « Suivant »)
export const INTRO_MS = 4000

// Décompte « 3, 2, 1 » avant chaque mini-jeu (compris dans son chrono)
export const DECOMPTE_MS = 3000
