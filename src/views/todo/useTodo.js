import { useEffect, useState } from 'react'
import { addDoc, collection, deleteDoc, doc, onSnapshot, serverTimestamp, updateDoc } from 'firebase/firestore'
import { db } from '../../firebase/config.js'
import { usePin } from '../../context/PinContext.jsx'
import { withTimeout } from '../../utils/withTimeout.js'

// =============================================================
//  À faire (Firebase) : SEUL point d'accès aux données de l'appli.
//  Collection partagée entre les profils : todo/{id}
//  { titre, description, qui ('maxence'|'julie'|'les-deux'),
//    echeance ('AAAA-MM-JJ' ou ''), rdv (bool), rdvDebut, rdvFin,
//    fait (bool), faitLe, faitPar, creePar, creeLe, majLe }
//  Maxence et Julie voient exactement les mêmes tâches (temps réel).
// =============================================================
const TODO = 'todo'
const enMs = (t) => (t?.toMillis ? t.toMillis() : 0)

export function useTodo() {
  const { authReady, profilId } = usePin()
  const [taches, setTaches] = useState([])
  const [chargement, setChargement] = useState(true)
  const [erreur, setErreur] = useState('')

  useEffect(() => {
    if (!authReady) return
    setChargement(true)
    return onSnapshot(
      collection(db, TODO),
      (snap) => {
        setTaches(snap.docs.map((d) => {
          const data = d.data()
          // Une tâche tout juste créée n'a pas encore sa date serveur : on la place en haut
          return { id: d.id, ...data, creeLeMs: enMs(data.creeLe) || Date.now() }
        }))
        setChargement(false)
      },
      (err) => {
        console.error('Erreur Firestore (todo) :', err)
        setErreur('Impossible de charger la liste.')
        setChargement(false)
      }
    )
  }, [authReady])

  async function ajouter(champs) {
    await withTimeout(
      addDoc(collection(db, TODO), {
        ...champs,
        fait: false,
        creePar: profilId,
        creeLe: serverTimestamp(),
        majLe: serverTimestamp(),
      })
    )
  }

  async function modifier(id, champs) {
    await withTimeout(updateDoc(doc(db, TODO, id), { ...champs, majLe: serverTimestamp() }))
  }

  async function basculerFait(tache) {
    const fait = !tache.fait
    await modifier(tache.id, fait ? { fait, faitLe: serverTimestamp(), faitPar: profilId } : { fait, faitLe: null, faitPar: null })
  }

  async function supprimer(id) {
    await withTimeout(deleteDoc(doc(db, TODO, id)))
  }

  return { taches, chargement, erreur, profilId, ajouter, modifier, basculerFait, supprimer }
}
