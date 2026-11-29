// =============================================================
//  Cuisine : fonctions pures (tri, filtre, tirage au sort).
// =============================================================

// Types de plats (extensible : ajouter une ligne suffit)
export const TYPES = [
  { id: 'viande', nom: 'Viande', emoji: '🥩' },
  { id: 'poisson', nom: 'Poisson', emoji: '🐟' },
  { id: 'vege', nom: 'Végé', emoji: '🥦' },
  { id: 'pates', nom: 'Pâtes & riz', emoji: '🍝' },
  { id: 'soupe', nom: 'Soupe & salade', emoji: '🥗' },
  { id: 'rapide', nom: 'Rapide', emoji: '⚡' },
  { id: 'autre', nom: 'Autre', emoji: '🍽️' },
]

export const typeDe = (id) => TYPES.find((t) => t.id === id) || TYPES[TYPES.length - 1]

const sansAccent = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

// Filtre par type (« tous » = pas de filtre) et par texte (nom ou petit mot)
export function filtrer(plats, type = 'tous', recherche = '') {
  const q = sansAccent(recherche).trim()
  return plats.filter((p) => {
    if (type !== 'tous' && (p.type || 'autre') !== type) return false
    if (!q) return true
    return sansAccent(`${p.nom} ${p.note || ''}`).includes(q)
  })
}

// Ordre alphabétique (sans tenir compte des accents)
export function trier(plats) {
  return [...plats].sort((a, b) => sansAccent(a.nom).localeCompare(sansAccent(b.nom), 'fr'))
}

// Tire un plat au hasard, en évitant si possible celui qui vient d'être proposé.
// `hasard` : fonction renvoyant un nombre dans [0, 1[ (injectable pour les tests).
export function tirer(plats, dernierId = null, hasard = Math.random) {
  if (plats.length === 0) return null
  const candidats = plats.length > 1 ? plats.filter((p) => p.id !== dernierId) : plats
  return candidats[Math.min(candidats.length - 1, Math.floor(hasard() * candidats.length))]
}
