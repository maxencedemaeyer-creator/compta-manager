import { createHash } from 'node:crypto'
import { COLLECTION_AGENDA, COLLECTION_COLLECTE, COLLECTION_EDITIONS, SOURCES, sourcesGouts, VERSION_EDITION } from '../reglages.js'
import { decalerJour, jourDe } from '../dates.js'
import { consigneGouts } from '../gouts.js'
import { fusionner, lireSources } from './flux.js'
import { choisirArticles, condenseTitres, CONSIGNE, lireReponse, texteArticles } from './condense.js'
import { majConcerts } from './concerts.js'
import { majMatchs } from './matchs.js'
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

// Goûts modifiés par le lecteur ; illisibles : on continue sans
const goutsDe = (base) => base.lire(COLLECTION_AGENDA, 'gouts').catch(() => null)

export async function ramasser(base, maintenant, lire = lireSources) {
  const { articles, pannes } = await lire([...SOURCES, ...sourcesGouts(await goutsDe(base))])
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

export async function fabriquer(articlesDuJour, { avecIa = iaDisponible(), demander = demanderJson, gouts = null } = {}) {
  const articles = choisirArticles(articlesDuJour)
  if (avecIa && articles.length) {
    try {
      const resultat = lireReponse(await demander(CONSIGNE + consigneGouts(gouts), texteArticles(articles)), articles)
      if (resultat.infos.length) return { mode: 'ia', ...resultat }
      console.error('Presse : réponse de l’IA inutilisable')
    } catch (e) {
      console.error('Presse, IA :', e.message)
    }
  }
  return { mode: 'titres', ...condenseTitres(articles) }
}

// tache = true : passage planifié (ramasse toujours). false : ouverture de l'appli (seulement si besoin).
export async function preparer(base, { tache = false, maintenant = new Date(), lire = lireSources, avecIa = iaDisponible(), demander = demanderJson, matchs = majMatchs, concerts = majConcerts } = {}) {
  const veille = decalerJour(jourDe(maintenant), -1)
  const edition = await base.lire(COLLECTION_EDITIONS, veille)
  const refaire = aRefaire(edition, maintenant.getTime(), avecIa)
  if (!tache && !refaire) return { jour: veille, etat: 'deja-prete' }
  const [{ parJour, pannes }] = await Promise.all([ramasser(base, maintenant, lire), tache && matchs(base, maintenant), tache && concerts(base, maintenant)])
  if (!refaire) return { jour: veille, etat: 'ramassage', pannes }
  const contenu = await fabriquer(parJour[veille], { avecIa, demander, gouts: await goutsDe(base) })
  await base.ecrire(COLLECTION_EDITIONS, veille, { jour: veille, version: VERSION_EDITION, genereLe: maintenant.getTime(), nbArticles: parJour[veille].length, pannes, ...contenu })
  return { jour: veille, etat: 'faite', mode: contenu.mode, pannes }
}

// -------------------------------------------------------------
//  Condensé écrit par une tâche Claude planifiée (sans clé d'API) :
//  1. donnerTravail : la consigne et les articles de la veille ;
//  2. deposerTravail : les phrases reviennent, contrôlées comme celles d'une IA.
//  L'empreinte garantit que les numéros d'articles n'ont pas bougé entre les deux.
// -------------------------------------------------------------
const dejaFait = (edition) => edition?.mode === 'ia' && edition.version === VERSION_EDITION

async function travail(base, maintenant) {
  const veille = decalerJour(jourDe(maintenant), -1)
  const [edition, collecte] = await Promise.all([base.lire(COLLECTION_EDITIONS, veille), base.lire(COLLECTION_COLLECTE, veille)])
  const articles = choisirArticles(collecte?.articles || [])
  const texte = texteArticles(articles)
  return { veille, edition, articles, texte, empreinte: createHash('sha256').update(texte).digest('hex').slice(0, 16) }
}

// Salles que le dernier passage n'a pas pu lire (pour diagnostiquer)
const pannesConcerts = async (base) => (await base.lire(COLLECTION_AGENDA, 'concerts').catch(() => null))?.pannes || []

export async function donnerTravail(base, { maintenant = new Date(), lire = lireSources, matchs = majMatchs, concerts = majConcerts } = {}) {
  const [, nbMatchs, nbConcerts] = await Promise.all([ramasser(base, maintenant, lire), matchs(base, maintenant), concerts(base, maintenant)])
  const { veille, edition, articles, texte, empreinte } = await travail(base, maintenant)
  if (dejaFait(edition)) return { jour: veille, etat: 'deja-fait', nbMatchs, nbConcerts, pannes: await pannesConcerts(base) }
  if (!articles.length) return { jour: veille, etat: 'aucun-article', nbMatchs, nbConcerts }
  return { jour: veille, etat: 'a-faire', nbMatchs, nbConcerts, empreinte, consigne: CONSIGNE + consigneGouts(await goutsDe(base)), articles: texte }
}

export async function deposerTravail(base, { empreinte, infos, politiques } = {}, { maintenant = new Date() } = {}) {
  const t = await travail(base, maintenant)
  if (dejaFait(t.edition)) return { jour: t.veille, etat: 'deja-fait' }
  if (empreinte !== t.empreinte) return { jour: t.veille, etat: 'articles-changes' }
  const resultat = lireReponse({ infos, politiques }, t.articles)
  if (!resultat.infos.length) return { jour: t.veille, etat: 'inutilisable' }
  await base.ecrire(COLLECTION_EDITIONS, t.veille, { jour: t.veille, version: VERSION_EDITION, genereLe: maintenant.getTime(), nbArticles: t.articles.length, pannes: [], mode: 'ia', par: 'claude', ...resultat })
  return { jour: t.veille, etat: 'enregistre', recues: infos.length, gardees: resultat.infos.length }
}
