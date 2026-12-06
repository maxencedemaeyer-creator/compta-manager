import { useEffect, useState } from 'react'
import { addDoc, collection, deleteDoc, doc, onSnapshot, serverTimestamp, updateDoc } from 'firebase/firestore'
import { db } from '../../../firebase/config.js'
import { usePin } from '../../../context/PinContext.jsx'
import { withTimeout } from '../../../utils/withTimeout.js'

// =============================================================
//  Compta Maison (Firebase) : SEUL point d'accès aux données de l'appli.
//  Collection partagée entre les profils : maisonPostes/{id}
//  { nom, categorie, mode ('fixe'|'variable'), frequence, debut ('AAAA-MM-JJ'),
//    fin ('' = en cours), note,
//    tarifs  : [{ id, depuis, montant }]   (mode fixe : historique des prix)
//    releves : [{ id, date, montant, note }] (mode variable : factures réelles)
//    creePar, creeLe, majLe }
//  Maxence et Julie voient exactement les mêmes postes (temps réel).
// =============================================================
const POSTES = 'maisonPostes'

export function useDepenses() {
  const { authReady, profilId } = usePin()
  const [postes, setPostes] = useState([])
  const [chargement, setChargement] = useState(true)
  const [erreur, setErreur] = useState('')

  useEffect(() => {
    if (!authReady) return
    setChargement(true)
    return onSnapshot(
      collection(db, POSTES),
      (snap) => {
        setPostes(snap.docs.map((d) => ({ id: d.id, ...d.data() })))
        setChargement(false)
      },
      (err) => {
        console.error('Erreur Firestore (maison) :', err)
        setErreur('Impossible de charger les postes.')
        setChargement(false)
      }
    )
  }, [authReady])

  async function ajouter(champs) {
    const ref = await withTimeout(
      addDoc(collection(db, POSTES), { fin: '', note: '', tarifs: [], releves: [], ...champs, creePar: profilId, creeLe: serverTimestamp(), majLe: serverTimestamp() })
    )
    return ref.id
  }

  async function modifier(id, champs) {
    await withTimeout(updateDoc(doc(db, POSTES, id), { ...champs, majLe: serverTimestamp() }))
  }

  async function supprimer(id) {
    await withTimeout(deleteDoc(doc(db, POSTES, id)))
  }

  return { postes, chargement, erreur, profilId, ajouter, modifier, supprimer }
}
