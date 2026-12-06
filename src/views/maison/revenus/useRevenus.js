import { useEffect, useState } from 'react'
import { addDoc, collection, deleteDoc, doc, onSnapshot, serverTimestamp, updateDoc } from 'firebase/firestore'
import { db } from '../../../firebase/config.js'
import { usePin } from '../../../context/PinContext.jsx'
import { withTimeout } from '../../../utils/withTimeout.js'

// =============================================================
//  Compta Maison › Revenus (Firebase) : SEUL point d'accès aux données des revenus.
//  Collection partagée entre les profils : maisonRevenus/{id}
//  { nom, quiGagne ('maxence'|'julie'), mode: 'fixe', frequence, debut ('AAAA-MM-JJ'),
//    fin ('' = en cours, dernier versement inclus), note,
//    tarifs: [{ id, depuis, montant }]   (historique : une augmentation = un nouveau montant « à partir du… »)
//    creePar, creeLe, majLe }
//  Maxence et Julie voient exactement les mêmes revenus (temps réel).
// =============================================================
const REVENUS = 'maisonRevenus'

export function useRevenus() {
  const { authReady, profilId } = usePin()
  const [revenus, setRevenus] = useState([])
  const [chargement, setChargement] = useState(true)
  const [erreur, setErreur] = useState('')

  useEffect(() => {
    if (!authReady) return
    setChargement(true)
    return onSnapshot(
      collection(db, REVENUS),
      (snap) => {
        setRevenus(snap.docs.map((d) => ({ id: d.id, ...d.data(), mode: 'fixe' })))
        setChargement(false)
      },
      (err) => {
        console.error('Erreur Firestore (revenus) :', err)
        setErreur('Impossible de charger les revenus.')
        setChargement(false)
      }
    )
  }, [authReady])

  async function ajouter(champs) {
    const ref = await withTimeout(
      addDoc(collection(db, REVENUS), { fin: '', note: '', tarifs: [], ...champs, mode: 'fixe', creePar: profilId, creeLe: serverTimestamp(), majLe: serverTimestamp() })
    )
    return ref.id
  }

  async function modifier(id, champs) {
    await withTimeout(updateDoc(doc(db, REVENUS, id), { ...champs, majLe: serverTimestamp() }))
  }

  async function supprimer(id) {
    await withTimeout(deleteDoc(doc(db, REVENUS, id)))
  }

  return { revenus, chargement, erreur, profilId, ajouter, modifier, supprimer }
}
