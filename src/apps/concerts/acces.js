import { useCallback, useEffect, useState } from 'react'
import { doc, getDoc, setDoc } from 'firebase/firestore'
import { onAuthStateChanged, signInAnonymously } from 'firebase/auth'
import { auth, db } from '../../firebase/config.js'
import { FIXES } from './fixes.js'
import { COLLECTION } from './reglages.js'

// =============================================================
//  CONCERTS : SEUL fichier de l'appli qui parle à Firebase
//  (côté serveur : serveur/base.js).
// =============================================================
export const connexion = () =>
  new Promise((ok, ko) => {
    const stop = onAuthStateChanged(auth, (u) => {
      if (u) {
        stop()
        ok()
      }
    })
    if (!auth.currentUser) signInAnonymously(auth).catch(ko)
  })

// Un document de presseAgenda, avec enregistrement immédiat à l'écran (annulé si Firebase refuse)
export function useReglage(id) {
  const [resultat, setResultat] = useState({ donnees: null, etat: 'chargement' })
  const [erreur, setErreur] = useState(false)
  useEffect(() => {
    let annule = false
    connexion()
      .then(() => getDoc(doc(db, COLLECTION, id)))
      .then((snap) => !annule && setResultat({ donnees: snap.data() || null, etat: 'prete' }))
      .catch((e) => {
        console.error(`Concerts, ${id} :`, e)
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
      await setDoc(doc(db, COLLECTION, id), partie, options)
    } catch (e) {
      console.error(`Concerts, ${id} :`, e)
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
