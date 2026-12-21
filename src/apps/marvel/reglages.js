// =============================================================
//  MARVEL : réglages de l'appli.
// =============================================================

// Document Firestore où sont rangés les films vus (seul endroit où il apparaît : voir acces.js)
//   marvel/vus : { films: { <idFilm>: { vuLe: 'AAAA-MM-JJ' } } }
export const DOC_VUS = ['marvel', 'vus']

// Copie locale (affichage immédiat, même hors ligne)
export const CLE_LOCALE_VUS = 'marvel:vus'
export const CLE_LOCALE_AFFICHES = 'marvel:affiches:v1'
export const CLE_LOCALE_TRI = 'marvel:tri'

// Affiches : vignettes des articles Wikipédia anglais (largeur en pixels)
export const LARGEUR_AFFICHE = 500
