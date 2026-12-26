import { useCallback, useEffect, useState } from 'react'
import { doc, getDoc } from 'firebase/firestore'
import { onAuthStateChanged, signInAnonymously } from 'firebase/auth'
import { auth, db } from '../../firebase/config.js'
import { ADRESSE_API, COLLECTION_EDITIONS } from './reglages.js'
import { hier } from './dates.js'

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
