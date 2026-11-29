import { useEffect, useState } from 'react'
import { addDoc, collection, deleteDoc, doc, onSnapshot, serverTimestamp, updateDoc } from 'firebase/firestore'
import { db } from '../../firebase/config.js'
import { usePin } from '../../context/PinContext.jsx'
import { withTimeout } from '../../utils/withTimeout.js'

// =============================================================
//  Cuisine (Firebase) : SEUL point d'accès aux données de l'appli.
//  Collection racine : cuisinePlats/{id}
//  { nom, type ('viande'|'poisson'|'vege'|'pates'|'soupe'|'rapide'|'autre'),
//    note (petit mot libre), creeLe, majLe }
//  À terme on pourra y ajouter : recette, ingredients, duree…
// =============================================================
const PLATS = 'cuisinePlats'

export function useCuisine() {
  const { authReady } = usePin()
  const [plats, setPlats] = useState([])
  const [chargement, setChargement] = useState(true)
  const [erreur, setErreur] = useState('')

  useEffect(() => {
    if (!authReady) return
    setChargement(true)
    return onSnapshot(
      collection(db, PLATS),
      (snap) => {
        setPlats(snap.docs.map((d) => ({ id: d.id, ...d.data() })))
        setChargement(false)
      },
      (err) => {
        console.error('Erreur Firestore (cuisine) :', err)
        setErreur('Impossible de charger les plats.')
        setChargement(false)
      }
    )
  }, [authReady])

  async function ajouter(champs) {
    await withTimeout(addDoc(collection(db, PLATS), { ...champs, creeLe: serverTimestamp(), majLe: serverTimestamp() }))
  }

  async function modifier(id, champs) {
    await withTimeout(updateDoc(doc(db, PLATS, id), { ...champs, majLe: serverTimestamp() }))
  }

  async function supprimer(id) {
    await withTimeout(deleteDoc(doc(db, PLATS, id)))
  }

  return { plats, chargement, erreur, ajouter, modifier, supprimer }
}
