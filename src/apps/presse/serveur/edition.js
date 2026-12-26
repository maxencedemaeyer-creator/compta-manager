import { COLLECTION_COLLECTE, COLLECTION_EDITIONS, SOURCES } from '../reglages.js'
import { decalerJour, jourDe } from '../dates.js'
import { fusionner, lireSources } from './flux.js'
import { choisirArticles, condenseTitres, CONSIGNE, lireReponse, texteArticles } from './condense.js'
import { demanderJson, iaDisponible } from './ia.js'

// =============================================================
//  Ramassage des articles (plusieurs fois par jour : un flux ne garde
//  que ses derniers articles) et fabrication du condensé de la veille.
// =============================================================
const MAX_ARTICLES_JOUR = 700 // un document Firestore fait au plus 1 Mo
const ATTENTE_REPRISE_MS = 10 * 60000

// Faut-il (re)faire l'édition ? Oui si absente ; ou si vide / en titres bruts alors que l'IA est là.
export function aRefaire(edition, maintenant, avecIa) {
  if (!edition) return true
  if (maintenant - edition.genereLe < ATTENTE_REPRISE_MS) return false
  return !edition.infos?.length || (edition.mode === 'titres' && avecIa)
}

export async function ramasser(base, maintenant, lire = lireSources) {
  const { articles, pannes } = await lire(SOURCES)
  const aujourdhui = jourDe(maintenant)
  const parJour = {}
  for (const jour of [decalerJour(aujourdhui, -1), aujourdhui]) {
    const connus = (await base.lire(COLLECTION_COLLECTE, jour))?.articles || []
    const tous = fusionner(connus, articles.filter((a) => jourDe(new Date(a.paru)) === jour)).slice(0, MAX_ARTICLES_JOUR)
    if (JSON.stringify(tous) !== JSON.stringify(connus)) await base.ecrire(COLLECTION_COLLECTE, jour, { articles: tous, majLe: maintenant.getTime() })
    parJour[jour] = tous
  }
  return { parJour, pannes }
}

export async function fabriquer(articlesDuJour, { avecIa = iaDisponible(), demander = demanderJson } = {}) {
  const articles = choisirArticles(articlesDuJour)
  if (avecIa && articles.length) {
    try {
      const resultat = lireReponse(await demander(CONSIGNE, texteArticles(articles)), articles)
      if (resultat.infos.length) return { mode: 'ia', ...resultat }
      console.error('Presse : réponse de l’IA inutilisable')
    } catch (e) {
      console.error('Presse, IA :', e.message)
    }
  }
  return { mode: 'titres', ...condenseTitres(articles) }
}

// tache = true : passage planifié (ramasse toujours). false : ouverture de l'appli (seulement si besoin).
export async function preparer(base, { tache = false, maintenant = new Date(), lire = lireSources, avecIa = iaDisponible(), demander = demanderJson } = {}) {
  const veille = decalerJour(jourDe(maintenant), -1)
  const edition = await base.lire(COLLECTION_EDITIONS, veille)
  const refaire = aRefaire(edition, maintenant.getTime(), avecIa)
  if (!tache && !refaire) return { jour: veille, etat: 'deja-prete' }
  const { parJour, pannes } = await ramasser(base, maintenant, lire)
  if (!refaire) return { jour: veille, etat: 'ramassage', pannes }
  const contenu = await fabriquer(parJour[veille], { avecIa, demander })
  await base.ecrire(COLLECTION_EDITIONS, veille, { jour: veille, genereLe: maintenant.getTime(), nbArticles: parJour[veille].length, pannes, ...contenu })
  return { jour: veille, etat: 'faite', mode: contenu.mode, pannes }
}
