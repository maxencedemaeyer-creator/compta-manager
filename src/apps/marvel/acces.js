import { useEffect, useState } from 'react'
import { deleteField, doc, onSnapshot, setDoc, updateDoc } from 'firebase/firestore'
import { onAuthStateChanged, signInAnonymously } from 'firebase/auth'
import { auth, db } from '../../firebase/config.js'
import { CLE_LOCALE_VUS, DOC_VUS } from './reglages.js'

// =============================================================
//  MARVEL : SEUL fichier qui parle à Firebase.
//  Pour installer l'appli sur un autre site : adapter l'import de `auth` / `db` ci-dessus
//  (ou remplacer ce fichier par un autre stockage : mêmes fonctions exportées).
//
//  Firestore : marvel/vus = { films: { <idFilm>: { vuLe: 'AAAA-MM-JJ' } } }
// =============================================================

function lireLocal() {
  try {
    return JSON.parse(localStorage.getItem(CLE_LOCALE_VUS)) || {}
  } catch {
    return {}
  }
}

function ecrireLocal(vus) {
  try {
    localStorage.setItem(CLE_LOCALE_VUS, JSON.stringify(vus))
  } catch {
    /* stockage plein ou privé : tant pis */
  }
}

// Films vus, en direct : { vus: { id: { vuLe } }, basculer(id, vuLe?), erreur }
export function useVus() {
  const [vus, setVus] = useState(lireLocal)
  const [erreur, setErreur] = useState('')

  useEffect(() => {
    let stopSnap = null
    const stopAuth = onAuthStateChanged(auth, (u) => {
      if (!u || stopSnap) return
      stopSnap = onSnapshot(
        doc(db, ...DOC_VUS),
        (snap) => {
          const films = (snap.exists() && snap.data().films) || {}
          setVus(films)
          ecrireLocal(films)
          setErreur('')
        },
        (e) => {
          console.error('Marvel : lecture impossible', e)
          setErreur('Connexion à la base impossible : les changements sont gardés sur cet appareil.')
        }
      )
    })
    if (!auth.currentUser) signInAnonymously(auth).catch(() => setErreur('Connexion impossible.'))
    return () => {
      stopAuth()
      if (stopSnap) stopSnap()
    }
  }, [])

  async function marquer(id, vuLe) {
    const suivant = { ...vus }
    if (vuLe) suivant[id] = { vuLe }
    else delete suivant[id]
    setVus(suivant)
    ecrireLocal(suivant)
    const ref = doc(db, ...DOC_VUS)
    try {
      if (vuLe) await setDoc(ref, { films: { [id]: { vuLe } } }, { merge: true })
      else await updateDoc(ref, { [`films.${id}`]: deleteField() })
    } catch (e) {
      console.error('Marvel : enregistrement impossible', e)
      setErreur('Enregistrement impossible pour l’instant.')
    }
  }

  return { vus, marquer, erreur }
}
