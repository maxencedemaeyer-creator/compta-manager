// =============================================================
//  ENQUÊTE ÉVAL : réglages de l'appli (tout ce qu'on peut vouloir changer).
// =============================================================

// Code de l'espace enseignant.
// ⚠ Ce code ferme la porte devant les élèves, il ne chiffre rien : il est dans le code
// de la page. Suffisant pour une enquête interne à l'école ; pas pour des données sensibles.
export const CODE_ENSEIGNANT = '1190'

// Noms des collections Firestore (seul endroit où ils apparaissent : voir acces.js)
export const COLLECTION_REPONSES = 'enqueteEvalReponses'
export const DOC_CONFIG = ['enqueteEvalConfig', 'questionnaire']

// Classes proposées à l'élève (modifiable ensuite dans l'espace enseignant)
export const CLASSES_PAR_DEFAUT = ['P5A', 'P5B', 'P6A', 'P6B']

// Seuils des profils (indices de 0 à 100)
export const SEUILS = {
  stressEleve: 60, // à partir de là : « stressé·e »
  stressFaible: 40, // jusqu'à là : « serein·e »
  prepaHaute: 55, // à partir de là : « se prépare »
  prepaBasse: 45, // jusqu'à là : « ne se prépare pas »
  pressionHaute: 60, // à partir de là : « pression forte »
}

// Plus rapide que ça en moyenne = réponse « à vérifier » (Huang et al., 2012)
export const SECONDES_MIN_PAR_QUESTION = 2

// En dessous de ce nombre de réponses, les corrélations ne sont pas affichées
export const MIN_POUR_CORRELATION = 10

// Le « voyage » de l'élève (voir parcours.js) : les questions sont découpées en étapes,
// avec un souvenir gagné entre deux étapes.
export const QUESTIONS_PAR_ETAPE = 7
export const MAX_ETAPES = 8
