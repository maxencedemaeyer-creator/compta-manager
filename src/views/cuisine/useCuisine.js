import { useEffect, useState } from 'react'
import { addDoc, collection, deleteDoc, doc, getDocs, onSnapshot, serverTimestamp, updateDoc } from 'firebase/firestore'
import { db } from '../../firebase/config.js'
import { usePin } from '../../context/PinContext.jsx'
import { withTimeout } from '../../utils/withTimeout.js'

// =============================================================
//  Cuisine (Firebase) : SEUL point d'accès aux données de l'appli.
//  Collection racine : cuisinePlats/{id}
//  { nom, type ('viande'|'poisson'|'vege'|'pates'|'soupe'|'rapide'|'autre'),
//    note (petit mot libre), liens ([{ url }]), nbPieces, creeLe, majLe }
//  Pièces jointes (photos, fichiers) : cuisinePlats/{id}/pieces/{pieceId}
//    { nom, type, estImage, data (data URL), taille, creeLe }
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

  async function ecrirePieces(id, pieces) {
    for (const p of pieces) {
      await withTimeout(
        addDoc(collection(db, PLATS, id, 'pieces'), {
          nom: p.nom,
          type: p.type,
          estImage: p.estImage,
          data: p.data,
          taille: p.taille,
          creeLe: serverTimestamp(),
        }),
        30000
      )
    }
  }

  // pieces : fichiers déjà préparés (voir piecesUtils.preparerFichier)
  async function ajouter(champs, pieces = []) {
    const ref = await withTimeout(
      addDoc(collection(db, PLATS), { ...champs, nbPieces: pieces.length, creeLe: serverTimestamp(), majLe: serverTimestamp() })
    )
    await ecrirePieces(ref.id, pieces)
  }

  async function modifier(id, champs, { ajoutees = [], retirees = [], nbPiecesAvant = 0 } = {}) {
    const nbPieces = Math.max(0, nbPiecesAvant - retirees.length + ajoutees.length)
    await withTimeout(updateDoc(doc(db, PLATS, id), { ...champs, nbPieces, majLe: serverTimestamp() }))
    for (const pieceId of retirees) await withTimeout(deleteDoc(doc(db, PLATS, id, 'pieces', pieceId)))
    await ecrirePieces(id, ajoutees)
  }

  async function supprimer(id) {
    const pieces = await withTimeout(getDocs(collection(db, PLATS, id, 'pieces')))
    for (const d of pieces.docs) await withTimeout(deleteDoc(d.ref))
    await withTimeout(deleteDoc(doc(db, PLATS, id)))
  }

  return { plats, chargement, erreur, ajouter, modifier, supprimer }
}

// Pièces jointes d'un plat (chargées seulement quand on ouvre la fiche)
export function usePieces(platId) {
  const { authReady } = usePin()
  const [pieces, setPieces] = useState([])

  useEffect(() => {
    if (!authReady || !platId) {
      setPieces([])
      return
    }
    return onSnapshot(
      collection(db, PLATS, platId, 'pieces'),
      (snap) => {
        const ms = (t) => (t?.toMillis ? t.toMillis() : Date.now())
        setPieces(snap.docs.map((d) => ({ id: d.id, ...d.data(), creeLeMs: ms(d.data().creeLe) })).sort((a, b) => a.creeLeMs - b.creeLeMs))
      },
      () => setPieces([])
    )
  }, [authReady, platId])

  return { pieces }
}
