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
export const DOC_HISTORIQUE = ['partyConfig', 'historique'] // { ids: [...] } questions déjà jouées, toutes parties confondues
export const COLLECTION_PARTIES = 'partyParties'

// Adresse publique (sans code PIN) que les invités ouvrent avec le QR code
export const CHEMIN_PUBLIC = '/party'

// Copie locale du joueur (nom, avatar) pour rejoindre en un geste
export const CLE_LOCALE_JOUEUR = 'party:joueur'

// Temps laissé après le chrono avant de passer d'office à la réponse
export const MARGE_MS = 1200

// Mode automatique : temps passé sur chaque écran avant de passer tout seul au suivant
export const ATTENTES = {
  introQuestion: 4000,   // annonce d'une question
  introJeu: 12000,       // annonce d'un mini-jeu (le temps de tourner son téléphone)
  revelation: 8000,      // réponse (suspense compris)
  revelationJeu: 10000,  // résultats d'un mini-jeu
  info: 4000,            // en plus quand la question a un « Le saviez-vous ? »
  bilan: 20000,          // classement de fin de manche
}
export const SUSPENSE_MS = 1800 // « Et la bonne réponse est… » avant d'afficher la réponse
export const DUREE_QUI = 10     // « Qui de nous » : 10 secondes, pas une de plus

// Décompte « 3, 2, 1 » avant chaque mini-jeu (compris dans son chrono)
export const DECOMPTE_MS = 3000
