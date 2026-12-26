import { DEJA_VUS, FAVORIS, REFUSES } from './profil.js'

// =============================================================
//  GOÛTS : listes de départ, plus ce que le lecteur ajoute ou retire dans l'écran.
//  Gardé dans Firestore (presseAgenda/gouts) : { ajouts: { categorie: [] }, retraits: [] }.
//  La Revue de presse partage ce document (elle y ajoute ses propres catégories) :
//  les ajouts d'une catégorie inconnue ici sont donc toujours conservés.
// =============================================================
export const MUSIQUE = { id: 'musique', nom: 'Artistes et styles de musique', rubrique: 'cinema', exemple: 'Ex. : Angèle', elements: ['Pop', 'Rock', 'Concerts atypiques', ...FAVORIS] }
export const REFUS = { id: 'artistesRefuses', nom: 'Artistes que je ne veux pas voir', exemple: 'Ex. : un artiste', elements: REFUSES }
// Un simple souvenir : sans effet sur le tri
export const VUS = { id: 'vus', nom: 'Déjà vus en concert', exemple: 'Ex. : un artiste', elements: DEJA_VUS }

const MAX_AJOUTS = 60
export const propre = (x) => (typeof x === 'string' ? x.replace(/["\\|{}<>\n\r]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60) : '')
const liste = (x) => [...new Set((Array.isArray(x) ? x : []).map(propre).filter(Boolean))].slice(0, MAX_AJOUTS)

// Retirer un artiste des « Déjà vus » ne le retire pas des favoris : son retrait est noté à part
export const PREFIXE_VUS = 'vus:'
const cleRetrait = (categorie, nom) => (categorie === 'vus' ? PREFIXE_VUS + nom : nom)

export function creerGouts(categories) {
  const deBase = (categorie, nom) => categories.find((c) => c.id === categorie).elements.some((e) => propre(e) === nom)
  const lireGouts = (perso) => ({ ajouts: { ...perso?.ajouts, ...Object.fromEntries(categories.map((c) => [c.id, c.ferme ? [] : liste(perso?.ajouts?.[c.id])])) }, retraits: liste(perso?.retraits) })
  return {
    lireGouts,
    // Ce que l'écran affiche : la liste de départ, moins les retraits, plus les ajouts
    goutsActuels(perso) {
      const { ajouts, retraits } = lireGouts(perso)
      return categories.map((c) => ({ ...c, elements: [...new Set([...c.elements.filter((e) => !retraits.includes(cleRetrait(c.id, propre(e)))), ...ajouts[c.id]])] }))
    },
    ajouterGout(perso, categorie, texte) {
      const g = lireGouts(perso)
      const nom = propre(texte)
      if (!nom) return g
      return { ajouts: deBase(categorie, nom) ? g.ajouts : { ...g.ajouts, [categorie]: liste([...g.ajouts[categorie], nom]) }, retraits: g.retraits.filter((r) => r !== cleRetrait(categorie, nom)) }
    },
    retirerGout(perso, categorie, texte) {
      const g = lireGouts(perso)
      const nom = propre(texte)
      return { ajouts: { ...g.ajouts, [categorie]: g.ajouts[categorie].filter((e) => e !== nom) }, retraits: deBase(categorie, nom) ? liste([...g.retraits, cleRetrait(categorie, nom)]) : g.retraits }
    },
  }
}

export const { goutsActuels, ajouterGout, retirerGout } = creerGouts([MUSIQUE, REFUS, VUS])
export const elementsDe = (perso, id) => goutsActuels(perso).find((c) => c.id === id).elements
// « Je n'en veux pas » de la Revue de presse vaut aussi pour les concerts
export const refusesDe = (perso) => [...elementsDe(perso, 'artistesRefuses'), ...liste(perso?.ajouts?.jamais)]
