import { useCallback, useEffect, useState } from 'react'
import { doc, getDoc, setDoc } from 'firebase/firestore'
import { onAuthStateChanged, signInAnonymously } from 'firebase/auth'
import { auth, db } from '../../firebase/config.js'
import { ADRESSE_API, COLLECTION_AGENDA, COLLECTION_EDITIONS } from './reglages.js'
import { hier } from './dates.js'
import { FIXES } from './concerts/fixes.js'

// =============================================================
//  REVUE DE PRESSE : SEUL fichier de l'appli qui parle à Firebase
//  (côté serveur : serveur/base.js).
// =============================================================
const connexion = () =>
  new Promise((ok, ko) => {
    const stop = onAuthStateChanged(auth, (u) => {
      if (u) {
        stop()
        ok()
      }
    })
    if (!auth.currentUser) signInAnonymously(auth).catch(ko)
  })

async function lireEdition(jour) {
  await connexion()
  const snap = await getDoc(doc(db, COLLECTION_EDITIONS, jour))
  return snap.exists() ? snap.data() : null
}

// Matchs de l'Union pour le calendrier (sans eux, le reste du calendrier s'affiche quand même)
export function useMatchs() {
  const [matchs, setMatchs] = useState([])
  useEffect(() => {
    let annule = false
    connexion()
      .then(() => getDoc(doc(db, COLLECTION_AGENDA, 'matchs')))
      .then((snap) => !annule && setMatchs(snap.data()?.matchs || []))
      .catch((e) => console.error('Presse, matchs :', e))
    return () => {
      annule = true
    }
  }, [])
  return matchs
}

// Un document de presseAgenda, avec enregistrement immédiat à l'écran (annulé si Firebase refuse)
function useReglage(id) {
  const [resultat, setResultat] = useState({ donnees: null, etat: 'chargement' })
  const [erreur, setErreur] = useState(false)
  useEffect(() => {
    let annule = false
    connexion()
      .then(() => getDoc(doc(db, COLLECTION_AGENDA, id)))
      .then((snap) => !annule && setResultat({ donnees: snap.data() || null, etat: 'prete' }))
      .catch((e) => {
        console.error(`Presse, ${id} :`, e)
        if (!annule) setResultat({ donnees: null, etat: 'erreur' })
      })
    return () => {
      annule = true
    }
  }, [id])
  // changer(donnees) => nouvelles données ; partie = ce qui est vraiment envoyé
  const enregistrer = useCallback(async (changer, partie, options = {}) => {
    let avant
    setErreur(false)
    setResultat((r) => {
      avant = r.donnees
      return { ...r, donnees: changer(r.donnees) }
    })
    try {
      await connexion()
      await setDoc(doc(db, COLLECTION_AGENDA, id), partie, options)
    } catch (e) {
      console.error(`Presse, ${id} :`, e)
      setResultat((r) => ({ ...r, donnees: avant }))
      setErreur(true)
    }
  }, [id])
  return { ...resultat, enregistrer, erreur }
}

export function useGouts() {
  const { donnees, etat, enregistrer, erreur } = useReglage('gouts')
  return { gouts: donnees, etat, erreur, enregistrer: (g) => enregistrer(() => g, g) }
}

// Concerts des salles et choix du lecteur : { cle: 'oui' | 'non' | '' }
export function useConcerts() {
  const concerts = useReglage('concerts')
  const { donnees, etat, enregistrer, erreur } = useReglage('choix')
  const choisir = (cle, valeur) => enregistrer((d) => ({ ...d, concerts: { ...d?.concerts, [cle]: valeur } }), { concerts: { [cle]: valeur } }, { merge: true })
  const etats = [concerts.etat, etat]
  const global = etats.includes('erreur') ? 'erreur' : etats.includes('chargement') ? 'chargement' : concerts.donnees ? 'prete' : 'vide'
  return { listes: { ...concerts.donnees?.listes, fixes: FIXES }, choix: donnees?.concerts || {}, choisir, etat: global, erreurChoix: erreur }
}

// { edition, etat: 'chargement' | 'preparation' | 'prete' | 'absente' | 'erreur', recharger }
export function useEdition(jour) {
  const [resultat, setResultat] = useState({ jour, edition: null, etat: 'chargement' })
  const [essai, setEssai] = useState(0)

  useEffect(() => {
    let annule = false
    const poser = (edition, etat) => !annule && setResultat({ jour, edition, etat })
    async function charger() {
      poser(null, 'chargement')
      let edition = null
      try {
        edition = await lireEdition(jour)
        if (edition?.infos?.length) poser(edition, 'prete')
        // Condensé d'hier manquant, vide ou resté en titres bruts : le serveur le (re)fait
        if (jour === hier() && (!edition?.infos?.length || edition.mode === 'titres')) {
          if (!edition?.infos?.length) poser(null, 'preparation')
          const rep = await fetch(ADRESSE_API, { method: 'POST' })
          if (!rep.ok) throw new Error(`HTTP ${rep.status}`)
          if ((await rep.json()).etat === 'faite') edition = await lireEdition(jour)
        }
        poser(edition, edition?.infos?.length ? 'prete' : 'absente')
      } catch (e) {
        console.error('Presse :', e)
        poser(edition, edition?.infos?.length ? 'prete' : 'erreur')
      }
    }
    charger()
    return () => {
      annule = true
    }
  }, [jour, essai])

  const recharger = useCallback(() => setEssai((n) => n + 1), [])
  const aJour = resultat.jour === jour
  return { edition: aJour ? resultat.edition : null, etat: aJour ? resultat.etat : 'chargement', recharger }
}
